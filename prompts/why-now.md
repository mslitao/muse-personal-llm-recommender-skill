# Why-now + feed summary templates

## Feed-view summary (per card, < 40 words)

```
<one-line hook, ~12 words>
• <short bullet, ≤ 10 words>
• <short bullet, ≤ 10 words>
• <short bullet, ≤ 10 words>   (max 3 bullets)
```

Full text only in the detail view. Title printed once per card.
No burned-in text on video cards; the caption carries the story.

## Why-now line (one line, query-aware)

Template:

```
Why now: <what changed> — <why it matters to this user, in one clause>.
```

Examples (EXAMPLE values only):

- News: "Why now: a new paper on <topic> appeared today — it answers
  the <sub-interest> question you saved last week."
- Reminder: "Why now: <event> is in <N> days — <action> closes <date>."
- Creator idea: "Why now: <trend> is rising this week — your <series>
  could ride it with a <hook>."
- Exploration: "Why now: <topic> is trending today — adjacent to your
  interest in <interest>."

Rules:

- News items must carry a why-now line (non-null). Reminder / creator
  items may mark themselves exempt explicitly — never leave the field
  silently null.
- The line must name a real trigger (a date, a publication, a trend,
  a deadline). "Because you like X" is not a why-now.
- The line is generated after ranking, from the item + the profile —
  it is the last step before assembly, not a ranking input.
