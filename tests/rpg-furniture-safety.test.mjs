import test from "node:test";
import assert from "node:assert/strict";
import {furniturePreview,rotateFurnitureHotbar,normalizeConstruction,stepOutOfPlacedFurniture,blocksFurnitureDoorway,constructionBlocked,syncConstruction} from "../rpg/script/construction.js";

function fixture(){
 const house={id:"house",tileSize:48,width:10,height:10,tiles:Array.from({length:10},(_,i)=>i>=1&&i<=8?"#........#":i===9?"#####D####":"##########"),furniture:[],objects:[],buildings:[],portals:[{x:5,y:9,target:"outside"}]};
 const world={id:"outside",tileSize:48,interiors:{house},house};
 return {world,scene:house,player:{mapId:"house",x:3.5*48,y:4.5*48,radius:11,facing:"up"},featureState:{construction:normalizeConstruction({})},inventory:{selected:0,slots:[{id:"furniture_bargain_tv",quantity:1}]},notify(){}};
}
test("placing a TV on the adjacent tile no longer clips the player's collision box",()=>{
 const g=fixture();
 assert.equal(furniturePreview(g).valid,true);
 g.player.y=4.08*48;assert.equal(furniturePreview(g).valid,false);
 g.player.y=4.5*48;assert.equal(furniturePreview(g).valid,true);
});
test("solid furniture keeps the usable doorway approach open",()=>{
 const g=fixture();
 assert.equal(blocksFurnitureDoorway(g.world,g.scene,{x:5,y:8,w:1,h:1}),true);
 assert.equal(blocksFurnitureDoorway(g.world,g.scene,{x:7,y:8,w:1,h:1}),false);
 g.player.x=5.5*48;g.player.y=7.5*48;g.player.facing="down";
 assert.equal(furniturePreview(g).valid,false);
});
test("a saved placement can free a trapped player without moving or deleting the TV",()=>{
 const g=fixture(),tv={kind:"bargain_tv",id:"owned",scene:"house",x:3,y:3,rotation:0};
 g.featureState.construction.furniture.push(tv);syncConstruction(g);g.player.y=4.08*48;
 const stand=(scene,x,y,r)=>[-r,r].every(dx=>[-r,r].every(dy=>!constructionBlocked(scene,Math.floor((x+dx)/48),Math.floor((y+dy)/48))));
 assert.equal(stand(g.scene,g.player.x,g.player.y,11),false);
 assert.equal(stepOutOfPlacedFurniture(g,stand),true);
 assert.equal(stand(g.scene,g.player.x,g.player.y,11),true);
 assert.deepEqual(g.featureState.construction.furniture,[tv]);
});
test("the rotate button turns owned furniture in place and refuses a wider shape against a wall",()=>{
 const g=fixture(),tv={kind:"bargain_tv",id:"turn-me",scene:"house",x:3,y:3,rotation:0};
 g.inventory.slots=[null];g.featureState.construction.furniture.push(tv);syncConstruction(g);
 assert.equal(rotateFurnitureHotbar(g),true);assert.equal(tv.rotation,1);
 tv.kind="starlight_tv";tv.x=3;tv.y=8;tv.rotation=0;
 g.player.y=7.5*48;g.player.facing="down";syncConstruction(g);
 assert.equal(rotateFurnitureHotbar(g),true);assert.equal(tv.rotation,0);
});
