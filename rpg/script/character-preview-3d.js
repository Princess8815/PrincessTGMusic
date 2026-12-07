import {buildRig,applyGait,gaitPose} from "./character-rig-3d.js";
import {armorModel} from "./world-art-3d.js";
// Render exactly the same articulated model as gameplay, with a separate,
// disposable WebGL context so opening the wardrobe never changes the game camera.
export class CharacterPreview{
 constructor(canvas){this.canvas=canvas;this.request=0;}
 async draw(appearance,facing){
  const ticket=++this.request;try{
   const T=await import("../vendor/three/three.module.min.js");if(ticket!==this.request)return;
   if(!this.renderer){this.renderer=new T.WebGLRenderer({canvas:this.canvas,alpha:true,antialias:true});this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));this.renderer.setSize(200,180,false);this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(35,200/180,.05,20);this.camera.position.set(0,.83,2.25);this.camera.lookAt(0,.60,0);this.scene.add(new T.HemisphereLight(0xfff4e7,0x627e86,2));const light=new T.DirectionalLight(0xffffff,2);light.position.set(2,4,3);this.scene.add(light);this.geometry={ball:new T.SphereGeometry(.5,20,14),box:new T.BoxGeometry(1,1,1),cone:new T.ConeGeometry(.5,1,12),cylinder:new T.CylinderGeometry(.5,.5,1,12)};}
   if(this.group){this.group.traverse(o=>o.material?.dispose());this.group.removeFromParent();}
   this.group=new T.Group();this.scene.add(this.group);
   const color=(c,def)=>Number.parseInt(String(c??"").slice(1),16)||def;
   const a={...appearance,skin:color(appearance.skin,0xe991b4),belly:color(appearance.belly,0xffe0e4),gill:color(appearance.gills,0xc8588a),eye:color(appearance.eyeColor,0x233244),accessory:color(appearance.accessoryColor,0xe6b859)};
   const rig=buildRig(T,this.group,(group,type,c,x,y,z,w,h,d,ry=0,rz=0,finish)=>{const m=new T.Mesh(this.geometry[type]??this.geometry.ball,new T.MeshStandardMaterial({color:c,roughness:finish==="gloss"?.28:.7}));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(0,ry,rz);group.add(m);return m;},a,armorModel);
   applyGait(rig,gaitPose(0,0,0));this.group.rotation.y=({down:0,left:-Math.PI/2,up:Math.PI,right:Math.PI/2})[facing]??0;this.renderer.render(this.scene,this.camera);
   this.canvas.hidden=false;return true;
  }catch(e){console.warn("Wardrobe 3D unavailable",e);return false;}
 }
 dispose(){this.request++;this.group?.traverse(o=>o.material?.dispose());this.group?.removeFromParent();for(const g of Object.values(this.geometry??{}))g.dispose();this.renderer?.dispose();this.renderer?.forceContextLoss();this.renderer=null;this.group=null;this.geometry=null;this.canvas.hidden=true;}
}
