import {payDungeonEntry,enterDungeonRun} from "./dungeon-tutorial.js";
import {moveThroughPortal} from "./house.js";
import {rollShards} from "./stamina-shards.js";
import {createEnemies} from "./combat.js";
import {collectDungeonLoot,clearDungeon} from "./fisher-quest.js";
import {cancelDungeonRun} from "./dungeon-timing.js";
export const MINE="mining-dungeon",KING="abyssal_king";
const oreIds=["copper","iron","titanium"],colors=["#b66d42","#9b7773","#819bb2"];
export function addMiningDungeon(w,farmHeight){
 const width=19,height=49,tiles=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>x>0&&x<18&&y>0&&y<48&&(y%12!==0||x===9)?".":"#").join(""));
 const gates=[36,24,12];for(const y of gates)tiles[y]=tiles[y].slice(0,9)+"#"+tiles[y].slice(10);
 const d={id:MINE,name:"Abyssal Mines",dungeon:true,elevation:-1,width,height,tileSize:w.tileSize,tiles,baseTiles:[...tiles],items:w.items,spawn:{x:9,y:46},portals:[{x:9,y:47,target:"outside",label:"Leave Abyssal Mines"}],objects:[],enemySpawns:[...oreIds.map((id,i)=>({id:"guardian-"+id,monster:id+"_golem",x:9,y:42-i*12})),{id:"abyssal-king",monster:KING,boss:true,x:9,y:6}],regions:[{id:MINE,name:"Abyssal Mines",startY:0,endY:height}],trees:new Map(),rocks:new Map(),treeByTile:{},rockByTile:{},buildings:[],furniture:[]};
 w.interiors[MINE]=d;w.portals.push({x:9,y:farmHeight+3,target:MINE,label:"Enter Abyssal Mines (10 stamina)"});w.returnPoints[MINE]={x:9,y:farmHeight+4};w.objects.push({id:"abyssal-mine-entrance",type:"sign",x:8,y:farmHeight+3,text:"Abyssal Mines · Members only. Bring a pickaxe and strong equipment."});
}
export const ABYSSAL_MODES={easy:{hp:.7,combat:.7,damage:.65,coins:100},medium:{hp:1,combat:1,damage:1,coins:150},hard:{hp:1.5,combat:1.3,damage:1.35,coins:250}};
export function openMiningEntrance(g){
 if(!g.player.paidMembership){g.notify("Paid membership required to enter Abyssal Mines.");return;}
 if(g.combat.hostile())return;
 const h=g.servicesHUD;if(!h.open({name:"Abyssal Mines",heading:"Choose difficulty",empty:""},"abyssal-selection"))return;
 h.content.replaceChildren();
 const modes=Object.keys(ABYSSAL_MODES);
 for(const [i,mode] of modes.entries()){const b=document.createElement("button");b.type="button";b.className="cellar-mode";b.textContent=mode[0].toUpperCase()+mode.slice(1)+" · 10 stamina";b.disabled=i>(g.player.abyssalHighestClear??0);if(b.disabled)b.textContent+=" · Clear "+modes[i-1]+" first";b.onclick=()=>{h.close();if(!g.player.paidMembership||g.combat.hostile()||i>(g.player.abyssalHighestClear??0)||!payDungeonEntry(g))return;resetMiningDungeon(g,mode);g.combat.stop();const d=moveThroughPortal(g.world,g.player,{target:MINE});g.clearKeys();g.location.textContent=d.name;g.audio.playEffect("interact");enterDungeonRun(g,d);};h.content.append(b);}
}
function scaleGuardian(e,mode){const cfg=ABYSSAL_MODES[mode]??ABYSSAL_MODES.easy;e.def={...e.def};for(const k of ["attack","strength","defense","maxHit"])e.def[k]=Math.max(1,Math.round((e.def[k]??1)*cfg.combat));e.hp=e.maxHp=Math.max(1,Math.round(e.maxHp*cfg.hp));e.def.maxHealth=e.maxHp;return e;}
export function resetMiningDungeon(g,mode="easy"){const d=g.world.interiors[MINE];d.tiles=[...d.baseTiles];d.objects=[];d.mode=Object.hasOwn(ABYSSAL_MODES,mode)?mode:"easy";d.enemies=createEnemies(d,g.world.monsters).map(e=>scaleGuardian(e,d.mode));d.rocks.clear();d.mineHazards=[];d.minePhase=false;g.dungeonLoot=[];g.dungeonRunRewards=[];g.dungeonCleared=false;cancelDungeonRun(g);}
export const ROCK_FALL_COOLDOWN=30000;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function mineDamage(g,n){n=Math.max(1,Math.round(n*(ABYSSAL_MODES[g.scene.mode]?.damage??1)));const p=g.player;p.stats.health=Math.max(0,p.stats.health-n);p.hitDisplay={hit:n,start:performance.now()/1000,unblockable:true};p.damageFlash=performance.now()/1000+.4;g.audio.playEffect("hurt");if(!p.stats.health){g.defeated();return true;}return false;}
export function mineAttackGuard(g,e,hit,time){
 if(g.scene.id!==MINE)return null;
 if(e.shield||e.monsterId===KING&&g.scene.enemies.some(a=>a.mini&&a.hp>0))return "Mine the shield rocks or defeat the summoned guardians first.";
 if(e.reflectUntil>time){if(hit)mineDamage(g,hit);return "Reflect! Your damage was returned to you.";}
 return null;
}
export function miningRockNear(g){if(g.scene.id!==MINE)return null;const t=g.scene.tileSize;return g.scene.mineHazards?.filter(h=>h.kind==="shield-rock"&&dist(g.player,h)<t*1.35).sort((a,b)=>dist(g.player,a)-dist(g.player,b))[0];}
export function mineShieldRock(g,h){const p=g.player;const pick=p.equipment?.item("pickaxe");h.hp-=Math.max(1,pick?.strength??1);g.notify("Shield rock: "+Math.max(0,h.hp)+" HP remaining.");g.audio.playEffect("mine");if(h.hp<=0){rollShards(g,"rock");g.scene.mineHazards=g.scene.mineHazards.filter(a=>a!==h);const e=g.scene.enemies.find(e=>e.id===h.owner);if(e&&!g.scene.mineHazards.some(a=>["shield-rock","fall"].includes(a.kind)&&a.owner===e.id)){e.shield=false;e.specialAt=Math.max(e.specialAt??0,(g.combat?.time??0)+ROCK_FALL_COOLDOWN);g.notify("Golem shield shattered!");g.audio.playEffect("rock-break");}}}
function hazard(d,h){d.mineHazards??=[];d.mineHazards.push(h);}
function shield(g,e,time){const d=g.scene,t=d.tileSize;e.shield=true;g.notify("Rocks are falling from the ceiling! Mine them to break the shield.");g.audio.playEffect("mine-roar");for(let i=0;i<3;i++){const a=i*Math.PI*2/3;let x=e.x+Math.cos(a)*t*1.6,y=e.y+Math.sin(a)*t*1.6;if(!g.canOccupy(d,x,y,10)){for(let k=1;k<=12;k++){const a2=a+k*Math.PI/6,xx=e.x+Math.cos(a2)*t*1.5,yy=e.y+Math.sin(a2)*t*1.5;if(g.canOccupy(d,xx,yy,10)){x=xx;y=yy;break;}}if(!g.canOccupy(d,x,y,10)){x=e.x;y=e.y;}}hazard(d,{kind:"fall",owner:e.id,x,y,start:time,until:time+1600});}}
export function miningTick(g,time,dt){
 const d=g.scene;if(d.id!==MINE)return false;
 if(!g.player.paidMembership){g.notify("Paid membership required.");g.player.mapId="outside";const p=g.world.spawn??g.world.houseReturn;g.player.x=(p.x+.5)*d.tileSize;g.player.y=(p.y+.5)*d.tileSize;resetMiningDungeon(g);return true;}
 for(const h of [...d.mineHazards??[]]){
  if(h.kind==="fall"&&time>=h.until){d.mineHazards=d.mineHazards.filter(a=>a!==h);hazard(d,{...h,kind:"shield-rock",hp:3});if(dist(g.player,h)<25&&mineDamage(g,5))return true;}
  if(h.kind==="pool"&&time>=h.until)d.mineHazards=d.mineHazards.filter(a=>a!==h);
  else if(h.kind==="pool"&&dist(g.player,h)<35&&time>=(h.next??0)){h.next=time+850;if(mineDamage(g,4))return true;}
  if(h.kind==="shot"){h.x+=h.vx*dt;h.y+=h.vy*dt;if(time>=h.until||!g.canOccupy(d,h.x,h.y,1)){d.mineHazards=d.mineHazards.filter(a=>a!==h);continue;}if(dist(g.player,h)<22){d.mineHazards=d.mineHazards.filter(a=>a!==h);if(mineDamage(g,14))return true;}}
 }
 return false;
}
export function miningSpecial(g,e,time){
 if(g.scene.id!==MINE)return false;const d=g.scene,p=g.player,t=d.tileSize;
 if(e.monsterId===KING&&e.hp<=e.maxHp/2&&!d.minePhase){d.minePhase=true;g.notify("The king summons three corrupted guardians!");g.audio.playEffect("mine-roar");const mini=createEnemies({...d,enemySpawns:oreIds.map((id,i)=>({id:"mini-"+id,monster:id+"_golem",x:5+i*4,y:8}))},g.world.monsters);for(const m of mini){scaleGuardian(m,d.mode);m.mini=true;m.hp=m.maxHp=Math.ceil(m.maxHp/3);m.alert=true;m.attackAt=time+1200;}d.enemies.push(...mini);g.combat.stop();return true;}
 if(e.cast){if(time<e.cast.until)return true;const kind=e.cast.kind;e.cast=null;
  if(kind==="slam"){if(dist(p,e)<90&&mineDamage(g,24))return true;}
  if(kind==="burst"){for(let i=0;i<6;i++){const a=i*Math.PI/3;hazard(d,{kind:"shot",x:e.x,y:e.y,vx:Math.cos(a)*240,vy:Math.sin(a)*240,until:time+3500});}}
  if(kind==="wave"){for(let i=0;i<5;i++){const a=i*Math.PI*2/5,x=p.x+Math.cos(a)*t*1.35,y=p.y+Math.sin(a)*t*1.35;hazard(d,{kind:"pool",x,y,until:time+10000});}}
  return true;
 }
 if(e.shield){if(!d.mineHazards?.some(h=>h.owner===e.id&&["fall","shield-rock"].includes(h.kind))){e.shield=false;e.specialAt=time+ROCK_FALL_COOLDOWN;}return false;}
 e.reflecting=e.reflectUntil>time;if(e.reflecting)return true;
 if(!e.specialAt)e.specialAt=time+(e.monsterId===KING?4500:15000);
 if(time<e.specialAt)return false;
 e.specialAt=time+8500;
 const cycle=e.specialCycle??0;e.specialCycle=cycle+1;
 if(e.monsterId===KING){const kind=cycle%2?"wave":"burst";e.cast={kind,until:time+1800};g.notify(kind==="burst"?"Abyssal Burst! The king is glowing.":"Corrupted Wave! Avoid the poisonous pools.");g.audio.playEffect("mine-roar");return true;}
 const tier=oreIds.findIndex(id=>e.monsterId===id+"_golem");if(tier<0)return false;
 const kind=cycle%(tier+1);
 if(kind===0){shield(g,e,time);return true;}
 if(kind===1){e.reflectUntil=time+3500;e.reflecting=true;g.notify("REFLECT! Stop attacking the glowing golem!");g.audio.playEffect("mine-roar");return true;}
 e.cast={kind:"slam",until:time+2000};g.notify("Titanium Golem raises its arms! Get out of melee range!");g.audio.playEffect("mine-roar");return true;
}
export function miningKill(g,e){
 if(g.scene.id!==MINE)return;
 const d=g.scene;d.mineHazards=(d.mineHazards??[]).filter(h=>h.owner!==e.id);
 const tier=oreIds.findIndex(id=>e.monsterId===id+"_golem");
 if(tier>=0){if(!e.mini){const y=36-tier*12;d.tiles[y]=d.tiles[y].slice(0,9)+"."+d.tiles[y].slice(10);g.notify("The next chamber is unlocked.");g.audio.playEffect("unlock");}}
}
export function miningVictory(g){if(!g.player.paidMembership)return;const first=!(g.player.completedQuests??[]).includes("abyssal_mines_clear");if(first){g.player.completedQuests??=[];g.player.completedQuests.push("abyssal_mines_clear");collectDungeonLoot(g,"kings_letter",1);collectDungeonLoot(g,"abyssal_axolotl_token",1);}const mode=g.scene.mode??"easy";g.player.abyssalHighestClear=Math.max(g.player.abyssalHighestClear??0,Object.keys(ABYSSAL_MODES).indexOf(mode)+1);collectDungeonLoot(g,"coin",ABYSSAL_MODES[mode].coins);g.gainXp("mining",250);g.gainXp(g.player.combatStyle,200);g.gainXp("health",100);g.player.stats.maxHealth=g.player.skills.health.level;g.skillsHUD.render();clearDungeon(g);}
