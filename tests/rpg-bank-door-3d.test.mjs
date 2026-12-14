import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {ThreeWorld} from "../rpg/script/world-view-3d.js";
import {buildingStyle,interiorStyle} from "../rpg/script/building-style-3d.js";
import {exteriorDoor} from "../rpg/script/building-access-3d.js";
import {interiorShell} from "../rpg/script/interior-shell-3d.js";

const map=name=>JSON.parse(readFileSync(new URL("../rpg/json/maps/"+name+".json",import.meta.url)));

test("both faces of Willowfin's working bank door use the same paint and frame",()=>{
 const south=map("south-willowfin"),bank=map("bank"),building=south.buildings.find(b=>b.id==="bank");
 const portal=exteriorDoor(south,building),outside=[],inside=[],outPanels=[],inPanels=[];
 assert.equal(portal?.target,"bank","the facade test uses the real bank entry");
 const {x,y,width:w,height:d}=building;
 const [wall,roof,...styleTail]=buildingStyle(building);
 ThreeWorld.prototype.building.call({addHingedDoor:(o,p)=>outPanels.push([o,p])},
  x+w/2,0,y+d/2,w,d,wall,roof,true,1,[wall,roof,...styleTail],(...a)=>outside.push(a),portal);
 assert.equal(interiorShell((...a)=>inside.push(a),bank,interiorStyle(bank),"first",()=>0,()=>false,
  (o,p)=>inPanels.push([o,p])),true);
 assert.equal(outPanels.length,1);
 assert.equal(inPanels.length,1);
 assert.equal(inPanels[0][0].id,"bank-exit");
 assert.equal(inPanels[0][1].color,0x526b61);
 assert.equal(outPanels[0][1].color,inPanels[0][1].color);
 assert.equal(outPanels[0][1].metal,inPanels[0][1].metal);
 const outsideFrame=outside.filter(([shape,, , , , ,h,depth])=>shape==="box"&&depth===.12&&h>1.5);
 const insideFrame=inside.filter(([shape,, , , , ,h,depth])=>shape==="box"&&depth===.25&&h===1.68);
 assert.equal(outsideFrame.length,2);
 assert.equal(insideFrame.length,2);
 assert.deepEqual(outsideFrame.map(row=>row[1]),insideFrame.map(row=>row[1]));
});
