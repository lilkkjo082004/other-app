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
| A3 | Critical | A device opening with old data immediately uploaded it over newer cloud data. The newer copy was fetched but never shown. | Reproduced | Fixed for app open. Two devices open **at the same time** can still overwrite each other (B1) |
| A4 | High | Streaming message ids restarted at `s1` each session, so a new reply overwrote old messages with the same id. | Reproduced: history corrupted | Fixed |
| A5 | High | Vault notes were plaintext in localStorage. The PIN salt was a timer value plus the PIN length. | Reproduced | Fixed |
| A6 | High | "Reset everything" removed one storage key, with no confirmation. Vault, habits, places, tokens and archive stayed. With an account, everything came back at next open. | Source: `App.jsx`, `storage.js` | Fixed |
| A7 | High | Once chat passed 600 messages, the whole overflow was re-archived on every save. Exports left the archive out. | Source: `storage.js` | Fixed |
| A8 | High | Bonds decayed after 3 days away; companions acted hurt; pushes said "only if you come back". | Source: `innerlife.js`, `Chat.jsx`, `worker.js` | Fixed |
| B1 | High | `PUT /state` has no version check: last writer wins between devices in use together. | Source: `handlers.js` | Open, M3 |
| B2 | High | The AI endpoint is too open to people without an account. | Verified | Partly fixed: per-person limit, size limit, restricted content. Remaining in M2 |
| B3 | High | No spending limit and no cost records. | Source | Fixed: `AI_BUDGET.md` |
| B4 | High | The billing webhook is too permissive. Billing is not live. | Verified | Open, M2, before billing |
| B5 | High | Sign-in tokens can't be revoked. | Verified | Open, M2 |
| B6 | High | Age rules need server-side enforcement. | Source | Open, M2 |
| B7 | High | Ordinary branches deployed straight to production, untested. | Workflows | Fixed: release workflow. GitHub settings still to be set by the owner |
| B8 | Medium | The separate AI proxy had no limits. | Source | Retired in code. Delete it in Cloudflare if it exists |
| B9 | Medium | Calendar feed links can't be revoked; server errors return internal details; sign-up reveals whether an email exists; no payload limit on `/state`. | `handlers.js` | Open, M2 |
| B10 | Medium | Deleting a companion only hides it. Its messages, memories and journal remain, though the Terms say they are erased. | `Chat.jsx` `doDelete` | Open, M2 |
| B11 | Medium | Individual messages can't be deleted. A forgotten memory can be re-extracted from the same chat. | Source | Open, M4 |
| B12 | Medium | Crisis detection is a fixed English phrase list, on the device only. | `crisis.js` | Open, M2 |
| B13 | Medium | The prompt says never to say "as an AI" and calls the companion "a person". | `prompt.js`, `innerlife.js` | Open, M2 (see roadmap decision 5) |
| B14 | Low | Remaining dependency advisories need upstream releases or a major Vite upgrade. Vite and esbuild run only on developer machines. | `npm audit` | Partly fixed |

## Published text that doesn't match the app

These need a lawyer or the owner, not a developer's guess.

1. Privacy Policy: "an **encrypted copy** of your session is synced". It is encrypted in transit; the server stores readable text.
2. Terms: deleting a companion erases its data "permanently and irreversibly". It doesn't yet (B10).
3. Terms: "Other companions do not have access to private chat content". This was untrue until this change (A1). Ask counsel whether existing users should be told.
4. Terms describe a $4.99 companion unlock, a 14-day trial, and repurchase after a reset. The directive proposes a subscription.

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
