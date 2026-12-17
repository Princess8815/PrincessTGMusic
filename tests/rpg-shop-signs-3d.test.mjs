import test from "node:test";
import {readFileSync} from "node:fs";
import {addNorthernCity} from "../rpg/script/northern-city.js";
import assert from "node:assert/strict";
import {buildingSign,merchantSign,facadeSignPose,signPalette,paintSign} from "../rpg/script/shop-signs-3d.js";
test("authored shop labels and future buildings are signed, private home is excluded",()=>{for(const [id,label] of [["shop","General Store"],["ikea","AxKEA"],["blacksmith","Blacksmith"],["forge","Smeltery"],["bank","Bank"],["sawmill","Sawmill"]])assert.equal(buildingSign({id}),label);assert.equal(buildingSign({id:"player-house",label:"Your House"}),null);assert.equal(buildingSign({label:"Silverfin Inn"}),"Silverfin Inn");assert.equal(buildingSign({type:"barn"}),null);});
test("sign position sits above the rendered front door and inside the facade",()=>{const p=facadeSignPose({x:2,y:5,width:6,height:3});assert.equal(p.x,5);assert.ok(p.z>8);assert.ok(p.y-p.height/2>1.12);assert.ok(p.y+p.height/2<1.9);assert.ok(p.width<6);});
test("open air merchants receive signs, not ordinary objects",()=>{assert.equal(merchantSign({type:"exchange-counter",name:"Grand Exchange"}),"Grand Exchange");assert.equal(merchantSign({type:"city-bank"}),"Bank");assert.equal(merchantSign({type:"collectible-shop",name:"Gilded Grove Collectibles"}),"Gilded Grove Collectibles");assert.equal(merchantSign({type:"npc"}),null);assert.equal(merchantSign({type:"city-bank",collected:true}),null);});
test("sign text fits its board and AxKEA has distinctive colors",()=>{let printed;const c={fillRect(){},strokeRect(){},beginPath(){},arc(){},fill(){},measureText(label){return {width:label.length*parseInt(this.font.split(" ")[1])*.6}},fillText(...a){printed=a}};const canvas={getContext:()=>c};paintSign(canvas,"Gilded Grove Collectibles");assert.equal(canvas.width,768);assert.equal(printed[0],"Gilded Grove Collectibles");assert.ok(c.measureText(printed[0]).width<=682);assert.notEqual(signPalette("AxKEA")[0],signPalette("Bank")[0]);});
test("regional placards are gone without removing city, storefront, or private-home rules",()=>{
 for(const map of ["willowfin","south-willowfin","slime-meadow"]){
  const scene=JSON.parse(readFileSync(new URL("../rpg/json/maps/"+map+".json",import.meta.url),"utf8"));
  assert.equal(scene.objects.some(o=>o.type==="sign"),false,map);
 }
 const w={regions:[],objects:[],buildings:[]};addNorthernCity(w);
 assert.equal(w.objects.some(o=>o.type==="sign"),false);
 assert.equal(w.regions[0].name,"Silverfin City");
 assert(w.buildings.some(b=>buildingSign(b)==="Silverfin Inn"));
 assert.equal(buildingSign({id:"example",type:"cottage",label:"Private Cottage"}),null);
});
