# Deployment

Repo: **muse-personal-llm-recommender-skill** (public).

## Options

| Option | What you get | Effort |
|---|---|---|
| A. Skill only | `SKILL.md` in your Muse skills folder; Muse runs the playbook for you | 1 minute |
| B. Reference server | Local Node server (`deploy/server-skeleton`), file-backed JSON store, action API | 5 minutes |
| C. Muse space | The original full implementation, deployed as a hosted space | Requires the original space (see below) |

## Option A — skill only

```bash
git clone https://github.com/mslitao/muse-personal-llm-recommender-skill.git
cp muse-personal-llm-recommender-skill/SKILL.md <your Muse skills folder>/
```

Then ask Muse to "set up my Personal Recommender" — it follows the skill,
runs the setup wizard questions, and seeds your profile.

## Option B — reference server (one command)

```bash
git clone https://github.com/mslitao/muse-personal-llm-recommender-skill.git
cd muse-personal-llm-recommender-skill
./install.sh
cd deploy/server-skeleton && npm start
# open http://localhost:3000  (GET /health, POST /actions {action, args})
```

Or with Docker:

```bash
docker compose -f deploy/docker-compose.yml up
```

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
a warning — it never invents items.

## Option C — Muse space

The original implementation is a TypeScript Hatch space (Bun, Drizzle/SQLite,
React). Its source is not in this repo and cannot be cleanly extracted as
runnable code — see "What could not be extracted" below. To deploy that
version, use the original space and follow `deploy/muse-space.md`.

## What could not be extracted (honest gaps)

- **The Muse-space source code.** The original app is one 6,187-line
  server file (`server/src/actions.ts`) plus a 2,530-line client, built
  inside the Muse hosted runtime. It depends on host-provided services
  (`ctx.inference.complete` for the LLM teacher, `ctx.tool.web_search`
  for search, managed cron) that do not exist outside that runtime.
  Copying the file out would produce code that cannot run anywhere else,
  so this package distils its behaviour (verified formulas, schemas,
  prompts, guardrails) instead of shipping un-runnable code.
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
