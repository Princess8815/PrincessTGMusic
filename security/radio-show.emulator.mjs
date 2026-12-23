// Isolated Firebase emulators only. Never run against a real project.
import assert from "node:assert/strict";
const PROJECT="demo-princesstg-radio",FIRESTORE=process.env.FIRESTORE_EMULATOR_HOST||"127.0.0.1:18888",AUTH=process.env.FIREBASE_AUTH_EMULATOR_HOST||"127.0.0.1:19099",STORAGE=process.env.FIREBASE_STORAGE_EMULATOR_HOST||"127.0.0.1:19199";
for(const h of [FIRESTORE,AUTH,STORAGE])assert.match(h,/^(127[.]0[.]0[.]1|localhost):\d+$/);
const db="http://"+FIRESTORE+"/v1/projects/"+PROJECT+"/databases/(default)/documents",store="http://"+STORAGE+"/v0/b/"+PROJECT+".appspot.com/o";
const toField=v=>v instanceof Date?{timestampValue:v.toISOString()}:typeof v==="string"?{stringValue:v}:typeof v==="boolean"?{booleanValue:v}:typeof v==="number"?{doubleValue:v}:Array.isArray(v)?{arrayValue:{values:v.map(toField)}}:{mapValue:{fields:fields(v)}};
const fields=v=>Object.fromEntries(Object.entries(v).map(([k,x])=>[k,toField(x)]));
const headers=(token,contentType="application/json")=>({"Content-Type":contentType,...(token?{Authorization:"Bearer "+token}:{})});
async function put(path,value,token){return fetch(db+"/"+path,{method:"PATCH",headers:headers(token),body:JSON.stringify({fields:fields(value)})});}
async function get(path,token){return fetch(db+"/"+path,{headers:headers(token)});}
async function make(role){
 const result=await fetch("http://"+AUTH+"/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake",{method:"POST",headers:headers(),body:JSON.stringify({email:role+"-"+Date.now()+"@fixture.invalid",password:"fixture-password-123",returnSecureToken:true})});
 assert.equal(result.status,200);const {localId,idToken}=await result.json();
 const row=await put("users/"+localId,{role,status:"active"},"owner");assert.equal(row.status,200);return idToken;
}
const staff=await make("admin"),member=await make("user");
const id="show-fixture12345",asset="fixture123456789.mp3",path="radio-shows/"+asset;
const draft={draft:{id,title:"Private fixture",segments:[{type:"audio",path,title:"Silent probe",durationSeconds:10}],airings:[]},updatedAt:new Date()};
assert.equal((await put("radioShowDrafts/"+id,draft,staff)).status,200);
assert.equal((await get("radioShowDrafts/"+id,staff)).status,200);
assert.equal((await get("radioShowDrafts/"+id,member)).status,403);
assert.equal((await get("radioShowDrafts/"+id)).status,403);
assert.equal((await put("radioShowDrafts/"+id,draft,member)).status,403);
assert.equal((await put("radioShowDrafts/"+id,{draft:{...draft.draft,title:""}},staff)).status,403);
assert.equal((await put("radioShowAssets/"+asset,{enabled:true,availableAt:new Date(),showId:id},member)).status,403);
const upload=await fetch(store+"?uploadType=media&name="+encodeURIComponent(path),{method:"POST",headers:headers(staff,"audio/mpeg"),body:new Uint8Array([0xff,0xfb,0x90,0x64])});
assert.ok(upload.ok,"staff clip upload: "+upload.status+" "+await upload.text());
const media=store+"/"+encodeURIComponent(path)+"?alt=media";
assert.equal((await fetch(media)).status,403);
assert.equal((await fetch(media,{headers:headers(member)})).status,403);
assert.ok((await fetch(media,{headers:headers(staff)})).ok);
assert.equal((await put("radioShowAssets/"+asset,{enabled:true,availableAt:new Date(Date.now()+3600000),showId:id},staff)).status,200);
assert.equal((await fetch(media)).status,403,"published future clip still private");
assert.equal((await put("radioShowAssets/"+asset,{enabled:true,availableAt:new Date(Date.now()-10000),showId:id},staff)).status,200);
assert.ok((await fetch(media)).ok,"scheduled published clip available anonymously");
assert.equal((await put("radioShowAssets/"+asset,{enabled:false,availableAt:new Date(Date.now()-10000),showId:id},staff)).status,200);
assert.equal((await fetch(media)).status,403,"unpublish revokes anonymous rule access");
console.log("Local emulator: drafts and uploads staff-only; public media denied before airtime, allowed after, denied on unpublish.");

const adId="ad-fixture123456",adAsset="commercial123456.mp3",adPath="radio-shows/"+adAsset;
const createAd=await fetch(store+"?uploadType=media&name="+encodeURIComponent(adPath),{method:"POST",headers:headers(staff,"audio/mpeg"),body:new Uint8Array([0xff,0xfb,0x90,0x64])});
assert.ok(createAd.ok);
const adMedia=store+"/"+encodeURIComponent(adPath)+"?alt=media";
assert.equal((await fetch(adMedia)).status,403);
assert.equal((await put("radioShowAssets/"+adAsset,{enabled:true,availableAt:new Date(),showId:adId},member)).status,403);
assert.equal((await put("radioShowAssets/"+adAsset,{enabled:true,availableAt:new Date(Date.now()-1000),showId:adId},staff)).status,200);
assert.ok((await fetch(adMedia)).ok);
assert.equal((await put("radioShowAssets/"+adAsset,{enabled:false,availableAt:new Date(),showId:adId},staff)).status,200);
assert.equal((await fetch(adMedia)).status,403);
console.log("Commercial upload: staff-only until assigned; single public file; stopping revokes anonymous retrieval.");


const privateAdDraft={draft:{id:"show-adlib-privatefixture",title:"Private ad title",segments:[{type:"commercial-library",id:"ad-privatefixture",path:"radio-shows/privatefixture.mp3",title:"Private ad title",durationSeconds:20,stations:[]}],airings:[],pools:{adLibrary:true}},updatedAt:new Date()};
const libraryPath="radioShowDrafts/"+privateAdDraft.draft.id;
assert.equal((await put(libraryPath,privateAdDraft,staff)).status,200);
assert.equal((await get(libraryPath,staff)).status,200);
assert.equal((await get(libraryPath,member)).status,403);
assert.equal((await get(libraryPath)).status,403);
assert.equal((await put(libraryPath,privateAdDraft,member)).status,403);
console.log("Private ad library metadata: staff-only reads and writes, no new rule change.");
