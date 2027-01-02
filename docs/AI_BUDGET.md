# AI budget

## What happens

1. Before any paid call, the server works out the most it could cost and sets that amount aside, in one database step that only succeeds if today's, this month's and that person's totals all stay within their limits.
2. After the reply, the reserved amount is replaced by the real cost from the token counts Anthropic reports.
3. If the money can't be set aside, nothing is sent. The app uses its built-in replies, labels them, and says when cloud AI should return.

Simultaneous requests can't pass the limit together. Anything uncertain, such as a lost connection, counts at its highest possible cost. If the budget can't be checked or a model has no listed price, the call is refused.

| Setting | Starting value |
|---|---|
| Per day | $2.50 |
| Per month | $75.00 |
| Per person, per day | $0.50 |
| Per guest, per day | $0.10 |
| Per network for guests, per day | $0.20 |
| All guests together | 40% of the day |
| Background activity stops at | 80% of the day or month, so conversations get the rest |
| Day and month begin | Midnight, America/New_York |

The per-person limit and the background share were added so one visitor or idle companions can't use up the whole day. Both amounts are estimates at list price: the Anthropic bill is the final word.

**The second safety check runs on every message in the closed beta** (owner, 2026-12-30), about $0.0005 to $0.0006 each beside about $0.0034 for a reply. It counts towards every limit above. Its number of requests for each address is counted apart from replies (`handlers.js`).

**Every reply is read by an AI before it is shown** (owner, 2027-01-02). Measured: about 0.06 cents for each reply, **17% of what a reply costs, not the 10% first expected**, because the rules it reads are longer. With both checks a message costs about 0.43 cents, so $2.50 is about 575 messages a day instead of about 660. It counts towards every limit above, as part of the chat: if a limit is reached, the reply isn't shown. The real cost is on the owner page. No limit was raised.

## Owner setup (once)

1. **Owner page key.** From `server/`: `npx wrangler secret put ADMIN_TOKEN`, and paste a random value of at least 24 characters from a password manager.
2. **Open the owner page** at `https://other-api.lilkkjo082004.workers.dev/admin` after the next release. It shows spending and changes limits right away, with no deploy.
3. **Alerts.** On that page, enter the email of your own Other account, turn on push notifications in the app while signed in to it, then press **Send a test alert**. For Slack or Discord, set the `ALERT_WEBHOOK_URL` secret as well.
4. **Anthropic Console, as a second barrier.** Put Other's API key in its own workspace, set that workspace's **monthly spend limit to $75** with a notification, and leave **auto-reload off**. Anthropic's limit is monthly, so the $2.50 daily limit exists only in this app.
5. **Delete the old proxy.** If Cloudflare has a worker named `other-ai`, delete it. It spends outside this budget.

Until step 3 is done, alerts are recorded on the owner page but reach nobody.

## Model testing

Paid tests may use at most **$3.00 a day** (owner, 2027-01-02; before, $2.00 in total). They still count inside the app's own $2.50 day and $75 month, which weren't raised, so **$2.50 is what stops a test first**, together with what the app spent that day. The provider counts days in UTC, so the tool says which of its days to add up. A batch that could pass a limit isn't started, and each call is on the record before it is sent. The dry run warns when a run would probably stop partway. `evals/results/allocation.json` keeps the cost by day and in all. Without it nothing starts until it is told what tests cost today (`--used 0.24`), and it puts earlier results aside instead of writing over them. The tool (`server/evals/compare.mjs`) reserves each call at its highest possible cost, remembers earlier runs, and stops itself. It isn't connected to the live ledger, so it asks what the app has already spent. **Used so far: about $2.55**: $0.93 on January 1, 2027, and $1.62 on January 2 (the test of the reply check and the second full run).

## Changing models or prices

The owner page changes the free model at once. Compare first: `MODEL_COMPARISON.md`.

Prices are in `server/src/budget.js` (`PRICES`), checked 2026-12-24 against platform.claude.com/docs/en/about-claude/pricing. A model missing from that list is never used. Paid voices stay off until `AI_TTS_USD_PER_1K_CHARS` is set to your ElevenLabs plan's price.

## What is recorded

For each paid call: time, account id, companion id, model, activity, tokens, cost. Never the message. Deleting an account removes its link to those rows. Rows are deleted after about 13 months.

## Known limits

- The key also works outside this app. Only Anthropic's own limit covers that.
- Reserved amounts are generous, so the last few cents of a day may go unused.
- Guests on the same network, such as an office or a family, share one allowance.

## Kept for the safety checks

Chat stops at 95% of the day, the month and a person's own limit, and at 85% of a guest's. Only the two safety checks (`safety_check`, `plan_check`) may use the rest, never past the limit (`CHAT_SHARE` in `server/src/budget.js`, 2027-01-02). Without it, the check that finds most emergencies stopped with the chat. No limit was raised.
