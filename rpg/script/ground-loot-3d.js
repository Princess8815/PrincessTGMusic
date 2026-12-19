import {itemArtUrl} from "./item-art.js";

const IDLE_ICON_LIMIT=24;
const GREEN={base:0x318654,gel:0x58bd77,shine:0xc3f2a3};
const section=[[0,0],[.25,0],[.34,.025],[.35,.065],[.32,.12],[.255,.18],[.17,.23],[.08,.253],[0,.26]];
export function groundLootOffset(index){
 if(index<=0)return {x:0,z:0};
 const angle=index*2.399963229728653,r=Math.min(.76,.42+.16*Math.sqrt(index));
 return {x:Math.cos(angle)*r,z:Math.sin(angle)*r};
}
export function groundLootArt(item,itemId){
 return {id:itemId,url:itemArtUrl(item,import.meta.url),icon:item?.icon??"?",size:["Armor","Weapon","Tool"].includes(item?.category)?.66:item?.category==="Ore"?.50:.57};
}
export class GroundLootView{
 constructor(T){this.T=T;this.loader=new T.TextureLoader();this.icons=new Map();this.slime=null;this.sequence=0;}
 getIcon(art){
  const T=this.T,key=art.url||"glyph:"+art.icon;let entry=this.icons.get(key);
  if(entry){entry.users++;entry.touched=++this.sequence;return entry;}
  const material=new T.SpriteMaterial({transparent:true,depthWrite:false,depthTest:true,alphaTest:.08,toneMapped:false});material.visible=false;
  entry={key,material,users:1,touched:++this.sequence};this.icons.set(key,entry);
  const fallback=()=>{
   if(this.icons.get(key)!==entry)return;
   const canvas=document.createElement("canvas");canvas.width=canvas.height=96;
   const c=canvas.getContext("2d");c.textAlign="center";c.textBaseline="middle";c.font="64px system-ui";c.fillStyle="#e5ecd1";c.fillText(art.icon,48,49);
   material.map?.dispose();material.map=new T.CanvasTexture(canvas);material.map.colorSpace=T.SRGBColorSpace;material.needsUpdate=true;material.visible=true;
  };
  if(!art.url)fallback();
  else{
   material.map=this.loader.load(art.url,texture=>{
    if(this.icons.get(key)!==entry)return;
    // Inventory SVGs use viewBox-only dimensions. Give WebGL actual pixels instead of an SVG source.
    const canvas=document.createElement("canvas");canvas.width=canvas.height=96;
    const image=texture.image,iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height;
    if(!(iw>0&&ih>0)){fallback();return;}
    const scale=96/Math.max(iw,ih),w=iw*scale,h=ih*scale;
    const c=canvas.getContext("2d");c.drawImage(image,(96-w)/2,(96-h)/2,w,h);
    material.map?.dispose();material.map=new T.CanvasTexture(canvas);material.map.colorSpace=T.SRGBColorSpace;
    material.visible=true;material.needsUpdate=true;
   },undefined,fallback);
   material.map.colorSpace=T.SRGBColorSpace;
  }
  return entry;
 }
 releaseIcon(entry){
  if(entry.users>0)entry.users--;
  if(entry.users)return;
  const idle=[...this.icons.values()].filter(e=>e.users===0).sort((a,b)=>a.touched-b.touched);
  while(idle.length>IDLE_ICON_LIMIT){const old=idle.shift();this.icons.delete(old.key);old.material.map?.dispose();old.material.dispose();}
 }
 attach(root,item,itemId){
  if(root.userData.groundLootArtId===itemId&&root.userData.groundLootItem===item)return;
  root.userData.groundLootRelease?.();root.userData.groundLootRelease=null;root.userData.groundLootModel?.removeFromParent();
  root.userData.groundLootArtId=itemId;root.userData.groundLootItem=item;
  if(itemId==="slime"){root.userData.groundLootModel=this.slimeModel();root.add(root.userData.groundLootModel);return;}
  const art=groundLootArt(item,itemId),entry=this.getIcon(art),sprite=new this.T.Sprite(entry.material);
  sprite.center.set(.5,.16);sprite.scale.set(art.size,art.size,1);sprite.position.y=.03;root.add(sprite);root.userData.groundLootModel=sprite;
  root.userData.groundLootRelease=()=>this.releaseIcon(entry);
 }
 slimeModel(){
  const T=this.T;
  if(!this.slime){
   const gel=new T.LatheGeometry(section.map(([x,y])=>new T.Vector2(x,y)),28);
   const p=gel.getAttribute("position"),rgb=[],color=new T.Color(),base=new T.Color(GREEN.base),top=new T.Color(GREEN.gel);
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),angle=Math.atan2(z,x),y=p.getY(i);
    const ripple=1+Math.cos(angle*3+.4)*.068+Math.sin(angle*5)*.025;
    p.setXYZ(i,x*ripple,y+Math.sin(angle*3)*.017*Math.min(1,Math.hypot(x,z)*4)*(y/.26),z*ripple*.81);
    color.copy(base).lerp(top,Math.min(1,y/.075));rgb.push(color.r,color.g,color.b);
   }
   p.needsUpdate=true;gel.setAttribute("color",new T.Float32BufferAttribute(rgb,3));gel.computeVertexNormals();gel.computeBoundingSphere();
   const dome=new T.MeshStandardMaterial({vertexColors:true,roughness:.29,emissive:0x173d28,emissiveIntensity:.30});
   const sphere=new T.SphereGeometry(.5,12,8);
   const sheen=new T.MeshStandardMaterial({color:GREEN.shine,roughness:.34,emissive:0x5e9a58,emissiveIntensity:.22});
   const bubble=new T.MeshStandardMaterial({color:0x8fe1a0,roughness:.33});
   this.slime={gel,dome,sphere,sheen,bubble};
  }
  const {gel,dome,sphere,sheen,bubble}=this.slime,group=new T.Group();group.add(new T.Mesh(gel,dome));
  const detail=([x,y,z,w,h,d,rx,rz],mat)=>{
   const mesh=new T.Mesh(sphere,mat);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.set(rx,0,rz);group.add(mesh);
  };
  detail([-.103,.226,.052,.188,.034,.083,.28,.27],sheen);
  detail([.064,.238,.055,.058,.022,.044,.30,-.16],sheen);
  detail([.158,.172,.12,.045,.021,.037,.53,-.40],bubble);
  return group;
 }
 dispose(){
  for(const e of this.icons.values()){e.material.map?.dispose();e.material.dispose();}this.icons.clear();
  if(this.slime){for(const v of Object.values(this.slime))v.dispose();this.slime=null;}
 }
}
