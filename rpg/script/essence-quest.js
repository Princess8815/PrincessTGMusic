import {openQuestConversation} from "./quest-conversations.js";
import {ARCANE_RUNES,isStaffLog} from "./arcane-catalog.js";
import {showQuestCelebration} from "./quest-celebration.js";
import {enterEssenceMine,essenceEntryAllowed,ESSENCE_ITEM} from "./essence-mine.js";
import {LIBRARY,LIBRARIAN,RUNE_RUINS_NAME} from "./missing-rune-world.js";
import {openRuneFocusMaze} from "./rune-focus-maze.js?v=carved-rings";
import {RUNE_BOOK,ENCHANTED_LOG,FOCUS_SPINDLE,SPELL_SCROLL,BROKEN_LOCATOR} from "./rune-quest-items.js";

export const ESSENCE_QUEST="the_missing_rune";
export const SORCERER="sorcerer-vey",SORCERER_NAME="Sorcerer Vey";
export const TABLET="vey-wind-tablet",FOCUS="vey-portal-focus";
export const RUNE_STAGE=Object.freeze({NEW:0,TABLET:1,LIBRARY:2,BOOK:3,LOG:4,FLETCH:5,FOCUS:6,SCROLL:7,READY:8,REPORT:9,LOCATOR:10,RUNE:11,DONE:12});
const S=RUNE_STAGE, title="The Missing Rune", air=ARCANE_RUNES.air;
const starter="Inspect the broken tablet in the west chamber of "+RUNE_RUINS_NAME+", beyond the ridge northwest of Willowfin. Follow the trail around the ridge.";
const objectives=[
 starter,"Tell Vey what you found.","Ask Librarian Elowen about the broken tablet.","Bring Windwork and Waystones to Vey.",
 "Bring one log to Vey.","Fletch a Focus spindle using the enchanted log.","Fit the spindle into the old focus in the east chamber of Broken Gale Ruins.",
 "Bring the scroll and broken locator to Vey.","Tell Vey when you’re ready to cast the spell.",
 "Tell Vey what you found below.","Follow the Air Altar Locator and craft an Air Rune.","Bring an Air Rune to Vey.","Quest complete."
];
const history=[
 "One half of the tablet was missing. Its lines stopped at the break.",
 "Vey sent me to the library to look for a similar design.",
 "Elowen lent me Windwork and Waystones. The drawing in it has the same pattern as the tablet.",
 "Vey thinks enchanted wood can replace a missing piece in the old focus.",
 "Vey enchanted a log for me.", "I made a spindle and fitted it into the focus in the east chamber.",
 "I rolled four glowing balls through the stone rings and into the center. The focus opened.",
 "The scroll held a teleport spell. Vey offered to cast it.",
 "I found the Rune Essence rock beyond three sealed rooms.",
 "Vey repaired the Air Altar Locator. It led me toward the Boardwalk.",
 "I used essence to make an Air Rune.", "Vey wonders how many more altars are still out there."
];
// Legacy saves had seven steps. Don’t take away a trial clear, rune or
// completion from anyone who reached it in the previous version.
export function essenceQuestStage(g){
 const raw=g.featureState?.essenceQuest,n=raw?.stage;
 if(raw?.version===2&&Number.isInteger(n)&&n>=S.NEW&&n<=S.DONE)return n;
 if(g.player?.completedQuests?.includes(ESSENCE_QUEST))return S.DONE;
 return [S.NEW,S.TABLET,S.TABLET,S.READY,S.REPORT,S.LOCATOR,S.RUNE,S.DONE][n]??S.NEW;
}
function setStage(g,stage,extra={}){
 const prior=g.featureState?.essenceQuest??{};
 (g.featureState??={}).essenceQuest={version:2,stage,...(prior.airCrafted?{airCrafted:true}:{}),...(prior.spindleXp?{spindleXp:true}:{}),...extra};
 syncRuneFocus(g);g.renderQuest?.();void g.saves?.save?.();
}
export function syncRuneFocus(g){
 const focus=g.world?.objects?.find(o=>o.id===FOCUS),awake=essenceQuestStage(g)>=S.SCROLL;
 if(focus&&Boolean(focus.focusAwake)!==awake){focus.focusAwake=awake;g.world.assetRevision=(g.world.assetRevision??0)+1;}
}
export const arcaneCraftingUnlocked=g=>essenceQuestStage(g)===S.DONE;
export const introductoryAirCrafting=g=>[S.REPORT,S.LOCATOR,S.RUNE].includes(essenceQuestStage(g));
export function markFocusSpindleCrafted(g){
 if(essenceQuestStage(g)!==S.FLETCH)return false;
 const xp=g.featureState?.essenceQuest?.spindleXp===true;
 const gain=xp?null:g.gainXp("fletching",10,true);
 setStage(g,S.FOCUS,{spindleXp:true});return gain;
}
export function placeEssenceSorcerer(world,{x,y}){
 for(const o of [
  {id:SORCERER,type:"npc",name:SORCERER_NAME,role:"Rune crafting mentor",x,y,color:"#a79ce9",skin:"#c7b5f0",gills:"#6e51a4"},
  {id:TABLET,type:"rune-relic",relicForm:"tablet",name:"Broken wind tablet",text:"Inspect the broken tablet",x:x-2,y:y+1},
  {id:FOCUS,type:"rune-relic",relicForm:"focus",name:"Old teleport focus",text:"Inspect the old focus",x:x+2,y:y+1}
 ])world.objects.push(o);
}
const count=(g,id)=>g.inventory?.count?.(id)??0,banked=(g,id)=>(g.bank?.stacks?.[id]??0)>0;
const one=id=>({id,quantity:1});
export function essenceJournal(g){
 const stage=essenceQuestStage(g),loc=count(g,air.locator)>0,essence=count(g,ESSENCE_ITEM)>0,rune=count(g,air.rune)>0;
 let objective=objectives[stage],target=({[S.NEW]:TABLET,[S.LIBRARY]:LIBRARY,[S.FOCUS]:FOCUS})[stage]??SORCERER;
 if((stage===S.FLETCH||stage===S.FOCUS)&&!count(g,ENCHANTED_LOG)&&!count(g,FOCUS_SPINDLE)){objective="Ask Vey for another enchanted log.";target=SORCERER;}
 if(stage===S.FOCUS&&count(g,ENCHANTED_LOG)&&!count(g,FOCUS_SPINDLE))objective="Fletch a Focus spindle using the enchanted log.";
 if(stage===S.BOOK&&!count(g,RUNE_BOOK)){objective="Ask Elowen for another copy of the book.";target=LIBRARY;}
 if(stage===S.READY&&g.scene?.essenceTrial)objective="Explore the sealed rooms.";
 if(stage===S.REPORT&&g.scene?.essenceMine)objective="Mine some Rune Essence and leave safely or await Vey’s recall.";
 if(stage===S.LOCATOR){
  if(!loc)objective=banked(g,air.locator)?"Withdraw the Air Altar Locator.":"Ask Vey for a replacement locator.";
  else if(!essence)objective=banked(g,ESSENCE_ITEM)?"Withdraw Rune Essence.":"Ask Vey to send you back for Rune Essence.";
  if(loc&&essence)target="arcane-altar-air";
  else if(!loc&&banked(g,air.locator)||loc&&banked(g,ESSENCE_ITEM))target="bank";
 }
 if(stage===S.RUNE&&!rune){
  objective=banked(g,air.rune)?"Withdraw an Air Rune and bring it to Vey.":"Craft another Air Rune and bring it to Vey.";
  if(banked(g,air.rune))target="bank";else if(loc&&essence)target="arcane-altar-air";
 }
 return {id:ESSENCE_QUEST,name:title,status:stage===S.DONE?"completed":stage===S.NEW?"unstarted":"started",startNpc:TABLET,
  start:starter,target,...(target===LIBRARY?{interiorTarget:LIBRARIAN,interiorScene:LIBRARY}:{}),
  objective,questPoints:2,spoiler:stage===S.NEW?"Highest combat encounter: Rune Guardian (level 5).":"",
  notes:history.slice(0,stage)};
}
export function awakenEssenceRock(g){
 if(essenceQuestStage(g)!==S.READY||!enterEssenceMine(g))return false;
 g.essenceTrialRun=null;setStage(g,S.REPORT);return true;
}
export function markAirRunesCrafted(g){
 const stage=essenceQuestStage(g);
 if(stage===S.LOCATOR)setStage(g,S.RUNE);
 else if(stage===S.REPORT&&!g.featureState?.essenceQuest?.airCrafted)setStage(g,S.REPORT,{airCrafted:true});
}
function preparePickaxe(g){
 if(g.player.equipment.item("pickaxe")?.toolType==="pickaxe")return true;
 g.notify("Equip a pickaxe before you go.");return false;
}
const focusRewards=[one(SPELL_SCROLL),one(BROKEN_LOCATOR)];
export function openQuestFocus(g){
 if(essenceQuestStage(g)!==S.FOCUS||!count(g,FOCUS_SPINDLE))return false;
 if(!g.inventory.canExchange([one(FOCUS_SPINDLE)],focusRewards)){g.notify("Free one backpack slot before using the focus.");return false;}
 const player=g.player;
 return openRuneFocusMaze({onClose:()=>{g.clearKeys();g.canvas?.focus();},onComplete:()=>{
  if(!g.active||g.saves?.blocked||player!==g.player||essenceQuestStage(g)!==S.FOCUS||!g.inventory.exchange([one(FOCUS_SPINDLE)],focusRewards))return;
  setStage(g,S.SCROLL);g.notify("The focus opens. You find a teleport scroll and a broken locator.");
 }});
}
function questSpeech(heading,line,action,button){const [voice,body]=Array.isArray(line)?line:[null,line];return {heading,body,action,button,voice};}
export function essenceQuestAction(g,id,{startTrials,openFocus=openQuestFocus}={}){
 const stage=essenceQuestStage(g),inv=g.inventory;
 const say=(...args)=>questSpeech(SORCERER_NAME,...args);
 const tell=(name,...args)=>questSpeech(name,...args);
 const read=(heading,...args)=>({...questSpeech(heading,...args),inspect:true});
 const more=()=>{if(preparePickaxe(g))enterEssenceMine(g);};
 const locatorReminder=()=>say(["rune-vey-follow-needle","“Still pointing the same way? Good. Take the essence with you and follow the needle. Bring me back one Air Rune.”"],more,"Return for essence");
 if(id===TABLET){
  if(stage===S.NEW){
   setStage(g,S.TABLET);
   return read("Broken wind tablet",["rune-tablet-observe","Four lines curve toward a notch, then stop at a jagged break. Someone has taken the other half, or it’s been gone long enough for the moss to grow over the gap.\n\n“I wonder if Vey has seen something like this.”"]);
  }
  return read("Broken wind tablet",["rune-tablet-close","Below the chipped edge, someone carved four small circles. One is deeper than the others, as if whoever made it came back to it again and again."]);
 }
 if(id===LIBRARIAN){
  if(stage===S.LIBRARY||stage===S.BOOK&&!count(g,RUNE_BOOK)){
   if(!inv.add(RUNE_BOOK,1))return tell("Librarian Elowen",["rune-elowen-pack","“I can lend you the book, but you’ll need a free slot in your pack. I’ll leave it here on the desk.”"]);
   if(stage===S.BOOK)return tell("Librarian Elowen",["rune-elowen-replacement","“Here’s another copy. Straight to Vey this time, all right?”"]);
   setStage(g,S.BOOK);
   return tell("Librarian Elowen",["rune-elowen-book","You sketch the broken lines on a scrap of paper. Elowen turns it sideways, then upside down. “No, I don’t think that’s writing at all.”\n\nShe starts to hand it back, then stops. “Wait. I shelved a book with a drawing like that last winter.” She climbs a short ladder and pulls down a narrow book with a soft, frayed spine. One page falls open on its own. “Windwork and Waystones. Take it to Vey. Tell her I want it back this time.”"]);
  }
  if(stage===S.TABLET)return tell("Librarian Elowen",["rune-elowen-before-vey","“You found something in the ruins? Ask Vey to look first. She knows those stones better than I know my shelves.”"]);
  if(stage>=S.LOG){
   const line=stage<=S.FOCUS?["rune-elowen-focus-chatter","“Vey always was better with her hands than I am. If she thinks something can be made to fit, I’d believe her.”"]:
    stage<=S.REPORT?["rune-elowen-scroll-chatter","“There’s a lot that book left out. If the ruins turn up something new, come tell me. I’ve got a pencil ready.”"]:
    stage<=S.RUNE?["rune-elowen-locator-chatter","“A working locator? That’s not something I expected to see again. I’d love to know where it takes you.”"]:
    ["rune-elowen-done-chatter","“Vey told me about the rune. I left a blank page next to the old drawing. We might need it.”"];
   return tell("Librarian Elowen",line);
  }
  return tell("Librarian Elowen",stage===S.NEW?["rune-elowen-window","“The books in the window are the ones I’m trying to remember to read. You’re welcome to look through the rest.”"]:["rune-elowen-margins","“If you find anything in the margins, let me know. Whoever owned that book before us had a habit of correcting it.”"]);
 }
 if(id===FOCUS){
  if(stage===S.FOCUS&&count(g,FOCUS_SPINDLE))
   return read("Old teleport focus",["rune-focus-seated","Somewhere under the stone, something clicks. A glass bead rolls out of the north channel and comes to rest against a turned piece of track."],()=>openFocus(g),"Turn the channels");
  if(stage===S.SCROLL&&(!count(g,SPELL_SCROLL)||!count(g,BROKEN_LOCATOR))){
   const missing=focusRewards.filter(r=>!count(g,r.id));
   if(inv.exchange([],missing))void g.saves?.save?.();
   else return read("Old teleport focus",["rune-focus-pack","The missing pieces are still in the recess. Make room in your pack first."]);
  }
  return read("Old teleport focus",stage>=S.SCROLL?["rune-focus-awake","Faint light traces the channels. The recess where the scroll was hidden is still open."]:["rune-focus-socket","Four channels meet at a shallow socket."]);
 }
 if(id!==SORCERER)return null;
 switch(stage){
 case S.NEW:return say(["rune-vey-intro","“There’s a patch of old stonework west of the road. Most people walk past it. If anything there catches your eye, I’d like to hear about it.”"]);
 case S.TABLET:
  setStage(g,S.LIBRARY);
  return say(["rune-vey-tablet","Vey listens while you describe the four lines. “I know the ruins,” she says. “I used to sit there when I needed to think. I thought those grooves were for rainwater.”\n\nShe takes a corner of your sketch and folds it along the break. “No. Too deliberate. Try Elowen at the library. She has books on Willowfin from before the roads went in.”"]);
 case S.LIBRARY:return say(["rune-vey-library-check","“Did you check the library? Show Elowen your sketch. She might recognize the pattern.”"]);
 case S.BOOK:
  if(!inv.exchange([one(RUNE_BOOK)],[]))return say(["rune-vey-no-book","“Let me see the book when Elowen’s found it.”"]);
  setStage(g,S.LOG);
  return say(["rune-vey-book","Vey compares your sketch with a foldout in the book. “Here. The east chamber has this bowl, but I’ve never seen the piece drawn in the middle.” She traces the grain lines with her fingertip. “That’s wood, not metal. Bring me one log. I can enchant it, but you’ll have to carve the spindle yourself.”"]);
 case S.LOG:
 case S.FLETCH:
 case S.FOCUS:{
  if(count(g,FOCUS_SPINDLE))return say(["rune-vey-spindle-east","“Try that in the bowl in the east chamber of the Broken Gale Ruins. It should sit flush. If it doesn’t, don’t force it.”"]);
  if(count(g,ENCHANTED_LOG))return say(["rune-vey-fletch","“The grain will tell you which way to cut. Open Crafting, then Fletching, and make the Focus spindle.”"]);
  const type=Object.keys(g.world.items).find(k=>isStaffLog(k)&&count(g,k)>0&&k==="wood")??Object.keys(g.world.items).find(k=>isStaffLog(k)&&count(g,k)>0);
  if(!type)return say(["rune-vey-no-log","“Any log will do. No sense wasting a good piece of hardwood if you’ve got plain wood.”"]);
  return say(["rune-vey-enchant","Vey holds one end of the log in her palm. A thin line of light follows the grain and settles into the wood. “There. Now it’ll hold a little magic without splitting. Cut the spindle before the enchantment makes the grain any harder to see.”"],()=>{
   if(!inv.exchange([one(type)],[one(ENCHANTED_LOG)])){g.notify("Bring one log.");return;}
   setStage(g,S.FLETCH);g.notify("Fletch the Focus spindle in Crafting → Fletching.");
  },"Hand over one log");
 }
 case S.SCROLL:
  if(!inv.exchange(focusRewards,[]))return say(["rune-vey-missing","“Bring me both things you found. If you left one behind, check the focus again.”"]);
  setStage(g,S.READY);
  return say(["rune-vey-scroll","Vey unfolds the scroll with both hands. “A teleport. Fairly simple, except I don’t recognize where it goes.” She turns the broken locator over and coaxes a bent needle out of its case. “I’ll look at this and the focus while you’re gone. Take a weapon and a pickaxe. Come back and tell me when you’re ready.”"]);
 case S.READY:return say(["rune-vey-ready","Vey spreads the scroll flat. “I can send you there, but I can’t tell you what’s waiting. Have you got everything you need?”"],()=>{
   if(essenceEntryAllowed(g)&&preparePickaxe(g)){
    if(!g.player.equipment.item("sword")){g.notify("Equip a weapon before you go.");return;}
    startTrials?.();
   }
  },"I’m ready");
 case S.REPORT:{
  const have=count(g,air.locator),stored=!have&&banked(g,air.locator);
  if(!have&&!stored&&!inv.add(air.locator,1))return say(["rune-vey-pack","“I’ve mended the locator. Free one backpack slot and I’ll hand it over.”"]);
  if(!stored)g.player.arcaneLocator="air";
  const crafted=g.featureState?.essenceQuest?.airCrafted===true;
  setStage(g,crafted?S.RUNE:S.LOCATOR);
  const report="You tell Vey about the sealed chambers and the rock that wouldn’t stay still. She stops turning the locator in her hands. “There was essence down there? Then this might actually be pointing somewhere.” She sets it flat. The needle swings west and holds.";
  return say([["rune-vey-report-intro",crafted?"rune-vey-report-crafted":stored?"rune-vey-report-banked":"rune-vey-report-standard"],report+"\n\n"+(crafted?"“You’ve already made an Air Rune? Bring me one. I’d like to see it.”":stored?"“Withdraw your locator from the bank. Take some essence and see where it leads.”":"“Take some of that essence with you and see where this leads. If you came back empty-handed, I can send you down again.”")]);
 }
 case S.LOCATOR:
 case S.RUNE:{
  let replaced=false;
  if(!count(g,air.locator)&&!banked(g,air.locator)&&(replaced=inv.add(air.locator,1))){
   g.player.arcaneLocator="air";void g.saves?.save?.();
  }
  if(stage===S.RUNE&&inv.exchange([one(air.rune)],[])){
   if(!g.player.completedQuests?.includes(ESSENCE_QUEST))(g.player.completedQuests??=[]).push(ESSENCE_QUEST);
   setStage(g,S.DONE);
   return {heading:SORCERER_NAME,voice:"rune-vey-complete",body:"Vey holds the rune up to the light. The loose corner of the scroll stirs. “You made that from a piece of rock.” She sets it down carefully. “If one altar was still out there all this time, how many more have we walked past?”",complete:true};
  }
  if(stage===S.RUNE)return say(["rune-vey-no-rune","“Bring me one Air Rune when you have it.”"],more,"Return for essence");
  if(replaced)return say(["rune-vey-replace","“Try not to lose this one. The needle took me all morning.”"],more,"Return for essence");
  if(!count(g,air.locator))return say(banked(g,air.locator)?["rune-vey-banked-locator","“Your locator is in the bank. Take it out before you go.”"]:["rune-vey-space-locator","“Make room for another locator and I’ll replace it.”"]);
  if(count(g,ESSENCE_ITEM))return locatorReminder();
  return say(banked(g,ESSENCE_ITEM)?["rune-vey-banked-essence","“You have essence in the bank. Don’t forget it.”"]:["rune-vey-no-essence","“No essence? I can send you back.”"],more,"Return for essence");
 }
 default:return say(["rune-vey-dungeon","“Back for essence? Say when.”"],more,"Enter Rune Essence Dungeon");
 }
}
export function isEssenceQuestObject(id){return [SORCERER,TABLET,FOCUS,LIBRARIAN].includes(id);}
export function essenceActionChoice(g,id){
 const stage=essenceQuestStage(g);
 if(id===TABLET&&stage===S.NEW)return {heading:"Broken wind tablet",button:"Brush away the dirt"};
 if(id===FOCUS&&stage===S.FOCUS&&count(g,FOCUS_SPINDLE))return {heading:"Old teleport focus",button:"Fit the spindle"};
 return null;
}
export function openEssenceQuest(g,id,options){
 return showEssenceQuest(g,id,options,true);
}
function showEssenceQuest(g,id,options,promptAction){

 if(!isEssenceQuestObject(id)||document.querySelector("dialog[open]"))return false;
 document.getElementById("essence-quest-dialog")?.remove();
 const prompt=promptAction?essenceActionChoice(g,id):null;
 const info=prompt?{...prompt,silent:true,action:()=>showEssenceQuest(g,id,options,false)}:essenceQuestAction(g,id,options);
 if(!info)return false;
 g.clearKeys();g.mobile?.setMenu(false);g.desktopMouse?.release();
 const onFinish=info.complete?()=>showQuestCelebration(g,{name:title,description:"Vey accepted the Air Rune. The locator is yours to keep.",rewards:[{icon:"✦",label:"Arcane Crafting"},{icon:"🧭",label:"Air Altar Locator"},{icon:"◈",label:"Rune Essence Dungeon"},{icon:"★",label:"2 Quest Points"}]}):null;
 return openQuestConversation(g,info,{id:"essence-quest-dialog",onFinish});
}
