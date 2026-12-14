import {RUNE_SCRIPT} from "./rune-dialogue-v3.js";
import {openQuestConversation} from "./quest-conversations.js";
import {ARCANE_RUNES,isStaffLog} from "./arcane-catalog.js";
import {showQuestCelebration} from "./quest-celebration.js";
import {enterEssenceMine,essenceEntryAllowed,ESSENCE_ITEM} from "./essence-mine.js";
import {LIBRARY,LIBRARIAN,RUNE_RUINS_NAME} from "./missing-rune-world.js";
import {openRuneFocusMaze} from "./rune-focus-maze.js?v=quest-rewrite";
import {RUNE_BOOK,ENCHANTED_LOG,FOCUS_SPINDLE,SPELL_SCROLL,BROKEN_LOCATOR,BROKEN_SPINDLE} from "./rune-quest-items.js";

export const ESSENCE_QUEST="the_missing_rune";
export const SORCERER="sorcerer-vey",SORCERER_NAME="Sorcerer Vey";
export const TABLET="vey-wind-tablet",FOCUS="vey-portal-focus";
export const RUNE_STAGE=Object.freeze({NEW:0,TABLET:1,LIBRARY:2,BOOK:3,LOG:4,FLETCH:5,FOCUS:6,SCROLL:7,READY:8,REPORT:9,LOCATOR:10,RUNE:11,DONE:12});
const S=RUNE_STAGE, title="The Missing Rune", air=ARCANE_RUNES.air;
const starter="Read the tablet in the west chamber of "+RUNE_RUINS_NAME+", beyond the ridge northwest of Willowfin. Follow the trail around the ridge.";
const objectives=[
 starter,"Tell Vey what you found.","Ask Librarian Elowen about the broken focus spindle.","Bring Windwork and Waystones to Vey.",
 "Bring one log to Vey.","Fletch a Focus spindle using the enchanted log.","Fit the spindle into the old focus in the east chamber of Broken Gale Ruins.",
 "Bring the scroll and broken locator to Vey.","Tell Vey when you’re ready to cast the spell.",
 "Tell Vey what you found below.","Follow the Air Altar Locator and craft an Air Rune.","Bring an Air Rune to Vey.","Quest complete."
];
const history=[
 "The tablet describes a ball maze. The focus in the east chamber is missing a working spindle.",
 "Vey sent me to the library to look for a similar design.",
 "Elowen lent me Windwork and Waystones. There is a drawing of the spindle inside.",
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
 if((raw?.version===2||raw?.version===3)&&Number.isInteger(n)&&n>=S.NEW&&n<=S.DONE)return n;
 if(g.player?.completedQuests?.includes(ESSENCE_QUEST))return S.DONE;
 return [S.NEW,S.TABLET,S.TABLET,S.READY,S.REPORT,S.LOCATOR,S.RUNE,S.DONE][n]??S.NEW;
}
function setStage(g,stage,extra={}){
 const prior=g.featureState?.essenceQuest??{};
 (g.featureState??={}).essenceQuest={version:3,stage,...(prior.airCrafted?{airCrafted:true}:{}),...(prior.spindleXp?{spindleXp:true}:{}),...(prior.focusLootPending===true?{focusLootPending:true}:{}),...(prior.brokenSpindleFound===true?{brokenSpindleFound:true}:{}),...extra};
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
  {id:TABLET,type:"rune-relic",relicForm:"tablet",name:"Wind-carved tablet",text:"Read the tablet",x:x-2,y:y+1},
  {id:FOCUS,type:"rune-relic",relicForm:"focus",name:"Old teleport focus",text:"Inspect the old focus",x:x+2,y:y+1}
 ])world.objects.push(o);
}
const count=(g,id)=>g.inventory?.count?.(id)??0,banked=(g,id)=>(g.bank?.stacks?.[id]??0)>0;
const one=id=>({id,quantity:1});
function readyToShowSpindle(g){
 const saved=g.featureState?.essenceQuest;
 // The older opening sent the player straight from the tablet to Vey.
 // Those saves never had a spindle item; resume at the revised conversation.
 const olderVeyObjective=saved?.version===2&&saved.stage===S.TABLET||
  saved?.version==null&&saved?.stage===2;
 return saved?.brokenSpindleFound===true||count(g,BROKEN_SPINDLE)>0||olderVeyObjective;
}
export function essenceJournal(g){
 const stage=essenceQuestStage(g),loc=count(g,air.locator)>0,essence=count(g,ESSENCE_ITEM)>0,rune=count(g,air.rune)>0;
 let objective=objectives[stage],target=({[S.NEW]:TABLET,[S.LIBRARY]:LIBRARY,[S.FOCUS]:FOCUS})[stage]??SORCERER;
 if(stage===S.TABLET&&!readyToShowSpindle(g)){objective="Examine the focus in the east chamber of "+RUNE_RUINS_NAME+" and take the broken piece.";target=FOCUS;}
 if(stage===S.SCROLL&&g.featureState?.essenceQuest?.focusLootPending){objective="Take the scroll and strange device from the open focus.";target=FOCUS;}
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
  notes:stage===S.TABLET&&!readyToShowSpindle(g)?["The tablet describes a ball maze. I should look around."]:history.slice(0,stage)};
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
 const player=g.player;
 const allowed=()=>g.adminTest?.allowed===true&&!!g.saves?.uid&&g.saves.auth?.currentUser?.uid===g.saves.uid;
 return openRuneFocusMaze({canSkip:allowed,onClose:()=>{g.clearKeys();g.canvas?.focus();},onComplete:()=>{
  if(!g.active||g.saves?.blocked||player!==g.player||essenceQuestStage(g)!==S.FOCUS||!g.inventory.exchange([one(FOCUS_SPINDLE)],[]))return;
  setStage(g,S.SCROLL,{focusLootPending:true});if(typeof document!=="undefined")openEssenceQuest(g,FOCUS);
 }});
}
const scripted=(heading,key,options={})=>({heading,script:key,turns:RUNE_SCRIPT[key],...options});
const choice=(label,action)=>({label,action});
function questSpeech(heading,line,action,button){const [voice,body]=Array.isArray(line)?line:[null,line];return {heading,body,action,button,voice,npc:true};}
export function essenceQuestAction(g,id,{startTrials,openFocus=openQuestFocus}={}){
 const stage=essenceQuestStage(g),inv=g.inventory;
 const say=(...args)=>questSpeech(SORCERER_NAME,...args);
 const tell=(name,...args)=>questSpeech(name,...args);
 const read=(heading,...args)=>({...questSpeech(heading,...args),inspect:true});
 const more=()=>{if(preparePickaxe(g))enterEssenceMine(g);};
 const onTeleport=()=>{
  if(!essenceEntryAllowed(g)||!preparePickaxe(g))return;
  if(!g.player.equipment.item("sword")){g.notify("Equip a weapon before you go.");return;}
  startTrials?.();
 };
 const readyChoices=[choice("Yes, I’m ready",onTeleport),choice("Not yet",()=>{})];
 const locatorReminder=()=>say(["rune-vey-follow-needle","“Still pointing the same way? Good. Take the essence with you and follow the needle. Bring me back one Air Rune.”"],more,"Return for essence");
 if(id===TABLET){
  return scripted("Wind-carved tablet","tablet",stage===S.NEW?{choices:[
   choice("Start The Missing Rune",()=>{
    setStage(g,S.TABLET);
    if(typeof document!=="undefined")openQuestConversation(g,scripted(title,"begin"),{id:"essence-quest-dialog"});
   }),
   choice("Leave",()=>{})
  ]}:{});
 }
 if(id===LIBRARIAN){
  if(stage===S.LIBRARY||stage===S.BOOK&&!count(g,RUNE_BOOK)){
   const give=()=>{
    if(!inv.add(RUNE_BOOK,1)){g.notify("Make room in your pack for the book.");return;}
    setStage(g,S.BOOK);
   };
   if(stage===S.BOOK)return tell("Librarian Elowen",["rune-elowen-replacement","“Here’s another copy. Straight to Vey this time, all right?”"],give,"Take the book");
   return scripted("Librarian Elowen","library",{onContinue:give});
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
  if(stage===S.TABLET&&!readyToShowSpindle(g))return scripted("Old teleport focus","examine",{choices:[
   choice("Take the broken piece",()=>{if(!inv.add(BROKEN_SPINDLE,1)){g.notify("Make room in your pack for the broken piece.");return;}setStage(g,S.TABLET,{brokenSpindleFound:true});}),
   choice("Leave it",()=>{})
  ]});
  if(stage===S.FOCUS&&count(g,FOCUS_SPINDLE))return scripted("Old teleport focus","fit",{choices:[
   choice("Fit the spindle",()=>openFocus(g)),choice("Not yet",()=>{})
  ]});
  if(stage===S.SCROLL&&(!count(g,SPELL_SCROLL)||!count(g,BROKEN_LOCATOR)))return scripted("Old teleport focus","reveal",{choices:[
   choice("Take them",()=>{
    const missing=focusRewards.filter(r=>!count(g,r.id));
    if(!inv.exchange([],missing)){g.notify("Make room for the scroll and the device.");return;}
    setStage(g,S.SCROLL,{focusLootPending:false});
   }),
   choice("Leave them",()=>{})
  ]});
  return read("Old teleport focus",stage>=S.SCROLL?["rune-focus-awake","Faint light traces the channels. The recess where the scroll was hidden is still open."]:["rune-focus-socket","Four channels meet at a shallow socket."]);
 }
 if(id!==SORCERER)return null;
 switch(stage){
 case S.NEW:return say("“Hello. What brings you by?”");
 case S.TABLET:
  if(!readyToShowSpindle(g))return {heading:SORCERER_NAME,silent:true,body:"Take the broken piece from the focus in the east chamber of Broken Gale Ruins before talking to Vey."};
  return scripted(SORCERER_NAME,"find",{onContinue:()=>setStage(g,S.LIBRARY,{brokenSpindleFound:true})});
 case S.LIBRARY:return say("“Did you check the library? Show Elowen the broken piece. She might recognize it.”");
 case S.BOOK:
  if(!count(g,RUNE_BOOK))return say(["rune-vey-no-book","“Let me see the book when Elowen’s found it.”"]);
  return scripted(SORCERER_NAME,"book",{onContinue:()=>{
   if(!inv.exchange([one(RUNE_BOOK),...(count(g,BROKEN_SPINDLE)?[one(BROKEN_SPINDLE)]:[])],[]))return;
   setStage(g,S.LOG);
  }});
 case S.LOG:
 case S.FLETCH:
 case S.FOCUS:{
  if(count(g,FOCUS_SPINDLE))return say(["rune-vey-spindle-east","“Try that in the bowl in the east chamber of the Broken Gale Ruins. It should sit flush. If it doesn’t, don’t force it.”"]);
  if(count(g,ENCHANTED_LOG))return say(["rune-vey-fletch","“The grain will tell you which way to cut. Open Crafting, then Fletching, and make the Focus spindle.”"]);
  const type=Object.keys(g.world.items).find(k=>isStaffLog(k)&&count(g,k)>0&&k==="wood")??Object.keys(g.world.items).find(k=>isStaffLog(k)&&count(g,k)>0);
  if(!type)return say(["rune-vey-no-log","“Any log will do. No sense wasting a good piece of hardwood if you’ve got plain wood.”"]);
  return scripted(SORCERER_NAME,"wood",{onContinue:()=>{
   if(!inv.exchange([one(type)],[one(ENCHANTED_LOG)])){g.notify("Bring one log.");return;}
   setStage(g,S.FLETCH);g.notify("Fletch the Focus spindle in Crafting → Fletching.");
  }});
 }
 case S.SCROLL:{
  if(!count(g,SPELL_SCROLL)||!count(g,BROKEN_LOCATOR))return say(["rune-vey-missing","“Bring me both things you found. If you left one behind, check the focus again.”"]);
  const prepare=()=>{if(essenceQuestStage(g)!==S.SCROLL||!inv.exchange(focusRewards,[]))return false;setStage(g,S.READY,{focusLootPending:false});return true;};
  return scripted(SORCERER_NAME,"scroll",{choices:[
   choice("Yes, I’m ready",()=>{if(prepare())onTeleport();}),
   choice("Not yet",prepare)
  ]});
 }
 case S.READY:return scripted(SORCERER_NAME,"ready",{choices:readyChoices});
 case S.REPORT:{
  const have=count(g,air.locator),stored=!have&&banked(g,air.locator);
  const crafted=g.featureState?.essenceQuest?.airCrafted===true,hasEssence=count(g,ESSENCE_ITEM)||banked(g,ESSENCE_ITEM);
  const handover=()=>{
   if(!have&&!stored&&!inv.add(air.locator,1)){g.notify("Free one backpack slot for the locator.");return;}
   if(!stored)g.player.arcaneLocator="air";
   setStage(g,crafted?S.RUNE:S.LOCATOR);
  };
  if(!have&&!stored&&inv.canExchange&&!inv.canExchange([], [one(air.locator)]))return say(["rune-vey-pack","“I’ve mended the locator. Free one backpack slot and I’ll hand it over.”"]);
  if(crafted||stored||!hasEssence)return say(crafted?"“You’ve already made an Air Rune? Bring me one. I’d like to see it.”":stored?"“Withdraw your locator from the bank. Take some essence and see where it leads.”":"“I fixed the locator, but you’ll still need essence. I can send you back if the first trip was empty.”",handover,"Continue");
  return scripted(SORCERER_NAME,"essence",{onContinue:handover});
 }
 case S.LOCATOR:
 case S.RUNE:{
  let replaced=false;
  if(!count(g,air.locator)&&!banked(g,air.locator)&&(replaced=inv.add(air.locator,1))){
   g.player.arcaneLocator="air";void g.saves?.save?.();
  }
  if(stage===S.RUNE&&count(g,air.rune)){
   return scripted(SORCERER_NAME,"finish",{complete:true,onContinue:()=>{
   if(!inv.exchange([one(air.rune)],[]))return;
   if(!g.player.completedQuests?.includes(ESSENCE_QUEST))(g.player.completedQuests??=[]).push(ESSENCE_QUEST);
   setStage(g,S.DONE);
   }});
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
 if(id===TABLET&&stage===S.NEW)return {heading:"Wind-carved tablet",button:"Start The Missing Rune"};
 if(id===FOCUS&&stage===S.FOCUS&&count(g,FOCUS_SPINDLE))return {heading:"Old teleport focus",button:"Fit the spindle"};
 return null;
}
export function openEssenceQuest(g,id,options){
 if(!isEssenceQuestObject(id)||document.querySelector("dialog[open]"))return false;
 document.getElementById("essence-quest-dialog")?.remove();
 const info=essenceQuestAction(g,id,options);
 if(!info)return false;
 g.clearKeys();g.mobile?.setMenu(false);g.desktopMouse?.release();
 const onFinish=info.complete?()=>essenceQuestStage(g)===S.DONE&&showQuestCelebration(g,{name:title,description:"Vey accepted the Air Rune. The locator is yours to keep.",rewards:[{icon:"✦",label:"Arcane Crafting"},{icon:"🧭",label:"Air Altar Locator"},{icon:"◈",label:"Rune Essence Dungeon"},{icon:"★",label:"2 Quest Points"}]}):null;
 return openQuestConversation(g,info,{id:"essence-quest-dialog",onFinish});
}
