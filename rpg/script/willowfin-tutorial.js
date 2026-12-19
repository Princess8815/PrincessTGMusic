import {showQuestCelebration} from "./quest-celebration.js?v=one-point-1";
import {mountWillowfinVoiceGuide} from "./willowfin-voice-guide.js?v=willowfin-voice-guide-1";
import {openingSkipHold} from "./opening-skip-hold.js";
import {paintCharacterHeads} from "./character-preview-3d.js?v=model-head-2";
import {equippedVisuals} from "./world-art-3d.js";
import {DEFAULT_KEYS,keyLabel} from "./controls.js";
import {moveThroughPortal} from "./house.js";
import {canOccupy} from "./world.js";
import {faceNpcMotion,walkScriptedNpc} from "./npcs.js";
import {WILLOWFIN_CORALIE_STAGES,insideWillowfinVillage,coralieVillageHome,coralieTileClear,coralieRiverSpots,coralieVillageRoute,puddletonVillageSpot} from "./coralie-village-route.js?v=puddleton-village";
import {WILLOWFIN_ONBOARDING_DIALOGUE as DIALOGUE} from "./willowfin-onboarding-dialogue.js?v=christmas-party";
import {introductionLines} from "./willowfin-introductions.js";
import {MAGIC_INTRO,MAGIC_PRACTICE,MAGIC_RETURN,TUTORIAL_DONE,TUTORIAL_MAGIC_STAGES,TUTORIAL_AIR_WAND,NOVICE_WIZARD_GEAR,TUTORIAL_RUNES,awardTutorialCoins,COIN_TASKS,isIntroduction,CHECKPOINT, FARM_STAGES, OBJECTIVES as REVAMP, BRONZE_GEAR, RANGED_GEAR, restoreOnboarding, registerIntroduction, creditTutorialArrows, selectTutorialFish, safeTutorialReward, deliverInventoryReward, rewardOverflowHint} from "./willowfin-onboarding.js?v=coralie-catch-scene-reward-safety-1";

export const TUTORIAL_ID="willowfin_first_roots";
const STARTER_SEEDS=4,STARTER_CROP="cabbage",STARTER_SEED=STARTER_CROP+"_seed";
const OBJECTIVES={intro:"Settle into your farmhouse in Willowfin.",marina:"Step outside your farmhouse to meet Coralie.",till:"Use your hoe on grass tiles at the farm.",plant:"Select the Seed Bag and plant four seeds.",water:"Water all four planted plots.",...REVAMP};
const TALK={
 villageIntro:["Coralie","village","introductions"],villageDone:["Coralie","villageDone","smithIntro"],smithIntro:["Blacksmith","smithIntro","mine"],
 oreReturn:["Blacksmith","smelt","smelt"],barReturn:["Blacksmith","smith","smith"],daggerReturn:["Blacksmith","equip","equip"],slimeIntro:["Blacksmith","slime","slime"],
 bronzeReward:["Blacksmith","bronzeReward","oldFin","bronze"],oldFinDone:["Coralie","oldFinDone","fish"],fishIntro:["Coralie","fish","fish"],
 fishDone:["Coralie","fishDone","logs"],logsIntro:["Puddleton","logs","logs"],tinderbox:["Puddleton","tinderbox","fire","tinder"],
 cookIntro:["Puddleton","cook","cook"],cookDone:["Puddleton","cookDone","rangeLog"],ranged:["Puddleton","ranged","rangeLog"],shaftsIntro:["Puddleton","shafts","shafts","knife"],
 arrowsIntro:["Puddleton","arrows","arrows","arrows"],rangedEquipment:["Puddleton","rangedEquipment","rangedEquip","ranged"],
 arcadeIntro:["Puddleton","arcadeIntro","arcade"],arcadeDone:["Puddleton","arcadeDone",CHECKPOINT]
};
// Keep the dialogue open across story beats that lead straight into the next task.
const CONTINUOUS_TALK={oldFinDone:"fish",fishDone:"logs",cookDone:"ranged"};
const EARLY_NEXT={introductions:"villageDone",mine:"oreReturn",smelt:"barReturn",smith:"daggerReturn",equip:"slimeIntro",slime:"bronzeReward",oldFin:"oldFinDone",fish:"fishDone",logs:"tinderbox",fire:"cookIntro",cook:"cookDone",rangeLog:"shaftsIntro",shafts:"arrowsIntro",arrows:"rangedEquipment",rangedEquip:"arcadeIntro",arcade:"arcadeDone"};
function nextFarmLesson(s){
 if(!s||!["plant","water"].includes(s.stage))return null;
 if(!s.farmTaughtPlant)return "seed_bag";
 if(s.stage==="water"&&s.planted.length>=STARTER_SEEDS&&!s.farmTaughtWater)return "watering_can";
 return null;
}
const BLUE_AFTER=new Set(["logsIntro","logs","tinderbox","fire","cookIntro","cook","cookDone","ranged","rangeLog","shaftsIntro","shafts","arrowsIntro","arrows","rangedEquipment","rangedEquip","arcadeIntro","arcade","arcadeDone",CHECKPOINT]);
export {TALK as WILLOWFIN_TALK};
const VEY_LESSON_ID="tutorial-vey",VEY_NAME="Sorcerer Vey";
const PEOPLE={
 [VEY_NAME]:{role:"Willowfin magic mentor",skin:"#c7b5f0",belly:"#e7dcfc",gills:"#6e51a4",eyeColor:"#554079",head:"None"},
 Coralie:{role:"Willowfin grower and Puddleton’s sister",bodyModel:"coralie",skin:"#ff947d",belly:"#ffe0c4",gills:"#ec6153",eyeColor:"#812a43",head:"None",neck:"None",gillStyle:"Feathery",pattern:"Freckles",eyes:"Sparkle",blush:true},
 Puddleton:{role:"Willowfin trail scout and Coralie’s sister",bodyModel:"puddleton",skin:"#52c6f7",belly:"#e7faff",gills:"#ffdb46",eyeColor:"#174e8d",head:"None",neck:"None",gillStyle:"Long",pattern:"Spots",eyes:"Round",tail:"Fan",blush:true}
};
export const restoreTutorial=restoreOnboarding;
// Never let the opening run behind another tab or another app.
export function openingMediaInForeground(doc){return !doc.hidden&&doc.hasFocus();}
export function guardOpeningMedia(img,doc,win,dialog){
 const pause=()=>{if(!img.paused)img.pause();};
 const check=()=>{if(!openingMediaInForeground(doc))pause();};
 const dispose=()=>{
  doc.removeEventListener("visibilitychange",check);win.removeEventListener("blur",pause);win.removeEventListener("pagehide",pause);
  img.removeEventListener("play",check);img.removeEventListener("playing",check);pause();
 };
 doc.addEventListener("visibilitychange",check);win.addEventListener("blur",pause);win.addEventListener("pagehide",pause);
 img.addEventListener("play",check);img.addEventListener("playing",check);
 dialog.addEventListener("close",dispose,{once:true});
}
export function openingStep(state,hasName){
 if(state?.stage!=="intro")return hasName?null:"character";
 if(!state.openingSeen)return "intro";
 return !hasName||state.reviewCreator?"character":"controls";
}
export function moveToTutorialHouse(world,player,state,canStand=canOccupy){
 if(!state||state.houseSpawned)return false;
 const home=world.interiors?.house;
 if(!home?.spawn)return false;
 const t=home.tileSize,radius=player.radius??11,candidates=[];
 for(let y=0;y<home.height;y++)for(let x=0;x<home.width;x++){
  if(home.tiles?.[y]?.[x]==="."&&!(home.portals??[]).some(p=>p.x===x&&p.y===y))candidates.push({x,y});
 }
 const distance=({x,y})=>Math.abs(x-home.spawn.x)+Math.abs(y-home.spawn.y);
 candidates.sort((a,b)=>distance(a)-distance(b));
 const arrival=candidates.find(({x,y})=>canStand(home,(x+.5)*t,(y+.5)*t,radius));
 if(!arrival)return false;
 moveThroughPortal(world,player,{target:"house",arrival});
 if(player.mapId!=="house")return false;
 player.facing="down";player.elevation=0;state.houseSpawned=true;return true;
}
export function tutorialJournal(g){
 const s=restoreTutorial(g.featureState?.[TUTORIAL_ID]),stage=s.stage;
 let objective=stage==="marina"&&s.coralieBriefed?"Talk to Coralie to start your first farming lesson.":OBJECTIVES[stage];
 if(stage==="introductions")objective+=" ("+s.met.length+"/5)";
 if(nextFarmLesson(s))objective=s.watered.length>=4?"Planting and watering complete. Talk to Coralie.":"Talk to Coralie for your next farming lesson.";
 else if(stage==="plant")objective+=" ("+Math.min(STARTER_SEEDS,s.planted.length)+"/4)";
 else if(stage==="water")objective+=" ("+s.watered.length+"/4)";
 if(stage==="arrows")objective+=" ("+s.craftedArrows+"/100)";
 if(stage===MAGIC_PRACTICE){
  if(g.dungeonRewards?.[TUTORIAL_AIR_WAND]>0)objective="Make room and collect your Air Wand from the Home Reward Chest at your farm. "+objective;
  else if(g.bank?.stacks?.[TUTORIAL_AIR_WAND]>0&&!g.inventory?.count?.(TUTORIAL_AIR_WAND)&&g.player?.equipment?.get?.("sword")?.id!==TUTORIAL_AIR_WAND)objective="Collect your Air Wand from the bank. "+objective;
 }
 if(stage==="mine")objective+=" ("+s.mined.length+"/2 ores mined)";
 return {id:TUTORIAL_ID,name:"First Roots in Willowfin",status:stage===TUTORIAL_DONE?"completed":stage==="intro"?"unstarted":stage===CHECKPOINT?"checkpoint":"started",questPoints:1,
  startNpc:TUTORIAL_MAGIC_STAGES.includes(stage)?VEY_LESSON_ID:FARM_STAGES.includes(stage)||["villageIntro","villageDone","oldFinDone","fishIntro","fishDone"].includes(stage)?"tutorial-marina":BLUE_AFTER.has(stage)?"tutorial-aqualily":null,
  start:"Your farm at Willowfin.",notes:[objective]};
}
import {WILLOWFIN_CUES} from "./willowfin-opening-cues.mjs?v=willowfin-family-1";
const OPENING_SPEAKERS={Li:"Lily",El:"Elara",Pl:"You",Co:"Corvin",Ma:"Marlow"};
const OPENING_SOUNDS=[
 {start:0,end:1.25,text:"[Rain drips into a wooden bucket.]"},
 {start:10.81,end:11.98,text:"[Three knocks at the door.]"}
];
const OPENING_FALLBACK=[
 "One rainy night, a letter offers you a house, land, and a place in Willowfin.",
 "There’s only room for one resident. You can’t give the offer to your family, but they ask you to take it.",
 "The next morning, you promise Lily you’ll grow strawberries for her. Then the carriage takes you to Willowfin."
];
export function openingCaptionAt(time){
 const line=WILLOWFIN_CUES.findLast(c=>c.start<=time&&time<c.end);
 if(line)return OPENING_SPEAKERS[line.c]+": "+line.text;
 return OPENING_SOUNDS.find(c=>c.start<=time&&time<c.end)?.text??"";
}
const OPENING_VIDEO="willowfin-arrival.mp4";
const CONTROL_DEVICES={keyboard:"Keyboard",xbox:"Xbox",playstation:"PlayStation",touch:"Touch"};
const CONTROL_ACTIONS=["Move","Look around","Switch camera","Jump","Interact"];
export function movementHelpRows(device,keys=DEFAULT_KEYS){
 const bindings=device==="xbox"?["Left stick","Right stick","Press right stick","A","RT"]:
  device==="playstation"?["Left stick","Right stick","R3","Cross","R2"]:
  device==="touch"?["Move stick","Look stick","Camera button","Jump button","Interact button"]:
  [["up","left","down","right"].map(a=>keyLabel(keys[a])).join(" / "),"Mouse (Enter to capture)",Object.values(keys).includes("v")?"Camera button":"V",keyLabel(keys.jump),keyLabel(keys.interact)];
 return CONTROL_ACTIONS.map((name,i)=>({name,input:bindings[i],note:name==="Interact"?"Use objects and open doors.":""}));
}
function lessonControls(game={}){
 const kind=game.mobile?.inputKind??(game.mobile?.touch?"touch":"keyboard"),keys=game.controls?.keys??DEFAULT_KEYS;
 const tool=kind==="xbox"?"Press Y":kind==="playstation"?"Press Triangle":kind==="touch"?"Tap the tool slot":"Press "+keyLabel(keys.tool??DEFAULT_KEYS.tool);
 const act=kind==="xbox"?"press RT":kind==="playstation"?"press R2":kind==="touch"?"tap Interact":"press "+keyLabel(keys.interact??DEFAULT_KEYS.interact);
 return {tool,act};
}
const plantingToolName=game=>game.player?.equipment?.item?.("seed_bag")?.name??"Rusty Sack";
export function marinaToolHint(game={},type="hoe"){
 const {tool,act}=lessonControls(game),water=type==="watering_can";
 if(type==="seed_bag")return tool+" to select your "+plantingToolName(game)+". Face tilled soil and "+act+" to choose a seed. Then "+act+" to plant it on highlighted soil. Plant four seeds in soil you hoed since we met, then come talk to me.";
 return tool+" to switch tools until you see the "+(water?"watering can. Face your seedlings and "+act+" to water them. Water all four, then come back to me.":"hoe. Face a grass tile and "+act+" to till it.");
}
export function marinaTalkHint(game={},goMeet=false){
 const {act}=lessonControls(game);
 return goMeet?"Walk up to five different axolotls and "+act+" to talk to each one.":"To talk to someone, walk right up to them and "+act+". After you finish planting and watering, go meet the villagers.";
}
function inventoryInput(game={}){
 const kind=game.mobile?.inputKind??(game.mobile?.touch?"touch":"keyboard");
 return kind==="xbox"?"B":kind==="playstation"?"Circle":kind==="touch"?"Menu → Inventory":keyLabel(game.controls?.keys?.inventory??DEFAULT_KEYS.inventory);
}
export function fletchingMenuHint(game={},recipe="Arrow Shaft"){
 const kind=game.mobile?.inputKind??(game.mobile?.touch?"touch":"keyboard");
 const open=kind==="touch"?"Tap Menu, then Crafting.":"Press "+(kind==="xbox"?"X":kind==="playstation"?"Square":keyLabel(game.controls?.keys?.craft??DEFAULT_KEYS.craft))+" to open Crafting.";
 return open+" Choose the Fletching tab, then select "+recipe+" and choose how many batches to make.";
}
export function daggerEquipHint(game={}){
 const input=inventoryInput(game);
 const open=input==="Menu → Inventory"?"Tap Menu, then tap Inventory.":"Press "+input+" to open Inventory.";
 return open+" Select the Bronze Dagger, then choose Equip Bronze Dagger. After closing Inventory, select it as your active tool.";
}
export function fishingEquipHint(game={}){
 const input=inventoryInput(game),{tool,act}=lessonControls(game);
 const open=(game.mobile?.inputKind??(game.mobile?.touch?"touch":"keyboard"))==="touch"?"tap Menu, then tap Inventory.":"press "+input+" to open Inventory.";
 return "You’ll need a Fishing Rod for this lesson. If the rod isn’t already equipped, "+open+" Choose the Fishing Rod and equip it. "+tool+" to select it as your active tool, then face the water and "+act+" to fish.";
}
export class WillowfinTutorial{
 get questId(){return TUTORIAL_ID;}
 constructor(g){
  this.game=g;this.dialog=document.createElement("dialog");this.dialog.className="game-dialog willow-tutorial";this.dialog.id="willow-tutorial";
  this.dialog.setAttribute("aria-labelledby","willow-tutorial-title");g.screen.append(this.dialog);
  this.dialog.addEventListener("cancel",e=>{e.preventDefault();this.advance?.();});
  this.dialog.addEventListener("close",()=>{
   if(this.dialog.open)return;
   this.dialog.querySelector("video")?.pause();g.audio?.setNarrationActive?.(false);g.clearKeys();
   if(g.active&&!document.querySelector("dialog[open]"))g.canvas.focus({preventScroll:true});
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&this.dialog.open)this.dialog.querySelector("video")?.pause();});
  this.pending=null;this.demo=null;this.greeted=false;this.npcs=[];
  this.hint=document.createElement("aside");this.hint.className="willow-lesson";this.hint.hidden=true;this.hint.setAttribute("aria-live","polite");g.screen.append(this.hint);
 }
 setup(){
  const g=this.game,raw=g.featureState[TUTORIAL_ID],s=g.featureState[TUTORIAL_ID]=restoreTutorial(raw);
  if(s.stage===CHECKPOINT&&g.world.items[TUTORIAL_AIR_WAND])s.stage=MAGIC_INTRO;
  this.pending=null;this.demo=null;this.banterShown=false;this.greeted=false;this.lastMelee=undefined;this.npcs=[];this.needsSave=Boolean(raw&&raw.farmActionCredit!==true&&s.stage==="till");this.replayState=null;this.saveRetryAt=0;this.coralieRiverHome=null;this.coralieRoute=null;this.coralieRouteRetry=0;
  g.needsBasicGuide=false;
  const w=g.world,t=w.tileSize;
  const home=w.houseReturn??w.spawn,base={x:Math.floor(home.x),y:Math.ceil(home.y)+4};
  const candidates=[base,...[1,2,3,4,5,6].flatMap(n=>[[n,0],[-n,0],[0,n],[0,-n]].map(([dx,dy])=>({x:base.x+dx,y:base.y+dy})))];
  const farm=candidates.find(o=>canOccupy(w,(o.x+.5)*t,(o.y+.5)*t,g.player.radius,{terrainSlopes:true}))??home;
  this.arriveAtHouse(s);
  const {x,y}=farm;
  const spots=[[0,-2],[2,-1],[-2,-1],[0,2],[2,1],[-2,1],[3,0],[-3,0],...[1,-1,2,-2,3,-3].flatMap(dx=>[3,-3,4,-4].map(dy=>[dx,dy]))];
  const add=npc=>{w.objects.push(npc);this.npcs.push(npc);};
  const found=spots.find(([dx,dy])=>canOccupy(w,(x+dx+.5)*t,(y+dy+.5)*t,g.player.radius,{terrainSlopes:true})&&
   Math.hypot(dx,dy)>1.6&&!w.farmPlots?.[(x+dx)+","+(y+dy)]&&!w.portals.some(p=>Math.hypot(p.x-x-dx,p.y-y-dy)<1.4));
  if(found||WILLOWFIN_CORALIE_STAGES.has(this.stage)){
   const farmHome={x:x+(found?.[0]??0),y:y+(found?.[1]??0)};
   const coralie={...PEOPLE.Coralie,...farmHome,farmHome,id:"tutorial-marina",name:"Coralie",type:"npc",npcMotion:"scripted",facing:"down"};
   add(coralie);
   this.ensureCoralieVillage(coralie);
  }
  const puddleton={...PEOPLE.Puddleton,id:"tutorial-aqualily",name:"Puddleton",type:"npc",npcMotion:"scripted",facing:"down"};
  const riverSpots=coralieRiverSpots(w,puddleton,canOccupy),coralieHome=this.coralieRiverHome??riverSpots[0];
  const villageHome=puddletonVillageSpot(w,puddleton,coralieHome,canOccupy,coralieHome)
   ??riverSpots.find(o=>!coralieHome||Math.hypot(o.x-coralieHome.x,o.y-coralieHome.y)>1);
  if(villageHome)add(Object.assign(puddleton,villageHome,{home:villageHome,homeX:villageHome.x,homeY:villageHome.y}));
  this.syncPeople();
 }
 get stage(){return this.game.featureState?.[TUTORIAL_ID]?.stage;}
 get replaying(){return Boolean(this.replayState);}
 arriveAtHouse(s){
  const g=this.game;if(!moveToTutorialHouse(g.world,g.player,s))return false;
  g.combat.stop();g.renderer.yaw=0;g.renderer.pitch=0;this.needsSave=true;return true;
 }
 openStartup(){
  const g=this.game,s=this.replayState??g.featureState?.[TUTORIAL_ID];
  if(!g.active||!s||!g.player||!g.loading.hidden||g.developer?.active||g.saves?.blocked||document.querySelector("dialog[open]"))return false;
  const step=openingStep(s,Boolean(g.player.character.name));
  if(step==="character")return g.wardrobe.open(true,{reviewFilled:s.reviewCreator,reviewOnly:this.replaying});
  if(step==="intro"){this.video();return true;}
  if(step==="controls"){this.controlsScreen();return true;}
  return false;
 }
 creatorSaved(){
  const s=this.game.featureState?.[TUTORIAL_ID];
  if(s?.reviewCreator){s.reviewCreator=false;this.needsSave=true;}
 }
 finishReplayReview(){
  if(!this.replayState?.reviewCreator)return false;
  this.replayState.reviewCreator=false;return true;
 }
 replayOpening(){
  const g=this.game,saves=g.saves,uid=saves?.uid;
  if(!g.adminTest?.allowed||!g.active||!uid||saves.auth?.currentUser?.uid!==uid||saves.blocked||!g.player?.character?.name||
     this.replaying||!g.loading.hidden||g.developer?.active||document.querySelector("dialog[open]"))return false;
  const replay=restoreTutorial({stage:"intro",reviewCreator:true});
  if(!moveToTutorialHouse(g.world,g.player,replay))return false;
  g.combat.stop();g.renderer.yaw=0;g.renderer.pitch=0;
  this.replayState=replay;this.hint.hidden=true;g.expedition.update(g);
  return this.openStartup();
 }
 async restartOpening(){
  const g=this.game,s=g.saves,p=g.player,features=g.featureState;
  if(!g.adminTest?.allowed||!g.active||!p?.character?.name||!features||!s?.uid||s.auth?.currentUser?.uid!==s.uid||
     s.blocked||s.resetting||s.bankPending||s.deathPending||s.pending||this.replaying||this.demo||g.developer?.active||!g.loading.hidden)return false;
  const previous=features[TUTORIAL_ID],next=restoreTutorial({stage:"intro",claims:previous?.claims?.filter(id=>id!=="seeds"),recovery:previous?.recovery,coinClaims:previous?.coinClaims,magicKit:previous?.magicKit,magicPrize:previous?.magicPrize});
  const spot=Object.fromEntries(["mapId","x","y","facing","elevation","moving","recoveryRoute","recoveryAnchor","needsRecovery","jumpHeight"].map(k=>[k,p[k]]));
  if(!moveToTutorialHouse(g.world,p,next))return false;
  features[TUTORIAL_ID]=next;
  let saved=false;try{saved=await s.save();}catch{}
  if(!saved){
   if(g.player===p&&g.featureState===features&&features[TUTORIAL_ID]===next){features[TUTORIAL_ID]=previous;Object.assign(p,spot);}
   return false;
  }
  this.pending=null;this.demo=null;this.advance=null;this.greeted=false;this.banterShown=false;this.lastMelee=undefined;this.needsSave=false;
  this.hint.hidden=true;
  this.coralieRiverHome=null;this.coralieRoute=null;this.coralieRouteRetry=0;
  for(const n of this.npcs){const home=n.farmHome??n.home;if(home){Object.assign(n,home);n.home=home;n.homeX=home.x;n.homeY=home.y;}n.walkingIn=false;n.npcMoving=false;}
  this.syncPeople();g.combat.stop();g.renderer.yaw=0;g.renderer.pitch=0;
  g.renderQuest();g.expedition.update(g);
  return true;
 }
 get state(){return this.game.featureState?.[TUTORIAL_ID];}
 joinFishingConversation(){
  const g=this.game,w=g.world,p=g.player,n=this.npcs.find(a=>a.id==="tutorial-aqualily");
  if(!n||g.scene!==w||!p||!w.tileSize)return;
  const t=w.tileSize,anchor={x:p.x/t-.5,y:p.y/t-.5},coralie=this.npcs.find(a=>a.id==="tutorial-marina");
  const spot=puddletonVillageSpot(w,n,anchor,canOccupy,coralie);
  if(spot)Object.assign(n,spot);
  n.collected=false;n.npcMoving=false;
  if(spot)faceNpcMotion(n,anchor.x-n.x,anchor.y-n.y,true);
 }
 ensureCoralieVillage(n){
  if(!WILLOWFIN_CORALIE_STAGES.has(this.stage))return true;
  const w=this.game.world;
  // Placement runs on stage changes and reload, not on every render frame.
  if(!w?.tileSize||!w.regions)return true;
  if(this.coralieRiverHome&&insideWillowfinVillage(w,n.x,n.y))return true;
  const home=this.coralieRiverHome??coralieVillageHome(w,n,canOccupy);
  if(!home)return false; // Never send her back to the farm as a fallback.
  this.coralieRiverHome=home;this.coralieRoute=null;this.coralieRouteKey=null;
  Object.assign(n,{...home,homeX:home.x,homeY:home.y,npcMoving:false});
  return true;
 }
 syncPeople(){
  for(const n of this.npcs){
   if(n.id==="tutorial-marina"){n.collected=this.stage==="intro"||!this.ensureCoralieVillage(n);continue;}
   const blue=n.name==="Puddleton",visible=blue?BLUE_AFTER.has(this.stage):this.stage!=="intro";
   n.collected=n.id===VEY_LESSON_ID?!TUTORIAL_MAGIC_STAGES.includes(this.stage):!visible;
  }
  if(TUTORIAL_MAGIC_STAGES.includes(this.stage))this.placeVey();
 }
 placeVey(){
  const w=this.game.world,n=this.npcs.find(o=>o.id==="tutorial-aqualily");
  if(!w?.objects||!n||this.npcs.some(o=>o.id===VEY_LESSON_ID))return;
  const t=w.tileSize,spot=[[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2]].map(([dx,dy])=>({x:Math.round(n.x)+dx,y:Math.round(n.y)+dy})).find(({x,y})=>Math.hypot(x-n.x,y-n.y)>=.85&&canOccupy(w,(x+.5)*t,(y+.5)*t,.2*t,{terrainSlopes:true}));
  if(!spot)return;
  const actor={...PEOPLE[VEY_NAME],...spot,id:VEY_LESSON_ID,name:VEY_NAME,type:"npc",npcMotion:"scripted",facing:"down"};
  this.npcs.push(actor);w.objects.push(actor);w.assetRevision=(w.assetRevision??0)+1;
 }
 magicLesson(){
  const g=this.game,s=this.state,stage=this.stage;
  const stillHere=()=>this.state===s&&this.stage===stage;
  if(stage===MAGIC_INTRO)return this.show([
   [VEY_NAME,"Hey, newcomer. Those two combat styles may be cool, but magic is where it’s at."],
   [VEY_NAME,"Take this Air Wand and a full set of novice wizard’s robes. The wand supplies Air Runes for free while it’s equipped."],
   [VEY_NAME,game=>{const k=game.mobile?.inputKind;const menu=k==="xbox"||k==="playstation"?"D-pad Left → Quick Menu → Spellbook":"Menu → Combat → Spellbook";return "Equip the wand and robes from Inventory. Open "+menu+", select Air Dust, then assign it to Bar 1 with LT or the Assign button.";}],
   [VEY_NAME,"You can switch between three bars with D-pad Up and Down. RT sets the auto spell your attacks cast, but for this lesson just put Air Dust on your bar."],
   [VEY_NAME,game=>this.magicPracticeHint(game)]
  ],()=>{
   if(!stillHere())return;
   if(!s.magicKit){
    const deliveries=[TUTORIAL_AIR_WAND,...NOVICE_WIZARD_GEAR.map(row=>row[0])].map(id=>deliverInventoryReward(g,id,1));
    s.magicKit=true;g.notify("Vey gave you the Air Wand and novice robes."+rewardOverflowHint(deliveries));
   }
   this.setStage(MAGIC_PRACTICE);
  });
  if(stage===MAGIC_PRACTICE){
   if(!this.owns(TUTORIAL_AIR_WAND)&&!s.recovery.includes("air_wand")){
    return this.show([[VEY_NAME,"Lost your wand? Here’s a spare. Check your bank or reward chest if your pack’s full."]],()=>{
     if(!stillHere()||this.owns(TUTORIAL_AIR_WAND)||s.recovery.includes("air_wand"))return;
     safeTutorialReward(g,TUTORIAL_AIR_WAND,1);s.recovery.push("air_wand");this.dirty();
    });
   }
   return this.show([[VEY_NAME,game=>this.magicPracticeHint(game)]]);
  }
  if(stage!==MAGIC_RETURN)return false;
  return this.show([
   [VEY_NAME,"Congratulations! I think you’ll do really well here. Take a hundred each of Air, Fire, Earth, Water, and Mind Runes. You’ll need them for better spells."],
   ["You","Where do the runes come from?"],
   [VEY_NAME,"I’m not really sure. Maybe you’ll be the one to figure it out."]
  ],()=>{
   if(!stillHere())return;
   const deliveries=s.magicPrize?[]:TUTORIAL_RUNES.map(id=>deliverInventoryReward(g,id,100));
   s.magicPrize=true;
   this.setStage(TUTORIAL_DONE);
   showQuestCelebration(g,{
    name:"First Roots in Willowfin",
    description:"You finished Vey’s magic lesson and your Willowfin training."+rewardOverflowHint(deliveries),
    rewards:deliveries.length?TUTORIAL_RUNES.map(id=>({item:id,label:(g.world.items[id]?.name??id)+" ×100"})):[],
   });
  });
 }
 magicPracticeHint(game){
  const kind=game.mobile?.inputKind??"keyboard";
  const act=kind==="xbox"?"press LT":kind==="playstation"?"press L2":kind==="touch"?"tap Use":"press "+keyLabel(game.controls?.keys?.use??DEFAULT_KEYS.use);
  const draw=kind==="xbox"||kind==="playstation"?"press L3":kind==="touch"?"tap the weapon button":"press "+keyLabel(game.controls?.keys?.sheath??DEFAULT_KEYS.sheath);
  return "Draw your wand ("+draw+"), select the slot with Air Dust, then "+act+" to cast Air Dust. Right here is fine. You don’t need a target. Tell me how it went.";
 }
 canPracticeMagic(spell,weapon){
  return this.stage===MAGIC_PRACTICE&&!this.replaying&&spell?.id==="air_dust"&&weapon?.freeRune==="rune_air";
 }
 finishMagicPractice(){
  if(this.stage!==MAGIC_PRACTICE||this.replaying)return false;
  awardTutorialCoins(this.game,this.state,MAGIC_PRACTICE);this.setStage(MAGIC_RETURN);return true;
 }
 dirty(){this.needsSave=true;this.game.renderQuest();}
 setStage(stage){
  const s=this.state;if(!s||s.stage===stage)return;
  if(!this.replaying&&COIN_TASKS[s.stage]?.includes(stage))awardTutorialCoins(this.game,s,s.stage);
  s.stage=stage;s.felled=false;this.syncPeople();this.dirty();
 }
 event(id){
  const s=this.state;if(!s||this.replaying)return;
  if(["till","plant","water"].includes(s.stage)&&["till","plant","water"].includes(id))this.checkFarm();
  if(id==="firemaking")this.recordEarly("fire");
 }
 starterPlantAllowance(cropId){
  return this.tracksFarmActions()&&["marina","plant"].includes(this.stage)&&cropId===STARTER_CROP?Math.max(0,STARTER_SEEDS-this.state.planted.length):0;
 }
 protectsStarterCrop(cropId,plotKey){
  return this.tracksFarmActions()&&cropId===STARTER_CROP&&this.state.planted.includes(plotKey);
 }
 tracksFarmActions(){
  const s=this.state;return !this.replaying&&Boolean(s&&((s.stage==="marina"&&s.coralieBriefed)||["till","plant","water"].includes(s.stage)));
 }
 needsTutorialPlanting(){
  return this.tracksFarmActions()&&this.state.planted.length<STARTER_SEEDS;
 }
 tutorialTilled(k){return this.state?.tilled.includes(k)===true;}
 tilledPlots(keys){this.creditFarmAction("tilled",keys);}
 planted(keys){this.creditFarmAction("planted",keys);}
 wateredPlots(keys){this.creditFarmAction("watered",keys);}
 needsManualWater(k){
  return this.tracksFarmActions()&&this.state.watered.length<STARTER_SEEDS&&this.state.planted.includes(k)&&!this.state.watered.includes(k)&&Boolean(this.game.world.farmPlots?.[k]?.crop&&!this.game.world.farmPlots[k].dead);
 }
 creditFarmAction(kind,keys){
  if(!this.tracksFarmActions()||!Array.isArray(keys))return;
  const s=this.state,plots=this.game.world.farmPlots??{},known=new Set(s[kind]),before=known.size;
  for(const k of keys){
   const plot=plots[k];if(!plot||plot.dead||known.has(k))continue;
   if(kind==="tilled"&&plot.crop||kind==="planted"&&(!plot.crop||!s.tilled.includes(k))||kind==="watered"&&!this.needsManualWater(k))continue;
   s[kind].push(k);known.add(k);
  }
  if(known.size>before){this.checkFarm();this.dirty();}
 }
 checkFarm(){
  if(!this.tracksFarmActions())return;
  const s=this.state,plots=this.game.world?.farmPlots??{};
  const watered=new Set(s.watered);
  const planted=s.planted.filter(k=>watered.has(k)||Boolean(plots[k]?.crop&&!plots[k].dead));
  const tilled=s.tilled.filter(k=>watered.has(k)||Boolean(plots[k]));
  if(tilled.length!==s.tilled.length||planted.length!==s.planted.length){s.tilled=tilled;s.planted=planted;this.dirty();}
  if(s.stage==="marina")return;
  if(watered.size>=STARTER_SEEDS&&s.farmTaughtPlant&&s.farmTaughtWater)this.setStage("villageIntro");
  else this.setStage(planted.length>=STARTER_SEEDS?"water":tilled.length||s.farmTaughtPlant?"plant":"till");
 }
 farmInstruction(){
  const s=this.state;
  if(this.replaying)return false;
  const tool=nextFarmLesson(s);if(!tool)return false;
  const planting=tool==="seed_bag",flag=planting?"farmTaughtPlant":"farmTaughtWater";
  // Only credit work already done when this specific lesson begins.
  const done=(planting?s.planted:s.watered).length>=STARTER_SEEDS;
  const lines=[["Coralie",game=>marinaToolHint(game,tool)]];
  if(done)lines.push(["Coralie",planting?"You’ve already planted four. That part’s done!":"All four are watered already. That part’s done too!"]);
  return this.show(lines,()=>{
   if(this.state!==s)return;
   s[flag]=true;this.dirty();this.checkFarm();
  });
 }
 tracksEarlyActions(){const s=this.state;return Boolean(s&&!this.replaying&&s.stage!==CHECKPOINT&&s.stage!==TUTORIAL_DONE&&!TUTORIAL_MAGIC_STAGES.includes(s.stage)&&(s.coralieBriefed||Object.hasOwn(REVAMP,s.stage)));}
 recordEarly(key){const s=this.state;if(!this.tracksEarlyActions()||s.early[key])return;s.early[key]=true;this.dirty();this.checkEarly();}
 meetEarly(npc){
  const s=this.state;
  if(!this.tracksEarlyActions()||!["marina","till","plant","water","villageIntro"].includes(s.stage)||!isIntroduction(npc)||s.met.length>=5||s.met.includes(npc.id))return;
  s.met.push(npc.id);this.dirty();
 }
 daggerSelected(){const g=this.game;return g.player.equipment.get("sword")?.id==="bronze_dagger"&&g.tools.currentId==="bronze_dagger";}
 rangedEquipped(){const e=this.game.player.equipment;
  return e.get("sword")?.id==="wooden_short_bow"&&e.get("ammo")?.id==="bronze_arrow"&&RANGED_GEAR.slice(1).every(id=>Object.values(e.slots).some(v=>v?.id===id));
 }
 bronzeDaggerReady(){return this.state.early.dagger||this.owns("bronze_dagger")>0;}
 bronzeBarReady(){return this.state.early.bar||this.owns("bronze_bar")>0||this.bronzeDaggerReady();}
 oreReady(){const s=this.state,g=this.game;return s.mined.length===2&&(s.mined.every(id=>g.inventory.count(id)>0)||this.bronzeBarReady());}
 hasEarlyWork(stage){
  const s=this.state,e=s.early,g=this.game;
  switch(stage){
   case "introductions":return s.met.length===5;
   case "mine":return this.oreReady();
   case "smelt":return this.bronzeBarReady();
   case "smith":return this.bronzeDaggerReady();
   case "equip":return this.daggerSelected()||e.slime;
   case "slime":return e.slime;
   case "oldFin":return g.fisherQuest?.stage===7;
   case "fish":return Boolean(s.fish&&(e.cooked||this.owns(s.fish)>0));
   case "logs":return e.logs>=1;
   case "fire":return e.fire;
   case "cook":return e.cooked;
   case "rangeLog":return e.logs>=2;
   case "shafts":return e.shafts;
   case "arrows":return s.craftedArrows>=100;
   case "rangedEquip":return this.rangedEquipped()||e.rangedEquipped;
   case "arcade":return e.arcade;
   default:return false;
  }
 }
 checkEarly(){
  if(!this.tracksEarlyActions())return;
  const stage=this.stage,next=EARLY_NEXT[stage];
  if(next&&this.hasEarlyWork(stage))this.setStage(next);
 }
 mined(id){
  const s=this.state;if(!this.tracksEarlyActions()||!["tin_ore","copper_ore"].includes(id)||s.mined.includes(id))return;
  s.mined.push(id);this.dirty();this.checkEarly();
 }
 felled(id){if(this.tracksEarlyActions()&&id==="wood"&&this.state.early.logs<2&&!this.state.felled){this.state.felled=true;this.dirty();}}
 pickedUp(item,source){
  if(!this.tracksEarlyActions())return;
  if(source?.startsWith("rock-drop-")&&["tin_ore","copper_ore"].includes(item))this.checkEarly();
  if(source?.startsWith("tree-drop-")&&item==="wood"&&this.state.early.logs<2){
   this.state.felled=false;this.state.early.logs++;this.dirty();this.checkEarly();
  }
 }
 made(id,qty){
  if(!this.tracksEarlyActions())return;
  if(id==="bronze_bar")this.recordEarly("bar");
  if(id==="bronze_dagger")this.recordEarly("dagger");
  if(id==="arrow_shaft")this.recordEarly("shafts");
  if(id==="bronze_arrow"&&this.state.craftedArrows<100){creditTutorialArrows(this.state,qty);this.dirty();this.checkEarly();}
 }
 defeatedEnemy(e,projectile=false){
  if(!projectile&&!e.boss&&!e.dummy&&!e.rangeTarget&&(e.monsterId==="slime"||e.def?.name==="Slime")&&this.game.tools.currentId==="bronze_dagger")this.recordEarly("slime");
 }
 caughtFish(id,method){
  const g=this.game,s=this.state;if(!this.tracksEarlyActions()||(method&&method!=="rod")||s.early.cooked)return;
  if(s.fish&&s.stage!=="fish"&&this.owns(s.fish)>0)return;
  if(!selectTutorialFish(s,id,g.world.life,g.player.skills.cooking.level))return;
  this.dirty();if(s.stage==="fish")this.setStage("fishDone");else this.checkEarly();
 }
 guaranteedCook(id){return !this.replaying&&this.stage==="cook"&&!this.state.early.cooked&&id===this.state.fish;}
 cooked(id){if(id&&id===this.state?.fish)this.recordEarly("cooked");}
 freeArcade(){return !this.replaying&&["arcade","arcadeDone",CHECKPOINT].includes(this.stage)&&!this.state.claims.includes("arcade");}
 finishArcade(free=this.freeArcade()){
  if(free&&this.freeArcade()){this.state.claims.push("arcade");this.dirty();}
  this.recordEarly("arcade");
 }
 owns(id){const g=this.game;return (g.inventory.count(id)||0)+(g.bank?.stacks?.[id]??0)+(g.dungeonRewards?.[id]??0)+Object.values(g.player.equipment?.slots??{}).filter(s=>s?.id===id).reduce((n,s)=>n+(s.quantity??1),0);}
 arrowMaterialNeeds(){
  const left=Math.max(0,100-this.state.craftedArrows);
  return ["arrow_shaft","feather","bronze_arrow_tip"].map(id=>[id,Math.max(0,left-this.owns(id))]);
 }
 supplies(claim){
  const g=this.game,s=this.state;if(!claim||s.claims.includes(claim))return;
  const packs={bronze:[...BRONZE_GEAR.map(id=>[id,1]),["cooked_shrimp",50,true]],tinder:[["tinderbox",1]],knife:[["knife",1]],arrows:claim==="arrows"?this.arrowMaterialNeeds():[],ranged:RANGED_GEAR.map(id=>[id,1])};
  const deliveries=[];
  for(const [id,n,bank] of packs[claim])if(n>0&&(!["tinder","knife"].includes(claim)||!this.owns(id)))deliveries.push(safeTutorialReward(g,id,n,bank));
  s.claims.push(claim);this.needsSave=true;
  if(!deliveries.length)return;
  g.notify(deliveries.includes("chest")?"Some supplies are in the reward chest at home.":claim==="bronze"?"50 cooked shrimp sent to your bank. Check inventory or bank for your equipment.":"Tutorial supplies delivered. Check inventory or bank.");
 }
 recover(name){
  const g=this.game,s=this.state;if(!s)return false;
  const receive=(flag,entries)=>{
   if(s.recovery.includes(flag))return false;
   s.recovery.push(flag);for(const [id,n] of entries)if(n>0)safeTutorialReward(g,id,n);this.dirty();
   return this.show([[name,"Here's one replacement. Check your inventory, bank, or home reward chest. After this, you'll need to use the usual shops or materials."]]);
  };
  if(name==="Coralie"&&["plant","water"].includes(s.stage)&&s.planted.length<STARTER_SEEDS&&!this.owns(STARTER_SEED)&&receive("wild_seed",[[STARTER_SEED,STARTER_SEEDS-s.planted.length]]))return true;
  if(name==="Coralie"&&s.stage==="fish"&&!this.owns("fishing_rod")&&(!g.player.equipment.get("fishing_rod")||(g.player.equipment.item("fishing_rod")?.fishingMethod??"rod")!=="rod")&&receive("fishing_rod",[["fishing_rod",1]]))return true;
  if(name==="Puddleton"&&["fire","cook"].includes(s.stage)&&!this.owns("tinderbox")&&receive("tinderbox",[["tinderbox",1]]))return true;
  if(name==="Puddleton"&&s.stage==="shafts"&&!this.owns("knife")&&receive("knife",[["knife",1]]))return true;
  if(name==="Puddleton"&&s.stage==="rangedEquip"){const missing=RANGED_GEAR.filter(id=>!this.owns(id)).map(id=>[id,1]);if(!this.owns("bronze_arrow"))missing.push(["bronze_arrow",10]);if(missing.length&&receive("ranged_gear",missing))return true;}
  if(name==="Puddleton"&&s.stage==="arrows"){const need=this.arrowMaterialNeeds();if(need.some(([,n])=>n)&&receive("arrow_materials",need))return true;}
  return false;
 }
 video(){
  const g=this.game,d=this.dialog;this.demo="intro";g.clearKeys();g.desktopMouse.release();
  const title=document.createElement("h2");title.id="willow-tutorial-title";title.textContent="A Place in Willowfin";
  const img=document.createElement("video");img.playsInline=true;img.preload="auto";
  img.disablePictureInPicture=true;img.disableRemotePlayback=true;
  img.src=new URL("../assets/tutorial/"+OPENING_VIDEO+"?v=willowfin-family-1",import.meta.url).href;
  img.muted=this.narrationMuted===true;img.volume=.85;
  const subtitle=document.createElement("p");subtitle.className="willow-subtitle willow-story-caption";subtitle.setAttribute("aria-live","polite");
  const cue=document.createElement("div");cue.className="willow-opening-hold";
  const cueLabel=document.createElement("span");cueLabel.textContent="Hold A to skip";
  const progress=document.createElement("div");progress.className="willow-opening-progress";progress.setAttribute("aria-hidden","true");
  cue.append(cueLabel,progress);
  const listeners=new AbortController(),opts={signal:listeners.signal};
  let frame=0,fallbackTime=0,last=0,ended=false,failed=false,padArmed=false,pointer=null,playPending=false,mutedFallback=false;
  d.classList.add("willow-opening");
  const playing=()=>{g.audio?.setNarrationActive?.(!ended&&!img.paused&&!img.ended&&!img.muted);};
  img.onpause=img.onplay=img.onvolumechange=playing;
  guardOpeningMedia(img,document,window,d);
  const play=()=>{
   if(ended||failed||playPending||!img.paused||!openingMediaInForeground(document))return;
   playPending=true;
   void img.play().catch(error=>{
    if(ended||failed||error?.name!=="NotAllowedError"||img.muted||!openingMediaInForeground(document))return;
    // Browsers can block audible autoplay after asynchronous character loading.
    mutedFallback=true;img.muted=true;return img.play().catch(()=>{});
   }).finally(()=>{playPending=false;});
  };
  const update=()=>{if(failed)return;const caption=openingCaptionAt(img.currentTime);if(subtitle.textContent!==caption)subtitle.textContent=caption;};
  const cleanup=()=>{
   if(ended)return;
   ended=true;listeners.abort();cancelAnimationFrame(frame);img.pause();g.audio?.setNarrationActive?.(false);
   this.openingPadInput=null;d.classList.remove("willow-opening");
  };
  const finish=()=>{
   if(ended||this.demo!=="intro")return;cleanup();
   (this.replayState??g.featureState[TUTORIAL_ID]).openingSeen=true;
   if(!this.replayState)this.needsSave=true;
   this.demo=null;this.advance=null;d.close();this.openStartup();
  };
  const hold=openingSkipHold(finish);
  const reset=()=>{hold.clear();padArmed=false;pointer=null;last=0;progress.style.setProperty("--opening-hold","0");};
  const wake=()=>{if(openingMediaInForeground(document))play();else reset();};
  const gesture=()=>{
   if(mutedFallback){mutedFallback=false;img.muted=this.narrationMuted===true;}
   play();
  };
  this.openingPadInput=(down,now)=>{
   if(!d.open||!openingMediaInForeground(document)){reset();return;}
   if(down==null){hold.set("pad",false,now);padArmed=false;return;}
   if(!down)padArmed=true;
   hold.set("pad",down&&padArmed,now);
  };
  document.addEventListener("visibilitychange",wake,opts);
  window.addEventListener("blur",reset,opts);
  window.addEventListener("focus",wake,opts);
  window.addEventListener("pagehide",reset,opts);
  window.addEventListener("keydown",e=>{
   if(!d.open||ended)return;
   if(e.code==="KeyA"||e.key?.toLowerCase()==="a"){
    if(!e.repeat){gesture();hold.set("key",true,performance.now());}
   }
   e.preventDefault();e.stopImmediatePropagation();
  },{...opts,capture:true});
  window.addEventListener("keyup",e=>{
   if(e.code==="KeyA"||e.key?.toLowerCase()==="a")hold.set("key",false,performance.now());
  },{...opts,capture:true});
  d.addEventListener("contextmenu",e=>e.preventDefault(),opts);
  cue.addEventListener("pointerdown",e=>{
   if(pointer!=null||e.button!==0)return;
   e.preventDefault();gesture();pointer=e.pointerId;cue.setPointerCapture(e.pointerId);hold.set("pointer",true,performance.now());
  },opts);
  const release=e=>{if(e.pointerId===pointer){pointer=null;hold.set("pointer",false,performance.now());}};
  for(const type of ["pointerup","pointercancel","lostpointercapture"])cue.addEventListener(type,release,opts);
  d.addEventListener("close",cleanup,{once:true});
  img.onended=finish;img.ontimeupdate=img.onseeking=img.onloadedmetadata=update;
  img.onerror=()=>{
   if(ended||failed)return;
   failed=true;img.hidden=true;playing();subtitle.textContent=OPENING_FALLBACK[0];
   d.classList.add("willow-opening-text");
  };
  listeners.signal.addEventListener("abort",()=>d.classList.remove("willow-opening-text"),{once:true});
  const tick=now=>{
   if(ended||!d.open)return;
   if(openingMediaInForeground(document)){
    if(failed&&last){
     fallbackTime+=Math.min(100,now-last);
     const i=Math.floor(fallbackTime/5500);
     if(i>=OPENING_FALLBACK.length){finish();return;}
     if(subtitle.textContent!==OPENING_FALLBACK[i])subtitle.textContent=OPENING_FALLBACK[i];
    }
    last=now;const ratio=hold.update(now);if(ended)return;
    progress.style.setProperty("--opening-hold",String(ratio));
   }else reset();
   const kind=g.mobile?.inputKind;
   const label=kind==="playstation"?"Hold Cross to skip":kind==="touch"?"Hold here to skip":"Hold A to skip";
   if(cueLabel.textContent!==label)cueLabel.textContent=label;
   frame=requestAnimationFrame(tick);
  };
  this.advance=null;d.replaceChildren(title,img,subtitle,cue);update();if(!d.open)d.showModal();
  play();frame=requestAnimationFrame(tick);
 }
 controlsScreen(){
  const g=this.game,d=this.dialog;this.demo="controls";g.clearKeys();g.desktopMouse.release();
  const title=document.createElement("h2");title.id="willow-tutorial-title";title.textContent="How to move";
  const copy=document.createElement("p");copy.className="willow-control-intro";copy.textContent="When you're ready, open the farmhouse door and meet Coralie outside.";
  const options=document.createElement("div");options.className="willow-control-options";options.setAttribute("role","group");options.setAttribute("aria-label","Input device");
  const rows=document.createElement("dl");rows.className="willow-control-rows";
  const next=document.createElement("button");next.type="button";next.textContent="Continue";next.dataset.willowContinue="";
  const guideHost=document.createElement("div");
  let voiceGuide, selectedDevice;
  const buttons={};
  const paint=device=>{
   selectedDevice=device;voiceGuide?.setInputMode(device);
   for(const [id,button] of Object.entries(buttons))button.setAttribute("aria-pressed",String(id===device));
   rows.replaceChildren(...movementHelpRows(device,g.controls?.keys).map(({name,input,note})=>{
    const row=document.createElement("div"),action=document.createElement("dt"),binding=document.createElement("dd"),key=document.createElement("kbd");
    action.textContent=name;key.textContent=input;binding.append(key);
    if(note){const label=document.createElement("span");label.textContent=note;binding.append(label);}
    row.append(action,binding);return row;
   }));
  };
  for(const [id,label] of Object.entries(CONTROL_DEVICES)){
   const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=()=>paint(id);buttons[id]=b;options.append(b);
  }
  const kind=g.mobile?.inputKind;
  paint(["xbox","playstation","touch"].includes(kind)?kind:g.mobile?.touch?"touch":"keyboard");
  const finish=()=>{
   if(this.demo!=="controls")return;this.demo=null;this.advance=null;d.close();
   if(this.replayState){this.replayState=null;g.notify("Opening replay finished. Your tutorial progress is unchanged.");return;}
   this.setStage("marina");
  };
  this.advance=finish;next.onclick=finish;d.replaceChildren(title,copy,options,rows,guideHost,next);if(!d.open)d.showModal();
  voiceGuide=mountWillowfinVoiceGuide(guideHost,g,{inputMode:selectedDevice,chapter:"controls",isOpen:()=>d.open});next.focus();
 }
 refreshInputPrompt(){this.refreshDialogueCopy?.();}
 show(lines,done=()=>{}){
  const g=this.game,d=this.dialog;if(document.querySelector("dialog[open]"))return false;
  g.clearKeys();g.desktopMouse.release();
  const title=document.createElement("h2");title.id="willow-tutorial-title";
  const portrait=document.createElement("canvas");portrait.width=112;portrait.height=112;portrait.setAttribute("aria-hidden","true");
  const copy=document.createElement("p");copy.className="willow-subtitle";
  const next=document.createElement("button");next.type="button";let index=0;
  const playerLook={...g.player.character,gear:equippedVisuals(g.player.equipment)};
  const portraits={...PEOPLE,Blacksmith:g.world.interiors?.blacksmith?.objects?.find(o=>o.id==="blacksmith-worker"),Player:playerLook,You:playerLook};
  const updateCopy=()=>{
   const entry=lines[index],line=entry.text??entry[1];
   const value=typeof line==="function"?line(g):line;
   if(copy.textContent!==value)copy.textContent=value;
  };
  this.refreshDialogueCopy=()=>{if(d.open&&copy.isConnected)updateCopy();};
  const render=()=>{
   const entry=lines[index],name=entry.speaker??entry[0],expression=entry.expression??"";
   entry.onEnter?.();
   title.textContent=name==="Player"?(g.player.character.name||"You"):name;updateCopy();next.textContent=index===lines.length-1?"Done":"Continue";
   const dual=name==="Coralie and Puddleton",style=entry.portrait??portraits[name];portrait.hidden=!style&&!dual;portrait.dataset.expression=expression;
   const turn=index,looks=dual?[PEOPLE.Coralie,PEOPLE.Puddleton]:style?[style]:[];
   void paintCharacterHeads(portrait,looks.map(look=>expression==="blush"?{...look,blush:true}:look),()=>d.open&&portrait.isConnected&&index===turn);
  };
  this.advance=()=>{if(++index<lines.length){render();return;}this.advance=null;this.refreshDialogueCopy=null;d.close();done();};
  next.onclick=()=>this.advance?.();d.replaceChildren(title,portrait,copy,next);render();d.showModal();next.focus();return true;
 }
 introduce(npc){
  const s=this.state;
  if(this.replaying||s?.stage!=="introductions"||!isIntroduction(npc)||s.met.includes(npc.id))return false;
  return this.show(introductionLines(npc),()=>{
   if(this.state!==s||!registerIntroduction(s,npc))return;
   this.game.notify("Introductions: "+s.met.length+"/5");this.dirty();
   if(s.met.length===5)this.setStage("villageDone");
  });
 }
 talkScene(name){
  const stage=this.stage,g=this.game,s=this.state;
  let plan=TALK[stage];
  if(!plan||name!==plan[0])return false;
  if((stage==="oreReturn"||stage==="barReturn")&&this.bronzeDaggerReady())plan=["Blacksmith","equip","equip"];
  else if(stage==="oreReturn"&&this.bronzeBarReady())plan=["Blacksmith","smith","smith"];
  if(stage==="oreReturn"&&plan===TALK.oreReturn&&["copper_ore","tin_ore"].some(id=>!g.inventory.count(id)))return this.show([[name,"Bring me one copper ore and one tin ore. Check the bank or mine another if you lost one."]]);
  if(plan[1]==="smith"&&!this.owns("bronze_bar"))return this.show([[name,"Bring the bronze bar from your bank, or smelt another if it's gone."]]);
  if(plan[1]==="equip"&&!this.owns("bronze_dagger")&&!this.daggerSelected()&&!s.early.slime)return this.show([[name,"Bring your bronze dagger. Check your bank or smith another if you've lost it."]]);
  if(stage==="shaftsIntro"&&!s.early.shafts&&!g.inventory.count("wood"))return this.show([[name,"Bring a standard log with you. If you used the last one, chop another or check your bank."]]);
  const follow=CONTINUOUS_TALK[stage],lines=[...DIALOGUE[plan[1]],...(follow?DIALOGUE[follow]:[])];
  if(stage==="fishDone"){
   const entrance=lines.findIndex(line=>line.speaker==="Puddleton"&&line.expression==="approach");
   if(entrance>=0)lines[entrance]={...lines[entrance],onEnter:()=>this.joinFishingConversation()};
  }
  const completeCopy={
   introductions:"You've already met five villagers! Nice work.",
   mine:"You've already mined the copper and tin I needed. Come show me what you brought back.",
   equip:this.hasEarlyWork("slime")?"That dagger's already seen a fight. Tell me how it went.":"You've already got your dagger equipped and selected. Good.",
   slime:"You already took down a slime with your bronze dagger. Nice work. Tell me how it went.",
   oldFin:"Old Fin tells me you helped him out already. Coralie wanted to hear how it went.",
   fish:"You already caught one with your rod! Come tell me about your catch.",
   logs:"You've already chopped a log. That'll do for firewood.",
   fire:"You've already lit a fire. Good. Let's talk cooking.",
   cook:"You already cooked that fish. How'd it turn out?",
   rangeLog:"You've already chopped a second log. Let's put it to use.",
   shafts:"You've already made arrow shafts. Let's talk about making arrows.",
   arrows:"You've already fletched the hundred bronze arrows. Come see me about your bow.",
   rangedEquip:"You've already put on your ranged gear. Let's talk about where to practice.",
   arcade:"You already finished an archery round, so that counts. Your free practice round is still there if you want it."
  };
  if(stage==="oldFinDone"||stage==="fishIntro")lines.push(["Coralie",fishingEquipHint]);
  // Preserve reward and story scenes; only replace instructions for work already done.
  if(this.hasEarlyWork(plan[2])&&completeCopy[plan[2]]){
   if(follow||plan[3]==="bronze"||plan[3]==="ranged"||plan[1]==="village"||stage==="fishIntro")lines.push([stage==="fishDone"?"Puddleton":name,completeCopy[plan[2]]]);
   else lines.splice(0,lines.length,[name,completeCopy[plan[2]]]);
  }else if(stage==="oreReturn"&&plan[1]==="smith")lines.unshift([name,"You've already smelted the bronze. Good."]);
  if(stage==="shaftsIntro"&&!s.early.shafts)lines.push([name,"The recipe makes "+(g.world.recipes.arrow_shaft?.quantity??10)+" shafts from one log. I'll supply the rest."]);
  if(stage==="arrowsIntro"&&!s.claims.includes("arrows")){
   const shafts=this.arrowMaterialNeeds()[0][1];
   if(shafts>0)lines.push([name,"Here are "+shafts+" more arrow shafts, plus any feathers and bronze tips you still need to make all 100."]);
  }
  if((stage==="shaftsIntro"&&!s.early.shafts)||(stage==="arrowsIntro"&&!this.hasEarlyWork("arrows"))){
   lines.push([name,game=>fletchingMenuHint(game,stage==="shaftsIntro"?"Arrow Shaft":"Bronze Arrow")]);
  }
  if(stage==="villageIntro")lines.push(["Coralie",game=>marinaTalkHint(game,true)]);
  if(plan[1]==="equip"&&!this.hasEarlyWork("equip"))lines.push([name,daggerEquipHint]);
  if(stage==="rangedEquipment"&&!this.hasEarlyWork("rangedEquip"))lines.push([name,"Open Inventory and equip the shortbow, arrows, and leather pieces. Equipping a two-handed bow puts your shield away; keep a slot free for it."]);
  return this.show(lines,()=>{if(this.state!==s||this.stage!==stage)return;this.supplies(plan[3]);if(stage==="oreReturn"&&plan!==TALK.oreReturn){awardTutorialCoins(g,s,"smelt");if(plan[1]==="equip")awardTutorialCoins(g,s,"smith");}if(stage==="barReturn"&&plan!==TALK.barReturn)awardTutorialCoins(g,s,"smith");if(stage==="arcadeDone"&&g.world.items[TUTORIAL_AIR_WAND]){this.setStage(MAGIC_INTRO);this.magicLesson();return;}this.setStage(plan[2]);this.checkEarly();});
 }
 talk(npc){
  if(this.replaying||this.stage===TUTORIAL_DONE)return false;
  if(npc?.id===VEY_LESSON_ID||npc?.id==="sorcerer-vey")return this.magicLesson();
  const name=npc?.id==="blacksmith-worker"?"Blacksmith":npc?.id?.startsWith("tutorial-")?npc.name:null;
  if(!name)return false;
  if(this.replaying)return false;
  if(this.stage==="marina"&&name==="Coralie")return this.state.coralieBriefed?this.startFarming():this.greet();
  if(name==="Coralie"&&["till","plant","water"].includes(this.stage)){
   if(this.farmInstruction()||this.recover(name))return true;
   const tool=this.stage==="water"?"watering_can":this.stage==="plant"?"seed_bag":"hoe";
   const reminder=this.stage==="plant"?"You have "+Math.min(STARTER_SEEDS,this.state.planted.length)+"/4 tutorial seeds planted. Use the hoe first on any empty soil you want to use for this lesson.":null;
   return this.show([["Coralie",reminder??(game=>marinaToolHint(game,tool))]]);
  }
  this.checkEarly();
  if(this.talkScene(name)||this.recover(name))return true;
  if(name==="Puddleton"&&["shafts","arrows"].includes(this.stage)){
   const recipe=this.stage==="shafts"?"Arrow Shaft":"Bronze Arrow";
   return this.show([[name,game=>fletchingMenuHint(game,recipe)]]);
  }
  if(name==="Blacksmith"&&this.stage==="equip")return this.show([[name,daggerEquipHint]]);
  if(name==="Blacksmith"&&!["mine","smelt","barReturn","smith","daggerReturn","equip","slime","bronzeReward"].includes(this.stage))return false;
  this.show([[name,OBJECTIVES[this.stage]??"Come by if you need a hand."]]);return true;
 }
 greet(){
  const g=this.game,s=this.state;
  if(this.stage!=="marina"||s.coralieBriefed)return false;
  const room=g.inventory.capacityFor(STARTER_SEED)>=STARTER_SEEDS;
  const welcome=["Coralie","You made it! I'm Coralie. The farmhouse has been empty so long I started leaving it flowers."];
  return this.show(room?[
   ...(s.coralieGreeted?[]:[welcome]),
   ["You","I still can't believe the house is mine."],
   ["Coralie","Let me teach you how to farm! Here are four cabbage seeds to get started."],
   ["Coralie",game=>marinaToolHint(game)],
   ["Coralie",game=>marinaTalkHint(game)]
  ]:[...(s.coralieGreeted?[]:[welcome]),["Coralie","I brought you seeds, but your hands are full. Make some room and come find me."]],()=>{
   if(this.state!==s||this.stage!=="marina"||s.coralieBriefed)return;
   s.coralieGreeted=true;
   if(room&&g.inventory.add(STARTER_SEED,STARTER_SEEDS)){
    if(!s.claims.includes("seeds"))s.claims.push("seeds");
    s.coralieBriefed=true;
   }
   this.dirty();
  });
 }
 startFarming(){
  const g=this.game,s=this.state;
  if(this.stage!=="marina"||!s.coralieBriefed)return false;
  const can=g.player.equipment.get("watering_can");if(can)g.waterSupply[can.id]=Math.max(g.waterSupply[can.id]??0,g.player.equipment.item("watering_can")?.capacity??1);
  this.setStage("till");this.checkFarm();this.updateHint(this.stage);return true;
 }
 firstGreeting(dt){
  return this.walkCoralieToPlayer(dt,()=>this.greet());
 }
 moveCoralieOnRoute(n,dt,speed,idleFacing){
  const w=this.game.world,route=this.coralieRoute,next=route?.[0];
  if(!next){faceNpcMotion(n,0,0,false,idleFacing);return;}
  const x=n.x,y=n.y,facing=n.facing;
  const remain=walkScriptedNpc(n,next.x,next.y,Math.min(.1,dt),speed,idleFacing);
  if(!coralieTileClear(w,n,n.x,n.y,canOccupy,x,y)){
   n.x=x;n.y=y;faceNpcMotion(n,0,0,false,facing);this.coralieRoute=null;return;
  }
  if(remain<.025)route.shift();
 }
 villageCoralie(dt){
  const g=this.game,w=g.world,p=g.player,n=this.npcs.find(o=>o.id==="tutorial-marina"&&!o.collected);
  if(!n||!w.regions?.some(r=>r.id==="village"))return this.stage==="oldFinDone"&&this.walkCoralieToPlayer(dt,()=>this.talkScene("Coralie"),true);
  const px=p.x/w.tileSize-.5,py=p.y/w.tileSize-.5,dist=Math.hypot(px-n.x,py-n.y),now=performance.now();
  const reunion=this.stage==="oldFinDone"&&g.scene===w&&insideWillowfinVillage(w,px,py)&&insideWillowfinVillage(w,n.x,n.y)&&
   dist<=7&&!g.doorTravel&&!p.jumpActive&&!p.climb&&p.swimY==null&&!p.mount&&!p.railSeated&&!g.combat.hostile();
  if(reunion&&dist<=1.55){faceNpcMotion(n,px-n.x,py-n.y,true);n.npcMoving=false;return Boolean(this.talkScene("Coralie"));}
  const dest=reunion?"reunion:"+Math.floor(px)+","+Math.floor(py):"river";
  if(this.coralieRouteKey!==dest){this.coralieRouteKey=dest;this.coralieRoute=null;this.coralieRouteRetry=0;}
  const home=this.coralieRiverHome;
  if(!reunion&&home&&Math.hypot(n.x-home.x,n.y-home.y)<.025){faceNpcMotion(n,0,0,false,home.facing);return false;}
  if(!this.coralieRoute?.length&&now>=(this.coralieRouteRetry??0)){
   this.coralieRouteRetry=now+850;
   if(reunion){
    const points=[];
    for(let y=Math.floor(py)-1;y<=Math.ceil(py)+1;y++)for(let x=Math.floor(px)-1;x<=Math.ceil(px)+1;x++){
     const d=Math.hypot(x-px,y-py);
     if(d>=.9&&d<=1.48&&insideWillowfinVillage(w,x,y))points.push({x,y});
    }
    this.coralieRoute=coralieVillageRoute(w,n,points,canOccupy,true);
   }else{
    const spots=home?[home]:coralieRiverSpots(w,n,canOccupy);
    const waterfront=spots.filter(p=>p.waterfront);
    this.coralieRoute=coralieVillageRoute(w,n,waterfront.length?waterfront:spots,canOccupy);
    if(!this.coralieRoute.length&&waterfront.length)this.coralieRoute=coralieVillageRoute(w,n,spots,canOccupy);
    const target=this.coralieRoute.at(-1);
    if(target){
     this.coralieRiverHome=spots.find(o=>o.x===target.x&&o.y===target.y)??target;
     n.homeX=target.x;n.homeY=target.y;
    }
   }
  }
  this.moveCoralieOnRoute(n,dt,reunion?2.05:2.35,home?.facing??n.facing);
  return false;
 }
 walkCoralieToPlayer(dt,arrive,reunion=false){
  const g=this.game,p=g.player,w=g.world,n=this.npcs.find(o=>o.id==="tutorial-marina"&&!o.collected);
  if(!n||g.scene!==w||!w.tileSize||(!reunion&&this.state.coralieGreeted)||g.doorTravel||p.jumpActive||p.climb||p.swimY!=null||p.mount||p.railSeated||g.combat.hostile())return false;
  const t=w.tileSize,px=p.x/t-.5,py=p.y/t-.5,dx=px-n.x,dy=py-n.y,d=Math.hypot(dx,dy);
  if(d>9){n.npcMoving=false;return false;}
  if(d<=1.15){
   n.npcMoving=false;
   return Boolean(arrive());
  }
  // Try a straight approach first, then skirt obstructions to either side.
  const step=Math.min(d-1.08,Math.max(0,dt)*2.05);if(step<=0)return false;
  const heading=Math.atan2(dy,dx),wasCollected=n.collected;
  n.collected=true;
  const next=[0,.65,-.65,1.1,-1.1].map(a=>({x:n.x+Math.cos(heading+a)*step,y:n.y+Math.sin(heading+a)*step})).find(o=>canOccupy(w,(o.x+.5)*t,(o.y+.5)*t,p.radius,{terrainSlopes:true}));
  n.collected=wasCollected;
  if(next){faceNpcMotion(n,next.x-n.x,next.y-n.y,true);Object.assign(n,next);}else faceNpcMotion(n,0,0,false);
  return false;
 }
 tick(dt){
  const g=this.game,s=this.stage;if(!s||!g.loading.hidden||g.developer?.active||g.saves?.blocked){this.hint.hidden=true;return;}
  if(this.needsSave&&!g.saves?.pending&&!g.saves?.bankPending&&!g.saves?.resetting&&performance.now()>=(this.saveRetryAt??0)){
   this.needsSave=false;const latest=this.state;
   void g.saves?.save()?.then(ok=>{if(!ok&&this.state===latest&&g.active){this.needsSave=true;this.saveRetryAt=performance.now()+5000;}});
  }
  if(this.replaying||s==="intro"||!g.player.character.name){this.hint.hidden=true;this.openStartup();return;}
  if(g.paused()||g.mobile.menuOpen){this.hint.hidden=true;return;}
  if(s==="marina"&&this.firstGreeting(dt))return;
  if(WILLOWFIN_CORALIE_STAGES.has(s)&&this.villageCoralie(dt))return;
  if(this.tracksEarlyActions()&&this.rangedEquipped()&&!this.state.early.rangedEquipped)this.recordEarly("rangedEquipped");
  this.checkEarly();
  if(["till","plant","water"].includes(s)){
   const now=performance.now();
   if(now>=(this.nextFarmCheck??0)){this.nextFarmCheck=now+750;this.checkFarm();}
  }
  // Only the welcome and Coralie’s reunion after Old Fin open on their own.
  this.updateHint(this.stage);
 }
 lessonAnchor(stage){
  const g=this.game,p=g.player,scene=g.scene,view=g.renderer?.view;
  if(!p||!scene?.tileSize)return null;
  const r=g.renderer,t=scene.tileSize,project=(x,y,height)=>{
   if(view?.shown)return view.lessonHintPosition?.(scene,x,y,height);
   // Classic renderer looks straight down with the player at the canvas center.
   if(!r?.width||!r.height||r.firstPersonActive)return null;
   const sx=50+(x-p.x)*100/r.width,sy=50+(y-p.y-12)*100/r.height;
   return sx>3&&sx<97&&sy>5&&sy<95?{x:sx,y:sy}:null;
  };
  const teacher=TALK[stage]?.[0];
  const teacherId=TUTORIAL_MAGIC_STAGES.includes(stage)?VEY_LESSON_ID:teacher==="Coralie"||["marina","till","plant","water","fish"].includes(stage)?"tutorial-marina":
    teacher==="Blacksmith"||["mine","smelt","smith","equip","slime"].includes(stage)?"blacksmith-worker":"tutorial-aqualily";
  const near=(o)=>Math.hypot(p.x-(o.x+.5)*t,p.y-(o.y+.5)*t);
  // A talk hint is a button prompt, not a marker for a far-off quest giver.
  const vey=stage==="magicIntro"||stage==="magicReturn";
  const talk=stage==="introductions"||vey||!!teacher||!!nextFarmLesson(this.state)||(stage==="marina"&&this.state?.coralieGreeted);
  if(talk){
   if(p.mount||p.climb||p.railSeated||g.doorTravel||g.combat?.hostile?.()||g.combat?.drawnMelee?.())return null;
   const npc=g.talkTarget?.(scene);
   if(!npc||(stage==="introductions"?(!isIntroduction(npc)||this.state.met.includes(npc.id)):vey?!["tutorial-vey","sorcerer-vey"].includes(npc.id):npc.id!==teacherId))return null;
   return project((npc.x+.5)*t,(npc.y+.5)*t,1.32)??null;
  }
  const actor=scene.objects?.find(o=>o.id===teacherId&&!o.collected);
  const teacherAnchor=actor&&near(actor)<7*t?project((actor.x+.5)*t,(actor.y+.5)*t,1.32):null;
  // First person has no visible local character; never substitute the crosshair.
  return teacherAnchor??(!g.renderer.firstPersonActive?project(p.x,p.y,1.32+(p.jumpHeight??0)):null);
 }
 updateHint(stage){
  const g=this.game,p=g.player;
  const kind=g.mobile?.inputKind??"keyboard",k=g.controls?.keys??DEFAULT_KEYS;
  const xbox=kind==="xbox",ps=kind==="playstation",touch=kind==="touch";
  const interact=xbox?"RT":ps?"R2":touch?"Interact":keyLabel(k.interact);
  const tool=xbox?"Y":ps?"Triangle":touch?"Tool slot":keyLabel(k.tool);
  const inventory=inventoryInput(g);
  const craft=xbox?"X":ps?"Square":touch?"Menu → Crafting":keyLabel(k.craft);
  const teacher=TALK[stage]?.[0]??(nextFarmLesson(this.state)?"Coralie":null);
  const hint=teacher?interact+" · Talk to "+(teacher==="Blacksmith"?"Ember Flint":teacher):{
   marina:g.scene===g.world?(this.state.coralieBriefed?interact+" · Talk to Coralie to start farming":this.state.coralieGreeted?interact+" · Talk to Coralie":"Coralie is coming to greet you."):null,
   till:(g.tools?.currentType==="hoe"?"":tool+" · Select hoe  |  ")+interact+" · Till soil",
   plant:(g.tools?.currentType==="seed_bag"?"":tool+" · Select "+plantingToolName(g)+"  |  ")+interact+" · "+(p.seedChoice?"Plant seeds":"Choose seeds")+" ("+Math.min(STARTER_SEEDS,this.state?.planted.length??0)+"/4)",
   water:this.state.watered.length>=4?"Planting and watering complete":(g.tools?.currentType==="watering_can"?"":tool+" · Select watering can  |  ")+interact+" · Water seedlings ("+this.state?.watered.length+"/4)",
   introductions:interact+" · Talk ("+this.state?.met.length+"/5)",
   mine:tool+" · Select pickaxe  |  "+interact+" · Mine",
   smelt:interact+" · Use smeltery",smith:interact+" · Use anvil",
   equip:inventory+(touch?"":" · Open Inventory")+" → Equip dagger",slime:(xbox?"L3":ps?"L3":touch?"Weapon button":keyLabel(k.sheath))+" · Draw weapon  |  "+interact+" · Attack",
   fish:interact+" · Fish with your rod",logs:tool+" · Select hatchet  |  "+interact+" · Chop",rangeLog:tool+" · Select hatchet  |  "+interact+" · Chop",
   fire:"Select a log in hotbar  |  "+(xbox?"LT":ps?"L2":touch?"Use":keyLabel(k.use))+" · Light",
   cook:interact+" · Cook at campfire",shafts:craft+" · Fletching → Arrow shafts",arrows:craft+" · Fletching → Bronze arrows",
   rangedEquip:inventory+" · Equip bow, ammo, and leather",
   [MAGIC_INTRO]:interact+" · Talk to Vey", [MAGIC_RETURN]:interact+" · Return to Vey",
   [MAGIC_PRACTICE]:"Assign Air Dust, draw the Air Wand, and cast",
   arcade:interact+" · Range Master / hold and release to shoot"
  }[stage];
  const anchor=hint&&p&&!g.developer?.active&&!g.paused()&&!g.mobile.menuOpen?this.lessonAnchor(stage):null;
  this.hint.hidden=!anchor;
  if(!anchor)return;
  if(this.hint.textContent!==hint)this.hint.textContent=hint;
  this.hint.dataset.side=anchor.x>=72?"left":anchor.x<=28?"right":anchor.x>=50?"right":"left";
  this.hint.style.setProperty("--willow-x",Math.round(anchor.x)+"%");
  const y=g.renderer.firstPersonActive&&anchor.y>=43&&anchor.y<=57?Math.min(anchor.y,44):anchor.y;
  this.hint.style.setProperty("--willow-y",Math.round(y)+"%");

 }
 earned(id){if(id==="firemaking")this.event(id);}

}
