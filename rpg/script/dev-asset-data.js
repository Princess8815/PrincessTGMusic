// Draft-only data for the staff asset editor. Never used by shared world publishing.
export const ASSET_TYPES=["item","furniture","npc","monster","prop"];
export const LOCAL_ASSET_LIMIT=32;
export const ASSET_LIMITS={png:4*1024*1024,glb:12*1024*1024};
export const BEHAVIORS={
 item:{inspect:"Inspect only",heal:"Restore health",stamina:"Restore stamina"},
 furniture:{decoration:"Decoration",inspect:"Show description"},
 npc:{dialogue:"Talk"},
 monster:{enemy:"Use monster template"},
 prop:{decoration:"Decoration",inspect:"Show description"}
};
const PNG=[137,80,78,71,13,10,26,10];
const at=(value,min,max,integer=false)=>typeof value==="number"&&Number.isFinite(value)&&value>=min&&value<=max&&(!integer||Number.isInteger(value));
const fail=message=>{throw Error(message);};
export function assetSpec(raw){
 const type=raw.type,destination=raw.destination;
 if(!ASSET_TYPES.includes(type))fail("Choose an asset type.");
 const name=String(raw.name??"").trim(),description=String(raw.description??"").trim();
 if(!name||name.length>48||description.length>500)fail("Use a name of 1–48 characters and a description under 501 characters.");
 if(!Object.hasOwn(BEHAVIORS[type],raw.behavior))fail("Choose a valid behavior.");
 const spec={name,type,description,behavior:raw.behavior,destination};
 if(type==="item"){
  if(!at(raw.stack,1,999,true))fail("Stack size must be between 1 and 999.");
  spec.stack=raw.stack;
  if(raw.behavior!=="inspect"){
   if(!at(raw.amount,1,999,true))fail("Restore amount must be between 1 and 999.");
   spec.amount=raw.amount;
  }
 }
 if(type==="furniture"||type==="prop")spec.blocks=raw.blocks===true;
 if(raw.behavior==="dialogue"&&!description)fail("Enter what the NPC says.");
 if(type==="monster"){
  if(typeof raw.template!=="string"||!/^[\w-]{1,80}$/.test(raw.template))fail("Choose a monster template.");
  spec.template=raw.template;
 }
 if(destination==="map"){
  if(typeof raw.mapId!=="string"||!raw.mapId||raw.mapId.length>120||!at(raw.x,0,100000)||!at(raw.z,0,100000)||!at(raw.y,-500,1000)||!at(raw.rotation,0,3,true)||!at(raw.scale,.05,8))fail("Check map, XYZ, rotation, and scale.");
  Object.assign(spec,{mapId:raw.mapId,x:raw.x,y:raw.y,z:raw.z,rotation:raw.rotation,scale:raw.scale});
 }else{
  if(!((destination==="general"&&["item","furniture"].includes(type))||(destination==="axkea"&&type==="furniture")))fail("That destination is not available for this type.");
  if(!at(raw.price,1,1_000_000,true)||!at(raw.stock,1,999,true))fail("Enter a positive whole-coin price and stock of 1–999.");
  Object.assign(spec,{price:raw.price,stock:raw.stock});
 }
 return spec;
}
export async function readAssetFile(file,type){
 const item=type==="item",format=item?"png":"glb";
 if(!(file instanceof Blob)||!file.name?.toLowerCase().endsWith("."+format)||file.size<24||file.size>ASSET_LIMITS[format])fail("Choose a "+format.toUpperCase()+" file up to "+ASSET_LIMITS[format]/1048576+" MB.");
 const data=await file.arrayBuffer(),bytes=new Uint8Array(data),v=new DataView(data);
 if(item){
  if(!PNG.every((b,i)=>bytes[i]===b)||v.getUint32(8)!==13||v.getUint32(12)!==0x49484452)fail("This file is not a PNG.");
  const w=v.getUint32(16),h=v.getUint32(20);
  if(!at(w,1,2048,true)||!at(h,1,2048,true))fail("Item PNGs must be at most 2048 × 2048 pixels.");
  if(typeof createImageBitmap==="function"){const bitmap=await createImageBitmap(new Blob([data],{type:"image/png"}));bitmap.close();}
 }else{
  if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==file.size||v.getUint32(16,true)!==0x4e4f534a)fail("Use a valid glTF 2.0 binary (.glb).");
  const length=v.getUint32(12,true),jsonEnd=20+length;
  if(!length||length%4!==0||length>4*1024*1024||jsonEnd+8>file.size)fail("The GLB is incomplete or its scene is too large.");
  if(v.getUint32(jsonEnd+4,true)!==0x004e4942||jsonEnd+v.getUint32(jsonEnd,true)+8!==file.size)fail("The GLB needs a single embedded binary chunk.");
  const doc=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes.subarray(20,jsonEnd)));
  if(doc.asset?.version!=="2.0"||!doc.meshes?.length||doc.nodes?.length>2048||doc.meshes.length>1024||doc.images?.length>32)fail("This GLB is empty, too complex, or not glTF 2.0.");
  if(doc.buffers?.length!==1||doc.buffers[0].byteLength>v.getUint32(jsonEnd,true)||doc.images?.some(i=>!Number.isInteger(i.bufferView)||!["image/png","image/jpeg","image/webp"].includes(i.mimeType)))fail("Use GLB with embedded textures and geometry.");
  if(doc.extensionsUsed?.some(k=>!["KHR_materials_unlit","KHR_texture_transform"].includes(k)))fail("Export an uncompressed GLB without optional extensions.");
  const todo=[doc];
  for(let i=0;i<todo.length;i++){const q=todo[i];if(!q||typeof q!=="object")continue;if(Object.hasOwn(q,"uri"))fail("External files aren’t allowed. Embed all textures in the GLB.");for(const x of Object.values(q))if(x&&typeof x==="object")todo.push(x);}
 }
 return new Blob([data],{type:item?"image/png":"model/gltf-binary"});
}
let db;
function connect(){
 if(!db)db=new Promise((resolve,reject)=>{
  const req=indexedDB.open("rpg-dev-assets",1);
  req.onupgradeneeded=()=>req.result.createObjectStore("drafts");
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
 }).catch(error=>{db=null;throw error;});
 return db;
}
export async function loadDrafts(uid){
 const storage=await connect();
 return new Promise((resolve,reject)=>{
  const tx=storage.transaction("drafts","readonly"),req=tx.objectStore("drafts").get(uid);
  req.onsuccess=()=>resolve(Array.isArray(req.result)?req.result:[]);
  req.onerror=()=>reject(req.error);
 });
}
export async function saveDrafts(uid,rows){
 if(!uid||rows.length>LOCAL_ASSET_LIMIT)fail("Local draft limit reached.");
 const storage=await connect();
 return new Promise((resolve,reject)=>{
  const tx=storage.transaction("drafts","readwrite");
  tx.objectStore("drafts").put(rows,uid);
  tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
 });
}
export function sceneAssetPlacements(rows,mapId,objectUrl){
 return rows.filter(d=>d.spec.destination==="map"&&d.spec.mapId===mapId).map(d=>({...d.spec,id:d.id,url:objectUrl(d)}));
}
export function draftShopRows(rows,destination){return rows.filter(d=>d.spec.destination===destination).sort((a,b)=>a.spec.name.localeCompare(b.spec.name));}
export function inspectDraft(spec,monsters={}){
 const details=spec.description||spec.name;
 if(spec.behavior==="dialogue")return spec.name+": "+details;
 if(spec.behavior==="heal"||spec.behavior==="stamina")return details+" (Use: +"+spec.amount+" "+(spec.behavior==="heal"?"health":"stamina")+".)";
 if(spec.behavior==="enemy"){const t=monsters[spec.template];return spec.name+" uses "+(t?.name??spec.template)+". "+(t?.aggressive?"Aggressive.":"Non-aggressive.")+(Number.isFinite(t?.hp)?" Health: "+t.hp+".":"");}
 return details+(spec.blocks?" (Solid)":"");
}
