# Changelog

All notable changes to the Personal Recommender shareable package.

## [0.3.1] — Unreleased (README, mockups, discoverability)

- README rewritten for humans and for AI: one-paragraph TL;DR, a
  30-second "how it works" list, badges, keywords, and two mockup
  screenshots (`docs/feed-mockup.webp`, `docs/about-me-mockup.webp`,
  illustrative — the real UI follows the same layout).
- Suggested GitHub topics (add in repo Settings → About, the API token
  cannot set them): personal-recommender, llm-recommendation, onerec,
  recommender-system, muse, muse-skill, daily-feed,
  attention-mechanism, personal-ai, self-hosted.

## [0.3.0] — Unreleased (BOS, card templates, granular feedback)

- **BOS end-to-end.** The decoder predicts a BOS label per slot first
  (`BOS_NEWS`, `BOS_REMINDER`, `BOS_VIDEO`, `BOS_CREATOR`,
  `BOS_SUMMARY_STOCK`, `BOS_SUMMARY_LOCAL`, `BOS_INFO`), logged in the
  decoder trace; the BOS selects the card template and the
  reward-tower fusion weights, and a per-BOS bandit tunes slot weights.
- **Card-template registry.** One template per card type (news, video,
  reminder, info, creator, summary) covering size, UI scheme,
  interaction mode, and per-type learning signals; listed and editable
  in the Context/Debug view.
- **Granular negative feedback.** Skip opens a reason picker; hide /
  not relevant / already seen / bad timing affect only that one post
  (topic delta −0.01, or 0 for hide); a bad source costs −0.02. Only
  "less of this whole topic" or See less lowers the topic (−0.08 /
  −0.10). Hide / dismiss / snooze never touch topic weights, attention,
  exploration streaks, or the duration signal.
- **Source catalog.** Web search / Google News / Hacker News / YouTube
  live and on; Facebook, X, Instagram, Threads shown as coming soon,
  off by default, toggle saved for when their connectors land.
- **Reminders hub.** Compact one-line strip above the feed (count +
  next item), expanding to Today / Tomorrow / This week / Later with
  per-row calendar downloads; hub reminders are never duplicated as
  feed cards.
- **Behaviour-predicted digests.** Markets & points, local events, and
  kids & school summaries predicted from the last 14 days of
  engagement + topic weights, each with relevance and a plain-language
  reason, then filled by one live search.
- **UI copy.** "Issue" renamed to "Feed" everywhere (New feed,
  Feed #N, Past feeds); the Search tab is removed.
- **About me.** Profile and Context merged into one view with explicit
  definitions (Profile = long-term interests, the decoder's condition;
  Context = right-now activity, derived live from the event log) and
  one canonical store per concept; the debug endpoint reads the same
  synchronised weights as the profile endpoints.
- **Visualisation (presentation only).** Profile weights as two-tone
  stacked bars (solid = long-term, light = short-term, vs the 0.70
  cap); Context as a 7-day activity heat strip, attention as
  percentage bars, change log as a timeline. Backend numbers unchanged.
- All content English-only and audience-neutral; no personal data.
  Verified: JSON parses, `node --check` on touched scripts, fresh
  `./install.sh` + self-check 5/5.

## [0.2.0] — 2026-11-27 (zero-question install)

- `muse-space.json` — install manifest at the repo root: install mode
  `zero-question`, skill + space + default config + nightly job,
  neutral defaults, no keys or accounts required. A new user opens the
  repo link in Muse, says "Install the Personal Recommender, zero
  questions, use defaults", and the first feed appears.
- `scripts/self-check.mjs` — post-install self-check in plain
  language (skill loaded, config valid, profile seeded, server
  answers, first feed generated, nightly job scheduled); `--fix`
  repairs anything missing by re-running init with defaults.
- `install.sh` and `scripts/init.mjs` are zero-question by default:
  they seed neutral defaults and generate the first feed without
  asking anything, then run the self-check. The setup wizard
  (`scripts/setup.mjs`) is now optional and post-install only
  (`./install.sh --wizard`, or any time afterwards).
- `README.md` and `deploy/DEPLOYMENT.md` rewritten around the
  Muse-space install path first; manual / Docker / local-server /
  skill-only / rebuild-from-scratch paths kept as clearly secondary
  advanced alternatives.
- Honest limit, stated in `DEPLOYMENT.md`: the end-to-end Muse-space
  auto-install has not been run and verified in this workspace — it
  still needs a live test by opening the repo link in Muse.

## [0.1.0] — 2026-11-27

First shareable snapshot. Repo name decided: **muse-personal-llm-recommender-skill**
(public, MIT). Not yet pushed to GitHub — awaiting the owner's push approval.

### Added

- `SKILL.md` — Muse skill: architecture, decoder-as-agent-delegation,
  MMR, attention, 3-tower reward, exploration, read state, long/short-term
  tracking, cap 0.70, spacing, light English UI, ML Scientist role.
- `README.md` — plain-language design, quick start, daily loop, privacy.
- `schemas/` — JSON schemas for profile, event, feed item, attention,
  reward.
- `prompts/` — decoder slots + agent/tool mapping, ranker formula,
  exploration (Thompson Sampling), why-now templates, seed-profile
  questionnaire.
- `examples/seed-profile.example.md` — fill-in seed profile; every value
  marked EXAMPLE.
- `deploy/` — deployment guide, Muse-space guide, docker-compose, and a
  reference server skeleton (file-backed, no external services).
- `.github/` — bug-report / feature-request templates, PR template.
- `LICENSE` — MIT (recommended: simple, permissive, most shareable).
- `install.sh` — one-command install (Node check, config, setup wizard,
  server dependencies). `scripts/setup.mjs` — guided first-run wizard
  that seeds `profile.json` by asking a few questions.
- `config.example.json` + `config.schema.json` + `config.md` — every
  tunable parameter (feed size/slots, ranker weights, attention, reward,
  topic cap 0.70, decay rates, exploration, MMR, read state, nightly).
- `deploy/` — deployment guide, Muse-space guide, docker-compose +
  Dockerfile, reference server skeleton (file-backed, no dependencies).

### Added in this revision (audience, init, customisation)

- Neutral by default: family lenses, age-fit, and local context are now
  optional modules (`config.modules`), all off by default; the setup
  wizard asks for household context only optionally. `examples/personas.md`
  shows mixed EXAMPLE personas (28-year-old woman, 45-year-old man,
  parent, student, fitness enthusiast).
- Zero-config auto-start: `scripts/init.mjs` runs wizard + first feed end
  to end; `--skip` starts from neutral defaults. The reference server's
  search step now really works with no key: public RSS sources from
  `config.sources` (Google News RSS) feed the first feed within minutes.
- Guided customisation: `scripts/guide.mjs` (plain-language proposals,
  applied only on yes) and preset packs in `presets/` with one-tap apply
  (`scripts/apply-preset.mjs`), documented in README and SKILL.md.
- `config.sources` (public RSS/API source list) and `config.modules`.
- Setup wizard rewritten: 3 quick questions (interests, formats, minutes
  per day), no per-interest weight prompts, works with piped stdin as
  well as interactively. (The previous version exited early on piped
  input — fixed and re-tested.)

### Corrected in this revision

- Ranker formula corrected to the verified live implementation:
  `total = 0.5 × R_watch + 0.3 × R_like + 0.2 × R_save + diversityBonus
  − fatiguePenalty − imagePenalty + boosts`. An earlier 0.35/0.20
  component sum is superseded and is noted as such wherever it appears.
- Decoder slots corrected to 8 base slots (verified against the live
  implementation), with a deterministic template fallback on inference
  failure.
- All example personal data scrubbed: no names, cities, venues,
  timezones, dates, weights, or topics from the original user remain;
  every example value is marked EXAMPLE.

### Known gaps (see `deploy/DEPLOYMENT.md`)

- The reference server is a skeleton: it implements the action surface
  and the ranker, but the LLM-teacher decode step and the live search
  connectors are stubs the installer must wire to their own provider.
- The original Muse-space implementation's client/server source was not
  cleanly extractable; the package distils its behaviour, it does not
  contain its code.
- Open issues carried over from the original build: real-photo coverage
  below the 70% target on some feeds, why-now lines occasionally null,
  per-head coverage occasionally 5/6 instead of 6/6.
