import test from "node:test";
import assert from "node:assert/strict";
import {grid,newMap,put,cell,resize,line,rectangle,resolve,encode,decode,validate,LIMITS,setSpecial,specialState} from "../script/map-editor-core.mjs";
test("nested maps round-trip with coordinates, metadata and custom colors",()=>{
 const m=newMap(),child=grid("Willowfin",36,24);
 put(m.root,3,5,{terrain:"forest",label:"Village",child,region:"Temperate",memberOnly:true});
 put(child,9,11,{terrain:"custom",color:"#abcdef",walkable:false,notes:"Spawn nearby",exit:"World 3,5"});
 setSpecial(m,[],3,5,true);
 assert.deepEqual(decode(encode(m)),m);
 assert.equal(cell(resolve(m,["3,5"]),9,11).walkable,false);
 assert.equal(validate(m).grids,2);
 assert.equal(cell(decode(encode(m)).root,3,5).memberOnly,true);
});
test("resize refuses loss and eraser preserves nested information",()=>{
 const g=grid("Town",10,10);put(g,9,9,{terrain:"water",child:grid()});
 put(g,9,9,{terrain:undefined});assert.ok(cell(g,9,9).child);
 assert.throws(()=>resize(g,9,9),/remove occupied/);assert.equal(g.width,10);
 resize(g,11,12);assert.equal(g.height,12);
});
test("integer vector lines and rectangles include both endpoints",()=>{
 assert.deepEqual(line(0,0,3,3),[[0,0],[1,1],[2,2],[3,3]]);
 assert.equal(rectangle(3,2,1,0).length,9);
 assert.deepEqual(line(3,3,0,0),[[3,3],[2,2],[1,1],[0,0]]);
});
test("reject malformed, unsupported or out-of-range maps",()=>{
 const m=newMap();assert.throws(()=>put(m.root,-1,0,{}));assert.throws(()=>grid("huge",LIMITS.side+1,1));
 assert.throws(()=>decode('{"format":"ptgmap","version":2}'));
 m.root.cells["99,99"]={terrain:"grass"};assert.throws(()=>validate(m),/Invalid cell/);
});
test("nesting cap enforced and empty cells remain sparse",()=>{
 const m=newMap();let g=m.root;
 for(let i=0;i<=LIMITS.depth;i++){const child=grid();put(g,0,0,{child});g=child;}
 assert.throws(()=>validate(m),/Grid limit/);
 const n=newMap();put(n.root,0,0,{terrain:"empty"});assert.deepEqual(n.root.cells,{});
});

test("Special cascades down and clearing one child clears ancestors but preserves siblings",()=>{
 const m=newMap(),g=grid("Region",3,3),a=grid("Area",2,2);
 put(m.root,16,16,{child:g});put(g,1,1,{child:a});
 setSpecial(m,[],16,16,true);
 assert.equal(Object.keys(g.cells).length,9);
 assert.equal(Object.keys(a.cells).length,4);
 assert.equal(cell(a,0,0).memberOnly,true);
 setSpecial(m,["16,16","1,1"],0,0,false);
 assert.equal(cell(m.root,16,16).memberOnly,undefined);
 assert.equal(cell(g,1,1).memberOnly,undefined);
 assert.equal(cell(a,0,0),undefined);
 assert.equal(cell(a,1,0).memberOnly,true);
 assert.equal(cell(g,0,0).memberOnly,true);
 assert.equal(specialState(cell(m.root,16,16)),"partial");
 const restored=decode(encode(m));
 assert.equal(specialState(cell(restored.root,16,16)),"partial");
 setSpecial(m,[],16,16,false);
 assert.equal(specialState(cell(m.root,16,16)),"none");
});
