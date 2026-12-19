import {regionAt} from "./world.js";
import {RUNE_RUINS_NAME} from "./missing-rune-world.js";
import {bindQuestVoiceToggle} from "./quest-voice.js";
import {questResetInfo,resetQuest,canReplayOldFinHandIn,replayOldFinHandIn} from "./quest-reset.js";
import {ESSENCE_QUEST,essenceJournal} from "./essence-quest.js";
import {BOARDWALK_CHAPTER,parkJournal} from "./theme-park-quest.js";
import {tutorialJournal} from "./willowfin-tutorial.js?v=coralie-catch-scene-quest-complete-1";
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
const startSites={
 fishermens_lost_rod:{fallback:"Willowfin Village",object:"old-fin"},
 mayors_rat_problem:{fallback:"Willowfin Town Hall",interior:"townhall"},
 [BOARDWALK_CHAPTER]:{fallback:"Starlight Boardwalk",interior:"starlight-boardwalk"},
 [ESSENCE_QUEST]:{fallback:RUNE_RUINS_NAME,object:"vey-wind-tablet"},
 abyssal_king_collectible:{fallback:"Abyssal Mines"}
};
export function questStartArea(world,id){
 const site=startSites[id];if(!site)return "";
 const room=world?.interiors?.[site.interior];
 if(room?.name)return room.name;
 const object=world?.objects?.find(o=>o.id===site.object&&!o.collected);
 if(object&&world?.tileSize&&Array.isArray(world.regions)){
  const t=world.tileSize;return regionAt(world,(object.y+.5)*t,(object.x+.5)*t)??site.fallback;
 }
 return site.fallback;
}
export function questEntries(game){
 const entries=[tutorialJournal(game),fisherJournal(game.fisherQuest,Boolean(game.inventory?.count("broken_fishing_rod"))),ratJournal(game),parkJournal(game),essenceJournal(game)];
 if(game.player?.completedQuests?.includes("abyssal_king_collectible"))entries.push({id:"abyssal_king_collectible",name:"Collection: Abyssal King Trophy",status:"completed",start:"Abyssal Mines",notes:["Redeemed the Abyssal King Collectible. This trophy belongs to your RPG character."]});
 return entries.map(q=>({...q,startArea:questStartArea(game.world,q.id)}));
}
// Markers follow live NPC positions and current objectives. Never mark a completed quest.
export function questLocations(game,scene){
 const out=[],w=game.world??scene,outside=scene===w||scene.id==="outside",entries=questEntries(game),completed=new Set(game.player?.completedQuests??[]);
 const put=(q,o,label)=>{if(!o||o.collected||!Number.isFinite(o.x)||!Number.isFinite(o.y))return;const x=o.x+.5,y=o.y+.5;const old=out.find(m=>Math.abs(m.x-x)<.01&&Math.abs(m.y-y)<.01);if(old){if(q.status==="started"&&old.status!=="started")Object.assign(old,{...q,x,y,label});return;}out.push({...q,x,y,label});};
 const object=id=>(scene.objects??[]).find(o=>o.id===id&&!o.collected),portal=id=>(scene.portals??[]).find(p=>p.target===id),boss=id=>{const live=(scene.enemies??[]).find(e=>e.id===id||e.spawnId===id);if(live&&live.hp<=0)return null;if(live&&Number.isFinite(live.x)&&Number.isFinite(live.y)&&scene.tileSize)return {x:live.x/scene.tileSize-.5,y:live.y/scene.tileSize-.5};return (scene.enemySpawns??[]).find(e=>e.id===id);};
 for(const q of entries){
  if(["completed","checkpoint"].includes(q.status)||completed.has(q.id)||q.id===ESSENCE_QUEST&&q.target==="arcane-altar-air")continue;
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
  }else if(q.id===BOARDWALK_CHAPTER){
   if(outside){if(!game.player?.boardwalkRailVisit&&w.terminalOne)put(q,w.terminalOne.stops.get("willowfin-central"),"Take the train to Starlight Boardwalk");else put(q,object(q.parkTarget)??object("keeper-iris")??portal("starlight-boardwalk"),"Starlight Boardwalk");}
   else if(scene.themePark)put(q,object(q.parkTarget),"The Last Lantern");
  }else if(q.id===ESSENCE_QUEST){if(outside){const target=object(q.target)??portal(q.target)??object(q.startNpc);put(q,target,target?.name??target?.label??q.start);}else if(scene.id===q.interiorScene)put(q,object(q.interiorTarget),"Librarian Elowen");}else put(q,object(q.startNpc),q.start);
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
export function countQuestPoints(quests){
 return new Set(quests.filter(q=>q.status==="completed"&&q.id!=="abyssal_king_collectible").map(q=>q.id)).size;
}
export class QuestLog{
 constructor(game){
  this.game=game;this.selected=null;this.dialog=document.getElementById("quest-dialog");this.list=document.getElementById("quest-list");this.detail=document.getElementById("quest-detail");this.legend=document.getElementById("quest-legend");this.back=document.getElementById("quest-back");
  const voiceToggle=document.createElement("button");voiceToggle.type="button";voiceToggle.id="quest-voice-toggle";voiceToggle.className="menu-button";bindQuestVoiceToggle(voiceToggle);document.getElementById("quest-points").after(voiceToggle);
  this.objective=document.createElement("p");this.objective.className="quest-started";this.objective.hidden=true;
  this.spoiler=document.createElement("details");this.spoiler.hidden=true;
  const reveal=document.createElement("summary");reveal.textContent="Combat information (spoiler)";reveal.tabIndex=0;
  this.spoilerText=document.createElement("p");this.spoiler.append(reveal,this.spoilerText);
  this.startArea=document.createElement("p");this.startArea.className="quest-started";
  document.getElementById("quest-detail-name").after(this.startArea);
  document.getElementById("quest-start").after(this.objective,this.spoiler);
  this.resetPanel=document.createElement("div");this.resetPanel.hidden=true;this.resetPanel.className="inventory-help";
  this.resetButton=document.createElement("button");this.resetButton.type="button";this.resetButton.id="quest-reset";this.resetButton.textContent="Reset Quest";
  this.resetHint=document.createElement("p");
  this.confirmPanel=document.createElement("div");this.confirmPanel.id="quest-reset-confirmation";this.confirmPanel.hidden=true;
  this.confirmText=document.createElement("p");
  this.cancelReset=document.createElement("button");this.cancelReset.type="button";this.cancelReset.textContent="Keep Progress";
  this.confirmReset=document.createElement("button");this.confirmReset.type="button";this.confirmReset.id="quest-reset-confirm";this.confirmReset.textContent="Reset Progress";
  this.confirmPanel.append(this.confirmText,this.cancelReset,this.confirmReset);
  this.resetMessage=document.createElement("p");this.resetMessage.setAttribute("role","status");
  this.findQuest=document.createElement("button");this.findQuest.type="button";this.findQuest.textContent="Show Objective on Map";this.findQuest.id="quest-show-objective";
  this.findQuest.onclick=()=>{const id=this.selected;if(!id||game.questResetPending)return;this.close();game.mapHUD?.openQuestObjective(id);};
  this.detail.append(this.findQuest);
  this.resetPanel.append(this.resetButton,this.resetHint,this.confirmPanel,this.resetMessage);
  this.detail.append(this.resetPanel);
  this.resetButton.onclick=()=>{const info=questResetInfo(game,this.selected);if(!info.available){this.render();return;}this.confirmText.textContent="Start this quest over from the beginning? "+info.detail;this.confirmPanel.hidden=false;this.resetButton.hidden=true;this.resetMessage.textContent="";this.cancelReset.focus();};
  this.cancelReset.onclick=()=>this.hideResetConfirmation(true);
  this.confirmReset.onclick=async()=>{
   if(game.questResetPending)return;
   this.confirmReset.disabled=this.cancelReset.disabled=this.back.disabled=true;
   const result=await resetQuest(game,this.selected);
   this.confirmReset.disabled=this.cancelReset.disabled=this.back.disabled=false;
   this.hideResetConfirmation();this.render();this.resetPanel.hidden=false;
   this.resetMessage.textContent=result.message;this.back.focus();
  };
  this.dialog.addEventListener("cancel",e=>{
   if(game.questResetPending){e.preventDefault();return;}
   if(!this.confirmPanel.hidden){e.preventDefault();this.hideResetConfirmation(true);}
  });
  document.getElementById("quest-open").onclick=()=>{if(!game.active||!game.world||document.querySelector("dialog[open]"))return;game.clearKeys();this.selected=null;this.clearReset();this.render();this.dialog.showModal();};
  document.getElementById("quest-close").onclick=()=>this.close();
  this.back.onclick=()=>{const previous=this.selected;this.selected=null;this.clearReset();this.render();[...this.list.children].find(b=>b.dataset.questId===previous)?.focus();};
  this.dialog.addEventListener("close",()=>{game.clearKeys();if(game.active)game.canvas.focus();});
 }
 hideResetConfirmation(focus=false){this.confirmPanel.hidden=true;this.resetButton.hidden=false;if(focus)this.resetButton.focus();}
 clearReset(){this.hideResetConfirmation();this.resetMessage.textContent="";}
 close(){if(this.dialog.open&&!this.game.questResetPending)this.dialog.close();}
 render(){
  if(!this.game.fisherQuest)return;const quests=questEntries(this.game),q=quests.find(q=>q.id===this.selected);
  document.getElementById("quest-points").textContent=countQuestPoints(quests)+" Quest Points";
  this.list.hidden=Boolean(q);this.legend.hidden=Boolean(q);this.detail.hidden=!q;
  if(!q){this.list.replaceChildren(...quests.map(entry=>{const b=document.createElement("button");b.type="button";b.className="quest-name quest-"+entry.status;b.dataset.questId=entry.id;b.textContent=entry.name;b.setAttribute("aria-label",entry.name+", "+entry.status);b.onclick=()=>{this.selected=entry.id;this.clearReset();this.render();this.back.focus();};return b;}));return;}
  const title=document.getElementById("quest-detail-name");title.textContent=q.name;title.className="quest-"+q.status;
  this.startArea.hidden=!q.startArea;
  this.startArea.textContent=q.startArea?"Start area: "+q.startArea:"";
  document.getElementById("quest-start").textContent=q.start;
  this.spoiler.hidden=!q.spoiler;
  if(this.spoiler.dataset.quest!==q.id||!q.spoiler)this.spoiler.open=false;
  this.spoiler.dataset.quest=q.id;this.spoilerText.textContent=q.spoiler??"";
  this.objective.hidden=!q.objective||q.status==="unstarted";
  this.objective.textContent=q.objective?"Current objective: "+q.objective:"";
  this.findQuest.hidden=!q.objective||!this.game.world||this.game.scene?.essenceTrial||this.game.scene?.airSanctuary||!questLocations(this.game,this.game.world).some(target=>target.id===q.id);
  const reset=questResetInfo(this.game,q.id);
  this.resetPanel.hidden=q.status==="unstarted"&&!this.resetMessage.textContent;
  this.resetButton.disabled=!reset.available;
  this.resetHint.textContent=reset.reason;
  document.getElementById("quest-progress").replaceChildren(...q.notes.map((note,i)=>{const p=document.createElement("p");p.textContent=note;if(i<q.notes.length-1)p.className="quest-past-note";return p;}));
  this.detail.querySelector?.(".quest-reset-actions")?.remove();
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
  }
 }
}
