import test from "node:test";
import assert from "node:assert/strict";
import {advanceCivilisation,buildingTeardownQuote,destroyCityBuilding,restoreCivilisation,serializeCivilisation,startBuildingDowngrade,startCityBuilding} from "../script/axolotl-civilisation-core.mjs";
import {cityPlot} from "../script/axolotl-civilisation-city-plots.mjs";
import {fieldLevel} from "../script/axolotl-civilisation-fields.mjs";
import {freshCampaign} from "../script/axolotl-civilisation-solo-campaign.mjs";
import {encodeSoloFile,decodeSoloFile} from "../script/axolotl-civilisation-solo-files.mjs";
import {soloProtectionActive} from "../script/axolotl-civilisation-solo-ai.mjs";
import {restoreEmpire} from "../script/axolotl-civilisation-empire.mjs";
const tick=10000;
const load=(saved,now=tick)=>restoreCivilisation(saved,now,{upgradeAcademy:true});
const make=extra=>load({economyVersion:17,city:{base:{townHall:1}},resources:{wood:90,stone:90,iron:90,food:90,gold:90},...extra});

test("a Solo downgrade uses half the actual upgrade time and survives a reload",()=>{
 const city=make();
 assert.ok(startCityBuilding(city,7,"hut",tick,{boostUntil:tick+60e3},{recordTiming:true}));
 const finish=city.construction.finishesAt;
 const speed=finish-tick;
 advanceCivilisation(city,finish);
 assert.ok(cityPlot(city,7).level===1);
 const resources={...city.resources}, prestige=city.prestige;
 assert.equal(buildingTeardownQuote(city,"hut",7).duration,Math.ceil(speed/2));
 assert.ok(startBuildingDowngrade(city,"hut",7,finish));
 assert.equal(destroyCityBuilding(city,"hut",7),false);
 const end=city.construction.finishesAt;
 const copy=load(JSON.parse(JSON.stringify(serializeCivilisation(city))),finish);
 assert.equal(copy.construction.finishesAt,end);
 advanceCivilisation(copy,end-1);
 assert.equal(cityPlot(copy,7).level,1);
 advanceCivilisation(copy,end);
 assert.equal(cityPlot(copy,7).id,undefined);
 assert.equal(copy.huts,0);
 assert.equal(copy.prestige,prestige);
 assert.deepEqual(copy.resources,resources);
 assert.equal(load(serializeCivilisation(copy),end).huts,0);
});

test("destroying an inherited building does not shift other plotted buildings",()=>{
 const city=make({huts:1,buildings:{townHall:1,tavern:2},city:{base:{townHall:1,hut:1,tavern:1}}});
 assert.equal(cityPlot(city,2).level,2);
 assert.ok(destroyCityBuilding(city,"hut",1));
 assert.equal(cityPlot(city,1).id,undefined);
 assert.equal(cityPlot(city,2).id,"tavern");
 assert.equal(load(serializeCivilisation(city)).buildings.tavern,2);
 assert.equal(cityPlot(load(serializeCivilisation(city)),2).id,"tavern");
 assert.equal(destroyCityBuilding(city,"townHall",0),false);
 assert.equal(buildingTeardownQuote(city,"townHall",0).allowed,false);
});

test("downgrading a field preserves its order and removing it preserves neighbors",()=>{
 const city=make({buildings:{townHall:6,farm:3},fieldLevels:{farm:{1:2,2:3}}});
 assert.ok(startBuildingDowngrade(city,"farm",1,tick,true));
 advanceCivilisation(city,city.construction.finishesAt);
 assert.equal(fieldLevel(city,"farm",1),1);
 assert.equal(fieldLevel(city,"farm",2),3);
 assert.ok(destroyCityBuilding(city,"farm",1,true));
 assert.equal(fieldLevel(city,"farm",1),3);
 assert.equal(fieldLevel(load(serializeCivilisation(city)),"farm",1),3);
});

test("warehouse removal preserves over-cap stock across the save",()=>{
 const city=make({buildings:{townHall:1,storehouse:1},city:{base:{townHall:1},lots:{7:{id:"storehouse",level:2}}},resources:{gold:115}});
 assert.equal(city.resources.gold,115);
 assert.ok(destroyCityBuilding(city,"storehouse",7));
 assert.equal(load(serializeCivilisation(city)).resources.gold,115);
});

test("new Normal campaign saves beginner protection and fresh rival levels",()=>{
 const campaign=freshCampaign("normal",tick);
 const copy=decodeSoloFile(encodeSoloFile({...campaign,empire:restoreEmpire({dynamite:4})}));
 assert.equal(copy.empire.dynamite,4);
 assert.equal(soloProtectionActive(copy.ai),true);
 assert.ok(copy.ai.rivals.length>0&&copy.ai.rivals.every(rival=>rival.tier===1&&rival.power===0));
 assert.equal(soloProtectionActive(freshCampaign("easy",tick).ai),true);
 assert.equal(soloProtectionActive(freshCampaign("hard",tick).ai),true);
 assert.equal(soloProtectionActive(freshCampaign("peaceful",tick).ai),false);
});
