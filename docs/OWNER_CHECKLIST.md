# Deferred owner checklist

Only the owner can do these. **None of them stops other development.** They do stop a release. Details live in the linked documents; this page is the single list.

## Approvals and choices

- [ ] Companion materials: approved set or stronger set
- [ ] 30 more furniture pieces and 48 turned views (review page, "Furniture waiting for your approval")
- [ ] Final approval of the visual release (`release-gate.json`)
- [ ] Which AI model answers free replies, once the comparison has run (`MODEL_COMPARISON.md`)

## Physical phones

- [ ] Android and iPhone, all 19 checks (`DEVICE_TEST_PLAN.md`)

## Credentials and accounts

Never share these in chat or put them in the repository.

- [ ] GitHub: default branch, ruleset, production reviewer (`RELEASE_CHECKLIST.md`)
- [ ] `ADMIN_TOKEN` and a test spending alert (`AI_BUDGET.md`)
- [ ] `BACKUP_KEY`, with a copy in a password manager (`ROLLBACK_PLAN.md`)
- [ ] `RESEND_API_KEY`, then a real test email (`EMAIL_SETUP.md`)
- [ ] API key for the model comparison (`MODEL_COMPARISON.md`)
- [ ] Which domain sends email, and whether you control `other-app.com` (`TECHNICAL_AUDIT.md`)

## Legal review

- [ ] Whether existing users must be told about past private-chat exposure
- [ ] How long backups are kept, and any legal holds (`BACKUP_INVENTORY.md`, `LEGAL_HOLDS.md`)
- [ ] Terms and Privacy Policy wording (`TECHNICAL_AUDIT.md`)

## Release day

- [ ] A sealed, checked backup of the live database that day (`ROLLBACK_PLAN.md`)
- [ ] Approve the release in GitHub
