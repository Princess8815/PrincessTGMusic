import test from "node:test";
import assert from "node:assert/strict";
import {advanceCivilisation,restoreCivilisation,serializeCivilisation} from "../script/axolotl-civilisation-core.mjs";
import {startResearch} from "../script/axolotl-civilisation-tech.mjs";
import {encodeSoloFile,decodeSoloFile} from "../script/axolotl-civilisation-solo-files.mjs";
import {freshCampaign} from "../script/axolotl-civilisation-solo-campaign.mjs";

const now=1000;
const academy=()=>restoreCivilisation({economyVersion:17,resources:{wood:100,gold:100,food:100},
  buildings:{townHall:1,school:1},city:{base:{townHall:1},lots:{2:{id:"school",level:1}}},
  techLevels:{agriculture:1}},now,{upgradeAcademy:true,sharedResearch:true});

test("Solo research saves its exact target and paid costs; no phantom level or Prestige if already shared",()=>{
  const city=academy();
  assert.equal(startResearch(city,"forestry",now,null,{pinLevel:true}),true);
  assert.equal(city.research.targetLevel,1);
  assert.deepEqual(city.research.paidCosts,{gold:5,wood:6});
  const reloaded=restoreCivilisation(serializeCivilisation(city),now,{upgradeAcademy:true,sharedResearch:true});
  assert.deepEqual(reloaded.research,city.research);
  reloaded.techLevels.forestry=1;
  const prestige=reloaded.prestige;
  advanceCivilisation(reloaded,reloaded.research.finishesAt,{unlimitedOffline:true});
  assert.equal(reloaded.techLevels.forestry,1);
  assert.equal(reloaded.prestige,prestige);
});
test("Solo file preserves earned empire research without imposing Academy requirements on bonuses",()=>{
  const campaign=freshCampaign("peaceful",now);
  campaign.sharedResearch={agriculture:2,forestry:1,informatics:5};
  campaign.capital.techLevels={...campaign.capital.techLevels,...campaign.sharedResearch};
  const copy=decodeSoloFile(encodeSoloFile(campaign));
  const capital=restoreCivilisation(copy.capital,now,{upgradeAcademy:true,sharedResearch:true});
  assert.equal(capital.techLevels.informatics,5);
  assert.equal(startResearch(capital,"informatics",now,null,{pinLevel:true}),false);
  assert.equal(copy.sharedResearch.forestry,1);
});
