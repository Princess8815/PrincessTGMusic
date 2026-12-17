
import test from "node:test";
import assert from "node:assert/strict";
import {doorRenderBounds} from "../rpg/script/world-view-3d.js";
import {doorOpenFraction,travelDoorFrame,doorPoint,walkedTravelDoor,DOOR_SWING_MS,TRAVEL_DOOR_SWING_MS} from "../rpg/script/house.js";

test("door portal draws only its projected rectangle and skips off-screen views",()=>{
 const box=[[-.2,-.25,1],[.2,-.25,1],[-.2,.25,1],[.2,.25,1]];
 assert.deepEqual(doorRenderBounds(box,400,200),[158,73,84,54]);
 assert.equal(doorRenderBounds(box.map(([x,y,z])=>[x+3,y,z]),400,200),null);
 assert.equal(doorRenderBounds(box.map(([x,y])=>[x,y,-1]),400,200),null);
 assert.deepEqual(doorRenderBounds([box[0],box[1],box[2],[0,0,-.1]],400,200),[0,0,400,200]);
});

test("walking uses a nearly clear door, never opens it or enters from the side",()=>{
 const portal={target:"outside",x:3,y:5,open:true,doorTransitionAt:1000};
 const room={id:"bank",width:8,height:6,tileSize:32,portals:[portal]};
 const world={interiors:{bank:room}};
 const frame=travelDoorFrame(room,portal),pos=doorPoint(frame,0,.67),player={x:pos.x*32,y:pos.z*32},moves=new Set(["s"]);
 const step=(p=player,ms=1280,keys=moves)=>walkedTravelDoor(room,p,p.x,p.y,world,keys,ms);
 assert.equal(step(player,1240),null);
 assert.equal(step(),portal);
 assert.equal(step(player,1300,new Set(["a"])),null);
 assert.equal(step({...player,mount:{}}),null);
 portal.open=false;assert.equal(step(player,1600),null);
 portal.open=true;portal.memberOnly=true;assert.equal(step(player,1600),null);
 assert.equal(step({...player,paidMembership:true},1280),portal);
 assert.equal(doorOpenFraction(portal,1000+TRAVEL_DOOR_SWING_MS,{paidMembership:true}),1);
 assert.equal(doorOpenFraction({open:true,doorTransitionAt:1000},1000+DOOR_SWING_MS/2,{}),.5);
});
