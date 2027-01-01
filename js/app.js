const $=s=>document.querySelector(s);
const icon=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const I={swap:"M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7",group:"M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M2 20c0-6 12-6 12 0M14 15c4-1 8 1 8 5",osusu:"M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M2 20c0-6 12-6 12 0M14 15c4-1 8 1 8 5","help":"M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H4zM17 14h3v5h-3zM18 19c0 2-3 2-6 2","data":"M5 12.5a10 10 0 0 1 14 0M8 15.5a6 6 0 0 1 8 0M12 19h.01M2 9a14 14 0 0 1 20 0","ticket":"M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10","school":"M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5","tv":"M3 5h18v12H3zM8 21h8","grid":"M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z","more":"M5 12h.01M12 12h.01M19 12h.01","eye":"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6","down":"M12 5v14M6 13l6 6 6-6","up":"M12 19V5M6 11l6-6 6 6","wallet":"M4 7h14v3M4 7v12h16v-9H4M16 14h.01","card":"M3 6h18v12H3zM3 10h18","gov":"M3 10l9-6 9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18","water":"M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z","lock":"M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3","moon":"M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z","info":"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 11v6M12 7h.01","shield":"M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z","trash":"M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13","out":"M10 4H5v16h5M14 8l4 4-4 4M18 12H9","scan":"M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16","chart":"M4 19h16M6 15l4-5 4 3 5-7","gear":"M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",send:"M21 3 10 14M21 3l-7 18-4-7-7-4z",cash:"M3 7h18v10H3zM12 10v4M10 12h4",air:"M7 3h10v18H7zM11 18h2",bill:"M13 2 5 13h6l-1 9 9-12h-6z",add:"M12 5v14M5 12h14",shop:"M4 10h16l-2-6H6zM5 10v10h14V10M10 20v-5h4v5",in:"M17 7 7 17M7 8v9h9",qr:"M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 20h1",save:"M12 3a9 9 0 1 0 9 9M12 8a4 4 0 1 0 4 4M12 12l8-8",bell:"M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4",home:"M3 11 12 4l9 7M6 10v10h12V10",list:"M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",user:"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-5 15-5 16 0"};
const EMBLEM=`<svg viewBox="0 0 48 44" fill="none" xmlns="http://www.w3.org/2000/svg" class="emb" aria-hidden="true">  <path d="M13 6C9.5 6 7 8.5 7 12C7 16.2 11.4 18.2 21.5 19.6C32.6 21.1 40 23.8 40 31.5C40 36.7 35.6 39 29.5 39H12C8.8 39 7 37.2 7 34.4C7 31.8 9 30.2 12 30.2H27.2C29.4 30.2 30.8 29.1 30.8 27.5C30.8 25.4 27.6 24.4 19.8 23.3C10.2 21.9 7 18.4 7 12.6C7 8.4 10.2 6 15.8 6H33.5C36.4 6 38.2 7.8 38.2 10.4C38.2 13 36.2 14.5 33.2 14.5H16.5C14.2 14.5 13 13.3 13 11.4V6Z" fill="#00c878"/> <path d="M14 14.5H33C35.8 14.5 38 12.8 38 10.2C38 7.7 35.9 6 33 6H15.5C10.5 6 7 8.6 7 13C7 18.5 11.2 21.5 22 23C31.5 24.3 39.5 26.5 39.5 32.5C39.5 36.8 35.8 39 29.5 39H12C9.2 39 7.2 37.2 7.2 34.6C7.2 32.1 9.2 30.5 12 30.5H27.8C29.8 30.5 31.2 29.4 31.2 27.8C31.2 25.8 28.2 24.8 20.5 23.7C11 22.3 7.5 18.9 7.5 13.4C7.5 9.4 10.4 7.5 15.2 7.5H32.5" stroke="#8CFFD0" stroke-width="1.3" stroke-linecap="round" opacity="0.7"/> </svg>`;
const provider=n=>LOGOS[n]?`<img class="plogo" src="${LOGOS[n]}" alt="">`:"";
/* which provider a past payment was for, from its title */
const providerOf=t=>["air","data","bill"].includes(t.kind)?Object.keys(LOGOS).find(n=>t.title===n||t.title.startsWith(n+" ")):null;
const T={data:{title:"Buy data",to:"Phone number",ph:"076000000",fee:0,opts:["Orange","Africell","Qcell"]},
 send:{title:"Send money",to:"Receiver's phone number",ph:"076000000",fee:.01},
 air:{title:"Buy airtime",to:"Phone number",ph:"076000000",fee:0,opts:["Orange","Africell","Qcell"]},
 bill:{title:"Pay bill",to:"Meter or account number",ph:"04123456789",fee:0,opts:["Water","DSTV","GovPay"]},
 shop:{title:"Pay merchant",to:"Merchant code (6 digits)",ph:"654321",fee:0},
 };

/* ---------- this phone only: last number, theme, profile photos ---------- */
let db={last:"",photos:{}};
try{db={...db,...JSON.parse(localStorage.getItem("slpay.web"))}}catch(e){}
const save=()=>{try{localStorage.setItem("slpay.web",JSON.stringify(db))}catch(e){}};
let me=null,tab=0,filter="All",hide=false;

/* ---------- server ---------- */
let session=null;
try{session=JSON.parse(localStorage.getItem("slpay.session"))}catch(e){}
const setSession=s=>{session=s;try{s?localStorage.setItem("slpay.session",JSON.stringify(s)):localStorage.removeItem("slpay.session")}catch(e){}};
const OFFLINE="No internet connection. Try again.";
async function post(path,body,token){
 try{
  const r=await fetch(CONFIG.url+path,{method:"POST",headers:{apikey:CONFIG.key,Authorization:"Bearer "+(token||CONFIG.key),"Content-Type":"application/json"},body:JSON.stringify(body)});
  const d=await r.json().catch(()=>({}));
  return r.ok?d:{error:"Something went wrong. Please try again.",status:r.status};
 }catch(e){return {error:OFFLINE,offline:true}}
}
let refreshing=null;
async function token(){
 if(session&&session.expires_at*1000<Date.now()+60000){
  refreshing||=post("/auth/v1/token?grant_type=refresh_token",{refresh_token:session.refresh_token}).then(r=>{
   refreshing=null;
   if(r.access_token)setSession({access_token:r.access_token,refresh_token:r.refresh_token,expires_at:r.expires_at});
   else if(r.status>=400&&r.status<500)setSession(null)});
  await refreshing;
 }
 return session?.access_token;
}
const ENDED={error:"Please sign in again.",signout:true};
async function rpc(action,args={}){
 const t=await token();if(!t)return ENDED;
 const r=await post("/rest/v1/rpc/slp",{action,args},t);
 return r.status===401?ENDED:r;
}
const server=async(body,signedIn)=>post("/functions/v1/auth",body,signedIn?await token():null);
const apply=m=>{m.photo=db.photos[m.phone];me=m};
function expire(msg){pushDrop();setSession(null);me=null;closePin();closeSheet();back();login();toast(msg||ENDED.error)}
/* run a signed-in action and keep `me` up to date */
async function act(action,args){
 const phone=me?.phone,r=await rpc(action,args);
 if(!me||me.phone!==phone)return {error:ENDED.error};
 if(r.signout)expire(r.error);else if(r.me)apply(r.me);
 return r;
}
/* stops a form being sent twice while the server is working */
async function working(form,job){
 const b=form.querySelector(".btn");if(b.disabled)return;
 b.disabled=true;b.classList.add("wait");
 try{await job()}finally{b.disabled=false;b.classList.remove("wait")}
}

/* ---------- helpers ---------- */
const le=c=>"NLe "+(c/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const when=t=>new Date(t).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
const cents=raw=>/^\d+(\.\d{1,2})?$/.test(raw.trim())?Math.round(Number(raw)*100):0;
const isPhone=p=>/^0\d{8}$/.test(p);
/* network from the first two digits after the 0 (Qcell numbers are not detected) */
const NET_PREFIX={Orange:["71","72","73","74","75","76","78","79"],Africell:["30","33","77","80","88","90","99"],Qcell:["31","32","34"]};
/* network line with its logo; text is escaped because it can hold a user name */
const netLine=(n,t)=>n?`<span class="netline">${provider(n)}<span>${esc(t)}</span></span>`:esc(t||"");
const netOf=v=>isPhone(v)?(Object.keys(NET_PREFIX).find(n=>NET_PREFIX[n].includes(v.slice(1,3)))||""):"";
const isMail=v=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
const isIn=t=>t.kind==="in"||t.kind==="add";
const WITHDRAW_FEE=.02,NETWORKS=[["Orange","m17"],["Africell","m18"]];
const kv=(a,b)=>`<div class="kv"><span>${a}</span><span>${esc(b)}</span></div>`;
const field=(id,label,attr="")=>`<div><label for="${id}">${label}</label><input id="${id}" autocomplete="off" ${attr}></div>`;
const codeField=field("code","6-digit code",`inputmode="numeric" maxlength="6" class="big" autocomplete="one-time-code"`);
const ERR=`<div class="err" aria-live="polite"></div>`;
const shake=el=>{el.classList.remove("shake");void el.offsetWidth;el.classList.add("shake");navigator.vibrate?.(100)};
const fail=msg=>{const e=$("#auth:not(.gone) .err")||$("#page .err");if(!e)return toast(msg);e.textContent=msg;shake(e)};
let toastTimer;
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("on");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("on"),2800)}
function confetti(host){for(let i=0;i<34;i++){const b=document.createElement("i");b.className="bit";const a=Math.random()*6.28,r=90+Math.random()*170;
 b.style.cssText=`background:${["#c8f25c","#0a8f5b","#2457e6","#ffb43a"][i%4]};--x:${Math.cos(a)*r}px;--y:${Math.sin(a)*r+60}px;--r:${Math.random()*720}deg`;host.append(b);setTimeout(()=>b.remove(),1400)}}

/* ---------- PIN pad ---------- */
let entry="",onPin=null;
$("#keys").innerHTML=[1,2,3,4,5,6,7,8,9,"",0,"⌫"].map(k=>k===""?"<span></span>":`<button type="button" class="key" data-k="${k}" aria-label="${k==="⌫"?"Delete":k}">${k}</button>`).join("");
const dots=()=>[...$("#dots").children].forEach((d,i)=>d.classList.toggle("f",i<entry.length));
/* check(pin) returns an error message, or nothing when accepted. canReset shows "Forgot PIN?" */
function askPin(title,msg,check,canReset=false,bio=false){
 entry="";dots();$("#pintitle").textContent=title;$("#lockmsg").textContent=msg;onPin=check;$("#pinforgot").hidden=!canReset;
 const useBio=bio&&!!bioId();$("#pinbio").hidden=!useBio;
 document.activeElement?.blur();$("#lock").classList.remove("gone");$("#lock").inert=false;
 if(useBio)setTimeout(()=>{if(onPin===check)bioTry()},450);
}
/* a prompt that approves a payment: the fingerprint can answer instead of the PIN */
const askPay=(title,msg,check)=>askPin(title,msg,check,true,true);
function closePin(){onPin=null;$("#lock").classList.add("gone");$("#lock").inert=true}
function press(k){
 if(!onPin||entry.length>=4)return;
 entry=k==="⌫"?entry.slice(0,-1):entry+k;dots();
 if(entry.length<4)return;
 const check=onPin,pin=entry;
 setTimeout(async()=>{
  if(onPin!==check)return;
  $("#lockmsg").textContent="Checking…";
  const err=await check(pin);
  if(err&&onPin===check){$("#lockmsg").textContent=err;shake($("#dots"));entry="";dots()}
 },180);
}
$("#keys").onclick=e=>{const b=e.target.closest("[data-k]");if(b)press(b.dataset.k)};
$("#pincancel").onclick=closePin;
$("#pinforgot").onclick=()=>{closePin();closeSheet();forgotPin()};
addEventListener("keydown",e=>{
 if(onPin){if(/^\d$/.test(e.key))press(e.key);if(e.key==="Backspace")press("⌫");if(e.key==="Escape")closePin()}
 else if(e.key==="Escape"){$("#sheet").classList.contains("on")?closeSheet():me&&back()}
});
/* ask for the PIN, then let the server check it as part of the action */
const pinDo=(msg,action,args,then)=>askPay("Enter your PIN",msg,async pin=>{
 const old=me.bal,r=await act(action,{...args,pin});
 if(r.error)return r.error;
 closePin();then(old);
},true);

/* ---------- welcome, sign up, log in ---------- */
function auth(html){
 $("#app").classList.remove("wide");
 const a=$("#auth");a.innerHTML=`<div class="step pad col">${html}</div>`;a.scrollTop=0;a.classList.remove("gone");a.inert=false;
 $("#home").inert=$("#nav").inert=true;
}
const stepBar=n=>`<div class="bar" role="img" aria-label="Step ${n} of 3"><i style="width:${n*33.4}%"></i></div>`;
const AUTH_PIC=`<div class="authshots"><figure><img src="img/app-wallet.jpg" width="585" height="1170" alt="SL Pay wallet screen"><figcaption>Wallet</figcaption></figure><figure><img src="img/app-send.jpg" width="585" height="1170" alt="SL Pay send money screen"><figcaption>Send money</figcaption></figure><figure><img src="img/app-qr.jpg" width="585" height="1170" alt="SL Pay qr code screen"><figcaption>QR code</figcaption></figure></div>`;
function welcome(){
 auth(`${AUTH_PIC}<div class="hero"><div class="logo float">${EMBLEM}</div><h1>SL Pay</h1><p style="margin:0">Send, save and pay with your phone.</p></div>
 <div class="col stagger"><button class="btn" data-a="signup">Create account</button><button class="btn alt" data-a="login">I already have an account</button>
 <button class="link" data-site>Back to website</button></div>`);
}
const draft={};
function signup(){
 shell("login",`<h2 class="center">Create your SL Pay account</h2>${stepBar(1)}<form class="col stagger" data-f="name" novalidate>
 ${field("name","Full name",`maxlength="40" value="${esc(draft.name||"")}"`)}
 ${field("phone","Phone number",`inputmode="numeric" maxlength="9" placeholder="e.g. 076000000" value="${esc(draft.phone||"")}"`)}
 ${field("email","Email (for reset codes)",`type="email" value="${esc(draft.email||"")}"`)}
 ${field("alias","Alias (leave empty and we make one)",`maxlength="20" placeholder="@yourname" value="${esc(draft.alias||"")}"`)}
 ${ERR}<button class="btn">Next</button></form>`);
}
function passwordStep(){
 shell("signup",`<h2 class="center">Create a password</h2>${stepBar(2)}<form class="col stagger" data-f="pass" novalidate>
 ${field("pw","Password (at least 6 characters)",`type="password"`)}${field("pw2","Type it again",`type="password"`)}
 ${ERR}<button class="btn">Next</button></form>`);
}
function pinStep(){
 askPin("Create your PIN","4 digits, used to approve payments",async first=>{
  askPin("Confirm your PIN","Type the same 4 digits",async again=>{
   if(again!==first){pinStep();$("#lockmsg").textContent="PINs did not match. Start again";return}
   const r=await server({action:"signup",...draft,pin:again});
   if(r.error){closePin();signup();fail(r.error);return}
   setSession(r.session);for(const k in draft)delete draft[k];
   const s=await rpc("state");closePin();
   if(!s.me){login();return fail(s.error)}
   enter(s.me);confetti($("#app"));
  });
 });
}
const L={en:{h:"Sign in to your account",q:"Don't have an account?",up:"Sign up",phone:"Phone Number",email:"Email",alias:"Alias",go:"Sign in now",pw:"Password",forgot:"Forgot password?"},
 kri:{h:"Sain in to yu akawnt",q:"Yu nɔ gɛt akawnt?",up:"Opin wan",phone:"Fon Nɔmba",email:"Imel",alias:"Alias",go:"Sain in naw",pw:"Paswɔd",forgot:"Yu fɔgɛt yu paswɔd?"}};
let lang="en",way="phone",found=false;
const local=v=>{let d=v.replace(/\D/g,"");if(d.startsWith("232"))d=d.slice(3);return d.length===8?"0"+d:d};
/* split layout shared by sign in, sign up and password reset */
function shell(back,inner,lg=false){
 const still=!!$("#auth .authx")&&!$("#auth").classList.contains("gone");
 auth(`<div class="authx ${still?"still":""}">
 <div class="side"><div class="top"><button type="button" class="back" data-a="${back}" aria-label="Back">←</button><span style="flex:1"></span>${lg?`<select id="lang" aria-label="Language"><option value="en">en</option><option value="kri" ${lang==="kri"?"selected":""}>kri</option></select>`:""}</div>
  <div class="mid">${lg?AUTH_PIC:""}<div class="mark">${EMBLEM}</div>${inner}</div></div>
 <div class="promo" aria-hidden="true"><i class="blob b1"></i><i class="blob b2"></i><div class="pin"><h2><span>Your money.</span><span>Your wallet.</span><span>Your control.</span></h2><p>Add money, send it to friends and cash out to mobile money, all in Leones.</p>
  </div></div></div>`);
 $("#app").classList.add("wide");$("#auth .step").className="step bare";
 }
const identField=()=>{const t=L[lang];return {phone:`<div class="phonebox"><span class="code"><i class="flag3"></i>+232</span><input id="ident" inputmode="tel" maxlength="16" placeholder="076 000 000" aria-label="${t.phone}" autocomplete="off" value="${esc(db.last)}"></div>`,
 email:`<input id="ident" type="email" placeholder="name@example.com" aria-label="${t.email}" autocomplete="off">`,
 alias:`<input id="ident" maxlength="20" placeholder="@yourname" aria-label="${t.alias}" autocomplete="off">`}[way]};
const WAYS=["phone","email","alias"];
const identValue=()=>{const v=$("#ident").value.trim().toLowerCase();return way==="phone"?local(v):v};
const resetFound=()=>{found=false;const w=$("#pwwrap");w.classList.remove("open");w.inert=true;$("#auth .err").textContent=""};
function setWay(w){
 const dir=WAYS.indexOf(w)<WAYS.indexOf(way)?"fromleft":"fromright";way=w;
 document.querySelectorAll("#auth .seg3 button").forEach(b=>b.classList.toggle("on",b.dataset.w===w));
 $("#auth .seg3 i").style.transform=`translateX(${WAYS.indexOf(w)*100}%)`;
 const slot=$("#slot");slot.innerHTML=`<div class="view ${dir}">${identField()}</div>`;resetFound();$("#ident").oninput=resetFound;
}
function login(){
 found=false;const t=L[lang];
 shell("welcome",`<h2 class="center">${t.h}</h2><p class="center sub">${t.q} <button type="button" class="link" data-a="signup">${t.up}</button></p>
  <div class="seg3"><i style="transform:translateX(${WAYS.indexOf(way)*100}%)"></i>${WAYS.map(w=>`<button type="button" class="${w===way?"on":""}" data-a="way" data-w="${w}">${t[w]}</button>`).join("")}</div>
  <form class="col" data-f="login" novalidate><div id="slot">${identField()}</div>
  <div id="pwwrap" inert><div>${field("pw",t.pw,`type="password"`)}<button type="button" class="link" data-a="forgot">${t.forgot}</button></div></div>
  ${ERR}<button class="btn go">${t.go}</button></form>
  <div class="foot"><button type="button" class="link" data-a="signup">Create account</button><button type="button" class="link" data-site>Back to website</button></div>`,true);
 $("#lang").onchange=e=>{lang=e.target.value;login()};
 $("#ident").oninput=resetFound;
}
let busy=false;
function welcomeBack(m){
 const d=document.createElement("div");d.className="layer wipe";d.setAttribute("role","status");
 d.innerHTML=`<svg class="tick" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><path d="M30 52l14 14 27-30"/></svg><h2>Welcome, ${esc(m.name.split(" ")[0])}</h2>`;
 $("#app").append(d);
 setTimeout(()=>{enter(m);d.classList.add("out");setTimeout(()=>{d.remove();busy=false},300)},500);
}
function forgot(){
 shell("login",`<h2 class="center">Reset password</h2><form class="col stagger" data-f="forgot" novalidate>
 ${field("who","Phone number, email or alias",`value="${esc(db.last)}"`)}
 <small>We can email a code to the address on your account, or send it on WhatsApp to your phone number.</small>${ERR}<button class="btn" name="via" value="email">Email me a code</button><button class="btn alt" name="via" value="whatsapp">Send code on WhatsApp</button></form>`);
}
let resetFor="";
function forgotCode(via="email"){
 const wa=via==="whatsapp";
 shell("forgot",`<h2 class="center">Check your ${wa?"WhatsApp":"email"}</h2><form class="col stagger" data-f="reset" novalidate>
 <small>${wa?"If that account exists, a code is on its way to its WhatsApp number. It can take a minute.":"If that account exists, a code is on its way. Look in spam too."}</small>
 ${codeField}${field("pw","New password",`type="password"`)}${ERR}<button class="btn">Change password</button></form>`);
}
function enter(m){
 $("#app").classList.remove("wide");apply(m);db.last=m.phone;save();tab=0;hide=false;
 $("#auth").classList.add("gone");$("#auth").inert=true;
 back();render();countTo(0);
 const n=me.notes.find(n=>!n.read);if(n)setTimeout(()=>toast(n.msg),700);
 checkDeposits();pushSync();
 openPendingPay();openPendingEx();
}
function logout(){pushDrop();const t=session?.access_token;if(t)post("/auth/v1/logout?scope=local",{},t);setSession(null);me=null;closeSheet();back();login()}
const forms={
 name(){const name=$("#name").value.trim(),phone=$("#phone").value.trim(),email=$("#email").value.trim().toLowerCase(),alias=$("#alias").value.trim().toLowerCase().replace(/^@/,"");
  if(name.length<3)return fail("Enter your full name.");
  if(!isPhone(phone))return fail("Enter a 9-digit number starting with 0.");
  if(!isMail(email))return fail("Enter your email. Reset codes are sent there.");
  if(alias&&!/^[a-z0-9_]{3,19}$/.test(alias))return fail("Alias: 3 to 19 letters, numbers or _.");
  Object.assign(draft,{name,phone,email,alias});passwordStep()},
 pass(){const a=$("#pw").value;
  if(a.length<6)return fail("Use at least 6 characters.");
  if(a!==$("#pw2").value)return fail("The passwords do not match.");
  draft.password=a;pinStep()},
 async login(){
  if(busy)return;
  const ident=identValue();if(!ident)return fail("Enter your details first.");
  if(!found){found=true;$("#auth .err").textContent="";const w=$("#pwwrap");w.inert=false;w.classList.add("open");$("#pw").focus({preventScroll:true});return}
  const password=$("#pw").value;if(!password)return fail("Enter your password.");
  const btn=$("#auth .go");busy=true;btn.classList.add("loading");
  const stop=msg=>{busy=false;btn.classList.remove("loading");if(msg&&btn.isConnected)fail(msg)};
  const r=await server({action:"signin",ident,password});
  if(r.error)return stop(r.error);
  if(!btn.isConnected)return stop();
  setSession(r.session);const s=await rpc("state");
  if(!s.me)return stop(s.error);
  btn.classList.remove("loading");welcomeBack(s.me)},
 forgot(form,btn){return working(form,async()=>{
  const via=btn&&btn.value==="whatsapp"?"whatsapp":"email";
  const v=$("#who").value.trim().toLowerCase();if(!v)return fail("Enter your phone number, email or alias.");
  resetFor=/^[\d\s+]+$/.test(v)?local(v):v;
  const r=await server({action:"forgot_send",ident:resetFor,via});
  if(r.error)return fail(r.error);
  if(via==="whatsapp"&&r.via!=="whatsapp")return fail("WhatsApp codes are not ready yet. Use email instead.");
  forgotCode(via)})},
 reset(form){return working(form,async()=>{
  const code=$("#code").value.trim(),password=$("#pw").value;
  if(!/^\d{6}$/.test(code))return fail("Enter the 6-digit code.");
  if(password.length<6)return fail("Use at least 6 characters.");
  const r=await server({action:"forgot_reset",ident:resetFor,code,password});
  if(r.error)return fail(r.error);login();toast("Password changed. Sign in now.")})}
};
$("#auth").addEventListener("submit",e=>{e.preventDefault();forms[e.target.dataset.f](e.target,e.submitter)});
$("#auth").addEventListener("click",e=>{
 const b=e.target.closest("[data-a]");if(!b)return;const a=b.dataset.a;
 if(a==="way")return setWay(b.dataset.w);
 ({welcome,signup,login,forgot})[a]();
});

/* ---------- admin (only for accounts marked as admin in the database) ---------- */
async function adminPage(args){
 if(!args)page("Admin dashboard",`<small>Loading…</small>`);
 const r=await act(args?"admin_freeze":"admin_state",args);
 if(!me)return;if(r.error)return toast(r.error);
 const a=r.admin,top=Math.max(1,...a.days.map(d=>d.n)),week=a.days.reduce((t,d)=>t+d.n,0);
 const initials=n=>esc(n.trim().split(/\s+/).map(w=>w[0]).join("").slice(0,2).toUpperCase());
 const todo=(k,label,data,id)=>`<button type="button" class="act todo" ${data}><span class="ic">${icon(I[k])}</span><span>${label}</span><small id="${id}">Checking…</small></button>`;
 const mini=(l,v)=>`<div><small>${l}</small><b>${v}</b></div>`;
 const p=page("Admin dashboard",`<div class="balance adm"><small>Money in wallets</small><div class="amt">${le(a.wallets)}</div>
  <div class="minis">${mini("Users",a.users)}${mini("Transactions",a.transactions)}${mini("In savings",le(a.savings))}</div></div>
 <div class="two">${todo("cash","Loan requests","data-adminloans","nloan")}${todo("shield","ID checks","data-adminkyc","nkyc")}</div>
 <div class="two">${todo("ticket","Events and tickets","data-admintickets","ntkt")}</div>
 <div class="card"><div class="top"><b style="flex:1">Last 7 days</b><small>${week} transaction${week===1?"":"s"}</small></div><div class="chart">${a.days.map(d=>`<div><small>${d.n}</small><i style="height:${d.n/top*70}%"></i><small>${new Date(d.d).toLocaleDateString("en-GB",{weekday:"short"})}</small></div>`).join("")}</div></div>
 <div class="two">${todo("cash","Giveaway: NLe 1 to every user","data-admingift","ngift")}</div>
 <h3>Users</h3><input id="usearch" type="search" placeholder="Search by name or number" aria-label="Search users" autocomplete="off">
 <div class="list">${a.people.map(u=>`<button type="button" class="row" data-user="${u.phone}" data-find="${esc((u.name+" "+u.phone).toLowerCase())}"><span class="avatar">${initials(u.name)}</span><span class="grow"><b>${esc(u.name)}</b><small>${u.phone}</small></span><span class="end"><span class="money">${le(u.balance)}</span>${u.frozen?`<small class="tag">Frozen</small>`:""}</span></button>`).join("")}<small id="nouser" hidden>No user matches.</small></div>
 <h3>Messages</h3>${a.messages.length?`<div class="list">${a.messages.map(m=>`<div class="row"><span class="grow"><b>${esc(m.name)}</b><small>${esc(m.contact)}</small><span class="msg">${esc(m.message)}</span></span></div>`).join("")}</div>`:"<small>No messages yet.</small>"}`);
 p.oninput=e=>{if(e.target.id!=="usearch")return;const q=e.target.value.trim().toLowerCase();let shown=0;
  p.querySelectorAll("[data-user]").forEach(row=>{row.hidden=!row.dataset.find.includes(q);shown+=!row.hidden});$("#nouser").hidden=shown>0};
 p.onclick=e=>{if(e.target.closest("[data-back]"))return back();
  if(e.target.closest("[data-adminloans]"))return adminLoansPage();
  if(e.target.closest("[data-adminkyc]"))return adminKycPage();
  if(e.target.closest("[data-admintickets]"))return adminTicketsPage();
  if(e.target.closest("[data-admingift]"))return giveawaySheet();
  const row=e.target.closest("[data-user]");if(!row)return;
  const u=a.people.find(u=>u.phone===row.dataset.user);
  sheet(`<h2>${esc(u.name)}</h2><small>${u.phone}${u.frozen?" · Frozen":""}</small>${kv("Balance",le(u.balance))}
   <button type="button" class="btn" style="margin-top:16px" id="ufreeze">${u.frozen?"Unfreeze account":"Freeze account"}</button><button type="button" class="btn alt" style="margin-top:10px" id="uagent">Make agent</button><button type="button" class="btn alt" style="margin-top:10px" id="close">Close</button>`);
  $("#close").onclick=closeSheet;
  $("#uagent").onclick=()=>makeAgentSheet(u.phone);
  $("#ufreeze").onclick=()=>{closeSheet();adminPage({to:u.phone})};
 };
 loanRpc("slp_giveaway").then(x=>{const el=$("#ngift");if(el)el.textContent=x.error?"Tap to open":x.paid?"Paid to "+x.users+" users":"Not paid yet"});
 /* how many are waiting, filled in once the page is up */
 tkRpc("slp_event_mine").then(x=>{const el=$("#ntkt");if(el)el.textContent=x.events?x.events.filter(v=>v.status==="open").length+" on sale":"Tap to open"});
 [["slp_loan_admin_list","nloan"],["slp_kyc_admin_list","nkyc"]].forEach(async([fn,id])=>{
  const x=await loanRpc(fn),el=$("#"+id);if(!el)return;
  const n=x.pending?.length;el.textContent=n===undefined?"Tap to open":n?n+" waiting":"Nothing waiting";el.classList.toggle("hot",n>0);
 });
}

/* admin only: pay the giveaway once. The server checks the admin, the PIN and that it was not paid before. */
async function giveawaySheet(){
 const x=await loanRpc("slp_giveaway");
 if(!me)return;if(loanDead(x))return;if(x.error)return toast(x.error);
 sheet(`<h2>SL Pay giveaway</h2>${x.paid?`<small>Already paid to ${x.users} users. It cannot be paid again.</small>`
  :`${kv("Each user gets",le(x.amount))}${kv("Users",x.users)}${kv("Total",le(x.amount*x.users))}<small>Frozen accounts are skipped. This can be paid only once and cannot be undone.</small><button type="button" class="btn" style="margin-top:16px" id="giftgo">Pay all users</button>`}
  <button type="button" class="btn alt" style="margin-top:10px" id="close">Close</button>`);
 $("#close").onclick=closeSheet;
 if(!x.paid)$("#giftgo").onclick=()=>{closeSheet();askPin("Enter your PIN","Pay "+le(x.amount)+" to "+x.users+" users",async pin=>{
  const r=await loanRpc("slp_giveaway",{p_pin:pin});
  if(r.signout){expire(r.error);return}
  if(r.error)return r.error;
  closePin();toast("Giveaway paid to "+r.users+" users");await act("state");render(false);adminPage();
 })};
}

/* ---------- agents: every agent has an agent code ---------- */
const agentQr=code=>"SLPAYAGENT:"+code;
async function agentPage(){
 page("Agent",`<small>Loading…</small>`);
 const r=await server({action:"agent_info"},true);
 if(r.signout)return expire();
 if(r.error)return toast(r.error);
 if(!me)return;
 const a=r.agent;
 if(!a){
  const p=page("Agent",`<div class="card"><b>You are not an agent</b><p>An agent helps people put cash into SL Pay and take cash out. Every agent has their own agent code. To become an agent, ask the SL Pay team. When you are approved, your code shows here.</p></div>`);
  p.onclick=e=>{if(e.target.closest("[data-back]"))back()};
  return;
 }
 const off=a.status!=="active";
 const p=page("Agent",`<div class="card" style="text-align:center"><small>Your agent code</small><div class="amt" style="letter-spacing:.06em">${esc(a.agent_code)}</div><small>${esc(a.shop)} · ${off?"Suspended":"Active"}</small></div>
  ${off?`<div class="card"><b>Your agent account is suspended</b><small>Customers cannot use your code until the SL Pay team turns it on again.</small></div>`:""}
  <div class="qr" style="width:200px;margin:0 auto">${qrSvg(agentQr(a.agent_code))}</div>
  <small style="text-align:center;display:block">Customers ask for cash in or cash out with this code. You see their request below.</small>
  <small style="text-align:center;display:block">Agent wallet: ${le(me.bal)}. Cash in pays customers from this wallet.</small>
  ${a.commission_total!=null?`<small style="text-align:center;display:block">Commission earned: ${le(a.commission_today)} in the last 24 hours, ${le(a.commission_total)} in total.</small>`:""}
  ${off?"":`<h3>Waiting requests</h3><div id="areq" class="col"><small>Loading…</small></div>`}
  <button type="button" class="btn" data-copycode>Copy agent code</button>
  <button type="button" class="btn alt" data-shareagent>Share or save as image</button>`);
 p.onclick=e=>{
  if(e.target.closest("[data-back]"))return back();
  if(e.target.closest("[data-copycode]"))return copyText(a.agent_code);
  const cf=e.target.closest("[data-aconf]");
  if(cf){const q=agentReqs.find(x=>x.id===cf.dataset.aconf);if(q)agentConfirm(q,()=>loadAgentReqs(p))}
  if(e.target.closest("[data-shareagent]"))shareCard({head:a.shop,sub:me.name,lines:["Agent code "+a.agent_code],qr:agentQr(a.agent_code),foot:"SL Pay agent"},"SL-Pay-agent-"+a.agent_code+".png","SL Pay agent "+a.agent_code)};
 p.dataset.name="agentpage";
 if(!off){loadAgentReqs(p);const t=setInterval(()=>{if(!p.isConnected||p.dataset.name!=="agentpage"||p.classList.contains("off"))return clearInterval(t);if(!onPin)loadAgentReqs(p)},6000)}
}
let agentReqs=[];
async function loadAgentReqs(p){
 const r=await server({action:"agent_pending"},true);
 if(r.signout)return expire();
 const box=$("#areq");if(!box||r.error||!p.isConnected)return;
 agentReqs=r.incoming||[];
 box.innerHTML=agentReqs.map(q=>`<div class="card"><div class="top"><span style="flex:1;min-width:0"><b>${q.kind==="out"?"Cash out":"Cash in"} · ${le(q.amount)}</b><br><small>${esc(q.name)} · ${esc(q.phone)}</small></span></div>
  <small>${q.kind==="out"?"Give the customer "+le(q.amount)+" in cash, then confirm. The money is already held and goes to your wallet.":"Take "+le(q.amount)+" in cash from the customer, then confirm. The money comes out of your wallet."}</small>
  <button type="button" class="btn" data-aconf="${q.id}">${q.kind==="out"?"I gave the cash, confirm":"I got the cash, confirm"}</button></div>`).join("")||"<small>No requests waiting.</small>";
}
function agentConfirm(q,done){
 askPay("Enter your PIN",(q.kind==="out"?"Confirm cash out ":"Confirm cash in ")+le(q.amount)+" for "+q.name,async pin=>{
  const r=await server({action:"agent_confirm",id:q.id,pin},true);
  if(r.signout){closePin();expire();return}
  if(r.error)return r.error;
  await act("state");closePin();toast("Done. "+(q.kind==="out"?"Cash out":"Cash in")+" "+le(q.amount)+(r.commission>0?". You earned "+le(r.commission)+" commission.":""));done()},true);
}
/* customer: cash out or cash in through an agent code */
function agentCashPage(kind="out"){
 let agent=null,seq=0;
 const p=page("Cash with an agent",`<form class="col" novalidate>
  <div class="pills"><button type="button" class="pill ${kind==="out"?"on":""}" data-ak="out">Cash out</button><button type="button" class="pill ${kind==="in"?"on":""}" data-ak="in">Cash in</button></div>
  <small>${kind==="out"?"Take cash from an agent. Your money is held until the agent confirms, then it goes to the agent. If nothing happens in 15 minutes it comes back.":"Give cash to an agent. When the agent confirms, the money is added to your wallet."}</small>
  <div>${field("acode","Agent code",`maxlength="8" autocapitalize="characters" placeholder="e.g. AG482910"`)}<small id="ainfo" aria-live="polite"></small></div>
  ${field("amt","Amount (NLe)",`class="big" inputmode="decimal" placeholder="0.00"`)}
  <div><small>Available: ${le(me.bal)}</small>${ERR}</div><button class="btn" id="anext" disabled>Continue</button></form>`);
 p.onclick=e=>{if(e.target.closest("[data-back]"))return back();const b=e.target.closest("[data-ak]");if(b)agentCashPage(b.dataset.ak)};
 p.oninput=async e=>{if(e.target.id!=="acode")return;
  e.target.value=e.target.value.toUpperCase();agent=null;$("#anext").disabled=true;
  const code=e.target.value.trim();if(!/^AG\d{6}$/.test(code)){$("#ainfo").textContent="";return}
  const n=++seq,r=await server({action:"agent_lookup",code},true);
  if(n!==seq||!$("#ainfo"))return;if(r.signout)return expire();
  if(r.error){$("#ainfo").innerHTML=`<span class="bad">${esc(r.error)}</span>`;return}
  agent=r;$("#ainfo").textContent=r.shop+" · "+r.name;$("#anext").disabled=false};
 p.onsubmit=e=>{e.preventDefault();
  const amt=cents($("#amt").value);
  if(!agent)return fail("Enter a valid agent code.");
  if(me.frozen)return fail("Your account is frozen.");
  if(amt<100)return fail("Enter an amount of at least NLe 1.");
  if(amt>(tier()===2?5000000:500000))return fail(tier()===2?"The limit is NLe 50,000 at a time.":"Tier 1 limit is NLe 5,000. Verify your identity in Settings.");
  if(kind==="out"&&amt>me.bal)return fail("Not enough balance.");
  document.activeElement.blur();
  sheet(`<h2>Confirm</h2>${kv("Details",(kind==="out"?"Cash out with ":"Cash in with ")+agent.shop)}${kv("Agent",agent.name)}${kv("Agent code",agent.agent_code)}${kv("Amount",le(amt))}${kv("Fee",le(0))}
   <small>${kind==="out"?"The agent gives you cash after confirming. Only pay an agent you can see.":"Hand the cash to the agent only after you send this request."}</small>
   <button class="btn" id="ok" style="margin-top:16px">Confirm with PIN</button><button class="btn alt" style="margin-top:10px" id="cancel">Cancel</button>`);
  $("#cancel").onclick=closeSheet;
  $("#ok").onclick=()=>askPay("Enter your PIN","Approve "+le(amt),async pin=>{
   const old=me.bal,r=await server({action:"agent_request",code:agent.agent_code,kind,amount:amt,pin},true);
   if(r.signout){closePin();expire();return}
   if(r.error)return r.error;
   await act("state");closePin();closeSheet();agentWaitPage(r,old)},true);
 };
}
function agentWaitPage(req,old){
 const out=req.kind==="out",title=(out?"Cash out, agent ":"Cash in, agent ")+req.agent_code;
 const p=page("Waiting for the agent",`<div class="card">${kv("Agent",req.shop)}${kv("Agent code",req.agent_code)}${kv("Type",out?"Cash out":"Cash in")}${kv("Amount",le(req.amount))}</div>
  <small>${out?"Show this screen to the agent. When the agent confirms, they give you the cash.":"Give the cash to the agent. They confirm when they have it."}</small>
  <div class="waiting" role="status"><div class="spinner"></div><span id="wstate">Waiting for the agent to confirm…</span></div>
  <button type="button" class="btn alt" id="acancel">Cancel request</button>`);
 const mine=p.dataset.name="await-"+req.id,open=()=>me&&p.dataset.name===mine&&!p.classList.contains("off");
 p.onclick=e=>{if(e.target.closest("[data-back]")){p.dataset.name="";back()}};
 $("#acancel").onclick=async()=>{const b=$("#acancel");b.disabled=true;
  const r=await server({action:"agent_cancel",id:req.id},true);
  if(r.signout)return expire();
  if(r.error){b.disabled=false;return toast(r.error)}
  p.dataset.name="";await act("state");back();if(me)render(false);toast(out?"Cancelled. Your money is back.":"Cancelled.")};
 const poll=async()=>{
  if(!open())return;
  const r=await server({action:"agent_pending"},true);
  if(!open())return;if(r.signout)return expire();
  const q=(r.mine||[]).find(x=>x.id===req.id);
  if(q&&q.status==="done"){p.dataset.name="";await act("state");return complete(title,req.amount,old)}
  if(!q||q.status==="cancelled"||q.status==="expired"){p.dataset.name="";await act("state");$("#wstate").textContent=out?"This request ended. Your money is back in your wallet.":"This request ended.";const sp=p.querySelector(".waiting .spinner");if(sp)sp.remove();$("#acancel").remove();if(me)render(false);return}
  setTimeout(poll,4000)};
 setTimeout(poll,3000);
}
/* admin only: make a user an agent. The server checks the admin again. */
function makeAgentSheet(phone){
 sheet(`<h2>Make agent</h2><small>${esc(phone)}</small><form class="col" novalidate>${field("ashop","Shop name",`maxlength="60" placeholder="e.g. Aminata Shop"`)}${ERR}<button class="btn">Make agent</button></form><button class="btn alt" style="margin-top:10px" id="close">Cancel</button>`);
 $("#close").onclick=closeSheet;
 $("#sheet form").onsubmit=async e=>{e.preventDefault();
  const shop=$("#ashop").value.trim();if(shop.length<2)return fail("Enter the shop name.");
  const b=e.target.querySelector(".btn");b.disabled=true;
  const r=await server({action:"agent_make",phone,shop},true);
  if(r.signout)return expire(r.error);
  if(r.error){b.disabled=false;return fail(r.error)}
  closeSheet();toast("Agent code "+r.agent_code)};
}

/* ---------- home tabs ---------- */
const outLabel={send:"Transfers",cash:"Cash out",air:"Airtime",data:"Data",bill:"Bills",shop:"Shopping",save:"Savings",osusu:"Osusu"};
const rows=list=>list.length?`<div class="list">${list.map(t=>`<button class="row" data-tx="${esc(t.id)}">${providerOf(t)?`<span class="ic round logoic"><img src="${LOGOS[providerOf(t)]}" alt=""></span>`:`<span class="ic round k-${t.kind}">${icon(isIn(t)?I.in:I[t.kind]||I.save)}</span>`}<span class="grow"><b>${esc(t.title)}</b><small>${when(t.at)}</small></span><span class="end"><span class="money ${isIn(t)?"in":""}">${isIn(t)?"+":"−"}${le(t.amt+t.fee)}</span><span class="ok">Successful</span></span></button>`).join("")}</div>`:`<p><small>Nothing here yet. Your payments will show up here.</small></p>`;
const totals=()=>me.tx.reduce((a,t)=>{if(t.title.startsWith("From savings"))return a;if(isIn(t))a.in+=t.amt;else if(t.kind!=="save")a.out+=t.amt+t.fee;a.fee+=t.fee;return a},{in:0,out:0,fee:0});
const saved=()=>me.goals.reduce((a,g)=>a+g.saved,0);
const avatar=()=>me.photo?`<img class="avatar" src="${me.photo}" alt="">`:`<span class="avatar">${esc(me.name.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase())}</span>`;
const header=()=>{const unread=me.notes.filter(n=>!n.read).length;return `<div class="top"><button data-tab="4" aria-label="Settings">${avatar()}</button><div style="flex:1;min-width:0"><b class="brandline">${EMBLEM}SL Pay</b></div>
 <button class="back bell" data-help aria-label="Help">${icon(I.help)}</button><button class="back bell ${unread?"ringing":""}" data-notes aria-label="Notifications, ${unread} new">${icon(I.bell)}${unread?`<b>${unread}</b>`:""}</button></div>`};
const tileSoon=d=>/data-go="(air|data)"|data-bill=/.test(d);
const tile=([k,label,data],cls="svct")=>`<button class="${cls}${tileSoon(data)?" soon":""}" ${data}><span class="bub ${LOGOS[label]?"logoic":""}">${LOGOS[label]?`<img src="${LOGOS[label]}" alt="">`:icon(I[k])}</span><span>${label}</span>${tileSoon(data)?"<em class=\"soonlbl\">Soon</em>":""}</button>`;
const QUICK=[["air","Airtime",'data-go="air"'],["data","Data",'data-go="data"'],["bill","EDSA",'data-bill="EDSA"'],["group","Osusu",'data-osusu'],["ticket","Ticketing",'data-tickets'],["school","Education",'data-schoolpay'],["tv","DSTV",'data-bill="DSTV"'],["grid","See all",'data-tab="1"']];
function homeView(){
 const t=totals();
 return `${header()}
 <div class="deck" id="deck">
  <div class="balance slide"><small>Main wallet</small><div class="amt" id="bal">${hide?"NLe ••••••":le(me.bal)}</div><button class="eye" data-hide>${icon(I.eye)}${hide?"Show balance":"Hide balance"}</button>
   <div class="slidefoot"><button class="chip" data-go="add">+ Add money</button><button class="chip" data-go="cash">Withdraw</button><button class="chip ghost" data-details>Details</button></div></div>
  <div class="balance slide s2"><small>Savings</small><div class="amt">${hide?"NLe ••••••":le(saved())}</div><span>${me.goals.length} goal${me.goals.length===1?"":"s"}</span><div class="slidefoot"><button class="chip" data-savings>Open savings</button></div></div>
 </div>
 <div class="pager" id="pager" aria-hidden="true"><i class="on"></i><i></i></div>
 <div class="quickrow">${[["send","Send",'data-go="send"'],["in","Request",'data-request'],["qr","Pay",'data-scan'],["more","More",'data-tab="1"']].map(x=>tile(x,"pillbtn")).join("")}</div>
 ${me.frozen?`<div class="err">Your account is frozen. Payments are paused.</div>`:""}
 ${apkOld()?`<button type="button" class="btn" data-update style="flex:none">Update app</button>`:""}
 ${Date.now()<Date.UTC(2027,0,16)?`<button type="button" data-poster aria-label="Open the New Year 2027 poster" style="display:block;flex:none;width:100%;padding:0;border:0;border-radius:18px;overflow:hidden;background:#050f3a;cursor:pointer"><img src="img/newyear-2027.jpg" width="1080" height="1080" alt="Happy New Year 2027 from all of us at SL Pay" style="display:block;width:100%;height:auto"></button>`:""}
 ${me.requests.map(r=>`<div class="card req"><div><b>${esc(r.name)}</b> asks for <b>${le(r.amt)}</b>${r.note?`<br><small>${esc(r.note)}</small>`:""}</div><div class="pills"><button class="pill on" data-pay-req="${r.id}">Pay</button><button class="pill" data-no-req="${r.id}">Decline</button></div></div>`).join("")}
 <div class="sec"><h3>See what you can do</h3></div>
 <div class="authshots"><button type="button" data-details><img src="img/app-wallet.jpg" width="585" height="1170" alt="">Wallet</button><button type="button" data-go="send"><img src="img/app-send.jpg" width="585" height="1170" alt="">Send money</button><button type="button" data-qr><img src="img/app-qr.jpg" width="585" height="1170" alt="">QR code</button></div>
 <div class="svcbox">${QUICK.map(x=>tile(x)).join("")}</div>
 <div class="sec"><h3>Insight</h3><button class="link" data-tab="3">View all ›</button></div>
 <div class="insight"><div><span class="ic round">${icon(I.down)}</span><span><small>Income</small><b>+${le(t.in)}</b></span></div><div><span class="ic round violet">${icon(I.up)}</span><span><small>Spending</small><b>−${le(t.out)}</b></span></div></div>
 <div class="wave"><div><b>${le(saved())}</b><small>Saved</small></div><div><b>${le(t.out)}</b><small>Spent</small></div><div><b>${le(t.fee)}</b><small>Fees</small></div></div>
 <div class="sec"><h3>Transactions</h3><button class="link" data-history>View all ›</button></div>${rows(me.tx.slice(0,5))}`;
}
function servicesView(){
 const big=([k,l,data])=>`<button class="bigtile" ${data}><span class="bub">${icon(I[k])}</span><span>${l}</span></button>`;
 return `${header()}<h2>Financial services</h2>
 <div class="two">${big(["wallet","Wallet details",'data-details'])}${big(["save","Savings goals",'data-savings'])}${big(["group","Osusu groups",'data-osusu'])}</div>
 <div class="four">${[["send","Send money",'data-go="send"'],["in","Request money",'data-request'],["qr","My QR code",'data-qr'],["scan","Scan to pay",'data-scan']].map(x=>tile(x)).join("")}</div>
 <div class="two">${big(["cash","Cash with an agent",'data-agentcash'])}${big(["wallet","Loans",'data-loans'])}${big(["swap","Currency converter",'data-fx'])}</div>
 <div class="two">${big(["send","Pay merchant",'data-go="shop"'])}${big(["cash","Withdraw",'data-go="cash"'])}${big(["add","Add money",'data-go="add"'])}</div>
 <h3>Bill payments</h3>
 <div class="four">${[["air","Top up",'data-go="air"'],["data","Data",'data-go="data"'],["bill","EDSA",'data-bill="EDSA"'],["gov","GovPay",'data-bill="GovPay"'],["water","Water",'data-bill="Water"'],["tv","DSTV",'data-bill="DSTV"'],["school","School fees",'data-schoolpay'],["ticket","Tickets",'data-tickets']].map(x=>tile(x)).join("")}</div>
 <h3>More</h3>
 <div class="four">${[["send","Pay links",'data-plinks'],["group","Fundraising",'data-funds'],["save","Rewards",'data-rewards']].map(x=>tile(x)).join("")}</div>`;
}
function analyticsView(){
 const by={};me.tx.forEach(t=>{if(!isIn(t))by[t.kind]=(by[t.kind]||0)+t.amt+t.fee});
 const list=Object.entries(by).sort((a,b)=>b[1]-a[1]),sum=list.reduce((a,x)=>a+x[1],0),colors=["#00a362","#2457e6","#f39b22","#8a4fe0","#e0457a","#1aa7b8","#7a9a1a"];
 let at=0;const arcs=list.map(([k,v],i)=>{const len=v/sum*100,a=`<circle r="15.9155" cx="21" cy="21" stroke="${colors[i%7]}" stroke-dasharray="${len} ${100-len}" stroke-dashoffset="${25-at}" style="animation-delay:${i*.12}s"/>`;at+=len;return a}).join("");
 const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return {l:d.toLocaleDateString("en-GB",{weekday:"short"}),v:me.tx.filter(t=>!isIn(t)&&new Date(t.at).toDateString()===d.toDateString()).reduce((a,t)=>a+t.amt+t.fee,0)}});
 const top=Math.max(1,...days.map(d=>d.v)),t=totals();
 return `${header()}<h2>Analytics</h2>
 <div class="card"><div class="donut"><svg viewBox="0 0 42 42" aria-hidden="true"><circle r="15.9155" cx="21" cy="21" class="track"/>${arcs}</svg><div><small>Money out</small><b>${le(sum)}</b></div></div>
 ${list.map(([k,v],i)=>`<div class="kv"><span><i class="dot" style="background:${colors[i%7]}"></i>${outLabel[k]||k}</span><span>${le(v)} (${Math.round(v/sum*100)}%)</span></div>`).join("")||"<small style='text-align:center'>Make a payment to see your spending here.</small>"}</div>
 <div class="card"><b>Last 7 days</b><div class="chart">${days.map((d,i)=>`<div title="${d.l}: ${le(d.v)}"><small>${d.v?Math.round(d.v/100):""}</small><i style="height:${d.v/top*70}%;animation-delay:${i*.07}s"></i><small>${d.l}</small></div>`).join("")}</div><small>Amounts in NLe</small></div>
 <div class="stats"><div class="card"><small>Income</small><b class="money in">${le(t.in)}</b></div><div class="card"><small>Fees paid</small><b class="money">${le(t.fee)}</b></div></div>`;
}
const setRow=(k,label,data,extra="›")=>`<button class="row" ${data}><span class="ic">${icon(I[k])}</span><span class="grow"><b>${label}</b></span><span class="extra">${extra}</span></button>`;
function settingsView(){
 const dark=document.documentElement.dataset.theme==="dark"||(!document.documentElement.dataset.theme&&matchMedia("(prefers-color-scheme: dark)").matches);
 return `${header()}<h2>Settings</h2>
 <div class="card" style="flex-direction:row;align-items:center"><label for="photo" class="photo">${avatar()}<small>Change</small></label><input type="file" id="photo" accept="image/*" hidden><span style="min-width:0"><b>${esc(me.name)}</b><br><small>+232 ${me.phone.slice(1)}${me.alias?" · @"+esc(me.alias):""}</small></span></div>
 <small class="grp">Account</small><div class="list">${setRow("user","Account tier","data-tier",`<span class="ok">Tier ${tier()}</span>`)}${setRow("shield","Verify identity (KYC)","data-kyc",`<span class="${me.kyc==="approved"?"ok":""}">${KYC_LABEL[me.kyc||"none"]}</span>`)}${setRow("user","Invite friends","data-invitefriends")}${setRow("lock","Update PIN code",'data-change="pin"')}${PK_OK?setRow("lock","Fingerprint or Face ID","data-bio",`<span class="${bioId()?"ok":""}">${bioId()?"On":"Off"}</span>`):""}${setRow("lock","Forgot PIN","data-forgotpin")}${setRow("lock","Change password",'data-change="pass"')}${setRow("moon","Dark mode",`data-dark role="switch" aria-checked="${dark}"`,`<span class="switch ${dark?"on":""}"></span>`)}</div>
 <small class="grp">General</small><div class="list">${setRow("bell","Phone notifications","data-push")}${setRow("user","Agent","data-agentpage")}${setRow("school","School payments","data-school")}${me.admin?setRow("shield","Admin dashboard","data-admin"):""}${setRow("help","Help assistant","data-help")}${setRow("info","Terms and conditions",'data-legal="terms"')}${setRow("shield","Privacy policy",'data-legal="privacy"')}${setRow("down","Update app","data-update")}${setRow("home","Visit website","data-site")}${setRow("trash","Delete account","data-delete")}</div>
 <div class="list">${setRow("out","Log out","data-logout")}</div>`;
}
/* ---------- update app ---------- */
const APK_VERSION=7; // raise together with versionCode in android/app/build.gradle
const APK_URL="https://github.com/baklash14-creator/Sl-pay/releases/download/sl-pay-android-beta/SL-Pay.apk";
const apkOld=()=>!!window.SLPayAndroid&&(!SLPayAndroid.appVersion||SLPayAndroid.appVersion()<APK_VERSION);
async function updateApp(){
 if(apkOld()){sheet(`<h2>Update app</h2><p>1. Tap Download update.<br>2. Uninstall the old SL Pay app.<br>3. Open the downloaded file to install, then log in again.</p><a class="btn" href="${APK_URL}" style="display:block;text-align:center;text-decoration:none">Download update</a><button class="btn alt" style="margin-top:10px" id="close">Not now</button>`);$("#close").onclick=closeSheet;return}
 if(!navigator.onLine)return toast("Connect to the internet to update.");
 toast("Updating…");
 try{if(window.caches)await Promise.all((await caches.keys()).map(k=>caches.delete(k)));
  await (await navigator.serviceWorker?.getRegistration())?.update()}catch(e){}
 location.reload();
}
const VIEWS=[homeView,servicesView,null,analyticsView,settingsView];
let shownTab=0;
function render(animate=true){
 const y=$("#home").scrollTop,dir=tab<shownTab?"fromleft":"fromright";shownTab=tab;
 $("#home").innerHTML=`<div class="pad col view ${animate?"stagger "+dir:""}" style="padding-bottom:110px">${VIEWS[tab]()}</div>`;
 $("#home").scrollTop=animate?0:y;
 document.querySelectorAll("#nav button[data-tab]").forEach(b=>b.classList.toggle("on",+b.dataset.tab===tab));
 $("#nav i").style.transform=`translateX(${tab*100}%)`;
 const deck=$("#deck");
 if(deck)deck.onscroll=()=>{const w=deck.firstElementChild.offsetWidth+12,p=deck.scrollLeft/w;
  [...deck.children].forEach((c,i)=>c.style.transform=`scale(${1-Math.min(1,Math.abs(i-p))*.08})`);
  [...$("#pager").children].forEach((d,i)=>d.classList.toggle("on",i===Math.round(p)))};
 const ph=$("#photo");if(ph)ph.onchange=async e=>{const f=e.target.files[0];if(!f)return;
  try{const img=await createImageBitmap(f),s=Math.min(img.width,img.height),c=document.createElement("canvas");c.width=c.height=128;
   c.getContext("2d").drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,128,128);me.photo=db.photos[me.phone]=c.toDataURL("image/jpeg",.8);save();render(false)}catch(x){toast("That picture could not be opened.")}};
}
function countTo(from){const el=$("#bal");if(!el||hide)return;const t0=performance.now(),to=me.bal;
 (function f(t){const p=Math.min(1,Math.max(0,(t-t0)/900)),e=1-Math.pow(1-p,3);el.textContent=le(Math.round(from+(to-from)*e));if(p<1&&el.isConnected)requestAnimationFrame(f)})(t0)}
$("#nav").insertAdjacentHTML("beforeend",[["Home","home"],["Services","grid"],["Scan","scan"],["Analytics","chart"],["Settings","gear"]].map((n,i)=>i===2?`<button class="scanbtn" data-scan><span>${icon(I.scan)}</span>Scan</button>`:`<button data-tab="${i}">${icon(I[n[1]])}${n[0]}</button>`).join(""));

/* ---------- more pages ---------- */
const tier=()=>me.kyc==="approved"?2:1;
function historyPage(){
 const l=me.tx.filter(t=>filter==="All"||(filter==="Money in")===isIn(t));
 const p=page("History",`<div class="pills">${["All","Money in","Money out"].map(f=>`<button type="button" class="pill ${f===filter?"on":""}" data-filter="${f}">${f}</button>`).join("")}</div>${rows(l)}`);
 p.onclick=e=>{const b=e.target.closest("button");if(!b)return;if("back"in b.dataset)back();if(b.dataset.filter){filter=b.dataset.filter;historyPage()}if(b.dataset.tx)receipt(b.dataset.tx)};
}
function receipt(id){
 const t=me.tx.find(x=>x.id===id);
 sheet(`<div class="top"><h2 style="flex:1">Receipt</h2></div>${kv("Details",t.title)}${kv("Amount",le(t.amt))}${kv("Fee",le(t.fee))}${kv("Date",when(t.at))}${kv("Reference",t.id)}<button class="btn" style="margin-top:16px" id="shi">Share or save as image</button><button class="btn alt" style="margin-top:10px" id="shr">Share as text</button><button class="btn alt" style="margin-top:10px" id="close">Close</button>`);
 $("#close").onclick=closeSheet;
 $("#shi").onclick=async()=>shareImage(await receiptCard(t),"SL-Pay-receipt-"+String(t.id).replace(/[^\w-]/g,"")+".png","SL Pay receipt");
 $("#shr").onclick=()=>shareText(`SL Pay receipt\n${t.title}\nAmount: ${le(t.amt)}\nFee: ${le(t.fee)}\nDate: ${when(t.at)}\nReference: ${t.id}`);
}
function savingsPage(){
 const p=page("Savings",`${me.goals.map(g=>{const q=Math.min(1,g.saved/g.target);return `<div class="card"><div class="top"><svg class="ring" viewBox="0 0 66 66" aria-hidden="true"><circle cx="33" cy="33" r="28"/>${q?`<circle class="v" cx="33" cy="33" r="28" stroke-dasharray="176" style="stroke-dashoffset:${176*(1-q)}"/>`:""}</svg><span style="flex:1;min-width:0"><b>${esc(g.name)}</b><br><small>${le(g.saved)} of ${le(g.target)} (${Math.floor(q*100)}%)</small></span></div><div class="pills"><button type="button" class="pill" data-goal="${g.id}" data-do="put">Add money</button><button type="button" class="pill" data-goal="${g.id}" data-do="${g.saved?"take":"del"}">${g.saved?"Take out":"Delete"}</button></div></div>`}).join("")||"<small>No goals yet. Create one, for example school fees or a new phone.</small>"}<button type="button" class="btn" data-newgoal>New savings goal</button>`);
 p.onclick=async e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;if("back"in d){back();render(false)}if("newgoal"in d)newGoal();
  if(d.goal){const g=me.goals.find(g=>g.id===d.goal);if(d.do!=="del")return moveGoal(g,d.do);
   b.disabled=true;const r=await act("goal_delete",{id:g.id});if(r.error)return toast(r.error);savingsPage()}};
}
/* shows who owns a number while it is typed */
let lookTimer;
function lookup(verb="send money to"){
 const input=$("#to"),v=input.value.trim();clearTimeout(lookTimer);$("#who").textContent="";
 if(!isPhone(v)||v===me.phone)return;
 const net=netOf(v);$("#who").innerHTML=netLine(net,net);
 lookTimer=setTimeout(async()=>{const r=await act("lookup",{to:v});
  if(input.isConnected&&input.value.trim()===v&&r.error){$("#who").innerHTML=netLine(net,(net?net+" · ":"")+"Could not check the name. Try again.")}
  else if(input.isConnected&&input.value.trim()===v){$("#who").innerHTML=netLine(net,(r.name?"":net?net+" · ":"")+(r.name?`You are about to ${verb} ${r.name}${net?" on "+net:""}`:"No SL Pay account has this number"));input.dataset.name=r.name||""}},350);
}
function requestPage(){
 const p=page("Request money",`<form class="col" novalidate><div>${field("to","Phone number of the person",`inputmode="numeric" maxlength="9" placeholder="e.g. 076000000"`)}<small id="who" aria-live="polite"></small></div>
  ${contactsBtn()}${field("amt","Amount (NLe)",`class="big" inputmode="decimal" placeholder="0.00"`)}${field("note","Note (optional)",`maxlength="40" placeholder="e.g. Lunch"`)}${ERR}<button class="btn">Send request</button></form>`);
 p.oninput=e=>{if(e.target.id==="to")lookup("request money from")};
 p.addEventListener("click",e=>{if(e.target.closest("[data-contacts]"))pickContacts($("#to"))});
 p.onsubmit=e=>{e.preventDefault();working(e.target,async()=>{const to=$("#to").value.trim(),amt=cents($("#amt").value);
  if(!isPhone(to)||to===me.phone)return fail("Enter another person's 9-digit number.");
  if(amt<100||amt>500000)return fail("Ask for NLe 1 to NLe 5,000.");
  const r=await act("request_create",{to,amt,note:$("#note").value.trim()});
  if(r.error)return fail(r.error);back();toast("Request sent")})};
}
function payRequest(id){
 const r=me.requests.find(x=>x.id===id),fee=Math.round(r.amt*T.send.fee);
 if(me.frozen)return toast("Your account is frozen.");
 if(r.amt+fee>me.bal)return toast("Not enough balance for this request.");
 pinDo(`Pay ${r.name} ${le(r.amt+fee)}`,"request_pay",{id},old=>complete("To "+r.name,r.amt,old));
}
function detailsPage(){
 page("Wallet details",`<div class="card">${kv("Name",me.name)}${kv("Wallet number",me.phone)}${kv("Email",me.email||"None")}${kv("Wallet balance",le(me.bal))}${kv("In savings",le(saved()))}${kv("Account tier","Tier "+tier())}${kv("Limit per payment",le(tier()===2?5000000:500000))}</div>`);
}
function tierPage(){
 const p=page("Account tier",`<div class="card">${kv("Your tier","Tier "+tier())}${kv("Tier 1 limit","NLe 5,000 per payment")}${kv("Tier 2 limit","NLe 50,000 per payment")}${kv("Email",me.email||"None")}</div>
 ${me.kyc==="approved"?"<small>Your identity is verified. You have the highest tier.</small>":`<button type="button" class="btn" data-kyc>${me.kyc==="pending"?"ID check in progress":"Verify your identity to reach Tier 2"}</button>`}
 ${me.verified?"<small>Your email is confirmed.</small>":me.email?`<small>Confirm your email to keep your account safe.</small><button type="button" class="btn" id="sendcode">Email me a code</button><form class="col" id="verify" novalidate hidden>${codeField}<button class="btn">Confirm</button></form>`:""}
 ${ERR}<form class="col" id="newmail" novalidate>${field("email",me.email?"Change email":"Add an email",`type="email"`)}<button class="btn alt">Save email</button></form>`);
 const send=$("#sendcode");
 if(send)send.onclick=async()=>{send.disabled=true;const r=await server({action:"send_code",purpose:"verify"},true);send.disabled=false;
  if(r.error)return fail(r.error);send.hidden=true;$("#verify").hidden=false;toast("Code sent. Check your email.")};
 p.onclick=e=>{if(e.target.closest("[data-back]"))return back();if(e.target.closest("[data-kyc]"))kycPage()};
 p.onsubmit=e=>{e.preventDefault();const f=e.target;
  if(f.id==="verify")return working(f,async()=>{const r=await server({action:"verify_email",code:$("#code").value.trim()},true);
   if(r.error)return fail(r.error);await act("state");if(!me)return;render(false);tierPage();confetti($("#app"))});
  const email=$("#email").value.trim().toLowerCase();
  if(!isMail(email))return fail("That email does not look right.");
  pinDo("Save "+email,"add_email",{email},()=>{tierPage();toast("Email saved")})};
}
function forgotPin(){
 const mail=me.email?(()=>{const [name,host]=me.email.split("@");return name[0]+"•••@"+host})():"",ph=me.phone||"",shown=ph.slice(0,3)+"•••"+ph.slice(-3);
 const p=page("Reset PIN",`<small>Choose where to send a 6-digit code.</small>${me.email?`<button type="button" class="btn" id="sendcode">Email me a code (${esc(mail)})</button>`:""}<button type="button" class="btn ${me.email?"alt":""}" id="sendwa">Send code on WhatsApp (${esc(shown)})</button>
 <form class="col" novalidate hidden>${codeField}${field("pin","New 4-digit PIN",`type="password" inputmode="numeric" maxlength="4"`)}${field("pin2","Type the new PIN again",`type="password" inputmode="numeric" maxlength="4"`)}<button class="btn">Set new PIN</button></form>${ERR}`);
 const ask=async(btn,via)=>{const all=p.querySelectorAll("#sendcode,#sendwa");all.forEach(x=>x.disabled=true);
  const r=await server({action:"send_code",purpose:"pin",via},true);all.forEach(x=>x.disabled=false);
  if(r.signout)return expire();if(r.error)return fail(r.error);
  if(via==="whatsapp"&&r.via!=="whatsapp")return fail("WhatsApp codes are not ready yet. Use email instead.");all.forEach(x=>x.hidden=true);p.querySelector("form").hidden=false;toast(via==="whatsapp"?"Code sent. Check your WhatsApp.":"Code sent. Check your email.")};
 const em=$("#sendcode");if(em)em.onclick=()=>ask(em,"email");
 const wa=$("#sendwa");wa.onclick=()=>ask(wa,"whatsapp");
 p.onsubmit=e=>{e.preventDefault();working(e.target,async()=>{const code=$("#code").value.trim(),pin=$("#pin").value;
  if(!/^\d{6}$/.test(code))return fail("Enter the 6-digit code.");
  if(!/^\d{4}$/.test(pin))return fail("The PIN must be 4 digits.");
  if(pin!==$("#pin2").value)return fail("The PINs do not match.");
  const r=await server({action:"pin_reset",code,pin},true);
  if(r.error)return fail(r.error);back();await act("state");if(me)render(false);toast("Your PIN is changed")})};
}
const HELP=[["How do I add money?","Tap Add money, enter your mobile money number and amount, then dial the code shown on your phone to pay."],["How do I withdraw?","Tap Withdraw, choose your network, enter your mobile money number and amount, then approve with your PIN. A 2% fee applies."],["How do I send money?","Tap Send, enter the phone number and amount, then approve with your PIN."],["I forgot my password","On the sign-in screen enter your number, then tap Forgot password. We email you a code."],["I forgot my PIN","Open Settings, then Forgot PIN. We email you a code."],["What is Osusu?","A group saves together. Everyone pays the same amount each round and one member takes the pot, in turn."],["Something went wrong with a payment","Contact us from the website help page and quote the reference on your receipt."]];
function helpPage(){
 const p=page("Help assistant",`<div class="chat" id="chat"><p class="them">Hello. I am an automated helper. Pick a question.</p></div><div class="pills">${HELP.map((h,i)=>`<button type="button" class="pill" data-q="${i}">${h[0]}</button>`).join("")}</div>`);
 p.onclick=e=>{const b=e.target.closest("button");if(!b)return;if("back"in b.dataset)return back();const h=HELP[b.dataset.q];if(!h)return;const c=$("#chat");
  c.insertAdjacentHTML("beforeend",`<p class="me">${h[0]}</p><p class="them typing"><i></i><i></i><i></i></p>`);const dots=c.lastElementChild;
  setTimeout(()=>{dots.classList.remove("typing");dots.textContent=h[1];p.scrollTop=p.scrollHeight},700)};
}
const LEGAL={terms:["Terms and conditions",["SL Pay is a mobile money wallet. Deposits and withdrawals are processed by Monime.","Fees are shown before you confirm each payment.","Keep your PIN and password private. SL Pay will never ask for them.","Company names and logos belong to their owners. SL Pay is not affiliated with or endorsed by them.","Use a password you do not use anywhere else, and never enter bank or card numbers."]],
 privacy:["Privacy policy",["Your name, phone number, email and activity are stored in an online database run on Supabase.","If you verify your identity, your date of birth, ID number, ID photo and selfie are stored privately there and seen only by SL Pay administrators.","Passwords and PINs are stored scrambled.","Your email is used only to send codes you ask for, through the Brevo email service.","When you deposit or withdraw, the mobile money number and amount are sent to Monime, a payment service.","Other users see your name when they send money, request money or share an Osusu group with you. Administrators can see accounts and balances.","Your profile photo and dark mode choice stay on this phone.","Delete your account in Settings to remove your data."]]};
const legalPage=k=>page(LEGAL[k][0],`<div class="card">${LEGAL[k][1].map(x=>`<p style="margin:0">${x}</p>`).join("")}</div>`);
const deleteAccount=()=>askPin("Delete account","Enter your PIN to erase this account for good",async pin=>{
 const t=await token(),k=await loanRpc("slp_kyc_mine");
 const r=await rpc("delete_account",{pin});
 if(r.error)return r.error;
 if(k.uid)await kycClear(k.uid,t);
 delete db.photos[me.phone];db.last="";save();setSession(null);me=null;closePin();closeSheet();back();login();toast("Account deleted")},true);

/* ---------- Osusu group savings ---------- */
function osusuPage(fresh=true){
 const card=g=>{
  const n=g.members.length,you=g.members.find(m=>m.you),taker=g.members.find(m=>m.position===g.round);
  const status=g.status==="open"?"Waiting to start":g.status==="done"?"Finished":`Round ${g.round} of ${n}`;
  return `<div class="card osusu"><div class="top"><span style="flex:1;min-width:0"><b>${esc(g.name)}</b><br><small>${le(g.amt)} each round</small></span><span class="ok">${status}</span></div>
   ${g.status==="running"?`<div class="bar"><i style="width:${g.members.filter(m=>m.paid).length/n*100}%"></i></div><small>Pot ${le(g.pot)} of ${le(g.amt*n)}. This round goes to <b>${taker.you?"you":esc(taker.name)}</b>.</small>`:""}
   ${g.status==="open"?`<button type="button" class="pill" data-copycode="${g.code}">Invite code: ${g.code} (tap to copy)</button>`:""}
   <ol class="turns">${g.members.map(m=>`<li class="${g.status==="running"&&m.position===g.round?"now":""}"><b>${m.position}</b><span>${esc(m.name)}${m.you?" (you)":""}</span><small>${g.status==="running"?(m.paid?"Paid":"Not paid"):""}</small></li>`).join("")}</ol>
   <div class="pills">${g.status==="running"&&!you.paid?`<button type="button" class="pill on" data-opay="${g.id}">Pay ${le(g.amt)}</button>`:""}
    ${g.status==="open"&&g.mine?`<button type="button" class="pill on" data-ostart="${g.id}" ${n<2?"disabled":""}>${n<2?"Needs 2 members":"Start group"}</button>`:""}
    ${g.status!=="running"?`<button type="button" class="pill" data-oleave="${g.id}">${g.status==="done"?"Remove":"Leave"}</button>`:""}</div></div>`;
 };
 const p=page("Osusu groups",`<small>Save together. Everyone pays the same amount each round, and one member takes the whole pot, in turn.</small>
  ${me.osusu.map(card).join("")}
  <form class="card col" id="ojoin" novalidate><b>Join with a code</b>${field("ocode","Invite code",`maxlength="6" autocapitalize="characters"`)}<button class="btn alt">Join group</button></form>
  <form class="card col" id="onew" novalidate><b>Start a new group</b>${field("oname","Group name",`maxlength="30" placeholder="e.g. Market women"`)}${field("oamt","Each member pays (NLe)",`inputmode="decimal" placeholder="e.g. 100"`)}<button class="btn">Create group</button></form>
  <div class="err" aria-live="polite" id="oerr"></div>`);
 p.dataset.name="osusu";
 const problem=msg=>{$("#oerr").textContent=msg;toast(msg)};
 p.onclick=async e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if("back"in d){back();render(false)}
  if(d.copycode)navigator.clipboard?.writeText(d.copycode).then(()=>toast("Code copied"),()=>toast("The code is "+d.copycode));
  if(d.opay){const g=me.osusu.find(g=>g.id===d.opay);if(me.frozen)return toast("Your account is frozen.");if(g.amt>me.bal)return toast("Not enough balance.");
   pinDo(`Pay ${le(g.amt)} into ${g.name}`,"osusu_pay",{id:g.id},()=>{osusuPage(false);confetti($("#app"));toast("Contribution paid")})}
  if(d.ostart||d.oleave){b.disabled=true;const r=await act(d.ostart?"osusu_start":"osusu_leave",{id:d.ostart||d.oleave});
   if(!me)return;if(r.error){b.disabled=false;return problem(r.error)}osusuPage(false)}};
 p.onsubmit=e=>{e.preventDefault();const f=e.target,join=f.id==="ojoin";working(f,async()=>{
  const r=await act(join?"osusu_join":"osusu_create",join?{code:$("#ocode").value.trim()}:{name:$("#oname").value.trim(),amt:cents($("#oamt").value)});
  if(!me)return;if(r.error)return problem(r.error);osusuPage(false);toast(join?"You joined":"Group created. Share the code.")})};
 /* other members may have paid since we last looked */
 if(fresh){const before=JSON.stringify(me.osusu);act("state").then(()=>{
  if(me&&JSON.stringify(me.osusu)!==before&&p.dataset.name==="osusu"&&!p.classList.contains("off")&&!onPin&&!p.contains(document.activeElement))osusuPage(false)})}
}

/* ---------- pushed page and bottom sheet ---------- */
function page(title,html){
 const p=$("#page");p.dataset.name="";p.innerHTML=`<div class="pad col stagger"><div class="top"><button type="button" class="back" data-back aria-label="Back">←</button><h2 style="flex:1">${title}</h2></div>${html}</div>`;
 p.onclick=e=>{if(e.target.closest("[data-back]"))back()};p.onsubmit=e=>e.preventDefault();p.oninput=null;
 p.scrollTop=0;p.inert=false;p.classList.remove("off");$("#home").classList.add("under");$("#home").inert=$("#nav").inert=true;
 return p;
}
function back(){const p=$("#page");p.classList.add("off");p.inert=true;$("#home").classList.remove("under");$("#home").inert=$("#nav").inert=false}
function sheet(h){$("#sheet").innerHTML=h;$("#sheet").inert=false;$("#sheet").classList.add("on");$("#scrim").classList.add("on")}
function closeSheet(){$("#sheet").inert=true;$("#sheet").classList.remove("on");$("#scrim").classList.remove("on")}
$("#scrim").onclick=closeSheet;
/* The Android app calls this for its back button. True means something on screen was closed. */
window.slpBack=()=>{
 if(!$("#lock").classList.contains("gone")){$("#pincancel").click();return true}
 if($("#unlock"))return false;
 if($("#done")){$("#home-btn")?.click();return true}
 if($("#sheet").classList.contains("on")){closeSheet();return true}
 if($("#scanner")){$("#scanclose").click();return true}
 if(!$("#page").classList.contains("off")){const b=$("#page [data-back]");b?b.click():back();return true}
 if(me&&tab){tab=0;render();return true}
 return false;
};

/* ---------- payments ---------- */
const sendTabs=on=>`<div class="pills"><button type="button" class="pill ${on==="slpay"?"on":""}" data-tab="slpay">SL Pay account</button><button type="button" class="pill ${on==="momo"?"on":""}" data-tab="momo">Mobile money</button></div>`;
/* services not open yet: airtime, data and every bill (EDSA, Water, DSTV, GovPay, Ticket) */
const soonOf=(kind,choice)=>kind==="air"||kind==="data"||kind==="bill";
function pay(kind,prefill="",choice,fixed=0,viaQr=false){
 if(soonOf(kind,choice))return toast("Coming soon");   // fixed: amount in cents asked for by a scanned QR code, locked
 const c=T[kind];let opt=choice||c.opts?.[0]||"";
 const p=page(c.title,`<form class="col" novalidate>
  ${viaQr?`<div class="notice"><b>Scanned from a QR code.</b> Check that the name below is the person you mean to pay.${fixed?" The code asks for "+le(fixed)+".":""}${fixed>=100000?" That is a large amount, so double-check it.":""}</div>`:""}
  ${kind==="send"?sendTabs("slpay"):""}
  ${c.opts?`<div class="pills">${c.opts.map(o=>`<button type="button" class="pill ${o===opt?"on":""}" data-opt="${o}">${provider(o)}${o}</button>`).join("")}</div>`:""}
  <div>${field("to",c.to,`inputmode="numeric" placeholder="e.g. ${c.ph}" value="${esc(prefill)}"`)}<small id="who" aria-live="polite"></small></div>
  ${kind==="send"?contactsBtn():""}
  ${field("amt","Amount (NLe)"+(fixed?" (set by the code)":""),`class="big" inputmode="decimal" placeholder="0.00"${fixed?` value="${fixed/100}" readonly`:""}`)}
  ${fixed?"":`<div class="pills">${[20,50,100,500].map(v=>`<button type="button" class="pill" data-v="${v}">${v}</button>`).join("")}</div>`}
  <div><small>Available: ${le(me.bal)}</small>${ERR}</div><button class="btn">Continue</button></form>`);
 if(kind==="send"){p.oninput=e=>{if(e.target.id==="to")lookup()};lookup()}
 if(kind==="air"||kind==="data"){const sync=()=>{const v=$("#to").value.trim(),n=netOf(v);
  $("#who").innerHTML=netLine(n,n?n+" number":isPhone(v)?"Network not recognised. Choose it above.":"");
  if(n&&c.opts.includes(n)){opt=n;p.querySelectorAll("[data-opt]").forEach(x=>x.classList.toggle("on",x.dataset.opt===n))}};
  p.oninput=e=>{if(e.target.id==="to")sync()};sync()}
 p.onclick=e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if("back"in d)back();
  if("contacts"in d)pickContacts($("#to"));
  if(d.tab==="momo")withdrawPage(true);
  if(d.opt){opt=d.opt;p.querySelectorAll("[data-opt]").forEach(x=>x.classList.toggle("on",x===b))}
  if(d.v)$("#amt").value=d.v};
 p.onsubmit=e=>{
  e.preventDefault();
  const to=$("#to").value.trim(),amt=cents($("#amt").value),fee=Math.round(amt*c.fee);
  if(me.frozen)return fail("Your account is frozen.");
  if(["send","air","data"].includes(kind)&&!isPhone(to))return fail("Enter a 9-digit number starting with 0.");
  if(kind==="send"&&to===me.phone)return fail("You cannot send money to yourself.");
  if(kind==="shop"&&!/^\d{6}$/.test(to))return fail("The code must be 6 digits.");
  if(kind==="bill"&&!/^\d{5,13}$/.test(to))return fail("Enter 5 to 13 digits.");
  if(amt<100)return fail("Enter an amount of at least NLe 1.");
  if(amt>(tier()===2?5000000:500000))return fail(tier()===2?"The limit is NLe 50,000 at a time.":"Tier 1 limit is NLe 5,000. Verify your identity in Settings.");
  if(amt+fee>me.bal)return fail("Not enough balance for this amount and fee.");
  const name=kind==="send"&&$("#to").dataset.name;
  const title={send:"To "+(name||to),air:opt+" airtime",data:opt+" data",bill:opt,shop:"Merchant "+to}[kind];
  document.activeElement.blur();
  const tnet=kind==="send"?netOf(to):"";
  sheet(`<h2>Confirm</h2>${kv("Details",title)}${tnet?`<div class="kv"><span>Network</span><span>${netLine(tnet,tnet)}</span></div>`:""}${kv("Number or code",to)}${kv("Amount",le(amt))}${kv("Fee",le(fee))}${kv("Total",le(amt+fee))}
   <button class="btn" id="ok" style="margin-top:16px">Confirm with PIN</button><button class="btn alt" style="margin-top:10px" id="cancel">Cancel</button>`);
  $("#cancel").onclick=closeSheet;
  $("#ok").onclick=()=>pinDo("Approve "+le(amt+fee),"pay",{kind,to,opt,amt},old=>complete(title,amt,old));
 };
}
/* the server has already moved the money; this is the animation */
function complete(title,amt,old){
 closeSheet();
 const d=document.createElement("div");d.id="done";d.className="layer";d.setAttribute("aria-live","polite");
 d.innerHTML=`<div class="spinner"></div><h2>Processing…</h2>`;$("#app").append(d);
 setTimeout(()=>{
  d.innerHTML=`<svg class="tick" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><path d="M30 52l14 14 27-30"/></svg>
   <div class="col stagger" style="gap:10px;width:100%"><h1>Done</h1><div class="amt">${le(amt)}</div><div>${esc(title)}</div><button class="btn" id="home-btn">Back to home</button></div>`;
  confetti(d);
  $("#home-btn").onclick=()=>{d.style.transition="opacity .35s,transform .35s";d.style.opacity=0;d.style.transform="scale(.94)";closeSheet();back();tab=0;if(me){render();countTo(old)}setTimeout(()=>d.remove(),360)};
 },900);
}

/* ---------- contacts, invites, shared receipts ---------- */
const CAN_PICK=!!(navigator.contacts&&navigator.contacts.select);
const SITE="https://slpay.vercel.app/";
const INVITE="Join me on SL Pay, a mobile money wallet made in Sierra Leone: "+SITE;
const normPhone=t=>{let d=String(t).replace(/\D/g,"");if(d.startsWith("00232"))d=d.slice(5);else if(d.startsWith("232"))d=d.slice(3);if(d.length===8)d="0"+d;return isPhone(d)?d:""};
const contactsBtn=()=>`<button type="button" class="btn alt" data-contacts>Contacts</button>`;
function shareText(text){
 if(window.SLPayAndroid)return SLPayAndroid.shareText(text);
 if(navigator.share)return navigator.share({text}).catch(()=>{});
 window.open("https://wa.me/?text="+encodeURIComponent(text),"_blank","noopener");
}
/* saved on this phone only, per account */
const myContacts=()=>((db.contacts||={})[me.phone]||=[]);
async function pickContacts(input){
 const list=myContacts().slice();let on=new Map();
 if(list.length){
  const tk=await token();if(!tk)return;
  const r=await post("/rest/v1/rpc/slp_contacts",{p_phones:list.slice(0,50).map(x=>x.ph)},tk);
  if(!r.error)on=new Map((r.found||[]).map(x=>[x.phone,x.name]));
 }
 list.sort((a,b)=>(on.has(b.ph)-on.has(a.ph))||a.name.localeCompare(b.name));
 const row=x=>{const u=on.has(x.ph);
  return `<div class="card"><div class="top"><span style="flex:1;min-width:0"><b>${esc(x.name)}</b><br>${netLine(netOf(x.ph),x.ph+(u?" · on SL Pay":""))}</span><button type="button" class="pill ${u?"on":""}" ${u?"data-pick":"data-invite"}="${x.ph}">${u?"Select":"Invite"}</button><button type="button" class="pill" data-del="${x.ph}" aria-label="Remove ${esc(x.name)}">✕</button></div></div>`};
 sheet(`<div class="top"><h2 style="flex:1">Contacts</h2></div>${(()=>{const u=list.filter(x=>on.has(x.ph)),o=list.filter(x=>!on.has(x.ph));
  return (u.length?`<small class="grp">On SL Pay (${u.length})</small>${u.map(row).join("")}`:"")+(o.length?`<small class="grp">Not on SL Pay yet (${o.length})</small>${o.map(row).join("")}`:"")||"<small>No contacts yet. Import from your phone or add one.</small>"})()}${CAN_PICK?`<button class="btn" style="margin-top:12px" id="cimp">Import from phone</button><button class="btn alt" style="margin-top:10px" id="cadd">Add contact</button>`:`<button class="btn" style="margin-top:12px" id="cadd">Add contact</button>`}<button class="btn alt" style="margin-top:10px" id="cclose">Close</button>`);
 const sh=$("#sheet");
 $("#cclose").onclick=closeSheet;
 $("#cadd").onclick=()=>addContactSheet(input);
 if(CAN_PICK)$("#cimp").onclick=async()=>{
  let picked;try{picked=await navigator.contacts.select(["name","tel"],{multiple:true})}catch(e){return}
  const l=myContacts();let n=0;
  for(const c of picked)for(const t of c.tel||[]){const ph=normPhone(t);if(ph&&ph!==me.phone&&l.length<200&&!l.some(x=>x.ph===ph)){l.push({name:(c.name&&c.name[0])||ph,ph});n++}}
  save();if(!n)toast("No new Sierra Leone numbers found.");pickContacts(input)};
 sh.querySelectorAll("[data-pick]").forEach(b=>b.onclick=()=>{closeSheet();input.value=b.dataset.pick;input.dispatchEvent(new Event("input",{bubbles:true}))});
 sh.querySelectorAll("[data-invite]").forEach(b=>b.onclick=()=>{location.href="sms:"+b.dataset.invite+"?&body="+encodeURIComponent(INVITE)});
 sh.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{const l=myContacts(),i=l.findIndex(x=>x.ph===b.dataset.del);if(i>=0)l.splice(i,1);save();pickContacts(input)});
}
function addContactSheet(input){
 sheet(`<div class="top"><h2 style="flex:1">Add contact</h2></div><form class="col" novalidate>${field("ctname","Name",`maxlength="30" autocomplete="off"`)}${field("ctphone","Phone number",`inputmode="numeric" maxlength="9" placeholder="e.g. 076000000"`)}<button class="btn">Save</button><button type="button" class="btn alt" id="cback">Back</button></form>`);
 $("#cback").onclick=()=>pickContacts(input);
 $("#sheet form").onsubmit=e=>{e.preventDefault();
  const name=$("#ctname").value.trim(),ph=normPhone($("#ctphone").value);
  if(!name)return toast("Enter a name.");
  if(!ph||ph===me.phone)return toast("Enter another person's 9-digit number.");
  const l=myContacts(),i=l.findIndex(x=>x.ph===ph);if(i>=0)l[i].name=name;else l.push({name,ph});
  save();pickContacts(input)};
}

/* ---------- QR pay ---------- */
function qrSvg(text){
 const q=new QRLib.QRCode(-1,QRLib.level.M);q.addData(text);q.make();
 const n=q.getModuleCount();let d="";
 for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+=`M${c} ${r}h1v1h-1z`;
 return `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="Your SL Pay QR code" shape-rendering="crispEdges"><path d="${d}" fill="#06231d"/></svg>`;
}
async function readQr(file){
 const img=await createImageBitmap(file);
 if("BarcodeDetector"in window){try{const r=await new BarcodeDetector({formats:["qr_code"]}).detect(img);if(r[0])return r[0].rawValue}catch(e){}}
 if(window.jsQR){const s=Math.min(1,1000/Math.max(img.width,img.height)),cv=document.createElement("canvas");cv.width=img.width*s;cv.height=img.height*s;
  const x=cv.getContext("2d");x.drawImage(img,0,0,cv.width,cv.height);const d=x.getImageData(0,0,cv.width,cv.height);return window.jsQR(d.data,d.width,d.height)?.data}
}
/* What a code can hold. Only these are ever acted on; everything else is refused, and links are never opened.
   person:  SLPAY:<9-digit number>            or  SLPAY:<number>?amt=<cents>  (the payee asks for a set amount)
   fee:     https://slpay.vercel.app/#pay=<8-character fee code>   (the same link a school gives a parent) */
const PAY_SITE="https://slpay.vercel.app/";
const TRUSTED_HOSTS=["slpay.vercel.app","baklash14-creator.github.io"];
const QR_FORMAT=/^SLPAY:(0\d{8})(?:\?amt=(\d{3,7}))?$/;
function readCode(raw){
 const v=String(raw||"").trim();
 const m=QR_FORMAT.exec(v);
 if(m)return{type:"person",phone:m[1],amt:m[2]?+m[2]:0};
 const ex=/^SLPAY-(PL|FUND):([A-Z0-9]{8})$/i.exec(v);
 if(ex)return{type:ex[1].toUpperCase()==="PL"?"plink":"fund2",code:ex[2].toUpperCase()};
 const tk=/^SLPAY-TKT:([A-Z2-9]{12})$/i.exec(v);
 if(tk)return{type:"ticket",code:tk[1].toUpperCase()};
 if(/^[a-z][a-z0-9+.-]*:\/\//i.test(v)){
  let u;try{u=new URL(v)}catch(e){return{type:"bad"}}
  const x2=/^#(pl|fund)=([A-Za-z0-9]{8})$/.exec(u.hash);
  if(u.protocol==="https:"&&TRUSTED_HOSTS.includes(u.hostname)&&!u.username&&!u.password&&!u.port&&!u.search&&(u.pathname==="/"||u.pathname==="/Sl-pay/")&&x2)return{type:x2[1]==="pl"?"plink":"fund2",code:x2[2].toUpperCase()};
  const f=/^#pay=([A-Za-z0-9]{8})$/.exec(u.hash),trusted=TRUSTED_HOSTS.includes(u.hostname);
  if(u.protocol==="https:"&&trusted&&!u.username&&!u.password&&!u.port&&!u.search&&(u.pathname==="/"||u.pathname==="/Sl-pay/")&&f)return{type:"fee",code:f[1].toUpperCase()};
  return{type:"link",host:u.hostname,lookalike:!trusted&&/sl-?pay/i.test(u.hostname)};
 }
 return{type:"bad"};
}

/* A picture of a code on a card, to share or save. Drawn on a canvas, so it works offline and shows no one's data but what is on it. */
function qrCard({head,sub="",lines=[],qr,foot=""}){
 const q=new QRLib.QRCode(-1,QRLib.level.M);q.addData(qr);q.make();
 const n=q.getModuleCount(),cell=Math.max(2,Math.floor(480/(n+8))),qs=cell*(n+8),W=720,pad=48,font="system-ui,'Segoe UI',Helvetica,Arial,sans-serif";
 const H=110+56+(sub?48:0)+16+qs+24+lines.length*44+(foot?70:30);
 const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");
 const fit=(t,max)=>{t=String(t);if(x.measureText(t).width<=max)return t;while(t.length>1&&x.measureText(t+"…").width>max)t=t.slice(0,-1);return t+"…"};
 x.fillStyle="#fff";x.fillRect(0,0,W,H);
 x.fillStyle="#064a3c";x.fillRect(0,0,W,110);
 x.fillStyle="#fff";x.textBaseline="middle";x.textAlign="left";x.font=`800 46px ${font}`;x.fillText("SL Pay",pad,55);
 x.textAlign="center";let y=110+56;
 x.fillStyle="#06231d";x.font=`700 38px ${font}`;x.fillText(fit(head,W-pad*2),W/2,y-8);
 if(sub){y+=40;x.fillStyle="#586d74";x.font=`500 28px ${font}`;x.fillText(fit(sub,W-pad*2),W/2,y-8);y+=8}
 y+=16;
 x.fillStyle="#06231d";const ox=(W-qs)/2+cell*4,oy=y+cell*4;
 for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect(ox+k*cell,oy+r*cell,cell,cell);
 y+=qs+24;
 x.font=`600 30px ${font}`;x.fillStyle="#06231d";
 for(const l of lines){x.fillText(fit(l,W-pad*2),W/2,y+22);y+=44}
 if(foot){x.font=`500 24px ${font}`;x.fillStyle="#586d74";x.fillText(fit(foot,W-pad*2),W/2,y+30)}
 return new Promise(r=>c.toBlob(r,"image/png"));
}
async function shareCard(card,filename,title){return shareImage(await qrCard(card),filename,title)}
async function shareImage(blob,filename,title){
 if(!blob)return toast("Could not make the image.");
 if(window.SLPayAndroid){const rd=new FileReader();rd.onload=()=>SLPayAndroid.shareImage(rd.result.split(",")[1],filename);return rd.readAsDataURL(blob)}
 const file=new File([blob],filename,{type:"image/png"});
 if(navigator.canShare&&navigator.canShare({files:[file]})){
  try{await navigator.share({files:[file],title});return}catch(e){if(e&&e.name==="AbortError")return}
 }
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=filename;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast("Image saved");
}

/* A receipt as a picture, to share or save. Same idea as the QR card: drawn on a canvas, works offline.
   Agent cash in and cash out get their own heading so the customer and the agent can both keep proof. */
function receiptKind(t){
 if(/^Cash out, agent/i.test(t.title))return["Agent cash out","out"];
 if(/^Cash in, agent/i.test(t.title))return["Agent cash in","in"];
 if(/^Agent commission/i.test(t.title))return["Agent commission","in"];
 return[isIn(t)?"Money in":"Money out",isIn(t)?"in":"out"];
}
function receiptCard(t){
 const[kind,dir]=receiptKind(t),W=720,pad=48,font="system-ui,'Segoe UI',Helvetica,Arial,sans-serif";
 const agent=(t.title.match(/^Cash (?:in|out), agent\s*(.*)$/i)||[])[1]||"";
 const rows=[["Type",kind],[agent?"Agent":"Details",agent||t.title],["Amount",le(t.amt)],["Fee",le(t.fee)],
  ["Date",new Date(t.at).toLocaleString("en-GB",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})],
  [dir==="in"?"Received by":"Paid by",me.name],["Phone",me.phone]];
 const c=document.createElement("canvas"),x=c.getContext("2d"),H=110+170+rows.length*72+170;c.width=W;c.height=H;
 const fit=(v,max)=>{v=String(v);if(x.measureText(v).width<=max)return v;while(v.length>1&&x.measureText(v+"…").width>max)v=v.slice(0,-1);return v+"…"};
 x.fillStyle="#fff";x.fillRect(0,0,W,H);
 x.fillStyle="#064a3c";x.fillRect(0,0,W,110);
 x.fillStyle="#fff";x.textBaseline="middle";x.textAlign="left";x.font=`800 46px ${font}`;x.fillText("SL Pay",pad,55);
 x.textAlign="right";x.font=`600 28px ${font}`;x.fillText("Receipt",W-pad,55);
 x.textAlign="center";
 x.fillStyle=dir==="in"?"#00935a":"#06231d";x.font=`800 74px ${font}`;x.fillText(fit(le(t.amt),W-pad*2),W/2,110+82);
 x.fillStyle="#586d74";x.font=`600 28px ${font}`;x.fillText(kind+" · Successful",W/2,110+142);
 let y=110+170;
 x.strokeStyle="#e0eae7";x.lineWidth=2;
 for(const[k,v]of rows){
  x.beginPath();x.moveTo(pad,y);x.lineTo(W-pad,y);x.stroke();
  x.textAlign="left";x.fillStyle="#586d74";x.font=`500 26px ${font}`;x.fillText(k,pad,y+36);
  x.textAlign="right";x.fillStyle="#06231d";x.font=`600 28px ${font}`;x.fillText(fit(v,W-pad*2-170),W-pad,y+36);
  y+=72}
 x.beginPath();x.moveTo(pad,y);x.lineTo(W-pad,y);x.stroke();
 x.textAlign="center";x.fillStyle="#586d74";x.font=`500 24px ${font}`;
 x.fillText("Reference",W/2,y+40);
 x.fillStyle="#06231d";x.font=`700 30px ${font}`;x.fillText(fit(t.id,W-pad*2),W/2,y+82);
 x.fillStyle="#586d74";x.font=`500 21px ${font}`;x.fillText("Keep this receipt. Quote the reference if there is a problem.",W/2,y+126);
 return new Promise(r=>c.toBlob(r,"image/png"));
}

/* my code, optionally asking for a set amount */
function qrPage(amt=0){
 const code="SLPAY:"+me.phone+(amt?"?amt="+amt:"");
 const p=page("My QR code",`<div class="qr">${qrSvg(code)}</div>
  <div style="text-align:center"><b>${esc(me.name)}</b><br><small>${me.phone}. ${amt?"Whoever scans this pays "+le(amt)+".":"Others scan this to pay you."}</small></div>
  <form class="col" novalidate>${field("qamt","Ask for a set amount (NLe, optional)",`class="big" inputmode="decimal" placeholder="0.00" value="${amt?amt/100:""}"`)}${ERR}<button class="btn alt">${amt?"Update QR code":"Add amount to QR code"}</button></form>
  <button type="button" class="btn" data-share>Share or save as image</button>
  <button type="button" class="btn alt" data-scan>Scan a code</button>`);
 p.onclick=e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if("back"in d)back();
  if("scan"in d)scanPage();
  if("share"in d)shareCard({head:me.name,sub:me.phone+(amt?" · "+le(amt):""),qr:code,foot:"Open SL Pay and tap Scan to pay"},"SL-Pay-QR.png","Pay "+me.name+" with SL Pay")};
 p.onsubmit=e=>{e.preventDefault();
  const raw=$("#qamt").value.trim();if(!raw)return qrPage(0);
  const c=cents(raw);
  if(c<100||c>500000)return fail("Ask for NLe 1 to NLe 5,000.");
  qrPage(c)};
}

/* school: a QR code for one fee request. It holds the same pay link the school already gives parents,
   so a parent can scan it with SL Pay or with any phone camera. */
function feeQrSheet(inv,school){
 const url=PAY_SITE+"#pay="+inv.code;
 sheet(`<h2>Fee QR code</h2><div class="qr" style="width:220px;margin:0 auto">${qrSvg(url)}</div>
  <div class="card" style="margin-top:12px">${kv("Student",inv.student_name)}${kv("Amount",le(+inv.amount))}${kv("Fee code",inv.code)}</div>
  <button class="btn" id="fqs" style="margin-top:16px">Share or save as image</button>
  <button class="btn alt" style="margin-top:10px" id="fqc">Copy pay link</button>
  <button class="btn alt" style="margin-top:10px" id="fqx">Close</button>`);
 $("#fqs").onclick=()=>shareCard({head:school,sub:inv.student_name+" · "+le(+inv.amount),lines:["Fee code "+inv.code],qr:url,foot:"Scan with SL Pay or any phone camera to pay"},"SL-Pay-fee-"+inv.code+".png","School fees: "+inv.student_name);
 $("#fqc").onclick=()=>copyText(url);
 $("#fqx").onclick=closeSheet;
}

/* Live camera scanner. Uses the browser's built-in detector when there is one, jsQR otherwise. */
let scanStream=null,scanRaf=0;
function stopScan(){
 cancelAnimationFrame(scanRaf);
 if(scanStream){scanStream.getTracks().forEach(t=>t.stop());scanStream=null}
 const s=$("#scanner");if(s)s.remove();
}
document.addEventListener("visibilitychange",()=>{if(document.hidden)stopScan()});
/* Reads what the camera saw. Returns {ok:true} after opening the right payment screen, else {ok:false, warn, msg}.
   A link is never opened from here, only described. */
function scanned(v){
 const c=readCode(v);
 if(c.type==="person"){
  if(c.phone===me.phone)return{ok:false,msg:"That is your own code. Show it to the other person instead."};
  stopScan();pay("send",c.phone,undefined,c.amt,true);return{ok:true};
 }
 if(c.type==="fee"){stopScan();schoolPayPage(c.code);return{ok:true}}
 if(c.type==="plink"){stopScan();linkPayPage(c.code);return{ok:true}}
 if(c.type==="fund2"){stopScan();fundPage(c.code);return{ok:true}}
 if(c.type==="ticket"){stopScan();ticketCheckPage(c.code);return{ok:true}}
 if(c.type==="link")return{ok:false,warn:true,msg:c.lookalike
  ?`Warning: this code pretends to be SL Pay (${c.host}) but it is NOT. Do not open it or type any details.`
  :`Warning: this code is a web link to ${c.host}. SL Pay never asks you to pay through a link in a code. Do not open it unless you trust whoever showed it to you.`};
 return{ok:false,msg:"That is not an SL Pay code."};
}
async function scanPage(){
 if(me.frozen)return toast("Your account is frozen.");
 stopScan();
 const d=document.createElement("div");d.id="scanner";d.className="layer";
 d.innerHTML=`<video playsinline muted autoplay></video><div class="scanframe" aria-hidden="true"></div>
  <div class="scanbar"><p id="scanmsg" aria-live="polite">Point the camera at an SL Pay QR code.</p>
  <small class="scantip">Scan only to pay. You never need to scan a code to receive money.</small>
  <label class="btn alt" for="scanfile">Use a photo instead</label><input id="scanfile" type="file" accept="image/*" hidden>
  <button type="button" class="btn" id="scanclose">Close</button></div>`;
 $("#app").append(d);
 const say=(t,warn)=>{const m=$("#scanmsg");if(m){m.textContent=t;m.classList.toggle("scanwarn",!!warn)}};
 $("#scanclose").onclick=stopScan;
 $("#scanfile").onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  let v;try{v=await readQr(f)}catch(x){}
  e.target.value="";
  const r=scanned(v);
  if(!r.ok)say(v?r.msg:"No code found in that photo. Take a clearer one.",r.warn);
 };
 if(!navigator.mediaDevices?.getUserMedia)return say("This browser cannot open the camera. Use a photo instead.");
 let stream;
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1280}},audio:false})}
 catch(err){return say(err&&err.name==="NotAllowedError"?"The camera is blocked. Allow it in your browser settings, or use a photo.":"No camera found. Use a photo instead.")}
 if(!$("#scanner")){stream.getTracks().forEach(t=>t.stop());return}   // closed while waiting for permission
 scanStream=stream;
 const v=$("#scanner video");v.srcObject=stream;try{await v.play()}catch(e){}
 let det=null;try{if("BarcodeDetector"in window)det=new BarcodeDetector({formats:["qr_code"]})}catch(e){}
 const cv=document.createElement("canvas"),cx=cv.getContext("2d",{willReadFrequently:true});
 let last=0,seen="";
 const tick=async t=>{
  if(!$("#scanner"))return;
  if(t-last>120&&v.readyState>=2&&v.videoWidth){
   last=t;let val;
   try{
    if(det){const r=await det.detect(v);val=r[0]&&r[0].rawValue}
    else if(window.jsQR){const s=Math.min(1,640/v.videoWidth);cv.width=Math.round(v.videoWidth*s);cv.height=Math.round(v.videoHeight*s);
     cx.drawImage(v,0,0,cv.width,cv.height);const im=cx.getImageData(0,0,cv.width,cv.height);val=window.jsQR(im.data,im.width,im.height)?.data}
   }catch(e){if(det){det=null}}   // detector refused: fall back to jsQR on the next frame
   if(val&&val!==seen){
    const r=scanned(val);if(r.ok)return;
    seen=val;say(r.msg,r.warn);
   }
  }
  scanRaf=requestAnimationFrame(tick)};
 scanRaf=requestAnimationFrame(tick);
}

/* ---------- deposit from a mobile money number (Monime) ---------- */
function depositPage(){
 const p=page("Add money",`<form class="col" novalidate>
  <div>${field("dphone","Mobile money number",`inputmode="numeric" maxlength="9" value="${esc(me.phone)}"`)}<small id="dnet" aria-live="polite"></small></div>
  ${field("amt","Amount (NLe)",`class="big" inputmode="decimal" placeholder="0.00"`)}
  <div class="pills">${[20,50,100,500].map(v=>`<button type="button" class="pill" data-v="${v}">${v}</button>`).join("")}</div>
  ${ERR}<button class="btn">Get payment code</button></form>
  <small>Payments are processed by Monime.</small>`);
 p.dataset.name="deposit";
 const dsync=()=>{const v=$("#dphone").value.trim(),n=netOf(v);$("#dnet").innerHTML=netLine(n,n?n+" number":isPhone(v)?"Network not recognised":"")};
 p.oninput=e=>{if(e.target.id==="dphone")dsync()};dsync();
 p.onclick=e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if("back"in d)back();if(d.v)$("#amt").value=d.v};
 p.onsubmit=e=>{e.preventDefault();working(e.target,async()=>{
  const phone=$("#dphone").value.trim(),amount=cents($("#amt").value);
  if(!isPhone(phone))return fail("Enter a 9-digit number starting with 0.");
  if(amount<100)return fail("Enter at least NLe 1.");
  const r=await server({action:"deposit_start",phone,amount},true);
  if(r.signout)return expire();if(r.error)return fail(r.error);
  if(me&&p.dataset.name==="deposit")depositWait(r,phone,amount)})};
 checkDeposits();
}
function depositWait({id,ussd,network},phone,amount){
 const p=page("Dial to pay",`<div class="card ussd"><small>On ${esc(phone)}${network?" ("+esc(network)+")":""}, dial</small><b>${esc(ussd)}</b><small>to pay ${le(amount)}. The code works for 15 minutes.</small></div>
  <a class="btn" href="tel:${esc(encodeURIComponent(ussd))}">Open dialer</a><button type="button" class="btn alt" data-copyussd>Copy code</button>
  <div class="waiting" role="status"><div class="spinner"></div><span id="dstate">Waiting for your payment…</span></div>`);
 const mine=p.dataset.name="wait-"+id;
 p.onclick=e=>{if(e.target.closest("[data-back]")){p.dataset.name="";back()}
  if(e.target.closest("[data-copyussd]"))navigator.clipboard?.writeText(ussd).then(()=>toast("Code copied"),()=>toast("The code is "+ussd))};
 const open=()=>me&&p.dataset.name===mine&&!p.classList.contains("off");
 const poll=async()=>{
  if(!open())return;
  const old=me.bal,state=(await checkDeposits())[id];
  if(!open())return;
  if(state==="completed"){p.dataset.name="";return complete("Mobile money deposit",amount,old)}
  if(state==="failed"){$("#dstate").textContent="This code expired or was cancelled. Go back and try again.";p.querySelector(".waiting .spinner").remove();return}
  setTimeout(poll,5000);
 };
 setTimeout(poll,5000);
}
/* the server asks Monime, then we refresh the balance if anything changed */
async function checkDeposits(){
 const r=await server({action:"deposit_check"},true),done=r.deposits||{};
 if(me&&Object.keys(done).length){await act("state");if(me)render(false)}
 return done;
}

/* ---------- withdraw to a mobile money number (Monime payout) ---------- */
function withdrawPage(other=false){
 let net=NETWORKS[0][1],wname="",wtimer;
 const p=page(other?"Send money":"Withdraw",`<form class="col" novalidate>
  ${other?sendTabs("momo"):""}
  <div class="pills">${NETWORKS.map(([n,id],i)=>`<button type="button" class="pill ${i?"":"on"}" data-net="${id}">${provider(n)}${n}</button>`).join("")}</div>
  <div>${field("wphone",other?"Recipient's mobile money number":"Mobile money number",`inputmode="numeric" maxlength="9" ${other?`placeholder="e.g. 076000000"`:`value="${esc(me.phone)}"`}`)}<small id="wnet" aria-live="polite"></small></div>
  ${field("amt","Amount (NLe)",`class="big" inputmode="decimal" placeholder="0.00"`)}
  <div class="pills">${[20,50,100,500].map(v=>`<button type="button" class="pill" data-v="${v}">${v}</button>`).join("")}</div>
  <div><small>Available: ${le(me.bal)}. Fee: ${WITHDRAW_FEE*100}%</small>${ERR}</div><button class="btn">Continue</button></form>`);
 p.onclick=e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if("back"in d)back();
  if(d.tab==="slpay")pay("send");
  if(d.net){net=d.net;p.querySelectorAll("[data-net]").forEach(x=>x.classList.toggle("on",x===b))}
  if(d.v)$("#amt").value=d.v};
 const wsync=()=>{const v=$("#wphone").value.trim(),n=netOf(v),hit=NETWORKS.find(x=>x[0]===n);
  $("#wnet").innerHTML=netLine(n,n?n+" number":isPhone(v)?"Network not recognised. Choose it above.":"");
  if(hit){net=hit[1];p.querySelectorAll("[data-net]").forEach(x=>x.classList.toggle("on",x.dataset.net===hit[1]))}
  if(other){clearTimeout(wtimer);wname="";
   if(isPhone(v)&&v!==me.phone)wtimer=setTimeout(async()=>{const r=await act("lookup",{to:v});
    if(!$("#wphone")||$("#wphone").value.trim()!==v||r.error)return;wname=r.name||"";
    $("#wnet").innerHTML=netLine(n,r.name?`You are about to send money to ${r.name} on ${n||"mobile money"}`:`${n?n+" number. ":""}Not an SL Pay user, so no name is shown. Check the number.`)},350)}};
 p.oninput=e=>{if(e.target.id==="wphone")wsync()};wsync();
 p.onsubmit=e=>{e.preventDefault();
  const phone=$("#wphone").value.trim(),amt=cents($("#amt").value),fee=Math.round(amt*WITHDRAW_FEE);
  if(me.frozen)return fail("Your account is frozen.");
  if(!isPhone(phone))return fail("Enter a 9-digit number starting with 0.");
  if(other&&phone===me.phone)return fail("Use Withdraw to move money to your own number.");
  if(netOf(phone)==="Qcell")return fail("Qcell numbers cannot receive mobile money yet.");
  if(amt<100)return fail("Enter an amount of at least NLe 1.");
  if(amt>(tier()===2?5000000:500000))return fail(tier()===2?"The limit is NLe 50,000 at a time.":"Tier 1 limit is NLe 5,000. Verify your identity in Settings.");
  if(amt+fee>me.bal)return fail("Not enough balance for this amount and fee.");
  const label=NETWORKS.find(x=>x[1]===net)[0];
  document.activeElement.blur();
  sheet(`<h2>Confirm</h2>${kv("Details",(other?"Send to ":"Withdraw to ")+label)}${other?kv("Recipient",wname||"Not an SL Pay user"):""}${kv("Number",phone)}${kv("Amount",le(amt))}${kv("Fee",le(fee))}${kv("Total",le(amt+fee))}
   <button class="btn" id="ok" style="margin-top:16px">Confirm with PIN</button><button class="btn alt" style="margin-top:10px" id="cancel">Cancel</button>`);
  $("#cancel").onclick=closeSheet;
  $("#ok").onclick=()=>askPay("Enter your PIN","Approve "+le(amt+fee),async pin=>{
   const old=me.bal,r=await server({action:"withdraw_start",phone,provider:net,amount:amt,pin,send:other},true);
   if(r.signout){closePin();expire();return}
   if(r.error)return r.error;
   await act("state");closePin();complete((other?"Sent to "+(wname||phone):"Withdrawal to "+phone),amt,old);
   setTimeout(checkWithdrawals,6000);
  },true);
 };
}
/* the server asks Monime; a failed payout puts the money back in the wallet */
async function checkWithdrawals(){
 const r=await server({action:"withdraw_check"},true),done=r.withdrawals||{};
 if(me&&Object.keys(done).length){await act("state");if(me)render(false);if(Object.values(done).includes("failed"))toast("A withdrawal failed and the money was returned.")}
 return done;
}

/* ---------- school fees ---------- */
const API_BASE=CONFIG.url+"/functions/v1/school-api/v1";
const DOCS="https://github.com/baklash14-creator/sl-pay/blob/main/docs/school-api.md";
const copyText=async t=>{try{await navigator.clipboard.writeText(t);toast("Copied")}catch(e){toast("Press and hold the text to copy it")}};
/* a school fee link (…#pay=CODE) is kept until the person is signed in, then opens the payment */
let pendingPay=(/^#pay=([A-Za-z0-9]{8})$/.exec(location.hash)||[])[1]?.toUpperCase()||"";
if(pendingPay)try{history.replaceState(null,"",location.pathname+location.search)}catch(e){}
const openPendingPay=()=>{if(pendingPay&&me){const c=pendingPay;pendingPay="";setTimeout(()=>schoolPayPage(c),900)}};

/* parent: type the code the school gave you, check who and what it is for, pay with your PIN */
function schoolPayPage(prefill=""){
 const p=page("Pay school fees",`<form class="col" novalidate>
  <small>Type the code from the school. It has 8 letters and numbers.</small>
  ${field("scode","Fee code",`maxlength="8" autocapitalize="characters" placeholder="e.g. K7M2QX9P" value="${esc(prefill)}"`)}
  <div id="sinfo" aria-live="polite"></div>${ERR}<button class="btn" id="snext" disabled>Continue</button>
  <button type="button" class="btn alt" data-scan>Scan the school's QR code</button></form>`);
 p.addEventListener("click",e=>{if(e.target.closest("[data-scan]"))scanPage()});
 let inv=null,seq=0;
 const look=async()=>{
  const code=$("#scode").value.trim().toUpperCase();inv=null;$("#snext").disabled=true;
  if(!/^[A-Z0-9]{8}$/.test(code)){$("#sinfo").innerHTML="";return}
  const n=++seq,r=await server({action:"school_lookup",code},true);
  if(n!==seq||!$("#sinfo"))return;
  if(r.signout)return expire();
  if(r.error){$("#sinfo").innerHTML=`<div class="err">${esc(r.error)}</div>`;return}
  inv=r.invoice;
  $("#sinfo").innerHTML=`<div class="card">${kv("School",inv.school)}${kv("Student",inv.student_name)}${inv.description?kv("For",inv.description):""}${kv("Amount",le(inv.amount))}${inv.status==="pending"?"":kv("Status",inv.status==="paid"?"Already paid":"Cancelled by the school")}</div>`;
  $("#snext").disabled=inv.status!=="pending";
 };
 p.oninput=e=>{if(e.target.id==="scode"){e.target.value=e.target.value.toUpperCase();look()}};
 if(prefill)look();
 p.onsubmit=e=>{e.preventDefault();
  if(!inv||inv.status!=="pending")return fail("Enter a valid fee code.");
  if(me.frozen)return fail("Your account is frozen.");
  if(inv.amount>(tier()===2?5000000:500000))return fail(tier()===2?"The limit is NLe 50,000 at a time.":"Tier 1 limit is NLe 5,000. Verify your identity in Settings.");
  if(inv.amount>me.bal)return fail("Not enough balance. Add money first.");
  document.activeElement.blur();
  sheet(`<h2>Confirm</h2>${kv("School",inv.school)}${kv("Student",inv.student_name)}${kv("Amount",le(inv.amount))}${kv("Fee",le(0))}${kv("Total",le(inv.amount))}
   <button class="btn" id="ok" style="margin-top:16px">Confirm with PIN</button><button class="btn alt" style="margin-top:10px" id="cancel">Cancel</button>`);
  $("#cancel").onclick=closeSheet;
  $("#ok").onclick=()=>askPay("Enter your PIN","Approve "+le(inv.amount),async pin=>{
   const old=me.bal,r=await server({action:"school_pay",code:inv.code,pin},true);
   if(r.signout){closePin();expire();return}
   if(r.error)return r.error;
   await act("state");closePin();complete(r.title,r.amount,old);
  },true);
 };
}

/* school owner: register the school, then one dashboard with tabs:
   Overview (keys, webhook, alerts), Requests (every API call), Students, Webhooks (deliveries) and Sandbox (test mode) */
let schoolTab="overview";
async function schoolPage(fresh){
 if(!fresh)page("School payments",`<small>Loading…</small>`);
 const r=await server({action:"school_state"},true);
 if(r.signout)return expire();
 if(r.error)return toast(r.error);
 if(!me)return;
 if(!r.school){
  const p=page("School payments",`<form class="col" novalidate><p>Collect school fees through SL Pay. Register your school, get an API key, and your school's system can ask parents to pay by code. The money lands in your wallet.</p>
   ${field("sname","School name",`maxlength="60" placeholder="e.g. Bakarr Memorial School"`)}<small>You need a confirmed email to register a school.</small>${ERR}<button class="btn">Register school</button></form>`);
  p.onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector(".btn");b.disabled=true;
   const r=await server({action:"school_create",name:$("#sname").value.trim()},true);
   if(r.signout)return expire();
   if(r.error){b.disabled=false;return fail(r.error)}
   schoolPage(true)};
  return;
 }
 const TABS=[["overview","Overview"],["requests","Requests"],["students","Students"],["hooks","Webhooks"],["sandbox","Sandbox"]];
const fill=n=>({alerts:[],test_invoices:[],...n,keys:(n.keys||[]).map(k=>({test:false,...k})),stats:{calls_today:0,errors_today:0,...n.stats}});
 let S=fill(r),tab=TABS.some(t=>t[0]===schoolTab)?schoolTab:"overview",R={rows:[],errors:false,more:false,loaded:false},ST=null,DL=null;
 const s=S.school;s.alerts_on=s.alerts_on!==false;
 const chip=(ok,t)=>`<span class="${ok?"ok":"bad"}">${esc(t)}</span>`,
  amt=n=>le(+n);
 const p=page("School payments",`<div class="card"><b>${esc(s.name)}</b><small>Fees paid by parents go into your wallet.</small></div>
  <div class="tabs">${TABS.map(([k,l])=>`<button type="button" class="pill${k===tab?" on":""}" data-stab="${k}">${l}</button>`).join("")}</div>
  <div id="stab" class="col"></div>${ERR}`);

 /* ----- the tabs ----- */
 const overview=()=>{const st=S.stats,stat=(l,v)=>`<div class="card"><small>${l}</small><div class="amt">${v}</div></div>`,live=S.keys.filter(k=>!k.test);
  return `<div class="stats">${stat("Fees received",amt(st.paid_total))}${stat("Fees paid",st.paid_count)}${stat("Waiting to pay",st.pending_count)}${stat("API calls today",st.calls_today+(+st.errors_today?` · ${st.errors_today} failed`:""))}</div>
  <h3>API keys</h3>
  ${live.map(k=>`<div class="card"><div class="top"><span style="flex:1;min-width:0"><b>${esc(k.label)}</b><br><small>slp_live_…${esc(k.hint)} · ${k.last_used_at?"used "+when(k.last_used_at):"never used"}</small></span><button type="button" class="pill" data-revoke="${k.id}">Revoke</button></div></div>`).join("")||"<small>No keys yet. Make one and give it to whoever runs your school's fee system.</small>"}
  <button type="button" class="btn alt" data-newkey="live">Create API key</button>
  <h3>Payment alerts (webhook)</h3>
  <small>We send each paid fee to this address, so your system can mark the student as paid.</small>
  ${field("hook","Webhook address",`inputmode="url" placeholder="https://school.edu.sl/slpay-webhook" value="${esc(s.webhook_url||"")}"`)}
  <div class="pills"><button type="button" class="pill" data-savehook>Save</button><button type="button" class="pill" data-copy="${esc(s.webhook_secret)}">Copy signing secret</button></div>
  <h3>Email alerts</h3>
  <div class="card"><div class="top"><span style="flex:1;min-width:0"><b>${s.alerts_on?"On":"Off"}</b><br><small>We email you if your API calls keep failing, or a key is used from a new address.</small></span><button type="button" class="pill" data-alerts="${s.alerts_on?0:1}">${s.alerts_on?"Turn off":"Turn on"}</button></div></div>
  ${S.alerts.map(a=>`<small>${a.kind==="new_ip"?"New address "+esc(a.ref||""):"Calls failing"} · ${when(a.time)}</small>`).join("")}
  <h3>Connect your system</h3>
  <div class="card"><small>API address</small><b style="word-break:break-all">${esc(API_BASE)}</b><div class="pills"><button type="button" class="pill" data-copy="${esc(API_BASE)}">Copy</button><a class="pill" href="${DOCS}" target="_blank" rel="noopener">Read the guide</a></div></div>
  <h3>Latest fee requests</h3>
  ${S.invoices.slice(0,15).map(i=>`<div class="card"><div class="top"><span style="flex:1;min-width:0"><b>${esc(i.student_name)}</b><br><small>${esc(i.student_id)} · code ${esc(i.code)}${i.description?" · "+esc(i.description):""}</small></span><span class="end"><span class="money">${amt(i.amount)}</span><small class="${i.status==="paid"?"ok":""}">${i.status==="paid"?"Paid "+when(i.paid_at):i.status==="cancelled"?"Cancelled":"Waiting"}</small>${i.status==="pending"?`<button type="button" class="pill" data-feeqr="${esc(i.code)}">QR code</button>`:""}</span></div></div>`).join("")||"<small>Nothing yet. Fee requests made by your system show here.</small>"}
  ${S.invoices.length>15?"<small>Open Students for totals per student.</small>":""}`};

 const requests=()=>`<div class="pills"><button type="button" class="pill${R.errors?"":" on"}" data-rf="all">All calls</button><button type="button" class="pill${R.errors?" on":""}" data-rf="err">Errors only</button><button type="button" class="pill" data-refresh>Refresh</button></div>
  ${R.rows.map(q=>`<button type="button" class="card rowbtn" data-req="${q.id}"><div class="top"><span style="flex:1;min-width:0"><b>${esc(q.method)} ${esc(q.path)}</b><br><small>${when(q.time)} · ${q.key?esc(q.key)+(q.test?" (test)":""):"unknown key"}${q.detail?" · "+esc(q.detail):""}</small></span>${chip(q.status<400,q.status)}</div></button>`).join("")||`<small>${R.errors?"No failed calls. Good.":"No calls yet. They show here as soon as your system uses a key."}</small>`}
  ${R.more?`<button type="button" class="btn alt" data-more>Show older</button>`:""}<small>Calls are kept for 30 days. Tap one for details.</small>`;

 const studentList=q=>{const t=q.trim().toLowerCase(),rows=ST.students.filter(x=>!t||x.name.toLowerCase().includes(t)||x.student_id.toLowerCase().includes(t));
  return rows.map(x=>`<div class="card"><div class="top"><span style="flex:1;min-width:0"><b>${esc(x.name)}</b><br><small>${esc(x.student_id)} · paid ${amt(x.paid_total)}${x.last_paid_at?" · last "+when(x.last_paid_at):""}</small></span>${+x.pending_total?`<span class="end"><span class="money">${amt(x.pending_total)}</span><small>waiting to pay</small></span>`:chip(true,"Paid up")}</div></div>`).join("")||"<small>No students match.</small>"};
 const students=()=>{const mx=Math.max(1,...ST.days.map(d=>+d.total)),sum=ST.days.reduce((a,d)=>a+ +d.total,0),
  owed=ST.students.reduce((a,x)=>a+ +x.pending_total,0);
  const bars=ST.days.map((d,i)=>{const h=Math.round(54*(+d.total)/mx);return `<rect x="${i*20+2}" y="${62-Math.max(h,2)}" width="16" height="${Math.max(h,2)}" rx="3" fill="var(--green)" opacity="${+d.total?1:.25}"><title>${esc(d.day)}: ${amt(d.total)}</title></rect>`}).join("");
  return `<div class="stats"><div class="card"><small>Paid, last 14 days</small><div class="amt">${amt(sum)}</div></div><div class="card"><small>Still waiting</small><div class="amt">${amt(owed)}</div></div></div>
  <div class="card"><svg viewBox="0 0 280 64" width="100%" role="img" aria-label="Fees paid each day, last 14 days">${bars}</svg><small>Each bar is one day, oldest on the left.</small></div>
  <input id="sq" type="search" placeholder="Search name or student id" aria-label="Search students" autocomplete="off">
  <div id="slist" class="col">${studentList("")}</div>${ST.students.length>=200?"<small>Showing the 200 most recent students.</small>":""}`};

 const hooks=()=>`<div class="card"><small>Webhook address</small><b style="word-break:break-all">${esc(s.webhook_url||"Not set yet. Add one in Overview.")}</b></div>
  <small>Every attempt to tell your system about a paid fee. A failed alert never cancels the payment: your system can always ask the API.</small>
  ${DL.rows.map(d=>`<div class="card"><div class="top"><span style="flex:1;min-width:0"><b>${esc(d.student_name||"Fee request")}</b>${d.test?" <small>(test)</small>":""}<br><small>${when(d.time)} · ${d.code?"code "+esc(d.code)+" · ":""}try ${d.attempt}${d.ok?" · HTTP "+d.http_status:d.error?" · "+esc(d.error):""}</small></span><span class="end">${chip(d.ok,d.ok?"Delivered":"Failed")}${d.invoice_id?`<button type="button" class="pill" data-resend="${d.invoice_id}">Resend</button>`:""}</span></div></div>`).join("")||"<small>Nothing sent yet. An alert is sent each time a parent pays.</small>"}`;

 const sandbox=()=>{const tk=S.keys.filter(k=>k.test);
  return `<div class="card"><b>Test mode</b><small>Try your integration without real money. A test key works like a normal key, but its fee requests are separate, nobody can pay them, and no money moves. Press "Simulate payment" to see your webhook fire.</small></div>
  <h3>Test keys</h3>
  ${tk.map(k=>`<div class="card"><div class="top"><span style="flex:1;min-width:0"><b>${esc(k.label)}</b><br><small>slp_test_…${esc(k.hint)} · ${k.last_used_at?"used "+when(k.last_used_at):"never used"}</small></span><button type="button" class="pill" data-revoke="${k.id}">Revoke</button></div></div>`).join("")||"<small>No test keys yet.</small>"}
  <button type="button" class="btn alt" data-newkey="test">Create test key</button>
  <h3>Test fee requests</h3>
  ${S.test_invoices.map(i=>`<div class="card"><div class="top"><span style="flex:1;min-width:0"><b>${esc(i.student_name)}</b><br><small>${esc(i.student_id)} · code ${esc(i.code)} · ${amt(i.amount)}</small></span>${i.status==="pending"?`<button type="button" class="pill" data-simpay="${i.id}">Simulate payment</button>`:chip(i.status==="paid","Test "+i.status)}</div></div>`).join("")||"<small>None yet. Create one with a test key.</small>"}`};

 /* ----- loading ----- */
 const loadReq=async reset=>{
  const q=await server({action:"school_requests",errors:R.errors,limit:30,before:reset||!R.rows.length?undefined:R.rows[R.rows.length-1].id},true);
  if(q.signout)return expire();
  if(q.error)return toast(q.error);
  R.rows=reset?q.rows:R.rows.concat(q.rows);R.more=q.rows.length===30;R.loaded=true;
 };
 const reload=async()=>{const n=await server({action:"school_state"},true);if(n.signout)return expire();if(n.error)return toast(n.error);S=fill(n);Object.assign(s,n.school);s.alerts_on=s.alerts_on!==false;show(tab)};
 const show=async k=>{
  tab=schoolTab=k;
  p.querySelectorAll("[data-stab]").forEach(b=>b.classList.toggle("on",b.dataset.stab===k));
  const box=()=>$("#stab");
  if(k==="overview")box().innerHTML=overview();
  else if(k==="sandbox")box().innerHTML=sandbox();
  else{
   box().innerHTML="<small>Loading…</small>";
   if(k==="requests"){await loadReq(true);if(tab===k&&box())box().innerHTML=requests()}
   if(k==="students"){const q=await server({action:"school_students"},true);if(q.signout)return expire();if(q.error)return toast(q.error);ST=q;if(tab===k&&box())box().innerHTML=students()}
   if(k==="hooks"){const q=await server({action:"school_deliveries"},true);if(q.signout)return expire();if(q.error)return toast(q.error);DL=q;if(tab===k&&box())box().innerHTML=hooks()}
  }
 };

 /* ----- actions ----- */
 const keySheet=key=>{sheet(`<h2>Your API key</h2><p><b>Copy it now.</b> For safety it is shown only this once. Anyone with this key can create fee requests for your school.</p>
   <div class="card"><b style="word-break:break-all;user-select:all">${esc(key)}</b></div>
   <button class="btn" id="kcopy" style="margin-top:16px">Copy key</button><button class="btn alt" style="margin-top:10px" id="kdone">I saved it</button>`);
  $("#kcopy").onclick=()=>copyText(key);$("#kdone").onclick=()=>{closeSheet();reload()}};
 const newKey=mode=>{
  sheet(`<h2>${mode==="test"?"New test key":"New API key"}</h2><small>Name it after where it will be used, so you can revoke it later.</small>${field("klabel","Key name",`maxlength="30" placeholder="${mode==="test"?"Testing":"Fee system"}"`)}
   <button class="btn" id="kgo" style="margin-top:16px">Continue</button><button class="btn alt" style="margin-top:10px" id="kno">Cancel</button>`);
  $("#kno").onclick=closeSheet;
  $("#kgo").onclick=async()=>{const label=$("#klabel").value.trim();if(!label)return toast("Give the key a name");
   if(mode==="test"){const r=await server({action:"school_key_new",label,mode:"test"},true);
    if(r.signout){closeSheet();return expire()}
    if(r.error)return toast(r.error);
    closeSheet();return keySheet(r.key)}
   askPin("Enter your PIN","Create the key “"+label+"”",async pin=>{
    const r=await server({action:"school_key_new",label,pin,mode:"live"},true);
    if(r.signout){closePin();expire();return}
    if(r.error)return r.error;
    closePin();keySheet(r.key)},true)};
 };
 const revoke=id=>askPin("Enter your PIN","Revoke this key. Systems using it stop working.",async pin=>{
  const r=await server({action:"school_key_revoke",id,pin},true);
  if(r.signout){closePin();expire();return}
  if(r.error)return r.error;
  closePin();toast("Key revoked");closeSheet();await reload();if(tab==="requests"){await loadReq(true);if($("#stab"))$("#stab").innerHTML=requests()}},true);
 const reqSheet=q=>{
  sheet(`<h2>${esc(q.method)} ${esc(q.path)}</h2>${kv("Result",q.status+(q.status<400?" OK":" failed"))}${kv("Time",when(q.time))}${kv("Key",q.key?q.key+" (…"+q.hint+")"+(q.test?", test":"")+(q.revoked?", revoked":""):"Unknown")}${q.ip?kv("Address",q.ip):""}${q.detail?kv("Note",q.detail):""}
   ${q.key_id&&!q.revoked?`<button class="btn" id="rv" style="margin-top:16px;background:var(--red)">Revoke this key</button>`:""}<button class="btn alt" style="margin-top:10px" id="cl">Close</button>`);
  $("#cl").onclick=closeSheet;if($("#rv"))$("#rv").onclick=()=>revoke(q.key_id)};

 p.onclick=async e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if("back"in d)return back();
  if(d.stab)return show(d.stab);
  if(d.copy)return copyText(d.copy);
  if("savehook"in d){b.disabled=true;const r=await server({action:"school_webhook",url:$("#hook").value.trim()},true);b.disabled=false;
   if(r.signout)return expire();if(r.error)return fail(r.error);s.webhook_url=$("#hook").value.trim()||null;toast(s.webhook_url?"Webhook saved":"Webhook removed");return}
  if(d.alerts!==undefined){const on=d.alerts==="1",r=await server({action:"school_alerts",on},true);
   if(r.signout)return expire();if(r.error)return fail(r.error);s.alerts_on=on;return show("overview")}
  if(d.newkey)return newKey(d.newkey);
  if(d.revoke)return revoke(d.revoke);
  if(d.rf){R.errors=d.rf==="err";await loadReq(true);if(tab==="requests")$("#stab").innerHTML=requests();return}
  if("refresh"in d){await loadReq(true);if(tab==="requests")$("#stab").innerHTML=requests();return}
  if("more"in d){b.disabled=true;await loadReq(false);if(tab==="requests")$("#stab").innerHTML=requests();return}
  if(d.feeqr){const i=S.invoices.find(x=>x.code===d.feeqr);if(i)feeQrSheet(i,s.name);return}
  if(d.req){const q=R.rows.find(x=>String(x.id)===d.req);if(q)reqSheet(q);return}
  if(d.resend){b.disabled=true;const r=await server({action:"school_resend",id:d.resend},true);
   if(r.signout)return expire();if(r.error){b.disabled=false;return fail(r.error)}
   toast("Sent again");setTimeout(()=>{if(tab==="hooks")show("hooks")},2500);return}
  if(d.simpay){b.disabled=true;const r=await server({action:"school_test_pay",id:d.simpay},true);
   if(r.signout)return expire();if(r.error){b.disabled=false;return fail(r.error)}
   toast(s.webhook_url?"Marked paid. Your webhook was sent.":"Marked paid. Set a webhook address to receive the alert.");return reload()}
 };
 p.oninput=e=>{if(e.target.id==="sq"&&ST)$("#slist").innerHTML=studentList(e.target.value)};
 show(tab);
}

/* ---------- savings ---------- */
function newGoal(){
 const p=page("New goal",`<form class="col" novalidate>${field("gname","What are you saving for?",`maxlength="30" placeholder="e.g. School fees"`)}${field("gtarget","Target (NLe)",`inputmode="decimal"`)}${ERR}<button class="btn">Create goal</button></form>`);
 p.onsubmit=e=>{e.preventDefault();working(e.target,async()=>{const name=$("#gname").value.trim(),amt=cents($("#gtarget").value);
  if(!name)return fail("Give your goal a name.");if(amt<100)return fail("Enter a target of at least NLe 1.");
  const r=await act("goal_create",{name,amt});if(!me)return;if(r.error)return fail(r.error);render(false);savingsPage()})};
}
function moveGoal(g,dir){
 if(me.frozen)return toast("Your account is frozen.");
 const put=dir==="put";
 const p=page(put?"Add to savings":"Take out",`<form class="col" novalidate><p style="margin:0"><b>${esc(g.name)}</b><br><small>${put?"Wallet: "+le(me.bal):"Saved: "+le(g.saved)}</small></p>${field("amt","Amount (NLe)",`class="big" inputmode="decimal" placeholder="0.00"`)}${ERR}<button class="btn">${put?"Save it":"Move to wallet"}</button></form>`);
 p.onsubmit=e=>{e.preventDefault();const amt=cents($("#amt").value);
  if(amt<100)return fail("Enter at least NLe 1.");
  if(amt>(put?me.bal:g.saved))return fail("That is more than you have.");
  document.activeElement.blur();
  const reached=put&&g.saved<g.target&&g.saved+amt>=g.target;
  pinDo((put?"Save ":"Take out ")+le(amt),"goal_move",{id:g.id,opt:dir,amt},()=>{
   if(reached)confetti($("#app"));render(false);savingsPage();toast(reached?"Goal reached: "+g.name:put?"Money saved":"Moved to wallet")});
 };
}

/* ---------- account changes ---------- */
function changePassword(){
 const p=page("Change password",`<form class="col" novalidate>${field("old","Current password",`type="password"`)}${field("pw","New password",`type="password"`)}${ERR}<button class="btn">Save</button></form>`);
 p.onsubmit=e=>{e.preventDefault();working(e.target,async()=>{const password=$("#old").value,next=$("#pw").value;
  if(next.length<6)return fail("Use at least 6 characters.");
  const r=await server({action:"change_password",password,next},true);
  if(r.signout)return expire();if(r.error)return fail(r.error);
  setSession(r.session);back();toast("Password changed")})};
}
const changePin=()=>askPin("Current PIN","Confirm it is you",async old=>{
 const r=await act("check_pin",{pin:old});if(r.error)return r.error;
 askPin("New PIN","Choose 4 digits",async pin=>{
  const s=await act("change_pin",{pin:old,new:pin});if(s.error)return s.error;
  closePin();render(false);toast("PIN changed")})},true);

/* ---------- fingerprint / Face ID (WebAuthn) ----------
   The phone checks the fingerprint or face. The server checks the phone's signature, then gives the app a one-use
   approval that stands in for the PIN ("bio:<token>"). The PIN always works as well. */
const PK_OK=!!(window.PublicKeyCredential&&navigator.credentials&&window.isSecureContext);
const b64=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const unb64=t=>Uint8Array.from(atob(t.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0)).buffer;
const bioId=()=>PK_OK&&(me?.phone||db.last)&&db.bio?.[me?.phone||db.last]||null;   // the passkey saved on this phone
const forgetBio=()=>{if(db.bio){delete db.bio[me?.phone||db.last];save()}};
const pk=(action,extra)=>server({action,host:location.hostname,...extra},true);
const keyList=l=>(l||[]).map(c=>({type:"public-key",id:unb64(c.id),transports:c.transports||undefined}));
const deviceLabel=()=>{const u=navigator.userAgent;return /iPhone/.test(u)?"iPhone":/iPad/.test(u)?"iPad":/Android/.test(u)?"Android phone":/Mac/.test(u)?"Mac":/Windows/.test(u)?"Windows PC":"This device"};
/* ask for the fingerprint. purpose "pay" gives a token in place of the PIN, "unlock" just says ok */
async function pkAsk(purpose){
 const o=await pk("pk_auth_options");
 if(o.error||o.signout)return o;
 const p=o.options;let cred;
 try{cred=await navigator.credentials.get({publicKey:{challenge:unb64(p.challenge),rpId:p.rpId,timeout:p.timeout,userVerification:"required",allowCredentials:keyList(p.allowCredentials)}})}
 catch(e){return e.name==="NotAllowedError"||e.name==="AbortError"?{error:"Cancelled.",cancelled:true}:{error:"Fingerprint is not working on this phone. Use your PIN."}}
 const r=cred.response;
 return pk("pk_auth_verify",{purpose,response:{id:cred.id,rawId:b64(cred.rawId),type:cred.type,clientExtensionResults:cred.getClientExtensionResults(),authenticatorAttachment:cred.authenticatorAttachment,
  response:{clientDataJSON:b64(r.clientDataJSON),authenticatorData:b64(r.authenticatorData),signature:b64(r.signature),userHandle:r.userHandle?b64(r.userHandle):undefined}}});
}
/* on the PIN screen: the fingerprint answers in place of the 4 digits */
let bioBusy=false;
async function bioTry(){
 const check=onPin;if(!check||!bioId()||bioBusy)return;
 bioBusy=true;const msg=$("#lockmsg").textContent;$("#lockmsg").textContent="Touch the fingerprint sensor or look at the screen";
 const r=await pkAsk("pay");bioBusy=false;
 if(onPin!==check)return;
 if(r.signout){closePin();expire();return}
 if(r.none){forgetBio();$("#pinbio").hidden=true}
 if(!r.token){$("#lockmsg").textContent=r.cancelled||r.none?msg:(r.error||msg);if(r.error&&!r.cancelled&&!r.none)shake($("#dots"));return}
 $("#lockmsg").textContent="Checking…";
 const err=await check("bio:"+r.token);
 if(err&&onPin===check){$("#lockmsg").textContent=err;shake($("#dots"))}
}
$("#pinbio").onclick=bioTry;
/* turn it on for this phone (needs the PIN) */
async function bioEnable(){
 if(!PK_OK||!(await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable?.().catch(()=>false)))return toast("Set up a fingerprint or Face ID in this phone's settings first.");
 askPin("Enter your PIN","Turn on fingerprint or Face ID",async pin=>{
  const o=await pk("pk_reg_options",{pin});
  if(o.signout){closePin();expire();return}
  if(o.error)return o.error;
  closePin();
  const p=o.options;let cred;
  try{cred=await navigator.credentials.create({publicKey:{rp:p.rp,user:{id:unb64(p.user.id),name:p.user.name,displayName:p.user.displayName},challenge:unb64(p.challenge),pubKeyCredParams:p.pubKeyCredParams,timeout:p.timeout,attestation:"none",excludeCredentials:keyList(p.excludeCredentials),authenticatorSelection:p.authenticatorSelection}})}
  catch(e){return toast(e.name==="NotAllowedError"?"Cancelled. Fingerprint login is still off.":e.name==="InvalidStateError"?"This phone is already set up.":"Could not set up fingerprint login on this phone.")}
  const r=cred.response,v=await pk("pk_reg_verify",{label:deviceLabel(),response:{id:cred.id,rawId:b64(cred.rawId),type:cred.type,clientExtensionResults:cred.getClientExtensionResults(),authenticatorAttachment:cred.authenticatorAttachment,
   response:{clientDataJSON:b64(r.clientDataJSON),attestationObject:b64(r.attestationObject),transports:r.getTransports?.()||[]}}});
  if(v.signout)return expire();
  if(v.error)return toast(v.error);
  (db.bio||={})[me.phone]=v.id;save();render(false);toast("Fingerprint login is on");bioSheet();
 });
}
/* Settings: the phones that can use it, with the PIN needed to remove one */
async function bioSheet(){
 if(!PK_OK)return toast("This browser cannot use fingerprint login.");
 const r=await pk("pk_status");
 if(r.signout)return expire(r.error);
 if(r.error)return toast(r.error);
 const here=bioId(),has=r.keys.some(k=>k.id===here);
 if(here&&!has){forgetBio()}
 sheet(`<h2>Fingerprint or Face ID</h2><p style="margin:0">Open SL Pay and approve payments with a touch. Your PIN always works too.</p>
  <div class="card" style="margin-top:12px">${r.keys.map(k=>`<div class="kv"><span>${esc(k.label)}${k.id===here?" (this phone)":""}<br><small>${k.last_used?"Used "+when(k.last_used):"Not used yet"}</small></span><button type="button" class="link" data-rm="${esc(k.id)}">Remove</button></div>`).join("")||"<small>No phones are set up yet.</small>"}</div>
  ${has?"":`<button class="btn" id="bioon" style="margin-top:14px">Turn on for this phone</button>`}
  <button class="btn alt" id="biox" style="margin-top:10px">Close</button>`);
 $("#biox").onclick=closeSheet;
 if(!has)$("#bioon").onclick=()=>{closeSheet();bioEnable()};
 $("#sheet").querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>askPin("Enter your PIN","Remove this phone from fingerprint login",async pin=>{
  const x=await pk("pk_remove",{id:b.dataset.rm,pin});
  if(x.signout){closePin();expire();return}
  if(x.error)return x.error;
  if(b.dataset.rm===here)forgetBio();
  closePin();render(false);toast("Phone removed");bioSheet()}));
}
/* the app opens locked on a phone that has it turned on */
function lockLayer(onOk){
 if($("#unlock"))return;
 const d=document.createElement("div");d.id="unlock";d.className="layer wipe";d.setAttribute("role","dialog");d.setAttribute("aria-label","SL Pay is locked");
 d.innerHTML=`<div class="logo">${EMBLEM}</div><h2>SL Pay is locked</h2><p style="margin:0;text-align:center">Use your fingerprint or Face ID to open it.</p><div class="err" aria-live="polite"></div><button type="button" class="btn" id="ulgo">Unlock</button><button type="button" class="link" id="ulout">Sign in another way</button>`;
 $("#app").append(d);
 let on=false;
 const go=async()=>{
  if(on)return;on=true;
  const r=await pkAsk("unlock");on=false;
  if(r.ok||r.none){if(r.none)forgetBio();d.remove();onOk();return}
  if(r.signout){d.remove();setSession(null);me=null;busy=false;login();return}
  if(!r.cancelled&&r.error){d.querySelector(".err").textContent=r.error;shake(d.querySelector(".err"))}
 };
 $("#ulgo").onclick=go;
 $("#ulout").onclick=()=>{d.remove();busy=false;logout()};
 setTimeout(go,300);
}
let hiddenAt=0;
document.addEventListener("visibilitychange",()=>{
 if(document.hidden){hiddenAt=Date.now();return}
 if(me&&bioId()&&hiddenAt&&Date.now()-hiddenAt>300000)lockLayer(()=>{});
});

/* ---------- clicks on home and tab bar ---------- */
$("#app").addEventListener("click",e=>{
 if(!me||!e.target.closest("#home, #nav"))return;
 const b=e.target.closest("button");if(!b)return;const d=b.dataset;
 if(d.go)d.go==="add"?depositPage():d.go==="cash"?withdrawPage():pay(d.go);
 if(d.bill)pay("bill","",d.bill);
 if("tickets"in d)ticketsPage();
 if("plinks"in d)linksPage();
 if("funds"in d)fundsPage();
 if("rewards"in d)rewardsPage();
 if(d.tab){tab=+d.tab;render();refresh()}
 if("qr"in d)qrPage();
 if("scan"in d)scanPage();
 if("hide"in d){hide=!hide;render(false)}
 if("poster"in d){sheet(`<img src="img/newyear-2027.jpg" width="1080" height="1080" alt="Happy New Year 2027 from all of us at SL Pay. May this New Year bring you good health, greater success, more opportunities and financial freedom." style="display:block;width:100%;height:auto;border-radius:12px"><button class="btn alt" style="margin-top:10px" id="close">Close</button>`);$("#close").onclick=closeSheet}
 if("update"in d)updateApp();
 if("details"in d)detailsPage();
 if("savings"in d)savingsPage();
 if("osusu"in d)osusuPage();
 if("request"in d)requestPage();
 if("history"in d){filter="All";historyPage()}
 if(d.payReq)payRequest(d.payReq);
 if(d.noReq){b.disabled=true;act("request_decline",{id:d.noReq}).then(r=>{if(r.error)toast(r.error);if(me)render(false)})}
 if("help"in d)helpPage();
 if("tier"in d)tierPage();
 if("invitefriends"in d)invitePage();
 if("forgotpin"in d)forgotPin();
 if("bio"in d)bioSheet();
 if("admin"in d)adminPage();
 if("push"in d)pushSheet();
 if("agentpage"in d)agentPage();
 if("agentcash"in d)agentCashPage();
 if("loans"in d)loansPage();
 if("fx"in d)fxPage();
 if("adminloans"in d)adminLoansPage();
 if("kyc"in d)kycPage();
 if("adminkyc"in d)adminKycPage();
 if("admintickets"in d)adminTicketsPage();
 if("school"in d)schoolPage();
 if("schoolpay"in d)schoolPayPage();
 if(d.legal)legalPage(d.legal);
 if("delete"in d)deleteAccount();
 if("logout"in d)logout();
 if(d.change)d.change==="pin"?changePin():changePassword();
 if("dark"in d){const on=b.getAttribute("aria-checked")!=="true";db.theme=on?"dark":"light";save();document.documentElement.dataset.theme=db.theme;render(false)}
 if("notes"in d){
  page("Notifications",me.notes.length?`<div class="list">${me.notes.map(n=>`<div class="row"><span class="ic">${icon(I.bell)}</span><span class="grow">${n.read?esc(n.msg):`<strong>${esc(n.msg)}</strong>`}<br><small>${when(n.at)}</small></span></div>`).join("")}</div>`:"<small>No notifications yet.</small>");
  act("notes_read").then(()=>{if(me)render(false)});
 }
 if(d.tx)receipt(d.tx);
});
/* pick up money and requests sent by other people */
let lastWd=0;
async function refresh(){
 if(!me||busy||document.hidden||onPin)return;
 if(Date.now()-lastWd>60000){lastWd=Date.now();checkWithdrawals()}
 const before=JSON.stringify(me),had=me.bal,r=await act("state");
 if(me&&!r.error&&JSON.stringify(me)!==before){
  render(false);if(me.bal>had){countTo(had);const n=me.notes.find(n=>!n.read);if(n)toast(n.msg)}}
}
setInterval(refresh,20000);
addEventListener("visibilitychange",refresh);
/* tap ripple */
addEventListener("pointerdown",e=>{
 const b=e.target.closest?.("#app button, #site .s-btn");if(!b||b.closest(".pad3"))return;
 const r=b.getBoundingClientRect(),s=document.createElement("span");s.className="ripple";s.style.cssText=`left:${e.clientX}px;top:${e.clientY}px`;
 document.body.append(s);setTimeout(()=>s.remove(),600);
});

if(db.theme)document.documentElement.dataset.theme=db.theme;
closePin();closeSheet();back();login();
/* already signed in on this phone? */
if(session){
 busy=true;
 const open=()=>{
  const d=document.createElement("div");d.className="layer wipe";d.setAttribute("role","status");d.innerHTML=`<div class="spinner"></div><h2>Opening SL Pay…</h2>`;$("#app").append(d);
  rpc("state").then(r=>{busy=false;d.remove();if(r.me)enter(r.me);else{if(r.signout)setSession(null);toast(r.error)}});
 };
 bioId()?lockLayer(open):open();   // a phone with fingerprint login on opens locked
}

/* ---------- website ---------- */
const site=$("#site");
const showSite=on=>{site.classList.toggle("gone",!on);site.inert=!on;$("#app").inert=on};
const PAGES=["home","about","personal","business","security","pricing","help","download"];
const seen=new IntersectionObserver(list=>list.forEach(x=>{if(x.isIntersecting){x.target.classList.add("shown");seen.unobserve(x.target)}}),{root:site,threshold:.12});
/* Each tab now has its own file in pages/ (pages/security.html ...). Old #security style links go there. */
function route(){
 const h=location.hash.slice(1),name="home";
 if(PAGES.includes(h)){location.replace("pages/"+h+".html");return}
 site.querySelectorAll(".s-nav nav a").forEach(a=>a.toggleAttribute("aria-current",a.getAttribute("href")==="#"+name));
 $(".s-nav").classList.remove("open");$("#menu").setAttribute("aria-expanded","false");
 site.scrollTo({top:0,behavior:"instant"});
 site.querySelectorAll(`.s-page[data-page="${name}"] .rv:not(.shown)`).forEach(x=>seen.observe(x));
}
addEventListener("hashchange",route);
/* The download offer. Not shown inside the Android app (a WebView says "; wv)"), an installed web app, or on iPhone. */
const inApp=/; wv\)/.test(navigator.userAgent)||matchMedia("(display-mode: standalone)").matches;
if(inApp||/iPhone|iPad|iPod/.test(navigator.userAgent)){
 site.querySelectorAll(".get-app").forEach(x=>x.remove());PAGES.splice(PAGES.indexOf("download"),1);
}else{
 let got=false;try{got=!!localStorage.getItem("slpay.gotapp")}catch(e){}
 if(got)$("#getcard").remove();
 /* after a download or ×, the card stays away; "Get the app" in the menu still works */
 const done=()=>{try{localStorage.setItem("slpay.gotapp","1")}catch(e){}$("#getcard")?.remove()};
 site.addEventListener("click",e=>{if(e.target.closest("[data-apk],#getclose"))setTimeout(done,300)});
}
$("#menu").onclick=()=>{const open=$(".s-nav").classList.toggle("open");$("#menu").setAttribute("aria-expanded",open)};
site.addEventListener("click",e=>{
 const a=e.target.closest('a[href^="#"]');
 if(a){const to=a.getAttribute("href");
  if(to.startsWith("#s-")){e.preventDefault();$(to).scrollIntoView()}
  else if(to===location.hash){e.preventDefault();route()}
  return}
 const b=e.target.closest("[data-start]");if(!b)return;
 showSite(false);if(!me&&!busy)b.dataset.start==="signup"?signup():login();
});
/* the contact form now lives on help/ and is handled by js/site.js */
$("#app").addEventListener("click",e=>{if(e.target.closest("[data-site]"))showSite(true)});
/* Login / Get Started on the other pages send people here as ?start=login or ?start=signup */
const startQ=new URLSearchParams(location.search).get("start");
if(startQ)history.replaceState(null,"",location.pathname+location.hash);
showSite(!pendingPay&&!inApp&&!startQ);
if(startQ&&!me&&!busy)startQ==="signup"?signup():login();
route();
