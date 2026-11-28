# Exploration — Thompson Sampling + graduation / cooling

Purpose: stop the feed collapsing into the user's existing information.
Exploration generalises interests; it may openly search news, information,
or related content — not only adjacent topics.

## Slots

2–3 exploration slots per 20-item feed (target 3):

- ≥ 1 adjacent-topic item (near a live interest, e.g. a neighbouring
  research area, a neighbouring skill).
- ≥ 1 genuinely new / trending item (trending today, unrelated to any
  live interest, but not crypto and not clickbait).
- 1 flexible slot (either).

Positions: spread them out — roughly ranks 5–10 and 12–18, never bunched.
Exploration bonus (+0.08) and a reason are shown in the score breakdown
("a new topic to try", "adjacent to <interest>", "trending today").

## Thompson Sampling

Each exploration topic carries a Beta prior, updated from feedback:

```
prior: Beta(α=1, β=1) for a brand-new topic
update on like / dwell > 30 s: α += 1
update on fast skip / Not interested: β += 1
sample θ ~ Beta(α, β); pick the highest-θ topics for the slots
```

## Graduation / cooling

- **Graduate:** an exploration topic liked twice → becomes a live
  interest at weight 0.15 (origin `exploration-graduated`), with its
  own sub-interest entry. It then competes for a normal head slot.
- **Cool:** an exploration topic skipped twice → cools for 7 days
  (excluded from exploration slots, flagged in the Context Viewer).
- **Never:** exploration never replaces reminders / time-sensitive items,
  and never uses crypto or unrelated clickbait as filler.

## Long / short-term interplay

Exploration topics that graduate start as short-term topics (fast decay);
if they keep earning engagement for 30 days they become long-term.
A graduated topic that goes quiet cools like any other long-term topic
(×0.5 after 30 idle days, flagged "cooling", not deleted).
