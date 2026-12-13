import {combatLevel} from "./monster-config.js";
import {SPECIALS} from "./enemy-specials.js";
import {validLootTable} from "./loot-tables.js";
import {SKILLS} from "./skills.js";
import {ABYSSAL_MODES} from "./mining-dungeon.js";
import {LAMP, LAMP_COOLDOWN, RAT_QUEST} from "./mayor-quest.js";
import {QUEST_ID} from "./fisher-quest.js";
import {bossShardCount, DUNGEON_SHARD_REWARDS} from "./stamina-shards.js";

const skillNames=Object.fromEntries(SKILLS.map(s=>[s.id,s.name]));
const baseQuests={[QUEST_ID]:"Fishermen’s Lost Rod",[RAT_QUEST]:"Mayor’s Rat Problem",abyssal_mines_clear:"Abyssal Mines Clear"};
const isExcludedDrop=(id,items)=>["broken_fishing_rod","repaired_fishing_rod"].includes(id)||items[id]?.status==="Legacy equipment";
const indexed=o=>Object.entries(o??{}).filter(([,v])=>v&&typeof v.name==="string");
const read=(o,id)=>o&&Object.hasOwn(o,id)?o[id]:undefined;
const words=id=>String(id??"").replace(/[_-]+/g," ").replace(/\b\w/g,c=>c.toUpperCase());
const itemName=(id,items)=>read(items,id)?.name??words(id);
const sortName=(a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id);
const percent=n=>n>0&&n<.01?"<0.01%":Number(n.toFixed(2))+"%";
const amount=(min,max)=>min===max?String(min):min+"–"+max;
const knownBossDungeon={rat_king:"rat-cellar",giant_slime:"slime-dungeon",abyssal_king:"mining-dungeon",maze_mole:"hedge-maze"};
const conditional=(c,names)=>c.kind==="skill"?(read(skillNames,c.id)??words(c.id))+" level "+c.level+"+": "Complete "+(read(names,c.id)??read(baseQuests,c.id)??words(c.id));
function lootTable(id,table,items,names){
 const filtered={...table,entries:(table.entries??[]).filter(e=>!isExcludedDrop(e.item,items))};
 const valid=validLootTable(id,filtered,items);
 const total=valid?filtered.entries.reduce((sum,e)=>sum+(!e.guaranteed?e.weight:0),0):0;
 return {kind:"loot",id,name:table.name,rolls:table.rolls,valid,rows:valid?filtered.entries.map(e=>({
  item:e.item,name:e.item?itemName(e.item,items):"No drop",
  quantity:e.item?amount(e.min,e.max):"—",
  rarity:e.guaranteed?"Guaranteed":table.rolls>0&&total?percent(100*e.weight/total)+" per roll":"Not rolled",
  requirements:e.conditions.map(c=>conditional(c,names))
 })):[]};
}
function encounterRewards(id,monster,items,table){
 const rows=[];
 const add=(item,quantity,rarity,requirements)=>{if(read(items,item))rows.push({item,name:itemName(item,items),quantity,rarity,requirements});};
 const extra={chicken:["raw_chicken"],cow:["raw_beef","cow_hide"]};
 for(const item of extra[id]??[]){
  if(!table?.rows.some(e=>e.item===item&&e.rarity==="Guaranteed"&&!e.requirements.length))
   add(item,"1","Guaranteed minimum",["Granted if this item was not already awarded by the loot table."]);
 }
 if(id==="giant_slime")add("broken_fishing_rod","1","Guaranteed if eligible",["Slime Burrow (Easy), during Fishermen’s Lost Rod, when neither rod is held or awaiting claim.","Replaces normal boss loot."]);
 if(id==="rat_king")add(LAMP,"1","Clear reward",["Rat Cellar (Easy), once every "+LAMP_COOLDOWN/60000+" minutes."]);
 if(id==="abyssal_king"){
  for(const item of ["kings_letter","abyssal_axolotl_token"])add(item,"1","First clear reward",["First Abyssal Mines clear (members)."]);
  for(const [mode,config] of Object.entries(ABYSSAL_MODES))add("coin",String(config.coins),"Clear reward",["Abyssal Mines ("+words(mode)+", members)."]);
 }
 const dungeon=knownBossDungeon[id];
 rows.push({name:"Stamina Shards",quantity:String(Math.min(12,Math.max(1,Math.ceil(monster.maxHealth/25)))),rarity:percent(100*Math.min(.35,.12+monster.maxHealth/1000))+" per kill",requirements:["Non-boss encounters, at base health. Granted directly, not as items."]});
 if(dungeon){
  rows.push({name:"Stamina Shards",quantity:String(bossShardCount(null,{maxHp:monster.maxHealth})),rarity:"Guaranteed",requirements:["When fought as a boss, at base health. Amount scales with health."]});
  for(const [mode,n] of Object.entries(DUNGEON_SHARD_REWARDS[dungeon]??{}))rows.push({name:"Stamina Shards",quantity:String(n),rarity:"Clear bonus",requirements:[words(dungeon.replace("slime-dungeon","slime-burrow").replace("mining-dungeon","abyssal-mines"))+" ("+words(mode)+")."]});
 }
 return rows;
}
export function buildMonsterWikiCatalog(world={},questNames={}){
 const items=world.items??{};
 const tables=indexed(world.lootTables).map(([id,t])=>lootTable(id,t,items,questNames)).sort(sortName);
 const byTable=new Map(tables.map(t=>[t.id,t]));
 const monsters=indexed({...world.monsters,...world.wikiMonsters}).filter(([id,m])=>!id.startsWith("deep_wiki_")||m.wikiProcedural).map(([id,m])=>{
  const table=byTable.get(m.lootTable);
  const rewards=m.wikiProcedural?(m.wikiRewards??[]):encounterRewards(id,m,items,table);
  const attacks=(m.specials??[]).map(key=>read(SPECIALS,key)?.name??words(key));
  if(m.jumpDamage)attacks.push("Boss slam");
  if(id==="maze_mole")attacks.push("Burrow");
  return {kind:"monster",id,name:m.wikiDisplayName??m.name,definition:m,level:combatLevel(m),table,rewards,attacks};
 }).sort(sortName);
 for(const table of tables)table.monsters=monsters.filter(m=>m.table===table).map(({id,name})=>({id,name}));
 return {monsters,tables};
}
const searchable=page=>[page.id,page.name,page.definition?.appearance,...(page.attacks??[]),page.table?.name,...(page.table?.rows??page.rows??[]).map(r=>r.name),...(page.rewards??[]).map(r=>r.name),...(page.monsters??[]).map(m=>m.name)].filter(Boolean).join(" ").replace(/[_-]/g," ").toLowerCase();

export function mountMonsterWikiCatalog(container,game,{canEdit,onEdit,onSimulate,questNames}={}){
 const doc=container.ownerDocument;
 const el=(tag,text,css)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(css)n.className=css;return n;};
 const btn=(label,action,css)=>{const b=el("button",label,css);b.type="button";b.addEventListener("click",action);return b;};
 const root=el("div",undefined,"rpg-monster-wiki"),toolbar=el("div",undefined,"monster-wiki-toolbar"),
  tabs=el("div",undefined,"monster-wiki-tabs"),searchLabel=el("label","Search catalogue", "monster-wiki-search"),
  input=el("input"),layout=el("div",undefined,"monster-wiki-layout"),
  side=el("div",undefined,"monster-wiki-sidebar"),status=el("p",undefined,"monster-wiki-count"),
  list=el("ul",undefined,"monster-wiki-list"),detail=el("article",undefined,"monster-wiki-detail");
 input.type="search";input.placeholder="Monster, item, or attack…";input.autocomplete="off";
 tabs.setAttribute("role","group");tabs.setAttribute("aria-label","Catalogue sections");status.setAttribute("role","status");
 list.setAttribute("aria-label","Matching entries");detail.tabIndex=-1;
 let kind="monster",query="",catalog,selected=null,buttons=new Map(),disposed=false;
 const selectedByKind={};
 const monsterTab=btn("Monsters",()=>switchKind("monster"));
 const lootTab=btn("Loot tables",()=>switchKind("loot"));
 tabs.append(monsterTab,lootTab);searchLabel.append(input);toolbar.append(tabs,searchLabel);
 side.append(status,list);layout.append(side,detail);root.append(toolbar,layout);container.replaceChildren(root);
 function switchKind(next, id){
  if(next===kind&&!id)return;
  kind=next;selected=id??selectedByKind[kind]??null;query="";input.value="";renderList();
  if(id)detail.focus();
 }
 function editButton(label,action){
  if(typeof onEdit!=="function"||!canEdit?.())return null;
  return btn(label,()=>{if(canEdit?.())onEdit(action);},"monster-wiki-edit");
 }
 function addRows(title, rows, note){
  detail.append(el("h4",title));
  if(note)detail.append(el("p",note,"monster-wiki-note"));
  if(!rows.length){detail.append(el("p","No entries to show.","monster-wiki-note"));return;}
  const t=el("table",undefined,"monster-wiki-drops"),caption=el("caption",title),thead=el("thead"),head=el("tr"),body=el("tbody");
  for(const title of ["Reward","Quantity","Rarity","Requirements"]){const th=el("th",title);th.scope="col";head.append(th);}
  thead.append(head);t.append(caption,thead,body);
  for(const d of rows){
   const row=el("tr"),name=el("th",d.name);name.scope="row";
   row.append(name,el("td",d.quantity),el("td",d.rarity),el("td",d.requirements.join(" ")||"None"));body.append(row);
  }
  detail.append(t);
 }
 function renderDetail(page){
  detail.replaceChildren();
  if(!page){detail.append(el("h3","No matching entries"),el("p","Try a shorter name, or clear the search."));return;}
  const title=el("div",undefined,"monster-wiki-title");
  title.append(el("h3",page.name));
  const actions=el("div",undefined,"monster-wiki-actions");
  if(!page.definition?.wikiProcedural||page.definition.wikiEditable){
   const edit=editButton(page.kind==="monster"?"Edit Monster":"Edit Loot Table",{kind:page.kind==="loot"?"table":page.kind,id:page.id,lootTableId:page.kind==="monster"?page.definition.lootTable:page.id});
   if(edit)actions.append(edit);
   if(page.kind==="monster"){
    const loot=editButton(page.table?"Edit Loot Table":"Add Loot Table",{kind:"loot",id:page.id,lootTableId:page.definition.lootTable});
    if(loot)actions.append(loot);
   }
  }
  if(actions.childElementCount)title.append(actions);detail.append(title);
  if(page.kind==="monster"){
   const m=page.definition,stats=el("dl",undefined,"monster-wiki-stats");
   for(const [label,n] of [["Combat level",page.level],["Health",m.maxHealth],["Attack",m.attack],["Strength",m.strength],["Defense",m.defense],["Base max hit",m.maxHit]]){
    if(Number.isFinite(n)){const item=el("div");item.append(el("dt",label),el("dd",String(n)));stats.append(item);}
   }
   if(typeof onSimulate==="function")detail.append(btn("Try in combat calculator",()=>onSimulate(m,page.id),"monster-wiki-link"));
   detail.append(el("p",(m.aggressive?"Aggressive":"Not normally aggressive")+" · "+words(m.appearance), "monster-wiki-subtitle"),stats,
    el("p",m.wikiDescription??"Base stats. Stats and rewards can vary by dungeon difficulty or encounter.", "monster-wiki-note"));
   if(page.attacks.length)detail.append(el("h4","Special attacks"),el("p",page.attacks.join(" · ")));
   if(page.table){
    const open=btn("Open loot table: "+page.table.name,()=>switchKind("loot",page.table.id),"monster-wiki-link");
    detail.append(open);writeLootRows(page.table);
   }else detail.append(el("h4","Loot rolls"),el("p","No loot table is assigned.","monster-wiki-note"));
   if(page.rewards.length)addRows("Other rewards",page.rewards);
  }else{
   const label=el("p",page.monsters.length?"Assigned monsters":"No monster currently uses this table.","monster-wiki-subtitle");
   detail.append(label);
   if(page.monsters.length){const links=el("div",undefined,"monster-wiki-links");for(const m of page.monsters)links.append(btn(m.name,()=>switchKind("monster",m.id),"monster-wiki-link"));detail.append(links);}
   writeLootRows(page);
  }
 }
 function writeLootRows(t){
  const note=t.valid?(t.rolls===0?"No weighted rolls. Guaranteed rows do not require a roll.":t.rolls+" weighted "+(t.rolls===1?"roll":"rolls")+". Percentages are per roll with all requirements met; the odds change when rows are ineligible. Guaranteed rows are separate."):"This table is not active because it contains invalid settings.";
  addRows("Loot rolls",t.rows,note);
 }
 function choose(page,focus){
  selected=page.id;selectedByKind[kind]=selected;
  for(const [id,b] of buttons)if(id===selected)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
  renderDetail(page);
  if(focus)detail.focus();
 }
 function renderList(){
  const pages=kind==="monster"?(catalog?.monsters??[]):(catalog?.tables??[]);
  const terms=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const shown=terms.length?pages.filter(p=>terms.every(term=>searchable(p).includes(term))):pages;
  const page=shown.find(p=>p.id===selected)??shown[0];
  monsterTab.setAttribute("aria-pressed",String(kind==="monster"));lootTab.setAttribute("aria-pressed",String(kind==="loot"));
  status.textContent=shown.length+" of "+pages.length+(kind==="monster"?" monsters":" loot tables");
  const oldScroll=list.scrollTop;
  buttons=new Map();list.replaceChildren(...shown.map(p=>{
   const item=el("li"),b=btn(p.name,()=>choose(p,true),"monster-wiki-entry");buttons.set(p.id,b);
   if(kind==="monster"&&Number.isFinite(p.level))b.append(el("small","Lvl "+p.level));
   item.append(b);return item;
  }));list.scrollTop=oldScroll;
  if(page)choose(page,false);else renderDetail(null);
 }
 input.addEventListener("input",()=>{query=input.value;list.scrollTop=0;renderList();});
 function refresh(){if(!disposed){catalog=buildMonsterWikiCatalog(game.world,questNames??game.world?.questNames);renderList();}}
 refresh();
 return {refresh,destroy(){disposed=true;root.remove();}};
}
