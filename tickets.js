/* SL Pay event tickets. Any verified user can sell tickets to an event; buyers pay the price plus a 1% fee.
   The database side is supabase/migrations/24_slpay_tickets.sql.
   Uses helpers from app.js: page, sheet, field, askPay, le, esc, cents, toast, token, post, $, ERR, ENDED,
   closePin, closeSheet, shake, expire, render, back, act, qrSvg, scanPage, kycPage, me. */

async function tkRpc(fn, args = {}) {
  const t = await token();
  if (!t) return ENDED;
  const r = await post("/rest/v1/rpc/" + fn, args, t);
  return r.status === 401 ? ENDED : r;
}
const tkDead = r => { if (r.signout) { expire(r.error); return true } return false };
const tkWhen = t => new Date(t).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const tkNotOpen = "Tickets are not open yet. Please try again soon.";
const tkErr = (sel, msg) => { const e = $(sel + " .err"); if (!e) return toast(msg); e.textContent = msg; shake(e) };
const tkCode = c => String(c).replace(/(.{4})(?=.)/g, "$1 ");
const tkFee = price => Math.round(price * 0.01);

/* a page with a working back button */
function tkShell(title, html, onBack, extra) {
  const p = page(title, html);
  p.onclick = e => {
    if (e.target.closest("[data-back]")) return onBack ? onBack() : back();
    if (extra) extra(e);
  };
  return p;
}


/* ==========================================================
   EVERYONE: events on sale and my tickets
   ========================================================== */

async function ticketsPage() {
  page("Tickets", `<small>Loading…</small>`);
  const [r, m] = await Promise.all([tkRpc("slp_event_list"), tkRpc("slp_ticket_mine")]);
  if (!me) return;
  if (tkDead(r) || tkDead(m)) return;
  if (r.error || !r.events || m.error || !m.tickets) {
    return tkShell("Tickets", `<div class="card"><b>Tickets are not open yet</b><small>${esc(tkNotOpen)}</small></div>`);
  }

  const byId = Object.fromEntries(r.events.map(e => [e.id, e]));
  const mine = Object.fromEntries(m.tickets.map(t => [t.id, t]));

  const events = r.events.length ? r.events.map(e => `
    <div class="card">
      <b>${esc(e.name)}</b>
      <span>${esc(e.place)}</span>
      <small>${tkWhen(e.at)} · by ${esc(e.by)}</small>
      <div class="amt">${e.types && e.types.length > 1 ? "From " + le(Math.min(...e.types.map(t => t.price))) : le(e.price)}</div>
      ${e.types && e.types.length > 1 ? `<small>${e.types.map(t => esc(t.name) + " " + le(t.price)).join(" · ")}</small>` : ""}
      <small>${e.left <= 0 ? "Sold out" : e.left <= 10 ? "Only " + e.left + " left" : e.left + " tickets left"}</small>
      ${e.mine ? `<small>This is your event.</small>`
        : e.left > 0 ? `<button type="button" class="btn" data-tkbuy="${e.id}">Buy ticket</button>` : ""}
    </div>`).join("") : `<small>No events on sale right now. Check again soon.</small>`;

  const label = t => t.cancelled || t.status === "refunded" ? "Cancelled" : t.status === "used" ? "Used" : "Valid";
  const tickets = m.tickets.length ? `<div class="list">${m.tickets.map(t => `
    <button type="button" class="row" data-tkshow="${t.id}">
      <span class="grow"><b>${esc(t.event)}</b><small>${t.type && t.type !== "Regular" ? esc(t.type) + " · " : ""}${esc(t.place)} · ${tkWhen(t.at)}</small></span>
      <span class="end"><span class="${label(t) === "Valid" ? "ok" : ""}">${label(t)}</span></span>
    </button>`).join("")}</div>` : `<small>You have no tickets yet.</small>`;

  tkShell("Tickets", `
    <button type="button" class="btn alt" data-tkmine style="margin-bottom:8px">Sell tickets to my event</button>
    <h3>On sale</h3>${events}<h3>My tickets</h3>${tickets}`, null, e => {
    if (e.target.closest("[data-tkmine]")) return adminTicketsPage(ticketsPage);
    const buy = e.target.closest("[data-tkbuy]");
    if (buy && byId[buy.dataset.tkbuy]) return tkBuySheet(byId[buy.dataset.tkbuy]);
    const show = e.target.closest("[data-tkshow]");
    if (show && mine[show.dataset.tkshow]) return tkShowSheet(mine[show.dataset.tkshow]);
  });
}

function tkBuySheet(ev) {
  let qty = 1, promo = null;
  const types = (ev.types && ev.types.length ? ev.types : [{ id: null, name: "Ticket", price: ev.price, left: ev.left }]);
  let ty = types.find(t => t.left > 0) || types[0];
  const unit = () => ty.price - (promo ? Math.round(ty.price * promo.percent / 100) : 0);
  const fee = q => tkFee(unit()) * q;
  const total = q => unit() * q + fee(q);
  const max = () => Math.max(1, Math.min(5, ty.left));
  const pills = () => Array.from({ length: max() }, (_, i) => `<button type="button" class="pill ${i + 1 === qty ? "on" : ""}" data-q="${i + 1}">${i + 1}</button>`).join("");
  const typePills = () => types.length > 1 ? `<small>Ticket type</small><div class="pills" role="group" aria-label="Ticket type">${types.map(t =>
    `<button type="button" class="pill ${t === ty ? "on" : ""}" data-ty="${t.id}" ${t.left <= 0 ? "disabled" : ""}>${esc(t.name)} ${le(t.price)}${t.left <= 0 ? " (sold out)" : ""}</button>`).join("")}</div>` : "";
  sheet(`
    <h2>${esc(ev.name)}</h2>
    <small>${esc(ev.place)} · ${tkWhen(ev.at)}</small>
    <div id="tktypes">${typePills()}</div>
    <small>How many tickets</small>
    <div class="pills" id="tkqty" role="group" aria-label="How many tickets">${pills()}</div>
    <form class="col" id="tkpf" novalidate>
      ${field("tkpromo", "Promo code (if you have one)", 'maxlength="12" autocapitalize="characters" autocomplete="off"')}
      <button class="btn alt" type="submit">Apply code</button>
    </form>
    <small id="tkpmsg"></small>
    <div class="card"><small>Total to pay</small><div class="amt" id="tktotal"></div><small id="tkfee"></small></div>
    <small>Available: ${le(me.bal)}</small>
    ${ERR}
    <button type="button" class="btn" id="tkgo">Continue</button>
    <button type="button" class="btn alt" style="margin-top:10px" id="close">Cancel</button>`);
  const paint = () => {
    if (qty > max()) qty = max();
    $("#tkqty").innerHTML = pills();
    if ($("#tktypes")) $("#tktypes").innerHTML = typePills();
    $("#tktotal").textContent = le(total(qty));
    $("#tkfee").textContent = "Includes a " + le(fee(qty)) + " service fee (1%)" + (promo ? ". You save " + le((ty.price - unit()) * qty) + "." : "");
  };
  paint();
  $("#close").onclick = closeSheet;
  $("#tkpf").onsubmit = async e => {
    e.preventDefault();
    const c = $("#tkpromo").value.trim().toUpperCase();
    if (!c) { promo = null; $("#tkpmsg").textContent = ""; return paint() }
    const r = await tkRpc("slp_promo_check", { p_event: ev.id, p_code: c });
    if (tkDead(r)) return;
    if (r.error) { promo = null; $("#tkpmsg").textContent = r.error; paint(); return }
    promo = { code: c, percent: r.percent };
    $("#tkpmsg").textContent = r.percent + "% off applied";
    paint();
  };
  $("#sheet").onclick = e => {
    const q = e.target.closest("[data-q]");
    if (q) { qty = +q.dataset.q; return paint() }
    const t = e.target.closest("[data-ty]");
    if (t) { const n = types.find(x => String(x.id) === t.dataset.ty); if (n && n.left > 0) { ty = n; paint() } }
  };
  $("#tkgo").onclick = () => {
    const t = total(qty);
    if (t > me.bal) return tkErr("#sheet", "Not enough balance. You need " + le(t) + ".");
    askPay("Enter your PIN", "Buy " + qty + " ticket" + (qty > 1 ? "s" : "") + " for " + le(t), async pin => {
      const r = await tkRpc("slp_ticket_buy", { p_event: ev.id, p_qty: qty, p_pin: pin, p_type: ty.id, p_promo: promo ? promo.code : null });
      if (tkDead(r)) return r.error;
      if (r.error) return r.error;
      closePin();
      closeSheet();
      toast("Ticket bought");
      await act("state");
      if (me) render(false);
      ticketsPage();
    });
  };
}

function tkShowSheet(t) {
  const dead = t.cancelled || t.status === "refunded", used = t.status === "used", ok = !dead && !used;
  sheet(`
    <h2>${esc(t.event)}</h2>
    <small>${t.type ? esc(t.type) + " · " : ""}${esc(t.place)} · ${tkWhen(t.at)}</small>
    <div class="qr" style="width:220px;margin:14px auto;${ok ? "" : "opacity:.25"}">${qrSvg("SLPAY-TKT:" + t.code)}</div>
    <div class="amt" style="text-align:center;font-size:20px;letter-spacing:.06em">${dead ? "CANCELLED" : used ? "USED" : tkCode(t.code)}</div>
    <small>${dead ? "This event was cancelled and your money was returned." : used ? "This ticket was already used." : "Show this at the gate. Do not share a photo of it: the first person to scan it gets in."}</small>
    <button type="button" class="btn alt" style="margin-top:14px" id="close">Close</button>`);
  $("#close").onclick = closeSheet;
}


/* ==========================================================
   ORGANISERS: my events, sales and the gate
   ========================================================== */

async function adminTicketsPage(backTo) {
  const goBack = typeof backTo === "function" ? backTo : adminPage;
  page("My events", `<small>Loading…</small>`);
  const r = await tkRpc("slp_event_mine");
  if (!me) return;
  if (tkDead(r)) return;
  if (r.error || !r.events) return tkShell("My events", `<div class="card"><small>${esc(r.error || tkNotOpen)}</small></div>`, goBack);

  const list = r.events.length ? r.events.map(e => `
    <div class="card">
      <b>${esc(e.name)}</b>
      <span>${esc(e.place)} · ${tkWhen(e.at)}</span>
      <small>Sold ${e.sold} of ${e.cap} · checked in ${e.used}</small>
      <small>Earned ${le(e.revenue)}${e.status === "cancelled" ? " · CANCELLED" : ""}</small>
      <button type="button" class="btn alt" data-tksales="${e.id}" style="margin-top:8px">Sales, codes and guests</button>
      ${e.status === "open" ? `<button type="button" class="btn alt" data-tkcancel="${e.id}" data-n="${esc(e.name)}" data-sold="${e.sold - 0}">Cancel and refund buyers</button>` : ""}
    </div>`).join("") : `<small>No events yet.</small>`;

  tkShell("My events", `
    <div class="two">
      <button type="button" class="btn" data-tknew>New event</button>
      <button type="button" class="btn alt" data-tkgate>Check tickets</button>
    </div>
    <small>Buyers pay the ticket price plus a 1% fee. You get the full ticket price. You need to be ID verified to create an event.</small>
    <h3>Your events</h3>${list}`, goBack, async e => {
    if (e.target.closest("[data-tknew]")) return tkNewSheet(goBack);
    if (e.target.closest("[data-tkgate]")) return tkGateSheet(goBack);
    const sl = e.target.closest("[data-tksales]");
    if (sl) return tkSalesPage(sl.dataset.tksales, goBack);
    const c = e.target.closest("[data-tkcancel]");
    if (c) return tkCancelSheet(c.dataset.tkcancel, c.dataset.n, goBack);
  });
}

function tkCancelSheet(id, name, goBack) {
  sheet(`
    <h2>Cancel ${esc(name)}?</h2>
    <small>Every buyer gets their money back, including the fee. The money comes out of your wallet, so you need enough in it. This cannot be undone.</small>
    ${ERR}
    <button type="button" class="btn" id="tkyes">Cancel event and refund</button>
    <button type="button" class="btn alt" style="margin-top:10px" id="close">Keep the event</button>`);
  $("#close").onclick = closeSheet;
  $("#tkyes").onclick = async () => {
    const b = $("#tkyes"); if (b.disabled) return; b.disabled = true;
    const x = await tkRpc("slp_event_cancel", { p_id: id });
    if (tkDead(x)) return;
    if (x.error) { b.disabled = false; return tkErr("#sheet", x.error) }
    closeSheet();
    toast(x.refunded ? "Cancelled. " + x.refunded + " ticket(s) refunded" : "Event cancelled");
    await act("state");
    if (me) render(false);
    adminTicketsPage(goBack);
  };
}

function tkNewSheet(goBack) {
  if (me.kyc !== "approved") {
    sheet(`
      <h2>Verify your ID first</h2>
      <small>To protect buyers, only ID-verified people can sell tickets.</small>
      <button type="button" class="btn" id="tkkyc" style="margin-top:12px">Verify my ID</button>
      <button type="button" class="btn alt" style="margin-top:10px" id="close">Close</button>`);
    $("#close").onclick = closeSheet;
    $("#tkkyc").onclick = () => { closeSheet(); kycPage() };
    return;
  }
  sheet(`
    <h2>New event</h2>
    <form class="col" novalidate>
      ${field("evname", "Event name", 'maxlength="60" placeholder="e.g. Freetown Music Night"')}
      ${field("evvenue", "Where", 'maxlength="60" placeholder="e.g. National Stadium"')}
      ${field("evwhen", "Starts", 'type="datetime-local"')}
      <small>Ticket types (add up to 5, for example Regular, VIP, Early-bird)</small>
      <div id="tktl"></div>
      <button type="button" class="btn alt" id="tkaddt">Add another type</button>
      ${ERR}
      <button type="submit" class="btn">Put on sale</button>
    </form>
    <button type="button" class="btn alt" style="margin-top:10px" id="close">Cancel</button>`);
  $("#close").onclick = closeSheet;
  const addType = (n, p, c) => {
    const d = document.createElement("div");
    d.className = "card tkrow";
    d.innerHTML = `<input class="tn" maxlength="20" placeholder="Name e.g. VIP" aria-label="Type name" value="${n}">
      <input class="tp" inputmode="decimal" placeholder="Price (NLe)" aria-label="Price in NLe" value="${p}">
      <input class="tc" inputmode="numeric" placeholder="How many tickets" aria-label="Number of tickets" value="${c}">
      <button type="button" class="btn alt tkdel">Remove</button>`;
    $("#tktl").appendChild(d);
  };
  addType("Regular", "", "");
  const sync = () => {
    const rows = $("#tktl").querySelectorAll(".tkrow");
    $("#tkaddt").style.display = rows.length >= 5 ? "none" : "";
    rows.forEach(r => r.querySelector(".tkdel").style.display = rows.length <= 1 ? "none" : "");
  };
  sync();
  $("#tkaddt").onclick = () => { addType("", "", ""); sync() };
  $("#tktl").onclick = e => { const d = e.target.closest(".tkdel"); if (d) { d.closest(".tkrow").remove(); sync() } };
  $("#sheet form").onsubmit = async ev => {
    ev.preventDefault();
    const btn = ev.target.querySelector("button.btn:not(.alt)") || ev.target.querySelector(".btn");
    if (btn.disabled) return;
    const when = new Date($("#evwhen").value);
    const types = [...$("#tktl").querySelectorAll(".tkrow")].map(r => ({
      name: r.querySelector(".tn").value.trim(), price: cents(r.querySelector(".tp").value), cap: parseInt(r.querySelector(".tc").value, 10) || 0 }));
    if (!$("#evwhen").value || Number.isNaN(when.getTime())) return tkErr("#sheet", "Choose the start date and time.");
    btn.disabled = true;
    const x = await tkRpc("slp_event_create", {
      p_name: $("#evname").value, p_place: $("#evvenue").value, p_starts: when.toISOString(), p_types: types
    });
    if (tkDead(x)) return;
    if (x.error) { btn.disabled = false; return tkErr("#sheet", x.error) }
    closeSheet();
    toast("Event is on sale");
    adminTicketsPage(goBack);
  };
}

function tkGateSheet(goBack) {
  sheet(`
    <h2>Check tickets</h2>
    <small>Scan the QR code on the ticket, or type the 12 letters and numbers under it.</small>
    <button type="button" class="btn" id="tkscan" style="margin:12px 0">Scan with camera</button>
    <form class="col" novalidate>
      ${field("tkcode", "Ticket code", 'maxlength="20" autocapitalize="characters" placeholder="XXXX XXXX XXXX"')}
      ${ERR}
      <button class="btn alt">Check code</button>
    </form>
    <button type="button" class="btn alt" style="margin-top:10px" id="close">Close</button>`);
  $("#close").onclick = closeSheet;
  $("#tkscan").onclick = () => { closeSheet(); scanPage() };
  $("#sheet form").onsubmit = e => {
    e.preventDefault();
    const c = $("#tkcode").value.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
    if (c.length !== 12) return tkErr("#sheet", "A ticket code has 12 letters and numbers.");
    closeSheet();
    ticketCheckPage(c, goBack);
  };
}

/* the result of checking one ticket, big and clear so it can be read at a glance at the gate */
async function ticketCheckPage(code, goBack) {
  page("Check ticket", `<small>Checking…</small>`);
  const r = await tkRpc("slp_ticket_scan", { p_code: code });
  if (!me) return;
  if (tkDead(r)) return;
  const good = r.result === "ok";
  const head = good ? "VALID" : r.result === "used" ? "ALREADY USED" : r.result === "cancelled" ? "CANCELLED" : r.result === "other" ? "WRONG EVENT" : "NOT VALID";
  const colour = good ? "#00935a" : "#c0392b";
  const line = good ? `${esc(r.event)}<br>Ticket holder: ${esc(r.buyer || "")}`
    : r.result === "used" ? `${esc(r.event || "")}<br>Used ${r.at ? tkWhen(r.at) : "before"}`
    : r.result === "cancelled" ? `${esc(r.event || "")} was cancelled`
    : r.result === "other" ? "This ticket is for an event that is not yours."
    : r.result === "fake" ? "No ticket has this code. Do not let them in." : esc(r.error || tkNotOpen);
  tkShell("Check ticket", `
    <div class="card" role="status" style="text-align:center;border:3px solid ${colour}">
      <div class="amt" style="color:${colour}">${head}</div>
      <span>${line}</span>
    </div>
    <button type="button" class="btn" data-tknext>Scan next ticket</button>
    <button type="button" class="btn alt" data-tkdone>Done</button>`, () => adminTicketsPage(goBack), e => {
    if (e.target.closest("[data-tknext]")) return scanPage();
    if (e.target.closest("[data-tkdone]")) return adminTicketsPage(goBack);
  });
}


/* ==========================================================
   ORGANISERS: sales screen for one event
   ========================================================== */

async function tkSalesPage(id, goBack) {
  page("Sales", `<small>Loading…</small>`);
  const r = await tkRpc("slp_event_stats", { p_event: id });
  if (!me) return;
  if (tkDead(r)) return;
  const back2 = () => adminTicketsPage(goBack);
  if (r.error) return tkShell("Sales", `<div class="card"><small>${esc(r.error)}</small></div>`, back2);
  const ev = r.event;
  const types = r.types.map(t => `<div class="row"><span class="grow"><b>${esc(t.name)}</b><small>${le(t.price)} · sold ${t.sold} of ${t.cap} · came ${t.came}</small></span><span class="end">${le(t.revenue)}</span></div>`).join("");
  const promos = r.promos.length ? r.promos.map(p => `<div class="row"><span class="grow"><b>${esc(p.code)}</b><small>${p.percent}% off · used ${p.used} of ${p.max}${p.active ? "" : " · OFF"}</small></span>
    <span class="end"><button type="button" class="btn alt" data-tkpt="${p.id}" data-on="${p.active ? 1 : 0}">${p.active ? "Turn off" : "Turn on"}</button></span></div>`).join("") : `<small>No promo codes yet.</small>`;
  const buyers = r.buyers.length ? r.buyers.map(b => `<div class="row"><span class="grow"><b>${esc(b.name)}</b><small>${b.n} ticket${b.n > 1 ? "s" : ""} · came ${b.came}</small></span><span class="end">${le(b.spent)}</span></div>`).join("") : `<small>No tickets sold yet.</small>`;
  tkShell("Sales", `
    <div class="card"><b>${esc(ev.name)}</b><small>${esc(ev.place)} · ${tkWhen(ev.at)}${ev.status === "cancelled" ? " · CANCELLED" : ""}</small></div>
    <div class="card"><small>Money earned</small><div class="amt">${le(r.revenue)}</div>${r.discount ? `<small>Promo codes gave ${le(r.discount)} off</small>` : ""}</div>
    <div class="card"><b>Tickets sold: ${r.sold}</b><small>Came in: ${r.came} · Not yet: ${r.waiting}${r.refunded ? " · Refunded: " + r.refunded : ""}</small></div>
    <h3>Ticket types</h3>${types}
    <h3>Promo codes</h3>${promos}
    ${ev.status === "open" ? `<button type="button" class="btn" data-tkpnew>New promo code</button>` : ""}
    <h3>Who bought</h3>${buyers}
    <button type="button" class="btn alt" data-tkback style="margin-top:12px">Back</button>`, back2, async e => {
    if (e.target.closest("[data-tkback]")) return back2();
    if (e.target.closest("[data-tkpnew]")) return tkPromoSheet(id, goBack);
    const t = e.target.closest("[data-tkpt]");
    if (t) {
      t.disabled = true;
      const x = await tkRpc("slp_promo_toggle", { p_id: t.dataset.tkpt, p_active: t.dataset.on !== "1" });
      if (tkDead(x)) return;
      if (x.error) { t.disabled = false; return toast(x.error) }
      tkSalesPage(id, goBack);
    }
  });
}

function tkPromoSheet(id, goBack) {
  sheet(`
    <h2>New promo code</h2>
    <small>Example: code EARLY, 10% off, first 50 buyers.</small>
    <form class="col" novalidate>
      ${field("pcode", "Code (letters and numbers)", 'maxlength="12" autocapitalize="characters" autocomplete="off" placeholder="e.g. EARLY10"')}
      ${field("ppct", "Discount (%)", 'inputmode="numeric" placeholder="e.g. 10"')}
      ${field("pmax", "How many tickets can use it", 'inputmode="numeric" placeholder="e.g. 50"')}
      ${ERR}
      <button type="submit" class="btn">Create code</button>
    </form>
    <button type="button" class="btn alt" style="margin-top:10px" id="close">Cancel</button>`);
  $("#close").onclick = closeSheet;
  $("#sheet form").onsubmit = async e => {
    e.preventDefault();
    const b = e.target.querySelector(".btn"); if (b.disabled) return; b.disabled = true;
    const x = await tkRpc("slp_promo_create", { p_event: id, p_code: $("#pcode").value, p_percent: parseInt($("#ppct").value, 10) || 0, p_max: parseInt($("#pmax").value, 10) || 0 });
    if (tkDead(x)) return;
    if (x.error) { b.disabled = false; return tkErr("#sheet", x.error) }
    closeSheet();
    toast("Promo code created");
    tkSalesPage(id, goBack);
  };
}
