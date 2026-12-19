import {MAGIC_SPELLS} from "./magic.js";
import {ARCANE_RUNES,altarUpgrades} from "./arcane-catalog.js";
import {itemArtUrl} from "./item-art.js";
import {isBow} from "./archery.js";
import {fishItemIcon} from "./fish-visuals.js";
// Build guides from the same loaded catalogs used by gameplay, including admin overrides.
export const SKILL_DESCRIPTIONS={
 attack:"Attack improves your accuracy in combat and unlocks weapons. Train by selecting Attack as your combat style and dealing damage.",
 strength:"Strength increases your maximum damage with melee weapons. Train by selecting Strength as your combat style and dealing damage.",
 defense:"Defense improves your ability to avoid and reduce incoming damage and unlocks armor. Train by selecting Defense as your combat style and dealing damage.",
 health:"Health determines your maximum hit points. You earn Health XP when dealing damage in combat. Each level increases maximum health by one.",
 woodcutting:"Chop trees with an equipped hatchet to collect wood and logs. Higher levels unlock new tree types. Stronger hatchets cut through trees faster.",
 mining:"Mine rocks and ores with an equipped pickaxe. Higher levels unlock more rock types. Stronger pickaxes break rocks faster.",
 smithing:"Smelt ores into bars at the Smeltery and use the Blacksmith's anvil to make equipment and other metal items. Both activities train Smithing.",
 crafting:"Use the Craft menu to turn resources into useful items. Higher levels unlock additional recipes.",
 arcane_crafting:"Fletch a plain staff or craft an altar locator. Mine rune essence and use it at the center of an altar. Spend runes there to attune matching staves.",
 fletching:"Carve unstrung bows, add bow strings, and assemble ten arrows from shafts, feathers and smith-made tips.",
 magic:"Equip a fletched staff and attack to train Magic and Health. For longer reach, choose a spell under D-pad Left → Spellbook or Combat Settings and carry its matching runes.",
 ranged:"Equip a bow and arrows. Hold interact to draw, then release. Full draw reaches the bow’s maximum range. Damage earns Ranged and Health XP. Bat Matriarch armor unlocks at Ranged level 20.",
 fishing:"Equip fishing gear and approach water. Rods track fish, nets sweep shoals, flies use feathers and harpoons require predictive aim. Fish availability depends on water type, climate, in-game weather and the real Central date and time. Some advanced fish return only in their listed season. Pond Minnows bite year-round in freshwater.",
 cooking:"Interact with a lit campfire to cook fish, meat and multi-ingredient meals. Higher Cooking levels unlock recipes and reduce burning.",
 firemaking:"Use wood or logs with a tinderbox in your inventory on clear outdoor grass. Higher levels unlock additional fuels.",
 farming:"Till soil, plant seeds in season, water crops and harvest when ready. Feed and breed livestock to gain additional Farming XP.",
 construction:"Build farm structures at the sawmill construction bench or expand your house with the Construction Hammer. Materials are consumed during building. Members earn XP; free players can use level 1 construction."
};
const titleCase=id=>String(id).replaceAll("_"," ").replace(/^./,x=>x.toUpperCase());
const list=x=>Array.isArray(x)?x:[];
const questName=id=>({fishermens_lost_rod:"Fishermen's Lost Rod",mayors_rat_problem:"Mayor's Rat Problem"})[id]??titleCase(id);
// questRequirements accepts IDs or {id,name}; it is a guide metadata extension, not a new gameplay gate.
export function guideQuests(def={},extra=[]){
 const result=new Map();for(const q of [...extra,...list(def.questRequirements),...list(def.requiredQuests)]){const id=typeof q==="string"?q:q?.id;if(typeof id==="string"&&id)result.set(id,{id,name:q?.name??questName(id)});}return [...result.values()];
}
export function skillGuide(game,skill,{plans={},upgradeCost=null,level=1}={}){
 const w=game.world??{},items=w.items??{},player=game.player??{},member=player.paidMembership===true,completed=new Set(player.completedQuests??[]),rows=[];
 const effective=skill==="construction"&&!member?1:level;
 const name=id=>items[id]?.name??titleCase(id),materialText=materials=>Object.entries(materials??{}).map(([id,n])=>name(id)+" ×"+n).join(" · ");
 const add=(id,label,required,group,def={},detail="",extraQuests=[],opts={})=>{
  const quests=guideQuests(def,extraQuests),needed=Math.max(1,Number(required)||1),members=opts.members??Boolean(def.paidRequired||def.memberOnly),missingQuests=quests.filter(q=>!completed.has(q.id)),reasons=[];
  if(effective<needed)reasons.push("Requires level "+needed);
  if(members&&!member)reasons.push("Paid membership required");
  for(const q of missingQuests)reasons.push("Complete "+q.name);
  rows.push({id,name:label,level:needed,group,icon:opts.icon??def.icon??"◆",iconAsset:opts.iconAsset??def.iconAsset,fishIconId:opts.fishIconId,detail,quests,members,unlocked:reasons.length===0,reasons});
 };
 const fisher=["fishermens_lost_rod"];
 for(const [id,item] of Object.entries(items)){
  const gear=skill==="ranged"&&isBow(item)?"rangedLevel":skill==="attack"&&!item.arcaneStaff&&!isBow(item)&&(item.toolType==="sword"||item.category==="Weapon"&&item.equipmentSlot==="sword")?"attackLevel":skill==="defense"&&item.category==="Armor"&&item.equipmentSlot?"defenseLevel":skill==="fishing"&&(item.toolType==="fishing_rod"||item.equipmentSlot?.startsWith("fishing_"))?"fishingLevel":null;
  if(gear)add("equip:"+id,item.name,item[gear]??1,"Equipment",item,"Equip this item."+ (skill==="fishing"?" Fishing itself also requires the fishing quest.":""));
 }
 if(skill==="woodcutting"||skill==="mining"){
  const defs=skill==="woodcutting"?w.treeTypes??{}:w.rockTypes??{};
  for(const [id,d] of Object.entries(defs))add("resource:"+id,d.name,d.requiredLevel,"Resources",d,"Produces "+name(d.dropItem)+" · "+(skill==="woodcutting"?d.woodcuttingXp:d.miningXp)+" base XP");
 }
 for(const [id,r] of Object.entries(w.recipes??{})){
  if(!r||!items[id]||(r.skill==="smelting"?"smithing":r.skill)!==skill)continue;
  const station=r.skill==="smelting"?"Smeltery":r.skill==="smithing"?"Blacksmith's anvil":"Craft menu";
  add("recipe:"+id,name(id),r.level,r.skill==="smelting"?"Smelting recipes":"Recipes",{...r,memberOnly:items[id].memberOnly},station+" · Makes "+r.quantity+" · "+r.xp+" base XP · Materials: "+list(r.ingredients).map(i=>name(i.id)+" ×"+i.quantity).join(", ")+(list(r.requires).length?" · Tools: "+r.requires.map(name).join(", "):""),[],{icon:items[id].icon,iconAsset:items[id].iconAsset});
 }
 if(skill==="magic"){
  add("spell:pulse","Staff strike",1,"Spells",{},"Swing a drawn staff up close without a spell or when you run out of runes.");
  for(const spell of Object.values(MAGIC_SPELLS))add("spell:"+spell.id,spell.name,spell.level,"Spells",spell,spell.description+" Requires a staff · "+spell.runes.map(r=>name(r.id)+" ×"+r.quantity).join(" + ")+(spell.range?" · "+spell.range+" tiles of reach":""));
 }
 if(skill==="arcane_crafting")for(const r of Object.values(ARCANE_RUNES)){
  add("rune:"+r.id,name(r.rune),r.level,"Rune altars",r,"At the "+r.name+" Altar · 1 Rune Essence makes 1 rune · "+r.xp+" base XP");
  for(const staff of altarUpgrades(items,r.id))add("attune:"+staff.id,name(staff.id),staff.level,"Staff attunement",r,"At the "+r.name+" Altar · "+name(staff.base)+" + "+staff.cost+" "+name(r.rune)+"s · "+staff.xp+" base XP");
 }
 if(skill==="fishing")add("activity:fishing","Unlock fishing",1,"Activities",{},"Speak to Old Fin in Willowfin Village.",fisher,{icon:"🎣"});
 if(skill==="fishing"||skill==="cooking")for(const [id,d] of Object.entries(w.life?.fish??{})){
  const fishing=skill==="fishing",item=items[fishing?d.raw:d.cooked]??{};
  const detail=fishing?((d.method??"rod")+" · "+(d.setup?.map(name).join(" + ")??(d.method==="fly"?"Feather":"No required attachments"))+" · ")+list(d.waterTypes).join(", ")+" · "+list(d.climates).join(", ")+" · "+list(d.seasons).join(", ")+" · "+list(d.periods).join(", ")+" · "+list(d.weather).join(", ")+" · "+d.xp+" base XP":"Cook "+name(d.raw)+" at a campfire · "+d.cookXp+" base XP · "+d.burn+"% burn chance at required level";
  add("fish:"+id,name(fishing?d.raw:d.cooked),fishing?d.level:d.cookLevel,fishing?"Fish":"Cooking recipes",d,detail,fishing?fisher:[],{icon:item.icon,iconAsset:item.iconAsset,fishIconId:fishing?d.raw:d.cooked});
 }
 if(skill==="cooking")for(const d of [...(w.life?.meals??[]),...(w.life?.basicCooking??[]),...(w.life?.seasonings??[])])add("meal:"+d.cooked,name(d.cooked),d.cookLevel,"Cooking recipes",d,d.ingredients.map(i=>name(i.id)+" ×"+i.quantity).join(" · ")+" · "+d.heal+(d.healOverTime?" HP/sec for "+d.healOverTime+"s":d.bites?" HP per bite · "+d.bites+" bites":" HP")+" · "+d.restoreStamina+" SP · "+d.burn+"% base burn",[],{icon:items[d.cooked]?.icon});
 if(skill==="firemaking")for(const [id,d] of Object.entries(w.life?.fire??{}))add("fuel:"+id,name(d.wood),d.level,"Fire fuels",d,"Burns for "+d.seconds+" seconds · "+d.xp+" base XP · Requires a tinderbox",[],{icon:items[d.wood]?.icon,iconAsset:items[d.wood]?.iconAsset});
 if(skill==="farming"){
  for(const [id,d] of Object.entries(w.life?.crop??{}))add("crop:"+id,d.name??name(id),d.level,"Crops",d,d.days+" watered days · "+list(d.seasons).join(", ")+" · "+d.xp+" base XP"+(d.store===false?" · Seeds may be found outside the general store":""),[],{icon:d.icon??items[id]?.icon,iconAsset:items[id]?.iconAsset});
  add("activity:wild-seed","Plant wild seeds",1,"Activities",{},"Grows a random seasonal crop, including crops above your normal planting level.",[],{icon:"🌱"});
  add("activity:livestock","Feed and breed livestock",1,"Activities",{},"Requires a completed animal building and appropriate food. Feeding grants 5 XP; a new baby grants 20 XP.",[],{icon:"🐔"});
 }
 if(skill==="construction"){
  for(const [id,d] of Object.entries(plans)){
   const room=d.requires?plans[d.requires]?.name??titleCase(d.requires):null;
   const condition=room?" · Build inside "+room:id==="secondfloor"?" · First floor only":id==="thirdfloor"?" · Second floor only":id==="balcony"?" · Upper floor, farm-facing south wall": "";
   add("plan:"+id,d.name,d.level,d.fixture?"Fixtures":d.room?"Rooms":"Farm buildings",d,"Materials: "+materialText(d.materials)+" · "+d.xp+" base XP"+condition,[],{members:d.level>1||d.paidRequired,icon:d.fixture?"▣":d.room?"⌂":"🔨"});
  }
  if(upgradeCost)for(const id of ["coop","barn","stable"])if(plans[id])for(const tier of [1,2]){
   const cost=upgradeCost({tier});add("upgrade:"+id+":"+tier,plans[id].name+" · Tier "+(tier+1),cost.level,"Capacity upgrades",cost,"Requires completed tier "+tier+" building · "+list(cost.materials).map(i=>name(i.id)+" ×"+i.quantity).join(", ")+" · "+cost.xp+" base XP",[],{members:cost.level>1,icon:"🔨"});
  }
 }
 rows.sort((a,b)=>a.level-b.level||a.group.localeCompare(b.group)||a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
 const benefit={attack:"Each level improves accuracy and contributes to combat level.",strength:"Every four Strength levels increase the base maximum hit by one (before other bonuses). No separate equipment level gates currently use Strength.",defense:"Each level improves defense; every 20 points of effective defense reduces incoming damage by one.",health:"Every Health level grants one maximum HP. There are no separate level-gated items for Health."}[skill]??"";
 return {skill,description:SKILL_DESCRIPTIONS[skill]??"Train this skill to improve its level.",level,effective,benefit,rows};
}
export const GUIDE_PAGE_SIZE=20;
export function guidePage(data,filter="all",page=0){
 const rows=data.rows.filter(r=>filter==="all"||filter==="unlocked"&&r.unlocked||filter==="locked"&&!r.unlocked);
 const pages=Math.max(1,Math.ceil(rows.length/GUIDE_PAGE_SIZE)),index=Math.min(pages-1,Math.max(0,page));
 return {rows:rows.slice(index*GUIDE_PAGE_SIZE,(index+1)*GUIDE_PAGE_SIZE),pages,index,total:rows.length};
}
const node=(tag,value,cls)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=value;if(cls)e.className=cls;return e;};
export class SkillGuidePanel{
 constructor(hud,provider){this.hud=hud;this.provider=provider;this.root=document.getElementById("skill-guide");this.overview=document.getElementById("skills-overview");this.back=document.getElementById("skill-guide-back");this.filter=document.getElementById("skill-guide-filter");this.prev=document.getElementById("skill-guide-prev");this.next=document.getElementById("skill-guide-next");this.back.onclick=()=>this.close();this.filter.onchange=()=>{this.page=0;this.render();};this.prev.onclick=()=>{this.page--;this.render();if(this.prev.disabled)this.next.focus();};this.next.onclick=()=>{this.page++;this.render();if(this.next.disabled)this.prev.focus();};document.getElementById("skills-dialog").addEventListener("close",()=>this.close(false));}
 get open(){return !this.root.hidden;}
 show(id){this.id=id;this.page=0;this.filter.value="all";this.overview.hidden=true;this.root.hidden=false;this.render();this.back.focus();}
 close(focus=true){if(!this.open)return false;this.root.hidden=true;this.overview.hidden=false;if(focus)this.hud.grid.querySelector('[data-skill-id="'+this.id+'"]')?.focus();return true;}
 render(){
  if(!this.open)return;const def=this.hud.definitions().find(d=>d.id===this.id);if(!def)return;
  const data=this.provider(this.id,this.hud.progressFor(def).level),pg=guidePage(data,this.filter.value,this.page);this.page=pg.index;
  this.root.querySelector("#skill-guide-name").textContent=def.icon+" "+def.name+" guide";
  this.root.querySelector("#skill-guide-description").textContent=data.description;
  this.root.querySelector("#skill-guide-level").textContent="Level "+data.level+(data.effective!==data.level?" · Usable level "+data.effective:"")+" · "+data.rows.filter(r=>r.unlocked).length+" / "+data.rows.length+" unlocks available";
  const benefit=this.root.querySelector("#skill-guide-benefit");benefit.hidden=!data.benefit;benefit.textContent=data.benefit;
  this.root.querySelector("#skill-guide-page").textContent="Page "+(pg.index+1)+" of "+pg.pages+" · "+pg.total+" entries";
  this.prev.disabled=pg.index===0;this.next.disabled=pg.index>=pg.pages-1;
  const rows=this.root.querySelector("#skill-guide-list");rows.replaceChildren();
  if(!pg.rows.length)rows.append(node("p",data.rows.length?"No unlocks match this filter.":"No discrete unlocks. See the level benefits above.","inventory-help"));
  for(const r of pg.rows){
   const li=node("li",undefined,"skill-unlock "+(r.unlocked?"skill-unlocked":"skill-locked"));li.tabIndex=0;
   const fishArt=r.fishIconId?fishItemIcon(r.fishIconId):null;const img=fishArt??(r.iconAsset?node("img"):node("span",r.icon,"skill-unlock-icon"));if(fishArt)img.classList.add("skill-unlock-icon");if(r.iconAsset&&!fishArt){img.className="skill-unlock-icon";img.src=itemArtUrl(r,import.meta.url);img.alt="";img.loading="lazy";img.onerror=()=>img.replaceWith(node("span",r.icon,"skill-unlock-icon"));}else img.setAttribute("aria-hidden","true");
   const body=node("div"),head=node("strong","Lv "+r.level+" · "+r.name),status=node("span",r.unlocked?"Unlocked":"Locked","skill-unlock-status");
   body.append(head,node("small",r.group+" · "+r.detail),node("small","Quest required: "+(r.quests.length?r.quests.map(q=>q.name).join(", "):"None")));
   if(r.members)body.append(node("small","Paid membership required"));
   if(r.reasons.length)body.append(node("small",r.reasons.join(" · "),"skill-unlock-reason"));
   li.append(img,body,status);rows.append(li);
  }
 }
}
