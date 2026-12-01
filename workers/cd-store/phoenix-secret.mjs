import {accessToken,verifyFirebaseIdentity} from "./rewards.js";
import {PHOENIX_ID,PHOENIX_NAME} from "../../script/phoenix-secret.mjs";
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
export async function phoenixListen(env,input){
 if(env.STORE_MODE!=="live"||!env.FIREBASE_PROJECT)fail("Unavailable.",503);
 const uid=await verifyFirebaseIdentity(env.FIREBASE_PROJECT,input.idToken,false);
 const token=await accessToken(env,env.FIREBASE_PROJECT),root="projects/"+env.FIREBASE_PROJECT+"/databases/(default)/documents",base="https://firestore.googleapis.com/v1/"+root,headers={Authorization:"Bearer "+token,"Content-Type":"application/json"};
 const account="users/"+uid,owned=account+"/starlightCollectibles/"+PHOENIX_ID,session=account+"/realmSecretSessions/phoenix";
 const read=async path=>{const r=await fetch(base+"/"+path.split("/").map(encodeURIComponent).join("/"),{headers});if(r.status===404)return null;if(!r.ok){console.error("[Phoenix] read failed",r.status);fail("Phoenix record read failed ("+r.status+").",503);}return r.json();};
 const commit=async writes=>{const r=await fetch(base+":commit",{method:"POST",headers,body:JSON.stringify({writes})});if(r.ok)return true;const e=await r.json().catch(()=>({}));if([409,412].includes(r.status)||["ABORTED","FAILED_PRECONDITION","ALREADY_EXISTS"].includes(e.error?.status))return false;fail("Unavailable.",503);};
 const str=x=>({stringValue:x}),num=x=>({integerValue:String(x)}),now=Date.now();
 const profile=await read(account);if(!profile||!["active",undefined].includes(profile.fields?.status?.stringValue))fail("Active account required.",403);
 if(await read(owned))return {owned:true};
 if(input.action==="start"){
 const duration=Math.ceil(Number(input.duration));if(!Number.isFinite(duration)||duration<20||duration>1800)fail("Invalid track duration.");
 for(let i=0;i<3;i++){const old=await read(session),id=crypto.randomUUID();if(await commit([{update:{name:root+"/"+session,fields:{id:str(id),started:num(now),duration:num(duration)}},currentDocument:old?{updateTime:old.updateTime}:{exists:false}}]))return {id};}fail("Retry.",409);
 }
 if(input.action!=="claim")fail("Invalid action.");
 const old=await read(session),f=old?.fields;
 if(!f||f.id?.stringValue!==input.sessionId||now-Number(f.started?.integerValue)<Number(f.duration?.integerValue)*900||now-Number(f.started?.integerValue)>3600000)fail("Listening session incomplete.",409);
 // Use the same create-only Firestore REST operation as existing collectible rewards.
 // The document ID is deterministic, so a retry cannot award a second collectible.
 const fields={itemId:str(PHOENIX_ID),name:str(PHOENIX_NAME),typeId:str("dragons"),source:str("secret-song"),foundAt:{timestampValue:new Date(now).toISOString()}};
 const response=await fetch(base+"/"+account+"/starlightCollectibles?documentId="+encodeURIComponent(PHOENIX_ID),{method:"POST",headers,body:JSON.stringify({fields})});
 if(response.ok)return {owned:true,newlyUnlocked:true};
 const err=await response.json().catch(()=>({}));
 if(response.status===409||err.error?.status==="ALREADY_EXISTS"){if(await read(owned))return {owned:true};}
 console.error("[Phoenix] collectible create failed",response.status,err.error?.status,err.error?.message);
 fail("Phoenix award failed (Firestore "+(err.error?.status||response.status)+"). Retry.",503);
}
