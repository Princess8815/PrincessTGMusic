import {TV_SETS} from "./tv-sets.js";

export function tvTuningPose(player,set,tileSize,ground=()=>0){
 const large=TV_SETS[set.kind],rot=((set.rotation??0)%4+4)%4,angle=-rot*Math.PI/2;
 if(!large||!tileSize)return null;
 const width=rot%2?large.h:large.w,depth=rot%2?large.w:large.h,cx=set.x+width/2,cz=set.y+depth/2,px=player.x/tileSize,pz=player.y/tileSize;
 const dx=cx-px,dz=cz-pz,distance=Math.hypot(dx,dz),fromFront=-dx*Math.sin(angle)-dz*Math.cos(angle);
 const [fx,fz]=({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]})[player.facing]??[0,1];
 if(distance>2.35||fromFront<.22||dx*fx+dz*fz<distance*.42)return null;
 const sx=cx+.27*Math.sin(angle),sz=cz+.27*Math.cos(angle);
 return {yaw:Math.atan2(sx-px,pz-sz),pitch:Math.atan2(ground(cx,cz)+large.screenY-ground(px,pz)-1.05,Math.hypot(sx-px,sz-pz)),distance};
}
export function nearbyTV(g){
 const p=g.player,t=g.world?.tileSize;
 if(!p||!t||p.mount)return null;
 let closest=null;
 function inspect(set){const pose=tvTuningPose(p,set,t);if(pose&&(!closest||pose.distance<closest.pose.distance))closest={set,pose};}
 for(const f of g.featureState?.construction?.furniture??[])if(f.scene===p.mapId&&Object.hasOwn(TV_SETS,f.kind))inspect(f);
 for(const f of g.scene?.furniture??[])if(f.tvKind)inspect({...f,kind:f.tvKind,scene:p.mapId});
 return closest;
}
export function openTelevisionOnDemand(g,tv){
 if(!tv||g.developer?.active||g.player?.mount||g.combat?.hostile?.())return false;
 if(g.loadingTelevision)return true;
 const scene=g.scene,player=g.player;
 g.loadingTelevision=true;
 void import("./television.js?v=tv-handoff-1-acted-scenes").then(({openTelevision})=>{
  if(g.active&&g.scene===scene&&g.player===player&&!g.paused()&&tvTuningPose(player,tv.set,g.world.tileSize))openTelevision(g,tv);
 },()=>g.notify?.("The TV couldn't load. Try it again.",true)).finally(()=>{g.loadingTelevision=false;});
 return true;
}
