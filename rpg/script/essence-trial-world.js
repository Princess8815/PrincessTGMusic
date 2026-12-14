import {drawWingInterior} from "./essence-wing-art.js";
export {buildTrialGuardian,animateTrialGuardian} from "./rune-guardian-rig.js";
import {roomScene} from './dev-rooms.js';
import {resetJump} from './player-motion.js';
export const TRIAL_HUB='essence-trial-hub';
export const TRIAL_GUARDIANS=['rune_guardian','rune_guardian_gale','rune_guardian_prism'];
export const TRIAL_NAMES=['The Iron Causeway','The Chromatic Vault','The Shifting Archive'];
export const trialWingId=i=>'essence-trial-'+(i+1);
const portal=(x,y,target,more={})=>({x,y,target,arcaneAltar:'air',arcaneExit:true,...more});
const base={attack:11,strength:4,defense:2,maxHealth:8,maxHit:1,cooldown:5100,respawn:600000,speed:52,aggroRange:115,appearance:'golem',aggressive:true};
const guardians=[{name:'Iron Rune Guardian',color:'#efaa6e',trialModel:0,specials:['hammer_swing']},{name:'Gale Rune Guardian',color:'#71e4df',trialModel:1,trialReach:5,damageType:'ranged',specials:['arrow_volley']},{name:'Prism Rune Guardian',color:'#b997ff',trialModel:2,trialReach:6,damageType:'magic',specials:['fire_blast','cross_beam']}];
export const HUB_PLATFORMS=[[14,14,20,20],[16,11,18,12],[14,8,16,9],[15,4,19,6],[16,1,18,2],[11,16,12,18],[7,18,9,20],[4,15,5,18],[1,15,2,19],[22,16,23,18],[25,18,27,20],[29,16,30,18],[32,15,33,19],[16,22,18,23],[14,25,16,27],[16,30,18,33],[11,10,12,11],[24,11,25,12],[21,25,22,26]];
export const HUB_WING_ANCHORS=[[17,2],[2,17],[32,17]];
export function hubSupported(x,z){return HUB_PLATFORMS.some(([l,t,r,b])=>x>=l&&x<=r+1&&z>=t&&z<=b+1);}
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
 hub.essenceTrialHub=true;hub.parkourSupports=hubSupported;hub.essenceTrialIndex=-1;
 hub.portals=[...HUB_WING_ANCHORS.map(([x,y],i)=>portal(x,y,trialWingId(i),{essenceTrialWing:i,label:'Enter '+TRIAL_NAMES[i],arcaneRotation:[2,1,3][i]})),portal(17,32,'essence-mine',{essenceTrialGate:true,label:'Enter the Rune Essence Dungeon',arcaneRotation:0}),portal(17,19,'outside',{arrival:{...arrival},essenceTrialExit:true,label:'Return to Vey',arcaneRotation:2})];
 return TRIAL_NAMES.map((name,i)=>{const tiles=Array.from({length:24},(_,z)=>Array.from({length:24},(_,x)=>tileForWing(i,x,z,x===0||z===0||x===23||z===23?['k','a','c'][i]:'.')).join(''));
 const s=create(trialWingId(i),name,24,24,{x:12,y:19},tiles,propsForWing(i),[{monster:TRIAL_GUARDIANS[i],x:12,y:15}]);s.essenceTrialIndex=i;
 const [x,y]=HUB_WING_ANCHORS[i];s.portals=[portal(12,21,TRIAL_HUB,{arrival:{x,y},essenceTrialReturn:true,essenceTrialReturnFrom:i,label:'Return to the Loom of Winds',arcaneRotation:2})];
 return s;});
}
export function drawTrialWorld(add,w){
 if(w.essenceTrialHub){
  for(const [i,[l,t,r,b]] of HUB_PLATFORMS.entries()){
   const x=(l+r+1)/2,z=(t+b+1)/2,dx=r-l+1,dz=b-t+1;
   add('box',0x4c496f,x,-.125,z,dx,.25,dz);
   for(let a=l;a<=r;a++)for(let q=t;q<=b;q++){
    const d=((a*31+q*17)>>>0)%7,col=[0xa29daf,0x8d8ca2,0xa5a6b7,0xac9eb8,0x838398,0x928da6,0xa1a0b3][d];
    add('box',col,a+.5,-.042,q+.5,.965,.085,.964);
    if(a===l||a===r||q===t||q===b)add('box',0x635a81,a+.5,-.065,q+.5,.98,.14,.98);
    if((a===l||a===r)&&(q===t||q===b)){add('rock',0x48436b,a+.5,-.77,q+.5,.98,1.35+d*.11,.98,d*.86);add('box',0x9f86b8,a+.5,-.285,q+.5,.68,.07,.67);}
   }
   add('cone',0x3a395d,x,-.72,z,dx*.74,1.22,dz*.74,0,Math.PI);
   add('cone',i%2?0x75c6ce:0xbda0dc,x,-1.25,z,.34,.80,.34,i*.77,Math.PI);
   if(i===0)for(let a=0;a<3;a++)add('ring',[0xbecfee,0xdbc5ec,0x6ba4b7][a],x,.013+a*.003,z,2.5+a*1.05,2.5+a*1.05,1,0,0,-Math.PI/2);
  }
  for(let i=0;i<54;i++){
   const a=i*2.39996,r=8+(i*11)%23,x=17.5+Math.cos(a)*r,z=17.5+Math.sin(a)*r,y=-3.5-(i%8)*.81;
   add('rock',i%3===0?0x5e5780:0x414361,x,y,z,.31+i%4*.27,.43+i%6*.17,.42+i%5*.17,a,a*.21);
   if(i%4===0)add('glow-ball',0x7dbdc8,x,y+.48,z,.10,.10,.10);
  }
  for(const [i,[x,z]] of HUB_WING_ANCHORS.entries()){
   const color=[0xf2a56f,0x64edd2,0xd0aaff][i];
   for(const side of [-1,1]){const xx=i===0?x+.5+side*.89:x+.5,zz=i===0?z+.5:z+.5+side*.89;add('cylinder',0x5b527e,xx,.53,zz,.23,1.05,.23);add('glow-ball',color,xx,1.07,zz,.16,.16,.16);}
  }
  return;
 }
 const index=w.essenceTrialIndex,c=[0xffa96d,0x76dccc,0xc69bff][index]??0xa9bfd0;
 const floors=[[0x6c5d5b,0x756663,0x7b6760],[0x546072,0x596a7f,0x606c7f],[0x61546e,0x6a5d79,0x746883]][index];
 const metal=[0xa17b68,0x709d9f,0xa38bb6][index];
 // Close-laid stone on a shared collision plane. Small joints take light without
 // introducing false steps around the arena, puzzles, or thin gate openings.
 for(let z=1;z<=22;z++)for(let x=1;x<=22;x++){
  const j=((x*31+z*37)>>>0)%11,col=floors[j<4?0:j<8?1:2];
  add('box',col,x+.5,.002,z+.5,.984,.007,.984);
  if((z===2||z===21)&&(x<8||x>16)||x===2||x===21)add('box',metal,x+.5,.008,z+.5,.86,.012,.045);
 }
 drawWingInterior(add,w);
 // The high beams frame the three wing halls.
 for(const [i,z] of [3,11.5,22].entries()){
  if(index===2&&i===1)continue;
  for(const x of [3.0,21.0]){
   add('box',floors[0],x,1.46,z,.78,2.92,.94);
   for(const y of [.22,2.45,2.9])add('box',metal,x,y,z,.89,.10,1.02);
   add('glow-ball',c,x,2.72,z,.14,.14,.14);
  }
  for(let j=0;j<12;j++){const a=j*Math.PI/12,b=(j+1)*Math.PI/12,x=12+9*Math.cos(a),y=2.85+1.62*Math.sin(a),nx=12+9*Math.cos(b),ny=2.85+1.62*Math.sin(b);add('box',floors[i%floors.length],(x+nx)/2,(y+ny)/2,z,Math.hypot(nx-x,ny-y)+.08,.34,.47,0,Math.atan2(ny-y,nx-x));}
 }
 for(let i=0;i<3;i++)add('ring',i===1?c:0x766e80,12.5,.023+i*.002,15.5,5.4+i*.54,5.4+i*.54,1,0,0,-Math.PI/2);
 for(const x of [9.1,15.9])for(const z of [12.6,18.6]){
  add('cylinder',0x3d364a,x,.32,z,.44,.64,.44);
  add('cone',0x6e627f,x,.74,z,.36,.32,.36);
  add('glow-ball',c,x,.86,z,.14,.14,.14);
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
    vec3 col=mix(vec3(.30,.25,.40),vec3(.075,.086,.19),smoothstep(-.2,.75,v.y));
    float cloud=noise(p*vec2(7.,16.)+vec2(phase*.012,0.))*.66+noise(p*vec2(17.,27.)+vec2(0.,.45))*.25+noise(p*44.)*.09;
    float ribbons=smoothstep(.40,.74,cloud)*exp(-abs(v.y+.19)*3.6);
    col=mix(col,vec3(.52,.47,.66),ribbons*.64);
    vec2 grid=p*vec2(53.,67.);
    float star=pow(max(0.,1.-length(fract(grid)-.5)*3.5),3.)*step(.943,hash(floor(grid)));
    col+=star*.72*smoothstep(-.16,.44,v.y)*(1.-ribbons);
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
