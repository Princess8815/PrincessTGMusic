import test from "node:test";
import assert from "node:assert/strict";
import {townHallTiles,townHallDetails,HALL_FIXTURES} from "../rpg/script/town-hall-3d.js";
import {entranceKind,caveModel} from "../rpg/script/dungeon-approach.js";
import {interiorStyle,buildingKind,roomTile} from "../rpg/script/building-style-3d.js";
test("town hall furniture is solid and cellar, mayor and exit are connected",()=>{
 const tiles=townHallTiles();assert.equal(tiles.length,10);
 for(const f of HALL_FIXTURES)for(let z=f.z;z<f.z+f.d;z++)for(let x=f.x;x<f.x+f.w;x++)assert.equal(tiles[z][x],"J");
 const seen=new Set(["5,8"]),queue=[[5,8]];
 for(let i=0;i<queue.length;i++){const [x,z]=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=z+dz,k=a+","+b;if(!seen.has(k)&&[".","D"].includes(tiles[b]?.[a])){seen.add(k);queue.push([a,b]);}}}
 for(const k of ["5,9","5,3","6,4","8,2","8,3"])assert.ok(seen.has(k),k);
 assert.equal(interiorStyle({id:"townhall"}),"townhall");assert.equal(buildingKind({id:"townhall"}),"townhall");
 const rows=[];assert.ok(roomTile((...a)=>rows.push(a),"townhall",".",5.5,0,8.5));assert.equal(rows.length,4);
 townHallDetails((...a)=>rows.push(a),{id:"townhall",tiles});assert.ok(rows.length>100);
 assert.ok(rows.every(r=>r.slice(2).every(Number.isFinite)&&r.slice(5,8).every(n=>n>0)));
});
test("cellar entrance is a low floor hatch rather than a cave",()=>{
 assert.equal(entranceKind({target:"rat-cellar",label:"Enter cellar"}),"trapdoor");
 assert.notEqual(entranceKind({target:"townhall",label:"Leave cellar"}),"trapdoor");
 const rows=[];caveModel((...a)=>rows.push(a),8.5,0,2.5,"trapdoor");
 assert.ok(rows.length>20);assert.ok(rows.every(r=>r[0]!=="rock"&&r[3]+r[6]/2<.18&&Math.abs(r[2]-8.5)+r[5]/2<=.50&&Math.abs(r[4]-2.5)+r[7]/2<=.50));
});