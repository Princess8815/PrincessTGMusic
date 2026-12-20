import {readRpgRoster,readSlotLaunch,selectedSlot,setSelectedSlot,writeSlotLaunch} from "./character-slots.js?v=email-required-1";
import {normalizeCharacterMode,modeXpMultiplier,modeLootMultiplier} from "./character-modes.js";
const id=x=>document.getElementById(x);
const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
function modeText(raw){
 const mode=normalizeCharacterMode(raw),bits=[mode.iron?"Ironman / Irongirl":"Regular trading",mode.difficulty[0].toUpperCase()+mode.difficulty.slice(1)];
 if(mode.traveler)bits.push("Traveler");if(mode.adventurous)bits.push("Adventurous");return bits.join(" · ");
}
export class CharacterRoster{
 constructor(game,{load=readRpgRoster}={}){
  this.game=game;this.load=load;this.dialog=id("rpg-character-roster");this.list=id("rpg-character-list");this.form=id("rpg-character-mode-form");
  this.status=id("rpg-character-roster-status");this.accountLink=id("rpg-character-account-link");this.preview=id("rpg-character-bonus");this.iron=id("rpg-character-trading");this.difficulty=id("rpg-character-difficulty");
  this.traveler=id("rpg-character-traveler");this.adventurous=id("rpg-character-adventurous");this.leave=false;
  this.form.addEventListener("input",()=>this.paintBonus());
  this.form.onsubmit=e=>{e.preventDefault();if(this.draft)this.launch(this.draft,this.readMode());};
  id("rpg-character-mode-back").onclick=()=>this.render();
  id("rpg-character-roster-close").onclick=()=>this.dialog.close();
  this.dialog.addEventListener("close",()=>{if(!this.game.active&&!this.game.entering&&!this.leave)id("play-button").focus();});
 }
 readMode(){return normalizeCharacterMode({iron:this.iron.value==="iron",difficulty:this.difficulty.value,traveler:this.traveler.checked,adventurous:this.adventurous.checked});}
 paintBonus(){
  const m=this.readMode(),loot=Math.round((modeLootMultiplier(m)-1)*100);
  this.preview.textContent=modeXpMultiplier(m).toFixed(1).replace(/\.0$/,"")+"× XP · Rare+ drops "+(loot?(loot>0?"+":"")+loot+"%":"unchanged");
 }
 async open({auto=false}={}){
  if(this.busy||this.game.entering)return;
  this.busy=true;this.leave=false;
  try{
   if(this.game.active){await this.game.leave();if(this.game.active)return;}
   this.accountLink.hidden=true;this.data=null;this.draft=null;
   this.list.replaceChildren();this.form.hidden=true;this.list.hidden=false;this.status.textContent="Loading characters…";
   if(!this.dialog.open)this.dialog.showModal();
   this.data=await this.load();
   if(!this.dialog.open)return;
   const preferred=this.data.slots.find(s=>s.id===selectedSlot(this.data.uid));
   if(auto&&preferred&&!preferred.retired&&!preferred.unavailable){
    if(preferred.used&&(!this.data.modeSupport||preferred.mode)){this.launch(preferred);return;}
    if(preferred.used&&this.data.modeSupport&&!preferred.mode){this.newCharacter(preferred);return;}
    if(!this.data.modeSupport){this.launch(preferred);return;}
    if(!this.data.slots.some(s=>s.used)){this.newCharacter(preferred);return;}
   }
   this.render();
  }catch(e){
   if(e.code==="rpg/email-unconfirmed"||e.code==="rpg/sign-in-required"){
    this.status.textContent=e.message;this.accountLink.hidden=false;
   }else this.status.textContent="Couldn’t load your characters. No save was changed. Close and try again.";console.warn("Character roster",e);}
  finally{this.busy=false;}
 }
 render(){
  this.draft=null;this.form.hidden=true;this.list.hidden=false;this.list.replaceChildren();
  this.status.textContent=this.data.modeSupport?(this.data.uid?"Choose a character. Each slot has its own save.":"Guest characters save only in this browser."):"Your first character is available. Extra account slots need the updated save service.";
  for(const [i,s] of this.data.slots.entries()){
   const card=node("article"),label=node("strong","Slot "+(i+1)+" · "+(s.name||(s.used?"Unnamed character":"Empty")));
   const detail=node("p",s.unavailable?"Account slot unavailable":s.retired?(s.memorial?"Hardcore memorial · "+(Number(s.level)||0).toLocaleString()+" total levels":"Hardcore character died permanently"):s.used?(s.mode?modeText(s.mode):this.data.modeSupport?"Choose modes once to continue.":"Original save"):"Start a separate adventure.");
   const button=node("button",s.retired?"Retired":s.used?(s.mode||!this.data.modeSupport?"Play "+(s.name||"character"):"Choose modes for "+(s.name||"character")):"New character");button.type="button";button.disabled=s.retired||s.unavailable;
   button.dataset.controllerKey="character-slot:"+s.id;
   button.onclick=()=>!this.data.modeSupport||s.used&&s.mode?this.launch(s):this.newCharacter(s);
   card.append(label,detail,button);this.list.append(card);
  }
 }
 newCharacter(s){
  this.draft=s;this.list.hidden=true;this.form.hidden=false;
  this.status.textContent=s.used?"Choose rules for "+(s.name||"your existing character")+". Your name, appearance, and progress carry over. These choices are permanent.":"Choose rules for this new character. These choices are permanent.";
  this.form.querySelector("[type=submit]").textContent=s.used?"Save modes and play":"Create character";
  this.iron.value="regular";this.difficulty.value="normal";this.traveler.checked=this.adventurous.checked=false;
  this.paintBonus();this.iron.focus();
 }
 launch(slot,mode=null){
  if(slot.retired||slot.unavailable)return;
  const choice={slotId:slot.id,ownerUid:this.data.uid,mode,modeSupport:this.data.modeSupport,create:!slot.used,memorials:this.data.slots.filter(s=>s.memorialRecord).map(s=>({...s.memorialRecord,slotId:s.id}))};
  this.leave=true;this.dialog.close();
  if(this.game.world&&(this.game.saves?.slotId!==slot.id||mode&&!this.game.featureState?.characterMode)){
   try{writeSlotLaunch(choice);}catch{this.status.textContent="Allow browser session storage to switch characters.";this.leave=false;this.dialog.showModal();return;}
   this.game.confirmedReload=true;location.reload();return;
  }
  this.run(choice);
 }
 run(choice){this.game.characterSelection=choice;void this.game.enter();}
 resume(){const choice=readSlotLaunch();if(!choice)return false;this.run(choice);return true;}
}
