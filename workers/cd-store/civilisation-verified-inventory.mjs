import {applyPortableCampaignReceipt,normalizePortableCampaignReceipts} from "../../script/axolotl-civilisation-portable-shop.mjs";
import {SOLO_STORE_ITEMS} from "../../script/axolotl-civilisation-shop-core.mjs";
const token=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function fromDocument(value){
  if(value?.mapValue)return Object.fromEntries(Object.entries(value.mapValue.fields??{}).map(([id,entry])=>[id,fromDocument(entry)]));
  if(value?.integerValue!==undefined)return Number(value.integerValue);
  return value?.stringValue??null;
}
export function verifiedCampaignKey(record){
  return record?.campaignId??(Number.isSafeInteger(record?.ai?.startedAt)?"verified-"+record.ai.startedAt:"verified-legacy");
}
export function grantVerifiedPurchase(progress,record,id,doc){
  const receipt=doc?.fields;
  if(!token.test(id??"")||!receipt||receipt.action?.stringValue!=="buy-portable"||receipt.server?.stringValue!=="solo")return false;
  const item=receipt.item?.stringValue;
  if(!SOLO_STORE_ITEMS.includes(item))return false;
  const realm={...progress.shopStock,builderScripts:progress.questBook.builderScripts,medals:progress.medals,
    portableShopReceipts:normalizePortableCampaignReceipts(progress.shopStock.portableShopReceipts)};
  const granted=applyPortableCampaignReceipt(verifiedCampaignKey(record),realm,{id,campaignId:receipt.campaignId?.stringValue,
    quantity:Number(receipt.quantity?.integerValue),item,contents:fromDocument(receipt.contents)});
  if(!granted)return false;
  progress.questBook.builderScripts=realm.builderScripts;progress.medals=realm.medals;
  progress.shopStock={...progress.shopStock,soloItems:realm.soloItems,dynamite:realm.dynamite,tradeExpress:realm.tradeExpress,portableShopReceipts:realm.portableShopReceipts};
  return true;
}
