import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {loadWorld,canOccupy} from "../rpg/script/world.js";
import {ExpeditionWindow} from "../rpg/script/expedition.js";
import {prepareWorldAssets} from "../rpg/script/world-assets.js";
import {isTravelDoor,moveThroughPortal,portalMembershipAllowed} from "../rpg/script/house.js";
import {ejectFromPaidArea} from "../rpg/script/expansion-areas.js";
import {SECRET_GROVE,captureGroveResources,restoreGroveResources,regenerateSecretSkilling} from "../rpg/script/secret-skilling.js";
import {nearbyWater} from "../rpg/script/geography.js";

test("Moonfern Hollow stays hidden, verifies tier, ejects on downgrade and renews existing resources",async()=>{
 const oldFetch=globalThis.fetch,oldWarn=console.warn;
 globalThis.fetch=async u=>new Response(await readFile(new URL(u)));console.warn=()=>{};
 try{
  const w=await loadWorld({placements:false}),s=w.interiors[SECRET_GROVE],t=w.tileSize;
  assert.ok(s);
  const enter=w.portals.find(p=>p.target===SECRET_GROVE),exit=s.portals[0];
  assert.equal(enter.hideMapPin,true);
  assert.equal(isTravelDoor(w,enter,w),false);
  assert.equal(isTravelDoor(s,exit,w),false);
  const p={mapId:"outside",radius:11};
  prepareWorldAssets(w);new ExpeditionWindow(w).attach(p,{deferLadders:true});
  assert.equal(canOccupy(w,(enter.x+.5)*t,(enter.y+.5)*t,11,{terrainSlopes:true}),true,"entrance approachable");
  assert.equal(canOccupy(w,(exit.arrival.x+.5)*t,(exit.arrival.y+.5)*t,11,{terrainSlopes:true}),true,"exit clear");
  assert.equal(canOccupy(s,(s.spawn.x+.5)*t,(s.spawn.y+.5)*t,11),true,"arrival clear");
  for(const [membershipTier,allowed] of [[undefined,false],["bubbles",false],["flowey",false],["aqualily",true],["marina",true]]){
   Object.assign(p,{mapId:"outside",membershipTier,paidMembership:membershipTier!=="bubbles",devEditing:true});
   assert.equal(portalMembershipAllowed(w,p,enter),allowed);
   assert.equal(moveThroughPortal(w,p,enter,{developer:true}),allowed?s:w);
  }
  assert.equal(moveThroughPortal(w,p,exit),w);
  p.mapId=SECRET_GROVE;
  assert.equal(ejectFromPaidArea(w,p),false);
  p.membershipTier="flowey";
  assert.equal(ejectFromPaidArea(w,p),true);
  assert.equal(p.mapId,"outside");
  assert.equal(p.x,(w.spawn.x+.5)*t);
  const tree=[...s.trees.values()].find(r=>!r.protected),rock=[...s.rocks.values()][0];
  assert.ok(s.rocks.size>=6&&tree);
  const rkey=rock.x+","+rock.y,tkey=tree.x+","+tree.y;
  restoreGroveResources(w,{rocks:[{x:rock.x,y:rock.y,left:0,collected:true}],trees:[{x:tree.x,y:tree.y,left:1}]});
  assert.equal(s.rocks.has(rkey),false);
  assert.equal(s.trees.get(tkey).remaining,1);
  assert.equal(captureGroveResources(w).rocks[0].collected,true);
  regenerateSecretSkilling(w);
  assert.equal(s.rocks.has(rkey),true);
  assert.equal(s.trees.get(tkey).remaining,tree.maxHardness);
  assert.deepEqual(captureGroveResources(w),{rocks:[],trees:[]});
  const cast={x:11.5*t,y:10.5*t,facing:"up"};
  assert.equal(nearbyWater(s,cast)?.type,"Pond");
 }finally{globalThis.fetch=oldFetch;console.warn=oldWarn;}
});
