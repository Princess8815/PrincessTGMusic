import {scopedKey} from "./novel-core.mjs";
const DATABASE="starlight-novel-crafter";
export function createNovelStore(indexedDB,KeyRange){
 let opening;
 function open(){
  if(!opening)opening=new Promise((resolve,reject)=>{
   const req=indexedDB.open(DATABASE,1);
   req.onupgradeneeded=()=>{
    const p=req.result.createObjectStore("projects",{keyPath:["scope","id"]});
    p.createIndex("by-account","scope",{unique:false});
   };
   req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();opening=null;};resolve(req.result);};
   req.onerror=()=>{opening=null;reject(req.error||Error("Local storage is unavailable."));};
   req.onblocked=()=>reject(Error("Close older Novel Crafter tabs to open local storage."));
  });
  return opening;
 }
 async function tx(mode,operation){
  const database=await open();
  return new Promise((resolve,reject)=>{
   const trans=database.transaction("projects",mode),request=operation(trans.objectStore("projects"));
   let value;
   request.onsuccess=()=>{value=request.result;};
   trans.oncomplete=()=>resolve(value);
   trans.onerror=()=>reject(trans.error||request.error||Error("The local write failed."));
   trans.onabort=()=>reject(trans.error||Error("The local write was interrupted."));
  });
 }
 const assert=scope=>{if(typeof scope!=="string"||!scope)throw Error("Sign in to open local projects.");};
 return {
  async put(scope,project){assert(scope);const copy=structuredClone(project);return tx("readwrite",s=>s.put({scope,id:copy.id,project:copy}));},
  async get(scope,id){assert(scope);return (await tx("readonly",s=>s.get(scopedKey(scope,id))))?.project??null;},
  async list(scope){assert(scope);return (await tx("readonly",s=>s.index("by-account").getAll(KeyRange.only(scope)))).map(r=>r.project).sort((a,b)=>b.updated-a.updated);},
  async remove(scope,id){assert(scope);await tx("readwrite",s=>s.delete(scopedKey(scope,id)));}
 };
}
