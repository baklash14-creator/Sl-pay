/* ==========================================================
   SL PAY LOANS
   3-Month Membership Eligibility System
   3 Months = NLe 10
   6 Months = NLe 20
   9 Months = NLe 30
   ========================================================== */

/* Uses helpers from app.js:
   page, sheet, field, act, askPay, le, esc,
   cents, toast, token, post, $, me, ERR,
   closePin, closeSheet, shake, expire, render, back
*/

/* ---------- RPC ---------- */

async function loanRpc(fn, args = {}) {
  const t = await token();
  if (!t) return ENDED;

  const r = await post("/rest/v1/rpc/" + fn, args, t);

  return r.status === 401 ? ENDED : r;
}

const dayOf = t =>
  new Date(t).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });

const LOAN_LABEL = {
  pending: "Waiting for approval",
  approved: "Approved, to repay",
  rejected: "Not approved",
  repaid: "Repaid",
  cancelled: "Cancelled"
};

const loanError = (sel, msg) => {
  const e = $(sel + " .err");
  if (!e) return toast(msg);

  e.textContent = msg;
  shake(e);
};

const loanDead = r => {
  if (r.signout) {
    expire(r.error);
    return true;
  }
  return false;
};


/* ==========================================================
   MEMBERSHIP ELIGIBILITY
   ========================================================== */

function loanMembership(joinedAt, step = 3, amount = 1000) {

  if (!joinedAt) {
    return {
      eligible: false,
      months: 0,
      limit: 0,
      remaining: step
    };
  }

  const start = new Date(joinedAt);
  const now = new Date();

  if (Number.isNaN(start.getTime()) || start > now) {
    return {
      eligible: false,
      months: 0,
      limit: 0,
      remaining: step
    };
  }

  let months =
    (now.getFullYear() - start.getFullYear()) * 12 +
    now.getMonth() - start.getMonth();

  if (now.getDate() < start.getDate()) {
    months--;
  }

  months = Math.max(0, months);

  const tiers = Math.floor(months / step);

  // NLe 10 = 1000 cents
  const limit = tiers * amount;

  return {
    eligible: months >= step,
    months,
    limit,
    remaining: months >= step ? 0 : step - months
  };
}


/* ==========================================================
   USER LOAN PAGE
   ========================================================== */

async function loansPage() {

  page("Loans", `<small>Loading...</small>`);

  const r = await loanRpc("slp_loan_mine");

  if (!me) return;
  if (loanDead(r)) return;
  if (r.error) return toast(r.error);

  const membership = loanMembership(r.joined_at, r.stepMonths, r.stepAmount);

  const open = r.loans.find(
    l => l.status === "pending" ||
         l.status === "approved"
  );

  const past = r.loans.filter(l => l !== open);


  /* ---------- CURRENT LOAN ---------- */

  const openCard = !open
    ? ""
    : open.status === "pending"

    ? `
      <div class="card">
        <small>Your request</small>

        <div class="amt">${le(open.amount)}</div>

        <span>${esc(open.purpose)}</span>

        <small>
          Sent ${when(open.at)}.
          An admin will answer soon.
        </small>

        <button
          type="button"
          class="btn alt"
          data-loancancel="${open.id}">
          Cancel request
        </button>
      </div>
    `

    : `
      <div class="card">
        <small>Loan to repay</small>

        <div class="amt">${le(open.total)}</div>

        <span>
          ${le(open.amount)} borrowed +
          ${le(open.fee)} fee
        </span>

        <small>
          Pay back by ${dayOf(open.due)}
        </small>

        ${open.note
          ? `<small>Admin note: ${esc(open.note)}</small>`
          : ""
        }

        <button
          type="button"
          class="btn"
          data-loanrepay="${open.id}"
          data-total="${open.total}">
          Repay now
        </button>
      </div>
    `;


  /* ---------- LOAN APPLICATION CARD ---------- */

  let askCard = "";

  if (!open) {
    const idOk = me.kyc === "approved";
    const rule = (ok, text) =>
      `<small${ok ? ' class="ok"' : ""}>${ok ? "✓" : "•"} ${text}</small>`;

    askCard = `
      <div class="card">
        <b>Borrow money</b>

        ${membership.eligible
          ? `<div class="amt">${le(Math.min(r.limit, membership.limit))}</div>
             <span>Your current maximum loan limit.</span>`
          : ""}

        <b>Loan rules</b>
        ${rule(idOk, "Verify your ID. You must be 18 or older.")}
        ${rule(membership.eligible,
          "Be a member for at least " + (r.stepMonths || 3) + " month(s) (you: " + membership.months + " month(s)).")}
        <small>Your limit grows by ${le(r.stepAmount || 1000)} every ${r.stepMonths || 3} month(s), up to ${le(r.maxAmount || 4000)}.</small>
        <small>Fee: ${r.feePct}%. Repay within ${r.days} days.</small>
        <small>An admin checks every request.</small>

        <button type="button" class="btn" data-loanask>
          ${idOk ? "Ask for a loan" : "Verify ID to get a loan"}
        </button>
      </div>
    `;
  }


  /* ---------- HISTORY ---------- */

  const history = past.length

    ? `
      <div class="list">
        ${past.map(l => `
          <div class="row">

            <span class="grow">

              <b>${le(l.amount)}</b>

              <small>${esc(l.purpose)}</small>

              <small>
                ${when(l.at)}
                ${l.note ? " · " + esc(l.note) : ""}
              </small>

            </span>

            <span class="end">

              <span class="${l.status === "repaid" ? "ok" : ""}">
                ${LOAN_LABEL[l.status] || esc(l.status)}
              </span>

            </span>

          </div>
        `).join("")}
      </div>
    `

    : `<small>No loans yet.</small>`;


  /* ---------- RENDER PAGE ---------- */

  const p = page(
    "Loans",
    `
      ${openCard}

      ${askCard}

      <h3>History</h3>

      ${history}
    `
  );


  /* ---------- BUTTON ACTIONS ---------- */

  p.onclick = e => {

    if (e.target.closest("[data-back]")) {
      return back();
    }


    /* ASK FOR LOAN */

    if (e.target.closest("[data-loanask]")) {

      if (me.kyc === "pending") {
        return toast("Your ID is being checked. Try again after it is approved.");
      }

      if (me.kyc !== "approved") {
        return kycPage();
      }

      if (!membership.eligible) {
        return toast("You can borrow after " + (r.stepMonths || 3) + " month(s). " + membership.remaining + " month(s) to go.");
      }

      if (r.ageError) return toast(r.ageError);

      return loanSheet({
        ...r,
        limit: Math.min(
          r.limit,
          membership.limit
        )
      });
    }


    /* CANCEL REQUEST */

    const c = e.target.closest("[data-loancancel]");

    if (c) {

      c.disabled = true;

      return loanRpc("slp_loan_cancel", {
        p_id: c.dataset.loancancel
      }).then(x => {

        if (loanDead(x)) return;

        if (x.error) {
          toast(x.error);
        } else {
          toast("Request cancelled");
        }

        loansPage();

      });
    }


    /* REPAY LOAN */

    const pay = e.target.closest("[data-loanrepay]");

    if (pay) {

      return askPay(
        "Enter your PIN",
        "Repay " + le(+pay.dataset.total),

        async pin => {

          const x = await loanRpc(
            "slp_loan_repay",
            {
              p_id: pay.dataset.loanrepay,
              p_pin: pin
            }
          );

          if (loanDead(x)) return x.error;

          if (x.error) return x.error;

          closePin();

          toast("Loan repaid");

          await act("state");

          if (me) render(false);

          loansPage();
        }
      );
    }

  };

}


/* ==========================================================
   LOAN APPLICATION SHEET
   ========================================================== */

function loanSheet(info) {

  sheet(`
    <h2>Ask for a loan</h2>

    <small>
      Maximum: ${le(info.limit)}.
      Fee: ${info.feePct}%.
      Repay within ${info.days} days.
    </small>

    <form class="col" novalidate>

      ${field(
        "lamt",
        "Amount (NLe)",
        'inputmode="decimal" placeholder="e.g. 10"'
      )}

      <small id="lfee"></small>

      ${field(
        "lwhy",
        "What is it for?",
        'maxlength="140" placeholder="e.g. School fees"'
      )}

      ${ERR}

      <button class="btn">
        Continue
      </button>

    </form>

    <button
      class="btn alt"
      style="margin-top:10px"
      id="close">
      Cancel
    </button>
  `);


  $("#close").onclick = closeSheet;


  /* FEE CALCULATION */

  $("#lamt").oninput = () => {

    const a = cents($("#lamt").value);

    if (a > 0 && a <= info.limit) {

      const fee = Math.round(
        a * info.feePct / 100
      );

      $("#lfee").textContent =
        "Fee: " + le(fee) +
        ". Total repayment: " +
        le(a + fee);

    } else {

      $("#lfee").textContent = "";

    }

  };


  /* SUBMIT */

  $("#sheet form").onsubmit = e => {

    e.preventDefault();

    const amt = cents($("#lamt").value);

    const why = $("#lwhy").value.trim();


    if (amt < info.min) {
      return loanError(
        "#sheet",
        "Ask for at least NLe " +
        info.min / 100 + "."
      );
    }


    if (amt > info.limit) {
      return loanError(
        "#sheet",
        "Your maximum loan limit is " +
        le(info.limit) + "."
      );
    }


    if (why.length < 3) {
      return loanError(
        "#sheet",
        "Tell us what the loan is for."
      );
    }


    askPay(
      "Enter your PIN",
      "Ask for a loan of " + le(amt),

      async pin => {

        const r = await loanRpc(
          "slp_loan_request",
          {
            p_amount: amt,
            p_purpose: why,
            p_pin: pin
          }
        );

        if (loanDead(r)) return r.error;

        if (r.error) return r.error;

        closePin();

        closeSheet();

        toast("Loan request sent");

        loansPage();

      }
    );

  };

}


/* ==========================================================
   ADMIN LOAN REQUESTS
   ========================================================== */

async function adminLoansPage() {

  page(
    "Loan requests",
    `<small>Loading...</small>`
  );

  const r = await loanRpc("slp_loan_admin_list");

  if (!me) return;
  if (loanDead(r)) return;
  if (r.error) return toast(r.error);


  const byId = Object.fromEntries(
    r.pending.map(l => [l.id, l])
  );


  const p = page(
    "Loan requests",

    `
      <h3>
        Waiting (${r.pending.length})
      </h3>

      ${r.pending.map(l => `

        <div class="card">

          <div class="top">

            <span style="flex:1;min-width:0">

              <b>${esc(l.name)}</b>

              <br>

              <small>
                ${esc(l.phone || "")}
                · balance ${le(l.balance)}
              </small>

            </span>

            <span class="money">
              ${le(l.amount)}
            </span>

          </div>

          <span>${esc(l.purpose)}</span>

          <small>
            Fee ${le(l.fee)},
            repay ${le(l.total)}
            in ${l.days} days.
          </small>

          <small>
            Asked ${when(l.at)}
          </small>

          <div class="pills">

            <button
              type="button"
              class="pill"
              data-ldecide="1"
              data-id="${l.id}">
              Approve
            </button>

            <button
              type="button"
              class="pill"
              data-ldecide="0"
              data-id="${l.id}">
              Reject
            </button>

          </div>

        </div>

      `).join("") || "<small>No requests waiting.</small>"}


      <h3>Recent answers</h3>

      ${r.recent.length

        ? `
          <div class="list">

            ${r.recent.map(l => `

              <div class="row">

                <span class="grow">

                  <b>${esc(l.name)}</b>

                  <small>
                    ${le(l.amount)}
                    · ${esc(l.purpose)}
                  </small>

                </span>

                <span class="end">

                  <span class="${l.status === "repaid" ? "ok" : ""}">
                    ${LOAN_LABEL[l.status] || esc(l.status)}
                  </span>

                </span>

              </div>

            `).join("")}

          </div>
        `

        : `<small>Nothing yet.</small>`
      }
    `
  );


  /* ADMIN ACTIONS */

  p.onclick = e => {

    if (e.target.closest("[data-back]")) {
      return adminPage();
    }

    const b = e.target.closest("[data-ldecide]");

    if (!b) return;

    const l = byId[b.dataset.id];

    const yes = b.dataset.ldecide === "1";

    if (!l) return;


    sheet(`

      <h2>
        ${yes ? "Approve" : "Reject"} loan
      </h2>

      <small>

        ${esc(l.name)}
        · ${le(l.amount)}

        ${yes
          ? ". The money is added to their wallet now."
          : "."
        }

      </small>

      <form class="col" novalidate>

        ${field(
          "lnote",
          "Note for the user (optional)",
          'maxlength="200"'
        )}

        ${ERR}

        <button class="btn">
          ${yes
            ? "Approve and send " + le(l.amount)
            : "Reject request"
          }
        </button>

      </form>

      <button
        class="btn alt"
        style="margin-top:10px"
        id="close">
        Cancel
      </button>

    `);


    $("#close").onclick = closeSheet;


    $("#sheet form").onsubmit = async ev => {

      ev.preventDefault();

      const btn = ev.target.querySelector(".btn");

      if (btn.disabled) return;

      btn.disabled = true;


      const x = await loanRpc(
        "slp_loan_decide",
        {
          p_id: l.id,
          p_approve: yes,
          p_note: $("#lnote").value
        }
      );


      if (loanDead(x)) return;

      if (x.error) {

        btn.disabled = false;

        return loanError("#sheet", x.error);

      }


      closeSheet();

      toast(
        yes
          ? "Loan approved"
          : "Loan rejected"
      );

      adminLoansPage();

    };

  };

}


/* ==========================================================
   ADMIN TOOLS
   Every action is checked again by the database (slp_admin).
   ========================================================== */

const adm = (action, args = {}, pin = null) =>
  loanRpc("slp_admin", { p_action: action, p_args: args, p_pin: pin });

async function admGet(action, args) {
  const x = await adm(action, args);
  if (!me || loanDead(x)) return null;
  if (x.error) { toast(x.error); return null; }
  return x;
}

function admPin(label, action, args, done) {
  closeSheet();
  askPay("Enter your PIN", label, async pin => {
    const x = await adm(action, args, pin);
    if (loanDead(x)) return x.error;
    if (x.error) return x.error;
    closePin();
    toast("Done");
    done();
  });
}

function admSheet(html) {
  sheet(html + `<button type="button" class="btn alt" style="margin-top:10px" id="close">Close</button>`);
  $("#close").onclick = closeSheet;
}

{
  const st = document.createElement("style");
  st.textContent = `
  .at-tiles{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0}
  .at-tile{background:var(--card);border-radius:20px;padding:16px 10px;display:flex;flex-direction:column;align-items:center;gap:8px;font-weight:600;font-size:13px;text-align:center;transition:transform .15s;color:var(--ink)}
  .at-tile:active{transform:scale(.95)}
  .at-tile small{color:var(--mute);font-weight:500;font-size:11px}
  .at-tile.warn .ic{background:#d23f4522;color:var(--red)}
  .at-pill{display:inline-flex;align-items:center;gap:6px;border-radius:99px;padding:4px 12px;font-size:12px;font-weight:700;background:#ffffff26;color:#fff;margin-top:12px}
  .at-pill i{width:8px;height:8px;border-radius:50%;background:var(--lime)}
  .at-pill.off i{background:#ff8a8f}
  .adm .minis b.at-late{display:inline-block;background:var(--red);color:#fff;border-radius:99px;padding:0 12px}
  .at-h{display:flex;align-items:center;gap:8px;margin:22px 0 8px;font:700 15px var(--display)}
  .at-hero{text-align:center}
  .at-hero .avatar{margin:0 auto 8px;width:56px;height:56px;font-size:20px}
  .at-hero .amt{margin:4px 0}
  .at-btns{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}
  .at-btns .btn{margin:0!important}
  .at-loan{background:var(--card);border-radius:20px;padding:14px;margin-bottom:10px;display:flex;flex-direction:column;gap:4px}
  .at-loan .top{display:flex;justify-content:space-between;align-items:center}
  .at-badge{border-radius:99px;padding:3px 10px;font-size:11px;font-weight:700;background:var(--soft);color:var(--green)}
  .at-badge.hot{background:#d23f4522;color:var(--red)}
  .at-log{display:flex;gap:12px;padding:12px 0;border-bottom:1px solid var(--line)}
  .at-log:last-child{border:0}
  .at-log i{flex:none;width:10px;height:10px;border-radius:50%;background:var(--green);margin-top:5px}
  .at-log i.m{background:var(--blue)}.at-log i.r{background:var(--red)}
  .at-log small{display:block;color:var(--mute)}
  .at-empty{text-align:center;color:var(--mute);padding:26px 0}
  `;
  document.head.appendChild(st);
}

const AI = {
  all: "M3 11l16-7v16L3 13zM7 14l1 6h3l-1-5",
  users: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M2 20c0-6 12-6 12 0M14 15c4-1 8 1 8 5",
  rules: "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4",
  maint: "M14 6a4 4 0 0 0-5 5l-6 6 3 3 6-6a4 4 0 0 0 5-5l-3 3-2-2z",
  log: "M7 3h10v18H7zM10 8h4M10 12h4M10 16h2"
};
const aIcon = k => `<span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="${AI[k]}"/></svg></span>`;
const aInit = n => esc(n.trim().split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase());
const aMini = (l, v, cls = "") => `<div><small>${l}</small><b class="${cls}">${v}</b></div>`;

async function admTools() {
  page("Admin tools", `<small>Loading...</small>`);
  const [d, m] = await Promise.all([admGet("dashboard"), admGet("get_maintenance")]);
  if (!d || !m) return;
  const tile = (k, t, sub, cls = "") => `<button type="button" class="at-tile ${cls}" data-adm="${k}">${aIcon(k)}<span>${t}</span><small>${sub}</small></button>`;
  const p = page("Admin tools", `
    <div class="balance adm">
      <small>Money in all wallets</small>
      <div class="amt">${le(d.wallets)}</div>
      <div class="minis">
        ${aMini("Users", d.users)}
        ${aMini("Loans owed", le(d.owed))}
        ${aMini("Late loans", d.late, d.late ? "at-late" : "")}
      </div>
      <div class="minis" style="grid-template-columns:1fr 1fr">
        ${aMini("Deposits today", le(d.deposits))}
        ${aMini("Withdrawals today", le(d.withdrawals))}
      </div>
      <span class="at-pill ${m.on ? "off" : ""}"><i></i>${m.on ? "Maintenance is ON" : "App is live"}</span>
    </div>
    <div class="at-tiles">
      ${tile("all", "Message everyone", "Announcement to all users")}
      ${tile("users", "Users", "Search, balance, loans")}
      ${tile("rules", "Loan rules", "Fee, days, limits")}
      ${tile("maint", m.on ? "Turn maintenance off" : "Maintenance", m.on ? "Let people move money" : "Pause money moving", m.on ? "warn" : "")}
      ${tile("log", "Activity log", "Who changed what")}
    </div>
  `);
  p.onclick = e => {
    if (e.target.closest("[data-back]")) return adminPage();
    const k = e.target.closest("[data-adm]")?.dataset.adm;
    if (k === "all") admMessage();
    if (k === "users") admUsers();
    if (k === "rules") admRules();
    if (k === "log") admLog();
    if (k === "maint") admPin(m.on ? "Turn maintenance off" : "Turn maintenance on. Users will not be able to move money",
      "maintenance", { on: !m.on }, admTools);
  };
}

function admMessage(u) {
  admSheet(`
    <h2>${u ? "Message " + esc(u.name) : "Message everyone"}</h2>
    <form class="col" novalidate>
      ${field("atext", "Message", 'maxlength="500"')}
      ${ERR}
      <button class="btn">${u ? "Send" : "Send to all users"}</button>
    </form>`);
  let armed = !!u;
  $("#sheet form").onsubmit = async e => {
    e.preventDefault();
    const btn = e.target.querySelector(".btn");
    if (btn.disabled) return;
    if (!armed) { armed = true; btn.textContent = "Tap again to send to everyone"; return; }
    btn.disabled = true;
    const x = await adm("message", { id: u ? u.id : null, text: $("#atext").value });
    if (loanDead(x)) return;
    if (x.error) { btn.disabled = false; return loanError("#sheet", x.error); }
    closeSheet();
    toast(u ? "Message sent" : "Sent to " + x.sent + " users");
  };
}

async function admUsers() {
  page("Users", `<small>Loading...</small>`);
  let r = await admGet("search", { q: "" });
  if (!r) return;
  const rows = list => list.map(u => `
    <button type="button" class="row" data-u="${u.id}">
      <span class="avatar">${aInit(u.name)}</span>
      <span class="grow"><b>${esc(u.name)}</b><small>${esc(u.phone)}</small></span>
      <span class="end"><span class="money">${le(u.balance)}</span>${u.frozen ? `<small class="tag">Frozen</small>` : ""}</span>
    </button>`).join("") || `<div class="at-empty">No user matches.</div>`;
  const p = page("Users", `
    <input id="asearch" type="search" placeholder="Search by name or number" aria-label="Search users" autocomplete="off">
    <div class="list" id="alist">${rows(r.people)}</div>`);
  let n = 0, timer;
  p.oninput = e => {
    if (e.target.id !== "asearch") return;
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const mine = ++n, x = await admGet("search", { q: e.target.value });
      const el = $("#alist");
      if (x && el && mine === n) el.innerHTML = rows(x.people);
    }, 300);
  };
  p.onclick = e => {
    if (e.target.closest("[data-back]")) { p.oninput = null; return admTools(); }
    const id = e.target.closest("[data-u]")?.dataset.u;
    if (id) { p.oninput = null; admUser(id); }
  };
}

async function admUser(id) {
  page("User", `<small>Loading...</small>`);
  const u = await admGet("user", { id });
  if (!u) return;
  const p = page("User", `
    <div class="card at-hero">
      <span class="avatar">${aInit(u.name)}</span>
      <b>${esc(u.name)}</b>
      <div class="amt">${le(u.balance)}</div>
      <small>${esc(u.phone)}${u.frozen ? ` · <span class="tag">Frozen</span>` : ""}</small>
      <small>Joined ${dayOf(u.joined)} · ID check: ${esc(u.kyc)}</small>
      <div class="at-btns">
        <button type="button" class="btn" data-msg>Message</button>
        <button type="button" class="btn alt" data-bal>Fix balance</button>
      </div>
    </div>
    <div class="at-h">Loans</div>
    ${u.loans.map(l => {
      const late = l.status === "approved" && new Date(l.due) < new Date();
      return `<div class="at-loan">
        <div class="top"><b>${le(l.amount)}</b><span class="at-badge ${late ? "hot" : ""}">${late ? "Late" : LOAN_LABEL[l.status] || esc(l.status)}</span></div>
        <small>${esc(l.purpose)} · ${when(l.at)}</small>
        ${l.status === "approved" ? `<small>Owes ${le(l.total)} by ${dayOf(l.due)}</small>
          <button type="button" class="btn alt" style="margin-top:8px" data-rev="${l.id}" data-amt="${l.amount}">Reverse loan</button>` : ""}
      </div>`;
    }).join("") || `<div class="at-empty">No loans.</div>`}
    <div class="at-h">History</div>
    ${u.history.length ? `<div class="list">${u.history.map(t => `
      <div class="row"><span class="grow"><b>${esc(t.title)}</b><small>${when(t.at)}</small></span>
      <span class="end"><span class="money" style="color:var(${t.kind === "in" ? "--green" : "--red"})">${t.kind === "in" ? "+" : "-"}${le(t.amount)}</span></span></div>`).join("")}</div>`
      : `<div class="at-empty">Nothing yet.</div>`}
  `);
  p.onclick = e => {
    if (e.target.closest("[data-back]")) return admUsers();
    if (e.target.closest("[data-msg]")) return admMessage(u);
    if (e.target.closest("[data-bal]")) return admBalance(u);
    const rv = e.target.closest("[data-rev]");
    if (rv) admPin("Take back " + le(+rv.dataset.amt) + " from " + u.name + " and cancel the loan",
      "reverse", { id: rv.dataset.rev }, () => admUser(id));
  };
}

function admBalance(u) {
  admSheet(`
    <h2>Fix balance</h2>
    <small>${esc(u.name)} has ${le(u.balance)} now. They will get a message with the reason.</small>
    <form class="col" novalidate>
      ${field("abal", "New balance (NLe)", 'inputmode="decimal" placeholder="e.g. 0"')}
      ${field("awhy", "Reason", 'maxlength="140"')}
      ${ERR}
      <button class="btn">Continue</button>
    </form>`);
  $("#sheet form").onsubmit = e => {
    e.preventDefault();
    const raw = $("#abal").value.trim(), amount = cents(raw), reason = $("#awhy").value.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(raw)) return loanError("#sheet", "Enter the new balance.");
    if (reason.length < 3) return loanError("#sheet", "Write the reason.");
    admPin("Change " + u.name + " from " + le(u.balance) + " to " + le(amount),
      "balance", { id: u.id, was: u.balance, amount, reason }, () => admUser(u.id));
  };
}

async function admRules() {
  const r = await admGet("get_rules");
  if (!r) return;
  admSheet(`
    <h2>Loan rules</h2>
    <small>Applies to new requests. Loans already asked for keep their fee and days.</small>
    <form class="col" novalidate>
      ${field("rfee", "Fee (%)", `inputmode="numeric" value="${r.fee_pct}"`)}
      ${field("rdays", "Days to repay", `inputmode="numeric" value="${r.term_days}"`)}
      ${field("rmonths", "Months for each step up", `inputmode="numeric" value="${r.step_months}"`)}
      ${field("rstep", "Limit added each step (NLe)", `inputmode="decimal" value="${r.step_amount / 100}"`)}
      ${field("rmax", "Highest loan (NLe)", `inputmode="decimal" value="${r.max_amount / 100}"`)}
      ${ERR}
      <button class="btn">Save</button>
    </form>`);
  $("#sheet form").onsubmit = e => {
    e.preventDefault();
    const int = id => /^\d+$/.test($(id).value.trim()) ? +$(id).value : null;
    const a = { fee_pct: int("#rfee"), term_days: int("#rdays"), step_months: int("#rmonths"),
                step_amount: cents($("#rstep").value), max_amount: cents($("#rmax").value) };
    if (Object.values(a).includes(null) || !a.step_amount || !a.max_amount) return loanError("#sheet", "Fill in every box with a number.");
    admPin("Change the loan rules", "rules", a, admTools);
  };
}

async function admLog() {
  page("Activity log", `<small>Loading...</small>`);
  const r = await admGet("log");
  if (!r) return;
  const p = page("Activity log", r.log.length
    ? `<div class="list">${r.log.map(x => `<div class="at-log"><i class="${/^Message/.test(x.msg) ? "m" : /^(Balance|Maintenance)/.test(x.msg) ? "r" : ""}"></i><span>${esc(x.msg)}<small>${when(x.at)}</small></span></div>`).join("")}</div>`
    : `<div class="at-empty">Nothing yet. New admin actions will show here.</div>`);
  p.onclick = e => { if (e.target.closest("[data-back]")) admTools(); };
}

/* adds the "Admin tools" button to the existing admin dashboard */
{
  const before = adminPage;
  adminPage = async function (args) {
    await before(args);
    const top = document.querySelector(".balance.adm");
    if (!top || document.getElementById("admtools")) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn";
    btn.id = "admtools";
    btn.style.margin = "12px 0";
    btn.textContent = "Admin tools";
    btn.onclick = e => { e.stopPropagation(); admTools(); };
    top.after(btn);
  };
}
