import {paintCharacterHeads} from "./character-preview-3d.js?v=model-head-2";

export async function loadDialogues(){
 try{const res=await fetch(new URL("../json/dialogues.json",import.meta.url));if(!res.ok)throw Error("Dialogue catalogue unavailable");return await res.json();}
 catch(e){console.warn("Using NPC fallback dialogue",e);return {};}
}
export class DialogueHUD{
 constructor(game){
  this.game=game;this.dialog=document.getElementById("npc-dialogue");this.name=document.getElementById("npc-dialogue-name");this.role=document.getElementById("npc-dialogue-role");this.text=document.getElementById("npc-dialogue-text");this.choices=document.getElementById("npc-dialogue-choices");this.portrait=document.getElementById("npc-dialogue-portrait");
  document.getElementById("npc-dialogue-close").addEventListener("click",()=>this.close());
  this.dialog.addEventListener("close",()=>{game.clearKeys();this.npc=null;if(game.active)game.canvas.focus();});
 }
 open(npc,definition){
  if(!npc||document.querySelector("dialog[open]"))return false;
  this.npc=npc;this.definition=definition??{};this.name.textContent=npc.name||"Villager";this.role.textContent=npc.role||"Willowfin resident";
  this.say(this.definition.greeting||npc.text||"Hello!");this.renderTopics();this.dialog.showModal();
  const turn=this.portraitTurn=(this.portraitTurn??0)+1;
  void paintCharacterHeads(this.portrait,[npc],()=>this.dialog.open&&this.portraitTurn===turn);
  return true;
 }
 say(text){this.text.textContent=text;this.game.messages.add((this.npc.name||"Villager")+": "+text,"dialogue");}
 renderTopics(){
  this.choices.replaceChildren();
  for(const topic of this.definition.topics??[]){
   if(typeof topic.label!=="string"||typeof topic.reply!=="string")continue;
   const button=document.createElement("button");button.type="button";button.textContent=topic.label;
   button.addEventListener("click",()=>{this.game.messages.add("You: "+topic.label,"dialogue");this.say(topic.reply);this.game.audio.playEffect("select");});this.choices.append(button);
  }
  const bye=document.createElement("button");bye.type="button";bye.className="npc-goodbye";bye.textContent="Goodbye";bye.addEventListener("click",()=>this.close());this.choices.append(bye);
 }
 close(){if(this.dialog.open)this.dialog.close();}
}
