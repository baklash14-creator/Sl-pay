// Sends a phone notification for every new row in public.notifications. Called by a database trigger with {id}.
// {key:true} returns the public VAPID key for the app. The key pair is made on first use and kept in push_keys,
// which only the service role can read. Deploy with verify_jwt off: it needs a real, fresh notification id and sends each once.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const say = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function keys() {
  const read = () => admin.from("push_keys").select("public_key,private_key").eq("id", 1).maybeSingle();
  let { data, error } = await read();
  if (error) throw error;
  if (!data) {
    const k = webpush.generateVAPIDKeys();
    await admin.from("push_keys").upsert({ id: 1, public_key: k.publicKey, private_key: k.privateKey }, { ignoreDuplicates: true });
    ({ data, error } = await read());
    if (error || !data) throw error ?? new Error("no keys");
  }
  return data;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const { id, key } = await req.json();
    if (key === true) return say({ key: (await keys()).public_key });
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return say({ error: "bad request" }, 400);

    const { data: n } = await admin.from("notifications").select("user_id,msg,created_at").eq("id", id).maybeSingle();
    if (!n || Date.now() - new Date(n.created_at).getTime() > 15 * 60_000) return say({ skipped: true });
    const { data: subs } = await admin.from("push_subs").select("endpoint,p256dh,auth").eq("user_id", n.user_id);
    if (!subs?.length) return say({ sent: 0 });
    const { error: dup } = await admin.from("push_sent").insert({ note_id: id });
    if (dup) return say({ skipped: true });

    const k = await keys();
    webpush.setVapidDetails("https://slpay.vercel.app", k.public_key, k.private_key);
    const payload = JSON.stringify({ title: "SL Pay", body: String(n.msg).slice(0, 500), tag: id });
    let sent = 0;
    await Promise.all(subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload,
          { TTL: 86400, urgency: "high", timeout: 8000 });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await admin.from("push_subs").delete().eq("endpoint", s.endpoint);
        else console.error("push", code, String(e));
      }
    }));
    return say({ sent });
  } catch (e) {
    console.error(e);
    return say({ error: "error" }, 500);
  }
});
