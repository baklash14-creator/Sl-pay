/* ---------- phone notifications (Web Push). Uses the helpers from app.js and loans.js. ---------- */
const PUSH_OK="serviceWorker"in navigator&&"PushManager"in window&&"Notification"in window;
const pushSub=async()=>PUSH_OK?(await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription():null;
const pushSave=s=>{const j=s.toJSON();return loanRpc("slp_push_save",{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth})};
/* after signing in: tie this phone's subscription to the account that is open */
async function pushSync(){try{const s=await pushSub();if(s&&Notification.permission==="granted")await pushSave(s)}catch(e){}}
/* on sign out: this phone must stop showing this person's alerts */
async function pushDrop(){
 try{const s=await pushSub();if(!s)return;
  if(session)loanRpc("slp_push_remove",{p_endpoint:s.endpoint});
  await s.unsubscribe()}catch(e){}
}
async function pushTurnOn(){
 try{
  if(await Notification.requestPermission()!=="granted")return toast("Allow notifications for SL Pay in your phone settings.");
  const k=await post("/functions/v1/push",{key:true});
  if(!k.key)return toast(k.offline?OFFLINE:"Could not turn on notifications. Try again.");
  const reg=await navigator.serviceWorker.ready;
  const raw=atob(k.key.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-k.key.length%4)%4));
  const s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(raw,c=>c.charCodeAt(0))});
  const r=await pushSave(s);
  if(r.error){s.unsubscribe();return toast(r.error)}
  toast("Phone notifications are on");
 }catch(e){toast("Could not turn on notifications. Try again.")}
}
async function pushSheet(){
 if(!PUSH_OK)return toast(/iPhone|iPad/.test(navigator.userAgent)?"On iPhone: tap Share, Add to Home Screen, then open SL Pay from there.":"Open slpay.vercel.app in Chrome to turn on notifications.");
 const on=Notification.permission==="granted"&&!!await pushSub();
 sheet(`<h2>Phone notifications</h2><p style="margin:0">${on?"On for this phone. You get an alert for every SL Pay notification, even when the app is closed.":"Get an alert on this phone for every SL Pay notification, even when the app is closed."}</p>
  <button type="button" class="btn" style="margin-top:16px" id="pushgo">${on?"Turn off":"Turn on"}</button><button type="button" class="btn alt" style="margin-top:10px" id="pushx">Close</button>`);
 $("#pushx").onclick=closeSheet;
 $("#pushgo").onclick=async()=>{closeSheet();if(on){await pushDrop();toast("Phone notifications are off")}else pushTurnOn()};
}
