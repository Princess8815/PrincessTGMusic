import {characterSkillUnlocked,skillUnlockMessage} from "./character-modes.js";
import {PLANS,percent,effectiveLevel,awardConstructionXp} from "./construction.js";
import {farmDay,cropDefs} from "./farming.js";
export const ANIMALS={cow:{name:"Cow",building:"barn",capacity:4,price:150,hp:30,food:"wheat",icon:"🐄"},sheep:{name:"Sheep",building:"barn",capacity:4,price:100,hp:20,food:"wheat",icon:"🐑"},chicken:{name:"Chicken",building:"coop",capacity:6,price:40,hp:10,food:"seeds",icon:"🐔"},horse:{name:"Horse",building:"stable",capacity:2,price:350,hp:50,food:"oat",icon:"🐎"}};
export const MATURITY_DAYS={chicken:3,cow:7,sheep:5,horse:10};
export const BASE_HORSE_STATS={speed:165,attack:10,health:50,defense:10};
const statKeys=Object.keys(BASE_HORSE_STATS);
const roundStat=n=>Math.round(n*100)/100;
export function inheritHorseStats(a,b,random=Math.random){return Object.fromEntries(statKeys.map(k=>[k,roundStat(Math.min(10000,Math.max(1,((a[k]+b[k])/2)*(0.95+random()*.1))))]));}
function validHorseStats(raw){return Object.fromEntries(statKeys.map(k=>[k,Number.isFinite(raw?.[k])&&raw[k]>=1&&raw[k]<=10000?roundStat(raw[k]):BASE_HORSE_STATS[k]]));}
export const mature=a=>a.age>=MATURITY_DAYS[a.kind];
const maxHp=a=>a.kind==="horse"?Math.max(1,Math.round(a.stats?.health??50)):ANIMALS[a.kind].hp;
function baby(kind,home,now,stats=null){const genetics=kind==="horse"?(stats??inheritHorseStats(BASE_HORSE_STATS,BASE_HORSE_STATS)):null;return {id:crypto.randomUUID(),kind,home,hp:genetics?Math.round(genetics.health):ANIMALS[kind].hp,age:0,fedDay:-1,productDay:-1,breedDay:now,...(genetics?{stats:genetics}:{})};}
export const capacity=b=>Object.values(ANIMALS).find(d=>d.building===b.kind)?.capacity*(b.tier??1)||0;
const farms=g=>g.featureState.construction.buildings.filter(b=>percent(b)===100&&capacity(b)>0);
const state=g=>g.featureState.livestock;
const day=g=>farmDay(g.clock.minutes);
const pen=(g,id)=>farms(g).find(b=>b.id===id);
const animalsIn=(g,id)=>state(g).animals.filter(a=>a.home===id);
const fed=(g,a)=>a.fedDay===day(g);
const ui=(tag,str)=>{const e=document.createElement(tag);e.textContent=str;return e;};
const btn=(label,fn,disabled=false)=>{const b=ui("button",label);b.type="button";b.disabled=disabled;b.onclick=fn;return b;};
export function normalizeLivestock(raw,buildings){
 const out={animals:[],mounted:null,lastDay:Number.isSafeInteger(raw?.lastDay)?Math.max(0,raw.lastDay):null};const ids=new Set();
 for(const a of Array.isArray(raw?.animals)?raw.animals.slice(0,600):[]){
  const d=ANIMALS[a?.kind],b=buildings.find(b=>b.id===a?.home);
  if(!d||!b||b.kind!==d.building||percent(b)!==100||typeof a.id!=="string"||ids.has(a.id)||!Number.isInteger(a.hp)||a.hp<1||a.hp>(a.kind==="horse"?Math.round(validHorseStats(a.stats).health):d.hp)||out.animals.filter(x=>x.home===b.id).length>=capacity(b))continue;
  ids.add(a.id);out.animals.push({id:a.id,kind:a.kind,home:a.home,hp:a.hp,age:Number.isSafeInteger(a.age)?Math.max(0,Math.min(MATURITY_DAYS[a.kind],a.age)):MATURITY_DAYS[a.kind],...(a.kind==="horse"?{stats:validHorseStats(a.stats)}:{}),fedDay:Number.isSafeInteger(a.fedDay)?a.fedDay:-1,productDay:Number.isSafeInteger(a.productDay)?a.productDay:-1,eggs:Number.isSafeInteger(a.eggs)?Math.max(0,Math.min(999,a.eggs)):0,breedDay:Number.isSafeInteger(a.breedDay)?a.breedDay:-1});
 }
 if(out.animals.some(a=>a.id===raw?.mounted&&a.kind==="horse"&&mature(a)))out.mounted=raw.mounted;return out;
}
export function initLivestock(g){g.featureState.livestock=normalizeLivestock(g.featureState.livestock,g.featureState.construction.buildings);if(g.player.mapId!=="outside")state(g).mounted=null;state(g).lastDay=Math.min(day(g),state(g).lastDay??day(g));initSeedMakers(g);syncMount(g);}
export function syncMount(g){const s=state(g);if(!s)return;const a=s.animals.find(a=>a.id===s.mounted);if(!a||!mature(a)||g.player.mapId!=="outside"){s.mounted=null;g.player.mount=null;}else g.player.mount={id:a.id,hp:a.hp,maxHp:maxHp(a),speed:a.stats.speed,attack:a.stats.attack,defense:a.stats.defense};if(g.mountButton){g.mountButton.hidden=!g.player.mount;g.mountButton.textContent=a&&g.player.mount?"Dismount · Horse HP "+a.hp+"/"+maxHp(a):"Dismount";}}
export function dismount(g){if(!state(g))return;state(g).mounted=null;syncMount(g);}
export function horseDamage(g,n){if(!g.player.mount||n<=0)return 0;const a=state(g).animals.find(a=>a.id===state(g).mounted);if(!a)return 0;const absorbed=Math.min(a.hp,n);a.hp-=absorbed;if(a.hp<=0){state(g).animals=state(g).animals.filter(x=>x!==a);dismount(g);g.notify("Your horse has died. Buy or breed another horse at the farm.");}else syncMount(g);return absorbed;}
export function upgradeCost(b){const tier=b.tier??1;return {level:tier===1?5:10,materials:[{id:"plank",quantity:12*tier},{id:"iron_nails",quantity:30*tier},{id:"stone",quantity:8*tier}],xp:120*tier};}
function buy(g,b,kind){const d=ANIMALS[kind];if(!pen(g,b.id)||b.kind!==d.building||animalsIn(g,b.id).length>=capacity(b)||state(g).animals.length>=600||!g.inventory.exchange([{id:"coin",quantity:d.price}],[]))return false;state(g).animals.push(baby(kind,b.id,day(g)));return true;}
function foodId(g,a){const d=ANIMALS[a.kind];if(d.food!=="seeds")return g.inventory.count(d.food)>0?d.food:null;return Object.keys(cropDefs(g.world)).map(id=>id+"_seed").find(id=>g.inventory.count(id)>0)??(g.inventory.count("wild_seed")?"wild_seed":null);}
function feed(g,a){if(fed(g,a))return false;const id=foodId(g,a);if(!id||!g.inventory.exchange([{id,quantity:1}],[]))return false;a.fedDay=day(g);a.hp=Math.min(maxHp(a),a.hp+10);syncMount(g);g.gainXp("farming",5);return true;}
// At each new farm day, yesterday's fed babies grow and adult pairs may reproduce.
export function advanceLivestock(g,random=Math.random){
 const st=state(g);if(!st)return;const today=day(g),last=st.lastDay??today;if(today<=last){st.lastDay=today;return;}
 // No food is consumed automatically: only days actually fed count.
 for(let n=Math.max(last,today-366);n<today;n++){
  for(const a of st.animals)if(a.fedDay===n){if(a.kind==="chicken"&&mature(a)&&a.productDay<n){a.eggs=Math.min(999,(a.eggs??0)+1);a.productDay=n;}if(!mature(a))a.age=Math.min(MATURITY_DAYS[a.kind],a.age+1);}
  for(const b of farms(g)){
   if(animalsIn(g,b.id).length>=capacity(b)||st.animals.length>=600)continue;
   const eligible=animalsIn(g,b.id).filter(a=>mature(a)&&a.fedDay===n&&a.breedDay<=n-3&&a.id!==st.mounted);const pair=Object.keys(ANIMALS).map(kind=>eligible.filter(a=>a.kind===kind).slice(0,2)).find(pair=>pair.length===2)??[];
   if(pair.length<2||random()>=.25)continue;
   for(const a of pair)a.breedDay=n+1;
   const kind=pair[0].kind,stats=kind==="horse"?inheritHorseStats(pair[0].stats,pair[1].stats,random):null;
   st.animals.push(baby(kind,b.id,n+1,stats));g.gainXp?.("farming",20);g.notify?.("A baby "+ANIMALS[kind].name.toLowerCase()+" was born!");
  }
 }
 st.lastDay=today;syncMount(g);
}
export function openLivestock(g,only=null){
 if(!characterSkillUnlocked(g,"farming")){g.notify(skillUnlockMessage("farming"));return;}
 if(!g.servicesHUD.open({name:"Farm livestock",heading:only?"Manage this building":"Farmer Finn · buy animals for your completed farm buildings",empty:""},"livestock"))return;
 const root=g.servicesHUD.content;
 function draw(){root.replaceChildren();root.append(ui("p","Feed animals daily to grow babies. Fed adults may breed automatically if their pen has room. Village coins: "+g.inventory.count("coin")));
 for(const b of farms(g).filter(b=>!only||b.id===only)){const types=Object.entries(ANIMALS).filter(([,d])=>d.building===b.kind),d=types[0][1],list=animalsIn(g,b.id),section=document.createElement("section");section.className="production-row";section.append(ui("h3",PLANS[b.kind].name+" · Tier "+(b.tier??1)+" · "+list.length+"/"+capacity(b)),ui("p","Farm tile "+b.x+", "+b.y+" · Food: "+(d.food==="seeds"?"Any crop seeds":d.food==="oat"?"Oats":"Wheat")));
 if(!only)for(const [kind,d] of types)section.append(btn("Buy baby "+d.name+" · "+d.price+" coins",()=>{if(buy(g,b,kind))draw();},list.length>=capacity(b)||g.inventory.count("coin")<d.price));
 const cost=upgradeCost(b);if((b.tier??1)<3)section.append(ui("p","Upgrade · Construction Lv "+cost.level+" · "+cost.materials.map(m=>g.world.items[m.id].name+" ×"+m.quantity).join(", ")),btn("Upgrade capacity",()=>{if(effectiveLevel(g)<cost.level||!g.inventory.exchange(cost.materials,[]))return;b.tier=(b.tier??1)+1;awardConstructionXp(g,cost.xp);g.skillsHUD?.render();draw();},effectiveLevel(g)<cost.level||cost.materials.some(m=>g.inventory.count(m.id)<m.quantity)));
 for(const a of list){const kind=a.kind,d=ANIMALS[kind];const row=document.createElement("div");row.append(ui("p",d.icon+" "+(mature(a)?"Adult ":"Baby ")+d.name+" · HP "+a.hp+"/"+maxHp(a)+" · "+(fed(g,a)?"Fed":"Hungry")+(mature(a)?"":" · Growth "+a.age+"/"+MATURITY_DAYS[a.kind]+" fed days")),btn("Feed",()=>{feed(g,a);draw();},fed(g,a)||!foodId(g,a)));
 if(kind==="horse")row.append(ui("p","Speed "+a.stats.speed+"% · Attack boost "+a.stats.attack+"% · Health "+a.stats.health+" · Defense boost "+a.stats.defense+"%"));
 if(kind==="cow")row.append(btn("Collect milk",()=>{if(!mature(a)||!fed(g,a)||a.productDay===day(g)||!g.inventory.exchange([{id:"bucket",quantity:1}],[{id:"bucket_of_milk",quantity:1}]))return;a.productDay=day(g);g.gainXp("farming",8);draw();},!mature(a)||!fed(g,a)||a.productDay===day(g)||!g.inventory.count("bucket")));
 if(kind==="sheep")row.append(btn("Shear sheep · 1 wool",()=>{if(!mature(a)||a.productDay===day(g)||!g.inventory.count("shears")||g.inventory.isBusy?.()||!g.inventory.add("wool",1))return;a.productDay=day(g);g.gainXp("farming",8);draw();},!mature(a)||a.productDay===day(g)||!g.inventory.count("shears")||!g.inventory.capacityFor("wool")));
 if(kind==="chicken"){const eggs=a.eggs??0;row.append(btn("Collect eggs ("+eggs+")",()=>{const n=Math.min(a.eggs??0,g.inventory.capacityFor("farm_egg"));if(n>0&&g.inventory.add("farm_egg",n)){a.eggs-=n;g.gainXp("farming",n*8);draw();}},!eggs||!g.inventory.capacityFor("farm_egg")));}
 if(kind==="horse"&&only)row.append(btn("Ride horse",()=>{if(g.player.mapId!=="outside"||!mature(a)||!fed(g,a)||g.combat.hostile()||g.inventory.isBusy?.())return;state(g).mounted=a.id;syncMount(g);g.servicesHUD.close();},!mature(a)||!fed(g,a)||!!g.player.mount));
 section.append(row);}
 section.append(ui("p","Breeding: 25% daily chance for two fed adults, with a three-day cooldown and an open slot."));root.append(section);}
 if(!farms(g).filter(b=>!only||b.id===only).length)root.append(ui("p","Build a barn, chicken coop or stable at your farm first."));
 }draw();
}
// Each completed machine has a persistent input queue and output bin.
export const SEED_MINUTES=60, SEED_QUEUE_LIMIT=100, SEED_OUTPUT_LIMIT=1000;
export function initSeedMakers(g){
 const raw=g.featureState.seedMakers??{},out={};
 for(const b of g.featureState.construction.buildings.filter(b=>b.kind==="seedmaker"&&percent(b)===100)){
  const v=raw[b.id],queue=Array.isArray(v?.queue)?v.queue.filter(id=>Object.hasOwn(cropDefs(g.world),id)).slice(0,SEED_QUEUE_LIMIT):[],output={};
  for(const [id,n] of Object.entries(v?.output??{}))if((id==="wild_seed"||id.endsWith("_seed")&&Object.hasOwn(cropDefs(g.world),id.slice(0,-5)))&&Number.isSafeInteger(n)&&n>0)output[id]=Math.min(n,SEED_OUTPUT_LIMIT);
  out[b.id]={queue,output,next:Number.isSafeInteger(v?.next)?Math.max(0,v.next):g.clock.minutes+SEED_MINUTES};
 }
 g.featureState.seedMakers=out;
}
export function advanceSeedMakers(g,random=Math.random){
 const machines=g.featureState.seedMakers??={};
 for(const b of g.featureState.construction.buildings.filter(b=>b.kind==="seedmaker"&&percent(b)===100)){
  const m=machines[b.id]??={queue:[],output:{},next:g.clock.minutes+SEED_MINUTES};
  if(!m.queue.length)continue;
  while(m.queue.length&&m.next<=g.clock.minutes){
   const id=m.queue[0]+"_seed";if((m.output[id]??0)>SEED_OUTPUT_LIMIT-3||(m.output.wild_seed??0)>=SEED_OUTPUT_LIMIT){m.next=g.clock.minutes+SEED_MINUTES;break;}
   m.queue.shift();m.output[id]=(m.output[id]??0)+2+Math.floor(random()*2);if(random()<.05)m.output.wild_seed=(m.output.wild_seed??0)+1;m.next+=SEED_MINUTES;
  }
  if(!m.queue.length)m.next=g.clock.minutes+SEED_MINUTES;
 }
}
export function openSeedMaker(g,b){
 if(!characterSkillUnlocked(g,"farming")){g.notify(skillUnlockMessage("farming"));return;}
 if(!g.servicesHUD.open({name:"Seed Maker",heading:"Automatic processing · 1 crop per in-game hour · 2–3 seeds, plus 5% wild seed chance",empty:""},"seed-maker"))return;
 advanceSeedMakers(g);const m=g.featureState.seedMakers[b.id],root=g.servicesHUD.content;
 function draw(){advanceSeedMakers(g);root.replaceChildren();root.append(ui("p","Queued crops: "+m.queue.length+"/"+SEED_QUEUE_LIMIT+" · Finished seeds stay here until collected."));if(m.queue.length)root.append(ui("p","Next: "+g.world.items[m.queue[0]].name+" · "+Math.max(0,m.next-g.clock.minutes)+" game minutes left"));
 for(const [id,n] of Object.entries(m.output)){if(n<=0)continue;root.append(btn("Collect "+g.world.items[id].name+" ×"+n,()=>{const qty=Math.min(n,g.inventory.capacityFor(id));if(qty>0&&g.inventory.add(id,qty)){m.output[id]-=qty;if(!m.output[id])delete m.output[id];g.gainXp("farming",qty);draw();}}));}
 for(const d of Object.values(cropDefs(g.world))){const n=g.inventory.count(d.id);if(!n)continue;const add=Math.min(n,SEED_QUEUE_LIMIT-m.queue.length);for(const count of [...new Set([1,add])])if(count>0)root.append(btn("Load "+d.name+" ×"+count,()=>{if(m.queue.length+count>SEED_QUEUE_LIMIT||!g.inventory.exchange([{id:d.id,quantity:count}],[]))return;if(!m.queue.length)m.next=g.clock.minutes+SEED_MINUTES;m.queue.push(...Array(count).fill(d.id));draw();}));}
 }draw();
}
export function nearbyFarmService(g){if(g.player.mapId!=="outside"||g.player.mount)return null;const t=g.world.tileSize,x=g.player.x/t,y=g.player.y/t;return g.featureState.construction.buildings.find(b=>percent(b)===100&&(capacity(b)||b.kind==="seedmaker")&&Math.hypot(Math.max(b.x-x,0,x-b.x-PLANS[b.kind].w),Math.max(b.y-y,0,y-b.y-PLANS[b.kind].h))<=1.35)??null;}
export function interactFarmService(g){const b=nearbyFarmService(g);if(!b)return false;if(b.kind==="seedmaker")openSeedMaker(g,b);else openLivestock(g,b.id);return true;}
