import {TV_SETS,tvStandbyGlass,tvStateFor,tvStateKey} from "./tv-sets.js?v=session-power-1";
export const ROOM_TV_WIDTH=480,ROOM_TV_HEIGHT=270;
// CSS projective transform, taking an uncut player rectangle to four projected screen corners.
export function tvQuadTransform(q,width=ROOM_TV_WIDTH,height=ROOM_TV_HEIGHT){
 const [a,b,c,d]=q,dx=b.x-c.x,dy=d.x-c.x,ex=b.y-c.y,ey=d.y-c.y;
 const ax=a.x-b.x+c.x-d.x,ay=a.y-b.y+c.y-d.y,det=dx*ey-dy*ex;
 if(Math.abs(det)<1e-6)return null;
 const g=(ax*ey-dy*ay)/det,h=(dx*ay-ax*ex)/det;
 const values=[(b.x*(1+g)-a.x)/width,(b.y*(1+g)-a.y)/width,0,g/width,(d.x*(1+h)-a.x)/height,(d.y*(1+h)-a.y)/height,0,h/height,0,0,1,0,a.x,a.y,0,1];
 return values.every(Number.isFinite)?"matrix3d("+values.map(n=>n.toFixed(8)).join(",")+")":null;
}
export function tvProjectedSize(q){
 const [a,b,c,d]=q,dist=(p,r)=>Math.hypot(p.x-r.x,p.y-r.y);
 return {width:Math.min(dist(a,b),dist(d,c)),height:Math.min(dist(a,d),dist(b,c))};
}
export function worldTVSets(world,settings){
 if(!settings||!Object.keys(settings).length)return [];
 return [...(world.estateObjects??[]).flatMap(o=>o.furniture?[o.furniture]:[]),
  ...(world.furniture??[]).flatMap(o=>o.tvKind?[{...o,kind:o.tvKind,scene:world.id}]:[])]
  .filter(set=>Object.hasOwn(TV_SETS,set.kind??set.tvKind)&&tvStateFor(settings,set).on);
}
export function nearbyPoweredTV(sets,position,ground,blocks){
 let result=null,best=6;
 for(const set of sets){
  const screen=tvStandbyGlass(set,ground);if(!screen)continue;
  const dist=Math.hypot(position.x-screen.x,position.y-screen.y,position.z-screen.z);
  if(dist>best)continue;
  // Face direction does not affect audible range; intervening solid walls do.
  const steps=Math.max(2,Math.ceil(dist*5));
  let clear=true;
  for(let i=1;i<steps;i++){
   const t=i/steps;
   if(blocks(position.x+(screen.x-position.x)*t,position.y+(screen.y-position.y)*t,position.z+(screen.z-position.z)*t)){clear=false;break;}
  }
  if(clear){best=dist;result=set;}
 }
 return result;
}
const edgePad=4;
export function ambientTVProjection(w,sets,camera,point,width,height,ground,blocks){
 let best=null;
 for(const set of sets){
  const s=tvStandbyGlass(set,ground);if(!s)continue;
  const nx=Math.sin(s.yaw),nz=Math.cos(s.yaw),dx=camera.position.x-s.x,dz=camera.position.z-s.z,dist=Math.hypot(dx,dz);
  if(dist>6||nx*dx+nz*dz<Math.max(.2,dist*.45)||best&&dist>=best.dist)continue;
  // Conservative visibility: do not autoplay behind walls or underneath the HUD at screen edges.
  const corners=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>({x:s.x+u*s.width/2*nz,y:s.y+v*s.height/2,z:s.z-u*s.width/2*nx}));
  const quad=corners.map(p=>{const q=point.set(p.x,p.y,p.z).project(camera);return {x:(q.x+1)*width/2,y:(1-q.y)*height/2,z:q.z};});
  if(quad.some(q=>q.z<=-1||q.z>=1||q.x<edgePad||q.y<edgePad||q.x>width-edgePad||q.y>height-edgePad))continue;
  const size=tvProjectedSize(quad);if(size.width<55||size.height<36)continue;
  const transform=tvQuadTransform(quad);if(!transform)continue;
  const clear=corners.every(p=>{
   const q=camera.position,steps=Math.max(2,Math.ceil(dist*5));
   for(let i=1;i<steps;i++){
    const f=i/steps,x=q.x+(p.x-q.x)*f,y=q.y+(p.y-q.y)*f,z=q.z+(p.z-q.z)*f;
    if(blocks(x,y,z))return false;
    if((w.buildings??[]).some(b=>x>=b.x&&z>=b.y&&x<b.x+(b.width??1)&&z<b.y+(b.height??1)&&y<ground(x,z)+2.5))return false;
    if((w.estateObjects??[]).some(b=>b.building&&x>=b.x&&z>=b.y&&x<b.x+(b.w??1)&&z<b.y+(b.h??1)&&y<ground(x,z)+2.5))return false;
   }
   return true;
  });
  if(!clear)continue;
  const left=Math.min(280,width*.26),right=width-Math.min(300,width*.24),bottom=height-Math.min(130,height*.22);
  const unobscured=quad.every(p=>p.x>=left&&p.x<=right&&p.y>=Math.min(82,height*.16)&&p.y<=bottom);
  // The iframe keeps its full CSS layout viewport; perspective only draws it onto the TV.
  // Do not use the projected bounding box as the player's viewport. That restarts its
  // video when the camera backs up even though the whole player remains visible.
  best={set,dist,transform,full:unobscured};
 }
 return best;
}
const roomSlot=(world,set,channel)=>world.id+":"+tvStateKey(set)+":"+channel;
export class WorldTVScreen{
 constructor(host,{load=()=>import("./tv-room-broadcast.js?v=room-live-2-acted-scenes")}={}){
  this.host=host;this.load=load;this.slot=null;this.generation=0;
  this.visibility=()=>{if(document.hidden)this.clear();};document.addEventListener("visibilitychange",this.visibility);
  this.hostObserver=new MutationObserver(()=>{if(host.hidden)this.clear();});this.hostObserver.observe(host,{attributes:true,attributeFilter:["hidden"]});
 }
 clear(){
  clearTimeout(this.handoffTimer);this.generation++;this.slot=null;this.onSize=null;this.stop?.();this.stop=null;this.el?.remove();this.el=null;
 }
 dispose(){this.clear();this.hostObserver.disconnect();document.removeEventListener("visibilitychange",this.visibility);}
 // Moving an already attached stage atomically preserves the iframe's browsing context,
 // including playback and ads. appendChild would reload it; leave fallback to the room.
 takeStage(world,settings,projection,stage,{stop,until,requiresVisible}){
  if(!projection?.full||document.hidden||this.host.hidden||!stage.isConnected||typeof this.host.moveBefore!=="function")return false;
  const {set,transform}=projection,state=tvStateFor(settings,set);
  if(!state.on||until<=0)return false;
  try{this.host.moveBefore(stage,null);}catch{return false;}
  this.clear();
  this.el=stage;this.slot=roomSlot(world,set,state.channel);this.mode="full";this.stop=stop;
  stage.classList.add("rpg-world-tv-picture");stage.style.transform=transform;
  this.onSize=mode=>{if(requiresVisible&&mode!=="full")this.clear();};
  this.handoffTimer=setTimeout(()=>this.clear(),until);
  return true;
 }
 draw(world,settings,projection,nearby=null){
  if((!projection&&!nearby)||document.hidden||this.host.hidden){if(this.el)this.clear();return;}
  const set=projection?.set??nearby,transform=projection?.transform,mode=projection?(projection.full?"full":"small"):"away",state=tvStateFor(settings,set);
  if(!state.on){if(this.el)this.clear();return;}
  const key=roomSlot(world,set,state.channel);
  if(this.slot===key){
   if(transform&&this.el.style.transform!==transform)this.el.style.transform=transform;
   this.el.hidden=mode==="away";
   if(this.mode!==mode){this.mode=mode;this.onSize?.(mode);}
   return;
  }
  this.clear();this.onSize=null;this.slot=key;this.mode=mode;
  const el=document.createElement("div");el.className="rpg-world-tv-picture";
  el.setAttribute("aria-label","Live TV channel "+state.channel);
  el.hidden=mode==="away";if(transform)el.style.transform=transform;el.textContent="CH "+state.channel;this.host.append(el);this.el=el;
  const started=this.generation;
  void (this.module??=this.load()).then(({mountRoomBroadcast})=>{
   if(started!==this.generation||this.host.hidden||document.hidden)return;
   const media=mountRoomBroadcast(el,state.channel,this.mode);
   this.onSize=media.resize;this.stop=media.dispose;
  }).catch(()=>{this.module=null;if(started===this.generation)el.textContent="TV signal unavailable";});
 }
}
