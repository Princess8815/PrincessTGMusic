import {buildRig,applyGait,gaitPose} from "./character-rig-3d.js";
import {armorModel} from "./world-art-3d.js";

import {paintMeshHead} from "./model-head-software.js";
function geometries(T){return {ball:new T.SphereGeometry(.5,20,14),box:new T.BoxGeometry(1,1,1),cone:new T.ConeGeometry(.5,1,12),cylinder:new T.CylinderGeometry(.5,.5,1,12)};}
function headCamera(T){const cam=new T.OrthographicCamera(-.69,.69,.69,-.69,.05,20);cam.position.set(0,.87,2.1);cam.lookAt(0,.84,0);cam.updateMatrixWorld();return cam;}
function fitHead(T,camera,head){
 head.updateWorldMatrix(true,true);const bounds=new T.Box3().setFromObject(head),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 const radius=Math.max(.47,size.x*.56,size.y*.67);camera.left=camera.bottom=-radius;camera.right=camera.top=radius;
 camera.position.set(center.x,center.y+.035,2.1);camera.lookAt(center.x,center.y,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
}
function makeRig(T,group,appearance,geometry){
 const color=(c,def)=>/^#[0-9a-f]{6}$/i.test(c??"")?Number.parseInt(c.slice(1),16):def;
 const a={...appearance,skin:color(appearance.skin,0xe991b4),belly:color(appearance.belly,0xffe0e4),gill:color(appearance.gills,0xc8588a),eye:color(appearance.eyeColor,0x233244),accessory:color(appearance.accessoryColor,0xe6b859)};
 return buildRig(T,group,(parent,type,c,x,y,z,w,h,d,ry=0,rz=0,finish)=>{const m=new T.Mesh(geometry[type]??geometry.ball,new T.MeshStandardMaterial({color:c,roughness:finish==="gloss"?.28:.7}));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(0,ry,rz);parent.add(m);return m;},a,armorModel);
}

// Render exactly the same articulated model as gameplay, with a separate,
// disposable WebGL context so opening the wardrobe never changes the game camera.
export class CharacterPreview{
 constructor(canvas,{portrait=false}={}){this.canvas=canvas;this.request=0;this.portrait=portrait;}
 async draw(appearance,facing){
  const ticket=++this.request;try{
   const T=await import("../vendor/three/three.module.min.js");if(ticket!==this.request)return;
   if(!this.renderer){const portrait=this.portrait,w=portrait?112:200,h=portrait?112:180;this.renderer=new T.WebGLRenderer({canvas:this.canvas,alpha:true,antialias:true,preserveDrawingBuffer:portrait});this.renderer.setPixelRatio(portrait?1:Math.min(globalThis.devicePixelRatio||1,2));this.renderer.setSize(w,h,false);this.scene=new T.Scene();this.camera=portrait?headCamera(T):new T.PerspectiveCamera(35,w/h,.05,20);if(!portrait){this.camera.position.set(0,.83,2.25);this.camera.lookAt(0,.60,0);}this.scene.add(new T.HemisphereLight(0xfff4e7,0x627e86,2));const light=new T.DirectionalLight(0xffffff,2);light.position.set(2,4,3);this.scene.add(light);this.geometry=geometries(T);}
   if(this.group){this.group.traverse(o=>o.material?.dispose());this.group.removeFromParent();}
   this.group=new T.Group();this.scene.add(this.group);
   const rig=makeRig(T,this.group,appearance,this.geometry);
   if(this.portrait){const headParts=new Set();rig.head.traverse(o=>headParts.add(o));rig.root.traverse(o=>{if(o.isMesh&&!headParts.has(o))o.visible=false;});}
   applyGait(rig,gaitPose(0,0,0));this.group.rotation.y=({down:0,left:-Math.PI/2,up:Math.PI,right:Math.PI/2})[facing]??0;if(this.portrait)fitHead(T,this.camera,rig.head);this.renderer.render(this.scene,this.camera);
   this.canvas.hidden=false;return true;
  }catch(e){if(!this.portrait)console.warn("Wardrobe 3D unavailable",e);return false;}
 }
 dispose(){this.request++;this.group?.traverse(o=>o.material?.dispose());this.group?.removeFromParent();for(const g of Object.values(this.geometry??{}))g.dispose();this.renderer?.dispose();this.renderer=null;this.group=null;this.geometry=null;this.canvas.hidden=true;}
}



const portraitKeys=["skin","belly","gills","eyeColor","accessoryColor","eyes","gillStyle","tail","pattern","head","face","neck","blush","tutorialCostume","bodyModel"];
const portraits=new Map();
let portraitPreview,portraitQueue=Promise.resolve(),useSoftwareHeads=false;
export function characterPortraitUrl(appearance={}){
 if(typeof document==="undefined")return Promise.resolve(null);
 const looks=Object.fromEntries(portraitKeys.filter(k=>["boolean","string"].includes(typeof appearance[k])).map(k=>[k,appearance[k]]));
 if(appearance.gear?.head){const {id,name}=appearance.gear.head;looks.gear={head:{id,name}};}
 const key=JSON.stringify(looks);
 if(portraits.has(key)){const hit=portraits.get(key);portraits.delete(key);portraits.set(key,hit);return hit;}
 const shot=portraitQueue.then(async()=>{
  if(!useSoftwareHeads){
   portraitPreview??=new CharacterPreview(document.createElement("canvas"),{portrait:true});
   if(await portraitPreview.draw(looks,"down")&&!portraitPreview.renderer.getContext().isContextLost())return portraitPreview.canvas.toDataURL("image/png");
   useSoftwareHeads=true;portraitPreview.dispose();portraitPreview=null;
  }
  const T=await import("../vendor/three/three.module.min.js");
  const world=getSoftwareWorld(T),root=new T.Group();
  const rig=makeRig(T,root,looks,world.geometry);
  fitHead(T,world.camera,rig.head);paintMeshHead(T,rig.head,world.canvas,world.camera);
  root.traverse(o=>o.material?.dispose());
  return world.canvas.toDataURL("image/png");
 }).catch(()=>null);
 portraitQueue=shot.then(()=>{});
 portraits.set(key,shot);void shot.then(result=>{if(!result&&portraits.get(key)===shot)portraits.delete(key);});
 if(portraits.size>80)portraits.delete(portraits.keys().next().value);
 return shot;
}
let softwareWorld;
function getSoftwareWorld(T){
 if(!softwareWorld){const canvas=document.createElement("canvas");canvas.width=canvas.height=112;softwareWorld={canvas,camera:headCamera(T),geometry:geometries(T)};}
 return softwareWorld;
}
export async function paintCharacterHeads(canvas,looks,isCurrent){
 const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
 c.clearRect(0,0,w,h);canvas.hidden=true;
 if(!looks.length)return;
 const heads=await Promise.all(looks.map(async look=>{
  const src=await characterPortraitUrl(look);if(!src)return null;
  const image=new Image();image.src=src;try{await image.decode();return image;}catch{return null;}
 }));
 if(!isCurrent()||!heads.every(Boolean))return;
 if(heads.length===1)c.drawImage(heads[0],0,0,w,h);
 else for(let i=0;i<heads.length;i++)c.drawImage(heads[i],i*w/2,h*.23,w/2,h*.54);
 canvas.hidden=false;
}
