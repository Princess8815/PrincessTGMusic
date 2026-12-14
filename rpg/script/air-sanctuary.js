import {resetJump} from "./player-motion.js";
import {drawAltarStone} from "./altar-stone-art.js";
// Whisperwind's route and scenery share one pattern, so the engraved path
// always passes through real openings rather than pointing into a wall.
export const AIR_WIDTH=19,AIR_HEIGHT=23;
export const AIR_SPAWN={x:9,y:20},AIR_EXIT={x:9,y:21},AIR_CENTER={x:9,y:4};
export const AIR_WINDBREAKS=[
 {z:16,from:3,to:13,gap:6},
 {z:12,from:5,to:15,gap:11},
 {z:8,from:3,to:13,gap:7}
];
export const AIR_GAPS=Object.freeze([
 {start:18,end:19,x:7}, {start:14,end:15,x:7}, {start:9,end:11,x:8}
].map(Object.freeze));
export const AIR_PATH=[
 [9,20],[9,19],[7,19],[7,17],[7,15],[7,13],[12,13],[12,11],[8,11],[8,8],[8,6],[9,6],[9,4]
];
export const airGapAt=(x,z)=>x>=1&&x<AIR_WIDTH-1&&AIR_GAPS.some(g=>z>=g.start&&z<g.end);
// The ridge is a trial, not a lethal dungeon. Wind catches a fall and drops
// the player back at the entrance; even 1 HP is enough to retry.
export function checkAirLanding(game){
 const scene=game.scene,p=game.player;
 if(!scene.airSanctuary||p.jumpActive||p.climb||p.testFlight||p.devFlying)return false;
 const t=scene.tileSize;
 if(!airGapAt(p.x/t,p.y/t))return false;
 const x=(AIR_SPAWN.x+.5)*t,y=(AIR_SPAWN.y+.5)*t,damage=Math.min(2,Math.max(0,p.stats.health-1));
 resetJump(p);
 Object.assign(p,{x,y,motionX:x,motionY:y,recoveryAnchor:null,recoveryRoute:null,needsRecovery:false,terrainHazard:false,moving:false,sprinting:false,sliding:false});
 if(damage){
  p.stats.health-=damage;game.regenElapsed=0;
  const now=performance.now()/1000;
  p.damageFlash=now+.3;p.hitDisplay={hit:damage,start:now};
  game.audio?.playEffect("hurt");
 }
 game.clearKeys?.();
 game.notify("The wind caught you and sent you back to the start"+(damage?" (−"+damage+" HP).":"."));
 return true;
}
export function airSanctuaryTiles(){
 const cells=Array.from({length:AIR_HEIGHT},(_,z)=>Array.from({length:AIR_WIDTH},(_,x)=>x===0||z===0||x===AIR_WIDTH-1||z===AIR_HEIGHT-1?"l":"."));
 for(const {z,from,to,gap} of AIR_WINDBREAKS){
  for(let x=from;x<=to;x++)if(x<gap||x>gap+2)cells[z][x]="l";
 }
 return cells.map(row=>row.join(""));
}
const white=0xd5d9cf,shade=0x879f9c,ledge=0xaabbac,brass=0xa88a50,trace=0x7dcec4,deep=0x254b55,sea=0x488d8c;
const ts=(x,z)=>(Math.imul(x+29,1597334677)^Math.imul(z+9,3812015801))>>>0;
function band(add,color,x,y,z,r,segments,thick=.055){
 for(let i=0;i<segments;i++){
  const a=(i+.5)*Math.PI*2/segments;
  add("box",color,x+Math.cos(a)*r,y,z+Math.sin(a)*r,thick,thick,r*2*Math.tan(Math.PI/segments)*1.03,-a);
 }
}
function column(add,x,y,z,scale=1,broken=false){
 const at=(shape,c,dy,w,h,d,yaw=0)=>add(shape,c,x,y+dy*scale,z,w*scale,h*scale,d*scale,yaw);
 at("box",shade,.095,.81,.19,.81,Math.PI/4);
 at("cylinder",white,.24,.63,.17,.63);
 at("cylinder",white,broken?.67:1.05,.47,broken?.68:1.50,.47);
 if(broken){at("rock",ledge,1.01,.52,.23,.46,.28);return;}
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3;
  add("cylinder",ledge,x+Math.cos(a)*.23*scale,y+1.05*scale,z+Math.sin(a)*.23*scale,.045*scale,1.47*scale,.045*scale);
 }
 at("cylinder",brass,1.72,.51,.085,.51);
 at("cylinder",white,1.89,.61,.21,.61);
 at("box",ledge,2.04,.69,.12,.69,Math.PI/4);
}
function drawPool(add,x,z,y){
 add("box",shade,x,y+.035,z,1.74,.07,2.22);
 add("box",white,x,y+.091,z,1.59,.065,2.06);
 add("box",deep,x,y+.13,z,1.42,.024,1.89);
 add("box",sea,x,y+.143,z,1.27,.012,1.72);
 for(let i=0;i<6;i++){
  const u=x+(i%3-1)*.32;
  add("box",i%2?0x74b5af:0x569d9c,u,y+.153,z-.61+i*.236,.31,.007,.025,-.18+i*.033);
 }
}
export function drawAirSanctuary(add,scene,ground,near=()=>true){
 // Soft mountain silhouettes make the open roof read as a ridge shrine, not a blank room.
 for(const [x,z,w,h,d,c,turn] of [
  [2,-4,9,7,7,0x819ba4,.37],[8,-7,9,9,8,0x8ca7af,-.22],
  [17,-3,8,8,7,0x7895a2,.22],[-4,6,7,7,10,0x819da1,-.16],
  [23,4,8,7,8,0x78969e,.39],[-4,17,7,5,9,0x8ea6a5,.26]
 ])if(near(x,z,10))add("rock",c,x,-.7+h*.21,z,w,h,d,turn);
 const tiles=scene.tiles;
 for(let z=0;z<AIR_HEIGHT;z++)for(let x=0;x<AIR_WIDTH;x++){
  const u=x+.5,v=z+.5,seed=ts(x,z);
  if(!near(u,v))continue;
  const y=ground(u,v);
  if(airGapAt(u,v)){
   // The height used for jumps remains level; the wind and cliffs are drawn below it.
   add("box",0x557d90,u,y-2.28,v,1.02,.10,1.02);
   add("box",0x76a0aa,u,y-2.21,v,1.00,.025,.995);
   if(seed%3===0)add("rock",0x7b99a2,u,y-1.82,v,.84,.94,.82,seed%.27);
   continue;
  }
  if(tiles[z][x]==="#"){
   const boundary=z===0||z===AIR_HEIGHT-1||x===0||x===AIR_WIDTH-1;
   const h=boundary?.76:(.68+(seed%8)*.09);
   add("box",shade,u,y+.09,v,.998,.18,.998);
   add("box",seed%3===0?ledge:white,u,y+.15+h/2,v,.975,h,.89);
   add("box",ledge,u,y+h+.16,v,.99,.11,.95);
   if(seed%4===0)add("rock",shade,u,y+h+.20,v,.45,.25,.37,seed%.78);
   if(boundary&&seed%7===0)column(add,u,y,v,.82,seed%2===0);
  }else{
   add("box",shade,u,y-.058,v,1,.10,1);
   add("box",[0x9eaeb1,0xaababb,0xa4b3b2,0xb9c3b9,0xaebcb6][seed%5],u,y-.016,v,.978,.030,.978);
   if(seed%11===0){
    add("box",0x8eaa9f,u+.05,y+.001,v,.60,.002,.014,.38);
    add("box",0x8eaa9f,u+.17,y+.002,v+.15,.32,.002,.013,-.52);
   }
  }
 }
 for(const {start,end,x} of AIR_GAPS){
  for(const [z,direction] of [[start,-1],[end,1]]){
   const nearEdge=z+direction*.09;
   for(let u=1.5;u<AIR_WIDTH-1;u++){
    if(!near(u,nearEdge))continue;
    const y=ground(u,nearEdge),gold=Math.abs(u-x-.5)<=.5;
    add("box",ledge,u,y-.19,z+direction*.08,.99,.38,.15);
    add("box",gold?brass:shade,u,y+.011,nearEdge,.96,.031,.14);
    if(gold){
     add("glow-box",trace,u,y+.035,nearEdge+direction*.065,.45,.015,.045);
     for(const side of [-1,1])add("box",brass,u+side*.12,y+.031,z+direction*.46,.07,.035,.37,side*direction*.61);
    }
   }
  }
 }
 for(const [i,[x,z]] of AIR_PATH.entries()){
  if(!near(x+.5,z+.5))continue;
  const y=ground(x+.5,z+.5);
  add("cylinder",brass,x+.5,y+.016,z+.5,.30,.035,.30);
  add("box",trace,x+.5,y+.04,z+.5,.115,.025,.115,Math.PI/4);
  if(i<AIR_PATH.length-1){
   const [nx,nz]=AIR_PATH[i+1],dx=nx-x,dz=nz-z,angle=Math.atan2(dx,dz);
   const length=Math.hypot(dx,dz);
   for(let i=1;i<length*3;i++){
    const u=x+.5+dx*i/(length*3),v=z+.5+dz*i/(length*3),h=ground(u,v);
    if(airGapAt(u,v))continue;
    add("box",i%3?0x9a9470:trace,u,h+.015,v,.115,.022,.125,angle+Math.PI/4);
   }
  }
 }
 for(const [x,z] of [[2,6],[16,6],[2,20],[16,20]]){
  if(!near(x+.5,z+.5))continue;
  const u=x+.5,v=z+.5,y=ground(u,v);
  drawPool(add,u,v,y);column(add,u,y,v-1.25,.72,true);
  for(let i=0;i<4;i++){
   const dx=i%2?-.82:.88,dz=i*.46-.72;
   add("grass",i%2?0x557963:0x779c80,u+dx,y,v+dz,.53,.63,.53,i*.8);
  }
 }
 const x=AIR_CENTER.x+.5,z=AIR_CENTER.y+.5;
 if(!near(x,z))return;
 const y=ground(x,z);
 for(const side of [-1,1]){
  column(add,x+side*2.28,y,z-.62,1.26);
  column(add,x+side*2.72,y,z+1.68,.91,true);
 }
 add("cylinder",shade,x,y+.036,z,4.20,.08,4.20);
 add("cylinder",white,x,y+.105,z,3.78,.082,3.78);
 band(add,brass,x,y+.16,z,1.73,24,.047);
 band(add,trace,x,y+.16,z,1.37,24,.037);
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6;
  add("box",brass,x+Math.cos(a)*1.55,y+.161,z+Math.sin(a)*1.55,.20,.035,.065,-a);
 }
 drawAltarStone(add,{x,y:y+.15,z,color:0x89d4bf,scale:1.15});
}
export function updateAirFocus(view,scene,now){
 for(const {start,end} of AIR_GAPS){
  const gusts=view.entity("whisperwind:gust:"+start,"construction-readout",{},""),z=(start+end)/2;
  if(!gusts.userData.wind){
   gusts.userData.wind=true;
   for(let i=0;i<8;i++){
    const scale=.48+(i%4)*.13;
    const ribbon=view.piece(gusts,"box",i%3?0xb2d5dc:0xd0ebee,0,0,0,scale,.012,.027,0,0,"gloss");
    ribbon.castShadow=false;
   }
  }
  gusts.position.set(0,view.height(scene,9,z),z);
  for(let i=0;i<gusts.children.length;i++){
   const run=(now*(1.42+(i%3)*.24)+i*2.23+start)%15.5;
   const piece=gusts.children[i];
   piece.position.set(run+1.75,-.77+(i%4)*.23+Math.sin(run*.59+i)*.14,(i%4-1.5)*(end-start)*.115);
   if(piece.rotation)piece.rotation.z=Math.cos(run*.62+i)*.23;
  }
 }
 const group=view.entity("whisperwind:focus","construction-readout",{},"");
 if(!group.userData.airFocus){
  group.userData.airFocus=true;
  for(let i=0;i<3;i++)view.piece(group,"ball",0xa4dbcd,0,0,0,.021+i*.012,.021+i*.012,.021+i*.012,0,0,"emissive");
 }
 const x=AIR_CENTER.x+.5,z=AIR_CENTER.y+.5;
 group.position.set(x,view.height(scene,x,z)+1.35+Math.sin(now)*.08,z);
 for(let i=0;i<group.children.length;i++){
  const a=now*.4+i*2.094,r=.72+i*.045;
  group.children[i].position.set(Math.cos(a)*r,.13+i*.27+Math.sin(a*2)*.16,Math.sin(a)*r);
 }
}
