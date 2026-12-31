# Deferred owner checklist

Only the owner can do these. **None of them stops other development.** They do stop a release: the workflow checks `release-blockers.json`, and the visual update also needs `release-gate.json`. Details live in the linked documents; this page is the single list.

## Approvals and choices

- [x] Companion materials, furniture and rooms (approved 2026-12-24)
- [ ] Final approval of the visual release (`release-gate.json`)
- [x] Sensitive memories: "ask me first" stays on by default (decided 2026-12-24)
- [ ] Which AI model answers free replies, once the comparison has run (`MODEL_COMPARISON.md`)

## Physical phones

- [ ] Android and iPhone, all 19 checks (`DEVICE_TEST_PLAN.md`)

## Credentials and accounts

Never share these in chat or put them in the repository.

- [ ] GitHub: default branch, ruleset, production reviewer (`RELEASE_CHECKLIST.md`)
- [ ] `ADMIN_TOKEN` and a test spending alert (`AI_BUDGET.md`)
- [ ] `BACKUP_KEY`, with a copy in a password manager (`ROLLBACK_PLAN.md`)
- [ ] `BETA_CODES`: the invite codes for the closed beta, separated by commas, each 8 characters or more (`RELEASE_CHECKLIST.md`)
- [ ] `RESEND_API_KEY`, then a real test email (`EMAIL_SETUP.md`)
- [ ] API key for the model comparison (`MODEL_COMPARISON.md`) and the companion suite (`INTELLIGENCE_BENCHMARK.md`, about $0.30)
- [ ] **Release blocker:** the live safety suite, after the review session has added its held-out cases (`SAFETY.md`, about $0.68)
- [ ] **Release blocker:** confirm you control `other-app.com` and that each address on it reaches you, or choose other contact addresses (`TECHNICAL_AUDIT.md`)
- [ ] Which domain sends account emails (`EMAIL_SETUP.md`)

## Legal review

- [ ] Whether existing users must be told about past private-chat exposure
- [ ] How long backups are kept, and any legal holds (`BACKUP_INVENTORY.md`, `LEGAL_HOLDS.md`)
- [ ] **Blocks the public launch, not a closed beta:** a clinician reviews the fixed words in an emergency, and a native speaker each of the 14 translations (`src/lib/carewords.js`). Accepted for development only on 2026-12-25
- [ ] The in-app safety page, reworded for the second check, and the helpline numbers (`SAFETY.md`)
- [ ] Terms and Privacy Policy wording (`TECHNICAL_AUDIT.md`), including forgetting versus deleting (`MEMORY_CENTER.md`)

## Age

- [ ] **Stage 2, deferred on 2026-12-28:** whether and how an adult can prove their age. Until then an adult who was misread or joked, and someone who typed an adult birthday and later turned 18, stay under the stricter rules (`AGE_SAFETY.md`). No documents, outside service or human review without your approval
- [ ] Legal advice on keeping that minimal note through a full reset, and its wording in the Privacy Policy

## Reviews

- [ ] **An outside review of pull request 21**, by someone who never built or reviewed the app: `SAFETY_REVIEW_REQUEST.md`. Every reviewer since Round 8 was started from the building session

## Release day

- [ ] A sealed, checked backup of the live database that day (`ROLLBACK_PLAN.md`)
- [ ] Approve the release in GitHub
