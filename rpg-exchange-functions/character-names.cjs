"use strict";
const {createHash,randomUUID}=require("node:crypto");
const {validSaveId}=require("./character-slots.cjs");
const choices={eyes:["Round","Sleepy","Sparkle"],gillStyle:["Feathery","Rounded","Long"],tail:["Curved","Straight","Fan"],pattern:["Plain","Spots","Freckles","Stripes"],head:["None","Bow","Flower","Beanie","Crown"],face:["None","Round glasses","Square glasses"],neck:["None","Scarf","Necklace","Bow tie"]};
const colors=["skin","belly","gills","eyeColor","accessoryColor"];
function normalizedCharacterName(name){
 if(typeof name!=="string"||name.length>24||name!==name.trim()||/[\p{Cc}\p{Cf}<>]/u.test(name))return null;
 const key=name.normalize("NFKC").trim().replace(/\s+/gu," ").toLowerCase();
 return key||null;
}
function characterNameKey(name){const key=normalizedCharacterName(name);return key?createHash("sha256").update(key).digest("hex"):null;}
function validatedCharacter(c){
 if(!c||typeof c!=="object"||Array.isArray(c)||Object.keys(c).length!==15||!characterNameKey(c.name))return null;
 if(typeof c.pronouns!=="string"||!c.pronouns.trim()||c.pronouns.length>40||/[\p{Cc}\p{Cf}<>]/u.test(c.pronouns)||typeof c.blush!=="boolean")return null;
 if(colors.some(key=>typeof c[key]!=="string"||!/^#[a-f\d]{6}$/i.test(c[key])))return null;
 if(Object.entries(choices).some(([k,values])=>!values.includes(c[k])))return null;
 return {name:c.name,pronouns:c.pronouns,...Object.fromEntries([...colors,...Object.keys(choices)].map(k=>[k,c[k]])),blush:c.blush};
}
function validMode(m){return m&&Object.keys(m).length===4&&[m.iron,m.traveler,m.adventurous].every(v=>typeof v==="boolean")&&["easy","normal","hardcore"].includes(m.difficulty);}
function createCharacterNameApi({db,onCall,FieldValue,fail}){
 return onCall({region:"us-central1",maxInstances:10},async req=>{
  const uid=req.auth?.uid;if(!uid)fail("unauthenticated","Sign in first.");
  const {saveId="character",revision,character,registerLegacy=false}=req.data??{};
  if(!validSaveId(saveId)||typeof revision!=="string"||revision.length<1||revision.length>80||typeof registerLegacy!=="boolean")fail("invalid-argument","Invalid character slot or save revision.");
  const profile=validatedCharacter(character);if(!profile)fail("invalid-argument","Choose a valid name and character appearance.");
  const key=characterNameKey(profile.name),saveRef=db.doc("users/"+uid+"/rpgSaves/"+saveId),claimRef=db.doc("rpgCharacterNames/"+key);
  return db.runTransaction(async tx=>{
   const [account,save,claim]=await Promise.all([tx.get(db.doc("users/"+uid)),tx.get(saveRef),tx.get(claimRef)]);
   const owner=account.data();if(!owner||(owner.status??"active")!=="active"||owner.role==="banned")fail("permission-denied","Active account required.");
   const record=save.data(),state=record?.state;if(!state||record.revision!==revision)fail("aborted","Character changed; save and try again.");
   const priorName=state.character?.name??"",existing=claim.data();
   if(!registerLegacy&&!validMode(state.features?.characterMode))fail("failed-precondition","Save a character with valid mode choices first.");
   if(priorName&&priorName!==profile.name)fail("failed-precondition","Character names cannot be changed.");
   if(registerLegacy&&!priorName)fail("failed-precondition","No legacy character name.");
   if(existing&&(existing.uid!==uid||existing.saveId!==saveId)){
    if(registerLegacy&&priorName)return {revision,registered:false,legacyDuplicate:true};
    fail("already-exists","That character name is taken. Choose another.");
   }
   if(state.features?.hardcoreDeath)fail("failed-precondition","This character is no longer playable.");
   if(!registerLegacy&&priorName&&state.features?.characterNameKey===key&&existing)return {revision,registered:true,nameKey:key,character:state.character};
   if(!existing)tx.create(claimRef,{uid,saveId,displayName:profile.name,claimedAt:FieldValue.serverTimestamp()});
   const next=randomUUID();
   tx.update(saveRef,{state:{...state,character:registerLegacy?state.character:profile,features:{...state.features,characterNameKey:key}},revision:next,updatedAt:FieldValue.serverTimestamp()});
   return {revision:next,registered:true,nameKey:key,character:registerLegacy?state.character:profile};
  });
 });
}
module.exports={createCharacterNameApi,characterNameKey,validatedCharacter};
