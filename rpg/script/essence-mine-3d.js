const JADE=[0x58a7a9,0x70c0c3,0x98e1d8,0x9cabc9],GOLD=[0xd99c50,0xf3cd7c,0xffda92,0xe5ac56];
const rock=(add,x,y,z,scale,bonus=false)=>{
 const shade=bonus?0x554348:0x414e67,vein=bonus?GOLD:JADE;
 add("rock-6",shade,x,y+.35*scale,z,1.25*scale,.82*scale,1.01*scale,.21);
 for(const [i,dx,dy,dz,a] of [[0,-.35,.59,.09,.52],[1,.10,.78,.01,.74],[2,.41,.44,.04,.50],[3,.12,.36,.33,.36]]){
  add("rock-"+(i+1),vein[i],x+dx*scale,y+dy*scale,z+dz*scale,.22*scale,a*scale,.23*scale,i*.75,i*.12-.35);
 }
};
export function drawRuneOreBoulder(add,x,y,z){rock(add,x,y,z,1.17);}
export function updateEssenceArt(view,w,place){
 const entity=(key,build,x,z,y=0)=>{
  const group=view.entity("essence:"+key,"construction-readout",{},"");
  if(!group.userData.essenceArt){group.userData.essenceArt=true;build((...args)=>view.piece(group,...args));}
  place(group,x,z,y);
 };
 const r=w.essenceRock;
 if(r){
  const floor=w.parkourSurfaceAt;
  const base=floor?.(r.x,r.z)??0;
  const {a,b,e}=r.flight??{};
  const track=floor&&a?(floor(...a)??0)*(1-e)+(floor(...b)??0)*e:base;
  entity("rock",add=>rock(add,0,0,0,1.23),r.x,r.z,r.bob+track-base);
 }
 for(const bonus of w.essenceBonuses??[])entity("bonus-"+(bonus.id%3),add=>rock(add,0,0,0,.53,true),bonus.x,bonus.z);
 for(const chest of w.essenceChests??[]){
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
