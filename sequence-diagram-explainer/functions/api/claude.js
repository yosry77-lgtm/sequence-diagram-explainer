// Cloudflare Pages Function: POST /api/claude
// Passes the page's request to the Anthropic Messages API and streams the answer back.
// Switched off until the ANTHROPIC_API_KEY secret is set on the Pages project.
//
// Settings (Pages project → Settings → Variables and Secrets):
//   ANTHROPIC_API_KEY  (secret, required to switch AI on)
//   MODEL              (optional, default claude-sonnet-5-5)
//   MODEL_QUICK        (optional, default claude-haiku-5-5)
//   ALLOWED_ORIGINS    (optional, comma-separated sites allowed to call this from another
//                       domain, e.g. https://intranet.example.com)

const MAX_BODY = 12 * 1024 * 1024; // 12 MB: room for one large diagram image as base64
const IMG_RE = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/;

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export async function onRequestPost({ request, env }) {
  if (!env.ANTHROPIC_API_KEY) return json({ error: "The AI function is switched off on this site." }, 503);

  // Only this site, or sites listed in ALLOWED_ORIGINS, may call the function.
  const origin = request.headers.get("Origin");
  const self = new URL(request.url).origin;
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (origin && origin !== self && !allowed.includes(origin)) return json({ error: "This site is not allowed to use the AI function." }, 403);

  const len = Number(request.headers.get("content-length") || 0);
  if (len > MAX_BODY) return json({ error: "The image is too large. Use one under about 8 MB." }, 413);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "The request was not valid JSON." }, 400);
  }

  // input is a string, or [{role, content}] ending with the user, as the page sends it.
  let messages = Array.isArray(body.input)
    ? body.input.map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content ?? "") }))
    : [{ role: "user", content: String(body.input ?? "") }];
  messages = messages.filter((m) => m.content.trim());
  if (!messages.length || messages[messages.length - 1].role !== "user") return json({ error: "The last message must come from the user." }, 400);

  const images = (Array.isArray(body.images) ? body.images : []).slice(0, 2).map((u) => String(u).match(IMG_RE)).filter(Boolean);
  if (images.length) {
    const last = messages[messages.length - 1];
    last.content = [
      ...images.map((m) => ({ type: "image", source: { type: "base64", media_type: m[1], data: m[2] } })),
      { type: "text", text: last.content },
    ];
  }

  const quick = body.modelTier === "quick";
  const model = quick ? env.MODEL_QUICK || "claude-haiku-5-5" : env.MODEL || "claude-sonnet-5-5";
  const max_tokens = body.modelTier === "complex" ? 32000 : 2048;

  const upstream = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({ model, max_tokens, stream: true, messages }),
  });

  if (!upstream.ok) {
    let detail = "";
    try {
      detail = (await upstream.json())?.error?.message || "";
    } catch {}
    const status = upstream.status === 429 ? 429 : upstream.status === 401 || upstream.status === 403 ? 502 : 502;
    return json({ error: upstream.status === 429 ? "The AI service is busy. Try again in a minute." : `The AI service refused the request (${upstream.status}). ${detail}`.trim() }, status);
  }

  return new Response(upstream.body, {
    headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store" },
  });
}

export const onRequest = () => json({ error: "Use POST." }, 405);
