import {practiceArrowImpact} from "./willowfin-practice-yard.js";

// Archery materials and two-stage bow production. Existing finished bow and
// arrow IDs stay intact so current inventories and equipment remain valid.
export const LEGACY_BOW_TIERS={
 wooden_bow:{wood:"wood",level:1,range:10,attack:2,strength:1,draw:4},
 oak_bow:{wood:"oak_log",level:5,range:12,attack:5,strength:3,draw:4},
 pine_bow:{wood:"pine_log",level:5,range:13,attack:6,strength:3,draw:3}
};
// All wood item IDs in the shipped tree catalogue, including future map unlocks.
export const BOW_WOODS=[
 ["wood","Wooden",1],["birch_log","Birch",5],["oak_log","Oak",10],["pine_log","Pine",15],["willow_log","Willow",20],["maple_log","Maple",25],["cherry_log","Cherry Blossom",30],["dark_oak_log","Dark Oak",35],["frost_log","Frost",40],["blood_log","Blood",45],["magic_log","Magic",50],["golden_log","Golden",55],["axolotl_log","Axolotl",60],["crystal_log","Crystal",70],["ancient_log","Ancient",80]
];
export const BOW_TIERS=Object.fromEntries(BOW_WOODS.flatMap(([wood,name,level],tier)=>["short","long"].map(kind=>{
 const long=kind==="long",prefix=wood==="wood"?"wooden":wood.replace(/_log$/,"");
 return [prefix+"_"+kind+"_bow",{wood,name:name+" "+(long?"Longbow":"Shortbow"),kind,level:level+(long?3:0),range:10+tier+(long?5:0),attack:2+tier*3+(long?2:0),strength:1+tier*2+(long?2:0),draw:long?5:3,logs:long?2:1,cutXp:6+tier*4+(long?5:0),stringXp:4+tier*3+(long?4:0)}];
})));
export const ARROW_TIERS=["bronze","iron","zinc","steel","brass","nickel","stainless_steel","platinum","titanium","mithril","adamantite","runite","axolotlite"];
export const ARROW_RANGE_LEVELS=[1,5,10,15,20,25,30,40,50,60,70,80,90];
export const isBow=item=>Boolean(item&&(item.weaponClass==="bow"||item.category==="Weapon"&&(/\bbow\b/i.test(item.name??"")||/_bow$/.test(item.id??""))));
export const isArrow=id=>typeof id==="string"&&/_arrow$/.test(id);
export const archeryRecipe=id=>id==="arrow_shaft"||/_bow(?:_u)?$|_arrow(?:_tip)?$/.test(id);
export function registerArcheryItems(items,stock){
 items.bow_string={...items.bow_string,name:"Bow String",category:"Supply",icon:"🧶",maxStack:1,stackLimit:1,source:"Spinning Wheel / General Store"};
 for(const [id,d] of Object.entries({...LEGACY_BOW_TIERS,...BOW_TIERS})){
  if(!items[d.wood])continue;
  const legacy=Object.hasOwn(LEGACY_BOW_TIERS,id);
  const bow=items[id]??(items[id]={name:d.name,category:"Weapon",equipmentSlot:"sword",icon:"🏹",maxStack:1,source:"Fletching",status:"Available"});
  if(legacy)Object.assign(bow,{status:"Legacy equipment",source:"Legacy; no longer carved"});
  else Object.assign(bow,{bowKind:d.kind,woodType:d.wood});
  Object.assign(bow,{weaponClass:"bow",twoHanded:true,rangedLevel:d.level,bowRange:d.range,attackLevel:1,rangedAttack:d.attack,rangedStrength:d.strength,attackSpeed:d.draw,description:"Hold interact to draw; release to shoot. Full draw: "+d.range+" tiles."});
  items[id+"_u"]={name:bow.name+" (u)",category:"Material",icon:"🏹",maxStack:1,stackLimit:1,source:"Fletching",description:"Unstrung bow. Add one Bow String to finish it.",bowKind:d.kind,woodType:d.wood,...(legacy?{status:"Legacy equipment"}:{status:"Available"})};
 }
 for(const [i,metal] of ARROW_TIERS.entries()){
  const id=metal+"_arrow",a=items[id];if(!a)continue;
  Object.assign(a,{maxStack:9999,stackLimit:9999,rangedStrength:3+i*2,rangedAttack:0,rangedLevel:ARROW_RANGE_LEVELS[i]});
  items[id+"_tip"]={name:a.name+" Tip",category:"Material",icon:"➶",maxStack:9999,stackLimit:9999,source:"Smithing",description:"Smith 15 from one "+items[metal+"_bar"]?.name+"."};
 }
 for(const id of ["arrow_shaft","feather"])if(items[id])Object.assign(items[id],{maxStack:9999,stackLimit:9999});
 stock.bow_string={stock:5,price:2};delete stock.wooden_bow;stock.wooden_short_bow={stock:1,price:10};stock.bronze_arrow={stock:100,price:1};
}
export function archeryRecipes(base){
 const out={...base};
 // Existing unstrung legacy bows can still be completed, but not carved anew.
 for(const [id,d] of Object.entries(LEGACY_BOW_TIERS)){
  const old=base[id];if(!old)continue;
  delete out[id+"_u"];
  out[id]={skill:"fletching",level:old.level,xp:Math.max(1,Math.floor(old.xp/2)),quantity:1,ingredients:[{id:id+"_u",quantity:1},{id:"bow_string",quantity:1}],requires:[]};
 }
 for(const [id,d] of Object.entries(BOW_TIERS)){
  out[id+"_u"]={skill:"fletching",level:d.level,xp:d.cutXp,quantity:1,ingredients:[{id:d.wood,quantity:d.logs}],requires:["knife"]};
  out[id]={skill:"fletching",level:d.level,xp:d.stringXp,quantity:1,ingredients:[{id:id+"_u",quantity:1},{id:"bow_string",quantity:1}],requires:[]};
 }
 for(const metal of ARROW_TIERS){
  const id=metal+"_arrow",r=base[id];if(!r)continue;
  out[id+"_tip"]={skill:"smithing",level:r.level,xp:Math.max(1,r.xp),quantity:15,ingredients:[{id:metal+"_bar",quantity:1}],requires:[]};
  out[id]={skill:"fletching",level:r.level,xp:Math.max(1,r.xp*2),quantity:10,ingredients:[{id:"arrow_shaft",quantity:10},{id:"feather",quantity:10},{id:id+"_tip",quantity:10}],requires:[]};
 }
 if(out.arrow_shaft)out.arrow_shaft={...out.arrow_shaft,quantity:10};
 return out;
}
export function bowCharge(elapsed,drawTime){return Math.max(0,Math.min(1,elapsed/Math.max(1,drawTime)));}
export function arrowDistance(maxRange,charge){return maxRange*Math.max(0,Math.min(1,charge));}
// Camera yaw follows the same convention as the actual 3D renderer.
export const OUTDOOR_PURSUIT_TILES=64,OUTDOOR_MONSTER_RENDER_TILES=80;
export function bowAim(renderer,facing){
 const camera=renderer?.firstPersonActive||renderer?.view?.shown&&renderer.mode==="third";
 const yaw=Number.isFinite(renderer?.yaw)?renderer.yaw:0,angle=camera?Math.atan2(-Math.cos(yaw),Math.sin(yaw)):({up:-Math.PI/2,down:Math.PI/2,left:Math.PI,right:0}[facing]??0);
 const pitch=renderer?.firstPersonActive?Math.max(-Math.PI/2+.001,Math.min(Math.PI/2-.001,Number(renderer.pitch)||0)):0;
 return {angle,pitch,dx:Math.cos(angle)*Math.cos(pitch),dy:Math.sin(angle)*Math.cos(pitch),dz:Math.sin(pitch)};
}
// Gravity in tile units. Full draw is calibrated to the rated maximum
// horizontal distance on level ground with a horizontal launch from bow height.
export const ARROW_GRAVITY=9.8;
// Aim is exact at release. Only a small, constant sideways acceleration
// accumulates over the flight, and never alters the vertical gravity arc.
export function aimPrecision(level,bowAccuracy,charge){
 const skill=Math.max(1,Number(level)||1),bonus=Math.max(0,Number(bowAccuracy)||0),q=Math.max(0,Math.min(1,charge));
 return {straightChance:Math.min(.98,.58+skill*.0025+bonus*.003+q*.05),drift: .095/(1+skill*.018+bonus*.025)};
}
export function arrowDrift(aim,level,bowAccuracy,charge,rng=Math.random){
 const p=aimPrecision(level,bowAccuracy,charge),amount=rng()<p.straightChance?0:(rng()*2-1)*p.drift*Math.abs(Math.cos(aim.pitch));
 return {driftX:-Math.sin(aim.angle)*amount,driftY:Math.cos(aim.angle)*amount};
}
export function rangedAccuracy(level,bow){return 12+Math.max(1,Number(level)||1)*1.2+(Number(bow?.rangedAttack)||0)*.8;}
// Preserve bow accuracy and reach, but do not let inventory and skill bonuses
// multiply one another. Draw scales the summed damage instead of adding free damage to taps.
export const BOW_MIN_COMBAT_DRAW=.25;
const BOW_MIN_CYCLE=.60;
export function bowReleaseRecovery(drawDuration,drawnMs){
 return Math.max(0,Math.ceil(drawDuration*BOW_MIN_CYCLE)-Math.max(0,drawnMs));
}
export function rangedFullDrawDamage(bow,arrow,level=1,gearStrength=0){
 if(!arrow)return 0;
 const arrowDamage=Math.max(1,Number(arrow.rangedStrength)||1),
  bowAndGear=(Number(bow?.rangedStrength)||0)+(Number(gearStrength)||0),
  skill=Math.max(1,Number(level)||1);
 return Math.max(1,1+.5*arrowDamage+.25*bowAndGear+.085*(skill-1));
}
export function rangedMaxHit(bow,arrow,charge=1,level=1,gearStrength=0){
 const q=Math.max(0,Math.min(1,Number(charge)||0));
 if(!arrow||q<BOW_MIN_COMBAT_DRAW)return 0;
 return Math.max(1,Math.round(rangedFullDrawDamage(bow,arrow,level,gearStrength)*q));
}
export function launchVelocity(rangeTiles,charge,aim,height=1.05){
 const r=Math.max(.01,rangeTiles*Math.max(0,Math.min(1,charge))),v=Math.sqrt(ARROW_GRAVITY*r*r/(2*height));
 return {vx:aim.dx*v,vy:aim.dy*v,vz:aim.dz*v};
}
export function arrowSurvives(reason,rng=Math.random){return rng()<({ground:.75,enemy:.55,self:.55,blocked:.30}[reason]??0);}
export function ballisticArrowStep(shot,dt,scene,canOccupy,enemies,targetable,heightAt,player=null){
 const t=scene.tileSize,ground=(x,y)=>heightAt(x,y),boards=scene.practiceYard?enemies.filter(e=>e.trainingStyle==="ranged"):[],count=Math.max(1,Math.ceil(dt*Math.max(120,Math.hypot(shot.vx,shot.vy,shot.vz)*t)/3)),step=dt/count;
 for(let i=0;i<count;i++){
  const ax=shot.driftX??0,ay=shot.driftY??0,x=shot.x+(shot.vx*step+ax*step*step/2)*t,y=shot.y+(shot.vy*step+ay*step*step/2)*t,h=shot.height+shot.vz*step-ARROW_GRAVITY*step*step/2;
  const from=boards.length?{x:shot.x,z:shot.y,h:shot.height}:null,previousHeight=shot.height;shot.age+=step;shot.vx+=ax*step;shot.vy+=ay*step;shot.vz-=ARROW_GRAVITY*step;shot.peakHeight=Math.max(shot.peakHeight??previousHeight,previousHeight,h);
  if(!canOccupy(scene,x,y,1))return {done:true,reason:"blocked"};
  shot.x=x;shot.y=y;shot.height=h;shot.pitch=Math.atan2(shot.vz,Math.hypot(shot.vx,shot.vy));if(Math.hypot(shot.vx,shot.vy)>1e-8)shot.angle=Math.atan2(shot.vy,shot.vx);
  if(h<=ground(x,y)+.035){shot.height=ground(x,y)+.035;return {done:true,reason:"ground"};}
  // A self-hit requires a genuinely returning arrow crossing the top of the
  // player's body from above, never a shot directed at the ground or feet.
  if(shot.age>.3&&shot.vz<0&&player&&Math.hypot(player.x-x,player.y-y)<=t*.32){
   const head=ground(player.x,player.y)+(player.jumpHeight??0)+1.16;
   if(shot.peakHeight>=head+.15&&previousHeight>head&&h<=head)return {done:true,reason:"self"};
  }
  if(scene.id!=="outside"&&h>ground(x,y)+3.2)return {done:true,reason:"blocked"};
  // Practice boards are flat faces. Test the swept segment, so a fast
  // arrow hits the exact ring instead of skipping through or rounding off.
  let board=null,impact=null;
  for(const e of boards){
   if(!targetable(e)||Math.abs(e.x-x)>t)continue;
   const q=practiceArrowImpact(e,t,ground(e.x,e.y),from,{x,z:y,h});
   if(q&&(!impact||q.u<impact.u)){board=e;impact=q;}
  }
  if(board){shot.x=impact.x;shot.y=impact.z;shot.height=impact.h;return {done:true,reason:"enemy",enemy:board,practiceImpact:impact};}
  const hit=enemies.find(e=>{if(e.trainingStyle==="ranged"||!targetable(e)||e.jump||Math.hypot(e.x-x,e.y-y)>(e.hitRadius??shot.hitRadius))return false;const base=ground(e.x,e.y),body=e.boss?2.05:/chicken|rat|slime|mole/i.test(e.def?.appearance??e.def?.name??"")?.85:1.25;return e.rangeTarget?Math.abs(h-(base+.9))<=e.hitRadius/t:h>=base&&h<=base+body;});
  if(hit)return {done:true,reason:"enemy",enemy:hit};
  if(shot.age>20)return {done:true,reason:"expired"};
 }
 return {done:false};
}
export function arrowStep(shot,dt,scene,canOccupy,enemies,targetable,heightAt=null){
 let remaining=Math.min(shot.remaining,Math.max(0,dt)*shot.speed);
 // Substeps prevent tunnelling through walls and monsters at high draw.
 while(remaining>0.0001){
  const step=Math.min(remaining,3),x=shot.x+shot.dx*step,y=shot.y+shot.dy*step;
  const spatial=heightAt&&Number.isFinite(shot.height),h=spatial?shot.height+(shot.dz??0)*step/scene.tileSize:0;
  if(!canOccupy(scene,x,y,1)||spatial&&h<heightAt(x,y)+.035)return {done:true,reason:"blocked"};
  shot.x=x;shot.y=y;if(spatial)shot.height=h;shot.remaining-=step;remaining-=step;
  const hit=enemies.find(e=>{
   if(!targetable(e)||e.jump||Math.hypot(e.x-x,e.y-y)>shot.hitRadius)return false;
   if(!spatial)return true;
   const ground=heightAt(e.x,e.y),body=e.boss?2.05:/chicken|rat|slime|mole/i.test(e.def?.appearance??e.def?.name??"")?.85:1.25;
   return h>=ground-.05&&h<=ground+body;
  });
  if(hit)return {done:true,enemy:hit};
 }
 return {done:shot.remaining<=.0001,reason:shot.remaining<=.0001?"range":""};
}
 
export const isCombatWeapon=item=>Boolean(item&&(isBow(item)||item.weaponClass||item.equipmentSlot==="sword"||item.toolType==="sword"||item.category==="Weapon"));
export const isWeaponSheathed=player=>!!(player?.weaponSheathed||player?.sprinting);
export const visibleHeldItem=(player,item)=>isWeaponSheathed(player)&&isCombatWeapon(item)?null:item;
