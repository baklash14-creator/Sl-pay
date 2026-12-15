/* Shared script for the separate website pages (about/, security/, pricing/ ...).
   The app itself lives in the root index.html and js/app.js. */
(()=>{
const $=s=>document.querySelector(s),site=$("#site");
const ROOT=new URL("../",location.href).href;

/* fade-in as sections scroll into view */
const seen=new IntersectionObserver(list=>list.forEach(x=>{if(x.isIntersecting){x.target.classList.add("shown");seen.unobserve(x.target)}}),{root:site,threshold:.12});
site.querySelectorAll(".rv").forEach(x=>seen.observe(x));

/* mobile menu */
const menu=$("#menu");
menu.onclick=()=>{const open=$(".s-nav").classList.toggle("open");menu.setAttribute("aria-expanded",open)};

/* The download offer. Not shown inside the Android app (a WebView says "; wv)"), an installed web app, or on iPhone. */
const inApp=/; wv\)/.test(navigator.userAgent)||matchMedia("(display-mode: standalone)").matches;
if(inApp||/iPhone|iPad|iPod/.test(navigator.userAgent)){
 site.querySelectorAll(".get-app").forEach(x=>x.remove());
 if($('.s-page[data-page="download"]'))location.replace(ROOT);
}else{
 let got=false;try{got=!!localStorage.getItem("slpay.gotapp")}catch(e){}
 if(got)$("#getcard")?.remove();
 const done=()=>{try{localStorage.setItem("slpay.gotapp","1")}catch(e){}$("#getcard")?.remove()};
 site.addEventListener("click",e=>{if(e.target.closest("[data-apk],#getclose"))setTimeout(done,300)});
}

/* Login / Get Started open the app in the root page */
site.addEventListener("click",e=>{
 const b=e.target.closest("[data-start]");if(!b)return;
 location.href=ROOT+"?start="+(b.dataset.start==="signup"?"signup":"login");
});

/* contact form (help page) */
const form=$("#contact");
if(form){
 const OFFLINE="No internet connection. Try again.";
 const post=async(path,body)=>{
  try{
   const r=await fetch(CONFIG.url+path,{method:"POST",headers:{apikey:CONFIG.key,Authorization:"Bearer "+CONFIG.key,"Content-Type":"application/json"},body:JSON.stringify(body)});
   const d=await r.json().catch(()=>({}));
   return r.ok?d:{error:"Something went wrong. Please try again."};
  }catch(e){return {error:OFFLINE}}
 };
 form.onsubmit=async e=>{
  e.preventDefault();const f=e.target,msg=$("#cmsg"),b=f.querySelector("button");if(b.disabled)return;
  b.disabled=true;msg.className="";msg.textContent="Sending…";
  const r=await post("/rest/v1/rpc/slp_contact",{p_name:f.cname.value,p_contact:f.ccontact.value,p_message:f.cmessage.value});
  b.disabled=false;msg.className=r.error?"bad":"good";msg.textContent=r.error||"Thank you. Your message was sent.";
  if(!r.error)f.reset();
 };
}
})();
