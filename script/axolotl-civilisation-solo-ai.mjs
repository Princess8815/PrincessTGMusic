import {reportLocation,reportLocations} from "./axolotl-civilisation-reports.mjs?v=auto-dungeon-reports-1";
import {npcBuildRequirement} from "./axolotl-civilisation-npc-pacing.mjs?v=solo-speed-10x-1";
import {advanceNpcEconomy,restoreNpcTreasury} from "./axolotl-civilisation-npc-economy.mjs?v=solo-speed-10x-1";
import {battleTile,terrainAt} from "./axolotl-civilisation-world-map.mjs?v=classic-parity-1";
import {npcCities,npcCityCount,npcSlotOpen,npcSiegeVictory,npcCityProduction,restoreNpcWorld,startNpcWorld,nextNpcWorldStep,transferNpcCity} from "./axolotl-civilisation-npc-world.mjs?v=solo-speed-10x-1";
import {ancientTile} from "./axolotl-civilisation-ancient.mjs";
import {resolveDungeonBattle,FORTS} from "./axolotl-civilisation-battle.mjs?v=classic-parity-1";
import {classicScoutBandUpper} from "./axolotl-civilisation-scouting.mjs?v=classic-parity-1";

const MINUTE=60_000;
const SCOUT_TRAVEL=MINUTE/2, LEGACY_SCOUT_TRAVEL=5*MINUTE, SCOUT_RECOVERY=20*MINUTE, MIN_ATTACK_TROOPS=8;
export const SOLO_ALLIANCE_CAP=10;

export const SOLO_DIFFICULTIES=Object.freeze(Object.fromEntries(Object.entries({
  peaceful:{name:"Peaceful",description:"Rivals develop rapidly but never attack your cities.",growth:8,interval:0,grace:0,siege:0,losses:0},
  easy:{name:"Easy",description:"Rivals develop rapidly. After beginner protection, they can raid for supplies but cannot conquer cities.",growth:12,interval:46,grace:50,siege:0,losses:0},
  normal:{name:"Normal",description:"Rivals develop even faster. No attacks until an owned Town Hall reaches level 5 or you launch a qualifying attack. Dungeons and Barbarian cities do not break truce.",growth:18,interval:26,grace:30,siege:.55,losses:3},
  hard:{name:"Hard",description:"Rivals develop fastest. Once beginner protection ends, they can launch frequent attacks and conquer cities.",growth:34,interval:11,grace:16,siege:.85,losses:2},
}).map(([id,record])=>[id,Object.freeze(record)])));

const names=["Marshwatch","Moonfen","Riverwatch","Coppergill","Reedguard","Dawnpool","Stonefin","Brookward","Siltsong","Starford","Amberwake","Deepgate","Restingfen","Pondward","Springreach","Willowgate","Mistbrook","Goldfin","Silvermarsh","Lilycrest","Duskmere","Shoreward","Tidehollow","The Glasswater Court"];
const frontierNames=[
  "Fernvale","Lantern Shoals","Quartzfen","Pinewater","Golden Reedhaven","Cloudmere","Rainwillow","Foxglove Bank",
  "Copperbell Crossing","Opal Springs","Glacial Creek","Waterlily Haven","Whiteglass Harbor","Brackenreach","Sapphireinlet","Mosswhistle",
  "Frostpetal Landing","Evening Tarn","Dewbridge","Sundrift","Shimmerfen","Blue Heron Bridge","Garnet Brook","Rosewater Quay",
  "Silver Lotus","Windmill Ford","Fallowstar","Tealwater Citadel","Birchgrove","Sunstone Landing","Driftwood Hall","Larkwater",
  "Tanglewillow","Quietstone","Irisport","Seaglass Watch","Glowmoss Outpost","Pelican's Rest","Honeysilt","Crescent Mills",
  "Velvet Spring","Marigold Reach","Thistleford","Kingsfisher Pool","Moonstone Weir","Glimmerdock","Lowmist Riverport","Wavelight Keep",
];
// Preserve the first twenty-four names, IDs, and scenery exactly. The three
// frontier quadrants each get one new city per forty-tile square.
const frontierCells=Array.from({length:64},(_,i)=>[i%8,Math.floor(i/8)]).filter(([x,y])=>x>=4||y>=4);
const frontierSite=([column,row])=>{
  const span=24,area=span**2;
  const offset=(Math.imul(column+3,0x45d9f3b)^Math.imul(row+11,0x119de1f3))>>>0;
  for(let n=0;n<area;n++){
    const id=(offset+n*137)%area;
    const x=column*40+8+id%span,y=row*40+8+Math.floor(id/span);
    // Leave legacy town-sector centers free, in addition to named map sites.
    if(x%5===2&&y%5===2||battleTile(x,y)||ancientTile(x,y))continue;
    if(["water","lake","swamp"].includes(terrainAt(x,y)))continue;
    return {x,y};
  }
  throw Error("No open frontier city site in cell "+column+","+row);
};
const roster=[...names.map((name,i)=>({id:"rival-"+(i+1),name,x:8+(i*19)%140,y:9+(i*43)%140})),
  ...frontierNames.map((name,i)=>({id:"rival-"+(names.length+i+1),name,...frontierSite(frontierCells[i])}))];
const rivalIds=new Set(roster.map(r=>r.id));
const builtIns=[
  {id:"reed-pact",name:"Reed Pact",members:["rival-1","rival-2","rival-5"],prestige:90,embassyLevel:4},
  {id:"river-league",name:"River League",members:["rival-3","rival-4","rival-6"],prestige:180,embassyLevel:5},
  {id:"dawn-council",name:"Dawn Council",members:["rival-7","rival-8","rival-9"],prestige:320,embassyLevel:6}
];
const baseAlliances=()=>builtIns.map(a=>({...a,members:[...a.members],wars:[],owner:"npc"}));
const obj=value=>value&&typeof value==="object"&&!Array.isArray(value)?value:{};
const int=(value,min,max,fallback=min)=>Number.isSafeInteger(value)?Math.max(min,Math.min(max,value)):fallback;
const timestamp=(value,fallback)=>int(value,0,Number.MAX_SAFE_INTEGER,fallback);
const list=value=>Array.isArray(value)?value:[];
const text=(value,length=70)=>typeof value==="string"?value.trim().slice(0,length):"";
const number=(value,fallback=0)=>Number.isFinite(value)?Math.max(0,value):fallback;
const recordKey=value=>typeof value==="string"&&/^[a-z0-9][a-z0-9-]{0,47}$/.test(value)?value:"";
const cityKey=value=>Number.isSafeInteger(value)&&value>=1?value:recordKey(value)||null;
const troopKeys=["warrior","swordsman","archer","cavalry","ballista"];
const reportTroops=["worker","warrior","scout","pikeman","swordsman","archer","cavalry","cataphract","transporter","ballista","batteringRam","catapult"];
const reportLosses=raw=>Object.fromEntries(reportTroops.flatMap(id=>int(raw?.[id],0,1_000_000_000)?[[id,int(raw[id],0,1_000_000_000)]]:[]));
const lootMaterials=["food","wood","stone","iron","gold"];
const lootNumber=new Intl.NumberFormat("en-US",{maximumFractionDigits:2});
const lootAmount=value=>Math.round(Math.min(1_000_000_000_000,number(value))*100)/100;
function raidLootFields(raw){
  const amounts=raw?.lootByResource, entries=lootMaterials.flatMap(key=>{
    const n=amounts?.[key];
    return Number.isFinite(n)&&n>=0?[[key,lootAmount(n)]]:[];
  });
  if(entries.length){
    const cents=entries.reduce((sum,[,amount])=>sum+Math.round(amount*100),0);
    return {loot:lootAmount(cents/100),lootByResource:Object.fromEntries(entries)};
  }
  return Number.isFinite(raw?.loot)&&raw.loot>=0?{loot:lootAmount(raw.loot)}:{};
}
function plunderDetail({loot,lootByResource}){
  if(!loot)return "";
  if(!lootByResource)return lootNumber.format(loot)+" supplies plundered";
  return "Plundered "+Object.entries(lootByResource).filter(([,amount])=>amount>0)
    .map(([key,amount])=>lootNumber.format(amount)+" "+key).join(", ");
}
const amounts=o=>Object.fromEntries(troopKeys.flatMap(key=>{
  const qty=int(o?.[key],0,30_000);
  return qty?[[key,qty]]:[];
}));
const total=bag=>Object.values(bag??{}).reduce((sum,n)=>sum+number(n),0);
const difficultyId=id=>Object.hasOwn(SOLO_DIFFICULTIES,id)?id:"normal";
const rules=ai=>SOLO_DIFFICULTIES[ai.difficulty];
export const breaksSoloTruce=kind=>["rival","ancient","territory","alliance"].includes(kind);
function isTruceBreakingReport(event){
  if(event?.type!=="playerAttack")return false;
  if(typeof event.attackTarget==="string")return breaksSoloTruce(event.attackTarget);
  // Older abandoned-city reports used the ordinary attack report type.
  return !/^Barbarian city at /i.test(event.detail??"")&&!/\bBarbarian city\b/i.test(event.message??"");
}
export const soloProtectionActive=ai=>ai?.protectionActive===true&&rules(ai)?.interval>0;
function clearProtectedMarches(ai){
  const cancelled=new Set(ai.incoming.map(order=>order.id));
  ai.incoming=[];
  ai.scouts=[];
  ai.plans=[];
  ai.pressure=[];
  if(cancelled.size)ai.events=ai.events.filter(event=>event.type!=="incoming"||!cancelled.has(event.orderId));
}
export function endSoloProtection(ai,reason,at=Date.now()){
  if(!soloProtectionActive(ai)||!["townHall","attack"].includes(reason)||!Number.isSafeInteger(at)||at<0)return false;
  const released=Math.max(ai.startedAt,at);
  ai.protectionActive=false;
  ai.protectionEndedAt=released;
  ai.protectionEndedBy=reason;
  ai.nextAttack=released;
  ai.nextPlan=released;
  return true;
}
const eventKinds=new Set(["incoming","raid","siege","playerAttack","scoutAttack","scoutDefense","lost","war","plan","task","joined","gameOver","alliance"]);
const reportFacts=raw=>list(raw).slice(0,96).flatMap(fact=>{
  const label=text(fact?.label,96),value=text(fact?.value,240);
  return label&&value?[{label,value}]:[];
}).slice(0,48);
const taskKinds=new Set(["prestige","troops","attacksWon","townHall"]);
const idOf=ai=>String(++ai.serial);
function random(ai){
  ai.seed=(Math.imul(ai.seed,1664525)+1013904223)>>>0;
  return ai.seed/4294967296;
}
function emit(ai,type,at,message,details={}){
  const event={id:idOf(ai),type,at,message,...details};
  ai.events.push(event);
  if(ai.events.length>72)ai.events.splice(0,ai.events.length-72);
  return event;
}
export function recordSoloScoutReport(ai,type,{at,cityId,message,facts,won,targetId,attackerName,...locations}={}){
  const source=cityKey(cityId),content=text(message,250);
  if(!ai||!["scoutAttack","scoutDefense"].includes(type)||!source||!content||!Number.isSafeInteger(at)||at<0)return null;
  const rival=recordKey(targetId),name=text(attackerName);
  return emit(ai,type,at,content,{cityId:source,facts:reportFacts(facts),...reportLocations(locations,{covert:type==="scoutDefense"}),
    ...(typeof won==="boolean"?{won}:{}),...(rival?{targetId:rival}:{}),...(name?{attackerName:name}:{})});
}
function allianceFor(ai,id){return ai.alliances.find(a=>a.id===id)??null;}
export function adjustSoloRivalHonor(ai,id,delta){
  const rival=rivalFor(ai??{rivals:[]},id);
  if(!rival||!Number.isSafeInteger(delta))return 0;
  const before=rival.honor??0;
  rival.honor=Math.min(1_000_000_000,Math.max(0,before+delta));
  return rival.honor-before;
}
function rivalFor(ai,id){return ai.rivals.find(r=>r.id===id)??null;}
const playersAlliance=ai=>allianceFor(ai,ai.playerAlliance);
const sameCity=(left,right)=>String(left)===String(right);
function syncMembership(ai){
  const seen=new Set();
  for(const a of ai.alliances){
    a.members=a.members.filter(id=>{if(seen.has(id)||!rivalIds.has(id))return false;seen.add(id);return true;}).slice(0,SOLO_ALLIANCE_CAP-Number(ai.playerAlliance===a.id));
  }
  for(const r of ai.rivals)r.allianceId=ai.alliances.find(a=>a.members.includes(r.id))?.id??null;
}
export function soloAllianceCapacity(alliance,stats={}){
  if(!alliance)return 0;
  return int(alliance.owner==="player"?stats.embassyLevel:alliance.embassyLevel,0,SOLO_ALLIANCE_CAP,alliance.owner==="player"?0:4);
}
export function soloJoinRequirement(ai,alliance,stats={}){
  if(ai.playerAlliance)return "Leave your current alliance first.";
  if(!alliance||alliance.owner!=="npc")return "Choose an NPC alliance.";
  if(stat(stats,"embassyLevel")<1)return "Build an Embassy at level 1 to join.";
  if(alliance.members.length>=soloAllianceCapacity(alliance,stats))return "That alliance is full.";
  if(stat(stats,"prestige")<alliance.prestige)return "Requires "+alliance.prestige+" Prestige.";
  if(stat(stats,"townHall")<2&&stat(stats,"troops")<8)return "Requires Town Hall level 2 or at least 8 troops.";
  return "";
}
export function soloRivalRelation(ai,rival){
  if(!ai||!rival)return "neutral";
  const own=playersAlliance(ai);
  if(ai.incoming.some(order=>order.attacker===rival.id))return "enemy";
  if(own&&rival.allianceId===own.id)return "ally";
  const alliance=allianceFor(ai,rival.allianceId);
  if(own&&(own.wars.includes(alliance?.id)||alliance?.wars.includes(own.id)))return "enemy";
  return ai.events.some(e=>["playerAttack","raid","siege","lost"].includes(e.type)&&e.attackerName===rival.name)?"enemy":"neutral";
}
function restoreAlliance(value){
  const id=recordKey(value?.id),name=text(value?.name,40);
  if(!id||!name)return null;
  return {id,name,members:[...new Set(list(value.members).filter(id=>rivalIds.has(id)))].slice(0,SOLO_ALLIANCE_CAP),
    owner:id==="player-alliance"?"player":"npc",embassyLevel:int(value.embassyLevel,2,SOLO_ALLIANCE_CAP,builtIns.find(a=>a.id===id)?.embassyLevel??4),prestige:int(value.prestige,0,1_000_000),wars:[...new Set(list(value.wars).filter(recordKey))].slice(0,11)};
}
function restoreOrder(value,peaceful){
  const cityId=cityKey(value?.cityId),attacker=rivalIds.has(value?.attacker)?value.attacker:null;
  if(peaceful||!cityId||!attacker||!value.arrivesAt||!value.id)return null;
  return {id:text(value.id,24),cityId,attacker,attackerName:roster.find(x=>x.id===attacker).name,
    kind:value.kind==="siege"?"siege":"raid",issuedAt:timestamp(value.issuedAt,0),arrivesAt:timestamp(value.arrivesAt,0),
    troops:amounts(value.troops),support:amounts(value.support),...reportLocations(value),...(value.reaction?{reaction:true}:{})};
}

function restoreScoutOrder(raw){
  const cityId=cityKey(raw?.cityId),attacker=rivalIds.has(raw?.attacker)?raw.attacker:null;
  const issuedAt=timestamp(raw?.issuedAt,-1),arrivesAt=timestamp(raw?.arrivesAt,-1),scout=int(raw?.troops?.scout,0,30);
  const id=text(raw?.id,24);
  if(!cityId||!attacker||!id||issuedAt<0||![SCOUT_TRAVEL,LEGACY_SCOUT_TRAVEL].includes(arrivesAt-issuedAt)||!scout)return null;
  return {id,kind:"scout",cityId,attacker,attackerName:roster.find(r=>r.id===attacker).name,issuedAt,arrivesAt,troops:{scout},...(raw.attackKind==="raid"||raw.attackKind==="siege"?{
      attackKind:raw.attackKind,...(raw.reaction===true?{reaction:true}:{})
    }:{})};
}
export function createSoloAi(difficulty,now=Date.now()){
  const id=difficultyId(difficulty);
  return restoreSoloAi({startedAt:now,pacingVersion:1},id,now);
}

export function restoreSoloAi(raw,difficulty,now=Date.now(),{hasLaunchedAttack=false,hasReachedTownHall=false}={}){
  const source=obj(raw),id=difficultyId(difficulty??source.difficulty),cfg=SOLO_DIFFICULTIES[id];
  const restored=Array.isArray(source.alliances)?source.alliances.map(restoreAlliance).filter(Boolean).slice(0,12):baseAlliances();
  const alliances=restored.length?[...new Map(restored.map(a=>[a.id,a])).values()]:baseAlliances();
  for(const a of alliances)a.wars=a.wars.filter(target=>target!==a.id&&alliances.some(other=>other.id===target));
  const start=timestamp(source.startedAt,now);
  const freshPacing=source.pacingVersion===1;
  // Unversioned and expired timed saves are still protected unless the campaign
  // actually met an unlock condition. An old false boolean alone is not proof.
  const savedEnd=["townHall","attack"].includes(source.protectionEndedBy)&&
    Number.isSafeInteger(source.protectionEndedAt)&&source.protectionEndedAt>=start;
  const attacked=hasLaunchedAttack||list(source.events).some(isTruceBreakingReport);
  const endReason=savedEnd?source.protectionEndedBy:attacked?"attack":hasReachedTownHall?"townHall":null;
  const endAt=savedEnd?source.protectionEndedAt:now;
  const protectionActive=cfg.interval>0&&!endReason;
  const attackClock=(value,fallback)=>Math.max(timestamp(value,fallback),endReason&&!savedEnd?endAt:0);
  const savedRivals=new Map(list(source.rivals).filter(r=>rivalIds.has(r?.id)).map(r=>[r.id,r]));
  const rivals=roster.map((entry,i)=>{
    const prior=savedRivals.get(entry.id);
    const tier=int(prior?.tier,1,40,1), power=int(prior?.power,0,240_000,freshPacing?0:24+(i%names.length)*4);
    return {...entry,allianceId:null,tier,power,prestige:int(prior?.prestige,0,1_000_000_000,(tier-1)*40+Math.floor(power/10)),
      honor:int(prior?.honor,0,1_000_000_000),treasury:restoreNpcTreasury(prior?.treasury),
      readyAt:timestamp(prior?.readyAt,start),scoutDamage:int(prior?.scoutDamage,0,5_000),scoutRecoverAt:timestamp(prior?.scoutRecoverAt,0),region:0};
  });
  const ownAlliance=alliances.some(a=>a.id===source.playerAlliance)?source.playerAlliance:null;
  const ai={difficulty:id,startedAt:start,updatedAt:timestamp(source.updatedAt,start),
    ...(freshPacing?{pacingVersion:1}:{}),protectionActive,
    ...(endReason&&cfg.interval?{protectionEndedBy:endReason,protectionEndedAt:endAt}:{}),
    nextTick:timestamp(source.nextTick,start+MINUTE),nextAttack:attackClock(source.nextAttack,start+cfg.grace*MINUTE),
    nextAlliance:timestamp(source.nextAlliance,start+7*MINUTE),nextPlan:attackClock(source.nextPlan,start+12*MINUTE),
    serial:int(source.serial,0,Number.MAX_SAFE_INTEGER-1),seed:int(source.seed,0,0xffffffff,(start^0x6e2b9c31)>>>0),
    rivals,alliances,playerAlliance:ownAlliance,
    incoming:list(source.incoming).map(o=>restoreOrder(o,id==="peaceful")).filter(Boolean).map(o=>id==="easy"?{...o,kind:"raid"}:o).slice(0,12),
    scouts:id==="peaceful"||protectionActive?[]:list(source.scouts).slice(0,8).map(restoreScoutOrder).filter(Boolean).slice(0,1),
    plans:list(source.plans).filter(p=>recordKey(p?.source)&&recordKey(p?.target)&&rivalIds.has(p?.rival)&&p?.arrivesAt&&p?.id).slice(0,20)
      .map(p=>({id:text(p.id,24),source:p.source,target:p.target,rival:p.rival,arrivesAt:timestamp(p.arrivesAt,0),power:int(p.power,1,240_000)})),
    pressure:list(source.pressure).filter(p=>cityKey(p?.cityId)).slice(0,100).map(p=>({cityId:cityKey(p.cityId),count:int(p.count,0,3),at:timestamp(p.at,0)})),
    tasks:list(source.tasks).filter(t=>taskKinds.has(t?.kind)&&t?.id).slice(-8)
      .map(t=>({id:text(t.id,24),name:text(t.name,85),kind:t.kind,target:int(t.target,1,100_000_000),reward:int(t.reward,0,10_000),claimed:t.claimed===true})),
    events:list(source.events).filter(e=>eventKinds.has(e?.type)).slice(-72).map(e=>({id:text(e.id,24),type:e.type,at:timestamp(e.at,start),
      message:text(e.message,250).replace(e.type==="incoming"?/(\b(?:marching to|will) )(?:raid|besiege)\b/g:/(?!)/g,"$1attack"),cityId:cityKey(e.cityId),attackerName:text(e.attackerName),kind:e.kind==="siege"?"siege":e.kind==="raid"?"raid":undefined,
      ...(e.orderId?{orderId:text(e.orderId,24)}:{}),
      ...(["rival","ancient","territory","abandoned"].includes(e.attackTarget)?{attackTarget:e.attackTarget}:{}),...(e.arrivesAt?{arrivesAt:timestamp(e.arrivesAt,0)}:{}),
      ...(Array.isArray(e.facts)?{facts:reportFacts(e.facts)}:{}),
      ...(["raid","siege","lost","playerAttack","scoutAttack","scoutDefense"].includes(e.type)?reportLocations(e,{covert:e.type==="scoutDefense"}):{}),
      ...(e.lost?{lost:reportLosses(e.lost)}:{}),...raidLootFields(e),
      ...(e.rounds?{rounds:int(e.rounds,0,1000)}:{}),...(e.detail?{detail:text(e.detail,480)}:{}),
      ...(e.allianceId?{allianceId:recordKey(e.allianceId)}:{}),...(e.targetId?{targetId:recordKey(e.targetId)}:{}),
      won:typeof e.won==="boolean"?e.won:undefined})),
    gameOver:source.gameOver===true};
  const world=restoreNpcWorld(source.npcWorld,rivals,ai.updatedAt);if(world)ai.npcWorld=world;
  // Cancel undersized marches from older saves, but keep genuine armies and completed reports.
  const feints=new Set(ai.incoming.filter(order=>total(order.troops)<MIN_ATTACK_TROOPS).map(order=>order.id));
  if(feints.size){
    ai.incoming=ai.incoming.filter(order=>!feints.has(order.id));
    ai.events=ai.events.filter(event=>event.type!=="incoming"||!feints.has(event.orderId));
  }
  if(protectionActive)clearProtectedMarches(ai);
  syncMembership(ai);
  return ai;
}

function marchTroops(r,kind,difficulty){
  const power=Math.floor(r.power*(difficulty==="hard"?.65:kind==="siege"?.50:.33));
  if(r.power===0)return {};
  const warriors=Math.max(2,Math.floor(power/14));
  return {warrior:warriors,...(r.tier>=3?{archer:Math.max(1,Math.floor(warriors*.45))}:{}),
    ...(r.tier>=6?{swordsman:Math.floor(warriors*.35)}:{}),...(r.tier>=10?{cavalry:Math.floor(warriors*.20)}:{}),
    ...(kind==="siege"&&r.tier>=8?{ballista:Math.max(1,Math.floor(warriors*.12))}:{})};
}
function defender(ai,at){
  const a=playersAlliance(ai);
  return a?.members.map(id=>rivalFor(ai,id)).filter(r=>isActiveRival(ai,r)&&r.readyAt<=at&&r.power>=30).sort((x,y)=>y.power-x.power)[0];
}
function reinforcement(ai,order,at){
  const ally=defender(ai,at);
  if(!ally)return null;
  const troops=marchTroops(ally,"raid","normal");
  for(const [id,count] of Object.entries(troops))order.support[id]=(order.support[id]??0)+count;
  ally.readyAt=at+16*MINUTE;
  emit(ai,"plan",at,ally.name+" sent reinforcements to defend against "+order.attackerName+".",{cityId:order.cityId});
  return ally;
}
function scoutWounds(rival,at){
  const due=rival.scoutRecoverAt??0;
  const periods=due>0&&at>=due?Math.floor((at-due)/SCOUT_RECOVERY)+1:0;
  const debt=Math.max(0,(rival.scoutDamage??0)-periods);
  return {debt,next:debt?due+periods*SCOUT_RECOVERY:0};
}
function rivalScoutCount(ai,rival,at){
  const potential=rival.tier>=2?Math.min(5_000,2+Math.floor(rival.power/75)+Math.ceil(rival.tier/2)):0;
  const away=(ai.scouts??[]).reduce((sum,order)=>order.attacker===rival.id?sum+order.troops.scout:sum,0);
  return Math.max(0,potential-scoutWounds(rival,at).debt-away);
}
export function loseRivalScouts(ai,id,count,at=Date.now()){
  const rival=ai&&rivalFor(ai,id);
  if(!rival||!Number.isSafeInteger(count)||count<1||!Number.isSafeInteger(at)||at<0)return 0;
  const damage=Math.min(count,rivalScoutCount(ai,rival,at));
  if(!damage)return 0;
  const wounds=scoutWounds(rival,at);
  rival.scoutDamage=wounds.debt+damage;
  rival.scoutRecoverAt=wounds.next||at+SCOUT_RECOVERY;
  return damage;
}
const isActiveRival=(ai,r)=>r&&(!ai.npcWorld||npcCityCount(ai,r.id)>0);
function canScout(ai,rival,kind,at){
  const own=playersAlliance(ai);
  return isActiveRival(ai,rival)&&rival.readyAt<=at&&(!own||rival.allianceId!==own.id)&&
    rivalScoutCount(ai,rival,at)>=3&&total(marchTroops(rival,kind,ai.difficulty))>=MIN_ATTACK_TROOPS;
}
function dispatchRivalScout(ai,rival,cityId,kind,at,reaction=false){
  if(!rules(ai).interval||soloProtectionActive(ai)||ai.scouts.length||ai.incoming.some(o=>sameCity(o.cityId,cityId))||
     !canScout(ai,rival,kind,at))return null;
  const scouts=rivalScoutCount(ai,rival,at);
  const order={id:idOf(ai),kind:"scout",attackKind:kind,cityId,attacker:rival.id,attackerName:rival.name,
    issuedAt:at,arrivesAt:at+SCOUT_TRAVEL,troops:{scout:Math.min(30,scouts)},...(reaction?{reaction:true}:{})};
  ai.scouts.push(order);
  rival.readyAt=order.arrivesAt;
  return order;
}
function scheduleAttack(ai,cities,at){
  const cfg=rules(ai);
  if(!cfg.interval||ai.gameOver||!cities.length||ai.scouts.length||ai.incoming.length>=12||soloProtectionActive(ai))return;
  const kind=random(ai)<cfg.siege?"siege":"raid";
  const own=playersAlliance(ai);
  const candidates=ai.rivals.filter(r=>canScout(ai,r,kind,at));
  if(!candidates.length)return;
  const hostile=own?candidates.filter(r=>own.wars.includes(r.allianceId)):[];
  const available=hostile.length?hostile:candidates;
  const rival=available[Math.floor(random(ai)*available.length)];
  const open=cities.filter(c=>!ai.incoming.some(o=>sameCity(o.cityId,c.id)));
  if(!open.length)return;
  open.sort((a,b)=>(ai.pressure.find(p=>sameCity(p.cityId,b.id))?.count??0)-(ai.pressure.find(p=>sameCity(p.cityId,a.id))?.count??0));
  const city=ai.difficulty==="hard"&&ai.pressure.some(p=>p.count>0&&sameCity(p.cityId,open[0].id))?
    open[0]:open[Math.floor(random(ai)*open.length)];
  dispatchRivalScout(ai,rival,city.id,kind,at);
}
// Decisions use what the scouts could see, not the live defending army.
function favorableBattle(troops,intel,visibleWall,difficulty){
  if(!intel||!Array.isArray(intel.troops))return false;
  const wall=int(visibleWall,0,10), buffer={easy:1.30,normal:1.18,hard:1.08}[difficulty]??1.18;
  const defenders=Object.fromEntries(intel.troops.map(unit=>[unit.id,Math.ceil((unit.count??unit.max)*buffer)]));
  const forts=Object.fromEntries((intel.fortifications??[]).map(unit=>[unit.id,unit.count??classicScoutBandUpper(unit.band)]));
  if(wall&&intel.level<5)forts.archerTower=Math.min(Math.floor(wall*wall*40/FORTS.archerTower.space),200);
  const wallHp=int(intel.wallHp,0,300_000,Math.ceil(wall*wall*1450));
  const defenderTech=intel.research??(wall?Object.fromEntries(["militaryTradition","ironWorking","archery","medicine"]
    .map(key=>[key,Math.min(5,Math.ceil(wall/2))])):{});
  const forecast=resolveDungeonBattle({attackers:troops,defenders,wallHp,forts,defenderTech,classic:true,defenseWallLevel:wall});
  const reserve={easy:.70,normal:.55,hard:.42}[difficulty]??.55;
  return forecast.won&&total(forecast.attackers)>=Math.ceil(total(troops)*reserve);
}
function followScoutReport(ai,order,city,outcome,at,territory){
  if(!order.attackKind||outcome?.enemyWiped||!outcome?.intel||
    ai.incoming.length>=12||ai.incoming.some(active=>sameCity(active.cityId,city.id)))return;
  const rival=rivalFor(ai,order.attacker), own=playersAlliance(ai);
  if(!isActiveRival(ai,rival)||rival.readyAt>at||own&&rival.allianceId===own.id)return;
  const kind=ai.difficulty==="easy"?"raid":order.attackKind;
  const troops=marchTroops(rival,kind,ai.difficulty);
  if(total(troops)<MIN_ATTACK_TROOPS||!favorableBattle(troops,outcome.intel,outcome.wallLevel,ai.difficulty))return;
  const defenderLocation=reportLocation(territory?.playerSite(city,at));
  const sites=defenderLocation?.region?npcCities(ai,defenderLocation.region).filter(site=>site.ownerId===rival.id):[];
  // These legacy rival orders identify an owner, not a specific origin. Only
  // snapshot a location when that owner has exactly one known city on this map.
  const attackerLocation=sites.length===1?reportLocation(sites[0]):null;
  queueIncoming(ai,rival,city.id,city.name,kind,at,order.reaction,{attackerLocation,defenderLocation});
}
function queueIncoming(ai,rival,cityId,cityName,kind,at,reaction=false,locations){
  const troops=marchTroops(rival,kind,ai.difficulty);
  if(soloProtectionActive(ai)||total(troops)<MIN_ATTACK_TROOPS)return null;
  const warning=(ai.difficulty==="hard"?3:ai.difficulty==="easy"?8:6)*MINUTE/10;
  const order={id:idOf(ai),attacker:rival.id,attackerName:rival.name,cityId,kind,
    issuedAt:at,arrivesAt:at+warning,troops,support:{},...reportLocations(locations),...(reaction?{reaction:true}:{})};
  rival.readyAt=order.arrivesAt+8*MINUTE;
  ai.incoming.push(order);
  const retaliation=reaction?" in retaliation for an attack on an ally":"";
  emit(ai,"incoming",at,rival.name+" is marching to attack "+(cityName??"your city")+retaliation+".",
    {orderId:order.id,cityId,attackerName:rival.name,kind,arrivesAt:order.arrivesAt});
  const own=playersAlliance(ai);
  if(own&&(own.wars.includes(rival.allianceId)||random(ai)<(own.owner==="player"?.36:.42)))reinforcement(ai,order,at);
  return order;
}

export function soloRivalDefense(ai,rivalId,{at=Date.now(),reinforce=false}={}){
  const rival=rivalFor(ai??{rivals:[]},rivalId);
  if(!rival)return null;
  const tier=rival.tier;
  const result={troops:marchTroops(rival,"siege","normal"),wallHp:Math.max(0,Math.min(10,tier-2))*650,
    tech:{militaryTradition:Math.min(10,Math.floor(tier/3)),ironWorking:Math.min(10,Math.floor(tier/4)),
      archery:Math.min(10,Math.floor(tier/4)),medicine:Math.min(10,Math.floor(tier/6))}};
  const scout=rivalScoutCount(ai,rival,at);if(scout)result.troops.scout=scout;
  if(reinforce&&rival.allianceId){
    const alliance=allianceFor(ai,rival.allianceId);
    if(alliance?.members.includes(rivalId)){
      const ally=alliance.members.map(id=>rivalFor(ai,id)).filter(r=>isActiveRival(ai,r)&&r.id!==rivalId&&r.allianceId===alliance.id&&r.readyAt<=at&&r.power>=30).sort((a,b)=>b.power-a.power)[0];
      if(ally&&random(ai)<(ai.difficulty==="hard"?.65:.46)){
        ally.readyAt=at+16*MINUTE;
        result.support=marchTroops(ally,"raid","normal");
        result.supportName=ally.name;
      }
    }
  }
  return result;
}
export function soloRivalAttack(ai,rivalId,{cityId,cityName,now=Date.now(),won=false,defendersRemaining,attackersRemaining}={}){
  const attacked=rivalFor(ai??{rivals:[]},rivalId);
  if(!attacked||!cityKey(cityId)||ai.gameOver)return {ok:false,message:"That rival city is unavailable.",retaliation:null};
  endSoloProtection(ai,"attack",now);
  const strength=total(soloRivalDefense(ai,rivalId,{at:now}).troops);
  const remaining=defendersRemaining==null?null:total(defendersRemaining);
  const attrition=remaining==null?(won ? .22 : .05):Math.min(.70,Math.max(0,(strength-remaining)/Math.max(1,strength))*.64);
  attacked.power=Math.max(0,Math.floor(attacked.power*(1-attrition)));
  const alliance=allianceFor(ai,attacked.allianceId), own=playersAlliance(ai);
  let message=won?"Won the attack on "+attacked.name+".":attacked.name+" repelled the attack.";
  const detail=attackersRemaining==null?"":total(attackersRemaining)+" troops returning.";
  emit(ai,"playerAttack",now,message,{cityId,attackerName:attacked.name,attackTarget:"rival",won:!!won,detail});
  if(!alliance)return {ok:true,message,retaliation:null};
  if(own?.id===alliance.id){
    if(own.owner==="npc"){ai.playerAlliance=null;ai.tasks=[];message+=" "+own.name+" expelled you for attacking a member.";}
    else {own.members=own.members.filter(id=>id!==rivalId);message+=" "+attacked.name+" left your alliance.";}
    syncMembership(ai);
    emit(ai,"alliance",now,message,{cityId,allianceId:alliance.id});
    if(own.owner==="player")return {ok:true,message,retaliation:null};
  }else if(own&&!own.wars.includes(alliance.id)&&won&&random(ai)<.50){
    declareWar(ai,alliance,own,now);
  }
  if(!rules(ai).interval||ai.incoming.length>=12||ai.scouts.length||ai.incoming.some(order=>sameCity(order.cityId,cityId)))
    return {ok:true,message,retaliation:null};
  const kind=ai.difficulty==="hard"?"siege":random(ai)<rules(ai).siege?"siege":"raid";
  const available=alliance.members.map(id=>rivalFor(ai,id)).filter(r=>r?.id!==rivalId&&canScout(ai,r,kind,now));
  if(!available.length||random(ai)>({easy:.48,normal:.75,hard:.94}[ai.difficulty]??0))return {ok:true,message,retaliation:null};
  const candidate=available.sort((a,b)=>b.power-a.power)[0];
  const retaliation=dispatchRivalScout(ai,candidate,cityId,kind,now,true);
  return {ok:true,message,retaliation};}
function declareWar(ai,source,target,at){
  if(source.wars.includes(target.id))return false;
  source.wars.push(target.id);
  if(!target.wars.includes(source.id))target.wars.push(source.id);
  emit(ai,"war",at,source.name+" declared war on "+target.name+".",{allianceId:source.id,targetId:target.id});
  return true;
}
function scheduleWarPlan(ai,source,target,at){
  const rival=source.members.map(id=>rivalFor(ai,id)).filter(r=>isActiveRival(ai,r)&&r.readyAt<=at&&r.power>=32).sort((a,b)=>b.power-a.power)[0];
  if(!rival||ai.plans.length>=20)return null;
  const plan={id:idOf(ai),source:source.id,target:target.id,rival:rival.id,arrivesAt:at+4*MINUTE/10,power:rival.power};
  rival.readyAt=at+13*MINUTE;
  ai.plans.push(plan);
  emit(ai,"plan",at,rival.name+" is marching against "+target.name+".",{allianceId:source.id,targetId:target.id});
  return plan;
}
function finishWarPlan(ai,plan,at,territory){
  const source=allianceFor(ai,plan.source),target=allianceFor(ai,plan.target),rival=rivalFor(ai,plan.rival);
  if(!source||!target||!isActiveRival(ai,rival)||rival.allianceId!==source.id)return;
  const victim=target.members.map(id=>rivalFor(ai,id)).filter(r=>isActiveRival(ai,r)).sort((a,b)=>a.power-b.power)[0];
  if(!victim)return;
  const won=(plan.power*(.82+random(ai)*.42))>=victim.power;
  if(won){victim.power=Math.max(0,victim.power-Math.floor(plan.power*.20));rival.power=Math.max(0,rival.power-Math.floor(plan.power*.06));}
  else rival.power=Math.max(0,rival.power-Math.floor(plan.power*.25));
  if(won&&territory){
    const blocked=territory.blocked();
    const city=npcCities(ai).filter(c=>c.owner===victim.id&&!blocked.some(p=>p.region===c.region&&p.x===c.x&&p.y===c.y)).sort((a,b)=>a.loyalty-b.loyalty||a.level-b.level)[0];
    if(city){
      const outcome=npcSiegeVictory(ai,rival.id,city,at);
      if(outcome.captured)emit(ai,"plan",at,rival.name+" conquered "+city.name+" at "+city.x+", "+city.y+".",{allianceId:source.id,targetId:target.id,won:true});
    }
  }
  const owner=playersAlliance(ai);
  if(owner?.id===plan.source||owner?.id===plan.target)
    emit(ai,"plan",at,rival.name+(won?" defeated ":" was repelled by ")+victim.name+" in an alliance battle.",{allianceId:source.id,targetId:target.id,won});
}
function offerTask(ai,stats,at){
  if(ai.tasks.some(task=>!task.claimed))return;
  const sets=[["prestige","Earn more Prestige",35],["troops","Muster a larger army",6],["attacksWon","Win an outgoing battle",1],["townHall","Upgrade the Town Hall",1]];
  const eligible=sets.filter(([kind])=>kind!=="townHall"||stat(stats,kind)<10);
  const [kind,name,addition]=eligible[Math.floor(random(ai)*eligible.length)];
  const target=Math.floor(stat(stats,kind))+addition;
  ai.tasks.push({id:idOf(ai),name,kind,target,reward:kind==="attacksWon"?60:35,claimed:false});
  if(ai.tasks.length>8)ai.tasks.shift();
  emit(ai,"task",at,(playersAlliance(ai)?.name??"Your alliance")+" offered a task: "+name+".");
}
function tickAlliance(ai,stats,at,allowWars=!soloProtectionActive(ai)){
  const player=playersAlliance(ai);
  const free=ai.rivals.filter(r=>isActiveRival(ai,r)&&!r.allianceId&&r.readyAt<=at);
  if(ai.alliances.length<7&&free.length>=4&&random(ai)<.30){
    const id="coalition-"+idOf(ai);
    const group=free.slice(0,3);
    const a={id,name:group[0].name+" Compact",members:group.map(r=>r.id),owner:"npc",embassyLevel:Math.min(SOLO_ALLIANCE_CAP,Math.max(4,group[0].tier)),prestige:140+group[0].tier*25,wars:[]};
    ai.alliances.push(a);
    syncMembership(ai);
    emit(ai,"alliance",at,a.name+" formed.");
  }
  if(player?.owner==="player"&&free.length&&player.members.length+1<soloAllianceCapacity(player,stats)&&stat(stats,"prestige")>=70+player.members.length*30&&random(ai)<.44){
    const recruit=free[Math.floor(random(ai)*free.length)];
    if(!recruit.allianceId){
      player.members.push(recruit.id);
      syncMembership(ai);
      emit(ai,"joined",at,recruit.name+" joined "+player.name+".",{allianceId:player.id});
    }
  }
  if(player?.owner==="npc")offerTask(ai,stats,at);
  // NPC diplomacy does not obey the player-vs-NPC attack difficulty.
  const actors=ai.alliances.filter(a=>a.owner==="npc");
  if(allowWars&&actors.length>1&&random(ai)<.44){
    const source=actors[Math.floor(random(ai)*actors.length)];
    const targets=actors.filter(a=>a!==source&&!source.wars.includes(a.id));
    if(targets.length)declareWar(ai,source,targets[Math.floor(random(ai)*targets.length)],at);
  }
}
function playerCities(cities){return list(cities).filter(city=>city&&cityKey(city.id));}
function stat(stats,key){
  const current=stats?.[key];
  return typeof current==="object"?total(current):number(current);
}

export function advanceSoloAi(ai,now,{cities=[],stats={},resolveRaid=()=>({won:false}),resolveScout=()=>null,loseCity=()=>{},territory=null}={}){
  if(!ai||ai.gameOver||!Number.isSafeInteger(now)||now<=ai.updatedAt)return [];
  const before=ai.serial, cfg=rules(ai), owned=playerCities(cities);
  const world=territory?startNpcWorld(ai):null;
  if(soloProtectionActive(ai))clearProtectedMarches(ai);
  if(stat(stats,"townHall")>=5||owned.some(city=>city.state?.buildings?.townHall>=5))endSoloProtection(ai,"townHall",now);
  const protectedCampaign=soloProtectionActive(ai);
  // Replay the whole absence in bounded batches rather than dropping older time.
  const floor=ai.updatedAt;
  let processed=floor, exhausted=true;
  ai.nextTick=Math.max(ai.nextTick,floor);
  ai.nextAttack=Math.max(ai.nextAttack,floor);
  ai.nextAlliance=Math.max(ai.nextAlliance,floor);
  ai.nextPlan=Math.max(ai.nextPlan,floor);
  for(let steps=0;steps<420&&!ai.gameOver;steps++){
    const nextIncoming=ai.incoming.reduce((n,order)=>Math.min(n,order.arrivesAt),Infinity);
    const nextScout=ai.scouts.reduce((n,order)=>Math.min(n,order.arrivesAt),Infinity);
    const nextOutgoing=ai.plans.reduce((n,order)=>Math.min(n,order.arrivesAt),Infinity);
    const next=Math.min(world?.nextAt??Infinity,ai.nextTick,ai.nextAlliance,protectedCampaign&&!territory?Infinity:ai.nextPlan,!protectedCampaign&&cfg.interval?ai.nextAttack:Infinity,nextIncoming,nextOutgoing,nextScout);
    if(next>now){exhausted=false;break;}
    const at=Math.max(floor,next);processed=at;
    const allowNpcWars=!protectedCampaign&&(!territory||ai.difficulty!=="normal"||(territory.wallTime?.(at)??at)>=ai.startedAt+72*60*MINUTE);
    if(world&&world.nextAt<=at)nextNpcWorldStep(ai,at,territory,(message)=>emit(ai,"plan",at,message));
    const due=ai.incoming.filter(order=>order.arrivesAt<=at);
    ai.incoming=ai.incoming.filter(order=>order.arrivesAt>at);
    for(const order of due){
      const ci=owned.findIndex(c=>sameCity(c.id,order.cityId));
      if(ci<0||protectedCampaign||!cfg.interval||!isActiveRival(ai,rivalFor(ai,order.attacker)))continue;
      const city=owned[ci];
      const result=resolveRaid(order,city)??{};
      const won=result.won===true, lost=reportLosses(result.lost), lootFields=raidLootFields(result), rounds=int(result.rounds,0,1000);
      const detail=[rounds?rounds+" battle rounds":"",total(lost)?total(lost)+" troop casualties":"",plunderDetail(lootFields),text(result.detail,180)].filter(Boolean).join(" · ");
      const facts=reportFacts(result.facts);
      const locations=reportLocations({...order,defenderLocation:order.defenderLocation??territory?.playerSite(city,at)});
      emit(ai,order.kind,at,order.attackerName+(won?" breached ":" was repelled at ")+(city.name??"your city")+".",
        {cityId:city.id,attackerName:order.attackerName,orderId:order.id,kind:order.kind,won,
          lost,loot:0,...lootFields,rounds,detail,...locations,...(facts.length?{facts}:{})});
      if(!cfg.losses||order.kind!=="siege")continue;
      let p=ai.pressure.find(p=>sameCity(p.cityId,city.id));
      if(!p){p={cityId:city.id,count:0,at};ai.pressure.push(p);}
      if(won){p.count++;p.at=at;}
      else {p.count=Math.max(0,p.count-1);p.at=at;}
      const transferSite=territory?.playerSite(city,at);
      if(p.count>=cfg.losses&&(!territory||(transferSite&&npcSlotOpen(ai,order.attacker)))&&loseCity(city.id,order)!==false){
        if(territory)transferNpcCity(ai,order.attacker,transferSite,at);
        owned.splice(ci,1);ai.pressure=ai.pressure.filter(p=>!sameCity(p.cityId,city.id));
        ai.incoming=ai.incoming.filter(p=>!sameCity(p.cityId,city.id));
        ai.scouts=ai.scouts.filter(p=>!sameCity(p.cityId,city.id));
        emit(ai,"lost",at,order.attackerName+" conquered "+(city.name??"your city")+".",{cityId:city.id,attackerName:order.attackerName,...locations});
        if(owned.length===0){ai.gameOver=true;ai.incoming=[];ai.scouts=[];emit(ai,"gameOver",at,"You lost your last city. Game over.");break;}
      }
    }
    if(ai.gameOver)break;
    const scouting=ai.scouts.filter(order=>order.arrivesAt<=at);
    ai.scouts=ai.scouts.filter(order=>order.arrivesAt>at);
    for(const order of scouting){
      const city=owned.find(c=>sameCity(c.id,order.cityId));
      if(!city||protectedCampaign||!cfg.interval)continue;
      const outcome=resolveScout(order,city);
      const losses=int(outcome?.enemyLosses,0,order.troops.scout);
      loseRivalScouts(ai,order.attacker,outcome?.enemyWiped===true?order.troops.scout:losses,order.arrivesAt);
      if(outcome)recordSoloScoutReport(ai,"scoutDefense",{
        at:order.arrivesAt,cityId:city.id,attackerName:order.attackerName,won:outcome.enemyWiped===true,
        targetId:order.attacker,message:outcome.enemyWiped===true?"Stopped a spy mission from "+order.attackerName+".":
          order.attackerName+" sent scouts to "+(city.name??"your city")+".",facts:outcome.facts,defenderLocation:territory?.playerSite(city,at),
      });
      followScoutReport(ai,order,city,outcome,at,territory);
    }
    const plans=ai.plans.filter(plan=>plan.arrivesAt<=at);
    ai.plans=ai.plans.filter(plan=>plan.arrivesAt>at);
    for(const plan of plans)if(allowNpcWars)finishWarPlan(ai,plan,at,territory);
    if(ai.nextTick<=at){
      const production=npcCityProduction(ai);
      for(const r of ai.rivals){
        const capacity=production.get(r.id)??0;
        const minutes=Math.floor((at-ai.startedAt)/MINUTE);
        const legacyGrowth=ai.pacingVersion===1?null:Math.floor(cfg.growth*(1+(r.tier-1)*.08));
        const growth=advanceNpcEconomy(r,{difficulty:ai.difficulty,minute:minutes,capacity,legacyGrowth});
        const previous=r.power;
        r.power=Math.min(240_000,r.power+growth);
        r.prestige=Math.min(1_000_000_000,(r.prestige??0)+r.power-previous);
        const threshold=npcBuildRequirement(ai.pacingVersion===1?175*r.tier*r.tier:r.tier*88);
        if(growth>0&&r.tier<40&&r.power>=threshold){r.tier++;r.prestige=Math.min(1_000_000_000,r.prestige+r.tier*40);}
      }
      ai.nextTick=at+MINUTE;
    }
    if(ai.nextAlliance<=at){
      tickAlliance(ai,stats,at,allowNpcWars);
      ai.nextAlliance=at+8*MINUTE;
    }
    if((!protectedCampaign||territory)&&ai.nextPlan<=at){
      const actors=ai.alliances.filter(a=>a.owner==="npc"&&a.wars.length);
      if(allowNpcWars&&actors.length){
        const player=playersAlliance(ai);
        const source=player?.owner==="npc"&&player.wars.length?player:actors[Math.floor(random(ai)*actors.length)];
        const target=allianceFor(ai,source.wars[Math.floor(random(ai)*source.wars.length)]);
        if(target)scheduleWarPlan(ai,source,target,at);
      }
      ai.nextPlan=at+12*MINUTE;
    }
    if(!protectedCampaign&&cfg.interval&&ai.nextAttack<=at){
      scheduleAttack(ai,owned,at);
      ai.nextAttack=at+Math.max(3,cfg.interval+Math.floor(random(ai)*7)-3)*MINUTE;
    }
  }
  ai.updatedAt=exhausted&&!ai.gameOver?processed:now;
  return ai.events.filter(e=>Number(e.id)>before);
}

export function soloAllianceAction(ai,action,options={},context={}){
  if(!ai||ai.gameOver)return {ok:false,message:"This Solo game is over."};
  const {stats={},now=Date.now()}=context, own=playersAlliance(ai);
  const no=message=>({ok:false,message}), success=(message,extra={})=>({ok:true,message,...extra});
  if(action==="found"){
    const name=text(options.name,32);
    if(own)return no("Leave your current alliance first.");
    if(stat(stats,"embassyLevel")<2)return no("Upgrade your Embassy to level 2 to found an alliance.");
    if(!name||name.length<3)return no("Enter an alliance name of at least 3 characters.");
    if(ai.alliances.some(a=>a.name.toLowerCase()===name.toLowerCase()))return no("Choose a different alliance name.");
    const a={id:"player-alliance",name,members:[],owner:"player",prestige:0,wars:[]};
    ai.alliances.push(a);ai.playerAlliance=a.id;ai.tasks=[];
    emit(ai,"alliance",now,name+" was founded.");
    return success("You founded "+name+". NPC leaders can apply as you gain Prestige.");
  }
  if(action==="join"){
    const a=allianceFor(ai,options.id), blocker=soloJoinRequirement(ai,a,stats);
    if(blocker)return no(blocker);
    ai.playerAlliance=a.id;ai.tasks=[];
    emit(ai,"joined",now,"You joined "+a.name+".",{allianceId:a.id});
    offerTask(ai,stats,now);
    return success("You joined "+a.name+".");
  }
  if(!own)return no("Join or found an alliance first.");
  if(action==="leave"){
    if(own.owner==="player"){
      ai.alliances=ai.alliances.filter(a=>a.id!==own.id);
      for(const a of ai.alliances)a.wars=a.wars.filter(id=>id!==own.id);
      ai.plans=ai.plans.filter(p=>p.source!==own.id&&p.target!==own.id);
    }
    ai.playerAlliance=null;ai.tasks=[];syncMembership(ai);
    return success("You left "+own.name+".");
  }
  if(action==="claim"){
    const task=ai.tasks.find(task=>task.id===options.id);
    if(!task||task.claimed||stat(stats,task.kind)<task.target)return no("That alliance task is not ready.");
    task.claimed=true;
    emit(ai,"task",now,"Alliance task completed: "+task.name+".");
    return success("Alliance task complete. +"+task.reward+" Prestige.",{reward:task.reward});
  }
  if(own.owner!=="player")return no("The NPC alliance leader issues orders.");
  if(action==="defend"||action==="support"){
    const order=ai.incoming.find(o=>(options.id&&o.id===options.id)||(!options.id&&sameCity(o.cityId,options.cityId)));
    if(!order||order.arrivesAt<=now)return no("There is no incoming march to defend against.");
    if(total(order.support))return no("Allied reinforcements are already assigned.");
    const ally=reinforcement(ai,order,now);
    return ally?success(ally.name+" is reinforcing the city."):no("No allied army is available yet.");
  }
  if(action==="war"||action==="attack"){
    const target=allianceFor(ai,options.target??options.id);
    if(!target||target.id===own.id)return no("Choose a rival alliance.");
    if(action==="war")return declareWar(ai,own,target,now)?success("War declared on "+target.name+"."):no("You are already at war with "+target.name+".");
    if(!own.wars.includes(target.id))return no("Declare war before planning an attack.");
    const plan=scheduleWarPlan(ai,own,target,now);
    if(!plan)return no("No allied army is ready to march.");
    endSoloProtection(ai,"attack",now);
    return success("Allied attack dispatched.");
  }
  return no("Unknown alliance action.");
}
