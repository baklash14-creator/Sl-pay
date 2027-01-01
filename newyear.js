// New Year 2027 greeting: shows once per device, until 15 January 2027.
(()=>{
const KEY="slpay-ny2027-poster";
if(Date.now()>=Date.UTC(2027,0,16))return;
try{if(localStorage.getItem(KEY))return}catch(e){}
const d=document.createElement("dialog");
d.id="ny";d.setAttribute("aria-label","Happy New Year 2027 from SL Pay");
d.innerHTML=`<style>
#ny{width:min(520px,calc(100vw - 24px));max-width:none;max-height:calc(100dvh - 24px);overflow:auto;border:0;border-radius:20px;padding:10px;background:#050f3a;animation:ny-in .45s cubic-bezier(.22,.9,.25,1)}
#ny::backdrop{background:#020807d9}
#ny img{display:block;width:100%;height:auto;aspect-ratio:1;border-radius:12px}
#ny button{width:100%;margin-top:10px;padding:14px;border:0;border-radius:12px;background:#c8f25c;color:#063c35;font-family:inherit;font-size:16px;font-weight:700;cursor:pointer}
@keyframes ny-in{from{opacity:0;transform:translateY(24px)}}
@media (prefers-reduced-motion:reduce){#ny{animation:none}}
</style>
<img src="img/newyear-2027.jpg" width="1080" height="1080" alt="Happy New Year 2027 from all of us at SL Pay. May this New Year bring you good health, greater success, more opportunities and financial freedom.">
<button type="button" autofocus>Continue</button>`;
d.querySelector("button").onclick=()=>d.close();
d.addEventListener("close",()=>{try{localStorage.setItem(KEY,"1")}catch(e){}d.remove()});
document.body.appendChild(d);
d.showModal();
})();
