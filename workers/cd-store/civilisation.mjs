import {verifiedCampaignService} from "./civilisation-verified.mjs";
import {civilisationPresenceService} from "./civilisation-presence.mjs";

import {accessToken,verifyFirebaseIdentity} from "./rewards.js";
import {advanceCivilisation,restoreCivilisation,grossProductionRate,serializeCivilisation} from "../../script/axolotl-civilisation-core.mjs";
import {applyItem,emptyShop,itemOffer,serverFor,validItemUse,ITEMS,PORTABLE_CAMPAIGN_ITEMS,SOLO_STORE_ITEMS,portableCampaignOffer} from "../../script/axolotl-civilisation-shop-core.mjs";

const fail=(message,status)=>{throw Object.assign(Error(message),{status});};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const campaignId=id=>typeof id==="string"&&/^[A-Za-z0-9-]{1,80}$/.test(id);
const integer=n=>({integerValue:String(n)});
const str=s=>({stringValue:s});
const pre=d=>d?{updateTime:d.updateTime}:{exists:false};
const fields=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,encode(v)]));
function encode(v) {
  if(v===null)return {nullValue:null};
  if(Number.isSafeInteger(v))return integer(v);
  if(typeof v==="number"&&Number.isFinite(v))return {doubleValue:v};
  if(typeof v==="string")return str(v);
  if(typeof v==="boolean")return {booleanValue:v};
  if(Array.isArray(v))return {arrayValue:{values:v.map(encode)}};
  if(v&&typeof v==="object")return {mapValue:{fields:fields(v)}};
  throw Error("Unsupported village value");
}
function decode(v) {
  if(v?.arrayValue)return (v.arrayValue.values??[]).map(decode);
  if(v?.mapValue)return Object.fromEntries(Object.entries(v.mapValue.fields||{}).map(([k,x])=>[k,decode(x)]));
  if(v&&"integerValue"in v)return Number(v.integerValue);
  return v?.doubleValue??v?.stringValue??v?.booleanValue??null;
}
function verifyRequest(input) {
  const server=serverFor(input?.server);
  if(!server||server.locked||!server.shop)fail("Server closed or shop unavailable.",403);
  if(input.action==="state")return;
  if(input.action==="buy-portable"){
    if(input.server!=="solo"||!SOLO_STORE_ITEMS.includes(input.item)||!campaignId(input.campaignId)||
      !uuid.test(input.requestId||"")||typeof input.expectedOffer!=="string"||input.expectedOffer.length>180||(input.quantity!==undefined&&input.quantity!==1))fail("Invalid Solo purchase request.",400);
    return;
  }
  if(PORTABLE_CAMPAIGN_ITEMS.includes(input.item)||ITEMS[input.item]?.kind==="soloConsumable")fail("Choose a Solo campaign before buying this item.",400);
  if(!["buy","use"].includes(input.action)||!uuid.test(input.requestId||"")||!Number.isSafeInteger(input.revision)||input.revision<1
    ||!Object.hasOwn(ITEMS,input.item))fail("Invalid item request.",400);
  if(input.action==="use"&&!validItemUse(ITEMS[input.item],input))fail("Invalid item target.",400);
}
async function buyPortableCampaignItem({read,commit,root,uid,input,clock}){
  const user="users/"+uid, walletPath=user+"/wallets/starCoins", id=input.requestId.toLowerCase();
  const receiptPath=user+"/civilisationShopReceipts/"+id, item=portableCampaignOffer(input.item);
  const {price,contents,reference}=item;
  const granted={id,campaignId:input.campaignId,item:input.item,quantity:1,contents};
  const message=item.name+" purchased for this Solo campaign.";
  for(let attempt=0;attempt<4;attempt++){
    const [account,wallet,receipt]=await Promise.all([read(user),read(walletPath),read(receiptPath)]);
    if(!account?.updateTime||(account.fields?.status?.stringValue||"active")!=="active"||account.fields?.role?.stringValue==="banned")
      fail("Active verified account required.",403);
    const balance=Number(wallet?.fields?.balance?.integerValue||0);
    if(!Number.isSafeInteger(balance)||balance<0)fail("Wallet unavailable.",503);
    if(receipt){
      const saved=receipt.fields;
      if(saved?.action?.stringValue!=="buy-portable"||saved.item?.stringValue!==granted.item||
         saved.server?.stringValue!=="solo"||saved.campaignId?.stringValue!==granted.campaignId)
        fail("Purchase reference already used.",409);
      return {balance,receipt:{...granted,contents:decode(saved.contents)??contents},message:saved.message?.stringValue??message,serverNow:clock()};
    }
    if(input.expectedOffer!==reference)fail("The price or contents changed. Refresh the shop before buying.",409);
    if(balance<price)fail("Not enough Star Coins.",409);
    const writes=[
      {verify:root+"/"+user,currentDocument:pre(account)},
      {update:{name:root+"/"+walletPath,fields:{currency:str("starCoins"),balance:integer(balance-price)}},
        updateMask:{fieldPaths:["balance","currency"]},currentDocument:pre(wallet)},
      {update:{name:root+"/"+receiptPath,fields:{item:str(granted.item),server:str("solo"),message:str(message),
        price:integer(price),action:str("buy-portable"),campaignId:str(granted.campaignId),quantity:integer(1),contents:encode(contents)}},
        currentDocument:{exists:false}},
    ];
    if(await commit(writes))return {balance:balance-price,receipt:granted,message,serverNow:clock()};
  }
  fail("Purchase could not be confirmed. Retry the same purchase from this campaign.",409);
}
export async function civilisationWithStorage({read,commit,root,uid,input,clock=Date.now,randomTile=(count)=>Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]/2**32*count)}) {
  verifyRequest(input);
  if(input.action==="buy-portable")return buyPortableCampaignItem({read,commit,root,uid,input,clock});
  const user="users/"+uid, slot=serverFor(input.server).saveId;
  const walletPath=user+"/wallets/starCoins", villagePath=user+"/civilisationSaves/"+slot;
  const shopPath=user+"/civilisationShop/"+slot;
  const receiptPath=input.action!=="state"?user+"/civilisationShopReceipts/"+input.requestId:null;
  for(let attempt=0;attempt<4;attempt++){
    const [account,walletDoc,villageDoc,shopDoc,receipt]=await Promise.all([
      read(user),read(walletPath),read(villagePath),read(shopPath),receiptPath?read(receiptPath):null
    ]);
    if(!account?.updateTime||(account.fields?.status?.stringValue||"active")!=="active"||
      account.fields?.role?.stringValue==="banned")fail("Active verified account required.",403);
    const balance=Number(walletDoc?.fields?.balance?.integerValue||0);
    if(!Number.isSafeInteger(balance)||balance<0)fail("Wallet unavailable.",503);
    const meta=shopDoc?JSON.parse(shopDoc.fields.payload.stringValue):emptyShop();
    meta.speedups ??= {};
    const village=villageDoc?{state:decode(villageDoc.fields.state),revision:decode(villageDoc.fields.revision)}:null;
    const now=clock();
    if(input.action==="state")return {balance,meta,serverNow:now};
    if(receipt){
      if(receipt.fields.item.stringValue!==input.item||receipt.fields.server.stringValue!==input.server||
        (receipt.fields.action?.stringValue||"buy")!==input.action||
        (input.action==="use"&&(receipt.fields.job?.stringValue!==input.job||receipt.fields.target?.stringValue!==input.target)))
        fail("Purchase reference already used.",409);
      return {balance,meta,village,serverNow:now,message:receipt.fields.message.stringValue};
    }
    if(!village||village.revision!==input.revision||
      ![3,4,5,6,7,8,9,10,11,12,13,14,15,16,17].includes(village.state?.economyVersion))fail("Save your latest village before buying.",409);
    const state=restoreCivilisation(village.state,now);
    advanceCivilisation(state,now);
    const offer=itemOffer(state,meta,input,now,grossProductionRate);
    if(offer.error)fail(offer.error,409);
    const price=input.action==="buy"?offer.item.price:0;
    if(balance<price)fail("Not enough Star Coins.",409);
    const message=applyItem(state,meta,input,offer,now,randomTile);
    advanceCivilisation(state,now);
    const nextBalance=balance-price, revision=village.revision+1;
    if(!Number.isSafeInteger(revision))fail("Village revision limit reached.",409);
    const writes=[
      {verify:root+"/"+user,currentDocument:pre(account)},
      ...(price?[{update:{name:root+"/"+walletPath,fields:{currency:str("starCoins"),balance:integer(nextBalance)}},
        updateMask:{fieldPaths:["balance","currency"]},currentDocument:pre(walletDoc)}]:[]),
      {update:{name:root+"/"+villagePath,fields:{state:encode(serializeCivilisation(state)),revision:integer(revision)}},
        updateMask:{fieldPaths:["state","revision"]},
        updateTransforms:[{fieldPath:"updatedAt",setToServerValue:"REQUEST_TIME"}],currentDocument:pre(villageDoc)},
      {update:{name:root+"/"+shopPath,fields:{payload:str(JSON.stringify(meta))}},currentDocument:pre(shopDoc)},
      {update:{name:root+"/"+receiptPath,fields:{item:str(input.item),server:str(input.server),message:str(message),price:integer(price),action:str(input.action),...(input.action==="use"?{target:str(input.target),job:str(input.job)}:{})}},
        currentDocument:{exists:false}},
    ];
    if(await commit(writes))return {balance:nextBalance,meta,village:{state:serializeCivilisation(state),revision},serverNow:now,message};
  }
  fail("Purchase could not be confirmed. Reopen Shop before trying again.",409);
}
export async function civilisationService(env,input){
  if(["verified-read","verified-start","verified-command","verified-archive-read","verified-reset","verified-restore","verified-migrate-saved","verified-migration-archive","verified-migration-restore","verified-rank-list","verified-rank-publish","saved-rank-publish","verified-rank-remove"].includes(input?.action))return verifiedCampaignService(env,input);
  if(input?.action==="presence-heartbeat"||input?.action==="presence-counts")return civilisationPresenceService(env,input);
  if(input?.action==="buy-portable"?env.CIVILISATION_SOLO_STAR_SHOP!=="yes"&&env.CIVILISATION_LEGACY_SHOP!=="yes":env.CIVILISATION_LEGACY_SHOP!=="yes")fail("Paid items are not available during this beta.",403);
  if(env.STORE_MODE!=="live"||!env.FIREBASE_PROJECT||env.REWARD_FIREBASE_PROJECT!==env.FIREBASE_PROJECT)
    fail("Civilisation shop is not available in this environment.",503);
  verifyRequest(input);
  const uid=await verifyFirebaseIdentity(env.FIREBASE_PROJECT,input.idToken,true);
  const token=await accessToken(env,env.FIREBASE_PROJECT);
  const root="projects/"+env.FIREBASE_PROJECT+"/databases/(default)/documents";
  const url="https://firestore.googleapis.com/v1/"+root;
  const headers={Authorization:"Bearer "+token,"Content-Type":"application/json"};
  const read=async path=>{
    const r=await fetch(url+"/"+path.split("/").map(encodeURIComponent).join("/"),{headers});
    if(r.status===404)return null;
    if(!r.ok)fail("Shop storage unavailable.",503);
    return r.json();
  };
  const commit=async writes=>{
    const r=await fetch(url+":commit",{method:"POST",headers,body:JSON.stringify({writes})});
    if(r.ok)return true;
    const e=await r.json().catch(()=>({}));
    if([409,412].includes(r.status)||["ABORTED","FAILED_PRECONDITION","ALREADY_EXISTS"].includes(e.error?.status))return false;
    fail("Purchase could not be confirmed. Check your shop balance.",503);
  };
  return civilisationWithStorage({read,commit,root,uid,input});
}
