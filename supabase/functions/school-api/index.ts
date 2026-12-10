// SL Pay school fees API. Deploy with JWT verification OFF: callers authenticate with a school API key instead.
//   Authorization: Bearer slp_live_...        (or the header X-Api-Key)
//   POST /v1/invoices              create a fee request for a student
//   GET  /v1/invoices              list (?student_id= &status= &limit=)
//   GET  /v1/invoices/{id}         read one, check if it is paid
//   POST /v1/invoices/{id}/cancel  cancel one that is not paid yet
//   POST /v1/cli/start, /v1/cli/poll   terminal login by browser approval (no key needed)
//   GET  /v1/requests              this school's recent API calls (?limit= &errors=1), used by the slpay terminal tool
// Keys: slp_live_... makes real fee requests. slp_test_... makes test ones (sandbox): they never move money and parents cannot pay them.
// Amounts are whole cents of SLE: 150000 = NLe 1,500.00. Full guide: docs/school-api.md
import { createClient } from "npm:@supabase/supabase-js@2";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false, autoRefreshToken: false } });
const SITE = Deno.env.get("SLPAY_SITE") ?? "https://slpay.vercel.app/";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const fail = (status: number, code: string, message: string) => json(status, { error: { code, message } });
const CODES: Record<number, string> = { 403: "forbidden", 404: "not_found", 409: "conflict", 422: "invalid_request", 429: "rate_limited" };
const rpc = async (name: string, args: Record<string, unknown>) => {
  const { data, error } = await admin.rpc(name, args);
  if (error) throw error;
  return data;
};
// Test (sandbox) fee requests have no pay link: nobody can pay them.
const withLink = (i: Record<string, unknown>) => ({ ...i, pay_url: i.livemode === false ? null : `${SITE}#pay=${i.code}` });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

type Ctx = { school: string | null; key: string; detail: string | null; ip: string | null };

async function handle(req: Request, ctx: Ctx): Promise<Response> {
  try {
    const path = new URL(req.url).pathname.replace(/^.*\/school-api/, "").replace(/\/+$/, "");
    // terminal login: no key yet. start -> the owner approves on the website -> poll collects a new key once
    if (path === "/v1/cli/start" || path === "/v1/cli/poll") {
      if (req.method !== "POST") return fail(405, "method_not_allowed", "Use POST.");
      const hex = (u: Uint8Array) => [...u].map((x) => x.toString(16).padStart(2, "0")).join("");
      const sha = async (t: string) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))));
      if (path === "/v1/cli/start") {
        const AL = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", r = crypto.getRandomValues(new Uint8Array(8));
        const raw = [...r].map((x) => AL[x % AL.length]).join(""), user_code = raw.slice(0, 4) + "-" + raw.slice(4);
        const device_code = hex(crypto.getRandomValues(new Uint8Array(32)));
        const res = await rpc("slp_cli_start", { p_user_code: user_code, p_device_hash: await sha(device_code) });
        if (res?.error) return fail(Number(res.status) || 400, CODES[Number(res.status)] ?? "error", String(res.error));
        return json(200, { device_code, user_code, verification_url: `${SITE}approve.html#code=${user_code}`, interval: 3, expires_in: 600 });
      }
      let b: Record<string, unknown> = {};
      try { b = await req.json(); } catch { /* handled below */ }
      if (typeof b.device_code !== "string" || !/^[0-9a-f]{64}$/.test(b.device_code)) return fail(422, "invalid_request", "device_code is required.");
      return json(200, await rpc("slp_cli_poll", { p_device_hash: await sha(b.device_code) }));
    }

    const m = /^\/v1\/invoices(?:\/([^/]+)(\/cancel)?)?$/.exec(path);
    const isLog = path === "/v1/requests";
    if (!m && !isLog) return fail(404, "not_found", "Unknown path. Try /v1/invoices.");

    const key = (req.headers.get("x-api-key") ?? (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "")).trim();
    if (!key.startsWith("slp_live_") && !key.startsWith("slp_test_")) return fail(401, "unauthorized", "Send your API key as: Authorization: Bearer slp_live_...");
    const who = await rpc("slp_school_key_check", { p_key: key });
    if (!who) return fail(401, "unauthorized", "That API key is not valid or was revoked.");
    const school: string = who.school, mode: string = who.mode;
    ctx.school = school; ctx.key = key;

    if (isLog) {
      if (req.method !== "GET") return fail(405, "method_not_allowed", "That method is not allowed here.");
      if (mode !== "live") return fail(403, "forbidden", "Use a live key to read the request log.");
      const q = new URL(req.url).searchParams;
      const list = await rpc("slp_school_requests", { p_school: school, p_limit: Number(q.get("limit") ?? 25) || 25, p_errors: q.get("errors") === "1" });
      return json(200, { data: list });
    }

    const [, id, cancel] = m!;
    const out = (r: Record<string, unknown> | null, okStatus = 200) => {
      if (!r) return fail(404, "not_found", "No fee request with that id.");
      if (r.error) return fail(Number(r.status) || 400, CODES[Number(r.status)] ?? "error", String(r.error));
      const { replay: _, ...i } = r;
      return json(r.replay ? 200 : okStatus, withLink(i));
    };

    if (!id && req.method === "POST") {
      let b: Record<string, unknown>;
      try { b = await req.json(); } catch { return fail(400, "invalid_json", "The body must be JSON."); }
      if (b.currency !== undefined && b.currency !== "SLE") return fail(422, "invalid_request", "Only SLE is supported.");
      const amount = typeof b.amount === "number" && Number.isInteger(b.amount) ? b.amount : null;
      ctx.detail = `student ${String(b.student_id ?? "").slice(0, 40)}, amount ${amount ?? "invalid"}`;
      const str = (v: unknown) => (typeof v === "string" ? v : v == null ? null : String(v));
      return out(await rpc("slp_school_invoice_new", {
        p_school: school, p_student_id: str(b.student_id), p_student_name: str(b.student_name), p_amount: amount,
        p_desc: str(b.description) ?? "", p_ref: str(b.reference), p_mode: mode,
      }), 201);
    }
    if (!id && req.method === "GET") {
      const q = new URL(req.url).searchParams;
      const status = q.get("status");
      if (status && !["pending", "paid", "cancelled"].includes(status)) return fail(422, "invalid_request", "status is pending, paid or cancelled.");
      const list = await rpc("slp_school_invoice_list", {
        p_school: school, p_student: q.get("student_id"), p_status: status, p_limit: Number(q.get("limit") ?? 20) || 20, p_mode: mode,
      });
      return json(200, { data: list.map(withLink) });
    }
    if (id && !UUID.test(id)) return fail(404, "not_found", "No fee request with that id.");
    if (id && !cancel && req.method === "GET") return out(await rpc("slp_school_invoice_get", { p_school: school, p_id: id, p_mode: mode }));
    if (id && cancel && req.method === "POST") return out(await rpc("slp_school_invoice_cancel", { p_school: school, p_id: id, p_mode: mode }));
    return fail(405, "method_not_allowed", "That method is not allowed here.");
  } catch (e) {
    console.error(e);
    return fail(500, "server_error", "Something went wrong. Please try again.");
  }
}

// ---------- alert emails (Brevo, same secrets as the auth function) ----------
async function sendAlertMail(a: { kind: string; to: string; school: string; key?: string; ip?: string; count?: number; last?: string }) {
  const apiKey = Deno.env.get("BREVO_API_KEY");
  if (!apiKey || !a.to) return;
  let from = Deno.env.get("MAIL_FROM");
  if (!from) {
    const r = await fetch("https://api.brevo.com/v3/senders", { headers: { "api-key": apiKey } });
    if (!r.ok) throw new Error("brevo senders " + r.status);
    from = ((await r.json()).senders ?? []).find((s: { active: boolean }) => s.active)?.email;
  }
  if (!from) return;
  const where = "Open SL Pay, then Settings, School payments.";
  const off = "You can turn these emails off on the same page.";
  const subject = a.kind === "new_ip" ? "SL Pay: your API key was used from a new address" : "SL Pay: your school's API calls are failing";
  const text = a.kind === "new_ip"
    ? `The API key "${a.key ?? "unknown"}" for ${a.school} was just used from ${a.ip}. We have not seen that address with this key in the last 30 days.\n\n` +
      `If it is your school's server or your own computer, you do not need to do anything. If you do not recognise it, revoke the key now. ${where}\n\n${off}`
    : `${a.count} API calls for ${a.school} failed in the last 10 minutes. The latest problem: ${a.last || "unknown"}.\n\n` +
      `${where} The Requests tab shows every failed call and why. ${off}`;
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST", headers: { "api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({ sender: { email: from, name: "SL Pay" }, to: [{ email: a.to }], subject, textContent: text }),
  });
  if (!r.ok) console.error("alert mail", r.status, await r.text());
}

Deno.serve(async (req) => {
  const ctx: Ctx = { school: null, key: "", detail: null, ip: null };
  ctx.ip = (req.headers.get("cf-connecting-ip") ?? (req.headers.get("x-forwarded-for") ?? "").split(",")[0]).trim().slice(0, 45) || null;
  const res = await handle(req, ctx);
  // Record the call for the school (not the log reads themselves). Never delays or breaks the answer.
  const path = new URL(req.url).pathname.replace(/^.*\/school-api/, "").replace(/\/+$/, "");
  if (ctx.school && path !== "/v1/requests") {
    const job = (async () => {
      let detail = ctx.detail;
      if (res.status >= 400) detail = (await res.clone().json().catch(() => null))?.error?.message ?? detail;
      const alert = await rpc("slp_school_log", { p_school: ctx.school, p_key: ctx.key, p_method: req.method, p_path: path, p_status: res.status, p_detail: detail, p_ip: ctx.ip });
      if (alert?.kind) await sendAlertMail(alert).catch((e) => console.error("alert mail", e));
    })().catch((e) => console.error("api log", e));
    // @ts-ignore EdgeRuntime exists on Supabase
    if (typeof EdgeRuntime !== "undefined" && EdgeRuntime.waitUntil) EdgeRuntime.waitUntil(job); else await job;
  }
  return res;
});
