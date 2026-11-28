# Deploying as a Muse space

This is the deployment path for the original full implementation. It is
documented here so the space can be rebuilt; the space source itself is
not in this repo (see `DEPLOYMENT.md` — "What could not be extracted").

## What the space is

- TypeScript Hatch space, slug `personal-recommender`, entry
  `client/dist/index.html`.
- Client: React 19 + react-query + recharts + Tailwind 4, built with
  `client/build.mjs`.
- Server: Bun 1.3.10, `@hatch/space-sdk`, Drizzle ORM 0.45.2, Zod 4.4.3.
- Storage: single SQLite/Drizzle database (`app.db`), 19 tables
  (profile, feeds, feed_items, items, events, decoder_traces,
  profile_changes, profile_versions, reward_predictions,
  exploration_topics, exploration_log, history_summaries, dpo_pairs,
  daily_metrics, param_versions, slot_weights, read_state).
  Migrations: `drizzle/0001_initial.sql` … `drizzle/0011_about_and_interest_terms.sql` (numbered in order; the last adds the About section and interest terms).
- Managed cron job: `personal-recommender-nightly-feed` — runs
  `generateFeed` with `forTomorrow=true` (schedule lives in the host's
  managed-cron config; documented default 02:00 local, ready by 07:00).

## Host-provided services the space depends on

- `ctx.inference.complete` — the LLM teacher (decode prompts, profile
  refresh, gist). Called with a Zod output schema.
- `ctx.tool.web_search` — backend search; takes a plain string query.
- Managed cron — the nightly job above.
- og:image / twitter:image enrichment for covers (4.5 s timeout,
  ≤ 128 KB head, concurrency 6; YouTube thumbnails via
  `i.ytimg.com/vi/<id>/hqdefault.jpg`).

These do not exist outside the Muse hosted runtime. That is why the
shareable package ships a reference server skeleton instead of the
space source.

## Action surface (25 actions)

applyParamChange, clearReadHistory, ensureNextBatch, generateFeed,
getAbout, getAttention, getContextArchive, getDebugContext, getFeed,
getFeedChain, getInsights, getLatestFeed, getMLState, getParamState,
getProfile, getReadHistory, listFeeds, logEvent, refreshProfile,
searchContent, searchEvents, setReadState, updateAbout, updateProfile.
Their request/response shapes are documented in `schemas/` in this repo.

## Rebuilding the space

1. Create a new fullstack space in Muse.
2. Port the schemas in `schemas/` to Drizzle tables (the 19-table list
   above is the map; `schema.ts` in the original is 354 lines).
3. Port the pipeline in `server/src/actions.ts` following `SKILL.md`
   and `prompts/` — decoder (8 base slots, two stages, MMR),
   ranker (verified formula in `prompts/ranker.md`), attention,
   3-tower reward, exploration, read state, long/short-term tracking.
4. Port the client following the UI contract in `SKILL.md` (light theme,
   all-English UI, visual-first cards, Context Viewer).
5. Add the managed cron job `personal-recommender-nightly-feed`
   calling `generateFeed` with `forTomorrow=true`.
6. Verify with a fresh feed + a rendered screenshot before sharing the
   space with anyone.
