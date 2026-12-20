import {CAPITAL,restoreEmpire} from "../../script/axolotl-civilisation-empire.mjs";
import {cityWorldId} from "../../script/axolotl-civilisation-world-navigation.mjs";
import {TROOPS,TROOP_MAX} from "../../script/axolotl-civilisation-training.mjs";
import {STARTER_QUESTS} from "../../script/axolotl-civilisation-quests.mjs";
import {worldCoordinate} from "../../script/axolotl-civilisation-world-map.mjs";
import {pauseSoloClock,resumeSoloClock,soloPaused} from "../../script/axolotl-civilisation-solo-clock.mjs";
import {HERO_IDS} from "../../script/axolotl-civilisation-heroes.mjs";
import {verifiedTimeZone} from "./civilisation-verified-day.mjs";

const clockValue=n=>Number.isSafeInteger(n)&&n>=0&&n<=8.64e15;
const marchTypes=["scout","attack","ancient","abandoned","territory","scoutAbandoned"];
function compatibleMarch(raw,uid){
  if(!raw||!clockValue(raw.arrivesAt)||!clockValue(raw.travelMs)||!raw.travelMs||typeof raw.target!=="string")return null;
  const troops=Object.fromEntries(TROOPS.filter(({id})=>Number.isSafeInteger(raw.troops?.[id])&&raw.troops[id]>0)
    .map(({id})=>[id,Math.min(TROOP_MAX,raw.troops[id])]));
  if(!Object.keys(troops).length)return null;
  const route=raw.route, validRoute=route&&["fromX","fromY","toX","toY"].every(k=>worldCoordinate(route[k]));
  // An older order the verified engine cannot target safely returns its troops.
  const supported=marchTypes.includes(raw.kind)&&validRoute;
  const target=raw.target.slice(0,160);
  return {origin:uid,target,targetName:typeof raw.name==="string"?raw.name.slice(0,160):target,
    kind:supported?raw.kind:"scout",troops,arrivesAt:raw.arrivesAt,travelMs:raw.travelMs,
    ...(clockValue(raw.returnsAt)?{returnsAt:raw.returnsAt}:!supported?{returnsAt:raw.arrivesAt}:{}),
    ...(clockValue(raw.recalledAt)?{recalledAt:raw.recalledAt}:{}),
    ...(validRoute?{route:Object.fromEntries(["fromX","fromY","toX","toY"].map(k=>[k,route[k]]))}:{}),
    ...(HERO_IDS.includes(raw.hero)?{hero:raw.hero}:{}),
  };
}
export function savedCityToAuthority({save,now,revision,timeZone,campaignId}){
  const empire=restoreEmpire(save.empire,{solo:true});
  if(!save.capital||save.savedAt>now||save.gameOver||empire.cities.length!==(save.empire.cities?.length??0))return null;
  const capitalPlace={...CAPITAL,...save.home};
  capitalPlace.uid=cityWorldId(capitalPlace);
  const cities=[capitalPlace,...empire.cities], cityIds=cities.map(cityWorldId);
  if(new Set(cityIds).size!==cityIds.length)return null;
  const active=cityIds[empire.active-1]??capitalPlace.uid;
  const baseClock=save.clock??{offset:0};
  const clock=soloPaused(baseClock)?baseClock:resumeSoloClock(pauseSoloClock(baseClock,save.savedAt),now);
  const rivalMarches=Object.fromEntries(cityIds.flatMap(id=>{
    const march=compatibleMarch(save.rivalMarches?.[id],id);
    return march?[[id,march]]:[];
  }));
  const auto=save.autoDungeon;
  return {version:1,campaignId,revision,migratedSavedCity:true,difficulty:save.difficulty,
    updatedAt:now,clock,timeZone:verifiedTimeZone(timeZone)??"UTC",city:save.capital,capitalPlace,active,empire,
    ai:save.ai,territory:save.territory,abandoned:save.abandoned,ancients:save.ancients,victory:save.victory,
    ...(auto&&cityIds.includes(auto.origin)?{autoDungeon:auto}:{}),
    claims:empire.claims.filter(id=>STARTER_QUESTS.some(quest=>quest.id===id)),
    rivalMarches,settlement:save.settlement&&cityIds.includes(save.settlement.origin)?save.settlement:null,
    prizeWheel:save.prizeWheel,relief:save.reliefAid,markets:save.marketplaces,heroLoyalty:save.heroLoyalty,mayorCaptives:save.mayorCaptives,
    shopStock:{soloItems:empire.soloItems,soloBoostUntil:empire.soloBoostUntil,tradeExpress:empire.tradeExpress,dynamite:empire.dynamite},
  };
}
