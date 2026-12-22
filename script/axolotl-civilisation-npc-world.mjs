import {NPC_FOUNDING_COST,npcOutpostUpgradeCost,npcCanPay,spendNpcMaterials} from "./axolotl-civilisation-npc-economy.mjs?v=solo-speed-10x-1";
import {npcBuildDuration,npcConstructionRate} from "./axolotl-civilisation-npc-pacing.mjs?v=solo-speed-10x-1";
import {BARBARIAN_TILES,battleTile,resourceTile,worldCoordinate,worldDistance} from "./axolotl-civilisation-world-map.mjs?v=production-cap-1";
import {ancientTile} from "./axolotl-civilisation-ancient.mjs";

const MINUTE=60_000, CAP=12, LOYALTY_HIT=20, REGEN=6*MINUTE;
const pulses={peaceful:4.5,easy:4,normal:3,hard:1.5};
const key=({region=1,x,y})=>region+"-"+x+"-"+y;
const clamp=(n,a,b,d)=>Number.isSafeInteger(n)?Math.max(a,Math.min(n,b)):d;
const safePoint=p=>worldCoordinate(p?.x)&&worldCoordinate(p?.y)&&Number.isSafeInteger(p?.region)&&p.region>0;
const rank=r=>Math.min(10,r?.tier??1);
const buildInterval=id=>npcBuildDuration(6*60*MINUTE*10000/npcConstructionRate(id));
const idOf=p=>"npc-city-"+key(p);
const same=(p,q)=>key(p)===key(q);
const dummy={worldX:-1,worldY:-1};
const plain=p=>resourceTile(p.x,p.y,dummy)?.type==="plains";
const time=(n,d)=>clamp(n,0,Number.MAX_SAFE_INTEGER,d);
const fasterDeadline=(value,at)=>value>at?at+Math.ceil((value-at)/10):value;

export function restoreNpcWorld(raw,rivals,at){
  if(!raw||raw.version!==1)return null;
  const ids=new Set(rivals.map(r=>r.id)), sites={};
  const legacy=raw.speedVersion!==1, scale=value=>legacy?fasterDeadline(value,at):value;
  for(const item of Object.values(raw.sites??{}).slice(0,1100)){
    if(!safePoint(item)||(!ids.has(item.owner)&&item.owner!==null))continue;
    const {region,x,y,owner}=item, point={region,x,y};
    if(item.owner===null&&!rivals.some(r=>region===1&&same({x:r.x,y:r.y},point))&&!item.loyaltyAt)continue;
    const rawLevel=clamp(item.plainLevel,1,10,0);
    sites[key(point)]={...point,owner,level:clamp(item.level,1,40,1),plainLevel:rawLevel&&plain(point)?rawLevel:0,
      name:typeof item.name==="string"?item.name.slice(0,72):"",nextBuildAt:scale(time(item.nextBuildAt,at+(legacy?240:24)*MINUTE)),loyalty:clamp(item.loyalty,0,100,100),loyaltyAt:Math.min(at,time(item.loyaltyAt,at)),
      ...(item.barbarian===true?{barbarian:true}:{}),...(item.origin==="plains"?{origin:"plains"}:{})};
  }
  return {version:1,speedVersion:1,sites,revision:time(raw.revision,0),nextAt:scale(time(raw.nextAt,at+(legacy?30:3)*MINUTE)),cursor:clamp(raw.cursor,0,71,0)};
}

export function startNpcWorld(ai){
  return ai.npcWorld??={version:1,speedVersion:1,sites:{},revision:0,nextAt:ai.updatedAt+pulses[ai.difficulty]*MINUTE,cursor:0};
}
function byId(ai,id){return ai.rivals.find(r=>r.id===id);}
function capitals(ai){
  return ai.rivals.map(r=>({id:r.id,region:1,x:r.x,y:r.y,owner:r.id,name:r.name,level:rank(r),loyalty:100,loyaltyAt:0}));
}
function asCity(ai,site){
  const r=byId(ai,site.owner);
  if(!r)return null;
  const original=site.region===1&&site.x===r.x&&site.y===r.y;
  return {...site,id:original?r.id:idOf(site),ownerId:r.id,tier:original?r.tier:site.level,
    level:original?Math.max(site.level,rank(r)):site.level,name:site.name||r.name,prestige:r.prestige,honor:r.honor,kind:"rival-city"};
}
export function npcCities(ai,region=1){
  if(!ai)return [];
  const saved=ai.npcWorld?.sites??{}, results=[];
  for(const cap of capitals(ai)){
    if(cap.region!==region||saved[key(cap)])continue;
    results.push(asCity(ai,cap));
  }
  for(const site of Object.values(saved)){
    if(site.region!==region||!site.owner)continue;
    const city=asCity(ai,site);if(city)results.push(city);
  }
  return results;
}
export function npcCityAt(ai,point){
  if(!ai||!safePoint(point))return null;
  const record=ai.npcWorld?.sites[key(point)];
  if(record)return asCity(ai,record);
  const r=point.region===1?ai.rivals.find(r=>r.x===point.x&&r.y===point.y):null;
  return r?asCity(ai,{...point,owner:r.id,level:rank(r),loyalty:100,loyaltyAt:0,name:r.name}):null;
}
export function npcCityProduction(ai){
  const sites=ai.npcWorld?.sites??{}, output=new Map();
  // An overridden spawn tile no longer produces for its original owner.
  for(const rival of ai.rivals)if(!sites[key({x:rival.x,y:rival.y})])output.set(rival.id,100);
  for(const site of Object.values(sites)){
    if(!site.owner||site.level<1)continue;
    output.set(site.owner,(output.get(site.owner)??0)+60+4*Math.min(10,site.level));
  }
  return output;
}
export function npcCityCount(ai,id){
  const r=byId(ai,id), sites=ai.npcWorld?.sites??{};
  if(!r)return 0;
  return Number(!sites[key({x:r.x,y:r.y})])+Object.values(sites).filter(site=>site.owner===id).length;
}
export function npcSlotOpen(ai,id){
  const r=byId(ai,id), count=npcCityCount(ai,id);
  if(!r||!count)return false;
  const hall=Math.floor(r.tier/3)+1, prestige=Math.floor(Math.sqrt(r.prestige??0)/10)+1;
  return count<Math.min(CAP,hall,prestige);
}
export function transferNpcCity(ai,id,site,at){
  const owner=byId(ai,id);
  if(!owner||!safePoint(site)||!npcSlotOpen(ai,id))return false;
  const old=npcCityAt(ai,site);
  if(old?.owner===id)return false;
  const {region,x,y}=site, plainLevel=plain(site)?clamp(site.plainLevel,1,10,0):0;
  const world=startNpcWorld(ai);world.revision++;
  world.sites[key(site)]={region,x,y,owner:id,level:clamp(site.level,1,40,1),plainLevel,
    origin:site.origin,name:site.name||owner.name+" Outpost",nextBuildAt:at+buildInterval(id),loyalty:100,loyaltyAt:at};
  return true;
}
const loyaltyAt=(site,at)=>site.loyalty===0?0:Math.min(100,site.loyalty+Math.floor(Math.max(0,at-site.loyaltyAt)/REGEN));
export function npcSiegeVictory(ai,id,target,at){
  if(!safePoint(target)||!npcCityCount(ai,id))return {loyalty:null,captured:false};
  const city=npcCityAt(ai,target), current=city??startNpcWorld(ai).sites[key(target)];
  if(city?.owner===id)return {loyalty:null,captured:false};
  if(city&&ai.protectionActive===true)return {loyalty:loyaltyAt(city,at),captured:false};
  const loyalty=Math.max(0,(current?loyaltyAt(current,at):100)-LOYALTY_HIT);
  if(loyalty===0&&transferNpcCity(ai,id,city??target,at))return {loyalty,captured:true};
  const base=current??{region:target.region,x:target.x,y:target.y,owner:null,level:target.level,name:target.name,plainLevel:target.plainLevel??0,barbarian:true};
  const world=startNpcWorld(ai);world.revision++;
  world.sites[key(target)]={...base,loyalty,loyaltyAt:at};
  return {loyalty,captured:false};
}
export function forgetNpcSite(ai,site){
  if(ai.npcWorld?.sites[key(site)]?.owner===null){delete ai.npcWorld.sites[key(site)];ai.npcWorld.revision++;}
}
export function nextNpcWorldStep(ai,at,context,notify){
  const world=startNpcWorld(ai);
  world.nextAt=at+pulses[ai.difficulty]*MINUTE;
  const blocked=context.blocked();
  const taken=new Set(blocked.map(key));
  for(const site of Object.values(world.sites)){
    const owner=byId(ai,site.owner);
    if(!owner||!site.nextBuildAt||site.nextBuildAt>at||site.level>=rank(owner)||taken.has(key(site)))continue;
    if(!spendNpcMaterials(owner,npcOutpostUpgradeCost(site.level)))continue;
    site.level++;world.revision++;site.nextBuildAt=at+buildInterval(owner.id);
  }
  const abandoned=context.barbarians(), abandonedKeys=new Set(abandoned.map(key));
  const cities=npcCities(ai);
  const busy=new Set(ai.plans.map(p=>p.rival));
  for(let i=0;i<ai.rivals.length;i++){
    const r=ai.rivals[world.cursor++%ai.rivals.length];world.cursor%=ai.rivals.length;
    const owned=cities.filter(c=>c.owner===r.id&&!taken.has(key(c)));
    if(!owned.length||r.tier<4||busy.has(r.id))continue;
    const home=owned.find(c=>c.id===r.id)??owned[0];
    const extra=owned.find(c=>c.origin==="plains"&&c.plainLevel&&loyaltyAt(c,at)<=35);
    if(extra&&owned.length>1&&context.abandon(extra,at)){
      delete world.sites[key(extra)];world.revision++;
      notify(r.name+" abandoned "+extra.name+". It became a level "+extra.plainLevel+" Barbarian city.",extra);return;
    }
    if(!npcSlotOpen(ai,r.id)||r.readyAt>at)continue;
    const targets=[...BARBARIAN_TILES.map(b=>({...b,region:1,name:"Barbarian City Level "+b.level})),...abandoned]
      .filter(b=>b.region===1&&!taken.has(key(b))&&!npcCityAt(ai,b)&&r.tier>=b.level+2&&r.power>=b.level*190&&worldDistance(home,b)<=55);
    targets.sort((a,b)=>Number(!!world.sites[key(b)])-Number(!!world.sites[key(a)])||worldDistance(home,a)-worldDistance(home,b));
    if(targets.length&&(world.cursor%3!==0||owned.length>1)){
      const target=targets[0], outcome=npcSiegeVictory(ai,r.id,target,at);
      r.readyAt=at+10*MINUTE;r.power=Math.max(0,r.power-target.level*15);
      if(outcome.captured)notify(r.name+" conquered "+target.name+".",target);
      return;
    }
    if(r.power<600||!npcCanPay(r,NPC_FOUNDING_COST))continue;
    for(let n=0;n<96;n++){
      const offset=(n+world.cursor*13)%96, dx=offset%11-5,dy=Math.floor(offset/11)-4;
      const site={region:1,x:home.x+dx,y:home.y+dy};
      if(!safePoint(site)||taken.has(key(site))||abandonedKeys.has(key(site))||battleTile(site.x,site.y)||ancientTile(site.x,site.y)||world.sites[key(site)]||npcCityAt(ai,site)||!plain(site))continue;
      const plainLevel=context.plainLevel(site,at);
      if(!plainLevel)continue;
      const name=r.name+" Settlement "+(owned.length+1);
      if(transferNpcCity(ai,r.id,{...site,level:1,plainLevel,name,origin:"plains"},at)){
        spendNpcMaterials(r,NPC_FOUNDING_COST);
        r.power-=125;r.readyAt=at+15*MINUTE;
        notify(r.name+" founded "+name+".",site);return;
      }
    }
  }
}
