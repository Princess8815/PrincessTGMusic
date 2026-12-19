import {nearestTalkTarget} from "../rpg/script/interaction-reach.js";
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {MobileControls} from "../rpg/script/mobile-controls.js";
import {marinaTalkHint,marinaToolHint,movementHelpRows,openingCaptionAt,restoreTutorial,tutorialJournal,TUTORIAL_ID,openingStep,moveToTutorialHouse,WillowfinTutorial} from "../rpg/script/willowfin-tutorial.js";

test("Willowfin opening captions use the aligned cast and door knock before Corvin",()=>{
 assert.match(openingCaptionAt(0),/Rain/);
 assert.match(openingCaptionAt(1.5),/^Lily:/);
 assert.match(openingCaptionAt(11.25),/knocks/);
 assert.equal(openingCaptionAt(12.12),"");
 assert.equal(openingCaptionAt(12.48),"Corvin: Who could that be?");
 assert.match(openingCaptionAt(158.8),/^You:.*grow some/);
 assert.match(openingCaptionAt(187.0),/^Marlow: There it is/);
 assert.equal(openingCaptionAt(193),"");
});

test("legacy saves start the tutorial without rewriting character or quest progress",()=>{
 const features={construction:{xp:25},[TUTORIAL_ID]:{stage:"completed",arrived:true}};
 assert.deepEqual(restoreTutorial(features[TUTORIAL_ID]),restoreTutorial(null));
 assert.equal(tutorialJournal({featureState:features}).status,"unstarted");
 assert.deepEqual(features.construction,{xp:25});
 assert.equal(features[TUTORIAL_ID].stage,"completed");
});
test("legacy farm graduates start the expanded quest without losing prior quests",()=>{
 assert.equal(restoreTutorial({stage:"wood",houseSpawned:true}).stage,"villageIntro");
 const serialized=JSON.stringify({version:2,stage:"arrows",houseSpawned:true,craftedArrows:60,claims:["bronze","arrows"]});
 assert.equal(restoreTutorial(JSON.parse(serialized)).craftedArrows,60);
 assert.deepEqual(restoreTutorial(JSON.parse(serialized)).claims,["bronze","arrows"]);
 assert.equal(tutorialJournal({featureState:{[TUTORIAL_ID]:{version:2,stage:"arcadeCheckpoint"}}}).status,"checkpoint");
});
test("intro and skip lead to the creator before the movement tutorial",()=>{
 const state=restoreTutorial(null);
 assert.equal(openingStep(state,false),"intro");
 state.openingSeen=true;
 assert.equal(openingStep(state,false),"character");
 assert.equal(openingStep(state,true),"controls");
 const replay=restoreTutorial({stage:"intro",reviewCreator:true});
 assert.equal(openingStep(replay,true),"intro");
 replay.openingSeen=true;
 assert.equal(openingStep(replay,true),"character");
 WillowfinTutorial.prototype.creatorSaved.call({game:{featureState:{[TUTORIAL_ID]:replay}}});
 assert.equal(openingStep(replay,true),"controls");
 assert.equal(openingStep(restoreTutorial({stage:"logs",version:2}),true),null);
});

test("characters spawn inside once, using clear floor without restarting progressed tutorial saves",()=>{
 const house=JSON.parse(readFileSync(new URL("../rpg/json/maps/house.json",import.meta.url),"utf8"));
 const world={tileSize:house.tileSize,interiors:{house}},s=restoreTutorial({stage:"logs",version:2,arrived:true});
 const p={mapId:"outside",radius:11,x:99,y:103,elevation:300,character:{name:"Marina"},completedQuests:["kept"]};
 const blocked=({x,y})=>[(x+.5)*48,(y+.5)*48];
 const [sx,sy]=blocked(house.spawn);
 assert.equal(moveToTutorialHouse(world,p,s,()=>false),false);
 assert.equal(s.houseSpawned,false);
 assert.equal(p.mapId,"outside");
 assert.equal(moveToTutorialHouse(world,p,s,(_,x,y)=>x!==sx||y!==sy),true);
 assert.equal(p.mapId,"house");assert.notDeepEqual([p.x,p.y],[sx,sy]);assert.equal(p.elevation,0);
 assert.equal(s.stage,"logs");assert.equal(p.character.name,"Marina");assert.deepEqual(p.completedQuests,["kept"]);
 p.mapId="outside";assert.equal(moveToTutorialHouse(world,p,s),false);assert.equal(p.mapId,"outside");
 assert.equal(restoreTutorial(s).houseSpawned,true);
});

test("regular admin character can replay with no change to saved quests or appearance",t=>{
 const oldDoc=globalThis.document;
 globalThis.document={querySelector:()=>null};
 t.after(()=>{if(oldDoc===undefined)delete globalThis.document;else globalThis.document=oldDoc;});
 const home=JSON.parse(readFileSync(new URL("../rpg/json/maps/house.json",import.meta.url),"utf8"));home.buildings=[];home.terrainKinds=undefined;
 const state=restoreTutorial({stage:"logs",version:2,houseSpawned:true,woodCut:true,woodBefore:9});
 const character={name:"Tester",pronouns:"she/her"};
 const game={active:true,loading:{hidden:true},world:{interiors:{house:home}},player:{mapId:"outside",x:1,y:2,character},
  featureState:{[TUTORIAL_ID]:state,otherQuest:{completed:true}},combat:{stop(){}},renderer:{},expedition:{update(){}},
  saves:{testMode:false,uid:"admin",auth:{currentUser:{uid:"admin"}}},adminTest:{allowed:false}};
 const tutorial={game,openStartup:()=>true,hint:{}};
 assert.equal(WillowfinTutorial.prototype.replayOpening.call(tutorial),false);
 game.adminTest.allowed=true;game.saves.auth.currentUser.uid="different-user";
 assert.equal(WillowfinTutorial.prototype.replayOpening.call(tutorial),false);
 game.saves.auth.currentUser.uid="admin";
 assert.equal(WillowfinTutorial.prototype.replayOpening.call(tutorial),true);
 assert.equal(game.player.mapId,"house");
 assert.equal(openingStep(tutorial.replayState,true),"intro");
 tutorial.replayState.openingSeen=true;
 assert.equal(openingStep(tutorial.replayState,true),"character");
 assert.equal(WillowfinTutorial.prototype.finishReplayReview.call(tutorial),true);
 assert.equal(openingStep(tutorial.replayState,true),"controls");
 assert.equal(game.featureState[TUTORIAL_ID],state);
 assert.equal(state.stage,"logs");assert.equal(state.houseSpawned,true);
 assert.equal(game.player.character,character);assert.deepEqual(game.featureState.otherQuest,{completed:true});
});

test("startup delegates to the opening, and the verified test replay keeps creator fields",()=>{
 const game=readFileSync(new URL("../rpg/script/game.js",import.meta.url),"utf8");
 const character=readFileSync(new URL("../rpg/script/character.js",import.meta.url),"utf8");
 const admin=readFileSync(new URL("../rpg/script/admin-test.js",import.meta.url),"utf8");
 assert.match(game,/this.loading.hidden=true;this.canvas.focus\(\);(?:this.idleLogout.start\(\);)?this.tutorial.openStartup\(\)/);
 assert.match(character,/this.fill\(c\);if\(this.required&&!c.name\)/);
 assert.match(admin,/const safe=\(\)=>this.canUse\(s\)&&g.saves===s[\s\S]*await verifyStaff\(\)[\s\S]*g.tutorial.restartOpening\(\)/);
 assert.match(character,/if\(this.reviewOnly\)\{if\(g.tutorial\?\.finishReplayReview\(\)\)/);
});

test("the static movement guide shows Xbox RT for objects and doors, with device-specific labels",()=>{
 const rt=movementHelpRows("xbox").at(-1);
 assert.deepEqual(rt,{name:"Interact",input:"RT",note:"Use objects and open doors."});
 assert.equal(movementHelpRows("playstation").at(-1).input,"R2");
 assert.equal(movementHelpRows("touch").at(-1).input,"Interact button");
 assert.equal(movementHelpRows("keyboard",{up:"z",left:"q",down:"s",right:"d",jump:" ",interact:"f"}).at(-1).input,"F");
});

test("only the story opening is a narrated film",()=>{
 const js=readFileSync(new URL("../rpg/script/willowfin-tutorial.js",import.meta.url),"utf8");
 const audio=readFileSync(new URL("../rpg/script/audio.js",import.meta.url),"utf8");
 const media=readFileSync(new URL("../rpg/assets/tutorial/willowfin-arrival.mp4",import.meta.url));
 assert.ok(media.includes(Buffer.from("soun")),"the story intro must keep its approved audio");
 assert.match(js,/if\(step==="intro"\)\{this.video\(\);return true;\}/);
 assert.match(js,/if\(step==="controls"\)\{this.controlsScreen\(\);return true;\}/);
 const guide=js.slice(js.indexOf(" controlsScreen(){"),js.indexOf(" show(lines,"));
 assert.match(guide,/How to move/);
 assert.doesNotMatch(guide,/createElement\(["'](?:video|audio)|\.play\(|setNarrationActive/);
 assert.doesNotMatch(js,/willowfin-movement|elevenlabs|xi-api-key/i);
 const video=js.slice(js.indexOf(' video(){'),js.indexOf(' controlsScreen(){'));
 assert.match(video,/Hold A to skip/);
 assert.match(video,/img\.onended=finish/);
 assert.doesNotMatch(video,/Play with narration|Mute narration|Skip intro|createElement\(["']button/);
 assert.match(audio,/this.musicVolume\*\(narration \? \.17 : 1\)/);
});

test("Coralie's tool hint uses the active device or the remapped keyboard binding",()=>{
 assert.match(marinaToolHint({mobile:{inputKind:"xbox",touch:true}}),/^Press Y to switch tools/);
 assert.match(marinaToolHint({mobile:{inputKind:"playstation"}}),/^Press Triangle to switch tools/);
 assert.match(marinaToolHint({mobile:{touch:true}}),/^Tap the tool slot/);
 assert.match(marinaToolHint({controls:{keys:{tool:"n"}}}),/^Press N to switch tools/);
 assert.match(marinaToolHint(),/^Press T to switch tools.*hoe/);
});

test("Coralie teaches the watering can and talking using real device bindings",()=>{
 assert.match(marinaToolHint({mobile:{inputKind:"playstation"}},"watering_can"),/^Press Triangle.*watering can.*press R2/);
 const touch=marinaToolHint({mobile:{inputKind:"touch"}},"watering_can");assert.match(touch,/^Tap the tool slot.*watering can.*tap Interact/);assert.doesNotMatch(touch,/rain/i);
 assert.match(marinaTalkHint({controls:{keys:{interact:"f"}}},true),/five different axolotls.*press F/);
});

test("Coralie finishes the whole conversation and hands over seeds before the lesson",()=>{
  const g={inventory:{capacityFor:()=>4,add:()=>true},player:{equipment:{get:()=>null}},mobile:{inputKind:"xbox"}};
  let complete,lines;const view={game:g,stage:"marina",state:restoreTutorial({stage:"marina"}),show(rows,finish){lines=rows;complete=finish;return true;},dirty(){},updateHint(){},checkFarm:WillowfinTutorial.prototype.checkFarm,tracksFarmActions:WillowfinTutorial.prototype.tracksFarmActions,setStage(stage){this.stage=stage;}};
  assert(WillowfinTutorial.prototype.greet.call(view));
  assert.equal(lines.length,5);assert.match(lines[0][1],/You made it/);
  assert.match(lines[2][1],/four cabbage seeds/);assert.match(lines[3][1](g),/Press Y.*hoe.*press RT/);assert.match(lines[4][1](g),/walk right up.*press RT.*villagers/i);
  complete();assert.equal(view.stage,"marina");assert(view.state.coralieBriefed);
  assert(WillowfinTutorial.prototype.startFarming.call(view));assert.equal(view.stage,"till");
});
test("admin restart saves only the tutorial reset, preserves other progress and uses the existing avatar",async()=>{
 const home=JSON.parse(readFileSync(new URL("../rpg/json/maps/house.json",import.meta.url),"utf8"));home.buildings=[];home.terrainKinds=undefined;
 const previous=restoreTutorial({stage:"logs",version:2,houseSpawned:true,claims:["seeds","bronze","arrows","arcade"]});
 const character={name:"Tester"},otherQuest={stage:7},plots={"3,4":{crop:"beans"}};
 const world={interiors:{house:home},farmPlots:plots},features={[TUTORIAL_ID]:previous,fisherQuest:otherQuest};
 const g={active:true,loading:{hidden:true},world,player:{mapId:"outside",x:1,y:2,character},
  featureState:features,combat:{stop(){}},renderer:{},expedition:{update(){}},renderQuest(){},
  adminTest:{allowed:true},saves:{uid:"admin",auth:{currentUser:{uid:"admin"}},save:()=>false}};
 const npc={name:"Puddleton",x:4,home:{x:3},walkingIn:true};
 const t={game:g,hint:{},npcs:[npc],syncPeople:WillowfinTutorial.prototype.syncPeople,greeted:true};
 assert.equal(await WillowfinTutorial.prototype.restartOpening.call(t),false);
 assert.equal(g.player.mapId,"outside");assert.equal(features[TUTORIAL_ID],previous);assert.equal(npc.walkingIn,true);
 let saves=0;g.saves.save=()=>{
  saves++;assert.equal(g.player.mapId,"house");assert.equal(features[TUTORIAL_ID].stage,"intro");
  return true;
 };
 assert.equal(await WillowfinTutorial.prototype.restartOpening.call(t),true);
 const restarted=features[TUTORIAL_ID];
 assert.deepEqual(restarted,{...restoreTutorial(null),houseSpawned:true,claims:["bronze","arrows","arcade"]});
 assert.equal(saves,1);assert.equal(t.greeted,false);assert.equal(npc.walkingIn,false);
 assert.equal(features.fisherQuest,otherQuest);assert.equal(world.farmPlots,plots);assert.equal(g.player.character,character);
 restarted.openingSeen=true;assert.equal(openingStep(restarted,true),"controls");
 g.saves.auth.currentUser.uid="other";
 assert.equal(await WillowfinTutorial.prototype.restartOpening.call(t),false);
 assert.equal(saves,1);
});

test("Coralie gives four seeds once per run even if old claims and seeds survived a reset",()=>{
 let quantity=3, room=0, finish;
 const state=restoreTutorial({version:2,stage:"marina",coralieGreeted:true,claims:["seeds","bronze"]});
 const game={inventory:{count:()=>quantity,capacityFor:()=>room,add(id,n){assert.equal(id,"cabbage_seed");quantity+=n;return true;}},player:{equipment:{get:()=>null}}};
 const view={game,state,stage:"marina",show(_lines,done){finish=done;return true;},dirty(){},updateHint(){},checkFarm:WillowfinTutorial.prototype.checkFarm,tracksFarmActions:WillowfinTutorial.prototype.tracksFarmActions,setStage(v){this.stage=v;}};
 WillowfinTutorial.prototype.greet.call(view);finish();assert.equal(quantity,3);assert.equal(view.stage,"marina");
 room=4;WillowfinTutorial.prototype.greet.call(view);finish();assert.equal(quantity,7);assert.equal(view.stage,"marina");assert(state.coralieBriefed);
 assert(WillowfinTutorial.prototype.startFarming.call(view));assert.equal(view.stage,"till");
 finish();assert.equal(quantity,7);assert.deepEqual(state.claims,["seeds","bronze"]);
});

test("only tutorial cabbages get the remaining starter plots",()=>{
 const game={featureState:{[TUTORIAL_ID]:restoreTutorial({version:2,stage:"plant",farmActionCredit:true,tilled:["1,2","1,3"],planted:["1,2","1,3"]})}};
 const t=Object.assign(Object.create(WillowfinTutorial.prototype),{game});
 assert.equal(t.starterPlantAllowance("cabbage"),2);assert.equal(t.starterPlantAllowance("carrot"),0);
 assert.equal(t.protectsStarterCrop("cabbage","1,2"),true);assert.equal(t.protectsStarterCrop("cabbage","1,4"),false);
 t.state.stage="villageIntro";assert.equal(t.starterPlantAllowance("cabbage"),0);assert.equal(t.protectsStarterCrop("cabbage","1,2"),false);
});

test("first-person watering points at Coralie or shows no hint, never the reticle",()=>{
 const marina={id:"tutorial-marina",x:3,y:4},scene={tileSize:48,objects:[marina]};
 const coords=[];const view={shown:true,lessonHintPosition:(_s,x,y)=>{coords.push([x,y]);return {x:64,y:38};}};
 const game={scene,player:{x:120,y:220},renderer:{view,firstPersonActive:true}};
 const t={game};const anchor=()=>WillowfinTutorial.prototype.lessonAnchor.call(t,"water");
 assert.deepEqual(anchor(),{x:64,y:38});assert.deepEqual(coords,[[168,216]]);
 marina.collected=true;assert.equal(anchor(),null);assert.equal(coords.length,1);
 game.renderer.firstPersonActive=false;assert.deepEqual(anchor(),{x:64,y:38});assert.deepEqual(coords.at(-1),[120,220]);
});

test("Coralie starts her first greeting only once and does not lose it if dialogue could not open",()=>{
 const state=restoreTutorial({version:2,stage:"marina"});
 const ctx={stage:"marina",state,game:{inventory:{count:()=>0,capacityFor:()=>4,add:()=>true}},show:()=>false,dirty(){this.saves=(this.saves??0)+1;}};
 assert.equal(WillowfinTutorial.prototype.greet.call(ctx),false);
 assert.equal(state.coralieGreeted,false);
 let done;ctx.show=(rows,finish)=>{assert.equal(rows.length,5);assert.match(rows[0][1],/I'm Coralie/);done=finish;return true;};
 assert.equal(WillowfinTutorial.prototype.greet.call(ctx),true);
 assert.equal(state.coralieGreeted,false);done();
 assert.equal(restoreTutorial(JSON.parse(JSON.stringify(state))).coralieGreeted,true);
 assert.equal(state.stage,"marina");assert.deepEqual(state.claims,["seeds"]);
 WillowfinTutorial.prototype.greet.call(ctx);
 assert.equal(ctx.saves,1);
});

test("open Coralie dialogue refreshes in place through the input tracker",()=>{
 const create=()=>({open:false,isConnected:true,textContent:"",dataset:{},getContext(){return {clearRect(){}};},setAttribute(){},focus(){},replaceChildren(...children){this.children=children;},showModal(){this.open=true;},close(){this.open=false;}});
 const original=globalThis.document;
 globalThis.document={createElement:create,querySelector:()=>null};
 try{
  const g={clearKeys(){},desktopMouse:{release(){}},player:{character:{},equipment:{get(){return null;}}},world:{}};
  const tutorial=g.tutorial=Object.assign(Object.create(WillowfinTutorial.prototype),{game:g,dialog:create()});
  const mobile=g.mobile={game:g,inputKind:"keyboard",menu:{dataset:{input:"keyboard"}},syncFullscreen(){},syncGameplay(){},setInput:MobileControls.prototype.setInput};
  let done=0;
  tutorial.show([["Coralie",marinaToolHint],["Coralie",marinaTalkHint]],()=>done++);
  const [, ,copy,next]=tutorial.dialog.children;
  assert.match(copy.textContent,/Press T.*press E/);
  mobile.setInput("xbox");assert.match(copy.textContent,/Press Y.*press RT/);
  mobile.setInput("playstation");assert.match(copy.textContent,/Press Triangle.*press R2/);
  mobile.setInput("touch");assert.match(copy.textContent,/Tap the tool slot.*tap Interact/);
  mobile.setInput("xbox");next.onclick();assert.match(copy.textContent,/talk to someone.*press RT/i);
  mobile.setInput("keyboard");assert.match(copy.textContent,/talk to someone.*press E/i);
  assert.equal(done,0);next.onclick();assert.equal(done,1);
 }finally{globalThis.document=original;}
});

test("Coralie says hello once, then a separate interaction starts the first farming lesson",()=>{
 const npc={id:"tutorial-marina",name:"Coralie",x:5,y:4},world={tileSize:48},state=restoreTutorial({version:2,stage:"marina"});
 let qty=0,done,lines;
 const game={world,scene:world,player:{x:264,y:264,radius:11,equipment:{get:()=>null}},combat:{hostile:()=>false},inventory:{capacityFor:()=>4,add:(_,n)=>{qty+=n;return true;}},featureState:{[TUTORIAL_ID]:state}};
 const t=Object.assign(Object.create(WillowfinTutorial.prototype),{game,npcs:[npc],show(list,cb){lines=list;done=cb;return true;},dirty(){},updateHint(){},setStage(stage){state.stage=stage;}});
 assert(t.firstGreeting(0));assert.equal(lines.length,5);assert.match(lines[2][1],/four cabbage seeds/);done();assert.equal(qty,4);assert.equal(state.stage,"marina");
 assert(!t.firstGreeting(0));assert(t.talk(npc));assert.equal(qty,4);assert.equal(state.stage,"till");
});

test("Puddleton grants 90 shafts after ten are carved and never duplicates the reward",()=>{
 const stock={arrow_shaft:10},grants=[];
 const g={featureState:{[TUTORIAL_ID]:{craftedArrows:0,claims:[],early:{shafts:true}}},world:{items:{arrow_shaft:{},feather:{},bronze_arrow_tip:{}}},inventory:{count:id=>stock[id]??0,capacityFor:()=>999,add:(id,n)=>{stock[id]=(stock[id]??0)+n;grants.push([id,n]);return true;}},player:{},notify(){}};
 const t=Object.assign(Object.create(WillowfinTutorial.prototype),{game:g});
 t.supplies("arrows"); t.supplies("arrows");
 assert.deepEqual(grants,[["arrow_shaft",90],["feather",100],["bronze_arrow_tip",100]]);
 assert.equal(stock.arrow_shaft,100);
 assert.deepEqual(t.state.claims,["arrows"]);
});
test("Puddleton counts arrows made and tops up actual supplies, not hypothetical shafts",()=>{
 const t=Object.assign(Object.create(WillowfinTutorial.prototype),{game:{featureState:{[TUTORIAL_ID]:{craftedArrows:20}}},owns:id=>id==="feather"?5:0});
 assert.deepEqual(t.arrowMaterialNeeds(),[["arrow_shaft",80],["feather",75],["bronze_arrow_tip",80]]);
});

test("the introduction action hint requires an on-screen, reachable, un-met villager",()=>{
 const person={id:"fresh-npc",type:"npc",x:4,y:5};
 const coralie={id:"tutorial-marina",type:"npc",x:7,y:5};
 const scene={tileSize:48,objects:[person,coralie]},player={x:168,y:264,facing:"right",character:{name:"Tester"}};
 let visible=true,paused=false,menuOpen=false;
 const game={scene,player,paused:()=>paused,mobile:{get menuOpen(){return menuOpen;}},
  talkTarget:s=>nearestTalkTarget(s,player),
  renderer:{firstPersonActive:false,view:{shown:true,lessonHintPosition:(_s,x,y)=>visible?{x:(x-100)/2,y:y/12}:null}}};
 const t=Object.assign(Object.create(WillowfinTutorial.prototype),{game,hint:{dataset:{},style:{setProperty(){}}}});
 t.game.featureState={[TUTORIAL_ID]:restoreTutorial({stage:"introductions",met:["already-one","already-two"]})};
 const check=()=>{t.updateHint("introductions");return !t.hint.hidden;};
 assert.equal(check(),true);
 assert.match(t.hint.textContent,/Talk \(2\/5\)/);
 assert.equal(t.lessonAnchor("introductions").x,58);
 player.facing="left";
 assert.equal(check(),false,"turning away clears the prompt");
 player.facing="right";player.x=95;
 assert.equal(check(),false,"walking beyond talk reach clears the prompt");
 player.x=168;visible=false;
 assert.equal(check(),false,"an off-screen villager must not fall back to the player");
 visible=true;paused=true;
 assert.equal(check(),false,"an open conversation hides the prompt");
 paused=false;menuOpen=true;
 assert.equal(check(),false,"the game menu hides the prompt");
 menuOpen=false;t.state.met.push(person.id);
 assert.equal(check(),false,"finishing an introduction clears that villager's action prompt");
 player.x=312;
 assert.equal(game.talkTarget(scene),coralie);
 assert.equal(check(),false,"tutorial Coralie cannot count as another introduction");
 assert.deepEqual(t.state.met,["already-one","already-two","fresh-npc"],"hint refreshes do not alter progress");
});

test("tutorial talk prompts follow the actual reachable NPC and clear on exit",async()=>{
 const {nearestTalkTarget}=await import("../rpg/script/interaction-reach.js");
 const vey={id:"tutorial-vey",type:"npc",x:5,y:2},other={id:"neighbor",type:"npc",x:4,y:2},coralie={id:"tutorial-marina",type:"npc",x:5,y:2};
 const scene={tileSize:48,objects:[vey]},p={x:100,y:120,facing:"right"};
 const renderer={view:{shown:true,lessonHintPosition:()=>({x:63,y:38})},firstPersonActive:true};
 let allowed=true;
 const game={scene,player:p,renderer,mobile:{inputKind:"xbox"},paused:()=>false,talkTarget:w=>nearestTalkTarget(w,p,()=>allowed)};
 const t=Object.assign(Object.create(WillowfinTutorial.prototype),{game,hint:{hidden:false,dataset:{},style:{setProperty(){}}}}); Object.defineProperty(t,"state",{value:restoreTutorial({stage:"introductions"})});
 for(const stage of ["magicIntro","magicReturn"]){
  for(const firstPersonActive of [true,false]){
   renderer.firstPersonActive=firstPersonActive;p.x=100;
   assert.equal(t.lessonAnchor(stage),null,"a visible Vey several tiles away is not reachable");
   p.x=205;assert.deepEqual(t.lessonAnchor(stage),{x:63,y:38});
   p.facing="left";assert.equal(t.lessonAnchor(stage),null);p.facing="right";
   allowed=false;assert.equal(t.lessonAnchor(stage),null);allowed=true;
   scene.objects=[vey,other];p.x=190;assert.equal(t.lessonAnchor(stage),null,"a closer NPC has the action");
   scene.objects=[vey];
  }
 }
 scene.objects=[coralie];p.x=205;
 t.updateHint("villageIntro");assert.equal(t.hint.hidden,false);assert.match(t.hint.textContent,/Coralie/);
 p.x=100;t.updateHint("villageIntro");assert.equal(t.hint.hidden,true);
 scene.objects=[other];p.x=155;t.updateHint("introductions");assert.equal(t.hint.hidden,false);
 t.state.met.push(other.id);t.updateHint("introductions");assert.equal(t.hint.hidden,true);
});

test("a newer Vey checkpoint survives opening and saving in the web performance build",()=>{
 for(const stage of ["magicIntro","magicPractice","magicReturn","magicComplete"]){
  const raw={version:2,stage,openingSeen:true,coralieGreeted:true,coralieBriefed:true,claims:["seeds","bronze","arcade"],magicKit:stage!=="magicIntro",magicPrize:stage==="magicComplete"};
  const w={tileSize:48,houseReturn:{x:4,y:4},width:20,height:20,tiles:Array.from({length:20},()=>"G".repeat(20)),objects:[],portals:[],regions:[]};
  const player={x:528,y:528,radius:10,character:{name:"Return Tester"},mapId:"outside"};
  const g={world:w,scene:w,player,featureState:{[TUTORIAL_ID]:raw},needsBasicGuide:false};
  const tutorial=Object.assign(Object.create(WillowfinTutorial.prototype),{game:g,arriveAtHouse(){assert.fail("a resumed newer save cannot be moved to the tutorial house");}});
  tutorial.setup();
  assert.equal(tutorial.stage,"arcadeCheckpoint");
  assert.equal(tutorial.tracksEarlyActions(),false);
  assert.equal(tutorial.freeArcade(),false);
  assert.equal(player.mapId,"outside");
  const roundTrip=restoreTutorial(JSON.parse(JSON.stringify(g.featureState[TUTORIAL_ID])));
  assert.equal(roundTrip.stage,stage);assert.equal(roundTrip.magicKit,raw.magicKit);assert.equal(roundTrip.magicPrize,raw.magicPrize);
  assert.deepEqual(roundTrip.claims,raw.claims);
  const row=tutorialJournal(g);
  assert.equal(row.status,stage==="magicComplete"?"completed":"checkpoint");
  assert.notEqual(row.startNpc,"tutorial-marina");
 }
});
