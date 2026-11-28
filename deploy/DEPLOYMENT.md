# Deployment

Repo: **muse-personal-llm-recommender-skill** (public, MIT).

## Option A — Install in Muse (recommended, zero questions)

This is the install. There is nothing to decide first.

**Step 1.** Open Muse and paste this:

> Install the Personal Recommender from
> https://github.com/mslitao/muse-personal-llm-recommender-skill
> — zero questions, use defaults.

**Step 2.** Done. Muse reads `muse-space.json` (the install manifest
at the repo root) and installs everything: the skill (`SKILL.md`), the
space (`personal-recommender`), the default config
(`config.example.json` → `config.json`), the nightly job
(`personal-recommender-nightly-feed`, 02:00 local, ready by 07:00),
and a neutral seeded profile. The first 20-item feed generates
automatically from public sources (Google News RSS and friends — no
key, no account). It improves from engagement after that. Nothing
leaves your machine.

What the manifest declares (`muse-space.json`):

- Install mode: `zero-question` — no prompt, no wizard, no choices.
- Defaults: neutral profile (one topic, General learning, weight 0.5;
  no age, gender, household, or life-stage assumptions), public RSS
  sources only, 20-item feed, all optional modules off (family lenses,
  age-fit, local context), light theme, English UI.
- Requires: no keys, no accounts. (Node ≥ 18 is needed only for the
  reference-server path below, not for the Muse-space path.)
- Post-install check: `scripts/self-check.mjs --fix`.

If anything looks wrong after install, run the self-check:

```bash
node scripts/self-check.mjs --fix
```

It verifies — in plain language — that the skill is loaded, the config
is present and valid, the profile is seeded, the server answers, the
first feed was generated, and the nightly job is scheduled, and it
repairs anything missing (re-running init with defaults).

Customisation is always post-install and always optional: the setup
wizard (`node scripts/setup.mjs`), the guided flow
(`node scripts/guide.mjs`), or a preset in one tap
(`node scripts/apply-preset.mjs <news-reader|video-creator|parent|student|fitness>`).
See the README section "Customise it".

## Option B — Install on your own machine (also zero questions)

```bash
git clone https://github.com/mslitao/muse-personal-llm-recommender-skill.git
cd muse-personal-llm-recommender-skill
./install.sh
```

Or without cloning first:

```bash
curl -fsSL https://raw.githubusercontent.com/mslitao/muse-personal-llm-recommender-skill/main/install.sh | bash
```

It asks nothing: checks Node ≥ 18, copies `config.example.json` →
`config.json`, seeds a neutral SEEDED `profile.json`, starts the
reference server, generates the first feed automatically, then runs
the self-check and reports PASS/FAIL per item. To answer the setup
questions instead (optional, post-install style):
`./install.sh --wizard`, or any time afterwards: `node scripts/setup.mjs`.

Then start the reference server any time:

```bash
cd deploy/server-skeleton && npm start
# open http://localhost:3000  (GET /health, POST /actions {action, args})
```

## Option C — Skill only (advanced)

```bash
git clone https://github.com/mslitao/muse-personal-llm-recommender-skill.git
cp muse-personal-llm-recommender-skill/SKILL.md <your Muse skills folder>/
```

Then ask Muse to "set up my Personal Recommender" — it follows the
skill. This is the manual version of Option A: same defaults, but you
drive each step yourself.

## Option D — Docker (advanced)

```bash
docker compose -f deploy/docker-compose.yml up
```

Same reference server as Option B, containerised. Still zero
questions: it uses the same defaults and seeds the same neutral
profile on first run.

## What the reference server can and cannot do

The server is a skeleton with a working ranker, profile, events, read
state, and feed assembly. Two steps are stubs you must wire to your own
provider (clearly marked `[stub]` in `server.mjs`):

1. `decodePrompts()` — the LLM-teacher decode (two stages, 3 candidates
   per slot, MMR). Replace with a call to your LLM provider, following
   `prompts/decoder-slots.md`.
2. `searchOne(prompt)` — live search. Replace with your RSS / API /
   search provider, following the source allow-list in
   `prompts/decoder-slots.md`.

Until those two are wired, `generateFeed` returns an empty feed and logs
a warning — it never invents items. The skill-only / Muse-space paths
provide those steps (the hosted runtime supplies the LLM teacher and
search).

## Option E — Rebuild the Muse space from scratch (advanced)

The original implementation is a TypeScript Hatch space (Bun,
Drizzle/SQLite, React). Its source is not in this repo and cannot be
cleanly extracted as runnable code — see "What could not be extracted"
below. To deploy that version, use the original space and follow
`deploy/muse-space.md`. Most users should use Option A instead: the
manifest + skill give Muse everything it needs to install the space
without rebuilding it by hand.

## What could not be extracted (honest gaps)

- **The Muse-space source code.** The original app is one 6,187-line
  server file (`server/src/actions.ts`) plus a 2,530-line client, built
  inside the Muse hosted runtime. It depends on host-provided services
  (`ctx.inference.complete` for the LLM teacher, `ctx.tool.web_search`
  for search, managed cron) that do not exist outside that runtime.
  Copying the file out would produce code that cannot run anywhere else,
  so this package distils its behaviour (verified formulas, schemas,
  prompts, guardrails) instead of shipping un-runnable code. The
  zero-question install in Option A does not claim to copy that source:
  it installs the skill + the manifest, and Muse builds the space from
  them. That end-to-end Muse-space auto-install has **not** been run
  and verified in this workspace — it is the one step that still needs
  a live test by opening the repo link in Muse and following the prompt.
- **Exact constants the inspection could not read.** The inspection read
  only the first 120 lines of the 6,187-line server file. Unverified:
  the exact MMR lambda numeric value, the attention softmax tau, and
  the slot-mix / bandit constants. `config.example.json` carries the
  values the design documents state (MMR 0.7/0.3, tau 1.0); treat them
  as the documented defaults, not as verbatim-extracted constants.
- **Cron schedule.** Only the job name (`personal-recommender-nightly-feed`)
  is in the repo; the schedule lives in Hatch managed-cron config.
  This package documents it as "02:00 local, ready by 07:00" — the
  documented default, not a verified cron expression.
- **Live data.** The original database (57 feeds, ~1,420 events, 66+
  profile versions) is the original user's data and is not included,
  by design. A new install starts empty and seeds from the new user's
  own records.
- **Open issues carried over.** Real-photo coverage below the 70% target
  on some feeds; why-now lines occasionally null; per-head coverage
  occasionally 5/6 instead of 6/6. These are tracked as known issues in
  `CHANGELOG.md` and as follow-ups, not hidden.

## Data storage

- Reference server: local JSON files in `deploy/server-skeleton/data/`.
- Muse space: a single SQLite/Drizzle database (`app.db`), append-only
  events, items deduped by URL, one profile row. Nothing leaves the host.
