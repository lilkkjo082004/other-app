// The one way Other's costs are estimated. Everything that quotes a price uses it.
//
//   Text to tokens     4 characters a token (English, Haiku 4.5)
//   Server rules       measured from server/src/safety.js, added to every call
//   One reply          70 tokens out
//   Caching            none: Haiku 4.5 only caches prompts of 4,096 tokens or more
//   Prices             server/src/budget.js, list price
//
// These are estimates. What was really billed is on the owner page, from the
// provider's own numbers, once the app is live.
import { PRICES } from '../server/src/budget.js';
import { judgeRule } from '../src/lib/care.js';
import { withSafety } from '../server/src/safety.js';
export const MODEL = 'claude-haiku-4-5', PER_TOKEN = 4, OUT = 70;
const RULES = withSafety({ messages: [] }, { adult: true, care: true, region: 'US' }).system.reduce((n, b) => n + b.text.length, 0);
export function estimate(req, out = OUT, model = MODEL) {
  const p = PRICES[model], tokens = Math.round((req.system.length + RULES + req.messages.reduce((n, m) => n + (typeof m.content === 'string' ? m.content.length : 0), 0)) / PER_TOKEN);
  return { tokens, usd: (tokens * p.in + out * p.out) / 1e6 };
}
// The second safety judgment (src/lib/doubt.js): asked only in doubt, up to 7 short messages.
export const judgment = (chars = 600, model = MODEL) => { const p = PRICES[model], tokens = Math.round((judgeRule().length + chars) / PER_TOKEN); return { tokens, usd: (tokens * p.in + 15 * p.out) / 1e6 }; };
