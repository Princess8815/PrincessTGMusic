import {COACH,coachLayout,coachWindowBuffers} from "../rpg/script/passenger-coach-layout.js";
import test from "node:test";
import assert from "node:assert/strict";
import {drawTerminalOne,drawTerminalCarriage,terminalArtFrame,coachStationDisplay,paintCoachStationDisplay} from "../rpg/script/terminal-one-art.js";

test("terminal renders four numbered platforms with three reserved rail beds",()=>{
 const meshes=[],signs=[],terminal={x:39.5,z:15.5,height:1,length:16};
 assert.equal(drawTerminalOne((...m)=>meshes.push(m),terminal,()=>.5,()=>true,(...s)=>signs.push(s)),true);
 assert.deepEqual(signs.slice(0,4).map(s=>s[0]),["PLATFORM 1 · BOARDING","PLATFORM 2 · RESERVED","PLATFORM 3 · RESERVED","PLATFORM 4 · RESERVED"]);
 for(const row of signs)assert.ok(row[7].toWorld(0,0).every(Number.isFinite));
 const railheads=meshes.filter(m=>m[0]==="box"&&m[5]===.048&&m[7]===16);
 assert.equal(railheads.length,6,"the live rail graph draws the first track");
 assert.ok(railheads.every(m=>m[2]<terminal.x-3&&m[4]===terminal.z));
 assert.ok(meshes.every(m=>m.slice(2).every(Number.isFinite)));
 assert.equal(drawTerminalOne(()=>assert.fail("must cull far props"),terminal,()=>0,()=>false),false);
});
test("rotated terminus keeps entrance and reserved rail bed aligned to its axis",()=>{
 const terminal={x:9,z:-12,rotation:1,trackOffsets:[0,-4],length:10,name:"BOARDWALK TERMINUS"};
 const meshes=[],signs=[];
 drawTerminalOne((...m)=>meshes.push(m),terminal,()=>0,()=>true,(...s)=>signs.push(s));
 assert.deepEqual(terminalArtFrame(terminal).toWorld(2,4),[5,-10]);
 const rails=meshes.filter(m=>m[5]===.048);
 assert.equal(rails.length,2);
 assert.ok(rails.every(m=>m[2]===9&&m[4]<-15&&m[8]===-Math.PI/2));
 assert.ok(signs.some(s=>s[0]===terminal.name));
});
test("coach adds seating and ceiling without covering the existing windows or aisle",()=>{
 const rows=[],signs=[];drawTerminalCarriage((...m)=>rows.push(m),{width:8,height:23},(...s)=>signs.push(s));
 assert.deepEqual(signs.map(s=>s[0]),["STARLIGHT EXPRESS","PASSENGER COACH"]);
 assert.equal(rows.filter(m=>m[5]===.76&&m[6]===.130).length,14);
 assert.ok(rows.some(m=>m[0]==="glow-box"&&m[3]>2.25));

 const {left,windows,seats}=coachLayout(8,23),pane=windows.find(q=>q.start>4&&q.start<5),faces=coachWindowBuffers(8,23,0);
 assert.ok(faces.positions.every((n,j)=>j%3!==0||n===left-.006));
 assert.notEqual(faces.uv[0],faces.uv[12],"outside view is continuous across windows, not duplicated");
 const cut=rows.filter(([, ,x,y,z,w,h,d])=>x-w/2<left-.006&&x+w/2>left-.006&&Math.abs(y-(pane.low+pane.high)/2)<h/2&&Math.abs(z-(pane.start+pane.end)/2)<d/2);
 assert.deepEqual(cut,[],"side walls do not cover the window aperture");
 assert.ok(COACH.seatBackTop<1.05&&seats.every(s=>s.maxX<4-COACH.aisleHalf||s.minX>4+COACH.aisleHalf));
 const passage=rows.filter(([, ,x,y,z,w,h,d])=>x-w/2<4&&x+w/2>4&&y-h/2<1.1&&y+h/2>1.1&&z-d/2<12&&z+d/2>12);
 assert.deepEqual(passage,[]);
});

test("the station house has solid end walls and a pitched roof away from the open-air tracks",()=>{
 const meshes=[];drawTerminalOne((...m)=>meshes.push(m),{x:0,z:0,height:0,length:16});
 const roof=meshes.filter(m=>m[1]===0x34434e);
 assert.equal(roof.length,2);
 assert.ok(roof.every(m=>m[2]-m[5]/2>2),"roof stays entirely off track 1");
 assert.ok(roof[0][9]*roof[1][9]<0,"opposite slopes form the roof");
 const ends=meshes.filter(m=>m[1]===0xa16e56&&m[6]>3&&Math.abs(m[4])>5);
 assert.equal(ends.length,2,"brick on both ends of the passenger hall");
 assert.ok(meshes.filter(m=>m[1]===0x9ac2c3&&m[6]>1).length>=4,"glazed side walls");
});

test("Route 1 mounts two physical displays above the doors and paints the actual stops",()=>{
 const displays=[],body=[],coach={width:8,height:23,terminalCar:true,railCarIndex:1};
 drawTerminalCarriage((...m)=>body.push(m),coach,()=>assert.fail("the display replaces the old placard"),(...p)=>displays.push(p));
 assert.deepEqual(displays,[[4,2.22,1.185,2.47,.35,false],[4,2.22,21.815,2.47,.35,true]]);
 assert.ok(body.some(m=>m[0]==="box"&&m[1]===0x445050&&m[4]===0));
 assert.ok(body.some(m=>m[0]==="box"&&m[1]===0x445050&&m[4]===23));
 const station={stationName:"Willowfin Central"},next={stationName:"Westwood"},world={terminalOne:{stops:new Map([["next",next]])}};
 coach.railPosition={waiting:true,station,schedule:{to:"next"}};
 assert.deepEqual(coachStationDisplay(coach,world),{heading:"CURRENT STATION",name:"Willowfin Central"});
 coach.railPosition.waiting=false;
 const ink=[],canvas={width:896,height:160,getContext:()=>({fillRect(){},strokeRect(){},fillText:(text)=>ink.push(text)})};
 paintCoachStationDisplay(canvas,coachStationDisplay(coach,world));
 assert.deepEqual(ink,["NEXT STOP","Westwood"]);
});
