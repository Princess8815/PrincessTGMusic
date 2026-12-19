import test from "node:test";
import assert from "node:assert/strict";
import {updateMinimapArea} from "../rpg/script/maps.js";

test("the minimap label follows area boundaries, interiors and unloaded state",()=>{
 const minimap={hidden:true,textContent:""};
 const outside={name:"Willowfin",tileSize:48,width:60,regions:[
  {name:"Broken Gale Ruins",startX:21,endX:28,startY:17,endY:22},
  {name:"Willowfin Village",startX:24,endX:60,startY:22,endY:46}],
  areaAt:()=>({name:"North Willowfin Fields"})};
 const player={x:25*48,y:22*48};
 const show=(scene,p,expected)=>{
  updateMinimapArea(minimap,scene,p);
  assert.equal(minimap.textContent,expected);
  assert.equal(minimap.hidden,!expected);
 };
 show(outside,player,"Willowfin Village");
 show(outside,{...player,y:21*48},"Broken Gale Ruins");
 show(outside,{x:20*48,y:21*48},"North Willowfin Fields");
 show({name:"Willowfin Library",tileSize:48,regions:[]},player,"Willowfin Library");
 show(null,null,"");
});
