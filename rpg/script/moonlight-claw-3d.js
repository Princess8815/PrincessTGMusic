import {MOONLIGHT_PLUSH_CONTOURS} from "./moonlight-plush-contours.js";
import {MOONLIGHT_ATLAS,MOONLIGHT_PRIZES} from "./moonlight-claw-catalog.js";
import {MOONLIGHT_CLAW,MOONLIGHT_LABEL,CLAW_CHUTE,clawPose,createClawRound} from "./moonlight-claw.js";

function sharedArt(w,index){
 const T=w.T,key="moonlight-claw-plush";
 if(!w.materials.has(key)){
  const map=new T.TextureLoader().load(MOONLIGHT_ATLAS);map.colorSpace=T.SRGBColorSpace;
  w.materials.set(key,new T.MeshBasicMaterial({map,alphaTest:.12,side:T.DoubleSide,toneMapped:false}));
 }
 const k="moonClawSprite"+index;
 if(!w.geo[k]){
  const prize=MOONLIGHT_PRIZES[index],g=new T.PlaneGeometry(.253,.253),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(prize.col+.008+.984*uv.getX(i))/10,1-(prize.row+.992-.984*uv.getY(i))/6);
  w.geo[k]=g;
 }
 return [w.geo[k],w.materials.get(key)];
}
const PLUSH_SIZE=.54,PLUSH_DEPTH=.125;
export function plushSideMeshData(index){
 const [bottom,color,contours]=MOONLIGHT_PLUSH_CONTOURS[index];
 const coords=[],point=([x,y],depth)=>[(x/96-.5)*PLUSH_SIZE,(bottom-y)/96*PLUSH_SIZE,depth];
 for(const ring of contours)for(let i=0;i<ring.length;i++){
  const j=(i+1)%ring.length,a=point(ring[i],PLUSH_DEPTH/2),b=point(ring[j],PLUSH_DEPTH/2);
  const aa=point(ring[i],-PLUSH_DEPTH/2),bb=point(ring[j],-PLUSH_DEPTH/2);
  coords.push(...a,...b,...aa,...aa,...b,...bb);
 }
 return {coords,color,centerY:(bottom/96-.5)*PLUSH_SIZE};
}
export function addMoonlightFurniture(view,root,prize,x,y,z,rotation=0,preview=null){
 const T=view.T,index=prize.row*10+prize.col,key="moonlight-plush-side:"+index;
 const [sprite,art]=sharedArt(view,index),[bottom,color]=MOONLIGHT_PLUSH_CONTOURS[index];
 if(!view.geo[key]){
  const {coords}=plushSideMeshData(index),body=new T.BufferGeometry();
  body.setAttribute("position",new T.Float32BufferAttribute(coords,3));body.computeVertexNormals();
  view.geo[key]=body;
 }
 if(!view.materials.has(key))view.materials.set(key,new T.MeshStandardMaterial({color,roughness:.96,side:T.DoubleSide}));
 const group=new T.Group();group.name="Moonlight Plush: "+prize.name;
 group.position.set(x,y+.012,z);group.rotation.y=-rotation*Math.PI/2;root.add(group);
 const material=(base,k)=>{
  if(preview===null)return base;
  const cache="moonlight-plush-preview:"+k+":"+preview;
  if(!view.previewMaterials.has(cache)){
   const mat=base.clone();mat.transparent=true;mat.opacity=.56;mat.depthWrite=false;
   mat.color.lerp(new T.Color(preview?0x8bffb0:0xff7575),.22);
   view.previewMaterials.set(cache,mat);
  }
  return view.previewMaterials.get(cache);
 };
 const sides=new T.Mesh(view.geo[key],material(view.materials.get(key),key));sides.castShadow=preview===null;sides.receiveShadow=preview===null;group.add(sides);
 const atlasMat=material(art,"atlas");
 for(const side of [1,-1]){
  const face=new T.Mesh(sprite,atlasMat);
  face.scale.setScalar(PLUSH_SIZE/.253);
  face.position.set(0,(bottom/96-.5)*PLUSH_SIZE,side*(PLUSH_DEPTH/2+.001));
  if(side<0)face.rotation.y=Math.PI;
  group.add(face);
 }
 return group;
}
export function buildMoonlightCabinet(view,w,station,x,y,z){
 const T=view.T,root=new T.Group();root.position.set(x,y,z);view.doorRoot.add(root);
 const plum=0x42315e,ink=0x271c43,pink=0xe8a9cf,cream=0xf5d4a6,aqua=0x8ed4cf,metal=0xc9b9d6;
 const part=(group,col,a,b,c,w,h,d,ry=0,rz=0)=>{const v=view.piece(group,"box",col,a,b,c,w,h,d,ry,rz,"metal");v.castShadow=false;return v;};
 const b=(...args)=>part(root,...args);
 // Cabinet shell, glazed prize well, physical controls and a chute.
 b(ink,0,.40,0,1.55,.80,1.03);b(plum,0,.38,.46,1.48,.72,.18);
 b(pink,0,.11,.548,1.36,.055,.023);b(ink,-.53,.35,.565,.34,.22,.025);
 b(cream,-.53,.445,.586,.38,.038,.024);b(pink,.46,.31,.567,.17,.12,.028);
 b(ink,0,.83,0,1.60,.112,1.10);b(0x56336b,0,.895,-.01,1.44,.032,.94);
 b(ink,0,1.57,-.519,1.54,1.36,.055);
 for(const side of [-1,1])for(const end of [-1,1]){
  b(plum,side*.755,1.56,end*.49,.073,1.37,.075);
  b(aqua,side*.711,1.64,end*.497,.015,1.17,.015);
 }
 b(plum,0,2.29,0,1.60,.23,1.09);b(pink,0,2.405,0,1.58,.038,1.07);
 b(cream,0,2.222,.549,1.49,.040,.018);b(aqua,0,2.181,.55,1.47,.014,.018);
 // Shoulder controls in front of the glass.
 b(ink,0,.73,.60,1.54,.16,.31);b(pink,0,.818,.60,1.46,.015,.28);
 b(plum,-.38,.866,.62,.12,.09,.12);b(aqua,-.38,.92,.62,.13,.058,.13);
 b(cream,.39,.85,.63,.17,.056,.135);
 view.shopSign(MOONLIGHT_LABEL.toUpperCase(),x,y+2.31,z+.55,1.49,.139,false);
 const glassKey="moonlight-claw-cabinet-glass";
 if(!view.materials.has(glassKey))view.materials.set(glassKey,new T.MeshBasicMaterial({color:0xcac5ff,transparent:true,opacity:.091,depthWrite:false,side:T.DoubleSide}));
 function glazing(a,b,c,sx,sy,rotation){
  const pane=new T.Mesh(view.signGeometry,view.materials.get(glassKey));pane.position.set(a,b,c);pane.scale.set(sx,sy,1);pane.rotation.y=rotation;root.add(pane);
 }
 glazing(0,1.54,.505,1.43,1.292,0);
 for(const side of [-1,1])glazing(side*.755,1.54,0,.97,1.292,Math.PI/2);
 b(0x171229,CLAW_CHUTE.x,.916,CLAW_CHUTE.z,.36,.038,.23);
 b(pink,CLAW_CHUTE.x,.945,CLAW_CHUTE.z-.09,.36,.034,.022);
 for(const side of [-1,1])b(0x8f7cae,side*.65,2.13,0,.023,.049,.93);
 const rail=b(metal,0,2.125,0,1.36,.022,.037);
 const claw=new T.Group();root.add(claw);
 part(claw,plum,0,.01,0,.173,.112,.161);part(claw,cream,0,.071,0,.163,.026,.157);
 const cable=b(metal,0,1.99,0,.013,.17,.013);
 const ringKey="moonlight-claw-aim-ring";
 view.geo[ringKey]??=new T.RingGeometry(.113,.126,32);
 if(!view.materials.has(ringKey))view.materials.set(ringKey,new T.MeshBasicMaterial({color:0xa6f2ee,transparent:true,opacity:.67,side:T.DoubleSide,depthWrite:false}));
 const ring=new T.Mesh(view.geo[ringKey],view.materials.get(ringKey));ring.rotation.x=-Math.PI/2;root.add(ring);
 const fingers=[];
 for(const angle of [0,Math.PI*2/3,Math.PI*4/3]){
  const swing=new T.Group();swing.rotation.y=angle;claw.add(swing);
  const finger=new T.Group();finger.position.set(.053,-.026,0);swing.add(finger);
  part(finger,metal,.012,-.041,0,.022,.098,.025,0,.25);
  part(finger,cream,-.002,-.095,0,.054,.025,.024,0,-.25);
  fingers.push(finger);
 }
 // Ten reusable meshes, shared sprite atlas. No per-frame GPU allocation.
 const toys=Array.from({length:9},()=>{const [geom,mat]=sharedArt(view,0),m=new T.Mesh(geom,mat);m.visible=false;root.add(m);return m;});
 w.moonlightClawAttract??=new Map();
 if(!w.moonlightClawAttract.has(station.id))w.moonlightClawAttract.set(station.id,createClawRound());
 const cabinet={station,world:w,root,rail,claw,cable,ring,toys,fingers,idle:w.moonlightClawAttract.get(station.id)};
 view.moonlightCabinets.push(cabinet);updateMoonlightCabinet(view,cabinet,null);
}
export function updateMoonlightCabinet(view,v,play){
 const state=play?.id===MOONLIGHT_CLAW&&play.station.id===v.station.id?play.state:v.idle;
 const pose=clawPose(state);
 v.ring.visible=state!==v.idle&&!state.flight&&!state.result;v.ring.position.set(pose.x,.921,pose.z);
 v.rail.position.z=pose.z;
 v.claw.position.set(pose.x,pose.y,pose.z);
 const cord=Math.max(.015,2.12-pose.y);v.cable.position.set(pose.x,pose.y+cord/2,pose.z);v.cable.scale.y=cord;
 for(const f of v.fingers)f.rotation.z=pose.closed?-.25:.48;
 for(let i=0;i<v.toys.length;i++){
  const m=v.toys[i],toy=state.toys[i];m.visible=!!toy;if(!toy)continue;
  if(m.userData.toy!==toy.index){const [g,mat]=sharedArt(view,toy.index);m.geometry=g;m.material=mat;m.userData.toy=toy.index;}
  const held=pose.held?.toy===toy;
  m.visible=!held||pose.y+pose.held.offset>1.01;
  m.position.set(held?pose.x:toy.x,held?pose.y+pose.held.offset:1.013,held?pose.z:toy.z);
  m.rotation.set(held?0:-.12,Math.sin(toy.x*2)*.18,toy.tilt);
 }
}
