# Testing strategy

| Suite | Command | Covers |
|---|---|---|
| Client | `npm test` | Pure logic, including what each companion is sent |
| Backend | `cd server && npm test` | Real request handlers on an in-memory store |
| Browser | `npm run test:e2e`, or one part: `test:e2e:screens`, `:devices`, `:visuals` (GitHub runs the parts side by side) | Production build in Chrome with a mock backend that records every AI prompt |

The browser suite needs Playwright, installed globally or locally, and Chrome (`CHROME_PATH` to choose one). It uses no real API, key or account.

## Rules

- Test the promise, not the function. Isolation tests hand a companion the whole transcript and check what gets out.
- A new place that reads messages, or makes something from them, needs an isolation test.
- Reproduce a defect with a failing test before fixing it.
- "Verified" in the tracker needs a passing test or a recorded manual check.

## Required coverage

| Area | State |
|---|---|
| Private conversation isolation, memory visibility | Covered |
| Migration, full reset, vault encryption and locking | Covered |
| Sync conflicts, outdated apps, rollback | Covered, including the real previous version (`OLD_DIST`) |
| No penalty for inactivity | Covered |
| Authentication, API authorization | Covered |
| Account and companion deletion | Covered, including tokens after deletion |
| Backup and restore | Encryption, damage, wrong key, recovery and the 60-day notices covered. The app's own export and import file is not |
| AI spending limits | Covered, on real SQL, including 200 simultaneous requests |
| Password recovery and account email | Covered on both stores and in the browser with a pretend mailbox. **Real delivery: not yet** |
| Webhooks, entitlements | Covered with made-up events. Not tried with a real provider |
| Age restrictions, crisis safeguards, honesty | Rules covered. Live model behavior is not |
| Accessibility, mobile navigation, personality consistency, notification preferences | Not covered |

Existing `smoke-*.mjs` scripts at the root have hard-coded paths and aren't part of any suite. Fold them in or remove them.
