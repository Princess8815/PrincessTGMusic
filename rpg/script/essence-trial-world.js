import {drawArchiveArchitecture} from "./essence-archive-architecture.js";
import {drawWingInterior} from "./essence-wing-art.js";
export {buildTrialGuardian,animateTrialGuardian} from "./rune-guardian-rig.js";
import {roomScene} from './dev-rooms.js';
import {resetJump} from './player-motion.js';
import {LOOM_LOW_CAPS,LOOM_LOW_ENDS} from "./loom-low-routes.js";
import {TRIAL_HUB} from "./essence-mine-layout.js";
import {drawLoomRock,loomRockSupported,loomRockOutline} from "./loom-rock-art.js";
export {TRIAL_HUB};
export const TRIAL_GUARDIANS=['rune_guardian','rune_guardian_gale','rune_guardian_prism'];
export const TRIAL_NAMES=['The Iron Causeway','The Chromatic Vault','The Shifting Archive'];
export const trialWingId=i=>'essence-trial-'+(i+1);
const portal=(x,y,target,more={})=>({x,y,target,arcaneAltar:'air',arcaneExit:true,...more});
const base={attack:11,strength:4,defense:2,maxHealth:8,maxHit:1,cooldown:5100,respawn:600000,speed:52,aggroRange:115,appearance:'golem',aggressive:true};
const guardians=[{name:'Iron Rune Guardian',color:'#efaa6e',trialModel:0,specials:['hammer_swing']},{name:'Gale Rune Guardian',color:'#71e4df',trialModel:1,trialReach:5,damageType:'ranged',specials:['arrow_volley']},{name:'Prism Rune Guardian',color:'#b997ff',trialModel:2,trialReach:6,damageType:'magic',specials:['fire_blast','cross_beam']}];
// Keep each route's established landings and ore docks; vary its outlines,
 // footprint and elevation. The three far islands carry the stone doors.
export const HUB_PLATFORMS=[
 [14,14,20,20,0],[15.65,11,18.6,12,-.28],[13.9,8,17.2,9.12,.12],[14.21,4,18.37,6.26,.49],[15.5,.15,19.2,2.20,.74],
 [11,15.85,12,19.15,.28],[7,17.5,9,20.3,-.13],[4,14.9,5.16,19.15,-.46],[.22,14.3,2,19.35,-.65],
 [22,15.66,23,19.25,-.36],[25,17.72,27,20.5,-.70],[28.95,15.92,30,19,-.33],[32,14.4,33.85,19.4,-.07],
 [15.9,22,19.3,23,.31],[13.85,25,17.4,27,.04],[15.1,29.6,20.2,33.2,-.39],
 [20.5,24.5,22.7,26.25,-1.72],
 ...LOOM_LOW_CAPS,
].map(Object.freeze);
export const HUB_FALL_Y=Math.min(...HUB_PLATFORMS.map(a=>a[4]))-3.2;
export const HUB_WING_ANCHORS=[[17,1],[1,17],[33,17]];
export function hubSurfaceAt(x,z){
 for(const [i,[l,t,r,b,y]] of HUB_PLATFORMS.entries())if(loomRockSupported(i,x-l,z-t,r-l+1,b-t+1))return y;
 return null;
}
export function hubSupported(x,z){return hubSurfaceAt(x,z)!==null;}
export function paintLoomMap(ctx,t){
 const colors=["#718493","#a2adb2","#c8c8be"];
 for(const [i,[l,z,r,b,y]] of HUB_PLATFORMS.slice(0,-LOOM_LOW_CAPS.length).entries()){
  const w=r-l+1,d=b-z+1,outline=loomRockOutline(i);
  ctx.fillStyle=colors[y<-.35?0:y>.25?2:1];
  ctx.beginPath();
  for(const [j,[u,v]] of outline.entries())ctx[j?"lineTo":"moveTo"]((l+(u+.5)*w)*t,(z+(v+.5)*d)*t);
  ctx.closePath();ctx.fill();
 }
}
export function checkTrialHubLanding(g){
 const s=g.scene,p=g.player;
 if(!s?.essenceTrialHub||p.testFlight||p.devFlying||g.dying)return false;
 const x=p.x/s.tileSize,z=p.y/s.tileSize;
 if(!p.parkourFallDone){
  if(!p.jumpActive&&hubSupported(x,z)&&hubSupported(x-.19,z)&&hubSupported(x+.19,z)&&hubSupported(x,z-.19)&&hubSupported(x,z+.19))p.trialSafe={x:p.x,y:p.y};
  return false;
 }
 p.stats.health=Math.max(0,p.stats.health-2);
 if(p.stats.health===0){g.defeated();return true;}
 p.x=p.trialSafe?.x??17.5*s.tileSize;p.y=p.trialSafe?.y??17.5*s.tileSize;
 resetJump(p);p.motionScene=null;p.moving=false;p.sprinting=false;
 g.clearKeys();g.notify('The current sweeps you back to solid stone.');g.audio.playEffect('hurt');return true;
}
export function installTrialLayout(world,arrival,propsForWing=()=>[],tileForWing=(_i,_x,_z,t)=>t){
 world.interiors??={};world.returnPoints??={};world.monsters??={};
 guardians.forEach((v,i)=>world.monsters[TRIAL_GUARDIANS[i]]={...base,...v});
 const create=(id,name,w,h,spawn,tiles,props,enemies)=>{const s=roomScene(world,{id,name,width:w,height:h,spawn,exit:spawn,tiles,props,enemies},id,'outside',arrival,true);s.devRoom=false;s.essenceTrial=true;s.enemies=[];world.interiors[id]=s;world.returnPoints[id]={...arrival};return s;};
 const hub=create(TRIAL_HUB,'The Loom of Winds',35,35,{x:17,y:17},Array.from({length:35},()=>'.'.repeat(35)),[],[]);
 hub.essenceTrialHub=true;hub.parkourSupports=hubSupported;hub.parkourSurfaceAt=hubSurfaceAt;hub.parkourFallY=HUB_FALL_Y;hub.essenceTrialIndex=-1;
 hub.portals=[...HUB_WING_ANCHORS.map(([x,y],i)=>portal(x,y,trialWingId(i),{essenceTrialWing:i,label:'Enter '+TRIAL_NAMES[i],arcaneRotation:[2,1,3][i]}))];
 return TRIAL_NAMES.map((name,i)=>{const tiles=Array.from({length:24},(_,z)=>Array.from({length:24},(_,x)=>tileForWing(i,x,z,x===0||z===0||x===23||z===23?['k','a','c'][i]:'.')).join(''));
 const s=create(trialWingId(i),name,24,24,{x:12,y:19},tiles,propsForWing(i),[{monster:TRIAL_GUARDIANS[i],x:12,y:15}]);s.essenceTrialIndex=i;
 const [x,y]=HUB_WING_ANCHORS[i];s.portals=[portal(12,21,TRIAL_HUB,{arrival:{x,y},essenceTrialReturn:true,essenceTrialReturnFrom:i,label:'Return to the Loom of Winds',arcaneRotation:2})];
 return s;});
}
export function drawTrialWorld(add,w){
 if(w.essenceTrialHub){
  for(const [i,[l,t,r,b,y]] of HUB_PLATFORMS.entries())drawLoomRock(add,i,l,t,r-l+1,b-t+1,y);
  // Distant silhouettes sit below the cloud line; they're not false landings.
  for(const [i,[x,z,w,d,y]] of [[-8,6,7,6,-8],[20,-11,10,6,-6],[39,4,8,11,-9],[44,24,7,8,-7],[27,37,9,7,-10],[-10,27,8,11,-8],[7,35,7,4,-7]].entries())drawLoomRock(add,i+2,x,z,w,d,y,true);
  // Distant island fields read as a separate layer through the atmospheric fog.
  for(let i=0;i<43;i++){
   const a=i*2.399963,r=32+(i*17%46),cx=17.5+Math.cos(a)*r,cz=17.5+Math.sin(a)*r;
   const width=2.1+i%6,depth=2+i%5;
   const y=i%5===0?3+(i%7)*1.1:i%4===0?-1+(i%3)*1.5:-7-(i%8)*.72;
   drawLoomRock(add,i+2,cx-width/2,cz-depth/2,width,depth,y,true);
  }
  for(const {fairyX:x,fairyZ:z,y,index} of LOOM_LOW_ENDS){
   const c=[0xffd9a3,0xa2eddb,0xded0ff,0x9fdefc][index];
   add("rock-4",0x718391,x,y+.085,z,.36,.20,.36);
   add("glow-rock-4",c,x,y+.79,z,.14,.28,.14);
   add("rock-4",0xffead8,x,y+.98,z,.15,.15,.15);
   for(const side of [-1,1]){
    add("glow-rock-4",c,x+side*.16,y+.90,z+.01,.24,.095,.055,0,side*.52);
    add("glow-rock-4",c,x+side*.09,y+.69,z+.065,.14,.060,.049,0,-side*.31);
   }
  }
  for(let i=0;i<38;i++){
   const a=i*2.39996,r=8+(i*11)%25,x=17.5+Math.cos(a)*r,z=17.5+Math.sin(a)*r,y=-3.8-(i%9)*.94;
   add("rock-"+(1+i%6),i%3===0?0x7b819f:0x515e7d,x,y,z,.26+i%4*.25,.38+i%6*.20,.32+i%5*.21,a,a*.21);
  }
  return;
 }
 const index=w.essenceTrialIndex,c=[0xffa96d,0x76dccc,0xc69bff][index]??0xa9bfd0;
 const floors=[[0x524b50,0x635756,0x6e5e59],[0x647f95,0x7897a6,0x8ca8b1],[0x665467,0x725d6c,0x7d6770]][index];
 const metal=[0xa17b68,0x709d9f,0xa38bb6][index];
 // Close-laid stone on a shared collision plane. Small joints take light without
 // introducing false steps around the arena, puzzles, or thin gate openings.
 for(let z=1;z<=22;z++)for(let x=1;x<=22;x++){
  const j=((x*31+z*37)>>>0)%11,col=floors[j<4?0:j<8?1:2];
  add('box',col,x+.5,.002,z+.5,.984,.007,.984);
  if((z===2||z===21)&&(x<8||x>16)||x===2||x===21)add('box',metal,x+.5,.008,z+.5,.86,.012,.045);
 }
 drawWingInterior(add,w);
 drawArchiveArchitecture(add,w);
 // Inlaid rings rendered as thin segments, not luminous paint covering the floor.
 for(const [j,radius] of [2.59,2.95].entries()){
  const segs=44;
  for(let k=0;k<segs;k++){
   const a=k*2*Math.PI/segs;
   add('box',j===0?metal:floors[2],12.5+Math.sin(a)*radius,.027+j*.002,15.5+Math.cos(a)*radius,.41,.012,j===0?.052:.075,-a);
  }
 }
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,r=2.72;
  add('box',c,12.5+Math.sin(a)*r,.031,15.5+Math.cos(a)*r,.14,.014,.14,a+Math.PI/4);
 }
}
// A cool cloud sea below a sparse, starry sky. Only the hub uses this layer.
export function trialSky(T){
 const material=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,fog:false,toneMapped:false,
  uniforms:{phase:{value:0}},
  vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`varying vec3 ray; uniform float phase;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
   return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
   void main(){
    vec3 v=normalize(ray);vec2 p=vec2(atan(v.z,v.x),v.y);
    vec3 col=mix(vec3(.45,.53,.67),vec3(.10,.20,.35),smoothstep(-.2,.75,v.y));
    float cloud=noise(p*vec2(7.,16.)+vec2(phase*.012,0.))*.66+noise(p*vec2(17.,27.)+vec2(0.,.45))*.25+noise(p*44.)*.09;
    float ribbons=smoothstep(.40,.74,cloud)*exp(-abs(v.y+.19)*3.6);
    col=mix(col,vec3(.75,.71,.83),ribbons*.85);
    vec2 grid=p*vec2(53.,67.);
    float star=pow(max(0.,1.-length(fract(grid)-.5)*3.5),3.)*step(.943,hash(floor(grid)));
    col+=star*.72*smoothstep(-.16,.44,v.y)*(1.-ribbons);
    float horizon=exp(-abs(v.y+.015)*7.);
    float sunrise=pow(.5+.5*dot(normalize(v.xz),normalize(vec2(-.85,-.25))),3.);
    col+=horizon*sunrise*vec3(.22,.126,.071);
    float threads=smoothstep(.70,.84,noise(p*vec2(8.,63.)+vec2(phase*.020,0.)))*exp(-abs(v.y+.23)*6.4);
    col+=threads*vec3(.09,.17,.19);
    float moon=length(v-normalize(vec3(.12,.31,-.96)));
    float disk=1.-smoothstep(.050,.052,moon);
    float shadow=1.-smoothstep(.049,.052,length(v-normalize(vec3(.140,.327,-.955))));
    col+=exp(-moon*21.)*vec3(.27,.24,.36)+disk*(1.-shadow)*vec3(.50,.48,.46);
    gl_FragColor=vec4(col,1.);
   }`
 });
 const mesh=new T.Mesh(new T.SphereGeometry(73,40,24),material);
 mesh.frustumCulled=false;mesh.renderOrder=-200;return mesh;
}
