const ENDPOINT="https://princesstg-cd-store-live.transgirl1991.workers.dev/games/civilisation";
const INTERVAL_MS=60_000;
const countsFields=[["playing","Players online"],["played24h","Online in the last 24 hours"],["allTime","Players who started a game"]];
const validCounts=result=>countsFields.every(([key])=>Number.isSafeInteger(result?.[key])&&result[key]>=0);

export function mountCivilisationPresence(root,{isPlaying=()=>true,win=globalThis,endpoint=ENDPOINT}={}){
 const doc=root.ownerDocument;
 if(!doc)return {connect(){},destroy(){}};
 const ownHost=!root.querySelector("[data-civ-player-counts]");
 const host=ownHost?doc.createElement("aside"):root.querySelector("[data-civ-player-counts]");
 if(ownHost){
  host.setAttribute("data-civ-player-counts","");
  host.setAttribute("aria-label","Civilisation player counts (owner only)");
  host.className="civ-player-counts";
  (root.querySelector(".civ-heading")??root).append(host);
 }
 host.hidden=true;
 const rows=new Map(countsFields.map(([key,label])=>{
  const row=doc.createElement("span"), value=doc.createElement("strong");
  row.textContent=label+": ";
  row.append(value);
  host.append(row);
  return [key,value];
 }));
 let user=null,canRead=false,eligibility=null,session=0,busy=false,last=0,wasPlaying=false,pendingStart=false;
 const fmt=new Intl.NumberFormat();
 async function request(current,action){
  const idToken=await current.getIdToken();
  if(user!==current)return null;
  const response=await win.fetch(endpoint,{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},
    keepalive:action==="presence-heartbeat",signal:AbortSignal.timeout(12_000),body:JSON.stringify({action,idToken})});
  if(response.status===403&&action==="presence-counts")return false;
  if(!response.ok)throw Error("Player counts unavailable.");
  return response.json();
 }
 async function refresh(force=false){
  if(!user||busy||doc.visibilityState==="hidden"||(!force&&Date.now()-last<INTERVAL_MS-1000))return;
  const current=user,version=session;busy=true;last=Date.now();
  try{
   if(isPlaying()){
    try{await request(current,"presence-heartbeat");}catch{/* Gameplay must never depend on analytics. */}
   }
   if(!canRead||eligibility===false||version!==session)return;
   const data=await request(current,"presence-counts");
   if(version!==session)return;
   if(data===false){eligibility=false;host.hidden=true;return;}
   if(!validCounts(data))return;
   eligibility=true;
   for(const [key,row] of rows)row.textContent=fmt.format(data[key]);
   host.hidden=false;
  }catch{/* Hide a denied account without disturbing gameplay on transient errors. */}
  finally{if(version===session){busy=false;if(pendingStart){pendingStart=false;void refresh(true);}}}
 }
 const tick=()=>void refresh();
 const visibility=()=>{if(doc.visibilityState!=="hidden")void refresh(true);};
 const timer=win.setInterval(tick,INTERVAL_MS);
 doc.addEventListener("visibilitychange",visibility);
 return {
  connect(next){
   const account=next&&!next.isAnonymous?next:null, ownerEligible=account?.emailVerified===true;
   if(account===user&&ownerEligible===canRead)return;
   user=account;canRead=ownerEligible;eligibility=null;session++;busy=false;last=0;pendingStart=false;host.hidden=true;
   wasPlaying=!!isPlaying();
   if(user)void refresh(true);
  },
  activityChanged(){
   const active=!!isPlaying(), started=active&&!wasPlaying;
   wasPlaying=active;
   if(user&&started){if(busy)pendingStart=true;else void refresh(true);}
  },
  destroy(){user=null;session++;win.clearInterval(timer);doc.removeEventListener("visibilitychange",visibility);if(ownHost)host.remove();else host.hidden=true;},
 };
}
