// SL Pay sign-up, sign-in and emailed codes. Does its own authentication:
// signup / signin / forgot_* are public, everything else needs the user's token.
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse,
} from "npm:@simplewebauthn/server@13.1.1";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, opts);
const anon = () => createClient(URL_, Deno.env.get("SUPABASE_ANON_KEY")!, opts);

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
};
const reply = (body: unknown) =>
  new Response(JSON.stringify(body), { headers: { ...cors, "Content-Type": "application/json" } });
const no = (error: string) => reply({ error });

async function rpc(name: string, args: Record<string, unknown>) {
  const { data, error } = await admin.rpc(name, args);
  if (error) throw error;
  return data;
}
const find = async (ident: string) => (ident ? (await rpc("slp_find", { p_ident: ident }))[0] : undefined);

async function signIn(ident: string, password: string) {
  const wrong = { error: "Wrong sign-in details. Try again." };
  const who = await find(ident);
  if (!who) return wrong;
  if (await rpc("slp_pw_locked", { uid: who.id })) return { error: "Too many wrong tries. Wait 15 minutes." };
  const { data, error } = await anon().auth.signInWithPassword({ email: who.auth_email, password });
  await rpc("slp_pw_result", { uid: who.id, ok: !error });
  if (error || !data.session) return wrong;
  const s = data.session;
  return { session: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at } };
}

// ---------- email layout ----------
// Table layout with inline styles so it looks right in Gmail, Outlook and phone mail apps.
// The logo and photo are loaded from the public SL Pay repository. Set the secret MAIL_ASSET_URL
// (no trailing slash) to serve them from somewhere else, for example your GitHub Pages address.
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const ASSETS = () => (Deno.env.get("MAIL_ASSET_URL") || "https://raw.githubusercontent.com/baklash14-creator/sl-pay/main").replace(/\/+$/, "");
function codeEmail(code: string, what: string) {
  const title = /pin/i.test(what) ? "Reset your PIN" : /password/i.test(what) ? "Reset your password" : "Confirm your email";
  const logo = `${ASSETS()}/icons/icon-512.png`, hero = `${ASSETS()}/img/hero.jpg`;
  const font = "font-family:'Segoe UI',Helvetica,Arial,sans-serif;";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#e9f0ee;${font}color:#071b24">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">Your SL Pay code is ${esc(code)}. It works for 10 minutes.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e9f0ee;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;overflow:hidden">

<tr><td style="background:#064a3c;padding:20px 24px">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:12px"><img src="${logo}" width="48" height="48" alt="SL Pay" style="display:block;width:48px;height:48px;border:0;border-radius:12px"></td>
<td style="${font}color:#ffffff;font-size:22px;font-weight:800;line-height:24px">SL Pay<br><span style="font-size:12px;font-weight:400;color:#bfe0d5">Mobile money for Sierra Leone</span></td>
</tr></table>
</td></tr>

<tr><td style="padding:0;line-height:0;font-size:0"><img src="${hero}" width="480" alt="Send and receive money with SL Pay" style="display:block;width:100%;max-width:480px;height:auto;border:0"></td></tr>

<tr><td style="padding:28px 28px 0">
<h1 style="margin:0 0 10px;font-size:24px;line-height:30px;color:#063c35">${esc(title)}</h1>
<p style="margin:0;font-size:16px;line-height:24px;color:#33474e">Use this code to ${esc(what)}. Type it into the SL Pay app to continue.</p>
</td></tr>

<tr><td align="center" style="padding:22px 28px 6px">
<div style="background:#c8f25c;border-radius:16px;padding:18px 10px;text-align:center;font-size:38px;line-height:44px;letter-spacing:12px;text-indent:12px;font-weight:800;color:#063c35;${font}">${esc(code)}</div>
</td></tr>
<tr><td align="center" style="padding:10px 28px 22px;font-size:13px;color:#586d74">This code expires in <strong style="color:#063c35">10 minutes</strong>.</td></tr>

<tr><td style="padding:0 28px 28px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#fff6e5;border-left:4px solid #f0a30a;border-radius:8px;padding:14px 16px;font-size:13px;line-height:20px;color:#7a4b00"><strong>Keep it private.</strong> SL Pay staff will never ask for this code. Never share it with anyone.</td></tr></table>
</td></tr>

<tr><td style="padding:20px 28px;background:#063c35;text-align:center">
<p style="margin:0 0 6px;font-size:12px;line-height:18px;color:#bfe0d5">If you did not ask for this code, you can ignore this email. Your account is safe.</p>
<p style="margin:0;font-size:12px;color:#8fb8aa">SL Pay &middot; Mobile money wallet made in Sierra Leone</p>
</td></tr>

</table></td></tr></table></body></html>`;
}

// ---------- email (Brevo) ----------
const KEY = () => Deno.env.get("BREVO_API_KEY") ?? "";
const NOT_SET = "Email sending is not set up yet. Try again later.";
async function sender() {
  const set = Deno.env.get("MAIL_FROM");
  if (set) return set;
  const r = await fetch("https://api.brevo.com/v3/senders", { headers: { "api-key": KEY() } });
  if (!r.ok) throw new Error("brevo senders " + r.status + " " + (await r.text()));
  const list = (await r.json()).senders ?? [];
  return list.find((s: { active: boolean }) => s.active)?.email as string | undefined;
}
async function sendCode(uid: string, to: string, purpose: string) {
  if (!KEY()) return NOT_SET;
  const from = await sender();
  if (!from) return NOT_SET;
  const code = await rpc("slp_make_code", { uid, p_purpose: purpose });
  if (!code) return "Please wait a minute before asking for another code.";
  const what = purpose === "pin" ? "reset your PIN" : purpose === "password" ? "reset your password" : "confirm your email";
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": KEY(), "Content-Type": "application/json" },
    body: JSON.stringify({
      sender: { email: from, name: "SL Pay" },
      to: [{ email: to }],
      subject: `${code} is your SL Pay code`,
      textContent:
        `Your code to ${what} is ${code}.\n\nIt works for 10 minutes. Never share it with anyone.\n` +
        `If you did not ask for it, ignore this email.`,
      htmlContent: codeEmail(String(code), what),
    }),
  });
  if (!r.ok) {
    console.error("brevo send", r.status, await r.text());
    return "The email could not be sent. Try again later.";
  }
  return null;
}

// ---------- WhatsApp (Meta WhatsApp Cloud API) ----------
// Secrets to set: WHATSAPP_TOKEN (permanent access token), WHATSAPP_PHONE_ID (the sending number's ID).
// Optional: WHATSAPP_TEMPLATE (default slpay_code) and WHATSAPP_LANG (default en).
// The template must be an approved AUTHENTICATION template with a "copy code" button.
// WhatsApp only lets a business start a chat with an approved template, so plain text would be refused.
const WA_TOKEN = () => Deno.env.get("WHATSAPP_TOKEN") ?? "";
const WA_ID = () => Deno.env.get("WHATSAPP_PHONE_ID") ?? "";
const WA_NOT_SET = "WhatsApp codes are not set up yet. Use email instead.";
const waReady = () => !!WA_TOKEN() && !!WA_ID();
// 076123456 becomes 23276123456
const waNumber = (phone: string) => (/^0\d{8}$/.test(phone) ? "232" + phone.slice(1) : null);
async function sendWhatsAppCode(uid: string, phone: string, purpose: string) {
  if (!waReady()) return WA_NOT_SET;
  if (purpose !== "password" && purpose !== "pin") return "Unknown request.";
  const to = waNumber(phone);
  if (!to) return "That phone number cannot get WhatsApp codes.";
  const code = await rpc("slp_make_code", { uid, p_purpose: purpose });
  if (!code) return "Please wait a minute before asking for another code.";
  await rpc("slp_code_channel", { uid, p_purpose: purpose, p_channel: "whatsapp" });
  const text = String(code);
  const r = await fetch(`https://graph.facebook.com/v21.0/${WA_ID()}/messages`, {
    method: "POST",
    headers: { Authorization: "Bearer " + WA_TOKEN(), "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: {
        name: Deno.env.get("WHATSAPP_TEMPLATE") || "slpay_code",
        language: { code: Deno.env.get("WHATSAPP_LANG") || "en" },
        components: [
          { type: "body", parameters: [{ type: "text", text }] },
          { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text }] },
        ],
      },
    }),
  });
  if (!r.ok) {
    console.error("whatsapp send", r.status, await r.text());
    return "The WhatsApp message could not be sent. Try email instead.";
  }
  return null;
}

// ---------- mobile money deposits (Monime) ----------
// Test tokens (mon_test_) always work. A live token only works once MONIME_ALLOW_LIVE=yes is set as a secret,
// so real money cannot start moving by accident.
const MONIME_OFF = "Mobile money is not set up yet.";
const monimeReady = () => {
  const t = Deno.env.get("MONIME_TOKEN") ?? "";
  const ok = t.startsWith("mon_test_") || (t.startsWith("mon_") && Deno.env.get("MONIME_ALLOW_LIVE") === "yes");
  return ok && !!Deno.env.get("MONIME_SPACE_ID");
};
class MonimeError extends Error {
  constructor(public status: number, msg: string) { super(msg); }
}
async function monime(path: string, body?: unknown, key?: string) {
  const r = await fetch("https://api.monime.io/v1" + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + Deno.env.get("MONIME_TOKEN"),
      "Monime-Space-Id": Deno.env.get("MONIME_SPACE_ID")!,
      "Monime-Version": "caph.2025-08-23",
      "Content-Type": "application/json",
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.result) throw new MonimeError(r.status, "monime " + r.status + " " + JSON.stringify(d.error ?? d));
  return d.result;
}

// Orange Money = m17, Afrimoney (Africell) = m18, from the first 3 digits. Used only to show the network name.
const NETS: Record<string, [string, string[]]> = {
  m17: ["Orange Money", ["072", "073", "075", "076", "078", "079"]],
  m18: ["Afrimoney", ["030", "033", "077", "080", "088", "090", "099"]],
};
const netOf = (phone: string) => Object.entries(NETS).find(([, [, p]]) => p.includes(phone.slice(0, 3)));

async function depositStart(uid: string, phone: string, amount: number) {
  if (!monimeReady()) return { error: MONIME_OFF };
  const made = await rpc("slp_deposit_new", { uid, p_phone: phone, p_amount: amount });
  if (made.error) return made;
  try {
    const code = await monime("/payment-codes", {
      name: "SL Pay deposit",
      mode: "one_time",
      amount: { currency: "SLE", value: amount },
      duration: "15m",
      // Without this Monime picked one network, and the other refused the code ("cannot be used on Afrimoney").
      // Both networks are allowed. The code is not locked to a phone number, because Monime refuses that together with providers.
      authorizedProviders: ["m17", "m18"],
      reference: made.id,
    }, made.id);
    await admin.from("deposits").update({ monime_id: code.id, ussd: code.ussdCode }).eq("id", made.id);
    return { id: made.id, ussd: code.ussdCode, network: netOf(phone)?.[1][0] };
  } catch (e) {
    console.error(e);
    await rpc("slp_deposit_settle", { p_id: made.id, p_paid: false });
    return { error: "Mobile money did not answer. Try again." };
  }
}

// Asks Monime about each waiting deposit. The phone is never trusted to say "paid".
async function depositCheck(uid: string) {
  const { data } = await admin.from("deposits").select("id,monime_id,amount").eq("user_id", uid)
    .eq("status", "pending").not("monime_id", "is", null).order("created_at", { ascending: false }).limit(6);
  const done: Record<string, string> = {};
  if (!monimeReady()) return { deposits: done };
  for (const d of data ?? []) {
    try {
      const code = await monime("/payment-codes/" + encodeURIComponent(d.monime_id));
      const paid = code.status === "completed" && code.amount?.currency === "SLE" && Number(code.amount?.value) === Number(d.amount);
      if (paid || code.status === "expired" || code.status === "cancelled") {
        await rpc("slp_deposit_settle", { p_id: d.id, p_paid: paid });
        done[d.id] = paid ? "completed" : "failed";
      }
    } catch (e) {
      console.error(e);
    }
  }
  return { deposits: done };
}

// ---------- withdrawals and sends to mobile money (Monime payout) ----------
// "send" = paying someone else's mobile money number (they need no SL Pay account). Same payout, but shown as a send.
// The wallet is debited first. The money only goes back when Monime clearly refuses (4xx) or reports a failed payout.
// A timeout or server error leaves the withdrawal pending so a payout that did go out is never paid twice.
async function withdrawStart(uid: string, phone: string, provider: string, amount: number, pin: string, send: boolean) {
  if (!monimeReady()) return { error: MONIME_OFF };
  const made = await rpc("slp_withdraw_new", { uid, p_phone: phone, p_provider: provider, p_amount: amount, p_pin: pin, p_send: send });
  if (made.error) return made;
  try {
    const out = await monime("/payouts", {
      amount: { currency: "SLE", value: amount },
      destination: { type: "momo", providerId: provider, phoneNumber: "+232" + phone.slice(1) },
      metadata: { withdrawal: made.id },
    }, made.id);
    await admin.from("withdrawals").update({ monime_id: out.id }).eq("id", made.id);
    return { id: made.id };
  } catch (e) {
    console.error(e);
    if (e instanceof MonimeError && e.status >= 400 && e.status < 500) {
      await rpc("slp_withdraw_settle", { p_id: made.id, p_paid: false });
      return { error: send ? "Mobile money refused the payment. Your money was returned." : "Mobile money refused the withdrawal. Your money was returned." };
    }
    return { id: made.id };
  }
}

async function withdrawCheck(uid: string) {
  const { data } = await admin.from("withdrawals").select("id,monime_id").eq("user_id", uid)
    .eq("status", "pending").not("monime_id", "is", null).order("created_at", { ascending: false }).limit(6);
  const done: Record<string, string> = {};
  if (!monimeReady()) return { withdrawals: done };
  for (const w of data ?? []) {
    try {
      const out = await monime("/payouts/" + encodeURIComponent(w.monime_id));
      if (out.status === "completed") {
        await rpc("slp_withdraw_settle", { p_id: w.id, p_paid: true });
        done[w.id] = "completed";
      } else if (out.status === "failed" || out.status === "cancelled" || out.status === "rejected") {
        await rpc("slp_withdraw_settle", { p_id: w.id, p_paid: false });
        done[w.id] = "failed";
      }
    } catch (e) {
      console.error(e);
    }
  }
  return { withdrawals: done };
}

// ---------- school fees ----------
// After a parent pays, tell the school's system. The payment already stands whether or not this works:
// the school can always ask the API for the invoice. One retry, 5 second limit, redirects are not followed.
async function sendSchoolHook(invoiceId: string) {
  try {
    const h = await rpc("slp_school_hook", { p_invoice: invoiceId });
    if (!h?.url) return;
    const body = JSON.stringify(h.event);
    const t = Math.floor(Date.now() / 1000);
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(h.secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const sig = [...new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${body}`)))]
      .map((x) => x.toString(16).padStart(2, "0")).join("");
    let ok = false;
    for (let n = 1; n <= 2 && !ok; n++) {
      let status: number | null = null, error: string | null = null;
      try {
        const r = await fetch(h.url, {
          method: "POST", redirect: "manual", signal: AbortSignal.timeout(5000),
          headers: { "Content-Type": "application/json", "User-Agent": "SLPay-Webhook/1", "X-SLPay-Signature": `t=${t},v1=${sig}` },
          body,
        });
        status = r.status;
        ok = r.status >= 200 && r.status < 300;
        if (!ok) error = r.status >= 300 && r.status < 400 ? `Redirected (HTTP ${r.status}). Use the final address.` : `Your server answered HTTP ${r.status}`;
      } catch (e) {
        console.error("school hook", e);
        error = e instanceof DOMException && e.name === "TimeoutError" ? "No answer within 5 seconds" : "Could not connect to your server";
      }
      await rpc("slp_school_delivery", { p_invoice: invoiceId, p_attempt: n, p_ok: ok, p_status: status, p_error: error });
    }
    await rpc("slp_school_hook_result", { p_invoice: invoiceId, p_ok: ok });
  } catch (e) {
    console.error("school hook", e);
  }
}

// Runs after the reply is sent, so nobody waits on a school's server.
const later = (job: Promise<unknown>) => {
  // deno-lint-ignore no-explicit-any
  const rt = (globalThis as any).EdgeRuntime;
  if (rt?.waitUntil) { rt.waitUntil(job); return Promise.resolve(); }
  return job;
};

// A 4-digit PIN, or a one-use fingerprint approval ("bio:" + 48 hex characters) in its place.
const isPin = (v: string) => /^\d{4}$/.test(v) || /^bio:[0-9a-f]{48}$/.test(v);

// Websites that may use fingerprint login. A passkey only works on the exact host it was made for.
const PK_HOSTS: Record<string, string> = {
  "slpay.vercel.app": "slpay.vercel.app",
  "baklash14-creator.github.io": "baklash14-creator.github.io",
};
const b64url = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64url = (t: string) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const b = await req.json();
    const s = (k: string) => String(b[k] ?? "").trim();
    const password = String(b.password ?? "");

    if (b.action === "signup") {
      const name = s("name"), phone = s("phone"), email = s("email").toLowerCase(),
        alias = s("alias").toLowerCase().replace(/^@/, ""), pin = s("pin");
      if (name.length < 3 || name.length > 40) return no("Enter your full name.");
      if (!/^0\d{8}$/.test(phone)) return no("Enter a 9-digit number starting with 0.");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 80) return no("That email does not look right.");
      if (alias && !/^[a-z0-9_]{3,19}$/.test(alias)) return no("Alias: 3 to 19 letters, numbers or _.");
      if (password.length < 6 || password.length > 72) return no("Password: 6 to 72 characters.");
      if (!isPin(pin)) return no("Choose a 4-digit PIN.");
      const taken = await rpc("slp_taken", { p_phone: phone, p_email: email, p_alias: alias });
      if (taken) return no(taken);
      const { data, error } = await admin.auth.admin.createUser({
        email: `${crypto.randomUUID()}@slpay.example.com`, password, email_confirm: true,
      });
      if (error) return no(/password/i.test(error.message) ? "Choose a stronger password." : "Could not create the account.");
      try {
        await rpc("slp_create_profile", { uid: data.user.id, p_name: name, p_phone: phone, p_email: email, p_alias: alias, p_pin: pin });
      } catch (e) {
        await admin.auth.admin.deleteUser(data.user.id);
        throw e;
      }
      return reply(await signIn(phone, password));
    }

    if (b.action === "signin") return reply(await signIn(s("ident"), password));

    // Same answer whether or not the account exists.
    if (b.action === "forgot_send") {
      const wa = b.via === "whatsapp";
      if (wa ? !waReady() : !KEY()) return no(wa ? WA_NOT_SET : NOT_SET);
      const who = await find(s("ident"));
      if (who && wa) {
        const { data: p } = await admin.from("profiles").select("phone").eq("id", who.id).single();
        const err = p?.phone ? await sendWhatsAppCode(who.id, p.phone, "password") : "no phone";
        if (err) console.error("forgot_send whatsapp", err);
      } else if (who?.email) {
        const err = await sendCode(who.id, who.email, "password");
        if (err) console.error("forgot_send", err);
      }
      return reply({ ok: true, via: wa ? "whatsapp" : "email" });
    }
    if (b.action === "forgot_reset") {
      if (password.length < 6 || password.length > 72) return no("Password: 6 to 72 characters.");
      const who = await find(s("ident"));
      if (!who || !(await rpc("slp_use_code", { uid: who.id, p_purpose: "password", p_code: s("code") })))
        return no("That code is wrong or has expired.");
      const { error } = await admin.auth.admin.updateUserById(who.id, { password });
      if (error) return no("Choose a stronger password.");
      await rpc("slp_pw_result", { uid: who.id, ok: true });
      return reply({ ok: true });
    }

    // ---------- signed-in actions ----------
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = await admin.auth.getUser(token);
    if (!u?.user) return reply({ error: "Please sign in again.", signout: true });
    const uid = u.user.id;
    const { data: me } = await admin.from("profiles").select("phone,email").eq("id", uid).single();
    if (!me) return reply({ error: "Please sign in again.", signout: true });

    if (b.action === "send_code") {
      const purpose = s("purpose");
      if (purpose !== "pin" && purpose !== "verify") return no("Unknown request.");
      if (b.via === "whatsapp") {
        if (purpose !== "pin") return no("Unknown request.");
        const err = await sendWhatsAppCode(uid, me.phone, purpose);
        return err ? no(err) : reply({ ok: true, via: "whatsapp" });
      }
      if (!me.email) return no("Add an email to your account first.");
      const err = await sendCode(uid, me.email, purpose);
      return err ? no(err) : reply({ ok: true });
    }
    if (b.action === "pin_reset") {
      if (!isPin(s("pin"))) return no("Choose a 4-digit PIN.");
      if (!(await rpc("slp_use_code", { uid, p_purpose: "pin", p_code: s("code") })))
        return no("That code is wrong or has expired.");
      await rpc("slp_set_pin", { uid, p_pin: s("pin") });
      return reply({ ok: true });
    }
    if (b.action === "verify_email") {
      return (await rpc("slp_use_code", { uid, p_purpose: "verify", p_code: s("code") }))
        ? reply({ ok: true }) : no("That code is wrong or has expired.");
    }
    if (b.action === "change_password") {
      const next = String(b.next ?? "");
      if (next.length < 6 || next.length > 72) return no("Password: 6 to 72 characters.");
      const check = await signIn(me.phone, password);
      if ("error" in check) return no("Current password is wrong.");
      const { error } = await admin.auth.admin.updateUserById(uid, { password: next });
      if (error) return no("Choose a stronger password.");
      return reply(await signIn(me.phone, next));
    }
    if (b.action === "deposit_start") return reply(await depositStart(uid, s("phone"), Math.round(Number(b.amount) || 0)));
    if (b.action === "deposit_check") return reply(await depositCheck(uid));
    if (b.action === "withdraw_start") {
      if (!isPin(s("pin"))) return no("Enter your 4-digit PIN.");
      return reply(await withdrawStart(uid, s("phone"), s("provider"), Math.round(Number(b.amount) || 0), s("pin"), b.send === true));
    }
    if (b.action === "withdraw_check") return reply(await withdrawCheck(uid));

    // fingerprint / Face ID (WebAuthn). Needs migration 14. The PIN is needed to turn it on or remove a phone.
    if (typeof b.action === "string" && b.action.startsWith("pk_")) {
      const rpID = PK_HOSTS[String(b.host ?? "")];
      if (!rpID) return no("Fingerprint login is not available on this website address.");
      const origin = "https://" + rpID;
      const list = () => rpc("slp_pk_list", { uid, p_rp: rpID });

      if (b.action === "pk_status") return reply({ keys: await list() });

      if (b.action === "pk_reg_options") {
        const bad = await rpc("slp_pk_pin", { uid, p_pin: s("pin") });
        if (bad) return no(bad);
        const have = (await list()) as { id: string }[];
        const opts = await generateRegistrationOptions({
          rpName: "SL Pay", rpID, userName: me.phone, userDisplayName: me.phone,
          userID: new TextEncoder().encode(uid), attestationType: "none",
          excludeCredentials: have.map((k) => ({ id: k.id })),
          authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
        });
        await rpc("slp_pk_challenge_set", { uid, p_kind: "reg", p_challenge: opts.challenge });
        return reply({ options: opts });
      }
      if (b.action === "pk_reg_verify") {
        const challenge = await rpc("slp_pk_challenge_take", { uid, p_kind: "reg" });
        if (!challenge) return no("That took too long. Try again.");
        const v = await verifyRegistrationResponse({
          response: b.response, expectedChallenge: challenge, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true,
        });
        if (!v.verified || !v.registrationInfo) return no("Could not set up fingerprint login.");
        const c = v.registrationInfo.credential;
        try {
          await rpc("slp_pk_add", {
            uid, p_id: c.id, p_rp: rpID, p_key: b64url(c.publicKey), p_counter: c.counter,
            p_transports: Array.isArray(b.response?.response?.transports) ? b.response.response.transports.slice(0, 5).map(String) : null,
            p_label: s("label"),
          });
        } catch (_e) {
          return no("You already have 5 phones set up. Remove one first.");
        }
        return reply({ ok: true, id: c.id, keys: await list() });
      }

      // A fingerprint check. purpose "pay" returns a one-use token that stands in for the PIN; "unlock" only says yes.
      if (b.action === "pk_auth_options") {
        const keys = (await list()) as { id: string; transports?: string[] }[];
        if (!keys.length) return reply({ error: "Fingerprint login is not set up.", none: true });
        const opts = await generateAuthenticationOptions({
          rpID, userVerification: "required",
          allowCredentials: keys.map((k) => ({ id: k.id, transports: (k.transports ?? undefined) as never })),
        });
        await rpc("slp_pk_challenge_set", { uid, p_kind: "auth", p_challenge: opts.challenge });
        return reply({ options: opts });
      }
      if (b.action === "pk_auth_verify") {
        const challenge = await rpc("slp_pk_challenge_take", { uid, p_kind: "auth" });
        if (!challenge) return no("That took too long. Try again.");
        const key = await rpc("slp_pk_get", { uid, p_id: String(b.response?.id ?? "") });
        if (!key || key.rp_id !== rpID) return reply({ error: "This phone is not set up for fingerprint login.", none: true });
        let v;
        try {
          v = await verifyAuthenticationResponse({
            response: b.response, expectedChallenge: challenge, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true,
            credential: { id: key.id, publicKey: unb64url(key.public_key), counter: Number(key.counter), transports: key.transports ?? undefined },
          });
        } catch (e) {
          console.error("pk verify", e);
          return no("Fingerprint check failed. Use your PIN.");
        }
        if (!v.verified) return no("Fingerprint check failed. Use your PIN.");
        await rpc("slp_pk_touch", { uid, p_id: key.id, p_counter: v.authenticationInfo.newCounter });
        if (s("purpose") === "pay") return reply({ ok: true, token: await rpc("slp_bio_issue", { uid }) });
        return reply({ ok: true });
      }
      if (b.action === "pk_remove") {
        if (!isPin(s("pin"))) return no("Enter your 4-digit PIN.");
        const r = await rpc("slp_pk_remove", { uid, p_id: s("id"), p_pin: s("pin") });
        return reply(r.error ? r : { ok: true, keys: await list() });
      }
      return no("Unknown request.");
    }

    // agents: your own agent code, cash in / cash out with an agent, and (admin only) making someone an agent
    if (b.action === "agent_info") return reply({ agent: await rpc("slp_my_agent", { p_user: uid }) });
    if (b.action === "agent_lookup") return reply(await rpc("slp_agent_lookup", { p_code: s("code") }));
    if (b.action === "agent_request") return reply(await rpc("slp_agent_request", { uid, p_code: s("code"), p_kind: s("kind"), p_amount: Math.round(Number(b.amount) || 0), p_pin: s("pin") }));
    if (b.action === "agent_pending") return reply(await rpc("slp_agent_pending", { uid }));
    if (b.action === "agent_confirm") return reply(await rpc("slp_agent_confirm", { uid, p_id: s("id"), p_pin: s("pin") }));
    if (b.action === "agent_cancel") return reply(await rpc("slp_agent_cancel", { uid, p_id: s("id") }));
    if (b.action === "agent_make") {
      const { data: me } = await admin.from("profiles").select("is_admin").eq("id", uid).single();
      if (!me?.is_admin) return reply({ error: "Admins only." });
      return reply(await rpc("slp_make_agent", { p_phone: s("phone"), p_shop: s("shop") }));
    }

    // school fees: the owner side (register, keys, webhook) and the parent side (look up a code, pay it)
    if (b.action === "school_state") return reply(await rpc("slp_school_state", { uid }));
    if (b.action === "school_create") return reply(await rpc("slp_school_create", { uid, p_name: s("name") }));
    if (b.action === "school_key_new") {
      const mode = s("mode") === "test" ? "test" : "live";
      if (mode === "live" && !isPin(s("pin"))) return no("Enter your 4-digit PIN.");
      return reply(await rpc("slp_school_key_new", { uid, p_label: s("label"), p_pin: s("pin"), p_mode: mode }));
    }
    if (b.action === "school_key_revoke") {
      if (!isPin(s("pin"))) return no("Enter your 4-digit PIN.");
      if (!/^[0-9a-f-]{36}$/.test(s("id"))) return no("Unknown key.");
      return reply(await rpc("slp_school_key_revoke", { uid, p_id: s("id"), p_pin: s("pin") }));
    }
    // terminal login: the school owner allows the slpay command-line tool to connect (needs migration 10)
    if (b.action === "cli_lookup") return reply(await rpc("slp_cli_lookup", { uid, p_code: s("code") }));
    if (b.action === "cli_decide") {
      if (!isPin(s("pin"))) return no("Enter your 4-digit PIN.");
      return reply(await rpc("slp_cli_decide", { uid, p_code: s("code"), p_pin: s("pin"), p_allow: b.allow === true }));
    }
    if (b.action === "school_webhook") return reply(await rpc("slp_school_webhook", { uid, p_url: s("url") }));
    if (b.action === "school_lookup") return reply(await rpc("slp_school_lookup", { p_code: s("code") }));

    // API dashboard tabs (the school owner only; every query is scoped to the caller's own school)
    if (b.action === "school_requests") {
      const before = Number(b.before);
      return reply({ rows: await rpc("slp_school_requests_owner", { uid, p_limit: Math.min(Number(b.limit) || 30, 100), p_errors: b.errors === true, p_before: Number.isFinite(before) && before > 0 ? before : null }) });
    }
    if (b.action === "school_students") return reply(await rpc("slp_school_students", { uid }));
    if (b.action === "school_deliveries") return reply({ rows: await rpc("slp_school_deliveries", { uid, p_limit: 40 }) });
    if (b.action === "school_alerts") return reply(await rpc("slp_school_alerts_set", { uid, p_on: b.on === true }));
    if (b.action === "school_resend") {
      if (!/^[0-9a-f-]{36}$/.test(s("id"))) return no("Unknown fee request.");
      const c = await rpc("slp_school_resend_check", { uid, p_invoice: s("id") });
      if (c.error) return reply(c);
      await later(sendSchoolHook(s("id")));
      return reply({ ok: true });
    }
    if (b.action === "school_test_pay") {
      if (!/^[0-9a-f-]{36}$/.test(s("id"))) return no("Unknown fee request.");
      const r = await rpc("slp_school_test_pay", { uid, p_invoice: s("id") });
      if (r.id) await later(sendSchoolHook(r.id));
      return reply(r);
    }
    if (b.action === "school_pay") {
      if (!isPin(s("pin"))) return no("Enter your 4-digit PIN.");
      const r = await rpc("slp_school_pay", { uid, p_code: s("code"), p_pin: s("pin") });
      if (r.id) await later(sendSchoolHook(r.id));
      return reply(r);
    }
    return no("Unknown request.");
  } catch (e) {
    console.error(e);
    return no("Something went wrong. Please try again.");
  }
});
