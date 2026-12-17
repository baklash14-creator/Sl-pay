/* ---------- invite friends: share your code, earn when a friend verifies their ID. Uses helpers from app.js and loans.js. ---------- */
async function invitePage(){
 page("Invite friends",`<small>Loading…</small>`);
 const r=await loanRpc("slp_referral");
 if(!me)return;if(loanDead(r))return;if(r.error)return toast(r.error);
 const p=page("Invite friends",`<div class="card col"><small>Your referral code</small><div class="amt">${esc(r.code)}</div>
   <span>You get ${le(r.reward)} when a friend joins SL Pay, enters your code and verifies their ID.</span>
   <button type="button" class="btn" data-shareref>Share my code</button></div>
  <div class="two"><div class="card"><small>Earned</small><b class="ok">${le(r.earned)}</b></div><div class="card"><small>Friends not paid yet</small><b>${r.waiting}</b></div></div>
  ${r.used?`<div class="card"><small>You have used a friend's code.</small></div>`:`<form class="card col" id="refform" novalidate><b>Did a friend invite you?</b>${field("refcode","Their code",`maxlength="12" autocapitalize="characters" placeholder="e.g. SLAB12CD"`)}<div class="err" aria-live="polite"></div><button class="btn">Use code</button></form>`}`);
 p.onclick=e=>{
  if(e.target.closest("[data-back]"))return back();
  if(e.target.closest("[data-shareref]"))shareText(INVITE+"\nAfter you sign up, go to Settings, Invite friends and enter my code: "+r.code);
 };
 const f=$("#refform");
 if(f)f.onsubmit=async e=>{e.preventDefault();
  const code=$("#refcode").value.trim(),b=f.querySelector(".btn");
  if(!code)return loanError("#refform","Enter their code first.");
  b.disabled=true;
  const x=await loanRpc("slp_referral",{p_code:code});
  b.disabled=false;
  if(loanDead(x))return;if(x.error)return loanError("#refform",x.error);
  toast("Code saved. Now verify your ID.");invitePage();
 };
}
