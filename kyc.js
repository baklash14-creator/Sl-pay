/* ---------- KYC: a user sends ID details and photos, an admin approves ---------- */
/* Uses the helpers from app.js and loans.js (loanRpc, loanDead, loanError, dayOf). */
const ID_TYPES={nin:"National ID (NIN) card",passport:"Passport",voter:"Voter ID card",licence:"Driver's licence"};
const KYC_LABEL={none:"Not verified",pending:"Being checked",approved:"Verified",rejected:"Not approved"};

/* ----- photos in the private "kyc" bucket ----- */
async function kycStore(path,opts={}){
 const t=await token();if(!t)return null;
 try{return await fetch(CONFIG.url+"/storage/v1/object/"+path,{...opts,headers:{apikey:CONFIG.key,Authorization:"Bearer "+t,...opts.headers}})}catch(e){return null}
}
const kycJson=(method,body)=>({method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
/* removes this user's old photos; the server refuses while they are under review or approved */
async function kycClear(uid,t){
 const head={apikey:CONFIG.key,Authorization:"Bearer "+t,"Content-Type":"application/json"},url=CONFIG.url+"/storage/v1/object/";
 try{
  const list=await(await fetch(url+"list/kyc",{method:"POST",headers:head,body:JSON.stringify({prefix:uid,limit:100})})).json();
  if(list.length)await fetch(url+"kyc",{method:"DELETE",headers:head,body:JSON.stringify({prefixes:list.map(f=>uid+"/"+f.name)})});
 }catch(e){}
}
/* shrink to at most 1100px so uploads are quick on mobile data */
async function kycImage(file){
 const img=await createImageBitmap(file),s=Math.min(1,1100/Math.max(img.width,img.height)),c=document.createElement("canvas");
 c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
 c.getContext("2d").drawImage(img,0,0,c.width,c.height);
 return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(),"image/jpeg",.75));
}

/* the latest date of birth that is 18 today */
const adultBy=()=>{const d=new Date();d.setFullYear(d.getFullYear()-18);return d.toISOString().slice(0,10)};

/* ----- the user's page ----- */
const kycPhoto=(id,label,hint,camera)=>`<div><label for="${id}">${label}</label><small>${hint}</small><input type="file" id="${id}" accept="image/*" capture="${camera}"><img id="${id}prev" alt="" hidden style="max-width:100%;border-radius:12px;margin-top:8px"></div>`;
async function kycPage(){
 page("Verify identity",`<small>Loading…</small>`);
 const r=await loanRpc("slp_kyc_mine");
 if(!me)return;if(loanDead(r))return;
 if(r.error)return toast(r.error);
 if(r.status!==me.kyc){await act("state");if(!me)return;render(false)}
 if(r.status==="approved")return page("Verify identity",`<div class="card"><b class="ok">Verified</b><span>${esc(r.name)}</span><small>You can send up to NLe 50,000 per payment.</small></div>`);
 if(r.status==="pending")return page("Verify identity",`<div class="card"><b>Being checked</b><span>${esc(r.name)}</span><small>Sent ${when(r.at)}. An admin will answer soon.</small></div>`);
 const p=page("Verify identity",`${r.status==="rejected"?`<div class="notice"><b>Not approved.</b> ${esc(r.note)} Please send your details again.</div>`:""}
  <small>Verify to raise your limit from NLe 5,000 to NLe 50,000 per payment. Your ID details and photos are seen only by SL Pay admins.</small>
  <form class="col" novalidate>
  ${field("kname","Full name, as on the ID",`maxlength="60"`)}
  ${field("kdob","Date of birth (you must be 18 or older)",`type="date" min="1900-01-01" max="${adultBy()}"`)}
  <div><label for="ktype">Type of ID</label><select id="ktype">${Object.entries(ID_TYPES).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></div>
  ${field("knum","ID number",`maxlength="30" autocapitalize="characters"`)}
  ${kycPhoto("kid","Photo of your ID","The whole card or page, sharp and readable.","environment")}
  ${kycPhoto("kself","Selfie","Your face, in good light, without a hat or dark glasses.","user")}
  ${ERR}<button class="btn">Send for checking</button></form>`);
 const blobs={};
 ["kid","kself"].forEach(id=>$("#"+id).onchange=async e=>{
  const f=e.target.files[0],img=$("#"+id+"prev");delete blobs[id];img.hidden=true;if(!f)return;
  try{blobs[id]=await kycImage(f);img.src=URL.createObjectURL(blobs[id]);img.hidden=false}catch(x){toast("That picture could not be opened.")}});
 /* say what is wrong both above the button and as a pop-up, so it cannot be missed */
 const stop=msg=>{fail(msg);toast(msg)};
 p.onsubmit=e=>{e.preventDefault();working(e.target,async()=>{
  const btn=e.target.querySelector(".btn"),say=t=>{btn.textContent=t};
  $("#page .err").textContent="";
  try{
  const name=$("#kname").value.trim(),dob=$("#kdob").value,type=$("#ktype").value,number=$("#knum").value.trim();
  if(name.length<3)return stop("Enter your full name as it is on the ID.");
  if(!dob)return stop("Enter your date of birth.");
  if(dob>adultBy())return stop("You must be 18 or older. Check the year in your date of birth.");
  if(!/^[A-Za-z0-9\/-]{4,30}$/.test(number.replace(/\s/g,"")))return stop("Check the ID number. Use only letters, numbers, - or /.");
  if(!blobs.kid||!blobs.kself)return stop("Add a photo of your ID and a selfie.");
  const t=await token();if(!t)return expire();
  await kycClear(r.uid,t);
  const paths={};
  for(const key of ["kid","kself"]){
   say(key==="kid"?"Sending ID photo (1 of 2)…":"Sending selfie (2 of 2)…");
   const path=`${r.uid}/${key}-${Date.now()}.jpg`,up=await kycStore("kyc/"+path,{method:"POST",headers:{"Content-Type":"image/jpeg"},body:blobs[key]});
   if(!up?.ok)return stop("The photo could not be uploaded. Check your internet and try again.");
   paths[key]=path;
  }
  say("Finishing…");
  const x=await loanRpc("slp_kyc_submit",{p_name:name,p_dob:dob,p_type:type,p_number:number,p_id_photo:paths.kid,p_selfie:paths.kself});
  if(loanDead(x))return;if(x.error)return stop(x.error);
  await act("state");if(!me)return;render(false);toast("Sent. An admin will check it.");kycPage();
  }finally{say("Send for checking")}
 })};
}

/* ----- admin: check requests ----- */
async function adminKycPage(){
 page("ID checks",`<small>Loading…</small>`);
 const r=await loanRpc("slp_kyc_admin_list");
 if(!me)return;if(loanDead(r))return;
 if(r.error)return toast(r.error);
 const byId=Object.fromEntries(r.pending.map(k=>[k.id,k]));
 const shot=(path,label)=>`<small>${label}</small><img data-kyc="${esc(path)}" alt="${label}" style="width:100%;border-radius:12px;min-height:60px">`;
 const p=page("ID checks",`<h3>Waiting (${r.pending.length})</h3>
  ${r.pending.map(k=>`<div class="card"><b>${esc(k.name)}</b><small>Account: ${esc(k.account)} · ${k.phone}</small>
   ${kv("Date of birth",dayOf(k.dob))}${kv("ID",ID_TYPES[k.type])}${kv("Number",k.number)}${shot(k.idPhoto,"ID photo")}${shot(k.selfie,"Selfie")}
   <small>Sent ${when(k.at)}</small><div class="pills"><button type="button" class="pill" data-kdecide="1" data-id="${k.id}">Approve</button><button type="button" class="pill" data-kdecide="0" data-id="${k.id}">Reject</button></div></div>`).join("")||"<small>No requests waiting.</small>"}
  <h3>Recent answers</h3>${r.recent.length?`<div class="list">${r.recent.map(k=>`<div class="row"><span class="grow"><b>${esc(k.name)}</b><small>${k.phone}${k.note?" · "+esc(k.note):""}</small></span><span class="end"><span class="${k.status==="approved"?"ok":""}">${KYC_LABEL[k.status]}</span></span></div>`).join("")}</div>`:`<small>Nothing yet.</small>`}`);
 p.querySelectorAll("[data-kyc]").forEach(async img=>{const res=await kycStore("authenticated/kyc/"+img.dataset.kyc);
  if(res?.ok)img.src=URL.createObjectURL(await res.blob());else img.alt="Photo could not be loaded"});
 p.onclick=e=>{
  if(e.target.closest("[data-back]"))return adminPage();
  const b=e.target.closest("[data-kdecide]");if(!b)return;
  const k=byId[b.dataset.id],yes=b.dataset.kdecide==="1";if(!k)return;
  sheet(`<h2>${yes?"Approve":"Reject"} ID check</h2><small>${esc(k.name)} · ${k.phone}${yes?". Check that the face matches the ID and the details are the same.":"."}</small>
   <form class="col" novalidate>${field("knote",yes?"Note (optional)":"Why? The user sees this",`maxlength="200"`)}${ERR}<button class="btn">${yes?"Approve":"Reject"}</button></form>
   <button class="btn alt" style="margin-top:10px" id="close">Cancel</button>`);
  $("#close").onclick=closeSheet;
  $("#sheet form").onsubmit=async ev=>{ev.preventDefault();
   const btn=ev.target.querySelector(".btn");if(btn.disabled)return;btn.disabled=true;
   const x=await loanRpc("slp_kyc_decide",{p_user:k.id,p_at:k.at,p_approve:yes,p_note:$("#knote").value});
   if(loanDead(x))return;
   if(x.error){btn.disabled=false;return loanError("#sheet",x.error)}
   closeSheet();toast(yes?"Approved":"Rejected");adminKycPage();
  };
 };
}
