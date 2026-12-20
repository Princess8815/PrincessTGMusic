import test from "node:test";
import assert from "node:assert/strict";
import {PORTABLE_CAMPAIGN_ITEMS,awardSoloStoreItem,applyPortableCampaignReceipt,mountPortableCampaignItem} from "../script/axolotl-civilisation-portable-shop.mjs";
const uuid="a0000000-0000-4000-8000-000000000001",campaignId="file-1";
const script={id:uuid,campaignId,item:"builderScript",quantity:1,contents:{builderScripts:1}};
const box={id:"a0000000-0000-4000-8000-000000000002",campaignId,item:"starterMedalBox",quantity:1,
 contents:{medals:{cross:3,rose:2,lion:1}}};

test("portable grants update only the matching campaign and dedupe both Script and Medal receipts after reload",()=>{
 const realm={builderScripts:2,medals:{cross:5}};
 assert.deepEqual(PORTABLE_CAMPAIGN_ITEMS,["builderScript","starterMedalBox","veteranMedalBox","tradeExpress","royalMedalBox"]);
 assert.equal(applyPortableCampaignReceipt("other-file",realm,script),false);
 assert.equal(applyPortableCampaignReceipt(campaignId,realm,script),true);
 assert.equal(applyPortableCampaignReceipt(campaignId,realm,{...script,id:script.id.toUpperCase()}),true);
 assert.equal(realm.builderScripts,3);
 assert.equal(applyPortableCampaignReceipt(campaignId,realm,box),true);
 assert.equal(applyPortableCampaignReceipt(campaignId,realm,{...box,id:"a0000000-0000-4000-8000-000000000003",contents:{medals:{notReal:500}}}),false);
 const restored=JSON.parse(JSON.stringify(realm));
 assert.equal(applyPortableCampaignReceipt(campaignId,restored,box),true);
 assert.deepEqual(restored.portableShopReceipts,[script.id,box.id]);
 assert.equal(restored.medals.cross,8);assert.equal(restored.medals.rose,2);assert.equal(restored.medals.lion,1);
});

test("the Solo buy button requires verified sign-in and recovers a confirmed receipt after local save failure",async()=>{
 const backing=new Map(),status={},seen=[],prompts=[],realm={};
 const button={addEventListener(_event,callback){this.click=callback;},removeEventListener(){}};
 const win={localStorage:{getItem:key=>backing.get(key)??null,setItem:(k,v)=>backing.set(k,v),removeItem:k=>backing.delete(k)},
  crypto:{randomUUID:()=>box.id},confirm:text=>(prompts.push(text),true),
  fetch:async(_url,opts)=>{seen.push(JSON.parse(opts.body));return Response.json({receipt:box,balance:500});}};
 let canSave=false;
 const ui=mountPortableCampaignItem(button,{item:"starterMedalBox",campaignId:()=>campaignId,status,win,
  grant:r=>canSave&&applyPortableCampaignReceipt(campaignId,realm,r)});
 assert.equal(button.disabled,true);
 ui.connect({emailVerified:false,uid:"one"});button.click();
 assert.equal(seen.length,0);
 ui.connect({emailVerified:true,uid:"one",getIdToken:async()=>"fixture"});
 assert.equal(button.disabled,false);
 const settle=async()=>{for(let i=0;ui.busy()&&i<20;i++)await new Promise(r=>setTimeout(r,0));};
 button.click();await settle();
 assert.match(prompts[0],/500 Star Coins.*3 Cross Medals, 2 Rose Medals, and 1 Lion Medal/);
 assert.match(status.textContent,/confirmed.*could not be updated/);
 assert.equal(backing.size,1);
 canSave=true;button.click();await settle();
 assert.match(prompts[1],/cannot charge twice/);
 assert.deepEqual(seen[1],seen[0]);
 assert.equal(backing.size,0);
 assert.equal(realm.medals.lion,1);
 assert.match(status.textContent,/added to this campaign/);
});

test("Trade Express grants one consumable and replay cannot refill it after use",()=>{
 const receipt={id:uuid,campaignId,item:"tradeExpress",quantity:1,contents:{tradeExpress:1}};
 const realm={};
 assert.equal(applyPortableCampaignReceipt(campaignId,realm,{...receipt,contents:{tradeExpress:2}}),false);
 assert.equal(applyPortableCampaignReceipt(campaignId,realm,{...receipt,contents:{builderScripts:1}}),false);
 assert.equal(applyPortableCampaignReceipt(campaignId,realm,receipt),true);
 assert.equal(realm.tradeExpress,1);
 realm.tradeExpress--;
 const restored=JSON.parse(JSON.stringify(realm));
 assert.equal(applyPortableCampaignReceipt(campaignId,restored,receipt),true);
 assert.equal(restored.tradeExpress,0);
});

test("wheel and shop items use the same persisted inventory and are not paid for again when used",async()=>{
 const {applySoloInventoryItem,soloInventoryOptions}=await import("../script/axolotl-civilisation-solo-inventory.mjs");
 const {restoreCivilisation}=await import("../script/axolotl-civilisation-core.mjs");
 const state=restoreCivilisation(null,1000,{upgradeAcademy:true,classicHousing:true,classicResources:true}),realm={};
 const receipt={id:uuid,campaignId,item:"speed15",quantity:1,contents:{items:{speed15:1}}};
 assert.equal(applyPortableCampaignReceipt(campaignId,realm,{...receipt,contents:{items:{speed15:2}}}),false);
 assert.equal(applyPortableCampaignReceipt(campaignId,realm,receipt),true);
 assert.ok(awardSoloStoreItem(realm,"boost"));
 state.construction={id:"house",finishesAt:5000};
 const [job]=soloInventoryOptions(state,"speed15",1000);
 assert.ok(applySoloInventoryItem(state,realm,"speed15",job.key,1000,()=>0).message);
 assert.equal(state.construction.finishesAt,1000);
 assert.equal(applyPortableCampaignReceipt(campaignId,realm,receipt),true);
 assert.ok(applySoloInventoryItem(state,realm,"speed15",job.key,1000,()=>0).error);
 assert.ok(applySoloInventoryItem(state,realm,"boost","",1000,()=>0).message);
 assert.equal(realm.soloBoostUntil,3601000);
});
