/* SL Pay currency converter. Guide rates only: it does not exchange or move any money.
   Uses helpers from app.js: page, icon, I, esc, toast, $, back. */
const FX_LIST=[["SLE","NLe","Sierra Leone leone","🇸🇱"],["USD","$","US dollar","🇺🇸"],["EUR","€","Euro","🇪🇺"],["GBP","£","British pound","🇬🇧"],["NGN","₦","Nigerian naira","🇳🇬"],["GHS","GH₵","Ghanaian cedi","🇬🇭"],["GNF","FG","Guinean franc","🇬🇳"],["LRD","L$","Liberian dollar","🇱🇷"],["XOF","CFA","West African CFA franc","🌍"],["CNY","¥","Chinese yuan","🇨🇳"],["AED","AED","UAE dirham","🇦🇪"],["ZAR","R","South African rand","🇿🇦"]];
const FX_KEY="slpay-fx";
const fxSaved=()=>{try{const s=JSON.parse(localStorage.getItem(FX_KEY));return s&&s.rates&&s.rates.SLE&&s.rates.USD?s:null}catch(e){return null}};
async function fxLoad(){
 try{
  const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);
  const r=await fetch("https://open.er-api.com/v6/latest/USD",{signal:c.signal});clearTimeout(t);
  const j=await r.json();
  if(j.result==="success"&&j.rates&&j.rates.SLE){
   const s={rates:j.rates,at:j.time_last_update_utc||new Date().toUTCString(),saved:Date.now()};
   try{localStorage.setItem(FX_KEY,JSON.stringify(s))}catch(e){}
   return {...s,old:false};
  }
 }catch(e){}
 const s=fxSaved();
 return s?{...s,old:true}:null;
}
const fxFlag=c=>(FX_LIST.find(x=>x[0]===c)||[])[3]||"";
const fxLab=c=>c==="SLE"?"NLe":c;
const fxRes=n=>n>=1?n.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}):n.toLocaleString("en-US",{maximumSignificantDigits:4});
const fxNum=n=>n>=1000?n.toLocaleString("en-US",{maximumFractionDigits:2}):n>=1?n.toLocaleString("en-US",{maximumFractionDigits:4}):n.toLocaleString("en-US",{maximumSignificantDigits:4});
async function fxPage(){
 const opts=sel=>FX_LIST.map(c=>`<option value="${c[0]}"${c[0]===sel?" selected":""}>${esc(fxLab(c[0]))} · ${esc(c[2])}</option>`).join("");
 const p=page("Currency converter",`<small id="fxnote">Getting today's rates…</small>
  <div class="card col">
   <div style="min-width:0"><label for="fxamt">Amount</label><input id="fxamt" inputmode="decimal" autocomplete="off" value="100" aria-label="Amount to convert"></div>
   <div style="min-width:0"><label for="fxfrom">From</label><div style="display:flex;align-items:center;gap:12px"><span id="fxff" aria-hidden="true" style="font-size:36px;line-height:1;width:46px;text-align:center;flex:none">🇸🇱</span><select id="fxfrom" style="flex:1;min-width:0;width:0">${opts("SLE")}</select></div></div>
   <button type="button" class="btn alt" id="fxswap" aria-label="Swap currencies"><span aria-hidden="true">⇅</span> Swap</button>
   <div style="min-width:0"><label for="fxto">To</label><div style="display:flex;align-items:center;gap:12px"><span id="fxtf" aria-hidden="true" style="font-size:36px;line-height:1;width:46px;text-align:center;flex:none">🇺🇸</span><select id="fxto" style="flex:1;min-width:0;width:0">${opts("USD")}</select></div></div>
  </div>
  <div class="card"><small>Result</small><div class="amt" id="fxout" aria-live="polite">…</div><small id="fxrate"></small></div>
  <small>Guide rates only. Banks and money changers use their own rates. SL Pay does not exchange money here.</small>`);
 const data=await fxLoad();
 if(!$("#fxamt"))return;
 if(!data){$("#fxnote").textContent="Rates are not available. Check your internet and open this page again.";$("#fxout").textContent="–";return}
 const rate=(a,b)=>data.rates[b]/data.rates[a];
 const calc=()=>{
  const raw=$("#fxamt").value.replace(/,/g,"").trim(),a=$("#fxfrom").value,b=$("#fxto").value;
  const n=/^\d*\.?\d+$|^\d+\.$/.test(raw)?Number(raw):NaN,r=rate(a,b);
  $("#fxff").textContent=fxFlag(a);$("#fxtf").textContent=fxFlag(b);
  $("#fxrate").textContent=fxFlag(a)+" 1 "+fxLab(a)+" = "+fxNum(r)+" "+fxLab(b)+" "+fxFlag(b);
  $("#fxout").textContent=Number.isFinite(n)&&n>=0&&n<=1e12?fxFlag(b)+" "+fxLab(b)+" "+fxRes(n*r):"Enter an amount";
 };
 $("#fxnote").textContent=(data.old?"Offline: showing the last saved rates. ":"Live rates. ")+"Updated "+String(data.at).replace(/ \+0000$/," UTC");
 p.oninput=e=>{if(e.target.id==="fxamt"||e.target.tagName==="SELECT")calc()};
 p.onclick=e=>{
  if(e.target.closest("[data-back]"))return back();
  if(e.target.closest("#fxswap")){const f=$("#fxfrom"),t=$("#fxto"),v=f.value;f.value=t.value;t.value=v;calc()}
 };
 calc();
}
