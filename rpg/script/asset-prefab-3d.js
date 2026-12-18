// Shared asset rendering for bundled furniture and staff-local imported drafts.
const bundled=Object.freeze({
 pocket_radio:new URL("../assets/models/Willowfin Pocket Radio.glb",import.meta.url).href,
 willowfin_axolotl_statue:new URL("../assets/models/Willowfin Axolotl Statue.glb",import.meta.url).href
});
const models=new Map(),pngs=new Map(),ghostMaterials=new Map();
export function hasFurniturePrefab(kind){return Object.hasOwn(bundled,kind);}
export function normalizedAsset(T,model){
 const bounds=new T.Box3().setFromObject(model),span=bounds.getSize(new T.Vector3());
 if(!Number.isFinite(span.lengthSq())||span.lengthSq()<1e-12)throw Error("Invalid model bounds");
 const center=bounds.getCenter(new T.Vector3()),scale=Math.min(.84/Math.max(span.x,span.z,1e-8),1.15/Math.max(span.y,1e-8));
 const root=new T.Group(),offset=new T.Group();
 offset.position.set(-center.x,-bounds.min.y,-center.z);offset.add(model);
 root.scale.setScalar(scale);root.add(offset);
 model.traverse(part=>{if(part.isMesh){part.castShadow=true;part.receiveShadow=true;}});
 return root;
}
function record(T,url){
 let entry=models.get(url);
 if(entry)return entry;
 entry={template:null,promise:null};models.set(url,entry);
 // Bound references to editor object URLs even during a long editing session.
 if(models.size>64)models.delete(models.keys().next().value);
 entry.promise=import("../vendor/three/GLTFLoader.js")
  .then(({GLTFLoader})=>new GLTFLoader().loadAsync(url))
  .then(({scene})=>entry.template=normalizedAsset(T,scene))
  .catch(error=>{console.warn("Asset model could not load",error);return null;});
 return entry;
}
function modelCopy(T,model,valid){
 const copy=model.clone(true);
 if(valid!==undefined){
  if(!ghostMaterials.has(valid))ghostMaterials.set(valid,new T.MeshBasicMaterial({color:valid?0x8bffb0:0xff7575,transparent:true,opacity:.38,depthWrite:false,side:T.DoubleSide}));
  copy.traverse(part=>{if(part.isMesh){part.material=ghostMaterials.get(valid);part.castShadow=false;}});
 }
 return copy;
}
function addModel(T,parent,url,{name,x,y,z,rotation=0,scale=1,valid,onLoaded,fallback}){
 const root=new T.Group();root.name=name;root.position.set(x,y,z);root.rotation.y=-rotation*Math.PI/2;root.scale.setScalar(scale);
 parent.add(root);
 const entry=record(T,url);
 if(entry.template)root.add(modelCopy(T,entry.template,valid));
 else{
  fallback?.(root);
  entry.promise.then(model=>{if(model&&root.parent){root.clear();root.add(modelCopy(T,model,valid));onLoaded?.();}});
 }
 return root;
}
export function addFurniturePrefab(view,parent,kind,x,y,z,rotation,fallback,valid){
 if(!hasFurniturePrefab(kind))return false;
 addModel(view.T,parent,bundled[kind],{name:kind,x,y,z,rotation,fallback,valid,onLoaded:()=>{view.renderer.shadowMap.needsUpdate=true;}});
 return true;
}
export function addDevImportedAsset(view,parent,asset){
 const {x,y,z,url,type,scale=1}=asset,T=view.T;
 if(![x,y,z,scale].every(Number.isFinite)||scale<=0||scale>20||typeof url!=="string"||!url.startsWith("blob:"))return false;
 if(type==="item"){
  if(!pngs.has(url)){
   const texture=new T.TextureLoader().load(url);texture.colorSpace=T.SRGBColorSpace;
   pngs.set(url,new T.SpriteMaterial({map:texture,transparent:true}));
   if(pngs.size>64)pngs.delete(pngs.keys().next().value);
  }
  const sprite=new T.Sprite(pngs.get(url));sprite.name=asset.name;sprite.position.set(x,y+.24*scale,z);sprite.scale.set(.45*scale,.45*scale,1);parent.add(sprite);
 }else if(["furniture","npc","monster","prop"].includes(type))addModel(T,parent,url,{...asset,onLoaded:()=>{view.renderer.shadowMap.needsUpdate=true;}});
 else return false;
 return true;
}
