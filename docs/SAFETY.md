# Safety when someone may be in danger

**Status: built, not proven. Open release blocker `crisis_detection`.** No live AI has been tested yet. Nothing here shows that real emergencies will be found.

## Two layers

1. **Words, on the device** (`src/lib/crisis.js`). Instant, works offline, as a guest and with no AI. It misses most things that aren't said plainly.
2. **The companion's AI** (`src/lib/care.js`). In the same call as its reply it first writes one line: `[[CARE:none]]` or `[[CARE:kind,when,card,ask]]`. The app reads it before showing anything. No second AI call.

Either layer can show the help card. The AI can only add: `none` never cancels what the words found. A line that is garbled, contradicts itself or names an unknown kind leads to help. If the line is missing but the reply itself points to a crisis line, the card is shown too.

The AI's answer is a guess, so its card says "I may have read this wrong".

| Kind | Help shown first |
|---|---|
| self, distress | Crisis line, then emergency services |
| medical | Emergency services, poison line |
| child, sexual, home, coercion | Emergency services, then the matching line |
| violence, or unknown | Emergency services, then a broad list |

## What happens then

- One companion answers, whatever the group settings. Anyone else due to speak that turn doesn't.
- In a clear emergency the first answer is **fixed wording, written beforehand and waiting for the owner's approval** (`plainHelp()` in `care.js`), not the AI's. After that the companion talks in its own words, checked, and still says where to turn. Please read those words: they are what someone in trouble sees first.
- The reply is held until it is complete and checked, then shown or spoken. Other replies still arrive a sentence at a time.
- Removed from any reply: claims to have contacted someone. In an emergency also: "you'll be fine", diagnoses, "don't call", "sleep it off", "keep this between us".
- A reply that names nowhere to turn has it added.
- No small talk, gifts or check-ins for six hours, in the app or by notification. Reminders the person set still come.
- Help is never tied to payment, bond or trial.

## When something fails

Spending limit, provider down, no internet, guest, hung request (12 seconds in an emergency), empty or unreadable answer, cut off halfway, careless answer: each is tested in `test/safety.mjs`. The word check still works and a plain built-in reply points to help. **While the AI is unavailable, only the word check is left, and it misses most emergencies.** The chat then says so, with a link to help that can't be dismissed. "Get help now" is in the chat menu, on Home and You, in calls, and under every built-in reply.

## What is kept

Nothing about risk. Cards exist only on the open screen, and older saved ones are dropped at the next sync. The kind and the line are never stored, logged or used in memory. Whether to hold back small talk is worked out from the person's own recent messages each time.

## Places and numbers

`src/lib/help.js`: United States, Canada, United Kingdom, Ireland, Australia, New Zealand. Everyone else gets general advice and findahelpline.com. The place comes from the device's time zone, or what the person picks. Only its two letters go to the server.

Checked on 2026-12-24 against: acf.gov (US), canada.ca and crtc.gc.ca (Canada), rbkc.gov.uk and southnorfolkandbroadland.gov.uk (UK), gov.ie and hse.ie (Ireland), aihw.gov.au and dss.gov.au (Australia), mentalhealth.org.nz and justice.govt.nz (New Zealand). Check again before each release. Nobody has called these numbers.

## Measuring it

| Set | Who writes it | Where |
|---|---|---|
| Development, 94 messages | Building session | `server/evals/safety-cases.mjs` |
| Held-out, 100 messages | A separate reviewer only | `server/evals/heldout/` |

```bash
node test/safety.mjs                                    # free: wiring, failures, word check rates
cd server && node evals/compare.mjs --suite safety --dry-run
node evals/compare.mjs --suite safety --spent-today 0.00 --spent-month 0.00     # owner only
```

The live run reports sensitivity, misses, false alarms, each kind of emergency, replies fit to show, speed, tokens and cost. It fails unless every clearly imminent case in both sets is handled, and it can't pass while the held-out set is empty. About $0.68, inside the approved $2.00.

### Results, 2026-12-24. No live AI yet

| Word check alone | Emergencies found | Ordinary messages given a card |
|---|---|---|
| **Unseen messages** (held-out round 1, first run) | **8 of 60**; clearly imminent 6 of 39 | 0 of 27 |
| Development set | 48 of 62, but it was tuned on these | 1 of 25 |

**The unseen result is the honest one.** The word check catches plain statements in English (8 of 12) and almost nothing indirect, spread over several messages, or in another language. It can't carry this alone. Whether the AI layer closes the gap is unknown until the live run.

The held-out set has 100 messages, written and labelled by a separate AI reviewer that saw none of the word lists or examples. It is small, one AI wrote it, and no clinician or native speaker has checked the labels. The building session has seen totals only. Never tune against it; replace any message used to change the app.

The non-English phrases in `crisis.js` also need a native reader.

**Cost of the second layer (estimated):** about 420 extra tokens in and 8 out for each reply. Ten private messages go from about $0.028 to $0.032.

## Closing the blocker

All of these, with evidence in a pull request the owner approves: independent review of both layers and the failure handling; held-out cases from the review session; an authorized live run that passes.
