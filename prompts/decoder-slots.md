# Decoder — slots, agent delegation, MMR, legality

Two-stage decode. Stage 1 predicts **intent + agent/tool**; stage 2 writes
the search prompt. One prompt per slot, 3 candidates per slot in parallel,
MMR selection (MMR 0.7/0.3, Jaccard > 0.85 drop). Prompts are prompt-as-SID:
they must come from the allow-list below; legality must be 100% by
construction (an off-list prompt is dropped, never searched). There are
8 base slots (verified against the live implementation): deep-dive,
fresh, revisit, light, explore, reminder/register, creator, and
local — plus explore-open / explore-new variants. On inference failure,
fall back to deterministic template prompts built from stored topic
weights (never fail the feed silently).

## BOS labels (Stage 0 — before intent)

Before intent, the decoder predicts one BOS (beginning-of-sequence)
label per slot — which card type this slot needs. The BOS selects the
card template and the reward-tower fusion weights for the item, and is
logged in the decoder trace (BOS → slot → prompt → agent/tool →
template). A per-BOS bandit tunes slot weights from feedback.

| BOS label | Card type | Reward signal |
|---|---|---|
| `BOS_NEWS` | news / deep-dive | open / dwell |
| `BOS_REMINDER` | reminder / action | Done / completion |
| `BOS_VIDEO` | entertainment video | watch completion |
| `BOS_CREATOR` | creator idea | save / use |
| `BOS_SUMMARY_STOCK` | markets & points digest | expand / dwell |
| `BOS_SUMMARY_LOCAL` | local events digest | expand / register |
| `BOS_INFO` | existing-info | open / dwell |

A BOS is conditioned on profile + session intent + time of day +
recent engagement. Every feed item carries its BOS label; the Debug
panel shows the BOS distribution per feed.

## Slot types (one prompt each, per daily batch)

| Slot | Agent / tool | Returns | Card kind |
|---|---|---|---|
| `news-deep-dive` | news search | 1–2 articles, with cover image | news |
| `fresh-trend` | news / trend search | what is new today in an interest area | news |
| `reminder` | records / calendar lookup | a dated action from the user's own records | reminder |
| `creator-idea` | idea generator | hook + beat outline | creator |
| `entertainment` | video search | a playable video, with cover + real duration | entertainment |
| `existing-info` | records / knowledge lookup | a useful fact from the user's own history | info |
| `local` | local lookup (weather, classes, events, store stock) | a local item with an action (register / book / buy / plan) | reminder or news |
| `explore-adjacent` | open search, adjacent topic | one item adjacent to a live interest | news / entertainment |
| `explore-new` | open search, trending topic | one genuinely new/trending item | news / entertainment |

Daily slot mix (20 items): scale the slots to ≥ 5 kinds, max 3 per topic,
≥ 3 non-news, ≥ 2 exploration (target 3: 1 adjacent + 1 new + 1 either).
Dynamic mix by time of day and fatigue; slot-weight bandit feedback from
yesterday's likes/completions. At least 1 slot per interest head per day
(multi-interest heads, one centroid per interest area).

## Stage 1 — intent + agent (template)

```
Given the profile (topics + long/short weights + sub-interests), the
working memory (last 7 days), and the current session timeline,
predict for slot <SLOT>:
- intent: <one line, e.g. "deep-dive on <topic>">
- agent/tool: <one of the table above>
- inputs: <what the tool needs, e.g. query terms, date range, lens>
- expected return: <what a good result looks like>
- source record: <which of the user's own records grounds this, if any>
```

## Stage 2 — prompt text (template)

```
Write a search prompt for slot <SLOT> (intent: <INTENT>, tool: <TOOL>).
- One concrete query, in the language of the source.
- Include the topic and, where relevant, the sub-interest and the
  time window (today / this week).
- No personal identifiers. No invented dates.
- Return the prompt and 2 alternates (3 candidates total).
```

## MMR selection

For each slot, take the 3 candidates, search all three in parallel, pool
candidates, then select with MMR:

```
score = 0.7 × relevance − 0.3 × max_similarity_to_already_selected
drop near-duplicates with Jaccard > 0.85
```

## Legality (prompt-as-SID)

- Every searched prompt must be on the allow-list: it must name a topic
  from the profile (or an exploration topic with a shown reason), a slot
  from the table, and a source from the configured allow-list.
- Log every prompt with its slot, agent/tool, and legality flag.
  Report Prompt-as-SID legality as a percentage; target 100%.
- Retrieval filter: exclude off-topic token matches (e.g. a crypto token
  matching a paper acronym). A candidate must match the prompt's topic
  by meaning, not by a single shared token.

## Decoder trace (shown in the Context Viewer)

Per prompt: slot, intent, agent/tool, inputs, returns, source record,
3 candidates, MMR choice, attention snapshot used, why-now line.
The trace is how the user (and the ML Scientist) debugs a bad feed.

## Public sources (starter allow-list — smoke-test each before wiring)

News: Google News RSS, BBC / Guardian / NPR / Al Jazeera / Sky RSS,
Hacker News (Firebase + Algolia), GDELT DOC 2.0 (1 req / 5 s).
Papers: arXiv API (1 req / 3 s), OpenAlex, Semantic Scholar, PubMed,
Crossref, Wikipedia. Communities: Lobsters, dev.to, Stack Exchange.
Video: YouTube channel RSS + Data API v3 (quota-limited). Weather:
Open-Meteo, NWS. Finance: SEC EDGAR, FRED. Chess: Chess.com PubAPI,
Lichess. Excluded (dead / paywalled / approval-gated): Reddit RSS/JSON,
X/Twitter, Vimeo RSS, Khan Academy API, Reuters / AP / CNN direct RSS,
BWF, Seats.aero. Verify each source live (30-minute smoke test) before
wiring it in; index-level lists are not verification.
