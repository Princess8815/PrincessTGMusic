import {PLANS,percent,effectiveLevel} from "./construction.js";
import {farmDay,cropDefs} from "./farming.js";
export const ANIMALS={cow:{name:"Cow",building:"barn",capacity:4,price:150,hp:30,food:"wheat",icon:"🐄"},chicken:{name:"Chicken",building:"coop",capacity:6,price:40,hp:10,food:"seeds",icon:"🐔"},horse:{name:"Horse",building:"stable",capacity:2,price:350,hp:50,food:"oat",icon:"🐎"}};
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
 const out={animals:[],mounted:null};const ids=new Set();
 for(const a of Array.isArray(raw?.animals)?raw.animals.slice(0,600):[]){
  const d=ANIMALS[a?.kind],b=buildings.find(b=>b.id===a?.home);
  if(!d||!b||b.kind!==d.building||percent(b)!==100||typeof a.id!=="string"||ids.has(a.id)||!Number.isInteger(a.hp)||a.hp<1||a.hp>d.hp||out.animals.filter(x=>x.home===b.id).length>=capacity(b))continue;
  ids.add(a.id);out.animals.push({id:a.id,kind:a.kind,home:a.home,hp:a.hp,fedDay:Number.isSafeInteger(a.fedDay)?a.fedDay:-1,productDay:Number.isSafeInteger(a.productDay)?a.productDay:-1,breedDay:Number.isSafeInteger(a.breedDay)?a.breedDay:-1});
 }
 if(out.animals.some(a=>a.id===raw?.mounted&&a.kind==="horse"))out.mounted=raw.mounted;return out;
}
export function initLivestock(g){g.featureState.livestock=normalizeLivestock(g.featureState.livestock,g.featureState.construction.buildings);if(g.player.mapId!=="outside")state(g).mounted=null;syncMount(g);}
export function syncMount(g){const s=state(g);if(!s)return;const a=s.animals.find(a=>a.id===s.mounted);if(!a||g.player.mapId!=="outside"){s.mounted=null;g.player.mount=null;}else g.player.mount={id:a.id,hp:a.hp,maxHp:ANIMALS.horse.hp};if(g.mountButton){g.mountButton.hidden=!g.player.mount;g.mountButton.textContent=a&&g.player.mount?"Dismount · Horse HP "+a.hp+"/"+ANIMALS.horse.hp:"Dismount";}}
export function dismount(g){if(!state(g))return;state(g).mounted=null;syncMount(g);}
export function horseDamage(g,n){if(!g.player.mount||n<=0)return 0;const a=state(g).animals.find(a=>a.id===state(g).mounted);if(!a)return 0;const absorbed=Math.min(a.hp,n);a.hp-=absorbed;if(a.hp<=0){state(g).animals=state(g).animals.filter(x=>x!==a);dismount(g);g.notify("Your horse has died. Buy or breed another horse at the farm.");}else syncMount(g);return absorbed;}
export function upgradeCost(b){const tier=b.tier??1;return {level:tier===1?5:10,materials:[{id:"plank",quantity:12*tier},{id:"iron_nails",quantity:30*tier},{id:"stone",quantity:8*tier}],xp:120*tier};}
function buy(g,b,kind){const d=ANIMALS[kind];if(!pen(g,b.id)||b.kind!==d.building||animalsIn(g,b.id).length>=capacity(b)||state(g).animals.length>=600||!g.inventory.exchange([{id:"coin",quantity:d.price}],[]))return false;state(g).animals.push({id:crypto.randomUUID(),kind,home:b.id,hp:d.hp,fedDay:-1,productDay:-1,breedDay:-1});return true;}
function foodId(g,a){const d=ANIMALS[a.kind];if(d.food!=="seeds")return g.inventory.count(d.food)>0?d.food:null;return Object.keys(cropDefs(g.world)).map(id=>id+"_seed").find(id=>g.inventory.count(id)>0)??(g.inventory.count("wild_seed")?"wild_seed":null);}
function feed(g,a){if(fed(g,a))return false;const id=foodId(g,a);if(!id||!g.inventory.exchange([{id,quantity:1}],[]))return false;a.fedDay=day(g);a.hp=Math.min(ANIMALS[a.kind].hp,a.hp+10);syncMount(g);g.gainXp("farming",5);return true;}
function breed(g,b){const pair=animalsIn(g,b.id).filter(a=>fed(g,a)&&a.breedDay!==day(g)).slice(0,2);if(pair.length<2||animalsIn(g,b.id).length>=capacity(b)||state(g).animals.length>=600)return false;for(const a of pair)a.breedDay=day(g);const a=pair[0];state(g).animals.push({id:crypto.randomUUID(),kind:a.kind,home:b.id,hp:ANIMALS[a.kind].hp,fedDay:-1,productDay:-1,breedDay:day(g)});g.gainXp("farming",20);return true;}
export function openLivestock(g,only=null){
 if(!g.servicesHUD.open({name:"Farm livestock",heading:only?"Manage this building":"Farmer Finn · buy animals for your completed farm buildings",empty:""},"livestock"))return;
 const root=g.servicesHUD.content;
 function draw(){root.replaceChildren();root.append(ui("p","Feed each animal once per in-game day. Fed animals can produce goods or breed. Village coins: "+g.inventory.count("coin")));
 for(const b of farms(g).filter(b=>!only||b.id===only)){const [kind,d]=Object.entries(ANIMALS).find(([,d])=>d.building===b.kind),list=animalsIn(g,b.id),section=document.createElement("section");section.className="production-row";section.append(ui("h3",PLANS[b.kind].name+" · Tier "+(b.tier??1)+" · "+list.length+"/"+capacity(b)),ui("p","Farm tile "+b.x+", "+b.y+" · Food: "+(d.food==="seeds"?"Any crop seeds":d.food==="oat"?"Oats":"Wheat")));
 if(!only)section.append(btn("Buy "+d.name+" · "+d.price+" coins",()=>{if(buy(g,b,kind))draw();},list.length>=capacity(b)||g.inventory.count("coin")<d.price));
 const cost=upgradeCost(b);if((b.tier??1)<3)section.append(ui("p","Upgrade · Construction Lv "+cost.level+" · "+cost.materials.map(m=>g.world.items[m.id].name+" ×"+m.quantity).join(", ")),btn("Upgrade capacity",()=>{if(effectiveLevel(g)<cost.level||!g.inventory.exchange(cost.materials,[]))return;b.tier=(b.tier??1)+1;g.featureState.construction.xp+=cost.xp;draw();},effectiveLevel(g)<cost.level||cost.materials.some(m=>g.inventory.count(m.id)<m.quantity)));
 for(const a of list){const row=document.createElement("div");row.append(ui("p",d.icon+" "+d.name+" · HP "+a.hp+"/"+d.hp+" · "+(fed(g,a)?"Fed":"Hungry")),btn("Feed",()=>{feed(g,a);draw();},fed(g,a)||!foodId(g,a)));
 if(kind==="chicken"||kind==="cow"){const milk=kind==="cow";row.append(btn(milk?"Collect milk":"Collect egg",()=>{if(!fed(g,a)||a.productDay===day(g)||!g.inventory.exchange(milk?[{id:"bucket",quantity:1}]:[],[{id:milk?"bucket_of_milk":"farm_egg",quantity:1}]))return;a.productDay=day(g);g.gainXp("farming",8);draw();},!fed(g,a)||a.productDay===day(g)||(milk&&!g.inventory.count("bucket"))));}
 if(kind==="horse"&&only)row.append(btn("Ride horse",()=>{if(g.player.mapId!=="outside"||!fed(g,a)||g.combat.hostile()||g.inventory.isBusy?.())return;state(g).mounted=a.id;syncMount(g);g.servicesHUD.close();},!fed(g,a)||!!g.player.mount));
 section.append(row);}
 section.append(btn("Breed two fed "+d.name.toLowerCase()+"s",()=>{if(breed(g,b))draw();},list.length>=capacity(b)||list.filter(a=>fed(g,a)&&a.breedDay!==day(g)).length<2));root.append(section);}
 if(!farms(g).filter(b=>!only||b.id===only).length)root.append(ui("p","Build a barn, chicken coop or stable at your farm first."));
 }draw();
}
export function openSeedMaker(g){
 if(!g.servicesHUD.open({name:"Seed Maker",heading:"Convert a harvested crop into 2–3 seeds. 5% chance of an additional wild seed.",empty:""},"seed-maker"))return;
 const root=g.servicesHUD.content;function draw(){root.replaceChildren();let found=false;for(const d of Object.values(cropDefs(g.world))){const n=g.inventory.count(d.id);if(!n)continue;found=true;root.append(btn(d.name+" ×"+n+" · Make seeds",()=>{const quantity=2+Math.floor(Math.random()*2),wild=Math.random()<.05,outputs=[{id:d.id+"_seed",quantity}];if(wild)outputs.push({id:"wild_seed",quantity:1});if(!g.inventory.exchange([{id:d.id,quantity:1}],outputs)){g.notify("Not enough inventory space.");return;}g.gainXp("farming",4);g.notify("Created "+quantity+" "+d.name+" seeds"+(wild?" and a wild seed!":"."));draw();}));}if(!found)root.append(ui("p","Bring harvested crops to the Seed Maker."));}draw();
}
export function nearbyFarmService(g){if(g.player.mapId!=="outside"||g.player.mount)return null;const t=g.world.tileSize,x=g.player.x/t,y=g.player.y/t;return g.featureState.construction.buildings.find(b=>percent(b)===100&&(capacity(b)||b.kind==="seedmaker")&&Math.hypot(Math.max(b.x-x,0,x-b.x-PLANS[b.kind].w),Math.max(b.y-y,0,y-b.y-PLANS[b.kind].h))<=1.35)??null;}
export function interactFarmService(g){const b=nearbyFarmService(g);if(!b)return false;if(b.kind==="seedmaker")openSeedMaker(g);else openLivestock(g,b.id);return true;}
