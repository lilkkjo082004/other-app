# Technical audit

Baseline: commit `6ee5216` (2026-07-23), audited 2026-12-24. Every finding was checked against source. "Reproduced" means it was made to happen by running the code.

## Baseline test report (before any change)

| Check | Result |
|---|---|
| Client tests (`npm test`) | 127 passed, 0 failed |
| Backend tests (`cd server && npm test`) | 83 passed, 0 failed |
| Production build | Succeeds. Main bundle 6.0 MB (2.1 MB gzipped) |
| `npm audit` | 13 advisories: 1 critical, 8 high, 4 moderate |
| Browser isolation suite (written for this audit) | 14 of 18 checks failed on the baseline |

The unit suites were green while private chats were leaking, because nothing tested isolation.

## Critical and high defects

This repository is public, so open items are described briefly here. Details are in the owner's private project notes.

| ID | Severity | Defect | Evidence | Status |
|---|---|---|---|---|
| A1 | Critical | Private and group messages shared one array. Every companion's prompt received all of it, and the group view displayed it. | Reproduced: Ava's private message was in Ben's group and private prompts | Fixed |
| A2 | Critical | Memory, journals, shared lore, jokes, reminders and "what's on the others' minds" were built from the mixed history. | Source: `Chat.jsx`, `innerlife.js` | Fixed |
| A3 | Critical | A device opening with old data immediately uploaded it over newer cloud data. The newer copy was fetched but never shown. | Reproduced | Fixed |
| A4 | High | Streaming message ids restarted at `s1` each session, so a new reply overwrote old messages with the same id. | Reproduced: history corrupted | Fixed |
| A5 | High | Vault notes were plaintext in localStorage. The PIN salt was a timer value plus the PIN length. | Reproduced | Fixed |
| A6 | High | "Reset everything" removed one storage key, with no confirmation. Vault, habits, places, tokens and archive stayed. With an account, everything came back at next open. | Source: `App.jsx`, `storage.js` | Fixed |
| A7 | High | Once chat passed 600 messages, the whole overflow was re-archived on every save. Exports left the archive out. | Source: `storage.js` | Fixed |
| A8 | High | Bonds decayed after 3 days away; companions acted hurt; pushes said "only if you come back". | Source: `innerlife.js`, `Chat.jsx`, `worker.js` | Fixed |
| B1 | High | Saves had no version check, so simultaneous devices could overwrite each other. | Source | Fixed: `ROLLBACK_PLAN.md` |
| B2 | High | The AI endpoint was too open to people without an account. | Verified | Fixed: guest passes, tighter limits, server safety rules |
| B3 | High | No spending limit and no cost records. | Source | Fixed: `AI_BUDGET.md` |
| B4 | High | The billing webhook was too permissive. Billing is not live. | Verified | Fixed: known events only, dated, once each, in order, with an end date |
| B5 | High | Sign-in tokens couldn't be revoked. | Verified | Fixed: checked on every request; sign out everywhere |
| B6 | High | Age rules needed server-side enforcement. | Source | Fixed: the server keeps its own locked record. A birth date is still self-declared |
| B7 | High | Ordinary branches deployed straight to production, untested. | Workflows | Fixed: release workflow. GitHub settings still to be set by the owner |
| B8 | Medium | The separate AI proxy had no limits. | Source | Retired in code. Delete it in Cloudflare if it exists |
| B9 | Medium | Calendar links couldn't be revoked; some errors said too much. | Source | Fixed. See B15 for sign-up |
| B15 | Medium | Sign-up said when an email already had an account. | Source | Fixed when account email is on: same answer, same speed, and only the mailbox owner learns more. **While email is off, a refusal still gives it away**, because there is no other way to tell the person. The wording is neutral, and one network gets 10 sign-ups a day |
| B16 | Medium | A mistyped account email couldn't be corrected. | Source | Fixed: `EMAIL_SETUP.md` |
| B10 | Medium | Deleting a companion only hid it. | Source | Fixed: erased on the device, in the cloud and in backups |
| B11 | Medium | Individual messages couldn't be deleted. A forgotten memory can be re-extracted from the same chat. | Source | Messages and chats: fixed. Memories: open, M4 |
| B12 | Medium | Crisis detection was a fixed English phrase list. | `crisis.js` | Improved: more phrasings, Spanish, danger from others, and on the server too. It is still pattern matching and will miss things |
| B13 | Medium | Prompts discouraged companions from saying they are AI. | Source | Fixed. Checked with simulated replies, not yet with the live model |
| B14 | Low | Remaining dependency advisories need upstream releases or a major Vite upgrade. Vite and esbuild run only on developer machines. | `npm audit` | Partly fixed |

## Published text that doesn't match the app

These need a lawyer or the owner, not a developer's guess.

1. Privacy Policy: "an **encrypted copy** of your session is synced". It is encrypted in transit; the server stores readable text.
2. Terms: fully explicit content is "available exclusively through the web application". It isn't, and the owner has deferred it.
3. Terms: "Other companions do not have access to private chat content". This was untrue until this change (A1). Ask counsel whether existing users should be told.
4. Neither document describes guest use yet: a random pass kept in the browser, and network addresses used for daily limits.
5. Neither document describes these new things: encrypted pre-upgrade backups and their 60 days, the date someone turns 18, or reports people send (the message, reason and note, kept up to 180 days).
6. **Contact addresses.** The Terms and Privacy Policy have told people to write to `legal@`, `privacy@` and `refunds@other-app.com` since June 2026, but public records show that domain was first registered on 2026-10-03. If the owner doesn't control it, privacy and legal requests are going to someone else. **Release blocker** (`release-blockers.json`) until the owner confirms the domain.
7. The Privacy Policy doesn't list **Resend**, which receives email addresses and keeps sent emails for 30 days.
8. Terms describe a $4.99 companion unlock, a 14-day trial, and repurchase after a reset. The directive proposes a subscription.

## Architecture observations

- `Chat.jsx` was 1,894 lines holding conversations, generation, memory, notifications, voice and rendering. The conversation rules and prompt assembly are now separate, tested modules. Splitting the rest is M2/M3 work.
- The astrology engine matches on Western sun signs; the other systems are calculated but don't affect matching. Vedic is labelled approximate.
- `legacy_flutter/` is unused reference code.

## Documentation conflicts

| Document | Problem |
|---|---|
| `OTHER_App_Project_Instructions.md` | Older spec: invisible mood tracking, trial degradation, explicit web tier. The directive wins where they conflict. Unresolved conflicts are listed in the roadmap |
| `CLAUDE.md` | Listed legal documents as missing (they exist) and described 17-step onboarding only (Quick Start exists). Updated |
| `OTHER_App_Specs.xlsx` | Superseded by `docs/feature-tracker.csv` |
| `docs/feature-tracker.csv` | "Private one-on-one: Built" was wrong. A status of Built does not mean verified |
| `README.md`, `.env.example`, `config.js` | Three different default models. The backend ignores all of them and decides itself |
