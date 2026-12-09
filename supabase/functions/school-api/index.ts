// SL Pay school fees API. Deploy with JWT verification OFF: callers authenticate with a school API key instead.
//   Authorization: Bearer slp_live_...        (or the header X-Api-Key)
//   POST /v1/invoices              create a fee request for a student
//   GET  /v1/invoices              list (?student_id= &status= &limit=)
//   GET  /v1/invoices/{id}         read one, check if it is paid
//   POST /v1/invoices/{id}/cancel  cancel one that is not paid yet
// Amounts are whole cents of SLE: 150000 = NLe 1,500.00. Full guide: docs/school-api.md
import { createClient } from "npm:@supabase/supabase-js@2";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false, autoRefreshToken: false } });
const SITE = Deno.env.get("SLPAY_SITE") ?? "https://baklash14-creator.github.io/Sl-pay/";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const fail = (status: number, code: string, message: string) => json(status, { error: { code, message } });
const CODES: Record<number, string> = { 404: "not_found", 409: "conflict", 422: "invalid_request", 429: "rate_limited" };
const rpc = async (name: string, args: Record<string, unknown>) => {
  const { data, error } = await admin.rpc(name, args);
  if (error) throw error;
  return data;
};
const withLink = (i: Record<string, unknown>) => ({ ...i, pay_url: `${SITE}#pay=${i.code}` });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

Deno.serve(async (req) => {
  try {
    const path = new URL(req.url).pathname.replace(/^.*\/school-api/, "").replace(/\/+$/, "");
    const m = /^\/v1\/invoices(?:\/([^/]+)(\/cancel)?)?$/.exec(path);
    if (!m) return fail(404, "not_found", "Unknown path. Try /v1/invoices.");

    const key = (req.headers.get("x-api-key") ?? (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "")).trim();
    if (!key.startsWith("slp_live_")) return fail(401, "unauthorized", "Send your API key as: Authorization: Bearer slp_live_...");
    const school = await rpc("slp_school_auth", { p_key: key });
    if (!school) return fail(401, "unauthorized", "That API key is not valid or was revoked.");

    const [, id, cancel] = m;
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
      const str = (v: unknown) => (typeof v === "string" ? v : v == null ? null : String(v));
      return out(await rpc("slp_school_invoice_new", {
        p_school: school, p_student_id: str(b.student_id), p_student_name: str(b.student_name), p_amount: amount,
        p_desc: str(b.description) ?? "", p_ref: str(b.reference),
      }), 201);
    }
    if (!id && req.method === "GET") {
      const q = new URL(req.url).searchParams;
      const status = q.get("status");
      if (status && !["pending", "paid", "cancelled"].includes(status)) return fail(422, "invalid_request", "status is pending, paid or cancelled.");
      const list = await rpc("slp_school_invoice_list", {
        p_school: school, p_student: q.get("student_id"), p_status: status, p_limit: Number(q.get("limit") ?? 20) || 20,
      });
      return json(200, { data: list.map(withLink) });
    }
    if (id && !UUID.test(id)) return fail(404, "not_found", "No fee request with that id.");
    if (id && !cancel && req.method === "GET") return out(await rpc("slp_school_invoice_get", { p_school: school, p_id: id }));
    if (id && cancel && req.method === "POST") return out(await rpc("slp_school_invoice_cancel", { p_school: school, p_id: id }));
    return fail(405, "method_not_allowed", "That method is not allowed here.");
  } catch (e) {
    console.error(e);
    return fail(500, "server_error", "Something went wrong. Please try again.");
  }
});
