// The Judge's spoken voice. Speaks only lines the judge function already wrote to court_events
// in the last two minutes, so nobody can make the stage say arbitrary text.
import { createClient } from "npm:@supabase/supabase-js@2";

/** Finish non-urgent writes after the response is sent. */
function background(
  source: string,
  work: () => PromiseLike<{ error: unknown }>,
): void {
  const warn = (error: unknown) =>
    console.warn(`[${source}] background write failed:`, error);
  const task = Promise.resolve()
    .then(work)
    .then(({ error }) => {
      if (error) warn(error);
    })
    .catch(warn);

  const { EdgeRuntime } = globalThis as typeof globalThis & {
    EdgeRuntime?: { waitUntil(task: Promise<void>): void };
  };
  try {
    EdgeRuntime?.waitUntil(task);
  } catch (error) {
    warn(error);
  }
}

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const OPENAI_KEY = Deno.env.get("OPENAI_API_KEY") ?? "";
const MODEL = "gpt-4o-mini-tts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-region",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

const VOICE_STYLE =
  "You are a royal court judge at a party game. Deadpan, dry, slow and grand, like a theatrical British judge reading a verdict. Slight pause before the final words. Never cheerful.";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0)
    return new Response("bad id", { status: 400, headers: CORS });

  const admin = createClient(SUPABASE_URL, SERVICE_KEY);
  // Each event is voiced at most once: later requests get the stored copy.
  const file = `${id}.mp3`;
  const stored = admin.storage.from("voice").getPublicUrl(file).data.publicUrl;
  const head = await fetch(stored, { method: "HEAD" });
  if (head.ok) return Response.redirect(stored, 302);

  const { data: event } = await admin
    .from("court_events")
    .select("joke, label, score, crowned, kind, created_at")
    .eq("id", id)
    .single();
  if (!event || Date.now() - new Date(event.created_at).getTime() > 120_000) {
    return new Response("gone", { status: 404, headers: CORS });
  }
  const line =
    event.kind === "rejected"
      ? "Objection! The court judges objects, not citizens."
      : `${event.label}: ${event.score}. ${event.crowned ? "A new champion!" : ""} ${event.joke}`.trim();

  const input = line.slice(0, 300);
  let res: Response;
  try {
    res = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      signal: AbortSignal.timeout(15_000),
      headers: {
        authorization: `Bearer ${OPENAI_KEY}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        voice: "onyx",
        input,
        instructions: VOICE_STYLE,
        response_format: "mp3",
      }),
    });
  } finally {
    background("voice", () =>
      admin
        .rpc("log_api_usage", {
          p_fn: "voice",
          p_model: MODEL,
          p_chars: Array.from(input).length,
        }),
    );
  }
  if (!res.ok) {
    console.warn(
      "[voice] tts failed:",
      res.status,
      (await res.text()).slice(0, 200),
    );
    return new Response("tts failed", { status: 502, headers: CORS });
  }
  const mp3 = new Uint8Array(await res.arrayBuffer());
  await admin.storage
    .from("voice")
    .upload(file, mp3, { contentType: "audio/mpeg", upsert: false });
  return new Response(mp3, {
    headers: {
      ...CORS,
      "content-type": "audio/mpeg",
      "cache-control": "public, max-age=300",
    },
  });
});
