const $=s=>document.querySelector(s);
const icon=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const I={"help":"M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H4zM17 14h3v5h-3zM18 19c0 2-3 2-6 2","data":"M5 12.5a10 10 0 0 1 14 0M8 15.5a6 6 0 0 1 8 0M12 19h.01M2 9a14 14 0 0 1 20 0","ticket":"M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10","school":"M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5","tv":"M3 5h18v12H3zM8 21h8","grid":"M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z","more":"M5 12h.01M12 12h.01M19 12h.01","eye":"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6","down":"M12 5v14M6 13l6 6 6-6","up":"M12 19V5M6 11l6-6 6 6","wallet":"M4 7h14v3M4 7v12h16v-9H4M16 14h.01","card":"M3 6h18v12H3zM3 10h18","gov":"M3 10l9-6 9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18","water":"M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z","lock":"M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3","moon":"M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z","info":"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 11v6M12 7h.01","shield":"M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z","trash":"M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13","out":"M10 4H5v16h5M14 8l4 4-4 4M18 12H9","scan":"M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16","chart":"M4 19h16M6 15l4-5 4 3 5-7","gear":"M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",send:"M21 3 10 14M21 3l-7 18-4-7-7-4z",cash:"M3 7h18v10H3zM12 10v4M10 12h4",air:"M7 3h10v18H7zM11 18h2",bill:"M13 2 5 13h6l-1 9 9-12h-6z",add:"M12 5v14M5 12h14",shop:"M4 10h16l-2-6H6zM5 10v10h14V10M10 20v-5h4v5",in:"M17 7 7 17M7 8v9h9",qr:"M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 20h1",save:"M12 3a9 9 0 1 0 9 9M12 8a4 4 0 1 0 4 4M12 12l8-8",bell:"M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4",home:"M3 11 12 4l9 7M6 10v10h12V10",list:"M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",user:"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-5 15-5 16 0"};
const EMBLEM=`<svg viewBox="0 0 48 44" fill="none" xmlns="http://www.w3.org/2000/svg" class="emb" aria-hidden="true">  <path d="M13 6C9.5 6 7 8.5 7 12C7 16.2 11.4 18.2 21.5 19.6C32.6 21.1 40 23.8 40 31.5C40 36.7 35.6 39 29.5 39H12C8.8 39 7 37.2 7 34.4C7 31.8 9 30.2 12 30.2H27.2C29.4 30.2 30.8 29.1 30.8 27.5C30.8 25.4 27.6 24.4 19.8 23.3C10.2 21.9 7 18.4 7 12.6C7 8.4 10.2 6 15.8 6H33.5C36.4 6 38.2 7.8 38.2 10.4C38.2 13 36.2 14.5 33.2 14.5H16.5C14.2 14.5 13 13.3 13 11.4V6Z" fill="#00c878"/> <path d="M14 14.5H33C35.8 14.5 38 12.8 38 10.2C38 7.7 35.9 6 33 6H15.5C10.5 6 7 8.6 7 13C7 18.5 11.2 21.5 22 23C31.5 24.3 39.5 26.5 39.5 32.5C39.5 36.8 35.8 39 29.5 39H12C9.2 39 7.2 37.2 7.2 34.6C7.2 32.1 9.2 30.5 12 30.5H27.8C29.8 30.5 31.2 29.4 31.2 27.8C31.2 25.8 28.2 24.8 20.5 23.7C11 22.3 7.5 18.9 7.5 13.4C7.5 9.4 10.4 7.5 15.2 7.5H32.5" stroke="#8CFFD0" stroke-width="1.3" stroke-linecap="round" opacity="0.7"/> </svg>`;
const provider=n=>LOGOS[n]?`<img class="plogo" src="${LOGOS[n]}" alt="">`:"";
/* which provider a past payment was for, from its title */
const providerOf=t=>["air","data","bill"].includes(t.kind)?Object.keys(LOGOS).find(n=>t.title===n||t.title.startsWith(n+" ")):null;
const T={data:{title:"Buy data",to:"Phone number",ph:"076000000",fee:0,opts:["Orange","Africell","Qcell"]},
 send:{title:"Send money",to:"Receiver's phone number",ph:"076000000",fee:.01},
 cash:{title:"Cash out",to:"Agent code (6 digits)",ph:"123456",fee:.02},
 air:{title:"Buy airtime",to:"Phone number",ph:"076000000",fee:0,opts:["Orange","Africell","Qcell"]},
 bill:{title:"Pay bill",to:"Meter or account number",ph:"04123456789",fee:0,opts:["EDSA","Water","DSTV","School fees","GovPay","Ticket"]},
 shop:{title:"Pay merchant",to:"Merchant code (6 digits)",ph:"654321",fee:0},
 add:{title:"Add money",to:"Agent code (6 digits)",ph:"123456",fee:0}};
const ADMIN_PASSWORD="admin123"; // demo only: anything in front-end code can be read

/* ---------- storage ---------- */
let db={users:{},last:""};
try{const v=JSON.parse(localStorage.getItem("slpay.v2"));if(v&&v.users)db=v}catch(e){}
const save=()=>{try{localStorage.setItem("slpay.v2",JSON.stringify(db))}catch(e){}};
let me=null,tab=0,filter="All",hide=false;

/* ---------- helpers ---------- */
const le=c=>"NLe "+(c/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const when=t=>new Date(t).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const cents=raw=>/^\d+(\.\d{1,2})?$/.test(raw.trim())?Math.round(Number(raw)*100):0;
const isPhone=p=>/^0\d{8}$/.test(p);
const isIn=t=>t.kind==="in"||t.kind==="add";
const kv=(a,b)=>`<div class="kv"><span>${a}</span><span>${esc(b)}</span></div>`;
const field=(id,label,attr="")=>`<div><label for="${id}">${label}</label><input id="${id}" autocomplete="off" ${attr}></div>`;
const shake=el=>{el.classList.remove("shake");void el.offsetWidth;el.classList.add("shake");navigator.vibrate?.(100)};
const fail=msg=>{const e=$("#auth:not(.gone) .err")||$("#page .err");e.textContent=msg;shake(e)};
async function hash(text,salt){
 if(globalThis.crypto?.subtle){
  const enc=new TextEncoder(),k=await crypto.subtle.importKey("raw",enc.encode(text),"PBKDF2",false,["deriveBits"]);
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:enc.encode(salt),iterations:60000},k,256);
  return [...new Uint8Array(bits)].map(b=>b.toString(16).padStart(2,"0")).join("");
 }
 let h=2166136261;for(const c of salt+text)h=Math.imul(h^c.charCodeAt(0),16777619);return "f"+(h>>>0).toString(16);
}
let toastTimer;
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("on");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("on"),2800)}
function notify(user,msg){user.notes.unshift({id:uid(),msg,at:Date.now(),read:false});user.notes.length=Math.min(user.notes.length,50)}
function record(user,kind,title,amt,fee=0){user.tx.unshift({id:"SLP-DEMO-"+uid().toUpperCase(),kind,title,amt,fee,at:Date.now()})}
function confetti(host){for(let i=0;i<34;i++){const b=document.createElement("i");b.className="bit";const a=Math.random()*6.28,r=90+Math.random()*170;
 b.style.cssText=`background:${["#c8f25c","#0a8f5b","#2457e6","#ffb43a"][i%4]};--x:${Math.cos(a)*r}px;--y:${Math.sin(a)*r+60}px;--r:${Math.random()*720}deg`;host.append(b);setTimeout(()=>b.remove(),1400)}}

/* ---------- PIN pad ---------- */
let entry="",onPin=null;
$("#keys").innerHTML=[1,2,3,4,5,6,7,8,9,"",0,"⌫"].map(k=>k===""?"<span></span>":`<button type="button" class="key" data-k="${k}" aria-label="${k==="⌫"?"Delete":k}">${k}</button>`).join("");
const dots=()=>[...$("#dots").children].forEach((d,i)=>d.classList.toggle("f",i<entry.length));
/* check(pin) returns an error message, or nothing when accepted */
function askPin(title,msg,check){
 entry="";dots();$("#pintitle").textContent=title;$("#lockmsg").textContent=msg;onPin=check;
 document.activeElement?.blur();$("#lock").classList.remove("gone");$("#lock").inert=false;
}
function closePin(){onPin=null;$("#lock").classList.add("gone");$("#lock").inert=true}
function press(k){
 if(!onPin||entry.length>=4)return;
 entry=k==="⌫"?entry.slice(0,-1):entry+k;dots();
 if(entry.length<4)return;
 const check=onPin,pin=entry;
 setTimeout(async()=>{
  if(onPin!==check)return;
  const err=await check(pin);
  if(err){$("#lockmsg").textContent=err;shake($("#dots"));entry="";dots()}
 },180);
}
$("#keys").onclick=e=>{const b=e.target.closest("[data-k]");if(b)press(b.dataset.k)};
$("#pincancel").onclick=closePin;
addEventListener("keydown",e=>{
 if(onPin){if(/^\d$/.test(e.key))press(e.key);if(e.key==="Backspace")press("⌫");if(e.key==="Escape")closePin()}
 else if(e.key==="Escape"){$("#sheet").classList.contains("on")?closeSheet():me&&back()}
});
const checkMine=then=>async pin=>{if(await hash(pin,me.salt)!==me.pin)return "Wrong PIN. Try again";closePin();then()};

/* ---------- welcome, sign up, log in ---------- */
function auth(html){
 $("#app").classList.remove("wide");
 const a=$("#auth");a.innerHTML=`<div class="step pad col">${html}</div>`;a.scrollTop=0;a.classList.remove("gone");a.inert=false;
 $("#home").inert=$("#nav").inert=true;
}
const head=(title,go)=>`<div class="top"><button type="button" class="back" data-a="${go}" aria-label="Back">←</button><h2 style="flex:1">${title}</h2><span class="demo">DEMO</span></div>`;
const stepBar=n=>`<div class="bar" role="img" aria-label="Step ${n} of 3"><i style="width:${n*33.4}%"></i></div>`;
function welcome(){
 auth(`<div class="hero"><div class="logo float">${EMBLEM}</div><h1>SL Pay</h1><p style="margin:0">Send, save and pay with your phone.</p></div>
 <div class="col stagger"><button class="btn" data-a="signup">Create account</button><button class="btn alt" data-a="login">I already have an account</button>
 <small style="text-align:center">Demo app with pretend money. Do not use a real password or PIN.</small><button class="link" data-a="admin">Admin sign in</button><button class="link" data-site>Back to website</button></div>`);
}
const draft={};
function signup(){
 shell("login",`<h2 class="center">Create your SL Pay account</h2>${stepBar(1)}<form class="col stagger" data-f="name" novalidate>
 ${field("name","Full name",`maxlength="40" value="${esc(draft.name||"")}"`)}
 ${field("phone","Phone number",`inputmode="numeric" maxlength="9" placeholder="e.g. 076000000" value="${esc(draft.phone||"")}"`)}
 ${field("email","Email (optional)",`type="email" value="${esc(draft.email||"")}"`)}
 ${field("alias","Alias (optional)",`maxlength="20" placeholder="@yourname" value="${esc(draft.alias||"")}"`)}
 ${field("refcode","Referral code (optional)",`maxlength="8" value="${esc(draft.refcode||"")}"`)}
 <div class="err" aria-live="polite"></div><button class="btn">Next</button></form>`);
}
function passwordStep(){
 shell("signup",`<h2 class="center">Create a password</h2>${stepBar(2)}<form class="col stagger" data-f="pass" novalidate>
 ${field("pw","Password (at least 6 characters)",`type="password"`)}${field("pw2","Type it again",`type="password"`)}
 <div class="err" aria-live="polite"></div><button class="btn">Next</button></form>`);
}
function pinStep(){
 askPin("Create your PIN","4 digits, used to approve payments",async first=>{
  askPin("Confirm your PIN","Type the same 4 digits",async again=>{
   if(again!==first){pinStep();$("#lockmsg").textContent="PINs did not match. Start again";return}
   const salt=uid()+uid(),u={name:draft.name,phone:draft.phone,email:draft.email,alias:draft.alias,salt,pass:await hash(draft.pass,salt),pin:await hash(again,salt),bal:100000,tx:[],goals:[],notes:[],frozen:false};
   record(u,"in","Welcome bonus",100000);notify(u,"Welcome to SL Pay. You got NLe 1,000.00 demo money.");
   const friend=draft.refcode&&Object.values(db.users).find(x=>x.ref===draft.refcode);
   if(friend)for(const [x,why] of [[u,"Referral bonus"],[friend,"Referral: "+u.name]]){x.bal+=500;record(x,"in",why,500);notify(x,why+": NLe 5.00 demo money.")}
   db.users[u.phone]=u;for(const k in draft)delete draft[k];
   closePin();enter(u);confetti($("#app"));
  });
 });
}
const L={en:{h:"Sign in to your account",q:"Don't have an account?",up:"Sign up",phone:"Phone Number",email:"Email",alias:"Alias",go:"Sign in now",pw:"Password",forgot:"Forgot password?"},
 kri:{h:"Sain in to yu akawnt",q:"Yu nɔ gɛt akawnt?",up:"Opin wan",phone:"Fon Nɔmba",email:"Imel",alias:"Alias",go:"Sain in naw",pw:"Paswɔd",forgot:"Yu fɔgɛt yu paswɔd?"}};
let lang="en",way="phone",found=null;
const local=v=>{let d=v.replace(/\D/g,"");if(d.startsWith("232"))d=d.slice(3);return d.length===8?"0"+d:d};
const cardArt=(cls,name="SL PAY USER",num="0000 •••• •••• 0000")=>`<div class="vcard ${cls}"><div class="top"><b style="flex:1">SL Pay</b><span>DEMO</span></div><i class="chipx"></i><div class="num">${num}</div><small>${name}</small></div>`;
/* split layout shared by sign in, sign up and password reset */
const proto=(cls,tag,label)=>`<button type="button" class="pcard ${cls}" tabindex="-1"><span class="top"><b style="flex:1">SL Pay</b><em>${tag}</em></span><i class="chipx"></i><span><small>${label}</small><b>DEMO ONLY</b></span></button>`;
function shell(back,inner,lg=false){
 const still=!!$("#auth .authx")&&!$("#auth").classList.contains("gone");
 auth(`<div class="authx ${still?"still":""}">
 <div class="side"><div class="top"><button type="button" class="back" data-a="${back}" aria-label="Back">←</button><span style="flex:1"></span>${lg?`<select id="lang" aria-label="Language"><option value="en">en</option><option value="kri" ${lang==="kri"?"selected":""}>kri</option></select>`:""}</div>
  <div class="mid"><div class="mark">${EMBLEM}</div>${inner}</div><small class="center">Simulated demo sign-in. No real money or live card. Do not use a real password.</small></div>
 <div class="promo" aria-hidden="true"><i class="blob b1"></i><i class="blob b2"></i><div class="pin"><h2><span>Your money.</span><span>Your card.</span><span>Your control.</span></h2><p>Try a virtual practice card with pretend Leones.</p>
  <div class="fan3" id="fan">${proto("p1","SLE","PROTOTYPE CARD")}${proto("p2","DEMO","PROTOTYPE ONLY")}${proto("p3","PROTOTYPE","DEMO CARD")}</div></div></div></div>`);
 $("#app").classList.add("wide");$("#auth .step").className="step bare";
 const fan=$("#fan"),pr=fan.closest(".promo");
 pr.onpointermove=e=>{const r=pr.getBoundingClientRect();fan.style.setProperty("--ty",((e.clientX-r.left)/r.width-.5)*24+"deg");fan.style.setProperty("--tx",(.5-(e.clientY-r.top)/r.height)*14+"deg")};
 pr.onpointerleave=()=>fan.removeAttribute("style");
 fan.onclick=e=>{const c=e.target.closest(".pcard");if(!c)return;const up=c.classList.contains("lift");[...fan.children].forEach(x=>x.classList.remove("lift"));c.classList.toggle("lift",!up)};
}
const identField=()=>{const t=L[lang];return {phone:`<div class="phonebox"><span class="code"><i class="flag3"></i>+232</span><input id="ident" inputmode="tel" maxlength="16" placeholder="076 000 000" aria-label="${t.phone}" autocomplete="off" value="${esc(db.last)}"></div>`,
 email:`<input id="ident" type="email" placeholder="name@example.com" aria-label="${t.email}" autocomplete="off">`,
 alias:`<input id="ident" maxlength="20" placeholder="@yourname" aria-label="${t.alias}" autocomplete="off">`}[way]};
const WAYS=["phone","email","alias"];
const resetFound=()=>{found=null;const w=$("#pwwrap");w.classList.remove("open");w.inert=true;$("#auth .err").textContent=""};
function setWay(w){
 const dir=WAYS.indexOf(w)<WAYS.indexOf(way)?"fromleft":"fromright";way=w;
 document.querySelectorAll("#auth .seg3 button").forEach(b=>b.classList.toggle("on",b.dataset.w===w));
 $("#auth .seg3 i").style.transform=`translateX(${WAYS.indexOf(w)*100}%)`;
 const slot=$("#slot");slot.innerHTML=`<div class="view ${dir}">${identField()}</div>`;resetFound();$("#ident").oninput=resetFound;
}
function login(){
 found=null;const t=L[lang];
 shell("welcome",`<h2 class="center">${t.h}</h2><p class="center sub">${t.q} <button type="button" class="link" data-a="signup">${t.up}</button></p>
  <div class="seg3"><i style="transform:translateX(${WAYS.indexOf(way)*100}%)"></i>${WAYS.map(w=>`<button type="button" class="${w===way?"on":""}" data-a="way" data-w="${w}">${t[w]}</button>`).join("")}</div>
  <form class="col" data-f="login" novalidate><div id="slot">${identField()}</div>
  <div id="pwwrap" inert><div>${field("pw",t.pw,`type="password"`)}<button type="button" class="link" data-a="forgot">${t.forgot}</button></div></div>
  <div class="err" aria-live="polite"></div><button class="btn go">${t.go}</button></form>
  <div class="foot"><button type="button" class="link" data-a="signup">Create account</button><button type="button" class="link" data-a="admin">Admin portal</button></div>`,true);
 $("#lang").onchange=e=>{lang=e.target.value;login()};
 $("#ident").oninput=resetFound;
}
let busy=false;
function welcomeBack(u){
 const d=document.createElement("div");d.className="layer wipe";d.setAttribute("role","status");
 d.innerHTML=`<svg class="tick" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><path d="M30 52l14 14 27-30"/></svg><h2>Welcome, ${esc(u.name.split(" ")[0])}</h2>`;
 $("#app").append(d);
 setTimeout(()=>{enter(u);d.classList.add("out");setTimeout(()=>{d.remove();busy=false},500)},1100);
}
function cardPage(){
 const num="0000 "+me.phone.slice(0,4)+" "+me.phone.slice(4,8)+" "+me.phone.slice(8).padStart(4,"0");
 const draw=()=>{const p=page("My virtual card",`<div class="flip">${cardArt("solo"+(me.cardOff?" off":""),esc(me.name.toUpperCase()),num)}</div>
  <button type="button" class="btn alt" id="freeze">${me.cardOff?"Unfreeze card":"Freeze card"}</button><small style="text-align:center">${me.cardOff?"Your demo card is frozen.":"A practice card. It cannot be used to pay anywhere."}</small>`);
  $("#freeze").onclick=()=>{me.cardOff=!me.cardOff;save();draw()}};
 draw();
}
function forgot(){
 shell("login",`<h2 class="center">Reset password</h2><form class="col stagger" data-f="forgot" novalidate>
 ${field("phone","Phone number",`inputmode="numeric" maxlength="9" value="${esc(db.last)}"`)}${field("pw","New password",`type="password"`)}
 <small>You will confirm with your PIN.</small><div class="err" aria-live="polite"></div><button class="btn">Continue</button></form>`);
}
function enter(u){
 $("#app").classList.remove("wide");me=u;u.requests||=[];u.ref||="SL"+uid().slice(-5).toUpperCase();db.last=u.phone;save();tab=0;hide=false;
 $("#auth").classList.add("gone");$("#auth").inert=true;
 back();render();countTo(0);
 const n=u.notes.find(n=>!n.read);if(n)setTimeout(()=>toast(n.msg),700);
}
function logout(){me=null;closeSheet();back();login()}
const forms={
 name(){const name=$("#name").value.trim(),phone=$("#phone").value.trim();
  if(name.length<3)return fail("Enter your full name.");
  if(!isPhone(phone))return fail("Enter a 9-digit number starting with 0.");
  if(db.users[phone])return fail("This number already has an account. Log in instead.");
  const email=$("#email").value.trim().toLowerCase(),alias=$("#alias").value.trim().toLowerCase().replace(/^@/,""),all=Object.values(db.users);
  if(email&&!/^\S+@\S+\.\S+$/.test(email))return fail("That email does not look right.");
  if(alias&&!/^[a-z0-9_]{3,19}$/.test(alias))return fail("Alias: 3 to 19 letters, numbers or _.");
  if(email&&all.some(u=>u.email===email))return fail("That email is already used.");
  if(alias&&all.some(u=>u.alias===alias))return fail("That alias is taken.");
  const refcode=$("#refcode").value.trim().toUpperCase();
  if(refcode&&!all.some(u=>u.ref===refcode))return fail("That referral code was not found on this phone.");
  Object.assign(draft,{name,phone,email,alias,refcode});passwordStep()},
 pass(){const a=$("#pw").value;
  if(a.length<6)return fail("Use at least 6 characters.");
  if(a!==$("#pw2").value)return fail("The passwords do not match.");
  draft.pass=a;pinStep()},
 async login(){
  if(busy)return;const btn=$("#auth .go");busy=true;btn.classList.add("loading");
  await new Promise(r=>setTimeout(r,450));
  const stop=msg=>{busy=false;btn.classList.remove("loading");if(msg)fail(msg)};
  if(!btn.isConnected)return stop();
  if(!found){
   const v=$("#ident").value.trim().toLowerCase();
   found=way==="phone"?db.users[local(v)]:Object.values(db.users).find(u=>way==="email"?u.email&&u.email===v:u.alias&&u.alias===v.replace(/^@/,""));
   if(!found)return stop("No account found. Sign up first.");
   stop();$("#auth .err").textContent="";const w=$("#pwwrap");w.inert=false;w.classList.add("open");$("#pw").focus({preventScroll:true});return}
  if(await hash($("#pw").value,found.salt)!==found.pass)return stop("Wrong password. Try again.");
  btn.classList.remove("loading");welcomeBack(found)},
 forgot(){const u=db.users[$("#phone").value.trim()],pw=$("#pw").value;
  if(!u)return fail("No account with that number on this phone.");
  if(pw.length<6)return fail("Use at least 6 characters.");
  askPin("Enter your PIN","Confirm it is you",async pin=>{
   if(await hash(pin,u.salt)!==u.pin)return "Wrong PIN. Try again";
   u.pass=await hash(pw,u.salt);db.last=u.phone;save();closePin();login();toast("Password changed. Log in now.")})},
 admin(){if($("#pw").value!==ADMIN_PASSWORD)return fail("Wrong admin password.");admin()}
};

/* ---------- admin ---------- */
function adminLogin(){
 auth(`${head("Admin","welcome")}<form class="col stagger" data-f="admin" novalidate>${field("pw","Admin password",`type="password"`)}
 <small>Demo password: ${ADMIN_PASSWORD}</small><div class="err" aria-live="polite"></div><button class="btn">Open dashboard</button></form>`);
}
function admin(){
 const users=Object.values(db.users),all=users.flatMap(u=>u.tx.map(t=>({...t,who:u.name}))).sort((a,b)=>b.at-a.at);
 const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return {l:d.toLocaleDateString("en-GB",{weekday:"short"}),n:all.filter(t=>new Date(t.at).toDateString()===d.toDateString()).length}});
 const top=Math.max(1,...days.map(d=>d.n));
 const stat=(l,v)=>`<div class="card"><small>${l}</small><div class="amt">${v}</div></div>`;
 auth(`${head("Dashboard","welcome")}
 <div class="stats">${stat("Users",users.length)}${stat("Transactions",all.length)}${stat("In wallets",le(users.reduce((s,u)=>s+u.bal,0)))}${stat("In savings",le(users.reduce((s,u)=>s+u.goals.reduce((a,g)=>a+g.saved,0),0)))}</div>
 <div class="card"><b>Transactions, last 7 days</b><div class="chart">${days.map(d=>`<div><small>${d.n}</small><i style="height:${d.n/top*70}%"></i><small>${d.l}</small></div>`).join("")}</div></div>
 <h3>Users</h3>${users.length?users.map(u=>`<div class="card"><div class="top"><span style="flex:1;min-width:0"><b>${esc(u.name)}</b><br><small>${u.phone}${u.frozen?", frozen":""}</small></span><span class="money">${le(u.bal)}</span></div>
  <div class="pills"><button class="pill" data-a="freeze" data-p="${u.phone}">${u.frozen?"Unfreeze":"Freeze"}</button><button class="pill" data-a="gift" data-p="${u.phone}">Give NLe 100</button></div></div>`).join(""):"<small>No users yet.</small>"}
 <h3>Latest activity</h3><div class="list">${all.slice(0,8).map(t=>`<div class="row"><span class="grow"><b>${esc(t.title)}</b><small>${esc(t.who)}, ${when(t.at)}</small></span><span class="money">${le(t.amt)}</span></div>`).join("")||"<p><small>Nothing yet.</small></p>"}</div>`);
}
$("#auth").addEventListener("submit",e=>{e.preventDefault();forms[e.target.dataset.f]()});
$("#auth").addEventListener("click",e=>{
 const b=e.target.closest("[data-a]");if(!b)return;const a=b.dataset.a,u=db.users[b.dataset.p];
 if(a==="freeze"||a==="gift"){
  if(a==="freeze"){u.frozen=!u.frozen;notify(u,u.frozen?"Your account was frozen by the admin.":"Your account is active again.")}
  else{u.bal+=10000;record(u,"in","Gift from admin",10000);notify(u,"Admin sent you NLe 100.00 demo money.")}
  const y=$("#auth").scrollTop;save();admin();$("#auth").scrollTop=y;return}
 if(a==="way")return setWay(b.dataset.w);
 ({welcome,signup,login,forgot,admin:adminLogin})[a]();
});

/* ---------- home tabs ---------- */
const outLabel={send:"Transfers",cash:"Cash out",air:"Airtime",data:"Data",bill:"Bills",shop:"Shopping",save:"Savings"};
const rows=list=>list.length?`<div class="list">${list.map(t=>`<button class="row" data-tx="${esc(t.id)}">${providerOf(t)?`<span class="ic round logoic"><img src="${LOGOS[providerOf(t)]}" alt=""></span>`:`<span class="ic round k-${t.kind}">${icon(isIn(t)?I.in:I[t.kind]||I.save)}</span>`}<span class="grow"><b>${esc(t.title)}</b><small>${when(t.at)}</small></span><span class="end"><span class="money ${isIn(t)?"in":""}">${isIn(t)?"+":"−"}${le(t.amt+t.fee)}</span><span class="ok">Successful</span></span></button>`).join("")}</div>`:`<p><small>Nothing here yet. Your payments will show up here.</small></p>`;
const totals=()=>me.tx.reduce((a,t)=>{if(t.title.startsWith("From savings"))return a;if(isIn(t))a.in+=t.amt;else if(t.kind!=="save")a.out+=t.amt+t.fee;a.fee+=t.fee;return a},{in:0,out:0,fee:0});
const saved=()=>me.goals.reduce((a,g)=>a+g.saved,0);
const avatar=()=>me.photo?`<img class="avatar" src="${me.photo}" alt="">`:`<span class="avatar">${esc(me.name.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase())}</span>`;
const header=()=>{const unread=me.notes.filter(n=>!n.read).length;return `<div class="top"><button data-tab="4" aria-label="Settings">${avatar()}</button><div style="flex:1;min-width:0"><b class="brandline">${EMBLEM}SL Pay</b></div><span class="demo">DEMO</span>
 <button class="back bell" data-help aria-label="Help">${icon(I.help)}</button><button class="back bell ${unread?"ringing":""}" data-notes aria-label="Notifications, ${unread} new">${icon(I.bell)}${unread?`<b>${unread}</b>`:""}</button></div>`};
const tile=([k,label,data],cls="svct")=>`<button class="${cls}" ${data}><span class="bub ${LOGOS[label]?"logoic":""}">${LOGOS[label]?`<img src="${LOGOS[label]}" alt="">`:icon(I[k])}</span><span>${label}</span></button>`;
const QUICK=[["air","Airtime",'data-go="air"'],["data","Data",'data-go="data"'],["bill","EDSA",'data-bill="EDSA"'],["in","Receive",'data-qr'],["ticket","Ticketing",'data-bill="Ticket"'],["school","Education",'data-bill="School fees"'],["tv","DSTV",'data-bill="DSTV"'],["grid","See all",'data-tab="1"']];
function homeView(){
 const t=totals();
 return `${header()}
 <div class="deck" id="deck">
  <div class="balance slide"><small>Main wallet</small><div class="amt" id="bal">${hide?"NLe ••••••":le(me.bal)}</div><button class="eye" data-hide>${icon(I.eye)}${hide?"Show balance":"Hide balance"}</button>
   <div class="slidefoot"><button class="chip" data-go="add">+ Add money to wallet</button><button class="chip ghost" data-details>Details</button></div></div>
  <div class="balance slide s2"><small>Savings</small><div class="amt">${hide?"NLe ••••••":le(saved())}</div><span>${me.goals.length} goal${me.goals.length===1?"":"s"}</span><div class="slidefoot"><button class="chip" data-savings>Open savings</button></div></div>
  <div class="balance slide s3"><small>Virtual practice card</small><div class="amt">•••• ${me.phone.slice(-4)}</div><span>${me.cardOff?"Frozen":"Active"}</span><div class="slidefoot"><button class="chip" data-card>View card</button></div></div>
 </div>
 <div class="pager" id="pager" aria-hidden="true"><i class="on"></i><i></i><i></i></div>
 <div class="quickrow">${[["send","Send",'data-go="send"'],["in","Request",'data-request'],["qr","Pay",'data-qr'],["more","More",'data-tab="1"']].map(x=>tile(x,"pillbtn")).join("")}</div>
 ${me.frozen?`<div class="err">Your account is frozen. Payments are paused.</div>`:""}
 ${me.requests.map(r=>`<div class="card req"><div><b>${esc(r.name)}</b> asks for <b>${le(r.amt)}</b>${r.note?`<br><small>${esc(r.note)}</small>`:""}</div><div class="pills"><button class="pill on" data-pay-req="${r.id}">Pay</button><button class="pill" data-no-req="${r.id}">Decline</button></div></div>`).join("")}
 <div class="svcbox">${QUICK.map(x=>tile(x)).join("")}</div>
 <div class="sec"><h3>Insight</h3><button class="link" data-tab="3">View all ›</button></div>
 <div class="insight"><div><span class="ic round">${icon(I.down)}</span><span><small>Income</small><b>+${le(t.in)}</b></span></div><div><span class="ic round violet">${icon(I.up)}</span><span><small>Spending</small><b>−${le(t.out)}</b></span></div></div>
 <div class="wave"><div><b>${le(saved())}</b><small>Saved</small></div><div><b>${le(t.out)}</b><small>Spent</small></div><div><b>${le(t.fee)}</b><small>Fees</small></div></div>
 <div class="sec"><h3>Transactions</h3><button class="link" data-history>View all ›</button></div>${rows(me.tx.slice(0,5))}`;
}
function servicesView(){
 const big=([k,l,data])=>`<button class="bigtile" ${data}><span class="bub">${icon(I[k])}</span><span>${l}</span></button>`;
 return `${header()}<h2>Financial services</h2>
 <div class="two">${big(["wallet","Wallet details",'data-details'])}${big(["save","Savings goals",'data-savings'])}</div>
 <div class="four">${[["send","Send money",'data-go="send"'],["in","Request money",'data-request'],["qr","My QR code",'data-qr'],["scan","Scan to pay",'data-qr']].map(x=>tile(x)).join("")}</div>
 <div class="two">${big(["send","Pay merchant",'data-go="shop"'])}${big(["cash","Cash out",'data-go="cash"'])}${big(["add","Cash in",'data-go="add"'])}${big(["card","My card",'data-card'])}</div>
 <h3>Bill payments</h3>
 <div class="four">${[["air","Top up",'data-go="air"'],["data","Data",'data-go="data"'],["bill","EDSA",'data-bill="EDSA"'],["gov","GovPay",'data-bill="GovPay"'],["water","Water",'data-bill="Water"'],["tv","DSTV",'data-bill="DSTV"'],["school","School fees",'data-bill="School fees"'],["ticket","Tickets",'data-bill="Ticket"']].map(x=>tile(x)).join("")}</div>`;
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
 <div class="card refer"><div><b>Invite a friend</b><br><small>You both get NLe 5 demo money when they sign up on this phone with your code.</small></div><button class="pill" data-copy>Code: ${me.ref}</button></div>
 <small class="grp">Account</small><div class="list">${setRow("user","Account tier","data-tier",`<span class="ok">Tier ${tier()}</span>`)}${setRow("lock","Update PIN code",'data-change="pin"')}${setRow("lock","Change password",'data-change="pass"')}${setRow("moon","Dark mode",`data-dark role="switch" aria-checked="${dark}"`,`<span class="switch ${dark?"on":""}"></span>`)}</div>
 <small class="grp">General</small><div class="list">${setRow("help","Help assistant","data-help")}${setRow("info","Terms and conditions",'data-legal="terms"')}${setRow("shield","Privacy policy",'data-legal="privacy"')}${setRow("home","Visit website","data-site")}${setRow("trash","Delete account","data-delete")}</div>
 <div class="list">${setRow("out","Log out","data-logout")}</div>`;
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
   c.getContext("2d").drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,128,128);me.photo=c.toDataURL("image/jpeg",.8);save();render(false)}catch(x){toast("That picture could not be opened.")}};
}
function countTo(from){const el=$("#bal");if(!el||hide)return;const t0=performance.now(),to=me.bal;
 (function f(t){const p=Math.min(1,Math.max(0,(t-t0)/900)),e=1-Math.pow(1-p,3);el.textContent=le(Math.round(from+(to-from)*e));if(p<1&&el.isConnected)requestAnimationFrame(f)})(t0)}
$("#nav").insertAdjacentHTML("beforeend",[["Home","home"],["Services","grid"],["Scan","scan"],["Analytics","chart"],["Settings","gear"]].map((n,i)=>i===2?`<button class="scanbtn" data-qr><span>${icon(I.scan)}</span>Scan</button>`:`<button data-tab="${i}">${icon(I[n[1]])}${n[0]}</button>`).join(""));

/* ---------- more pages ---------- */
const tier=()=>me.email?2:1;
function historyPage(){
 const l=me.tx.filter(t=>filter==="All"||(filter==="Money in")===isIn(t));
 const p=page("History",`<div class="pills">${["All","Money in","Money out"].map(f=>`<button type="button" class="pill ${f===filter?"on":""}" data-filter="${f}">${f}</button>`).join("")}</div>${rows(l)}`);
 p.onclick=e=>{const b=e.target.closest("button");if(!b)return;if("back"in b.dataset)back();if(b.dataset.filter){filter=b.dataset.filter;historyPage()}if(b.dataset.tx)receipt(b.dataset.tx)};
}
function receipt(id){
 const t=me.tx.find(x=>x.id===id);
 sheet(`<div class="top"><h2 style="flex:1">Receipt</h2><span class="demo">DEMO. NOT PROOF OF PAYMENT</span></div>${kv("Details",t.title)}${kv("Amount",le(t.amt))}${kv("Fee",le(t.fee))}${kv("Date",when(t.at))}${kv("Reference",t.id)}<button class="btn" style="margin-top:16px" id="close">Close</button>`);
 $("#close").onclick=closeSheet;
}
function savingsPage(){
 const p=page("Savings",`${me.goals.map(g=>{const q=Math.min(1,g.saved/g.target);return `<div class="card"><div class="top"><svg class="ring" viewBox="0 0 66 66" aria-hidden="true"><circle cx="33" cy="33" r="28"/>${q?`<circle class="v" cx="33" cy="33" r="28" stroke-dasharray="176" style="stroke-dashoffset:${176*(1-q)}"/>`:""}</svg><span style="flex:1;min-width:0"><b>${esc(g.name)}</b><br><small>${le(g.saved)} of ${le(g.target)} (${Math.floor(q*100)}%)</small></span></div><div class="pills"><button type="button" class="pill" data-goal="${g.id}" data-do="put">Add money</button><button type="button" class="pill" data-goal="${g.id}" data-do="${g.saved?"take":"del"}">${g.saved?"Take out":"Delete"}</button></div></div>`}).join("")||"<small>No goals yet. Create one, for example school fees or a new phone.</small>"}<button type="button" class="btn" data-newgoal>New savings goal</button>`);
 p.onclick=e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;if("back"in d){back();render(false)}if("newgoal"in d)newGoal();
  if(d.goal){const g=me.goals.find(g=>g.id===d.goal);if(d.do==="del"){me.goals=me.goals.filter(x=>x!==g);save();savingsPage()}else moveGoal(g,d.do)}};
}
function requestPage(){
 const others=Object.values(db.users).filter(u=>u.phone!==me.phone);
 const p=page("Request money",others.length?`<form class="col" novalidate><div><label>Ask who?</label><div class="pills">${others.map(u=>`<button type="button" class="pill" data-num="${u.phone}">${esc(u.name)}</button>`).join("")}</div></div>
  ${field("to","Phone number",`inputmode="numeric" maxlength="9"`)}${field("amt","Amount (NLe)",`class="big" inputmode="decimal" placeholder="0.00"`)}${field("note","Note (optional)",`maxlength="40" placeholder="e.g. Lunch"`)}<div class="err" aria-live="polite"></div><button class="btn">Send request</button></form>`
  :`<small>There is no one to ask yet. Create a second account on this phone, then send it a request.</small>`);
 p.onclick=e=>{const b=e.target.closest("button");if(!b)return;if("back"in b.dataset)back();if(b.dataset.num)$("#to").value=b.dataset.num};
 p.onsubmit=e=>{e.preventDefault();const u=db.users[$("#to").value.trim()],amt=cents($("#amt").value);
  if(!u||u.phone===me.phone)return fail("Choose another SL Pay user on this phone.");
  if(amt<100||amt>500000)return fail("Ask for NLe 1 to NLe 5,000.");
  (u.requests||=[]).push({id:uid(),from:me.phone,name:me.name,amt,note:$("#note").value.trim()});notify(u,`${me.name} requests ${le(amt)}.`);save();back();toast("Request sent to "+u.name)};
}
function payRequest(id){
 const r=me.requests.find(x=>x.id===id),fee=Math.round(r.amt*T.send.fee);
 if(me.frozen)return toast("Your account is frozen.");
 if(!db.users[r.from])return toast("That account no longer exists.");
 if(r.amt+fee>me.bal)return toast("Not enough balance for this request.");
 askPin("Enter your PIN",`Pay ${r.name} ${le(r.amt+fee)}`,checkMine(()=>{me.requests=me.requests.filter(x=>x!==r);complete({kind:"send",to:r.from,title:"To "+db.users[r.from].name,amt:r.amt,fee})}));
}
function detailsPage(){
 page("Wallet details",`<div class="card">${kv("Name",me.name)}${kv("Wallet number",me.phone)}${kv("Wallet balance",le(me.bal))}${kv("In savings",le(saved()))}${kv("Account tier","Tier "+tier())}${kv("Limit per payment",le(tier()===2?5000000:500000))}</div>`);
}
function tierPage(){
 const p=page("Account tier",`<div class="card">${kv("Your tier","Tier "+tier())}${kv("Tier 1 limit","NLe 5,000 per payment")}${kv("Tier 2 limit","NLe 50,000 per payment")}</div>${me.email?"<small>You have the highest demo tier.</small>":`<form class="col" novalidate>${field("email","Add an email to reach Tier 2",`type="email"`)}<div class="err" aria-live="polite"></div><button class="btn">Upgrade</button></form>`}`);
 p.onsubmit=e=>{e.preventDefault();const v=$("#email").value.trim().toLowerCase();
  if(!/^\S+@\S+\.\S+$/.test(v))return fail("That email does not look right.");
  if(Object.values(db.users).some(u=>u.email===v))return fail("That email is already used.");
  me.email=v;notify(me,"You are now on Tier 2.");save();back();render(false);confetti($("#app"))};
}
const HELP=[["How do I send money?","Tap Send, enter the phone number and amount, then approve with your PIN."],["I forgot my password","Log out, open Sign in, enter your number, then tap Forgot password. You will need your PIN."],["Is this real money?","No. SL Pay is a demonstration and every balance is pretend."],["How do I request money?","Tap Request on Home. The other user sees it when they log in."]];
function helpPage(){
 const p=page("Help assistant",`<div class="chat" id="chat"><p class="them">Hello. I am an automated helper. Pick a question.</p></div><div class="pills">${HELP.map((h,i)=>`<button type="button" class="pill" data-q="${i}">${h[0]}</button>`).join("")}</div>`);
 p.onclick=e=>{const b=e.target.closest("button");if(!b)return;if("back"in b.dataset)return back();const h=HELP[b.dataset.q];if(!h)return;const c=$("#chat");
  c.insertAdjacentHTML("beforeend",`<p class="me">${h[0]}</p><p class="them typing"><i></i><i></i><i></i></p>`);const dots=c.lastElementChild;
  setTimeout(()=>{dots.classList.remove("typing");dots.textContent=h[1];p.scrollTop=p.scrollHeight},700)};
}
const LEGAL={terms:["Terms and conditions",["SL Pay is a student demonstration, not a bank or licensed money service.","All money shown is pretend and has no value.","Company names and logos belong to their owners. SL Pay is not affiliated with or endorsed by them.","Receipts are not proof of payment.","Do not enter real passwords, PINs or card numbers."]],
 privacy:["Privacy policy",["Your account details and activity are saved only in this browser on this device.","SL Pay does not send them to a server.","Passwords and PINs are stored scrambled.","Anyone using this device could read or erase the data. Delete your account to remove it."]]};
const legalPage=k=>page(LEGAL[k][0],`<div class="card">${LEGAL[k][1].map(x=>`<p style="margin:0">${x}</p>`).join("")}</div>`);
const deleteAccount=()=>askPin("Delete account","Enter your PIN to erase this account for good",checkMine(()=>{delete db.users[me.phone];db.last="";save();logout();toast("Account deleted")}));

/* ---------- pushed page and bottom sheet ---------- */
function page(title,html){
 const p=$("#page");p.innerHTML=`<div class="pad col stagger"><div class="top"><button type="button" class="back" data-back aria-label="Back">←</button><h2 style="flex:1">${title}</h2><span class="demo">DEMO</span></div>${html}</div>`;
 p.onclick=e=>{if(e.target.closest("[data-back]"))back()};p.onsubmit=e=>e.preventDefault();p.oninput=null;
 p.scrollTop=0;p.inert=false;p.classList.remove("off");$("#home").classList.add("under");$("#home").inert=$("#nav").inert=true;
 return p;
}
function back(){const p=$("#page");p.classList.add("off");p.inert=true;$("#home").classList.remove("under");$("#home").inert=$("#nav").inert=false}
function sheet(h){$("#sheet").innerHTML=h;$("#sheet").inert=false;$("#sheet").classList.add("on");$("#scrim").classList.add("on")}
function closeSheet(){$("#sheet").inert=true;$("#sheet").classList.remove("on");$("#scrim").classList.remove("on")}
$("#scrim").onclick=closeSheet;

/* ---------- payments ---------- */
function pay(kind,prefill="",choice){
 const c=T[kind];let opt=choice||c.opts?.[0]||"";
 const others=Object.values(db.users).filter(u=>u.phone!==me.phone).slice(0,4);
 const p=page(c.title,`<form class="col" novalidate>
  ${c.opts?`<div class="pills">${c.opts.map(o=>`<button type="button" class="pill ${o===opt?"on":""}" data-opt="${o}">${provider(o)}${o}</button>`).join("")}</div>`:""}
  <div>${field("to",c.to,`inputmode="numeric" placeholder="e.g. ${c.ph}" value="${esc(prefill)}"`)}<small id="who" aria-live="polite"></small>
  ${kind==="send"&&others.length?`<div class="pills" style="margin-top:8px">${others.map(u=>`<button type="button" class="pill" data-num="${u.phone}">${esc(u.name.split(" ")[0])}</button>`).join("")}</div>`:""}</div>
  ${field("amt","Amount (NLe)",`class="big" inputmode="decimal" placeholder="0.00"`)}
  <div class="pills">${[20,50,100,500].map(v=>`<button type="button" class="pill" data-v="${v}">${v}</button>`).join("")}</div>
  <div><small>Available: ${le(me.bal)}</small><div class="err" aria-live="polite"></div></div><button class="btn">Continue</button></form>`);
 const who=()=>{if(kind==="send"){const u=db.users[$("#to").value];$("#who").textContent=u?"SL Pay user: "+u.name:""}};who();
 p.oninput=who;
 p.onclick=e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if("back"in d)back();
  if(d.opt){opt=d.opt;p.querySelectorAll("[data-opt]").forEach(x=>x.classList.toggle("on",x===b))}
  if(d.num){$("#to").value=d.num;who()}
  if(d.v)$("#amt").value=d.v};
 p.onsubmit=e=>{
  e.preventDefault();
  const to=$("#to").value.trim(),amt=cents($("#amt").value),fee=Math.round(amt*c.fee);
  if(me.frozen)return fail("Your account is frozen.");
  if(["send","air","data"].includes(kind)&&!isPhone(to))return fail("Enter a 9-digit number starting with 0.");
  if(kind==="send"&&to===me.phone)return fail("You cannot send money to yourself.");
  if(["cash","shop","add"].includes(kind)&&!/^\d{6}$/.test(to))return fail("The code must be 6 digits.");
  if(kind==="bill"&&!/^\d{5,13}$/.test(to))return fail("Enter 5 to 13 digits.");
  if(amt<100)return fail("Enter an amount of at least NLe 1.");
  if(amt>(tier()===2?5000000:500000))return fail(tier()===2?"The limit is NLe 50,000 at a time.":"Tier 1 limit is NLe 5,000. Upgrade in Settings.");
  if(kind!=="add"&&amt+fee>me.bal)return fail("Not enough balance for this amount and fee.");
  const title={send:"To "+(db.users[to]?.name||to),cash:"Cash out, agent "+to,air:opt+" airtime",data:opt+" data",bill:opt,shop:"Merchant "+to,add:"Cash in, agent "+to}[kind];
  document.activeElement.blur();
  sheet(`<h2>Confirm</h2>${kv("Details",title)}${kv("Number or code",to)}${kv("Amount",le(amt))}${kv("Demo fee",le(fee))}${kv("Total",le(amt+fee))}
   <button class="btn" id="ok" style="margin-top:16px">Confirm with PIN</button><button class="btn alt" style="margin-top:10px" id="cancel">Cancel</button>`);
  $("#cancel").onclick=closeSheet;
  $("#ok").onclick=()=>askPin("Enter your PIN","Approve "+le(amt+fee),checkMine(()=>complete({kind,to,title,amt,fee})));
 };
}
function complete({kind,to,title,amt,fee}){
 closeSheet();
 const d=document.createElement("div");d.id="done";d.className="layer";d.setAttribute("aria-live","polite");
 d.innerHTML=`<div class="spinner"></div><h2>Processing…</h2>`;$("#app").append(d);
 const user=me;
 setTimeout(()=>{
  const old=user.bal;
  user.bal+=kind==="add"?amt:-(amt+fee);record(user,kind,title,amt,fee);
  notify(user,`${title}: ${le(amt)} completed.`);
  const other=kind==="send"&&db.users[to];
  if(other){other.bal+=amt;record(other,"in","From "+user.name,amt);notify(other,`You received ${le(amt)} from ${user.name}.`)}
  save();
  d.innerHTML=`<svg class="tick" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><path d="M30 52l14 14 27-30"/></svg>
   <div class="col stagger" style="gap:10px;width:100%"><h1>Done</h1><div class="amt">${le(amt)}</div><div>${esc(title)}</div><div><span class="demo">DEMO. NO REAL MONEY MOVED</span></div><button class="btn" id="home-btn">Back to home</button></div>`;
  confetti(d);
  $("#home-btn").onclick=()=>{d.style.transition="opacity .35s,transform .35s";d.style.opacity=0;d.style.transform="scale(.94)";closeSheet();back();tab=0;render();countTo(old);setTimeout(()=>d.remove(),360)};
 },1300);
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
function qrPage(){
 const p=page("QR pay",`<div class="qr">${qrSvg("SLPAY:"+me.phone)}</div><div style="text-align:center"><b>${esc(me.name)}</b><br><small>${me.phone}. Others scan this to pay you.</small></div>
  <label class="btn" for="scan" style="text-align:center;margin:0;cursor:pointer">Scan a code with camera</label><input id="scan" type="file" accept="image/*" capture="environment" hidden><div class="err" aria-live="polite"></div>`);
 $("#scan").onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  let v;try{v=await readQr(f)}catch(x){}
  e.target.value="";
  const m=/^SLPAY:(0\d{8})$/.exec(v||"");
  if(!m)return fail("No SL Pay code found. Take a clearer photo.");
  pay("send",m[1]);
 };
}

/* ---------- savings ---------- */
function newGoal(){
 const p=page("New goal",`<form class="col" novalidate>${field("gname","What are you saving for?",`maxlength="30" placeholder="e.g. School fees"`)}${field("gtarget","Target (NLe)",`inputmode="decimal"`)}<div class="err" aria-live="polite"></div><button class="btn">Create goal</button></form>`);
 p.onsubmit=e=>{e.preventDefault();const name=$("#gname").value.trim(),target=cents($("#gtarget").value);
  if(!name)return fail("Give your goal a name.");if(target<100)return fail("Enter a target of at least NLe 1.");
  me.goals.push({id:uid(),name,target,saved:0});save();render(false);savingsPage()};
}
function moveGoal(g,dir){
 if(me.frozen)return toast("Your account is frozen.");
 const put=dir==="put";
 const p=page(put?"Add to savings":"Take out",`<form class="col" novalidate><p style="margin:0"><b>${esc(g.name)}</b><br><small>${put?"Wallet: "+le(me.bal):"Saved: "+le(g.saved)}</small></p>${field("amt","Amount (NLe)",`class="big" inputmode="decimal" placeholder="0.00"`)}<div class="err" aria-live="polite"></div><button class="btn">${put?"Save it":"Move to wallet"}</button></form>`);
 p.onsubmit=e=>{e.preventDefault();const amt=cents($("#amt").value);
  if(amt<100)return fail("Enter at least NLe 1.");
  if(amt>(put?me.bal:g.saved))return fail("That is more than you have.");
  document.activeElement.blur();
  askPin("Enter your PIN",(put?"Save ":"Take out ")+le(amt),checkMine(()=>{
   const reached=put&&g.saved<g.target&&g.saved+amt>=g.target;
   g.saved+=put?amt:-amt;me.bal+=put?-amt:amt;
   record(me,put?"save":"in",(put?"Saved: ":"From savings: ")+g.name,amt);
   if(reached){notify(me,`Goal reached: ${g.name}. Well done!`);confetti($("#app"))}
   save();render(false);savingsPage();toast(reached?"Goal reached: "+g.name:put?"Money saved":"Moved to wallet");
  }))};
}

/* ---------- account changes ---------- */
function changePassword(){
 const p=page("Change password",`<form class="col" novalidate>${field("old","Current password",`type="password"`)}${field("pw","New password",`type="password"`)}<div class="err" aria-live="polite"></div><button class="btn">Save</button></form>`);
 p.onsubmit=async e=>{e.preventDefault();const old=$("#old").value,pw=$("#pw").value;
  if(await hash(old,me.salt)!==me.pass)return fail("Current password is wrong.");
  if(pw.length<6)return fail("Use at least 6 characters.");
  me.pass=await hash(pw,me.salt);notify(me,"Your password was changed.");save();back();render();toast("Password changed")};
}
const changePin=()=>askPin("Current PIN","Confirm it is you",checkMine(()=>askPin("New PIN","Choose 4 digits",async pin=>{me.pin=await hash(pin,me.salt);notify(me,"Your PIN was changed.");save();closePin();render(false);toast("PIN changed")})));

/* ---------- clicks on home and tab bar ---------- */
$("#app").addEventListener("click",e=>{
 if(!me||!e.target.closest("#home, #nav"))return;
 const b=e.target.closest("button");if(!b)return;const d=b.dataset;
 if(d.go)pay(d.go);
 if(d.bill)pay("bill","",d.bill);
 if(d.tab){tab=+d.tab;render()}
 if("qr"in d)qrPage();
 if("hide"in d){hide=!hide;render(false)}
 if("card"in d)cardPage();
 if("details"in d)detailsPage();
 if("savings"in d)savingsPage();
 if("request"in d)requestPage();
 if("history"in d){filter="All";historyPage()}
 if(d.payReq)payRequest(d.payReq);
 if(d.noReq){const r=me.requests.find(x=>x.id===d.noReq),u=db.users[r.from];me.requests=me.requests.filter(x=>x!==r);if(u)notify(u,`${me.name} declined your request.`);save();render(false)}
 if("help"in d)helpPage();
 if("tier"in d)tierPage();
 if(d.legal)legalPage(d.legal);
 if("delete"in d)deleteAccount();
 if("logout"in d)logout();
 if("dark"in d){const on=b.getAttribute("aria-checked")!=="true";db.theme=on?"dark":"light";save();document.documentElement.dataset.theme=db.theme;render(false)}
 if("copy"in d){navigator.clipboard?.writeText(me.ref).then(()=>toast("Code copied"),()=>toast("Your code is "+me.ref))}
 if("notes"in d){
  page("Notifications",me.notes.length?`<div class="list">${me.notes.map(n=>`<div class="row"><span class="ic">${icon(I.bell)}</span><span class="grow">${n.read?esc(n.msg):`<strong>${esc(n.msg)}</strong>`}<br><small>${when(n.at)}</small></span></div>`).join("")}</div>`:"<small>No notifications yet.</small>");
  me.notes.forEach(n=>n.read=true);save();render(false);
 }
 if(d.tx)receipt(d.tx);
});
/* tap ripple */
addEventListener("pointerdown",e=>{
 const b=e.target.closest?.("#app button, #site .s-btn");if(!b||b.closest(".pad3"))return;
 const r=b.getBoundingClientRect(),s=document.createElement("span");s.className="ripple";s.style.cssText=`left:${e.clientX}px;top:${e.clientY}px`;
 document.body.append(s);setTimeout(()=>s.remove(),600);
});

if(db.theme)document.documentElement.dataset.theme=db.theme;
closePin();closeSheet();back();login();

/* ---------- website ---------- */
const site=$("#site");
const showSite=on=>{site.classList.toggle("gone",!on);site.inert=!on;$("#app").inert=on};
site.addEventListener("click",e=>{
 const a=e.target.closest('a[href^="#"]');
 if(a){e.preventDefault();$(a.getAttribute("href")).scrollIntoView();return}
 const b=e.target.closest("[data-start]");if(!b)return;
 showSite(false);if(!me)b.dataset.start==="signup"?signup():login();
});
$("#app").addEventListener("click",e=>{if(e.target.closest("[data-site]"))showSite(true)});
showSite(!matchMedia("(display-mode: standalone)").matches);
