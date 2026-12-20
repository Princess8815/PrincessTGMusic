import test from "node:test";
import assert from "node:assert/strict";
import {addEmpireCity,citySlot,restoreEmpire,empireTotals} from "../script/axolotl-civilisation-empire.mjs";
import {conquestSlot} from "../script/axolotl-civilisation-conquest.mjs";
import {settlementQuote} from "../script/axolotl-civilisation-settlement.mjs";
import {resourceTile,worldCity} from "../script/axolotl-civilisation-world-map.mjs";
import {dispatchDungeon} from "../script/axolotl-civilisation-expeditions.mjs";
import {restoreCivilisation} from "../script/axolotl-civilisation-core.mjs";
const place={x:16,y:16,region:1};
function realm(townHall=4){
 const empire=restoreEmpire({active:1,cities:[{id:2,x:15,y:15,region:1,state:{prestige:400,buildings:{townHall}}}],medals:{rose:6}});
 const state={prestige:0,buildings:{townHall:1,rallyStation:1},resources:{food:100,wood:100,stone:100,iron:100,gold:100},troops:{worker:250}};
 return {empire,state,totals:empireTotals(empire,state,state)};
}
test("third settlement and conquest require the highest owned Town Hall to reach level five",()=>{
 const f=realm(), origin=worldCity(place);
 const target=Array.from({length:20},(_,i)=>resourceTile(origin.x+i+1,origin.y,place)).find(tile=>tile?.type==="plains");
 const quote=f=>settlementQuote({...f,place,target});
 assert.equal(citySlot(f.empire,f.totals).available,false);
 assert.deepEqual(citySlot(f.empire,f.totals).requirements,["Town Hall 5"]);
 assert.match(conquestSlot(f.empire,f.totals).reason,/Town Hall 5/);
 assert.ok(quote(f).requirements.some(r=>r.includes("Town Hall 5")));
 assert.equal(addEmpireCity(f.empire,{},f.totals),null);
 assert.equal(f.empire.medals.rose,6);
 const permitted=realm(5);
 assert.ok(conquestSlot(permitted.empire,permitted.totals).available);
 assert.ok(quote(permitted).allowed);
 assert.equal(addEmpireCity(permitted.empire,{},permitted.totals).id,3);
 assert.equal(permitted.empire.medals.rose,0);
 assert.equal(citySlot(permitted.empire,permitted.totals).goal.townHall,undefined);
});
test("a cancelled combat launch does not spend troops or create a march",()=>{
 const now=10000, state=restoreCivilisation({economyVersion:17,buildings:{townHall:1,rallyStation:1},troops:{warrior:4}},now,{upgradeAcademy:true});
 let prompted=0;
 assert.equal(dispatchDungeon(state,1,{warrior:5},now,"",null,place,()=>{prompted++;return true;}),false);
 assert.equal(prompted,0);
 const sent=dispatchDungeon(state,1,{warrior:3},now,"",null,place,()=>{prompted++;return false;});
 assert.equal(sent,false);assert.equal(prompted,1);
 assert.equal(state.troops.warrior,4);assert.equal(state.expeditions.march,null);
 assert.equal(dispatchDungeon(state,1,{warrior:3},now,"",null,place,()=>true),true);
 assert.equal(state.troops.warrior,1);
});
