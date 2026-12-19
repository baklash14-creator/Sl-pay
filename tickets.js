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
      <div class="amt">${le(e.price)}</div>
      <small>${e.left <= 0 ? "Sold out" : e.left <= 10 ? "Only " + e.left + " left" : e.left + " tickets left"}</small>
      ${e.mine ? `<small>This is your event.</small>`
        : e.left > 0 ? `<button type="button" class="btn" data-tkbuy="${e.id}">Buy ticket</button>` : ""}
    </div>`).join("") : `<small>No events on sale right now. Check again soon.</small>`;

  const label = t => t.cancelled || t.status === "refunded" ? "Cancelled" : t.status === "used" ? "Used" : "Valid";
  const tickets = m.tickets.length ? `<div class="list">${m.tickets.map(t => `
    <button type="button" class="row" data-tkshow="${t.id}">
      <span class="grow"><b>${esc(t.event)}</b><small>${esc(t.place)} · ${tkWhen(t.at)}</small></span>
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
  let qty = 1;
  const max = Math.min(5, ev.left);
  const total = q => ev.price * q + tkFee(ev.price * q);
  sheet(`
    <h2>${esc(ev.name)}</h2>
    <small>${esc(ev.place)} · ${tkWhen(ev.at)}</small>
    <div class="pills" role="group" aria-label="How many tickets">
      ${Array.from({ length: max }, (_, i) => `<button type="button" class="pill ${i === 0 ? "on" : ""}" data-q="${i + 1}">${i + 1}</button>`).join("")}
    </div>
    <div class="card"><small>Total to pay</small><div class="amt" id="tktotal">${le(total(1))}</div><small id="tkfee">Includes a ${le(tkFee(ev.price))} service fee (1%)</small></div>
    <small>Available: ${le(me.bal)}</small>
    ${ERR}
    <button type="button" class="btn" id="tkgo">Continue</button>
    <button type="button" class="btn alt" style="margin-top:10px" id="close">Cancel</button>`);
  $("#close").onclick = closeSheet;
  $("#sheet").onclick = e => {
    const q = e.target.closest("[data-q]");
    if (!q) return;
    qty = +q.dataset.q;
    $("#sheet").querySelectorAll("[data-q]").forEach(x => x.classList.toggle("on", x === q));
    $("#tktotal").textContent = le(total(qty));
    $("#tkfee").textContent = "Includes a " + le(tkFee(ev.price * qty)) + " service fee (1%)";
  };
  $("#tkgo").onclick = () => {
    const t = total(qty);
    if (t > me.bal) return tkErr("#sheet", "Not enough balance. You need " + le(t) + ".");
    askPay("Enter your PIN", "Buy " + qty + " ticket" + (qty > 1 ? "s" : "") + " for " + le(t), async pin => {
      const r = await tkRpc("slp_ticket_buy", { p_event: ev.id, p_qty: qty, p_pin: pin });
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
    <small>${esc(t.place)} · ${tkWhen(t.at)}</small>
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
      <small>${le(e.price)} each · sold ${e.sold} of ${e.cap} · checked in ${e.used}</small>
      <small>Earned ${le(e.revenue)}${e.status === "cancelled" ? " · CANCELLED" : ""}</small>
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
      ${field("evprice", "Price of one ticket (NLe)", 'inputmode="decimal" placeholder="e.g. 50"')}
      ${field("evseats", "Number of tickets", 'inputmode="numeric" placeholder="e.g. 200"')}
      ${ERR}
      <button class="btn">Put on sale</button>
    </form>
    <button type="button" class="btn alt" style="margin-top:10px" id="close">Cancel</button>`);
  $("#close").onclick = closeSheet;
  $("#sheet form").onsubmit = async ev => {
    ev.preventDefault();
    const btn = ev.target.querySelector(".btn");
    if (btn.disabled) return;
    const when = new Date($("#evwhen").value), price = cents($("#evprice").value), seats = parseInt($("#evseats").value, 10);
    if (!$("#evwhen").value || Number.isNaN(when.getTime())) return tkErr("#sheet", "Choose the start date and time.");
    btn.disabled = true;
    const x = await tkRpc("slp_event_create", {
      p_name: $("#evname").value, p_place: $("#evvenue").value, p_starts: when.toISOString(), p_price: price, p_cap: Number.isFinite(seats) ? seats : 0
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
