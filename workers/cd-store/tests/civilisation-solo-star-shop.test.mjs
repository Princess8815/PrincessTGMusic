import test from "node:test";
import assert from "node:assert/strict";
import {civilisationWithStorage} from "../civilisation.mjs";
import {ITEMS,SOLO_STORE_ITEMS,portableCampaignOffer} from "../../../script/axolotl-civilisation-shop-core.mjs";
const root="docs",uid="fixture",path="users/fixture",wallet=path+"/wallets/starCoins";
const account={updateTime:"profile",fields:{status:{stringValue:"active"}}};
test("every Solo shop item has a server-owned Star Coin price and retries only debit once",async()=>{
 for(const item of SOLO_STORE_ITEMS){
  const docs=new Map([[path,account],[wallet,{updateTime:"wallet",fields:{balance:{integerValue:"12000"}}}]]);
  const read=async key=>docs.get(key)??null;
  let changes=0;
  const commit=async writes=>{
    for(const entry of writes){
      const key=(entry.verify??entry.update.name).slice(root.length+1),before=docs.get(key);
      const ref=entry.currentDocument;if(ref.exists===false&&before||ref.updateTime!==undefined&&ref.updateTime!==before?.updateTime)return false;
    }
    ++changes;for(const entry of writes)if(entry.update)docs.set(entry.update.name.slice(root.length+1),{updateTime:"r"+changes,fields:entry.update.fields});
    return true;
  };
  const offer=portableCampaignOffer(item);
  const buy={action:"buy-portable",server:"solo",item,campaignId:"solo-receipt-test",requestId:"01234567-89ab-4cde-8f00-001122334455",expectedOffer:offer.reference};
  const call=input=>civilisationWithStorage({read,commit,root,uid,input,clock:()=>1000});
  await assert.rejects(call({...buy,expectedOffer:"0"}),{status:409});
  const [first,replay]=await Promise.all([call(buy),call(buy)]);
  assert.deepEqual(first,replay,item);
  assert.equal(first.balance,12000-ITEMS[item].price,item);
  assert.deepEqual(first.receipt.contents,offer.contents,item);
  assert.equal(changes,1,item);
  assert.equal(docs.has(path+"/civilisationSaves/village"),false);
 }
});
