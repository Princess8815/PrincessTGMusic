
import test from "node:test";
import assert from "node:assert/strict";
import {portableCampaignOffer} from "../../../script/axolotl-civilisation-shop-core.mjs";
import {civilisationWithStorage} from "../civilisation.mjs";
import {withCivilisationCoinOffers,digitalStart} from "../digital-packs.mjs";
import {restoreCivilisation} from "../../../script/axolotl-civilisation.mjs";
import {heroStats,investHeroPoint} from "../../../script/axolotl-civilisation-heroes.mjs";
const at=1000000,uid="player",root="docs",u="users/"+uid, w=u+"/wallets/starCoins", v=u+"/civilisationSaves/village";
const one="00000000-0000-4000-8000-000000000001",two="00000000-0000-4000-8000-000000000002";
const encode=x=>x===null?{nullValue:null}:typeof x==="number"?Number.isInteger(x)?{integerValue:String(x)}:{doubleValue:x}:typeof x==="string"?{stringValue:x}:typeof x==="boolean"?{booleanValue:x}:Array.isArray(x)?{arrayValue:{values:x.map(encode)}}:{mapValue:{fields:fields(x)}};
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
const speed={action:"buy",server:"solo",item:"speed15",revision:1,requestId:one};
test("purchase adds an item without touching research; using it debits inventory, not coins",async()=>{
 const f=fixture();
 const [a,b]=await Promise.all([f.call(speed),f.call(speed)]);
 for(const result of [a,b]){
  assert.equal(result.balance,4500);assert.equal(result.meta.speedups.speed15,1);
  assert.equal(result.village.state.techLevels.agriculture,3);
  assert.equal(result.village.state.research.id,"agriculture");assert.equal(result.village.revision,2);
 }
 assert.equal(f.count(),1);
 await assert.rejects(f.call({...speed,item:"randomTp"}),/reference already used/);
 const use={...speed,action:"use",requestId:two,revision:2,target:"research",job:"agriculture:"+(at+900000)};
 const [used,replayed]=await Promise.all([f.call(use),f.call(use)]);
 for(const result of [used,replayed]){
  assert.equal(result.balance,4500);assert.equal(result.meta.speedups.speed15,0);
  assert.equal(result.village.state.techLevels.agriculture,4);
  assert.equal(result.village.state.research,null);assert.equal(result.village.revision,3);
 }
 assert.equal(f.docs.get(w).updateTime,"2");
 assert.equal(f.count(),2);
 await assert.rejects(f.call({...use,job:"other"}),/reference already used/);
});
test("locked servers, insufficient balance and inactive or stale targets do not change inventory or coins",async()=>{
 const f=fixture(300);
 const use={...speed,action:"use",requestId:two,revision:1,target:"research",job:"agriculture:"+(at+900000)};
 await assert.rejects(f.call({...speed,server:"noStore"}),/closed/);
 await assert.rejects(f.call(use),/don't own/);
 await assert.rejects(f.call({...use,job:"agriculture:"+(at+901000)}),/finished or changed/);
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

test("shop round trip preserves an upgraded village and its active troop order", async () => {
 const f=fixture();
 const village=restoreCivilisation({economyVersion:6, huts:4, population:3, techLevels:{musterGrounds:1,garrisonNetwork:1},
  troops:{worker:5}, training:{1:{id:"warrior",count:1,finishesAt:at+25000}}},at);
 f.docs.set(v,{updateTime:"1",fields:fields({state:village,revision:1})});
 const result=await f.call(speed);
 assert.equal(result.village.state.economyVersion,6);
 assert.equal(result.village.state.troops.worker,5);
 assert.deepEqual(result.village.state.training,village.training);
 assert.equal(result.village.state.population,3);
 assert.equal(result.village.state.techLevels.garrisonNetwork,1);
 const again=await f.call(speed);
 assert.deepEqual(again.village.state,result.village.state);
});

test("hero XP purchases and use are atomic past level 50 and reject a different receipt target",async()=>{
 const f=fixture();
 const saved=restoreCivilisation({economyVersion:10,buildings:{tavern:2},heroes:{reed:{xp:59990,role:"idle",baseLevel:1},ink:{xp:25,role:"idle",baseLevel:2}}},at);
 f.docs.set(v,{updateTime:"1",fields:fields({state:saved,revision:1})});
 const purchase={...speed,item:"heroXp250"};
 const [a,b]=await Promise.all([f.call(purchase),f.call(purchase)]);
 for(const result of [a,b]){
   assert.equal(result.balance,4700);assert.equal(result.meta.supplies.heroXp250,1);
   assert.equal(result.village.state.heroes.reed.xp,59990);
 }
 const use={...purchase,action:"use",target:"hero",job:"reed",revision:2,requestId:two};
 await assert.rejects(f.call({...use,job:"lotus"}),/hired hero/);
 const [used,replayed]=await Promise.all([f.call(use),f.call(use)]);
 for(const result of [used,replayed]){
   assert.equal(result.balance,4700);assert.equal(result.meta.supplies.heroXp250,0);
   assert.equal(result.village.state.heroes.reed.xp,60240);
   assert.equal(result.village.state.heroes.ink.xp,25);
 }
 assert.equal(f.count(),2);
 await assert.rejects(f.call({...use,job:"ink"}),/reference already used/);
});
test("one troop order is completed by a real authoritative inventory use",async()=>{
 const f=fixture();
 const saved=restoreCivilisation({economyVersion:6,population:5,huts:4,techLevels:{musterGrounds:1,garrisonNetwork:1},troops:{warrior:2},training:{1:{id:"warrior",count:1,finishesAt:at+25000}}},at);
 f.docs.set(v,{updateTime:"1",fields:fields({state:saved,revision:1})});
 const purchase={...speed,item:"armyTrain15"};
 const owned=await f.call(purchase);
 assert.equal(owned.meta.supplies.armyTrain15,1);assert.equal(owned.village.state.troops.warrior,2);
 const use={...purchase,action:"use",target:"training",job:"1:warrior:"+(at+25000),revision:2,requestId:two};
 await assert.rejects(f.call({...use,job:"2:warrior:"+(at+25000)}),/finished or changed/);
 const result=await f.call(use);
 assert.equal(result.balance,4500);assert.equal(result.meta.supplies.armyTrain15,0);
 assert.equal(result.village.state.troops.warrior,3);assert.equal(result.village.state.training[1],undefined);
});

test("Hero Reset returns assigned points without rerolling or rebilling; only eligible heroes consume one item",async()=>{
 const f=fixture();
 const saved=restoreCivilisation({economyVersion:17,buildings:{tavern:2},
   city:{base:{townHall:1,tavern:1},levels:{feastingHall:2},plan:{hall:15,roads:[7]}},heroes:{
     reed:{xp:1600,role:"mayor",baseLevel:1,rollSeed:123456,points:{politics:3,attack:3,intelligence:1}},
     ink:{xp:25,role:"idle",baseLevel:1,rollSeed:42,points:{politics:0,attack:0,intelligence:0}}
   }},at);
 const before=heroStats(saved,"reed");
 f.docs.set(v,{updateTime:"1",fields:fields({state:saved,revision:1})});
 const purchase={...speed,item:"heroReset"};
 const bought=await f.call(purchase);
 assert.equal(bought.balance,4500);
 assert.equal(bought.meta.supplies.heroReset,1);
 assert.deepEqual(heroStats(bought.village.state,"reed"),before);
 const use={...purchase,action:"use",target:"hero",job:"reed",revision:2,requestId:two};
 await assert.rejects(f.call({...use,job:"ink"}),/No reset was used/);
 await assert.rejects(f.call({...use,job:"lotus"}),/No reset was used/);
 assert.equal(f.count(),1);
 const [used,replay]=await Promise.all([f.call(use),f.call(use)]);
 assert.equal(f.count(),2);
 for(const result of [used,replay]){
   assert.equal(result.balance,4500);
   assert.equal(result.meta.supplies.heroReset,0);
   assert.deepEqual(result.village.state.city.plan,bought.village.state.city.plan);
   const hero=heroStats(result.village.state,"reed");
   assert.deepEqual(hero.points,{politics:0,attack:0,intelligence:0});
   for(const key of ["xp","level","role","rollSeed","baseLevel"])assert.equal(hero[key],before[key]);
   for(const key of ["politics","attack","intelligence"])assert.equal(hero[key],before[key]-before.points[key]);
   assert.equal(hero.unspent,before.unspent+7);
   assert.deepEqual(result.village.state.heroes.ink,bought.village.state.heroes.ink);
 }
 const restored=restoreCivilisation(used.village.state,at);
 assert.equal(investHeroPoint(restored,"reed","attack"),true);
 assert.equal(heroStats(restored,"reed").unspent,before.unspent+6);
 await assert.rejects(f.call({...use,job:"ink"}),/reference already used/);
 await assert.rejects(f.call({...use,revision:3,requestId:"00000000-0000-4000-8000-000000000003"}),/don't own/);
});


test("portable Builder’s Script charges once and never reads or writes a shared cloud village",async()=>{
 const f=fixture(610);
 f.docs.delete(v);
 const req={action:"buy-portable",server:"solo",requestId:one,item:"builderScript",campaignId:"local-campaign-1",expectedOffer:portableCampaignOffer("builderScript").reference};
 await assert.rejects(f.call({...req,expectedOffer:"stale-price"}),/price or contents changed/);
 assert.equal(f.count(),0);
 const [first,retry]=await Promise.all([f.call(req),f.call(req)]);
 assert.deepEqual(first,retry);
 assert.equal(first.balance,310);
 assert.deepEqual(first.receipt,{id:one,item:"builderScript",campaignId:"local-campaign-1",quantity:1,contents:{builderScripts:1}});
 assert.equal(f.count(),1);
 assert.equal(f.docs.has(v),false);
 await assert.rejects(f.call({...req,campaignId:"a-different-file"}),/reference already used/);
 await assert.rejects(f.call({...req,action:"buy",revision:1}),/Choose a Solo campaign/);
 await assert.rejects(f.call({...req,requestId:two,quantity:2}),/Invalid Solo purchase/);
});

test("portable Medal Boxes grant fixed contents, protect funds, and reuse the original receipt",async()=>{
 const f=fixture(1500), req={action:"buy-portable",server:"solo",requestId:one,item:"veteranMedalBox",campaignId:"medals-campaign",expectedOffer:portableCampaignOffer("veteranMedalBox").reference};
 const result=await f.call(req);
 assert.equal(result.balance,550);
 assert.deepEqual(result.receipt.contents,{medals:{honor:2,courage:2,wisdom:1}});
 assert.equal(result.receipt.item,"veteranMedalBox");
 const document=f.docs.get(u+"/civilisationShopReceipts/"+one);
 document.fields.contents.mapValue.fields.medals.mapValue.fields.honor={integerValue:"3"};
 assert.deepEqual((await f.call(req)).receipt.contents,{medals:{honor:3,courage:2,wisdom:1}},"replay uses receipt’s pinned contents, not the latest catalog");
 await assert.rejects(f.call({...req,item:"royalMedalBox"}),/reference already used/);
 await assert.rejects(f.call({...req,item:"royalMedalBox",requestId:two,expectedOffer:portableCampaignOffer("royalMedalBox").reference}),/Not enough Star Coins/);
 assert.equal(f.count(),1);
 assert.equal(f.docs.get(v).fields.revision.integerValue,"1");
});

test("portable Trade Express charges 150 once and pins one consumable to its campaign",async()=>{
 const f=fixture(250), req={action:"buy-portable",server:"solo",requestId:one,item:"tradeExpress",campaignId:"trade-campaign",expectedOffer:portableCampaignOffer("tradeExpress").reference};
 await assert.rejects(f.call({...req,expectedOffer:"150:{\"tradeExpress\":2}"}),/price or contents changed/);
 const [first,retry]=await Promise.all([f.call(req),f.call(req)]);
 assert.equal(first.balance,100);
 assert.deepEqual(first.receipt,{id:one,item:"tradeExpress",campaignId:"trade-campaign",quantity:1,contents:{tradeExpress:1}});
 assert.deepEqual(first,retry);
 assert.equal(f.count(),1);
});
