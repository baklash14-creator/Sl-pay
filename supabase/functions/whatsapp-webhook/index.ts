// WhatsApp webhook for the Meta WhatsApp Cloud API.
// Meta asks for two things when you set up the webhook: a Callback URL and a Verify token.
//   Callback URL:  https://<your-project-ref>.supabase.co/functions/v1/whatsapp-webhook
//   Verify token:  any secret text you choose. Save the same text as the secret WHATSAPP_VERIFY_TOKEN.
// Optional: save the app secret (Meta app > Settings > Basic) as WHATSAPP_APP_SECRET.
// Then messages that do not really come from Meta are refused.
// Deploy with: supabase functions deploy whatsapp-webhook --no-verify-jwt
// This function only answers Meta. It does not read, store or act on message contents.

const same = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

async function signed(body: string, secret: string, header: string | null) {
  if (!header || !header.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body)));
  const hex = Array.from(mac, (x) => x.toString(16).padStart(2, "0")).join("");
  return same(hex, header.slice(7).toLowerCase());
}

export async function handle(req: Request): Promise<Response> {
  if (req.method === "GET") {
    // Meta calls this once, when you press "Verify and save".
    const q = new URL(req.url).searchParams;
    const token = Deno.env.get("WHATSAPP_VERIFY_TOKEN") ?? "";
    if (token && q.get("hub.mode") === "subscribe" && same(q.get("hub.verify_token") ?? "", token)) {
      return new Response(q.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
    }
    return new Response("Forbidden", { status: 403 });
  }
  if (req.method === "POST") {
    const raw = await req.text();
    if (raw.length > 1_000_000) return new Response("Too large", { status: 413 });
    const secret = Deno.env.get("WHATSAPP_APP_SECRET");
    if (secret && !(await signed(raw, secret, req.headers.get("x-hub-signature-256")))) {
      return new Response("Forbidden", { status: 403 });
    }
    // Delivery updates arrive here. Nothing needs to be done with them yet, so just say thanks.
    return new Response("ok", { status: 200 });
  }
  return new Response("Method not allowed", { status: 405 });
}

Deno.serve(handle);
