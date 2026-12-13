import test from "node:test";
import assert from "node:assert/strict";
import {canEditVideo,exportSettings,publicImagePlan,videoProjectKey} from "../script/video-studio-public.mjs";

test("manual editing starts at Flowey and export preserves quality limits",()=>{
 assert.equal(canEditVideo("bubbles"),false);
 assert.equal(canEditVideo("flowey"),true);
 assert.equal(exportSettings("bubbles","Low"),null);
 assert.equal(exportSettings("flowey","Low").height,720);
 for(const q of ["Medium","High","Unknown"])assert.equal(exportSettings("flowey",q),null);
 assert.equal(exportSettings("aqualily","Medium").height,1080);
 assert.ok(exportSettings("marina","High").bitrate>exportSettings("marina","Medium").bitrate);
});
test("image generation plans use tier limits, explicit roles and bounded batch sizes",()=>{
 const params={kind:"batch",quality:"low",prompt:"Axolotls in a mountain lake",images:10};
 const jobs=publicImagePlan(params,"flowey");
 assert.equal(jobs.length,12);
 assert.equal(jobs[0].role,"title");assert.equal(jobs.at(-1).role,"ending");
 assert.equal(jobs.filter(x=>x.role==="background").length,10);
 assert.equal(new Set(jobs.map(x=>x.prompt)).size,12);
 assert.throws(()=>publicImagePlan({...params,images:11},"marina"),/1 to 10/);
 assert.throws(()=>publicImagePlan({...params,quality:"high"},"flowey"),/Upgrade/);
 assert.throws(()=>publicImagePlan(params,"bubbles"),/Upgrade/);
 assert.throws(()=>publicImagePlan({...params,quality:"unpriced"},"marina"),/Upgrade/);
 assert.equal(publicImagePlan({...params,kind:"single",quality:"medium"},"aqualily").length,1);
});
test("browser storage keys require an account and do not collide across projects or accounts",()=>{
 assert.throws(()=>videoProjectKey(null,"project"),/Sign in/);
 assert.notDeepEqual(videoProjectKey("alice","project"),videoProjectKey("bob","project"));
 assert.notDeepEqual(videoProjectKey("alice:x","project"),videoProjectKey("alice","x:project"));
});
