// A closed beta: only somebody with an invite code can start as a guest or make an account
// (owner, 2026-12-31). People who already have an account sign in as before.
//
// BETA_ONLY   anything but "0" or empty turns it on (wrangler.toml; release.yml sets it for each release).
// BETA_CODES  a secret: the codes, separated by commas or spaces, each at least 8 characters. Taking a
//             code out stops new people from using it. With none set, nobody new gets in.
import { sameSecret } from './billing.js';

export const betaOnly = (env) => !['', '0', 'false', 'no', 'off'].includes(String(env.BETA_ONLY ?? '').trim().toLowerCase());
const tidy = (s) => String(s || '').slice(0, 100).toLowerCase().replace(/\s+/g, '');
export async function invited(env, code) {
  if (!betaOnly(env)) return true;
  const said = tidy(code); let good = false;
  // Every code is compared, so the time taken says nothing about which one was close.
  for (const c of String(env.BETA_CODES || '').split(/[\s,]+/).map(tidy).filter((x) => x.length >= 8)) if (await sameSecret(said, c)) good = true;
  return good;
}
export const NOT_INVITED = { error: 'Other is in a closed beta. That invite code doesn’t work.', code: 'invite' };
