import {SKILLS} from "./skills.js";
export const REQUIREMENT_SKILLS=Object.freeze(SKILLS.map(({id,name})=>({id,name})));
export const REQUIREMENT_LIMIT=6;
const skillNames=new Map(REQUIREMENT_SKILLS.map(({id,name})=>[id,name]));
const validRows=rows=>Boolean(rows&&typeof rows==="object"&&!Array.isArray(rows)&&Object.entries(rows).length<=REQUIREMENT_LIMIT&&Object.entries(rows).every(([id,level])=>skillNames.has(id)&&Number.isInteger(level)&&level>=1&&level<=1000));
export function validItemRequirements(data){
 return Boolean(data&&typeof data==="object"&&!Array.isArray(data)&&Object.keys(data).length===2&&Object.hasOwn(data,"equip")&&Object.hasOwn(data,"use")&&validRows(data.equip)&&validRows(data.use));
}
export function itemRequirement(item,skills,action="use"){
 if(item?.temporary||!validItemRequirements(item?.requirements))return "";
 const unmet=Object.entries(item.requirements[action]??{}).filter(([id,level])=>(skills?.[id]?.level??1)<level);
 return unmet.length?"Requires "+unmet.map(([id,level])=>skillNames.get(id)+" "+level).join(" and ")+".":"";
}
export function mergeItemRequirements(items,documents={}){
 for(const [id,v] of Object.entries(documents)){
  if(!Object.hasOwn(items,id)||items[id].temporary)continue;
  const record={equip:v?.equip,use:v?.use};
  if(validItemRequirements(record))items[id]={...items[id],requirements:record};
 }
 return items;
}
export async function readItemRequirements(){
 const [{db},{collection,getDocsFromServer}]=await Promise.all([import("../../script/firebase.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js")]);
 const snap=await getDocsFromServer(collection(db,"rpgItemRequirements"));
 return Object.fromEntries(snap.docs.map(d=>[d.id,d.data()]));
}
export async function loadItemRequirements(items){
 let timer;
 try{return mergeItemRequirements(items,await Promise.race([readItemRequirements(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Item requirements timed out")),2500);})]));}
 catch{return items;}
 finally{clearTimeout(timer);}
}
