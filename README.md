# Personal Recommender — `muse-personal-llm-recommender-skill`

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Install: zero questions](https://img.shields.io/badge/install-zero%20questions-brightgreen.svg)](#install-in-muse--zero-questions)
[![Feed: 20 items / day](https://img.shields.io/badge/feed-20%20items%2Fday-blue.svg)](#the-daily-loop)

> **Your own personal recommender, in one line:** a daily feed of 20 things
> worth your time — news, videos, reminders, ideas, and summaries — picked
> for you alone by an LLM that learns from what you actually watch, like,
> and skip. No model training, no crowd data, no ads, no tracking. You are
> the only user, and your data never leaves your machine.

Repo: **muse-personal-llm-recommender-skill** (public, MIT). Install it with
one command (below) and it works for anyone — all personalisation comes
from your own seeded profile, nothing about the original user is baked in.

**Keywords:** personal recommender, LLM recommendation, OneRec, recommender
system, daily feed, attention mechanism, reward model, exploration, Muse
skill, self-hosted, single-user AI.

## What it looks like

*Mockups (illustrative — the real UI follows the same layout, light theme,
English text):*

| Daily feed | About me |
|---|---|
| ![Daily feed mockup — reminders strip on top, news / video / creator-idea cards with photos](docs/feed-mockup.webp) | ![About me mockup — Profile interest bars and 7-day Context activity strip](docs/about-me-mockup.webp) |
| Reminders on top, then photo cards: news, video, creator ideas. | Your long-term interests as bars; your recent activity as a 7-day strip. |

An LLM acts as the **teacher**: it encodes your engagement into a profile,
decodes that profile into a handful of search prompts (each prompt also
predicts *which agent/tool* should run it), each prompt triggers a backend
search, and a small transparent ranker — yours alone — assembles a daily
must-watch / must-read feed of about 20 items.

**How it works, in 30 seconds:**

1. **You engage** — watch, like, save, skip. Every action is an event.
2. **It encodes** — events become topic weights (long-term vs short-term).
3. **It decodes** — a BOS label picks the card type first (`BOS_NEWS`,
   `BOS_VIDEO`, `BOS_REMINDER` …), then a search prompt is written.
4. **It searches & ranks** — each prompt runs one backend search; a
   transparent weighted ranker assembles 20 items, spaced so similar
   topics never sit together.
5. **You engage again** — and the loop repeats. Hiding one post never
   kills its whole topic; only "less of this topic" does that.

Inspired by [OneRec](https://arxiv.org/abs/2502.18965) (Deng et al.,
Kuaishou, 2025) and OneRec-V2 (arXiv:2508.20900), re-implemented at
single-user scale: the generative session idea, prompt-as-SID, duration-aware
reward shaping, and iterative preference alignment are kept; the MoE, the
learned reward model, and the billion-user serving stack are replaced by an
LLM teacher + a weighted ranker you can read.

> **Status: v0.3.0.** This snapshot ships a Muse skill, JSON schemas,
> decoder/ranker prompt templates, a reference server skeleton, BOS
> decoding, a card-template registry, granular feedback, a reminders
> hub, behaviour-predicted digests, and a zero-question install. The
> full Muse-space implementation it was distilled from is not yet
> extractable as runnable code (see
> [`deploy/DEPLOYMENT.md`](deploy/DEPLOYMENT.md#what-could-not-be-extracted) —
> the honest gaps are listed there).

> **Install in Muse — zero questions.** Give Muse this link and say:
> "Install the Personal Recommender, zero questions, use defaults."
> Muse reads `muse-space.json`, installs the skill + space + default
> config + nightly job, seeds a neutral profile, and your first feed
> appears. No questions, no keys, no accounts. Verify any install with
> `node scripts/self-check.mjs` (add `--fix` to repair it).

## Install in Muse — zero questions

This is the install. There is nothing to decide first.

**Step 1.** Open Muse and paste this:

> Install the Personal Recommender from
> https://github.com/mslitao/muse-personal-llm-recommender-skill
> — zero questions, use defaults.

**Step 2.** Done. Muse installs everything from `muse-space.json`:
the skill (`SKILL.md`), the space (`personal-recommender`), the default
config (`config.example.json` → `config.json`), the nightly job
(`personal-recommender-nightly-feed`, 02:00 local, ready by 07:00),
and a neutral seeded profile. Your first 20-item feed generates
automatically from public sources (Google News RSS and friends — no
key, no account). It improves from your engagement after that. Nothing
leaves your machine.

The defaults are genuinely zero-config: a neutral profile (one topic,
General learning, weight 0.5 — it assumes nothing about your age,
gender, household, or life stage), public RSS sources only, 20-item
feed, and all optional modules off (family lenses, age-fit, local
context). Customise afterwards, at your own pace: answer the setup
wizard (`node scripts/setup.mjs`), run the guided flow
(`node scripts/guide.mjs`), or apply a preset in one tap
(`node scripts/apply-preset.mjs <name>`) — see
[Customise it](#customise-it--presets-and-guided-help).

If anything looks wrong after install, run the self-check:

```bash
node scripts/self-check.mjs --fix
```

It verifies — in plain language — that the skill is loaded, the config
is present and valid, the profile is seeded, the server answers, the
first feed was generated, and the nightly job is scheduled, and it
repairs anything missing (re-running init with defaults).

## Install on your own machine — also zero questions

For everyone — any gender, any age, any life stage. The default profile
is neutral: it assumes nothing about you. Family lenses, age-fit, and
local context are optional modules, off by default (see
[Optional modules](#optional-modules)).

```bash
git clone https://github.com/mslitao/muse-personal-llm-recommender-skill.git
cd muse-personal-llm-recommender-skill
./install.sh
```

Or without cloning first:

```bash
curl -fsSL https://raw.githubusercontent.com/mslitao/muse-personal-llm-recommender-skill/main/install.sh | bash
```

That is the whole install. It asks nothing: the installer checks Node
≥ 18, copies `config.example.json` → `config.json` (defaults — every
weight, slot count, decay rate, and cap is tunable there; see
`config.md`), seeds a neutral labelled SEEDED `profile.json`, starts
the reference server, and **your first feed generates automatically
within minutes**, from sensible defaults + public sources. Then it runs
the self-check and reports PASS/FAIL per item.

Want to answer the setup questions instead? They are optional, and
only ever post-install:

```bash
./install.sh --wizard
```

Or any time afterwards:

```bash
node scripts/setup.mjs
```

You can customise everything afterwards (below).

## Customise it — presets and guided help

You can edit anything directly: interests and weights in the Context
Viewer or `profile.json`, slots and weights in `config.json`, sources in
`config.json` → `sources`, theme and content language in `config.json` →
`ui`. If you don't know how to customise, two helpers do it for you:

**Preset packs — one tap.** `node scripts/apply-preset.mjs <name>`
(`--replace` to start from the preset instead of adding to your topics):

| Preset | For | What it does |
|---|---|---|
| `news-reader` | Staying informed in 20 min/day | World news, tech, science, long reads |
| `video-creator` | Making short videos | Trends, tools, storytelling, analytics |
| `parent` | Family life | Kids' activities, school, outings — turns on family lenses + age-fit + local |
| `student` | Studying | Study techniques, papers, free courses, career |
| `fitness` | Training | Plans, nutrition, running, local classes — turns on local |

**Guided customisation.** `node scripts/guide.mjs` reads your profile
+ engagement and proposes changes in plain language, one at a time —
"You seem to like X — want more of it?", "You keep skipping Y — want
less of it?", "Try preset Z?", "Turn on the local module?" — and applies
only the ones you accept. Run it any time; run it again after a few days
and it proposes new things.

Example starting points for different people live in
`examples/personas.md` (a 28-year-old woman, a 45-year-old man, a
parent, a student, a fitness enthusiast) — all EXAMPLES, none of them
is the default.

## Optional modules

| Module | Default | Meaning |
|---|---|---|
| Family lenses | off | Separate lenses (e.g. for a child) with their own topics. |
| Age-fit filter | off | An item failing age-fit for a lens is never recommended to it. |
| Local context | off | Nearby events, classes, store stock; +0.10 LocalBoost. |

Turn a module on in the wizard (question 4), with a preset, or in
`config.json` → `modules`. Turning one off never deletes topics.

1. **Install the skill (optional, skill-only mode).** Copy `SKILL.md`
   into your Muse skills folder, or point your Muse at this repo. The
   skill is the playbook: architecture, decoder, ranker, attention,
   reward, exploration, read state, long/short-term tracking.
2. **Seed your profile.** The zero-question install does this for you
   (neutral defaults, labelled SEEDED). Or copy
   `examples/seed-profile.example.md` to `profile.md` and fill it in
   from *your own* records. No profile ships with real data; every
   example value is marked EXAMPLE. See
   [Seeding your profile](#seeding-your-profile).
3. **Run the reference server** (optional, for the feed UI):
   `cd deploy/server-skeleton && npm start`, then open
   `http://localhost:3000`. It stores everything in local JSON files.
   Or deploy as a Muse space — see `deploy/muse-space.md`.
4. **Use it for a week.** Swipe / open / like / save / skip. The profile
   updates on every engagement. After 7 days the ML Scientist section of
   the skill tells you which single parameter to tune, and how to measure
   whether the change helped.

## How it works (plain language)

```
collect → encode → decode → search → rank → daily feed → engage → repeat
```

- **Collect.** Every engagement is an event: view, dwell seconds, like,
  save, skip, search, open. Nothing else is collected.
- **Encode.** Each event becomes a vector: topic + format + action strength
  × recency decay. Strengths: save +1.2, like +1.0, complete watch +0.8,
  search click +0.5, dwell > 30 s +0.3, fast skip (< 2 s) −0.6,
  Not interested −1.0.
- **Decode (BOS first, then two stages).** First predict a BOS label
  per slot — which card type this slot needs (`BOS_NEWS`,
  `BOS_REMINDER`, `BOS_VIDEO`, `BOS_CREATOR`, `BOS_SUMMARY_STOCK`,
  `BOS_SUMMARY_LOCAL`, `BOS_INFO`) — from profile + session intent +
  time of day + recent engagement. The BOS picks the card template and
  the reward weights, and is logged in the decoder trace. Then predict
  *intent + agent/tool* for each slot (news search, reminder lookup,
  creator-idea generator, video search, local lookup …), then write
  the search prompt. One prompt per slot, 3 candidates per slot in
  parallel, MMR selection (0.7 × relevance − 0.3 × max similarity;
  near-duplicates with Jaccard > 0.85 dropped). Prompts are the
  system's "semantic IDs": they must come from an allow-list of legal
  prompts (legality 100% by construction) — see
  `prompts/decoder-slots.md`.
- **Card templates.** One template per card type (news, video, reminder,
  info, creator, summary) covering size, UI, interactions, and
  per-type learning signals. A dislike of one card never rejects its
  whole vertical: Skip asks why, and only "less of this whole topic"
  lowers the topic.
- **Sources.** Google News / Hacker News / YouTube are live.
  Facebook, X, Instagram, Threads are listed as coming soon, off by
  default, toggled on only when their connectors exist.
- **Reminders hub.** A one-line strip above the feed (count + next
  item) expands to Today / Tomorrow / This week / Later, with calendar
  downloads. Reminders in the hub never also appear as feed cards.
- **Digests.** Markets & points, local events, and kids & school
  summaries are predicted from your last 14 days of engagement, each
  with a relevance score and a plain-language reason, then filled by
  one live search.
- **About me.** Profile and Context are one view, not two tabs.
  Profile = long-term interests (the decoder's condition); Context =
  right-now activity (derived live from what you did). Weights render
  as two-tone bars (solid = long-term, light = short-term); Context
  renders as a 7-day activity strip and a change-log timeline.
- **Rank.** Transparent score, shown per item (verified against the
  live implementation; an earlier 0.35/0.20 component sum is superseded):
  `total = 0.5 × R_watch + 0.3 × R_like + 0.2 × R_save
  + diversityBonus − fatiguePenalty − imagePenalty`,
  where R_watch / R_like / R_save are the predicted 3-tower rewards,
  plus LocalBoost (+0.10), short-term boost, and exploration bonus
  (+0.08). TopicAffinity, Freshness, SearchRank, FormatFit, and
  SourceQuality feed the tower predictions (see `prompts/ranker.md`).
  Same topic at least 3 positions apart; max 2–3 per topic; at least
  1 exploration item per feed.
- **Reward (explicit 3-tower model).** `R = 0.5 × watch + 0.3 × like
  + 0.2 × save + diversity bonus − fatigue penalty`, with
  duration-aware shaping kept verbatim from OneRec-V2 (log-bucket duration,
  within-bucket percentile, +1 top-quartile / −1 explicit dislike / 0 else)
  and online update `w += 0.05 × (actual − predicted)`.
- **Attention.** `score = cosine(intent, event topic) × recency
  (0.92/week, ×1.5 last 24 h) × action strength × format match
  (1.0 same / 0.7 different)`, softmax τ = 1.0 over the top 50 events,
  top 5–8 shown as percentages, with topic / format / recency heads.
- **Exploration.** 2–3 slots per 20-item feed: at least 1 adjacent-topic
  and at least 1 genuinely new/trending item. Thompson Sampling over
  Beta priors; liked twice → graduates to a live interest at weight 0.15;
  skipped twice → cools for 7 days. Exploration never replaces
  reminders / time-sensitive items.
- **Read state.** Opened items leave the feed and move to Read history;
  the candidate pool excludes anything read in the last 30 days
  (dedupe by URL + title). Reminders are exempt: a read reminder stays
  until its date passes or you mark it Done / Dismiss.
- **Long-term vs short-term.** Every topic carries both weights.
  Long-term: stable > 30 days, slow decay (weekly ×0.97). Short-term:
  spike in the last 7 days, fast decay (weekly ×0.70, expires after
  14 idle days). Short-term can boost freshness but never displace a
  long-term head and never push a topic over the 0.70 cap.

## The daily loop

- **Feed size:** 20 items per daily batch. Content types: news/deep-dive,
  fresh, reminder/action, creator idea, entertainment/funny video,
  existing-info. At least 1 item per interest area per day (coverage
  shown as e.g. "6/6 interests covered").
- **Pre-fetch:** the next batch is generated while you are watching
  (on open, and when 3 items remain). No daily continuation cap — keep
  scrolling, batches keep generating.
- **Expiry:** unwatched generated items expire after 24 h (news) and are
  regenerated, with a stale banner.
- **Nightly job:** generates tomorrow's feed (default 02:00 local,
  ready by 07:00). Manual generation in week 1; auto after 3 consecutive
  manual successes.
- **Feedback:** Like / Save / Not interested / See more / See less per
  card. See more: +0.10 topic weight (cap 0.70), at least 1 extra item of
  that topic next batch. See less: −0.10 (floor 0), topic suppressed next
  batch; twice in 7 days cools it 7 days.

## Seeding your profile

Your profile is **yours** — it is built from your own records, not from
anyone else's. The seed file is a starting point, clearly labelled SEEDED,
and every seeded line is editable/deletable in the UI.

1. Copy `examples/seed-profile.example.md` → `profile.md`.
2. Replace every `EXAMPLE` value with your own: your interest areas
   (with weights 0–0.70), sub-interests (2–4 per area, with evidence),
   family lenses (separate — do not mix a child's interests into your
   feed), local context (home city, timezone, venues, kids' ages/grades),
   and what is **not** an interest (tasks, paperwork, chores — these are
   reminders, not feed topics).
3. Never put private identifiers in the profile: no home address, card
   numbers, logins, account IDs, or government IDs. The profile is
   designed to be portable; keep it that way.
4. The Context Viewer shows the whole profile in human-readable form
   (static profile, long-term memory, working memory last 7 days, current
   session timeline, attention snapshot, change log), searchable and
   exportable as JSON. If a line is wrong, correct it there — corrections
   survive refreshes (origin `user-corrected`).

## What data stays local

- All engagement events, profile weights, read history, and context
  archives live in local files (reference server: `data/`; Muse space:
  the space's own storage). Nothing is sent to a third-party analytics
  service.
- Searches go to the public sources you configure (RSS, arXiv, YouTube,
  etc. — see the source list in `prompts/decoder-slots.md`). No search
  query contains your name, address, or identifiers.
- There is no multi-user mode, no sharing, no account system. One user,
  one profile, one feed.

## Configuration

Everything tunable lives in `config.json` (copy of `config.example.json`):
feed size and slot counts, ranker weights, attention parameters, reward
strengths and update rate, topic cap (0.70) and decay rates, exploration
reserve and Thompson priors, decoder MMR, read-state exclusion, nightly
schedule, UI language/theme. Documented field by field in `config.md`
and validated by `config.schema.json`. Change one parameter at a time
and measure for 7 days before changing another.

## Troubleshooting

- **"node is not installed" / node too old** — install Node.js 18+ from
  https://nodejs.org/ and run `./install.sh` again.
- **"no profile.json found"** — run `node scripts/setup.mjs` (the wizard),
  or copy `examples/seed-profile.example.md` to `profile.json` and fill it in.
- **"no config.json found"** — run `./install.sh`, or
  `cp config.example.json config.json`.
- **Feed comes back empty** — the reference server's decode and search
  steps are stubs until you wire your own LLM/search provider (see
  `deploy/DEPLOYMENT.md`). The server logs a `[stub]` warning; it never
  invents items. The skill-only / Muse-space paths provide those steps.
- **A topic is stuck at 0.70** — that is the cap working as designed.
  Lower the cap in `config.json` only if you understand the trade-off,
  and log the change.
- **Feed feels repetitive** — check exploration is on (`config.json`
  `exploration.reserve` ≥ 2) and that read state is excluding read items;
  see `SKILL.md` > ML Scientist role before tuning weights.
- **Something looks wrong in the profile** — open the Context Viewer,
  correct the line there; corrections survive refreshes
  (origin `user-corrected`).

## Repo layout

```
README.md                  this file (repo: muse-personal-llm-recommender-skill)
muse-space.json            zero-question install manifest for Muse (skill + space + config + nightly job)
install.sh                 one-command install, zero questions (checks Node, writes config, seeds defaults, first feed, self-check)
config.example.json        all tunable parameters (copy to config.json)
config.schema.json         validation for config.json
config.md                  what each parameter does
scripts/setup.mjs          setup wizard — optional, post-install only (3 quick questions)
scripts/init.mjs           one-command init: defaults + first feed, end to end (--wizard to ask questions)
scripts/self-check.mjs     post-install self-check — PASS/FAIL per item, --fix repairs automatically
scripts/guide.mjs          guided customisation — proposes changes, you accept
scripts/apply-preset.mjs   one-tap preset apply
presets/                   preset packs: news-reader, video-creator, parent, student, fitness
examples/personas.md       EXAMPLE personas (mixed ages/genders/life stages)
SKILL.md                   the Muse skill (the playbook)
CHANGELOG.md               version history
LICENSE                    MIT
examples/
  seed-profile.example.md  fill-in seed profile (all values are EXAMPLES)
schemas/
  profile.schema.json      profile / topic weights / lenses
  event.schema.json        engagement events
  feed-item.schema.json    ranked feed items
  attention.schema.json    attention snapshot
  reward.schema.json       3-tower reward log
prompts/
  decoder-slots.md         slot types, agent/tool mapping, MMR, legality
  ranker.md                ranker formula + guardrails
  exploration.md           Thompson Sampling + graduation/cooling
  why-now.md               why-now / summary templates
  seed-profile-template.md the seed-profile questionnaire
deploy/
  DEPLOYMENT.md            deployment options + honest extraction gaps
  muse-space.md            deploying as a Muse space
  docker-compose.yml       reference server + (optional) file store
  server-skeleton/         minimal Node reference implementation
.github/
  ISSUE_TEMPLATE/          bug report / feature request
  pull_request_template.md
```

## Design decisions (locked)

- Feed size 20 (supersedes an earlier 12). Slots scale to ≥ 5 content
  types, max 3 per topic, ≥ 3 non-news, ≥ 2 exploration (target 3).
- Topic weight cap 0.70; attention top-1 cap 60%. One parameter changed
  at a time, bounded step, 7-day measurement (good-day rate primary),
  revert if it does not help — parameter log in the Debug panel.
- UI: light, fresh theme; all UI text in English (source content keeps
  its original language); visual-first cards (Xiaohongshu-style
  waterfall, large cover, short title); feed-view summary = one-line hook
  (~12 words) + ≤ 3 short bullets, < 40 words per card; full text only
  in detail view; ≥ 70% real-photo coverage target; title printed once.
- Reminders are grounded in real dates from your own records — never
  invent a competition date, class time, or deadline.
- No training a full model. The LLM is the teacher; your decoder is
  prompt templates + search + a weighted ranker.

## Further reading

- OneRec: Deng et al., arXiv:2502.18965 (v1, Feb 2025) and the
  Technical Report arXiv:2506.13695.
- OneRec-V2: arXiv:2508.20900. MiniOneRec is the open reproduction
  starting point (no public OneRec code/data exists).
- The research notes this package was distilled from are summarised in
  `SKILL.md` § References; the full reports live in the original
  research workspace and are not bundled here (they contain the
  original user's data).

## License

MIT — see `LICENSE`. Use it, fork it, adapt it to your own life.
