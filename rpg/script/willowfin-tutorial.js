import {DEFAULT_KEYS,keyLabel} from "./controls.js";
import {moveThroughPortal} from "./house.js";
import {canOccupy} from "./world.js";
import {walkScriptedNpc} from "./npcs.js";

export const TUTORIAL_ID="willowfin_first_roots";
const STAGES=["intro","marina","till","plant","water","aqualily","wood","fletch","fire","jump","melee","oldFin","fish","chapterBreak"];
const OBJECTIVES={
 intro:"Settle into your farmhouse in Willowfin.",marina:"Step outside your farmhouse to meet Marina.",till:"Use your hoe on a grass tile at the farm.",plant:"Interact with the tilled soil and plant a seed.",water:"Water a planted plot.",aqualily:"Talk to Aqualily at the farm.",wood:"Cut a small tree beyond the farm fence and pick up its wood.",fletch:"Craft arrow shafts from a piece of wood.",fire:"Light a campfire outdoors.",jump:"Try a jump.",melee:"Try a melee strike on a training dummy or a monster.",oldFin:"Finish Fishermen’s Lost Rod with Old Fin.",fish:"Catch a fish with the rod Old Fin gave you.",chapterBreak:"First chapter reached. The rest of the tutorial is still in development."
};
const PEOPLE={
 Marina:{role:"Willowfin grower",skin:"#e987b0",belly:"#ffe0df",gills:"#ad426d",eyeColor:"#522e44",head:"Flower",neck:"Scarf",gillStyle:"Feathery",pattern:"Freckles",eyes:"Sparkle",blush:true,accessoryColor:"#f5ce78",tutorialCostume:"grower"},
 Aqualily:{role:"Willowfin trail scout",skin:"#65bdf3",belly:"#dbf7ff",gills:"#2b62b7",eyeColor:"#193b69",head:"None",neck:"Necklace",gillStyle:"Long",pattern:"Stripes",eyes:"Round",tail:"Fan",accessoryColor:"#99f5ef",tutorialCostume:"scout"}
};
export function restoreTutorial(raw){
 const valid=STAGES.includes(raw?.stage);
 return {stage:valid?raw.stage:"intro",houseSpawned:valid&&raw.houseSpawned===true,openingSeen:valid&&(raw.openingSeen===true||raw.stage!=="intro"),reviewCreator:valid&&raw.stage==="intro"&&raw.reviewCreator===true,woodCut:valid&&raw.woodCut===true,woodBefore:valid&&Number.isSafeInteger(raw.woodBefore)&&raw.woodBefore>=0?raw.woodBefore:0};
}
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
 const stage=restoreTutorial(g.featureState?.[TUTORIAL_ID]).stage;
 return {id:TUTORIAL_ID,name:"First Roots in Willowfin",status:stage==="intro"?"unstarted":"started",
  startNpc:STAGES.indexOf(stage)<5?"tutorial-marina":stage==="aqualily"?"tutorial-aqualily":null,start:"Your farm at Willowfin.",notes:[OBJECTIVES[stage]]};
}
export function lessonAfter(stage,event,{fin=0}={}){
 if(stage==="oldFin"&&fin!==7)return stage;
 const next={till:["till","plant"],plant:["plant","water"],water:["water","aqualily"],wood:["wood","fletch"],fletch:["fletching","fire"],fire:["firemaking","jump"],jump:["jump","melee"],melee:["melee",fin===7?"fish":"oldFin"],oldFin:["oldFin","fish"],fish:["fishing","chapterBreak"]}[stage];
 return next?.[0]===event?next[1]:stage;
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
export function marinaToolHint(game={}){
 const kind=game.mobile?.inputKind;
 const switchTool=kind==="xbox"?"Press Y":kind==="playstation"?"Press Triangle":game.mobile?.touch||kind==="touch"?"Tap the tool slot":"Press "+keyLabel(game.controls?.keys?.tool??DEFAULT_KEYS.tool);
 return switchTool+" to switch tools. Select the hoe and till a grass tile.";
}
const BANTER=[
 ["Aqualily","You gave our new neighbor seeds before you showed them the woods?"],
 ["Marina","The woods can wait. The seeds had an appointment with the dirt."],
 ["Aqualily","Fair. Come on, grab your hatchet. Try a small tree beyond the farm fence. Leave the big ones for shade."],
 ["Marina","And bring some back. You promised to fix my gate."],
 ["Aqualily","I did say that out loud, didn’t I?"]
];
const lessonLines={
 till:["Marina","A hoe and a patch of grass. That’s how my first garden started, too."],
 plant:["Marina","Good. Talk to the soil now. Well, interact with it. The talking part’s optional."],
 water:["Marina","Give it a drink. Rain does that job for you; a watered seed grows a little at dawn."],
 wood:["Aqualily","Choose the hatchet in your tool slot. Face a small tree, chop, then pick up what falls."],
 fletch:["Aqualily","Open Craft → Fletching. Start with arrow shafts. Save another piece of wood for the fire."],
 fire:["Marina","Select a log in your hotbar and use it outdoors. A campfire gives you somewhere to cook."],
 jump:["Aqualily","Try a jump here before you need one over a gap. Outside a dungeon, it spends stamina."],
 melee:["Aqualily","Keep your sword drawn and strike up close. A dummy won’t hit back. Pink is health; green is stamina. Eat when hurt, and rest when you’re worn out."],
 oldFin:["Marina","Old Fin’s down by the village bridge. Find his quest in your log. I won’t spoil the rest."],
 fish:["Aqualily","Take Fin’s rod to the river. Equip it, interact near the water, then keep the fish inside the marked zone."],
 chapterBreak:["Marina","Your first fish! Bring it home if you like. The river will still be here tomorrow."]
};
export class WillowfinTutorial{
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
  this.pending=null;this.demo=null;this.banterShown=false;this.greeted=false;this.lastMelee=undefined;this.npcs=[];
  this.hint=document.createElement("aside");this.hint.className="willow-lesson";this.hint.hidden=true;this.hint.setAttribute("aria-live","polite");g.screen.append(this.hint);
 }
 setup(){
  const g=this.game,s=g.featureState[TUTORIAL_ID]=restoreTutorial(g.featureState[TUTORIAL_ID]);
  this.pending=null;this.demo=null;this.banterShown=false;this.greeted=false;this.lastMelee=undefined;this.npcs=[];this.needsSave=false;this.replayState=null;
  g.needsBasicGuide=false;
  const w=g.world,t=w.tileSize;
  const home=w.houseReturn??w.spawn,base={x:Math.floor(home.x),y:Math.ceil(home.y)+4};
  const candidates=[base,...[1,2,3,4,5,6].flatMap(n=>[[n,0],[-n,0],[0,n],[0,-n]].map(([dx,dy])=>({x:base.x+dx,y:base.y+dy})))];
  const farm=candidates.find(o=>canOccupy(w,(o.x+.5)*t,(o.y+.5)*t,g.player.radius,{terrainSlopes:true}))??home;
  this.arriveAtHouse(s);
  const {x,y}=farm;
  const spots=[[0,-2],[2,-1],[-2,-1],[0,2],[2,1],[-2,1],[3,0],[-3,0],...[1,-1,2,-2,3,-3].flatMap(dx=>[3,-3,4,-4].map(dy=>[dx,dy]))];
  for(const [name,style] of Object.entries(PEOPLE)){
   const found=spots.find(([dx,dy])=>canOccupy(w,(x+dx+.5)*t,(y+dy+.5)*t,g.player.radius,{terrainSlopes:true})&&
    Math.hypot(dx,dy)>1.6&&!w.farmPlots?.[(x+dx)+","+(y+dy)]&&!w.portals.some(p=>Math.hypot(p.x-x-dx,p.y-y-dy)<1.4));
   if(!found)continue;
   const npc={...style,id:"tutorial-"+name.toLowerCase(),name,type:"npc",npcMotion:"scripted",facing:"down",x:x+found[0],y:y+found[1]};
   if(name==="Aqualily"){npc.home={x:npc.x,y:npc.y};const entry=spots.slice().reverse().find(([dx,dy])=>Math.hypot(x+dx-npc.x,y+dy-npc.y)>2&&canOccupy(w,(x+dx+.5)*t,(y+dy+.5)*t,g.player.radius,{terrainSlopes:true}));if(entry)npc.approach={x:x+entry[0],y:y+entry[1]};}
   w.objects.push(npc);this.npcs.push(npc);
  }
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
  const previous=features[TUTORIAL_ID],next=restoreTutorial({stage:"intro"});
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
  for(const n of this.npcs){if(n.home)Object.assign(n,n.home);n.walkingIn=false;n.npcMoving=false;}
  this.syncPeople();g.combat.stop();g.renderer.yaw=0;g.renderer.pitch=0;
  g.renderQuest();g.expedition.update(g);
  return true;
 }
 syncPeople(){
  for(const n of this.npcs){
   const a=n.name==="Aqualily",visible=a?STAGES.indexOf(this.stage)>=STAGES.indexOf("aqualily"):this.stage!=="intro";
   if(a&&visible&&n.collected===true&&n.approach){Object.assign(n,n.approach);n.walkingIn=true;}
   n.collected=!visible;
  }
 }
 setStage(stage){
  const g=this.game,s=g.featureState[TUTORIAL_ID];if(!s||s.stage===stage)return;
  s.stage=stage;this.syncPeople();g.renderQuest();this.needsSave=true;
 }
 event(id){
  const after=lessonAfter(this.stage,id,{fin:this.game.fisherQuest?.stage});
  if(!after||after===this.stage)return;
  this.setStage(after);
  // Only surface one short lesson at a time. Quest Log takes over after the farm.
  if(after==="aqualily"){this.pending="banter";return;}
  if(lessonLines[after])this.pending=after;
 }
 video(){
  const g=this.game,d=this.dialog;this.demo="intro";g.clearKeys();g.desktopMouse.release();
  const title=document.createElement("h2");title.id="willow-tutorial-title";title.textContent="A Place in Willowfin";
  const img=document.createElement("video");img.playsInline=true;img.preload="auto";
  img.src=new URL("../assets/tutorial/"+OPENING_VIDEO+"?v=willowfin-family-1",import.meta.url).href;
  img.muted=this.narrationMuted===true;img.volume=.85;
  const subtitle=document.createElement("p");subtitle.className="willow-subtitle willow-story-caption";subtitle.setAttribute("aria-live","polite");
  const skip=document.createElement("button");skip.type="button";skip.textContent="Skip intro";
  const toggle=document.createElement("button"),mute=document.createElement("button"),actions=document.createElement("div");
  toggle.type=mute.type="button";mute.textContent="Mute narration";actions.className="willow-film-actions";
  const playback=()=>{
   if(!img.isConnected||!d.open)return;
   const playing=!img.paused&&!img.ended;
   toggle.textContent=playing?"Pause":img.muted?"Play silently":"Play with narration";
   mute.setAttribute("aria-pressed",String(img.muted));
   g.audio?.setNarrationActive?.(playing&&!img.muted);
  };
  img.onpause=img.onplay=img.onvolumechange=playback;
  guardOpeningMedia(img,document,window,d);
  const play=()=>{if(openingMediaInForeground(document))void img.play().catch(playback);};
  toggle.onclick=()=>{if(!img.paused)img.pause();else play();};
  mute.onclick=()=>{this.narrationMuted=img.muted=!img.muted;playback();};
  actions.append(toggle,mute,skip);
  const update=()=>{const caption=openingCaptionAt(img.currentTime);if(subtitle.textContent!==caption)subtitle.textContent=caption;};
  const finish=()=>{
   if(this.demo!=="intro")return;img.pause();g.audio?.setNarrationActive?.(false);
   (this.replayState??g.featureState[TUTORIAL_ID]).openingSeen=true;
   if(!this.replayState)this.needsSave=true;
   this.demo=null;this.advance=null;d.close();this.openStartup();
  };
  img.onended=finish;img.ontimeupdate=img.onseeking=img.onloadedmetadata=update;
  img.onerror=()=>{
   img.hidden=true;toggle.hidden=mute.hidden=true;g.audio?.setNarrationActive?.(false);
   let i=0;subtitle.textContent=OPENING_FALLBACK[i];
   const next=document.createElement("button");next.type="button";next.textContent="Continue";
   next.onclick=()=>{if(++i>=OPENING_FALLBACK.length)finish();else subtitle.textContent=OPENING_FALLBACK[i];};skip.before(next);
  };
  this.advance=finish;skip.onclick=finish;d.replaceChildren(title,img,subtitle,actions);update();if(!d.open)d.showModal();
  playback();toggle.focus();if(!matchMedia("(prefers-reduced-motion: reduce)").matches)play();
 }
 controlsScreen(){
  const g=this.game,d=this.dialog;this.demo="controls";g.clearKeys();g.desktopMouse.release();
  const title=document.createElement("h2");title.id="willow-tutorial-title";title.textContent="How to move";
  const copy=document.createElement("p");copy.className="willow-control-intro";copy.textContent="When you're ready, open the farmhouse door and meet Marina outside.";
  const options=document.createElement("div");options.className="willow-control-options";options.setAttribute("role","group");options.setAttribute("aria-label","Input device");
  const rows=document.createElement("dl");rows.className="willow-control-rows";
  const next=document.createElement("button");next.type="button";next.textContent="Continue";next.dataset.willowContinue="";
  const buttons={};
  const paint=device=>{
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
   this.setStage("marina");this.pending="greeting";
  };
  this.advance=finish;next.onclick=finish;d.replaceChildren(title,copy,options,rows,next);if(!d.open)d.showModal();next.focus();
 }
 show(lines,done=()=>{}){
  const g=this.game,d=this.dialog;if(document.querySelector("dialog[open]"))return false;
  g.clearKeys();g.desktopMouse.release();
  const title=document.createElement("h2");title.id="willow-tutorial-title";
  const portrait=document.createElement("canvas");portrait.width=112;portrait.height=112;portrait.setAttribute("aria-hidden","true");
  const copy=document.createElement("p");copy.className="willow-subtitle";
  const next=document.createElement("button");next.type="button";let index=0;
  const render=()=>{const [name,line]=lines[index];title.textContent=name;copy.textContent=line;next.textContent=index===lines.length-1?"Done":"Continue";portrait.hidden=!PEOPLE[name];const c=portrait.getContext("2d");c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,112,112);if(PEOPLE[name]){c.translate(56,62);c.scale(1.75,1.75);g.renderer.drawAxolotl(c,0,0,"down",0,true,null,PEOPLE[name]);}};
  this.advance=()=>{if(++index<lines.length){render();return;}this.advance=null;d.close();done();};
  next.onclick=()=>this.advance?.();d.replaceChildren(title,portrait,copy,next);render();d.showModal();next.focus();return true;
 }
 talk(npc){
  if(!npc?.id?.startsWith("tutorial-"))return false;
  if(this.stage==="marina"&&npc.name==="Marina"){this.greet();return true;}
  if(this.stage==="aqualily"&&npc.name==="Aqualily"){this.banter();return true;}
  const line=lessonLines[this.stage];if(line?.[0]===npc.name)this.show([line]);else this.show([[npc.name,npc.name==="Marina"?"Come by if you need a hand. I’m not going far.":"Quiet morning, isn’t it? The woods are never quiet for long."]]);
  return true;
 }
 greet(){
  const g=this.game;
  if(this.stage!=="marina")return;
  const missing=Math.max(0,4-(g.inventory.count?.("wild_seed")??0));
  const room=!missing||g.inventory.capacityFor("wild_seed")>=missing;
  this.show(room?[
   ["Marina","You made it! I’m Marina. The farmhouse has been empty so long I started leaving it flowers."],
   ["You","I still can't believe the house is mine."],
   ["Marina",missing===4?"Nope. These are yours, too. Four seeds. Try your hoe on that grass, then we’ll get them in the ground.":missing?"Here, these will top up your seeds. Try your hoe on that grass first.":"You've already got seeds. Try your hoe on that grass first."]
  ]:[["Marina","I brought you seeds, but your hands are full. Make some room and come find me."]],()=>{
   if(!room||this.stage!=="marina"||(missing&&!g.inventory.add("wild_seed",missing)))return;
   const can=g.player.equipment.get("watering_can");if(can)g.waterSupply[can.id]=Math.max(g.waterSupply[can.id]??0,g.player.equipment.item("watering_can")?.capacity??1);
   this.setStage("till");this.updateHint("till");
  });
 }
 banter(){
  const g=this.game,supplies=["knife","tinderbox"].filter(id=>!g.inventory.count(id)).map(id=>({id,quantity:1}));
  const room=supplies.length===0||g.inventory.canExchange([],supplies);
  if(this.stage!=="aqualily")return;
  const lines=room?[...BANTER,["Aqualily","Here’s a knife and a tinderbox. If you lose track of the plan, open Menu (Tab or Xbox Menu) and pick Quest Log."]]:[["Aqualily","Make room for a knife and a tinderbox, then find me. A sharp edge is better than trying to whittle with your teeth."]];
  this.show(lines,()=>{
   if(!room||this.stage!=="aqualily"||(supplies.length&&!g.inventory.exchange([],supplies)))return;
   this.setStage("wood");
  });
 }
 tick(dt){
  const g=this.game,s=this.stage;if(!s||!g.loading.hidden||g.developer?.active||g.saves?.blocked)return;
  if(this.needsSave){this.needsSave=false;if(!g.saves?.pending)void g.saves?.save();else this.needsSave=true;}
  if(this.replaying||s==="intro"||!g.player.character.name){this.openStartup();return;}
  if(g.paused()||g.mobile.menuOpen)return;
  if(s==="marina"&&this.pending!=="greeting"&&g.scene===g.world&&!this.greeted){this.greeted=true;this.pending="greeting";}
  const npc=this.npcs.find(n=>n.walkingIn&&!n.collected);
  if(npc&&g.scene===g.world){const t=g.world.tileSize;const before={x:npc.x,y:npc.y};const remaining=walkScriptedNpc(npc,npc.home.x,npc.home.y,dt,1.4,"down");npc.collected=true;const safe=canOccupy(g.world,(npc.x+.5)*t,(npc.y+.5)*t,g.player.radius,{terrainSlopes:true});npc.collected=false;if(!safe){Object.assign(npc,npc.home);npc.npcMoving=false;}if(remaining<.04||!safe||g.player.moving&&Math.hypot((before.x+.5)*t-g.player.x,(before.y+.5)*t-g.player.y)>t*12)npc.walkingIn=false;}
  const attack=g.player.attackAnim;if(s==="melee"&&attack&&attack.start!==this.lastMelee&&!attack.ranged)this.event("melee");
  if(attack)this.lastMelee=attack.start;
  if(s==="oldFin"&&g.fisherQuest.stage===7)this.event("oldFin");
  const state=g.featureState[TUTORIAL_ID];if(s==="wood"&&state.woodCut&&g.inventory.count("wood")>state.woodBefore)this.event("wood");
  if(s==="aqualily"&&!this.pending&&!this.banterShown&&g.scene===g.world)this.pending="banter";
  if(this.pending&&(this.pending!=="greeting"||g.scene===g.world)&&!g.combat.hostile()&&!g.dungeonVictoryPending&&!npc?.walkingIn){
   const cue=this.pending;this.pending=null;
   if(cue==="greeting"){this.greeted=true;this.greet();}
   else if(cue==="banter"&&g.scene===g.world){this.banterShown=true;this.banter();}
   else if(cue==="banter"){this.pending=cue;}
   else if(lessonLines[cue]&&(g.scene===g.world||["fletch","fire","jump","melee","oldFin","fish","chapterBreak"].includes(cue)))this.show([lessonLines[cue]]);
  }
  this.updateHint(s);
 }
 updateHint(s){
  const g=this.game,show=STAGES.indexOf(s)<STAGES.indexOf("wood")&&!["intro","marina"].includes(s)&&g.scene===g.world;
  this.hint.hidden=!show;
  if(show){const objective=s==="till"?marinaToolHint(g):OBJECTIVES[s];if(this.hint.textContent!==objective)this.hint.textContent=objective;}
 }
 earned(id){const state=this.game.featureState?.[TUTORIAL_ID];if(id==="woodcutting"&&this.stage==="wood"&&!state.woodCut){state.woodCut=true;state.woodBefore=this.game.inventory.count("wood");this.needsSave=true;}else if(["fletching","firemaking","fishing"].includes(id))this.event(id);}
}
