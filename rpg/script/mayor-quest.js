import {cellarPlan,CELLAR_SPAWN,CELLAR_EXIT,CELLAR_ARENA,nearCellarLock} from "./cellar-maze.js?v=rat-cellar-clues-1";
import {payDungeonEntry} from "./dungeon-tutorial.js";
import {townHallTiles} from "./town-hall-3d.js";
import {moveThroughPortal} from "./house.js";
import {beginDungeonRun} from "./dungeon-timing.js";
import {openPipeLock} from "./pipe-lock.js";
import {createEnemies} from "./combat.js";
import {collectDungeonLoot,clearDungeon} from "./fisher-quest.js";
import {cancelDungeonRun} from "./dungeon-timing.js";
import {showQuestCelebration} from "./quest-celebration.js";
import {SKILLS,awardXp} from "./skills.js";
export const RAT_QUEST="mayors_rat_problem",CELLAR="rat-cellar",HALL="townhall",LAMP="combat_xp_lamp";
export const MAYOR={id:"mayor-maribel",type:"npc",name:"Mayor Maribel",role:"Mayor of Willowfin",x:5,y:3,skin:"#b7a6dd",gills:"#8055ac",head:"Bow",facing:"down"};
export const LAMP_COOLDOWN=3600000;
export const CELLAR_MODES=["easy","medium","hard"];
export function ratState(raw){
 const stage=[0,1,2,3].includes(raw?.stage)?raw.stage:0;
 const oldAward=raw?.lampAwarded===true||stage===3;
 return {introduced:raw?.introduced===true,stage,
  highestClear:Math.max(stage>=2?1:0,[0,1,2,3].includes(raw?.highestClear)?raw.highestClear:0),
  lastLampAt:Number.isSafeInteger(raw?.lastLampAt)&&raw.lastLampAt>=0?raw.lastLampAt:oldAward?Date.now():0};
}
export function lampRemaining(q,now=Date.now()){return q.lastLampAt?Math.max(0,q.lastLampAt+LAMP_COOLDOWN-now):0;}
export function canStartCellar(q,mode){return CELLAR_MODES.includes(mode)&&q.stage>=1&&(q.stage===1?mode==="easy":q.stage===3&&CELLAR_MODES.indexOf(mode)<=q.highestClear);}

function scene(id,name,world,tiles,objects,portals,spawn){return {id,name,width:tiles[0].length,height:tiles.length,tileSize:world.tileSize,tiles,objects,portals,spawn,items:world.items,buildings:[],furniture:[],trees:new Map(),rocks:new Map(),treeByTile:{},rockByTile:{},regions:[{id,name,startX:0,endX:tiles[0].length,startY:0,endY:tiles.length}]};}
export function addMayorWorld(w,west,farmHeight){
 const x=west+4,y=farmHeight+4;
 w.buildings.push({id:HALL,type:HALL,label:"Town Hall",x,y,width:3,height:2});
 for(let j=y;j<y+2;j++){let row=w.tiles[j].split("");for(let i=x;i<x+3;i++)row[i]="F";w.tiles[j]=row.join("");}
 w.portals.push({x:x+1,y:y+2,target:HALL,label:"Enter Town Hall"});
 w.objects.push({id:"townhall-marker",type:"quest-marker",x:x+1,y:y+2});
 const hall=townHallTiles();
 w.interiors[HALL]=scene(HALL,"Willowfin Town Hall",w,hall,[{...MAYOR},{id:"cellar-stairs",type:"cellar-stairs",x:8,y:2}],[{x:5,y:9,target:"outside",label:"Leave Town Hall"},{x:8,y:2,target:CELLAR,label:"Enter cellar"}],{x:5,y:8});
 w.returnPoints[HALL]={x:x+1,y:y+2};
 w.returnPoints[CELLAR]={x:x+1,y:y+2};
 w.interiors[CELLAR]=createCellar(w);
}
export function createCellar(w){
 const {tiles,objects,enemySpawns}=cellarPlan();
 const d=scene(CELLAR,"Mayor's Cellar · Easy",w,tiles,objects,[{...CELLAR_EXIT,target:HALL,label:"Leave cellar"}],{...CELLAR_SPAWN});
 return {...d,dungeon:true,elevation:-1,bossArena:CELLAR_ARENA,enemySpawns,baseTiles:[...tiles],originalObjects:structuredClone(objects)};
}
export function resetRatCellar(g,mode="easy"){
 const d=g.world.interiors[CELLAR];d.tiles=[...d.baseTiles];d.objects=structuredClone(mode==="easy"?d.originalObjects:d.originalObjects.filter(o=>o.type!=="cellar-clue"));
 d.mode=mode;d.dungeon=mode!=="cleared";d.name="Mayor's Cellar · "+(mode==="cleared"?"Cleared":mode[0].toUpperCase()+mode.slice(1));
 d.regions[0].name=d.name;
 const monsters={...g.world.monsters};
 // Authored cellar encounters should remain visibly rats even with a global cosmetic override.
 for(const id of ["cellar_rat","rat_king"])if(monsters[id])monsters[id]={...monsters[id],appearance:"rat"};
 d.enemies=mode==="cleared"?[]:createEnemies(d,monsters);
 if(mode==="cleared"){
  for(const o of d.objects.filter(o=>o.type==="rat-door")){const row=d.tiles[o.y];d.tiles[o.y]=row.slice(0,o.x)+"."+row.slice(o.x+1);}
  for(const o of d.objects)if(o.type==="rat-door"||o.type==="rat-key")o.collected=true;
 }else if(mode!=="easy"){
  const tier=mode==="medium"?2:3;
  for(const e of d.enemies){e.def={...e.def,maxHealth:e.boss?60*tier:3*tier,attack:tier,strength:tier,defense:tier,maxHit:tier,cooldown:e.boss?4000:3000};e.hp=e.maxHp=e.def.maxHealth;e.level=Math.max(e.level,tier*3);}
 }
 g.ratRun={keys:new Set(),solved:false,mode};g.dungeonLoot=[];g.dungeonRunRewards=[];g.dungeonCleared=false;cancelDungeonRun(g);
}
export function openCellarEntrance(g){
 const q=g.ratQuest;
 if(q.stage===0){g.notify("Speak to Mayor Maribel first.");return;}
 if(q.stage===2){g.notify("Speak to Mayor Maribel to finish the quest before entering again.");return;}
 if(g.combat.hostile())return;
 const enter=mode=>{
  if(mode==="cleared"?q.stage!==3:!canStartCellar(q,mode))return;
  if(!payDungeonEntry(g))return;
  resetRatCellar(g,mode);g.combat.stop();const d=moveThroughPortal(g.world,g.player,{target:CELLAR});g.clearKeys();g.location.textContent=d.name;g.audio.playEffect("interact");
  if(d.dungeon)beginDungeonRun(g,d.id);
 };
 if(q.stage===1){enter("easy");return;}
 const h=g.servicesHUD;if(!h.open({name:"Mayor's Cellar",heading:"Choose how to enter",empty:""},"cellar-selection"))return;
 const remaining=lampRemaining(q),hint=document.createElement("p");hint.textContent=remaining?"Easy boss lamp available in "+Math.ceil(remaining/60000)+" min.":"Easy boss lamp available.";h.content.replaceChildren(hint);
 for(const mode of [...CELLAR_MODES,"cleared"]){const button=document.createElement("button");button.type="button";button.className="cellar-mode";button.textContent=mode==="cleared"?"Explore cleared cellar (no enemies)":mode[0].toUpperCase()+mode.slice(1);const locked=mode!=="cleared"&&!canStartCellar(q,mode);button.disabled=locked;if(locked)button.textContent+=" · Clear "+(mode==="medium"?"Easy":"Medium")+" first";button.textContent+=" · 10 stamina";button.onclick=()=>{h.close();enter(mode);};h.content.append(button);}
}

// Use a courtesy title when the selected pronouns clearly indicate one.
export function mayorAddress(character){
 const name=character.name,pronouns=String(character.pronouns??"").trim().toLowerCase().split(/\s*\/\s*/);
 if(pronouns.length===2&&pronouns[0]==="she"&&pronouns[1]==="her")return "Miss "+name;
 if(pronouns.length===2&&pronouns[0]==="he"&&pronouns[1]==="him")return "Mr. "+name;
 return name;
}
export function ratTalk(g,npc){
 const q=g.ratQuest,h=g.dialogueHUD,c=g.player.character;
 const intro=!q.introduced;
 const greeting=q.stage===0?(intro?"I'm Mayor Maribel. You must be "+mayorAddress(c)+"! You look new around here. Can I get your help with something?":"Can I get your help with something?"):q.stage===1?"I have a rat problem in my cellar. It's a bit of a mess. Can you clear it?":q.stage===2?"You cleared my cellar! Thank you so much for your help!":"Thank you again for helping Willowfin!";
 if(!h.open(npc,{greeting}))return;q.introduced=true;
 const buttons=entries=>{h.choices.replaceChildren(...entries.map(([label,fn])=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=fn;return b;}));};
 const goodbye=()=>h.close();
 if(q.stage===0)buttons([["Yes",()=>{q.stage=1;h.say("I have a rat problem in my cellar. It's a bit of a mess. Can you clear it?");buttons([["I'll take care of it.",goodbye]]);g.renderQuest();}],["No",()=>{h.say("I'm sorry to bother you. Have a good day!");buttons([["Goodbye",goodbye]]);} ]]);
 else if(q.stage===2)buttons([["Thank you!",()=>{h.close();completeRatQuest(g);} ]]);
 else buttons([["Goodbye",goodbye]]);
}
export function ratObjectNear(g){return g.scene.id===CELLAR?nearCellarLock(g.scene,g.player):null;}
export function interactRatObject(g,o){
 const run=g.ratRun;if(!run||g.scene.id!==CELLAR||o.collected||!g.scene.objects.includes(o))return;
 if(o.type==="cellar-clue"){g.notify(o.text,false,6500);return;}
 if(o.type==="rat-key"){run.keys.add(o.key);o.collected=true;g.audio.playEffect("key");g.notify("Found "+o.key+" cellar key.");return;}
 if(o.type==="rat-door"){
  const scene=g.scene,unlock=()=>{if(g.scene!==scene||g.ratRun!==run||o.collected)return;const row=g.scene.tiles[o.y];g.scene.tiles[o.y]=row.slice(0,o.x)+"."+row.slice(o.x+1);o.collected=true;g.audio.playEffect("unlock");g.notify(o.key?"Unlocked the "+o.key+" door.":"The pipe lock clicks open.");};
  if(o.puzzle){openPipeLock(g,o,unlock);return;}
  if(!run.keys.has(o.key)){g.notify("The "+o.key+" door needs a matching key.");return;}unlock();
 }
}
export function ratBossClear(g,now=Date.now()){
 const q=g.ratQuest,mode=g.ratRun?.mode??"easy";
 if(mode==="easy"&&!lampRemaining(q,now)){
  if(collectDungeonLoot(g,LAMP,1))q.lastLampAt=now;
 }
 q.highestClear=Math.max(q.highestClear??0,CELLAR_MODES.indexOf(mode)+1);
 if(q.stage===1)q.stage=2;
 g.renderQuest();clearDungeon(g);
}
export function completeRatQuest(g){
 if(g.ratQuest.stage!==2||g.player.completedQuests?.includes(RAT_QUEST))return false;
 g.player.completedQuests??=[];g.player.completedQuests.push(RAT_QUEST);g.ratQuest.stage=3;g.ratQuest.highestClear=Math.max(g.ratQuest.highestClear??0,g.featureState?.questResetArchive?.[RAT_QUEST]?.best??0);g.renderQuest();
 showQuestCelebration(g,{name:"Mayor's Rat Problem",description:"Mayor Maribel's cellar is clear.",rewards:[{icon:"✦",label:"+1 Quest Point"},{icon:"🔓",label:"Medium cellar unlocked"}]});return true;
}
export function ratJournal(g){const s=g.ratQuest?.stage??0;return {id:RAT_QUEST,name:"Mayor's Rat Problem",status:s===3?"completed":s?"started":"unstarted",startNpc:"townhall-marker",start:"Mayor Maribel, inside Willowfin Town Hall.",notes:s===0?["Speak to the mayor."]:s===1?["Clear the rats and defeat the Rat King in the cellar."]:s===2?["The Rat King is defeated. Return to Mayor Maribel."]:["Cellar cleared. Earned 1 Quest Point. Medium cellar unlocked."]};}
export function openCombatLamp(g,index){
 if(g.inventory.slots[index]?.id!==LAMP||g.saves?.blocked||g.saves?.bankPending||g.saves?.deathPending)return;
 const d=document.getElementById("combat-lamp-dialog"),grid=document.getElementById("combat-lamp-skills");if(d.open)return;
 const allowed=["attack","strength","defense"];
 grid.replaceChildren(...SKILLS.map(s=>{const b=document.createElement("button");b.type="button";b.textContent=s.icon;b.title=s.name;b.setAttribute("aria-label",s.name);b.disabled=!allowed.includes(s.id);b.onclick=()=>{if(!allowed.includes(s.id)||g.inventory.slots[index]?.id!==LAMP)return;if(!g.inventory.exchange([{id:LAMP,quantity:1}],[]))return;g.gainXp(s.id,50,true);const before=g.player.stats.maxHealth;g.gainXp("health",30,true);g.player.stats.maxHealth=g.player.skills.health.level;g.player.stats.health=Math.min(g.player.stats.maxHealth,g.player.stats.health+Math.max(0,g.player.stats.maxHealth-before));g.skillsHUD.render();g.vitals.render(g.player.stats);g.audio.playEffect("lamp");d.close();g.notify("Lamp: +50 "+s.name+" XP and +30 Health XP.");};return b;}));
 document.getElementById("combat-lamp-close").onclick=()=>d.close();g.clearKeys();d.showModal();
}
