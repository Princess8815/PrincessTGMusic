import {COACH,coachLayout} from "./passenger-coach-layout.js?v=clear-aisle-1-boarding-solid-1";

import {FURNITURE} from "./construction.js";
import {canOccupy} from "./world.js?v=reward-art-1-catalog-art-2-pc-art-3-rail-pass-1-clear-aisle-1-boarding-solid-1-vestibule-scale-1-extra-trains-1";
import {groundHeight,walkHeight} from "./landscape-3d.js?v=vestibule-scale-1-extra-trains-1";
const facingNames=["down","left","up","right"],yawFor={down:Math.PI,left:-Math.PI/2,up:0,right:Math.PI/2};
const MAX_REACH=1.20;
const layouts={
 chair:[0,.01,.475],bench:[0,.01,.475],armchair:[0,.06,.43],
 sofa:[-.155,.07,.43,.155,.07,.43]
};
function layout(name){
 if(/sofa/i.test(name))return layouts.sofa;
 if(/armchair/i.test(name))return layouts.armchair;
 if(/garden bench|stone seat/i.test(name))return layouts.bench;
 if(/chair/i.test(name))return layouts.chair;
 return null;
}
function furnitureSeats(w){
 const result=[];
 const add=(o,def,rotation,placed)=>{
  const name=def?.name??o.type;
  const offsets=layout(name);if(!offsets)return;
  const width=placed?o.w:o.width,depth=placed?o.h:o.height;
  const a=-rotation*Math.PI/2,cos=Math.cos(a),sin=Math.sin(a),r=((rotation%4)+4)%4;
  for(let i=0;i<offsets.length;i+=3){
   const dx=offsets[i]*(def?.w??width??1),dz=offsets[i+1]*(def?.h??depth??1);
   result.push({x:o.x+(width??1)/2+cos*dx+sin*dz,z:o.y+(depth??1)/2-sin*dx+cos*dz,height:offsets[i+2],facing:facingNames[r],scene:w,source:o,label:name,
    signature:[o.x,o.y,rotation].join(",")});
  }
 };
 for(const o of w.estateObjects??[])if(o.furniture)add(o,FURNITURE[o.furniture.kind],o.furniture.rotation??0,true);
 for(const o of w.furniture??[])add(o,null,o.rotation??0,false);
 if(w.railCar)for(const {x,z} of coachLayout(w.width,w.height).seats)result.push({x,z,height:COACH.seatHeight,facing:"up",scene:w,label:"Train seat"});
 return result;
}
const cache=new WeakMap();
function seats(w){
 let a=cache.get(w);
 if(!a||a.rev!==w.assetRevision||a.estate!==w.estateObjects||a.placed!==w.furniture){a={rev:w.assetRevision,estate:w.estateObjects,placed:w.furniture,rows:furnitureSeats(w)};cache.set(w,a);}
 return a.rows;
}
export function nearestSeat(g){
 const w=g.scene,p=g.player;
 if(!w||!p||p.chairSeat||p.mount||p.climb||p.jumpActive||p.swimY!=null||p.devEditing||p.testFlight||g.doorTravel||g.dying||(!w.railCar&&g.railRide)||g.railRide?.arrived||g.combat?.hostile?.()||g.combat?.drawnMelee?.()||g.combatLoadouts?.active)return null;
 const t=w.tileSize,x=p.x/t,z=p.y/t;
 let nearest=null,best=MAX_REACH;
 for(const q of seats(w)){
  const d=Math.hypot(q.x-x,q.z-z);if(d>=best)continue;
  // Never snap to a seat on a different level (or over nearby walls).
  if(Math.abs(groundHeight(w,q.x,q.z)-walkHeight(w,x,z))>.45)continue;
  const dX=q.x-x,dZ=q.z-z,n=Math.hypot(dX,dZ),stop=Math.max(0,1-.72/Math.max(.001,n));
  if(stop>0&&!canOccupy(w,(x+dX*stop)*t,(z+dZ*stop)*t,1,{terrainSlopes:true}))continue;
  nearest=q;best=d;
 }
 return nearest;
}
export function sitOnChair(g){
 const p=g.player;if(!p)return false;
 if(p.chairSeat)return standFromChair(g);
 if(g.paused?.())return false;
 const q=nearestSeat(g),w=g.scene,t=w?.tileSize,r=p.radius??11;
 if(!q||!canOccupy(w,p.x,p.y,r,{terrainSlopes:true}))return false;
 g.workQueue?.cancel?.("");g.clearKeys?.();
 p.chairSeat={...q,origin:{x:p.x,y:p.y,mapId:p.mapId,facing:p.facing,stationTunnel:!!p.stationTunnel}};
 Object.assign(p,{x:q.x*t,y:q.z*t,facing:q.facing,sprinting:false,moving:false,needsRecovery:false,recoveryRoute:null,recoveryAnchor:null,attackAnim:null,weaponSheathed:true});
 if(g.railRide){g.railRide.seated=true;p.railSeated=true;}
 if(g.renderer?.firstPersonActive)g.renderer.yaw=yawFor[q.facing];
 g.audio?.playEffect?.("interact");return true;
}
export function standFromChair(g,quiet=false){
 const p=g.player,q=p?.chairSeat;
 if(!q)return false;
 const w=g.scene,t=q.scene.tileSize,r=p.radius??11;
 if(w===q.scene&&p.mapId===q.origin.mapId&&Math.hypot(p.x/t-q.x,p.y/t-q.z)<.20){
  const points=[q.origin];
  for(const d of [.85,1.25])for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]])points.push({x:(q.x+dx*d)*t,y:(q.z+dz*d)*t});
  const land=points.find(a=>canOccupy(w,a.x,a.y,r,{terrainSlopes:true})&&Math.abs(walkHeight(w,a.x/t,a.y/t)-groundHeight(w,q.x,q.z))<=.55);
  if(!land){if(!quiet)g.notify?.("No room to stand here.");return true;}
  p.x=land.x;p.y=land.y;
 }
 p.chairSeat=null;p.railSeated=false;if(g.railRide)g.railRide.seated=false;
 p.moving=false;p.needsRecovery=false;g.clearKeys?.();
 if(!quiet)g.audio?.playEffect?.("interact");return true;
}
export function syncChairSeat(g){
 const p=g.player,q=p?.chairSeat;if(!q)return;
 const w=g.scene,t=q.scene.tileSize;
 if(w!==q.scene||p.mapId!==q.origin.mapId||Math.hypot(p.x/t-q.x,p.y/t-q.z)>=.20){
  p.chairSeat=null;p.railSeated=false;if(g.railRide)g.railRide.seated=false;return;
 }
 const current=q.source&&!(w.estateObjects??[]).includes(q.source)&&!(w.furniture??[]).includes(q.source);
 if(current||q.source&&q.signature!==[q.source.x,q.source.y,q.source.furniture?.rotation??q.source.rotation??0].join(",")||g.combat?.hostile?.()||g.developer?.active)standFromChair(g,true);
}
