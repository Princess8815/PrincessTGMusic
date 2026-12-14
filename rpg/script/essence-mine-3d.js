import {ESSENCE_CHESTS,ESSENCE_EXIT,ESSENCE_MAIN_SHELVES,ESSENCE_BLUE_SHELVES,ESSENCE_GOLD_SHELVES} from "./essence-mine-layout.js";

const JADE=[0x58a7a9,0x70c0c3,0x98e1d8,0x9cabc9],GOLD=[0xd99c50,0xf3cd7c,0xffda92,0xe5ac56];
const rock=(add,x,y,z,scale,bonus=false)=>{
 const shade=bonus?0x554348:0x414e67,vein=bonus?GOLD:JADE;
 add("rock-6",shade,x,y+.35*scale,z,1.25*scale,.82*scale,1.01*scale,.21);
 for(const [i,dx,dy,dz,a] of [[0,-.35,.59,.09,.52],[1,.10,.78,.01,.74],[2,.41,.44,.04,.50],[3,.12,.36,.33,.36]]){
  add("rock-"+(i+1),vein[i],x+dx*scale,y+dy*scale,z+dz*scale,.22*scale,a*scale,.23*scale,i*.75,i*.12-.35);
 }
};
export function drawRuneOreBoulder(add,x,y,z){rock(add,x,y,z,1.17);}
export function drawEssenceCavern(add,w,height){
 const first=ESSENCE_MAIN_SHELVES[0],base=height(first[0]+.5,first[1]+.5);
 add("box",0x141427,w.width*.5,base-3.7,w.height*.5,w.width,.34,w.height);
 const trails=[
  [ESSENCE_MAIN_SHELVES,0x546982,0x7da5b3,JADE],
  [ESSENCE_BLUE_SHELVES,0x444d70,0x8797ce,[0x7889da,0xa0adec,0xb4bffa,0x8491bf]],
  [ESSENCE_GOLD_SHELVES,0x665144,0xc19358,GOLD],
 ];
 for(const [shelves,cap,rim,stones] of trails)for(const [i,[x,z,a,b]] of shelves.entries()){
  const cx=x+a/2,cz=z+b/2;
  add("box",0x343e57,cx,base-.43,cz,a,.85,b);
  add("box",cap,cx,base-.055,cz,a,.11,b);
  for(const [u,v,ww,dd] of [[cx,z+.09,a-.12,.11],[cx,z+b-.09,a-.12,.11],[x+.09,cz,.11,b-.12],[x+a-.09,cz,.11,b-.12]]){
   add("box",rim,u,base-.014,v,ww,.03,dd);
  }
  for(const side of [-1,1]){
   const u=cx+side*(a*.5-.29),v=cz+.22;
   add("rock-4",0x30384a,u,base-.82,v,.90,1.24,1.20,i+side);
   add("rock-2",stones[(i+side+4)%4],u,base+.19,v,.17,.46,.15,side*1.2,side*.42);
  }
 }
 for(const side of [-1,1])for(let z=1;z<w.height;z+=2){
  const x=(side<0?0: w.width)+side*.28,y=base-2.1;
  add("rock-"+(1+z%7),z%4===1?0x313751:0x2a3045,x,y,z,2.4,7.0,3.25,z*.73);
  if(z%4===1)add("rock-3",JADE[z%4],x-side*.87,y+.10,z+.32,.50,1.75,.52,z*.16,side*.33);
 }
 const x=ESSENCE_EXIT.x+.5,z=ESSENCE_EXIT.y+.45;
 add("box",0x27314c,x,base+.014,z,1.08,.04,.90);
 for(const side of [-1,1])add("rock-2",JADE[2],x+side*.51,base+.35,z,.19,.69,.22,side*.5);
}
export function updateEssenceArt(view,w,place){
 const entity=(key,build,x,z,y=0)=>{
  const group=view.entity("essence:"+key,"construction-readout",{},"");
  if(!group.userData.essenceArt){group.userData.essenceArt=true;build((...args)=>view.piece(group,...args));}
  place(group,x,z,y);
 };
 const r=w.essenceRock,bonus=w.essenceBonus;
 if(r)entity("rock",add=>{add("cylinder",0x384866,0,.07,0,1.48,.14,1.48);rock(add,0,.14,0,1.19);},r.x,r.z,r.bob);
 if(bonus)entity("bonus",add=>rock(add,0,0,0,.61,true),bonus.x,bonus.z);
 for(const chest of ESSENCE_CHESTS){
  const opened=w.essenceOpenedChests?.includes(chest.id)??false;
  const lidColor={starter:0xa47d4e,blue:0x606da0,gold:0xb18343}[chest.id];
  const trim={starter:0xe5bc71,blue:0xa4b7e9,gold:0xffce73}[chest.id];
  entity(chest.id+":"+(opened?"open":"closed"),add=>{
   add("box",0x6c5038,0,.15,0,.72,.30,.45);
   const lid=add("box",lidColor,0,opened?.44:.31,opened?-.18:0,.73,.12,.45);
   if(opened)lid.rotation.x=-1.08;
   for(const a of [-.27,.27])add("box",trim,a,.16,.216,.061,.31,.038);
   add("box",trim,0,.22,.241,.13,.12,.04);
  },chest.x,chest.z);
 }
}
