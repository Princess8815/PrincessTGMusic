import {treeModel,sceneryModel,visualNoise,equippedVisuals,armorModel} from "./world-art-3d.js";
import {WorldRenderer} from "./renderer.js";
import {farmTargets,cropDefs} from "./farming.js";
import {FURNITURE,PLANS,stage} from "./construction.js";
import {slamPose,SLAM_RADIUS} from "./boss-slam.js";
import {TERRAIN} from "./world.js";

export const CAMERA_MODES=["classic","top","third","first"];
const MODE_KEY="rpg-camera-mode-v2",THREE_URL=new URL("../vendor/three/three.module.min.js",import.meta.url).href;
export const PERSPECTIVES=["top","third","first"];
export const CAMERA_NAMES={top:"Top-down",third:"Third person",first:"First person",classic:"Classic 2D"};
export function nextPerspective(mode){return PERSPECTIVES[(PERSPECTIVES.indexOf(mode)+1)%PERSPECTIVES.length];}
export function cameraFacing(yaw){return Math.abs(Math.sin(yaw))>Math.abs(Math.cos(yaw))?Math.sin(yaw)>0?"right":"left":Math.cos(yaw)>0?"up":"down";}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const colors={G:0x79a65f,L:0x6b9854,P:0xcab38b,W:0x559fc3,B:0xb18a54,".":0xbf986e,D:0xcdb28d,"#":0x766d63,":":0x837e73,"=":0x8a8176,"^":0x8a9086,"|":0x9a927e,"!":0xc2ab76,"?":0xc2ab76,"@":0xdfc588,"~":0xdce8ec,"%":0x758b56,"F":0x9b926f,H:0x9b926f,"♠":0x8f6945,"♣":0x8f6945,"♥":0x8f6945,"♦":0x8f6945};
const color=(v,otherwise)=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:otherwise;
const facingYaw=f=>({up:Math.PI,down:0,left:-Math.PI/2,right:Math.PI/2})[f]??0;
export function cameraPose(mode,yaw,pitch,x,y,z,aspect=1){
 const s=Math.sin(yaw),c=Math.cos(yaw),forward=[s,0,-c];
 if(mode==="first"){const height=1.05;return {position:[x,y+height,z],target:[x+s*Math.cos(pitch)*10,y+height+Math.sin(pitch)*10,z-c*Math.cos(pitch)*10]};}
 const dist=mode==="top"?18:4.3,angle=mode==="top"?clamp(1.30+pitch,.65,1.54):clamp(.42+pitch,.13,1.14),h=mode==="top"?0:.72;
 return {position:[x-s*dist*Math.cos(angle),y+h+dist*Math.sin(angle),z+c*dist*Math.cos(angle)],target:[x,y+h,z],forward,aspect};
}
export class WorldView extends WorldRenderer{
 constructor(canvas){
  super(canvas);this.yaw=0;this.pitch=0;this.mode="top";this.generation=0;
  try{const saved=localStorage.getItem(MODE_KEY);if(CAMERA_MODES.includes(saved))this.mode=saved;}catch{}
  this.setting=document.getElementById("rpg-camera-mode");this.status=document.getElementById("rpg-camera-status");
  this.cameraButtons=[...document.querySelectorAll("[data-rpg-camera]")];this.hudStatus=document.getElementById("rpg-camera-hud-status");this.crosshair=document.getElementById("rpg-camera-crosshair");
  this.setting.value=this.mode;this.setting.onchange=()=>this.setMode(this.setting.value);for(const b of this.cameraButtons)b.onclick=()=>this.setMode(b.dataset.rpgCamera);document.getElementById("rpg-camera-retry").onclick=()=>this.setMode(this.mode==="classic"?"top":this.mode);this.syncCameraUI();
  document.getElementById("rpg-camera-reset").onclick=()=>{this.yaw=this.pitch=0;};
  canvas.addEventListener("pointerdown",e=>{if(this.mode==="classic"||e.pointerType!=="mouse"||e.button!==2)return;e.preventDefault();this.drag={x:e.clientX,y:e.clientY,id:e.pointerId};try{canvas.setPointerCapture(e.pointerId);}catch{}});
  canvas.addEventListener("pointermove",e=>{if(this.drag?.id!==e.pointerId)return;this.yaw+=(e.clientX-this.drag.x)*.006;this.pitch=clamp(this.pitch-(e.clientY-this.drag.y)*.005,-.65,.65);this.drag.x=e.clientX;this.drag.y=e.clientY;});
  for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,()=>{this.drag=null;});
  canvas.addEventListener("contextmenu",e=>{if(this.mode!=="classic")e.preventDefault();});
  if(this.mode!=="classic")void this.load();
 }
 get movementYaw(){return this.mode!=="classic"&&this.view?.shown?this.yaw:0;}
 get firstPersonActive(){return this.mode==="first"&&!!this.view?.shown;}
 syncCameraUI(){this.setting.value=this.mode;for(const b of this.cameraButtons){b.setAttribute("aria-pressed",String(b.dataset.rpgCamera===this.mode));}this.crosshair.hidden=!this.firstPersonActive;}
 setStatus(message,kind="ready"){this.status.textContent=message;this.hudStatus.textContent=message;this.hudStatus.dataset.state=kind;this.hudStatus.hidden=kind==="ready";document.getElementById("rpg-camera-retry").hidden=kind!=="error";}

 setMode(mode){if(!CAMERA_MODES.includes(mode))return;if(mode!==this.mode){if(["third","first"].includes(mode)&&!["third","first"].includes(this.mode)&&this.lastPlayerFacing)this.yaw=({up:0,right:Math.PI/2,down:Math.PI,left:-Math.PI/2})[this.lastPlayerFacing]??this.yaw;this.mode=mode;this.pitch=0;}try{localStorage.setItem(MODE_KEY,mode);}catch{}if(mode==="classic"){this.view?.hide();this.setStatus("Original 2D graphics");}else if(this.view){this.setStatus(CAMERA_NAMES[mode]+" · 3D ready");}else void this.load();this.syncCameraUI();}
 cycleMode(){this.setMode(nextPerspective(this.mode));}
 look(x,y,dt){if(this.mode==="classic")return;this.yaw=(this.yaw+x*2.4*dt)%(Math.PI*2);this.pitch=clamp(this.pitch-y*1.6*dt,-.65,.65);}
 async load(){if(this.view||this.loading3D)return;this.loading3D=true;this.setStatus("Loading local 3D engine…","loading");
  try{const T=await import(THREE_URL);if(this.mode==="classic")return;this.view=new ThreeWorld(T,this.canvas,()=>this.fail("WebGL context lost"));this.setStatus(CAMERA_NAMES[this.mode]+" · 3D ready");}
  catch(e){console.warn("3D graphics unavailable",e);if(this.mode!=="classic")this.fail(e?.message??"WebGL initialization failed");}
  finally{this.loading3D=false;}
 }
 fail(message){const old=this.view;this.view=null;try{old?.dispose();}catch(e){console.warn("3D cleanup",e);this.canvas.classList.remove("rpg-world-overlay");}this.syncCameraUI();this.setStatus("3D unavailable: "+String(message).slice(0,180)+". Showing 2D temporarily. Select a camera to retry.","error");}
 draw(world,player,time,weather=null,combatTime=0){
  this.lastPlayerFacing=player.facing;if(this.mode==="classic"||!this.view){this.view?.hide();this.crosshair.hidden=true;return super.draw(world,player,time,weather,combatTime);}
  try{this.resize();this.view.draw(world,player,time,weather,combatTime,this.mode,this.yaw,this.pitch,this.width,this.height,this.dpr);this.crosshair.hidden=this.mode!=="first";
   const c=this.ctx;c.setTransform(this.dpr,0,0,this.dpr,0,0);c.clearRect(0,0,this.width,this.height);this.drawCriticalVitals(c,this.width,this.height,player.stats,time,world.dungeon);
  }catch(e){console.warn("3D render failed",e);this.fail(e?.message??"3D rendering failed");super.draw(world,player,time,weather,combatTime);}
 }
}
export class ThreeWorld{
 constructor(T,canvas,onLost){
  this.T=T;this.canvas=canvas;this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
  this.dom=this.renderer.domElement;this.dom.className="rpg-world-3d";this.dom.hidden=true;this.dom.setAttribute("aria-hidden","true");canvas.before(this.dom);
  this.dom.addEventListener("webglcontextlost",e=>{e.preventDefault();onLost();});
  this.scene=new T.Scene();this.scene.background=new T.Color(0xaac9db);this.scene.fog=new T.Fog(0xaac9db,11,25);
  this.perspective=new T.PerspectiveCamera(65,1,.05,80);this.orthographic=new T.OrthographicCamera(-10,10,10,-10,.05,100);
  this.ambient=new T.HemisphereLight(0xe9f7ff,0x72745e,2.1);this.sun=new T.DirectionalLight(0xffefce,2);this.sun.position.set(-8,13,5);this.scene.add(this.ambient,this.sun);
  this.staticRoot=new T.Group();this.dynamicRoot=new T.Group();this.scene.add(this.staticRoot,this.dynamicRoot);
  this.geo={box:new T.BoxGeometry(1,1,1),ball:new T.SphereGeometry(.5,10,8),rock:new T.IcosahedronGeometry(.5,0),cone:new T.ConeGeometry(.5,1,7),cylinder:new T.CylinderGeometry(.5,.5,1,8),roof:new T.CylinderGeometry(0,Math.SQRT1_2,1,4,1,false,Math.PI/4),ring:new T.RingGeometry(.43,.5,28),circle:new T.CircleGeometry(.5,28)};
  this.materials=new Map();this.labels=new Map();this.entities=new Map();this.tmp=new T.Object3D();this.tint=new T.Color();this.batchMaterial=new T.MeshLambertMaterial({color:0xffffff});this.floorMarkMaterial=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide});this.batches=new Map();
  this.hand=new T.Group();this.perspective.add(this.hand);this.scene.add(this.perspective);this.hand.visible=false;this.weatherPositions=new Float32Array(300*3);const bg=new T.BufferGeometry();bg.setAttribute("position",new T.BufferAttribute(this.weatherPositions,3));this.rain=new T.Points(bg,new T.PointsMaterial({color:0xcdeeff,size:.035,transparent:true,opacity:.8}));this.rain.frustumCulled=false;this.rain.visible=false;this.scene.add(this.rain);
 }
 hide(){this.shown=false;this.dom.hidden=true;this.canvas.classList.remove("rpg-world-overlay");}
 show(){if(this.shown)return;this.shown=true;this.dom.hidden=false;this.canvas.classList.add("rpg-world-overlay");}
 dispose(){this.hide();this.dom.remove();this.clearStatic();for(const e of this.entities.values()){this.removeEntity(e);e.marker?.material.dispose();}for(const g of Object.values(this.geo))g.dispose();for(const m of this.materials.values())m.dispose();this.batchMaterial.dispose();this.floorMarkMaterial.dispose();this.rain.geometry.dispose();this.rain.material.dispose();this.renderer.dispose();}
 material(c){if(!this.materials.has(c))this.materials.set(c,new this.T.MeshLambertMaterial({color:c}));return this.materials.get(c);}
 piece(group,type,c,x,y,z,w,h,d,ry=0,rz=0){const m=new this.T.Mesh(this.geo[type],this.material(c));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(0,ry,rz);group.add(m);return m;}
 add(type,c,x,y,z,w,h,d,ry=0,rz=0,rx=0){if(![x,y,z,w,h,d].every(Number.isFinite))return;const key=type;let rows=this.batches.get(key);if(!rows)this.batches.set(key,rows=[]);rows.push([c,x,y,z,w,h,d,ry,rz,rx]);}
 clearStatic(){for(const m of [...this.staticRoot.children]){this.staticRoot.remove(m);m.dispose?.();}}
 flush(){this.clearStatic();for(const [type,rows] of this.batches){const T=this.T,m=new T.InstancedMesh(this.geo[type],["ring","circle"].includes(type)?this.floorMarkMaterial:this.batchMaterial,rows.length);for(let i=0;i<rows.length;i++){const [c,x,y,z,w,h,d,ry,rz,rx]=rows[i];this.tmp.position.set(x,y,z);this.tmp.scale.set(w,h,d);this.tmp.rotation.set(rx,ry,rz);this.tmp.updateMatrix();m.setMatrixAt(i,this.tmp.matrix);m.setColorAt(i,this.tint.set(c));}m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();this.staticRoot.add(m);}this.batches.clear();}
 tile(w,x,z){return w.visualTile?.(x,z)??w.tiles?.[z]?.[x];}
 height(w,x,z){return clamp((w.elevationAt?.(Math.floor(x),Math.floor(z))??w.elevation??0)*.16,-.3,6);}
 tree(x,y,z,kind="regular"){treeModel((...args)=>this.add(...args),kind,x,y,z);}
 scenery(kind,x,y,z,seed=0){sceneryModel((...args)=>this.add(...args),kind,x,y,z,seed);}
 armor(group,gear,first=false){armorModel((...args)=>this.piece(group,...args),gear,first);}
 building(x,y,z,w,d,wall=0xe1c5a3,roof=0xa66561,completed=true,floors=1){const h=completed?1.7+(floors-1)*.95:.65;
  this.add("box",wall,x,y+h/2,z,w*.96,h,d*.96);
  if(!completed){for(const a of [-1,1])for(const b of [-1,1])this.add("box",0x96744e,x+a*w*.44,y+.6,z+b*d*.44,.10,1.2,.10);return;}
  this.add("roof",roof,x,y+h+.5,z,w,1.03,d);
  this.add("box",0x73533d,x,y+.48,z+d*.485,.42,.96,.08);
  for(let floor=0;floor<floors;floor++)for(const sign of [-1,1]){this.add("box",0x825f47,x+sign*w*.29,y+1+floor*.95,z+d*.486,.51,.55,.07);this.add("box",0x9cd4e3,x+sign*w*.29,y+1+floor*.95,z+d*.53,.38,.39,.045);}
 }
 buildTiles(w,p,now,mode){
  const px=Math.floor(p.x/w.tileSize),pz=Math.floor(p.y/w.tileSize),r=mode==="top"?19:15;
  // A bounded local visual window, never an atlas-sized scene.
  for(let z=pz-r;z<=pz+r;z++)for(let x=px-r;x<=px+r;x++){
   const t=this.tile(w,x,z);if(t===undefined||t===null)continue;const y=this.height(w,x,z),xx=x+.5,zz=z+.5,tree=w.treeByTile?.[t],rock=w.rockByTile?.[t],under=rock||tree?w.streamGroundTile?.(x,z)??"G":t;
   const base=colors[under]??(w.dungeon?0x77796c:0x7fa76d),hash=((Math.imul(x,73856093)^Math.imul(z,19349663))>>>0)%19;
   this.tint.set(base).multiplyScalar(.94+hash*.006);const ground=this.tint.getHex();
   this.add("box",ground,xx,y-.15,zz,1,.3,1);
   if(tree||["T","O","S"].includes(t)){this.tree(xx,y,zz,tree?.id??({T:"regular",O:"oak",S:"stick"})[t]);}
   else if(rock||t==="R"){this.add("rock",0x969b9c,xx,y+.31,zz,.82,.68,.79,hash*.33);const ore={tin:0xc4c9ce,copper:0xc17b4d,iron:0x6c7482,coal:0x35383d,silver:0xdce3ea,gold:0xe8bb52};if(ore[rock?.id])for(let i=0;i<3;i++)this.add("rock",ore[rock.id],xx+(i-1)*.19,y+.37+i*.045,zz+.24,.19,.19,.16,hash); }
   else if(t==="#")this.add("box",w.hedgeMaze?0x3c6f43:0x766e64,xx,y+.70,zz,1,1.4,1);
   else if(t==="^")this.add("rock",0x89908c,xx,y+.83,zz,1.6,1.8,1.6,hash*.3);
   else if(t==="|"||t==="!"){this.add("box",0x8c8579,xx,y+.38,zz,.97,.76,.55);}
   else if(t==="B"){for(let i=0;i<4;i++)this.add("box",0xb78b52,xx,y+.025,zz-.375+i*.25,.96,.08,.21);}
   else if(t==="L"){for(let i=0;i<3;i++)this.add("cone",0x558847,xx+(i-1)*.18,y+.10,zz,.13,.26,.13,hash);}
   else if(t==="H"){this.building(xx,y,zz,.98,.98);}
   const plot=w.farmPlots?.[x+","+z];if(!plot&&!tree&&!rock&&w.id==="outside"&&["G","L","%"].includes(t)&&!w.areaAt?.(x,z)?.farm&&!(w.farmOrigin&&Math.abs(x-w.farmOrigin.x)<50&&Math.abs(z-w.farmOrigin.y)<50)&&!w.buildings?.some(b=>x>=b.x&&x<b.x+b.width&&z>=b.y&&z<b.y+b.height)&&!w.estateObjects?.some(b=>x>=b.x&&x<b.x+b.w&&z>=b.y&&z<b.y+b.h)&&!w.objects?.some(o=>!o.collected&&Math.floor(o.x)===x&&Math.floor(o.y)===z)&&!w.portals?.some(o=>Math.floor(o.x)===x&&Math.floor(o.y)===z)){const n=visualNoise(x,z,25);if(n<.024)this.scenery("flowers",xx,y,zz,hash);else if(n<.042)this.scenery("bush",xx,y,zz,hash);else if(n<.055)this.scenery("mushrooms",xx,y,zz,hash);else if(n<.068)this.scenery("pebbles",xx,y,zz,hash);}
   if(plot){this.add("box",plot.watered===w.currentFarmDay?0x634732:0x9c6c45,xx,y+.025,zz,.94,.06,.94);for(let i=0;i<3;i++)this.add("box",0x654631,xx,y+.06,zz-.27+i*.27,.87,.015,.045);if(plot.crop){const def=cropDefs(w)[plot.crop],growth=clamp((plot.growth??0)/(def?.days??3),0,1),h=.12+growth*.40;this.add("cylinder",0x4e813a,xx,y+h/2,zz,.055,h,.055);this.add("ball",plot.dead?0x806044:growth>=1?0xe6ac4f:0x76ad52,xx,y+h,zz,.20+growth*.22,.18+growth*.20,.20+growth*.22);}}
  }
  const near=(x,z,d=2)=>Math.abs(x-px)<=r+d&&Math.abs(z-pz)<=r+d;
  for(const b of w.buildings??[]){const x=b.x+(b.width??1)/2,z=b.y+(b.height??1)/2;if(!near(x,z,8))continue;this.building(x,this.height(w,x,z),z,b.width??1,b.height??1,0xe6c8a2,0xad6c66,true,Math.max(1,b.estateExterior?.floors??1));}
  for(const o of [...(w.estateObjects??[]),...(w.modularConstructionSites??[]),...(w.expansionSites??[])]){const a=o.w??1,b=o.h??1,x=o.x+a/2,z=o.y+b/2,y=this.height(w,x,z);if(!near(x,z,8))continue;
   if(o.building){const complete=stage(o.building)===3;if(o.indoor){this.add("box",complete?0xb68e61:0xe0b678,x,y+.045,z,a*.95,.09,b*.95);}else this.building(x,y,z,a,b,0xc39b72,o.building.kind==="barn"?0xaa544e:0x7e6151,complete);}
   else{const name=FURNITURE[o.furniture?.kind]?.name??PLANS[o.fixture?.kind]?.name??"";const rug=o.walkable||/rug/i.test(name),kind=/barrel/i.test(name)?"barrel":/crate/i.test(name)?"crate":/bench|stone seat/i.test(name)?"bench":/floor lamp|lantern/i.test(name)?"lamp":/fern|palm|plant/i.test(name)?"bush":null;if(kind)this.scenery(kind,x,y,z);else{this.add("box",rug?0xa76283:0x9b7855,x,y+(rug?.035:.33),z,a*.90,rug?.07:.66,b*.9);if(/lamp|plant/i.test(name))this.add("ball",/lamp/i.test(name)?0xffdd83:0x609452,x,y+.81,z,.40,.40,.40);}}
  }
  for(const f of w.furniture??[]){const a=f.width??1,b=f.height??1,x=f.x+a/2,z=f.y+b/2,y=this.height(w,x,z);if(!near(x,z))continue;this.add("box",0x876c54,x,y+.25,z,a*.92,.5,b*.92);this.add("box",f.type==="bed"?0xa8cbe2:0xc19d76,x,y+.55,z,a*.9,.15,b*.9);}
  for(const o of w.objects??[]){if(o.collected||o.type==="npc"||o.type==="service"||!near(o.x,o.y)||o.monsterLoot)continue;const x=o.x+.5,z=o.y+.5,y=this.height(w,x,z);
   if(/barrel|crate|bench|lamp|well|pillar|log-pile|mushroom|flower|bush/.test(o.type)){const key=/log/.test(o.type)?"logs":/mushroom/.test(o.type)?"mushrooms":/flower/.test(o.type)?"flowers":o.type.split("-").at(-1);this.scenery(key,x,y,z);}
   else if(o.type==="mine-decor"||o.type==="cellar-debris"){this.scenery(["logs","crate","barrel"][o.style??0]??"crate",x,y,z);}
   else if(o.type==="burrow-decor"){this.scenery(["bush","mushrooms","pillar","pebbles"][o.style??0]??"pebbles",x,y,z);}
   else if(o.type==="lodestone"){this.add("cylinder",0x8395ae,x,y+.09,z,.8,.18,.8);this.add("rock",0x9589e1,x,y+.65,z,.48,1.03,.48);}
   else if(o.type==="fire"){this.add("cone",0xff9b42,x,y+.38,z,.45,.75,.45);this.add("cone",0xffe294,x,y+.25,z,.22,.44,.22);}
   else if(o.type==="knight-academy")this.building(x,y,z,3.5,2.6,0x939ca6,0x676f79);
   else if(/cave|mine-entrance/.test(o.type)){this.add("rock",0x777f80,x,y+.7,z,2.6,2.0,1.8);this.add("box",0x242b2e,x,y+.38,z+.74,.75,.76,.10);}
   else if(o.type==="sign"){this.add("box",0x826243,x,y+.35,z,.08,.7,.08);this.add("box",0xc9a46c,x,y+.66,z,.6,.32,.12);}
   else if(/chest/.test(o.type)){this.add("box",0x8a5d39,x,y+.21,z,.63,.42,.49);this.add("box",0xe2bd60,x,y+.42,z,.65,.08,.50);}
   else if(o.type==="wardrobe"||/counter|city-bank/.test(o.type)){this.add("box",0xb59162,x,y+.50,z,o.type==="wardrobe"?.8:2.3,1,.65);}
   else if(o.item){this.add("rock",0xeedb9b,x,y+.14,z,.26,.27,.26);}
   else if(o.type!=="quest-marker"&&o.type!=="dirt"){this.add("box",0x9a8166,x,y+.20,z,.46,.40,.46);}
  }
  for(const o of w.portals??[]){const x=o.x+.5,z=o.y+.5;if(near(x,z))this.add("ring",0xffdf87,x,this.height(w,x,z)+.06,z,.72,.72,1,0,0,-Math.PI/2);}
  for(const f of farmTargets(w,p))if(near(f.x,f.y))this.add("ring",0x9bff9e,f.x+.5,this.height(w,f.x,f.y)+.075,f.y+.5,.9,.9,1,0,0,-Math.PI/2);
  this.flush();this.lastTile=[px,pz];this.lastBuild=now;this.lastWorld=w;this.lastMode=mode;this.lastFacing=p.facing;this.lastTool=p.tool?.toolType;
 }
 axolotl(group,a={}){const skin=color(a.skin,0xe991b4),belly=color(a.belly,0xffe0e4),gill=color(a.gills,0xc8588a),eye=color(a.eyeColor,0x233244);
  this.piece(group,"ball",skin,0,.41,0,.46,.58,.39);this.piece(group,"ball",belly,0,.38,.14,.30,.42,.16);this.piece(group,"ball",skin,0,.77,.03,.68,.45,.51);
  this.piece(group,"ball",skin,0,.26,-.30,.22,.24,.57);this.piece(group,"ball",gill,0,.28,-.56,.13,.27,.26);
  for(const s of [-1,1]){this.piece(group,"ball",eye,s*.18,.81,.25,.073,.089,.05);this.piece(group,"ball",skin,s*.23,.15,.09,.18,.21,.26);this.piece(group,"ball",skin,s*.27,.41,.08,.15,.31,.15,0,s*.30);
   for(let i=0;i<3;i++){this.piece(group,"ball",gill,s*(.35+i*.025),.81-i*.08,-.015,.30,.11,.10,0,s*(.50-i*.32));}}
  if(a.head&&a.head!=="None")this.piece(group,"cone",color(a.accessoryColor,0xe6b859),0,1.08,.02,.29,.24,.25);
 }
 entity(key,type,appearance={},label="",hp=1){let e=this.entities.get(key);const stamp=JSON.stringify([type,appearance.skin,appearance.gills,appearance.belly,appearance.eyeColor,appearance.head,appearance.accessoryColor,appearance.color,appearance.appearance,appearance.boss,appearance.mount,appearance.gear]);if(e?.stamp!==stamp){if(e)this.removeEntity(e);const g=new this.T.Group();this.dynamicRoot.add(g);e={g,stamp,label:null,bar:null,used:false};this.entities.set(key,e);
   if(type==="axolotl"){this.axolotl(g,appearance);this.armor(g,appearance.gear);if(appearance.mount){this.piece(g,"ball",0x8f694c,0,.15,0,.60,.50,1.03);this.piece(g,"ball",0x93694d,0,.54,.46,.27,.50,.35);}}
   else if(type==="enemy"){const c=color(appearance.color,0x6ea66a),a=appearance.appearance??"";if(/knight|dummy/i.test(a)){this.piece(g,"box",c,0,.48,0,.53,.63,.43);this.piece(g,"ball",0xaeb8bf,0,.92,0,.49,.47,.45);this.piece(g,"box",0x383f45,0,.94,.21,.30,.055,.05);this.piece(g,"box",0xc3c7c6,.37,.5,.15,.08,.7,.08);}
    else if(/rat|mole/i.test(a)){this.piece(g,"ball",c,0,.28,0,.61,.49,.83);this.piece(g,"ball",c,0,.38,.39,.42,.34,.39);this.piece(g,"ball",0x453c3b,0,.36,.58,.10,.09,.10);for(const s of [-1,1])this.piece(g,"ball",c,s*.16,.56,.33,.16,.19,.10);this.piece(g,"cylinder",0xa4786c,0,.16,-.55,.05,.55,.05,0,0).rotation.x=Math.PI/2;}
    else{this.piece(g,"ball",c,0,.28,0,.85,.63,.77);for(const s of [-1,1])this.piece(g,"ball",0x223632,s*.17,.38,.34,.08,.10,.06);}
    if(appearance.boss)g.scale.setScalar(1.7);
   }else this.piece(g,"rock",0xffd46c,0,.16,0,.27,.30,.27);
  }
  e.used=true;e.g.visible=true;if(label!==e.labelText){if(e.label){e.g.remove(e.label);e.label.material.map.dispose();e.label.material.dispose();}e.label=null;e.labelText=label;if(label){const T=this.T,canvas=document.createElement("canvas");canvas.width=256;canvas.height=48;const c=canvas.getContext("2d");c.fillStyle="#172e32dd";c.fillRect(0,0,256,48);c.fillStyle="#fff1ce";c.font="bold 22px system-ui";c.textAlign="center";c.textBaseline="middle";c.fillText(label,128,24,246);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const m=new T.SpriteMaterial({map:tex,depthTest:true});const s=new T.Sprite(m);s.position.y=1.36;s.scale.set(2.1,.39,1);e.g.add(s);e.label=s;}}
  if(type==="enemy"){if(!e.bar){const bar=new this.T.Mesh(this.geo.box,this.material(0xe05957));bar.position.set(0,1.12,0);e.g.add(bar);e.bar=bar;}e.bar.scale.set(clamp(hp,0,1)*.66,.065,.065);}
  return e.g;
 }
 updateTool(player,tool,q,time,working,mode,appearance){const id=tool?.id??tool?.toolType??tool?.name??"",first=mode==="first";const key=id+":"+first+":"+(appearance?.skin??"")+":"+ (appearance?.gear?.gloves?.id??"");if(this.toolStamp!==key||this.toolParent!==player){if(this.toolModel)this.toolModel.removeFromParent();this.hand.clear();this.toolStamp=key;this.toolParent=player;const group=new this.T.Group();this.toolModel=group;(first?this.hand:player).add(group);const skin=color(appearance?.skin,0xe991b4);if(first){this.piece(group,"ball",skin,0,-.12,.06,.20,.28,.18);this.armor(group,appearance?.gear,true);}if(id){const type=String(tool.toolType??tool.name??id).toLowerCase();this.piece(group,"cylinder",0x8c6341,0,.06,0,.055,.36,.055);if(/sword|dagger|blade/.test(type)){this.piece(group,"box",0xbacbd2,0,.36,0,.105,.36,.055);this.piece(group,"box",0xd4b16b,0,.20,0,.22,.06,.07);}else if(/watering/.test(type)){this.piece(group,"box",0x6da8bd,.07,.18,0,.25,.22,.20);this.piece(group,"cylinder",0x6da8bd,.22,.24,0,.07,.24,.07,0,-.8);}else this.piece(group,"box",/pick|axe|hoe/.test(type)?0xaab4b9:0xc6a879,.07,.22,0,.24,.12,.095);}}
  const shieldId=appearance?.gear?.offhand?.id??"";if(this.firstShieldId!==shieldId){this.firstShield?.removeFromParent();this.firstShield=null;this.firstShieldId=shieldId;if(shieldId){const shield=new this.T.Group();this.armor(shield,{offhand:appearance.gear.offhand});shield.position.set(.02,-.72,-1.08);shield.rotation.y=Math.PI;shield.position.x=-.85;this.firstShield=shield;}}if(first&&this.firstShield&&this.firstShield.parent!==this.hand)this.hand.add(this.firstShield);if(this.firstShield)this.firstShield.visible=first;
  this.hand.visible=first;const model=this.toolModel;model.position.set(first?.37:.32,first?-.35:.43,first?-.75:.22);model.rotation.set((working?Math.sin(time*11)*.45:0)-(q<1?Math.sin(q*Math.PI)*1.15:0),0,-.45);model.visible=first||!!id;}
 removeEntity(e){this.dynamicRoot.remove(e.g);if(e.label){e.label.material.map.dispose();e.label.material.dispose();}}
 updateEntities(w,p,time,combatTime,mode){
  for(const e of this.entities.values())e.used=false;const t=w.tileSize,px=p.x/t,pz=p.y/t,near=(x,z)=>Math.abs(x-px)<20&&Math.abs(z-pz)<20;
  const place=(g,x,z,bob=0)=>g.position.set(x,this.height(w,x,z)+bob,z);
  const gear=equippedVisuals(p.equipment),player=this.entity("player","axolotl",{...p.character,mount:!!p.mount,gear}),attack=p.attackAnim,q=attack?clamp((time-attack.start)/.38,0,1):1,lunge=attack&&!attack.ranged&&q<1?Math.sin(q*Math.PI)*.18:0;place(player,px+(attack?Math.cos(attack.angle)*lunge:0),pz+(attack?Math.sin(attack.angle)*lunge:0),p.moving?Math.abs(Math.sin(time*13))*.055:0);player.rotation.y=facingYaw(p.facing);player.visible=mode!=="first";
  const tool=q<1?attack.tool:p.tool;this.updateTool(player,tool,q,time,p.working,mode,{...p.character,gear});
  for(const o of w.objects??[]){if(o.collected)continue;const x=o.x+.5,z=o.y+.5;if(!near(x,z))continue;if(o.type==="npc"){const g=this.entity("npc:"+o.id,"axolotl",o,o.name??"");place(g,x,z);g.rotation.y=facingYaw(o.facing);}else if(o.monsterLoot){const g=this.entity("loot:"+o.id,"loot",{},(w.items[o.item]?.name??"Loot")+" ×"+o.quantity);place(g,x,z,.12+Math.sin(time*3)*.07);g.rotation.y=time;}}
  for(const enemy of w.enemies??[]){if(enemy.hp<=0)continue;const pose=enemy.jump?slamPose(enemy.jump,combatTime):null,x=(pose?.x??enemy.x)/t,z=(pose?.y??enemy.y)/t;if(!near(x,z))continue;const g=this.entity("enemy:"+enemy.id,"enemy",{...enemy.def,boss:enemy.boss},p.showMonsterNames!==false?(enemy.def?.name??"Monster")+" · Lv "+enemy.level:"",enemy.hp/enemy.maxHp);place(g,x,z,pose?.height?pose.height/t:0);g.rotation.y=Number.isFinite(enemy.facingAngle)?Math.PI/2-enemy.facingAngle:Math.atan2(px-x,pz-z);}
  // Target and telegraphed attacks remain visible in all camera modes.
  const mark=(key,x,z,r,c)=>{let e=this.entities.get(key);if(!e){const g=new this.T.Group(),m=new this.T.Mesh(this.geo.ring,new this.T.MeshBasicMaterial({color:c,side:this.T.DoubleSide,transparent:true,opacity:.86}));m.rotation.x=-Math.PI/2;g.add(m);this.dynamicRoot.add(g);e={g,used:true,marker:m};this.entities.set(key,e);}e.used=true;e.g.visible=true;place(e.g,x,z,.055);e.marker.scale.set(r*2,r*2,1);};
  if(p.combatTarget?.hp>0)mark("target",p.combatTarget.x/t,p.combatTarget.y/t,.46,0xffca6b);
  for(const e of w.enemies??[]){if(e.hp<=0||!e.boss)continue;const hit=e.jump??e.impact;if(hit&&Number.isFinite(hit.x)&&Number.isFinite(hit.y))mark("slam:"+e.id,hit.x/t,hit.y/t,SLAM_RADIUS/t,0xff6952);}
  for(const [i,h] of (w.mineHazards??[]).entries()){if(!near(h.x/t,h.y/t))continue;mark("hazard:"+i,h.x/t,h.y/t,h.kind==="pool"?35/t:h.kind==="fall"?26/t:12/t,h.kind==="pool"?0x8fdc55:0xff966c);}
  for(const [key,e] of this.entities){if(e.used)continue;this.removeEntity(e);e.marker?.material.dispose();this.entities.delete(key);}
 }
 draw(w,p,time,weather,combatTime,mode,yaw,pitch,width,height,dpr){
  this.show();if(width<=0||height<=0)return;
  const T=this.T,aspect=width/height,t=w.tileSize,px=p.x/t,pz=p.y/t,py=this.height(w,px,pz)+(p.mount?.28:0);
  if(this.viewportWidth!==width||this.viewportHeight!==height||this.viewportDpr!==dpr){this.renderer.setPixelRatio(Math.min(dpr,1.5));this.renderer.setSize(width,height,false);this.viewportWidth=width;this.viewportHeight=height;this.viewportDpr=dpr;}
  if(this.lastWorld!==w||this.lastMode!==mode||this.lastFacing!==p.facing||this.lastTool!==p.tool?.toolType||Math.abs((this.lastTile?.[0]??-999)-Math.floor(px))>=2||Math.abs((this.lastTile?.[1]??-999)-Math.floor(pz))>=2||time-this.lastBuild>.30)this.buildTiles(w,p,time,mode);
  this.updateEntities(w,p,time,combatTime,mode);
  const camera=mode==="top"?this.orthographic:this.perspective,pose=cameraPose(mode,yaw,pitch,px,py,pz,aspect);
  if(mode==="top"){const span=Math.min(9.4,17/Math.max(1,aspect));camera.left=-span*aspect;camera.right=span*aspect;camera.top=span;camera.bottom=-span;}
  else camera.aspect=aspect;
  camera.updateProjectionMatrix();camera.position.set(...pose.position);
  if(mode==="third"){const a=new T.Vector3(px,py+.85,pz),b=camera.position.clone();for(let i=1;i<=15;i++){const q=i/15,v=a.clone().lerp(b,q),tile=this.tile(w,Math.floor(v.x),Math.floor(v.z));if(v.y<this.height(w,v.x,v.z)+.45||TERRAIN[tile]?.solid&&tile!=="W"&&v.y<this.height(w,v.x,v.z)+1.5){camera.position.copy(a.clone().lerp(b,Math.max(.16,(i-1)/15)));break;}}}
  camera.lookAt(...pose.target);this.scene.fog.near=mode==="top"?18:8;this.scene.fog.far=mode==="top"?42:19;
  const outdoor=w.id==="outside"||w.id==="expedition"||w.balconyView,hour=((weather?.minutes??720)%1440)/60,day=outdoor?clamp(Math.sin((hour-6)*Math.PI/12)*1.2+.12,0,1):.65;
  const sky=outdoor?new T.Color(0x26364f).lerp(new T.Color(0xb4d5e6),day):new T.Color(w.dungeon?0x252b37:0x827b6e);this.scene.background.copy(sky);this.scene.fog.color.copy(sky);this.ambient.intensity=outdoor?.75+day*1.3:1.4;this.sun.intensity=outdoor?.3+day*1.65:.65;
  const wet=outdoor&&/rain|storm|snow/i.test(weather?.condition??"");this.rain.visible=wet;if(wet){for(let i=0;i<300;i++){const j=i*3;this.weatherPositions[j]=px+((i*17.31)%18)-9;this.weatherPositions[j+1]=py+((i*.73-time*5)%8+8)%8;this.weatherPositions[j+2]=pz+((i*31.43)%18)-9;}this.rain.geometry.attributes.position.needsUpdate=true;}
  this.renderer.render(this.scene,camera);
 }
}
