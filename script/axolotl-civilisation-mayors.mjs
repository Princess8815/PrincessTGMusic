import {HEROES,HERO_XP_INTEGER_LIMIT,mayorId,restoreHeroes,heroCapacity} from "./axolotl-civilisation-heroes.mjs";
import {TROOP_BY_ID} from "./axolotl-civilisation-training.mjs?v=classic-parity-1";
const ACTIONS=new Set(["attack","raid","siege"]),CUSTODY=new Set(["held","recruiting","released","rescued","recruited"]);
export const MAYOR_RECRUIT_MS=24*60*60*1000;
export const MAYOR_CAPTURE_CHANCE=.25;
const stamp=n=>Number.isSafeInteger(n)&&n>=0;
const currentlyHeld=r=>r.status==="held"||r.status==="recruiting";
const PARTIES=new Set(["player","rival","barbarian"]);
const first=["Aster","Bramble","Cinder","Dahlia","Eider","Flint","Grove","Hazel","Iris","Juniper","Kestrel","Lark","Mallow","Nettle","Oriel","Pippin"];
const last=["Alderbank","Brinecrest","Cloudgill","Dewreed","Emberfen","Frostmere","Glasswhisker","Hushpool","Ironlily","Jadefin","Kelpford","Lanternmarsh","Mossford","Nightwater","Oakshore","Pebblegill","Quartzpool","Rainfen","Siltbloom","Thornford","Umberford","Velvetmarsh","Willowdeep","Yarrowfin"];
const name=(value,limit=80)=>typeof value==="string"?value.replace(/[\u0000-\u001f\u007f]/gu,"").trim().slice(0,limit):"";
const cityId=value=>Number.isSafeInteger(value)&&value>0?String(value):typeof value==="string"&&/^[a-z0-9][a-z0-9_-]{0,79}$/i.test(value)?value:"";
function party(raw){
  const id=cityId(raw?.id), cityName=name(raw?.name);
  return id&&cityName&&PARTIES.has(raw.kind)?{id,name:cityName,kind:raw.kind}:null;
}
const npcHash=value=>{
  let hash=2166136261;
  for(const c of value){hash=Math.imul(hash^c.charCodeAt(0),16777619);}
  return hash>>>0;
};
export function mayorCaptureRoll(attacker,defender,at){
  const a=party(attacker),d=party(defender);
  if(!a||!d||!stamp(at))return 1;
  // Mix adjacent timestamps so repeated close attacks don't share the same roll.
  let h=npcHash([a.kind,a.id,d.kind,d.id,at].join(":"));
  h=Math.imul(h^(h>>>16),0x45d9f3b);h=Math.imul(h^(h>>>16),0x45d9f3b);
  return ((h^(h>>>16))>>>0)/2**32;
}
const isPlayer=city=>city.kind==="player";
export function rivalMayor(city){
  const c=party(city);
  if(!c||isPlayer(c))return null;
  const seed=npcHash(c.kind+":"+c.id);
  return {id:c.kind+"-"+c.id,name:first[seed%first.length]+" "+last[Math.floor(seed/first.length)%last.length],xp:null};
}
const captureId=(defender,mayor)=>defender.kind+":"+defender.id+":"+mayor.id;
const soldier=id=>Object.hasOwn(TROOP_BY_ID,id)&&TROOP_BY_ID[id].role!=="Support";
const quantity=(n)=>Number.isSafeInteger(n)&&n>0;
const surviving=(roster,armedOnly=false)=>Number.isSafeInteger(roster)?roster>0:!!roster&&typeof roster==="object"&&Object.entries(roster).some(([id,n])=>quantity(n)&&(!armedOnly||soldier(id)));
function battleEvidence(roster){
  return Number.isSafeInteger(roster)&&roster>=0||
    !!roster&&typeof roster==="object"&&!Array.isArray(roster)&&Object.entries(roster).every(([id,n])=>Object.hasOwn(TROOP_BY_ID,id)&&Number.isSafeInteger(n)&&n>=0);
}
function readRecord(raw){
  if(!ACTIONS.has(raw?.kind)||!Number.isSafeInteger(raw.at)||raw.at<0)return null;
  const attacker=party(raw.attacker),defender=party(raw.defender);
  if(!attacker||!defender||isPlayer(attacker)===isPlayer(defender))return null;
  const status=raw.status??"held";
  if(!CUSTODY.has(status)||["recruiting","recruited"].includes(status)&&isPlayer(defender))return null;
  const recruited=status==="recruited"?{cityId:cityId(raw.recruited?.cityId),heroId:raw.recruited?.heroId}:null;
  if(recruited&&(!recruited.cityId||!Object.hasOwn(HEROES,recruited.heroId)))return null;
  if((status==="released"||status==="rescued"||status==="recruited")&&(!stamp(raw.resolvedAt)||raw.resolvedAt<raw.at))return null;
  if(status==="recruiting"&&(!stamp(raw.recruitAt)||raw.recruitAt<raw.at+MAYOR_RECRUIT_MS))return null;
  let mayor,hero;
  if(isPlayer(defender)){
    const heroId=raw.mayor?.id,xp=raw.mayor?.xp;
    if(!Object.hasOwn(HEROES,heroId)||!Number.isSafeInteger(xp)||xp<0||xp>HERO_XP_INTEGER_LIMIT)return null;
    mayor={id:heroId,name:name(raw.mayor?.name)||HEROES[heroId].name,xp};
    hero=restoreHeroes({[heroId]:{...(raw.hero??{}),role:"idle",xp}},1)[heroId];
  }else mayor=rivalMayor(defender);
  const identity=captureId(defender,mayor),id=identity+"@"+raw.at;
  if(raw.id!==id&&raw.id!==identity)return null; // legacy held record
  return {id,kind:raw.kind,at:raw.at,attacker,defender,mayor,status,...(hero?{hero}:{}),
    ...(status==="recruiting"?{recruitAt:raw.recruitAt}:{}),...(["released","rescued","recruited"].includes(status)?{resolvedAt:raw.resolvedAt}:{}),
    ...(status==="rescued"&&raw.returnPending===true?{returnPending:true}:{}),...(recruited?{recruited}:{})};
}
export function restoreMayorCaptives(raw){
  const records=[],ids=new Set();
  if(!Array.isArray(raw))return records;
  for(const row of raw.slice(0,1024)){
    const capture=readRecord(row);
    if(!capture||ids.has(capture.id))continue;
    ids.add(capture.id);records.push(capture);
  }
  return records;
}
export const mayorPrisoners=campaign=>restoreMayorCaptives(campaign?.mayorCaptives);
export const isMayorHeld=(campaign,city,hero)=>mayorPrisoners(campaign).some(row=>row.defender.kind==="player"&&row.defender.id===cityId(city)&&row.mayor.id===hero&&(currentlyHeld(row)||row.returnPending));
export function mayorCaptureSummary(record){
  const row=readRecord(record);
  if(!row)return "";
  const chief=row.mayor.name+", mayor of "+row.defender.name;
  return row.status==="released"?chief+", was released."
    :row.status==="rescued"?chief+", was rescued."+(row.returnPending?" Waiting for an open hero slot in an eligible city.":"")
    :row.status==="recruited"?chief+", joined "+row.attacker.name+"."
    :chief+", was captured by "+row.attacker.name+".";
}
// Call only after the final battle result, never when creating a march.
export function captureCityMayor(campaign,options={}){
  if(!campaign||options.mode!=="solo"||!ACTIONS.has(options.kind)||options.won!==true||!Number.isSafeInteger(options.at)||options.at<0)return null;
  const {attackingSurvivors,defendingSurvivors}=options;
  if(!battleEvidence(attackingSurvivors)||!battleEvidence(defendingSurvivors)||!surviving(attackingSurvivors,true)||surviving(defendingSurvivors)||options.wallRemaining>0)return null;
  const attacker=party(options.attacker),defender=party(options.defender);
  if(!attacker||!defender||isPlayer(attacker)===isPlayer(defender)||mayorCaptureRoll(attacker,defender,options.at)>=MAYOR_CAPTURE_CHANCE+(Number.isFinite(options.loyalty)?Math.max(0,50-options.loyalty)/200:0))return null;
  const captive=isPlayer(defender)?mayorId(options.defenderState):null;
  if(isPlayer(defender)&&!captive)return null;
  const mayor=captive?{id:captive,name:recruitedMayorName(campaign,defender.id,captive)??HEROES[captive].name,xp:options.defenderState.heroes[captive].xp}:rivalMayor(defender);
  const identity=captureId(defender,mayor),id=identity+"@"+options.at,previous=mayorPrisoners(campaign);
  if(previous.length>=1024||previous.some(row=>row.id===id||captureId(row.defender,row.mayor)===identity&&(currentlyHeld(row)||row.status==="recruited"||row.returnPending)))return null;
  const hero=captive?options.defenderState.heroes[captive]:undefined;
  const record=readRecord({id,kind:options.kind,at:options.at,attacker,defender,mayor,status:"held",hero});
  if(!record)return null;
  if(captive)delete options.defenderState.heroes[captive];
  campaign.mayorCaptives=[...previous,record];
  return record;
}
function modify(campaign,id,now,fn){
  if(!campaign||!stamp(now))return null;
  const records=mayorPrisoners(campaign),match=records.findIndex(row=>row.id===id),row=records[match];
  if(!row||!currentlyHeld(row)||now<row.at||isPlayer(row.defender))return null;
  const replacement=fn(row);
  if(!replacement)return null;
  records[match]=replacement;campaign.mayorCaptives=records;return replacement;
}
export function releaseMayor(campaign,id,now){
  return modify(campaign,id,now,row=>{const {recruitAt,...rest}=row;return {...rest,status:"released",resolvedAt:now};});
}
export function scheduleMayorRecruitment(campaign,id,now){
  if(!stamp(now+MAYOR_RECRUIT_MS))return null;
  return modify(campaign,id,now,row=>row.status==="held"?{...row,status:"recruiting",recruitAt:now+MAYOR_RECRUIT_MS}:null);
}
export function recruitCapturedMayor(record,state,city,{heroAllowed=()=>true}={}){
  const row=readRecord(record),slot=cityId(city);
  if(!row||row.status!=="recruiting"||!slot||!(state?.buildings?.tavern>0))return null;
  const roster=state.heroes??={};
  if(Object.keys(roster).length>=heroCapacity(state))return null;
  const keys=Object.keys(HEROES),seed=npcHash(row.mayor.id);
  const heroId=keys.map((_,i)=>keys[(seed+i)%keys.length]).find(key=>!Object.hasOwn(roster,key)&&heroAllowed(key));
  if(!heroId)return null;
  const baseLevel=2+seed%4,xp=25*(baseLevel-1)**2;
  roster[heroId]={xp,baseLevel,role:"idle",points:{politics:0,attack:0,intelligence:0}};
  return {cityId:slot,heroId};
}
export function recruitedMayorName(campaign,city,hero){
  return mayorPrisoners(campaign).findLast(row=>row.status==="recruited"&&row.recruited.cityId===cityId(city)&&row.recruited.heroId===hero)?.mayor.name??null;
}
export function advanceMayorCaptives(campaign,now,recruitHero){
  if(!campaign||!stamp(now)||typeof recruitHero!=="function"||!campaign.mayorCaptives?.some?.(r=>r?.status==="recruiting"&&r.recruitAt<=now))return [];
  const recruited=[];
  const records=mayorPrisoners(campaign).map(row=>{
    if(row.status!=="recruiting"||row.recruitAt>now)return row;
    const picked=recruitHero(row),city=cityId(picked?.cityId);
    if(!city||!Object.hasOwn(HEROES,picked?.heroId))return row; // no opening yet
    const {recruitAt,...rest}=row;
    const result={...rest,status:"recruited",resolvedAt:now,recruited:{cityId:city,heroId:picked.heroId}};
    recruited.push(result);return result;
  });
  if(recruited.length)campaign.mayorCaptives=records;
  return recruited;
}
export function restoreCapturedHero(record,state){
  if(!record?.hero||record.defender.kind!=="player"||!state||!(state.buildings?.tavern>0))return false;
  const id=record.mayor.id, roster=state.heroes??={};
  if(Object.hasOwn(roster,id)||Object.keys(roster).length>=heroCapacity(state))return false;
  // Returning heroes remain unassigned; keep XP and every allocated point.
  roster[id]={...record.hero,role:"idle",...(record.hero.points?{points:{...record.hero.points}}:{})};
  return true;
}
export function rescueMayors(campaign,options={}){
  if(!campaign||options.mode!=="solo"||!ACTIONS.has(options.kind)||options.won!==true||!stamp(options.at)||!battleEvidence(options.attackingSurvivors)||!surviving(options.attackingSurvivors,true))return [];
  const attacker=party(options.attacker),defender=party(options.defender);
  if(!attacker||!defender||isPlayer(attacker)===isPlayer(defender)||isPlayer(attacker)&&options.kind!=="attack")return [];
  const playerRescue=isPlayer(attacker),rescued=[];
  const records=mayorPrisoners(campaign).map(row=>{
    if(!currentlyHeld(row)||row.defender.kind!==attacker.kind||(!playerRescue&&row.defender.id!==attacker.id)||
      row.attacker.kind!==defender.kind||row.attacker.id!==defender.id||options.at<row.at)return row;
    const {recruitAt,...rest}=row;
    const selected={...rest,status:"rescued",resolvedAt:options.at,...(playerRescue?{returnPending:true}:{})};
    if(playerRescue&&options.returnHero?.(selected)===true)delete selected.returnPending;
    rescued.push(selected);return selected;
  });
  if(rescued.length)campaign.mayorCaptives=records;
  return rescued;
}
// When both home/capital lack a Tavern or the roster already contains the
// same hero, the rescued hero remains recorded rather than being erased.
export function returnRescuedHeroes(campaign,returnHero){
  if(!campaign||typeof returnHero!=="function"||!campaign.mayorCaptives?.some?.(r=>r?.returnPending===true))return 0;
  let count=0;
  const records=mayorPrisoners(campaign).map(row=>{
    if(!row.returnPending||returnHero(row)!==true)return row;
    const {returnPending,...active}=row;count++;return active;
  });
  if(count)campaign.mayorCaptives=records;
  return count;
}
export function renderMayorCaptives(container,campaign,{now=0,onRelease,onRecruit}={}){
  if(!container)return;
  const doc=container.ownerDocument, rows=mayorPrisoners(campaign);
  const countdown=row=>{
    const minutes=Math.max(0,Math.ceil((row.recruitAt-now)/60_000));
    return minutes===0?"Ready to recruit when a hero slot opens":"Recruitment in "+Math.floor(minutes/60)+"h "+minutes%60+"m";
  };
  // Update the countdown without recreating focused controls every game tick.
  const mark=JSON.stringify(rows);
  if(container.dataset.mayorRecords===mark){
    const pending=rows.filter(row=>row.status==="recruiting").sort((a,b)=>b.at-a.at);
    for(const [i,el] of [...container.querySelectorAll("[data-recruitment-time]")].entries())if(pending[i]){
      const label=countdown(pending[i]);if(el.textContent!==label)el.textContent=label;
    }
    return;
  }
  container.dataset.mayorRecords=mark;
  if(!rows.length){const empty=doc.createElement("p");empty.textContent="No mayors have been captured.";container.replaceChildren(empty);return;}
  const list=doc.createElement("ul");
  const button=(label,action)=>{
    const el=doc.createElement("button");el.type="button";el.textContent=label;el.addEventListener("click",action);return el;
  };
  for(const record of [...rows].sort((a,b)=>b.at-a.at)){
    const li=doc.createElement("li"),tag=doc.createElement("strong");
    tag.textContent=currentlyHeld(record)?(record.defender.kind==="player"?"Held by rivals":"Held by your empire")
      :record.status[0].toUpperCase()+record.status.slice(1);
    li.append(tag," · "+mayorCaptureSummary(record));
    if(record.status==="recruiting"){
      const t=doc.createElement("span");t.dataset.recruitmentTime="";t.textContent=countdown(record);li.append(" — ",t);
    }
    if(currentlyHeld(record)&&!isPlayer(record.defender)){
      if(onRelease)li.append(" ",button(record.status==="recruiting"?"Cancel recruitment & release":"Release",()=>onRelease(record)));
      if(record.status==="held"&&onRecruit)li.append(" ",button("Steal after 24 hours",()=>onRecruit(record)));
    }
    list.append(li);
  }
  container.replaceChildren(list);
}
