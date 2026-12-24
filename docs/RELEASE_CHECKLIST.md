# Release checklist

Pushing to `main` or `claude/continue-other-app-ewuf2q` **is** a production deploy.

**Before**

- [ ] Client, backend and browser suites pass
- [ ] `npm run build` succeeds
- [ ] Tested on a real iPhone and a real Android phone
- [ ] Screen reader and keyboard check on changed screens
- [ ] Opened with a copy of real pre-release data; nothing missing
- [ ] Tracker, status and docs updated
- [ ] No secrets in the diff
- [ ] Owner has approved the release

**Schema 2 release (private conversations)**

- [ ] Export a backup from the owner's own device first
- [ ] Legal question about past private-chat exposure answered
- [ ] Deploy web and backend together. Either order works
- [ ] All of a user's devices should load the new version; an old one still mixes chats and can sync over the new data

**After**

- [ ] Load the live site, send one group and one private message
- [ ] Confirm sync status shows Synced
- [ ] Check worker logs for errors

**Never without explicit owner approval:** live billing, pricing, production secrets, deleting production data, store submissions.
