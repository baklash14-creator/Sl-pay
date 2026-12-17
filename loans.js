```javascript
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

function loanMembership(joinedAt) {

  if (!joinedAt) {
    return {
      eligible: false,
      months: 0,
      limit: 0,
      remaining: 3
    };
  }

  const start = new Date(joinedAt);
  const now = new Date();

  if (Number.isNaN(start.getTime()) || start > now) {
    return {
      eligible: false,
      months: 0,
      limit: 0,
      remaining: 3
    };
  }

  let months =
    (now.getFullYear() - start.getFullYear()) * 12 +
    now.getMonth() - start.getMonth();

  if (now.getDate() < start.getDate()) {
    months--;
  }

  months = Math.max(0, months);

  const tiers = Math.floor(months / 3);

  // NLe 10 = 1000 cents
  const limit = tiers * 1000;

  return {
    eligible: months >= 3,
    months,
    limit,
    remaining: months >= 3 ? 0 : 3 - months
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

  const membership = loanMembership(r.joined_at);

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

    if (!membership.eligible) {

      askCard = `
        <div class="card">
          <b>Loan eligibility</b>

          <div class="amt">Not eligible yet</div>

          <p>
            You must be an SL Pay member
            for at least 3 months before
            requesting a loan.
          </p>

          <small>
            Membership: ${membership.months} month(s).
          </small>

          <small>
            You need ${membership.remaining}
            more month(s) to qualify.
          </small>

          <div class="bar">
            <i style="
              width:${Math.min(
                100,
                membership.months / 3 * 100
              )}%">
            </i>
          </div>

          <small>
            First loan eligibility: NLe 10
          </small>
        </div>
      `;

    } else {

      askCard = `
        <div class="card">

          <b>Borrow money</b>

          <div class="amt">
            ${le(membership.limit)}
          </div>

          <span>
            Your current maximum loan limit.
          </span>

          <small>
            Membership: ${membership.months} months.
          </small>

          <small>
            Loan fee: ${r.feePct}%
          </small>

          <small>
            Repayment period: ${r.days} days.
          </small>

          <button
            type="button"
            class="btn"
            data-loanask>
            Ask for a loan
          </button>

        </div>
      `;
    }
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

      if (!membership.eligible) {
        return toast("You must be a member for at least 3 months.");
      }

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
```
