import test from "node:test";
import assert from "node:assert/strict";
import {TERMINAL_DESKS,terminalServiceNear,terminalPlatformNear,issueTerminalTicket,terminalTicketValid,consumeTerminalTicket,buyTerminalSnack,terminalBoardRows} from "../rpg/script/terminal-one-services.js";
const stop={stationId:"willowfin-central",x:7,y:-46,rotation:1,height:6,terminal:"terminal-1"};
const world={tileSize:48,items:{berry:{name:"Wild berries"},carrot:{name:"Carrot"}},terminalOne:{stops:new Map()}};
test("information, tickets and both shops have distinct interaction points",()=>{
 for(const desk of TERMINAL_DESKS){const player={x:(7.5-desk.useV)*48,y:(-45.5+desk.useU)*48};assert.equal(terminalServiceNear({world,scene:world,player},stop)?.id,desk.id);}
 assert.equal(terminalPlatformNear({world,scene:world,player:{x:7.5*48,y:-44.35*48}},stop),true);
 assert.equal(terminalPlatformNear({world,scene:world,player:{x:7.5*48,y:-43.15*48}},stop),false,"not on boarding side when on ramp");
});
test("a complimentary pass is valid only for the selected destination and is consumed",()=>{
 const g={};assert.equal(issueTerminalTicket(g,stop,"invalid"),false);assert.equal(issueTerminalTicket(g,stop,"starlight-boardwalk"),true);
 assert.equal(terminalTicketValid(g,stop,"terminal-one-coast"),false);assert.equal(terminalTicketValid(g,stop,"starlight-boardwalk"),true);
 consumeTerminalTicket(g,stop,"starlight-boardwalk");assert.equal(terminalTicketValid(g,stop,"starlight-boardwalk"),false);
});
test("buying a snack uses an atomic coin exchange and saves only success",()=>{
 let saves=0,full=true,coins=3,fruit=0;
 const g={world,saves:{save:()=>saves++},inventory:{exchange(cost,out){if(full||cost[0].quantity>coins)return false;coins-=cost[0].quantity;fruit+=out[0].quantity;return true;}}};
 assert.equal(buyTerminalSnack(g,"berry"),false);assert.deepEqual([coins,fruit,saves],[3,0,0]);full=false;
 assert.equal(buyTerminalSnack(g,"berry"),true);assert.equal(buyTerminalSnack(g,"berry"),false);assert.deepEqual([coins,fruit,saves],[1,1,1]);
});
test("departure board shows boarding during the five-minute platform stop",()=>{
 const rows=terminalBoardRows(world,stop,360);assert.equal(rows.length,4);assert.equal(rows[0].platform,1);assert.equal(rows[0].destination,"Saltglass Bay");assert.equal(rows[0].status,"BOARDING");
 for(const minute of [344,350,355,362,366])assert.equal(terminalBoardRows(world,stop,minute)[0].status,"ON TIME");
});

test("each platform requests its next four, without fake future service",()=>{
 const stop={stationId:"willowfin-central"},world={};
 const next=terminalBoardRows(world,stop,1439,4,1);
 assert.equal(next.length,4);
 assert.ok(next.every(row=>row.platform===1));
 for(let id=2;id<=4;id++)assert.deepEqual(terminalBoardRows(world,stop,1439,4,id),[]);
});

test("visible gates only give track access at Willowfin during a stopped dwell",async()=>{
 const {terminalGateOpen,platformBarrierBlocked,PLATFORM_GATE}=await import("../rpg/script/terminal-platform-gates.js");
 const {TRAIN_HALLS}=await import("../rpg/script/terminal-public-layout.js");
 const h=TRAIN_HALLS[0],edge=PLATFORM_GATE.edge;
 for(const t of [125,128,355.999,356.03,360.93,361,364.9,365]){
  assert.ok(terminalGateOpen(t)<.1);
  assert.equal(platformBarrierBlocked(h,edge,0,.23,t),true);
 }
 for(const t of [356.75,357,359,360]){
  assert.ok(terminalGateOpen(t)>.9);
  assert.equal(platformBarrierBlocked(h,edge,0,.23,t),false);
  assert.equal(platformBarrierBlocked(h,edge,2.5,.23,t),true);
 }
 assert.equal(platformBarrierBlocked(h,0,0,.23,128),false,"no wall in the track bed");
 assert.equal(platformBarrierBlocked(h,1.5,0,.23,128),false,"ordinary platform remains walkable");
});

test("clock-time selection uses Central time and rolls across midnight",async()=>{
 const {nextLocalArrivalTime}=await import("../rpg/script/terminal-one-services.js");
 const now=Date.parse("2026-12-19T05:57:30Z")/60000;
 assert.equal(nextLocalArrivalTime("00:08",now),Date.parse("2026-12-19T06:08:00Z")/60000);
 assert.ok(Number.isNaN(nextLocalArrivalTime("23:55",now)));
});

test("a luminous sign identifies each kiosk from the entrance",async()=>{
 const {drawStationServices}=await import("../rpg/script/terminal-one-services.js");
 for(const station of [stop,{...stop,stationId:"terminal-one-intermediate"}]){
  const parts=[],signs=[];
  drawStationServices((...p)=>parts.push(p),world,station,(...p)=>signs.push(p));
  assert.ok(parts.some(([kind,color])=>kind==="glow-box"&&color===0x82e9df));
  assert.equal(signs.filter(p=>p[0]==="RAIL DISPATCH").length,2);
 }
});
