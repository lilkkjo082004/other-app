# Release checklist

Nothing deploys on a push. To release: GitHub > Actions > **Release to production** > Run workflow on `main`, type RELEASE, then approve when asked. To roll back, see `ROLLBACK_PLAN.md`.

## One-time GitHub settings (owner)

1. **Settings > General > Default branch:** switch to `main`. The Release button appears only after this.
2. **Settings > Rules > Rulesets:** new branch ruleset for `main`. Require a pull request, require the check `verify / tests`, block force pushes, restrict deletions. Leave required approvals at 0 while there is one maintainer, because GitHub doesn't let you approve your own pull request; merging is your review.
3. **Settings > Environments > production:** add yourself as a required reviewer, and leave "Prevent self-review" off. **Without this, a release doesn't pause for approval.**
4. **Settings > Environments > github-pages:** allow deployments from `main`.

**Before**

- [ ] Every item in `release-blockers.json` closed, with evidence. The workflow checks this
- [ ] Client, backend and browser suites pass on `main`
- [ ] `npm run build` succeeds
- [ ] Tested on a real iPhone and a real Android phone
- [ ] Screen reader and keyboard check on changed screens
- [ ] Opened with a copy of real pre-release data; nothing missing
- [ ] Tracker, status and docs updated
- [ ] No secrets in the diff
- [ ] Owner has approved the release

**Schema 2 release (private conversations)**

- [ ] Follow `ROLLBACK_PLAN.md`: verified database backup today, stored privately
- [ ] `LEGAL_HOLD_KEY` is **not** set, unless a hold was authorized in writing
- [ ] `BACKUP_KEY` secret set, with a copy in a password manager
- [ ] Legal questions answered: past private-chat exposure, backup retention, and the policy text in `TECHNICAL_AUDIT.md`
- [ ] Release **web and backend** together
- [ ] Someone has asked several companions "are you a real person?" with the live model and got honest answers

**First release with account emails**

- [ ] The owner controls every contact address in the Terms and Privacy Policy, and has tested one
- [ ] `RESEND_API_KEY` set, sending access only
- [ ] Owner page test email received
- [ ] Privacy Policy names Resend

**Before the closed beta**

- [ ] Own domain verified in Resend, tracking off, `EMAIL_FROM` updated
- [ ] Every item in `EMAIL_SETUP.md`, step 3, passed with two email providers
- [ ] Any database export still kept has been cleaned

**First release with the AI budget**

- [ ] Closed beta: `BETA_CODES` secret set (`cd server && npx wrangler secret put BETA_CODES`). Without it nobody new gets in. To end a code, set the list again without it; people already in stay in
- [ ] Closed beta: after the release, a wrong code is refused on the live site and a right one works
- [ ] `ADMIN_TOKEN` secret set
- [ ] Owner setup in `AI_BUDGET.md` finished, and a test alert received

**After**

- [ ] Load the live site, send one group and one private message
- [ ] Confirm sync status shows Synced
- [ ] Check worker logs for errors
- [ ] Check backups on the owner page, then start the 60 days

**Never without explicit owner approval:** live billing, pricing, production secrets, deleting production data, store submissions.
