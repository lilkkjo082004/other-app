# Legal holds

**Off. None exists, and none can be placed.** This describes a capability the owner approved building, not using.

A legal hold preserves one person's records when there is a legal duty to, for example a lawsuit. It is only for that.

## Turning it on

All of these, in order:

1. Written advice from a lawyer that a hold is needed, naming the account and the reason.
2. The owner's written authorization.
3. The `LEGAL_HOLD_KEY` secret, set by the owner. Without it, the server refuses every hold.

There is no button on the owner page. A developer places the hold through `POST /admin/hold`, with the reference to the authorization and a review date.

## What it does

- Covers **one account**. Nobody else's data is kept.
- Sets aside an encrypted copy when placed, and another just before that person erases anything.
- **Their deletion still happens** in every active system and backup.
- Must be reviewed within 90 days. The owner is reminded a week before.
- Releasing it destroys everything it set aside.
- If a hold can't be honored, the deletion stops with an error instead of quietly breaking it.

## Limits

- Single deleted messages aren't captured after the first copy.
- Nothing can open a held copy yet. How to hand records over, and to whom, is for the lawyer to specify first.
- Whether the person must be told about the hold is also for the lawyer.
