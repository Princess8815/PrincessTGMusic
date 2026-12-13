import {travelDoorFrame,reciprocalDoor,doorLink,doorLocal,isTravelDoor} from "./house.js";
import {drawFungus} from "./deep-mine-fungi.js";
import {plantModel} from "./plant-visuals.js";
import {climbPose,swimPose} from "./character-rig-3d.js";
import {roomCode,roomWall,roomWet,drawRoomWall,roomWaterGeometry,drawPoolLadder,drawRoomStairs,drawRoomDoor} from "./room-terrain.js";
import {drawArenaTile} from "./deep-mine-arenas.js";
import {deepWaterfallGeometry} from "./deep-mine-layout.js";
import {drawDeepCaveTile,drawDeepGate,deepGateProgress,drawDeepDescent,deepCaveColor,deepStairCut} from "./deep-mine-scenery.js";
import {buildDeepCreature,animateDeepCreature,deepModel} from "./deep-mine-models.js";
import {BLAST_HALF_WIDTH,WAVE_HALF_WIDTH} from "./bat-sonic.js";
import {buildKnight,animateKnight} from "./knight-rig.js";
import {cutExcavations,excavationMesh,drawExcavation,drawMountainMine,caveShellMesh,caveRoofHeight,drawCaveExit} from "./custom-mine-render.js";
import {pitAt,mineCut,mineCutAt,moduleOpen} from "./custom-mines.js";
import {drawLandscape,landscapeAt} from "./landscape-assets.js";
import {isMineShaft,shaftAt,cutShaftTriangles,drawMineShaft,drawMineShaftExit} from "./mine-shaft.js";
import {drawPlacedMine} from "./world-assets.js";
import {isGroveMineEntrance,drawGroveMineEntrance} from "./grove-mine-entrance.js";
import {groveShopFoundation} from "./grove-shop-site.js";
import {CampfireView} from "./campfire-3d.js";
import {drawAshPile} from "./campfire.js";
import {FISHING_DOCK,onFishingDock,drawFishingDock} from "./fishing-dock.js";
import {SPRING,drawWillowfinSpring} from "./willowfin-headwaters.js";
import {ESCAPE_LADDERS,drawEscapeLadder} from "./escape-ladders.js";
import {buildingFrame,rotatedAdder} from "./asset-rotation.js";
import {isMineRail,isMineProp,drawMineRail,drawMineProp} from "./mine-props.js";
import {rockGeometries,drawNaturalRock} from "./rock-model-3d.js";
import {pathAt,resourceRotation,PATH_PRESETS} from "./world-assets.js";
import {exteriorLayouts,exteriorLayout,drawExteriorFoundation,exteriorDoor} from "./building-access-3d.js";
import {terrainWindow,nearSceneryAnchor,sceneState,terrainState,renderTiles,graphicsScale,observeFrame,CHUNK_SIZE} from "./render-budget.js";
import {createWaterField,waterMeshData,WATER_SUBDIVISIONS} from "./water-system-3d.js";
import {slimeJiggle} from "./mountain-terrain.js";
import {leftHandModel,syncLeftHand} from "./first-person-hands-3d.js";
import {heldGeometry,heldModel,heldType,supplyLabelNeeded} from "./held-items-3d.js";
import {constructionMaterials,constructionSitePose,constructionReadout,constructionReadoutLines,paintConstructionReadout,unfinishedSites} from "./construction-materials-3d.js";
import {buildingSign,merchantSign,facadeSignPose,paintSign,paintWorldSign} from "./shop-signs-3d.js";
import {furnitureModel} from "./furniture-3d.js";
import {buildingStyle,architectureDetails,interiorStyle,roomTile,roomDetails} from "./building-style-3d.js";
import {interiorShell,interiorWall,enclosedBuilding,interiorBase,CEILING_HEIGHT,boundaryDoor,linkedRoomTransform,safeCameraPosition,viewClearFraction} from "./interior-shell-3d.js";
import {townHallDetails} from "./town-hall-3d.js";
import {bridgeTileModel} from "./bridge-3d.js";
import {reservoirDamTile} from "./moonmere-reservoir.js";
import {shadowTexture,createContactShadow,positionContactShadow} from "./contact-shadows-3d.js";
import {buildRig,applyGait,gaitPose,updateGait,smoothFacing} from "./character-rig-3d.js";
import {entranceKind,caveModel,isSlimeBurrow,slimeBurrowDiscovered,slimeHoleColor} from "./dungeon-approach.js";
import {smoothHeight,blendWeights,landscapeNoise,terrainData,createSurfaceGeometry,surfaceMaterials,grassGeometry,visualElevation,reliefShade,groundHeight,baseGroundHeight,walkHeight,slopeAt} from "./landscape-3d.js";
import {treeModel,sceneryModel,visualNoise,equippedVisuals,armorModel} from "./world-art-3d.js";
import {WorldRenderer} from "./renderer.js";
import {farmTargets,cropDefs} from "./farming.js";
import {FURNITURE,PLANS,stage} from "./construction.js";
import {slamPose,SLAM_RADIUS} from "./boss-slam.js";
import {TERRAIN} from "./world.js";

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
export class WorldView extends WorldRenderer{
 constructor(canvas){
  super(canvas);this.yaw=0;this.pitch=0;this.mode=DEFAULT_CAMERA_MODE;this.generation=0;this.mobileDevice=matchMedia("(pointer: coarse)").matches||((navigator.maxTouchPoints??0)>0&&!matchMedia("(any-pointer: fine)").matches);
  try{const saved=localStorage.getItem(MODE_KEY);this.mode=normalizeCameraMode(saved);if(saved!==this.mode)localStorage.setItem(MODE_KEY,this.mode);}catch{}
  this.setting=document.getElementById("rpg-camera-mode");this.status=document.getElementById("rpg-camera-status");
  this.cameraButtons=[...document.querySelectorAll("[data-rpg-camera]")];this.hudStatus=document.getElementById("rpg-camera-hud-status");this.crosshair=document.getElementById("rpg-camera-crosshair");
  this.qualitySetting=document.getElementById("rpg-graphics-quality");this.perfLabel=document.getElementById("rpg-performance");this.quality="auto";try{const q=localStorage.getItem("rpg-graphics-quality");if(["auto","low","balanced","high"].includes(q))this.quality=q;}catch{}this.qualitySetting.value=this.quality;this.qualitySetting.onchange=()=>{this.quality=this.qualitySetting.value;try{localStorage.setItem("rpg-graphics-quality",this.quality);}catch{}};this.setting.value=this.mode;this.setting.onchange=()=>this.setMode(this.setting.value);for(const b of this.cameraButtons)b.onclick=()=>this.setMode(b.dataset.rpgCamera);document.getElementById("rpg-camera-retry").onclick=()=>this.setMode(normalizeCameraMode(this.mode));this.syncCameraUI();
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

 setMode(mode){if(!CAMERA_MODES.includes(mode))return;if(mode!==this.mode){if(["third","first"].includes(mode)&&!["third","first"].includes(this.mode)&&this.lastPlayerFacing)this.yaw=({up:0,right:Math.PI/2,down:Math.PI,left:-Math.PI/2})[this.lastPlayerFacing]??this.yaw;this.mode=mode;this.pitch=0;}try{localStorage.setItem(MODE_KEY,mode);}catch{}if(mode==="classic"){this.view?.hide();this.setStatus("Original 2D graphics");}else if(this.view){this.setStatus(CAMERA_NAMES[mode]+" · 3D ready");}else void this.load();this.syncCameraUI();}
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
 draw(world,player,time,weather=null,combatTime=0){
  this.lastPlayerFacing=player.facing;if(this.mobileDevice&&!this.loadAttempted){this.loadAttempted=true;setTimeout(()=>void this.load(),0);}if(this.mode==="classic"||!this.view){this.view?.hide();this.crosshair.hidden=true;return super.draw(world,player,time,weather,combatTime);}
  try{this.resize();this.view.worldSource=this.worldSource;this.view.draw(world,player,time,weather,combatTime,this.mode,this.yaw,this.pitch,this.width,this.height,this.dpr,this.mobileDevice&&this.quality==="auto"?"low":this.quality);if(this.view.performanceText&&this.perfLabel.textContent!==this.view.performanceText)this.perfLabel.textContent=this.view.performanceText;this.crosshair.hidden=this.mode!=="first"&&!this.canvas.closest(".rpg-mouselook");
   const c=this.ctx;c.setTransform(this.dpr,0,0,this.dpr,0,0);c.clearRect(0,0,this.width,this.height);if(!player.devEditing)this.drawCriticalVitals(c,this.width,this.height,player.stats,time,world.dungeon);
  }catch(e){console.warn("3D render failed",e);this.fail(e?.message??"3D rendering failed");super.draw(world,player,time,weather,combatTime);}
 }
}
export class ThreeWorld{
 constructor(T,canvas,onLost,mobile=false){
  this.mobile=mobile;this.T=T;this.canvas=canvas;this.renderer=new T.WebGLRenderer({antialias:!mobile,alpha:false,powerPreference:mobile?"low-power":"high-performance"});this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15;this.renderer.shadowMap.enabled=!mobile;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.needsUpdate=true;this.frameStats={scale:1};this.terrainChunks=new Map();this.sceneCaches=new Map();this.cacheFields=["staticRoot","terrainRoot","doorRoot","signRoot","doorPanels","deepGatePanel","deepExitGatePanel","signMaterials","terrainChunks","terrainWindowKey","terrainPending","horizonGroup","terrainWorld","terrainStamp","terrainTiles","lastPathRevision","lastWorld","lastMode","lastTile","lastBuild","lastStateCheck","lastFlying","sceneryStamp","cachedTerrainStamp"];
  this.dom=this.renderer.domElement;this.dom.className="rpg-world-3d";this.dom.hidden=true;this.dom.setAttribute("aria-hidden","true");canvas.before(this.dom);
  this.dom.addEventListener("webglcontextlost",e=>{e.preventDefault();onLost();});
  this.scene=new T.Scene();this.scene.background=new T.Color(0xaac9db);this.scene.fog=new T.Fog(0xaac9db,11,25);
  this.perspective=new T.PerspectiveCamera(65,1,.025,160);this.orthographic=new T.OrthographicCamera(-10,10,10,-10,.05,100);
  this.ambient=new T.HemisphereLight(0xe9f7ff,0x72745e,2.1);this.sun=new T.DirectionalLight(0xffefce,2);this.sun.position.set(-8,13,5);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);Object.assign(this.sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.5,far:48});this.sun.shadow.camera.updateProjectionMatrix();this.sun.shadow.bias=-.0004;this.sun.shadow.normalBias=.012;this.sun.shadow.radius=2;this.scene.add(this.ambient,this.sun,this.sun.target);this.furnaceLight=new T.PointLight(0xff7629,0,5,2);this.scene.add(this.furnaceLight);this.furnaceLight.visible=false;this.mineLights=Array.from({length:4},()=>{const light=new T.PointLight(0xffb957,0,5.5,2);this.scene.add(light);return light;});this.campfires=new CampfireView(T,this.scene);
  this.doorRoot=new T.Group();this.scene.add(this.doorRoot);this.doorPanels=[];this.staticRoot=new T.Group();this.farmMarkerRoot=new T.Group();this.scene.add(this.farmMarkerRoot);this.terrainRoot=new T.Group();this.dynamicRoot=new T.Group();this.shadowRoot=new T.Group();this.scene.add(this.staticRoot,this.terrainRoot,this.shadowRoot,this.dynamicRoot);this.contactShadowTexture=shadowTexture(T);this.previewRoot=new T.Group();this.scene.add(this.previewRoot);this.previewMaterials=new Map();this.signRoot=new T.Group();this.scene.add(this.signRoot);this.signGeometry=new T.PlaneGeometry(1,1);this.signMaterials=new Map();
  this.geo={box:new T.BoxGeometry(1,1,1),ball:new T.SphereGeometry(.5,20,14),...rockGeometries(T),leaf:new T.IcosahedronGeometry(.5,1),grass:grassGeometry(T),cone:new T.ConeGeometry(.5,1,12),cylinder:new T.CylinderGeometry(.5,.5,1,12),branch:new T.CylinderGeometry(.26,.5,1,10),shade:new T.CylinderGeometry(.30,.5,1,20),roof:new T.CylinderGeometry(0,Math.SQRT1_2,1,4,1,false,Math.PI/4),ring:new T.RingGeometry(.43,.5,28),circle:new T.CircleGeometry(.5,28)};
  const shield=new T.Shape();shield.moveTo(-.5,.43);shield.quadraticCurveTo(0,.55,.5,.43);shield.lineTo(.45,-.02);shield.quadraticCurveTo(.32,-.31,0,-.5);shield.quadraticCurveTo(-.32,-.31,-.45,-.02);shield.closePath();this.geo.shield=new T.ExtrudeGeometry(shield,{depth:1,bevelEnabled:false,curveSegments:8});this.geo.shield.translate(0,0,-.5);
  const wing=new T.Shape();wing.moveTo(-.5,.04);wing.quadraticCurveTo(-.20,.48,.5,.26);wing.lineTo(.42,-.40);wing.quadraticCurveTo(.22,-.14,.10,-.42);wing.quadraticCurveTo(-.02,-.12,-.18,-.38);wing.quadraticCurveTo(-.30,-.09,-.5,.04);wing.closePath();this.geo["deep-wing"]=new T.ExtrudeGeometry(wing,{depth:.035,bevelEnabled:false,curveSegments:6});this.geo["deep-wing"].rotateX(-Math.PI/2);
  this.geo.bush=new T.SphereGeometry(.5,16,12);Object.assign(this.geo,heldGeometry(T));this.materials=new Map();this.handMaterials=new Map();this.supplyLabelMaterials=new Map();this.labels=new Map();this.entities=new Map();this.tmp=new T.Object3D();this.tint=new T.Color();this.surface=surfaceMaterials(T);this.batchMaterial=new T.MeshStandardMaterial({color:0xffffff,roughness:.84,map:this.surface.detail});this.floorMarkMaterial=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide});this.fireMaterial=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});this.batches=new Map();
  this.initPortalView();
  this.hand=new T.Group();this.perspective.add(this.hand);this.scene.add(this.perspective);this.hand.visible=false;this.weatherPositions=new Float32Array(300*3);const bg=new T.BufferGeometry();bg.setAttribute("position",new T.BufferAttribute(this.weatherPositions,3));this.rain=new T.Points(bg,new T.PointsMaterial({color:0xcdeeff,size:.035,transparent:true,opacity:.8}));this.rain.frustumCulled=false;this.rain.visible=false;this.scene.add(this.rain);
 }
 hide(){this.shown=false;this.dom.hidden=true;this.canvas.classList.remove("rpg-world-overlay");}
 show(){if(this.shown)return;this.shown=true;this.dom.hidden=false;this.canvas.classList.add("rpg-world-overlay");}
 dispose(){this.disposePortalView();this.campfires.dispose();this.hide();this.dom.remove();this.clearStatic();this.clearTerrain();this.clearFarmMarkers();for(const e of this.entities.values()){this.removeEntity(e);e.marker?.material.dispose();}for(const g of Object.values(this.geo))g.dispose();for(const m of this.materials.values())m.dispose();for(const m of this.handMaterials.values())m.dispose();for(const m of this.supplyLabelMaterials.values()){m.map.dispose();m.dispose();}this.batchMaterial.dispose();this.floorMarkMaterial.dispose();this.fireMaterial.dispose();this.contactShadowTexture.dispose();this.signRoot.clear();this.signGeometry.dispose();for(const m of this.signMaterials.values()){m.map.dispose();m.dispose();}this.signMaterials.clear();for(const m of this.previewMaterials.values())m.dispose();for(const key of ["ground","water","caveWater","cascade","foliage","detail"])this.surface[key].dispose();this.sun.shadow.map?.dispose();this.rain.geometry.dispose();this.rain.material.dispose();this.renderer.dispose();}
 material(c,finish="skin"){const key=c+":"+finish;if(!this.materials.has(key))this.materials.set(key,new this.T.MeshStandardMaterial({color:c,emissive:finish==="emissive"?c:0x000000,emissiveIntensity:finish==="emissive"?1.7:0,roughness:finish==="metal"?.34:finish==="gloss"?.18:finish==="leather"?.86:finish==="cloth"?.96:.66,metalness:finish==="metal"?.52:0}));return this.materials.get(key);}
 piece(group,type,c,x,y,z,w,h,d,ry=0,rz=0,finish="skin"){const m=new this.T.Mesh(this.geo[type],this.material(c,finish));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(0,ry,rz);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;}
 add(type,c,x,y,z,w,h,d,ry=0,rz=0,rx=0,assetYaw=0){if(![x,y,z,w,h,d].every(Number.isFinite))return;const key=type;let rows=this.batches.get(key);if(!rows)this.batches.set(key,rows=[]);rows.push([c,x,y,z,w,h,d,ry,rz,rx,assetYaw]);}
 clearStatic(){for(const m of [...this.staticRoot.children]){this.staticRoot.remove(m);m.dispose?.();}}
 disposeTerrainGroup(group){group.traverse(m=>{if(m.userData.ownedGeometry)m.geometry.dispose();});group.removeFromParent();}
 clearTerrain(){for(const group of [...this.terrainRoot.children])this.disposeTerrainGroup(group);this.terrainChunks.clear();this.terrainWindowKey=null;this.terrainPending=[];this.horizonGroup=null;}
 clearFarmMarkers(){for(const mesh of [...this.farmMarkerRoot.children]){mesh.removeFromParent();mesh.dispose?.();}this.farmMarkerKey=null;}
 updateFarmMarkers(w,p){const targets=farmTargets(w,p),key=targets.map(f=>f.x+","+f.y).join(";");if(this.markerWorld===w&&this.farmMarkerKey===key)return;this.clearFarmMarkers();this.markerWorld=w;this.farmMarkerKey=key;if(!targets.length)return;const mesh=new this.T.InstancedMesh(this.geo.ring,this.floorMarkMaterial,targets.length);for(let i=0;i<targets.length;i++){const f=targets[i],x=f.x+.5,z=f.y+.5;this.tmp.position.set(x,this.height(w,x,z)+.075,z);this.tmp.scale.set(.9,.9,1);this.tmp.rotation.set(-Math.PI/2,0,0);this.tmp.updateMatrix();mesh.setMatrixAt(i,this.tmp.matrix);mesh.setColorAt(i,this.tint.set(0x9bff9e));}mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();this.farmMarkerRoot.add(mesh);}
 flush(){this.clearStatic();for(const [type,rows] of this.batches){const T=this.T,glow=type.startsWith("glow-"),ceiling=type==="ceiling-box",baseType=glow?type.slice(5):ceiling?"box":type,foliage=type==="leaf"||type==="grass"||type==="bush",mark=["ring","circle"].includes(type),m=new T.InstancedMesh(this.geo[baseType],glow?this.fireMaterial:mark?this.floorMarkMaterial:foliage?this.surface.foliage:this.batchMaterial,rows.length);m.castShadow=!ceiling&&!glow&&!mark&&type!=="grass"&&type!=="bush";m.receiveShadow=!glow&&!mark;for(let i=0;i<rows.length;i++){const [c,x,y,z,w,h,d,ry,rz,rx,assetYaw]=rows[i];this.tmp.position.set(x,y,z);this.tmp.scale.set(w,h,d);this.tmp.rotation.set(rx,ry,rz);if(assetYaw)this.tmp.rotateOnWorldAxis(this.assetAxis??=new T.Vector3(0,1,0),assetYaw);this.tmp.updateMatrix();m.setMatrixAt(i,this.tmp.matrix);m.setColorAt(i,this.tint.set(c));}m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();this.staticRoot.add(m);}this.batches.clear();}
 tile(w,x,z){return w.visualTile?.(x,z)??w.tiles?.[z]?.[x];}
 rawHeight(w,x,z){return visualElevation(w.elevationAt?.(x,z)??w.elevation??0,w.id==="outside");}
 height(w,x,z){return groundHeight(w,x,z);}
 terrain(w,px,pz,r,stamp,flying=false){
 const win=terrainWindow(px,pz,r);
 const visualTiles=renderTiles(w);if(this.terrainWorld!==w||this.terrainStamp!==stamp||this.terrainTiles!==visualTiles){this.clearTerrain();this.terrainWorld=w;this.terrainStamp=stamp;this.terrainTiles=visualTiles;}
 const windowKey=win.key+":"+flying,changed=this.terrainWindowKey!==windowKey;
 if(changed){this.terrainWindowKey=windowKey;this.terrainPending=win.chunks.filter(c=>!this.terrainChunks.has(c.key)).sort((a,b)=>Math.hypot(a.x+4-px,a.z+4-pz)-Math.hypot(b.x+4-px,b.z+4-pz));}
 const wanted=new Set(win.chunks.map(c=>c.key)),pending=this.terrainPending??[];
 for(const c of win.chunks){const group=this.terrainChunks.get(c.key),rev=w.terrainDirtyChunks?.get(c.key)??0;if(group&&(group.userData.brushRevision??0)!==rev&&!pending.some(p=>p.key===c.key))pending.push(c);}
 pending.sort((a,b)=>Math.hypot(a.x+4-px,a.z+4-pz)-Math.hypot(b.x+4-px,b.z+4-pz));
 // Keep the previous terrain visible while streaming new edge chunks.
 // Build no more than one expensive chunk per flying frame after initial load.
 const count=this.prewarming?Math.min(3,pending.length):this.mobile&&!flying?Math.min(this.terrainChunks.size?2:4,pending.length):this.terrainChunks.size&&(flying||w.terrainRevision)?Math.min(flying?2:3,pending.length):pending.length;
 for(let i=0;i<count&&pending.length;i++){const c=pending.shift();const previous=this.terrainChunks.get(c.key),rev=w.terrainDirtyChunks?.get(c.key)??0;if(previous&&(previous.userData.brushRevision??0)===rev)continue;const root=new this.T.Group();root.userData.brushRevision=rev;this.buildTerrainChunk(w,c.x,c.z,c.x+CHUNK_SIZE-1,c.z+CHUNK_SIZE-1,root);this.terrainRoot.add(root);if(previous)this.disposeTerrainGroup(previous);this.terrainChunks.set(c.key,root);this.updatePathChunk(w,c.x,c.z,root);}
 if(changed||count&& !pending.length){for(const [key,group] of this.terrainChunks){if(wanted.has(key))continue;const [a,b]=key.split(",").map(Number);if(!pending.length||Math.abs(a*CHUNK_SIZE+4-px)>r+16||Math.abs(b*CHUNK_SIZE+4-pz)>r+16){this.disposeTerrainGroup(group);this.terrainChunks.delete(key);}}}
 if(this.lastPathRevision!==(w.pathRevision??0)){for(const c of win.chunks)this.updatePathChunk(w,c.x,c.z,this.terrainChunks.get(c.key));this.lastPathRevision=w.pathRevision??0;}
 if(changed){
  if(this.horizonGroup)this.disposeTerrainGroup(this.horizonGroup);this.horizonGroup=null;
  // Distant water is obscured by the flight view; avoid rebuilding its large
  // horizon mesh on every chunk crossing. Local water remains unchanged.
  if(!this.prewarming&&!this.mobile&&!flying&&w.id==="outside"&&w.waterModel){const {x0,z0,x1,z1}=win,far=waterMeshData(x0-12,z0-12,x1+12,z1+12,w.waterModel,()=>-1,1,{layer:"ordinary",horizon:{x0,z0,x1,z1}});if(far.indices.length){const root=new this.T.Group(),mesh=new this.T.Mesh(createSurfaceGeometry(this.T,far),this.surface.water);mesh.userData.ownedGeometry=true;root.add(mesh);this.terrainRoot.add(root);this.horizonGroup=root;}}
  this.renderer.shadowMap.needsUpdate=true;
 }
 }
 buildTerrainChunk(w,x0,z0,x1,z1,root){const T=this.T,burrow=w.id==="outside"?w.portals?.find(isSlimeBurrow):null,cache=new Map(),tile=(x,z)=>{const k=x+","+z;if(!cache.has(k))cache.set(k,this.tile(w,x,z));return cache.get(k);},groundColor=(x,z)=>{if(w.deepMineFloor)return deepCaveColor(w.deepMineFloor,x,z,w.deepSeed,w.deepArena,w.deepGateY,w.deepLayout?.theme);let t=w.id==="outside"?(w.streamGroundTile?.(x,z)??tile(x,z)):tile(x,z);if(w.treeByTile?.[t]||w.rockByTile?.[t]||["T","O","S","R"].includes(t))t=w.streamGroundTile?.(x,z)??(w.mine?":":"G");return t==="W"||t==="B"?0x877c5b:colors[t]??(w.dungeon?0x77796c:0x7fa76d);},palette=new Map(),rgb=c=>{if(!palette.has(c)){const q=new T.Color(c);palette.set(c,[q.r,q.g,q.b]);}return palette.get(c);},shade=(x,z)=>{const out=[0,0,0];for(const [a,b,q] of blendWeights(x,z)){const c=rgb(groundColor(a,b));for(let i=0;i<3;i++)out[i]+=c[i]*q;}const hole=slimeHoleColor(burrow,x,z);if(hole){const soil=rgb(hole.color);for(let i=0;i<3;i++)out[i]=out[i]*(1-hole.weight)+soil[i]*hole.weight;}const n=.88+.19*landscapeNoise(x*.5,z*.5)+.07*landscapeNoise(x*2,z*2);const relief=w.id==="outside"?.65+.35*reliefShade(h,x,z):1;const grade=w.id==="outside"?slopeAt(h,x,z).grade:0,cliff=w.reservoir?.cliffWeight(x,z)??0,rockMix=Math.max(Math.min(.92,cliff*(.38+grade*.8)),Math.max(0,Math.min(.90,(grade-.55)/1.25))),rock=rgb(cliff>.1?0x797c74:0x858579),strata=.92+.09*Math.sin(h(x,z)*4.4+landscapeNoise(x*.9,z*.9)*2)+cliff*.055*Math.sin(h(x,z)*11+landscapeNoise(x*1.8,z*1.8)*3);return out.map((c,i)=>(c*(1-rockMix)+rock[i]*rockMix)*n*relief*(1+(strata-1)*rockMix));};if(!w.waterModel)w.waterModel=createWaterField({tile:(x,z)=>w.roomTerrain&&roomWet(roomCode(w,x,z))?".":this.tile(w,x,z),centerHeight:(x,z)=>visualElevation(w.elevationAt?.(x,z)??w.elevation??0,w.id==="outside"),outdoor:w.id==="outside"});
 const heightCache=new Map(),h=(x,z)=>{const key=x+","+z;if(!heightCache.has(key))heightCache.set(key,this.height(w,x,z));return heightCache.get(key);},sub=WATER_SUBDIVISIONS;
 const addSurface=(data,mat,cast=false)=>{if(!data.indices.length)return;const mesh=new T.Mesh(createSurfaceGeometry(T,data),mat);mesh.userData.ownedGeometry=true;mesh.receiveShadow=true;mesh.castShadow=cast;root.add(mesh);};
 const shafts=(w.portals??[]).filter(p=>isMineShaft(p)&&p.x>=x0&&p.x<=x1&&p.y>=z0&&p.y<=z1);const pits=[...(w.customMines?.values()??[])].map(mineCut).filter(m=>m&&m.x<=x1+1&&m.y<=z1+1&&m.x+m.w>=x0&&m.y+m.h>=z0);addSurface(cutExcavations(cutShaftTriangles(terrainData(x0,z0,x1,z1,(x,z)=>w.deepVoid?.has(x+","+z)||deepStairCut(w,x,z)?null:tile(x,z),h,shade,sub),shafts),pits),this.surface.ground,true);for(const m of pits)addSurface(excavationMesh(m,h,x0,z0,x1,z1),this.surface.ground,true);
 if(w.customMineFloor||w.deepMineFloor){const cave=caveShellMesh(w,w.deepMineFloor?()=>0:h,x0,z0,x1,z1);addSurface(cave.walls,this.surface.ground,true);if(cave.ceiling.indices.length){addSurface(cave.ceiling,this.surface.ground);root.children[root.children.length-1].userData.caveCeiling=true;}}
 if(w.deepLayout?.river?.fall)addSurface(deepWaterfallGeometry(w.deepLayout.river.fall,w.waterModel,x0,z0,x1,z1),this.surface.cascade);
 if(w.roomTerrain){const data=roomWaterGeometry(w,x0,z0,x1,z1);addSurface(data.water,this.surface.water);addSurface(data.falls,this.surface.cascade);}
 const ordinary=waterMeshData(x0,z0,x1,z1,w.waterModel,h,sub,{layer:"ordinary"});addSurface(ordinary,w.deepMineFloor?this.surface.caveWater:this.surface.water);if(ordinary.falls.length)addSurface({...ordinary,indices:ordinary.falls},this.surface.cascade);
 const data=waterMeshData(x0,z0,x1,z1,w.waterModel,h,sub,{layer:"channel"});if(data.indices.length||data.falls.length){const geo=createSurfaceGeometry(T,{...data,indices:[...data.indices,...data.falls]});geo.addGroup(0,data.indices.length,0);geo.addGroup(data.indices.length,data.falls.length,1);const mesh=new T.Mesh(geo,[this.surface.water,this.surface.cascade]);mesh.userData.ownedGeometry=true;mesh.receiveShadow=true;root.add(mesh);}
 
 }

 updatePathChunk(w,x0,z0,root){
 if(!root)return;
 const records=[];
 for(let z=z0;z<z0+CHUNK_SIZE;z++)for(let x=x0;x<x0+CHUNK_SIZE;x++){const p=pathAt(w,x,z);if(p)records.push([x,z,p.id,p.rotation]);}
 const stamp=JSON.stringify(records);if(root.userData.pathStamp===stamp)return;root.userData.pathStamp=stamp;
 const old=root.userData.pathMesh;if(old){old.removeFromParent();old.geometry.dispose();root.userData.pathMesh=null;}
 // Separate, non-colliding ground decals. Every vertex follows the same
 // terrain triangles as movement; no flat floating path blocks.
 const paths={positions:[],colors:[],uv:[],indices:[]};
 for(let z=z0;z<z0+CHUNK_SIZE;z++)for(let x=x0;x<x0+CHUNK_SIZE;x++){
  const path=pathAt(w,x,z);if(!path||mineCutAt(w,x+.5,z+.5)||w.waterModel?.sample(x+.5,z+.5)?.edge>=0)continue;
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
 furniture(name,x,y,z,w,d,rotation=0){return furnitureModel((type,c,...args)=>this.add(name==="furnace"&&[0xff6a21,0xffa13a,0xffe69a,0xc54821].includes(c)?"glow-"+type:type,c,...args),name,x,y,z,w,d,rotation);}
 building(x,y,z,w,d,wall=0xe1c5a3,roof=0xa66561,completed=true,floors=1,style=null,add=(...args)=>this.add(...args),portal=null,frame=null){
  const h=completed?1.9+(floors-1)*1.12:.65;
  const openingW=Math.min(.82,w*.48),openingH=Math.min(1.58,h*.88);
  if(portal&&completed){const side=(w*.96-openingW)/2;for(const sign of [-1,1])add("box",wall,x+sign*(openingW/2+side/2),y+h/2,z,side,h,d*.96);add("box",wall,x,y+(openingH+h)/2,z,openingW,h-openingH,d*.96);}else add("box",wall,x,y+h/2,z,w*.96,h,d*.96);
  if(!completed){for(const a of [-1,1])for(const b of [-1,1])add("box",0x96744e,x+a*w*.44,y+.6,z+b*d*.44,.10,1.2,.10);return;}
  const wood=style?.[2]??0x79563f,trim=style?.[3]??0xc5a27b,stone=0x929087,front=z+d*.49,back=z-d*.49,kind=style?.[4];
  add("box",stone,x,y+.12,z,w*.99,.24,d*.99);
  for(const s of [-1,1])for(const q of [-1,1])add("box",wood,x+s*w*.47,y+h*.52,z+q*d*.47,.14,h*.98,.14);
  for(let level=0;level<floors;level++){const yy=y+.25+level*1.12;for(const q of [-1,1])add("box",wood,x,yy,z+q*d*.485,w*.97,.085,.09);for(const q of [-1,1])add("box",wood,x+q*w*.485,yy,z,.09,.085,d*.97);}
  add("box",wood,x,y+h-.03,z,w*1.03,.12,d*1.03);
  const rise=Math.min(1.5,Math.max(.35,d*(kind==="barn"?.43:kind==="industrial"?.15:kind==="mill"?.22:.32))),run=d*.55,slope=Math.atan2(rise,run),len=Math.hypot(rise,run);
  if(kind==="bank"||kind==="showroom"||kind==="academy"){add("box",roof,x,y+h+.08,z,w*1.08,.20,d*1.10);for(const s of [-1,1]){add("box",wood,x,y+h+.22,z+s*d*.49,w*1.06,.23,.13);add("box",wood,x+s*w*.49,y+h+.22,z,.13,.23,d*1.06);}}else{
  for(const s of [-1,1]){add("box",roof,x,y+h+rise/2,z+s*run/2,w*1.08,.12,len,0,0,s*slope);for(let i=0;i<Math.min(12,Math.ceil(w/.5));i++){const xx=x-w*.51+(i+.5)*w*1.02/Math.min(12,Math.ceil(w/.5));add("box",0x8f5249,xx,y+h+rise/2+.075,z+s*run/2,.025,.025,len*.95,0,0,s*slope);}for(let i=1;i<5;i++){const f=i/5;add("box",roof,x,y+h+rise*(1-f)+.055,z+s*run*f,w*1.08,.045,.10,0,0,s*slope);}}
  add("box",roof,x,y+h+rise+.08,z,w*1.12,.16,.18);add("roof",wall,x,y+h+rise*.38,z,w*.93,rise*.76,d*.94);}
  if(w>2&&!["bank","showroom","academy","industrial","smith","barn","coop","stable","mill","seed"].includes(kind)){const cx=x+w*.30;add("box",0x8f8073,cx,y+h+rise*.72,z-d*.20,.33,1.05,.34);add("box",stone,cx,y+h+rise*.72+.55,z-d*.20,.43,.12,.44);}
  const doorW=Math.min(.82,w*.48),doorH=Math.min(1.58,h*.88);
  if(portal){for(const sign of [-1,1])add("box",wood,x+sign*(doorW/2+.035),y+doorH/2,front,.07,doorH+.10,.12);add("box",wood,x,y+doorH+.035,front,doorW+.13,.09,.12);const local=[x-doorW/2,z+d/2+.061],q=frame?frame.toWorld(...local):local;this.addHingedDoor(portal,{x:q[0],y,z:q[1],yaw:-(frame?.r??0)*Math.PI/2,h:doorH,width:doorW,color:0x946741,metal:!!portal.metal});}
  else{add("box",wood,x,y+doorH/2,front,doorW+.13,doorH+.10,.12);add("box",0x946741,x,y+doorH/2,front+.071,doorW,doorH,.045);for(let i=1;i<5;i++)add("box",0x765033,x-doorW/2+doorW*i/5,y+doorH/2,front+.098,.014,doorH,.015);add("ball",0xc9ad6b,x+doorW*.32,y+doorH*.48,front+.12,.07,.07,.07);}
  add("box",stone,x,y+.04,front+.13,doorW+.27,.08,.28);
  const window=(xx,yy,zz,side)=>{add("box",wood,xx,yy,zz,.53,.56,.10,side);add("box",0x91b9c6,xx+Math.sin(side)*.064,yy,zz+Math.cos(side)*.064,.42,.44,.035,side);add("box",trim,xx+Math.sin(side)*.09,yy,zz+Math.cos(side)*.09,.045,.46,.035,side);add("box",trim,xx+Math.sin(side)*.09,yy,zz+Math.cos(side)*.09,.44,.045,.035,side);add("box",wood,xx+Math.sin(side)*.11,yy-.29,zz+Math.cos(side)*.11,.61,.07,.17,side);};
  if(w>1.6)for(let level=0;level<floors;level++)for(const s of [-1,1]){window(x+s*w*.29,y+1+level*1.12,front,0);window(x+s*w*.29,y+1+level*1.12,back,Math.PI);}
  if(d>1.5)for(const s of [-1,1])window(x+s*w*.49,y+1,z,s*Math.PI/2);
 }

 shopSign(label,x,y,z,width,height,freestanding=false,frame=null,worldSign=false){const T=this.T;const cacheKey=(worldSign?"world:":"shop:")+label;let material=this.signMaterials.get(cacheKey);if(!material){const canvas=worldSign?paintWorldSign(document.createElement("canvas"),label):paintSign(document.createElement("canvas"),label),texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy());material=new T.MeshBasicMaterial({map:texture,toneMapped:false});this.signMaterials.set(cacheKey,material);}const add=frame?rotatedAdder((...args)=>this.add(...args),frame):(...args)=>this.add(...args);add("box",0x765337,x,y,z,width+.08,height+.08,.10);const face=new T.Mesh(this.signGeometry,material);const q=frame?frame.toWorld(x,z+.052):[x,z+.052];face.position.set(q[0],y,q[1]);if(frame)face.rotation.y=-frame.r*Math.PI/2;face.scale.set(width,height,1);this.signRoot.add(face);if(worldSign){const back=new T.Mesh(this.signGeometry,material),q=frame?frame.toWorld(x,z-.052):[x,z-.052];back.position.set(q[0],y,q[1]);back.rotation.y=Math.PI-(frame?.r??0)*Math.PI/2;back.scale.set(width,height,1);this.signRoot.add(back);}if(freestanding){for(const s of [-1,1])this.add("box",0x765337,x+s*width*.40,y-.38,z,.075,.76,.075);const back=new T.Mesh(this.signGeometry,material);back.position.set(x,y,z-.052);back.rotation.y=Math.PI;back.scale.set(width,height,1);this.signRoot.add(back);}}
 buildTiles(w,p,now,mode){
  this.doorRoot.clear();this.doorPanels=[];this.deepGatePanel=null;this.deepExitGatePanel=null;
  this.signRoot.clear();
  const flying=p.devFlying===true,[px,pz]=nearSceneryAnchor(p.x/w.tileSize,p.y/w.tileSize,flying?8:4),r=flying?18:this.mobile?12:mode==="top"?21:23,room=interiorStyle(w);
  // A bounded local visual window, never an atlas-sized scene.
  for(let z=pz-r;z<=pz+r;z++)for(let x=px-r;x<=px+r;x++){
   const t=this.tile(w,x,z);if(t===undefined||t===null||shaftAt(w,x,z)||mineCutAt(w,x+.5,z+.5))continue;const xx=x+.5,zz=z+.5,y=this.height(w,xx,zz),tree=w.treeByTile?.[t],rock=w.rockByTile?.[t],under=rock||tree?w.streamGroundTile?.(x,z)??"G":t;
   const hash=((Math.imul(x,73856093)^Math.imul(z,19349663))>>>0)%19;
   if(w.deepMineFloor){if((z===w.deepGateY||z===w.deepArena?.exitGateY)&&Math.abs(x-12)<=1)continue;drawDeepCaveTile((...args)=>this.add(...args),w,x,z,y,t,mode);drawArenaTile((...args)=>this.add(...args),w,x,z,y,t);}
   if(t==="#"&&enclosedBuilding(w)&&!roomWall(roomCode(w,x,z))){interiorWall((...args)=>this.add(...args),w,room,x,z,y,mode);continue;}
   if(room&&!(t==="#"&&roomWall(roomCode(w,x,z)))&&roomTile((...args)=>this.add(...args),room,t,xx,y,zz,hash))continue;
   if(tree||["T","O","S"].includes(t)){this.tree(xx,y,zz,tree?.id??({T:"regular",O:"oak",S:"stick"})[t],resourceRotation(w,x,z));}
    else if(rock||t==="R"){const f=buildingFrame({x,y:z,width:1,height:1,rotation:resourceRotation(w,x,z)}),add=rotatedAdder((...args)=>this.add(...args),f);drawNaturalRock(add,w.id,xx,y,zz,rock?.id??"stone",rock?.color); }
   else if(t==="#"){const authored=roomCode(w,x,z);if(roomWall(authored)&&!w.customMineFloor){drawRoomWall((...args)=>this.add(...args),authored,x,z,y);continue;}if(w.customMineFloor||w.deepMineFloor)continue;if(w.hedgeMaze){this.add("box",0x345b32,xx,y+.65,zz,.96,1.3,.96);for(let i=0;i<4;i++)this.add("leaf",i%2?0x4d8241:0x3b6b38,xx+(i%2-.5)*.44,y+1.24,zz+(Math.floor(i/2)-.5)*.44,.64,.43,.64,hash+i);}else{const home=w.id==="house"||w.id.startsWith("estate-");this.add("box",home?0xc8b89c:0x766e64,xx,y+.70,zz,1,1.4,1);if(home){this.add("box",0x805c40,xx,y+.09,zz,1.015,.16,1.015);this.add("box",0x9a7453,xx,y+1.39,zz,1.02,.07,1.02);}if(w.dungeon||w.mine)for(let i=0;i<3;i++)this.add("rock",i%2?0x8c8273:0x625c54,xx+(i-1)*.24,y+.30+i*.40,zz,.60,.55,.99,hash+i);}}
   else if(t==="^"){if(w.id!=="outside")this.add("rock",0x89908c,xx,y+.83,zz,1.6,1.8,1.6,hash*.3);else if(hash%7===0&&slopeAt((a,b)=>this.height(w,a,b),xx,zz).grade<.55)this.add("rock",0x757b77,xx,y+.06,zz,.46,.25,.47,hash*.3);}
   else if(t==="|"||t==="!"){if(w.reservoir?.isDam(x,z))reservoirDamTile((...args)=>this.add(...args),xx,zz,y);else this.add("box",0x8c8579,xx,y+.38,zz,.97,.76,.55);}
   else if(t==="B"&&!onFishingDock(w,xx,zz)){bridgeTileModel((...args)=>this.add(...args),w,x,z,(a,b)=>baseGroundHeight(w,a,b),(a,b)=>this.height(w,a,b));}
   else if(t==="L"&&!flying&&!pathAt(w,x,z)){for(let i=0;i<4;i++)this.add("grass",0x668d43,xx+(i%2-.5)*.36,y,zz+(Math.floor(i/2)-.5)*.35,1.2,1.4,1.2,hash+i); }
   else if(t==="H"){this.building(xx,y,zz,.98,.98);}
   if(t==="."&&(w.id==="house"||w.id.startsWith("estate-"))){for(let k=0;k<4;k++){const zz2=z+(k+.5)/4;this.add("box",[0xb68b5e,0xc39a6d,0xd0a579][(hash+k)%3],xx,y+.012,zz2,.998,.024,.247);}}const plot=w.farmPlots?.[x+","+z],path=pathAt(w,x,z),decor=landscapeAt(w,x,z);if(path&&isMineRail(path.id))drawMineRail((...args)=>this.add(...args),path,x,z,(a,b)=>this.height(w,a,b));if(decor)drawLandscape((...args)=>this.add(...args),w,decor,(a,b)=>this.height(w,a,b),p,(o,d)=>this.addHingedDoor(o,d));if(!decor&&!flying&&!path&&!plot&&!tree&&!rock&&w.id==="outside"&&["G","L","%"].includes(t)&&!w.areaAt?.(x,z)?.farm&&!(w.farmOrigin&&Math.abs(x-w.farmOrigin.x)<50&&Math.abs(z-w.farmOrigin.y)<50)&&!w.buildings?.some(b=>x>=b.x&&x<b.x+b.width&&z>=b.y&&z<b.y+b.height)&&!w.estateObjects?.some(b=>x>=b.x&&x<b.x+b.w&&z>=b.y&&z<b.y+b.h)&&!w.objects?.some(o=>!o.collected&&Math.floor(o.x)===x&&Math.floor(o.y)===z)&&!w.portals?.some(o=>Math.floor(o.x)===x&&Math.floor(o.y)===z)){const n=visualNoise(x,z,25);if(slopeAt((a,b)=>this.height(w,a,b),xx,zz).grade>.55)continue;if(n<.024)this.scenery("flowers",xx,y,zz,hash);else if(n<.042)this.scenery("bush",xx,y,zz,hash);else if(n<.055)this.scenery("mushrooms",xx,y,zz,hash);else if(n<.068)this.scenery("pebbles",xx,y,zz,hash);}
   if(!decor&&!flying&&!path&&!plot&&!tree&&!rock&&t==="G"&&w.id==="outside"&&visualNoise(x,z,29)<.25&&!w.farmTerrain?.has(x+","+z)&&!w.buildings?.some(b=>x>=b.x&&x<b.x+b.width&&z>=b.y&&z<b.y+b.height)){for(let i=0;i<2;i++){const a=visualNoise(x,z,30+i),b=visualNoise(x,z,32+i);this.add("grass",i?0x7b9256:0x4c693d,x+.15+a*.7,this.height(w,x+.15+a*.7,z+.15+b*.7),z+.15+b*.7,.65,.65,.65,hash+i);}}
   if(plot){this.add("box",plot.watered===w.currentFarmDay?0x634732:0x9c6c45,xx,y+.025,zz,.94,.06,.94);for(let i=0;i<3;i++)this.add("box",0x654631,xx,y+.06,zz-.27+i*.27,.87,.015,.045);if(plot.crop){const def=cropDefs(w)[plot.crop],growth=clamp((plot.growth??0)/(def?.days??3),0,1);plantModel((...args)=>this.add(...args),plot.crop,growth,xx,y+.055,zz,plot.dead);if(growth>=1&&!plot.dead)this.add("glow-ball",0xffdf88,xx+.36,y+.12,zz+.36,.045,.045,.045);}}
  }
  const near=(x,z,d=2)=>Math.abs(x-px)<=r+d&&Math.abs(z-pz)<=r+d;
  if(w.deepMineFloor){const gate=(exit=false)=>drawDeepGate((...args)=>this.add(...args),w,(x,z)=>this.height(w,x,z),draw=>{const group=new this.T.Group();this.doorRoot.add(group);draw((type,c,x,y,z,a,b,d,ry=0,rz=0)=>this.piece(group,type==="glow-ball"?"ball":type,c,x,y,z,a,b,d,ry,rz,type==="glow-ball"?"gloss":"metal"));if(exit)this.deepExitGatePanel=group;else this.deepGatePanel=group;},exit);gate();if(Number.isInteger(w.deepArena?.exitGateY))gate(true);}
  if(room)roomDetails((...args)=>this.add(...args),room,w);
  if(w.id==="townhall"){townHallDetails((...args)=>this.add(...args),w,(x,z)=>this.height(w,x,z));this.shopSign("Willowfin Town Hall",5,2.02,1.10,2.25,.48);}
  interiorShell((...args)=>this.add(...args),w,room,mode,(x,z)=>this.height(w,x,z),p=>p.estatePortal&&!!linkedRoomTransform(w,p,this.worldSource?.()?.interiors?.[p.target]),(o,d)=>this.addHingedDoor(o,d));
  const exterior=w.id==="outside"?exteriorLayouts(w,(a,b)=>this.height(w,a,b)):[];
  for(const b of w.buildings??[]){const f=buildingFrame(b),x=f.cx,z=f.cz;if(!near(x,z,8))continue;const layout=exterior.find(q=>q.building===b),base=layout?.base??this.height(w,x,z),add=rotatedAdder((...args)=>this.add(...args),f);if(layout)drawExteriorFoundation((...args)=>this.add(...args),layout,(a,b)=>this.height(w,a,b));if(b.type==="legacy-cottage"){this.building(x,base,z,.98,.98,undefined,undefined,true,1,null,add,exteriorDoor(w,b),f);continue;}const style=buildingStyle(b),floors=Math.max(1,b.estateExterior?.floors??1);this.building(x,base,z,f.local.width,f.local.height,style[0],style[1],true,floors,style,add,exteriorDoor(w,b),f);architectureDetails(add,b,x,base,z,f.local.width,f.local.height,floors);const label=buildingSign(b);if(label){const s=facadeSignPose(f.local);this.shopSign(label,s.x,base+s.y,s.z,s.width,s.height,false,f);}}
  for(const o of [...(w.estateObjects??[]),...(w.modularConstructionSites??[]),...(w.expansionSites??[])]){const a=o.w??1,b=o.h??1,x=o.x+a/2,z=o.y+b/2,y=this.height(w,x,z);if(!near(x,z,8))continue;
   if(o.building){const complete=stage(o.building)===3;if(complete&&!o.indoor){if(w.id==="outside")drawExteriorFoundation((...args)=>this.add(...args),exteriorLayout(w,{x:o.x,y:o.y,width:a,height:b},(a,b)=>this.height(w,a,b)),(a,b)=>this.height(w,a,b));const style=buildingStyle(o.building);this.building(x,y,z,a,b,style[0],style[1],true,1,style);architectureDetails((...args)=>this.add(...args),o.building,x,y,z,a,b);}else if(!complete){if(!o.indoor){this.add("box",0xb49870,x,y+.025,z,a*.95,.05,b*.95);if(stage(o.building)>=2)this.building(x,y,z,a,b,0xc39b72,0x7e6151,false);}constructionMaterials((...args)=>this.add(...args),o,PLANS[o.building.kind],w,(a,b)=>this.height(w,a,b));}}
   else{const record=o.furniture??o.fixture,def=o.furniture?FURNITURE[record?.kind]:PLANS[record?.kind];if(def)this.furniture(def.name,x,y,z,def.w,def.h,record.rotation??0);}
  }
  for(const f of w.furniture??[]){const a=f.width??1,b=f.height??1,x=f.x+a/2,z=f.y+b/2,y=this.height(w,x,z);if(!near(x,z))continue;this.furniture(f.type,x,y,z,a,b,f.rotation??0);}
  for(const o of w.objects??[]){if(o.collected||o.type==="npc"||o.type==="service"||o.type==="cellar-stairs"&&w.id==="townhall"||!near(o.x,o.y)||o.monsterLoot)continue;const x=o.x+.5,z=o.y+.5,y=this.height(w,x,z);
   if(o.type==="collectible-shop"){
    const s=groveShopFoundation(o,(a,b)=>this.height(w,a,b)),front=s.z+s.depth*.49;
    this.building(s.x,s.base,s.z,s.width,s.depth,0xf0d7a2,0x395b40,true,1,[0xf0d7a2,0x395b40,0x61492d,0xc8a34f]);
    // Continuous stone footing fills small grade differences without earthworks.
    const bottom=Math.min(...s.corners.map(c=>c.y))-.04;
    this.add("box",0x8b887c,s.x,(s.base+bottom)/2,s.z,s.width*.98,Math.max(.08,s.base-bottom),s.depth*.98);
    this.shopSign("Gilded Grove Collectibles",s.x,s.base+1.67,front+.15,1.85,.32);
    this.shopSign("Members only",s.x+.65,s.base+.48,front+.16,.56,.19);
    this.add("box",0x9e8048,s.x,s.base+.045,front+.20,.92,.09,.36);
    continue;
   }
   const merchant=merchantSign(o);if(merchant)this.shopSign(merchant,x,y+1.35,z-.36,Math.min(2.4,Math.max(1.3,merchant.length*.12)),.40,true);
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
   else if(o.type==="lodestone"){this.add("cylinder",0x8395ae,x,y+.09,z,.8,.18,.8);this.add("rock",0x9589e1,x,y+.65,z,.48,1.03,.48);}
   else if(o.type==="fire"){/* Animated separately by CampfireView. */}
   else if(o.campfireAsh){drawAshPile((...args)=>this.add(...args),x,y,z);}
   else if(o.type==="knight-academy"){const style=buildingStyle(o),f=buildingFrame({x:o.x,y:o.y,width:1,height:1,rotation:o.rotation}),add=rotatedAdder((...args)=>this.add(...args),f);this.building(x,y,z,3.5,2.6,style[0],style[1],true,1,style,add);architectureDetails(add,o,x,y,z,3.5,2.6);}
   else if(/cave|mine-entrance/.test(o.type)){if(!(w.portals??[]).some(p=>Math.abs(p.x-o.x)<.1&&Math.abs(p.y-o.y)<.1&&entranceKind(p)))caveModel((...args)=>this.add(...args),x,y,z,"cave");}
   else if(isMineProp(o.type))drawMineProp((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));
    else if(o.type==="sign"){const f=buildingFrame({x:o.x,y:o.y,width:1,height:1,rotation:o.rotation}),add=rotatedAdder((...args)=>this.add(...args),f);add("box",0x826243,x,y+.42,z,.10,.84,.10);this.shopSign(o.text??o.name??"Sign",x,y+1.03,z,1.10,.64,false,f,true);}
   else if(/chest/.test(o.type)){const f=buildingFrame({x:o.x,y:o.y,width:1,height:1,rotation:o.rotation}),add=rotatedAdder((...args)=>this.add(...args),f);add("box",0x8a5d39,x,y+.18,z,.63,.36,.49);add("ball",0xa77a4a,x,y+.36,z,.65,.26,.50);for(const s of [-1,1]){add("box",0xb7a16e,x+s*.23,y+.23,z+.25,.065,.39,.035);add("box",0xc6ab69,x+s*.23,y+.48,z,.065,.035,.35);}add("box",0xd7b66b,x,y+.27,z+.275,.13,.17,.045);add("box",0x554a38,x,y+.27,z+.305,.034,.055,.015);}
   else if(o.type==="wardrobe"||/counter|city-bank/.test(o.type)){if(!(w.furniture??[]).some(f=>o.x>=f.x&&o.x<f.x+(f.width??1)&&o.y>=f.y&&o.y<f.y+(f.height??1)))this.furniture(o.type==="wardrobe"?"wardrobe":/bank/.test(o.type)?"bank-counter":"counter",x,y,z,o.type==="wardrobe"?1:2.3,1,o.rotation??0);}
   else if(o.item){this.add("rock",0xeedb9b,x,y+.14,z,.26,.27,.26);}
   else if(o.type!=="quest-marker"&&o.type!=="dirt"){this.add("box",0x9a8166,x,y+.20,z,.46,.40,.46);}
  }
  for(const m of w.customMines?.values()??[]){if(m.id==="custom-excavation"&&near(m.x+m.w/2,m.y+m.h/2,12))drawExcavation((...args)=>this.add(...args),m,(a,b)=>this.height(w,a,b));}
   for(const o of w.portals??[]){const x=o.x+.5,z=o.y+.5;if(!near(x,z))continue;if(o.roomDoor&&boundaryDoor(w,o))continue;if(o.roomDoor){drawRoomDoor((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));this.addHingedDoor(o,{x:x-.35,y:this.height(w,x,z)+.07,z,yaw:0,h:1.65,width:.70,metal:!!o.metal});continue;}if(o.roomStair){drawRoomStairs((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));continue;}if(o.estatePortal||o.devPitLadder||o.devPitDoor)continue;if(w.customMineFloor&&o.caveExit){drawCaveExit((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));continue;}const y=this.height(w,x,z),kind=entranceKind(o);if(o.deepGate)continue;if(o.deepDecision){drawDeepDescent((...args)=>this.add(...args),x,0,z,w.deepMineFloor);continue;}if(kind==="slime")continue;if(o.devShaft){drawMineShaft((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));continue;}if(o.devShaftExit){drawMineShaftExit((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));continue;}if(o.devMountainMine)drawMountainMine((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));else if(o.devWall)drawPlacedMine((...args)=>this.add(...args),o,(a,b)=>this.height(w,a,b));else if(isGroveMineEntrance(o))drawGroveMineEntrance((...args)=>this.add(...args),(a,b)=>this.height(w,a,b));else if(kind&&kind!=="academy")caveModel((...args)=>this.add(...args),x,y,z,kind);}
  if(w.id==="outside"&&near(FISHING_DOCK.x,FISHING_DOCK.z,8))drawFishingDock((...args)=>this.add(...args),w,(x,z)=>this.height(w,x,z));
  if(w.id==="outside"&&w.willowfinHeadwaters&&near(SPRING.x,SPRING.z,4))drawWillowfinSpring((...args)=>this.add(...args),(x,z)=>this.height(w,x,z));
  for(const ladder of w.poolLadders??[])if(near(ladder.x,ladder.z,5))drawPoolLadder((...args)=>this.add(...args),ladder,(x,z)=>this.height(w,x,z));
  if(w.id==="outside")for(const ladder of w.escapeLadders??ESCAPE_LADDERS){if(near(ladder.x,ladder.z,5))drawEscapeLadder((...args)=>this.add(...args),ladder,(x,z)=>this.height(w,x,z));}
  const usedSigns=new Set(this.signRoot.children.map(m=>m.material));for(const [id,mat] of this.signMaterials){if(!usedSigns.has(mat)){mat.map.dispose();mat.dispose();this.signMaterials.delete(id);}}this.flush();this.lastTile=[px,pz];this.lastBuild=now;this.lastWorld=w;this.lastMode=mode;this.renderer.shadowMap.needsUpdate=true;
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
  const T=this.T;return {staticRoot:new T.Group(),terrainRoot:new T.Group(),doorRoot:new T.Group(),signRoot:new T.Group(),doorPanels:[],deepGatePanel:null,deepExitGatePanel:null,signMaterials:new Map(),terrainChunks:new Map(),terrainPending:[]};
 }
 discardCache(state){
  for(const root of this.cacheRoots(state)){root.removeFromParent();}
  for(const m of state.staticRoot.children)m.dispose?.();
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
 prepareNeighbor(dest,back,p,now,mode,r){
  if(dest===this.cacheWorld)return null;
  const active=this.readCache(),state=this.sceneCaches.get(dest)??this.freshCache();
  this.sceneCaches.delete(dest);const f=travelDoorFrame(dest,back),x=f.x+f.ix*.8,z=f.z+f.iz*.8,t=dest.tileSize,proxy={...p,x:x*t,y:z*t,devFlying:false,devEditing:false};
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
   const place=(g,x,z)=>{g.position.set(x,walkHeight(w,x,z),z);const shadow=g.userData.contactShadow;if(shadow)positionContactShadow(shadow,x,z,(a,b)=>walkHeight(w,a,b),0,g.userData.shadowBoss,g.userData.shadowMounted);};
   const near=(x,z)=>Math.abs(x-frame.x)<=r+3&&Math.abs(z-frame.z)<=r+3;
   for(const o of w.objects??[]){if(o.collected||o.type!=="npc"||!near(o.x+.5,o.y+.5))continue;const x=o.x+.5,z=o.y+.5,g=this.entity("npc:"+o.id,"axolotl",o,"");place(g,x,z);this.animateCharacter(g,x,z,time,o.npcMoving??false,null,o.npcActivity==="working",1,false,false,o.facing);}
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
 renderDoorPortal(w,p,time,mode,r,camera,weather){
  this.portalSurface.visible=false;if(mode==="top"||p.devFlying||p.bossCinematic)return;
  const world=this.worldSource?.();if(!world)return;
  const px=p.x/w.tileSize,pz=p.y/w.tileSize,candidates=[];
  for(const o of w.portals??[]){
   if(!isTravelDoor(w,o,world))continue;const f=travelDoorFrame(w,o),q=doorLocal(f,px,pz),d=Math.hypot(q.side,q.depth);if(d>9||q.depth<-.8)continue;
   const dest=o.target==="outside"?world:world.interiors?.[o.target],back=dest&&reciprocalDoor(world,w,o,dest);if(!back||dest===w)continue;
   candidates.push({o,f,d,dest,back});
  }
  candidates.sort((a,b)=>(a.o.open?0:1)-(b.o.open?0:1)||a.d-b.d);const next=candidates[0];if(!next)return;
  const {o,f,dest,back,d}=next,state=this.prepareNeighbor(dest,back,p,time,mode,r);if(!state||d>6.5)return;if(!o.open&&(state.terrainPending?.length||this.portalWarmed?.get(dest)===state.sceneryStamp))return;
  const panel=this.doorPanels.find(a=>a.o===o);if(!panel)return;
  const to=travelDoorFrame(dest,back),link=doorLink(f,to),T=this.T,srcY=panel.d.y,destPanel=state.doorPanels.find(a=>a.o===back),dstY=destPanel?.d.y??this.height(dest,to.x,to.z),dy=walkHeight(w,f.x,f.z)-walkHeight(dest,to.x,to.z);
  const {cs,sn}=link,pc=this.portalCamera,position=camera.position;
  pc.position.set((position.x-link.x)*cs-(position.z-link.z)*sn,position.y-dy,(position.x-link.x)*sn+(position.z-link.z)*cs);
  pc.quaternion.copy(camera.quaternion).premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-link.angle));pc.projectionMatrix.copy(camera.projectionMatrix);pc.projectionMatrixInverse.copy(camera.projectionMatrixInverse);pc.updateMatrixWorld(true);
  const surface=this.portalSurface,width=panel.d.width??.82,height=panel.d.h;
  surface.position.set(f.x-f.ix*.025,srcY+height/2,f.z-f.iz*.025);surface.rotation.y=Math.atan2(f.ix,f.iz);surface.scale.set(width-.012,height-.018,1);
  const size=this.renderer.getDrawingBufferSize(new T.Vector2()),scale=this.mobile?.55:.8,tw=Math.max(1,Math.round(size.x*scale)),th=Math.max(1,Math.round(size.y*scale));if(this.portalTarget.width!==tw||this.portalTarget.height!==th)this.portalTarget.setSize(tw,th);
  const outdoor=dest.id==="outside"||dest.balconyView,hour=((weather?.minutes??720)%1440)/60,day=outdoor?clamp(Math.sin((hour-6)*Math.PI/12)*1.2+.12,0,1):.65;
  const sky=outdoor?new T.Color(0x26364f).lerp(new T.Color(0xb4d5e6),day):new T.Color(0x827b6e);this.portalScene.background.copy(sky);this.portalScene.fog.color.copy(sky);this.portalAmbient.intensity=outdoor?.65+day*1.15:1.65;this.portalSun.intensity=outdoor?.18+day*2.1:1.05;
  const roots=this.cacheRoots(state),actors=this.portalEntities(dest,time,to,r);this.portalScene.add(...roots,actors);
  const previousTarget=this.renderer.getRenderTarget(),previousClips=this.renderer.clippingPlanes,previousShadow=this.renderer.shadowMap.enabled,previousDoorVisible=destPanel?.g.visible,previousPlayer=this.surface.player.value.clone(),previousWind=this.surface.wind.value;
  try{
   if(destPanel)destPanel.g.visible=false;
   // Exclude geometry on the viewer's side of the destination threshold.
   const normal=new T.Vector3(to.ix,0,to.iz);this.renderer.clippingPlanes=[new T.Plane().setFromNormalAndCoplanarPoint(normal,new T.Vector3(to.x+to.ix*.015,0,to.z+to.iz*.015))];
   this.surface.player.value.set(to.x,walkHeight(dest,to.x,to.z)+.65,to.z);this.surface.wind.value=outdoor?clamp((weather?.wind??8)/24,.12,1.7):0;this.renderer.shadowMap.enabled=false;this.renderer.setRenderTarget(this.portalTarget);this.renderer.clear();this.renderer.render(this.portalScene,pc);surface.visible=!!o.open;if(!state.terrainPending?.length)this.portalWarmed.set(dest,state.sceneryStamp);
  }finally{this.surface.player.value.copy(previousPlayer);this.surface.wind.value=previousWind;this.renderer.setRenderTarget(previousTarget);this.renderer.clippingPlanes=previousClips;this.renderer.shadowMap.enabled=previousShadow;if(destPanel)destPanel.g.visible=previousDoorVisible;for(const root of roots)root.removeFromParent();actors.removeFromParent();}
 }
 disposePortalView(){for(const state of this.sceneCaches.values())this.discardCache(state);this.sceneCaches.clear();for(const w of this.portalActors.keys())this.discardPortalActors(w);this.portalSurface.geometry.dispose();this.portalMaterial.dispose();this.portalTarget.dispose();}
 addHingedDoor(o,d){const g=new this.T.Group(),w=d.width??.82;g.position.set(d.x,d.y,d.z);this.doorRoot.add(g);this.piece(g,"box",d.metal?0x555f64:d.color??0x90623a,w/2,d.h/2,0,w,d.h,.09,0,0,d.metal?"metal":"skin");for(let k=1;k<6;k++)this.piece(g,"box",d.metal?0x353f46:0x654529,k*w/6,d.h/2,.048,.017,d.h*.95,.014);for(const yy of [d.h*.22,d.h*.78])this.piece(g,"box",d.metal?0x899398:0x4c3d2d,w/2,yy,.065,w*.95,.065,.025);for(const side of [-1,1])this.piece(g,"ball",0xd6b574,w*.85,d.h*.51,side*.075,.075,.075,.075,0,0,"metal");this.doorPanels.push({o,d,g});}
 updateHingedDoors(p,time){for(const {o,d,g} of this.doorPanels){const locked=o.memberOnly&&!p.paidMembership,target=o.open&&!locked?1:0,elapsed=time*1000-(o.doorTransitionAt??-10000),f=locked?1:Math.max(0,Math.min(1,elapsed/380)),smooth=f*f*(3-2*f),angle=target?smooth:1-smooth;g.rotation.y=d.yaw+Math.PI/2*angle;}}
 axolotl(group,a={}){return buildRig(this.T,group,(...args)=>this.piece(...args),{...a,skin:color(a.skin,0xe991b4),belly:color(a.belly,0xffe0e4),gill:color(a.gills,0xc8588a),eye:color(a.eyeColor,0x233244),accessory:color(a.accessoryColor,0xe6b859)},armorModel);}
 animateCharacter(g,x,z,time,moving,walkTime,working=false,attack=1,holding=false,mounted=false,facing="down"){const state=g.userData.gait??={};const dt=Math.min(.1,Math.max(0,time-(state.time??time)));updateGait(state,time,x,z,moving,walkTime);const pose=gaitPose(state.phase,state.amount,time,working,attack,holding,mounted);const rig=g.userData.rig;if(rig)applyGait(rig,pose);g.rotation.y=smoothFacing(state.heading,facingYaw(facing),dt);state.heading=g.rotation.y;return pose;}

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
 entity(key,type,appearance={},label="",hp=1){let e=this.entities.get(key);const stamp=JSON.stringify([type,appearance.skin,appearance.gills,appearance.belly,appearance.eyeColor,appearance.eyes,appearance.gillStyle,appearance.tail,appearance.pattern,appearance.head,appearance.face,appearance.neck,appearance.blush,appearance.accessoryColor,appearance.color,appearance.appearance,appearance.modelId,appearance.boss,appearance.mount,appearance.gear]);if(e?.stamp!==stamp){if(e)this.removeEntity(e);const g=new this.T.Group();this.dynamicRoot.add(g);e={g,stamp,label:null,bar:null,used:false};this.entities.set(key,e);if(type==="axolotl"||type==="enemy"){const shadow=createContactShadow(this.T,this.contactShadowTexture);this.shadowRoot.add(shadow);e.shadow=shadow;g.userData.contactShadow=shadow;g.userData.shadowBoss=!!appearance.boss;g.userData.shadowMounted=!!appearance.mount;}
   if(type==="axolotl"){g.userData.rig=this.axolotl(g,appearance);if(appearance.mount){this.piece(g,"ball",0x8f694c,0,.15,0,.60,.50,1.03);this.piece(g,"ball",0x93694d,0,.54,.46,.27,.50,.35);}}
   else if(type==="enemy"){const c=color(appearance.color,0x6ea66a),a=appearance.appearance??"";if(deepModel(appearance.modelId)){g.userData.deepRig=buildDeepCreature(this.T,g,(...args)=>this.piece(...args),appearance.modelId);}else if(a==="knight"){g.userData.knightRig=buildKnight(this.T,g,(...args)=>this.piece(...args),armorModel,appearance);}else if(/^(chicken|cow|horse)$/.test(a)){this.buildFarmAnimal(g,a,c,key);}
    else if(/dummy/i.test(a)){this.piece(g,"box",c,0,.48,0,.53,.63,.43);this.piece(g,"ball",0xaeb8bf,0,.92,0,.49,.47,.45);this.piece(g,"box",0x383f45,0,.94,.21,.30,.055,.05);this.piece(g,"box",0xc3c7c6,.37,.5,.15,.08,.7,.08);}
    else if(/rat|mole/i.test(a)){this.piece(g,"ball",c,0,.28,0,.61,.49,.83);this.piece(g,"ball",c,0,.38,.39,.42,.34,.39);this.piece(g,"ball",0x453c3b,0,.36,.58,.10,.09,.10);for(const s of [-1,1])this.piece(g,"ball",c,s*.16,.56,.33,.16,.19,.10);this.piece(g,"cylinder",0xa4786c,0,.16,-.55,.05,.55,.05,0,0).rotation.x=Math.PI/2;}
    else{const body=/slime/i.test(a+" "+(appearance.name??""))?new this.T.Group():g;if(body!==g){g.add(body);g.userData.slimeBody=body;}this.piece(body,"ball",c,0,.315,0,.85,.63,.77,0,0,"gloss");for(const s of [-1,1])this.piece(body,"ball",0x223632,s*.17,.40,.34,.08,.10,.06);}
    if(appearance.boss&&!g.userData.deepRig)g.scale.setScalar(1.7);
   }else if(type!=="entrance"&&type!=="construction-readout")this.piece(g,"rock",0xffd46c,0,.16,0,.27,.30,.27);
  }
  e.used=true;e.g.visible=true;if(label!==e.labelText){if(e.label){e.g.remove(e.label);e.label.material.map.dispose();e.label.material.dispose();}e.label=null;e.labelText=label;if(label&&type==="construction-readout"){const T=this.T,canvas=paintConstructionReadout(document.createElement("canvas"),label.split("\n")),tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:true,depthWrite:false,toneMapped:false}));s.scale.set(3.4,3.4*canvas.height/canvas.width,1);s.position.y=1.25+s.scale.y/2;e.g.add(s);e.label=s;}else if(label){const T=this.T,canvas=document.createElement("canvas");canvas.width=256;canvas.height=48;const c=canvas.getContext("2d");c.fillStyle="#172e32dd";c.fillRect(0,0,256,48);c.fillStyle="#fff1ce";c.font="bold 22px system-ui";c.textAlign="center";c.textBaseline="middle";c.fillText(label,128,24,246);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const m=new T.SpriteMaterial({map:tex,depthTest:true});const s=new T.Sprite(m);s.position.y=type==="entrance"?1.85:e.g.userData.deepRig?e.g.userData.deepRig.height*e.g.userData.deepRig.p.size+.30:1.36;s.scale.set(type==="entrance"?2.8:2.1,.39,1);e.g.add(s);e.label=s;}}
  if(type==="enemy"){if(!e.bar){const bar=new this.T.Mesh(this.geo.box,this.material(0xe05957));bar.position.set(0,e.g.userData.deepRig?e.g.userData.deepRig.height*e.g.userData.deepRig.p.size+.12:1.12,0);e.g.add(bar);e.bar=bar;}e.bar.scale.set(clamp(hp,0,1)*.66,.065,.065);e.bar.visible=hp>0;}
  return e.g;
 }
 updateTool(player,tool,q,time,working,mode,appearance,pose){const id=tool?.id??tool?.toolType??tool?.name??"",first=mode==="first";const key=id+":"+first+":"+(appearance?.skin??"")+":"+ (appearance?.gear?.gloves?.id??"");if(this.toolStamp!==key||this.toolParent!==player){if(this.toolModel)this.toolModel.removeFromParent();this.toolStamp=key;this.toolParent=player;const group=new this.T.Group();this.toolModel=group;(first?this.hand:player.userData.rig?.grip??player).add(group);const skin=color(appearance?.skin,0xe991b4);if(first){this.piece(group,"ball",skin,0,-.12,.06,.20,.28,.18);this.armor(group,appearance?.gear,true);}if(id)heldModel((...args)=>this.piece(group,...args),tool);}
  this.hand.visible=first;const model=this.toolModel;model.scale.setScalar(1);model.position.set(first?.42+(pose?.handX??0):0,first?-.48+(pose?.handY??0):0,first?-.95:.045);model.rotation.set(first?((working?Math.sin(time*11)*.45:0)-(q<1?Math.sin(q*Math.PI)*1.15:0)):0,0,-.45+(first?(pose?.handRoll??0):0));model.visible=first||!!id;}
 supplyArt(group,item){heldModel((...args)=>this.piece(group,...args),item);if(!supplyLabelNeeded(item))return;const T=this.T,key=item.id??item.name;let mat=this.supplyLabelMaterials.get(key);if(!mat){const canvas=document.createElement("canvas");canvas.width=256;canvas.height=128;const c=canvas.getContext("2d");c.fillStyle="#f6e8be";c.fillRect(0,0,256,128);c.strokeStyle="#8e704a";c.lineWidth=6;c.strokeRect(4,4,248,120);c.textAlign="center";c.textBaseline="middle";c.font="40px system-ui";c.fillText(item.icon??"◆",128,38);c.fillStyle="#463923";c.font="bold 24px system-ui";c.fillText(item.name??String(key).replaceAll("_"," "),128,91,240);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false});this.supplyLabelMaterials.set(key,mat);}const mesh=new T.Mesh(this.geo.box,mat);mesh.position.set(0,.12,.095);mesh.scale.set(.17,.085,.005);group.add(mesh);}
 updateSelectedSupply(player,item,mode,gear,pose,appearance){
  const first=mode==="first",kind=heldType(item),eligible=!!(item?.id&&!gear.offhand&&item.id!=="construction_hammer");
  if(first){this.supplyModel?.removeFromParent();this.supplyModel=null;this.supplyStamp="";this.supplyParent=null;
   syncLeftHand(this,appearance,eligible?item:null,gear.offhand,pose,eligible,
    (root,glove,occupied)=>leftHandModel((...args)=>this.piece(root,...args),color(appearance?.skin,0xe991b4),glove,occupied),
    (root,supply)=>this.supplyArt(root,supply),
    (root,shield)=>this.armor(root,{offhand:shield}));return;}
  if(this.leftHand)this.leftHand.visible=false;
  const parent=player.userData.rig?.leftElbow,key=eligible?item.id:"";
  if(key!==this.supplyStamp||parent!==this.supplyParent||(this.supplyModel&&this.supplyModel.parent!==parent)){this.supplyModel?.removeFromParent();this.supplyModel=null;this.supplyStamp=key;this.supplyParent=parent;if(eligible&&parent){const group=new this.T.Group();this.supplyArt(group,item);parent.add(group);this.supplyModel=group;}}
  if(this.supplyModel){this.supplyModel.position.set(0,-.12,.08);this.supplyModel.rotation.set(0,0,0);}
 }
 removeEntity(e){this.dynamicRoot.remove(e.g);for(const material of e.g.userData?.sonicMaterials??[])material.dispose();if(e.shadow){this.shadowRoot.remove(e.shadow);e.shadow.geometry.dispose();e.shadow.material.dispose();}if(e.label){e.label.material.map.dispose();e.label.material.dispose();}}
 updateEntities(w,p,time,combatTime,mode){
  for(const e of this.entities.values())e.used=false;const t=w.tileSize,px=p.x/t,pz=p.y/t,near=(x,z)=>Math.abs(x-px)<20&&Math.abs(z-pz)<20;
  const place=(g,x,z,bob=0)=>{g.position.set(x,walkHeight(w,x,z)+bob,z);const s=g.userData.contactShadow;if(s)positionContactShadow(s,x,z,(a,b)=>walkHeight(w,a,b),bob,g.userData.shadowBoss,g.userData.shadowMounted);};
  const gear=equippedVisuals(p.equipment),player=this.entity("player","axolotl",{...p.character,mount:!!p.mount,gear}),attack=p.attackAnim,q=attack?clamp((time-attack.start)/.38,0,1):1,lunge=attack&&!attack.ranged&&q<1?Math.sin(q*Math.PI)*.18:0;place(player,px+(attack?Math.cos(attack.angle)*lunge:0),pz+(attack?Math.sin(attack.angle)*lunge:0),p.climbY!=null?p.climbY-walkHeight(w,px,pz):p.swimY!=null?p.swimY-walkHeight(w,px,pz):p.jumpHeight??0);player.visible=mode!=="first"||!!p.bossCinematic;
  const gather=p.gatherAnim&&time-p.gatherAnim.start<.45?p.gatherAnim:null,gatherQ=gather?clamp((time-gather.start)/.45,0,1):1,tool=p.climb||p.swimY!=null?null:q<1?attack.tool:gather?gather.tool:p.estateHammer?{id:"construction_hammer",toolType:"hammer"}:p.devEditing?null:p.fishingTool??p.tool,actionQ=Math.min(q,gatherQ),pose=this.animateCharacter(player,px,pz,time,p.moving&&!p.jumpActive,p.walkTime,p.working,actionQ,!!tool,!!p.mount,p.facing);if(p.climb||p.swimY!=null){Object.assign(pose,p.climb?climbPose(p.climb.phase,p.moving):swimPose(time,p.moving));if(player.userData.rig)applyGait(player.userData.rig,pose);}this.updateTool(player,tool,actionQ,time,p.working,mode,{...p.character,gear},pose);this.updateSelectedSupply(player,p.climb||p.swimY!=null?null:p.selectedSupply,mode,p.climb?{}:gear,pose,{...p.character,gear});if(p.climb&&mode==="first"){this.hand.position.y=.16;if(this.leftHand){this.leftHand.visible=true;this.leftHand.position.y=-.30-Math.sin(p.climb.phase)*.13;}}else this.hand.position.y=0;
  for(const o of w.objects??[]){if(o.collected)continue;const x=o.x+.5,z=o.y+.5;if(!near(x,z))continue;if(o.type==="npc"){const g=this.entity("npc:"+o.id,"axolotl",o,o.name??"");place(g,x,z);this.animateCharacter(g,x,z,time,o.npcMoving??undefined,null,o.npcActivity==="working",1,false,false,o.facing);}else if(o.monsterLoot){const g=this.entity("loot:"+o.id,"loot",{},(w.items[o.item]?.name??"Loot")+" ×"+o.quantity);place(g,x,z,.12+Math.sin(time*3)*.07);g.rotation.y=time;}}
  for(const site of unfinishedSites(w,PLANS)){const q=constructionSitePose(site,w);if(Math.hypot(q.x-px,q.z-pz)>7)continue;const data=constructionReadout(site.building,PLANS[site.building.kind],w.items),label=constructionReadoutLines(data).join("\n"),g=this.entity("construction-readout:"+site.building.id,"construction-readout",{},label);place(g,q.x,q.z);}
  for(const o of w.portals??[]){if(o.deepGate)continue;const kind=entranceKind(o),x=o.x+.5,z=o.y+.5;if((!kind&&!o.devPitDoor&&!o.devPitLadder&&!o.caveExit)||!near(x,z)||kind==="slime"&&!slimeBurrowDiscovered(p))continue;const g=this.entity("entrance:"+o.target+":"+o.x+":"+o.y,"entrance",{},o.label??String(o.target));place(g,x+(o.caveExit?.dx??0)*.34,z+(o.caveExit?.dz??0)*.34);if(kind==="slime"||kind==="trapdoor"||o.devShaft||o.devPitDoor||o.devPitLadder||o.caveExit){const label=this.entities.get("entrance:"+o.target+":"+o.x+":"+o.y)?.label;if(label){label.position.y=o.caveExit?2.05:kind==="trapdoor"?.48:.75;if(o.caveExit)label.scale.set(Math.min(label.scale.x,1.8),Math.min(label.scale.y,.28),1);}}}
  for(const enemy of w.enemies??[]){const dying=enemy.hp<=0;if(dying&&(!enemy.modelId||!enemy.deathAnim||time-enemy.deathAnim.start>.9))continue;const pose=enemy.jump?slamPose(enemy.jump,combatTime):null,x=(pose?.x??enemy.x)/t,z=(pose?.y??enemy.y)/t;if(!near(x,z))continue;const g=this.entity("enemy:"+enemy.id,"enemy",{...enemy.def,boss:enemy.boss,modelId:enemy.modelId},!dying&&p.showMonsterNames!==false?(enemy.def?.name??"Monster")+" · Lv "+enemy.level:"",enemy.hp/enemy.maxHp);const rise=enemy.emergingAt!=null?clamp((time*1000-enemy.emergingAt)/1450,0,1):1;place(g,x,z,(pose?.height?pose.height/t:0)-(1-rise*rise*(3-2*rise))*2.1);g.rotation.y=Number.isFinite(enemy.facingAngle)?Math.PI/2-enemy.facingAngle:Math.atan2(px-x,pz-z);if(g.userData.farmAnimal)this.animateFarmAnimal(g,x,z,time);if(g.userData.deepRig)animateDeepCreature(g.userData.deepRig,enemy,x,z,time,combatTime);if(g.userData.knightRig)animateKnight(g,enemy,x,z,time,combatTime);const record=this.entities.get("enemy:"+enemy.id),distance=Math.hypot(px-x,pz-z),farm=g.userData.farmAnimal,show=distance>.55&&distance<8;
   if(record?.label){const size=Math.min(1.05,Math.max(.19,distance*.19))/(g.scale.x||1);record.label.scale.set(size,size*.187,1);record.label.visible=show&&(!farm||distance<4||enemy.alert||p.combatTarget===enemy);if(farm)record.label.position.y=farm.kind==="chicken"?.99:1.48;}
   if(record?.bar){record.bar.visible=show&&enemy.hp>0&&(enemy.alert||enemy.hp<enemy.maxHp||p.combatTarget===enemy);if(farm)record.bar.position.y=farm.kind==="chicken"?.84:1.31;}
   if(g.userData.slimeBody){const old=g.userData.slimeLast,moving=!!old&&Math.hypot(x-old.x,z-old.z)>.002;g.userData.slimeLast={x,z};const j=slimeJiggle(time,(enemy.homeX??enemy.x)*.012+(enemy.homeY??enemy.y)*.008,moving,!!enemy.jump);g.userData.slimeBody.scale.set(j.x,j.y,j.z);}}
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
  for(const [i,h] of (w.specialHazards??[]).entries()){if(near(h.x/t,h.y/t)){mark("special-hazard:"+i,h.x/t,h.y/t,Math.max(.2,(h.range??20)/t),0xe3705a);if(h.kind==="shot"||h.kind==="seek"||h.kind==="rock"){const g=this.entity("special-projectile:"+i,"loot",{},"");if(!g.userData.specialProjectile){g.clear();this.piece(g,h.kind==="rock"?"rock":"ball",h.kind==="rock"?0x88796b:0xf9a24d,0,.18,0,.28,.28,.28);g.userData.specialProjectile=true;}place(g,h.x/t,h.y/t,h.kind==="rock"?.5:.7);}}}
  for(const [i,h] of (w.mineHazards??[]).entries()){if(!near(h.x/t,h.y/t))continue;mark("hazard:"+i,h.x/t,h.y/t,h.kind==="pool"?35/t:h.kind==="fall"?26/t:12/t,h.kind==="pool"?0x8fdc55:0xff966c);if(h.kind==="shield-rock"||h.kind==="fall"){const g=this.entity("shield-rock:"+h.owner+":"+h.x+":"+h.y,"loot",{},"");if(!g.userData.rockSpecial){g.clear();this.piece(g,"rock",0x8c8273,0,.32,0,.65,.64,.59);this.piece(g,"rock",0xb5a28b,.10,.56,.04,.29,.31,.34);g.userData.rockSpecial=true;}place(g,h.x/t,h.y/t,h.kind==="fall"?Math.max(0,(h.until-combatTime)/1000)*2:0);}}
  for(const [key,e] of this.entities){if(e.used)continue;this.removeEntity(e);e.marker?.material.dispose();this.entities.delete(key);}
 }
 updateDeveloperPreview(w,q){
  const key="dev:"+w.id+":"+(w.terrainRevision??0)+":"+JSON.stringify(q);if(key===this.previewKey)return;this.previewKey=key;
  for(const m of this.previewRoot.children)if(m.userData.devGeometry)m.geometry.dispose();this.previewRoot.clear();
  const T=this.T,draw=(x,z,color)=>{
   const materialKey="dev:"+color+":"+!!q.building;
   if(!this.previewMaterials.has(materialKey))this.previewMaterials.set(materialKey,new T.MeshBasicMaterial({color,transparent:true,opacity:q.building?.32:.53,depthTest:!q.building,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
   const points=[],indices=[],n=4;
   for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const a=x+.045+i*.91/n,b=z+.045+j*.91/n;points.push(a,this.height(w,a,b)+(w.customMineFloor&&q.overhead?4.95:w.customMineFloor&&w.tiles[z]?.[x]==="#"?1.48:.07),b);}
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;indices.push(a,c,b,b,c,d);}
   const geom=new T.BufferGeometry();geom.setAttribute("position",new T.Float32BufferAttribute(points,3));geom.setIndex(indices);const m=new T.Mesh(geom,this.previewMaterials.get(materialKey));m.userData.devGeometry=true;m.renderOrder=20;this.previewRoot.add(m);
  };
  for(let z=q.brush?q.y-q.brush:q.y;z<(q.brush?q.y+q.brush+1:q.y+q.h);z++)for(let x=q.brush?q.x-q.brush:q.x;x<(q.brush?q.x+q.brush+1:q.x+q.w);x++){if(q.brush&&Math.hypot(x-q.x,z-q.y)>q.brush)continue;if(q.minePiece&&!moduleOpen(q.minePiece,x-q.x,z-q.y))continue;draw(x,z,q.valid?0x38ef69:0xf34b46);}
  if(q.building||q.minePiece){const c=q.valid?0x38ef69:0xf34b46,k="outline:"+c;if(!this.previewMaterials.has(k))this.previewMaterials.set(k,new T.LineBasicMaterial({color:c,depthTest:false,transparent:true,opacity:.92}));const left=q.x+(q.w-(q.modelW??q.w))/2,right=left+(q.modelW??q.w),front=q.y+(q.h-(q.modelH??q.h))/2,back=front+(q.modelH??q.h),corners=[[left,front],[right,front],[right,back],[left,back]],base=corners.map(([x,z])=>[x,this.height(w,x,z)+.12,z]),top=base.map(([x,y,z])=>[x,y+(q.minePiece?4.3:q.outlineHeight??2.8),z]),pts=[];for(let i=0;i<4;i++){const j=(i+1)%4;pts.push(...base[i],...base[j],...top[i],...top[j],...base[i],...top[i]);}const geom=new T.BufferGeometry();geom.setAttribute("position",new T.Float32BufferAttribute(pts,3));const line=new T.LineSegments(geom,this.previewMaterials.get(k));line.userData.devGeometry=true;line.renderOrder=30;this.previewRoot.add(line);}
  for(let i=0;i<(q.entries??[]).length;i++){const e=q.entries[i];if(Number.isFinite(e.x)&&Number.isFinite(e.y))draw(e.x,e.y,i===0?0xffe340:0x319fff);}
 }
 updateFurniturePreview(w,p){if(p.devPreview){this.updateDeveloperPreview(w,p.devPreview);return;}const q=p.furniturePreview,key=q?JSON.stringify([q.kind,q.x,q.y,q.rotation,q.valid,w.id]):"";if(key===this.previewKey)return;this.previewKey=key;for(const m of this.previewRoot.children)if(m.userData.devGeometry)m.geometry.dispose();this.previewRoot.clear();if(!q)return;const T=this.T,x=q.x+q.w/2,z=q.y+q.h/2,y=this.height(w,x,z),tint=q.valid?0x8bffb0:0xff7575;const material=color=>{const id=color+":"+q.valid;if(!this.previewMaterials.has(id))this.previewMaterials.set(id,new T.MeshBasicMaterial({color:new T.Color(color).lerp(new T.Color(tint),.42),transparent:true,opacity:.38,depthWrite:false,side:T.DoubleSide}));return this.previewMaterials.get(id);};const add=(type,c,x,y,z,sx,sy,sz,ry=0,rz=0,rx=0)=>{const m=new T.Mesh(this.geo[type],material(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);this.previewRoot.add(m);};furnitureModel(add,q.name,x,y,z,q.baseW,q.baseH,q.rotation);for(const s of [-1,1]){add("box",tint,x,y+.055,z+s*q.h/2,q.w,.025,.045);add("box",tint,x+s*q.w/2,y+.055,z,.045,.025,q.h);}}
 draw(w,p,time,weather,combatTime,mode,yaw,pitch,width,height,dpr,quality="auto"){
  this.show();if(width<=0||height<=0)return;this.activateCache(w);
  const cinematic=p.bossCinematic;if(cinematic)mode="third";const T=this.T,aspect=width/height,t=w.tileSize,px=p.x/t,pz=p.y/t,py=p.climbY??p.swimY??(walkHeight(w,px,pz)+(p.mount?.28:0)+(Number.isFinite(p.jumpHeight)?p.jumpHeight:0));
  if(observeFrame(this.frameStats,time,quality)||this.lastQuality!==quality){this.lastQuality=quality;this.performanceText=(this.frameStats.fps??"Measuring")+" FPS · "+Math.round(graphicsScale(quality,dpr,this.frameStats.scale)*100)+"% resolution";}const scale=graphicsScale(quality,dpr,this.frameStats.scale);if(this.viewportWidth!==width||this.viewportHeight!==height||this.viewportDpr!==scale){this.renderer.setPixelRatio(scale);this.renderer.setSize(width,height,false);this.viewportWidth=width;this.viewportHeight=height;this.viewportDpr=scale;}
  const flying=p.devFlying===true,anchor=nearSceneryAnchor(px,pz,flying?8:4),r=flying&&!w.customMineFloor?21+Math.min(24,Math.floor((p.jumpHeight??0)/8)*4):this.mobile?11:mode==="top"?19:21,changed=this.lastWorld!==w||this.lastMode!==mode||this.lastFlying!==flying||this.lastTile?.[0]!==anchor[0]||this.lastTile?.[1]!==anchor[1];
  if(changed||time-(this.lastStateCheck??-Infinity)>.25){this.lastStateCheck=time;const state=sceneState(w,p,anchor[0],anchor[1],r+2),stamp=terrainState(w,p);if(changed||state!==this.sceneryStamp){this.buildTiles(w,p,time,mode);this.sceneryStamp=state;}this.cachedTerrainStamp=stamp;this.lastFlying=flying;}
  this.updateHingedDoors(p,time);if(this.deepGatePanel){const progress=deepGateProgress(w,time*1000);this.deepGatePanel.position.y=progress*2.7;this.deepGatePanel.visible=progress<1;}if(this.deepExitGatePanel){const q=w.deepArenaExitOpen?clamp((time*1000-(w.deepBossUnsealAt??0))/1200,0,1):0;this.deepExitGatePanel.position.y=q*q*(3-2*q)*2.7;this.deepExitGatePanel.visible=q<1;}
  this.terrain(w,Math.floor(px),Math.floor(pz),r,this.cachedTerrainStamp,flying);
 if(w.customMineFloor||w.deepMineFloor)for(const group of this.terrainChunks.values())for(const m of group.children)if(m.userData.caveCeiling)m.visible=(mode!=="top")&&!(p.devEditing&&flying&&(p.jumpHeight??0)>1.65);
  this.updateFarmMarkers(w,p);
  this.updateEntities(w,p,time,combatTime,mode);if(this.previewRoot)this.updateFurniturePreview(w,p);
  const camera=mode==="top"?this.orthographic:this.perspective,pose=cameraPose(mode,yaw,pitch,px,py,pz,aspect);
  if(mode==="top"){const span=Math.min(9.4,17/Math.max(1,aspect));camera.left=-span*aspect;camera.right=span*aspect;camera.top=span;camera.bottom=-span;}
  else camera.aspect=aspect;
  const enclosed=enclosedBuilding(w),cave=!!(w.customMineFloor||w.deepMineFloor),roof=enclosed?interiorBase(w,(x,z)=>this.height(w,x,z))+CEILING_HEIGHT:null;
  const blocked=(x,y,z)=>{
   const tile=this.tile(w,Math.floor(x),Math.floor(z)),floor=enclosed&&!w.roomTerrain?roof-CEILING_HEIGHT:this.height(w,x,z);
   const doorway=p.doorPassage?.sceneId===w.id?doorLocal(p.doorPassage.frame,x,z):null;
   if(doorway&&doorway.depth>=-1.8&&doorway.depth<.15&&Math.abs(doorway.side)<.34&&y>py+.10&&y<py+1.48)return false;
   if(tile==null||y<floor+.045)return true;
   if(enclosed&&y>roof-.16)return true;
   if(cave&&y>(w.deepMineFloor?0:floor)+caveRoofHeight(x,z)-.12)return true;
   return !!(TERRAIN[tile]?.solid&&tile!=="W"&&y<floor+(enclosed?CEILING_HEIGHT:cave?caveRoofHeight(x,z):1.55));
  };
  if(mode==="first"&&w.deepMineFloor&&deepStairCut(w,Math.floor(px),Math.floor(pz))){const lift=Math.max(0,.52-pose.position[1]);pose.position[1]+=lift;pose.target[1]+=lift;}
  if(enclosed&&mode!=="top"){
   const floor=this.height(w,px,pz),limit=roof-.33;
   if(mode==="first"){const old=pose.position[1];pose.position[1]=clamp(old,floor+.24,limit);pose.target[1]+=pose.position[1]-old;}
   else{pose.target[1]=clamp(pose.target[1],floor+.48,limit);pose.position[1]=clamp(pose.position[1],floor+.40,limit);const d=Math.hypot(pose.position[0]-px,pose.position[2]-pz),scale=Math.min(1,2.5/Math.max(.001,d));pose.position[0]=px+(pose.position[0]-px)*scale;pose.position[2]=pz+(pose.position[2]-pz)*scale;}
  }
  camera.updateProjectionMatrix();
  if(mode==="third"&&!flying){const start=[px,Math.max(this.height(w,px,pz)+.35,Math.min(py+.85,roof==null?Infinity:roof-.34)),pz];pose.position=safeCameraPosition(start,pose.position,blocked,.17);}
  if(cinematic){
   const elapsed=time*1000-cinematic.start,lerp=(a,b,k)=>a+(b-a)*k,smooth=v=>{const t=clamp(v,0,1);return t*t*(3-2*t);};
   const bx=cinematic.bossX,bz=cinematic.bossZ;
   if(elapsed<1200){const k=smooth(elapsed/1200);pose.position=[px+lerp(1.05,1.65,k),py+1.22,pz-1.65];pose.target=[px,py+.66,pz+.22];}
   else if(elapsed<2400){const k=smooth((elapsed-1200)/1200);pose.position=[lerp(bx-6,bx+6,k),2.55,bz+6];pose.target=[bx,.85,bz-2.5];}
   else{const k=smooth((elapsed-2400)/3000);pose.position=[bx+lerp(2.2,.6,k),lerp(.95,1.45,k),Math.min(cinematic.gateY-.55,bz+lerp(1.45,1.9,k))];pose.target=[bx,lerp(.3,1.0,k),bz];}
   this.hand.visible=false;
  }
  camera.position.set(...pose.position);
  // At very tight corners, hide the local body instead of putting the camera
  // inside its head. First person already uses separate hand models.
  const local=this.entities.get("player")?.g;if(local&&mode==="third")local.visible=!!cinematic||Math.hypot(pose.position[0]-px,pose.position[2]-pz)>.65;
  camera.lookAt(...pose.target);
  if(mode==="first"){
   // Retract the actual hand geometry toward the eye when it would enter a
   // wall, floor or ceiling. Test each mesh's local bounding-box corners.
   this.hand.scale.setScalar(1);camera.updateMatrixWorld(true);this.hand.updateMatrixWorld(true);
   let fraction=1;const eye=pose.position;
   for(const group of [this.toolModel,this.leftHand]){
    if(!group?.visible)continue;
    group.traverse(mesh=>{if(!mesh.isMesh)return;mesh.castShadow=false;mesh.receiveShadow=false;
     const original=mesh.userData.originalHandMaterial??mesh.material;if(!original?.isMeshStandardMaterial)return;mesh.userData.originalHandMaterial=original;
     if(!this.handMaterials.has(original)){const mat=original.clone();mat.metalness=Math.min(.25,mat.metalness);mat.emissive.copy(mat.color);mat.emissiveIntensity=.14;this.handMaterials.set(original,mat);}mesh.material=this.handMaterials.get(original);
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
    tool.scale.setScalar(1);tool.updateWorldMatrix(true,true);const origin=new T.Vector3();tool.getWorldPosition(origin);const box=new T.Box3().setFromObject(tool);
    let fit=1;if(!box.isEmpty())for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])fit=Math.min(fit,viewClearFraction([origin.x,origin.y,origin.z],[x,y,z],blocked,.018));
    tool.visible=fit>.07;tool.scale.setScalar(Math.max(.07,fit*.98));
   }
  }
  this.scene.fog.near=flying?Math.max(24,(p.jumpHeight??0)+12):this.mobile?7:mode==="top"?22:14;this.scene.fog.far=flying?Math.max(48,(p.jumpHeight??0)+55):this.mobile?13:mode==="top"?42:25;
  const outdoor=w.id==="outside"||w.id==="expedition"||w.balconyView,hour=((weather?.minutes??720)%1440)/60,day=outdoor?clamp(Math.sin((hour-6)*Math.PI/12)*1.2+.12,0,1):.65;
  const sky=outdoor?new T.Color(0x26364f).lerp(new T.Color(0xb4d5e6),day):new T.Color(w.customMineFloor?0x211e1a:w.dungeon?0x252b37:0x827b6e);this.scene.background.copy(sky);this.scene.fog.color.copy(sky);this.ambient.intensity=outdoor?.65+day*1.15:w.customMineFloor?1.35:1.65;this.sun.intensity=outdoor?.18+day*2.1:w.customMineFloor?.70:1.05;if(w.deepMineFloor){const depth=(w.deepMineFloor-1)/99;this.ambient.intensity=1.30-.63*depth;this.sun.intensity=.65-.36*depth;this.scene.fog.near=mode==="top"?12:5-2*depth;this.scene.fog.far=mode==="top"?28:19-8*depth;this.scene.background.set(0x151413).lerp(new T.Color(0x100b1d),depth);this.scene.fog.color.copy(this.scene.background);}this.ambient.color.set(w.deepMineFloor?0xb1bdcf:0xe9f7ff);this.ambient.groundColor.set(w.deepMineFloor?0x4e3e37:0x72745e);this.sun.color.set(w.deepMineFloor?0xc6c1b9:outdoor&&day<.55?0xffc58a:0xfff1dc);const shadows=!flying&&quality!=="low"&&(quality!=="auto"||scale>=.8)&&(outdoor||w.id==="house"||w.id.startsWith("estate-"));if(this.renderer.shadowMap.enabled!==shadows)this.renderer.shadowMap.enabled=shadows;if(this.sun.castShadow!==shadows){this.sun.castShadow=shadows;this.renderer.shadowMap.needsUpdate=true;}if(shadows&&(time-(this.lastShadow??-Infinity)>.15||this.renderer.shadowMap.needsUpdate)){this.lastShadow=time;this.sun.target.position.set(px,py,pz);this.sun.position.set(px-9,py+9+day*9,pz+7);this.renderer.shadowMap.needsUpdate=true;}this.surface.clock.value=time;this.surface.player.value.set(px,py+.65,pz);this.surface.wind.value=outdoor?clamp((weather?.wind??8)/24,.12,1.7):0;
  const furnace=w.id==="forge"?(w.furniture??[]).find(f=>f.type==="furnace"):null;this.furnaceLight.visible=!!furnace;if(furnace){const x=furnace.x+(furnace.width??1)/2,z=furnace.y+(furnace.height??1)*.77;this.furnaceLight.position.set(x,this.height(w,x,z)+.62,z);this.furnaceLight.intensity=5.5+.65*Math.sin(time*9)+.35*Math.sin(time*17);}
  const wet=outdoor&&/rain|storm|snow/i.test(weather?.condition??"");this.rain.visible=wet;if(wet){for(let i=0;i<300;i++){const j=i*3;this.weatherPositions[j]=px+((i*17.31)%18)-9;this.weatherPositions[j+1]=py+((i*.73-time*5)%8+8)%8;this.weatherPositions[j+2]=pz+((i*31.43)%18)-9;}this.rain.geometry.attributes.position.needsUpdate=true;}
  this.campfires.update(w,px,pz,time,(x,z)=>this.height(w,x,z),quality);
  const lanterns=(w.objects??[]).filter(o=>o.type==="mine-lantern"&&!o.collected).map(o=>({o,d:Math.hypot(px-o.x-.5,pz-o.y-.5)})).filter(a=>a.d<15).sort((a,b)=>a.d-b.d);for(let i=0;i<this.mineLights.length;i++){const light=this.mineLights[i],o=lanterns[i]?.o;light.intensity=o?(w.deepMineFloor?9:6.0)+.25*Math.sin(time*5+i*3):0;light.color.set(w.deepMineFloor>=75?0xb998ff:0xffb957);light.distance=w.deepMineFloor?8:5.5;if(o){const x=o.x+.5,z=o.y+.5;light.position.set(x,this.height(w,x,z)+1.25,z);}}
  this.renderDoorPortal(w,p,time,mode,r,camera,weather);
  this.renderer.render(this.scene,camera);
 }
}
