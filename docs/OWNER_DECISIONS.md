# Owner decisions

Approved amendments to the development directive. These override anything older in this repository. Newest first.

## 2026-12-24: AI spending limits

- **$2.50 per day and $75 per calendar month**, across all accounts, models, conversations and background activity.
- These are the owner's **starting limits, not a forecast** of what Other will cost. They are for development and closed beta, to be adjusted with real beta usage and reviewed before launch against usage and subscription revenue.
- Changeable without a code change. **Never raised without the owner's approval.**
- Alerts at 80% and 95%. Paid calls stop at the limit.
- User data is kept, and people are told when cloud AI is unavailable.
- Provider-side limits are used too.

How it works and how to set it up: `AI_BUDGET.md`.

## 2026-12-24: Protected `main` and releases

- All work happens on feature branches and reaches `main` through a pull request with passing client, backend and browser tests and a production build.
- Ordinary branches never deploy. Production is released only from a commit on `main`, by hand, after the owner approves.
- History, branches and working deployments are preserved.

## 2026-12-24: Explicit adult web tier

- **Deferred.** Not to be built or switched on.
- Appropriate adult romantic companionship stays within the current design.
- Before it is revisited, all of these are required: server-side age assurance and safety work finished, legal advice, AI provider and payment processor policies checked, and the owner's explicit approval.

## 2026-12-24: Isometric 2.5D art direction

- Approved as the primary direction for companion environments, starting with the Celestial Retreat living room.
- The existing slime companions are kept and refined, not replaced.
- Generic shapes are never quietly substituted for production art. Missing art is listed with prompts.
- Specification: `VISUAL_ARCHITECTURE.md`.

## Still open

AI access without an account, honest answers when someone asks a companion if it is an AI, retiring the trial and $4.99 unlocks, and how companions react to a deletion. See `MASTER_ROADMAP.md`.
