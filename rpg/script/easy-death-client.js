// Easy death uses owner-scoped callable escrow; the client never writes wallet balances.
export function attachEasyDeathEscrow(game){
 const saves=game.saves,slot=saves?.ref?.id;
 if(!saves?.uid||saves.testMode||saves.emulator||!["character","character2","character3"].includes(slot))return;
 let modules;
 const call=async(name,payload={})=>{
  if(saves.auth?.currentUser?.uid!==saves.uid)throw Error("RPG account changed.");
  modules??=Promise.all([import("../../script/firebase.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-functions.js")]);
  const [{app},{getFunctions,httpsCallable}]=await modules;
  const run=httpsCallable(getFunctions(app,"us-central1"),name);
  return (await run({slot,...payload})).data;
 };
 saves.dropEasyDeathCoins=async record=>{
  const {id,sceneId,x,y}=record;
  return (await call("dropRpgEasyDeathCoins",{id,sceneId,x,y})).grave;
 };
 saves.reclaimEasyDeathCoins=async id=>(await call("reclaimRpgEasyDeathCoins",{id})).ok===true;
 saves.syncEasyDeathGraves=async ()=>{
  const response=await call("listRpgEasyDeathGraves");
  if(game.saves!==saves||game.featureState?.characterMode?.difficulty!=="easy")return;
  const f=game.featureState,items=Array.isArray(f.recoveryGraves)?f.recoveryGraves.filter(r=>!r.coins):[];
  f.recoveryGraves=[...items,...(Array.isArray(response.graves)?response.graves:[])];
 };
}
