import {normalizedAsset} from "./asset-prefab-3d.js";
export function showTVPromoModel(root,asset){
 if(!["Willowfin Axolotl Statue.glb","Willowfin Pocket Radio.glb"].includes(asset))return ()=>{};
 let closed=false,scene,renderer,frame=0,model;
 const stop=()=>{closed=true;cancelAnimationFrame(frame);if(scene){const textures=new Set(),materials=new Set(),geometries=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of [].concat(o.material??[])){materials.add(m);for(const t of Object.values(m))if(t?.isTexture)textures.add(t);}});for(const value of [...textures,...materials,...geometries])value.dispose();scene=null;}renderer?.dispose();renderer?.domElement.remove();};
 Promise.all([import("../vendor/three/three.module.min.js"),import("../vendor/three/GLTFLoader.js")]).then(async ([T,{GLTFLoader}])=>{
  if(closed)return;
  const assetModel=(await new GLTFLoader().loadAsync(new URL("../assets/models/"+asset,import.meta.url))).scene;
  scene=new T.Scene();scene.add(assetModel);if(closed){stop();return;}
  model=normalizedAsset(T,assetModel);scene.add(model);
  renderer=new T.WebGLRenderer({alpha:true,antialias:true});renderer.setSize(240,190);renderer.domElement.setAttribute("aria-hidden","true");root.prepend(renderer.domElement);
  const camera=new T.PerspectiveCamera(37,240/190,.1,10);camera.position.set(1.5,1.15,2.07);camera.lookAt(0,.48,0);
  scene.add(new T.HemisphereLight(0xffe8f5,0x56728a,2.5));const key=new T.DirectionalLight(0xffe2bf,2.4);key.position.set(2,4,3);scene.add(key);
  const tick=t=>{if(closed)return;model.rotation.y=t*.00065;renderer.render(scene,camera);frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);
 }).catch(()=>stop());
 return stop;
}
