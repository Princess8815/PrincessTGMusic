// A single non-stacking global event. Server timestamp + duration avoids admin clock skew.
export function validEventSettings(multiplierTenths,durationMinutes){
  return Number.isInteger(multiplierTenths)&&multiplierTenths>=10&&multiplierTenths<=1000&&Number.isInteger(durationMinutes)&&durationMinutes>=1&&durationMinutes<=10080;
}
export function eventState(event,now=Date.now()){
  const start=event?.startedAt?.toMillis?.();
  if(!event?.active||!Number.isFinite(start)||!validEventSettings(event.multiplierTenths,event.durationMinutes))return {multiplier:1,remaining:0,active:false};
  const remaining=Math.max(0,start+event.durationMinutes*60000-now);
  return remaining>0?{multiplier:event.multiplierTenths/10,remaining,active:true}:{multiplier:1,remaining:0,active:false};
}
export function boostedXp(amount,event,now=Date.now()){
  return Math.floor(amount*eventState(event,now).multiplier);
}
export function eventLabel(event,now=Date.now()){
  const state=eventState(event,now);
  if(!state.active)return "No active XP event";
  const seconds=Math.ceil(state.remaining/1000),h=Math.floor(seconds/3600),m=Math.floor(seconds/60)%60,s=seconds%60;
  return state.multiplier+"× XP · "+h+"h "+String(m).padStart(2,"0")+"m "+String(s).padStart(2,"0")+"s remaining";
}
export async function watchGlobalXp(callback){
  const [{db},{doc,onSnapshot}]=await Promise.all([import("../../script/firebase.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js")]);
  return onSnapshot(doc(db,"rpgEvents","globalXp"),{includeMetadataChanges:true},snapshot=>{
    callback(snapshot.metadata.fromCache?null:snapshot.exists()?snapshot.data():null);
  },error=>{console.warn("XP event unavailable",error);callback(null);});
}
