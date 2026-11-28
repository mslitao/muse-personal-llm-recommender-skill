# Ranker — formula + guardrails

## Formula

```
total = 0.5 × R_watch + 0.3 × R_like + 0.2 × R_save
      + diversityBonus
      − fatiguePenalty
      − imagePenalty
      + LocalBoost            (+0.10 for local items)
      + ExplorationBonus      (+0.08, with a shown reason)
      + ShortTermBoost        (from a spiking short-term topic; 0 otherwise)
```

Verified against the live implementation (its header formula). An earlier
0.35/0.20/0.15 component sum is superseded and must not be used.
R_watch / R_like / R_save are the predicted 3-tower rewards for the item;
TopicAffinity, Freshness, SearchRank, FormatFit, and SourceQuality are
the features that feed those tower predictions (defined below).
LLM re-rank (when enabled): top 40 candidates, two shuffled passes,
blended `0.6 × ranker + 0.4 × re-rank`.

Every component is shown per item in the score breakdown. No hidden
terms. Weights are ML Scientist parameters (see `SKILL.md`), changed one
at a time with a 7-day measurement.

## Component definitions

- **TopicAffinity:** the topic's effective weight (long + short, capped
  0.70) × sub-interest match (1.0 sub-interest hit, 0.7 area-only).
- **Freshness:** 1.0 published today, decaying by day; reminders score
  by days-until-date (urgent = fresh).
- **SearchRank:** normalised rank of the candidate in its search result
  (1st = 1.0, decaying).
- **FormatFit:** 1.0 when the item's format matches the slot's format
  (video slot → video), 0.7 otherwise. Entertainment items must be
  playable videos with covers and real durations — an article labelled
  entertainment scores 0 here and is dropped.
- **SourceQuality:** 1.0 allow-list tier-1 sources, 0.7 tier-2,
  0.4 unlisted (unlisted sources are not searched in the first place).
- **FatiguePenalty:** grows with how often this topic appeared in the
  last 3 feeds; 0 when the topic is fresh to the user.
- **LocalBoost:** +0.10 when the item is local (home city, local venue,
  local store stock, local event). Shown in the breakdown.
- **AgeFit:** a hard filter and a shown score for family lenses. An item
  failing age-fit for a child lens (e.g. adult competition, adult gear)
  is never recommended to that lens, even if its topic matches.
- **ImagePenalty:** −0.10 when the card has no real image. Image-less
  cards render a labelled generated tile, never a letter placeholder.

## Assembly guardrails

- Feed size 20. ≥ 5 kinds, max 3 per topic, ≥ 3 non-news,
  ≥ 2 exploration (target 3).
- Same topic ≥ 3 positions apart (≥ 2 different-topic items between),
  including the tail. If unsatisfiable, drop the lowest-scoring duplicate
  and replace with a different-topic / exploration item.
- ≥ 1 item per interest head per day; coverage shown in the feed header.
  If a head has no fresh candidate, fall back to a reminder / info /
  creator item for that interest and log the fallback — never leave a
  head empty silently.
- Entertainment slot must land a playable video item in every feed; if
  the video search returns nothing, fall back visibly (show the slot as
  "no video found today" — never silently substitute an article).
- Dedupe by URL + title against the read history (30 days) and within
  the feed itself.
- Watch % is honest by format: news = dwell seconds + open_source;
  never fake a watch %.
