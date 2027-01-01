// New Year 2027 greeting: shows once per device, until 15 January 2027.
(()=>{
const KEY="slpay-ny2027";
if(Date.now()>=Date.UTC(2027,0,16))return;
try{if(localStorage.getItem(KEY))return}catch(e){}
const burst=(x,y,c)=>`<g transform="translate(${x} ${y})" stroke="${c}" stroke-width="3">${[0,45,90,135,180,225,270,315].map(a=>`<path transform="rotate(${a})" d="M0 -10V-32"/>`).join("")}</g>`;
const d=document.createElement("dialog");
d.id="ny";d.setAttribute("aria-labelledby","ny-title");
d.innerHTML=`<style>
#ny{width:min(340px,calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow:auto;border:0;border-radius:24px;padding:28px 22px 22px;background:#063c35;color:#fff;text-align:center;font-family:"Plus Jakarta Sans",system-ui,sans-serif;animation:ny-in .45s cubic-bezier(.22,.9,.25,1)}
#ny::backdrop{background:#020807cc}
#ny svg{display:block;width:100%;height:80px;fill:none;stroke-linecap:round}
#ny h2{margin:0;font-size:40px;line-height:1.05;color:#fff}
#ny h2 i{display:block;font:700 46px/1 Caveat,cursive;color:#c8f25c}
#ny h2 b{display:block;font-size:88px;line-height:1.1;color:#c8f25c}
#ny p{margin:10px 0;font-size:16px;line-height:1.45}
#ny .flag{width:90px;height:7px;margin:16px auto;border-radius:4px;background:linear-gradient(90deg,#1eb53a 33.3%,#fff 0 66.6%,#0072c6 0)}
#ny button{width:100%;padding:14px;border:0;border-radius:14px;background:#c8f25c;color:#063c35;font:700 16px inherit;font-family:inherit;cursor:pointer}
@keyframes ny-in{from{opacity:0;transform:translateY(24px)}}
@media (prefers-reduced-motion:reduce){#ny{animation:none}}
</style>
<svg viewBox="0 0 300 80" aria-hidden="true">${burst(55,42,"#7d9dff")}${burst(150,36,"#c8f25c")}${burst(245,46,"#fff")}</svg>
<h2 id="ny-title"><i>Happy</i>New Year<b>2027</b></h2>
<p>Wishing you joy, good health and prosperity all year long.</p>
<p>Thank you, from SL Pay</p>
<div class="flag" aria-hidden="true"></div>
<button type="button" autofocus>Continue</button>`;
d.querySelector("button").onclick=()=>d.close();
d.addEventListener("close",()=>{try{localStorage.setItem(KEY,"1")}catch(e){}d.remove()});
document.body.appendChild(d);
d.showModal();
})();
