import {normalizeMedals} from "./axolotl-civilisation-medals.mjs";
import {ITEMS,PORTABLE_CAMPAIGN_ITEMS,SOLO_STORE_ITEMS,portableCampaignOffer} from "./axolotl-civilisation-shop-core.mjs?v=solo-star-catalog-1";

const ENDPOINT="https://princesstg-cd-store-live.transgirl1991.workers.dev/games/civilisation";
const ITEM="builderScript",PENDING_PREFIX="ptg:civ:portable-shop:pending:";
export {PORTABLE_CAMPAIGN_ITEMS,SOLO_STORE_ITEMS};
const uuid=id=>typeof id==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
const validCampaign=id=>typeof id==="string"&&/^[A-Za-z0-9-]{1,80}$/.test(id);
export const BUILDER_SCRIPT_STAR_PRICE=ITEMS[ITEM].price;
export function normalizePortableCampaignReceipts(raw){
  return Array.isArray(raw)?[...new Set(raw.filter(uuid).map(id=>id.toLowerCase()))]:[];
}
export const normalizeBuilderScriptReceipts=normalizePortableCampaignReceipts;
const counterFor=item=>item===ITEM?"builderScripts":item==="tradeExpress"?"tradeExpress":item==="dynamite"?"dynamite":null;
export function normalizeSoloItems(raw){
  return Object.fromEntries(SOLO_STORE_ITEMS.filter(id=>!PORTABLE_CAMPAIGN_ITEMS.includes(id)&&id!=="dynamite").flatMap(id=>
    Number.isSafeInteger(raw?.[id])&&raw[id]>0?[[id,raw[id]]]:[]));
}
function validContents(receipt){
  const expected=portableCampaignOffer(receipt.item)?.contents, actual=receipt.contents;
  if(!expected||!actual||typeof actual!=="object"||Array.isArray(actual))return false;
  const same=(a,b)=>Object.keys(a).length===Object.keys(b).length&&Object.entries(a).every(([key,value])=>
    Object.hasOwn(b,key)&&(typeof value==="object"?b[key]&&typeof b[key]==="object"&&!Array.isArray(b[key])&&same(value,b[key]):b[key]===value));
  return same(expected,actual);
}
export function awardSoloStoreItem(realm,id){
  const offer=portableCampaignOffer(id);
  if(!realm||!offer)return false;
  const counter=counterFor(id);
  if(counter){
    const owned=realm[counter]??0;
    if(!Number.isSafeInteger(owned)||owned<0||owned===Number.MAX_SAFE_INTEGER)return false;
    realm[counter]=owned+1;
  }else if(offer.contents.medals){
    const medals=normalizeMedals(realm.medals);
    for(const [tier,amount] of Object.entries(offer.contents.medals)){
      if(medals[tier]>Number.MAX_SAFE_INTEGER-amount)return false;
      medals[tier]+=amount;
    }
    realm.medals=medals;
  }else{
    const items=normalizeSoloItems(realm.soloItems), owned=items[id]??0;
    if(owned===Number.MAX_SAFE_INTEGER)return false;
    items[id]=owned+1;realm.soloItems=items;
  }
  return true;
}
export function applyPortableCampaignReceipt(campaignId,realm,receipt){
  if(!realm||typeof realm!=="object"||!validCampaign(campaignId)||receipt?.campaignId!==campaignId||
     !SOLO_STORE_ITEMS.includes(receipt.item)||receipt.quantity!==1||!uuid(receipt.id)||!validContents(receipt))return false;
  const seen=normalizePortableCampaignReceipts([...(Array.isArray(realm.portableShopReceipts)?realm.portableShopReceipts:[]),
    ...(Array.isArray(realm.builderScriptReceipts)?realm.builderScriptReceipts:[])]);
  const id=receipt.id.toLowerCase();
  if(seen.includes(id))return true;
  if(!awardSoloStoreItem(realm,receipt.item))return false;
  realm.portableShopReceipts=[...seen,id];return true;
}
export const applyBuilderScriptReceipt=(id,realm,receipt)=>receipt?.item===ITEM&&applyPortableCampaignReceipt(id,realm,receipt);

// Shared wallet is online; campaign contents and script balances are never uploaded.
// The pending UUID is written before making any purchase and cleared only after the
// caller confirms the authoritative grant was safely saved to this campaign.
export function mountPortableCampaignItem(button,{
  item=ITEM,campaignId,grant,status,onBalance,canBuy=()=>true,win=globalThis,endpoint=ENDPOINT,
}={}){
  if(!button||!SOLO_STORE_ITEMS.includes(item))return {connect(){},busy:()=>false,refresh(){}};
  let user=null,pending=false;
  const {price,name,description,reference}=portableCampaignOffer(item),labels=new Intl.NumberFormat("en-US");
  const message=value=>{if(status&&status.textContent!==value)status.textContent=value;};
  function refresh(){
    button.disabled=!!pending||!user||!validCampaign(campaignId?.())||!canBuy();
    button.textContent=pending?"Confirming purchase…":"Buy "+name+" · "+labels.format(price)+" Star Coins";
    button.title=!user?"Sign in with a verified account to use Star Coins.":description;
  }
  async function submit(){
    refresh();
    if(button.disabled)return;
    const owner=user, file=campaignId();
    pending=true;refresh();
    const buy=async()=>{
      if(user!==owner||campaignId()!==file||!canBuy())return;
      const key=PENDING_PREFIX+encodeURIComponent(owner.uid)+":"+file+":"+item;
      let storage,requestId;
      try{storage=win.localStorage;requestId=storage.getItem(key);}
      catch{throw Error("Browser storage is unavailable. No purchase was sent.");}
      const recovering=uuid(requestId);
      if(!win.confirm(recovering?"Retry the pending "+name+" purchase? It cannot charge twice. If it did not go through before, the price is "+labels.format(price)+" Star Coins. "+description:
        "Buy one "+name+" for "+labels.format(price)+" Star Coins for this Solo campaign? "+description))return;
      if(!recovering){
        requestId=win.crypto.randomUUID();
        try{storage.setItem(key,requestId);}
        catch{throw Error("Browser storage is unavailable. No purchase was sent.");}
      }
      const idToken=await owner.getIdToken();
      if(user!==owner||campaignId()!==file)return;
      const response=await win.fetch(endpoint,{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},
        signal:AbortSignal.timeout(12_000),body:JSON.stringify({action:"buy-portable",server:"solo",item,campaignId:file,requestId,expectedOffer:reference,idToken})});
      const result=await response.json().catch(()=>null);
      if(!response.ok)throw Error(result?.error??"Purchase unconfirmed. Retry from this campaign.");
      const receipt=result?.receipt;
      if(user!==owner||campaignId()!==file)return;
      if(receipt?.id!==requestId||receipt.campaignId!==file||receipt.item!==item||receipt.quantity!==1||!validContents(receipt)||
         !Number.isSafeInteger(result.balance)||result.balance<0)throw Error("Invalid purchase confirmation. Retry this purchase.");
      if(!await grant?.(receipt))throw Error("The purchase was confirmed, but your game save could not be updated. Retry to recover your purchase without paying again.");
      try{if(storage.getItem(key)===requestId)storage.removeItem(key);}catch{/* The receipt is replay-safe if the old key survived. */}
      onBalance?.(result.balance);
      message(name+" added to this campaign. Wallet: "+labels.format(result.balance)+" Star Coins.");
    };
    try{
      if(win.navigator?.locks?.request&&user===owner)
        await win.navigator.locks.request(PENDING_PREFIX+owner.uid+":"+file,buy);
      else await buy();
    }catch(error){
      if(user===owner&&campaignId()===file)message(error?.name==="TimeoutError"?
        "Purchase unconfirmed. Retry to check the same transaction without paying twice.":String(error?.message??"Purchase unavailable."));
    }finally{pending=false;refresh();}
  }
  const click=()=>void submit();
  button.addEventListener("click",click);refresh();
  return {
    connect(next){user=next?.emailVerified&&!next.isAnonymous&&typeof next.uid==="string"&&next.uid?next:null;refresh();},
    busy:()=>pending,refresh,
    destroy(){user=null;button.removeEventListener("click",click);refresh();},
  };
}

export const mountPortableBuilderScript=(button,options={})=>mountPortableCampaignItem(button,{...options,item:ITEM});
