// Emails a receipt for every new row in public.transactions. Called by a database trigger with {id}.
// Deploy with verify_jwt off. Safe to leave public: it needs a real transaction id, only works for
// fresh transactions, and sends each one once.
import { createClient } from "npm:@supabase/supabase-js@2";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const esc = (t: string) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const ASSETS = () => (Deno.env.get("MAIL_ASSET_URL") || "https://raw.githubusercontent.com/baklash14-creator/sl-pay/main").replace(/\/+$/, "");
const KEY = () => Deno.env.get("BREVO_API_KEY") ?? "";
// Amounts are stored in cents: 100 -> "NLe 1.00", the same as in the app.
const money = (cents: number) =>
  "NLe " + (Number(cents) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// kind -> how the receipt reads
const KINDS: Record<string, { title: string; credit: boolean; color: string; sign: string }> = {
  in: { title: "Money received", credit: true, color: "#00935a", sign: "+" },
  send: { title: "Money sent", credit: false, color: "#071b24", sign: "-" },
  cash: { title: "Withdrawal", credit: false, color: "#071b24", sign: "-" },
  bill: { title: "Bill paid", credit: false, color: "#071b24", sign: "-" },
  osusu: { title: "Osusu contribution", credit: false, color: "#071b24", sign: "-" },
  save: { title: "Savings", credit: false, color: "#071b24", sign: "-" },
};

async function sender() {
  const set = Deno.env.get("MAIL_FROM");
  if (set) return set;
  const r = await fetch("https://api.brevo.com/v3/senders", { headers: { "api-key": KEY() } });
  if (!r.ok) throw new Error("brevo senders " + r.status + " " + (await r.text()));
  const list = (await r.json()).senders ?? [];
  return list.find((s: { active: boolean }) => s.active)?.email as string | undefined;
}

type Txn = { id: string; kind: string; title: string; amount: number; fee: number; created_at: string };

function receiptEmail(t: Txn, name: string) {
  const k = KINDS[t.kind] ?? { title: "Transaction", credit: false, color: "#071b24", sign: "" };
  const logo = `${ASSETS()}/icons/email-logo.png`;
  const font = "font-family:'Segoe UI',Helvetica,Arial,sans-serif;";
  const when = new Date(t.created_at).toLocaleString("en-GB", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC",
  }) + " GMT";
  const ref = t.id.slice(0, 8).toUpperCase();
  const row = (a: string, b: string, bold = false) =>
    `<tr><td valign="top" style="padding:11px 12px 11px 0;border-bottom:1px solid #e0eae7;font-size:14px;color:#586d74;white-space:nowrap">${a}</td><td align="right" style="padding:11px 0;border-bottom:1px solid #e0eae7;font-size:14px;color:#071b24;${bold ? "font-weight:700" : ""}">${b}</td></tr>`;
  const total = k.credit ? t.amount : t.amount + (t.fee || 0);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${esc(k.title)}</title></head>
<body style="margin:0;padding:0;background:#e9f0ee;${font}color:#071b24">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(k.title)}: ${money(t.amount)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e9f0ee;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;overflow:hidden;text-align:left">
<tr><td style="background:#064a3c;padding:20px 24px">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:12px"><img src="${logo}" width="48" height="48" alt="SL Pay" style="display:block;width:48px;height:48px;border:0;border-radius:12px"></td>
<td style="${font}color:#ffffff;font-size:22px;font-weight:800;line-height:24px">SL Pay<br><span style="font-size:12px;font-weight:400;color:#bfe0d5">Mobile money for Sierra Leone</span></td>
</tr></table></td></tr>
<tr><td style="padding:28px 24px 0">
<p style="margin:0 0 4px;font-size:15px;color:#586d74">Hello ${esc(name.split(" ")[0] || "there")},</p>
<h1 style="margin:0;font-size:24px;line-height:30px;color:#063c35">${esc(k.title)}</h1>
</td></tr>
<tr><td align="center" style="padding:18px 24px 4px">
<div style="background:${k.credit ? "#d9fbea" : "#f5f8f7"};border-radius:16px;padding:20px 10px;text-align:center;${font}">
<div style="font-size:34px;line-height:42px;font-weight:800;color:${k.color};white-space:nowrap">${k.sign}${money(t.amount)}</div>
</div>
</td></tr>
<tr><td style="padding:12px 24px 6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${row("Details", esc(t.title))}
${t.fee > 0 ? row("Fee", money(t.fee)) : ""}
${t.fee > 0 && !k.credit ? row("Total taken", money(total), true) : ""}
${row("Date", when)}
${row("Reference", ref)}
</table></td></tr>
<tr><td style="padding:18px 24px 26px;font-size:13px;line-height:20px;color:#586d74">Open the SL Pay app to see your balance and full history. If you do not recognise this transaction, change your PIN and password right away.</td></tr>
<tr><td style="padding:18px 24px;background:#063c35;text-align:center">
<p style="margin:0;font-size:12px;line-height:18px;color:#bfe0d5">SL Pay &middot; Mobile money wallet made in Sierra Leone</p>
</td></tr>
</table></td></tr></table></body></html>`;
  const text =
    `${k.title}: ${k.sign}${money(t.amount)}\nDetails: ${t.title}\n` +
    (t.fee > 0 ? `Fee: ${money(t.fee)}\n` : "") +
    (t.fee > 0 && !k.credit ? `Total taken: ${money(total)}\n` : "") +
    `Date: ${when}\nReference: ${ref}\n\nIf you do not recognise this transaction, change your PIN and password right away.`;
  return { subject: `${k.title}: ${money(t.amount)}`, html, text };
}

Deno.serve(async (req) => {
  try {
    const { id } = await req.json();
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return new Response("bad request", { status: 400 });
    if (!KEY()) return new Response("mail not set up", { status: 200 });

    const { data: t } = await admin.from("transactions").select("id,user_id,kind,title,amount,fee,created_at").eq("id", id).maybeSingle();
    if (!t || Date.now() - new Date(t.created_at).getTime() > 15 * 60_000) return new Response("skipped", { status: 200 });

    const { data: p } = await admin.from("profiles").select("name,email").eq("id", t.user_id).maybeSingle();
    if (!p?.email) return new Response("no email", { status: 200 });

    // Claim this transaction first. A second call for the same id stops here.
    const { error: dup } = await admin.from("txn_email_sent").insert({ txn_id: id });
    if (dup) return new Response("already sent", { status: 200 });

    const from = await sender();
    if (!from) throw new Error("no active Brevo sender");
    const m = receiptEmail(t as Txn, p.name ?? "");
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": KEY(), "Content-Type": "application/json" },
      body: JSON.stringify({
        sender: { email: from, name: "SL Pay" },
        to: [{ email: p.email }],
        subject: m.subject,
        textContent: m.text,
        htmlContent: m.html,
      }),
    });
    if (!r.ok) {
      console.error("brevo receipt", r.status, await r.text());
      await admin.from("txn_email_sent").delete().eq("txn_id", id);
      return new Response("send failed", { status: 200 });
    }
    return new Response("sent", { status: 200 });
  } catch (e) {
    console.error(e);
    return new Response("error", { status: 200 });
  }
});
