
import test from "node:test";
import assert from "node:assert/strict";
import {civilisationWithStorage} from "../civilisation.mjs";
import {withCivilisationCoinOffers,digitalStart} from "../digital-packs.mjs";
import {restoreCivilisation} from "../../../script/axolotl-civilisation.mjs";
const at=1000000,uid="player",root="docs",u="users/"+uid, w=u+"/wallets/starCoins", v=u+"/civilisationSaves/village";
const one="00000000-0000-4000-8000-000000000001",two="00000000-0000-4000-8000-000000000002";
const encode=x=>x===null?{nullValue:null}:typeof x==="number"?Number.isInteger(x)?{integerValue:String(x)}:{doubleValue:x}:typeof x==="string"?{stringValue:x}:{mapValue:{fields:fields(x)}};
const fields=o=>Object.fromEntries(Object.entries(o).map(([k,value])=>[k,encode(value)]));
function fixture(balance=5000) {
 const saved=restoreCivilisation({wood:20,techLevels:{agriculture:3},research:{id:"agriculture",finishesAt:at+900000}},at);
 const docs=new Map([[u,{updateTime:"1",fields:fields({role:"user",status:"active"})}],[w,{updateTime:"1",fields:fields({balance})}],[v,{updateTime:"1",fields:fields({state:saved,revision:1})}]]);
 const read=async path=>docs.get(path)||null;let commits=0;
 const commit=async writes=>{
  for(const write of writes){
   const name=(write.verify||write.update.name).slice(root.length+1), before=docs.get(name), pre=write.currentDocument;
   if(pre.exists===false&&before||pre.updateTime!==undefined&&pre.updateTime!==before?.updateTime)return false;
  }
  commits++;
  for(const write of writes)if(write.update){
   const name=write.update.name.slice(root.length+1),before=docs.get(name);
   docs.set(name,{updateTime:String(commits+1),fields:{...(before?.fields||{}),...write.update.fields}});
  }
  return true;
 };
 return {docs,read,commit,count:()=>commits,call:input=>civilisationWithStorage({read,commit,root,uid,input,clock:()=>at,randomTile:()=>0})};
}
const speed={action:"buy",server:"solo",item:"speed15",target:"research",revision:1,requestId:one};
test("wallet debit, completed research, and receipt commit together; retry never charges twice",async()=>{
 const f=fixture();
 const [a,b]=await Promise.all([f.call(speed),f.call(speed)]);
 for(const result of [a,b]){
  assert.equal(result.balance,4500);assert.equal(result.village.state.techLevels.agriculture,4);
  assert.equal(result.village.state.research,null);assert.equal(result.village.revision,2);
 }
 assert.equal(f.count(),1);
 assert.equal(f.docs.get(w).fields.balance.integerValue,"4500");
 await assert.rejects(f.call({...speed,requestId:two}),/latest village/);
 await assert.rejects(f.call({...speed,item:"randomTp"}),/reference already used/);
});
test("locked servers, insufficient balance, and inactive jobs do not charge",async()=>{
 const f=fixture(300);
 await assert.rejects(f.call({...speed,server:"noStore"}),/closed/);
 await assert.rejects(f.call({...speed,target:"construction"}),/active job/);
 await assert.rejects(f.call(speed),/Not enough/);
 assert.equal(f.count(),0);
 assert.equal((await f.call({action:"state",server:"solo"})).balance,300);
});
const anchor={kind:"coins",id:"existing-10k",name:"10k",description:"Original pack",coins:10000,priceCents:499,taxCode:"txcd_10000000",active:true};
test("published coin offers preserve 10k, inherit tax code, accept owner overrides",()=>{
 const extra=withCivilisationCoinOffers([anchor]);
 assert.deepEqual(extra.map(p=>[p.coins,p.priceCents]),[[10000,499],[5000,299],[25000,999]]);
 assert.ok(extra.every(p=>p.taxCode===anchor.taxCode));
 assert.equal(withCivilisationCoinOffers([anchor,{...extra[1],active:false}]).find(p=>p.id===extra[1].id).active,false);
 assert.equal(withCivilisationCoinOffers([]).length,0);
});
test("existing Stripe checkout uses the new 5k pack's authoritative price and wallet amount",async()=>{
 const f=fixture();
 f.docs.set("digitalPackConfig/catalog",{updateTime:"1",fields:fields({payload:JSON.stringify([anchor])})});
 const called=[];
 const stripe=async(_p,params)=>{called.push(params);return {id:"cs_live_sample",status:"open",livemode:true,client_reference_id:one,url:"https://checkout.stripe.com/c/pay/example"};};
 await digitalStart({read:f.read,commit:f.commit,root,uid,input:{id:one,packId:"star-coins-5000",expectedPriceCents:299},stripe,origin:"https://princesstgcreations.pages.dev",clock:()=>at});
 assert.equal(called[0]["line_items[0][price_data][unit_amount]"],"299");
 const order=JSON.parse(f.docs.get("digitalOrders/"+one).fields.payload.stringValue);
 assert.equal(order.pack.coins,5000);
});
