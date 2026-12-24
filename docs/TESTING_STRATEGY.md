# Testing strategy

| Suite | Command | Covers |
|---|---|---|
| Client | `npm test` | Pure logic, including what each companion is sent |
| Backend | `cd server && npm test` | Real request handlers on an in-memory store |
| Browser | `npm run test:e2e` | Production build in Chrome with a mock backend that records every AI prompt |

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
| Sync conflicts | Stale and offline device covered. Simultaneous edits not covered (M3) |
| No penalty for inactivity | Covered |
| Authentication, API authorization | Partly |
| Account deletion | Partly: token reuse after deletion is a known failure (B5) |
| Backup and restore | Partly: migration covered, the file round trip is not |
| AI spending limits | Covered, on real SQL, including 200 simultaneous requests |
| Webhooks, entitlements | Partly |
| Age restrictions, crisis safeguards | Client logic only |
| Accessibility, mobile navigation, personality consistency, notification preferences | Not covered |

Existing `smoke-*.mjs` scripts at the root have hard-coded paths and aren't part of any suite. Fold them in or remove them.
