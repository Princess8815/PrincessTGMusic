// Serialize character loads and account changes within this browser/origin.
// The old RPG keeps the lock until the cloud save has actually succeeded.
const LOCK="princesstg:account-rpg-session:v1";
const CHANNEL=LOCK+":handoff";
let localSession=null;
function supported(){return !!globalThis.navigator?.locks&&typeof BroadcastChannel==="function";}
function error(message){return Object.assign(new Error(message),{code:"ptg/session-handoff"});}
async function exclusive(task){
 if(!supported())throw error("This browser cannot safely coordinate account switches. Close the RPG in other tabs and use a browser with Web Locks.");
 const controller=new AbortController(),channel=new BroadcastChannel(CHANNEL);
 let timer;
 try{
  const requested=navigator.locks.request(LOCK,{mode:"exclusive",signal:controller.signal},async()=>{
   clearTimeout(timer);return task();
  });
  timer=setTimeout(()=>controller.abort(),30000);
  channel.postMessage({type:"request"});
  if(localSession)void localSession.handoff();
  try{return await requested;}catch(e){if(e.name==="AbortError")throw error("The other RPG tab has not confirmed its save. Keep that tab open, check its save status, and retry.");throw e;}
 }finally{clearTimeout(timer);channel.close();}
}
export function withAccountHandoff(action){return exclusive(action);}
export async function acquireRpgSession(saveAndFreeze){
 let release,resolveReady,rejectReady;
 const ready=new Promise((resolve,reject)=>{resolveReady=resolve;rejectReady=reject;});
 void exclusive(async()=>{
  let closing=false,ended=false;
  const channel=new BroadcastChannel(CHANNEL);
  const held=new Promise(resolve=>{release=()=>{if(ended)return;ended=true;channel.close();if(localSession===session)localSession=null;resolve();};});
  const session={handoff:async()=>{
   if(closing||ended)return;
   closing=true;
   try{if(await saveAndFreeze())release();}catch(e){console.warn("RPG handoff refused",e);}
   finally{closing=false;}
  }};
  localSession=session;
  channel.onmessage=e=>{if(e.data?.type==="request")void session.handoff();};
  resolveReady(release);
  await held;
 }).catch(rejectReady);
 return ready;
}
