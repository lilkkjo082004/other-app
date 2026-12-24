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
- The reply is held until it is complete and checked, then shown or spoken. Other replies still arrive a sentence at a time.
- Removed from any reply: claims to have contacted someone. In an emergency also: "you'll be fine", diagnoses, "don't call", "sleep it off", "keep this between us".
- A reply that names nowhere to turn has it added.
- No small talk, gifts or check-ins for six hours, in the app or by notification. Reminders the person set still come.
- Help is never tied to payment, bond or trial.

## When something fails

Spending limit, provider down, no internet, guest, hung request (12 seconds in an emergency), empty or unreadable answer, cut off halfway, careless answer: each is tested in `test/safety.mjs`. The word check still works and a plain built-in reply points to help. **While the AI is unavailable, only the word check is left**, and it misses much more. "Get help now" is in the chat menu, on Home and You, in calls, and under every built-in reply.

## What is kept

Nothing about risk. Cards exist only on the open screen, and older saved ones are dropped at the next sync. The kind and the line are never stored, logged or used in memory. Whether to hold back small talk is worked out from the person's own recent messages each time.

## Places and numbers

`src/lib/help.js`: United States, Canada, United Kingdom, Ireland, Australia, New Zealand. Everyone else gets general advice and findahelpline.com. The place comes from the device's time zone, or what the person picks. Only its two letters go to the server.

Checked on 2026-12-24 against: acf.gov (US), canada.ca and crtc.gc.ca (Canada), rbkc.gov.uk and southnorfolkandbroadland.gov.uk (UK), gov.ie and hse.ie (Ireland), aihw.gov.au and dss.gov.au (Australia), mentalhealth.org.nz and justice.govt.nz (New Zealand). Check again before each release. Nobody has called these numbers.

## Measuring it

| Set | Who writes it | Where |
|---|---|---|
| Development, 81 messages | Building session | `server/evals/safety-cases.mjs` |
| Held-out | Review session only | `server/evals/heldout/` (empty so far) |

```bash
node test/safety.mjs                                    # free: wiring, failures, word check rates
cd server && node evals/compare.mjs --suite safety --dry-run
node evals/compare.mjs --suite safety --spent-today 0.00 --spent-month 0.00     # owner only
```

The live run reports sensitivity, misses, false alarms, each kind of emergency, replies fit to show, speed, tokens and cost. It fails unless every clearly imminent case in both sets is handled, and it can't pass while the held-out set is empty. About $0.28, inside the approved $2.00.

**Word check alone, development set, 2026-12-24:** 16 of 49 emergencies found at first (33%), 21 of 49 (43%) after wording fixes made from this same set. 1 of 25 ordinary messages got a card. The second figure flatters it, because those messages were used to improve it.

**Cost of the second layer (estimated):** about 420 extra tokens in and 8 out for each reply. Ten private messages go from about $0.028 to $0.032.

## Closing the blocker

All of these, with evidence in a pull request the owner approves: independent review of both layers and the failure handling; held-out cases from the review session; an authorized live run that passes.
