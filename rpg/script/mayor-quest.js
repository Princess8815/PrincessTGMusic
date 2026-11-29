import {createEnemies} from "./combat.js";
import {claimDungeonRewards,queueDungeonReward,clearDungeon} from "./fisher-quest.js";
import {cancelDungeonRun} from "./dungeon-timing.js";
import {showQuestCelebration} from "./quest-celebration.js";
import {SKILLS,awardXp} from "./skills.js";
export const RAT_QUEST="mayors_rat_problem",CELLAR="rat-cellar",HALL="townhall",LAMP="combat_xp_lamp";
export const MAYOR={id:"mayor-maribel",type:"npc",name:"Mayor Maribel",role:"Mayor of Willowfin",x:5,y:3,skin:"#b7a6dd",gills:"#8055ac",head:"Bow",facing:"down"};
export function ratState(raw){return {introduced:raw?.introduced===true,stage:[0,1,2,3].includes(raw?.stage)?raw.stage:0};}
function scene(id,name,world,tiles,objects,portals,spawn){return {id,name,width:tiles[0].length,height:tiles.length,tileSize:world.tileSize,tiles,objects,portals,spawn,items:world.items,buildings:[],furniture:[],trees:new Map(),rocks:new Map(),treeByTile:{},rockByTile:{},regions:[{id,name,startX:0,endX:tiles[0].length,startY:0,endY:tiles.length}]};}
export function addMayorWorld(w,west,farmHeight){
 const x=west+4,y=farmHeight+4;
 w.buildings.push({id:HALL,type:HALL,label:"Town Hall",x,y,width:3,height:2});
 for(let j=y;j<y+2;j++){let row=w.tiles[j].split("");for(let i=x;i<x+3;i++)row[i]="F";w.tiles[j]=row.join("");}
 w.portals.push({x:x+1,y:y+2,target:HALL,label:"Enter Town Hall"});
 w.objects.push({id:"townhall-marker",type:"quest-marker",x:x+1,y:y+2});
 const hall=Array.from({length:10},(_,j)=>j===0||j===9?"##########":"#........#");hall[9]="#####D####";
 w.interiors[HALL]=scene(HALL,"Willowfin Town Hall",w,hall,[{...MAYOR},{id:"cellar-stairs",type:"cellar-stairs",x:8,y:2}],[{x:5,y:9,target:"outside",label:"Leave Town Hall"},{x:8,y:2,target:CELLAR,label:"Enter cellar"}],{x:5,y:8});
 w.returnPoints[HALL]={x:x+1,y:y+2};
 w.returnPoints[CELLAR]={x:x+1,y:y+2};
 w.interiors[CELLAR]=createCellar(w);
}
export function createCellar(w){
 const width=25,height=31,grid=Array.from({length:height},()=>Array(width).fill("#"));
 const room=(x,y,ww,hh)=>{for(let j=y;j<y+hh;j++)for(let i=x;i<x+ww;i++)grid[j][i]=".";};
 room(9,25,7,5);room(3,25,6,3);room(7,26,3,1);room(12,23,1,2);
 room(9,18,7,5);room(15,20,6,1);room(19,18,4,3);
 room(4,18,6,1);room(2,17,5,3);room(12,16,1,2);
 room(9,10,7,6);room(4,11,6,1);room(2,7,5,5);room(15,12,6,1);room(19,8,4,5);
 room(12,7,1,3);room(8,1,9,6);
 const doors=[{id:"bronze-door",type:"rat-door",key:"bronze",x:12,y:23},{id:"iron-door",type:"rat-door",key:"iron",x:12,y:16},{id:"puzzle-door",type:"rat-door",puzzle:true,x:12,y:7}];
 for(const o of doors)grid[o.y][o.x]="#";
 const objects=[...doors,{id:"bronze-key",type:"rat-key",key:"bronze",x:4,y:26},{id:"iron-key",type:"rat-key",key:"iron",x:3,y:18},{id:"cellar-riddle",type:"rat-puzzle",x:21,y:9}];
 const spawns=[[13,27],[5,26],[11,20],[20,19],[4,17],[11,13],[4,9],[20,10]].map(([x,y],i)=>({id:"cellar-rat-"+i,monster:"cellar_rat",x,y}));
 spawns.push({id:"rat-king",monster:"rat_king",boss:true,x:12,y:3});
 const d=scene(CELLAR,"Mayor's Cellar · Easy",w,grid.map(r=>r.join("")),objects,[{x:12,y:29,target:"outside",label:"Leave cellar"}],{x:12,y:28});
 return {...d,dungeon:true,elevation:-1,enemySpawns:spawns,baseTiles:[...d.tiles],originalObjects:structuredClone(objects)};
}
export function resetRatCellar(g){const d=g.world.interiors[CELLAR];d.tiles=[...d.baseTiles];d.objects=structuredClone(d.originalObjects);d.enemies=createEnemies(d,g.world.monsters);g.ratRun={keys:new Set(),solved:false};g.dungeonLoot=[];g.dungeonRunRewards=[];g.dungeonCleared=false;cancelDungeonRun(g);}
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
 const greeting=q.stage===0?(intro?"I'm Mayor Maribel. You must be "+mayorAddress(c)+"! You look new around here. Can I get your help with something?":"Can I get your help with something?"):q.stage===1?"I have a rat problem in my cellar. It's a bit of a mess. Can you clear it?":q.stage===2?"You cleared my cellar! Thank you so much. Please accept this combat experience lamp.":"Thank you again! The medium cellar is unlocked, but is not available yet.";
 if(!h.open(npc,{greeting}))return;q.introduced=true;
 const buttons=entries=>{h.choices.replaceChildren(...entries.map(([label,fn])=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=fn;return b;}));};
 const goodbye=()=>h.close();
 if(q.stage===0)buttons([["Yes",()=>{q.stage=1;h.say("I have a rat problem in my cellar. It's a bit of a mess. Can you clear it?");buttons([["I'll take care of it.",goodbye]]);g.renderQuest();}],["No",()=>{h.say("I'm sorry to bother you. Have a good day!");buttons([["Goodbye",goodbye]]);} ]]);
 else if(q.stage===2)buttons([["Thank you!",()=>{h.close();completeRatQuest(g);} ]]);
 else buttons([["Goodbye",goodbye]]);
}
export function ratObjectNear(g){if(g.scene.id!==CELLAR)return null;const p=g.player,t=g.scene.tileSize;return g.scene.objects.find(o=>!o.collected&&["rat-door","rat-key","rat-puzzle"].includes(o.type)&&Math.hypot(p.x-(o.x+.5)*t,p.y-(o.y+.5)*t)<t*1.25);}
export function interactRatObject(g,o){
 const run=g.ratRun;if(!run)return;
 if(o.type==="rat-key"){run.keys.add(o.key);o.collected=true;g.audio.playEffect("key");g.notify("Found "+o.key+" cellar key.");return;}
 if(o.type==="rat-puzzle"){
  const h=g.dialogueHUD,npc={name:"Cellar lock",role:"Puzzle",skin:"#888888"};
  if(!h.open(npc,{greeting:"I have teeth but cannot bite. What am I?"}))return;
  h.choices.replaceChildren(...["A comb","A rat","A candle"].map(answer=>{const b=document.createElement("button");b.type="button";b.textContent=answer;b.onclick=()=>{if(answer==="A comb"){run.solved=true;o.collected=true;h.say("Correct! The puzzle lock clicks.");h.choices.replaceChildren();const done=document.createElement("button");done.type="button";done.textContent="Continue";done.onclick=()=>h.close();h.choices.append(done);}else h.say("Not quite. Try again.");};return b;}));return;
 }
 if(o.type==="rat-door"){
  if(o.puzzle?!run.solved:!run.keys.has(o.key)){g.notify(o.puzzle?"Solve the cellar riddle first.":"Find the "+o.key+" key.");return;}
  const row=g.scene.tiles[o.y];g.scene.tiles[o.y]=row.slice(0,o.x)+"."+row.slice(o.x+1);o.collected=true;g.audio.playEffect("unlock");g.notify("Door unlocked.");
 }
}
export function ratBossClear(g){if(g.ratQuest.stage===1){g.ratQuest.stage=2;g.renderQuest();}clearDungeon(g);}
export function completeRatQuest(g){
 if(g.ratQuest.stage!==2||g.player.completedQuests?.includes(RAT_QUEST))return false;
 if(!g.inventory.add(LAMP,1))queueDungeonReward(g,LAMP,1);
 g.player.completedQuests??=[];g.player.completedQuests.push(RAT_QUEST);g.ratQuest.stage=3;g.renderQuest();
 showQuestCelebration(g,{name:"Mayor's Rat Problem",description:"Mayor Maribel's cellar is clear. The medium cellar is unlocked for a future update.",rewards:[{icon:"✦",label:"+1 Quest Point"},{item:LAMP,label:"Combat XP Lamp",detail:"50 XP in Attack, Strength or Defense; 30 Health XP."},{icon:"🔓",label:"Medium cellar unlocked"}]});return true;
}
export function ratJournal(g){const s=g.ratQuest?.stage??0;return {id:RAT_QUEST,name:"Mayor's Rat Problem",status:s===3?"completed":s?"started":"unstarted",startNpc:"townhall-marker",start:"Mayor Maribel, inside Willowfin Town Hall.",notes:s===0?["Speak to the mayor."]:s===1?["Clear the rats and defeat the Rat King in the cellar."]:s===2?["Return to Mayor Maribel."]:["Cellar cleared. Received a combat XP lamp and 1 Quest Point. Medium cellar unlocked."]};}
export function openCombatLamp(g,index){
 if(g.inventory.slots[index]?.id!==LAMP||g.saves?.blocked||g.saves?.bankPending||g.saves?.deathPending)return;
 const d=document.getElementById("combat-lamp-dialog"),grid=document.getElementById("combat-lamp-skills");if(d.open)return;
 const allowed=["attack","strength","defense"];
 grid.replaceChildren(...SKILLS.map(s=>{const b=document.createElement("button");b.type="button";b.textContent=s.icon;b.title=s.name;b.setAttribute("aria-label",s.name);b.disabled=!allowed.includes(s.id);b.onclick=()=>{if(!allowed.includes(s.id)||g.inventory.slots[index]?.id!==LAMP)return;if(!g.inventory.exchange([{id:LAMP,quantity:1}],[]))return;awardXp(g.player.skills,s.id,50);const before=g.player.stats.maxHealth;awardXp(g.player.skills,"health",30);g.player.stats.maxHealth=g.player.skills.health.level;g.player.stats.health=Math.min(g.player.stats.maxHealth,g.player.stats.health+Math.max(0,g.player.stats.maxHealth-before));g.skillsHUD.render();g.vitals.render(g.player.stats);g.audio.playEffect("lamp");d.close();g.notify("Lamp: +50 "+s.name+" XP and +30 Health XP.");};return b;}));
 document.getElementById("combat-lamp-close").onclick=()=>d.close();g.clearKeys();d.showModal();
}
