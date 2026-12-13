import test from "node:test";
import assert from "node:assert/strict";
import {beginClimb,climbNearby,tickClimb} from "../rpg/script/ladder-motion.js";
import {canOccupy} from "../rpg/script/world.js";
import {portalNear} from "../rpg/script/house.js";
import {ESCAPE_LADDERS,ladderNear} from "../rpg/script/escape-ladders.js";

const scene=id=>({id,name:id,width:20,height:20,tileSize:48,tiles:Array.from({length:20},()=>"G".repeat(20)),spawn:{x:4,y:4},objects:[],buildings:[],portals:[],areaAt:()=>null});
const player=(x,z,mapId="outside")=>({x:x*48,y:z*48,mapId,facing:"right",radius:11,walkTime:0});
test("mine shaft prompts and climbing require reaching the same ladder footprint",()=>{
 const w=scene("outside"),mine=scene("qa-mine");
 w.interiors={ [mine.id]:mine };
 const ladder={x:5,y:4,label:"Climb down ladder",target:mine.id,devShaft:true};
 const door={x:8,y:4,label:"Door",target:mine.id};
 w.portals=[ladder,door];
 const p=player(4.55,4.5),g={world:w,player:p,get scene(){return w.interiors[p.mapId]??w;}},toward=new Set(["d"]);
 assert.equal(climbNearby(g),false);
 assert.equal(portalNear(w,p),null);
 assert.equal(beginClimb(g,toward),false);
 assert.equal(beginClimb(g,toward,ladder),false);
 p.x=7.55*48;assert.equal(portalNear(w,p),door);
 p.x=4.75*48;
 assert.ok(canOccupy(w,p.x,p.y,p.radius));
 assert.equal(climbNearby(g),true);
 assert.equal(portalNear(w,p),ladder);
 assert.equal(beginClimb(g,new Set(["a"])),false);
 assert.equal(beginClimb(g,toward),true);
 for(let i=0;i<100&&p.climb;i++)tickClimb(g,toward,.05);
 assert.equal(p.climb,null);assert.equal(p.mapId,mine.id);
});
test("Grove cliff ladder grabs only near the rungs on the right level",()=>{
 const w={...scene("outside"),width:90,tiles:Array.from({length:20},()=>"G".repeat(90))};
 const ladder=ESCAPE_LADDERS.find(x=>x.mineLadder);
 w.escapeLadders=[ladder];
 const p=player(ladder.topX-.85,ladder.topZ),g={world:w,scene:w,player:p};
 assert.equal(climbNearby(g),false);
 assert.equal(ladderNear(w,p),null);
 assert.equal(beginClimb(g,new Set(["d"]),ladder),false);
 p.x=(ladder.topX-.5)*48;
 assert.equal(climbNearby(g),true);
 assert.equal(ladderNear(w,p),ladder);
 p.x=(ladder.topX+.4)*48; // below the crest, already on the flight
 assert.equal(climbNearby(g),false);
 assert.equal(ladderNear(w,p),null);
 p.x=(ladder.x+.5)*48;
 assert.equal(climbNearby(g),true);
 assert.equal(ladderNear(w,p),ladder);
});
