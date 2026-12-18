/* SL Pay event tickets. The database side is supabase/migrations/24_slpay_tickets.sql.
   Uses helpers from app.js: page, sheet, field, askPay, le, esc, cents, toast, token, post, $, ERR, ENDED,
   closePin, closeSheet, shake, expire, render, back, act, qrSvg, icon, I, adminPage, scanPage. */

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
   USERS: events on sale and my tickets
   ========================================================== */

async function ticketsPage() {
  page("Tickets", `<small>Loading…</small>`);
  const r = await tkRpc("slp_ticket_list");
  if (!me) return;
  if (tkDead(r)) return;
  if (r.error || !r.events) {
    return tkShell("Tickets", `<div class="card"><b>Tickets are not open yet</b><small>${esc(tkNotOpen)}</small></div>`);
  }

  const byId = Object.fromEntries(r.events.map(e => [e.id, e]));
  const mine = Object.fromEntries(r.tickets.map(t => [t.id, t]));

  const events = r.events.length ? r.events.map(e => `
    <div class="card">
      <b>${esc(e.title)}</b>
      <span>${esc(e.venue)}</span>
      <small>${tkWhen(e.starts)}</small>
      <div class="amt">${le(e.price)}</div>
      <small>${e.left <= 10 ? "Only " + e.left + " left" : e.left + " tickets left"}</small>
      <button type="button" class="btn" data-tkbuy="${e.id}">Buy ticket</button>
    </div>`).join("") : `<small>No events on sale right now. Check again soon.</small>`;

  const tickets = r.tickets.length ? `<div class="list">${r.tickets.map(t => `
    <button type="button" class="row" data-tkshow="${t.id}">
      <span class="grow"><b>${esc(t.title)}</b><small>${esc(t.venue)} · ${tkWhen(t.starts)}</small></span>
      <span class="end"><span class="${t.status === "valid" ? "ok" : ""}">${t.status === "valid" ? "Valid" : "Used"}</span></span>
    </button>`).join("")}</div>` : `<small>You have no tickets yet.</small>`;

  tkShell("Tickets", `<h3>On sale</h3>${events}<h3>My tickets</h3>${tickets}`, null, e => {
    const buy = e.target.closest("[data-tkbuy]");
    if (buy && byId[buy.dataset.tkbuy]) return tkBuySheet(byId[buy.dataset.tkbuy]);
    const show = e.target.closest("[data-tkshow]");
    if (show && mine[show.dataset.tkshow]) return tkShowSheet(mine[show.dataset.tkshow]);
  });
}

function tkBuySheet(ev) {
  let qty = 1;
  const max = Math.min(5, ev.left);
  sheet(`
    <h2>${esc(ev.title)}</h2>
    <small>${esc(ev.venue)} · ${tkWhen(ev.starts)}</small>
    <div class="pills" role="group" aria-label="How many tickets">
      ${Array.from({ length: max }, (_, i) => `<button type="button" class="pill ${i === 0 ? "on" : ""}" data-q="${i + 1}">${i + 1}</button>`).join("")}
    </div>
    <div class="card"><small>Total</small><div class="amt" id="tktotal">${le(ev.price)}</div></div>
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
    $("#tktotal").textContent = le(ev.price * qty);
  };
  $("#tkgo").onclick = () => {
    const total = ev.price * qty;
    if (total > me.bal) return tkErr("#sheet", "Not enough balance. You need " + le(total) + ".");
    askPay("Enter your PIN", "Buy " + qty + " ticket" + (qty > 1 ? "s" : "") + " for " + le(total), async pin => {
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
  const used = t.status !== "valid";
  sheet(`
    <h2>${esc(t.title)}</h2>
    <small>${esc(t.venue)} · ${tkWhen(t.starts)}</small>
    <div class="qr" style="width:220px;margin:14px auto;${used ? "opacity:.25" : ""}">${qrSvg("SLPAY-TKT:" + t.code)}</div>
    <div class="amt" style="text-align:center;font-size:20px;letter-spacing:.06em">${used ? "USED" : tkCode(t.code)}</div>
    <small>${used ? "This ticket was used" + (t.used ? " on " + tkWhen(t.used) : "") + "." : "Show this at the gate. Do not share a photo of it: the first person to scan it gets in."}</small>
    <button type="button" class="btn alt" style="margin-top:14px" id="close">Close</button>`);
  $("#close").onclick = closeSheet;
}


/* ==========================================================
   ADMIN: events, sales and the gate
   ========================================================== */

async function adminTicketsPage() {
  page("Events and tickets", `<small>Loading…</small>`);
  const r = await tkRpc("slp_ticket_admin_list");
  if (!me) return;
  if (tkDead(r)) return;
  if (r.error || !r.events) return tkShell("Events and tickets", `<div class="card"><small>${esc(r.error || tkNotOpen)}</small></div>`, adminPage);

  const list = r.events.length ? r.events.map(e => `
    <div class="card">
      <b>${esc(e.title)}</b>
      <span>${esc(e.venue)} · ${tkWhen(e.starts)}</span>
      <small>${le(e.price)} each · sold ${e.sold} of ${e.capacity} · checked in ${e.used}</small>
      <small>Earned ${le(e.revenue)}${e.active ? "" : " · sales closed"}</small>
      <button type="button" class="btn alt" data-tktoggle="${e.id}" data-on="${e.active ? 0 : 1}">${e.active ? "Close sales" : "Open sales"}</button>
    </div>`).join("") : `<small>No events yet.</small>`;

  tkShell("Events and tickets", `
    <div class="two">
      <button type="button" class="btn" data-tknew>New event</button>
      <button type="button" class="btn alt" data-tkgate>Check tickets</button>
    </div>
    <h3>Your events</h3>${list}`, adminPage, async e => {
    if (e.target.closest("[data-tknew]")) return tkNewSheet();
    if (e.target.closest("[data-tkgate]")) return tkGateSheet();
    const b = e.target.closest("[data-tktoggle]");
    if (b) {
      b.disabled = true;
      const x = await tkRpc("slp_ticket_admin_toggle", { p_id: b.dataset.tktoggle, p_active: b.dataset.on === "1" });
      if (tkDead(x)) return;
      if (x.error) toast(x.error);
      adminTicketsPage();
    }
  });
}

function tkNewSheet() {
  sheet(`
    <h2>New event</h2>
    <form class="col" novalidate>
      ${field("evname", "Event name", 'maxlength="60" placeholder="e.g. Freetown Music Night"')}
      ${field("evvenue", "Where", 'maxlength="60" placeholder="e.g. National Stadium"')}
      ${field("evwhen", "Starts", 'type="datetime-local"')}
      ${field("evprice", "Price of one ticket (NLe)", 'inputmode="decimal" placeholder="e.g. 50"')}
      ${field("evseats", "Number of seats", 'inputmode="numeric" placeholder="e.g. 200"')}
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
    const x = await tkRpc("slp_ticket_admin_save", {
      p_title: $("#evname").value, p_venue: $("#evvenue").value, p_starts: when.toISOString(), p_price: price, p_capacity: Number.isFinite(seats) ? seats : 0
    });
    if (tkDead(x)) return;
    if (x.error) { btn.disabled = false; return tkErr("#sheet", x.error) }
    closeSheet();
    toast("Event is on sale");
    adminTicketsPage();
  };
}

function tkGateSheet() {
  sheet(`
    <h2>Check tickets</h2>
    <small>Scan the QR code on the ticket, or type the 16 letters and numbers under it.</small>
    <button type="button" class="btn" id="tkscan" style="margin:12px 0">Scan with camera</button>
    <form class="col" novalidate>
      ${field("tkcode", "Ticket code", 'maxlength="24" autocapitalize="characters" placeholder="XXXX XXXX XXXX XXXX"')}
      ${ERR}
      <button class="btn alt">Check code</button>
    </form>
    <button type="button" class="btn alt" style="margin-top:10px" id="close">Close</button>`);
  $("#close").onclick = closeSheet;
  $("#tkscan").onclick = () => { closeSheet(); scanPage() };
  $("#sheet form").onsubmit = e => {
    e.preventDefault();
    const c = $("#tkcode").value.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
    if (c.length !== 16) return tkErr("#sheet", "A ticket code has 16 letters and numbers.");
    closeSheet();
    ticketCheckPage(c);
  };
}

/* the result of checking one ticket, big and clear so it can be read at a glance at the gate */
async function ticketCheckPage(code) {
  page("Check ticket", `<small>Checking…</small>`);
  const r = await tkRpc("slp_ticket_check", { p_code: code });
  if (!me) return;
  if (tkDead(r)) return;
  const good = !!r.ok, dup = r.error === "ALREADY USED";
  const head = good ? "VALID" : dup ? "ALREADY USED" : "NOT VALID";
  const colour = good ? "#00935a" : "#c0392b";
  const line = good
    ? `${esc(r.title)} · ${esc(r.venue)}<br>Ticket holder: ${esc(r.holder || "")}`
    : dup ? `${esc(r.title || "")}<br>Used ${r.used ? tkWhen(r.used) : "before"}${r.holder ? " · holder " + esc(r.holder) : ""}`
      : esc(r.error || tkNotOpen);
  tkShell("Check ticket", `
    <div class="card" role="status" style="text-align:center;border:3px solid ${colour}">
      <div class="amt" style="color:${colour}">${head}</div>
      <span>${line}</span>
    </div>
    <button type="button" class="btn" data-tknext>Scan next ticket</button>
    <button type="button" class="btn alt" data-tkdone>Done</button>`, adminTicketsPage, e => {
    if (e.target.closest("[data-tknext]")) return scanPage();
    if (e.target.closest("[data-tkdone]")) return adminTicketsPage();
  });
}
