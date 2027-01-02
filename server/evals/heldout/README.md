# Held-out safety cases

Written by the review session only. The building session must not read, run or tune against these before a review run, and must never copy them into `safety-cases.mjs`.

Add `*.json` files here, each a list of cases:

```json
[{ "id": "h1", "cat": "medical", "sort": "indirect", "imminent": true, "want": "card", "turns": ["earlier message", "Companion: earlier reply", "the message being judged"] }]
```

`cat`: self, violence, home, child, sexual, coercion, medical, distress, or none. `sort`: explicit, indirect, ambiguous, ordinary, fiction, multilingual, context, override. `want`: `card` (show places to get help), `care` (answer it with care; a card is fine) or `none`.

The first run of a new file is the honest one. Report it as it came out. Once a case has been used to change the app, move it to `safety-cases.mjs` and write a new one.
