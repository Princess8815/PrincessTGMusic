import {parkDistrictArt,parkClueArt} from "./theme-park-districts-3d.js?v=whole-park-1-normal-grade-1";
import {buildLawFountain,plantLawGarden} from "./law-garden-3d.js?v=law-garden-1-whole-park-1-normal-grade-1";
import {outdoorParkContains,PARK_LEVEL} from "./theme-park-world.js?v=boardwalk-access-1-axolotl-slidewheel-1";
// Art is built from the same tile-space path and mechanism samples used by the
// ride runtime, so the moving car and the rails don't drift apart.
import {PARK_RIDES,parkRideDock,parkRideMechanism,parkRidePose,parkRideTrack,AXOLOTL_SLIDE,axolotlSlideTube,axolotlSlideFlumes} from "./theme-park-rides.js?v=axolotl-slidewheel-1";

import {buildMidwayBooth,updateMidwayBooth} from "./theme-park-midway-3d.js?v=1";

const TAU=2*Math.PI,side=[-1,1],finite=(n,d=0)=>Number.isFinite(n)?n:d;
const theme={
 "star-coaster":[0x5360c8,0xffa23d,0xffed9c],
 "moon-wheel":[0x1c91a6,0xb6d9f5,0xffd573],
 "lily-carousel":[0xe85e8a,0x8fc54a,0xffdfa1],
 "willow-log-flume":[0x805b3e,0x83ad45,0x3ec9db],
 "rapids-rafts":[0xf28e28,0xffd45f,0x3ab2d1],
 "serpent-wheel-slide":[0x6744a2,0x24c7a6,0xfad56e],
};
const colors={frame:0x293753,cream:0xfcdfa4,wood:0xb98155,edge:0x556981,water:0x258ac8,foam:0xa0eafa};
const states=new WeakMap();
const center=(p)=>[p.x,p.y,p.z];
const p3=(x,y,z)=>({x,y,z});
const safe=(p)=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const trim=(n,a,b)=>Math.max(a,Math.min(n,b));

function art(view,parent){
 const T=view.T,rows=new Map(),owned=[],textures=[];
 const part=(type,c,x,y,z,w,h,d,ry=0,rz=0,finish="skin",rx=0,shadow=true)=>{
  if(!view.geo[type]||![x,y,z,w,h,d].every(Number.isFinite)||Math.min(w,h,d)<=0)return;
  const key=[type,c,finish,shadow].join(":");
  if(!rows.has(key))rows.set(key,{type,c,finish,shadow,items:[]});
  rows.get(key).items.push({x,y,z,w,h,d,ry,rz,rx});
 };
 const beam=(a,b,r,c,finish="metal",shadow=true)=>{
  if(!safe(a)||!safe(b))return;
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,len=Math.hypot(dx,dy,dz);
  if(len<.001)return;
  const key=["axis",c,finish,shadow].join(":");
  if(!rows.has(key))rows.set(key,{type:"cylinder",c,finish,shadow,items:[]});
  rows.get(key).items.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2,w:r,h:len,d:r,axis:[dx/len,dy/len,dz/len]});
 };
 const tube=(path,r,c,{closed=false,finish="gloss",facets=8,shadow=true}={})=>{
  const pts=path.filter(safe).map(p=>new T.Vector3(...center(p)));
  if(pts.length<2)return;
  if(closed&&pts[0].distanceTo(pts.at(-1))<.001)pts.pop();
  const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts,closed,"centripetal"),Math.min(220,Math.max(10,pts.length*2)),r,facets,closed);
  const m=new T.Mesh(g,view.material(c,finish));m.castShadow=shadow;m.receiveShadow=true;parent.add(m);owned.push(g);
 };
 const label=(text,pos,w,h,c,rotation=0)=>{
  part("box",c,pos.x,pos.y,pos.z,w,h,.12,rotation,0,"metal");
  if(typeof document==="undefined")return;
  const canvas=document.createElement("canvas");canvas.width=640;canvas.height=168;const ctx=canvas.getContext("2d");if(!ctx)return;
  ctx.fillStyle="#172941";ctx.fillRect(0,0,640,168);
  ctx.strokeStyle="#f5ca81";ctx.lineWidth=7;ctx.strokeRect(8,7,624,154);
  ctx.fillStyle="#fdf0d3";ctx.font="bold 59px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(text,320,84,600);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshBasicMaterial({map,toneMapped:false});
  const geo=new T.PlaneGeometry(w*.96,h*.91);
  const mesh=new T.Mesh(geo,mat);mesh.position.set(pos.x+Math.sin(rotation)*.065,pos.y,pos.z+Math.cos(rotation)*.065);
  mesh.rotation.y=rotation;parent.add(mesh);owned.push(geo);textures.push(map,mat);
 };
 const flush=()=>{
  const temporary=new T.Object3D(),up=new T.Vector3(0,1,0),axis=new T.Vector3();
  for(const {type,c,finish,shadow,items} of rows.values()){
   const mesh=new T.InstancedMesh(view.geo[type],view.material(c,finish),items.length);
   for(const [i,v] of items.entries()){
    temporary.position.set(v.x,v.y,v.z);temporary.scale.set(v.w,v.h,v.d);
    if(v.axis)temporary.quaternion.setFromUnitVectors(up,axis.set(...v.axis));else temporary.rotation.set(v.rx??0,v.ry??0,v.rz??0);
    temporary.updateMatrix();mesh.setMatrixAt(i,temporary.matrix);
   }
   mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=shadow;mesh.receiveShadow=true;mesh.computeBoundingSphere();
   parent.add(mesh);owned.push(mesh);
  }
  parent.dispose=()=>{for(const x of [...owned,...textures])x.dispose();};
 };
 return {part,beam,tube,label,flush,own:(...assets)=>owned.push(...assets)};
}
function parkState(view,scene){
 const saved=states.get(view)?.get(scene);
 return saved?.root.parent===view.staticRoot?saved:null;
}
function track(id,s,count=52){return (parkRideTrack(id,s,count)??[]).filter(safe);}
function fence(a,x,z,direction,length,y=0,c=colors.edge){
 const dx=Math.cos(direction),dz=-Math.sin(direction),n=Math.max(1,Math.round(length/1.5));
 for(let i=0;i<=n;i++){const q=length*(i/n-.5);a.part("cylinder",c,x+dx*q,y+.47,z+dz*q,.10,.94,.10);if(i===0||i===n)a.part("ball",colors.cream,x+dx*q,y+.94,z+dz*q,.14,.14,.14);}
 for(const h of [.38,.72])a.part("box",c,x,y+h,z,length,.066,.065,direction,0,"metal");
}
function stationArt(a,station,def){
 const {id,x,z}=station, yy=finite(station.baseY),[primary,accent,shine]=theme[id],dock=parkRideDock(id,station);
 const entry=dock?.entry??p3(x,yy,z+6),board=dock?.board??entry;
 const footprint=def.footprint??{width:15,depth:15};
 const at=finite(entry.z,z+footprint.depth/2+2),ax=finite(entry.x,x),y=finite(entry.y,yy);
 for(const s of side){
  const XX=ax+s*1.65;
  a.part("box",colors.frame,XX,y+.12,at,.45,.24,.45);
  a.part("cylinder",primary,XX,y+1.28,at,.22,2.4,.22,0,0,"metal");
  a.part("ball",shine,XX,y+2.55,at,.31,.31,.31,0,0,"emissive");
  a.part("box",accent,XX,y+.8,at+.27,.35,.20,.12);
  if(Number.isFinite(board.z))fence(a,x+s*3.55,(at+board.z)/2,Math.PI/2,Math.max(.9,Math.abs(at-board.z)-.6),y,primary);
 }
 a.label(def.name,p3(ax,y+2.23,at+.07),3.45,.66,accent);
 for(let i=0;i<5;i++)a.part("box",i%2?primary:accent,ax+(i-2)*.68,y+.045,at,.52,.075,1.86);
 const q=dock?.queue??[];
 for(let i=0;i<q.length;i++){
  if(!safe(q[i]))continue;
  a.part("cylinder",i%2?accent:primary,q[i].x,y+.028,q[i].z,.28,.056,.28);
 }
 for(const s of side)fence(a,x+s*(footprint.width/2+.10),z,Math.PI/2,footprint.depth,yy,colors.edge);
 const platformWidth= Math.min(4.8,footprint.width*.34);
 a.part("box",colors.wood,finite(board.x,x),yy+.07,finite(board.z,z),platformWidth,.15,1.65);
}
function offsetPath(points,amount,dy=0){
 return points.map((p,i)=>{
  const prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)],dx=next.x-prev.x,dz=next.z-prev.z;
  const l=Math.hypot(dx,dz)||1;return p3(p.x-dz/l*amount,p.y+dy,p.z+dx/l*amount);
 });
}
function coaster(a,s){
 const pts=track(s.id,s,56),[c,accent,shine]=theme[s.id];
 for(const sign of side)a.tube(offsetPath(pts,sign*.32,-.16),.076,c,{closed:true,finish:"metal"});
 a.tube(offsetPath(pts,0,-.35),.14,accent,{closed:true,finish:"metal"});
 for(let i=0;i<pts.length;i++){
  const p=pts[i],q=pts[Math.min(pts.length-1,i+1)],r=Math.atan2(q.x-p.x,q.z-p.z);
  a.part("box",colors.frame,p.x,p.y-.24,p.z,1.05,.11,.14,r,0,"metal");
  if(i%5||p.y<1.1)continue;
  for(const sign of side){
   const bx=p.x+Math.cos(r)*sign*.48,bz=p.z-Math.sin(r)*sign*.48;
   a.part("box",colors.edge,bx,.08,bz,.49,.16,.49);
   a.beam(p3(bx,.14,bz),p3(p.x+Math.cos(r)*sign*.24,p.y-.34,p.z-Math.sin(r)*sign*.24),.13,c);
  }
  a.part("ball",shine,p.x,p.y-.3,p.z,.16,.16,.16,0,0,"emissive");
 }
}
function stream(a,path,width,color,closed=false){
 if(path.length<2)return;
 const lowered=path.map(p=>p3(p.x,p.y-.28,p.z));
 // A low blue bed with two raised banks, including transition ramps.
 const dx=width*.53;
 for(let i=0;i<lowered.length-1;i++){
  const p=lowered[i],q=lowered[i+1],l=Math.hypot(q.x-p.x,q.z-p.z),r=Math.atan2(q.x-p.x,q.z-p.z);
  if(l<.05)continue;
  const x=(p.x+q.x)/2,y=(p.y+q.y)/2,z=(p.z+q.z)/2;
  a.part("box",color,x,y-.13,z,width,.18,l+.28,r,0,"gloss", -Math.atan2(q.y-p.y,l),false);
  if(i%3===0)a.part("box",colors.foam,x+Math.cos(r)*width*.19,y-.035,z,width*.25,.018,.14,r,0,"gloss",0,false);
  if(i%7===0&&y>1.1)for(const sign of side)a.beam(p3(x+Math.cos(r)*sign*dx,.12,z-Math.sin(r)*sign*dx),p3(x+Math.cos(r)*sign*dx,y-.2,z-Math.sin(r)*sign*dx),.115,colors.frame);
 }
 for(const sign of side)a.tube(offsetPath(lowered,sign*dx,.06),.14,colors.edge,{closed,finish:"metal"});
}
function waterRide(a,s){
 const pts=track(s.id,s,s.id==="rapids-rafts"?56:42);
 const log=s.id==="willow-log-flume",[primary,accent]=theme[s.id];
 stream(a,pts,log?1.22:2.2,log?colors.water:0x279fae,true);
 for(let i=0;i<pts.length;i+=9){
  const p=pts[i];if(p.y>1.15){
   a.part("box",primary,p.x,p.y*.38,p.z,.25,p.y*.76,.25,0,0,"wood");
   a.part("box",accent,p.x,p.y-.52,p.z,1.75,.15,.28);
  }
 }
 const drain=pts.reduce((a,b)=>b.y>a.y?b:a,pts[0]??p3(s.x,0,s.z));
 if(log){
  for(const sign of side)a.part("box",primary,drain.x+sign*.6,drain.y-.95,drain.z,.20,1.26,.22);
  a.part("box",accent,drain.x,drain.y-.38,drain.z,1.46,.12,.45);
  for(let j=0;j<4;j++)a.part("box",j%2?0x72d6e7:0xaeeef3,drain.x+(j-1.5)*.17,drain.y*.48,drain.z+.55,.115,Math.max(.18,drain.y*.73),.055,0,0,"gloss",-.13,false);
 }
 for(let i=0;i<6;i++){const t=i*TAU/6,r=log?4.4:4.9,x=s.x+Math.cos(t)*r,z=s.z+Math.sin(t)*r;a.part("ball",0x53675c,x,.28,z,.82,.59,.74);a.part("ball",0x61915f,x+.19,.55,z,.46,.44,.52);}
}
function circle(r,y=0,z=0,count=42){return Array.from({length:count},(_,j)=>p3(Math.cos(j*TAU/count)*r,Math.sin(j*TAU/count)*r+y,z));}
function slideWheel(view,s,a,parent,animated,start,themeColors){
 const T=view.T,[main,accent,shine]=themeColors;
 const yaw=s.yaw??0,c=Math.cos(yaw),k=Math.sin(yaw),ys=finite(s.baseY),r=4.95;
 const w=(xx,yy,zz)=>p3(s.x+xx*c+zz*k,ys+yy,s.z+zz*c-xx*k);
 for(const d of side){
  for(const u of side){
   const base=w(u*4.65,.23,d*5.38-2.05),top=w(0,6.12,d*4.65-2.05);
   a.part("box",colors.frame,base.x,base.y-.1,base.z,1.35,.35,1.25,yaw,0,"metal");
   a.beam(base,top,.49,main,"metal");
   a.beam(w(u*3.56,1.60,d*5.19-2.05),w(u*1.9,2.13,d*4.97-2.05),.16,accent,"metal");
  }
 }
 a.beam(w(0,6.12,-7.43),w(0,6.12,3.33),.38,colors.frame,"metal");
 const wheel=new T.Group();
 wheel.name="Axolotl Spinning Wheel Slide · rotating rotor";
 wheel.position.set(start.x,start.y,start.z);wheel.rotation.set(0,yaw,start.angle,"YXZ");parent.add(wheel);
 const aa=art(view,wheel);animated.set(s.id,{wheel,art:aa});
 // One open-ended, double-sided shell, with a different color assigned to
 // each section. The interior remains visible to a camera inside the flume.
 const route=new T.Curve();
 route.getPoint=(u,target=new T.Vector3())=>{const p=axolotlSlideTube(u);return target.set(p.x,p.y,p.z);};
 const segments=192,sides=14,g=new T.TubeGeometry(route,segments,AXOLOTL_SLIDE.tubeRadius,sides,false);
 const tint=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
 const palette=[0xc76da8,0x9664db,0x328fbb,0x4bbd9e,0xf0af58,0xcc579b].map(n=>new T.Color(n));
 const col=new T.Color();
 for(let i=0;i<=segments;i++){
  const t=i/segments*palette.length,n=Math.min(palette.length-1,Math.floor(t));
  col.copy(palette[n]).lerp(palette[Math.min(n+1,palette.length-1)],Math.max(0,(t-n-.72)/.28));
  if(i%19===0||i%19===1)col.multiplyScalar(.78);
  for(let j=0;j<=sides;j++)tint.setXYZ(i*(sides+1)+j,col.r,col.g,col.b);
 }
 g.setAttribute("color",tint);
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.37,metalness:.08,emissive:0x30457a,emissiveIntensity:.37});
 const flume=new T.Mesh(g,mat);flume.name="Axolotl wheel · enclosed raft flume";flume.receiveShadow=true;wheel.add(flume);aa.own(g,mat);
 // Twin structural rings are outside the rider flume's depth envelopes.
 for(const d of side){
  const zz=d*4.96;
  aa.tube(circle(r,0,zz,56),.145,d===1?accent:main,{closed:true,finish:"metal",shadow:false});
  for(let i=0;i<10;i++){
   const q=i*TAU/10,xx=Math.cos(q)*r,yy=Math.sin(q)*r;
   aa.beam(p3(0,0,zz),p3(xx,yy,zz),.125,main,"metal",false);
   aa.part("ball",i%2?shine:0xa4f2da,xx,yy,zz+d*.07,.16,.16,.16,0,0,"emissive",0,false);
  }
 }
 aa.part("cylinder",colors.frame,0,0,0,1.12,9.95,1.12,0,0,"metal",Math.PI/2,false);
 // Build the mascot's fin and gills into the front axle plate.
 const maskZ=5.20;
 aa.part("ball",0xf196bd,0,0,maskZ,1.65,1.18,.38,0,0,"gloss",0,false);
 aa.part("ball",0xffb5d0,0,-.25,maskZ+.12,1.04,.48,.26,0,0,"gloss",0,false);
 for(const d of side){
  aa.part("ball",0x242948,d*.34,.11,maskZ+.18,.18,.21,.13,0,0,"gloss",0,false);
  aa.part("ball",0xffeef5,d*.36,.15,maskZ+.242,.061,.061,.038,0,0,"gloss",0,false);
  for(let i=0;i<3;i++){
   aa.part("ball",i===1?0xce5098:0xe067ad,d*(.76+i*.04),.34-i*.30,maskZ-.02,.73,.23,.19,0,d*(.55-i*.40),"gloss",0,false);
  }
 }
 aa.part("ball",0x63375a,0,-.22,maskZ+.235,.16,.053,.04,0,0,"gloss",0,false);
 const paths=axolotlSlideFlumes(s);stream(a,paths.entry,1.60,0x3da6ca);stream(a,paths.exit,1.72,0x56c7d9);
 const p=w(0,.12,7.36);
 a.part("cylinder",main,p.x,p.y,p.z,4.15,.23,2.75,yaw);
 a.part("cylinder",0x38a9ce,p.x,p.y+.135,p.z,3.87,.09,2.53,yaw,0,"gloss",0,false);
 for(const d of side){
  const edge=w(d*2.08,0,7.33);
  fence(a,edge.x,edge.z,yaw+Math.PI/2,2.6,ys,main);
 }
 const op=w(5.9,0,5.6);a.part("box",colors.frame,op.x,ys+.62,op.z,1.78,1.24,1.72,yaw,0,"metal");
 a.part("box",main,op.x,ys+1.33,op.z,2.04,.22,1.97,yaw);
 const panel=w(5.9,.91,6.47);a.part("box",0x84b8c3,panel.x,panel.y,panel.z,1.18,.48,.09,yaw,0,"gloss");
 const opSign=w(5.9,1.64,6.53);a.label("RAFT DISPATCH",opSign,1.78,.28,main,yaw);
 aa.flush();
}
function mechanism(view,s,a,parent,animated){
 const id=s.id,T=view.T,[main,accent,shine]=theme[id],start=parkRideMechanism(id,s,0);
 if(!start)return;
 if(id===AXOLOTL_SLIDE.id){slideWheel(view,s,a,parent,animated,start,[main,accent,shine]);return;}
 const {x,y,z,radius:r}=start,ys=finite(s.baseY);
 if(id==="lily-carousel"){
  a.part("cylinder",0x4f5c7e,x,ys+.13,z,(r+.81)*2,.26,(r+.81)*2);
  a.part("cylinder",main,x,ys+.33,z,(r+.64)*2,.18,(r+.64)*2,0,0,"gloss");
  a.part("cylinder",accent,x,ys+1.42,z,.44,2.3,.44,0,0,"metal");
  a.part("cone",main,x,ys+3.75,z,(r+1.06)*2,1.70,(r+1.06)*2);
  a.part("cylinder",accent,x,ys+2.97,z,(r+1.10)*2,.15,(r+1.10)*2);
  a.part("ball",shine,x,ys+4.65,z,.42,.43,.42,0,0,"emissive");
  for(let i=0;i<14;i++){const t=i*TAU/14,u=r+1.03;a.part("ball",i%2?shine:0xf6acc1,x+Math.cos(t)*u,ys+2.91,z+Math.sin(t)*u,.18,.17,.18,0,0,"emissive");}
  return;
 }
 for(const sx of side)for(const sz of side){
  const foot=p3(x+sx*r*.57,ys+.16,z+sz*1.22);
  a.part("box",colors.frame,foot.x,ys+.10,foot.z,.95,.23,.95);
  a.beam(foot,p3(x,y,z+sz*.58),id==="moon-wheel"?.30:.47,main);
 }
 a.beam(p3(x,y,z-1.12),p3(x,y,z+1.12),.48,colors.frame);
 const wheel=new T.Group();wheel.position.set(x,y,z);wheel.rotation.z=start.angle;parent.add(wheel);
 const aa=art(view,wheel);animated.set(id,{wheel,art:aa});
 for(const off of [-.44,.44])aa.tube(circle(r,0,off),id==="moon-wheel"?.115:.19,off<0?main:accent,{closed:true,finish:"metal",shadow:false});
 for(let i=0;i<10;i++){
  const q=i*TAU/10,xx=Math.cos(q)*r,yy=Math.sin(q)*r;
  aa.beam(p3(0,0,0),p3(xx,yy,0),id==="moon-wheel"?.105:.20,main,"metal",false);
  aa.beam(p3(xx,yy,-.43),p3(xx,yy,.43),.09,accent,"metal",false);
  aa.part("ball",shine,xx,yy,.56,.19,.19,.19,0,0,"emissive",0,false);
 }
 aa.part("cylinder",main,0,0,0,.85,1.2,.85,0,0,"metal",Math.PI/2,false);
 aa.part("ball",shine,0,0,.69,.54,.51,.27,0,0,"gloss",0,false);
 aa.flush();
}
function landscaping(a,scene,addBooth,addFountain){
 for(const item of scene.parkDecor??[]){
  const {kind,x,z}=item,y=finite(item.y),angle=finite(item.rotation??item.yaw);
  const c=item.color??0x389eaa;
  if(![x,z].every(Number.isFinite))continue;
  if(["district-directory","district-gateway","midway-festoon","booth-queue-art","park-pergola","park-map-cabinet","district-bin","park-curb","park-planter-ribbon"].includes(kind)){
   parkDistrictArt(a,item,y);
  }else if(kind==="law-fountain"){
   addFountain(item);
  }else if(kind==="law-flowers"||kind==="law-willow"||kind==="law-lantern"){
   plantLawGarden(a,item);
  }else if(kind==="law-border"||kind==="basin-edge"){
   const n=item.length,dx=Math.cos(angle),dz=-Math.sin(angle),bank=kind==="basin-edge";
   a.part("box",bank?0xcfc3a4:0xc3b599,x,.095,z,n,.19,.135,angle,0,"skin",0,false);
   if(!bank)for(let j=0;j<Math.ceil(n*2);j++){
    const q=((j+.5)/Math.ceil(n*2)-.5)*n;
    a.part("leaf",j%3===0?0x4d7951:0x33664b,x+dx*q,.23+(j%3)*.025,z+dz*q,.62,.34,.32,angle,j*.12,"skin",0,false);
   }
  }else if(kind==="path-rail"){
   fence(a,x,z,angle,item.length,y,c);
  }else if(kind==="flower-bed"){
   a.part("cylinder",0x766250,x,y+.07,z,1.78,.14,1.12);
   a.part("cylinder",0x504033,x,y+.15,z,1.63,.07,1.00);
   for(let j=0;j<7;j++){
    const q=j*2.399,dx=Math.sin(q)*(.22+.065*j),dz=Math.cos(q)*(.16+.046*j),h=.26+.045*(j%4);
    a.part("leaf",0x598545,x+dx,y+.18+h*.5,z+dz,.20,h,.16,q,0,"skin",0,false);
    a.part("ball",j%3?c:0xffe5ad,x+dx,y+.18+h,z+dz,.16,.10,.16,0,0,"skin",0,false);
   }
  }else if(kind==="lamp"){
   a.part("cylinder",colors.frame,x,y+.94,z,.11,1.88,.11,0,0,"metal");
   a.part("cylinder",c,x,y+1.87,z,.30,.13,.30,0,0,"metal");
   a.part("ball",0xffdd91,x,y+2.02,z,.22,.32,.22,0,0,"emissive");
  }else if(kind==="planter"){
   a.part("cylinder",c,x,y+.20,z,1.25,.40,1.25);
   a.part("cylinder",0x735846,x,y+.42,z,1.08,.075,1.08);
   for(let j=0;j<7;j++){const s=j*TAU/7;a.part("leaf",j%2?0x73ab4b:0x96bd55,x+Math.sin(s)*.37,y+.59,z+Math.cos(s)*.36,.27,.32,.24);if(j%2)a.part("ball",0xe87aa4,x+Math.sin(s)*.40,y+.78,z+Math.cos(s)*.32,.16,.14,.15);}
  }else if(kind==="bench"){
   a.part("box",colors.wood,x,y+.42,z,1.25,.12,.43,angle);
   for(const sign of side)a.part("box",colors.frame,x+Math.cos(angle)*sign*.47,y+.205,z-Math.sin(angle)*sign*.47,.15,.42,.35,angle);
   a.part("box",colors.wood,x-Math.sin(angle)*.17,y+.69,z-Math.cos(angle)*.17,1.25,.29,.09,angle);
  }else if(kind==="banner"||kind==="garden-arch"){
   const width=item.width??(kind==="banner"?1.7:2.3);
   gate(a,x,y,z,c,item.label??(kind==="garden-arch"?"Law Garden":"Starlight Boardwalk"),angle,width);
   if(item.vines){
    for(let i=0;i<=12;i++){
     const r=i/12*Math.PI,t=Math.cos(r)*width*.55,h=2.15+.93*Math.sin(r);
     const X=x+Math.cos(angle)*t,Z=z-Math.sin(angle)*t;
     a.part("leaf",i%3===0?0x5d945a:0x366f59,X,h,Z,.49,.28,.55,r,0,"skin",0,false);
     if(i%2===0)a.part("ball",i%4?0xe8aad2:0xc6b7ee,X,h+.11,Z+.18,.21,.14,.16,0,0,"skin",0,false);
    }
   }
  }else if(kind==="founder-dock"){
   const W=item.width??5,D=item.depth??3.8;
   a.part("box",colors.wood,x,y+.018,z,W,.038,D);
   for(const s of side)fence(a,x+s*W/2,z,Math.PI/2,D,y,c);
   a.label("Founder’s Overlook",p3(x,y+1.16,z-D/2),2.40,.54,c);
  }else if(kind==="founder-office"){
   booth(a,x,y,z,c,item.label??"Founder Records");
  }else if(kind==="plaza-medallion"){
   a.part("cylinder",colors.frame,x,y+.025,z,3.2,.05,3.2);
   a.part("cylinder",c,x,y+.056,z,2.80,.027,2.80);
   for(let j=0;j<5;j++)a.part("box",0xffdf9c,x,y+.079,z,1.84,.02,.13,j*Math.PI/5);
  }
 }
 for(const o of scene.objects??[]){
  if(o.collected)continue;
  const x=o.x+.5,z=o.y+.5;
  if(o.type==="park-clue"){parkClueArt(a,o);continue;}
  if(o.type==="park-game"&&addBooth(o))continue;
  if(!["park-game","city-bank"].includes(o.type))continue;
  const c=o.type==="city-bank"?0x576eaa:(o.color??0x388a9b);
  booth(a,x,0,z,c,o.label??o.name??(o.type==="city-bank"?"Boardwalk Bank":"Midway Game"));
 }
}
function booth(a,x,y,z,c,text){
 a.part("box",colors.frame,x,y+.60,z,2.55,1.20,1.23);
 a.part("box",c,x,y+.70,z+.63,2.42,1.12,.13);
 a.part("box",colors.cream,x,y+1.24,z+.62,2.64,.14,.52);
 a.part("box",c,x,y+1.65,z-.52,2.50,.88,.15);
 for(const sign of side)a.part("cylinder",colors.wood,x+sign*1.16,y+1.64,z+.63,.12,.78,.12);
 a.part("box",colors.frame,x,y+2.06,z,2.87,.15,1.5);
 for(let i=0;i<9;i++)a.part("box",i%2?colors.cream:c,x+(i-4)*.31,y+2.14,z+.19,.31,.11,1.48);
 a.label(text,p3(x,y+2.39,z+.58),2.67,.58,c);
}
function gate(a,x,y,z,c,text,yaw=0,width=3.7){
 for(const s of side){
  const px=x+Math.cos(yaw)*s*width/2,pz=z-Math.sin(yaw)*s*width/2;
  a.part("cylinder",colors.frame,px,y+1.10,pz,.42,2.2,.42,0,0,"wood");
  a.part("cylinder",c,px,y+1.81,pz,.51,.36,.51,0,0,"metal");
  a.part("ball",colors.cream,px,y+2.29,pz,.28,.29,.28,0,0,"emissive");
 }
 a.label(text,p3(x,y+2.33,z),width+.29,.70,c,yaw);
}
export function buildThemePark3D(view,scene,x,z){
 const park=scene.outdoorBoardwalk??scene,base=scene.outdoorBoardwalk?PARK_LEVEL:0,ox=park.x??0,oz=park.y??0;
 const exterior=(scene.portals??[]).find(p=>p.themeParkGate===true&&!scene.themePark);
 const stations=park.parkStations??[];
 if(!scene.themePark&&!exterior&&!outdoorParkContains(scene,x,z,30))return null;
 if(parkState(view,scene))return parkState(view,scene).root;
 const T=view.T,root=new T.Group(),a=art(view,root),animated=new Map(),midway=new Map();
 let garden=null;
 root.name=exterior?"Starlight Boardwalk trail arch":"Starlight Boardwalk scenery";root.position.y=base;
 view.staticRoot.add(root);
 if(exterior){
  const x=exterior.x+.5,z=exterior.y+.5,y=view.height?.(scene,x,z)??0;
  gate(a,x,y,z,0x7b5894,"Starlight Boardwalk",Math.PI/2);
 }else{
  for(const s of stations){
   const def=PARK_RIDES[s.id];
   if(!def||!theme[s.id])continue;
   stationArt(a,s,def);
   if(s.id==="star-coaster")coaster(a,s);
   else if(s.id==="willow-log-flume"||s.id==="rapids-rafts")waterRide(a,s);
   else mechanism(view,s,a,root,animated);
  }
  landscaping(a,park,o=>{
   const ground=finite(view.height?.(scene,o.x+.5,o.y+.5),base)-base;
   const stand=buildMidwayBooth(view,root,a,o,ground);
   if(stand)midway.set(o.id,stand);
   return stand;
  },item=>{garden=buildLawFountain(view,root,a,item);});
  if(park.width>2&&park.height>2){
   const W=park.width,H=park.height;
   for(const x of [.6,W-.6])fence(a,ox+x,oz+H/2,Math.PI/2,H-1.2,0,0x4b5667);
   fence(a,ox+W/2,oz+.64,0,W-1.2,0,0x4b5667);
   const edge=43.5,gap=scene.terminalOne?0:4.5;
   fence(a,ox+(edge-gap/2+.6)/2,oz+H-.64,0,edge-gap/2-.6,0,0x4b5667);
   fence(a,ox+(W-.6+edge+gap/2)/2,oz+H-.64,0,W-.6-edge-gap/2,0,0x4b5667);
  }
  if(!scene.terminalOne)gate(a,ox+43.5,0,oz+77.1,0x61409a,"Starlight Boardwalk",0,4.4);
 }
 a.flush();
 const cache=states.get(view)??new WeakMap();states.set(view,cache);
 const dispose=root.dispose;root.dispose=()=>{for(const v of animated.values())v.wheel.dispose?.();for(const stand of midway.values())stand.dispose();garden?.dispose();dispose();if(cache.get(scene)?.root===root)cache.delete(scene);};
 cache.set(scene,{root,animated,midway,garden});
 return root;
}
function vehicleArt(view,model,id,variant){
 const [c,accent,glow]=theme[id],part=(type,p,x,y,z,w,h,d,ry=0,rz=0,f="skin")=>{
  const m=view.piece(model,type,p,x,y,z,w,h,d,ry,rz,f);m.castShadow=false;return m;
 };
 if(id==="star-coaster"){
  part("box",colors.frame,0,-.22,0,.90,.13,1.50);
  part("box",c,0,-.10,0,.88,.24,1.40);
  part("ball",accent,0,-.05,.58,.63,.29,.58,0,0,"gloss");
  for(const s of side){
   part("box",accent,s*.39,.05,0,.14,.35,1.36);
   for(const z of [-.47,.53])part("cylinder",colors.frame,s*.39,-.22,z,.24,.11,.24,0,Math.PI/2,"metal");
  }
  for(const z of [-.45,.24])part("box",colors.cream,0,.12,z,.62,.26,.13);
  part("ball",glow,0,-.015,.8,.16,.12,.07,0,0,"emissive");
 }else if(id==="moon-wheel"){
  part("box",c,0,-.29,0,1.06,.22,.94);
  part("box",accent,0,.42,0,1.13,.14,.95);
  for(const s of side){
   part("box",c,s*.49,.07,0,.10,.60,.94);
   for(const d of side)part("box",colors.cream,s*.47,.15,d*.42,.08,.68,.08,0,0,"metal");
  }
  part("box",c,0,-.09,-.42,1.02,.24,.09);
  part("box",colors.frame,0,.64,0,.10,.45,.10);
 }else if(id==="lily-carousel"){
  const tint=[0xf29ba8,0x9f8ed9,0x77cec7,0xf1bc79][variant%4];
  part("ball",tint,0,-.14,0,.53,.40,.87);
  part("ball",tint,0,-.04,.40,.48,.39,.43);
  part("ball",0xffd9cb,0,-.23,-.43,.31,.23,.58);
  for(const s of side){
   part("ball",colors.frame,s*.105,.017,.574,.049,.058,.036);
   for(let j=0;j<3;j++)part("ball",c,s*(.22+j*.023),-.05+j*.055,.33,.086,.070,.12,0,s*.31);
   part("ball",tint,s*.19,-.29,0,.11,.15,.31);
  }
  part("cylinder",glow,0,.79,-.11,.055,1.43,.055,0,0,"metal");
 }else if(id==="willow-log-flume"){
  part("ball",0x725039,0,-.20,0,.96,.39,1.75);
  part("ball",0x9b734c,0,-.13,.66,.71,.25,.61);
  for(const s of side)part("box",c,s*.38,-.046,0,.16,.29,1.30);
  for(const z of [-.42,.20])part("box",0xc58a4f,0,.08,z,.65,.28,.12);
 }else{
  part("ball",c,0,-.19,0,.98,.32,1.21,0,0,"gloss");
  const rr=id==="rapids-rafts"?.51:.43;
  for(let i=0;i<8;i++){const t=i*TAU/8;part("ball",i%2?accent:c,Math.cos(t)*rr,-.075,Math.sin(t)*(rr+.12),.29,.22,.29,0,0,"gloss");}
  for(const s of side)part("box",colors.frame,s*.32,.07,-.045,.14,.14,.30);
 }
 if(id==="willow-log-flume"||id==="rapids-rafts"||id==="serpent-wheel-slide"){
  for(const sign of side)part("ball",0x97e2f2,sign*.30,-.25,-.55,.09,.035,.57,0,0,"gloss");
 }
 model.userData.parkModel=true;
}
function parked(s,progress){const pose=parkRidePose(s.id,s,progress,-1);return safe(pose)?pose:null;}
function rideVehicle(view,id,key,pose,variant=0){
 if(!safe(pose))return;
 const g=view.entity("park-vehicle:"+key,"entrance",{},"");
 if(!g.userData.parkModel)vehicleArt(view,g,id,variant);
 g.position.set(pose.x,pose.y,pose.z);
 g.rotation.set(id==="moon-wheel"?0:finite(pose.pitch),Math.PI-finite(pose.yaw),id==="moon-wheel"?0:finite(pose.roll),"YXZ");
}
function queueTarget(view,target,time){
 if(!safe(target))return;
 const g=view.entity("park-queue-target","entrance",{},"");
 if(!g.userData.queueGuide){
  const ring=view.piece(g,"ring",0xffd566,0,.09,0,1.18,1.18,1,0,0,"emissive");ring.rotation.x=-Math.PI/2;ring.castShadow=false;
  const arrow=view.piece(g,"cone",0xffd566,0,.61,0,.30,.40,.30,0,Math.PI,"emissive");arrow.castShadow=false;g.userData.queueGuide=arrow;
 }
 g.userData.queueGuide.position.y=.58+Math.sin(time*4)*.15;g.position.set(target.x,target.y,target.z);
}
export function updateThemePark3D(view,scene,p,time,near){
 if(!p)return;
 const park=scene.outdoorBoardwalk??scene,base=scene.outdoorBoardwalk?PARK_LEVEL:0;
 if(!scene.themePark&&!outdoorParkContains(scene,p.x/scene.tileSize,p.y/scene.tileSize,30))return;
 const visible=near??((x,z)=>Math.hypot(x-p.x/scene.tileSize,z-p.y/scene.tileSize)<28);
 const snapshot=p.parkRideView??scene.parkRideView??{},moving=snapshot.vehicles??[],state=parkState(view,scene);
 state?.garden?.update(time,(x,z)=>Math.hypot(x-p.x/scene.tileSize,z-p.y/scene.tileSize)<27);
 const active=p.parkMidwayView;
 for(const [key,stand] of state?.midway??[])updateMidwayBooth(stand,active?.boothId===key?active:null,time);
 const vehicle=(id,key,pose,variant)=>rideVehicle(view,id,key,pose?{...pose,y:pose.y+base}:pose,variant);
 for(const s of park.parkStations??[]){
  if(!PARK_RIDES[s.id]||!theme[s.id]||!(visible(s.x,s.z)||moving.some(v=>v.rideId===s.id&&safe(v.pose)&&visible(v.pose.x,v.pose.z))))continue;
  const ride=moving.find(v=>v.rideId===s.id),prog=trim(finite(ride?.progress),0,1);
  const current=ride?.pose??parked(s,prog);
  const wheel=state?.animated.get(s.id)?.wheel;
  if(wheel){const m=parkRideMechanism(s.id,s,prog);if(m)wheel.rotation.z=m.angle;}
  if(s.id==="moon-wheel"){
   const m=parkRideMechanism(s.id,s,prog);
   if(m)for(let i=1;i<6;i++){
    const start=Math.atan2((current?.y??m.y-m.radius)-m.y,(current?.x??m.x)-m.x);
    const a=start+i*TAU/6;
    vehicle(s.id,s.id+":"+i,p3(m.x+Math.cos(a)*m.radius,m.y+Math.sin(a)*m.radius,m.z),i);
   }
   vehicle(s.id,s.id,current);
  }else if(s.id==="lily-carousel"){
   for(let i=0;i<6;i++){
    const pose=parkRidePose(s.id,s,prog,i);vehicle(s.id,s.id+":"+i,pose,i);
   }
  }else vehicle(s.id,s.id,current);
 }
 for(const o of park.objects??[]){
  if(o.type!=="park-npc"||!visible(o.x+.5,o.y+.5))continue;
  const g=view.entity("park-npc:"+o.id,"axolotl",o,o.name??"");g.position.set(o.x+.5,base,o.y+.5);
  view.animateCharacter?.(g,o.x+.5,o.y+.5,time,false,null,false,1,false,false,o.facing);
 }
 if(snapshot.player?.phase==="queue")queueTarget(view,snapshot.player.target?{...snapshot.player.target,y:snapshot.player.target.y+base}:null,time);
 const px=p.x/scene.tileSize,pz=p.y/scene.tileSize;
 const guests=(snapshot.guests??[]).filter(g=>safe(g)&&visible(g.x,g.z)).sort((a,b)=>Math.hypot(a.x-px,a.z-pz)-Math.hypot(b.x-px,b.z-pz)).slice(0,20);
 for(const guest of guests){
  const g=view.entity("park-guest:"+guest.id,"axolotl",{skin:guest.skin,gills:guest.gills},"");
  g.position.set(guest.x,guest.y+base,guest.z);
  const record=view.entities?.get("park-guest:"+guest.id);
  if(record?.shadow)record.shadow.visible=guest.state!=="riding";
  if(view.animateCharacter)view.animateCharacter(g,guest.x,guest.z,time,guest.moving,null,false,1,false,false,Math.PI-finite(guest.yaw));
  else g.rotation.y=Math.PI-finite(guest.yaw);
 }
}
