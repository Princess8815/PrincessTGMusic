import test from "node:test";
import assert from "node:assert/strict";
import {cityWorldId,worldPointForCityId,parseMapCoordinates} from "../script/axolotl-civilisation-world-navigation.mjs";
import {WORLD_SIZE} from "../script/axolotl-civilisation-world-map.mjs";

test("Map coordinates accept ordinary X,Y and reject wrapping and partial input",()=>{
 assert.deepEqual(parseMapCoordinates("(0, 0)"),{x:0,y:0});
 assert.deepEqual(parseMapCoordinates(" 318 319 "),{x:318,y:319});
 for(const invalid of ["320,1","-1,1","20.4,0","30","1,2,3","3e2,1","x 0, 0"])assert.equal(parseMapCoordinates(invalid),null);
});
test("expanded city IDs do not collide with or renumber legacy regions",()=>{
 const original={worldX:82,worldY:82,region:1}, nextRegion={worldX:82,worldY:82,region:2};
 assert.equal(cityWorldId(original),82*160+82+1);
 assert.equal(cityWorldId(nextRegion),160*160+82*160+82+1);
 for(const place of [original,nextRegion,{region:1,worldX:WORLD_SIZE-1,worldY:0},{region:2,worldX:20,worldY:WORLD_SIZE-1},{region:2,worldX:300,worldY:300}]){
  assert.deepEqual(worldPointForCityId(cityWorldId(place)),{x:place.worldX,y:place.worldY,region:place.region});
 }
});

test("verified Solo standings data is coordinate-free while exploration retains map markers",async()=>{
 const {initialVerifiedWorld,verifiedPublicWorld}=await import("../workers/cd-store/civilisation-verified-world.mjs");
 const {freshCampaign}=await import("../script/axolotl-civilisation-solo-campaign.mjs");
 const now=1_000_000, starter=freshCampaign("easy",now);
 const progress=initialVerifiedWorld("easy",now,starter.capital,"UTC");
 const {rivals,npcSites}=verifiedPublicWorld(progress.active.state,progress.ai,null,progress.cities,progress.active);
 assert.equal(rivals.length,72);
 assert.ok(rivals.every(row=>!Object.hasOwn(row,"x")&&!Object.hasOwn(row,"y")));
 assert.ok(npcSites.some(tile=>tile.id===rivals[0].id&&Number.isSafeInteger(tile.x)&&Number.isSafeInteger(tile.y)));
});
