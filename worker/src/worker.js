/**
 * RETIRED. This AI-only proxy had no spending limit, no usage tracking, and let
 * the caller choose the model. All AI now goes through server/, where every call
 * counts against the owner's budget (server/src/budget.js).
 *
 * If a worker named "other-ai" still exists in Cloudflare, delete it, or at
 * least remove its ANTHROPIC_API_KEY secret.
 */
export default {
  async fetch() {
    return new Response(JSON.stringify({ error: 'retired' }), { status: 410, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' } });
  },
};
