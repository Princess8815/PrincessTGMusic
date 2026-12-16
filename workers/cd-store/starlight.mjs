
import {activeTier,meetsTier} from "../../script/membership-tiers.mjs";
import {scheduledMembership} from "../../script/membership-schedule.mjs";
import {accessToken,verifyFirebaseIdentity} from "./rewards.js";
import {validId,validPrice,purchaseCheck,BUILTIN_TYPES} from "../../script/starlight-model.mjs";
import {isGroveCollectible} from "../../script/gilded-grove-collectible.mjs";
import {buyGroveWithStorage} from "./grove-purchase.mjs";
import {REALM_PACKS} from "../../script/realm-collectibles.mjs";
import {CARDS} from "../../script/realm-cards.js";
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const fields=data=>Object.fromEntries(Object.entries(data).map(([k,v])=>[k,typeof v==="string"?{stringValue:v}:typeof v==="boolean"?{booleanValue:v}:{integerValue:String(v)}]));
const decode=d=>d?Object.fromEntries(Object.entries(d.fields||{}).map(([k,v])=>[k,"integerValue" in v?Number(v.integerValue):v.stringValue??v.booleanValue])):null;
export function starlightOrigin(env,origin){
 if(env.STORE_MODE!=="live"||typeof origin!=="string")return false;
 if(/^http:\/\/(localhost|127\.0\.0\.1)(?::[0-9]{1,5})?$/.test(origin))return true;
 const host=env.STARLIGHT_PREVIEW_HOST,suffix="."+host,h=origin.slice(8);
 return !!host&&origin.startsWith("https://")&&h.endsWith(suffix)&&/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(h.slice(0,-suffix.length));
}
export async function purchaseWithStorage({read,commit,root,uid,itemId,expectedPrice,expectedRevision,requestId,saveId}){
 const pack=REALM_PACKS.find(p=>p.id===itemId);if(pack)return buyRealmPack({read,commit,root,uid,pack,expectedPrice,requestId});
 if(isGroveCollectible(itemId))return buyGroveWithStorage({read,commit,root,uid,expectedPrice,expectedRevision,saveId});
 const userPath="users/"+uid,itemPath="starlightItems/"+itemId,walletPath=userPath+"/wallets/starCoins",ownedPath=userPath+"/starlightCollectibles/"+itemId;
 const verify=(path,d)=>({verify:root+"/"+path,currentDocument:{updateTime:d.updateTime}});
 for(let n=0;n<5;n++){
  const [account,item,wallet,owned]=await Promise.all([read(userPath),read(itemPath),read(walletPath),read(ownedPath)]);
  const data=decode(item),result=purchaseCheck({account:decode(account),item:data,wallet:decode(wallet),owned:!!owned,expectedPrice});
  if(result.alreadyOwned)return result;
  if(!account?.updateTime||!wallet?.updateTime||!item?.updateTime)fail("Purchase records unavailable.",503);
  const writes=[verify(userPath,account),verify(itemPath,item),
   {update:{name:root+"/"+walletPath,fields:fields({currency:"starCoins",balance:result.balance})},updateMask:{fieldPaths:["currency","balance"]},currentDocument:{updateTime:wallet.updateTime}},
   {update:{name:root+"/"+ownedPath,fields:{...fields({itemId,name:data.name,typeId:data.typeId,image:data.image,pricePaid:data.price,source:"starlight-store"}),foundAt:{timestampValue:new Date().toISOString()}}},currentDocument:{exists:false}}];
  if(data.aqualilyExclusive===true){
   const role=decode(account)?.role;
   if(role==="banned")fail("An active account is required.",403);
   const staff=["owner","admin"].includes(role),path=(staff?"staffMembershipOverrides/":"memberships/")+uid,record=await read(path),member=record?.fields;
   const tier=staff?activeTier({staff:true,override:member?.mode?.stringValue}):scheduledMembership({
    tier:member?.tier?.stringValue,expiresAt:member?.expiresAt?.timestampValue,
    creditGrants:member?.creditGrants?.stringValue,legacyUntil:member?.legacyUntil?.timestampValue
   }).tier;
   if(!meetsTier(tier,"aqualily"))fail("This collectible requires Aqualily or Marina membership.",403);
   // Re-read the entitlement on a concurrent renewal, refund or staff mode change.
   if(record&&!record.updateTime)fail("Membership verification unavailable.",503);
   writes.push(record?verify(path,record):{verify:root+"/"+path,currentDocument:{exists:false}});
  }
  if(!BUILTIN_TYPES.some(t=>t.id===data.typeId)){const path="starlightTypes/"+data.typeId,category=await read(path);if(!category?.updateTime)fail("Collection type unavailable.",409);writes.push(verify(path,category));}
  if(await commit(writes))return result;
 }
 fail("Store changed during purchase. Refresh and retry.",409);
}
export async function buyStarlight(env,input){
 if(env.STORE_MODE!=="live"||!env.FIREBASE_PROJECT||env.REWARD_FIREBASE_PROJECT!==env.FIREBASE_PROJECT)fail("Starlight Store is not configured.",503);
 if(!input||!validId(input.itemId)||!validPrice(input.expectedPrice)||Object.keys(input).some(k=>!["idToken","itemId","expectedPrice",...(REALM_PACKS.some(p=>p.id===input.itemId)?["requestId"]:[]),...(isGroveCollectible(input.itemId)?["expectedRevision","saveId"]:[])].includes(k)))fail("Invalid purchase request.");
 const uid=await verifyFirebaseIdentity(env.FIREBASE_PROJECT,input.idToken,true),token=await accessToken(env,env.FIREBASE_PROJECT);
 const root="projects/"+env.FIREBASE_PROJECT+"/databases/(default)/documents",url="https://firestore.googleapis.com/v1/"+root,headers={Authorization:"Bearer "+token,"Content-Type":"application/json"};
 const read=async path=>{const r=await fetch(url+"/"+path.split("/").map(encodeURIComponent).join("/"),{headers});if(r.status===404)return null;if(!r.ok)fail("Store records unavailable.",503);return r.json();};
 const commit=async writes=>{const r=await fetch(url+":commit",{method:"POST",headers,body:JSON.stringify({writes})});if(r.ok)return true;const err=await r.json().catch(()=>({}));if([409,412].includes(r.status)||["ABORTED","FAILED_PRECONDITION","ALREADY_EXISTS"].includes(err.error?.status))return false;fail("Purchase not confirmed. Retry to check ownership.",503);};
 return purchaseWithStorage({read,commit,root,uid,itemId:input.itemId,expectedPrice:input.expectedPrice,expectedRevision:input.expectedRevision,requestId:input.requestId,saveId:input.saveId});
}

export async function buyRealmPack({read,commit,root,uid,pack,expectedPrice,requestId}){
 if(!/^[a-f0-9-]{36}$/.test(requestId||""))fail("Invalid pack request ID.");
 if(expectedPrice!==pack.price)fail("Pack price changed.",409);
 const base="users/"+uid, walletPath=base+"/wallets/starCoins", receiptPath=base+"/realmPackReceipts/"+requestId;
 const pool=CARDS.filter(c=>!c.exclusive&&(!pack.type||c.type===pack.type));
 const weights={Common:60,Uncommon:25,Rare:10,Epic:4.5,Mythic:.5};
 const roll=()=>{const weighted=pool.map(c=>({c,w:(weights[c.rarity]||0)/pool.filter(x=>x.rarity===c.rarity).length}));let n=crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*weighted.reduce((a,x)=>a+x.w,0);return (weighted.find(x=>(n-=x.w)<0)||weighted.at(-1)).c.id;};
 const cards=Array.from({length:5},roll);
 for(let i=0;i<5;i++){const [account,wallet,receipt]=await Promise.all([read(base),read(walletPath),read(receiptPath)]);
 if(!account?.updateTime||decode(account)?.status&&decode(account).status!=="active")fail("An active account is required.",403);
 if(receipt){if(receipt.fields?.pack?.stringValue!==pack.id)fail("Request ID already used.",409);return {cards:receipt.fields.cards.arrayValue.values.map(v=>v.stringValue),alreadyOwned:true,balance:decode(wallet)?.balance};}
 const balance=decode(wallet)?.balance;if(!wallet?.updateTime||!Number.isSafeInteger(balance)||balance<pack.price)fail("Not enough Star Coins.",409);
 const writes=[{verify:root+"/"+base,currentDocument:{updateTime:account.updateTime}},{update:{name:root+"/"+walletPath,fields:fields({balance:balance-pack.price})},updateMask:{fieldPaths:["balance"]},currentDocument:{updateTime:wallet.updateTime}},{update:{name:root+"/"+receiptPath,fields:{...fields({pack:pack.id,price:pack.price}),cards:{arrayValue:{values:cards.map(id=>({stringValue:id}))}},createdAt:{timestampValue:new Date().toISOString()}}},currentDocument:{exists:false}}];
 if(await commit(writes))return {cards,balance:balance-pack.price,charged:pack.price};}
 fail("Pack purchase not confirmed. Retry the same request.",409);
}
