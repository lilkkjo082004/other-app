// Account emails, sent through Resend. Off until RESEND_API_KEY, EMAIL_FROM and
// APP_URL are set; the key never leaves the server.
//
// Emails say only what happened to the account. Never a password, a name from a
// profile, or anything about companions or chats. Plain links and no images, so
// there is nothing to track. (Tracking is also off by default at Resend.)
import { later } from './budget.js';

export const EMAIL_DAILY = 90;           // Resend's free plan stops at 100
const RESERVED = 40;                     // of those, kept for resets and warnings
const HOURS = { reset: '30 minutes', verify: '24 hours' };

export function emailReady(env) {
  return !!env.RESEND_API_KEY && /<[^@\s]+@[^@\s]+>$|^[^@\s<]+@[^@\s]+$/.test(env.EMAIL_FROM || '') && /^https:\/\/|^http:\/\/localhost/.test(env.APP_URL || '');
}
// Links are built only from APP_URL, never from the request, and carry the
// token after '#', which browsers don't send to servers or other sites.
export const linkTo = (env, kind, token) => `${env.APP_URL.split('#')[0]}#${kind}=${token}`;

const TEXT = {
  verify: { subject: 'Confirm your email for Other', lines: ['Please confirm that this is your email address, so you can get back into your account if you forget your password.'], button: 'Confirm email', after: [`This link works once, for ${HOURS.verify}.`, 'If you didn’t create an account with Other, ignore this email.'] },
  reset: { subject: 'Reset your Other password', lines: ['Someone asked to reset the password for this account.'], button: 'Choose a new password', after: [`This link works once, for ${HOURS.reset}.`, 'If it wasn’t you, ignore this email. Your password hasn’t changed.'] },
  changed: { subject: 'Your Other password was changed', lines: ['The password for your Other account was just changed, and every other device was signed out.'], after: ['If it wasn’t you, open Other, choose “Forgot your password?”, and set a new one right away.'] },
  signed_out: { subject: 'Your other devices were signed out of Other', lines: ['Someone signed in to your account just ended every other sign-in.'], after: ['If it wasn’t you, open Other, choose “Forgot your password?”, and set a new one right away.'] },
  deleted: { subject: 'Your Other account was deleted', lines: ['Your Other account and the data stored with it have been deleted from our active systems.'], after: ['If it wasn’t you, please change the password on your email account.'] },
  test: { subject: 'Test email from Other', lines: ['This is a test from your owner page. Account emails are working.'], after: [] },
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function compose(kind, link) {
  const t = TEXT[kind];
  const text = [...t.lines, ...(link ? [`${t.button}:\n${link}`] : []), ...t.after, 'Other, by Extratac LLC'].join('\n\n');
  const p = (s) => `<p style="margin:0 0 16px">${esc(s)}</p>`;
  const html = `<div style="font:16px/1.5 system-ui,sans-serif;color:#1d1830;max-width:480px">${t.lines.map(p).join('')}${link ? `<p style="margin:0 0 16px"><a href="${esc(link)}" style="display:inline-block;background:#6d4fe0;color:#fff;padding:12px 20px;border-radius:9px;text-decoration:none">${esc(t.button)}</a></p>` : ''}${t.after.map(p).join('')}<p style="margin:24px 0 0;font-size:13px;color:#6a6480">Other, by Extratac LLC</p></div>`;
  return { subject: t.subject, text, html };
}

// Returns { ok, status, why }. Never throws, and never logs an address or link.
export async function sendEmail(env, kind, to, link = null) {
  if (!emailReady(env)) return { ok: false, why: 'off' };
  const day = new Date().toISOString().slice(0, 10), id = crypto.randomUUID();   // Resend counts UTC days
  // Confirmations have their own smaller count, and refused ones don't touch the
  // total, so a flood of sign-ups can't block password resets.
  const window = 172_800_000;
  let count = kind === 'verify' ? await env.store.rateLimit(`mail:verify:${day}`, EMAIL_DAILY - RESERVED, window) : { allowed: true };
  if (count.allowed) count = await env.store.rateLimit(`mail:${day}`, EMAIL_DAILY, window);
  let r = { ok: false, status: 0, why: 'daily limit' };
  if (count.allowed) {
    // One retry, with the same key, so a slow answer can't send it twice.
    for (let i = 0; i < 2; i++) {
      try {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST', signal: AbortSignal.timeout(10_000),
          headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json', 'idempotency-key': id },
          body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], ...compose(kind, link) }),
        });
        r = { ok: res.ok, status: res.status, why: res.ok ? null : ((await res.json().catch(() => ({}))).name || 'refused') };
        if (res.ok || (res.status < 500 && res.status !== 429)) break;
      } catch (e) { r = { ok: false, status: 0, why: 'could not reach Resend' }; }
    }
  }
  if (!r.ok) console.error('account email not sent', kind, r.status, r.why);
  await env.store.logEmail(id, kind, r.ok ? 'sent' : r.why).catch(() => {});
  return r;
}
// After the response has gone out, so nobody can time it.
export const sendLater = (env, ...args) => later(env, sendEmail(env, ...args).catch((e) => console.error('account email failed', e)));
