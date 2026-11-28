# Seed Profile — EXAMPLE (v1)

> **All values in this file are EXAMPLE placeholders.** Copy it, replace
> every value with your own, and label the result SEEDED with source + date.
> Do not ship this file with the example values filled in as if they were
> a real person's profile.

## Self — core interests (EXAMPLE)

- **EXAMPLE: LLM / AI learning (0.65)**: foundational papers, generative
  recommendation, agent architecture, system design. Currently preparing
  for technical interviews.
- **EXAMPLE: Creative craft (0.60)**: short video creation, story ideas,
  viral short-form trends. Prefers visual-first, 12–20 s, hook in the
  first 2–3 seconds.
- **EXAMPLE: Music / singing (0.35)**: AI-assisted singing, music
  matching per episode.
- **EXAMPLE: Running & racket sport (0.40)**: weekly runs, adult sport
  clinic twice a week, family sport on weekends.
- **EXAMPLE: Finance / travel points, light (0.25)**: credit-card /
  hotel points optimisation, one upcoming trip.

## Family lens A — separate (EXAMPLE)

- **EXAMPLE: Chess (0.60)**: club once a week, slow-game calculation
  training, one tournament coming up.
- **EXAMPLE: Racket sport (0.40)**: academy twice a week.
- **EXAMPLE: School (0.30)**: a maths competition next spring.

## Family lens B — separate, low feed weight (EXAMPLE)

- **EXAMPLE: Early reading (0.30)**: weekly sight-word books.

## Format preferences (EXAMPLE)

- Visual-first, short: 12–20 s video / one-line hook + max 3 short
  bullets, under ~60 words per card in feed view.
- Morning habit: open once, finish the 20-item daily list, learn
  something, stop — no infinite scroll.

## Exploration (EXAMPLE)

- Adjacent only until approved: neighbouring research areas, neighbouring
  skills, creator analytics.
- Do NOT auto-add unrelated topics.

## What NOT to seed as interests (EXAMPLE)

- Home repairs, tax paperwork, admin — these are tasks, not feed
  interests. Keep them out of the daily feed unless explicitly added.
- Private data: home address, card numbers, account logins — never in
  profile/feed.

## Initial topic weights (EXAMPLE)

- Self: 0.65 / 0.60 / 0.40 / 0.35 / 0.25
- Family lens A: 0.60 / 0.40 / 0.30
- Family lens B: 0.30
- Decay: weekly ×0.92 (working memory), long-term ×0.97, short-term
  ×0.70; cap 0.70. Engagement updates: like +1.0, save +1.2,
  complete +0.8, search click +0.5, fast skip −0.6, Not interested −1.0.
