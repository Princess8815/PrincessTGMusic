
import {deathPenalty} from "./food.js";
export const GRAVE_TIERS=Object.freeze([
 {duration:300000,cost:0,label:"5 minutes"},
 {duration:3600000,cost:250,label:"1 hour"},
 {duration:21600000,cost:1000,label:"6 hours"},
 {duration:86400000,cost:5000,label:"24 hours"}
]);
const isInt=(n)=>Number.isSafeInteger(n)&&n>=0;
export const earlyDeathCoinAmount=balance=>isInt(balance)?Math.floor(balance/100):0;
export function isHardcoreRetired(features){return Boolean(isInt(features?.hardcoreDeath?.at)&&features.hardcoreDeath.at>0);}
export function isDangerousDeath(g){
 const scene=g.scene;
 if(!scene||scene.dangerousDeath===false)return false;
 if(scene.dangerousDeath===true)return true;
 if(scene.dungeon)return false;
 return deathPenalty(g.world,g.player)>0;
}
export function graveTier(g){const n=g.featureState?.graveTier;return Number.isInteger(n)&&Object.hasOwn(GRAVE_TIERS,n)?n:0;}
export function upgradeRecoveryGrave(g){
 const next=graveTier(g)+1,tier=GRAVE_TIERS[next];if(!tier)return "You already have the longest grave duration.";
 if(g.dying||g.saves?.bankPending||g.saves?.deathPending||g.inventory.isBusy?.())return "Finish your current action first.";
 if(!g.inventory.exchange([{id:"coin",quantity:tier.cost}],[]))return "Not enough Village Coins.";
 (g.featureState??={}).graveTier=next;void g.saves?.save?.();
 return "";
}
function locationFor(g){const s=g.scene,p=g.player,t=s.tileSize??g.world.tileSize;return {sceneId:s===g.world?"outside":s.id,x:Math.floor(p.x/t),y:Math.floor(p.y/t)};}
function carried(g){
 const i=g.inventory,e=g.player.equipment,all=[...i.slots,...Object.values(e.slots),...Object.values(e.extraSlots??{})];
 const items=new Map();
 for(const a of all){if(a&&g.world.items[a.id]&&!g.world.items[a.id].temporary&&isInt(a.quantity)&&a.quantity>0)items.set(a.id,(items.get(a.id)??0)+a.quantity);}
 if(isInt(i.coins)&&i.coins>0)items.set("coin",i.coins+(items.get("coin")??0));
 return [...items].map(([id,quantity])=>({id,quantity}));
}
function discardCarried(g){
 g.inventory.slots.fill(null);g.inventory.coins=0;const e=g.player.equipment;
 for(const key of Object.keys(e.slots))e.slots[key]=null;
 for(const key of Object.keys(e.extraSlots??{}))e.extraSlots[key]=null;
 g.inventory.render();g.tools?.refresh?.();g.equipmentHUD?.render?.();
}
// Purpose-built wallet API must atomically debit and record owner/slot escrow;
// never issue a general wallet update or a client-authorized refund.
export async function prepareModeDeath(g,now=Date.now()){
 const f=g.featureState??={},mode=f.characterMode?.difficulty??"normal";
 if(!isDangerousDeath(g))return {kind:"safe"};
 const place=locationFor(g);
 if(mode==="hardcore"){
  const totalLevel=Object.values(g.player.skills??{}).reduce((sum,v)=>sum+(isInt(v?.level)?v.level:0),0);
  f.hardcoreDeath={...place,at:now,totalLevel,memorial:totalLevel>2000,name:g.player.character?.name??""};
  return {kind:"hardcore",record:f.hardcoreDeath};
 }
 const expiry=now+(mode==="easy"?GRAVE_TIERS[0].duration:GRAVE_TIERS[graveTier(g)].duration),id=globalThis.crypto.randomUUID();
 const record={...place,id,expiresAt:expiry,items:[],coins:0};
 if(mode==="easy"){
  if(g.saves?.testMode&&isInt(g.saves.testCoins)){record.coins=earlyDeathCoinAmount(g.saves.testCoins);g.saves.testCoins-=record.coins;g.saves.renderTestWallet?.();}
  else if(!g.saves?.uid&&typeof g.saves?.dropEasyDeathCoins!=="function")return {kind:"easy",amount:0};
  else if(typeof g.saves?.dropEasyDeathCoins==="function"){
   const escrow=await g.saves.dropEasyDeathCoins(record);
   if(escrow){
    if(!isInt(escrow.coins)||!isInt(escrow.expiresAt)||escrow.id!==record.id)throw Error("Invalid death escrow result");
    record.coins=escrow.coins;record.expiresAt=escrow.expiresAt;
   }
  }else return {kind:"easy-unavailable"};
  if(!record.coins)return {kind:"easy",amount:0};
 }else{
  record.items=carried(g);if(!record.items.length)return {kind:"normal",amount:0};
  discardCarried(g);
 }
 const graves=(Array.isArray(f.recoveryGraves)?f.recoveryGraves:[]).filter(a=>a.expiresAt>now);
 f.recoveryGraves=[...graves,record];
 return {kind:mode,amount:record.coins,record};
}
export function syncDeathGraves(g,now=Date.now()){
 const s=g.scene;if(!Array.isArray(s?.objects))return;
 const sceneId=s===g.world?"outside":s.id,graves=g.featureState?.recoveryGraves,live=Array.isArray(graves)?graves.filter(a=>a?.sceneId===sceneId&&a.expiresAt>now&&typeof a.id==="string"&&Number.isFinite(a.x)&&Number.isFinite(a.y)):[];
 const memorial=g.featureState?.hardcoreDeath;
 if(memorial?.memorial===true&&memorial.sceneId===sceneId)live.push({...memorial,id:"memorial"});
 for(const m of g.accountHardcoreMemorials??[])if(m?.memorial===true&&m.sceneId===sceneId&&Number.isFinite(m.x)&&Number.isFinite(m.y))live.push({...m,id:"memorial-"+m.slotId});
 const keep=new Set(live.map(a=>a.id));
 for(let i=s.objects.length-1;i>=0;i--)if(s.objects[i].deathGrave&&!keep.has(s.objects[i].deathGrave))s.objects.splice(i,1);
 for(const a of live)if(!s.objects.some(o=>o.deathGrave===a.id))s.objects.push({id:"death-recovery-"+a.id,type:"sign",x:a.x,y:a.y,deathGrave:a.id,text:a.id.startsWith("memorial")?"In memory of "+a.name+" · "+a.totalLevel+" total levels":a.coins?"Recover your dropped Star Coins":"Recover your dropped belongings",collected:false});
}
export async function reclaimDeathLoot(g,object,now=Date.now()){
 if(!object?.deathGrave||object.deathGrave.startsWith("memorial"))return false;
 if(g.reclaimingDeathLoot)return true;
 const f=g.featureState,graves=f?.recoveryGraves,grave=Array.isArray(graves)?graves.find(a=>a.id===object.deathGrave):null;
 if(!grave||grave.expiresAt<=now){g.notify("Your dropped belongings expired.");syncDeathGraves(g,now);return true;}
 g.reclaimingDeathLoot=true;
 try{
  if(grave.coins){
   if(g.saves?.testMode&&isInt(g.saves.testCoins)){g.saves.testCoins+=grave.coins;g.saves.renderTestWallet?.();}
   else if(!(await g.saves?.reclaimEasyDeathCoins?.(grave.id))){g.notify("Star Coin recovery is unavailable.");return true;}
  }
  const left=[];
  for(const {id,quantity} of grave.items){
   if(!g.world.items[id]||!isInt(quantity)||quantity===0)continue;
   const take=Math.min(quantity,g.inventory.capacityFor(id));
   const added=take>0&&g.inventory.add(id,take,false)?take:0;
   if(quantity>added)left.push({id,quantity:quantity-added});
  }
  if(left.length){grave.items=left;grave.coins=0;}else f.recoveryGraves=graves.filter(a=>a!==grave);
  syncDeathGraves(g,now);g.inventory.render();
  g.notify(left.length?"Some belongings recovered. Make room for the rest.":"Dropped belongings recovered.");
  await g.saves?.flush?.();return true;
 }finally{g.reclaimingDeathLoot=false;}
}
