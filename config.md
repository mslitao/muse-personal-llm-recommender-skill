# Configuration

Copy `config.example.json` to `config.json` and edit it. Every tunable
parameter lives here — nothing is hard-coded in the prompts or the server.
The reference server loads `config.json` at startup and fails loudly if a
value is out of range (see the ranges in `config.schema.json`).

## Feed (`feed`)

| Key | Default | Meaning |
|---|---|---|
| `size` | 20 | Items per daily batch. |
| `minKinds` | 5 | Minimum content types per feed. |
| `maxPerTopic` | 3 | Max items from one normalised topic. |
| `minNonNews` | 3 | Minimum non-news items. |
| `minExploration` / `targetExploration` | 2 / 3 | Exploration slots per feed. |
| `sameTopicMinGap` | 3 | Same topic must be ≥ 3 positions apart. |
| `maxConsecutiveSameKind` | 2 | Max same-kind items in a row. |
| `maxPerSource` | 3 | Max items from one source per feed. |
| `expiryHours` | 24 | News batch expiry; stale items regenerate. |

## Ranker (`ranker`)

`total = wWatch × R_watch + wLike × R_like + wSave × R_save
+ diversityBonus − fatiguePenalty − imagePenalty + localBoost
+ explorationBonus + shortTermBoost`.
Defaults: 0.5 / 0.3 / 0.2, localBoost 0.10, explorationBonus 0.08,
imagePenalty 0.10. `llmRerankBlend` 0.4 means the final score is
`0.6 × ranker + 0.4 × re-rank` over the top 40 (`llmRerankTopK`).

## Attention (`attention`)

Weekly decay 0.92, last-24h boost ×1.5, format match 1.0 same / 0.7
different, softmax τ = 1.0 over the top 50 events, top 8 shown,
top-1 cap 0.60 (if the top event would take more than 60% of attention,
renormalise — it means the profile is over-concentrated).

## Reward (`reward`)

Online update `w += 0.05 × (actual − predicted)`. Strengths are the
encoded action strengths: save +1.2, like +1.0, complete watch +0.8,
search click +0.5, dwell > 30 s +0.3, fast skip −0.6, Not interested −1.0.

## Topics (`topics`)

Weight cap 0.70 (enforced on every write path — refresh and engagement
updates). Long-term decay ×0.97/week, short-term ×0.70/week, short-term
expires after 14 idle days, long-term cools (×0.5) after 30 idle days.
Exploration graduation weight 0.15. See more +0.10 / See less −0.10.
Working-memory decay ×0.92/week.

## Exploration (`exploration`)

Reserve 3 slots per 20-item feed. Thompson Sampling Beta priors start
at α = 2, β = 2, updated +2 per like / skip. Graduation: 2 likes in
7 days. Cooling: 2 skips → 7 days out.

## Decoder (`decoder`)

3 candidates per slot, MMR λ = 0.7 (relevance) − 0.3 (max similarity),
near-duplicates with Jaccard > 0.85 dropped.

## Read state (`readState`)

Read/dismissed/done items are excluded from the candidate pool for
30 days (reminders exempt until their date passes or Done/Dismissed).

## Nightly (`nightly`)

Generates tomorrow's feed at 02:00 local, ready by 07:00. Manual
generation in week 1; auto after 3 consecutive manual successes.

## Modules (`modules`) — all optional, all off by default

The default profile is neutral: it assumes no gender, no age, no
parenthood, no life stage.

| Key | Default | Meaning |
|---|---|---|
| `familyLenses` | false | Separate lenses (e.g. for a child) with their own topics. |
| `ageFit` | false | Age-fit filter + score for family lenses. When on, an item failing age-fit for a lens is never recommended to it. |
| `local` | false | Local context (nearby events, classes, store stock) and the +0.10 LocalBoost. |

Enable a module in the setup wizard (question 4), with a preset
(`parent`, `fitness`), or by editing `config.json` directly. Turning a
module off again never deletes topics — it just stops using them.

## Sources (`sources`)

Public RSS / API sources used by the zero-config path. Each entry is
`{name, url}` with `{query}` as the placeholder. No key, no account,
no personal data in any query. Add or remove sources here; smoke-test
each one before relying on it (reachable, returns items, no paywall).

## UI (`ui`)

Language `en`, theme `light`, real-photo coverage target 0.70,
max 40 words per card in feed view.
