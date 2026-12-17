
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {paintStarlightPoster,starlightPosterPose,isStarlightBusiness,STARLIGHT_POSTER_BUSINESSES} from "../rpg/script/starlight-poster.js";

const shell={width:10,height:10,tiles:["##########",...Array(8).fill("#........#"),"#####D####"]};
function tile(scene,x,z){return scene.tiles[Math.floor(z)][Math.floor(x)];}
function assertAgainstWall(scene){
 const p=starlightPosterPose(scene);
 assert.ok(p,scene.id);
 assert.equal(tile(scene,p.x,p.z),".","poster face just inside walkable room");
 const [dx,dz]=[Math.sin(p.yaw),Math.cos(p.yaw)];
 assert.equal(tile(scene,p.x-dx*.04,p.z-dz*.04),"#","mounted to solid wall, not a door");
 assert.ok(p.height-p.boardHeight/2>0&&p.height+p.boardHeight/2<2.75);
 return p;
}

test("posters are confined to selected business walls and do not mutate the room",()=>{
 for(const id of STARLIGHT_POSTER_BUSINESSES){
  const def=["shop","blacksmith","forge","bank"].includes(id)
   ?JSON.parse(readFileSync(new URL("../rpg/json/maps/"+id+".json",import.meta.url),"utf8"))
   :{...shell,id};
  const before=structuredClone(def);assertAgainstWall(def);assert.deepEqual(def,before);
 }
 for(const id of ["house","estate-bedroom","townhall","outside","clover-barn","rat-cellar","library"])
  assert.equal(starlightPosterPose({...shell,id}),null,id);
 assert.equal(isStarlightBusiness({...shell,id:"house"}),false);
 assert.equal(isStarlightBusiness({...shell,id:"custom-arcade",arcade:true}),true);
 assert.equal(isStarlightBusiness({...shell,id:"custom-lounge",arcadeBar:true}),true);
 assert.equal(starlightPosterPose({...shell,id:"shop",dungeon:true}),null);
 const obstructed=structuredClone({...shell,id:"bank"});obstructed.tiles[4]="#.......J#";
 assert.equal(starlightPosterPose(obstructed),null);
});

test("arcade and lounge placement skips the outside and lobby doors",()=>{
 const facade=(width,height,door)=>({...shell,width,height,
  tiles:Array.from({length:height},(_,z)=>Array.from({length:width},(_,x)=>
   x===door[0]&&z===door[1]?"D":x===0||x===width-1||z===0||z===height-1?"#":".").join(""))});
 assertAgainstWall({...facade(34,54,[29,0]),id:"willowfin-arcade",arcade:true});
 assertAgainstWall({...facade(20,15,[0,7]),id:"willowfin-arcade-bar",arcadeBar:true});
});

test("poster art identifies Episode Two and Starlight Radio without a hardcoded time zone",()=>{
 const labels=[],drawn=[];
 const noop=()=>{};
 const c=new Proxy({fillText:s=>labels.push(s),drawImage:source=>drawn.push(source),createLinearGradient:()=>({addColorStop:noop})},{
  get:(target,key)=>target[key]??noop
 });
 const canvas={getContext:()=>c};assert.equal(paintStarlightPoster(canvas),canvas);
 assert.equal(canvas.width,320);assert.equal(canvas.height,440);
 assert.ok(labels.includes("STARLIGHT")&&labels.includes("EPISODE TWO")&&labels.includes("ON STARLIGHT RADIO"));
 for(const name of ["Starring PrincessTG","Cypher","Ian Pace","Patricia Underwood","Nepshade"])assert.ok(labels.some(x=>x.includes(name)),name);
 const logo={};paintStarlightPoster(canvas,logo);assert.deepEqual(drawn,[logo]);assert.ok(labels.includes("STARLIGHT REBELLION"));
 assert.ok(!labels.some(x=>/central|a\.m\.|p\.m\./i.test(x)));
});
