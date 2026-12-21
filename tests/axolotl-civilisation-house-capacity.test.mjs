import test from "node:test";
import assert from "node:assert/strict";
import {advanceCivilisation,cityBuildQuote,effectivePopulationLimit,populationLimit,restoreCivilisation,serializeCivilisation,startCityBuilding} from "../script/axolotl-civilisation-core.mjs";
import {CITY_CATALOG,cityPlot,nextCityPlot} from "../script/axolotl-civilisation-city-plots.mjs";
import {houseCapacityHelp,mountPlotInspector} from "../script/axolotl-civilisation-plot-inspector.mjs";
import {soloHouseCapacity} from "../script/axolotl-civilisation-solo-housing.mjs";

test("actual Solo city Houses add five base capacity, then two for every upgrade",()=>{
 const at=1_000_000,materials={food:20000,wood:20000,stone:20000,iron:20000,gold:20000};
 const state=restoreCivilisation({economyVersion:16,landCostVersion:2,lastTickAt:at,land:0,buildings:{storehouse:60},resources:materials},at,{upgradeAcademy:true});
 function build(id,index=nextCityPlot(state)){
  assert.ok(startCityBuilding(state,index,id,state.lastTickAt),JSON.stringify(cityBuildQuote(state,index,id)));
  advanceCivilisation(state,state.construction.finishesAt);
  return index;
 }
 build("hut");build("hut");
 state.taxRate=50;state.loyalty.value=50;
 const base=populationLimit(state),target=effectivePopulationLimit(state),pop=state.population;
 const house=build("house");
 assert.equal(populationLimit(state)-base,5);
 assert.equal(effectivePopulationLimit(state)-target,2);
 assert.equal(state.population,pop);
 const preUpgrade=populationLimit(state);
 build("house",house);
 assert.equal(cityPlot(state,house).level,2);
 assert.equal(populationLimit(state)-preUpgrade,2);
 const reloaded=restoreCivilisation(serializeCivilisation(state),state.lastTickAt);
 assert.equal(populationLimit(reloaded),preUpgrade+2);
});
test("House inspector distinguishes construction, upgrades, effective capacity and residents",()=>{
 assert.match(houseCapacityHelp(0),/new House adds \+5 base capacity.*\+2 each/i);
 assert.match(houseCapacityHelp(2),/upgrade adds \+2 base capacity.*\+5/i);
 const state={population:1,base:10,effective:5,loyalty:50,research:0};
 assert.match(houseCapacityHelp(0,state),/\+5 base capacity.*50% loyalty.*adds 2.*Residents: 1 \/ 5 target/);
 assert.match(houseCapacityHelp(2,{...state,research:3}),/provides 10 base capacity.*\+2 base.*adds \+8/);
});

class InspectorNode {
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.hidden=false;this.disabled=false;this.open=false;this.textContent="";}
 append(...children){this.children.push(...children);}
 setAttribute(){}
 addEventListener(){}
 showModal(){this.open=true;}
 close(){this.open=false;}
}
test("Classic inspector presents only House in every selected city, with housing scaled by level",()=>{
 const at=1_000_000,options={upgradeAcademy:true,soloLoyalty:true,sharedResearch:true,classicHousing:true,classicResources:true};
 const cities=[restoreCivilisation(null,at,options),restoreCivilisation(null,at,options)];
 let active=0;
 const root=new InspectorNode("main");
 root.ownerDocument={createElement:tag=>new InspectorNode(tag)};
 root.querySelector=()=>true;
 const retired=["hut","bigHouse","mansion","castle"];
 let retiredQuotes=0;
 const inspector=mountPlotInspector(root,{catalog:CITY_CATALOG,
  getHousing:()=>({capacityForLevel:soloHouseCapacity}),
  getPlot:i=>cityPlot(cities[active],i),
  quote:(i,id)=>{
   if(retired.includes(id))retiredQuotes++;
   return cityBuildQuote(cities[active],i,id);
  },
 });
 const dialog=root.children[0],list=dialog.children[1];
 for(active=0;active<cities.length;active++){
  inspector.open(nextCityPlot(cities[active]));
  assert.ok(dialog.open);
  const row=id=>list.children.find(row=>row.dataset.buildingChoice===id);
  assert.equal(retiredQuotes,0,"retired housing is not quoted in a Classic city");
  for(const id of retired){
   assert.equal(row(id).hidden,true);
   assert.equal(row(id).children[1].disabled,true);
  }
  assert.equal(row("house").hidden,false);
  assert.match(row("house").children[0].children[1].textContent,/a new House adds 100 base housing/i);
  dialog.close();
 }
});
