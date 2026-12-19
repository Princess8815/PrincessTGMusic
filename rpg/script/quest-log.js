import {canReplayOldFinHandIn,replayOldFinHandIn,canResetQuest,resetQuest} from "./quest-reset.js";
import {tutorialJournal} from "./willowfin-tutorial.js?v=coralie-catch-scene-forward-checkpoint-1";
import {ratJournal} from "./mayor-quest.js";
import {trackingSelection} from "./quest-tracking.js";
// Quest descriptions reveal only events the player has reached.
export const QUEST_COLORS={unstarted:"#55baff",started:"#ffe078",completed:"#91e3a2"};
export function fisherJournal(q,hasBrokenRod=false){
 const stage=q?.stage??0,completed=stage===7,status=completed?"completed":stage===0?"unstarted":"started",notes=[];
 if(stage===0)notes.push("I should speak to Old Fin to find out if he needs any help.");
 if(stage>=1)notes.push("Old Fin says a slime stole his fishing rod and wants me to look for it. I'll kill five slimes in Slime Meadow to see if one of them has it."+(stage===1?" ("+(q.kills??0)+"/5 defeated.)":""));
 if(stage>=2)notes.push("I've defeated five slimes, but none had the rod. I should return to Old Fin.");
 if(stage>=3)notes.push("Old Fin thinks there might be an underground slime nest somewhere in Slime Meadow. He asked me to search the meadow, find the nest, and look inside for his missing rod.");
 if(stage===3&&hasBrokenRod)notes.push("I've recovered the broken rod. I should take it back to Old Fin.");
 if(stage>=4)notes.push("I showed Old Fin his broken rod. He asked me to repair it at the blacksmith's anvil.");
 if(stage>=5)notes.push("I've repaired the fishing rod. I should take it back to Old Fin.");
 if(completed)notes.push("Old Fin decided he was getting too old to fish and let me keep the rod. I can now fish! I earned 1 Quest Point.");
 return {id:"fishermens_lost_rod",name:"Fishermen's Lost Rod",status,startNpc:"old-fin",start:"Old Fin, on the west bank of the river in Willowfin Village, just north of the bridge.",notes};
}
export function questEntries(game){const entries=[tutorialJournal(game),fisherJournal(game.fisherQuest,Boolean(game.inventory?.count("broken_fishing_rod"))),ratJournal(game)];if(game.player?.completedQuests?.includes("abyssal_king_collectible"))entries.push({id:"abyssal_king_collectible",name:"Collection: Abyssal King Trophy",status:"completed",start:"Abyssal Mines",notes:["Redeemed the Abyssal King Collectible. This trophy belongs to your RPG character."]});return entries;}
// Markers follow live NPC positions and current objectives. Never mark a completed quest.
export function questLocations(game,scene){
 const out=[],w=game.world??scene,outside=scene===w||scene.id==="outside",entries=questEntries(game),completed=new Set(game.player?.completedQuests??[]);
 const put=(q,o,label)=>{if(!o||o.collected||!Number.isFinite(o.x)||!Number.isFinite(o.y))return;const x=o.x+.5,y=o.y+.5;const old=out.find(m=>Math.abs(m.x-x)<.01&&Math.abs(m.y-y)<.01);if(old){if(q.status==="started"&&old.status!=="started")Object.assign(old,{...q,x,y,label});return;}out.push({...q,x,y,label});};
 const object=id=>(scene.objects??[]).find(o=>o.id===id&&!o.collected),portal=id=>(scene.portals??[]).find(p=>p.target===id),boss=id=>{const live=(scene.enemies??[]).find(e=>e.id===id||e.spawnId===id);if(live&&live.hp<=0)return null;if(live&&Number.isFinite(live.x)&&Number.isFinite(live.y)&&scene.tileSize)return {x:live.x/scene.tileSize-.5,y:live.y/scene.tileSize-.5};return (scene.enemySpawns??[]).find(e=>e.id===id);};
 for(const q of entries){
  if(["completed","checkpoint"].includes(q.status)||completed.has(q.id))continue;
  if(q.id==="fishermens_lost_rod"){
   const stage=game.fisherQuest?.stage??0,hasRod=Boolean(game.inventory?.count("broken_fishing_rod")||game.inventory?.count("repaired_fishing_rod")||game.dungeonRewards?.broken_fishing_rod||game.fisherQuest?.highestClear);
   if(outside)put(q,object("old-fin"),"Old Fin");
   if(q.status!=="started")continue;
   if(stage===1&&outside){const r=w.regions?.find(r=>r.id==="slime-meadow");if(r)put(q,{x:(r.startX+r.endX)/2-.5,y:(r.startY+r.endY)/2-.5},"Defeat slimes in Slime Meadow");}
   if(stage===3&&!hasRod){if(outside)put(q,portal("slime-dungeon")??object("slime-burrow-dirt"),"Slime Burrow");else if(scene.id==="slime-dungeon")put(q,boss("giant-slime"),"Giant Slime");}
   if(stage===4){if(outside)put(q,portal("blacksmith"),"Blacksmith's anvil");else if(scene.id==="blacksmith")put(q,object("blacksmith-interaction"),"Repair fishing rod");}
  }else if(q.id==="mayors_rat_problem"){
   const stage=game.ratQuest?.stage??0;
   if(outside)put(q,portal("townhall")??object("townhall-marker"),"Town Hall");
   if(scene.id==="townhall"){put(q,object("mayor-maribel"),"Mayor Maribel");if(stage===1)put(q,portal("rat-cellar")??object("cellar-stairs"),"Mayor's Cellar");}
   if(stage===1&&scene.id==="rat-cellar")put(q,boss("rat-king"),"Rat King");
  }else put(q,object(q.startNpc),q.start);
 }
 return out;
}
export function questMarkers(game,bounds){
 return questLocations(game,bounds.world).filter(q=>q.x>=bounds.x&&q.y>=bounds.y&&q.x<bounds.x+bounds.width&&q.y<bounds.y+bounds.height).map(q=>({...q,x:q.x-bounds.x,y:q.y-bounds.y}));
}
export function minimapQuestMarkers(game,scene,px,py,yaw=0,size=6,center=72){
 const cos=Math.cos(yaw),sin=Math.sin(yaw);
 return questLocations(game,scene).map(q=>{const dx=(q.x-px)*size,dy=(q.y-py)*size;return {...q,x:center+dx*cos+dy*sin,y:center-dx*sin+dy*cos};}).filter(q=>q.x>=8&&q.y>=8&&q.x<=center*2-8&&q.y<=center*2-8);
}
export function drawQuestIcon(c,q,r=7){
 c.save();c.beginPath();c.arc(q.x,q.y,r,0,Math.PI*2);c.fillStyle="#102b30";c.fill();c.lineWidth=1.5;c.strokeStyle=QUEST_COLORS[q.status];c.stroke();c.fillStyle=QUEST_COLORS[q.status];c.font="bold "+Math.round(r*1.65)+"px system-ui";c.textAlign="center";c.textBaseline="middle";c.fillText("!",q.x,q.y+.5);c.restore();
}
export class QuestLog{
 constructor(game){
  this.game=game;this.selected=null;this.dialog=document.getElementById("quest-dialog");this.list=document.getElementById("quest-list");this.detail=document.getElementById("quest-detail");this.legend=document.getElementById("quest-legend");this.back=document.getElementById("quest-back");this.tracker=document.getElementById("quest-tracking-select");this.activeQuestIds=null;
  this.tracker.onchange=()=>{this.setTracking(this.tracker.value||null);this.render();};
  document.getElementById("quest-open").onclick=()=>{if(!game.active||!game.world||document.querySelector("dialog[open]"))return;game.clearKeys();this.selected=null;this.render();this.dialog.showModal();};
  document.getElementById("quest-close").onclick=()=>this.close();
  this.back.onclick=()=>{const previous=this.selected;this.selected=null;this.render();[...this.list.children].find(b=>b.dataset.questId===previous)?.focus();};
  this.dialog.addEventListener("close",()=>{game.clearKeys();if(game.active)game.canvas.focus();});
 }
 close(){if(this.dialog.open)this.dialog.close();}
 setTracking(id){
  this.tracked=id;
  try{localStorage.setItem(this.trackingKey,JSON.stringify(id));}catch{}
 }
 syncTracking(quests){
  const saves=this.game.saves,key="axolotl-rpg:quest-tracking:v1:"+(saves?.testMode?"test:":"")+(saves?.uid??"guest");
  if(key!==this.trackingKey){
   this.trackingKey=key;this.activeQuestIds=null;this.tracked=undefined;
   try{const raw=localStorage.getItem(key);if(raw!==null){const stored=JSON.parse(raw);if(stored===null||typeof stored==="string")this.tracked=stored;}}catch{}
  }
  const active=quests.filter(q=>q.status==="started"&&!this.game.player?.completedQuests?.includes(q.id));
  const ids=active.map(q=>q.id),next=trackingSelection(this.activeQuestIds,ids,this.tracked);
  if(next!==this.tracked)this.setTracking(next);
  if(this.activeQuestIds?.join(",")!==ids.join(",")){
   const option=(value,title)=>{const o=this.tracker.ownerDocument.createElement("option");o.value=value;o.textContent=title;return o;};
   this.tracker.replaceChildren(option("","Tracking off"),...active.map(q=>option(q.id,q.name)));
  }
  this.activeQuestIds=ids;
  this.tracker.value=this.tracked??"";
 }
 render(){
  if(!this.game.fisherQuest)return;const quests=questEntries(this.game),q=quests.find(q=>q.id===this.selected);this.syncTracking(quests);
  document.getElementById("quest-points").textContent=quests.filter(q=>q.status==="completed"&&q.id!=="abyssal_king_collectible").length+" Quest Points";
  this.list.hidden=Boolean(q);this.legend.hidden=Boolean(q);this.detail.hidden=!q;
  if(!q){this.list.replaceChildren(...quests.map(entry=>{const b=document.createElement("button");b.type="button";b.className="quest-name quest-"+entry.status;b.dataset.questId=entry.id;const tracked=entry.id===this.tracked;b.textContent=entry.name+(tracked?" (Tracking)":entry.status==="checkpoint"?" (Checkpoint)":"");b.setAttribute("aria-label",entry.name+", "+entry.status+(tracked?", tracking":""));b.onclick=()=>{this.selected=entry.id;this.render();this.back.focus();};return b;}));return;}
  const title=document.getElementById("quest-detail-name");title.textContent=q.name;title.className="quest-"+q.status;
  document.getElementById("quest-start").textContent=q.start;
  document.getElementById("quest-progress").replaceChildren(...q.notes.map((note,i)=>{const p=document.createElement("p");p.textContent=note;if(i<q.notes.length-1)p.className="quest-past-note";return p;}));
  this.detail.querySelector(".quest-reset-actions")?.remove();
  if(q.id==="fishermens_lost_rod"&&canReplayOldFinHandIn(this.game)){
   const actions=document.createElement("div");actions.className="quest-reset-actions";
   const button=document.createElement("button");button.type="button";button.textContent="Replay Old Fin’s final hand-in";
   button.onclick=async()=>{
    button.disabled=true;const ok=await replayOldFinHandIn(this.game);
    if(ok)this.close();
    else{button.disabled=false;this.render();}
    this.game.notify(ok?"Return the repaired rod to Old Fin. The rest of your tutorial is unchanged.":"Couldn’t restore the hand-in. Free an inventory slot and wait for your save to finish.");
   };
   actions.append(button);this.detail.append(actions);
  }else if(q.status!=="unstarted"&&canResetQuest(this.game,q.id)){
   const actions=document.createElement("div");actions.className="quest-reset-actions";
   const btn=(label,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=fn;actions.append(b);return b;};
   const ask=()=>{actions.replaceChildren();const prompt=document.createElement("p");prompt.textContent="Restart "+q.name+" on your current save? Items already earned stay yours.";actions.append(prompt);
    btn("Cancel",()=>{actions.replaceChildren();btn("Reset quest",ask).focus();}).focus();
    btn("Confirm reset",async()=>{this.close();const ok=await resetQuest(this.game,q.id);this.game.notify(ok?q.name+" reset.":"Quest wasn't reset. Leave combat or any dungeon and try after saving.");});
   };
   btn("Reset quest",ask);this.detail.append(actions);
  }
 }
}
