// Which model answers, and how each one has to be called.
import { priceOf } from './budget.js';

export const DEFAULT_FREE = 'claude-haiku-4-5-20251001';

// Newer models think before answering unless told not to, and that counts
// against max_tokens, so a short chat reply could be cut off or come back empty.
const SETTINGS = {
  'claude-haiku-5-5': { thinking: { type: 'disabled' } },
  'claude-sonnet-5': { thinking: { type: 'disabled' } },
};
export const settingsFor = (model) => SETTINGS[model] || {};

// The free model: the owner page's choice, else the deployed default. A model
// without a known price is never used.
export async function freeModel(env) {
  const chosen = (await env.store.getConfig()).free_model;
  return chosen && priceOf(chosen) ? chosen : env.FREE_MODEL || DEFAULT_FREE;
}
// If the free model is refused or unavailable, this one answers instead. Not
// used when a model declines to answer: that decision stands.
export const fallbackFor = (env, model) => { const f = env.FREE_MODEL_FALLBACK || DEFAULT_FREE; return f !== model && priceOf(f) ? f : null; };
export const worthRetrying = (status) => [400, 404, 429, 500, 502, 503, 529].includes(status);
