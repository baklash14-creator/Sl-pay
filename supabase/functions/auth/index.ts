// SL Pay sign-up, sign-in and emailed codes. Does its own authentication:
// signup / signin / forgot_* are public, everything else needs the user's token.
import { createClient } from "npm:@supabase/supabase-js@2";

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
        `If you did not ask for it, ignore this email.\n\nSL Pay is a practice app. No real money moves.`,
    }),
  });
  if (!r.ok) {
    console.error("brevo send", r.status, await r.text());
    return "The email could not be sent. Try again later.";
  }
  return null;
}

// ---------- mobile money deposits (Monime) ----------
// Only test tokens are accepted: SL Pay is a practice app and holds no real money.
const MONIME_OFF = "Mobile money is not set up yet.";
const monimeReady = () =>
  (Deno.env.get("MONIME_TOKEN") ?? "").startsWith("mon_test_") && !!Deno.env.get("MONIME_SPACE_ID");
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
  if (!r.ok || !d.result) throw new Error("monime " + r.status + " " + JSON.stringify(d.error ?? d));
  return d.result;
}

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
      authorizedPhoneNumber: "+232" + phone.slice(1),
      reference: made.id,
    }, made.id);
    await admin.from("deposits").update({ monime_id: code.id, ussd: code.ussdCode }).eq("id", made.id);
    return { id: made.id, ussd: code.ussdCode };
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

const isPin = (v: string) => /^\d{4}$/.test(v);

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
      if (!KEY()) return no(NOT_SET);
      const who = await find(s("ident"));
      if (who?.email) {
        const err = await sendCode(who.id, who.email, "password");
        if (err) console.error("forgot_send", err);
      }
      return reply({ ok: true });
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
    return no("Unknown request.");
  } catch (e) {
    console.error(e);
    return no("Something went wrong. Please try again.");
  }
});
