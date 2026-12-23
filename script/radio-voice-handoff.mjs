// Temporary same-origin local browser transfer. No auth token, network request,
// paid generation, or public storage write is performed by this bridge.
const DB="ptg-radio-voice-handoffs",STORE="jobs",TTL=6*3600000,MAX_BYTES=100*1024*1024;
const uidOk=uid=>typeof uid==="string"&&/^[a-zA-Z0-9_-]{1,128}$/.test(uid);
const idOk=id=>typeof id==="string"&&/^[a-z0-9-]{8,64}$/.test(id);
const destOk=dest=>dest==="commercial"||dest==="show";
export function validateVoiceScript(value){
 if(typeof value!=="string"||!value.trim())throw Error("Attach or enter an Episode Builder script first.");
 if(new TextEncoder().encode(value).length>200000)throw Error("Split the script into smaller sections (maximum 200 KB per transfer).");
 return value;
}
export function makeVoiceHandoff({uid,destination,script,title="",id=crypto.randomUUID(),now=Date.now()}){
 if(!uidOk(uid)||!idOk(id)||!destOk(destination)||!Number.isFinite(now))throw Error("Invalid Voice Studio transfer.");
 return {id,uid,destination,script:validateVoiceScript(script),title:String(title||"").trim().slice(0,120)||(destination==="show"?"Generated host segment":"Generated commercial voice"),createdAt:now,expiresAt:now+TTL,status:"script"};
}
export function validVoiceHandoff(job,uid,now=Date.now()){
 return !!(job&&uidOk(uid)&&job.uid===uid&&idOk(job.id)&&destOk(job.destination)&&Number.isFinite(job.expiresAt)&&job.expiresAt>now&&["script","ready"].includes(job.status));
}
export async function renderedWavDuration(blob,destination){
 if(!(blob instanceof Blob)||blob.size<45||blob.size>MAX_BYTES||!destOk(destination))throw Error("Rendered audio must be WAV under 100 MB. Split longer episodes into shorter pieces.");
 const v=new DataView(await blob.slice(0,44).arrayBuffer());
 if(v.getUint32(0)!==0x52494646||v.getUint32(8)!==0x57415645||v.getUint32(12)!==0x666d7420||v.getUint16(20,true)!==1||v.getUint32(36)!==0x64617461)throw Error("This is not the Episode Builder PCM WAV output.");
 const rate=v.getUint32(28,true),bytes=v.getUint32(40,true),length=bytes/rate;
 if(!rate||bytes+44!==blob.size||!Number.isFinite(length)||length<1||length>(destination==="commercial"?90:3600))throw Error(destination==="commercial"?"A commercial must be 1–90 seconds. Use shorter speech sections.":"A show audio piece must be 1 second to 1 hour.");
 return length;
}
function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:"id"});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function op(mode,fn){
 const db=await openDB();
 try{return await new Promise((ok,no)=>{const tx=db.transaction(STORE,mode),r=fn(tx.objectStore(STORE));tx.oncomplete=()=>ok(r.result);tx.onabort=tx.onerror=()=>no(tx.error||r.error);});}
 finally{db.close();}
}
export async function createVoiceHandoff(input){const job=makeVoiceHandoff(input);await op("readwrite",s=>s.put(job));return job;}
export async function getVoiceHandoff(id,uid){
 if(!idOk(id)||!uidOk(uid))return null;
 const job=await op("readonly",s=>s.get(id));return validVoiceHandoff(job,uid)?job:null;
}
export async function listVoiceHandoffs(uid,destination){
 if(!uidOk(uid)||!destOk(destination))return [];
 const now=Date.now(),rows=await op("readonly",s=>s.getAll());
 for(const row of rows)if(row.expiresAt<=now)await op("readwrite",s=>s.delete(row.id));
 return rows.filter(j=>validVoiceHandoff(j,uid,now)&&j.destination===destination).sort((a,b)=>b.createdAt-a.createdAt);
}
export async function completeVoiceHandoff(id,uid,blob){
 const job=await getVoiceHandoff(id,uid);if(!job)throw Error("Voice Studio transfer expired or belongs to another account. Open a fresh transfer.");
 const durationSeconds=await renderedWavDuration(blob,job.destination),ready={...job,status:"ready",blob,durationSeconds};
 await op("readwrite",s=>s.put(ready));
 try{const channel=new BroadcastChannel("ptg-radio-voice-ready");channel.postMessage({id:job.id,destination:job.destination});channel.close();}catch{}
 return ready;
}
export async function consumeVoiceHandoff(id,uid){
 const row=await getVoiceHandoff(id,uid);if(!row||row.status!=="ready")throw Error("No completed transfer for this account.");
 await op("readwrite",s=>s.delete(id));
}
