// GET /api/health: tells the page whether the AI function is switched on.
export const onRequestGet = ({ env }) =>
  new Response(JSON.stringify({ ai: Boolean(env.ANTHROPIC_API_KEY) }), {
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
