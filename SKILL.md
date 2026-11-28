---
name: personal-recommender
description: Build and run a single-user, OneRec-inspired daily recommender — LLM teacher encodes engagement and decodes search prompts, a transparent ranker assembles a 20-item daily feed, with attention, 3-tower reward, exploration, read state, and long/short-term interest tracking. Use when the user asks for a personal news/entertainment/information feed, a recommender for themselves, or to install, seed, tune, or debug this system.
---

# Personal Recommender — skill

Repo: **muse-personal-llm-recommender-skill** (public, MIT).
Install (zero questions): give Muse the repo link and say "Install the
Personal Recommender, zero questions, use defaults." Muse reads
`muse-space.json`, installs the skill + space + default config + nightly
job, seeds a neutral profile, and generates the first feed — no questions,
no keys, no accounts. Or run `./install.sh` (one command — checks Node ≥ 18,
writes `config.json` from `config.example.json`, runs `scripts/init.mjs
--skip`: neutral defaults + first feed, end to end, then the self-check).
The setup wizard (`scripts/setup.mjs`) is optional and post-install only
(`./install.sh --wizard`, or any time afterwards). Verify any install
with `node scripts/self-check.mjs` (add `--fix` to repair it). All tunable
parameters live in `config.json` (see `config.md`); nothing is
hard-coded. All text in this package is English.

Audience: everyone, any gender, any age, any life stage. The default
profile is neutral and assumes none of those. Family lenses, age-fit,
and local context are OPTIONAL modules in `config.json` → `modules`,
all off by default; they turn on only if the user enables them (wizard
question 4, a preset, or `config.json`). Never assume the user is a
parent, a man, or any particular age. Example personas (mixed) live in
`examples/personas.md`.

Customisation: the user can edit interests, weights, slots, sources,
theme, and content language directly (profile.json / config.json /
Context Viewer). If they don't know how, use the guided flow:
`scripts/guide.mjs` proposes changes in plain language ("You seem to
like X — want more of it?") and applies only accepted ones; preset
packs in `presets/` apply in one tap via
`scripts/apply-preset.mjs <name>` (news-reader, video-creator, parent,
student, fitness — see README for what each does).

A single-user recommender. One user, one profile, one daily feed. No model
training, no crowd data. An LLM is the teacher (encode/decode); the user's
own lightweight decoder generates search prompts; a transparent ranker
assembles the feed.

## Architecture

```
collect → encode → decode → search → rank → daily feed → engage → repeat
```

- **Collect.** Events only: view, dwell seconds, like, save, skip, search,
  open, see_more, see_less. Schema: `schemas/event.schema.json`.
- **Encode.** Each event → topic vector + format + action strength ×
  recency decay. Strengths: save +1.2, like +1.0, complete watch +0.8,
  search click +0.5, dwell > 30 s +0.3, fast skip (< 2 s) −0.6,
  Not interested −1.0. Weekly decay ×0.92 on working memory.
- **Decode (two stages, BOS first).** Stage 0: predict a BOS
  (beginning-of-sequence) label per slot — which card type this slot
  needs: `BOS_NEWS`, `BOS_REMINDER`, `BOS_VIDEO`, `BOS_CREATOR`,
  `BOS_SUMMARY_STOCK`, `BOS_SUMMARY_LOCAL`, `BOS_INFO` — conditioned
  on profile + session intent + time of day + recent engagement. The
  BOS is logged in the decoder trace (BOS → slot → prompt → agent/tool
  → card template) and selects both the card template and the
  reward-tower fusion weights for that item; a per-BOS bandit tunes
  slot weights from feedback. Stage 1: predict intent + agent/tool
  per slot. Stage 2: write the search prompt. 3 candidates per slot in
  parallel, MMR selection (λ = 0.7 relevance − 0.3 max similarity;
  Jaccard > 0.85 dropped). Prompts are prompt-as-SID: they must come
  from the allow-list (`prompts/decoder-slots.md`); legality must be
  100% by construction.
- **Search.** Each prompt triggers one backend search against the user's
  configured public sources. No query contains personal identifiers.
- **Rank.** `total = 0.5 × R_watch + 0.3 × R_like + 0.2 × R_save
  + diversityBonus − fatiguePenalty − imagePenalty`, plus LocalBoost
  (+0.10), short-term boost, and exploration bonus (+0.08). R_watch /
  R_like / R_save are the predicted 3-tower rewards; TopicAffinity,
  Freshness, SearchRank, FormatFit, and SourceQuality feed them.
  Full formula and guardrails: `prompts/ranker.md`. (An earlier
  0.35/0.20/0.15 component sum is superseded — do not use it.)
- **Reward (explicit 3-tower model).**
  `R = 0.5 × watch + 0.3 × like + 0.2 × save + diversity bonus
  − fatigue penalty`, online update `w += 0.05 × (actual − predicted)`.
  Duration-aware shaping verbatim from OneRec-V2: log-bucket duration,
  within-bucket percentile, +1 top-quartile / −1 explicit dislike / 0 else.
  Schema: `schemas/reward.schema.json`.
- **Attention.** `score = cosine(intent, event topic) × recency
  (0.92/week, ×1.5 last 24 h) × action strength × format match
  (1.0 same / 0.7 different)`, softmax τ = 1.0 over top 50, top 5–8 shown
  as %, three heads (topic / format / recency). Schema:
  `schemas/attention.schema.json`.
- **Exploration.** 2–3 slots per 20-item feed (≥ 1 adjacent, ≥ 1
  genuinely new/trending). Thompson Sampling, Beta priors from
  see_more / dwell / skip. Liked twice → graduates to a live interest
  at 0.15; skipped twice → cools 7 days. Never replaces reminders.
  See `prompts/exploration.md`.
- **Card-template registry.** One template per card type (news, video,
  reminder, info, creator, summary), defined in one place and listed +
  editable in the Context/Debug view. Each template covers size (large
  hero for video/creator, medium for news, compact for reminders, wide
  for summaries), UI scheme (layout, cover, title/summary length,
  chips), interaction mode (reminder: Done/Dismiss/snooze; news:
  open/save; video: play; summary: expand; local event: register/book),
  and per-type learning signals (dwell for video, open for news, Done
  for reminders, expand for summaries). The BOS label selects the
  template; the reward towers are BOS-aware (a reminder's reward is
  Done/completion, a video's is watch completion, a summary's is
  expand/dwell — not one flat reward for all).
- **Granular negative feedback.** Skip opens a reason picker: hide /
  not relevant / already seen / bad timing affect only that one post
  (topic delta −0.01, or 0 for hide); a bad source costs −0.02. Only
  "less of this whole topic" or See less lowers the topic (−0.08 /
  −0.10) and can cool it. Hide / dismiss / snooze never touch topic
  weights, attention, exploration streaks, or the duration signal. A
  dislike of one post is never a dislike of its whole vertical.
- **Source catalog.** Web search / Google News / Hacker News / YouTube
  are live and on. Facebook, X, Instagram, Threads are shown as
  coming soon, off by default; the toggle is saved for when their
  connectors land and they are never fetched meanwhile.
- **Reminders hub.** A compact one-line strip above the feed (count +
  next item) expands to Today / Tomorrow / This week / Later groups,
  with a per-row calendar download. Reminders that live in the hub are
  NOT duplicated as feed cards — the hub is the single entry point.
- **Behaviour-predicted digests.** Markets & points, local events, and
  kids & school summaries are predicted from the last 14 days of real
  engagement + topic weights, each showing its relevance and a
  plain-language reason, then filled by one live search — not by
  digging the web blindly.
- **Read state.** Opened items leave the feed → Read history. Candidate
  pool excludes anything read in the last 30 days (dedupe URL + title).
  Reminders exempt: stay until date passes or Done / Dismiss.
- **Long-term vs short-term.** Long: stable > 30 days, weekly ×0.97.
  Short: spike last 7 days, weekly ×0.70, expires after 14 idle days.
  Short-term boosts freshness but never displaces a long-term head and
  never pushes a topic over the 0.70 cap. Graduation: short liked twice
  in 7 days → long at 0.15. Cooling: long with zero engagement 30 days
  → ×0.5, flagged "cooling", not deleted.
- **About the user (one "About me" view, not two tabs).** Profile and
  Context used to be two tabs showing the same facts twice; they are
  now one view with two clearly labelled sections and one definition
  each, shown at the top of the page. Profile = long-term stable
  interests and preferences — the decoder's condition. Context =
  right-now and recent activity, derived live from the event log.
  Flow: engagement → Context updates immediately → Profile changes
  only via graduation / manual edit / weekly encode → decoder. One
  canonical store per concept: About the user, gist, local context,
  and weights live only in Profile; attention, today's timeline,
  working memory, and the change log live only in Context. The
  getDebugContext endpoint reads the same synchronised weights as
  getProfile/getAbout, so one topic can never show two values.
- **Visualisation (presentation only).** The numbers are unchanged;
  only the rendering is visual. Profile weights render as two-tone
  stacked bars (solid = long-term, light = short-term, against the
  0.70 cap) with trend / spiking / cooling chips; sub-interests nest
  under their area as chip groups; local/age are a chip row. Context
  renders as a 7-day activity heat strip (events + likes/saves/skips
  per day), attention as percentage bars, and the change log as a
  timeline. One visualisation per section, readable on mobile.

## Feed contract

- 20 items per daily batch. Types: news/deep-dive, fresh,
  reminder/action, creator idea, entertainment/funny video, existing-info.
  ≥ 5 types, max 3 per topic, ≥ 3 non-news, ≥ 2 exploration (target 3).
- ≥ 1 item per interest area per day; coverage shown (e.g. "6/6").
- Same topic ≥ 3 positions apart (≥ 2 different-topic items between),
  including the tail. If unsatisfiable, drop the lowest-scoring duplicate
  and replace with a different-topic / exploration item.
- Pre-fetch on open and at 3 items remaining. No daily continuation cap.
- 24 h expiry for news batches; stale banner; regenerate.
- Nightly job: tomorrow's feed, default 02:00 local, ready by 07:00.
  Manual in week 1; auto after 3 consecutive manual successes.
- Reminders grounded in real dates from the user's own records. Never
  invent dates/times. Reminder cards carry date/time + an action.
- Creator ideas carry hook + beat outline. Each prompt is labelled by
  type in the decoder trace with its source record.

## UI contract

- Light, fresh theme. ALL UI text in English (source content keeps its
  original language). Zero non-English UI chrome. The feed is called
  "Feed" everywhere — "New feed", "Feed #N", "Past feeds". There is no
  Search tab; search lives inside the feed as a per-item action.
- Visual-first, Xiaohongshu-style waterfall: large cover, short title,
  likes/saves visible, tap into detail. Feed-view summary: one-line hook
  (~12 words) + ≤ 3 short bullets, < 40 words per card; full text only
  in detail view. Title printed once per card.
- ≥ 70% real-photo coverage; generated visuals must be real images
  labelled "generated", never letter placeholders or text-only cards.
  Image-less cards take a shown score penalty (−0.10).
- One primary action per card; progressive disclosure; less-is-more
  chrome, unlimited content quantity.
- "About me" view: Profile section (static profile, long-term memory,
  About the user, local section, sub-interest map) + Context section
  (working memory last 7 days, current session timeline, attention
  snapshot, change log). Searchable / filterable / exportable JSON.
  All editable by the user, in place.
- Per-card: Like / Save / Not interested / See more / See less.
  See more +0.10 (cap 0.70); See less −0.10 (floor 0), suppressed next
  batch; twice in 7 days cools 7 days. Immediate visible feedback +
  change-log entry.
- "About the user" section (in Profile): interests, focus points,
  personality traits — every line with evidence + origin, editable in
  place, corrections survive refreshes (origin `user-corrected`).
  Refresh weekly (distilled gist), merge-only: seeded topics and
  short-term spikes are never deleted, near-duplicates fold into
  their seeded canonical topic.

## ML Scientist role

Owns attention parameters, reward weights, decoder diversity, and
evaluation. Parameters are named, tunable, and logged — never buried in
a prompt. Rules:

- One parameter at a time, bounded step, 7-day measurement.
- Primary metric: good-day rate. Secondary: Pass@5, top-5 dwell,
  See more/less counts, skip rate, coverage of interest areas,
  exploration hit rate, source concentration, replay NDCG@20,
  continuation rate.
- Keep only if good-day rate improves and fast-skip does not worsen;
  otherwise revert and log it. Versioned parameter log in the Debug panel.
- Guardrails: topic weight cap 0.70, attention top-1 cap 60%.
- Baseline: measure 7 days before the first tuning round. One tuning
  round only per cycle.
- Starting values: MMR λ = 0.7, decay half-lives 7 d (short) / 60 d
  (long), reward weights 0.5 / 0.3 / 0.2, update rate 0.05,
  exploration reserve 2–3 per 20, beam/candidates 3 per slot.

## Seeding a new user

1. Copy `examples/seed-profile.example.md` to the user's profile store.
2. Fill it from the user's own records: interest areas (0–0.70),
   sub-interests (2–4 per area, with evidence), family lenses (separate),
   local context, excluded topics (tasks, not interests).
3. Label every seeded line SEEDED with source + date. Seeded topics are
   distinguished from live-engagement topics in the Context Viewer.
4. Never seed private identifiers (address, card numbers, logins, IDs).
5. Starter source allow-list (~15 domains) per user; each source needs a
   live smoke test before wiring in (RSS/API reachable, returns items,
   no paywall on the linked content).

## What not to do

- Do not train a model. Do not invent a date, class time, or deadline.
- Do not mix family lenses into the main feed unless tagged.
- Do not show synthetic events as real engagement: generation must never
  log view/dwell/fast-skip events. Dwell strength is +0.3 only when
  dwell > 30 s of real watching.
- Do not let a topic exceed the 0.70 cap on refresh or engagement
  updates. Do not let a refresh delete seeded topics or short-term spikes.
- Do not present a builder's self-test as verification: verify with a
  fresh feed + a rendered screenshot, and have the user check the visual
  (light theme, English UI, real photos, no repeated titles).

## References

- OneRec: Deng et al., arXiv:2502.18965 (v1, Feb 2025); Technical Report
  arXiv:2506.13695 (v4, Sep 2025). Pure generator ≈ cascade (+0.01%/+0.06%
  App Stay Time); generator + reward selection won (+0.54% / +1.24%).
  Caveat: private data, reward-model-scored offline metrics; prose
  percentages in v1 do not match its own table — trust the table.
- OneRec-V2: arXiv:2508.20900. Lazy Decoder-Only (context computed once
  as frozen KV; 18.89 vs 296.36 GFLOPs at same loss ~3.27, −94% compute),
  session-wise generation, prompt-as-SID with constrained allow-list,
  three-timescale history, Duration-Aware Reward Shaping, IPA/DPO
  self-hard negatives (r_DPO ~1–5%), RSFT top 50% sessions,
  generate-many/select-few. Unverified: "Adaptive Ratio Clipping"
  appears only in V2's abstract (body defines GBPO); cold-start
  −44.7%/−36.7% claim unverified; SID collision rule not published.
- MiniOneRec is the open reproduction starting point; no public OneRec
  code/data exists.
- Fused supplements (in ship order): distilled user profile / weekly gist
  (Step-back Profiling, LaMP-style), multi-interest heads (MIND/ComiRec),
  session-intent prediction (IntentRec-style), Thompson Sampling
  exploration, LLM re-rank of the top 40 only (pointwise → pairwise →
  one daily listwise pass) with allow-list filter and deterministic
  spacing rules.
