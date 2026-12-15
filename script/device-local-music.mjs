// Project music deliberately stays in this origin's IndexedDB. Nothing in
// this module syncs to Firebase, shares playlist URLs, or sends file bytes.
const DB = "princesstg-device-music";
const META = "songs";
const AUDIO = "audio";
const LIMIT = 100 * 1024 * 1024;
const MAX_SONGS = 100;
const LABELS = new Map([["mp3","audio/mpeg"],["wav","audio/wav"],["ogg","audio/ogg"],["opus","audio/ogg"],["flac","audio/flac"],["m4a","audio/mp4"],["aac","audio/aac"]]);
let dbPromise;

export const isDeviceMusicId = id => typeof id === "string" && /^device:[a-f0-9-]{36}$/.test(id);
const checkUid = uid => {
  if(typeof uid!=="string" || uid.length<1 || uid.length>128) throw Error("Sign in to use your device music.");
};
function openDb(){
  if(!dbPromise) dbPromise=new Promise((resolve,reject)=>{
    if(!globalThis.indexedDB){reject(Error("This browser does not allow device music storage."));return;}
    const open=indexedDB.open(DB,1);
    open.onupgradeneeded=()=>{
      const meta=open.result.createObjectStore(META,{keyPath:["uid","id"]});
      meta.createIndex("uid","uid");
      open.result.createObjectStore(AUDIO);
    };
    open.onerror=()=>reject(open.error);
    open.onblocked=()=>reject(Error("Close another PrincessTG tab and try again."));
    open.onsuccess=()=>{
      const db=open.result;
      db.onversionchange=()=>{db.close();dbPromise=null;};
      resolve(db);
    };
  }).catch(error=>{dbPromise=null;throw error;});
  return dbPromise;
}
const request = req => new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
const completed = tx => new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error("Device music was not saved."));});
const stripUid = ({uid,...values})=>values;
async function mediaInfo(file){
  if(!(file instanceof Blob) || !file.size || file.size>LIMIT) throw Error("Choose an audio file up to 100 MB.");
  const name=typeof file.name==="string"?file.name:"track";
  const ext=name.toLowerCase().split(".").pop();
  if(!LABELS.has(ext)) throw Error("Choose MP3, WAV, M4A, AAC, OGG, Opus, or FLAC.");
  const bytes=new Uint8Array(await file.slice(0,16).arrayBuffer());
  const magic=(at,s)=>Array.from(s).every((x,i)=>bytes[at+i]===x.charCodeAt(0));
  const frame=bytes[0]===255 && (bytes[1]&0xe0)===0xe0;
  const recognized=ext==="mp3"?(magic(0,"ID3")||frame):ext==="wav"?((magic(0,"RIFF")||magic(0,"RF64"))&&magic(8,"WAVE")):
    ext==="m4a"?magic(4,"ftyp"):ext==="aac"?frame:ext==="flac"?magic(0,"fLaC"):magic(0,"OggS");
  if(!recognized) throw Error("This file does not look like the selected audio format.");
  return {mime:LABELS.get(ext),title:name.replace(/\.[^.]+$/,""),extension:ext};
}

export async function listDeviceMusic(uid) {
  checkUid(uid);
  const db=await openDb();
  const rows=await request(db.transaction(META).objectStore(META).index("uid").getAll(uid));
  return rows.map(stripUid).sort((a,b)=>b.createdAt-a.createdAt||a.title.localeCompare(b.title));
}

export async function getDeviceMusic(uid,id) {
  checkUid(uid);
  if(!isDeviceMusicId(id))return null;
  const db=await openDb();
  const tx=db.transaction([META,AUDIO]);
  const key=[uid,id];
  const [row,blob]=await Promise.all([request(tx.objectStore(META).get(key)),request(tx.objectStore(AUDIO).get(key))]);
  return row&&blob?{...stripUid(row),blob}:null;
}

export async function addDeviceMusic(uid,file,{title}={}) {
  checkUid(uid);
  const info=await mediaInfo(file);
  const clean=String(title??info.title).replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,160)||"Untitled track";
  const filename=clean.replace(/[<>:"/\\|?*]/g,"_").replace(/[. ]+$/,"")||"Untitled track";
  const row={uid,id:"device:"+crypto.randomUUID(),title:clean,filename:filename+"."+info.extension,mime:info.mime,size:file.size,createdAt:Date.now()};
  const db=await openDb();
  const tx=db.transaction([META,AUDIO],"readwrite");
  const meta=tx.objectStore(META), audio=tx.objectStore(AUDIO);
  let full=false;
  // Check the per-account cap and write both records in the same transaction.
  const count=meta.index("uid").count(uid);
  count.onsuccess=()=>{
    if(count.result>=MAX_SONGS){full=true;tx.abort();return;}
    meta.add(row);
    audio.add(file.slice(0,file.size,info.mime),[uid,row.id]);
  };
  try { await completed(tx); }
  catch(error){if(full)throw Error("Your device library has 100 tracks. Remove one to add another.");if(error.name==="QuotaExceededError")throw Error("This browser is out of storage. Remove other locally saved files and try again.");throw error;}
  return stripUid(row);
}

export async function removeDeviceMusic(uid,id) {
  checkUid(uid);
  if(!isDeviceMusicId(id))return;
  const db=await openDb();
  const tx=db.transaction([META,AUDIO],"readwrite");
  const key=[uid,id];
  tx.objectStore(META).delete(key);
  tx.objectStore(AUDIO).delete(key);
  await completed(tx);
}
