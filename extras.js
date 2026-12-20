/* SL Pay payment links, fundraising and rewards.
   The database side is supabase/migrations/26_links_funds_rewards.sql.
   Uses helpers from app.js: page, sheet, field, askPay, le, esc, cents, toast, token, post, $, ERR, ENDED, closePin, closeSheet,
   shake, expire, render, back, act, qrSvg, shareCard, copyText, kycPage, PAY_SITE, me. */

async function exRpc(fn, args = {}) {
  const t = await token();
  if (!t) return ENDED;
  const r = await post("/rest/v1/rpc/" + fn, args, t);
  return r.status === 401 ? ENDED : r;
}
const exDead = r => { if (r.signout) { expire(r.error); return true } return false };
const exErr = (sel, msg) => { const e = $(sel + " .err"); if (!e) return toast(msg); e.textContent = msg; shake(e) };
const exFee = a => Math.round(a * 0.01);
const exWhen = t => new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const exShell = (title, html, onBack, extra) => {
  const p = page(title, html);
  p.onclick = e => { if (e.target.closest("[data-back]")) return onBack ? onBack() : back(); if (extra) extra(e) };
  return p;
};
const exWa = (text) => window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener");
const exNeedKyc = (what) => {
  sheet(`<h2>Verify your ID first</h2><small>To protect people, only ID-verified accounts can ${what}.</small>
    <button type="button" class="btn" id="exk" style="margin-top:12px">Verify my ID</button>
    <button type="button" class="btn alt" style="margin-top:10px" id="close">Close</button>`);
  $("#close").onclick = closeSheet;
  $("#exk").onclick = () => { closeSheet(); kycPage() };
};

/* a link someone opened (…#pl=CODE or …#fund=CODE) is kept until they are signed in */
let pendingEx = (/^#(pl|fund)=([A-Za-z0-9]{8})$/.exec(location.hash) || []).slice(1);
if (pendingEx.length) try { history.replaceState(null, "", location.pathname + location.search) } catch (e) {}
function openPendingEx() {
  if (pendingEx.length && me) {
    const [k, c] = pendingEx; pendingEx = [];
    setTimeout(() => k === "pl" ? linkPayPage(c.toUpperCase()) : fundPage(c.toUpperCase()), 900);
  }
}


/* ==========================================================
   PAYMENT LINKS
   ========================================================== */

async function linksPage() {
  page("Payment links", `<small>Loading…</small>`);
  const r = await exRpc("slp_link_mine");
  if (!me || exDead(r)) return;
  if (r.error || !r.links) return exShell("Payment links", `<div class="card"><small>${esc(r.error || "Please try again soon.")}</small></div>`);
  const list = r.links.length ? r.links.map(l => `
    <div class="card">
      <b>${esc(l.title)}</b>
      <div class="amt">${le(l.amount)}</div>
      <small>${l.single ? "One payment only" : "Many people can pay"} · paid ${l.paid} time${l.paid === 1 ? "" : "s"} · ${le(l.total)} received${l.status === "closed" ? " · CLOSED" : ""}</small>
      ${l.status === "open" ? `<div class="two"><button type="button" class="btn" data-exshare="${l.code}" data-t="${esc(l.title)}" data-a="${l.amount}">Share</button>
      <button type="button" class="btn alt" data-exclose="${l.id}">Close</button></div>` : ""}
    </div>`).join("") : `<small>No payment links yet.</small>`;
  exShell("Payment links", `
    <button type="button" class="btn" data-exnew>New payment link</button>
    <small>Make a link for an amount, send it on WhatsApp or show the QR code. The buyer pays from their SL Pay wallet and you get the full amount. The buyer pays a 1% fee on top.</small>
    <h3>Your links</h3>${list}`, null, async e => {
    if (e.target.closest("[data-exnew]")) return linkNewSheet();
    const s = e.target.closest("[data-exshare]");
    if (s) return linkShareSheet(s.dataset.exshare, s.dataset.t, +s.dataset.a);
    const c = e.target.closest("[data-exclose]");
    if (c) {
      c.disabled = true;
      const x = await exRpc("slp_link_close", { p_id: c.dataset.exclose });
      if (exDead(x)) return;
      if (x.error) { c.disabled = false; return toast(x.error) }
      toast("Link closed"); linksPage();
    }
  });
}

function linkNewSheet() {
  if (me.kyc !== "approved") return exNeedKyc("make payment links");
  sheet(`
    <h2>New payment link</h2>
    <form class="col" novalidate>
      ${field("lktitle", "What is it for?", 'maxlength="60" placeholder="e.g. Phone case"')}
      ${field("lkamt", "Amount (NLe)", 'inputmode="decimal" placeholder="e.g. 150"')}
      <label style="display:flex;gap:8px;align-items:center;font-size:14px"><input type="checkbox" id="lksingle"> One payment only (the link closes after the first payment)</label>
      ${ERR}
      <button type="submit" class="btn">Make link</button>
    </form>
    <button type="button" class="btn alt" style="margin-top:10px" id="close">Cancel</button>`);
  $("#close").onclick = closeSheet;
  $("#sheet form").onsubmit = async ev => {
    ev.preventDefault();
    const b = ev.target.querySelector(".btn"); if (b.disabled) return; b.disabled = true;
    const ttl = $("#lktitle").value.trim(), amt = cents($("#lkamt").value);
    const x = await exRpc("slp_link_create", { p_title: ttl, p_amount: amt, p_single: $("#lksingle").checked });
    if (exDead(x)) return;
    if (x.error) { b.disabled = false; return exErr("#sheet", x.error) }
    closeSheet();
    linksPage();
    linkShareSheet(x.code, ttl, amt);
  };
}

function linkShareSheet(code, title, amount) {
  const url = PAY_SITE + "#pl=" + code;
  const msg = (title ? title + (amount ? " - " + le(amount) : "") + ". " : "") + "Pay me on SL Pay: " + url;
  sheet(`
    <h2>Share your link</h2>
    <div class="qr" style="width:220px;margin:12px auto">${qrSvg(url)}</div>
    <div class="amt" style="text-align:center;letter-spacing:.06em">${code}</div>
    <button type="button" class="btn" id="exwa" style="margin-top:12px">Send on WhatsApp</button>
    <button type="button" class="btn alt" style="margin-top:10px" id="excp">Copy link</button>
    <button type="button" class="btn alt" style="margin-top:10px" id="exim">Share or save QR as image</button>
    <button type="button" class="btn alt" style="margin-top:10px" id="close">Close</button>`);
  $("#close").onclick = closeSheet;
  $("#exwa").onclick = () => exWa(msg);
  $("#excp").onclick = () => copyText(url);
  $("#exim").onclick = () => shareCard({ head: me.name, sub: title || "Payment link", lines: amount ? [le(amount)] : [], qr: url, foot: "Scan with SL Pay to pay" }, "SL-Pay-link-" + code + ".png", msg);
}

async function linkPayPage(code) {
  page("Pay", `<small>Loading…</small>`);
  const r = await exRpc("slp_link_info", { p_code: code });
  if (!me || exDead(r)) return;
  if (r.error) return exShell("Pay", `<div class="card"><small>${esc(r.error)}</small></div>`);
  const fee = exFee(r.amount);
  exShell("Pay", `
    <div class="card"><small>You are paying</small><b>${esc(r.seller)}</b><span>${esc(r.title)}</span>
      <div class="amt">${le(r.amount)}</div><small>Plus ${le(fee)} service fee (1%). Total ${le(r.amount + fee)}.</small></div>
    <small>Only pay if you know this person. SL Pay cannot get money back after you pay.</small>
    ${r.mine ? `<small>This is your own link.</small>` : r.open ? `<button type="button" class="btn" data-expay>Pay ${le(r.amount + fee)}</button>` : `<small>This link is closed.</small>`}`, null, e => {
    if (!e.target.closest("[data-expay]")) return;
    if (r.amount + fee > me.bal) return toast("Not enough balance. You need " + le(r.amount + fee) + ".");
    askPay("Enter your PIN", "Pay " + le(r.amount + fee) + " to " + r.seller, async pin => {
      const x = await exRpc("slp_link_pay", { p_code: code, p_pin: pin });
      if (exDead(x)) return x.error;
      if (x.error) return x.error;
      closePin(); toast("Paid");
      await act("state"); if (me) render(false);
    });
  });
}


/* ==========================================================
   FUNDRAISING
   ========================================================== */

async function fundsPage() {
  page("Fundraising", `<small>Loading…</small>`);
  const r = await exRpc("slp_fund_mine");
  if (!me || exDead(r)) return;
  if (r.error || !r.funds) return exShell("Fundraising", `<div class="card"><small>${esc(r.error || "Please try again soon.")}</small></div>`);
  const pct = f => Math.min(100, Math.round(f.raised * 100 / f.goal));
  const list = r.funds.length ? r.funds.map(f => `
    <div class="card">
      <b>${esc(f.title)}</b>
      <div class="amt">${le(f.raised)}</div>
      <small>of ${le(f.goal)} (${pct(f)}%) · ${f.count} gift${f.count === 1 ? "" : "s"}${f.status === "closed" ? " · CLOSED" : ""}</small>
      <div class="two"><button type="button" class="btn" data-exfund="${f.code}">Open</button>
      ${f.status === "open" ? `<button type="button" class="btn alt" data-exfclose="${f.id}">Close</button>` : ""}</div>
    </div>`).join("") : `<small>You have not started a fundraiser yet.</small>`;
  exShell("Fundraising", `
    <button type="button" class="btn" data-exfnew>Start a fundraiser</button>
    <button type="button" class="btn alt" data-exfcode style="margin-top:8px">I have a fundraiser code</button>
    <small>For a funeral, wedding, church, school or anything that needs many people to help. Anyone with SL Pay can give. You get the full gift. The giver pays a 1% fee on top.</small>
    <h3>Your fundraisers</h3>${list}`, null, async e => {
    if (e.target.closest("[data-exfnew]")) return fundNewSheet();
    if (e.target.closest("[data-exfcode]")) return fundCodeSheet();
    const o = e.target.closest("[data-exfund]");
    if (o) return fundPage(o.dataset.exfund, fundsPage);
    const c = e.target.closest("[data-exfclose]");
    if (c) {
      c.disabled = true;
      const x = await exRpc("slp_fund_close", { p_id: c.dataset.exfclose });
      if (exDead(x)) return;
      if (x.error) { c.disabled = false; return toast(x.error) }
      toast("Fundraiser closed"); fundsPage();
    }
  });
}

function fundCodeSheet() {
  sheet(`<h2>Fundraiser code</h2>
    <form class="col" novalidate>${field("fcode", "8-letter code", 'maxlength="9" autocapitalize="characters" autocomplete="off"')}${ERR}<button type="submit" class="btn">Open</button></form>
    <button type="button" class="btn alt" style="margin-top:10px" id="close">Cancel</button>`);
  $("#close").onclick = closeSheet;
  $("#sheet form").onsubmit = e => {
    e.preventDefault();
    const c = $("#fcode").value.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
    if (c.length !== 8) return exErr("#sheet", "A fundraiser code has 8 letters and numbers.");
    closeSheet(); fundPage(c);
  };
}

function fundNewSheet() {
  if (me.kyc !== "approved") return exNeedKyc("start a fundraiser");
  sheet(`
    <h2>Start a fundraiser</h2>
    <form class="col" novalidate>
      ${field("ftitle", "Name", 'maxlength="60" placeholder="e.g. Church roof repair"')}
      ${field("fstory", "Tell people why (short)", 'maxlength="500" placeholder="What is the money for?"')}
      ${field("fgoal", "Goal (NLe)", 'inputmode="decimal" placeholder="e.g. 5000"')}
      ${ERR}
      <button type="submit" class="btn">Start</button>
    </form>
    <button type="button" class="btn alt" style="margin-top:10px" id="close">Cancel</button>`);
  $("#close").onclick = closeSheet;
  $("#sheet form").onsubmit = async ev => {
    ev.preventDefault();
    const b = ev.target.querySelector(".btn"); if (b.disabled) return; b.disabled = true;
    const x = await exRpc("slp_fund_create", { p_title: $("#ftitle").value, p_story: $("#fstory").value, p_goal: cents($("#fgoal").value) });
    if (exDead(x)) return;
    if (x.error) { b.disabled = false; return exErr("#sheet", x.error) }
    closeSheet(); toast("Fundraiser started");
    fundPage(x.code, fundsPage);
  };
}

async function fundPage(code, goBack) {
  page("Fundraiser", `<small>Loading…</small>`);
  const r = await exRpc("slp_fund_info", { p_code: code });
  if (!me || exDead(r)) return;
  const bk = goBack || (() => back());
  if (r.error) return exShell("Fundraiser", `<div class="card"><small>${esc(r.error)}</small></div>`, bk);
  const pct = Math.min(100, Math.round(r.raised * 100 / r.goal));
  const url = PAY_SITE + "#fund=" + code;
  const gifts = r.recent.length ? r.recent.map(g => `<div class="row"><span class="grow"><b>${esc(g.who)}</b><small>${exWhen(g.at)}${g.note ? " · " + esc(g.note) : ""}</small></span><span class="end">${le(g.amount)}</span></div>`).join("") : `<small>No gifts yet. Be the first.</small>`;
  exShell("Fundraiser", `
    <div class="card"><b>${esc(r.title)}</b><small>By ${esc(r.by)}</small>${r.story ? `<span>${esc(r.story)}</span>` : ""}</div>
    <div class="card"><small>Raised</small><div class="amt">${le(r.raised)}</div>
      <div style="height:10px;border-radius:6px;background:rgba(0,0,0,.12);overflow:hidden;margin:8px 0"><div style="height:100%;width:${pct}%;background:#00935a"></div></div>
      <small>${pct}% of ${le(r.goal)} · ${r.count} gift${r.count === 1 ? "" : "s"}${r.open ? "" : " · CLOSED"}</small></div>
    ${r.open && !r.mine ? `<button type="button" class="btn" data-exgive>Give</button>` : ""}
    <button type="button" class="btn alt" data-exfshare style="margin-top:8px">Share this fundraiser</button>
    <h3>Recent gifts</h3>${gifts}`, bk, e => {
    if (e.target.closest("[data-exgive]")) return fundGiveSheet(code, r, () => fundPage(code, goBack));
    if (e.target.closest("[data-exfshare]")) {
      const msg = r.title + ". Please help, give with SL Pay: " + url;
      sheet(`<h2>Share</h2><div class="qr" style="width:220px;margin:12px auto">${qrSvg(url)}</div>
        <div class="amt" style="text-align:center;letter-spacing:.06em">${code}</div>
        <button type="button" class="btn" id="exwa" style="margin-top:12px">Send on WhatsApp</button>
        <button type="button" class="btn alt" style="margin-top:10px" id="excp">Copy link</button>
        <button type="button" class="btn alt" style="margin-top:10px" id="exim">Share or save QR as image</button>
        <button type="button" class="btn alt" style="margin-top:10px" id="close">Close</button>`);
      $("#close").onclick = closeSheet; $("#exwa").onclick = () => exWa(msg); $("#excp").onclick = () => copyText(url);
      $("#exim").onclick = () => shareCard({ head: r.title, sub: "By " + r.by, lines: ["Goal " + le(r.goal)], qr: url, foot: "Scan with SL Pay to give" }, "SL-Pay-fund-" + code + ".png", msg);
    }
  });
}

function fundGiveSheet(code, info, done) {
  sheet(`
    <h2>Give to ${esc(info.title)}</h2>
    <form class="col" novalidate>
      ${field("gamt", "Amount (NLe)", 'inputmode="decimal" placeholder="e.g. 50"')}
      ${field("gnote", "A short message (optional)", 'maxlength="80"')}
      <label style="display:flex;gap:8px;align-items:center;font-size:14px"><input type="checkbox" id="ganon"> Hide my name</label>
      <small id="gtot">A 1% fee is added.</small>
      ${ERR}
      <button type="submit" class="btn">Continue</button>
    </form>
    <small>Available: ${le(me.bal)}</small>
    <button type="button" class="btn alt" style="margin-top:10px" id="close">Cancel</button>`);
  $("#close").onclick = closeSheet;
  $("#gamt").oninput = () => { const a = cents($("#gamt").value); $("#gtot").textContent = a ? "Total " + le(a + exFee(a)) + " (includes " + le(exFee(a)) + " fee, 1%)" : "A 1% fee is added." };
  $("#sheet form").onsubmit = ev => {
    ev.preventDefault();
    const a = cents($("#gamt").value);
    if (a < 100) return exErr("#sheet", "The smallest gift is NLe 1.");
    const t = a + exFee(a);
    if (t > me.bal) return exErr("#sheet", "Not enough balance. You need " + le(t) + ".");
    const anon = $("#ganon").checked, note = $("#gnote").value;
    askPay("Enter your PIN", "Give " + le(t), async pin => {
      const x = await exRpc("slp_fund_give", { p_code: code, p_amount: a, p_pin: pin, p_anon: anon, p_note: note });
      if (exDead(x)) return x.error;
      if (x.error) return x.error;
      closePin(); closeSheet(); toast("Thank you for giving");
      await act("state"); if (me) render(false);
      done();
    });
  };
}


/* ==========================================================
   REWARDS
   ========================================================== */

async function rewardsPage() {
  page("Rewards", `<small>Loading…</small>`);
  const r = await exRpc("slp_rewards");
  if (!me || exDead(r)) return;
  if (r.error) return exShell("Rewards", `<div class="card"><small>${esc(r.error)}</small></div>`);
  const can = r.balance >= r.min;
  exShell("Rewards", `
    <div class="card"><small>Your rewards</small><div class="amt">${le(r.balance)}</div>
      <small>Earned in total ${le(r.earned)} · cashed in ${le(r.redeemed)}</small></div>
    <button type="button" class="btn" data-exredeem ${can ? "" : "disabled"}>Cash in to my wallet</button>
    <small>${can ? "Tap to move your rewards into your wallet." : "You can cash in when you have " + le(r.min) + " or more."}</small>
    <h3>How it works</h3>
    <small>Every time you pay a service fee, for example when you buy a ticket, pay a link or give to a fundraiser, SL Pay gives half of that fee back to you as rewards. Cash in any time.</small>`, null, async e => {
    const b = e.target.closest("[data-exredeem]");
    if (!b || b.disabled) return;
    b.disabled = true;
    const x = await exRpc("slp_rewards_redeem");
    if (exDead(x)) return;
    if (x.error) { b.disabled = false; return toast(x.error) }
    toast("Added " + le(x.amount) + " to your wallet");
    await act("state"); if (me) render(false);
    rewardsPage();
  });
}
