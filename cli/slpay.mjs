#!/usr/bin/env node
// SL Pay terminal tool for schools (API users). Needs Node 18 or newer. No install, no packages.
//   node slpay.mjs help
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const DEFAULT_BASE = "https://iorqovtgrpqfsoramdfo.supabase.co/functions/v1/school-api/v1";
const FILE = path.join(os.homedir(), ".slpay.json");
const [, , cmd = "help", ...rest] = process.argv;

// ---------- small helpers ----------
const opts = {}; const args = [];
for (let i = 0; i < rest.length; i++) {
  const a = rest[i];
  if (a.startsWith("--")) { const k = a.slice(2); const nx = rest[i + 1]; if (nx === undefined || nx.startsWith("--")) opts[k] = true; else { opts[k] = nx; i++; } }
  else args.push(a);
}
const NLe = (cents) => "NLe " + (Number(cents) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pad = (s, n) => String(s ?? "").slice(0, n).padEnd(n);
const when = (t) => (t ? new Date(t).toLocaleString() : "-");
const die = (m) => { console.error("Error: " + m); process.exit(1); };

function loadConfig() {
  let c = {};
  try { c = JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { /* not logged in */ }
  return { key: process.env.SLPAY_API_KEY || c.key, base: (process.env.SLPAY_API_BASE || opts.base || c.base || DEFAULT_BASE).replace(/\/+$/, "") };
}
function saveConfig(c) {
  fs.writeFileSync(FILE, JSON.stringify(c), { mode: 0o600 });
  try { fs.chmodSync(FILE, 0o600); } catch { /* Windows */ }
}

async function api(method, p, body) {
  const { key, base } = loadConfig();
  if (!key) die("You are not logged in. Run:  node slpay.mjs login");
  let r;
  try {
    r = await fetch(base + p, { method, headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  } catch (e) { die("Cannot reach SL Pay (" + (e.cause?.code || e.message) + "). Check your internet."); }
  let j = null; try { j = await r.json(); } catch { /* empty */ }
  if (!r.ok) die(`${r.status} ${j?.error?.code ?? ""}: ${j?.error?.message ?? "request failed"}`);
  return j;
}

function openBrowser(url) {
  try {
    const [c, a] = process.platform === "win32" ? ["rundll32", ["url.dll,FileProtocolHandler", url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
    const p = spawn(c, a, { stdio: "ignore", detached: true }); p.on("error", () => {}); p.unref();
  } catch { /* the link is printed anyway */ }
}

// reads a line without showing it (for the API key)
function ask(question, hidden = false) {
  return new Promise((resolve) => {
    process.stdout.write(question);
    const stdin = process.stdin;
    if (!hidden || !stdin.isTTY) {
      stdin.setEncoding("utf8"); stdin.resume();
      stdin.once("data", (d) => { stdin.pause(); resolve(String(d).split(/\r?\n/)[0].trim()); });
      return;
    }
    let buf = "";
    stdin.setRawMode(true); stdin.resume(); stdin.setEncoding("utf8");
    const on = (ch) => {
      for (const c of ch) {
        if (c === "\r" || c === "\n") { stdin.setRawMode(false); stdin.pause(); stdin.off("data", on); process.stdout.write("\n"); return resolve(buf.trim()); }
        if (c === "\u0003") { process.stdout.write("\n"); process.exit(130); }
        if (c === "\u007f" || c === "\b") buf = buf.slice(0, -1); else buf += c;
      }
    };
    stdin.on("data", on);
  });
}

const invLine = (i) => `${pad(i.code, 9)}${pad(i.status, 10)}${pad(i.student_id, 14)}${pad(i.student_name, 22)}${pad(NLe(i.amount), 16)}${when(i.created_at)}`;
const reqLine = (r) => `${pad(when(r.time), 26)}${pad(r.method, 6)}${pad(r.status, 5)}${pad(r.path, 44)}${pad(r.key ?? "", 24)}${r.detail ?? ""}`;

const HELP = `SL Pay terminal tool

  node slpay.mjs login                 log in: opens SL Pay in your browser, you tap Allow there
  node slpay.mjs login --key           log in by pasting an API key instead (typed hidden)
  node slpay.mjs whoami                show who you are logged in as and test the connection
  node slpay.mjs logout                forget the saved key on this computer

  node slpay.mjs requests              see your recent API requests (newest first)
        --limit 50                     how many (up to 200, default 25)
        --errors                       only the ones that failed
        --watch                        keep running and show new requests as they arrive

  node slpay.mjs invoices              list fee requests
        --status pending|paid|cancelled   --student STU-0042   --limit 20
  node slpay.mjs create --student STU-0042 --name "Aminata Kamara" --amount 1500 [--desc "Term 1"] [--ref TERM1-STU-0042]
                                       create a fee request. --amount is in NLe (1500 = NLe 1,500.00)
  node slpay.mjs get <id>              show one fee request
  node slpay.mjs cancel <id>           cancel a fee request that is not paid yet

Other: SLPAY_API_KEY in the environment is used instead of a saved login. --base <url> changes the server address.
Your key is saved in ${FILE} (readable only by you). Keep it secret.`;

// ---------- commands ----------
async function main() {
  if (cmd === "help" || cmd === "--help" || cmd === "-h") return console.log(HELP);

  if (cmd === "login") {
    const base = (opts.base || DEFAULT_BASE).replace(/\/+$/, "");
    const post = async (p, body) => {
      const r = await fetch(base + p, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) }).catch(() => null);
      if (!r) die("Cannot reach SL Pay. Check your internet.");
      const j = await r.json().catch(() => null);
      if (!r.ok) die(j?.error?.message || "SL Pay answered with status " + r.status);
      return j;
    };
    // Old way, still available: paste a key you made in the app.   node slpay.mjs login --key
    if (opts.key || process.env.SLPAY_API_KEY) {
      const key = process.env.SLPAY_API_KEY || await ask("School API key (slp_live_...): ", true);
      if (!/^slp_live_[0-9a-f]{20,}$/i.test(key)) die("That does not look like an SL Pay key. It starts with slp_live_");
      const r = await fetch(base + "/invoices?limit=1", { headers: { Authorization: `Bearer ${key}` } }).catch(() => null);
      if (!r) die("Cannot reach SL Pay. Check your internet.");
      if (r.status === 401) die("SL Pay refused that key. It may be wrong or revoked.");
      if (!r.ok) die("SL Pay answered with status " + r.status);
      saveConfig({ key, base });
      return console.log(`Logged in. Key ending ...${key.slice(-4)} is valid. Try:  node slpay.mjs requests`);
    }
    // Browser approval: show a code, open the SL Pay website, wait until the school owner allows it there.
    const d = await post("/cli/start");
    console.log(`\nOpening SL Pay in your browser to approve this terminal.\n\n  Your code:  ${d.user_code}\n  Link:       ${d.verification_url}\n\nSign in to SL Pay, check the code matches, and tap Allow (you will enter your PIN).`);
    openBrowser(d.verification_url);
    console.log("\nWaiting for approval... (Ctrl+C to cancel)");
    const until = Date.now() + (d.expires_in || 600) * 1000;
    while (Date.now() < until) {
      await new Promise((r) => setTimeout(r, (d.interval || 3) * 1000));
      const p = await post("/cli/poll", { device_code: d.device_code });
      if (p.status === "approved") { saveConfig({ key: p.key, base }); return console.log(`\nLogged in. This terminal now has its own key (ending ...${p.key.slice(-4)}).\nTry:  node slpay.mjs requests`); }
      if (p.status === "denied") die("The login was denied.");
      if (p.status === "expired") die("The code expired. Run login again.");
      if (p.status === "error") die(p.error);
    }
    die("The code expired. Run login again.");
  }
  if (cmd === "logout") { try { fs.unlinkSync(FILE); } catch { /* none */ } return console.log("Logged out. The saved key was removed from this computer."); }

  if (cmd === "whoami") {
    const { key, base } = loadConfig();
    const j = await api("GET", "/invoices?limit=100");
    const n = j.data.length;
    return console.log(`Logged in with key ...${key.slice(-4)}\nServer: ${base}\nFee requests seen: ${n}${n === 100 ? "+" : ""}  (pending ${j.data.filter((x) => x.status === "pending").length}, paid ${j.data.filter((x) => x.status === "paid").length})`);
  }

  if (cmd === "requests") {
    const limit = Math.min(Number(opts.limit) || 25, 200), q = `?limit=${limit}${opts.errors ? "&errors=1" : ""}`;
    const header = `${pad("TIME", 26)}${pad("CALL", 6)}${pad("CODE", 5)}${pad("PATH", 44)}${pad("KEY", 24)}DETAIL`;
    const j = await api("GET", "/requests" + q);
    if (!j.data.length && !opts.watch) return console.log("No API requests yet. Calls made with your key will appear here.");
    console.log(header);
    [...j.data].reverse().forEach((r) => console.log(reqLine(r)));
    if (!opts.watch) return;
    let last = j.data[0]?.id ?? 0;
    console.log("-- watching, press Ctrl+C to stop --");
    for (;;) {
      await new Promise((r) => setTimeout(r, 3000));
      const n = await api("GET", "/requests" + q);
      const fresh = n.data.filter((x) => x.id > last).reverse();
      fresh.forEach((r) => console.log(reqLine(r)));
      if (n.data[0]) last = Math.max(last, n.data[0].id);
    }
  }

  if (cmd === "invoices") {
    const qs = new URLSearchParams({ limit: String(opts.limit || 20) });
    if (opts.status) qs.set("status", String(opts.status));
    if (opts.student) qs.set("student_id", String(opts.student));
    const j = await api("GET", "/invoices?" + qs);
    if (!j.data.length) return console.log("No fee requests found.");
    console.log(`${pad("CODE", 9)}${pad("STATUS", 10)}${pad("STUDENT", 14)}${pad("NAME", 22)}${pad("AMOUNT", 16)}CREATED`);
    return j.data.forEach((i) => console.log(invLine(i)));
  }

  if (cmd === "create") {
    const amount = Math.round(Number(opts.amount) * 100);
    if (!opts.student || !opts.name || !(amount >= 100)) die('Use:  create --student STU-0042 --name "Aminata Kamara" --amount 1500   (amount in NLe, at least 1)');
    const i = await api("POST", "/invoices", { student_id: String(opts.student), student_name: String(opts.name), amount, description: opts.desc ? String(opts.desc) : "", reference: opts.ref ? String(opts.ref) : undefined });
    return console.log(`Created ${NLe(i.amount)} for ${i.student_name}\nCode:     ${i.code}\nPay link: ${i.pay_url}\nId:       ${i.id}`);
  }
  if (cmd === "get") { if (!args[0]) die("Use:  get <id>"); const i = await api("GET", "/invoices/" + encodeURIComponent(args[0])); return console.log(JSON.stringify(i, null, 2)); }
  if (cmd === "cancel") { if (!args[0]) die("Use:  cancel <id>"); const i = await api("POST", `/invoices/${encodeURIComponent(args[0])}/cancel`); return console.log(`Cancelled ${i.code} (${i.student_name}).`); }

  die(`Unknown command "${cmd}". Run:  node slpay.mjs help`);
}
main().catch((e) => die(e.message));
