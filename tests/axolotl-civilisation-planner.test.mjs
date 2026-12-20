import test from "node:test";
import assert from "node:assert/strict";
import {editTownPlan,hallCells,PLAN_CELLS} from "../script/axolotl-civilisation-planner.mjs";
import {restoreCivilisation,serializeCivilisation,setTownPlan,removePlacedHut,startCityBuilding,advanceCivilisation,populationLimit,townPlanOccupied} from "../script/axolotl-civilisation-core.mjs";
import {PLANNER_SITES,PLANNER_FRONT_WALL,makePlannerScene,makePlannerHall,TOWN_WIDTH,TOWN_HEIGHT} from "../script/axolotl-civilisation-city-isometric.mjs";
import {cityPlot} from "../script/axolotl-civilisation-city-plots.mjs";

test("7×7 board, 3×2 Hall, and exact road editing without overlap or row wrapping",()=>{
 assert.equal(PLAN_CELLS,49);
 assert.deepEqual(hallCells(2),[2,3,4,9,10,11]);
 for(const i of [5,6,12,41,42,48,-1,0.5])assert.deepEqual(hallCells(i),[]);
 let {plan}=editTownPlan(null,"hall",2);
 assert.ok(editTownPlan(plan,"road",4).reason);
 plan=editTownPlan(plan,"road",17).plan;
 assert.ok(editTownPlan(plan,"hall",15).reason);
 assert.ok(editTownPlan(plan,"hall",22,[24]).reason);
 assert.ok(editTownPlan(plan,"road",18,[18]).reason);
 plan=editTownPlan(plan,"clear",17).plan;
 assert.deepEqual(plan.roads,[]);
 plan=editTownPlan(plan,"clear",9).plan;
 assert.equal(plan.hall,null);
});

test("plan persists and removal deletes only the explicitly selected Hut",()=>{
 const s=restoreCivilisation(null,1000,{upgradeAcademy:true});
 assert.ok(setTownPlan(s,{hall:2,roads:[7,8,15]}));
 assert.equal(startCityBuilding(s,3,"hut",1000),false);
 assert.equal(startCityBuilding(s,8,"hut",1000),false);
 assert.ok(startCityBuilding(s,13,"hut",1000));
 assert.equal(removePlacedHut(s,13),false);
 assert.equal(setTownPlan(s,{hall:11,roads:[]}),false);
 advanceCivilisation(s,4000);
 assert.ok(startCityBuilding(s,14,"hut",4000));
 advanceCivilisation(s,7000);
 assert.deepEqual(townPlanOccupied(s),[12,13]);
 assert.ok(removePlacedHut(s,13));
 assert.equal(removePlacedHut(s,13),false);
 assert.equal(removePlacedHut(s,0),false);
 const loaded=restoreCivilisation(JSON.parse(JSON.stringify(serializeCivilisation(s))),7000);
 assert.deepEqual(loaded.city.plan,{hall:2,roads:[7,8,15]});
 assert.equal(cityPlot(loaded,13).id,undefined);
 assert.equal(cityPlot(loaded,14).id,"hut");
 assert.equal(populationLimit(loaded),1);
});

test("the isometric street plan has forty-nine distinct in-frame sites and a separate Hall drawing",()=>{
 assert.equal(PLANNER_SITES.length,49);
 assert.ok(PLANNER_FRONT_WALL-Math.max(...PLANNER_SITES.map(p=>p.y))>=1);
 assert.equal(new Set(PLANNER_SITES.map(p=>p.px+","+p.py)).size,49);
 for(const q of PLANNER_SITES)assert.ok(q.px>0&&q.px<TOWN_WIDTH&&q.py>0&&q.py<TOWN_HEIGHT);
 const fake={createElementNS(_ns,tag){return {tag,children:[],attrs:{},setAttribute(k,v){this.attrs[k]=v},append(node){this.children.push(node)}}}};
 const board=makePlannerScene(fake,{hall:2,roads:[7,15]});
 assert.equal(board.attrs.class,"civ-town-diorama");
 assert.equal(makePlannerHall(fake,null),null);
 assert.equal(makePlannerHall(fake,2).attrs.class,"civ-town-hall-building");
});
