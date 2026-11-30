import {ratJournal} from "./mayor-quest.js";
// Quest descriptions reveal only events the player has reached.
export const QUEST_COLORS={unstarted:"#ff8d8d",started:"#ffe078",completed:"#91e3a2"};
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
export function questEntries(game){return [fisherJournal(game.fisherQuest,Boolean(game.inventory?.count("broken_fishing_rod"))),ratJournal(game)];}
export function questMarkers(game,bounds){
 const w=bounds.world;
 return questEntries(game).filter(q=>q.status!=="completed").flatMap(q=>{const npc=(w.objects??[]).find(o=>o.id===q.startNpc);if(!npc||npc.x<bounds.x||npc.y<bounds.y||npc.x>=bounds.x+bounds.width||npc.y>=bounds.y+bounds.height)return [];return [{...q,x:npc.x+.5-bounds.x,y:npc.y+.5-bounds.y}];});
}
export class QuestLog{
 constructor(game){
  this.game=game;this.selected=null;this.dialog=document.getElementById("quest-dialog");this.list=document.getElementById("quest-list");this.detail=document.getElementById("quest-detail");this.legend=document.getElementById("quest-legend");this.back=document.getElementById("quest-back");
  document.getElementById("quest-open").onclick=()=>{if(!game.active||!game.world||document.querySelector("dialog[open]"))return;game.clearKeys();this.selected=null;this.render();this.dialog.showModal();};
  document.getElementById("quest-close").onclick=()=>this.close();
  this.back.onclick=()=>{const previous=this.selected;this.selected=null;this.render();[...this.list.children].find(b=>b.dataset.questId===previous)?.focus();};
  this.dialog.addEventListener("close",()=>{game.clearKeys();if(game.active)game.canvas.focus();});
 }
 close(){if(this.dialog.open)this.dialog.close();}
 render(){
  if(!this.game.fisherQuest)return;const quests=questEntries(this.game),q=quests.find(q=>q.id===this.selected);
  document.getElementById("quest-points").textContent=quests.filter(q=>q.status==="completed").length+" Quest Points";
  this.list.hidden=Boolean(q);this.legend.hidden=Boolean(q);this.detail.hidden=!q;
  if(!q){this.list.replaceChildren(...quests.map(entry=>{const b=document.createElement("button");b.type="button";b.className="quest-name quest-"+entry.status;b.dataset.questId=entry.id;b.textContent=entry.name;b.setAttribute("aria-label",entry.name+", "+entry.status);b.onclick=()=>{this.selected=entry.id;this.render();this.back.focus();};return b;}));return;}
  const title=document.getElementById("quest-detail-name");title.textContent=q.name;title.className="quest-"+q.status;
  document.getElementById("quest-start").textContent=q.start;
  document.getElementById("quest-progress").replaceChildren(...q.notes.map((note,i)=>{const p=document.createElement("p");p.textContent=note;if(i<q.notes.length-1)p.className="quest-past-note";return p;}));
 }
}
