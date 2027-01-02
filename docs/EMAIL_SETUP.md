# Setting up account emails (Resend)

Everything here is free. The free plan sends **100 emails a day and 3,000 a month**, and can't charge overage. Other stops itself at 90 a day and keeps 40 of those for password resets and security notices.

**Real users can't get emails until Resend has verified a domain you own.** The free `github.io` and `workers.dev` addresses can't be used. Until then, emails reach only the address of your own Resend account, which is enough to test with.

## Step 1: test with your own address (10 minutes, no domain)

1. Sign up at resend.com with the email you want test messages sent to. Turn on two-step sign-in.
2. **API Keys > Create API Key.** Name it `other-production` and choose **Sending access**, not Full access.
3. In a terminal, from `server/`:

   ```bash
   npx wrangler secret put RESEND_API_KEY
   ```

   Paste the key when asked. Don't put it in a file, a chat, or GitHub.
4. After the next release, open the owner page, go to **Account emails**, and send a test to that same address.

`EMAIL_FROM` and `APP_URL` are already in `server/wrangler.toml`. They aren't secret.

## Step 2: your domain (before the closed beta)

Use a domain you already own. **Don't buy one for this without deciding to.**

1. In Resend, **Domains > Add Domain**, and enter a subdomain just for this, such as `mail.yourdomain.com`. That keeps your main domain's reputation separate.
2. Resend's **Records** tab lists the exact DNS records. Copy each one exactly into wherever your domain's DNS is managed. Expect:

   | Purpose | Type | Name |
   |---|---|---|
   | Proves emails are really from you (DKIM) | TXT or CNAME | As shown, usually `resend._domainkey.mail` |
   | Allows Resend to send for you (SPF) | TXT | As shown, usually `send.mail` |
   | Receives bounce notices | MX | As shown, usually `send.mail` |

   In Cloudflare, set these to **DNS only** (grey cloud), not Proxied.
3. Press **Verify**. It often takes 15 minutes, and can take up to 72 hours.
4. Once verified, add one more record yourself:

   | Type | Name | Value |
   |---|---|---|
   | TXT | `_dmarc.mail` | `v=DMARC1; p=none;` |

   After two weeks with no delivery problems, change `p=none` to `p=quarantine`.
5. In the domain's settings, check that **Open tracking** and **Click tracking** are both **off**. They're off by default. Click tracking would rewrite password-reset links.
6. Edit the API key so it can send only from this domain.
7. Change `EMAIL_FROM` in `server/wrangler.toml` to an address on it, such as `Other <account@mail.yourdomain.com>`, through a pull request.

## Step 3: test real delivery (required before the closed beta)

With two addresses at different providers, such as Gmail and Outlook or iCloud:

- [ ] Owner page test email arrives, in the inbox and not spam
- [ ] New account: the email arrives, and its link plus the password creates the account
- [ ] Signing up again with that address looks the same on screen, and the email says there's already an account
- [ ] Changing the address: the link works, the old address is told, and Undo brings it back
- [ ] Forgot password: arrives within a minute, and the link opens the reset screen
- [ ] The new password works and the old one doesn't
- [ ] A second device is signed out
- [ ] The same link used again says it's expired
- [ ] The "password was changed" notice arrives
- [ ] In Gmail, **Show original** says PASS for SPF, DKIM and DMARC
- [ ] The link in the email starts with the app's own address, not a tracking address

## What gets sent

| Email | When |
|---|---|
| Finish creating your account | Sign-up with a new address |
| You already have an account | Sign-up, or a change, to an address that is taken |
| Confirm your email | When asked for in Settings, on accounts made before email was on |
| Confirm your new email | Changing the address. Goes to the new one |
| Someone asked to change your email | The same moment. Goes to the current one, if confirmed |
| Your email was changed, with an undo link | After the change. Goes to the old one, if confirmed |
| Reset your password | Forgot password, at most 3 an hour per account |
| Password changed | After a reset or a change |
| Other devices signed out | After signing out everywhere |
| Account deleted | After deletion |

None contains a password, a name, or anything about companions or chats. Resend keeps a copy of sent emails for 30 days on the free plan, including the address and the link. Links expire long before that.

## If something goes wrong

- **"Resend refused it":** the domain isn't verified, or `EMAIL_FROM` doesn't match it exactly.
- **Nothing arrives:** check spam, then Resend > Emails. Resend stops sending to addresses that bounced before.
- **Leaked key:** delete it in Resend, create a new one, and run `wrangler secret put` again.
