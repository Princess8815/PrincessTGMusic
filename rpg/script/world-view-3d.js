import {COACH,COACH_SIZE,coachBlocked,coachWindowBuffers} from "./passenger-coach-layout.js?v=clear-aisle-1-boarding-solid-1-coach-display-1-all-coach-doors-1";
import {expressPassengerDoorsOpen,expressPlatformSide,terminalWalkDoors,expressDoorOffset,railVestibulePoint,railDoorDepth} from "./terminal-boarding.js?v=walk-on-1-full-size-1-level-boarding-1-east-loop-1-boarding-solid-1-forecourt-1-vestibule-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {makeExpressKit,makeExpressCar,poseExpressDoors,EXPRESS_BASE,EXPRESS_CARS,EXPRESS_DOOR,EXPRESS_CLEAR_LENGTH} from "./starlight-train-exterior.js?v=coach-1-full-size-1-boarding-solid-1-vestibule-scale-1-extra-trains-1";
import {terminalExpressCarAt} from "./terminal-one-route.js?v=coach-1-graded-ribbon-1-station-sweep-1-full-size-1-level-boarding-1-station-approach-1-east-loop-1-boarding-solid-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {GroundLootView,groundLootOffset} from "./ground-loot-3d.js?v=inventory-art-1";
import {renderSpell3D} from "./spell-visuals.js?v=air-detail-1-manual-aim-1";
import {WorldTVScreen,ambientTVProjection,nearbyPoweredTV,worldTVSets} from "./tv-world-screen.js?v=tv-handoff-1-acted-scenes";
import {mountFpsCounter} from "./fps-counter.js";
import {TV_SETS,tvStateFor,tvStandbyGlass} from "./tv-sets.js?v=power-1";
import {PLATFORM_GATE,terminalGateOpen,platformGateLeaves} from "./terminal-platform-gates.js?v=fleet-1-full-size-1-east-loop-1-extra-trains-1-all-coach-doors-1";
import {mountTerminalPanel} from "./terminal-sign-panels.js";
import {stationRoomAt,centralLocal,centralTerrainOpenings,centralDeckAt,ROUTE_PLATFORM_TOP,centralLowerView,centralBlocked} from "./terminal-public-layout.js?v=station-sweep-1-full-size-1-level-boarding-1-station-approach-1-east-loop-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {drawStationServices,terminalBoardRows} from "./terminal-one-services.js?v=route-tickets-1-walk-on-1-full-size-1-level-boarding-1-persist-fare-1-east-loop-1-forecourt-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-station-fast-travel-1-boardwalk-guards-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-normal-grade-1";
import {drawStarwellBackdrop,drawStarwellBarrier} from "./starwell-art.js";
import {loomRockGeometries} from "./loom-rock-art.js";
import {LOOM_SOURCE,LOOM_RING_COLORS} from "./essence-mine-layout.js";
import {wingPerimeterTile} from "./essence-wing-art.js";
import {archiveWallTile} from "./essence-archive-architecture.js";
import {updatePrismRoom} from "./essence-prism-room-3d.js";
import {updateIronRoom} from "./essence-iron-room-3d.js";
import {essenceFallDepth} from "./player-motion.js";
import {drawPracticeYard,practiceGroundWear,PRACTICE_BOARD,PRACTICE_RINGS} from "./willowfin-practice-yard.js";
import {drawTrialWorld,buildTrialGuardian,animateTrialGuardian,trialSky,HUB_WING_ANCHORS} from "./essence-trial-world.js";
import {TRIAL_LEVER_GATES,TRIAL_LEVER_HANDLES,TRIAL_LEVER_COLORS,trialGateOpen,trialLeverOn} from "./essence-trial-puzzles.js";
import {LIBRARY,drawRuneRuin,drawWillowfinLibrary,runeTrailWear} from "./missing-rune-world.js";
import {drawSecretSkillingEntrance,drawSecretSkillingDetails} from "./secret-skilling.js";
import {updateDistantSkyline,disposeDistantSkylines} from "./distant-skyline.js";
import {regionalCityPath} from "./regional-cities.js";
import {airFallDepth,drawAirSanctuary,updateAirFocus} from "./air-sanctuary.js";
import {drawEssenceRelic} from "./essence-relic-art.js";
import {isMapSign} from "./map-signs.js";
import {outdoorParkContains,themeParkTrailPath} from "./theme-park-world.js?v=boardwalk-access-1-boardwalk-gardens-1-law-garden-1-whole-park-1-normal-grade-1-ride-queues-1-axolotl-slidewheel-1";
import {buildThemePark3D,updateThemePark3D} from "./theme-park-3d.js?v=boardwalk-access-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-normal-grade-1-axolotl-slidewheel-1";
import {drawArcaneAltarPortal,drawArcaneTrial} from "./arcane-altars.js";
import {batTrailPath,drawBatCaveDetails,buildRidgeBat,animateRidgeBat} from "./mountain-bat-cave.js";
import {starlightPosterPose,paintStarlightPoster,loadStarlightPosterLogo} from "./starlight-poster.js?v=starlight-poster-times-1";
import {cellarAnchors,drawCellarTile,drawCellarDoor,drawCellarKey,drawCellarClue,drawCellarSconce,drawCellarExit,cellarSconcePose} from "./cellar-models-3d.js?v=rat-cellar-clues-1";
import {hockeyPlayfield} from "./air-hockey-art.js";
import {HOCKEY_GOAL,HOCKEY_WIDTH} from "./air-hockey.js";
import {MOONLIGHT_CLAW} from "./moonlight-claw.js";
import {buildMoonlightCabinet,updateMoonlightCabinet,addMoonlightFurniture} from "./moonlight-claw-3d.js";
import {ARCADE_DIVIDER_ROW,ARCADE_DIVIDER_DOORS,BOWLING_LOBBY_START,PRIZE_COUNTER_BACK,arcadeGlassDoorFrame,arcadeGlassDoorOpening,arcadeGlassLeafOffset} from "./arcade-divider-layout.js";
import {isLoungeGame,POOL,DART_Y,DART_Z} from "./lounge-games.js";
import {buildLoungeMachine,updateLoungeSurface} from "./lounge-3d.js";
import {isBallCabinet,SKEE_RINGS,SKEE_CUPS,HOOP,skeeHeight,SKEE_TILT,SKEE_SCALE,SKEE_R,SKEE_ROOF,hoopSeconds} from "./arcade-ball-cabinets.js";
import {paintCabinetDisplay,paintCabinetSurface} from "./arcade-ball-details.js";
import {LIGHT_COUNT,lightIndex,currentLight,lightDisplay} from "./light-chase.js";
import {isScreenGame,drawAttractScreen} from "./arcade-attract.js";
import {PUSHER_COLORS,pusherFront} from "./coin-pusher.js";
import {paintWheel,wheelSurfaceGeometry,WHEEL_RADIUS,WHEEL_ARC,WHEEL_CENTER_Z,WHEEL_IDLE_ANGLE} from "./ticket-wheel.js";
import {HALL,laneX,hallX,hallZ,ballColor,RETURN_SECONDS} from "./bowling-hall.js";
import {BOWL_SCALE,BOWL_LANE_SPACING,bowlingScoreboard} from "./arcade-bowling.js";
import {railTunnelCuts} from "./railway.js";
import {liveTrains} from "./railway-service.js?v=fleet-1-coach-1-full-size-1-level-boarding-1-east-loop-1-boarding-solid-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {drawRail,drawStationInterior,makeTrackRibbonMesh} from "./railway-models.js?v=graded-ribbon-1-station-sweep-1-boardwalk-access-1";
import {drawTerminalOne,drawTerminalCarriage,coachStationDisplay,paintCoachStationDisplay} from "./terminal-one-art.js?v=fleet-1-station-sweep-1-walk-on-1-full-size-1-level-boarding-1-clear-aisle-1-station-approach-1-boarding-solid-1-forecourt-1-vestibule-1-extra-trains-1-coach-display-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {arcadeStationLayout} from "./arcade-station-layout.js";
import {visibleHeldItem} from "./archery.js";
import {OUTDOOR_MONSTER_RENDER_TILES} from "./archery.js";
import {travelDoorFrame,reciprocalDoor,doorLink,doorLocal,isTravelDoor,doorOpenFraction} from "./house.js?v=door-flow-1";
import {plantModel} from "./plant-visuals.js";
import {climbPose,swimPose} from "./character-rig-3d.js";
import {roomCode,roomWall,roomWet,drawRoomWall,roomWaterGeometry,drawPoolLadder,drawRoomStairs,drawRoomDoor} from "./room-terrain.js";
import {drawFungus} from "./deep-mine-fungi.js";
import {drawArenaTile} from "./deep-mine-arenas.js";
import {deepWaterfallGeometry} from "./deep-mine-layout.js";
import {drawDeepCaveTile,drawDeepGate,deepGateProgress,drawDeepDescent,deepCaveColor,deepStairCut} from "./deep-mine-scenery.js";
import {buildDeepCreature,animateDeepCreature,deepModel} from "./deep-mine-models.js";
import {BLAST_HALF_WIDTH,WAVE_HALF_WIDTH} from "./bat-sonic.js";
import {buildKnight,animateKnight} from "./knight-rig.js";
import {cutExcavations,excavationMesh,drawExcavation,drawMountainMine,caveShellMesh,caveRoofHeight,drawCaveExit} from "./custom-mine-render.js";
import {pitAt,mineCut,mineCutAt,moduleOpen} from "./custom-mines.js";
import {drawLandscape,landscapeAt} from "./landscape-assets.js";
import {isMineShaft,shaftAt,shaftOpening,SHAFT_DEPTH,cutShaftTriangles,drawMineShaft,drawMineShaftExit} from "./mine-shaft.js";
import {drawPlacedMine} from "./world-assets.js?v=forecourt-1-vestibule-scale-1-extra-trains-1";
import {isGroveMineEntrance,drawGroveMineEntrance} from "./grove-mine-entrance.js";
import {groveShopFoundation} from "./grove-shop-site.js";
import {CampfireView} from "./campfire-3d.js?v=visible-light-1";
import {drawAshPile} from "./campfire.js";
import {FISHING_DOCK,onFishingDock,drawFishingDock} from "./fishing-dock.js";
import {SPRING,drawWillowfinSpring} from "./willowfin-headwaters.js";
import {ESCAPE_LADDERS,drawEscapeLadder} from "./escape-ladders.js";
import {buildingFrame,rotatedAdder} from "./asset-rotation.js";
import {isMineRail,isMineProp,drawMineRail,drawMineProp} from "./mine-props.js";
import {drawRuneOreBoulder,updateEssenceArt} from "./essence-mine-3d.js";
import {ESSENCE_ORE} from "./essence-mine.js";
import {rockGeometries,drawNaturalRock} from "./rock-model-3d.js";
import {pathAt,resourceRotation,PATH_PRESETS} from "./world-assets.js?v=forecourt-1-vestibule-scale-1-extra-trains-1";
import {exteriorLayouts,exteriorLayout,drawExteriorFoundation,exteriorDoor} from "./building-access-3d.js";
import {terrainWindow,nearSceneryAnchor,sceneState,terrainState,renderTiles,graphicsScale,observeFrame,terrainStreamBudget,outdoorRenderBudget,CHUNK_SIZE,refreshFarmPreview,sceneryTileBlockers,updateRenderRelief,outdoorRelief,shouldRefreshSunShadow} from "./render-budget.js?v=outdoor-relief-1";
import {createWaterField,waterMeshData,WATER_SUBDIVISIONS} from "./water-system-3d.js";
import {slimeJiggle} from "./mountain-terrain.js";
import {addFirstPersonHand,addCompactRightHand,syncLeftHand,rightHandPose} from "./first-person-hands-3d.js?v=short-fingers-1";
import {heldGeometry,heldModel,heldType,supplyLabelNeeded,bowDimensions,bowStringSegments} from "./held-items-3d.js?v=swept-blades-1";
import {constructionMaterials,constructionSitePose,constructionReadout,constructionReadoutLines,paintConstructionReadout,unfinishedSites} from "./construction-materials-3d.js";
import {buildingSign,merchantSign,facadeSignPose,paintSign} from "./shop-signs-3d.js";
import {furnitureModel} from "./furniture-3d.js";
import {addFurniturePrefab,addDevImportedAsset} from "./asset-prefab-3d.js";
import {facadeDoorFinish,matchedDoorFinish} from "./door-finish-3d.js";
import {ARCADE_FACADE,BANK_DOOR,buildingStyle,architectureDetails,interiorStyle,roomTile,roomDetails} from "./building-style-3d.js?v=matching-bank-door-1";
import {interiorShell,interiorWall,enclosedBuilding,interiorBase,roomPalette,CEILING_HEIGHT,boundaryDoor,linkedRoomTransform,safeCameraPosition,viewClearFraction} from "./interior-shell-3d.js?v=matching-doors-2";
import {townHallDetails} from "./town-hall-3d.js";
import {bridgeTileModel} from "./bridge-3d.js";
import {reservoirDamTile} from "./moonmere-reservoir.js";
import {shadowTexture,createContactShadow,positionContactShadow} from "./contact-shadows-3d.js";
import {buildRig,applyGait,gaitPose,updateGait,smoothFacing} from "./character-rig-3d.js";
import {entranceKind,caveModel,isSlimeBurrow,slimeBurrowDiscovered,slimeHoleColor} from "./dungeon-approach.js";
import {smoothHeight,blendWeights,landscapeNoise,terrainData,createSurfaceGeometry,surfaceMaterials,grassGeometry,visualElevation,reliefShade,groundHeight,baseGroundHeight,walkHeight,slopeAt} from "./landscape-3d.js?v=station-approach-1-east-loop-1-forecourt-1-vestibule-scale-1-extra-trains-1-boardwalk-access-1-boardwalk-guards-1-normal-grade-1";
import {treeModel,treeCanopyGeometry,sceneryModel,visualNoise,equippedVisuals,armorModel} from "./world-art-3d.js";
import {WorldRenderer} from "./renderer.js?v=central-crops-1-farm-assets-1-spell-fx-1-air-detail-1-loot-art-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-normal-grade-1";
import {farmTargets,cropDefs} from "./farming.js?v=central-crops-farm-assets-1";
import {bladePose,SWING_MS,CONTACT_START,CONTACT_END} from "./melee-contact.js";
import {FURNITURE,PLANS,stage} from "./construction.js";
import {slamPose,SLAM_RADIUS} from "./boss-slam.js";
import {blocksViewAboveGround} from "./world.js?v=reward-art-1-catalog-art-2-pc-art-3-rail-pass-1-clear-aisle-1-station-approach-1-boarding-solid-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-normal-grade-1-ride-queues-1-axolotl-slidewheel-1";

export const DEFAULT_CAMERA_MODE="first";
export const CAMERA_MODES=["first","third"];
const MODE_KEY="rpg-camera-mode-v2",THREE_URL=new URL("../vendor/three/three.module.min.js",import.meta.url).href;
export const PERSPECTIVES=[...CAMERA_MODES];
export function normalizeCameraMode(mode){return CAMERA_MODES.includes(mode)?mode:DEFAULT_CAMERA_MODE;}
export const CAMERA_NAMES={top:"Top-down",third:"Third person",first:"First person",classic:"Classic 2D"};
export function nextPerspective(mode){return PERSPECTIVES[(PERSPECTIVES.indexOf(mode)+1)%PERSPECTIVES.length];}
export function cameraFacing(yaw){return Math.abs(Math.sin(yaw))>Math.abs(Math.cos(yaw))?Math.sin(yaw)>0?"right":"left":Math.cos(yaw)>0?"up":"down";}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const colors={G:0x688852,L:0x597d46,P:0xcab38b,W:0x559fc3,B:0xb18a54,".":0xbf986e,D:0xcdb28d,"#":0x766d63,":":0x837e73,"=":0x8a8176,"^":0x8a9086,"|":0x9a927e,"!":0xc2ab76,"?":0xc2ab76,"@":0xdfc588,"~":0xdce8ec,"%":0x758b56,"F":0x9b926f,H:0x9b926f,"♠":0x8f6945,"♣":0x8f6945,"♥":0x8f6945,"♦":0x8f6945};
const color=(v,otherwise)=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:otherwise;
const facingYaw=f=>({up:Math.PI,down:0,left:-Math.PI/2,right:Math.PI/2})[f]??0;
export function cameraPitch(mode,pitch){const limit=mode==="first"?Math.PI/2-.001:.65;return clamp(Number.isFinite(pitch)?pitch:0,-limit,limit);}
export function cameraPose(mode,yaw,pitch,x,y,z,aspect=1){
 pitch=cameraPitch(mode,pitch);yaw=Number.isFinite(yaw)?yaw:0;
 const s=Math.sin(yaw),c=Math.cos(yaw),forward=[s,0,-c];
 if(mode==="first"){const height=1.05;return {position:[x,y+height,z],target:[x+s*Math.cos(pitch)*10,y+height+Math.sin(pitch)*10,z-c*Math.cos(pitch)*10]};}
 const dist=mode==="top"?18:4.3,angle=mode==="top"?clamp(1.30+pitch,.65,1.54):clamp(.42+pitch,.13,1.14),h=mode==="top"?0:.72;
 return {position:[x-s*dist*Math.cos(angle),y+h+dist*Math.sin(angle),z+c*dist*Math.cos(angle)],target:[x,y+h,z],forward,aspect};
}
// Bounds in render-target pixels. If a corner crosses the near plane, keep
// the whole target rather than risking a clipped doorway at the threshold.
export function doorRenderBounds(points,width,height,near=.025){
 if(points.every(p=>p[2]<=near))return null;
 if(points.some(p=>p[2]<=near))return [0,0,width,height];
 let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
 for(const [x,y,w] of points){left=Math.min(left,x/w);right=Math.max(right,x/w);bottom=Math.min(bottom,y/w);top=Math.max(top,y/w);}
 if(left>=1||right<=-1||bottom>=1||top<=-1)return null;
 const x=clamp(Math.floor((left+1)*width*.5)-2,0,width),y=clamp(Math.floor((bottom+1)*height*.5)-2,0,height);
 const endX=clamp(Math.ceil((right+1)*width*.5)+2,0,width),endY=clamp(Math.ceil((top+1)*height*.5)+2,0,height);
 return [x,y,endX-x,endY-y];
}
export class WorldView extends WorldRenderer{
 constructor(canvas){
  super(canvas);this.yaw=0;this.pitch=0;this.mode=DEFAULT_CAMERA_MODE;this.generation=0;this.mobileDevice=matchMedia("(pointer: coarse)").matches||((navigator.maxTouchPoints??0)>0&&!matchMedia("(any-pointer: fine)").matches);
  try{const saved=localStorage.getItem(MODE_KEY);this.mode=normalizeCameraMode(saved);if(saved!==this.mode)localStorage.setItem(MODE_KEY,this.mode);}catch{}
  this.setting=document.getElementById("rpg-camera-mode");this.status=document.getElementById("rpg-camera-status");
  this.cameraButtons=[...document.querySelectorAll("[data-rpg-camera]")];this.hudStatus=document.getElementById("rpg-camera-hud-status");this.crosshair=document.getElementById("rpg-camera-crosshair");
  this.qualitySetting=document.getElementById("rpg-graphics-quality");this.perfLabel=document.getElementById("rpg-performance");this.quality="auto";try{const q=localStorage.getItem("rpg-graphics-quality");if(["auto","low","balanced","high"].includes(q))this.quality=q;}catch{}this.qualitySetting.value=this.quality;this.qualitySetting.onchange=()=>{this.quality=this.qualitySetting.value;try{localStorage.setItem("rpg-graphics-quality",this.quality);}catch{}};this.setting.value=this.mode;this.setting.onchange=()=>this.setMode(this.setting.value);for(const b of this.cameraButtons)b.onclick=()=>this.setMode(b.dataset.rpgCamera);document.getElementById("rpg-camera-retry").onclick=()=>this.setMode(normalizeCameraMode(this.mode));this.syncCameraUI();
  this.fpsCounter=mountFpsCounter(document.getElementById("rpg-show-fps"),document.getElementById("rpg-fps-counter"));
  document.getElementById("rpg-camera-reset").onclick=()=>{this.yaw=this.pitch=0;};
  canvas.addEventListener("pointerdown",e=>{if(!this.editorMouse?.()||this.mode==="classic"||e.pointerType!=="mouse"||e.button!==2)return;e.preventDefault();this.drag={x:e.clientX,y:e.clientY,id:e.pointerId};try{canvas.setPointerCapture(e.pointerId);}catch{}});
  canvas.addEventListener("pointermove",e=>{if(!this.editorMouse?.()||this.drag?.id!==e.pointerId)return;this.yaw+=(e.clientX-this.drag.x)*.006;this.pitch=cameraPitch(this.mode,this.pitch-(e.clientY-this.drag.y)*.005);this.drag.x=e.clientX;this.drag.y=e.clientY;});
  for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,()=>{this.drag=null;});
  const releaseDrag=()=>{const id=this.drag?.id;this.drag=null;if(id!==undefined&&canvas.hasPointerCapture?.(id))try{canvas.releasePointerCapture(id);}catch{}};window.addEventListener("blur",releaseDrag);document.addEventListener("visibilitychange",releaseDrag);
  canvas.addEventListener("contextmenu",e=>{if(this.mode!=="classic")e.preventDefault();});
  if(this.mode!=="classic"&&!this.mobileDevice)void this.load();
 }
 get movementYaw(){return this.mode!=="classic"&&this.view?.shown?this.yaw:0;}
 get firstPersonActive(){return this.mode==="first"&&!!this.view?.shown;}
 syncCameraUI(){this.setting.value=this.mode;for(const b of this.cameraButtons){b.setAttribute("aria-pressed",String(b.dataset.rpgCamera===this.mode));}this.crosshair.hidden=!this.firstPersonActive;}
 setStatus(message,kind="ready"){this.status.textContent=message;this.hudStatus.textContent=message;this.hudStatus.dataset.state=kind;this.hudStatus.hidden=kind==="ready";document.getElementById("rpg-camera-retry").hidden=kind!=="error";}

 setMode(mode){if(this.railCameraLock&&mode!=="first"||!CAMERA_MODES.includes(mode))return;if(mode!==this.mode){if(["third","first"].includes(mode)&&!["third","first"].includes(this.mode)&&this.lastPlayerFacing)this.yaw=({up:0,right:Math.PI/2,down:Math.PI,left:-Math.PI/2})[this.lastPlayerFacing]??this.yaw;this.mode=mode;this.pitch=0;}try{localStorage.setItem(MODE_KEY,mode);}catch{}if(mode==="classic"){this.view?.hide();this.setStatus("Original 2D graphics");}else if(this.view){this.setStatus(CAMERA_NAMES[mode]+" · 3D ready");}else void this.load();this.syncCameraUI();}
 cycleMode(){this.setMode(nextPerspective(this.mode));}
 cameraFacing(){return cameraFacing(this.yaw);}
 mouseLook(yaw,pitch){this.yaw=(this.yaw+yaw)%(Math.PI*2);this.pitch=cameraPitch(this.mode,this.pitch+pitch);}
 get cameraAvailable(){return !!this.view?.shown;}
 look(x,y,dt){if(this.mode==="classic")return;this.yaw=(this.yaw+x*2.4*dt)%(Math.PI*2);this.pitch=cameraPitch(this.mode,this.pitch-y*1.6*dt);}
 async load(){if(this.view||this.loading3D)return;this.loading3D=true;this.loadAttempted=true;this.setStatus("Loading local 3D engine…","loading");
  try{const T=await import(THREE_URL);if(this.mode==="classic")return;this.view=new ThreeWorld(T,this.canvas,()=>this.fail("WebGL context lost"),this.mobileDevice);this.setStatus(CAMERA_NAMES[this.mode]+" · 3D ready");}
  catch(e){console.warn("3D graphics unavailable",e);if(this.mode!=="classic")this.fail(e?.message??"WebGL initialization failed");}
  finally{this.loading3D=false;}
 }
 fail(message){const old=this.view;this.view=null;try{old?.dispose();}catch(e){console.warn("3D cleanup",e);this.canvas.classList.remove("rpg-world-overlay");}this.syncCameraUI();this.setStatus("3D unavailable: "+String(message).slice(0,180)+". Showing 2D temporarily. Select a camera to retry.","error");}
 publishFps(time,render3D){
  if(!this.fpsCounter?.enabled){this.fallbackFps=null;return;}
  if(render3D){this.fallbackFps=null;this.fpsCounter.sample(this.view?.frameStats?.fps);return;}
  const state=this.fallbackFps??={};
  observeFrame(state,time,"fixed");this.fpsCounter.sample(state.fps);
 }
 draw(world,player,time,weather=null,combatTime=0){
  this.lastPlayerFacing=player.facing;if(this.mobileDevice&&!this.loadAttempted){this.loadAttempted=true;setTimeout(()=>void this.load(),0);}if(this.mode==="classic"||!this.view){this.view?.hide();this.crosshair.hidden=true;this.publishFps(time,false);return super.draw(world,player,time,weather,combatTime);}
  try{this.resize();this.view.worldSource=this.worldSource;this.view.draw(world,player,time,weather,combatTime,this.mode,this.yaw,this.pitch,this.width,this.height,this.dpr,this.mobileDevice&&this.quality==="auto"?"low":this.quality);this.publishFps(time,true);if(this.view.performanceText&&this.perfLabel.textContent!==this.view.performanceText)this.perfLabel.textContent=this.view.performanceText;this.crosshair.hidden=!!player.arcadePlay||this.mode!=="first"&&!this.canvas.closest(".rpg-mouselook");
   const c=this.ctx;c.setTransform(this.dpr,0,0,this.dpr,0,0);c.clearRect(0,0,this.width,this.height);if(!player.devEditing)this.drawCriticalVitals(c,this.width,this.height,player.stats,time,world.dungeon);
  }catch(e){console.warn("3D render failed",e);this.fail(e?.message??"3D rendering failed");this.publishFps(time,false);super.draw(world,player,time,weather,combatTime);}
 }
}
export class ThreeWorld{
 constructor(T,canvas,onLost,mobile=false){
  this.mobile=mobile;this.T=T;this.canvas=canvas;this.renderer=new T.WebGLRenderer({antialias:!mobile,alpha:false,powerPreference:mobile?"low-power":"high-performance"});this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15;this.renderer.shadowMap.enabled=!mobile;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.needsUpdate=true;this.frameStats={scale:1};this.terrainChunks=new Map();this.sceneCaches=new Map();this.cacheFields=["staticRoot","terrainRoot","doorRoot","signRoot","doorPanels","stationPlatformGates","arcadeGlassDoors","moonlightCabinets","deepGatePanel","deepExitGatePanel","signMaterials","attractScreens","lightMachines","ballMachines","terrainChunks","terrainWindowKey","terrainWindow","terrainBrushRevision","terrainBrushMap","terrainPending","horizonGroup","horizonKey","terrainWorld","terrainStamp","terrainTiles","lastPathRevision","lastWorld","lastMode","lastRailCarIndex","lastTile","lastBuild","lastStateCheck","lastFlying","lastRelief","sceneryStamp","cachedTerrainStamp"];
  this.dom=this.renderer.domElement;this.dom.className="rpg-world-3d";this.dom.hidden=true;this.dom.setAttribute("aria-hidden","true");canvas.before(this.dom);
  this.dom.addEventListener("webglcontextlost",e=>{e.preventDefault();onLost();});
  this.scene=new T.Scene();this.scene.background=new T.Color(0xaac9db);this.scene.fog=new T.Fog(0xaac9db,11,25);
  this.perspective=new T.PerspectiveCamera(65,1,.025,160);this.orthographic=new T.OrthographicCamera(-10,10,10,-10,.05,100);
  this.ambient=new T.HemisphereLight(0xe9f7ff,0x72745e,2.1);this.sun=new T.DirectionalLight(0xffefce,2);this.sun.position.set(-8,13,5);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);Object.assign(this.sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.5,far:48});this.sun.shadow.camera.updateProjectionMatrix();this.sun.shadow.bias=-.0004;this.sun.shadow.normalBias=.012;this.sun.shadow.radius=2;this.scene.add(this.ambient,this.sun,this.sun.target);this.furnaceLight=new T.PointLight(0xff7629,0,5,2);this.scene.add(this.furnaceLight);this.furnaceLight.visible=false;this.mineLights=Array.from({length:4},()=>{const light=new T.PointLight(0xffb957,0,5.5,2);light.visible=false;this.scene.add(light);return light;});this.campfires=new CampfireView(T,this.scene);
  this.doorRoot=new T.Group();this.scene.add(this.doorRoot);this.doorPanels=[];this.arcadeGlassDoors=[];this.moonlightCabinets=[];this.staticRoot=new T.Group();this.farmMarkerRoot=new T.Group();this.scene.add(this.farmMarkerRoot);this.terrainRoot=new T.Group();this.dynamicRoot=new T.Group();this.shadowRoot=new T.Group();this.scene.add(this.staticRoot,this.terrainRoot,this.shadowRoot,this.dynamicRoot);this.contactShadowTexture=shadowTexture(T);this.previewRoot=new T.Group();this.scene.add(this.previewRoot);this.previewMaterials=new Map();this.signRoot=new T.Group();this.scene.add(this.signRoot);this.signGeometry=new T.PlaneGeometry(1,1);this.signMaterials=new Map();
  this.geo={box:new T.BoxGeometry(1,1,1),ball:new T.SphereGeometry(.5,20,14),...rockGeometries(T),...loomRockGeometries(T),"loom-seal":new T.RingGeometry(.476,.5,64),leaf:new T.IcosahedronGeometry(.5,1),"tree-crown":treeCanopyGeometry(T),grass:grassGeometry(T),cone:new T.ConeGeometry(.5,1,12),cylinder:new T.CylinderGeometry(.5,.5,1,12),branch:new T.CylinderGeometry(.26,.5,1,10),shade:new T.CylinderGeometry(.30,.5,1,20),roof:new T.CylinderGeometry(0,Math.SQRT1_2,1,4,1,false,Math.PI/4),ring:new T.RingGeometry(.43,.5,28),circle:new T.CircleGeometry(.5,28)};
  const shield=new T.Shape();shield.moveTo(-.5,.43);shield.quadraticCurveTo(0,.55,.5,.43);shield.lineTo(.45,-.02);shield.quadraticCurveTo(.32,-.31,0,-.5);shield.quadraticCurveTo(-.32,-.31,-.45,-.02);shield.closePath();this.geo.shield=new T.ExtrudeGeometry(shield,{depth:1,bevelEnabled:false,curveSegments:8});this.geo.shield.translate(0,0,-.5);
  const wing=new T.Shape();wing.moveTo(-.5,.04);wing.quadraticCurveTo(-.20,.48,.5,.26);wing.lineTo(.42,-.40);wing.quadraticCurveTo(.22,-.14,.10,-.42);wing.quadraticCurveTo(-.02,-.12,-.18,-.38);wing.quadraticCurveTo(-.30,-.09,-.5,.04);wing.closePath();this.geo["deep-wing"]=new T.ExtrudeGeometry(wing,{depth:.035,bevelEnabled:false,curveSegments:6});this.geo["deep-wing"].rotateX(-Math.PI/2);
  this.geo.bush=new T.SphereGeometry(.5,16,12);Object.assign(this.geo,heldGeometry(T));this.materials=new Map();this.handMaterials=new Map();this.supplyLabelMaterials=new Map();this.labels=new Map();this.entities=new Map();this.tmp=new T.Object3D();this.tint=new T.Color();this.surface=surfaceMaterials(T);this.batchMaterial=new T.MeshStandardMaterial({color:0xffffff,roughness:.84,map:this.surface.detail});this.loomStoneMaterial=new T.MeshStandardMaterial({color:0xffffff,roughness:.94,vertexColors:true,map:this.surface.detail});this.floorMarkMaterial=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide});this.fireMaterial=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});this.batches=new Map();
  this.initPortalView();
  this.hand=new T.Group();this.perspective.add(this.hand);this.scene.add(this.perspective);this.hand.visible=false;this.weatherPositions=new Float32Array(300*3);const bg=new T.BufferGeometry();bg.setAttribute("position",new T.BufferAttribute(this.weatherPositions,3));this.rain=new T.Points(bg,new T.PointsMaterial({color:0xcdeeff,size:.035,transparent:true,opacity:.8}));this.rain.frustumCulled=false;this.rain.visible=false;this.scene.add(this.rain);
 }
 hide(){this.captureTVProjection=null;this.worldTV?.clear();this.shown=false;this.dom.hidden=true;this.canvas.classList.remove("rpg-world-overlay");}
 show(){if(this.shown)return;this.shown=true;this.dom.hidden=false;this.canvas.classList.add("rpg-world-overlay");}
 dispose(){this.worldTV?.dispose();this.worldTV=null;disposeDistantSkylines(this);this.trainRoot?.removeFromParent();this.trainModels?.clear();this.clearPusherVisuals();this.clearHallVisuals();this.clearArcadeSurface();this.disposePortalView();this.campfires.dispose();this.meleeTrail?.geometry.dispose();this.meleeTrail?.material.dispose();for(const fx of this.meleeImpactPool??[])for(const sprite of [fx.flash,fx.number]){sprite.material.map.dispose();sprite.material.dispose();}this.hide();this.dom.remove();this.clearStatic();this.clearTerrain();this.clearFarmMarkers();for(const e of this.entities.values()){this.removeEntity(e);e.marker?.material.dispose();}this.groundLootView?.dispose();this.groundLootView=null;for(const g of this.firstPersonHandBodies?.values()??[])g.dispose();for(const g of Object.values(this.geo))g.dispose();for(const m of this.materials.values())m.dispose();for(const m of this.handMaterials.values())m.dispose();for(const m of this.supplyLabelMaterials.values()){m.map?.dispose();m.dispose();}this.batchMaterial.dispose();this.railRibbonMaterial?.dispose();this.loomStoneMaterial.dispose();this.distantGroundMaterial?.dispose();this.floorMarkMaterial.dispose();this.fireMaterial.dispose();this.contactShadowTexture.dispose();this.signRoot.clear();this.signGeometry.dispose();for(const m of this.signMaterials.values()){m.map?.dispose();m.dispose();}this.signMaterials.clear();for(const m of this.previewMaterials.values())m.dispose();for(const key of ["ground","water","caveWater","cascade","foliage","grass","plant","detail"])this.surface[key].dispose();this.trialSky?.geometry.dispose();this.trialSky?.material.dispose();this.prismCrystalMaterial?.dispose();this.sun.shadow.map?.dispose();this.rain.geometry.dispose();this.rain.material.dispose();this.renderer.dispose();}
 material(c,finish="skin"){const key=c+":"+finish;if(!this.materials.has(key))this.materials.set(key,new this.T.MeshStandardMaterial({color:c,emissive:finish==="emissive"?c:0x000000,emissiveIntensity:finish==="emissive"?1.7:0,roughness:finish==="metal"?.34:finish==="gloss"?.18:finish==="leather"?.86:finish==="cloth"?.96:.66,metalness:finish==="metal"?.52:0}));return this.materials.get(key);}
 piece(group,type,c,x,y,z,w,h,d,ry=0,rz=0,finish="skin"){const m=new this.T.Mesh(this.geo[type],this.material(c,finish));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(0,ry,rz);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;}
 add(type,c,x,y,z,w,h,d,ry=0,rz=0,rx=0,assetYaw=0,plantRoot=null){if(![x,y,z,w,h,d].every(Number.isFinite))return;const key=plantRoot?"plant-"+type:type;let rows=this.batches.get(key);if(!rows)this.batches.set(key,rows=[]);rows.push([c,x,y,z,w,h,d,ry,rz,rx,assetYaw,plantRoot]);}
 clearStatic(keep=null){for(const m of [...this.staticRoot.children]){if(m===keep)continue;this.staticRoot.remove(m);if(m.userData.plantGeometry||m.userData.ownedRailRibbon)m.geometry.dispose();m.dispose?.();}}
 disposeTerrainGroup(group){group.traverse(m=>{if(m.userData.ownedGeometry)m.geometry.dispose();});group.removeFromParent();}
 clearTerrain(){for(const group of [...this.terrainRoot.children])this.disposeTerrainGroup(group);this.terrainChunks.clear();this.terrainWindowKey=null;this.terrainWindow=null;this.terrainPending=[];this.horizonGroup=null;this.horizonKey=null;}
 clearFarmMarkers(){for(const mesh of [...this.farmMarkerRoot.children]){mesh.removeFromParent();mesh.dispose?.();}this.farmMarkerKey=null;}
 updateFarmMarkers(w,p,time){if(!refreshFarmPreview(this.farmPreviewProbe??={},w,p,time))return;const targets=farmTargets(w,p),key=targets.map(f=>f.x+","+f.y).join(";");if(this.markerWorld===w&&this.farmMarkerKey===key)return;this.clearFarmMarkers();this.markerWorld=w;this.farmMarkerKey=key;if(!targets.length)return;const mesh=new this.T.InstancedMesh(this.geo.ring,this.floorMarkMaterial,targets.length);for(let i=0;i<targets.length;i++){const f=targets[i],x=f.x+.5,z=f.y+.5;this.tmp.position.set(x,this.height(w,x,z)+.075,z);this.tmp.scale.set(.9,.9,1);this.tmp.rotation.set(-Math.PI/2,0,0);this.tmp.updateMatrix();mesh.setMatrixAt(i,this.tmp.matrix);mesh.setColorAt(i,this.tint.set(0x9bff9e));}mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();this.farmMarkerRoot.add(mesh);}
 flush(keep=null){
  this.clearStatic(keep);
  for(const [type,rows] of this.batches){
   const T=this.T,plant=type.startsWith("plant-"),glow=type.startsWith("glow-"),ceiling=type==="ceiling-box",stationGlass=type==="station-glass",railDetail=type==="rail-detail-box",baseType=plant?type.slice(6):glow?type.slice(5):ceiling||stationGlass||railDetail?"box":type,foliage=type==="leaf"||type==="tree-crown"||type==="bush",mark=["ring","circle"].includes(type);
   const geometry=stationGlass?this.signGeometry:plant?this.geo[baseType].clone():this.geo[baseType];
   if(plant)geometry.setAttribute("plantRoot",new T.InstancedBufferAttribute(new Float32Array(rows.flatMap(row=>row[11])),3));
   if(stationGlass&&!this.stationGlass)this.stationGlass=new T.MeshBasicMaterial({transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,color:0x91a5ae});
   const m=new T.InstancedMesh(geometry,stationGlass?this.stationGlass:plant?this.surface.plant:glow?this.fireMaterial:mark?this.floorMarkMaterial:type==="grass"?this.surface.grass:foliage?this.surface.foliage:type.startsWith("loom-rock-")?this.loomStoneMaterial:this.batchMaterial,rows.length);
   m.userData.plantGeometry=plant;m.castShadow=!stationGlass&&!railDetail&&!ceiling&&!glow&&!mark&&type!=="grass"&&type!=="bush";m.receiveShadow=!stationGlass&&!railDetail&&!glow&&!mark;
   for(let i=0;i<rows.length;i++){const [c,x,y,z,w,h,d,ry,rz,rx,assetYaw]=rows[i];this.tmp.position.set(x,y,z);this.tmp.scale.set(w,h,d);this.tmp.rotation.set(rx,ry,rz);if(stationGlass){if(w<=h&&w<=d){this.tmp.rotateY(Math.PI/2);this.tmp.scale.set(d,h,1);}else if(h<=d){this.tmp.rotateX(Math.PI/2);this.tmp.scale.set(w,d,1);}else this.tmp.scale.set(w,h,1);}if(assetYaw)this.tmp.rotateOnWorldAxis(this.assetAxis??=new T.Vector3(0,1,0),assetYaw);this.tmp.updateMatrix();m.setMatrixAt(i,this.tmp.matrix);m.setColorAt(i,this.tint.set(c));}
   m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();if(plant&&m.boundingSphere)m.boundingSphere.radius+=.5;this.staticRoot.add(m);
  }this.batches.clear();
  if(this.railPositions?.length){
   this.railRibbonMaterial??=new this.T.MeshStandardMaterial({vertexColors:true,roughness:.64,side:this.T.DoubleSide});
   this.staticRoot.add(makeTrackRibbonMesh(this.T,this.railRibbonMaterial,this.railPositions,this.railColors));
   this.railPositions.length=this.railColors.length=0;
  }
 }
 tile(w,x,z){return w.visualTile?.(x,z)??w.tiles?.[z]?.[x];}
 rawHeight(w,x,z){return visualElevation(w.elevationAt?.(x,z)??w.elevation??0,w.id==="outside");}
 height(w,x,z){return groundHeight(w,x,z);}
 terrain(w,px,pz,r,stamp,flying=false){
 const visualTiles=renderTiles(w);if(this.terrainWorld!==w||this.terrainStamp!==stamp||this.terrainTiles!==visualTiles){this.clearTerrain();this.terrainWorld=w;this.terrainStamp=stamp;this.terrainTiles=visualTiles;}
 const previous=this.terrainWindow,win=terrainWindow(px,pz,r,previous);
 const windowKey=win.key+"|"+flying,changed=previous!==win||this.terrainWindowKey!==flying;
 const dirty=w.terrainDirtyChunks,revision=w.terrainRevision??0,pathRevision=w.pathRevision??0;
 const brushChanged=dirty!==this.terrainBrushMap||revision!==this.terrainBrushRevision;
 if(!changed&&!brushChanged&&!this.terrainPending?.length&&this.lastPathRevision===pathRevision&&(this.prewarming||this.horizonKey===windowKey))return;
 this.terrainWindow=win;this.terrainBrushMap=dirty;this.terrainBrushRevision=revision;
 if(changed){this.terrainWindowKey=flying;this.terrainPending=win.chunks.filter(c=>!this.terrainChunks.has(c.key));}
 const {wanted}=win,pending=this.terrainPending??[];
 if(dirty?.size&&(changed||brushChanged))for(const c of win.chunks){const group=this.terrainChunks.get(c.key),rev=w.terrainDirtyChunks?.get(c.key)??0;if(group&&(group.userData.brushRevision??0)!==rev&&!pending.some(p=>p.key===c.key))pending.push(c);}
 if(pending.length>1)pending.sort((a,b)=>(a.x+4-px)**2+(a.z+4-pz)**2-((b.x+4-px)**2+(b.z+4-pz)**2));
 // Keep the previous terrain visible while streaming new edge chunks.
 const centerKey=Math.floor(px/CHUNK_SIZE)+","+Math.floor(pz/CHUNK_SIZE);
 const warm=this.terrainChunks.has(centerKey);
 const count=terrainStreamBudget(pending.length,warm,{prewarming:this.prewarming,mobile:this.mobile,flying});
 const started=performance.now();
 for(let i=0;i<count&&pending.length;i++){if(i>0&&warm&&performance.now()-started>=4)break;const c=pending.shift();const previous=this.terrainChunks.get(c.key),rev=w.terrainDirtyChunks?.get(c.key)??0;if(previous&&(previous.userData.brushRevision??0)===rev)continue;const root=new this.T.Group();root.userData.brushRevision=rev;this.buildTerrainChunk(w,c.x,c.z,c.x+CHUNK_SIZE-1,c.z+CHUNK_SIZE-1,root);this.terrainRoot.add(root);if(previous)this.disposeTerrainGroup(previous);this.terrainChunks.set(c.key,root);this.updatePathChunk(w,c.x,c.z,root);}
 if(changed||count&& !pending.length){for(const [key,group] of this.terrainChunks){if(wanted.has(key))continue;const [a,b]=key.split(",").map(Number);if(!pending.length||Math.abs(a*CHUNK_SIZE+4-px)>r+16||Math.abs(b*CHUNK_SIZE+4-pz)>r+16){this.disposeTerrainGroup(group);this.terrainChunks.delete(key);}}}
 if(this.lastPathRevision!==(w.pathRevision??0)){for(const c of win.chunks)this.updatePathChunk(w,c.x,c.z,this.terrainChunks.get(c.key));this.lastPathRevision=w.pathRevision??0;}
 // Keep the previous horizon while the edge streams in, and avoid doing
 // both large jobs in the same warm frame. Flight still removes it immediately.
 if(this.horizonKey!==windowKey&&!this.prewarming&&(flying||!warm||(!pending.length&&!count))){
  this.horizonKey=windowKey;
  if(this.horizonGroup)this.disposeTerrainGroup(this.horizonGroup);this.horizonGroup=null;
  // Distant water is obscured by the flight view; avoid rebuilding its large
  // horizon mesh on every chunk crossing. Local water remains unchanged.
  if(!this.prewarming&&!flying&&w.id==="outside"){
   // Low-resolution distant ground keeps distant monsters grounded without
   // allocating full-detail terrain chunks over the entire pursuit radius.
   const root=new this.T.Group(),T=this.T,positions=[],indices=[],colorsOut=[],step=4;
   const left=win.x0,right=win.x1+1,top=win.z0,bottom=win.z1+1;
   const fringe=outdoorRenderBudget(this.mobile).horizon,minX=left-fringe,maxX=right+fringe,minZ=top-fringe,maxZ=bottom+fringe;
   const openStairs=centralTerrainOpenings(w,minX,minZ,maxX,maxZ);
   const vertices=new Map(),palette=new Map(),vertex=(x,z)=>{const key=x+","+z;if(vertices.has(key))return vertices.get(key);const index=positions.length/3,tile=w.streamGroundTile?.(x,z)??this.tile(w,x,z),h=this.height(w,x,z),color=colors[tile]??0x7fa76d;let c=palette.get(color);if(!c){c=new T.Color(color);palette.set(color,c);}positions.push(x,h-.035,z);colorsOut.push(c.r,c.g,c.b);vertices.set(key,index);return index;};
   for(let z=minZ;z<maxZ;z+=step)for(let x=minX;x<maxX;x+=step){if(x>=left&&x<right&&z>=top&&z<bottom||openStairs.some(q=>x<q.x+q.w&&x+step>q.x&&z<q.y+q.h&&z+step>q.y))continue;const a=vertex(x,z),b=vertex(x+step,z),c=vertex(x,z+step),d=vertex(x+step,z+step);indices.push(a,c,b,b,c,d);}
   const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));geo.setAttribute("color",new T.Float32BufferAttribute(colorsOut,3));geo.setIndex(indices);geo.computeVertexNormals();
   const mat=this.distantGroundMaterial??=new T.MeshStandardMaterial({vertexColors:true,roughness:1});const mesh=new T.Mesh(geo,mat);mesh.userData.ownedGeometry=true;root.add(mesh);
   if(!this.mobile&&w.waterModel){const far=waterMeshData(left-12,top-12,right+11,bottom+11,w.waterModel,()=>-1,1,{layer:"ordinary",horizon:{x0:left,z0:top,x1:right-1,z1:bottom-1}});if(far.indices.length){const water=new T.Mesh(createSurfaceGeometry(T,far),this.surface.water);water.userData.ownedGeometry=true;root.add(water);}}
   this.terrainRoot.add(root);this.horizonGroup=root;
  }
  this.renderer.shadowMap.needsUpdate=true;
 }
 }
 buildTerrainChunk(w,x0,z0,x1,z1,root){if(w.airSanctuary||w.essenceTrialHub)return;const trail=w.id==="outside"&&w.runeRuinBounds?runeTrailWear(x0,z0,x1+1,z1+1):null,T=this.T,burrow=w.id==="outside"?w.portals?.find(isSlimeBurrow):null,cache=new Map(),tile=(x,z)=>{const k=x+","+z;if(!cache.has(k))cache.set(k,this.tile(w,x,z));return cache.get(k);},groundColors=new Map(),groundColor=(x,z)=>{const k=x+","+z,old=groundColors.get(k);if(old!==undefined)return old;if(w.deepMineFloor){const color=deepCaveColor(w.deepMineFloor,x,z,w.deepSeed,w.deepArena,w.deepGateY,w.deepLayout?.theme);groundColors.set(k,color);return color;}let t=w.id==="outside"?(w.streamGroundTile?.(x,z)??tile(x,z)):tile(x,z);if(w.treeByTile?.[t]||w.rockByTile?.[t]||["T","O","S","R"].includes(t))t=w.streamGroundTile?.(x,z)??(w.mine?":":"G");const color=w.arcaneTrial?.type==="cosmic"?(t==="#"?0x343c61:0x656993):t==="W"||t==="B"?0x877c5b:colors[t]??(w.dungeon?0x77796c:0x7fa76d);groundColors.set(k,color);return color;},palette=new Map(),rgb=c=>{if(!palette.has(c)){const q=new T.Color(c);palette.set(c,[q.r,q.g,q.b]);}return palette.get(c);},shade=(x,z)=>{const out=[0,0,0];for(const [a,b,q] of blendWeights(x,z)){const c=rgb(groundColor(a,b));for(let i=0;i<3;i++)out[i]+=c[i]*q;}const hole=slimeHoleColor(burrow,x,z);if(hole){const soil=rgb(hole.color);for(let i=0;i<3;i++)out[i]=out[i]*(1-hole.weight)+soil[i]*hole.weight;}const wear=trail?.(x,z)??0;if(wear){const soil=rgb(0x897757);for(let i=0;i<3;i++)out[i]+=(soil[i]-out[i])*wear;}const yard=w.practiceYard?practiceGroundWear(x,z):0;if(yard){const soil=rgb(0x937d57);for(let i=0;i<3;i++)out[i]+=(soil[i]-out[i])*yard*.75;}const n=.88+.19*landscapeNoise(x*.5,z*.5)+.07*landscapeNoise(x*2,z*2);const relief=w.id==="outside"?.65+.35*reliefShade(h,x,z):1;const grade=w.id==="outside"?slopeAt(h,x,z).grade:0,cliff=w.reservoir?.cliffWeight(x,z)??0,rockMix=Math.max(Math.min(.92,cliff*(.38+grade*.8)),Math.max(0,Math.min(.90,(grade-.55)/1.25))),rock=rgb(cliff>.1?0x797c74:0x858579),strata=.92+.09*Math.sin(h(x,z)*4.4+landscapeNoise(x*.9,z*.9)*2)+cliff*.055*Math.sin(h(x,z)*11+landscapeNoise(x*1.8,z*1.8)*3);return out.map((c,i)=>(c*(1-rockMix)+rock[i]*rockMix)*n*relief*(1+(strata-1)*rockMix));};if(!w.waterModel)w.waterModel=createWaterField({tile:(x,z)=>w.roomTerrain&&roomWet(roomCode(w,x,z))?".":this.tile(w,x,z),centerHeight:(x,z)=>visualElevation(w.elevationAt?.(x,z)??w.elevation??0,w.id==="outside"),outdoor:w.id==="outside"});
 const heightCache=new Map(),h=(x,z)=>{const key=x+","+z;if(!heightCache.has(key))heightCache.set(key,this.height(w,x,z));return heightCache.get(key);},sub=WATER_SUBDIVISIONS;
 const addSurface=(data,mat,cast=false)=>{if(!data.indices.length)return;const mesh=new T.Mesh(createSurfaceGeometry(T,data),mat);mesh.userData.ownedGeometry=true;mesh.receiveShadow=true;mesh.castShadow=cast;root.add(mesh);};
 const shafts=(w.portals??[]).filter(p=>isMineShaft(p)&&p.x>=x0&&p.x<=x1&&p.y>=z0&&p.y<=z1);const pits=[...(w.customMines?.values()??[])].map(mineCut).filter(m=>m&&m.x<=x1+1&&m.y<=z1+1&&m.x+m.w>=x0&&m.y+m.h>=z0);const railCuts=railTunnelCuts(w,x0,z0,x1,z1,h);addSurface(cutExcavations(cutShaftTriangles(terrainData(x0,z0,x1,z1,(x,z)=>w.deepVoid?.has(x+","+z)||deepStairCut(w,x,z)?null:tile(x,z),h,shade,sub),shafts),[...pits,...railCuts,...centralTerrainOpenings(w,x0,z0,x1,z1)]),this.surface.ground,true);for(const m of railCuts){const a=m.rail,roof=Math.max(a.height+1.8,h(a.x+.5,a.y+.5));this.piece(root,"box",0x68676b,a.x+.5,a.height-.16,a.y+.5,1,.12,1);if(roof>a.height+1.85)this.piece(root,"box",0x777b78,a.x+.5,(roof+a.height+1.65)/2,a.y+.5,1,roof-a.height-1.65,1);}for(const m of pits)addSurface(excavationMesh(m,h,x0,z0,x1,z1),this.surface.ground,true);
 if(w.customMineFloor||w.deepMineFloor||w.batCave){const cave=caveShellMesh(w,w.deepMineFloor?()=>0:h,x0,z0,x1,z1);addSurface(cave.walls,this.surface.ground,true);if(cave.ceiling.indices.length){addSurface(cave.ceiling,this.surface.ground);root.children[root.children.length-1].userData.caveCeiling=true;}}
 if(w.roomTerrain){const data=roomWaterGeometry(w,x0,z0,x1,z1);addSurface(data.water,this.surface.water);addSurface(data.falls,this.surface.cascade);}
 if(w.deepLayout?.river?.fall)addSurface(deepWaterfallGeometry(w.deepLayout.river.fall,w.waterModel,x0,z0,x1,z1),this.surface.cascade);
 const ordinary=waterMeshData(x0,z0,x1,z1,w.waterModel,h,sub,{layer:"ordinary"});addSurface(ordinary,w.deepMineFloor?this.surface.caveWater:this.surface.water);if(ordinary.falls.length)addSurface({...ordinary,indices:ordinary.falls},this.surface.cascade);
 const data=waterMeshData(x0,z0,x1,z1,w.waterModel,h,sub,{layer:"channel"});if(data.indices.length||data.falls.length){const geo=createSurfaceGeometry(T,{...data,indices:[...data.indices,...data.falls]});geo.addGroup(0,data.indices.length,0);geo.addGroup(data.indices.length,data.falls.length,1);const mesh=new T.Mesh(geo,[this.surface.water,this.surface.cascade]);mesh.userData.ownedGeometry=true;mesh.receiveShadow=true;root.add(mesh);}

 }

 updatePathChunk(w,x0,z0,root){
 if(!root)return;
 const records=[];
 for(let z=z0;z<z0+CHUNK_SIZE;z++)for(let x=x0;x<x0+CHUNK_SIZE;x++){const p=pathAt(w,x,z)??themeParkTrailPath(w,x,z)??batTrailPath(w,x,z)??regionalCityPath(w,x,z);if(p)records.push([x,z,p.id,p.rotation]);}
 const stamp=JSON.stringify(records);if(root.userData.pathStamp===stamp)return;root.userData.pathStamp=stamp;
 const old=root.userData.pathMesh;if(old){old.removeFromParent();old.geometry.dispose();root.userData.pathMesh=null;}
 // Separate, non-colliding ground decals. Every vertex follows the same
 // terrain triangles as movement; no flat floating path blocks.
 const paths={positions:[],colors:[],uv:[],indices:[]};
 for(let z=z0;z<z0+CHUNK_SIZE;z++)for(let x=x0;x<x0+CHUNK_SIZE;x++){
  const path=pathAt(w,x,z)??themeParkTrailPath(w,x,z)??batTrailPath(w,x,z)??regionalCityPath(w,x,z);if(!path||mineCutAt(w,x+.5,z+.5)||w.waterModel?.sample(x+.5,z+.5)?.edge>=0)continue;
  const preset=PATH_PRESETS.find(p=>p.id===path.id);if(!preset)continue;
  const burrow=w.id==="outside"?w.portals?.find(isSlimeBurrow):null;
  const color=new this.T.Color(preset.color),base=[color.r,color.g,color.b],n=WATER_SUBDIVISIONS,offset=paths.positions.length/3;
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
   const a=x+i/n,b=z+j/n,grain=landscapeNoise(a*13,b*13),u=path.rotation%2?b:a,v=path.rotation%2?a:b;
   let factor=.86+grain*.22;
   if(path.id==="wood"&&Math.abs(v*2-Math.round(v*2))<.08)factor*=.72;
   if(path.id==="brick"&&(Math.abs(v*2-Math.round(v*2))<.08||Math.abs(u+Math.floor(v*2)*.5-Math.round(u+Math.floor(v*2)*.5))<.08))factor*=.76;
   if(path.id==="cobble")factor*=.82+.18*landscapeNoise(a*7,b*7);
   paths.positions.push(a,this.height(w,a,b)+.015,b);const hole=slimeHoleColor(burrow,a,b),soil=hole?new this.T.Color(hole.color):null;paths.colors.push(...base.map((c,i)=>hole?(c*factor*(1-hole.weight)+[soil.r,soil.g,soil.b][i]*hole.weight):c*factor));paths.uv.push(a*.72,b*.72);
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=offset+j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;paths.indices.push(a,c,b,b,c,d);}
 }
 if(paths.indices.length){const shafts=(w.portals??[]).filter(p=>isMineShaft(p)&&p.x>=x0&&p.x<x0+CHUNK_SIZE&&p.y>=z0&&p.y<z0+CHUNK_SIZE);const mesh=new this.T.Mesh(createSurfaceGeometry(this.T,cutShaftTriangles(paths,shafts)),this.surface.ground);mesh.userData.ownedGeometry=true;mesh.receiveShadow=true;root.add(mesh);root.userData.pathMesh=mesh;}

 }

 tree(x,y,z,kind="regular",rotation=0){const f=buildingFrame({x:x-.5,y:z-.5,width:1,height:1,rotation});treeModel(rotatedAdder((...args)=>this.add(...args),f),kind,x,y,z);}
 scenery(kind,x,y,z,seed=0){sceneryModel((...args)=>this.add(...args),kind,x,y,z,seed);}
 armor(group,gear,first=false){armorModel((type,c,x,y,z,w,h,d,ry=0,rz=0,part,finish)=>this.piece(group,type,c,x,y,z,w,h,d,ry,rz,finish),gear,first);}
 addFurnitureAsset(parent,kind,name,x,y,z,w,d,rotation){
  return addFurniturePrefab(this,parent,kind,x,y,z,rotation,root=>furnitureModel((type,c,a,b,k,sx,sy,sz,ry=0,rz=0,rx=0)=>{
   const m=this.piece(root,type,c,a,b,k,sx,sy,sz,ry,rz);m.rotation.x=rx;
  },name,0,0,0,w,d));
 }
 furniture(name,x,y,z,w,d,rotation=0){return furnitureModel((type,c,...args)=>this.add(name==="furnace"&&[0xff6a21,0xffa13a,0xffe69a,0xc54821].includes(c)?"glow-"+type:type,c,...args),name,x,y,z,w,d,rotation);}
 building(x,y,z,w,d,wall=0xe1c5a3,roof=0xa66561,completed=true,floors=1,style=null,add=(...args)=>this.add(...args),portal=null,frame=null,finish=facadeDoorFinish(portal,style,w)){
  const kind=style?.[4],arcade=kind==="arcade",bankDoor=kind==="bank"&&portal?.target==="bank"?BANK_DOOR:null;
  const h=completed?(arcade?ARCADE_FACADE.wallHeight:1.9)+(floors-1)*1.12:.65;
  const openingW=finish.width,openingH=bankDoor?bankDoor.height+bankDoor.sill:Math.min(arcade?ARCADE_FACADE.doorHeight:1.58,h*.88);
  if(portal&&completed){
   const side=(w*.96-openingW)/2;
   for(const sign of [-1,1])add("box",wall,x+sign*(openingW/2+side/2),y+h/2,z,side,h,d*.96);
   add("box",wall,x,y+(openingH+h)/2,z,openingW,h-openingH,d*.96);
   // The travel door is on local +Z only. Seal the rear of the cutout so
   // the opposite facade cannot expose a tunnel or the back of the door.
   // Use the same rotated adder as the shell; keep the front portal clear.
   const rearDepth=Math.min(.22,d*.48);
   add("box",wall,x,y+openingH/2,z-d*.48+rearDepth/2,openingW,openingH,rearDepth);
  }else add("box",wall,x,y+h/2,z,w*.96,h,d*.96);
  if(!completed){for(const a of [-1,1])for(const b of [-1,1])add("box",0x96744e,x+a*w*.44,y+.6,z+b*d*.44,.10,1.2,.10);return;}
  const wood=style?.[2]??0x79563f,trim=style?.[3]??0xc5a27b,stone=0x929087,front=z+d*.49,back=z-d*.49;
  add("box",stone,x,y+.12,z,w*.99,.24,d*.99);
  for(const s of [-1,1])for(const q of [-1,1])add("box",wood,x+s*w*.47,y+h*.52,z+q*d*.47,.14,h*.98,.14);
  for(let level=0;level<floors;level++){const yy=y+.25+level*1.12;for(const q of [-1,1])add("box",wood,x,yy,z+q*d*.485,w*.97,.085,.09);for(const q of [-1,1])add("box",wood,x+q*w*.485,yy,z,.09,.085,d*.97);}
  add("box",wood,x,y+h-.03,z,w*1.03,.12,d*1.03);
  const rise=Math.min(1.5,Math.max(.35,d*(kind==="barn"?.43:kind==="industrial"?.15:kind==="mill"?.22:.32))),run=d*.55,slope=Math.atan2(rise,run),len=Math.hypot(rise,run);
  if(arcade){
   add("box",roof,x,y+h+.035,z,w*1.045,.17,d*1.036);
   for(const s of [-1,1]){add("box",wood,x,y+h-.042,z+s*d*.513,w*1.045,.061,.09);add("box",wood,x+s*w*.515,y+h-.042,z,.09,.061,d*1.038);}
  }else if(kind==="bank"||kind==="showroom"||kind==="academy"){add("box",roof,x,y+h+.08,z,w*1.08,.20,d*1.10);for(const s of [-1,1]){add("box",wood,x,y+h+.22,z+s*d*.49,w*1.06,.23,.13);add("box",wood,x+s*w*.49,y+h+.22,z,.13,.23,d*1.06);}}else{
  for(const s of [-1,1]){add("box",roof,x,y+h+rise/2,z+s*run/2,w*1.08,.12,len,0,0,s*slope);for(let i=0;i<Math.min(12,Math.ceil(w/.5));i++){const xx=x-w*.51+(i+.5)*w*1.02/Math.min(12,Math.ceil(w/.5));add("box",0x8f5249,xx,y+h+rise/2+.075,z+s*run/2,.025,.025,len*.95,0,0,s*slope);}for(let i=1;i<5;i++){const f=i/5;add("box",roof,x,y+h+rise*(1-f)+.055,z+s*run*f,w*1.08,.045,.10,0,0,s*slope);}}
  add("box",roof,x,y+h+rise+.08,z,w*1.12,.16,.18);add("roof",wall,x,y+h+rise*.38,z,w*.93,rise*.76,d*.94);}
  if(w>2&&!["arcade","bank","showroom","academy","industrial","smith","barn","coop","stable","mill","seed"].includes(kind)){const cx=x+w*.30;add("box",0x8f8073,cx,y+h+rise*.72,z-d*.20,.33,1.05,.34);add("box",stone,cx,y+h+rise*.72+.55,z-d*.20,.43,.12,.44);}
  const doorW=openingW,doorH=openingH;
  // Use the same selected finish on both representations of a working door.
  const doorTrim=finish.frame,doorColor=finish.color;
  if(portal){
   // Bridge the arcade frame from the facade to the real hinged panel, so
   // the working entrance never looks like a door planted on the porch.
   const jambZ=arcade||bankDoor?(front+z+d/2+.061)/2:front,jambD=arcade||bankDoor?z+d/2+.126-front:.12,jambColor=bankDoor?.frame??doorTrim;
   for(const sign of [-1,1]){
    const jambX=x+sign*(doorW/2+.035);
    if(bankDoor&&jambD>.12){
     const lead=jambZ-jambD/2;
     add("box",jambColor,jambX,y+doorH/2,lead+.06,.07,doorH+.10,.12);
     add("box",jambColor,jambX,y+doorH/2,lead+.12+(jambD-.12)/2,.07,doorH+.10,jambD-.12);
    }else add("box",jambColor,jambX,y+doorH/2,jambZ,.07,doorH+.10,jambD);
   }
   add("box",jambColor,x,y+doorH+.035,jambZ,doorW+.13,.09,jambD);
   const local=[x-doorW/2,z+d/2+.061],q=frame?frame.toWorld(...local):local;
   this.addHingedDoor(portal,{x:q[0],y:y+(bankDoor?.sill??0),z:q[1],yaw:-(frame?.r??0)*Math.PI/2,h:bankDoor?.height??doorH,width:doorW,color:doorColor,frame:doorTrim,metal:finish.metal});
  }
  else{add("box",doorTrim,x,y+doorH/2,front,doorW+.13,doorH+.10,.12);add("box",doorColor,x,y+doorH/2,front+.071,doorW,doorH,.045);for(let i=1;i<5;i++)add("box",0x765033,x-doorW/2+doorW*i/5,y+doorH/2,front+.098,.014,doorH,.015);add("ball",0xc9ad6b,x+doorW*.32,y+doorH*.48,front+.12,.07,.07,.07);}
  add("box",stone,x,y+.04,front+.13,doorW+.27,.08,.28);
  const window=(xx,yy,zz,side)=>{add("box",wood,xx,yy,zz,.53,.56,.10,side);add("box",0x91b9c6,xx+Math.sin(side)*.064,yy,zz+Math.cos(side)*.064,.42,.44,.035,side);add("box",trim,xx+Math.sin(side)*.09,yy,zz+Math.cos(side)*.09,.045,.46,.035,side);add("box",trim,xx+Math.sin(side)*.09,yy,zz+Math.cos(side)*.09,.44,.045,.035,side);add("box",wood,xx+Math.sin(side)*.11,yy-.29,zz+Math.cos(side)*.11,.61,.07,.17,side);};
  if(w>1.6)for(let level=0;level<floors;level++)for(const s of [-1,1]){window(x+s*w*.29,y+1+level*1.12,front,0);window(x+s*w*.29,y+1+level*1.12,back,Math.PI);}
  if(d>1.5)for(const s of [-1,1])window(x+s*w*.49,y+1,z,s*Math.PI/2);
 }

 // World plaques and signboards are hidden. Game screens and score displays have separate meshes.
 shopSign(){}
 publicShopSign(label,x,y,z,width,height,freestanding=false,frame=null){
  const T=this.T,key="public-shop:"+label;
  let material=this.signMaterials.get(key);
  if(!material){
   const texture=new T.CanvasTexture(paintSign(document.createElement("canvas"),label));
   texture.colorSpace=T.SRGBColorSpace;
   texture.anisotropy=Math.min(4,this.renderer.capabilities.getMaxAnisotropy());
   material=new T.MeshBasicMaterial({map:texture,toneMapped:false});
   this.signMaterials.set(key,material);
  }
  const mount=(...args)=>this.add(...args),add=frame?rotatedAdder(mount,frame):mount;
  add("box",0x765337,x,y,z,width+.08,height+.08,.10);
  const face=(depth,reverse=false)=>{
   const mesh=new T.Mesh(this.signGeometry,material),q=frame?frame.toWorld(x,depth):[x,depth];
   mesh.position.set(q[0],y,q[1]);mesh.rotation.y=(reverse?Math.PI:0)-(frame?.r??0)*Math.PI/2;
   mesh.scale.set(width,height,1);this.signRoot.add(mesh);
  };
  face(z+.052);
  if(freestanding){
   for(const side of [-1,1])add("box",0x765337,x+side*width*.40,y-.38,z,.075,.76,.075);
   face(z-.052,true);
  }
 }
 terminalSign(text,x,y,z,w,h,_post,frame=null,back=false){
  const T=this.T,key="terminal-sign:"+text;
  let material=this.signMaterials.get(key);
  if(!material){
   const cv=document.createElement("canvas");cv.width=768;cv.height=128;
   const cx=cv.getContext("2d");cx.fillStyle="#173240";cx.fillRect(0,0,768,128);
   cx.strokeStyle="#caa66b";cx.lineWidth=7;cx.strokeRect(5,5,758,118);
   cx.fillStyle="#fff4d8";cx.font="bold 70px system-ui";cx.textAlign="center";cx.textBaseline="middle";cx.fillText(text,384,66,700);
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;material=new T.MeshBasicMaterial({map,toneMapped:false,side:T.FrontSide});
   this.signMaterials.set(key,material);
  }
  mountTerminalPanel(T,this.signRoot,this.signGeometry,material,frame,x,y,z,w,h,back);
 }
 terminalScreen(id,readRows,x,y,z,w,h,frame=null,back=false){
  const T=this.T,key="terminal-departures:"+id;
  let m=this.signMaterials.get(key);
  if(!m){
   const cv=document.createElement("canvas");cv.width=896;cv.height=332;
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
   m=new T.MeshBasicMaterial({map,toneMapped:false,side:T.FrontSide});
   this.signMaterials.set(key,m);
   m.userData.departures=readRows;
  }
  mountTerminalPanel(T,this.signRoot,this.signGeometry,m,frame,x,y,z,w,h,back);
 }
 coachDisplay(x,y,z,w,h,back){
  const T=this.T,key="route-one-coach-display";
  let m=this.signMaterials.get(key);
  if(!m){
   const canvas=document.createElement("canvas");canvas.width=896;canvas.height=160;
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   m=new T.MeshBasicMaterial({map,toneMapped:false,side:T.FrontSide});
   this.signMaterials.set(key,m);
  }
  const [,rear]=mountTerminalPanel(T,this.signRoot,this.signGeometry,m,null,x,y,z,w,h,back);
  this.signRoot.remove(rear);
 }
 updateCoachDisplay(coach){
  if(!coach?.terminalCar)return;
  const m=this.signMaterials.get("route-one-coach-display"),reading=coachStationDisplay(coach,this.worldSource?.());
  if(!m||!reading)return;
  const key=reading.heading+":"+reading.name;
  if(m.userData.reading===key)return;
  paintCoachStationDisplay(m.map.image,reading);m.userData.reading=key;m.map.needsUpdate=true;
 }
 updateTerminalScreens(minutes){
  const now=Math.floor(minutes??0);
  for(const [key,m] of this.signMaterials){
   if(!key.startsWith("terminal-departures:")||m.userData.lastMinute===now)continue;
   m.userData.lastMinute=now;
   const c=m.map.image,ctx=c.getContext("2d");
   ctx.fillStyle="#071b24";ctx.fillRect(0,0,c.width,c.height);
   ctx.fillStyle="#245160";ctx.fillRect(0,0,c.width,44);
   const platform=/-platform-(\d)$/.exec(key)?.[1],rows=m.userData.departures(now);
   ctx.fillStyle="#efffff";ctx.font="bold 28px system-ui";
   ctx.fillText(platform?"PLATFORM "+platform+"  /  NEXT DEPARTURES":"WILLOWFIN CENTRAL  /  LIVE DEPARTURES",28,31);
   if(!rows.length){
    ctx.fillStyle="#ffce78";ctx.font="bold 34px system-ui";ctx.fillText("NO SCHEDULED SERVICE",28,134);
    ctx.fillStyle="#93bdc5";ctx.font="bold 24px system-ui";ctx.fillText("TRACK RESERVED  ·  TRAINS LEAVE FROM PLATFORM 1",28,190);
    m.map.needsUpdate=true;continue;
   }
   ctx.font="bold 19px system-ui";ctx.fillStyle="#93bdc5";
   for(const [i,t] of ["TIME","DESTINATION","PLAT","STATUS"].entries())ctx.fillText(t,[28,171,588,688][i],74);
   ctx.font="bold 23px monospace";
   for(const [i,row] of rows.entries()){
    const y=112+i*51;ctx.fillStyle=i%2?"#102e37":"#133944";ctx.fillRect(13,y-24,c.width-26,43);
    ctx.fillStyle="#ffce78";ctx.fillText(row.time,28,y+3);
    ctx.fillStyle="#f0ffff";ctx.fillText(row.destination,171,y+3,398);ctx.fillText(row.platform,602,y+3);
    ctx.fillStyle="#87e0b2";ctx.fillText(row.status,688,y+3,184);
   }
   m.map.needsUpdate=true;
  }
 }
 starlightPoster(p,base){
  const {T}=this,key="poster:starlight-show-episode-two";
  let material=this.signMaterials.get(key);
  if(!material){const canvas=paintStarlightPoster(document.createElement("canvas")),texture=new T.CanvasTexture(canvas);loadStarlightPosterLogo(canvas,()=>{texture.needsUpdate=true;});texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy());material=new T.MeshBasicMaterial({map:texture,toneMapped:false});this.signMaterials.set(key,material);}
  const mesh=new T.Mesh(this.signGeometry,material);
  mesh.position.set(p.x,base+p.height,p.z);mesh.rotation.y=p.yaw;mesh.scale.set(p.width,p.boardHeight,1);
  this.signRoot.add(mesh);
 }
 addTrackQuad(color,a,b,c,d){
  this.railPositions??=[];this.railColors??=[];this.tint.set(color);
  for(const point of [a,b,c,a,c,d]){this.railPositions.push(...point);this.railColors.push(this.tint.r,this.tint.g,this.tint.b);}
 }
 buildTiles(w,p,now,mode,sceneryRadius=null){
  this.doorRoot.clear();this.doorPanels=[];this.stationPlatformGates=null;this.arcadeGlassDoors=[];this.moonlightCabinets=[];this.deepGatePanel=null;this.deepExitGatePanel=null;
  this.signRoot.clear();this.attractScreens=[];this.lightMachines=[];this.ballMachines=[];
  const flying=p.devFlying===true,[px,pz]=nearSceneryAnchor(p.x/w.tileSize,p.y/w.tileSize,flying?8:4),r=sceneryRadius??(flying?18:w.id==="outside"?outdoorRenderBudget(this.mobile).scenery:this.mobile?12:mode==="top"?21:23),room=interiorStyle(w),cellar=w.id==="rat-cellar",cellarDoors=cellar?cellarAnchors(w):null;
  // A bounded local visual window, never an atlas-sized scene.
  let sceneryBlockers;
  const ruinTrail=w.id==="outside"&&w.runeRuinBounds?runeTrailWear(px-r,pz-r,px+r+1,pz+r+1):null;
  if(w.essenceTrial)drawTrialWorld((...args)=>this.add(...args),w);
  // Boardwalk rails reach the fog line without extending the foliage budget.
  if(w.railway&&outdoorParkContains(w,px,pz,24)){
   const far=outdoorRenderBudget(this.mobile).fogFar+9;
   for(const a of w.railway.values()){
    const d=Math.max(Math.abs(a.x-px),Math.abs(a.y-pz));
    if(a.terminalTrack&&!a.reserved&&d>r&&d<=far)drawRail((...args)=>this.add(...args),a.terminal?{...a,id:"rail-straight"}:a,(x,z)=>this.height(w,x,z),()=>{},(...quad)=>this.addTrackQuad(...quad),false);
   }
  }
  for(let z=pz-r;z<=pz+r;z++)for(let x=px-r;x<=px+r;x++){
   const rail=w.railway?.get(x+","+z);if(rail&&!rail.reserved)drawRail((...args)=>this.add(...args),rail.terminal?{...rail,id:"rail-straight"}:rail,(a,b)=>this.height(w,a,b),(...args)=>this.shopSign(...args),(...quad)=>this.addTrackQuad(...quad));
   if(w.essenceTrialHub||wingPerimeterTile(w,x,z)||archiveWallTile(w,x,z)||w.essenceTrialIndex===2&&Object.values(TRIAL_LEVER_GATES).some(([a,b])=>a===x&&b===z))continue;
   const t=this.tile(w,x,z);if(t===undefined||t===null||w.railCar||shaftAt(w,x,z)||mineCutAt(w,x+.5,z+.5))continue;const xx=x+.5,zz=z+.5,y=this.height(w,xx,zz),tree=w.treeByTile?.[t],rock=w.rockByTile?.[t],under=rock||tree?w.streamGroundTile?.(x,z)??"G":t;
   const hash=((Math.imul(x,73856093)^Math.imul(z,19349663))>>>0)%19;
   if(cellar){drawCellarTile((...args)=>this.add(...args),w,x,z,y,hash,mode==="first",cellarDoors.get(x+","+z));continue;}
   if(w.terminalOne?.cleared.has(x+","+z))continue;
   if(w.airSanctuary)continue;
   if(w.deepMineFloor){if((z===w.deepGateY||z===w.deepArena?.exitGateY)&&Math.abs(x-12)<=1)continue;drawDeepCaveTile((...args)=>this.add(...args),w,x,z,y,t,mode);drawArenaTile((...args)=>this.add(...args),w,x,z,y,t);}
   if(t==="#"&&enclosedBuilding(w)&&(room==="library"||!roomWall(roomCode(w,x,z)))){interiorWall((...args)=>this.add(...args),w,room,x,z,y,mode);continue;}
   if(room&&!(t==="#"&&roomWall(roomCode(w,x,z)))&&roomTile((...args)=>this.add(...args),w.arcade&&z>=BOWLING_LOBBY_START&&z<28&&t!=="#"?"bowlingLobby":room,t,xx,y,zz,hash))continue;
   if(tree||["T","O","S"].includes(t)){this.tree(xx,y,zz,tree?.id??({T:"regular",O:"oak",S:"stick"})[t],resourceRotation(w,x,z));}
    else if(rock?.id===ESSENCE_ORE){drawRuneOreBoulder((...args)=>this.add(...args),xx,y,zz);}
    else if(rock||t==="R"){const f=buildingFrame({x,y:z,width:1,height:1,rotation:resourceRotation(w,x,z)}),add=rotatedAdder((...args)=>this.add(...args),f);drawNaturalRock(add,w.id,xx,y,zz,rock?.id??"stone",rock?.color); }
   else if(t==="#"){if(w.arcaneTrial?.type==="cosmic"){drawStarwellBarrier((...args)=>this.add(...args),x,z,y,x===0||z===0||x===w.width-1||z===w.height-1);continue;}const authored=roomCode(w,x,z);if(roomWall(authored)&&!w.customMineFloor){drawRoomWall((...args)=>this.add(...args),authored,x,z,y);continue;}if(w.customMineFloor||w.batCave)continue;if(w.hedgeMaze){this.add("box",0x345b32,xx,y+.65,zz,.96,1.3,.96);for(let i=0;i<4;i++)this.add("leaf",i%2?0x4d8241:0x3b6b38,xx+(i%2-.5)*.44,y+1.24,zz+(Math.floor(i/2)-.5)*.44,.64,.43,.64,hash+i);}else{const home=w.id==="house"||w.id.startsWith("estate-");this.add("box",home?0xc8b89c:0x766e64,xx,y+.70,zz,1,1.4,1);if(home){this.add("box",0x805c40,xx,y+.09,zz,1.015,.16,1.015);this.add("box",0x9a7453,xx,y+1.39,zz,1.02,.07,1.02);}if(w.dungeon||w.mine)for(let i=0;i<3;i++)this.add("rock",i%2?0x8c8273:0x625c54,xx+(i-1)*.24,y+.30+i*.40,zz,.60,.55,.99,hash+i);}}
   else if(t==="^"){if(w.id!=="outside")this.add("rock",0x89908c,xx,y+.83,zz,1.6,1.8,1.6,hash*.3);else if(hash%7===0&&slopeAt((a,b)=>this.height(w,a,b),xx,zz).grade<.55)this.add("rock",0x757b77,xx,y+.06,zz,.46,.25,.47,hash*.3);}
   else if(t==="|"||t==="!"){if(w.reservoir?.isDam(x,z))reservoirDamTile((...args)=>this.add(...args),xx,zz,y);else this.add("box",0x8c8579,xx,y+.38,zz,.97,.76,.55);}
   else if(t==="B"&&!onFishingDock(w,xx,zz)){bridgeTileModel((...args)=>this.add(...args),w,x,z,(a,b)=>baseGroundHeight(w,a,b),(a,b)=>this.height(w,a,b));}
   else if(t==="H"){this.building(xx,y,zz,.98,.98);}
   if(t==="."&&(w.id==="house"||w.id.startsWith("estate-"))){for(let k=0;k<4;k++){const zz2=z+(k+.5)/4;this.add("box",[0xb68b5e,0xc39a6d,0xd0a579][(hash+k)%3],xx,y+.012,zz2,.998,.024,.247);}}const plot=w.farmPlots?.[x+","+z],path=pathAt(w,x,z),decor=landscapeAt(w,x,z),wild=!outdoorParkContains(w,xx,zz);if(path&&isMineRail(path.id))drawMineRail((...args)=>this.add(...args),path,x,z,(a,b)=>this.height(w,a,b));if(decor)drawLandscape((...args)=>this.add(...args),w,decor,(a,b)=>this.height(w,a,b),p,(o,d)=>this.addHingedDoor(o,d));if(wild&&!decor&&!flying&&!path&&!plot&&!tree&&!rock&&w.id==="outside"&&["G","L","%"].includes(t)&&!w.areaAt?.(x,z)?.farm&&!(w.farmOrigin&&Math.abs(x-w.farmOrigin.x)<50&&Math.abs(z-w.farmOrigin.y)<50)&&!w.buildings?.some(b=>x>=b.x&&x<b.x+b.width&&z>=b.y&&z<b.y+b.height)&&!w.estateObjects?.some(b=>x>=b.x&&x<b.x+b.w&&z>=b.y&&z<b.y+b.h)&&!(sceneryBlockers??=sceneryTileBlockers(w)).has(x+","+z)){const n=visualNoise(x,z,25);if(slopeAt((a,b)=>this.height(w,a,b),xx,zz).grade>.55)continue;if(n<.024)this.scenery("flowers",xx,y,zz,hash);else if(n<.042)this.scenery("bush",xx,y,zz,hash);else if(n<.055)this.scenery("mushrooms",xx,y,zz,hash);else if(n<.068)this.scenery("pebbles",xx,y,zz,hash);}
   if(wild&&!decor&&!flying&&!path&&!plot&&!tree&&!rock&&(t==="G"||t==="L")&&w.id==="outside"&&!w.farmTerrain?.has(x+","+z)&&!w.buildings?.some(b=>x>=b.x&&x<b.x+b.width&&z>=b.y&&z<b.y+b.height)){
    const long=t==="L",patch=landscapeNoise(xx*.27,zz*.27),seed=visualNoise(x,z,29);
    if(long||seed<.08+patch*.28){
     const count=this.mobile?1:long?3:patch>.58&&seed<.13?2:1;
     for(let i=0;i<count;i++){
      const gx=x+.14+visualNoise(x,z,32+i*3)*.72,gz=z+.14+visualNoise(x,z,33+i*3)*.72;
      if(w.waterModel?.sample(gx,gz)?.edge>=0||(ruinTrail?.(gx,gz)??0)>.55)continue;
      const v=visualNoise(x,z,34+i*3),width=long?.92+v*.30:.51+v*.37,height=long?.92+v*.38:.45+v*.45;
      this.add("grass",[0x4d7241,0x5e8145,0x7c9550,0x5a7949][Math.min(3,Math.floor((patch+v)*2))],gx,this.height(w,gx,gz),gz,width,height,width,hash+v*Math.PI);
     }
    }
   }
   if(plot){this.add("box",(plot.wetUntilMs===undefined?plot.watered===w.currentFarmDay:plot.wetUntilMs>(w.farmWallMs??Date.now()))?0x634732:0x9c6c45,xx,y+.025,zz,.94,.06,.94);for(let i=0;i<3;i++)this.add("box",0x654631,xx,y+.06,zz-.27+i*.27,.87,.015,.045);if(plot.crop){const def=cropDefs(w)[plot.crop],growth=clamp((plot.growth??0)/(def?.days??3),0,1);plantModel((...args)=>this.add(...args),plot.crop,growth,xx,y+.055,zz,plot.dead);if(growth>=1&&!plot.dead)this.add("glow-ball",0xffdf88,xx+.36,y+.12,zz+.36,.045,.045,.045);}}
  }
  const near=(x,z,d=2)=>Math.abs(x-px)<=r+d&&Math.abs(z-pz)<=r+d;
  if(w.deepMineFloor){const gate=(exit=false)=>drawDeepGate((...args)=>this.add(...args),w,(x,z)=>this.height(w,x,z),draw=>{const group=new this.T.Group();this.doorRoot.add(group);draw((type,c,x,y,z,a,b,d,ry=0,rz=0)=>this.piece(group,type==="glow-ball"?"ball":type,c,x,y,z,a,b,d,ry,rz,type==="glow-ball"?"gloss":"metal"));if(exit)this.deepExitGatePanel=group;else this.deepGatePanel=group;},exit);gate();if(Number.isInteger(w.deepArena?.exitGateY))gate(true);}
  if(w.practiceYard)drawPracticeYard((...args)=>this.add(...args),(x,z)=>this.height(w,x,z),near,mode);
  if(w.id===LIBRARY)drawWillowfinLibrary((...args)=>this.add(...args),w,mode);
  if(w.arcaneTrial?.type==="cosmic")drawStarwellBackdrop((...args)=>this.add(...args),w.width,w.height,this.mobile);
  if(w.airSanctuary)drawAirSanctuary((...args)=>this.add(...args),w,(x,z)=>this.height(w,x,z),near);
  const poster=starlightPosterPose(w);if(poster&&near(poster.x,poster.z)&&mode!=="top")this.starlightPoster(poster,this.height(w,poster.x,poster.z));
  if(room)roomDetails((...args)=>this.add(...args),room,w);
  if(w.arcade&&w.objects.some(o=>o.type==="bowling-hall"))this.buildBowlingCenter(w,mode);
  if(w.arcadeBar)this.buildLounge(w);
  if(w.id==="townhall"){townHallDetails((...args)=>this.add(...args),w,(x,z)=>this.height(w,x,z));this.publicShopSign("Willowfin Town Hall",5,2.02,1.10,2.25,.48);}
  if(w.terminalOne)for(const stop of w.terminalOne.stops.values()){const drew=drawTerminalOne((...args)=>this.add(...args),{
   x:stop.x+.5,z:stop.y+.5,rotation:stop.rotation,height:stop.height,railDrop:stop.platformRailDrop,length:14,
   name:stop.stationName.toUpperCase()+" · TERMINAL 1",activeReturn:stop.stationId==="terminal-one-intermediate",publicConcourse:stop.stationId==="willowfin-central",style:stop.stationId,trackOffsets:stop.stationTracks===4?[0,-11,-22,-33]:stop.stationTracks===2?[0,-3.5]:[0]
  },(x,z)=>this.height(w,x,z),(x,z,range)=>Math.abs(x-px)<=range&&Math.abs(z-pz)<=range,(...args)=>this.terminalSign(...args),
   (id,x,y,z,bw,bh,f,back)=>this.terminalScreen(stop.stationId+"-platform-"+id,
    minutes=>terminalBoardRows(w,stop,minutes,4,id),x,y,z,bw,bh,f,back),(...quad)=>this.addTrackQuad(...quad));
   if(drew){
    drawStationServices((...args)=>this.add(...args),w,stop,(...args)=>this.terminalSign(...args),(...args)=>this.terminalScreen(...args));
    if(stop.stationId==="willowfin-central"){
     this.buildStationPlatformGates(stop);
     const {u,v}=centralLocal(stop,p.x/w.tileSize,p.y/w.tileSize),room=stationRoomAt(u,v,1.4);
     const floor=centralDeckAt(w,p.x/w.tileSize,p.y/w.tileSize);
     if(floor!==null&&floor<stop.height-.45){
      const lamp=new this.T.PointLight(0xffdfb4,9,7,1.75);
      lamp.position.set(p.x/w.tileSize, floor+1.95, p.y/w.tileSize);this.signRoot.add(lamp);
     }else if(room)for(const offset of [-2.6,2.6]){
      const lamp=new this.T.PointLight(0xffe8c5,19,9,1.8);
      const x=stop.x+.5+offset-v,z=stop.y+.5+(room.u0+room.u1)/2;
      lamp.position.set(x,stop.height+Math.min(3.1,room.height-.5),z);this.signRoot.add(lamp);
     }
    }
   }
  }
  if(w.railStation)drawStationInterior((...args)=>this.add(...args),w,(...args)=>this.shopSign(...args));
  if(w.railCar)drawTerminalCarriage((...args)=>this.add(...args),w,(...args)=>this.terminalSign(...args),(...args)=>this.coachDisplay(...args),(...args)=>this.buildCoachSideDoor(...args));
  else interiorShell((...args)=>this.add(...args),w,room,mode,(x,z)=>this.height(w,x,z),p=>p.estatePortal&&!!linkedRoomTransform(w,p,this.worldSource?.()?.interiors?.[p.target]),(o,d)=>this.addHingedDoor(o,d),p=>matchedDoorFinish(w,p,this.worldSource?.()));
  const exterior=w.id==="outside"?exteriorLayouts(w,(a,b)=>this.height(w,a,b)):[];
  for(const b of w.buildings??[]){const f=buildingFrame(b),x=f.cx,z=f.cz;if(!near(x,z,8))continue;const layout=exterior.find(q=>q.building===b),base=layout?.base??this.height(w,x,z),add=rotatedAdder((...args)=>this.add(...args),f),entry=exteriorDoor(w,b),finish=entry?matchedDoorFinish(w,entry,w):undefined;if(layout)drawExteriorFoundation((...args)=>this.add(...args),layout,(a,b)=>this.height(w,a,b));if(b.type==="legacy-cottage"){this.building(x,base,z,.98,.98,undefined,undefined,true,1,null,add,entry,f,finish);continue;}const style=buildingStyle(b),floors=Math.max(1,b.estateExterior?.floors??1);this.building(x,base,z,f.local.width,f.local.height,style[0],style[1],true,floors,style,add,entry,f,finish);architectureDetails(add,b,x,base,z,f.local.width,f.local.height,floors);const label=buildingSign(b);if(label){const s=facadeSignPose(f.local);this.publicShopSign(label,s.x,base+s.y,s.z,s.width,s.height,false,f);}}
  const addPoweredGlass=set=>{
   if(!Object.hasOwn(TV_SETS,set.kind??set.tvKind)||!tvStateFor(p.tvSettings,set).on)return;
   const glass=tvStandbyGlass(set,(x,z)=>this.height(w,x,z));
   this.add("glow-box",0x599bc3,glass.x,glass.y,glass.z,glass.width,glass.height,.006,glass.yaw);
  };
  for(const o of [...(w.estateObjects??[]),...(w.modularConstructionSites??[]),...(w.expansionSites??[])]){const a=o.w??1,b=o.h??1,x=o.x+a/2,z=o.y+b/2,y=this.height(w,x,z);if(!near(x,z,8))continue;
   if(o.building){const complete=stage(o.building)===3;if(complete&&!o.indoor){if(w.id==="outside")drawExteriorFoundation((...args)=>this.add(...args),exteriorLayout(w,{x:o.x,y:o.y,width:a,height:b},(a,b)=>this.height(w,a,b)),(a,b)=>this.height(w,a,b));const style=buildingStyle(o.building);this.building(x,y,z,a,b,style[0],style[1],true,1,style);architectureDetails((...args)=>this.add(...args),o.building,x,y,z,a,b);}else if(!complete){if(!o.indoor){this.add("box",0xb49870,x,y+.025,z,a*.95,.05,b*.95);if(stage(o.building)>=2)this.building(x,y,z,a,b,0xc39b72,0x7e6151,false);}constructionMaterials((...args)=>this.add(...args),o,PLANS[o.building.kind],w,(a,b)=>this.height(w,a,b));}}
   else{const record=o.furniture??o.fixture,def=o.furniture?FURNITURE[record?.kind]:PLANS[record?.kind];if(def?.moonlightPlush)addMoonlightFurniture(this,this.doorRoot,def.moonlightPlush,x,y,z,record.rotation??0);else if(def&&!this.addFurnitureAsset(this.doorRoot,record.kind,def.name,x,y,z,def.w,def.h,record.rotation??0))this.furniture(def.name,x,y,z,def.w,def.h,record.rotation??0);if(o.furniture)addPoweredGlass(record);}
  }
  if(p.devEditing===true)for(const asset of w.devAssetPlacements??[]){if(near(asset.x,asset.z,8))addDevImportedAsset(this,this.doorRoot,asset);}
  for(const f of w.furniture??[]){const a=f.width??1,b=f.height??1,x=f.x+a/2,z=f.y+b/2,y=this.height(w,x,z);if(!near(x,z))continue;this.furniture(f.type,x,y,z,a,b,f.rotation??0);if(f.tvKind)addPoweredGlass({...f,scene:w.id});}
  for(const o of w.objects??[]){if(o.collected&&!(cellar&&o.type==="rat-door")||isMapSign(o)||o.type==="npc"||o.type==="service"||o.type==="cellar-stairs"&&w.id==="townhall"||!near(o.x,o.y)||o.monsterLoot)continue;const x=o.x+.5,z=o.y+.5,y=this.height(w,x,z);
   if(cellar&&o.type==="rat-door"){drawCellarDoor((...args)=>this.add(...args),o,x,y,z);continue;}
   if(cellar&&o.type==="rat-key"){drawCellarKey((...args)=>this.add(...args),o,x,y,z);continue;}
   if(cellar&&o.type==="cellar-clue"){drawCellarClue((...args)=>this.add(...args),x,y,z);continue;}
   if(cellar&&o.type==="cellar-sconce"){drawCellarSconce((...args)=>this.add(...args),w,o,y);continue;}
   if(["bowling-hall","bowling-cashier","bowling-bar","bowling-rack","bowling-seat"].includes(o.type))continue;
   if(o.type==="collectible-shop"){
    const s=groveShopFoundation(o,(a,b)=>this.height(w,a,b)),front=s.z+s.depth*.49;
    this.building(s.x,s.base,s.z,s.width,s.depth,0xf0d7a2,0x395b40,true,1,[0xf0d7a2,0x395b40,0x61492d,0xc8a34f]);
    // Continuous stone footing fills small grade differences without earthworks.
    const bottom=Math.min(...s.corners.map(c=>c.y))-.04;
    this.add("box",0x8b887c,s.x,(s.base+bottom)/2,s.z,s.width*.98,Math.max(.08,s.base-bottom),s.depth*.98);
    this.publicShopSign("Gilded Grove Collectibles",s.x,s.base+1.67,front+.15,1.85,.32);
    this.publicShopSign("Members only",s.x+.65,s.base+.48,front+.16,.56,.19);
    this.add("box",0x9e8048,s.x,s.base+.045,front+.20,.92,.09,.36);
    continue;
   }
   const merchant=merchantSign(o);if(merchant)this.publicShopSign(merchant,x,y+1.35,z-.36,Math.min(2.4,Math.max(1.3,merchant.length*.12)),.40,true);
   if(!o.type.startsWith("deep-")&&/barrel|crate|bench|lamp|well|pillar|log-pile|mushroom|flower|bush/.test(o.type)){const key=/log/.test(o.type)?"logs":/mushroom/.test(o.type)?"mushrooms":/flower/.test(o.type)?"flowers":o.type.split("-").at(-1);const f=buildingFrame({x:o.x,y:o.y,width:1,height:1,rotation:o.rotation});sceneryModel(rotatedAdder((...args)=>this.add(...args),f),key,x,y,z,0);}
   else if(o.type==="deep-supply-barrel"){
    const fallen=o.fallen,open=o.opened||o.reward?.kind==="empty";
    if(fallen){this.add("cylinder",0x8b613a,x,y+.29,z,.52,.68,.52,0,Math.PI/2);for(const dx of [-.23,.23])this.add("cylinder",0x454c50,x+dx,y+.29,z,.56,.07,.56,0,Math.PI/2);this.add("cylinder",open?0x251b14:0xb78a56,x+.35,y+.29,z,.43,.035,.43,0,Math.PI/2);}
    else{this.add("cylinder",0x88603c,x,y+.31,z,.56,.62,.56);for(const h of [.10,.48])this.add("cylinder",0x42494c,x,y+h,z,.59,.075,.59);this.add("cylinder",open?0x241b14:0xb88a56,x,y+.625,z,.46,.03,.46);for(let i=0;i<12;i++){const a=i*Math.PI/6;this.add("box",0x634327,x+Math.cos(a)*.275,y+.31,z+Math.sin(a)*.275,.016,.54,.016);}if(open){for(let i=0;i<12;i++){const a=i*Math.PI/6;this.add("box",0xb28555,x+Math.cos(a)*.255,y+.66,z+Math.sin(a)*.255,.08,.07,.08);}}}
   }
   else if(o.type==="deep-lava"){this.add("glow-box",0xff5410,x,y-.19,z,1.015,.065,1.015);for(let i=0;i<5;i++){const a=i*2.4+o.x*.8+o.y;this.add("glow-box",i%2?0xffd24b:0xd92709,x+Math.cos(a)*.27,y-.145,z+Math.sin(a)*.27,.34,.015,.055,a);}}
   else if(o.type==="deep-void"){this.add("box",0x05030a,x,y-1.8,z,.99,.04,.99);for(const side of [-1,1]){this.add("box",0x241c35,x+side*.49,y-.9,z,.06,1.8,1);this.add("box",0x241c35,x,y-.9,z+side*.49,1,1.8,.06);}for(let i=0;i<6;i++){const a=i*Math.PI/3;this.add("rock",0x322c40,x+Math.cos(a)*.43,y+.045,z+Math.sin(a)*.43,.24,.13,.24);}}
   else if(o.type==="deep-treasure"){this.add("box",0x65422d,x,y+.22,z,.64,.44,.47);this.add("box",0xa27542,x,y+.46,z,.69,.16,.51);for(const dx of [-.23,.23]){this.add("box",0xc4a366,x+dx,y+.29,z,.065,.55,.52);}this.add("box",0xf0cd79,x,y+.34,z+.26,.13,.14,.05);}
   else if(o.type==="deep-healing-well"){const active=!o.used&&!o.sealed;this.add("cylinder",0x626c72,x,y+.15,z,.89,.30,.89);this.add("cylinder",0x9ba9ab,x,y+.31,z,.94,.10,.94);this.add("cylinder",active?0x398cab:0x48565b,x,y+.369,z,.72,.028,.72);for(let i=0;i<8;i++){const a=i*Math.PI/4;this.add("rock",0x9caaae,x+Math.cos(a)*.42,y+.30,z+Math.sin(a)*.42,.22,.25,.22);}if(active){this.add("glow-ball",0xa5f2e7,x,y+.43,z,.28,.045,.28);this.add("glow-ball",0xc8fff0,x,y+.62,z,.09,.20,.09);}}
   else if(o.type==="deep-mushroom"){drawFungus((...args)=>this.add(...args),o.fungus,x,y,z);}
   else if(o.type==="deep-wood"){const h=.75+.10*o.remaining;this.add("cylinder",0x534354,x,y+h*.5,z,.27,h,.27,0,.10);for(const dx of [-1,1]){this.add("branch",0x81718c,x+dx*.16,y+h*.82,z,.15,.50,.16,0,-dx*.65);this.add("rock",0x7ca4aa,x+dx*.24,y+h+.06,z,.23,.29,.22);}this.add("rock",0x99b9b8,x,y+h,z,.30,.24,.30);}
   else if(o.type==="deep-fishing"){continue;} // Water is rendered by terrain, not a solid prop.
   else if(o.type==="deep-floor-key"){
    const gold=0xcfa257;
    for(let j=0;j<12;j++){const a=j*Math.PI/6;this.add("sphere",gold,x-.13+Math.cos(a)*.099,y+.06,z+Math.sin(a)*.099,.052,.048,.052,.36);}
    this.add("box",gold,x+.052,y+.06,z,.27,.048,.05,.36);
    this.add("box",gold,x+.17,y+.06,z+.048,.052,.048,.104,.36);
    this.add("box",gold,x+.075,y+.06,z+.032,.045,.048,.075,.36);
    this.add("glow-ball",0xf5d693,x-.035,y+.095,z,.032,.026,.032);
    this.add("box",0xede0ae,x+.047,y+.087,z-.008,.26,.008,.016,.27);
   }
   else if(o.type==="deep-clue-note"){this.add("box",0xe4d1a1,x,y+.035,z,.30,.035,.23,.25);for(let i=0;i<3;i++)this.add("box",0x716044,x,y+.058,z-.06+i*.055,.18,.009,.014,.25);}
   else if(o.type==="deep-clue-wall"){for(let i=0;i<5;i++){const xx=x+(i-2)*.13;this.add("box",0x30251b,xx,y+1.32,z+.035,.025,.29,.018,0,(i%2?1:-1)*.38);this.add("box",0x30251b,xx,y+1.36,z+.035,.105,.026,.018,0,(i%2?-1:1)*.36);}}
   else if(o.type==="deep-plate"){this.add("box",0x706078,x,y+.05,z,.86,.10,.86);this.add("box",0xb6a4cc,x,y+.105,z,.65,.025,.65);}
   else if(o.type==="mine-decor"||o.type==="cellar-debris"){this.scenery(["logs","crate","barrel"][o.style??0]??"crate",x,y,z);if(o.opened&&o.style===2)this.add("cylinder",0x241b14,x,y+.683,z,.44,.024,.44);}
   else if(o.type==="burrow-decor"){this.scenery(["bush","mushrooms","pillar","pebbles"][o.style??0]??"pebbles",x,y,z);}
   else if(o.type==="rune-relic"){if(w.essenceTrial&&(o.trialKey?.startsWith("lever-")||o.trialKey?.startsWith("valve-")||o.trialKey==="drain"))continue;if(o.ruinSite)drawRuneRuin((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));drawEssenceRelic((...args)=>this.add(...args),o,x,y,z);}
   else if(o.type==="range-deposit"){this.add("box",0x603d29,x,y+.30,z,.94,.55,.68);for(let i=0;i<5;i++)this.add("box",0x986038,x,y+.14+i*.105,z+.35,.91,.087,.035);for(let i=-2;i<=2;i++){const a=i/2*Math.PI/3;this.add("box",0x9b6639,x,y+.57+Math.cos(a)*.18,z+Math.sin(a)*.33,.96,.12,.25,0,0,-a);}for(const dx of [-.34,.34]){this.add("box",0xcfa251,x+dx,y+.32,z+.36,.095,.55,.04);this.add("box",0xcfa251,x+dx,y+.78,z,.095,.065,.65);}this.add("box",0xefd178,x,y+.48,z+.39,.18,.18,.06);this.add("box",0x382a26,x,y+.48,z+.425,.05,.08,.025);this.shopSign("Bank Deposit",x,y+1.18,z,.98,.25,true);}
   else if(o.type==="arcade-prizes"){
    const frame=buildingFrame({x:o.x,y:o.y,width:1,height:1,rotation:o.rotation}),piece=rotatedAdder((...args)=>this.add(...args),frame);
    const b=(col,dx,dy,dz,w,h,d)=>piece("box",col,x+dx,y+dy,z+dz,w,h,d);
    b(0x26324c,0,.45,.22,2.2,.9,.66);b(0xf3c76b,0,.93,.22,2.28,.09,.76);
    b(0x52c9e5,0,.57,.56,2.04,.07,.025);b(0xf28eb7,0,.23,.56,2.04,.06,.025);
    b(0x34304e,0,1.24,.08-PRIZE_COUNTER_BACK,2.18,2.48,.16);
    for(const side of [-1,1])b(0x775d9c,side*1.05,1.25,-.24,.10,2.5,.42);
    for(let row=0;row<3;row++){
     const sy=1.07+row*.43;b(0xf1c975,0,sy,-.20,2.05,.055,.39);
     for(let i=0;i<5;i++){const dx=(i-2)*.39,col=[0xffa1c7,0x7acadd,0xf1d46e,0xa99be5,0x9cdb9e][(i+row)%5];
      if(row===2){piece("ball",col,x+dx,y+sy+.15,z-.19,.22,.25,.20);for(const side of [-1,1])for(let j=0;j<3;j++)piece("ball",col,x+dx+side*(.12+j*.025),y+sy+.17+j*.035,z-.19,.07,.07,.055);piece("ball",0x24263c,x+dx-.045,y+sy+.18,z-.09,.025,.025,.025);piece("ball",0x24263c,x+dx+.045,y+sy+.18,z-.09,.025,.025,.025);}
      else{b(col,dx,sy+.12,-.19,.25,.23,.20);b(0xffefce,dx,sy+.12,-.085,.065,.23,.012);b(0xffefce,dx,sy+.14,-.085,.25,.045,.012);}
      b(0xfff2cb,dx,sy+.035,.005,.16,.05,.018);
     }
    }
    b(0x273653,0,2.38,-.19,2.28,.34,.44);this.shopSign("PRIZE REDEMPTION",x,y+2.38,z+.04,2.12,.23,false,frame);
    this.shopSign("TICKETS  •  PRIZES",x,y+.40,z+.57,1.84,.20,false,frame);
    b(0x202a3a,.74,1.01,.22,.29,.13,.24);b(0x8ddbbd,.74,1.085,.22,.23,.018,.17);
   }
   else if(o.type==="arcade-station"){const g=o.game,accent=[0xf28eb7,0x58c9de,0xf3c76b,0x9b89eb][(Math.floor(o.x)+Math.floor(o.y))%4];const box=(col,dx,dy,dz,a,b,c)=>this.add("box",col,x+dx,y+dy,z+dz,a,b,c);
    const layout=arcadeStationLayout(g);
    if(g==="bowling"){this.buildArcadeLanes(o,y,p.arcadePlay?.id==="bowling");continue;}
    if(isLoungeGame(g)){buildLoungeMachine(this,o,x,y,z);continue;}
    if(g===MOONLIGHT_CLAW){buildMoonlightCabinet(this,w,o,x,y,z);continue;}
    if(isBallCabinet(g)){this.buildBallMachine(o,x,y,z);continue;}
    if(g==="lights"){this.buildLightMachine(o,x,y,z);continue;}
    if(g==="pusher"){
     // Blue redemption cabinet, angled safety glass, chrome tray, payout door and marquee.
     box(0x153b78,0,.12,0,1.48,.24,1.85);box(0x245bab,0,.48,0,1.40,.72,1.78);
     box(0x172d51,0,.45,.905,1.27,.57,.035);box(0x375fa5,0,.46,.93,1.16,.47,.025);
     box(0xd4b367,0,.43,.947,.54,.29,.045);box(0x142338,0,.43,.975,.44,.21,.045);
     box(0x25394b,.46,.68,.94,.19,.24,.045);box(0xc8ccd3,.46,.74,.972,.12,.025,.028);
     box(0x94a2ac,0,.87,.04,1.32,.09,1.60);box(0x677789,0,.96,.02,1.10,.055,1.46);
     box(0x2a3846,0,.90,.82,1.10,.12,.14);box(0xd4b36e,0,.97,.77,1.10,.035,.075);
     for(const side of [-1,1]){
      box(0x345793,side*.68,1.57,-.75,.13,1.39,.20);box(0x345793,side*.68,1.10,.76,.12,.31,.18);
      box(0x83e2e5,side*.65,1.59,-.63,.035,1.11,.035);
      box(0xc6d1d6,side*.58,1.025,.02,.055,.13,1.52);
      const T=this.T,glassKey="coin-pusher-glass";if(!this.materials.has(glassKey))this.materials.set(glassKey,new T.MeshStandardMaterial({color:0x9ddce7,transparent:true,opacity:.14,roughness:.12,metalness:.05,depthWrite:false,side:T.DoubleSide}));
      // Slanted side profile: front is low, back is tall.
      const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute([0,.98,.79,0,1.31,.79,0,2.08,-.77,0,.98,-.77],3));geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();
      const pane=new T.Mesh(geo,this.materials.get(glassKey));pane.position.set(x+side*.63,y,z);pane.userData.plantGeometry=true;this.staticRoot.add(pane);
      // Silver diagonal glass frame.
      for(let j=0;j<16;j++){const f=(j+.5)/16;box(0x9aaab6,side*.65,1.31+.77*f,.79-1.56*f,.075,.08,.115);}
     }
     box(0x263e65,0,1.56,-.80,1.35,1.08,.13);box(0x9aaab1,0,1.42,-.70,1.18,.60,.045);
     box(0x254c88,0,2.15,-.73,1.45,.37,.27);box(0x62d2e2,0,1.965,-.61,1.31,.05,.08);
     this.shopSign("STARLIGHT COIN PUSHER",x,y+2.15,z-.58,1.31,.25,false);
     box(0x345793,0,1.31,.79,1.38,.08,.09);box(0x80b6c9,0,1.27,.82,1.19,.025,.04);
     this.shopSign("COIN & PLUSH PRIZES",x,y+.60,z+.98,1.08,.10,false);
     continue;
    }
    if(g==="wheel"){
     // Deep blue redemption cabinet with curved green hood, black rails and a rotating drum.
     const T=this.T,cy=y+layout.h,cz=z+WHEEL_CENTER_Z;
     box(0x143657,0,.09,0,1.48,.18,1.82);box(0x218ac0,0,.37,.12,1.40,.56,1.48);
     box(0x15547e,0,.66,.56,1.44,.10,.58);box(0x111d2a,0,.73,.66,1.47,.09,.42);
     for(const side of [-1,1]){
      box(0x216da1,side*.66,.52,.10,.14,.92,1.57);
      box(0x358e42,side*.62,1.38,-.40,.18,1.40,.83);
      box(0x8acb43,side*.62,1.79,-.26,.19,.74,1.08);
      // Arc-shaped rails follow the exposed curved drum instead of surrounding a flat monitor.
      for(let j=0;j<18;j++){const t=-WHEEL_ARC+(j+.5)*2*WHEEL_ARC/18,rad=WHEEL_RADIUS+.045;
       this.add("box",0x14222b,x+side*.57,cy+rad*Math.sin(t),cz+rad*Math.cos(t),.085,rad*2*WHEEL_ARC/18+.015,.095,0,0,-t);}
      box(0x1e2c38,side*.53,.73,.53,.13,.12,.44);
      this.add("cylinder",0x1a2c3d,x+side*.56,cy,cz,.34,.10,.34,0,Math.PI/2);
     }
     // Green upper canopy and back; top marquee is separate from the rotating drum.
     for(let j=0;j<14;j++){const t=1.16+(j+.5)*1.63/14,rad=WHEEL_RADIUS+.10;
      this.add("box",j%2?0x82c43e:0x75b939,x,cy+rad*Math.sin(t),cz+rad*Math.cos(t),1.40,rad*1.63/14+.023,.14,0,0,-t);}
     box(0x4b9e45,0,1.28,-.73,1.30,1.33,.20);
     box(0x182b45,0,2.05,-.02,.90,.29,.15);this.shopSign("TICKET SPIN",x,y+2.05,z+.065,.82,.20,false);
     box(0x102a42,-.39,.39,.876,.22,.28,.025);box(0x788a92,-.39,.47,.894,.13,.035,.025);
     box(0x13283a,.38,.31,.876,.25,.13,.025);this.shopSign("1 COIN",x,y+.50,z+.897,.32,.12,false);
     // Fixed red pointers at the reading line, leaving the number itself unobstructed.
     for(const side of [-1,1]){box(0xc62e30,side*.61,layout.h,.60,.10,.09,.20);
      box(0xe94b36,side*.49,layout.h,.65,.24,.045,.065);}
     const key="arcade-ticket-drum-face";let material=this.signMaterials.get(key);
     if(!material){const texture=new T.CanvasTexture(paintWheel(document.createElement("canvas")));texture.colorSpace=T.SRGBColorSpace;texture.wrapT=T.RepeatWrapping;texture.offset.y=-WHEEL_IDLE_ANGLE/(2*Math.PI);texture.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy());material=new T.MeshBasicMaterial({map:texture,toneMapped:false,side:T.DoubleSide});this.signMaterials.set(key,material);}
     this.geo.ticketDrum??=wheelSurfaceGeometry(T);
     const face=new T.Mesh(this.geo.ticketDrum,material);face.position.set(x,cy,cz);this.signRoot.add(face);
     continue;
    }
    if(layout.table){const {w:a,d:b,h}=layout,base=h-.12,wide=["pool","hockey","foos"].includes(g);
     if(h>.2)for(const i of [-1,1])for(const j of [-1,1])box(0x34334c,i*a*.39,base/2,j*b*.38,.15,base,.15);
     box(0x574b73,0,h-.10,0,a,.20,b);box(g==="pool"||g==="foos"?0x36886f:g==="hockey"?0xc6e8ec:0xbc9566,0,h+.005,0,layout.screenW,.025,layout.screenH);
     for(const i of [-1,1]){box(accent,i*(a-.10)/2,h+.045,0,.09,.12,b);if(g!=="hockey")box(0x34334c,0,h+.035,i*(b-.10)/2,a,.09,.09);}
     if(g==="hockey"){
      // Commercial air hockey cabinet: enclosed blower, chrome trim, puck returns and digital scoring.
      const T=this.T,key="air-hockey-playfield";
      if(!this.signMaterials.has(key)){
       const map=new T.CanvasTexture(hockeyPlayfield());map.colorSpace=T.SRGBColorSpace;
       map.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy());
       this.signMaterials.set(key,new T.MeshBasicMaterial({map,toneMapped:false}));
      }
      const field=new T.Mesh(this.signGeometry,this.signMaterials.get(key));
      field.name="Air Hockey Playfield";field.rotation.x=-Math.PI/2;
      field.position.set(x,y+h+.0185,z);field.scale.set(layout.screenW,layout.screenH,1);this.signRoot.add(field);
      box(0x172940,0,h-.26,0,a*.88,.30,b*.82);box(0x233a5c,0,.10,0,a*.76,.20,b*.69);
      for(const side of [-1,1]){
       box(0xe5ecf2,side*(a/2+.005),h-.065,0,.035,.12,b*.95);
       box(0x39c4ed,side*(a/2+.024),h-.065,0,.018,.035,b*.82);
       for(let j=-5;j<=5;j++)box(0x0e1b2a,side*(a*.445),h-.25,j*.075,.015,.08,.035);
       box(0x111b2c,0,h-.27,side*(b*.412),.40,.16,.035);
       box(0xb9cbd6,0,h-.36,side*(b*.435),.43,.035,.14);
      }
      this.shopSign("AIR HOCKEY",x,y+h-.24,z+b*.42,.78,.12,false);
      const goal=layout.screenW*HOCKEY_GOAL/HOCKEY_WIDTH,segment=(a-goal)/2;for(const end of [-1,1]){for(const side of [-1,1])box(0x34334c,side*(goal/2+segment/2),h+.045,end*(b-.10)/2,segment,.12,.09);box(0x182334,0,h-.012,end*(b-.06)/2,goal,.035,.14);box(end===1?0x2879b4:0xb14f60,0,h-.08,end*(b/2+.02),goal,.11,.06);}}
     if(g==="foos")for(let i=-1;i<=1;i++){box(0xc5c8d1,0,h+.07,i*.33,a+.12,.035,.035);for(let j=-2;j<=2;j++)box(i%2?0xf28eb7:0x58c9de,j*.36,h+.08,i*.33,.08,.12,.08);}
     if(g==="bowling")for(let i=-1;i<=1;i++)box(0xf9f1e1,i*.22,h+.14,-1.45,.095,.25,.095);
     if(g==="skee"||g==="hoops"){box(0x35405c,0,h+.43,-b*.43,a,.75,.13);box(accent,0,h+.43,-b*.43+.08,a*.72,.46,.03);}
    }
    else if(g==="darts"){box(0x65493c,0,.83,0,.20,1.65,.22);box(0x503830,0,.08,0,1.05,.16,.65);box(0x583f35,0,1.35,.39,1.65,1.05,.22);for(const [size,col,depth] of [[.91,0x25262a,.52],[.82,0xe0cca3,.53],[.75,0x30302b,.54],[.52,0xceb98e,.55],[.16,0x328d70,.56],[.07,0xbc3947,.57]])this.add("ball",col,x,y+1.35,z+depth,size,size,.022);box(0xe1c8a0,0,.025,1.65,1.2,.03,.075);}
    else {box(0x272940,0,.82,0,1.45,1.65,.95);box(accent,0,1.82,0,1.48,.30,1.0);box(0x0c1728,0,1.35,.49,1.16,.72,.06);box(0x526d9d,0,1.35,.53,1.05,.61,.025);box(accent,0,.84,.56,1.43,.12,.38);for(let j=-1;j<=1;j++)this.add("ball",accent,x+j*.25,y+.93,z+.67,.13,.13,.13);if(isScreenGame(g))this.addAttractScreen(o,x,y,z,layout);}
    if(layout.table){box(0x38425c,0,layout.h-.065,layout.d/2+.016,layout.w*.65,.13,.035);this.shopSign(o.label,x,y+layout.h-.065,z+layout.d/2+.048,Math.min(1.15,layout.w*.65),.105,false);}else this.shopSign(o.label,x,y+2.04,z+.56,1.40,.22,false);
   }
   else if(o.type==="lodestone"){this.add("cylinder",0x8395ae,x,y+.09,z,.8,.18,.8);this.add("rock",0x9589e1,x,y+.65,z,.48,1.03,.48);}
   else if(o.type==="fire"){/* Animated separately by CampfireView. */}
   else if(o.campfireAsh){drawAshPile((...args)=>this.add(...args),x,y,z);}
   else if(o.type==="knight-academy"){const style=buildingStyle(o),f=buildingFrame({x:o.x,y:o.y,width:1,height:1,rotation:o.rotation}),add=rotatedAdder((...args)=>this.add(...args),f);this.building(x,y,z,3.5,2.6,style[0],style[1],true,1,style,add);architectureDetails(add,o,x,y,z,3.5,2.6);}
   else if(/cave|mine-entrance/.test(o.type)){if(!(w.portals??[]).some(p=>Math.abs(p.x-o.x)<.1&&Math.abs(p.y-o.y)<.1&&entranceKind(p)))caveModel((...args)=>this.add(...args),x,y,z,"cave");}
   else if(o.type==="willowfin_axolotl_statue")this.addFurnitureAsset(this.doorRoot,o.type,"Willowfin Axolotl Statue",x,y,z,1,1,o.rotation??0);else if(isMineProp(o.type))drawMineProp((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));
    else if(o.deathGrave){this.add("box",0x545867,x,y+.12,z,.72,.23,.45);this.add("box",0x9a9baa,x,y+.52,z,.52,.68,.20);this.add("box",0xb6b4bc,x,y+.87,z,.35,.16,.20);}
   else if(/chest/.test(o.type)){const f=buildingFrame({x:o.x,y:o.y,width:1,height:1,rotation:o.rotation}),add=rotatedAdder((...args)=>this.add(...args),f);add("box",0x8a5d39,x,y+.18,z,.63,.36,.49);add("ball",0xa77a4a,x,y+.36,z,.65,.26,.50);for(const s of [-1,1]){add("box",0xb7a16e,x+s*.23,y+.23,z+.25,.065,.39,.035);add("box",0xc6ab69,x+s*.23,y+.48,z,.065,.035,.35);}add("box",0xd7b66b,x,y+.27,z+.275,.13,.17,.045);add("box",0x554a38,x,y+.27,z+.305,.034,.055,.015);}
   else if(o.type==="wardrobe"||/counter|city-bank/.test(o.type)){if(!(w.furniture??[]).some(f=>o.x>=f.x&&o.x<f.x+(f.width??1)&&o.y>=f.y&&o.y<f.y+(f.height??1)))this.furniture(o.type==="wardrobe"?"wardrobe":/bank/.test(o.type)?"bank-counter":"counter",x,y,z,o.type==="wardrobe"?1:2.3,1,o.rotation??0);}
   else if(o.item){this.add("rock",0xeedb9b,x,y+.14,z,.26,.27,.26);}
   else if(o.type!=="quest-marker"&&o.type!=="dirt"){this.add("box",0x9a8166,x,y+.20,z,.46,.40,.46);}
  }
  for(const m of w.customMines?.values()??[]){if(m.id==="custom-excavation"&&near(m.x+m.w/2,m.y+m.h/2,12))drawExcavation((...args)=>this.add(...args),m,(a,b)=>this.height(w,a,b));}
   if(w.secretSkilling)drawSecretSkillingDetails((...args)=>this.add(...args),(x,z)=>this.height(w,x,z),near);
   if(w.batCave)drawBatCaveDetails((...args)=>this.add(...args),(x,z)=>this.height(w,x,z),near);
   if(!w.airSanctuary)drawArcaneTrial((...args)=>this.add(...args),w.arcaneTrial,(x,z)=>this.height(w,x,z),near);
   for(const o of w.portals??[]){const x=o.x+.5,z=o.y+.5;if(!near(x,z)||w.essenceTrialHub&&Number.isInteger(o.essenceTrialWing))continue;if(cellar&&o.target==="townhall"){drawCellarExit((...args)=>this.add(...args),x,this.height(w,x,z),z);continue;}if(o.secretSkilling){drawSecretSkillingEntrance((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));continue;}if(o.arcaneAltar){drawArcaneAltarPortal((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));continue;}if(o.roomDoor&&boundaryDoor(w,o))continue;if(o.roomDoor){drawRoomDoor((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));this.addHingedDoor(o,{x:x-.35,y:this.height(w,x,z)+.07,z,yaw:0,h:1.65,width:.70,...matchedDoorFinish(w,o,this.worldSource?.())});continue;}if(o.roomStair){drawRoomStairs((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));continue;}if(o.estatePortal||o.devPitLadder||o.devPitDoor)continue;if((w.customMineFloor||w.batCave)&&o.caveExit){drawCaveExit((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));continue;}const y=this.height(w,x,z),kind=entranceKind(o);if(o.deepGate)continue;if(o.deepDecision){drawDeepDescent((...args)=>this.add(...args),x,0,z,w.deepMineFloor);continue;}if(kind==="slime")continue;if(o.devShaft){drawMineShaft((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));continue;}if(o.devShaftExit){drawMineShaftExit((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));continue;}if(o.devMountainMine)drawMountainMine((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));else if(o.devWall)drawPlacedMine((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));else if(isGroveMineEntrance(o))drawGroveMineEntrance((...args)=>this.add(...args),(a,b)=>this.height(w,a,b));else if(kind&&kind!=="academy")caveModel((...args)=>this.add(...args),x,y,z,kind);}
  if(w.id==="outside"&&near(FISHING_DOCK.x,FISHING_DOCK.z,8))drawFishingDock((...args)=>this.add(...args),w,(x,z)=>this.height(w,x,z));
  if(w.id==="outside"&&w.willowfinHeadwaters&&near(SPRING.x,SPRING.z,4))drawWillowfinSpring((...args)=>this.add(...args),(x,z)=>this.height(w,x,z));
  for(const ladder of w.poolLadders??[])if(near(ladder.x,ladder.z,5))drawPoolLadder((...args)=>this.add(...args),ladder,(x,z)=>this.height(w,x,z));
  if(w.id==="outside")for(const ladder of w.escapeLadders??ESCAPE_LADDERS){if(near(ladder.x,ladder.z,5))drawEscapeLadder((...args)=>this.add(...args),ladder,(x,z)=>this.height(w,x,z));}
  const usedSigns=new Set();this.signRoot.traverse(m=>{if(m.material)for(const mat of Array.isArray(m.material)?m.material:[m.material])usedSigns.add(mat);});for(const [id,mat] of this.signMaterials){if(!usedSigns.has(mat)){mat.map?.dispose();mat.dispose();this.signMaterials.delete(id);}}this.flush(this.staticRoot.children.find(m=>m.userData.parkWorld===w&&(!w.outdoorBoardwalk||outdoorParkContains(w,px,pz,30))));const parkArt=buildThemePark3D(this,w,px,pz);if(parkArt)parkArt.userData.parkWorld=w;this.lastTile=[px,pz];this.lastBuild=now;this.lastWorld=w;this.lastMode=mode;this.lastRailCarIndex=w.railCarIndex;this.renderer.shadowMap.needsUpdate=true;
 }
 // Each nearby map retains its own exact meshes, doors and terrain chunks.
 // The portal draws those meshes in a separate scene, not through the facade.
 initPortalView(){
  const T=this.T;this.portalScene=new T.Scene();this.portalScene.background=new T.Color(0x827b6e);this.portalScene.fog=new T.Fog(0x827b6e,14,25);
  this.portalAmbient=new T.HemisphereLight(0xe9f7ff,0x72745e,1.65);this.portalSun=new T.DirectionalLight(0xfff1dc,1.05);this.portalSun.position.set(-8,13,5);this.portalScene.add(this.portalAmbient,this.portalSun,this.portalSun.target);
  this.portalCamera=new T.PerspectiveCamera(65,1,.025,160);this.portalTarget=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
  this.portalMaterial=new T.ShaderMaterial({uniforms:{portalImage:{value:this.portalTarget.texture}},side:T.DoubleSide,depthTest:true,depthWrite:true,toneMapped:true,
   vertexShader:"varying vec4 clipPos; void main(){clipPos=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position=clipPos;}",
   fragmentShader:"uniform sampler2D portalImage; varying vec4 clipPos; void main(){vec2 uv=clipPos.xy/clipPos.w*0.5+0.5;gl_FragColor=texture2D(portalImage,uv);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"});
  this.portalSurface=new T.Mesh(new T.PlaneGeometry(1,1),this.portalMaterial);this.portalSurface.visible=false;this.portalSurface.frustumCulled=false;this.scene.add(this.portalSurface);
  this.portalActors=new Map();this.portalWarmed=new WeakMap();
 }
 readCache(){return Object.fromEntries(this.cacheFields.map(k=>[k,this[k]]));}
 writeCache(state){for(const k of this.cacheFields)this[k]=state[k];}
 cacheRoots(state){return [state.staticRoot,state.terrainRoot,state.doorRoot,state.signRoot];}
 freshCache(){
  const T=this.T;return {staticRoot:new T.Group(),terrainRoot:new T.Group(),doorRoot:new T.Group(),signRoot:new T.Group(),doorPanels:[],arcadeGlassDoors:[],moonlightCabinets:[],deepGatePanel:null,deepExitGatePanel:null,signMaterials:new Map(),attractScreens:[],lightMachines:[],ballMachines:[],terrainChunks:new Map(),terrainPending:[]};
 }
 discardCache(state){
  for(const root of this.cacheRoots(state)){root.removeFromParent();}
  for(const m of state.staticRoot.children){if(m.userData.plantGeometry)m.geometry.dispose();m.dispose?.();}
  for(const g of [...state.terrainRoot.children])this.disposeTerrainGroup(g);
  for(const mat of state.signMaterials.values()){mat.map?.dispose();mat.dispose();}
  state.staticRoot.clear();state.doorRoot.clear();state.signRoot.clear();
 }
 activateCache(w){
  if(this.cacheWorld===w)return;
  if(this.cacheWorld){const previous=this.readCache();for(const root of this.cacheRoots(previous))root.removeFromParent();this.sceneCaches.set(this.cacheWorld,previous);}
  const next=this.sceneCaches.get(w)??this.freshCache();this.sceneCaches.delete(w);
  if(!this.cacheWorld){for(const root of this.cacheRoots(this.readCache()))root.removeFromParent();}
  this.writeCache(next);this.cacheWorld=w;this.scene.add(...this.cacheRoots(next));this.renderer.shadowMap.needsUpdate=true;
  while(this.sceneCaches.size>3){const [key,old]=this.sceneCaches.entries().next().value;this.discardCache(old);this.sceneCaches.delete(key);this.discardPortalActors(key);this.portalWarmed.delete(key);}
 }
 prepareNeighbor(dest,back,p,now,mode,r,railFrame=null){
  if(dest===this.cacheWorld)return null;
  const active=this.readCache(),state=this.sceneCaches.get(dest)??this.freshCache();
  this.sceneCaches.delete(dest);const f=railFrame??travelDoorFrame(dest,back),x=f.x+f.ix*.8,z=f.z+f.iz*.8,t=dest.tileSize,proxy={...p,x:x*t,y:z*t,devFlying:false,devEditing:false};
  this.writeCache(state);this.prewarming=true;
  try{
   const [ax,az]=nearSceneryAnchor(x,z,4);
   const changed=this.lastWorld!==dest||this.lastMode!==mode||this.lastTile?.[0]!==ax||this.lastTile?.[1]!==az;
   if(changed||now-(this.lastStateCheck??-Infinity)>.25){this.lastStateCheck=now;const stamp=sceneState(dest,proxy,ax,az,r+2);if(changed||this.sceneryStamp!==stamp){this.buildTiles(dest,proxy,now,mode);this.sceneryStamp=stamp;}this.cachedTerrainStamp=terrainState(dest,proxy);}
   const terrainStamp=this.cachedTerrainStamp;this.lastFlying=false;
   this.terrain(dest,Math.floor(x),Math.floor(z),r,terrainStamp,false);this.updateHingedDoors(proxy,now);
   const prepared=this.readCache();this.sceneCaches.set(dest,prepared);return prepared;
  }finally{this.prewarming=false;this.writeCache(active);while(this.sceneCaches.size>3){const [key,old]=this.sceneCaches.entries().next().value;this.discardCache(old);this.sceneCaches.delete(key);this.discardPortalActors(key);this.portalWarmed.delete(key);}}
 }
 portalEntities(w,time,frame,r){
  const T=this.T;let state=this.portalActors.get(w);if(!state){const root=new T.Group(),shadows=new T.Group();root.add(shadows);state={root,shadows,entities:new Map()};this.portalActors.set(w,state);}
  const previous=[this.entities,this.dynamicRoot,this.shadowRoot];[this.entities,this.dynamicRoot,this.shadowRoot]=[state.entities,state.root,state.shadows];
  try{
   for(const e of this.entities.values())e.used=false;
   const walk=(x,z)=>walkHeight(w,x,z);
   const place=(g,x,z)=>{const y=walk(x,z);g.position.set(x,y,z);const shadow=g.userData.contactShadow;if(shadow)positionContactShadow(shadow,x,z,walk,0,g.userData.shadowBoss,g.userData.shadowMounted,w,y);};
   const near=(x,z)=>Math.abs(x-frame.x)<=r+3&&Math.abs(z-frame.z)<=r+3;
   for(const o of w.objects??[]){if(o.collected||o.type!=="npc"||!near(o.x+.5,o.y+.5))continue;const x=o.x+.5,z=o.y+.5,g=this.entity("npc:"+o.id,"axolotl",o,"");place(g,x,z);this.animateCharacter(g,x,z,time,o.npcMoving??false,null,o.npcActivity==="working",1,false,false,o.npcMoving?o.npcHeading??o.facing:o.facing);}
   for(const e of w.enemies??[]){if(e.hp<=0||!near(e.x/w.tileSize,e.y/w.tileSize))continue;const x=e.x/w.tileSize,z=e.y/w.tileSize,g=this.entity("enemy:"+e.id,"enemy",{...e.def,boss:e.boss,modelId:e.modelId},"",e.hp/e.maxHp);place(g,x,z);g.rotation.y=Number.isFinite(e.facingAngle)?Math.PI/2-e.facingAngle:0;this.animateFarmAnimal(g,x,z,time);if(g.userData.deepRig)animateDeepCreature(g.userData.deepRig,e,x,z,time,0);if(g.userData.knightRig)animateKnight(g,e,x,z,time,0);const record=this.entities.get("enemy:"+e.id);if(record?.bar)record.bar.visible=false;}
   for(const [id,e] of this.entities)if(!e.used){this.removeEntity(e);this.entities.delete(id);}
   return state.root;
  }finally{[this.entities,this.dynamicRoot,this.shadowRoot]=previous;}
 }
 discardPortalActors(w){
  const state=this.portalActors.get(w);if(!state)return;
  const previous=[this.entities,this.dynamicRoot,this.shadowRoot];[this.entities,this.dynamicRoot,this.shadowRoot]=[state.entities,state.root,state.shadows];
  try{for(const e of this.entities.values())this.removeEntity(e);state.root.removeFromParent();state.root.clear();this.portalActors.delete(w);}
  finally{[this.entities,this.dynamicRoot,this.shadowRoot]=previous;}
 }
 buildCoachSideDoor(x,side){
  const half=COACH.doorWidth/2;
  for(const slide of [-1,1]){
   const panel=new this.T.Group();panel.position.set(x,0,COACH.doorZ+slide*half/2);
   panel.userData.coachSideDoor={side,slide};this.doorRoot.add(panel);
   const part=(c,y,z,w,h,d)=>this.piece(panel,"box",c,0,y,z,w,h,d,0,0,"metal");
   part(0x426467,.41,0,.15,.82,half);
   part(0x426467,1.61,0,.15,.14,half);
   for(const edge of [-1,1])part(0x426467,1.18,edge*(half/2-.032),.15,.76,.064);
   part(0xc39b58,.73,0,.175,.046,half);
  }
 }
 updateCoachSideDoors(w){
  if(!w.terminalCar)return;
  const train=w.railPosition,pose=train&&terminalExpressCarAt(train,w.railCarIndex??1);
  const side=pose&&expressPlatformSide(train,Math.atan2(-pose.dx,-pose.dz)),open=pose?expressPassengerDoorsOpen(train):0;
  const half=COACH.doorWidth/2;
  for(const panel of this.doorRoot.children){
   const d=panel.userData.coachSideDoor;if(d)panel.position.z=COACH.doorZ+d.slide*(half/2+(d.side===side?open*(half+.025):0));
  }
 }
 buildStationPlatformGates(stop){
  const {edge,halfOpening}=PLATFORM_GATE,z=stop.y+.5+edge,base=stop.height;
  const leaves=[];
  for(let j=0;j<2*PLATFORM_GATE.panels;j++){
   const panel=new this.T.Group(),span=halfOpening/PLATFORM_GATE.panels;
   panel.position.set(stop.x+.5,base,z-.075-(j%PLATFORM_GATE.panels)*.12);
   this.doorRoot.add(panel);leaves.push(panel);
   const part=(color,u,y,d,width,height,depth,finish)=>this.piece(panel,"box",color,u,y,d,width,height,depth,0,0,finish);
   part(0x36565a,0,1.02,0,span,.11,.10);
   part(0x36565a,0,.23,0,span,.10,.10);
   for(let j=0;j<5;j++)part(0x476d70,(j-2)*span/5,.60,0,.056,.86,.09);
   part(0xc19345,0,.76,.053,span-.11,.075,.024);
  }
  const lights=[-1,1].map(side=>this.piece(this.doorRoot,"box",0xd77748,stop.x+.5+side*halfOpening,base+1.365,z,.10,.05,.10,0,0,"emissive"));
  this.stationPlatformGates={leaves,lights,x:stop.x+.5};
 }
 updateStationPlatformGates(w){
  const g=this.stationPlatformGates;if(!g)return;
  const open=terminalGateOpen(w.terminalOneClock),offsets=platformGateLeaves(open);
  for(let i=0;i<g.leaves.length;i++)g.leaves[i].position.x=g.x-offsets[i];
  const color=open>.90?0x94d6a1:0xd77748;
  for(const light of g.lights)light.material=this.material(color,"emissive");
 }
 updateLiveTrains(w,p){
  const T=this.T;this.trainRoot??=new T.Group();if(!this.trainRoot.parent)this.scene.add(this.trainRoot);this.trainModels??=new Map();const active=new Set(),px=p.x/w.tileSize,pz=p.y/w.tileSize;
  for(const a of liveTrains(w)){if(Math.hypot(a.x-px,a.z-pz)>45)continue;active.add(a.id);let g=this.trainModels.get(a.id);
   if(a.terminal){this.updateExpressTrain(a,g);continue;}
   if(!g){g=new T.Group();this.trainRoot.add(g);this.trainModels.set(a.id,g);
   const part=(col,x,y,z,ww,hh,dd)=>this.piece(g,"box",col,x,y,z,ww,hh,dd);
   for(let car=0;car<3;car++){const z=car*1.7;part(0x25394e,0,.27,z,.69,.30,1.6);part(car===1||a.terminal&&car===0?0x397f92:0x9b3d46,0,.70,z,.72,.66,1.57);part(0xd8c49a,0,1.08,z,.76,.15,1.62);for(const side of [-1,1]){for(let j=-1;j<=1;j++)part(0x9ed8ec,side*.37,.82,z+j*.43,.025,.30,.30);for(const end of [-1,1])this.piece(g,"cylinder",0x20252c,side*.31,.19,z+end*.50,.26,.12,.26,0,Math.PI/2);}if(!car)part(0xffefad,0,.72,z-.80,.35,.15,.035);if(a.terminal&&car===2)part(0xffefad,0,.72,z+.80,.35,.15,.035);if(car<2)part(0x252a30,0,.27,z+.85,.25,.12,.20);}
  }g.visible=true;const facing=a.physicalFacing??(a.terminal&&a.schedule.direction<0?-1:1);g.position.set(a.x,a.y+.06,a.z);g.rotation.y=Math.atan2(-a.dx*facing,-a.dz*facing);g.position.x+=a.terminal?Math.sin(g.rotation.y)*-1.7:0;g.position.z+=a.terminal?Math.cos(g.rotation.y)*-1.7:0;}
  for(const [id,g] of this.trainModels)if(!active.has(id))g.visible=false;
 }
 mountSharedExpressCabin(car){
  const T=this.T,root=new T.Group();
  if(!this.sharedExpressCabin){
   const batches=new Map(),items=[],mat=new T.Matrix4(),q=new T.Quaternion(),rot=new T.Euler(),p=new T.Vector3(),size=new T.Vector3();
   drawTerminalCarriage((type,c,x,y,z,a,b,d,ry=0,rz=0,rx=0)=>{
    const key=type+":"+c;if(!batches.has(key))batches.set(key,{type,c,rows:[]});
    batches.get(key).rows.push([x,y,z,a,b,d,ry,rz,rx]);
   },{...COACH_SIZE,sharedBody:true});
   for(const {type,c,rows} of batches.values()){
    const mesh=new T.InstancedMesh(this.geo.box,type==="glow-box"?new T.MeshBasicMaterial({color:c}):this.material(c,"skin"),rows.length);
    rows.forEach(([x,y,z,a,b,d,ry,rz,rx],i)=>{mat.compose(p.set(x,y,z),q.setFromEuler(rot.set(rx,ry,rz)),size.set(a,b,d));mesh.setMatrixAt(i,mat);});mesh.instanceMatrix.needsUpdate=true;
    if(type==="glow-box")mesh.userData.railCabinOwnMaterial=true;
    items.push(mesh);
   }
   this.sharedExpressCabin=new T.Group();this.sharedExpressCabin.add(...items);
  }
  const sx=(EXPRESS_DOOR.side-.11)/(COACH_SIZE.width/2-COACH.wall),sy=(EXPRESS_DOOR.head-EXPRESS_DOOR.sill)/2.16,sz=(EXPRESS_CLEAR_LENGTH-.42)/(COACH_SIZE.height-2);
  const cabin=this.sharedExpressCabin.clone();
  cabin.scale.set(sx,sy,sz);
  cabin.position.set(-COACH_SIZE.width*sx/2,EXPRESS_DOOR.sill-EXPRESS_BASE,-COACH_SIZE.height*sz/2);
  root.add(cabin);car.root.add(root);
  // The detailed coach uses the same floor, seats, and fixtures as the room
  // you enter; the simple placeholder benches belong only to the base kit.
  car.root.children[0].traverse(node=>{if(node.material?.emissive?.getHex()===0x3b3024)node.visible=false;});
 }
 updateExpressTrain(train,group){
  if(!group){
   group=new this.T.Group();this.trainRoot.add(group);this.trainModels.set(train.id,group);
   this.expressKit??=makeExpressKit(this.T);
   group.userData.express=Array.from({length:EXPRESS_CARS},(_,i)=>{const car=makeExpressCar(this.T,this.expressKit,i);group.add(car.root);this.mountSharedExpressCabin(car);car.boardingStep=this.piece(car.root,"box",0xd2ad55,0,.10,0,.43,.052,.45,0,0,"metal");car.boardingStep.visible=false;car.boardingStep.castShadow=false;return car;});
  }
  group.visible=true;
  const doors=expressPassengerDoorsOpen(train);
  for(const car of group.userData.express){
   const pose=terminalExpressCarAt(train,car.index);if(!pose)continue;
   const yaw=Math.atan2(-pose.dx,-pose.dz),pitch=Math.atan2(pose.dy,Math.hypot(pose.dx,pose.dz));
   car.root.position.set(pose.x,pose.y+EXPRESS_BASE,pose.z);car.root.rotation.set(pitch,yaw,0,"YXZ");
   const side=expressPlatformSide(train,yaw);
   const inner=EXPRESS_DOOR.side-.018,run=.58*doors,rise=pose.y+EXPRESS_DOOR.sill-((train.station?.height??pose.y)+ROUTE_PLATFORM_TOP);
   const central=train.station?.stationId==="willowfin-central";
   const doorX=pose.x+Math.sin(yaw)*expressDoorOffset(car.index);
   car.boardingStep.visible=doors>.78&&(!central||Math.abs(doorX-train.station.x-.5)<=PLATFORM_GATE.halfOpening-EXPRESS_DOOR.halfWidth);car.boardingStep.position.set(side*(inner+run/2),EXPRESS_DOOR.sill-EXPRESS_BASE-rise/2-.0215,expressDoorOffset(car.index));
   car.boardingStep.scale.set(Math.hypot(run,rise),.043,EXPRESS_DOOR.halfWidth*1.91);car.boardingStep.rotation.z=-side*Math.atan2(rise,run||.01);
   if(car.side!==side||car.open!==doors){car.side=side;car.open=doors;poseExpressDoors(car,side,doors);}
  }
 }
 renderRailEntry(w,p,viewCamera){
  const surface=this.railEntrySurface;if(surface)surface.visible=false;
  if(w.id!=="outside"||!w.terminalOne||!viewCamera.isPerspectiveCamera||p.devFlying||p.stationTunnel)return;
  const T=this.T,x=p.x/w.tileSize,z=p.y/w.tileSize;
  const candidates=terminalWalkDoors(w,x,z).filter(d=>Math.hypot(d.x-x,d.z-z)<3.3&&railDoorDepth(d,x,z)>EXPRESS_DOOR.side-.10);
  if(!candidates.length)return;
  viewCamera.updateMatrixWorld();
  const point=this.railEntryClip??=new T.Vector4();
  const door=candidates.sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z)).find(d=>{
   if(railDoorDepth(d,viewCamera.position.x,viewCamera.position.z)<EXPRESS_DOOR.side-.018)return false;
   const points=[];
   for(const a of [-EXPRESS_DOOR.halfWidth,EXPRESS_DOOR.halfWidth])for(const y of [EXPRESS_DOOR.sill,EXPRESS_DOOR.head]){
    const q=d.ground(EXPRESS_DOOR.side);
    point.set(q.x+d.fx*a,d.y+y,q.z+d.fz*a,1).applyMatrix4(viewCamera.matrixWorldInverse).applyMatrix4(viewCamera.projectionMatrix);
    points.push([point.x,point.y,point.w]);
   }
   return !!doorRenderBounds(points,960,540,viewCamera.near);
  });
  if(!door)return;
  if(!this.railEntrySurface){
   this.railEntryTarget=new T.WebGLRenderTarget(1,1);
   this.railEntryMat=this.portalMaterial.clone();this.railEntryMat.uniforms.portalImage.value=this.railEntryTarget.texture;
   this.railEntrySurface=new T.Mesh(new T.PlaneGeometry(1,1),this.railEntryMat);this.railEntrySurface.frustumCulled=false;this.scene.add(this.railEntrySurface);
   this.railEntryScene=new T.Scene();this.railEntryScene.background=new T.Color(0x28323a);
   this.railEntryScene.add(new T.HemisphereLight(0xffedcd,0x536576,2.1));this.railEntryDirection=new T.Vector3();
  }
  if(this.railEntrySide!==door.side){
   if(this.railEntryRoom){for(const mesh of this.railEntryRoom.children)if(mesh.userData.railEntrySign)mesh.material.dispose();this.railEntryRoom.removeFromParent();}
   const root=new T.Group();
   drawTerminalCarriage((type,c,x,y,z,a,b,d,ry=0,rz=0,rx=0)=>(this.piece(root,type==="glow-box"?"box":type,c,x,y,z,a,b,d,ry,rz).rotation.x=rx),{...COACH_SIZE,openVestibuleSide:door.side});
   this.railEntryRoom=root;this.railEntryScene.add(root);this.railEntrySide=door.side;
  }
  const loc=viewCamera.position,cam=railVestibulePoint(door,loc.x,loc.z,(p.radius??11)/w.tileSize),dir=viewCamera.getWorldDirection(this.railEntryDirection),pc=this.portalCamera;
  const eyeY=loc.y-door.y-EXPRESS_DOOR.sill;
  // The preview and walk-on use the same vestibule position and facing.
  const dx=(dir.x*door.nx+dir.z*door.nz)*door.side,dz=dir.x*door.fx+dir.z*door.fz;
  const size=this.renderer.getDrawingBufferSize(this.portalBufferSize??=new T.Vector2()),scale=Math.min(.66,1080/Math.max(1,size.x));
  const tw=Math.max(1,Math.round(size.x*scale)),th=Math.max(1,Math.round(size.y*scale));
  if(this.railEntryTarget.width!==tw||this.railEntryTarget.height!==th)this.railEntryTarget.setSize(tw,th);
  pc.aspect=viewCamera.aspect;pc.fov=viewCamera.fov;pc.updateProjectionMatrix();pc.position.set(cam.x,eyeY,cam.z);pc.lookAt(cam.x+dx,eyeY+dir.y,cam.z+dz);
  const mesh=this.railEntrySurface,q=door.ground(EXPRESS_DOOR.side-.027);
  mesh.position.set(q.x,door.y+(EXPRESS_DOOR.sill+EXPRESS_DOOR.head)/2,q.z);
  mesh.rotation.y=Math.atan2(door.nx,door.nz);
  mesh.scale.set(EXPRESS_DOOR.halfWidth*2*door.open-.038,EXPRESS_DOOR.head-EXPRESS_DOOR.sill-.035,1);
  const prev=this.renderer.getRenderTarget(),shadow=this.renderer.shadowMap.enabled,clips=this.renderer.clippingPlanes;
  try{this.renderer.shadowMap.enabled=false;this.renderer.clippingPlanes=[];this.renderer.setRenderTarget(this.railEntryTarget);this.renderer.clear();this.renderer.render(this.railEntryScene,pc);mesh.visible=true;}
  finally{this.renderer.setRenderTarget(prev);this.renderer.shadowMap.enabled=shadow;this.renderer.clippingPlanes=clips;}
 }
 railSceneryBase(w,x,z){
  // Keep a low-resolution copy of the actual landscape behind the streaming
  // chunks so a fast train never reveals the sky below the ground.
  const T=this.T,step=3,r=39,ax=Math.floor(x/12)*12,az=Math.floor(z/12)*12,key=ax+","+az+":"+(w.terrainRevision??0);
  if(this.railBackdropKey===key&&this.railBackdropWorld===w)return this.railBackdrop;
  this.railBackdrop?.geometry.dispose();
  const positions=[],shades=[],indices=[],n=r*2/step+1,tint=new T.Color();
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const wx=ax-r+i*step,wz=az-r+j*step,tile=w.streamPhysicalGroundTile?.(Math.floor(wx),Math.floor(wz))??"G",water=w.waterModel?.sample(wx,wz);
   const h=water?.edge>=0?water.height-.55:groundHeight(w,wx,wz)-.95;
   positions.push(wx,h,wz);tint.set(colors[tile]??colors.G);shades.push(tint.r,tint.g,tint.b);
   if(i&&j){const k=j*n+i;indices.push(k-n-1,k-1,k-n,k-n,k-1,k);}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));geo.setAttribute("color",new T.Float32BufferAttribute(shades,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  this.railBackdropMat??=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  this.railBackdrop=new T.Mesh(geo,this.railBackdropMat);this.railBackdropWorld=w;this.railBackdropKey=key;
  return this.railBackdrop;
 }
 renderRailScenery(w,p,time,weather,viewCamera){
  if(!w.railCar){if(this.railWindows)this.railWindows.visible=false;return null;}
  const pos=w.railPosition,world=this.worldSource?.();if(!pos||!world||!viewCamera.isPerspectiveCamera)return null;
  const T=this.T;
  if(!this.railWindows){
   this.railWindows=new T.Group();this.scene.add(this.railWindows);
   this.railGlassMaterial=new T.MeshBasicMaterial({color:0xb3d7de,opacity:.075,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false});
   this.railWorldFrame=new T.Group();this.railWorldFrame.matrixAutoUpdate=false;
  }
  const group=this.railWindows,key=w.width+","+w.height;group.visible=true;
  if(this.railWindowLayout!==key){
   for(const node of [...group.children]){node.geometry.dispose();group.remove(node);}
   for(let side=0;side<2;side++){
    const {positions}=coachWindowBuffers(w.width,w.height,side,!w.terminalCar),mesh=new T.BufferGeometry();
    mesh.setAttribute("position",new T.Float32BufferAttribute(positions,3));mesh.computeBoundingSphere();
    group.add(new T.Mesh(mesh,this.railGlassMaterial));
   }
   this.railWindowLayout=key;
  }
  const car=terminalExpressCarAt(pos,w.railCarIndex??1)??pos,n=Math.hypot(car.dx,car.dz)||1,fx=car.dx/n,fz=car.dz/n,rx=-fz,rz=fx;
  const loc=viewCamera.position,cx=w.width/2,cz=w.height/2;
  // The fit of the exterior body defines the cabin's scale. Transform the
  // actual outside meshes into the coach's coordinates, not a second camera
  // or a texture. Window parallax, depth and the horizon use the player camera.
  const scale=2*(EXPRESS_DOOR.side-.055)/(w.width-2*(COACH.wall+COACH.wallDepth/2));
  const sx=scale,sy=scale,sz=scale; // Same units on each axis: trees and buildings keep their real proportions.
  const eyeX=car.x+fx*(cz-loc.z)*sz+rx*(loc.x-cx)*sx,eyeZ=car.z+fz*(cz-loc.z)*sz+rz*(loc.x-cx)*sx;
  const state=this.prepareNeighbor(world,null,p,time,"first",this.mobile?15:20,{x:eyeX,z:eyeZ,ix:0,iz:0});if(!state)return null;
  const frame=this.railWorldFrame,roots=this.cacheRoots(state),backdrop=this.railSceneryBase(world,eyeX,eyeZ),base=car.y+EXPRESS_DOOR.sill+.87-1.05*scale;
  frame.matrix.set(rx/sx,0,rz/sx,cx-(rx*car.x+rz*car.z)/sx,
   0,1/sy,0,-base/sy,-fx/sz,0,-fz/sz,cz+(fx*car.x+fz*car.z)/sz,0,0,0,1);
  frame.matrixWorldNeedsUpdate=true;frame.add(backdrop,...roots);this.scene.add(frame);
  const hour=((weather?.minutes??720)%1440)/60,day=clamp(Math.sin((hour-6)*Math.PI/12)*1.2+.12,0,1),sky=new T.Color(0x26364f).lerp(new T.Color(0xb4d5e6),day);
  this.scene.background.copy(sky);this.scene.fog.color.copy(sky);this.scene.fog.near=62;this.scene.fog.far=this.mobile?124:165;
  const far=viewCamera.far;viewCamera.far=Math.max(far,190);viewCamera.updateProjectionMatrix();
  return ()=>{frame.removeFromParent();frame.clear();viewCamera.far=far;viewCamera.updateProjectionMatrix();};
 }
 renderDoorPortal(w,p,time,mode,r,camera,weather){
  this.portalSurface.visible=false;if(mode==="top"||p.devFlying||p.bossCinematic)return;
  const world=this.worldSource?.();if(!world)return;
  const px=p.x/w.tileSize,pz=p.y/w.tileSize,candidates=[];
  for(const o of w.portals??[]){
   if(!isTravelDoor(w,o,world))continue;const f=travelDoorFrame(w,o),q=doorLocal(f,px,pz),d=Math.hypot(q.side,q.depth);if(d>9||q.depth<-.8)continue;
   const dest=o.target==="outside"?world:world.interiors?.[o.target],back=dest&&reciprocalDoor(world,w,o,dest);if(!back||dest===w)continue;
   candidates.push({o,f,d,dest,back});
  }
  candidates.sort((a,b)=>Number(doorOpenFraction(b.o,time*1000,p)>0)-Number(doorOpenFraction(a.o,time*1000,p)>0)||a.d-b.d);
  if(!candidates.length)return;
  const T=this.T,size=this.renderer.getDrawingBufferSize(this.portalBufferSize??=new T.Vector2()),scale=this.mobile?.55:.8;
  const tw=Math.max(1,Math.round(size.x*scale)),th=Math.max(1,Math.round(size.y*scale));
  camera.updateMatrixWorld(true);
  const scratch=this.portalClipPoint??=new T.Vector4();
  let selected=null;
  for(const candidate of candidates){
   const {o,f,d}=candidate,panel=this.doorPanels.find(a=>a.o===o);
   if(!panel||d>6.5)continue;
   const srcY=panel.d.y,width=panel.d.width??.82,height=panel.d.h,points=[];
   for(const side of [-width/2,width/2])for(const y of [srcY,srcY+height]){
    scratch.set(f.x-f.ix*.025+f.iz*side,y,f.z-f.iz*.025-f.ix*side,1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
    points.push([scratch.x,scratch.y,scratch.w]);
   }
   const bounds=doorRenderBounds(points,tw,th,camera.near);
   if(bounds){selected={...candidate,srcY,width,height,bounds};break;}
  }
  if(!selected){
   // While walking through a door, still get the destination ready if the
   // player turns the camera away. Don't render it until it is visible.
   const pass=p.doorPassage?.sceneId===w.id?p.doorPassage.frame:null;
   const crossing=pass&&candidates.find(c=>c.f.x===pass.x&&c.f.z===pass.z);
   if(crossing)this.prepareNeighbor(crossing.dest,crossing.back,p,time,mode,r);
   return;
  }
  const {o,f,dest,back,srcY,width,height,bounds}=selected;
  const state=this.prepareNeighbor(dest,back,p,time,mode,r);
  if(!state)return;
  const opening=doorOpenFraction(o,time*1000,p);
  if(opening<=0&&(state.terrainPending?.length||this.portalWarmed?.get(dest)===state.sceneryStamp))return;
  const to=travelDoorFrame(dest,back),link=doorLink(f,to),destPanel=state.doorPanels.find(a=>a.o===back),dy=walkHeight(w,f.x,f.z)-walkHeight(dest,to.x,to.z);
  const {cs,sn}=link,pc=this.portalCamera,position=camera.position;
  pc.position.set((position.x-link.x)*cs-(position.z-link.z)*sn,position.y-dy,(position.x-link.x)*sn+(position.z-link.z)*cs);
  pc.quaternion.copy(camera.quaternion).premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-link.angle));pc.projectionMatrix.copy(camera.projectionMatrix);pc.projectionMatrixInverse.copy(camera.projectionMatrixInverse);pc.updateMatrixWorld(true);
  const surface=this.portalSurface;
  surface.position.set(f.x-f.ix*.025,srcY+height/2,f.z-f.iz*.025);surface.rotation.y=Math.atan2(f.ix,f.iz);surface.scale.set(width-.012,height-.018,1);
  if(this.portalTarget.width!==tw||this.portalTarget.height!==th)this.portalTarget.setSize(tw,th);
  this.portalTarget.scissor.set(...bounds);this.portalTarget.scissorTest=true;
  const outdoor=dest.id==="outside"||dest.balconyView,hour=((weather?.minutes??720)%1440)/60,day=outdoor?clamp(Math.sin((hour-6)*Math.PI/12)*1.2+.12,0,1):.65;
  const sky=outdoor?new T.Color(0x26364f).lerp(new T.Color(0xb4d5e6),day):new T.Color(0x827b6e);this.portalScene.background.copy(sky);this.portalScene.fog.color.copy(sky);this.portalAmbient.intensity=outdoor?.65+day*1.15:1.65;this.portalSun.intensity=outdoor?.18+day*2.1:1.05;
  const roots=this.cacheRoots(state),actors=this.portalEntities(dest,time,to,r);this.portalScene.add(...roots,actors);
  const previousTarget=this.renderer.getRenderTarget(),previousClips=this.renderer.clippingPlanes,previousShadow=this.renderer.shadowMap.enabled,previousDoorVisible=destPanel?.g.visible,previousPlayer=this.surface.player.value.clone(),previousWind=this.surface.wind.value;
  try{
   if(destPanel)destPanel.g.visible=false;
   // Exclude geometry on the viewer's side of the destination threshold.
   const normal=new T.Vector3(to.ix,0,to.iz);this.renderer.clippingPlanes=[new T.Plane().setFromNormalAndCoplanarPoint(normal,new T.Vector3(to.x+to.ix*.015,0,to.z+to.iz*.015))];
   this.surface.player.value.set(to.x,walkHeight(dest,to.x,to.z)+.65,to.z);this.surface.wind.value=outdoor?clamp((weather?.wind??8)/24,.12,1.7):0;this.renderer.shadowMap.enabled=false;this.renderer.setRenderTarget(this.portalTarget);this.renderer.clear();this.renderer.render(this.portalScene,pc);surface.visible=opening>0;if(!state.terrainPending?.length)this.portalWarmed.set(dest,state.sceneryStamp);
  }finally{this.surface.player.value.copy(previousPlayer);this.surface.wind.value=previousWind;this.renderer.setRenderTarget(previousTarget);this.renderer.clippingPlanes=previousClips;this.renderer.shadowMap.enabled=previousShadow;if(destPanel)destPanel.g.visible=previousDoorVisible;for(const root of roots)root.removeFromParent();actors.removeFromParent();}
 }
 disposePortalView(){this.railWindows?.removeFromParent();for(const node of this.railWindows?.children??[])node.geometry.dispose();this.railGlassMaterial?.dispose();this.railWorldFrame?.clear();this.railEntryTarget?.dispose();this.railEntryMat?.dispose();this.railEntrySurface?.geometry.dispose();this.railEntrySurface?.removeFromParent();this.railEntryRoom?.clear();this.railBackdrop?.geometry.dispose();this.railBackdropMat?.dispose();for(const state of this.sceneCaches.values())this.discardCache(state);this.sceneCaches.clear();for(const w of this.portalActors.keys())this.discardPortalActors(w);this.portalSurface.geometry.dispose();this.portalMaterial.dispose();this.portalTarget.dispose();}
 addHingedDoor(o,d){const g=new this.T.Group(),w=d.width??.82;g.position.set(d.x,d.y,d.z);this.doorRoot.add(g);this.piece(g,"box",d.metal?0x555f64:d.color??0x90623a,w/2,d.h/2,0,w,d.h,.09,0,0,d.metal?"metal":"skin");for(const side of [-1,1]){for(let k=1;k<6;k++)this.piece(g,"box",d.metal?0x353f46:0x654529,k*w/6,d.h/2,side*.048,.017,d.h*.95,.014);for(const yy of [d.h*.22,d.h*.78])this.piece(g,"box",d.frame??(d.metal?0x899398:0x4c3d2d),w/2,yy,side*.065,w*.95,.065,.025);this.piece(g,"ball",d.metal?0xc6ced4:0xd6b574,w*.85,d.h*.51,side*.075,.075,.075,.075,0,0,"metal");}this.doorPanels.push({o,d,g});}
 updateHingedDoors(p,time){for(const {o,d,g} of this.doorPanels){const fraction=doorOpenFraction(o,time*1000,p);g.visible=true;
  // Both exterior and interior facades expose local +Z to the player.
  // Swing into that clear half-space rather than into solid wall geometry.
  g.rotation.y=d.yaw-Math.PI*0.55*fraction;
 }}
 axolotl(group,a={}){return buildRig(this.T,group,(...args)=>this.piece(...args),{...a,skin:color(a.skin,0xe991b4),belly:color(a.belly,0xffe0e4),gill:color(a.gills,0xc8588a),eye:color(a.eyeColor,0x233244),accessory:color(a.accessoryColor,0xe6b859)},armorModel);}
 animateCharacter(g,x,z,time,moving,walkTime,working=false,attack=1,holding=false,mounted=false,facing="down"){const state=g.userData.gait??={};const dt=Math.min(.1,Math.max(0,time-(state.time??time)));updateGait(state,time,x,z,moving,walkTime);const pose=gaitPose(state.phase,state.amount,time,working,attack,holding,mounted);const rig=g.userData.rig;if(rig)applyGait(rig,pose);g.rotation.y=smoothFacing(state.heading,Number.isFinite(facing)?facing:facingYaw(facing),dt);state.heading=g.rotation.y;return pose;}

 buildFarmAnimal(g,kind,c,key){
  const T=this.T,rig=new T.Group();g.add(rig);g.userData.farmAnimal={rig,kind,legs:[],head:null};
  const animal=g.userData.farmAnimal,part=(group,...args)=>this.piece(group,...args),seed=[...key].reduce((n,ch)=>n+ch.charCodeAt(0),0);
  if(kind==="chicken"){
   const feather=seed%4===0?0xb88a5b:0xf1eee3,wing=seed%4===0?0x9b6c43:0xd9d7cc;
   part(rig,"ball",feather,0,.37,-.04,.46,.42,.62,0,0,"cloth");
   for(const side of [-1,1]){part(rig,"ball",wing,side*.19,.38,-.08,.13,.27,.43,0,side*.14,"cloth");for(let i=0;i<3;i++)part(rig,"ball",feather,side*.235,.35+i*.035,-.19+i*.075,.035,.12,.19,0,0,"cloth");}
   for(let i=0;i<4;i++){const tail=part(rig,"ball",wing,(i-1.5)*.075,.50,-.34,.105,.29,.15,0,(i-1.5)*.13,"cloth");tail.rotation.x=-.58;}
   const head=new T.Group();head.position.set(0,.48,.20);rig.add(head);animal.head=head;
   part(head,"ball",feather,0,.11,.025,.25,.31,.26,0,0,"cloth");
   part(head,"ball",feather,0,.25,.10,.27,.25,.25,0,0,"cloth");
   const beak=part(head,"cone",0xdca441,0,.21,.27,.13,.17,.12);beak.rotation.x=Math.PI/2;
   for(const side of [-1,1]){part(head,"ball",0x382e24,side*.118,.27,.154,.033,.039,.035,0,0,"gloss");part(head,"ball",0xfef9e8,side*.129,.28,.164,.012,.012,.012);part(head,"ball",0xc73d37,side*.035,.105,.21,.065,.12,.06);}
   for(let i=0;i<3;i++)part(head,"ball",0xc53a32,0,.38+(i===1?.035:0),.045+i*.065,.065,.11,.075);
   for(const side of [-1,1]){const leg=new T.Group();leg.position.set(side*.095,.24,-.025);rig.add(leg);animal.legs.push(leg);part(leg,"cylinder",0xc28a32,0,-.105,0,.035,.21,.035);for(let i=0;i<3;i++)part(leg,"box",0xc28a32,(i-1)*.025,-.215,.055,.022,.026,.13,(i-1)*.25);}
  }else{
   const cow=kind==="cow",body=cow?0xe7e2d5:0x936847,dark=cow?0x433c35:0x514033;
   part(rig,"ball",body,0,.68,-.08,.64,.64,1.03,0,0,"cloth");
   if(cow)for(const side of [-1,1]){part(rig,"ball",dark,side*.30,.76,-.20,.09,.36,.40,0,0,"cloth");part(rig,"ball",dark,side*.30,.57,.15,.07,.27,.26,0,0,"cloth");}
   const head=new T.Group();head.position.set(0,.76,.39);rig.add(head);animal.head=head;
   part(head,"ball",body,0,.13,.08,.39,.48,.40,0,0,"cloth");part(head,"ball",cow?0xcfa6a2:dark,0,.02,.25,.35,.24,.30);
   for(const side of [-1,1]){part(head,"ball",0x27251f,side*.17,.21,.19,.052,.061,.045,0,0,"gloss");part(head,"ball",dark,side*.23,.27,.04,.19,.10,.12,0,side*.45);part(head,"ball",0x43312c,side*.075,.03,.39,.052,.035,.025);if(cow)part(head,"cone",0xd9c6a4,side*.13,.41,.055,.09,.20,.09,0,-side*.30);}
   for(const side of [-1,1])for(const z of [-.37,.28]){const leg=new T.Group();leg.position.set(side*.20,.48,z);rig.add(leg);animal.legs.push(leg);part(leg,"cylinder",body,0,-.18,0,.13,.38,.13,0,0,"cloth");part(leg,"box",dark,0,-.405,.015,.15,.15,.18);}
   const tail=part(rig,"cylinder",dark,0,.50,-.60,.045,.45,.045);tail.rotation.x=.22;part(rig,"ball",dark,0,.29,-.64,.10,.16,.10);
  }
 }
 animateFarmAnimal(g,x,z,time){
  const a=g.userData.farmAnimal;if(!a)return;const old=a.last,moving=!!old&&Math.hypot(x-old.x,z-old.z)>.002;a.last={x,z};
  const phase=time*(moving?12:2)+x*.7+z*.8;
  a.legs.forEach((leg,i)=>{leg.rotation.x=moving?Math.sin(phase+i*Math.PI)*.42:0;});
  if(a.head){a.head.rotation.x=moving?Math.sin(phase)*.10:a.kind==="chicken"?Math.max(0,Math.sin(phase*.48))**10*.62:Math.sin(phase)*.035;}
  a.rig.position.y=moving?Math.abs(Math.sin(phase))*.018:0;
 }
 entity(key,type,appearance={},label="",hp=1){let e=this.entities.get(key);const stamp=JSON.stringify([type,appearance.skin,appearance.gills,appearance.belly,appearance.eyeColor,appearance.eyes,appearance.gillStyle,appearance.tail,appearance.pattern,appearance.head,appearance.face,appearance.neck,appearance.blush,appearance.accessoryColor,appearance.color,appearance.appearance,appearance.trialModel,appearance.modelId,appearance.tutorialCostume,appearance.bodyModel,appearance.boss,appearance.mount,appearance.gear]);if(e?.stamp!==stamp){if(e)this.removeEntity(e);const g=new this.T.Group();this.dynamicRoot.add(g);e={g,stamp,label:null,bar:null,used:false};this.entities.set(key,e);if(type==="axolotl"||type==="enemy"){const shadow=createContactShadow(this.T,this.contactShadowTexture);this.shadowRoot.add(shadow);e.shadow=shadow;g.userData.contactShadow=shadow;g.userData.shadowBoss=!!appearance.boss;g.userData.shadowMounted=!!appearance.mount;}
   if(type==="axolotl"){g.userData.rig=this.axolotl(g,appearance);if(appearance.mount){this.piece(g,"ball",0x8f694c,0,.15,0,.60,.50,1.03);this.piece(g,"ball",0x93694d,0,.54,.46,.27,.50,.35);}}
   else if(type==="enemy"){const c=color(appearance.color,0x6ea66a),a=appearance.appearance??"";if(Number.isInteger(appearance.trialModel)){g.userData.trialGuardian=buildTrialGuardian(this,g,appearance.trialModel,c);}else if(deepModel(appearance.modelId)){g.userData.deepRig=buildDeepCreature(this.T,g,(...args)=>this.piece(...args),appearance.modelId,appearance);}else if(a==="knight"){g.userData.knightRig=buildKnight(this.T,g,(...args)=>this.piece(...args),armorModel,appearance);}else if(/^(chicken|cow|horse)$/.test(a)){this.buildFarmAnimal(g,a,c,key);}
    else if(a==="bat"){g.userData.ridgeBat=buildRidgeBat(this.T,g,(...args)=>this.piece(...args),c);}
    else if(a==="practice-board"){
     const {height,radius,face}=PRACTICE_BOARD;
     this.piece(g,"box",0x73573d,0,height*.46,-.04,.13,height*.92,.13);
     this.piece(g,"box",0x8e765d,0,.06,-.03,.74,.12,.34);
     this.piece(g,"cylinder",0x9d7649,0,height,.015,radius*2+.06,.15,radius*2+.06).rotation.x=Math.PI/2;
     for(const [i,ring] of [...PRACTICE_RINGS].reverse().entries()){
      const d=radius*2*ring.edge;this.piece(g,"circle",ring.color,0,height,face-.008+i*.002,d,d,1);
     }
     g.userData.practiceDot=this.piece(g,"ball",0x70f9e2,0,height,face+.015,.052,.052,.044,0,0,"emissive");
    }
    else if(a==="practice-crystal"){
     this.piece(g,"cylinder",0x454759,0,.16,0,.72,.29,.72);
     this.piece(g,"cylinder",0xa8977a,0,.32,0,.52,.10,.52);
     this.piece(g,"rock-3",0x746aa7,0,.72,0,.56,.86,.52,0,.35,"gloss");
     this.piece(g,"rock-2",0x9e9bd5,0,.91,.05,.33,.63,.35,0,-.25,"gloss");
     g.userData.practiceDot=this.piece(g,"ball",0xc8baff,0,.86,.26,.12,.12,.12,0,0,"emissive");
    }
    else if(a==="range_target"){const r=appearance.rangeRadius??.42;this.piece(g,"box",0x795638,0,.43,0,.09,.86,.09);for(const [scale,col,z] of [[1,c,.02],[.72,0xf8eee0,.045],[.48,0xb93a3a,.07],[.22,0xffd752,.095]])this.piece(g,"ball",col,0,.9,z,r*2*scale,r*2*scale,.09);}
    else if(a==="range_axolotl"){g.userData.rig=this.axolotl(g,{skin:"#f4a5c7",gills:"#df598c"});}
    else if(/dummy/i.test(a)){this.piece(g,"box",0x785838,0,.083,0,.63,.166,.54);this.piece(g,"box",c,0,.48,0,.53,.63,.43);this.piece(g,"ball",0xaeb8bf,0,.92,0,.49,.47,.45);this.piece(g,"box",0x383f45,0,.94,.21,.30,.055,.05);this.piece(g,"box",0xc3c7c6,.37,.5,.15,.08,.7,.08);}
    else if(a==="rat"){this.piece(g,"ball",c,0,.22,-.02,.56,.40,.80);this.piece(g,"ball",c,0,.30,.37,.37,.29,.38);this.piece(g,"ball",0xa4978a,0,.265,.52,.23,.19,.23);this.piece(g,"ball",0xb6817d,0,.28,.65,.075,.065,.065);for(const s of [-1,1]){this.piece(g,"ball",c,s*.158,.45,.30,.17,.19,.085);this.piece(g,"ball",0xb88b83,s*.158,.465,.347,.104,.127,.028);this.piece(g,"ball",0x292325,s*.14,.345,.50,.060,.063,.052);for(const z of [-.23,.27])this.piece(g,"ball",0xb18c7d,s*.175,.057,z,.132,.092,.18);}const tail=this.piece(g,"cylinder",0xa4786c,0,.095,-.60,.042,.52,.042);tail.rotation.x=Math.PI/2;}
    else if(/mole/i.test(a)){this.piece(g,"ball",c,0,.28,0,.61,.49,.83);this.piece(g,"ball",c,0,.38,.39,.42,.34,.39);this.piece(g,"ball",0x453c3b,0,.36,.58,.10,.09,.10);for(const s of [-1,1])this.piece(g,"ball",c,s*.16,.56,.33,.16,.19,.10);this.piece(g,"cylinder",0xa4786c,0,.16,-.55,.05,.55,.05,0,0).rotation.x=Math.PI/2;}
    else{const body=/slime/i.test(a+" "+(appearance.name??""))?new this.T.Group():g;if(body!==g){g.add(body);g.userData.slimeBody=body;}this.piece(body,"ball",c,0,.315,0,.85,.63,.77,0,0,"gloss");for(const s of [-1,1])this.piece(body,"ball",0x223632,s*.17,.40,.34,.08,.10,.06);}
    if(appearance.boss&&!g.userData.deepRig)g.scale.setScalar(1.7);
   }else if(type!=="entrance"&&type!=="construction-readout"&&type!=="monster-pickup")this.piece(g,"rock",0xffd46c,0,.16,0,.27,.30,.27);
  }
  e.used=true;e.g.visible=true;if(label!==e.labelText){if(e.label){e.g.remove(e.label);e.label.material.map.dispose();e.label.material.dispose();}e.label=null;e.labelText=label;if(label&&type==="construction-readout"){const T=this.T,canvas=paintConstructionReadout(document.createElement("canvas"),label.split("\n")),tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:true,depthWrite:false,toneMapped:false}));s.scale.set(3.4,3.4*canvas.height/canvas.width,1);s.position.y=1.25+s.scale.y/2;e.g.add(s);e.label=s;}else if(label){const T=this.T,canvas=document.createElement("canvas");canvas.width=256;canvas.height=48;const c=canvas.getContext("2d");c.fillStyle="#172e32dd";c.fillRect(0,0,256,48);c.fillStyle="#fff1ce";c.font="bold 22px system-ui";c.textAlign="center";c.textBaseline="middle";c.fillText(label,128,24,246);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const m=new T.SpriteMaterial({map:tex,depthTest:true});const s=new T.Sprite(m);s.position.y=type==="entrance"?1.85:e.g.userData.deepRig?e.g.userData.deepRig.height*e.g.userData.deepRig.p.size+.30:e.g.userData.trialGuardian?1.98:1.36;s.scale.set(type==="entrance"?2.8:2.1,.39,1);e.g.add(s);e.label=s;}}
  if(type==="enemy"){if(!e.bar){const bar=new this.T.Mesh(this.geo.box,this.material(0xe05957));bar.position.set(0,e.g.userData.deepRig?e.g.userData.deepRig.height*e.g.userData.deepRig.p.size+.12:e.g.userData.trialGuardian?1.76:1.12,0);e.g.add(bar);e.bar=bar;}e.bar.scale.set(clamp(hp,0,1)*.66,.065,.065);e.bar.visible=hp>0;}
  return e.g;
 }
 updateTool(player,tool,q,time,working,mode,appearance,pose,bowDraw=0,bowDrawing=false){
 const id=tool?.id??tool?.toolType??tool?.name??"",first=mode==="first",bow=heldType(tool)==="bow",key=id+":"+(tool?.ballWeight??"")+":"+first+":"+(appearance?.skin??"")+":"+(appearance?.gear?.gloves?.id??"");
 if(this.toolStamp!==key||this.toolParent!==player){
  this.toolModel?.removeFromParent();this.toolStamp=key;this.toolParent=player;const group=new this.T.Group();this.toolModel=group;(first?this.hand:player.userData.rig?.grip??player).add(group);
  const skin=color(appearance?.skin,0xe991b4),glove=appearance?.gear?.gloves;
  if(first)addCompactRightHand(this,group,skin,glove,bow,!!id);
  const art=bow?new this.T.Group():group;if(bow){group.add(art);group.userData.bowArt=art;}
  if(id==="lane_ball")this.piece(art,"ball",ballColor(tool.ballWeight),0,.15,.04,.27,.27,.27,0,0,"gloss");else if(id)heldModel((...args)=>this.piece(art,...args),tool,true);
  if(bow&&bowDimensions(tool).strung){
   group.userData.bowStrings=Array.from({length:2},()=>this.piece(art,"cylinder",0xe3d8bf,0,0,0,.007,.44,.007,0,0,"cloth"));
   if(first){const arrow=new this.T.Group();art.add(arrow);group.userData.nockedArrow=arrow;this.piece(arrow,"cylinder",0xbda078,.34,0,0,.014,.68,.014,0,-Math.PI/2);this.piece(arrow,"cone",0xbfc8ca,.70,0,0,.047,.085,.047,0,-Math.PI/2,"metal");for(const side of [-1,1])this.piece(arrow,"box",0xe4d7ad,.055,0,side*.012,.10,.038,.012);const drawHand=new this.T.Group();art.add(drawHand);addCompactRightHand(this,drawHand,skin,glove,true,true);drawHand.scale.setScalar(.84);group.userData.drawHand=drawHand;arrow.visible=false;group.userData.drawHand.visible=false;}
  }
 }
 this.hand.visible=first;const model=this.toolModel;model.scale.setScalar(1);const handPose=first?rightHandPose(pose,bow,!!id):{x:0,y:0,z:.045,pitch:0,yaw:0,roll:-.45};model.position.set(handPose.x,handPose.y,handPose.z);
 model.rotation.set(handPose.pitch+(first&&!bow?((working?Math.sin(time*11)*.45:0)-(q<1?Math.sin(q*Math.PI)*1.15:0)):0),handPose.yaw,handPose.roll);model.visible=first||!!id;
 if(bow){const art=model.userData.bowArt;art.rotation.y=first?Math.PI/2:-Math.PI/2;const segments=bowStringSegments(bowDimensions(tool).size,bowDraw);for(const [i,string] of (model.userData.bowStrings??[]).entries()){const s=segments[i];string.position.set(s.x,s.y,0);string.scale.set(.007,s.length,.007);string.rotation.z=s.angle;}const arrow=model.userData.nockedArrow,hand=model.userData.drawHand;if(arrow){arrow.visible=bowDrawing;arrow.position.set(segments[0].center[0],.018,.024);hand.visible=bowDrawing;hand.position.set(segments[0].center[0]-.035,0,0);}}
 }
 supplyArt(group,item){if(item.moonlightPlush){addMoonlightFurniture(this,group,item.moonlightPlush,0,0,0).scale.setScalar(.43);return;}heldModel((...args)=>this.piece(group,...args),item);if(!supplyLabelNeeded(item))return;const T=this.T,key=item.id??item.name;let mat=this.supplyLabelMaterials.get(key);if(!mat){const canvas=document.createElement("canvas");canvas.width=256;canvas.height=128;const c=canvas.getContext("2d");c.fillStyle="#f6e8be";c.fillRect(0,0,256,128);c.strokeStyle="#8e704a";c.lineWidth=6;c.strokeRect(4,4,248,120);c.textAlign="center";c.textBaseline="middle";c.font="40px system-ui";c.fillText(item.icon??"◆",128,38);c.fillStyle="#463923";c.font="bold 24px system-ui";c.fillText(item.name??String(key).replaceAll("_"," "),128,91,240);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false});this.supplyLabelMaterials.set(key,mat);}const mesh=new T.Mesh(this.geo.box,mat);mesh.position.set(0,.12,.095);mesh.scale.set(.17,.085,.005);group.add(mesh);}
 updateSelectedSupply(player,item,mode,gear,pose,appearance){
  const first=mode==="first",kind=heldType(item),eligible=!!(item?.id&&!gear.offhand&&item.id!=="construction_hammer");
  if(first){this.supplyModel?.removeFromParent();this.supplyModel=null;this.supplyStamp="";this.supplyParent=null;
   syncLeftHand(this,appearance,eligible?item:null,gear.offhand,pose,eligible,
    (root,glove,occupied)=>addFirstPersonHand(this,root,color(appearance?.skin,0xe991b4),glove,"left",occupied),
    (root,supply)=>this.supplyArt(root,supply),
    (root,shield)=>this.armor(root,{offhand:shield}));return;}
  if(this.leftHand)this.leftHand.visible=false;
  const parent=player.userData.rig?.leftElbow,key=eligible?item.id:"";
  if(key!==this.supplyStamp||parent!==this.supplyParent||(this.supplyModel&&this.supplyModel.parent!==parent)){this.supplyModel?.removeFromParent();this.supplyModel=null;this.supplyStamp=key;this.supplyParent=parent;if(eligible&&parent){const group=new this.T.Group();this.supplyArt(group,item);parent.add(group);this.supplyModel=group;}}
  if(this.supplyModel){this.supplyModel.position.set(0,-.12,.08);this.supplyModel.rotation.set(0,0,0);}
 }
 removeEntity(e){this.dynamicRoot.remove(e.g);e.g.userData?.groundLootRelease?.();for(const material of e.g.userData?.sonicMaterials??[])material.dispose();if(e.shadow){this.shadowRoot.remove(e.shadow);e.shadow.geometry.dispose();e.shadow.material.dispose();}if(e.label){e.label.material.map.dispose();e.label.material.dispose();}}
 updateEntities(w,p,time,combatTime,mode){
  for(const e of this.entities.values())e.used=false;const t=w.tileSize,px=p.x/t,pz=p.y/t,near=(x,z)=>Math.abs(x-px)<20&&Math.abs(z-pz)<20;
  const walk=(x,z)=>walkHeight(w,x,z);
  const place=(g,x,z,bob=0)=>{const y=walk(x,z);g.position.set(x,y+bob,z);const s=g.userData.contactShadow;if(s)positionContactShadow(s,x,z,walk,bob,g.userData.shadowBoss,g.userData.shadowMounted,w,y);};
  if(w.essenceTrialHub)updateEssenceArt(this,w,place,p);
  if(w.airSanctuary)updateAirFocus(this,w,time);
  const gear=equippedVisuals(p.equipment),player=this.entity("player","axolotl",{...p.character,mount:!!p.mount,gear}),attack=p.attackAnim,q=attack?clamp(attack.aim?(combatTime-attack.combatStart)/SWING_MS:(time-attack.start)/.38,0,1):1,lunge=attack&&!attack.ranged&&!attack.magic&&q<1?Math.sin(q*Math.PI)*.055:0;place(player,px+(attack?Math.cos(attack.angle)*lunge:0),pz+(attack?Math.sin(attack.angle)*lunge:0),p.climbY!=null?p.climbY-walkHeight(w,px,pz):p.swimY!=null?p.swimY-walkHeight(w,px,pz):(p.jumpHeight??0)-airFallDepth(w,p)-essenceFallDepth(w,p));player.visible=mode!=="first"||!!p.bossCinematic;
  const gather=p.gatherAnim&&time-p.gatherAnim.start<.45?p.gatherAnim:null,gatherQ=gather?clamp((time-gather.start)/.45,0,1):1,tool=p.bowlingBall?{id:"lane_ball",name:"Bowling Ball",toolType:"lane_ball",ballWeight:p.bowlingBall}:visibleHeldItem(p,p.chairSeat||p.climb||p.swimY!=null?null:p.bowDraw?{...p.equipment.item("sword"),id:p.bowDraw.weaponId}:q<1?attack.tool:gather?gather.tool:p.estateHammer?{id:"construction_hammer",toolType:"hammer"}:p.devEditing?null:p.fishingTool??p.tool),actionQ=Math.min(q,gatherQ),pose=this.animateCharacter(player,px,pz,time,p.moving&&!p.jumpActive,p.walkTime,p.working,actionQ,!!tool,!!p.mount,p.facing);if(attack&&!attack.ranged&&q<1&&!p.climb&&p.swimY==null){player.rotation.y=Math.PI/2-attack.angle;player.userData.gait.heading=player.rotation.y;}if(player.userData.rig?.rightArm){const arm=player.userData.rig.rightArm,slash=attack?.aim&&q<1?Math.sin(q*Math.PI):0;arm.rotation.y=-.7*slash*(1-2*q);arm.rotation.z=.65*slash;}if(p.climb){player.rotation.y=facingYaw(p.climb.face);player.userData.gait.heading=player.rotation.y;if(player.userData.contactShadow)player.userData.contactShadow.visible=false;}if(p.climb||p.swimY!=null){Object.assign(pose,p.climb?climbPose(p.climb.phase,p.moving):swimPose(time,p.moving));if(player.userData.rig)applyGait(player.userData.rig,pose);}if(p.chairSeat){Object.assign(pose,{bob:p.chairSeat.height-.30,lean:.065,sway:0,leftLeg:-1.46,rightLeg:-1.46,leftKnee:1.48,rightKnee:1.48,leftArm:-.17,rightArm:-.17,leftElbow:.25,rightElbow:.25});if(player.userData.rig)applyGait(player.userData.rig,pose);}
  this.updateTool(player,tool,actionQ,time,p.working,mode,{...p.character,gear},pose,p.bowDraw?.charge??0,!!p.bowDraw);this.updateSelectedSupply(player,p.chairSeat||p.bowlingBall||p.climb||p.swimY!=null?null:visibleHeldItem(p,p.selectedSupply),mode,p.climb?{}:gear,pose,{...p.character,gear});if(mode==="first"&&heldType(tool)==="bow"&&this.leftHand)this.leftHand.visible=false;if(p.climb&&mode==="first"){this.hand.position.y=.18;this.toolModel.rotation.set(-.48,0,-.16);if(this.leftHand){this.leftHand.visible=true;this.leftHand.position.set(-.42,-.32-Math.sin(p.climb.phase)*.13,-.95);}}else this.hand.position.y=0;
  renderSpell3D(this,w,attack,time,t,walk);
  if(w.id==="outside"){
   const around=terminalWalkDoors(w,px,pz),seen=new Set();
   for(const d of around){
    if(d.car!==1||seen.has(d.station.stationId))continue;
    seen.add(d.station.stationId);
    const spot=d.ground(1.64),x=spot.x+d.fx*1.36,z=spot.z+d.fz*1.36;
    const guard=this.entity("rail-guard:"+d.station.stationId,"axolotl",{skin:"#7ea6ae",belly:"#d1e5e0",gills:"#34545d",eyeColor:"#273944",head:"Cap"},"");
    place(guard,x,z);guard.visible=true;this.animateCharacter(guard,x,z,time,false,null,false,1,false,false,d.nx>.5?"left":d.nx<-.5?"right":d.nz>.5?"up":"down");
   }
  }
  const arcadePlaying=p.arcadePlay?.scene===w,lootPileSizes=new Map();
  if(arcadePlaying)for(const [id,e] of this.entities){if(id.startsWith("npc:")){e.g.visible=false;if(e.shadow)e.shadow.visible=false;}}
  for(const o of w.objects??[]){if(o.collected)continue;const x=o.x+.5,z=o.y+.5;if(!near(x,z))continue;if(o.type==="npc"){if(arcadePlaying)continue;const g=this.entity("npc:"+o.id,"axolotl",o,"");const record=this.entities.get("npc:"+o.id);if(record?.shadow)record.shadow.visible=true;place(g,x,z);this.animateCharacter(g,x,z,time,o.npcMoving??undefined,null,o.npcActivity==="working",1,!!o.bowlingBall,false,o.npcMoving?o.npcHeading??o.facing:o.facing);if(o.bowlingBall&&!g.userData.npcBowlBall){g.userData.npcBowlBall=this.piece(g.userData.rig?.grip??g,"ball",ballColor(o.bowlingBall),0,.13,.05,.22,.22,.22);}if(g.userData.npcBowlBall)g.userData.npcBowlBall.visible=!!o.bowlingBall;}else if(o.monsterLoot){
   const item=w.items[o.item];if(!item)continue;
   if(o.arrowRecovery){
    const g=this.entity("loot:"+o.id,"monster-pickup",{},"");
    if(!g.userData.recoveredArrow){this.supplyArt(g,{...item,id:o.item});g.userData.recoveredArrow=true;}
    place(g,x,z,.045);g.rotation.set(Math.PI/2,0,.35);
    continue;
   }
   const pile=Math.floor(x*2)+":"+Math.floor(z*2),index=lootPileSizes.get(pile)??0;lootPileSizes.set(pile,index+1);
   const spread=groundLootOffset(index),drawX=x+spread.x,drawZ=z+spread.z;
   const label=Math.hypot(x-px,z-pz)<2.9?item.name+(o.quantity>1?" ×"+o.quantity:""):"";
   const g=this.entity("loot:"+o.id,"monster-pickup",{},label);
   (this.groundLootView??=new GroundLootView(this.T)).attach(g,item,o.item);
   const tag=this.entities.get("loot:"+o.id)?.label;
   if(tag){tag.position.y=.70;tag.scale.set(1.75,.32,1);}
   place(g,drawX,drawZ,o.item==="slime"?.006:.025);
  }}
  for(const site of unfinishedSites(w,PLANS)){const q=constructionSitePose(site,w);if(Math.hypot(q.x-px,q.z-pz)>7)continue;const data=constructionReadout(site.building,PLANS[site.building.kind],w.items),label=constructionReadoutLines(data).join("\n"),g=this.entity("construction-readout:"+site.building.id,"construction-readout",{},label);place(g,q.x,q.z);}
  // Portal and ladder interaction instructions are HUD-only; static entrance geometry is unchanged.
  for(const enemy of w.enemies??[]){const dying=enemy.hp<=0;if(dying&&((!enemy.modelId&&!Number.isInteger(enemy.def?.trialModel))||!enemy.deathAnim||time-enemy.deathAnim.start>(Number.isInteger(enemy.def?.trialModel)?1.56:.9)))continue;const pose=enemy.jump?slamPose(enemy.jump,combatTime):null,x=(pose?.x??enemy.x)/t,z=(pose?.y??enemy.y)/t;if(w.id==="outside"?Math.hypot(x-px,z-pz)>OUTDOOR_MONSTER_RENDER_TILES:!near(x,z))continue;const g=this.entity("enemy:"+enemy.id,"enemy",{...enemy.def,boss:enemy.boss,modelId:enemy.modelId},!dying&&p.showMonsterNames!==false?(enemy.def?.name??"Monster")+(enemy.trainingDistance?" · "+enemy.trainingDistance+" tiles":enemy.trainingStyle?"":" · Lv "+enemy.level):"",enemy.hp/enemy.maxHp);const rise=enemy.emergingAt!=null?clamp((time*1000-enemy.emergingAt)/1450,0,1):1;place(g,x,z,(pose?.height?pose.height/t:0)-(1-rise*rise*(3-2*rise))*2.1);g.rotation.y=enemy.trainingStyle==="ranged"||enemy.trainingStyle==="magic"?0:Number.isFinite(enemy.facingAngle)?Math.PI/2-enemy.facingAngle:Math.atan2(px-x,pz-z);
   if(g.userData.practiceDot){const dot=g.userData.practiceDot,last=enemy.practiceImpact;dot.visible=!!last&&(enemy.trainingStyle==="ranged"||time-last.at<.48);if(last&&enemy.trainingStyle==="ranged")dot.position.set(last.x,PRACTICE_BOARD.height+last.y,PRACTICE_BOARD.face+.015);}
   if(g.userData.trialGuardian)animateTrialGuardian(g.userData.trialGuardian,time,enemy,combatTime,p,t);if(g.userData.farmAnimal)this.animateFarmAnimal(g,x,z,time);if(g.userData.ridgeBat)animateRidgeBat(g.userData.ridgeBat,time,enemy.homeX*.033+enemy.homeY*.017,enemy.alert);if(g.userData.deepRig)animateDeepCreature(g.userData.deepRig,enemy,x,z,time,combatTime);if(g.userData.knightRig)animateKnight(g,enemy,x,z,time,combatTime);const record=this.entities.get("enemy:"+enemy.id),distance=Math.hypot(px-x,pz-z),farm=g.userData.farmAnimal,show=distance>.55&&distance<(p.equipment.item("sword")?.bowRange??8)+2;
   if(record?.label){const size=Math.min(1.05,Math.max(.19,distance*.19))/(g.scale.x||1);record.label.scale.set(size,size*.187,1);record.label.visible=show&&(!farm||distance<4||enemy.alert||p.combatTarget===enemy);if(farm)record.label.position.y=farm.kind==="chicken"?.99:1.48;else if(enemy.trainingStyle==="ranged")record.label.position.y=1.88;else if(enemy.trainingStyle==="magic")record.label.position.y=1.61;}
   if(record?.bar){record.bar.visible=!enemy.trainingStyle&&show&&enemy.hp>0&&(enemy.alert||enemy.hp<enemy.maxHp||p.combatTarget===enemy);if(farm)record.bar.position.y=farm.kind==="chicken"?.84:1.31;}
   if(g.userData.slimeBody){const old=g.userData.slimeLast,moving=!!old&&Math.hypot(x-old.x,z-old.z)>.002;g.userData.slimeLast={x,z};const j=slimeJiggle(time,(enemy.homeX??enemy.x)*.012+(enemy.homeY??enemy.y)*.008,moving,!!enemy.jump);const hitAge=combatTime-(enemy.meleeImpact?.at??-Infinity),squash=hitAge>=0&&hitAge<190?Math.sin(Math.PI*hitAge/190)*.2:0;g.userData.slimeBody.scale.set(j.x+squash*.5,j.y-squash,j.z+squash*.5);}}
  // Target and telegraphed attacks remain visible in all camera modes.
  const mark=(key,x,z,r,c)=>{let e=this.entities.get(key);if(!e){const g=new this.T.Group(),m=new this.T.Mesh(this.geo.ring,new this.T.MeshBasicMaterial({color:c,side:this.T.DoubleSide,transparent:true,opacity:.86}));m.rotation.x=-Math.PI/2;g.add(m);this.dynamicRoot.add(g);e={g,used:true,marker:m};this.entities.set(key,e);}e.used=true;e.g.visible=true;place(e.g,x,z,.055);e.marker.scale.set(r*2,r*2,1);};
  if(p.combatTarget?.hp>0)mark("target",p.combatTarget.x/t,p.combatTarget.y/t,.46,0xffca6b);
  for(const e of w.enemies??[]){if(e.hp<=0||!e.boss)continue;const hit=e.jump??e.impact;if(hit&&Number.isFinite(hit.x)&&Number.isFinite(hit.y))mark("slam:"+e.id,hit.x/t,hit.y/t,SLAM_RADIUS/t,0xff6952);}
  for(const e of w.enemies??[]){const c=e.specialCast;if(!c||e.hp<=0)continue;const target=["target","pool","rock"].includes(c.kind);if(near((target?c.x:e.x)/t,(target?c.y:e.y)/t))mark("special-cast:"+e.id,(target?c.x:e.x)/t,(target?c.y:e.y)/t,Math.max(.35,c.range/t),0xffb44c);}
  // The charge lane follows the same wall-limited width/heading as the hit, then goes steady at lock.
  const sonicLane=(key,x,z,a,len,fire,locked,progress)=>{
   if(!(len>0))return;
   const g=this.entity(key,"loot",{},"");
   if(!g.userData.sonicLane){
    g.clear();
    const T=this.T,ink=(color)=>new T.MeshBasicMaterial({color,transparent:true,opacity:0,depthWrite:false});
    const fill=ink(fire?0x6cc5db:0xe5a64a),edge=ink(fire?0x9fdde7:0xffca75);
    const box=material=>{const m=new T.Mesh(this.geo.box,material);m.castShadow=false;g.add(m);return m;};
    g.userData.sonicMaterials=[fill,edge];
    g.userData.sonicLane={fill,edge,plate:box(fill),left:box(edge),right:box(edge),tip:box(edge)};
   }
   const {fill,edge,plate,left,right,tip}=g.userData.sonicLane,fade=1-progress;
   g.position.set(x,walkHeight(w,x,z)+.045,z);g.rotation.y=Math.PI/2-a;
   fill.opacity=fire?.20*fade:locked?.24:.13+progress*.055;
   edge.opacity=fire?.57*fade:locked?.84:.45+progress*.16;
   plate.position.z=len/2;plate.scale.set(BLAST_HALF_WIDTH*2,.012,len);
   for(const [m,sign] of [[left,-1],[right,1]]){m.position.set(sign*BLAST_HALF_WIDTH,.012,len/2);m.scale.set(.035,.015,len);}
   tip.position.set(0,.013,len);tip.scale.set(BLAST_HALF_WIDTH*2,.016,.055);
  };
  for(const e of w.enemies??[]){
   const c=e.sonicCast;if(!c||e.hp<=0)continue;
   const q=clamp((combatTime-c.start)/Math.max(1,c.until-c.start),0,1);
   sonicLane("sonic-charge:"+e.id,e.x/t,e.y/t,c.angle,c.length/t,false,combatTime>=c.lockAt,q);
  }
  for(const h of w.sonicEffects??[]){
   const key="sonic:"+h.owner+":"+h.start+":"+h.kind,a=h.angle,dx=Math.cos(a),dz=Math.sin(a);
   const q=clamp((combatTime-h.start)/Math.max(1,h.until-h.start),0,1),fire=h.kind==="blast";
   if(fire)sonicLane(key+":lane",h.x/t,h.y/t,a,h.length/t,true,true,q);
   else if(!(h.length>0))continue;
   const g=this.entity(key,"loot",{},"");
   if(!g.userData.sonicVisual){
    g.clear();const T=this.T;
    const mist=new T.MeshBasicMaterial({color:fire?0xa3daec:0x82cfdb,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
    g.userData.sonicMaterials=[mist];g.userData.sonicVisual={mist};
    for(let i=0;i<(fire?3:2);i++){const m=new T.Mesh(this.geo.ring,mist);m.castShadow=false;g.add(m);}
   }
   const distance=fire?0:h.travel/t,x=h.x/t+dx*distance,z=h.y/t+dz*distance;
   g.position.set(x,walkHeight(w,x,z)+1.12,z);g.rotation.y=Math.PI/2-a;
   g.userData.sonicVisual.mist.opacity=fire?.45*(1-q):.68;
   // Avoid opaque full-screen cylinders; brief thin ripples make direction clear without washing out the cave.
   for(const [i,m] of g.children.entries()){
    const width=fire?.6+q*.20:WAVE_HALF_WIDTH*2-i*.18;
    m.scale.set(width,width*.88,1);m.position.z=fire?h.length/t*(i+1)/4:-i*.15;
   }
  }
  for(const a of p.arrowProjectiles??[]){
   if(a.scene!==w||Math.hypot(a.x/t-px,a.y/t-pz)>OUTDOOR_MONSTER_RENDER_TILES)continue;
   const g=this.entity("player-arrow:"+a.id,"loot",{},"");
   if(!g.userData.arrow){g.clear();this.piece(g,"cylinder",0xb48b52,0,0,0,.025,.46,.025,0,Math.PI/2);this.piece(g,"cone",0xc9d8dc,.25,0,0,.075,.14,.075,0,-Math.PI/2,"metal");this.piece(g,"box",0xe9d4a0,-.19,0,0,.12,.09,.018);g.userData.arrow=true;}
   place(g,a.x/t,a.y/t,Number.isFinite(a.height)?a.height-walkHeight(w,a.x/t,a.y/t):.65);g.rotation.set(0,-a.angle,a.pitch??0,"YXZ");
  }
  for(const [i,h] of (w.specialHazards??[]).entries()){if(near(h.x/t,h.y/t)){mark("special-hazard:"+i,h.x/t,h.y/t,Math.max(.2,(h.range??20)/t),0xe3705a);if(h.kind==="shot"||h.kind==="seek"||h.kind==="rock"){const g=this.entity("special-projectile:"+i,"loot",{},"");if(!g.userData.specialProjectile){g.clear();this.piece(g,h.kind==="rock"?"rock":"ball",h.kind==="rock"?0x88796b:0xf9a24d,0,.18,0,.28,.28,.28);g.userData.specialProjectile=true;}place(g,h.x/t,h.y/t,h.kind==="rock"?.5:.7);}}}
  for(const [i,h] of (w.mineHazards??[]).entries()){if(!near(h.x/t,h.y/t))continue;mark("hazard:"+i,h.x/t,h.y/t,h.kind==="pool"?35/t:h.kind==="fall"?26/t:12/t,h.kind==="pool"?0x8fdc55:0xff966c);if(h.kind==="shield-rock"||h.kind==="fall"){const g=this.entity("shield-rock:"+h.owner+":"+h.x+":"+h.y,"loot",{},"");if(!g.userData.rockSpecial){g.clear();this.piece(g,"rock",0x8c8273,0,.32,0,.65,.64,.59);this.piece(g,"rock",0xb5a28b,.10,.56,.04,.29,.31,.34);g.userData.rockSpecial=true;}place(g,h.x/t,h.y/t,h.kind==="fall"?Math.max(0,(h.until-combatTime)/1000)*2:0);}}
  if(w.essenceTrial)this.updateTrialDevices(w,p,time);
  if(w.themePark||w.outdoorBoardwalk)updateThemePark3D(this,w,p,time,near);
  for(const [key,e] of this.entities){if(e.used)continue;this.removeEntity(e);e.marker?.material.dispose();this.entities.delete(key);}
 }
 updateTrialDevices(w,p,time){
  const T=this.T;
  const mark=(key,x,z,solved,c)=>{
   const g=this.entity("trial-seal:"+key,"entrance"),y=this.height(w,x,z);
   if(!g.userData.gem){
    this.piece(g,"cylinder",0x393146,0,.29,0,.49,.58,.49);
    this.piece(g,"cylinder",0x706483,0,.60,0,.53,.10,.53);
    g.userData.gem=this.piece(g,"rock",0x4a4058,0,.80,0,.30,.35,.30,0,0,"metal");
    g.userData.halo=this.piece(g,"ring",c,0,.02,0,.90,.90,1,0,0,"emissive");
    g.userData.halo.rotation.x=-Math.PI/2;g.userData.halo.castShadow=false;
   }
   const {gem,halo}=g.userData;
   g.position.set(x,y,z);gem.material=solved?this.material(c,"emissive"):this.material(0x4a4058,"metal");
   gem.position.y=solved?1.18+.10*Math.sin(time*2):.80;gem.rotation.y=solved?time*.85:0;halo.visible=solved;
  };
  const colors=[0xffb268,0x9deebb,0xd6adff];
  if(w.essenceTrialHub){
   for(const [i,[x,z]] of HUB_WING_ANCHORS.entries()){
    const solved=Boolean(w.trialOpenSeals&(1<<i)),door=this.entity("loom-stone-door:"+i,"construction-readout",{},"");
    if(!door.userData.cracks){
     const add=(...args)=>this.piece(door,...args);
     add("rock-"+[5,3,6][i],[0x586678,0x516e72,0x68617c][i],0,1.19,-.61,2.25,2.86,1.48,.32+i*.53,-.12+i*.11);
     add("rock-1",0x4d5a69,-.88,.36,-.30,.88,.77,.81,.36,.17);
     add("rock-4",0x657683,.86,.34,-.14,.74,.73,.70,1.1,-.22);
     add("rock-5",0x283a50,.02,1.16,.04,.77,2.03,.25,0,.05);
     const seams=[[[-.19,.30],[.04,.78]],[[.04,.78],[-.09,1.02]],[[-.09,1.02],[.24,1.48]],[[.24,1.48],[.07,1.95]],[[.07,1.95],[.17,2.24]],[[-.09,1.02],[-.34,1.37]],[[.24,1.48],[.39,1.64]]];
     door.userData.cracks=seams.map(([[a,b],[c,d]])=>{
      const crack=add("box",0x4d6474,(a+c)/2,(b+d)/2,.192,.043,Math.hypot(c-a,d-b)+.026,.040,0,-Math.atan2(c-a,d-b));
      crack.castShadow=false;return crack;
     });
    }
    door.position.set(x+.5,this.height(w,x+.5,z+.5),z+.5);
    door.rotation.y=[0,Math.PI/2,-Math.PI/2][i];
    for(const crack of door.userData.cracks)crack.material=solved?this.material(colors[i],"emissive"):this.material(0x4d6474);
    const g=this.entity("loom-circle:"+i,"entrance"),diameter=2.25+i*1.18;
    if(!g.userData.ring){
     const ring=this.piece(g,"loom-seal",0x777985,0,0,0,diameter,diameter,1,0,0,"metal");
     ring.rotation.x=-Math.PI/2;ring.castShadow=false;g.userData.ring=ring;
    }
    g.position.set(LOOM_SOURCE.x,this.height(w,LOOM_SOURCE.x,LOOM_SOURCE.z)+.027+i*.002,LOOM_SOURCE.z);
    g.userData.ring.material=solved?this.material(LOOM_RING_COLORS[i],"emissive"):this.material(0x777985,"metal");
   }
  }else{
   const i=w.essenceTrialIndex,solved=!!w.trialSealOpen;
   for(const dx of [-1,1])mark("return:"+dx,12.5+dx,21.5,solved,colors[i]);
   const rune=this.entity("trial-floor-seal","entrance");
   if(!rune.children.length){
    for(const diameter of [4.3,4.8]){
     const ring=this.piece(rune,"ring",colors[i],0,.032,0,diameter,diameter,1,0,0,"emissive");
     ring.rotation.x=-Math.PI/2;ring.castShadow=false;
    }
    for(let k=0;k<8;k++){const a=k*Math.PI/4;this.piece(rune,"box",colors[i],Math.cos(a)*2.63,.04,Math.sin(a)*2.63,.22,.024,.37,-a,0,"emissive").castShadow=false;}
   }
   rune.position.set(12.5,this.height(w,12.5,15.5),15.5);rune.visible=solved;
  }
  if(w.essenceTrialIndex===0)updateIronRoom(this,w,time);
  if(w.essenceTrialIndex===2){
   for(const [id,[x,z]] of Object.entries(TRIAL_LEVER_GATES)){
    const g=this.entity("trial-gate:"+id,"entrance");if(!g.children.length){
     this.piece(g,"box",0x463d57,0,1.1,0,.92,2.2,.92);
     for(const dx of [-.31,0,.31])this.piece(g,"box",0xa091ae,dx,1.1,.47,.085,2.06,.09);
     const rune=this.piece(g,"box",TRIAL_LEVER_COLORS[{ab:"a",bc:"b",cd:"c",da:"d"}[id]],0,1.22,.53,.17,.17,.035,0,Math.PI/4,"emissive");rune.castShadow=false;
    }
    g.position.set(x+.5,this.height(w,x+.5,z+.5),z+.5);g.rotation.y=x===11?Math.PI/2:0;g.visible=!trialGateOpen(w,id);
   }
   for(const {id,key,x,z} of TRIAL_LEVER_HANDLES){
    const g=this.entity("trial-lever:"+key,"entrance"),on=trialLeverOn(w,id),c=TRIAL_LEVER_COLORS[id];
    if(!g.userData.handle){
     this.piece(g,"cylinder",0x40314f,0,.22,0,.47,.44,.47);
     this.piece(g,"box",0x82709b,0,.44,0,.39,.08,.38);
     const swivel=new T.Group();swivel.position.y=.48;g.add(swivel);
     this.piece(swivel,"cylinder",0xc2a8c3,0,.21,0,.059,.42,.059);
     this.piece(swivel,"ball",c,0,.46,0,.17,.17,.17,0,0,"metal");
     g.userData.lens=this.piece(g,"box",c,0,.30,.212,.22,.104,.052,0,0,"metal");
     g.userData.handle=swivel;
    }
    g.position.set(x+.5,this.height(w,x+.5,z+.5),z+.5);
    g.userData.handle.rotation.x=on?-.57:.57;g.userData.lens.material=this.material(c,on?"emissive":"metal");
   }
   // Keep a legible circuit readout next to the entry without any puzzle UI.
   const circuit=this.entity("archive-circuit","entrance");
   if(!circuit.userData.lamps){
    this.piece(circuit,"box",0x4c415b,0,.41,0,1.86,.82,.39);
    this.piece(circuit,"box",0x8d799c,0,.85,0,1.94,.10,.46);
    circuit.userData.lamps=Object.entries(TRIAL_LEVER_COLORS).map(([id,c],i)=>{
     const a=(i-1.5)*.42;
     this.piece(circuit,"cone",0x605469,a,1.0,0,.29,.34,.29);
     return [id,this.piece(circuit,"rock",c,a,1.22,0,.19,.30,.19,.3,0,"metal")];
    });
   }
   circuit.position.set(15.8,this.height(w,15.8,15),15);
   for(const [id,lamp] of circuit.userData.lamps)lamp.material=this.material(TRIAL_LEVER_COLORS[id],trialLeverOn(w,id)?"emissive":"metal");
  }
  if(w.essenceTrialIndex===1)updatePrismRoom(this,w,time);
  for(const e of w.enemies??[]){
   const a=e.attackAnim,k=e.def.trialModel;if(!a?.trialShot||!k||time-a.start>.22||time<a.start)continue;
   const q=(time-a.start)/.22,col=k===1?0x85eee2:0xc7a0fe,r=this.entity("trial-bolt:"+e.id,"entrance");
   if(!r.children.length){this.piece(r,k===1?"cone":"ball",col,0,0,0,.10,k===1?.60:.20,.10,0,-Math.PI/2,"emissive");if(k===2)this.piece(r,"ball",0x584280,0,0,0,.33,.33,.33,0,0,"gloss");}
   const x=a.trialShot[0]+(a.trialShot[2]-a.trialShot[0])*q,z=a.trialShot[1]+(a.trialShot[3]-a.trialShot[1])*q;
   r.position.set(x,this.height(w,x,z)+.96,z);r.rotation.y=-a.angle;
  }
 }
 updateDeveloperPreview(w,q){
  const key="dev:"+w.id+":"+(w.terrainRevision??0)+":"+JSON.stringify(q);if(key===this.previewKey)return;this.previewKey=key;
  for(const m of this.previewRoot.children)if(m.userData.devGeometry)m.geometry.dispose();this.previewRoot.clear();
  if(q.assetKind){const x=q.x+.5,z=q.y+.5;addFurniturePrefab(this,this.previewRoot,q.assetKind,x,this.height(w,x,z),z,q.rotation,undefined,q.valid);}
  const T=this.T,draw=(x,z,color)=>{
   const materialKey="dev:"+color+":"+!!q.building;
   if(!this.previewMaterials.has(materialKey))this.previewMaterials.set(materialKey,new T.MeshBasicMaterial({color,transparent:true,opacity:q.building?.32:.53,depthTest:!q.building,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
   const points=[],indices=[],n=4;
   for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const a=x+.045+i*.91/n,b=z+.045+j*.91/n;points.push(a,this.height(w,a,b)+(w.customMineFloor&&q.overhead?4.95:w.customMineFloor&&w.tiles[z]?.[x]==="#"?1.48:.07),b);}
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;indices.push(a,c,b,b,c,d);}
   const geom=new T.BufferGeometry();geom.setAttribute("position",new T.Float32BufferAttribute(points,3));geom.setIndex(indices);const m=new T.Mesh(geom,this.previewMaterials.get(materialKey));m.userData.devGeometry=true;m.renderOrder=20;this.previewRoot.add(m);
  };
  if(q.railStation){const a=q.railStation,n=a.stationSize,L=4+n*3,W=3+n,r=a.rotation*Math.PI/2,cx=q.x+.5,cz=q.y+.5,h=a.height??this.height(w,cx,cz),pts=[],point=(u,v,y)=>[cx+Math.cos(r)*u-Math.sin(r)*v,h+y,cz+Math.sin(r)*u+Math.cos(r)*v],line=(p,b)=>pts.push(...p,...b),corners=[[-.5,-L/2-.25],[3+W,-L/2-.25],[3+W,L/2+.25],[-.5,L/2+.25]];for(let i=0;i<4;i++){const [u,v]=corners[i],[U,V]=corners[(i+1)%4];line(point(u,v,.15),point(U,V,.15));line(point(u,v,3.2),point(U,V,3.2));line(point(u,v,.15),point(u,v,3.2));}const render=(points,color)=>{const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(points,3));const k="rail-preview:"+color;if(!this.previewMaterials.has(k))this.previewMaterials.set(k,new T.LineBasicMaterial({color,depthTest:false,transparent:true,opacity:1}));const mesh=new T.LineSegments(geo,this.previewMaterials.get(k));mesh.userData.devGeometry=true;mesh.renderOrder=40;this.previewRoot.add(mesh);};render(pts,q.valid?0x30eaff:0xff5555);pts.length=0;for(const side of [-1,1]){const end=side*(L/2+2);line(point(0,0,.25),point(0,end,.25));line(point(0,end,.25),point(-.65,end-side*1.1,.25));line(point(0,end,.25),point(.65,end-side*1.1,.25));}render(pts,0xffe342);return;}
  for(let z=q.brush?q.y-q.brush:q.y;z<(q.brush?q.y+q.brush+1:q.y+q.h);z++)for(let x=q.brush?q.x-q.brush:q.x;x<(q.brush?q.x+q.brush+1:q.x+q.w);x++){if(q.brush&&Math.hypot(x-q.x,z-q.y)>q.brush)continue;if(q.minePiece&&!moduleOpen(q.minePiece,x-q.x,z-q.y))continue;draw(x,z,q.valid?0x38ef69:0xf34b46);}
  if(q.building||q.minePiece){const c=q.valid?0x38ef69:0xf34b46,k="outline:"+c;if(!this.previewMaterials.has(k))this.previewMaterials.set(k,new T.LineBasicMaterial({color:c,depthTest:false,transparent:true,opacity:.92}));const left=q.x+(q.w-(q.modelW??q.w))/2,right=left+(q.modelW??q.w),front=q.y+(q.h-(q.modelH??q.h))/2,back=front+(q.modelH??q.h),corners=[[left,front],[right,front],[right,back],[left,back]],base=corners.map(([x,z])=>[x,this.height(w,x,z)+.12,z]),top=base.map(([x,y,z])=>[x,y+(q.minePiece?4.3:q.outlineHeight??2.8),z]),pts=[];for(let i=0;i<4;i++){const j=(i+1)%4;pts.push(...base[i],...base[j],...top[i],...top[j],...base[i],...top[i]);}const geom=new T.BufferGeometry();geom.setAttribute("position",new T.Float32BufferAttribute(pts,3));const line=new T.LineSegments(geom,this.previewMaterials.get(k));line.userData.devGeometry=true;line.renderOrder=30;this.previewRoot.add(line);}
  for(let i=0;i<(q.entries??[]).length;i++){const e=q.entries[i];if(Number.isFinite(e.x)&&Number.isFinite(e.y))draw(e.x,e.y,i===0?0xffe340:0x319fff);}
 }
 updateFurniturePreview(w,p){if(p.devPreview){this.updateDeveloperPreview(w,p.devPreview);return;}const q=p.furniturePreview,key=q?JSON.stringify([q.kind,q.x,q.y,q.rotation,q.valid,w.id]):"";if(key===this.previewKey)return;this.previewKey=key;for(const m of this.previewRoot.children)if(m.userData.devGeometry)m.geometry.dispose();this.previewRoot.clear();if(!q)return;const T=this.T,x=q.x+q.w/2,z=q.y+q.h/2,y=this.height(w,x,z),tint=q.valid?0x8bffb0:0xff7575;const material=color=>{const id=color+":"+q.valid;if(!this.previewMaterials.has(id))this.previewMaterials.set(id,new T.MeshBasicMaterial({color:new T.Color(color).lerp(new T.Color(tint),.42),transparent:true,opacity:.38,depthWrite:false,side:T.DoubleSide}));return this.previewMaterials.get(id);};const to=root=>(type,c,x,y,z,sx,sy,sz,ry=0,rz=0,rx=0)=>{const m=new T.Mesh(this.geo[type],material(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);root.add(m);};const add=to(this.previewRoot),plush=FURNITURE[q.kind]?.moonlightPlush;if(plush)addMoonlightFurniture(this,this.previewRoot,plush,x,y,z,q.rotation,q.valid);else if(!addFurniturePrefab(this,this.previewRoot,q.kind,x,y,z,q.rotation,root=>furnitureModel(to(root),q.name,0,0,0,q.baseW,q.baseH),q.valid))furnitureModel(add,q.name,x,y,z,q.baseW,q.baseH,q.rotation);for(const s of [-1,1]){add("box",tint,x,y+.055,z+s*q.h/2,q.w,.025,.045);add("box",tint,x+s*q.w/2,y+.055,z,.045,.025,q.h);}}
 addArcadeGlassDoor(frame,y){
  const T=this.T,{x,z,width,height,leafWidth}=frame,root=new T.Group(),leaves=[];
  root.position.set(x,y,z);this.doorRoot.add(root);
  const glazing=(key,color,opacity)=>{if(!this.materials.has(key))this.materials.set(key,new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide}));return this.materials.get(key);};
  const glass=glazing("arcade-divider-glass",0x8ed1e5,.22),frost=glazing("arcade-divider-frost",0xd9f5fa,.43);
  const part=(group,col,a,b,d,sx,sy,sz)=>{const mesh=this.piece(group,"box",col,a,b,d,sx,sy,sz,0,0,"metal");mesh.castShadow=false;};
  const pane=(group,mat,a,b,d,sx,sy,angle=0)=>{const mesh=new T.Mesh(this.signGeometry,mat);mesh.position.set(a,b,d);mesh.scale.set(sx,sy,1);mesh.rotation.z=angle;group.add(mesh);};
  for(const side of [-1,1])part(root,0x626e87,side*(width/2-.026),height/2,0,.052,height,.15);
  part(root,0x414a65,0,height-.045,0,width,.09,.18);
  part(root,0x8a9bac,0,.009,0,width,.018,.13);
  part(root,0x97ddd4,0,height-.046,-.096,.21,.021,.013);
  for(const side of [-1,1]){
   const group=new T.Group(),h=height-.14;
   group.position.set(arcadeGlassLeafOffset(frame,side,0),.038,0);root.add(group);leaves.push({side,group});
   pane(group,glass,0,h/2,0,leafWidth-.074,h-.095);
   pane(group,frost,0,h*.43,.001,leafWidth-.078,.075);
   pane(group,frost,-.31,h*.69,.002,.5,.013,.76);
   pane(group,frost,-.20,h*.74,.0025,.36,.009,.76);
   for(const edge of [-1,1])part(group,0x657490,edge*(leafWidth/2-.02),h/2,0,.04,h,.075);
   part(group,0x9eacc0,0,h-.028,0,leafWidth,.056,.077);
   part(group,0x606e8c,0,.045,0,leafWidth,.09,.082);
  }
  this.arcadeGlassDoors.push({frame,leaves});
 }
 updateArcadeGlassDoors(px,pz){
  for(const {frame,leaves} of (this.arcadeGlassDoors??[])){
   const opening=arcadeGlassDoorOpening(frame,px,pz);
   for(const {group,side} of leaves)group.position.x=arcadeGlassLeafOffset(frame,side,opening);
  }
 }
 buildBowlingCenter(w,mode){
 const z=hallZ(HALL.foul),y=this.height(w,16,HALL.foul),frame={r:2,toWorld:(x,z)=>[hallX(x),hallZ(z)]};
 const shape=(kind,col,x,y,z,a,b,d)=>this.add(kind,col,hallX(x),y,hallZ(z),a,b,d),add=(col,x,h,d,a,b,e)=>shape("box",col,x,y+h,d,a,b,e),sign=(label,x,y,z,a,b)=>this.shopSign(label,x,y,z,a,b,false,frame);
 // Close the area over the walk-through openings up to the ceiling in
 // first/third person. The actual tile openings remain clear to walk through.
 for(const [left,right] of ARCADE_DIVIDER_DOORS){
  const door=arcadeGlassDoorFrame(left,right),{x,width}=door;
  this.addArcadeGlassDoor(door,this.height(w,x,door.z));
  if(mode!=="top")this.add("box",0x353d65,x,(2.15+CEILING_HEIGHT)/2,ARCADE_DIVIDER_ROW+.5,width,CEILING_HEIGHT-2.15,1);
  if(mode!=="top")this.shopSign("STARLIGHT LANES",x,2.43,ARCADE_DIVIDER_ROW-.12,width-.23,.26,false,{r:2,toWorld:(a,b)=>[2*x-a,2*(ARCADE_DIVIDER_ROW-.12)-b]});
  // Keep the lobby mat entirely behind the partition line, even in the entrances.
  const z=BOWLING_LOBBY_START+.5,depth=.96;
  this.add("box",0x74566a,x,y+.019,z,width-.20,.026,depth);
  for(const side of [-1,1])this.add("box",0xd6b375,x+side*(width/2-.24),y+.036,z,.06,.009,depth);
 }
 // Continuous maple approach, recessed gutters, spectator promenade and service aisle.
 add(0xc4a274,16.1,.028,45.0,28.8,.055,3.0);
 add(0x493f45,16.1,.022,47.0,29.0,.043,1.0);
 for(let i=0;i<HALL.count;i++){
  const x=HALL.first+i*HALL.spacing,end=z-20.15,colors=[0xcda16a,0xd6ad73,0xe1bc83,0xd9b47c];
  add(0x343a45,x,.018,z-10,1.65,.035,20.1);
  for(let j=0;j<39;j++)add(colors[j%4],x+(j-19)*1.054/39,.046,z-9.83,1.054/39-.0003,.062,19.9);
  for(const side of [-1,1]){add(0x37434d,x+side*.65,.023,z-9.9,.25,.045,20);add(0x8b969d,x+side*.82,.078,z-9.9,.07,.12,20);add(0x383a40,x+side*1.15,.032,z-9.9,.38,.055,20);}
  add(0x372c2a,x,.086,z,1.054,.02,.035);
  for(let j=-3;j<=3;j++){add(0x75543b,x+j*.132,.082,z-4.1-Math.abs(j)*.16,.038,.014,.13);add(0x75543b,x+j*.132,.08,z+.92,.028,.012,.028);}
  add(0x282d37,x,.12,end,1.70,.24,.75);add(0x1c2231,x,1.17,end-.35,1.95,2.30,.19);
  for(const side of [-1,1])add(0x647181,x+side*.92,.89,z-18.65,.08,1.78,.09);
  add(0x475469,x,1.62,z-18.05,1.82,.57,.19);add(0xe2b75f,x,1.35,z-17.95,1.76,.045,.045);
  add(0x1c2e43,x,2.18,z-18.25,1.6,.38,.15);sign("LANE "+(i+1),x,y+2.18,z-18.15,1.30,.28);
  // Lane-specific overhead score monitors at the approach, above head height.
  add(0x202936,x,2.13,z-2.0,2.06,.94,.15);add(0x354659,x,2.62,z-2.0,.15,.22,.18);

  const rx=x+.65,rz=45.6;
  // Low pedestal, covered lift at the lane end, open mouth, twin receiving rails.
  add(0x222c37,rx,.12,rz,.40,.24,1.24);
  for(const side of [-1,1]){
   add(0x444e5d,rx+side*.23,.36,rz-.35,.085,.72,.54);
   add(0x72808c,rx+side*.17,.43,rz+.25,.075,.075,.78);
   add(0x252f39,rx+side*.17,.27,rz+.25,.065,.25,.62);
  }
  add(0x344453,rx,.73,rz-.36,.55,.12,.54);
  add(0x526374,rx,.80,rz-.42,.50,.04,.38);
  add(0x171e26,rx,.27,rz-.63,.40,.48,.06);
  add(0x202a33,rx,.33,rz+.24,.33,.065,.73);
  add(0x394b59,rx,.43,rz+.64,.46,.10,.10);
  add(0x76c9bd,rx,.73,rz-.08,.11,.04,.025);
  for(let j=0;j<5;j++)add(0x8596ad,x,2.61,z-2-j*3.6,1.58,.08,.17);
 }
 // The continuous back-of-house corridor connects both side aisles.
 add(0x87705b,16.1,.016,21.7,29.2,.028,1.35);
 sign("STARLIGHT LANES",16.1,y+2.25,48.8,4.3,.35);
 // Independent round tables and four chairs in the raised lobby.
 for(const o of w.objects.filter(o=>o.type==="bowling-seat"))this.loungeTable(o.x+.5,this.height(w,o.x+.5,o.y+.5),o.y+.5);
 const cashier=w.objects.find(o=>o.type==="bowling-cashier");if(cashier){const cx=cashier.x+.5,cz=cashier.y+.5,cy=this.height(w,cx,cz);
 this.add("box",0x6c5246,cx,cy+.39,cz,.65,.78,1.48);this.add("box",0xc9aa84,cx,cy+.82,cz,.73,.11,1.60);
 this.add("box",0x344352,cx,cy+1.0,cz+.40,.28,.30,.40);this.add("box",0x8cb2c6,cx+.15,cy+1.04,cz+.40,.025,.20,.33);
 // Flush front label, facing into the lobby; no hanging sign above the counter.
 this.shopSign("BOWLING",cx-.34,cy+.57,cz,1.10,.22,false,{r:1,toWorld:(a,b)=>[cx-.34-(b-cz),cz+(a-(cx-.34))]});}

 // Tread nosings mark each actual change of walking height; no fake floating stair meshes.
 for(const [zz,h] of [[21,.12],[22,.24],[26,.24],[27,.12],[28,0]]){const high=zz<=22?h:h+.12;this.add("box",0x9b7958,17,high-.06,zz,32,.12,.065);this.add("box",0xe8d8b7,17,high+.025,zz,32,.015,.09);}
 }
 loungeTable(x,y,z){
 const add=(k,c,a,b,d,w,h,l,ry=0)=>this.add(k,c,x+a,y+b,z+d,w,h,l,ry);
 add("cylinder",0x6c4b39,0,.31,0,.15,.62,.15);add("cylinder",0xc6a379,0,.65,0,1.0,.12,1.0);add("cylinder",0x543d36,0,.045,0,.55,.09,.55);
 for(let i=0;i<4;i++){const a=i*Math.PI/2,dx=Math.sin(a)*.87,dz=Math.cos(a)*.87;add("box",0x7b4547,dx,.39,dz,.42,.105,.42,a);add("box",0x7b4547,dx+Math.sin(a)*.19,.65,dz+Math.cos(a)*.19,.42,.47,.08,a);for(const sx of [-1,1])for(const sz of [-1,1]){const lx=sx*.145,lz=sz*.145;add("box",0x523b31,dx+lx*Math.cos(a)+lz*Math.sin(a),.17,dz-lx*Math.sin(a)+lz*Math.cos(a),.06,.34,.06);}}
 add("cylinder",0xf3d5a0,.18,.74,.08,.12,.055,.12);add("cylinder",0x84aeb0,-.15,.79,-.08,.10,.17,.10);
 }
 buildLounge(w){
 const y=this.height(w,9,3),add=(k,c,x,h,z,a,b,d,ry=0)=>this.add(k,c,x,y+h,z,a,b,d,ry);
 const o=w.objects.find(o=>o.type==="bowling-bar"),x=o.x+.5,z=o.y+.5;
 add("box",0x624137,x,.44,z,6.4,.88,.94);add("box",0xcda479,x,.91,z,6.55,.13,1.06);for(let i=0;i<12;i++)add("box",0x8b644b,x-3+i*.54,.44,z+.48,.06,.77,.035);
 add("box",0x4e3a36,x,.91,1.22,6.4,1.74,.38);for(let j=0;j<3;j++){add("box",0xb38a60,x,.40+j*.52,1.47,6.45,.08,.42);for(let i=0;i<12;i++){add("cylinder",[0x76a8aa,0xc6a75f,0x9c7195,0xce7965][(i+j)%4],x-2.85+i*.51,.60+j*.52,1.55,.14,.29,.14);add("cylinder",0xf1d8b1,x-2.85+i*.51,.78+j*.52,1.55,.07,.08,.07);}}
 for(let i=0;i<6;i++){const a=x-2.65+i*1.06;add("cylinder",0x61616a,a,.28,z+1.20,.12,.56,.12);add("cylinder",0x9a5358,a,.58,z+1.20,.49,.13,.49);add("cylinder",0x48494e,a,.05,z+1.20,.41,.10,.41);}
 for(let i=0;i<3;i++){add("cylinder",0xbcc4c7,x+1.0+i*.31,1.12,z,.08,.32,.08);add("box",0x34434b,x+1.0+i*.31,1.29,z+.09,.13,.065,.22);}
 this.shopSign("STARLIGHT LOUNGE",x,y+1.93,1.72,4.5,.34,false);
 for(const t of w.objects.filter(o=>o.type==="bowling-seat"))this.loungeTable(t.x+.5,this.height(w,t.x+.5,t.y+.5),t.y+.5);
 for(const [a,b] of [[4,4],[4,10],[9,11]]){add("box",0x7a6251,a,2.60,b,1.1,.13,.66);add("box",0xffd69b,a,2.51,b,.96,.06,.53);}
 // Cue rack by the pool table.
 add("box",0x4f372e,18.5,.9,9.5,.12,1.55,1.35);for(let j=0;j<6;j++)add("cylinder",0xc29b6c,18.36,.92,8.95+j*.22,.045,1.35,.045);
 }
 clearHallVisuals(){if(this.hallVisuals){for(const v of this.hallVisuals.lanes){v.monitor.texture.dispose();v.monitor.mesh.material.dispose();v.monitor.mesh.geometry.dispose();}this.hallVisuals.root.removeFromParent();this.hallVisuals=null;}}
 updateHallVisuals(w,time){
 if(!w.arcade||!w.objects.some(o=>o.type==="bowling-hall")){this.clearHallVisuals();return;}
 const T=this.T;if(this.hallVisuals?.world!==w){this.clearHallVisuals();const root=new T.Group();this.scene.add(root);const lanes=[];
 for(let i=0;i<HALL.count;i++){const pins=[];for(let j=0;j<10;j++){const g=new T.Group();root.add(g);this.piece(g,"ball",0xf9f3e7,0,.105,0,.122,.21,.122);this.piece(g,"cylinder",0xf9f3e7,0,.23,0,.075,.16,.075);this.piece(g,"ball",0xf9f3e7,0,.335,0,.095,.10,.095);for(const k of [0,.025])this.piece(g,"cylinder",0xb8434e,0,.26+k,0,.078,.015,.078);pins.push(g);}const ball=new T.Group();root.add(ball);const ballMesh=this.piece(ball,"ball",0x564ca5,0,0,0,.216,.216,.216,0,0,"gloss");const returned=new T.Group();root.add(returned);const returnMesh=this.piece(returned,"ball",0x564ca5,0,0,0,.216,.216,.216,0,0,"gloss");for(const [dx,dz] of [[-.024,.022],[.024,.022],[0,-.025]])this.piece(returned,"ball",0x151c25,dx,.103,dz,.020,.009,.020);const sweep=new T.Group();root.add(sweep);this.piece(sweep,"box",0x657282,0,0,0,1.78,.24,.11);this.piece(sweep,"box",0xe3b65a,0,.055,.065,1.74,.045,.025);const cv=document.createElement("canvas");cv.width=1024;cv.height=448;const texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace;const mesh=new T.Mesh(new T.PlaneGeometry(1.95,.85),new T.MeshBasicMaterial({map:texture,toneMapped:false}));mesh.position.set(laneX(i),this.height(w,laneX(i),HALL.foul)+2.13,HALL.foul+1.88);mesh.rotation.y=Math.PI;root.add(mesh);lanes.push({pins,ball,ballMesh,returned,returnMesh,sweep,monitor:{cv,texture,mesh,stamp:""}});}this.hallVisuals={world:w,root,lanes};}
 for(let i=0;i<HALL.count;i++){const v=this.hallVisuals.lanes[i],x=laneX(i),z=HALL.foul,y=this.height(w,x,z),s=w.hallSession?.lane===i?w.hallSession.s:w.hallNpcGames?.[i]?.s??w.hallLastScores?.[i];const idle=[];for(let r=0;r<4;r++)for(let j=0;j<=r;j++)idle.push({x:(j-r/2)*.3048,z:18.288+r*.3048*Math.sqrt(3)/2,tilt:0,angle:0});const pins=s?.pins??idle;
 const active=w.hallSession?.lane===i,npcGame=w.hallNpcGames?.[i],name=active?"YOU":npcGame?.name??(s?"FINAL SCORE":""),stamp=JSON.stringify([active,name,s?.frame,s?.score,s?.frames,s?.phase,s?.done,active&&w.hallSession.holding,active&&w.hallSession.weight,active&&(w.hallSession.returnAge??0)>=RETURN_SECONDS,npcGame?.walk>0,(npcGame?.returnAge??0)>=RETURN_SECONDS]);if(v.monitor.stamp!==stamp){
 v.monitor.stamp=stamp;const ctx=v.monitor.cv.getContext("2d");const fill=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};const txt=(t,x,y,size,color,align="left")=>{ctx.fillStyle=color;ctx.font="bold "+size+"px system-ui";ctx.textAlign=align;ctx.fillText(String(t),x,y);};
 fill(0,0,1024,448,"#101e2d");fill(0,0,1024,108,active?"#18516b":"#284053");txt("LANE "+(i+1),28,name?45:70,name?38:50,"#ffffff");if(name)txt(name,28,90,35,"#d4eff5");txt(s?"SCORE":"AVAILABLE",995,35,27,"#b9ddeb","right");if(s)txt(s.score,995,92,60,"#ffe199","right");
 if(s){const frames=bowlingScoreboard(s);for(let j=0;j<10;j++){const x=12+j*100,w=97,f=frames[j],current=j===s.frame&&!s.done;fill(x,120,w,45,current?"#2785a0":"#304b61");fill(x,168,w,81,"#20394d");fill(x,252,w,95,current?"#325e73":"#182c3e");txt(j+1,x+w/2,153,30,"#e5f3f7","center");txt(f.rolls||"·",x+w/2,222,34,"#ffffff","center");txt(f.total??"·",x+w/2,318,40,"#ffe199","center");}const message=s.done?"GAME COMPLETE":s.phase==="aim"?(active?(w.hallSession.holding?"READY TO BOWL":!w.hallSession.weight?"SELECT BALL WEIGHT":(w.hallSession.returnAge??0)<RETURN_SECONDS?"BALL RETURNING":"PICK UP "+w.hallSession.weight+" LB BALL"):(npcGame?.walk>0?"APPROACH":(npcGame?.returnAge??0)<RETURN_SECONDS?"BALL RETURNING":"NEXT BALL")):s.phase==="roll"?"BALL ROLLING":s.phase==="settle"?"PINS SETTLING":"PINSETTER";txt(message,512,410,37,"#d4eff5","center");}
 else{txt("STARLIGHT LANES",512,225,54,"#d4eff5","center");txt("Check in at reception to play",512,314,34,"#ffe199","center");}v.monitor.texture.needsUpdate=true;}

 v.pins.forEach((g,j)=>{const p=pins[j];g.visible=!!p;if(p){g.position.set(x-p.x,y+.08,z+p.z);g.rotation.set(-Math.cos(p.angle||0)*(p.tilt||0)*1.45,0,Math.sin(p.angle||0)*(p.tilt||0)*1.45);}});
 const b=s?.ball,owner=active?w.hallSession:w.hallNpcGames?.[i],weight=owner?.weight??12;v.ballMesh.material=this.material(ballColor(weight),"gloss");v.ball.visible=!!b&&s.phase==="roll";if(b){v.ball.position.set(x-b.x,y+.185,z+b.z);v.ball.rotation.x=-(b.rotation??0);}
 const ready=owner?.weight&&owner.returnAge!=null&&s?.phase==="aim"&&!owner.holding&&!owner.walk;v.returned.visible=!!ready;if(ready){const q=Math.min(1,owner.returnAge/RETURN_SECONDS),rise=Math.min(1,q/.48),roll=Math.max(0,(q-.48)/.52);v.returnMesh.material=this.material(ballColor(weight),"gloss");v.returned.position.set(x-.65,y+.10+rise*.44,hallZ(45.6)+.34-roll*.76);v.returned.rotation.x=roll*7;}
 v.sweep.visible=s?.phase==="sweep";v.sweep.position.set(x,y+.22,z+17.8+Math.min(1,s?.elapsed??0)*1.5);v.sweep.rotation.y=Math.PI;
 }
 }
 buildArcadeLanes(o,y,active=false){
 const x=o.x+.5,z=o.y+.5-.4,sc=BOWL_SCALE,add=(col,xx,yy,zz,w,h,d)=>this.add("box",col,x+xx,y+yy,z+zz,w,h,d);
 // Three adjacent hardwood lanes, common approach, gutters, ball returns, and pinsetter masking units.
 add(0xb89a72,0,.02,.95,3.65,.045,2.25);
 for(let lane=-1;lane<=1;lane++){const a=lane*BOWL_LANE_SPACING;
  for(let i=0;i<39;i++){const xx=a+(i-19)*1.054*sc/39;add([0xd6ad73,0xcda16a,0xe1bc83][i%3],xx,.035,-4.77,1.054*sc/39-.0003,.07,9.7);}
  for(const side of [-1,1]){add(0x303b49,a+side*.34,.012,-4.78,.135,.025,9.75);add(0x647084,a+side*.43,.055,-4.78,.035,.09,9.75);}
  add(0x433b36,a,.078,.05,.53,.014,.025);
  for(let j=-3;j<=3;j++){add(0x74563e,a+j*.065,.077,-2.0-Math.abs(j)*.075,.023,.012,.065);}
  add(0x202634,a,.14,-10.2,.88,.28,.67);add(0x222b3e,a,.97,-10.45,.90,1.55,.26);
  add(0x425372,a,1.0,-9.18,.89,.48,.17);add(0xdaa95a,a,.79,-9.08,.85,.045,.04);
  add(0x1b2d43,a,1.40,-9.96,.89,.40,.13);
  this.shopSign("LANE "+(lane+2),x+a,y+1.40,z-9.87,.66,.22,false);
  if(lane!==0||!active){for(let r=0;r<4;r++)for(let j=0;j<=r;j++){const xx=a+(j-r/2)*.3048*sc,zz=-18.288*sc-r*.3048*Math.sqrt(3)/2*sc;this.add("cylinder",0xf6f1df,x+xx,y+.15,z+zz,.070,.16,.070);this.add("ball",0xf6f1df,x+xx,y+.235,z+zz,.050,.064,.050);add(0xbc3b45,xx,.197,zz,.045,.018,.045);}}
 }
 for(const side of [-1,1]){const a=side*1.40;add(0x39445d,a,.26,.58,.25,.50,1.18);add(0x67748a,a,.52,.58,.27,.07,1.16);for(let j=0;j<3;j++)this.add("ball",[0x6f5dcc,0x4b92b8,0xc45678][j],x+a,y+.60,z+.21+j*.30,.20,.20,.20);}
 this.shopSign("STARLIGHT LANES",x,y+1.95,z-10.2,2.8,.34,false);
 }
 updateBowlingWorld(play,w,camera){
 const T=this.T,s=play.state,o=play.station,x=o.x+.5,z=o.y+.5-.4,y=this.height(w,x,z),sc=BOWL_SCALE;
 if(this.arcadeSurface?.play!==play){this.clearArcadeSurface();const pieces=new T.Group();this.scene.add(pieces);const pins=[];for(let i=0;i<10;i++){const g=new T.Group();pieces.add(g);this.piece(g,"ball",0xf5f1e4,0,.065,0,.073,.13,.073);this.piece(g,"cylinder",0xf5f1e4,0,.125,0,.046,.075,.046);this.piece(g,"ball",0xf5f1e4,0,.177,0,.052,.065,.052);this.piece(g,"cylinder",0xc4454e,0,.145,0,.048,.016,.048);pins.push(g);}const ball=new T.Group();pieces.add(ball);this.piece(ball,"ball",0x6050bb,0,0,0,.108,.108,.108,0,0,"gloss");const sweep=new T.Group();pieces.add(sweep);this.piece(sweep,"box",0x566377,0,0,0,.85,.15,.085);this.piece(sweep,"box",0xe6b95a,0,.035,.047,.82,.035,.025);const guide=new T.Group();pieces.add(guide);for(let i=0;i<9;i++)this.piece(guide,"ball",0xf4d16e,0,0,0,.024,.014,.024);this.arcadeSurface={play,pieces,pins,ball,sweep,guide};}
 const v=this.arcadeSurface;v.camera=camera;v.pins.forEach((g,i)=>{const p=s.pins[i];g.visible=!!p;if(!p)return;g.position.set(x+p.x*sc,y+.07,z-p.z*sc);g.rotation.set(Math.cos(p.angle||0)*(p.tilt||0)*1.45,0,-Math.sin(p.angle||0)*(p.tilt||0)*1.45);});
 const b=s.ball;v.ball.visible=s.phase==="aim"||!!b;v.ball.position.set(x+(b?b.x:s.position*.00405)*sc,y+.124,z-(b?b.z:0)*sc);v.ball.rotation.x=b?.rotation??0;
 v.sweep.visible=s.phase==="sweep";v.sweep.position.set(x,y+.15,z-9.03-Math.min(1,s.elapsed)*.65);
 v.guide.visible=s.phase==="aim";v.guide.children.forEach((m,i)=>{const d=(i+1)*.29;m.position.set(x+s.position*.00405*sc+Math.tan(s.angle*.13)*d,y+.085,z-d);});
 }
 clearPusherVisuals(){if(!this.pusherVisuals)return;this.pusherVisuals.root.removeFromParent();this.pusherVisuals=null;}
 updatePusherVisuals(w,play){
  const o=w.objects?.find(o=>o.game==="pusher"),m=w.coinPusher;if(!o||!m){this.clearPusherVisuals();return;}
  const T=this.T,x=o.x+.5,z=o.y+.5,y=this.height(w,x,z),px=v=>(v-50)*.011,pz=v=>-.65+v*.0125;
  if(this.pusherVisuals?.world!==w){this.clearPusherVisuals();const root=new T.Group();root.position.set(x,y,z);this.scene.add(root);
   this.geo.pusherCoin??=new T.CylinderGeometry(.5,.5,1,24);
   const makeCoins=(color,capacity)=>{const a=new T.InstancedMesh(this.geo.pusherCoin,this.material(color,"metal"),capacity);a.instanceMatrix.setUsage(T.DynamicDrawUsage);a.frustumCulled=false;root.add(a);return a;};
   const coins=makeCoins(0xd4ae58,360),insets=makeCoins(0xe7ca83,360),upper=makeCoins(0xd4ae58,24),falling=makeCoins(0xd4ae58,80);
   const shelf=new T.Group();root.add(shelf);this.piece(shelf,"box",0x99a9b5,0,0,-.28,1.10,.085,.56,0,0,"metal");this.piece(shelf,"box",0x687a88,0,-.05,0,1.10,.17,.045);this.piece(shelf,"box",0xd5dce1,0,.045,-.01,1.10,.022,.045);
   const plush=PUSHER_COLORS.map(color=>{const p=new T.Group();root.add(p);
    this.piece(p,"ball",color,0,.045,.024,.125,.09,.16,0,0,"cloth");this.piece(p,"ball",color,0,.085,-.035,.16,.12,.13,0,0,"cloth");
    for(const sign of [-1,1]){for(let j=0;j<3;j++)this.piece(p,"ball",color,sign*(.078+j*.006),.084+j*.018,-.04+j*.008,.061,.027,.036,0,sign*.45,"cloth");this.piece(p,"ball",0x202538,sign*.034,.099,-.089,.016,.019,.011);this.piece(p,"ball",color,sign*.069,.024,.028,.07,.035,.047,0,0,"cloth");}
    this.piece(p,"ball",color,0,.038,.118,.065,.05,.105,0,0,"cloth");return p;});
   const aim=new T.Group();root.add(aim);this.piece(aim,"box",0xffd66f,0,0,0,.045,.035,.07,0,0,"emissive");this.piece(aim,"cone",0xffd66f,0,-.035,0,.09,.065,.09,0,Math.PI,"emissive");
   this.pusherVisuals={world:w,root,coins,insets,upper,falling,shelf,plush,aim,dummy:new T.Object3D()};
  }
  const v=this.pusherVisuals,put=(mesh,index,a,height,scale,depth)=>{v.dummy.position.set(px(a.x),height,pz(a.y));v.dummy.rotation.set(0,0,0);v.dummy.scale.set(scale,depth,scale);v.dummy.updateMatrix();mesh.setMatrixAt(index,v.dummy.matrix);};
  v.coins.count=v.insets.count=Math.min(360,m.coins.length);for(let i=0;i<v.coins.count;i++){const a=m.coins[i];put(v.coins,i,a,.998,.0737,.012);put(v.insets,i,a,1.005,.055,.004);}v.coins.instanceMatrix.needsUpdate=v.insets.instanceMatrix.needsUpdate=true;
  v.upper.count=Math.min(24,m.incoming.length);for(let i=0;i<v.upper.count;i++){const a=m.incoming[i],f=Math.min(1,a.age/.72),pos={x:a.x,y:Math.max(3,pusherFront(m)*f)};put(v.upper,i,pos,1.17-.16*Math.max(0,(f-.7)/.3)+Math.sin(f*Math.PI)*.18,.0737,.014);}v.upper.instanceMatrix.needsUpdate=true;
  const falling=(m.falling??[]).filter(a=>a.kind==null);v.falling.count=Math.min(80,falling.length);for(let i=0;i<v.falling.count;i++){const a=falling[i];put(v.falling,i,{x:a.x,y:112+a.age*7},1.0-a.age*a.age*2.1,.0737,.012);}v.falling.instanceMatrix.needsUpdate=true;
  v.shelf.position.set(0,1.10,pz(pusherFront(m)));v.plush.forEach((p,i)=>{const a=m.plush.find(q=>q.kind===i)??m.falling?.find(q=>q.kind===i);p.visible=!!a;if(a){p.position.set(px(a.x),1.01-(a.age??0)**2*2.1,pz(a.y));p.rotation.x=(a.age??0)*2.5;}});
  v.aim.visible=play?.id==="pusher";v.aim.position.set(px((play?.aimX??.5)*100),1.42,pz(4));
 }
 buildBallMachine(o,x,y,z){
 const T=this.T,id=o.game,skee=id==="skee",root=new T.Group();root.position.set(x,y,z);if(skee)root.scale.x=SKEE_SCALE;this.signRoot.add(root);
 const part=(kind,col,a,b,d,w,h,l,ry=0,rz=0,finish="skin")=>this.piece(root,kind,col,a,b,d,w,h,l,ry,rz,finish);
 const styleBasketball=(ball,angle=0)=>{
  ball.material=surface("leather");
  this.geo.basketSeam??=new T.TorusGeometry(.075,.003,6,32);
  for(const [pitch,yaw] of [[Math.PI/2,0],[0,0],[0,Math.PI/2]]){
   const seam=new T.Mesh(this.geo.basketSeam,this.material(0x53251c));
   seam.rotation.set(pitch,yaw+angle,0);seam.scale.setScalar(1/.15);ball.add(seam);
  }
 };
 const board=(col,za,zb,ya,yb,w,thick)=>{const m=part("box",col,0,(ya+yb)/2-thick/2,(za+zb)/2,w,thick,Math.hypot(zb-za,yb-ya));m.rotation.x=-Math.atan2(yb-ya,zb-za);return m;};
 const ring=(cx,cy,cz,r,tube,color,tilt=0)=>{const key="ballring:"+r+":"+tube;this.geo[key]??=new T.TorusGeometry(r,tube,8,48);const m=new T.Mesh(this.geo[key],this.material(color,"gloss"));m.rotation.x=-Math.PI/2+tilt;m.position.set(cx,cy,cz);root.add(m);return m;};
 const rod=(a,b,r=.024,col=0x20242a)=>{const start=new T.Vector3(...a),end=new T.Vector3(...b),delta=end.clone().sub(start),m=part("cylinder",col,0,0,0,2*r,delta.length(),2*r);m.position.copy(start.clone().add(end).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return m;};
 const surface=kind=>{
  const key="ball-cabinet-surface:"+kind;
  let mat=this.signMaterials.get(key);
  if(!mat){
   const canvas=document.createElement("canvas");canvas.width=256;canvas.height=kind==="carpet"?512:128;
   paintCabinetSurface(canvas.getContext("2d"),kind);
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   mat=new T.MeshStandardMaterial({map,roughness:kind==="carpet"?.96:.80});this.signMaterials.set(key,mat);
  }
  return mat;
 };
 let cage=null;
 const displayKey="ball-cabinet-score:"+o.id;let material=this.signMaterials.get(displayKey);if(!material){const canvas=document.createElement("canvas");canvas.width=512;canvas.height=128;const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;material=new T.MeshBasicMaterial({map:tex,toneMapped:false});this.signMaterials.set(displayKey,material);}
 if(skee){
  // Classic narrow wooden alley: continuous low cheeks, burgundy carpet, molded scoring assembly and tall black marquee.
  const woodKey="arcade-skee-oak";let wood=this.signMaterials.get(woodKey);
  if(!wood){const canvas=document.createElement("canvas");canvas.width=256;canvas.height=512;const ctx=canvas.getContext("2d");ctx.fillStyle="#c4a277";ctx.fillRect(0,0,256,512);for(let i=0;i<110;i++){const xx=(i*37.31)%256;ctx.strokeStyle=i%3===0?"#88633e25":"#f7deab66";ctx.lineWidth=.4+(i%4)*.35;ctx.beginPath();ctx.moveTo(xx,0);for(let j=1;j<=16;j++)ctx.lineTo(xx+Math.sin(j*.44+i)*2,j*32);ctx.stroke();}const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;wood=new T.MeshStandardMaterial({map:tex,roughness:.68});this.signMaterials.set(woodKey,wood);}
  const woodBox=(xx,yy,zz,ww,hh,dd)=>{const m=part("box",0xc7a477,xx,yy,zz,ww,hh,dd);m.material=wood;return m;};
  // The side profile is a solid sculpted cabinet, not a tall open rail surrounding the target.
  const profile=new T.Shape();const pts=[[1.72,.06],[1.72,.65],[1.60,.72],[.75,.70],[-.28,.72],[-.52,.79],[-.86,1.09],[-1.24,1.65],[-1.52,1.98],[-1.70,1.98],[-1.75,1.85],[-1.75,.16],[-1.44,.16],[-1.44,.045],[-.80,.045],[-.80,.16],[.92,.16],[.92,.06]];
  pts.forEach(([zz,yy],i)=>i?profile.lineTo(-zz,yy):profile.moveTo(-zz,yy));profile.closePath();
  this.geo.skeeClassicSide??=new T.ExtrudeGeometry(profile,{depth:.15,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.014,bevelThickness:.014});
  for(const side of [-1,1]){const m=new T.Mesh(this.geo.skeeClassicSide,wood);m.rotation.y=Math.PI/2;m.position.x=side<0?-.83:.68;m.castShadow=true;m.receiveShadow=true;root.add(m);}
  woodBox(0,.25,-.05,1.34,.30,3.05);
  // Front fascia has an actual opening, with a separate recessed black ball-return tunnel.
  woodBox(0,.60,1.61,1.36,.10,.22);
  for(const side of [-1,1]){woodBox(side*.49,.38,1.62,.38,.34,.16);woodBox(side*.56,.14,1.62,.24,.20,.22);woodBox(side*.56,.10,-1.52,.24,.19,.25);}
  woodBox(0,.49,1.62,.62,.12,.16);woodBox(0,.27,1.62,.62,.075,.16);
  part("box",0x1b1516,0,.375,1.51,.65,.19,.03);part("box",0x332c27,0,.28,1.57,.62,.04,.18);
  part("cylinder",0x262321,-.72,.724,1.57,.14,.023,.14);part("box",0x45433d,.72,.724,1.57,.14,.024,.14);
  for(const xx of [.685,.755])for(const zz of [1.54,1.60])part("cylinder",0xe8dfce,xx,.74,zz,.025,.014,.025);
  // Felt lane, oak trim and a recessed, metal-edged ball return.
  const felt=surface("carpet"),lane=board(0x661e2c,-.28,1.48,skeeHeight(-.28),skeeHeight(1.48),1.34,.055);lane.material=felt;
  for(const side of [-1,1]){
   part("box",0x492a28,side*.832,.185,.60,.017,.045,1.90);
   part("box",0xab753e,side*.838,.205,.60,.016,.016,1.84,0,0,"metal");
   part("cylinder",0x363039,side*.57,.11,1.730,.20,.03,.20,0,0,"metal").rotation.x=Math.PI/2;
   part("box",0xccab6c,side*.314,.376,1.71,.038,.172,.024,0,0,"metal");
  }
  part("box",0xdec08c,0,.484,1.707,.63,.022,.018,0,0,"metal");
  part("box",0x7e7364,0,.289,1.60,.58,.022,.12,0,0,"metal");
  // Segmented curved ramp follows exactly the height function used by rolling physics.
  for(let i=0;i<20;i++){const za=-.28-i*.01,zb=za-.01;board(0x661e2c,za,zb,skeeHeight(za),skeeHeight(zb),1.34,.036); }
  for(let j=0;j<2;j++){const za=-.48-j*.035,zb=za-.035;board(0x722431,za,zb,skeeHeight(za),skeeHeight(zb),1.34,.045);}
  for(const side of [-1,1]){const rail=woodBox(side*.655,.54,.61,.055,.08,1.74);}
  for(let j=0;j<3;j++){const zz=.60+j*.22;part("box",0xdcc7ad,0,skeeHeight(zz)+.008,zz,.012,.009,.12);}
  // All target geometry is in the same tilted plane, so the board has real cut-outs, not painted circles.
  const target=new T.Group(),zc=-1.09,cos=Math.cos(SKEE_TILT),toV=zz=>(zc-zz)/(cos*SKEE_SCALE);target.position.set(0,skeeHeight(zc),zc);target.rotation.x=-Math.PI/2+SKEE_TILT;target.scale.y=SKEE_SCALE;root.add(target);
  const ivory=new T.MeshStandardMaterial({color:0xf2eee2,roughness:.42,side:T.DoubleSide}),red=new T.MeshStandardMaterial({color:0x7b2733,roughness:.83,side:T.DoubleSide}),black=new T.MeshStandardMaterial({color:0x241a1d,roughness:.9,side:T.DoubleSide});
  const shape=new T.Shape();shape.moveTo(-.665,toV(-.55));shape.lineTo(.665,toV(-.55));shape.lineTo(.665,toV(-1.70));shape.lineTo(-.665,toV(-1.70));shape.closePath();
  for(const p of SKEE_CUPS){const cut=new T.Path();cut.absarc(p.x,toV(p.z),p.r,0,Math.PI*2,true);shape.holes.push(cut);}
  const plate=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.034,bevelEnabled:false,curveSegments:32}),red);target.add(plate);
  // Molded scoring walls have broad white faces, not thin floating torus tubing.
  const mold=(xx,v,r,h=.075,width=.029)=>{const s=new T.Shape();s.absarc(0,0,r+width/2,0,Math.PI*2,false);const hole=new T.Path();hole.absarc(0,0,r-width/2,0,Math.PI*2,true);s.holes.push(hole);const m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSegments:2,steps:1,bevelThickness:.009,bevelSize:.007,curveSegments:40}),ivory);m.position.set(xx,v,.034);target.add(m);};
  mold(0,toV(-1.15),.61,.052,.022);
  for(const p of [...SKEE_RINGS].reverse())mold(p.x,toV(p.z),p.r,p.score===100?.045:.060,.024);
  for(const p of SKEE_CUPS){const cup=new T.Mesh(new T.CylinderGeometry(p.r,p.r*.74,.10,32,1,true),black);cup.rotation.x=Math.PI/2;cup.position.set(p.x,toV(p.z),-.016);target.add(cup);const bottom=new T.Mesh(new T.CircleGeometry(p.r*.75,32),black);bottom.position.set(p.x,toV(p.z),-.065);target.add(bottom);}
  for(const p of SKEE_CUPS){const key="classic-skee-number:"+p.score;let mat=this.signMaterials.get(key);if(!mat){const canvas=document.createElement("canvas");canvas.width=128;canvas.height=80;const ctx=canvas.getContext("2d");ctx.fillStyle="#f3efe4";ctx.beginPath();ctx.ellipse(64,40,43,29,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#252122";ctx.font="bold 44px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(String(p.score),64,42);mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false});this.signMaterials.set(key,mat);}const m=new T.Mesh(this.signGeometry,mat);m.position.set(p.x,toV(p.z)-p.r-.032,.055);m.scale.set(.115,.072,1);target.add(m);}
  // Upright black/red rear marquee, intentionally ahead of the back wall.
  woodBox(0,1.71,-1.70,1.34,.57,.095);part("box",0x3b272c,0,1.61,-1.67,1.34,.75,.045);part("box",0x221e23,0,1.97,-1.61,1.37,.39,.13);part("box",0x691e2a,0,1.74,-1.53,1.28,.12,.035);
  const panel=new T.Mesh(this.signGeometry,material);panel.position.set(0,1.98,-1.53);panel.scale.set(1.22,.31,1);root.add(panel);
  for(const side of [-1,1]){part("cylinder",0xd9a273,side*.58,2.09,-1.527,.10,.019,.10).rotation.x=Math.PI/2;}
  // A thin dark target surround connects the scoreboard to the ramp.
  for(const side of [-1,1]){const trim=part("box",0x33252a,side*.668,1.11,-1.19,.027,.027,1.31);trim.rotation.x=SKEE_TILT;}
 }else{
  // Reference: black arcade basketball base, red sloped ball return, tall steel wire enclosure.
  part("box",0x17191e,0,.215,.92,1.60,.43,1.53);part("box",0x17191e,0,.16,-.85,1.55,.28,1.42);
  part("box",0x202226,0,.43,1.64,1.60,.82,.14);part("box",0x28292c,0,.48,1.722,1.47,.65,.022);
  for(const side of [-1,1]){part("box",0x1a1b20,side*.75,.42,.70,.12,.66,1.96);part("box",0x777b83,side*.67,.54,1.74,.10,.15,.025);part("box",0xb7b8bd,side*.17,.45,1.74,.10,.13,.025);}
  part("box",0x080c13,0,.30,1.741,.39,.15,.024);part("box",0xbd9d54,0,.30,1.756,.30,.09,.015);
  board(0x9c2635,-1.50,1.48,.67,.43,1.42,.07);
  for(const side of [-1,1]){part("box",0x28262a,side*.72,.56,.04,.08,.15,3.05);rod([side*.78,.16,-1.62],[side*.78,2.27,-1.62],.032);rod([side*.78,.16,1.45],[side*.78,.84,1.45],.032);rod([side*.78,.84,1.45],[side*.78,2.15,-.30],.032);rod([side*.78,2.15,-.30],[side*.78,2.27,-1.62],.032);rod([side*.78,.56,1.44],[side*.78,.80,-1.62],.024);}
  for(const zz of [-1.62,-.30])rod([-.78,zz===-.30?2.15:2.27,zz],[.78,zz===-.30?2.15:2.27,zz],.026);
  rod([-.78,.84,1.45],[.78,.84,1.45],.026);rod([-.78,1.42,.67],[.78,1.42,.67],.032);rod([-.78,1.77,.18],[.78,1.77,.18],.025);for(const side of [-1,1]){rod([side*.78,.82,1.45],[side*.78,.82,-1.55],.029);rod([side*.78,.10,1.46],[side*.78,.10,-1.62],.026);}
  for(let i=0;i<3;i++){const zz=.35+i*.32;const hole=part("cylinder",0x231b20,(i-1)*.31,.635-.022*i,zz,.26,.015,.26);hole.rotation.x=.08;}
  // Face graphics and hardware sit outside the facing, clear of the return path.
  for(const side of [-1,1]){
   part("box",0x304456,side*.817,.41,.88,.014,.38,1.13);
   part("box",0xbf4032,side*.824,.43,.88,.012,.10,1.08,0,-side*.08);
   part("box",0xe19052,side*.825,.49,.88,.012,.024,1.08);
   for(const zz of [.39,1.38]){
    const screw=part("cylinder",0x9ca6ae,side*.831,.52,zz,.032,.012,.032,0,0,"metal");screw.rotation.z=Math.PI/2;
   }
   part("box",0xb5b9b9,side*.52,.661,1.743,.23,.022,.011,0,0,"metal");
  }
  part("box",0x35393d,0,.33,1.754,.43,.20,.025,0,0,"metal");
  part("box",0x131318,0,.36,1.770,.13,.024,.012);
  part("box",0xcb5745,0,.291,1.771,.081,.042,.014);
  part("box",0x65414b,0,.455,1.36,1.25,.026,.14);
  for(let i=0;i<4;i++)part("box",0x934e59,0,.47,1.329+i*.026,1.17,.009,.008);
  // Dense mesh on sides and roof instead of a few sparse bars; fade the wire during play.
  const verts=[],line=(a,b)=>verts.push(...a,...b),top=z=>z>=-.30?.84+(1.45-z)/1.75*1.31:2.15+(-.30-z)/1.32*.12,bottom=z=>.56+(1.45-z)/3.07*.24;
  for(const side of [-1,1]){const x=side*.775;for(let j=0;j<=38;j++){const z=-1.62+j*3.07/38;line([x,bottom(z),z],[x,top(z),z]);}for(let j=0;j<=19;j++){const f=j/19;for(let k=0;k<38;k++){const za=-1.62+k*3.07/38,zb=za+3.07/38;line([x,bottom(za)+(top(za)-bottom(za))*f,za],[x,bottom(zb)+(top(zb)-bottom(zb))*f,zb]);}}}
  const roof=(x,z)=>top(z)+.13*(1-(x/.775)**2);for(let j=0;j<=19;j++){const x=-.775+j*1.55/19;line([x,roof(x,-.30),-.30],[x,roof(x,-1.62),-1.62]);}for(let j=0;j<=16;j++){const z=-1.62+j*1.32/16;for(let k=0;k<20;k++){const xa=-.775+k*1.55/20,xb=xa+1.55/20;line([xa,roof(xa,z),z],[xb,roof(xb,z),z]);}}
  this.geo.basketCage??=new T.BufferGeometry();this.geo.basketCage.setAttribute("position",new T.Float32BufferAttribute(verts,3));const cageMat=new T.LineBasicMaterial({color:0x101318,transparent:true,opacity:.85,depthWrite:false});cage=new T.LineSegments(this.geo.basketCage,cageMat);root.add(cage);
  part("box",0x202127,0,1.55,-1.61,1.49,1.24,.10);part("box",0x872f37,0,1.58,-1.55,1.28,1.06,.025);
  part("box",0xefe7d7,0,1.48,-1.52,.93,.65,.025);part("box",0x343034,0,1.48,-1.50,.85,.57,.018);part("box",0xede6d8,0,1.51,-1.485,.50,.32,.016);part("box",0x343034,0,1.51,-1.47,.43,.25,.016);part("box",0xe47e36,0,HOOP.y,-1.42,.15,.06,.34);
  const panel=new T.Mesh(this.signGeometry,material);panel.position.set(0,2.00,-1.53);panel.scale.set(1.20,.25,1);root.add(panel);part("box",0x6ccefa,0,2.37,-1.56,.78,.045,.09,0,0,"emissive");
  ring(0,HOOP.y,HOOP.z,HOOP.r,.019,0xf17e32);
  for(let i=0;i<16;i++){const a=i*Math.PI/8,b=a+.18;rod([HOOP.r*Math.cos(a),HOOP.y-.015,HOOP.z+HOOP.r*Math.sin(a)],[.11*Math.cos(b),HOOP.y-.29,HOOP.z+.11*Math.sin(b)],.006,0xe9e4d8);rod([HOOP.r*Math.cos(a),HOOP.y-.015,HOOP.z+HOOP.r*Math.sin(a)],[.11*Math.cos(a-.18),HOOP.y-.29,HOOP.z+.11*Math.sin(a-.18)],.005,0xe9e4d8);}
  ring(0,HOOP.y-.28,HOOP.z,.11,.009,0xd9d7cb);
  // Reserve balls are display pieces at the front edge of the return, not active physics objects.
  for(let i=0;i<3;i++){
   const p=part("ball",0xc16d37,-.36+i*.24,.58,1.38,.15,.15,.15);
   styleBasketball(p,i*.62);
  }
  for(const xx of [-.63,.63])for(const zz of [-1.46,1.46])part("cylinder",0x31353b,xx,.065,zz,.12,.13,.12);
 }
 const ball=part("ball",skee?0xb78e58:0xc67535,0,skee?skeeHeight(1.18)+SKEE_R:.76,1.18,skee?2*SKEE_R/SKEE_SCALE:.15,skee?2*SKEE_R:.15,skee?2*SKEE_R:.15,0,0,"gloss");
 if(!skee)styleBasketball(ball);
 const cursor=new T.Group();root.add(cursor);const shaft=this.piece(cursor,"box",0xf7d477,0,0,-.23,.025,.025,.46,0,0,"emissive");const tip=this.piece(cursor,"cone",0xf7d477,0,0,-.49,.095,.13,.095,0,0,"emissive");tip.rotation.x=-Math.PI/2;cursor.visible=false;
 (this.ballMachines??=[]).push({station:o,id,ball,cursor,cage,material,root,flyingBalls:[],stamp:""});
 }
 updateBallMachines(play){
 for(const m of this.ballMachines??[]){const active=play?.id===m.id&&play.station?.id===m.station.id,s=active?play.state:null,b=s?.arcadeBall;m.ball.position.set(b?.x??0,b?.y??(m.id==="skee"?skeeHeight(1.18)+SKEE_R:.76),b?.z??1.18);if(m.id==="skee"){const last=m.lastBall??b;if(s?.flight&&b&&last)m.ball.rotation.x+=(last.z-b.z)/SKEE_R;else m.ball.rotation.x=0;m.lastBall=b?{...b}:null;}else{m.ball.rotation.x=0;m.ball.visible=!s||(!play.finished&&s.hoopRemaining>0);const shots=s?.hoopBalls??[];while(m.flyingBalls.length<shots.length){const mesh=m.ball.clone(true);mesh.visible=false;m.root.add(mesh);m.flyingBalls.push(mesh);}for(let i=0;i<m.flyingBalls.length;i++){const mesh=m.flyingBalls[i],q=shots[i];mesh.visible=!!q;if(q){mesh.position.set(q.x,q.y,q.z);mesh.rotation.set(q.spin??0,q.age*2,0);}}}if(m.cage)m.cage.material.opacity=active?.12:.85;m.cursor.visible=!!(m.id==="skee"&&s&&!s.flight&&!play.finished&&s.shotStage>=1);if(m.cursor.visible){m.cursor.position.set(s.shotPosition,m.id==="skee"?skeeHeight(1.18)+.10:.84,1.18);m.cursor.rotation.y=-s.shotAngle*Math.PI/180;}
 const seconds=m.id==="hoops"&&s?hoopSeconds(s):0,finished=!!(s&&play.finished);
 const stamp=s?JSON.stringify([s.score,s.shots,s.lastShot,finished,seconds]):"idle";
 if(stamp!==m.stamp){paintCabinetDisplay(m.material.map.image.getContext("2d"),m.id,s,seconds,finished);m.material.map.needsUpdate=true;m.stamp=stamp;}
 }
 }
 buildLightMachine(o,x,y,z){
 const T=this.T,root=new T.Group();root.position.set(x,y,z);this.signRoot.add(root);
 const part=(kind,col,a,b,d,w,h,l,ry=0,rz=0,finish="skin")=>this.piece(root,kind,col,a,b,d,w,h,l,ry,rz,finish);
 // Wide, low, three-sided Cyclone-style redemption cabinet: the dome sits on a broad console.
 part("cylinder",0x222632,0,.055,0,2.18,.11,2.18);
 part("cylinder",0x22262d,0,.30,0,2.19,.52,2.19);
 part("cylinder",0x40434e,0,.57,0,2.28,.12,2.28);
 part("cylinder",0xe1b84c,0,.645,0,2.36,.07,2.36,0,0,"metal");
 part("cylinder",0x224f58,0,.69,0,2.23,.04,2.23);
 // Three sloping control consoles with original arcade artwork and black side panels.
 const colors=[0x20a9a9,0xd24a93,0xe6b72e];
 for(let i=0;i<3;i++){
  const angle=i*2*Math.PI/3,station=new T.Group();station.rotation.y=angle;root.add(station);
  const p=(kind,col,xx,yy,zz,ww,hh,dd,ry=0,rz=0,finish="skin")=>this.piece(station,kind,col,xx,yy,zz,ww,hh,dd,ry,rz,finish);
  p("box",0x151a23,0,.30,.99,.78,.53,.26);
  p("box",colors[i],0,.31,1.13,.68,.49,.035);
  for(const side of [-1,1])p("box",0xe5b83e,side*.37,.32,1.14,.065,.57,.06);
  p("box",0x292f4b,0,.595,1.025,.79,.13,.36);
  const console=p("box",0x774b9d,0,.674,1.035,.72,.055,.31);console.rotation.x=.19;
  p("cylinder",0x323837,0,.713,1.045,.18,.06,.18,0,0,"metal");
  p("cylinder",0xf9d34e,0,.75,1.045,.135,.045,.135,0,0,"gloss");
  p("box",0x192229,-.24,.382,1.154,.115,.16,.025);
  p("box",0x88ecf2,.13,.36,1.154,.21,.105,.024,0,0,"emissive");
  p("box",0x21262f,.13,.36,1.169,.15,.064,.018);
  p("box",0x141a22,0,.18,1.154,.26,.09,.026);
  // Custom colorful swoosh side artwork, not the manufacturer's printed logo.
  for(const [j,col] of [0xf4cd50,0x7ce5e5,0xe779b6].entries()){
   const ring=p("ring",col,0,.335,1.174,.42-j*.065,.31-j*.045,1);ring.rotation.z=-.3+j*.2;
  }
 }
 // Recessed annular board, dense small lenses and a single gold target facing the player.
 part("cylinder",0x193143,0,.721,0,2.12,.038,2.12);
 part("cylinder",0xdeb34d,0,.746,0,2.04,.026,2.04);
 part("cylinder",0x244555,0,.762,0,1.81,.028,1.81);
 const lamps=[],off=[],on=[];
 for(let i=0;i<LIGHT_COUNT;i++){
  const angle=Math.PI+i*Math.PI*2/LIGHT_COUNT,dx=.953*Math.sin(angle),dz=-.953*Math.cos(angle);
  part("box",0x151d24,dx,.768,dz,.079,.023,.143,-angle);
  const lamp=part("box",i===0?0xf9ca43:0x733b4e,dx,.788,dz,.058,.027,.110,-angle,0,"gloss");
  off.push(lamp.material);on.push(this.material(i===0?0xffff65:0xff8e32,"emissive"));lamps.push(lamp);
 }
 // Gold target marker aligns exactly with lamp zero; no wide near-miss zone.
 part("box",0xffcf45,0,.781,1.055,.065,.035,.07,0,0,"emissive");
 const marker=part("cone",0xffdc62,0,.82,.825,.075,.07,.075,0,0,"emissive");marker.rotation.x=Math.PI/2;
 // Real curved luminous tubes, arranged around the center under the clear hemispherical cover.
 this.geo.lightNeon??=new T.TorusGeometry(.155,.019,10,32,Math.PI*1.55);
 for(let i=0;i<6;i++){
  const angle=i*Math.PI/3,colors=[0x65ffb0,0xff72b2,0x77dfff];
  const tube=new T.Mesh(this.geo.lightNeon,this.material(colors[i%3],"emissive"));
  tube.position.set(.62*Math.sin(angle),.93,-.62*Math.cos(angle));tube.rotation.y=-angle;tube.rotation.z=-.45;root.add(tube);
  part("cylinder",0x35445c,.60*Math.sin(angle),.79,-.60*Math.cos(angle),.20,.055,.16);
 }
 // A raised red LED jackpot/award readout angled towards the front player.
 const key="light-chase-display:"+o.id;let material=this.signMaterials.get(key);
 if(!material){const canvas=document.createElement("canvas");canvas.width=512;canvas.height=256;lightDisplay(canvas,null);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;material=new T.MeshBasicMaterial({map:texture,toneMapped:false});this.signMaterials.set(key,material);}
 const display=new T.Group();display.position.set(0,.91,0);display.rotation.x=-Math.PI/3;root.add(display);
 this.piece(display,"box",0x292e39,0,0,0,.76,.39,.10);
 const panel=new T.Mesh(this.signGeometry,material);panel.position.z=.053;panel.scale.set(.71,.34,1);display.add(panel);
 // Large clear dome, rather than a tall cabinet with a tiny cap.
 this.geo.lightDome??=new T.SphereGeometry(1,64,32,0,Math.PI*2,0,Math.PI/2);
 const glassKey="cyclone-clear-dome";if(!this.materials.has(glassKey))this.materials.set(glassKey,new T.MeshPhysicalMaterial({color:0xe5f3ff,transparent:true,opacity:.12,roughness:.08,metalness:.1,depthWrite:false,side:T.FrontSide,clearcoat:1,clearcoatRoughness:.08}));
 const dome=new T.Mesh(this.geo.lightDome,this.materials.get(glassKey));dome.position.y=.77;dome.scale.set(1.10,.86,1.10);dome.renderOrder=5;root.add(dome);
 this.shopSign("LIGHT CHASE",x,y+.48,z+1.18,.58,.10,false);
 (this.lightMachines??=[]).push({station:o,lamps,off,on,material,dome,last:-1,stamp:""});
 }
 updateLightMachines(play,time){
 for(const m of this.lightMachines??[]){
  const active=play?.id==="lights"&&(play.station===m.station||(play.station?.id!=null&&play.station.id===m.station.id)),s=active?play.state:null,finished=!!(active&&play.finished);
  const index=s?currentLight(s):lightIndex(time);
  if(m.last!==index){if(m.last>=0)m.lamps[m.last].material=m.off[m.last];m.lamps[index].material=m.on[index];m.last=index;}
  if(s)s.lightShown=index;
  // Keep the cover present in play but almost invisible from the overhead camera.
  m.dome.material.opacity=active?.035:.12;
  const jackpot=this.cacheWorld?.lightJackpot??100;const stamp=s?JSON.stringify([s.score,s.shots,s.lightPoints,finished,s.jackpot]):"idle:"+jackpot;
  if(m.stamp!==stamp){lightDisplay(m.material.map.image,s,finished,jackpot);m.material.map.needsUpdate=true;m.stamp=stamp;}
 }
 }
 addAttractScreen(o,x,y,z,q){
 const T=this.T,key="arcade-attract:"+o.game;let material=this.signMaterials.get(key);
 if(!material){const canvas=document.createElement("canvas");canvas.width=720;canvas.height=440;drawAttractScreen(canvas,o.game,0);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;material=new T.MeshBasicMaterial({map:texture,toneMapped:false});this.signMaterials.set(key,material);}
 const mesh=new T.Mesh(this.signGeometry,material);mesh.scale.set(q.screenW,q.screenH,1);mesh.position.set(x,y+q.h,z+.552);this.signRoot.add(mesh);
 (this.attractScreens??=[]).push({mesh,station:o,material});
 }
 updateAttractScreens(play,time){
 const screens=this.attractScreens??[],stamp=Math.floor(time*8),animate=stamp!==this.attractStamp;this.attractStamp=stamp;
 const updated=new Set();for(const s of screens){s.mesh.visible=!play;if(animate&&s.mesh.visible&&!updated.has(s.material)){drawAttractScreen(s.material.map.image,s.station.game,time);s.material.map.needsUpdate=true;updated.add(s.material);}}
 }
 clearArcadeSurface(){if(!this.arcadeSurface)return;const {mesh,texture,pieces,reticle}=this.arcadeSurface;reticle?.geometry.dispose();reticle?.material.map?.dispose();reticle?.material.dispose();pieces?.removeFromParent();mesh?.removeFromParent();mesh?.geometry.dispose();mesh?.material.dispose();texture?.dispose();this.arcadeSurface=null;}
 updateArcadeSurface(play,w,camera){
  if(!play||play.id===MOONLIGHT_CLAW){this.clearArcadeSurface();return;}
  if(isLoungeGame(play.id)){updateLoungeSurface(this,play,w,camera);return;}
  if(play.id==="bowling"){this.updateBowlingWorld(play,w,camera);return;}
  if(isBallCabinet(play.id)){if(this.arcadeSurface?.play!==play){this.clearArcadeSurface();const T=this.T,o=play.station,x=o.x+.5,z=o.y+.5,y=this.height(w,x,z),skee=play.id==="skee",mesh=new T.Mesh(new T.PlaneGeometry(skee?1.45:1.28,skee?1.04/Math.cos(SKEE_TILT):.90),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y+(skee?skeeHeight(-1.13)+.04:HOOP.y),z+(skee?-1.13:HOOP.z));if(skee)mesh.rotation.x+=SKEE_TILT;this.scene.add(mesh);this.arcadeSurface={play,mesh,camera};}this.arcadeSurface.camera=camera;return;}
  if(play.id==="lights"){if(this.arcadeSurface?.play!==play){this.clearArcadeSurface();const T=this.T,o=play.station,x=o.x+.5,z=o.y+.5,y=this.height(w,x,z),mesh=new T.Mesh(new T.PlaneGeometry(2.42,2.42),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y+.80,z);this.scene.add(mesh);this.arcadeSurface={play,mesh,camera};}this.arcadeSurface.camera=camera;return;}
  if(play.id==="pusher"){if(this.arcadeSurface?.play!==play){this.clearArcadeSurface();const T=this.T,o=play.station,x=o.x+.5,z=o.y+.5,y=this.height(w,x,z),mesh=new T.Mesh(new T.PlaneGeometry(1.10,1.46),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y+1.01,z+.05);this.scene.add(mesh);this.arcadeSurface={play,mesh,camera};}this.arcadeSurface.camera=camera;return;}
  const T=this.T,q=arcadeStationLayout(play.id),o=play.station,x=o.x+.5,z=o.y+.5,y=this.height(w,x,z);
  if(this.arcadeSurface?.play!==play){this.clearArcadeSurface();const texture=new T.CanvasTexture(play.canvas);texture.colorSpace=T.SRGBColorSpace;if(play.id==="wheel")texture.wrapT=T.RepeatWrapping;const mesh=new T.Mesh((play.id==="wheel"?wheelSurfaceGeometry(T):new T.PlaneGeometry(q.screenW,q.screenH)),new T.MeshBasicMaterial({map:texture,toneMapped:false,side:T.DoubleSide}));if(play.id==="wheel"){mesh.position.set(x,y+q.h,z+WHEEL_CENTER_Z+.006);}else if(q.table){mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y+q.h+.025,z);}else mesh.position.set(x,y+q.h,z+(isScreenGame(play.id)?.56:q.faceZ??(play.id==="darts"?.60:.55)));this.scene.add(mesh);this.arcadeSurface={play,texture,mesh,camera};if(play.id==="hockey"){const pieces=new T.Group();this.scene.add(pieces);const mallet=(color)=>{const g=new T.Group();pieces.add(g);const diameter=q.screenW*54/440;this.piece(g,"cylinder",color,0,.025,0,diameter,.05,diameter);this.piece(g,"cylinder",color,0,.073,0,diameter*.45,.06,diameter*.45);return g;};const puck=new T.Group();pieces.add(puck);const diameter=q.screenW*24/440;this.piece(puck,"cylinder",0x202b3a,0,.014,0,diameter,.028,diameter);Object.assign(this.arcadeSurface,{pieces,actors:[mallet(0x388bd5),mallet(0xeb526d),puck]});}}
  this.arcadeSurface.camera=camera;if(play.id==="wheel"){this.arcadeSurface.texture.offset.y=-(play.state?.angle??WHEEL_IDLE_ANGLE)/(2*Math.PI);}else if(play.id!=="hockey")this.arcadeSurface.texture.needsUpdate=true;if(this.arcadeSurface.actors&&play.state){const actors=[play.state.player,play.state.opponent,play.state.ball];this.arcadeSurface.actors.forEach((g,i)=>{const a=actors[i];g.position.set(x+(a.x/play.canvas.width-.5)*q.screenW,y+q.h+.03,z+(a.y/play.canvas.height-.5)*q.screenH);});}
 }
 lessonHintPosition(world,x,y,height=1.32){
  if(this.hintWorld!==world||!this.hintCamera||!world?.tileSize)return null;
  const t=world.tileSize,tx=x/t,tz=y/t;
  const p=(this.hintPoint??=new this.T.Vector3()).set(tx,this.height(world,tx,tz)+height,tz).project(this.hintCamera);
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.z>1||p.z< -1||Math.abs(p.x)>.94||Math.abs(p.y)>.88)return null;
  return {x:(p.x+1)*50,y:(1-p.y)*50};
 }
 playerHintPosition(world,p){
  if(!this.hintCamera||!world?.tileSize)return null;
  const t=world.tileSize,x=p.x/t,z=p.y/t;
  const pt=(this.hintPoint??=new this.T.Vector3()).set(x,this.height(world,x,z)+(p.jumpHeight??0)+1.46,z).project(this.hintCamera);
  if(!Number.isFinite(pt.x)||!Number.isFinite(pt.y)||pt.z>1||pt.z< -1)return null;
  return {x:Math.max(16,Math.min(84,(pt.x+1)*50)),y:Math.max(22,Math.min(66,(1-pt.y)*50))};
 }
 drawMeleeTrail(world,player,swing,q){
  const T=this.T;
  if(!swing?.aim||q<CONTACT_START||q>CONTACT_END+.12){
   if(this.meleeTrail)this.meleeTrail.visible=false;
   return;
  }
  const segments=10;
  if(!this.meleeTrail){
   const geometry=new T.BufferGeometry(),data=new Float32Array((segments+1)*6),indices=[];
   geometry.setAttribute("position",new T.BufferAttribute(data,3));
   for(let i=0;i<segments;i++){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
   geometry.setIndex(indices);
   this.meleeTrail=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0xffe8b7,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false}));
   this.meleeTrail.frustumCulled=false;this.scene.add(this.meleeTrail);
  }
  const mesh=this.meleeTrail,buffer=mesh.geometry.getAttribute("position"),t=world.tileSize;
  const base=walkHeight(world,player.x/t,player.y/t)+(player.jumpHeight??0),end=Math.min(CONTACT_END,q),start=Math.max(CONTACT_START,end-.22);
  for(let i=0;i<=segments;i++){
   const phase=i/segments,pose=bladePose(player,base,t,swing.aim,swing.length,start+(end-start)*phase);
   const cut=(.10+.15*phase)*swing.length;
   const dx=pose.tipX-pose.x,dy=pose.tipY-pose.y,dz=pose.tipZ-pose.z;
   buffer.setXYZ(i*2,pose.tipX,pose.tipZ+.034,pose.tipY);
   buffer.setXYZ(i*2+1,pose.tipX-dx*cut,pose.tipZ-dz*cut+.034,pose.tipY-dy*cut);
  }
  buffer.needsUpdate=true;mesh.visible=true;mesh.material.opacity=.55*Math.max(0,1-Math.max(0,q-CONTACT_END)/.12);
 }
 drawMeleeImpacts(world,player,time){
  const T=this.T,t=world.tileSize,pool=this.meleeImpactPool??=[];
  let used=0;
  for(const e of world.enemies??[]){
   const hit=e.meleeImpact,age=time-(hit?.at??-Infinity);
   if(age<0||age>630||used>=8||Math.hypot(e.x-player.x,e.y-player.y)>t*8)continue;
   let fx=pool[used++];
   if(!fx){
    const canvas=document.createElement("canvas");canvas.width=128;canvas.height=128;
    const c=canvas.getContext("2d"),ray=c.createRadialGradient(64,64,1,64,64,59);
    ray.addColorStop(0,"#fffbea");ray.addColorStop(.29,"#ffe8a0");ray.addColorStop(1,"#ffbd58");
    c.fillStyle=ray;c.beginPath();
    for(let i=0;i<16;i++){const a=i*Math.PI/8,r=i%2===0?[58,42,52,44][(i/2)%4]:11;c[i?"lineTo":"moveTo"](64+Math.cos(a)*r,64+Math.sin(a)*r);}
    c.closePath();c.fill();
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
    const flash=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2}));
    const numberCanvas=document.createElement("canvas");numberCanvas.width=192;numberCanvas.height=96;
    const map=new T.CanvasTexture(numberCanvas);map.colorSpace=T.SRGBColorSpace;
    const number=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
    fx={flash,number,numberCanvas,damage:null};pool[used-1]=fx;this.scene.add(flash,number);
   }
   const {flash,number,numberCanvas}=fx,q=age/630,f=age/215;
   // Offset a hair toward the swing, so the flash sits on the near surface.
   flash.visible=f<1;flash.position.set(hit.x-Math.cos(hit.angle)*.055,hit.z+.045,hit.y-Math.sin(hit.angle)*.055);
   flash.scale.setScalar(.24+.47*Math.min(1,f));flash.material.opacity=Math.max(0,1-f);
   flash.material.rotation=hit.angle+.35;
   if(fx.damage!==hit.damage){
    fx.damage=hit.damage;const c=numberCanvas.getContext("2d");c.clearRect(0,0,192,96);
    c.textAlign="center";c.textBaseline="middle";c.font="bold 62px system-ui";c.lineJoin="round";c.lineWidth=8;
    c.strokeStyle="#2b2024";c.strokeText("-"+hit.damage,96,52);c.fillStyle="#ffe2a0";c.fillText("-"+hit.damage,96,52);number.material.map.needsUpdate=true;
   }
   number.visible=true;number.position.set(e.x/t,Math.max(hit.z+.42,walkHeight(world,e.x/t,e.y/t)+(e.boss?1.45:.9))+q*.58,e.y/t);
   number.scale.set(.78,.39,1);number.material.opacity=Math.min(1,(1-q)*2.4);
  }
  for(let i=used;i<pool.length;i++)pool[i].flash.visible=pool[i].number.visible=false;
 }
 arcadePointer(clientX,clientY){const s=this.arcadeSurface;if(!s?.mesh)return null;const rect=this.dom.getBoundingClientRect();if(!rect.width||!rect.height)return null;const ray=new this.T.Raycaster();ray.setFromCamera(new this.T.Vector2((clientX-rect.left)/rect.width*2-1,-(clientY-rect.top)/rect.height*2+1),s.camera);const hit=ray.intersectObject(s.mesh,false)[0];return hit?.uv?{x:hit.uv.x,y:1-hit.uv.y}:null;}
 draw(w,p,time,weather,combatTime,mode,yaw,pitch,width,height,dpr,quality="auto"){
  this.show();if(width<=0||height<=0)return;this.activateCache(w);
  const arcade=p.arcadePlay?.scene===w?p.arcadePlay:null;
  const ride=p.parkRideView?.player,slideTube=ride?.rideId==="serpent-wheel-slide"&&ride?.phase==="riding"&&ride.pose?.insideTube===1;
  // A view-only seated camera keeps the third-person camera outside the tube
  // from occluding the ride. The selected camera mode returns on exit.
  if(slideTube){mode="first";yaw=ride.pose.yaw;pitch=clamp(-ride.pose.pitch,-1.15,1.15);}
  const cinematic=p.bossCinematic;if(cinematic)mode="third";if(arcade)mode="top";const T=this.T,aspect=width/height,t=w.tileSize,px=p.x/t,pz=p.y/t,py=p.climbY??p.swimY??(walkHeight(w,px,pz)+(p.mount?.28:0)+(Number.isFinite(p.jumpHeight)?p.jumpHeight:0)-airFallDepth(w,p)-essenceFallDepth(w,p));
  const measured=observeFrame(this.frameStats,time,quality);
  if(measured&&quality==="auto")updateRenderRelief(this.frameStats);
  const scale=graphicsScale(quality,dpr,quality==="auto"&&this.frameStats.relief?Math.min(.55,this.frameStats.scale):this.frameStats.scale);
  if(measured||this.lastQuality!==quality){this.lastQuality=quality;this.performanceText=(this.frameStats.fps??"Measuring")+" FPS · "+Math.round(scale*100)+"% resolution";}if(this.viewportWidth!==width||this.viewportHeight!==height||this.viewportDpr!==scale){this.renderer.setPixelRatio(scale);this.renderer.setSize(width,height,false);this.viewportWidth=width;this.viewportHeight=height;this.viewportDpr=scale;}
  const bowlingActive=arcade?.id==="bowling";if(this.lastBowlingActive!==bowlingActive){this.lastBowlingActive=bowlingActive;this.lastWorld=null;}
  const relief=w.id==="outside"&&!p.devFlying&&mode!=="top"?outdoorRelief(quality,this.frameStats,this.mobile):null;
  const flying=p.devFlying===true,anchor=nearSceneryAnchor(px,pz,flying?8:4),r=w.arcade?Math.max(24,this.mobile?24:32):flying&&!w.customMineFloor?21+Math.min(24,Math.floor((p.jumpHeight??0)/8)*4):this.mobile?11:mode==="top"?19:21,changed=this.lastWorld!==w||this.lastMode!==mode||this.lastRailCarIndex!==w.railCarIndex||this.lastRelief!==relief?.scenery||this.lastFlying!==flying||this.lastTile?.[0]!==anchor[0]||this.lastTile?.[1]!==anchor[1];
  if(changed||time-(this.lastStateCheck??-Infinity)>.25){this.lastStateCheck=time;const state=sceneState(w,p,anchor[0],anchor[1],r+2),stamp=terrainState(w,p);if(changed||state!==this.sceneryStamp){this.buildTiles(w,p,time,mode,relief?.scenery);this.sceneryStamp=state;this.lastRelief=relief?.scenery;}this.cachedTerrainStamp=stamp;this.lastFlying=flying;}
  this.updateHingedDoors(p,time);this.updateArcadeGlassDoors(px,pz);
  this.terrain(w,Math.floor(px),Math.floor(pz),relief?.terrain??(w.id==="outside"&&!flying?outdoorRenderBudget(this.mobile).terrain:r),this.cachedTerrainStamp,flying);
 if(w.customMineFloor||w.deepMineFloor||w.batCave)for(const group of this.terrainChunks.values())for(const m of group.children)if(m.userData.caveCeiling)m.visible=(mode!=="top")&&!(p.devEditing&&flying&&(p.jumpHeight??0)>1.65);
  this.updateFarmMarkers(w,p,time);
  this.updateEntities(w,p,time,combatTime,mode);if(this.previewRoot)this.updateFurniturePreview(w,p);
  const tv=this.televisionView?.(w,this.dom.getBoundingClientRect());
  const camera=tv?this.orthographic:arcade?.id==="bowling"||arcade?.id===MOONLIGHT_CLAW||isBallCabinet(arcade?.id)?this.perspective:mode==="top"?this.orthographic:this.perspective,pose=cameraPose(mode,yaw,pitch,px,py-(slideTube?.51:p.chairSeat&&mode==="first"?.17:0),pz,aspect);
  if(camera===this.orthographic){const span=Math.min(9.4,17/Math.max(1,aspect));camera.left=-span*aspect;camera.right=span*aspect;camera.top=span;camera.bottom=-span;}
  else{camera.aspect=aspect;camera.fov=p.parkMidwayView?Math.min(115,Math.max(65,2*Math.atan(.66/aspect)*180/Math.PI)):65;}
  const enclosed=enclosedBuilding(w),cave=!!(w.customMineFloor||w.deepMineFloor||w.batCave),cellar=w.id==="rat-cellar",roof=cellar?this.height(w,px,pz)+2.20:enclosed?interiorBase(w,(x,z)=>this.height(w,x,z))+CEILING_HEIGHT:null;
if(this.deepGatePanel){const progress=deepGateProgress(w,time*1000);this.deepGatePanel.position.y=progress*2.7;this.deepGatePanel.visible=progress<1;}if(this.deepExitGatePanel){const q=w.deepArenaExitOpen?clamp((time*1000-(w.deepBossUnsealAt??0))/1200,0,1):0;this.deepExitGatePanel.position.y=q*q*(3-2*q)*2.7;this.deepExitGatePanel.visible=q<1;}
  const lower=centralLowerView(w,px,pz);
  const blocked=(x,y,z)=>{
   if(w.railCar)return y<0||y>COACH.ceiling||coachBlocked(w,x,z,.046,y<COACH.seatBackTop);
   if(lower){
    const section=centralLowerView(w,x,z);
    if(section)return centralBlocked(w,x,z,.07)||y<section.floor+.06||y>section.roof-.16;
    if(y<lower.floor+2.45)return true;
   }
   const tile=this.tile(w,Math.floor(x),Math.floor(z)),shaft=shaftAt(w,x,z),normalFloor=enclosed&&!w.roomTerrain?roof-(cellar?2.20:CEILING_HEIGHT):this.height(w,x,z);
   const floor=shaftOpening(shaft,x,z)?normalFloor-SHAFT_DEPTH:normalFloor;
   const doorway=p.doorPassage?.sceneId===w.id?doorLocal(p.doorPassage.frame,x,z):null;
   if(doorway&&doorway.depth>=-1.8&&doorway.depth<.15&&Math.abs(doorway.side)<.34&&y>py+.10&&y<py+1.48)return false;
   if(tile==null||y<floor+.045)return true;
   if(enclosed&&y>roof-.16)return true;
   if(cellar&&mode==="first"&&y>roof)return true;
   if(cave&&y>(w.deepMineFloor?0:floor)+caveRoofHeight(x,z)-.12)return true;
   return !!(!w.railCar&&blocksViewAboveGround(w,tile)&&y<floor+(cellar?2.24:enclosed?CEILING_HEIGHT:cave?caveRoofHeight(x,z):1.55));
  };
  if(mode==="first"&&w.deepMineFloor&&deepStairCut(w,Math.floor(px),Math.floor(pz))){const lift=Math.max(0,.52-pose.position[1]);pose.position[1]+=lift;pose.target[1]+=lift;}
  if(mode==="first"&&w.railCar&&pose.position[1]>COACH.ceiling-.21){const dy=COACH.ceiling-.21-pose.position[1];pose.position[1]+=dy;pose.target[1]+=dy;}
  if((enclosed||cellar)&&mode!=="top"){
   const floor=this.height(w,px,pz),limit=roof-.33;
   if(mode==="first"){const old=pose.position[1];pose.position[1]=clamp(old,floor+.24,limit);pose.target[1]+=pose.position[1]-old;}
   else{pose.target[1]=clamp(pose.target[1],floor+.48,limit);pose.position[1]=clamp(pose.position[1],floor+.40,limit);const d=Math.hypot(pose.position[0]-px,pose.position[2]-pz),scale=Math.min(1,2.5/Math.max(.001,d));pose.position[0]=px+(pose.position[0]-px)*scale;pose.position[2]=pz+(pose.position[2]-pz)*scale;}
  }
  camera.updateProjectionMatrix();
  if(lower&&!flying){
   if(mode==="first"){
    const old=pose.position[1];pose.position[1]=clamp(old,lower.floor+.26,lower.roof-.27);
    pose.target[1]+=pose.position[1]-old;
   }else pose.position[1]=Math.min(pose.position[1],lower.roof-.32);
  }
  if(mode==="third"&&!flying){const start=[px,lower?Math.min(py+.80,lower.roof-.35):Math.max(this.height(w,px,pz)+.35,Math.min(py+.85,roof==null?Infinity:roof-.34)),pz];pose.position=safeCameraPosition(start,pose.position,blocked,.17);}
  if(cinematic){
   const elapsed=time*1000-cinematic.start,lerp=(a,b,k)=>a+(b-a)*k,smooth=v=>{const t=clamp(v,0,1);return t*t*(3-2*t);};
   const bx=cinematic.bossX,bz=cinematic.bossZ;
   if(elapsed<1200){const k=smooth(elapsed/1200);pose.position=[px+lerp(1.05,1.65,k),py+1.22,pz-1.65];pose.target=[px,py+.66,pz+.22];}
   else if(elapsed<2400){const k=smooth((elapsed-1200)/1200);pose.position=[lerp(bx-6,bx+6,k),2.55,bz+6];pose.target=[bx,.85,bz-2.5];}
   else{const k=smooth((elapsed-2400)/3000);pose.position=[bx+lerp(2.2,.6,k),lerp(.95,1.45,k),Math.min(cinematic.gateY-.55,bz+lerp(1.45,1.9,k))];pose.target=[bx,lerp(.3,1.0,k),bz];}
   this.hand.visible=false;
  }
  if(arcade?.id==="bowling"){const o=arcade.station,x=o.x+.5,z=o.y+.5-.4,y=this.height(w,x,z);camera.aspect=aspect;camera.fov=53;camera.updateProjectionMatrix();pose.position=[x,y+1.43,z+2.35];pose.target=[x,y+.36,z-4.8];this.hand.visible=false;}
  else if(isLoungeGame(arcade?.id)){const o=arcade.station,x=o.x+.5,z=o.y+.5,y=this.height(w,x,z),pool=arcade.id==="pool",span=pool?Math.max(.94,1.52/aspect):Math.max(.69,.69/aspect);camera.left=-span*aspect;camera.right=span*aspect;camera.top=span;camera.bottom=-span;if(pool&&arcade.hud){
    // Fit the full table in the unobstructed part of the actual canvas.
    const view=this.dom.getBoundingClientRect(),hud=arcade.hud.getBoundingClientRect(),pad=12;
    if(view.width>0&&view.height>0&&hud.width>0&&hud.height>0){
     const narrow=hud.width>view.width*.4;
     const left=narrow?pad:Math.max(pad,hud.right-view.left+pad),right=view.width-pad;
     const top=narrow?Math.max(pad,hud.bottom-view.top+pad):pad,bottom=view.height-pad;
     const freeW=Math.max(1,right-left),freeH=Math.max(1,bottom-top);
     const units=Math.max(2.82/freeW,1.70/freeH);
     const cx=(left+right)/2,cy=(top+bottom)/2;
     camera.left=-cx*units;camera.right=(view.width-cx)*units;
     camera.top=cy*units;camera.bottom=-(view.height-cy)*units;
    }
   }camera.updateProjectionMatrix();pose.position=pool?[x,y+2.35,z+.001]:[x,y+DART_Y,z+1.85];pose.target=pool?[x,y+POOL.y,z]:[x,y+DART_Y,z+DART_Z];this.hand.visible=false;}
  else if(arcade?.id===MOONLIGHT_CLAW){const o=arcade.station,x=o.x+.5,z=o.y+.5,y=this.height(w,x,z);camera.aspect=aspect;camera.fov=aspect<.85?67:50;camera.updateProjectionMatrix();pose.position=[x+.08,y+2.39,z+3.08];pose.target=[x,y+1.28,z];this.hand.visible=false;}
  else if(isBallCabinet(arcade?.id)){const o=arcade.station,x=o.x+.5,z=o.y+.5,y=this.height(w,x,z),skee=arcade.id==="skee";
   // Player-end perspective, not a nearly vertical overhead map. Fit both the near ball and far marquee.
   camera.aspect=aspect;pose.position=[x,y+(skee?2.12:2.35),z+3.45];pose.target=[x,y+(skee?.83:1.05),z-.08];
   const eye=new T.Vector3(...pose.position),at=new T.Vector3(...pose.target),forward=at.clone().sub(eye).normalize(),right=forward.clone().cross(new T.Vector3(0,1,0)).normalize(),up=right.clone().cross(forward).normalize();let fit=0;
   for(const [xx,yy,zz] of [[-.60,.32,1.76],[.60,.32,1.76],[-.60,.70,1.76],[.60,.70,1.76],[-.60,skee?2.20:2.43,-1.73],[.60,skee?2.20:2.43,-1.73],[-.60,.25,-1.73],[.60,.25,-1.73]]){const v=new T.Vector3(x+xx,y+yy,z+zz).sub(eye),depth=v.dot(forward);if(depth>0)fit=Math.max(fit,Math.abs(v.dot(up))/depth,Math.abs(v.dot(right))/depth/aspect);}
   camera.fov=Math.max(39,Math.min(96,2*Math.atan(fit*1.15)*180/Math.PI));camera.updateProjectionMatrix();this.hand.visible=false;}
  else if(arcade?.id==="lights"){const o=arcade.station,x=o.x+.5,z=o.y+.5,y=this.height(w,x,z),span=Math.max(1.42,1.32/aspect);camera.left=-span*aspect;camera.right=span*aspect;camera.top=span;camera.bottom=-span;camera.updateProjectionMatrix();pose.position=[x,y+5.5,z+1.35];pose.target=[x,y+.74,z+.02];this.hand.visible=false;}
  else if(arcade?.id==="pusher"){const o=arcade.station,x=o.x+.5,z=o.y+.5,y=this.height(w,x,z),span=Math.max(1.50,1.04/aspect);camera.left=-span*aspect;camera.right=span*aspect;camera.top=span;camera.bottom=-span;camera.updateProjectionMatrix();pose.position=[x,y+3.5,z+4.1];pose.target=[x,y+1.1,z];this.hand.visible=false;}
  else if(isScreenGame(arcade?.id)){const q=arcadeStationLayout(arcade.id),o=arcade.station,x=o.x+.5,z=o.y+.5,y=this.height(w,x,z),span=Math.max((q.screenH+.60)/2,(q.screenW+.75)/(2*aspect));camera.left=-span*aspect;camera.right=span*aspect;camera.top=span;camera.bottom=-span;camera.updateProjectionMatrix();
   // Stand between the selected cabinet and the next row. Orthographic framing does not require a distant camera.
   pose.position=[x,y+q.h,z+1.35];pose.target=[x,y+q.h,z+.56];this.hand.visible=false;}
  else if(arcade){const q=arcadeStationLayout(arcade.id),o=arcade.station,x=o.x+.5,z=o.y+.5,y=this.height(w,x,z),span=Math.max((q.screenH+(arcade.id==="hockey"?1.15:arcade.id==="wheel"?1.02:.60))/2,(q.screenW+.75)/(2*aspect));camera.left=-span*aspect;camera.right=span*aspect;camera.top=span;camera.bottom=-span;camera.updateProjectionMatrix();pose.position=q.table?[x,y+6,z+.001]:[x,y+q.h,z+5];pose.target=q.table?[x,y+q.h,z]:[x,y+q.h,z+(q.faceZ??.53)];this.hand.visible=false;}
  if(tv){
   const {left,right,top,bottom,position,target}=tv;
   Object.assign(camera,{left,right,top,bottom});camera.updateProjectionMatrix();
   pose.position=position;pose.target=target;this.hand.visible=false;
  }
  camera.position.set(...pose.position);
  // At very tight corners, hide the local body instead of putting the camera
  // inside its head. First person already uses separate hand models.
  const local=this.entities.get("player")?.g;if(local&&arcade)local.visible=false;else if(local&&mode==="third")local.visible=!!cinematic||Math.hypot(pose.position[0]-px,pose.position[2]-pz)>.65;
  camera.lookAt(...pose.target);
  const swing=p.attackAnim,swungTool=this.toolModel,swingQ=(combatTime-swing?.combatStart)/SWING_MS;let bladeScale=1;
  if(swing?.aim&&swungTool?.visible&&swungTool.parent&&swingQ>=0&&swingQ<1&&!p.climb&&p.swimY==null){
   // The rendered blade and hitbox use the same world-space endpoints.
   this.hand.scale.setScalar(1);camera.updateMatrixWorld(true);
   const blade=bladePose(p,walkHeight(w,px,pz)+(p.jumpHeight??0),t,swing.aim,swing.length,swingQ),parent=swungTool.parent;
   const guard=new T.Vector3(blade.x,blade.z,blade.y),tip=new T.Vector3(blade.tipX,blade.tipZ,blade.tipY);
   const axis=tip.clone().sub(guard),direction=axis.clone().normalize(),maul=heldType(swing.tool)==="maul";bladeScale=maul?1:axis.length()/swing.length;swungTool.scale.y=bladeScale;
   const origin=maul?tip.clone().addScaledVector(direction,-.49):guard.clone().addScaledVector(direction,-.15*bladeScale);
   const wind=Math.max(0,Math.min(1,swingQ/.17,(1-swingQ)/.19)),blend=wind*wind*(3-2*wind);
   const normal=camera.position.clone().sub(origin).normalize();normal.addScaledVector(direction,-normal.dot(direction));
   if(normal.lengthSq()<.01){normal.set(0,1,0);normal.addScaledVector(direction,-normal.dot(direction));}
   normal.normalize();
   const right=direction.clone().cross(normal).normalize();
   const bladeRotation=parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,direction,normal)));
   // The first-person hand is a viewmodel. Raise it into frame without
   // changing the actual blade trajectory or the monster contact point.
   const phase=Math.max(0,Math.min(1,(swingQ-CONTACT_START)/(CONTACT_END-CONTACT_START)));
   if(mode==="first"){
    swungTool.position.lerp(new T.Vector3(.42-phase*.59,-.30+.10*Math.sin(swingQ*Math.PI),-.83),blend);
    // Angle the separate first-person model across the screen so the actual
    // blade does not disappear end-on as it passes the reticle.
    const y=new T.Vector3(.84-2.45*phase,.82-2.2*phase,-.54).normalize(),z=new T.Vector3(0,0,1);
    z.addScaledVector(y,-y.dot(z)).normalize();
    const x=y.clone().cross(z);
    swungTool.quaternion.slerp(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)),blend);
   }else{
    swungTool.position.lerp(parent.worldToLocal(origin),blend);
    swungTool.quaternion.slerp(bladeRotation,blend);
   }
  }
  this.drawMeleeTrail(w,p,swing,swingQ);
  this.drawMeleeImpacts(w,p,combatTime);
  if(mode==="first"){
   // Retract the actual hand geometry toward the eye when it would enter a
   // wall, floor or ceiling. Test each mesh's local bounding-box corners.
   this.hand.scale.setScalar(1);camera.updateMatrixWorld(true);this.hand.updateMatrixWorld(true);
   let fraction=1;const eye=pose.position;
   for(const group of [this.toolModel,this.leftHand]){
    if(!group?.visible)continue;
    group.traverse(mesh=>{if(!mesh.isMesh)return;mesh.castShadow=false;mesh.receiveShadow=false;
     const original=mesh.userData.originalHandMaterial??mesh.material;mesh.userData.originalHandMaterial=original;
     const soften=material=>{if(!material?.isMeshStandardMaterial)return material;if(!this.handMaterials.has(material)){const mat=material.clone();mat.metalness=Math.min(.25,mat.metalness);mat.emissive.copy(mat.color);mat.emissiveIntensity=.14;this.handMaterials.set(material,mat);}return this.handMaterials.get(material);};
     mesh.material=Array.isArray(original)?original.map(soften):soften(original);
    });
    const box=new T.Box3().setFromObject(group);if(box.isEmpty())continue;
    for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])fraction=Math.min(fraction,viewClearFraction(eye,[x,y,z],blocked,.035));
   }
   // Scale toward the eye with a little lowering at obstacles. Suppress
   // the held model entirely when even its retracted pose cannot fit.
   this.hand.scale.setScalar(Math.max(.055,Math.min(1,fraction*.97)));
   this.hand.visible=fraction>.055;this.hand.updateMatrixWorld(true);
  }else{
   this.hand.scale.setScalar(1);
   const tool=this.toolModel;if(mode==="third"&&tool?.visible&&local?.visible){
    tool.scale.set(1,bladeScale,1);tool.updateWorldMatrix(true,true);const origin=new T.Vector3();tool.getWorldPosition(origin);const box=new T.Box3().setFromObject(tool);
    let fit=1;if(!box.isEmpty())for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])fit=Math.min(fit,viewClearFraction([origin.x,origin.y,origin.z],[x,y,z],blocked,.018));
    tool.visible=fit>.07;tool.scale.setScalar(Math.max(.07,fit*.98));tool.scale.y*=bladeScale;
   }
  }
  if(p.parkMidwayView)this.hand.visible=false;
  this.scene.fog.near=flying?Math.max(24,(p.jumpHeight??0)+12):this.mobile?7:mode==="top"?22:14;this.scene.fog.far=flying?Math.max(48,(p.jumpHeight??0)+55):this.mobile?13:mode==="top"?42:25;if(w.id==="outside"&&!flying&&mode!=="top"){const budget=outdoorRenderBudget(this.mobile);this.scene.fog.near=budget.fogNear;this.scene.fog.far=budget.fogFar;}else if(w.themePark&&!flying&&mode!=="top"){this.scene.fog.near=48;this.scene.fog.far=96;}if(w.essenceTrialHub){this.scene.fog.near=this.mobile?26:39;this.scene.fog.far=this.mobile?62:91;}else if(w.essenceTrial){this.scene.fog.near=24;this.scene.fog.far=43;}if(w.airSanctuary){this.scene.fog.near=12;this.scene.fog.far=30;}if(w.arcaneTrial?.type==="cosmic"){this.scene.fog.near=this.mobile?28:45;this.scene.fog.far=this.mobile?66:100;}if(w.arcade||w.arcadeBar){this.scene.fog.near=38;this.scene.fog.far=65;}
  if(relief){this.scene.fog.near=relief.fogNear;this.scene.fog.far=relief.fogFar;}
  const outdoor=w.id==="outside"||w.secretSkilling||w.themePark||w.id==="expedition"||w.balconyView,hour=((weather?.minutes??720)%1440)/60,day=outdoor?clamp(Math.sin((hour-6)*Math.PI/12)*1.2+.12,0,1):.65;
  const sky=outdoor?new T.Color(0x26364f).lerp(new T.Color(0xb4d5e6),day):new T.Color(w.id==="rat-cellar"?0x29231e:w.arcaneTrial?.type==="cosmic"?0x171a35:w.essenceTrialHub?0x78859d:w.essenceTrial?([0x402a31,0x4a6e84,0x392941][w.essenceTrialIndex]??0x32294a):w.airSanctuary?0x94afb9:w.batCave?0x292432:w.customMineFloor?0x211e1a:w.dungeon?0x252b37:0x827b6e);this.scene.background.copy(sky);this.scene.fog.color.copy(sky);this.surface.skyTint.value.copy(sky);this.ambient.intensity=outdoor?.65+day*1.15:w.airSanctuary?1.33:w.batCave?1.46:w.customMineFloor?1.35:1.65;this.sun.intensity=outdoor?.18+day*2.1:w.airSanctuary?1.38:w.batCave?.64:w.customMineFloor?.70:1.05;if(w.deepMineFloor){const depth=(w.deepMineFloor-1)/99;this.ambient.intensity=1.30-.63*depth;this.sun.intensity=.65-.36*depth;this.scene.fog.near=mode==="top"?12:5-2*depth;this.scene.fog.far=mode==="top"?28:19-8*depth;this.scene.background.set(0x151413).lerp(new T.Color(0x100b1d),depth);this.scene.fog.color.copy(this.scene.background);}this.ambient.color.set(w.deepMineFloor?0xb1bdcf:0xe9f7ff);this.ambient.groundColor.set(w.deepMineFloor?0x4e3e37:w.essenceTrialHub?0x7a83ab:0x72745e);this.sun.color.set(w.deepMineFloor?0xc6c1b9:outdoor&&day<.55?0xffc58a:0xfff1dc);const shadows=!flying&&quality!=="low"&&(quality!=="auto"||scale>=.8)&&(outdoor||w.id==="house"||w.id.startsWith("estate-"));if(this.renderer.shadowMap.enabled!==shadows)this.renderer.shadowMap.enabled=shadows;if(this.sun.castShadow!==shadows){this.sun.castShadow=shadows;this.renderer.shadowMap.needsUpdate=true;}if(shadows&&(shouldRefreshSunShadow(this.shadowRefresh??={},time,px,py,pz,day,this.renderer.shadowMap.needsUpdate))){this.sun.target.position.set(px,py,pz);this.sun.position.set(px-9,py+9+day*9,pz+7);this.renderer.shadowMap.needsUpdate=true;}this.surface.clock.value=time;this.surface.player.value.set(px,py+.65,pz);this.surface.wind.value=outdoor?clamp((weather?.wind??8)/24,.12,1.7):0;
  const furnace=w.id==="forge"?(w.furniture??[]).find(f=>f.type==="furnace"):null;this.furnaceLight.visible=!!furnace;if(furnace){const x=furnace.x+(furnace.width??1)/2,z=furnace.y+(furnace.height??1)*.77;this.furnaceLight.position.set(x,this.height(w,x,z)+.62,z);this.furnaceLight.intensity=5.5+.65*Math.sin(time*9)+.35*Math.sin(time*17);}
  const wet=outdoor&&/rain|storm|snow/i.test(weather?.condition??"");this.rain.visible=wet;if(wet){for(let i=0;i<300;i++){const j=i*3;this.weatherPositions[j]=px+((i*17.31)%18)-9;this.weatherPositions[j+1]=py+((i*.73-time*5)%8+8)%8;this.weatherPositions[j+2]=pz+((i*31.43)%18)-9;}this.rain.geometry.attributes.position.needsUpdate=true;}
  this.campfires.update(w,px,pz,time,(x,z)=>this.height(w,x,z),quality);
  const lanterns=(w.objects??[]).filter(o=>(o.type==="mine-lantern"||o.type==="cellar-sconce")&&!o.collected).map(o=>({o,d:Math.hypot(px-o.x-.5,pz-o.y-.5)})).filter(a=>a.d<15).sort((a,b)=>a.d-b.d);for(let i=0;i<this.mineLights.length;i++){const light=this.mineLights[i],o=lanterns[i]?.o;light.visible=!!o;if(!o)continue;light.intensity=(w.deepMineFloor?9:6.0)+.25*Math.sin(time*5+i*3);light.color.set(w.deepMineFloor>=75?0xb998ff:0xffb957);light.distance=w.deepMineFloor?8:5.5;if(o){const {x,z,h}=o.type==="cellar-sconce"?cellarSconcePose(w,o):{x:o.x+.5,z:o.y+.5,h:1.25};light.position.set(x,this.height(w,x,z)+h,z);}}
  for(const cabinet of this.moonlightCabinets??[])updateMoonlightCabinet(this,cabinet,arcade);
  this.updateAttractScreens(arcade,time);this.updateBallMachines(arcade);this.updateLightMachines(arcade,time);this.updateArcadeSurface(arcade,w,camera);this.updateHallVisuals(w,time);this.updatePusherVisuals(w,arcade);
  this.updateStationPlatformGates(w);
  this.updateLiveTrains(w,p);

  if(w.id==="outside"||this.railEntrySurface)this.renderRailEntry(w,p,camera);
  if(!arcade)this.renderDoorPortal(w,p,time,mode,r,camera,weather);
  updateDistantSkyline(this,w,p,mode,sky,day);
  if(w.essenceTrialIndex>=0){
   const palette=[[0xff994e,0xffb169,0xdd7250,0xffbb82],[0x8dc7ff,0xb6f4eb,0xb9b8fc,0xe1faf4],[0xf4a86f,0xebba91,0xc39eed,0xefab68]][w.essenceTrialIndex];
   const points=[[5.5,6.5],[17.5,7.5],[8.0,15],[17.9,17.3]];
   for(const [i,light] of this.mineLights.entries()){
    const [x,z]=points[i];light.position.set(x,2.80,z);light.color.set(palette[i]);
    light.visible=true;light.distance=11.9;light.intensity=14+(w.essenceTrialIndex===0?Math.sin(time*5+i*2.3)*1.7:0);
   }
  }
  if(w.essenceTrialHub){
   if(!this.trialSky){this.trialSky=trialSky(T);this.scene.add(this.trialSky);}
   this.trialSky.visible=true;this.trialSky.position.copy(camera.position);this.trialSky.material.uniforms.phase.value=time;
  }else if(this.trialSky)this.trialSky.visible=false;
  this.updateTerminalScreens(w.terminalOneClock);
  this.updateCoachDisplay(w);
  this.updateCoachSideDoors(w);
  this.hintCamera=camera;this.hintWorld=w;
  const detachRail=this.renderRailScenery(w,p,time,weather,camera);
  try{this.renderer.render(this.scene,camera);}finally{detachRail?.();}
  const canProject=!tv&&mode!=="top"&&!arcade&&!cinematic&&!p.devEditing&&!p.devFlying&&!document.hidden;
  const ground=(x,z)=>this.height(w,x,z);
  // Snapshot ordinary gameplay framing before opening the close-up TV controls.
  if(!this.televisionView)this.captureTVProjection=canProject?set=>ambientTVProjection(w,[set],camera,this.worldTVPoint??=new T.Vector3(),width,height,ground,blocked):null;
  if(!canProject||!p.tvSettings){
   if(this.worldTV?.el)this.worldTV.clear();
  }else{
   const cache=this.worldTVCandidates;
   if(!cache||cache.w!==w||cache.owned!==w.estateObjects||cache.fixed!==w.furniture||cache.rev!==p.tvDisplayRevision||cache.settings!==p.tvSettings)
    this.worldTVCandidates={w,owned:w.estateObjects,fixed:w.furniture,rev:p.tvDisplayRevision,settings:p.tvSettings,sets:worldTVSets(w,p.tvSettings)};
   const sets=this.worldTVCandidates.sets;
   const available=sets.length&&!document.querySelector("dialog[open]");
   const projected=available?ambientTVProjection(w,sets,camera,this.worldTVPoint??=new T.Vector3(),width,height,ground,blocked):null;
   const nearby=available&&!projected?nearbyPoweredTV(sets,{x:px,y:py+.65,z:pz},ground,blocked):null;
   if(projected||nearby)(this.worldTV??=new WorldTVScreen(this.canvas.parentElement)).draw(w,p.tvSettings,projected,nearby);
   else if(this.worldTV?.el)this.worldTV.clear();
  }
 }
}
