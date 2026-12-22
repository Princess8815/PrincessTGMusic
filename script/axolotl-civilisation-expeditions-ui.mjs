import {marchCountdown} from "./axolotl-civilisation-march-clock.mjs?v=production-cap-1";
import {createDungeonLoadouts,mountDungeonLoadouts} from "./axolotl-civilisation-dungeon-loadouts.mjs?v=production-cap-1";
import {mountAutoDungeonControl} from "./axolotl-civilisation-auto-dungeon-ui.mjs?v=auto-dungeon-reports-1";
import {quoteMarchFood} from "./axolotl-civilisation-march-food.mjs?v=production-cap-1";
import {parseMapCoordinates} from "./axolotl-civilisation-world-navigation.mjs?v=production-cap-1";
import {mountMapDrag} from "./axolotl-civilisation-map-drag.mjs?v=mobile-drag-1";
import {REPORT_TYPES,createReportLog,unreadReports,battleReportEvent,reportLocations} from "./axolotl-civilisation-reports.mjs?v=production-cap-1";
import {createCitySprite,cityTier} from "./axolotl-civilisation-city-art.mjs";
import {townHallLevel} from "./axolotl-civilisation-town-hall.mjs";
import {BARBARIAN_CITIES,isBarbarian} from "./axolotl-civilisation-barbarian-cities.mjs?v=production-cap-1";
import {DUNGEON_TILES,WORLD_SIZE,VECTOR_STEP,worldCity,battleTile,terrainAt,resourceTile,legacyResourceTile,TERRAIN_VERSION,marchQuote} from "./axolotl-civilisation-world-map.mjs?v=production-cap-1";
import {HEROES,HERO_IDS,heroStats,canLeadArmy} from "./axolotl-civilisation-heroes.mjs";
import {TROOPS} from "./axolotl-civilisation-training.mjs?v=production-cap-1";
import {DUNGEONS,DUNGEON_REGEN_MS,DUNGEON_ATTACK_RESET_MS,dungeonStatus,dungeonSiteStatus,expeditionSiteStatus,nearestDungeonSite,marchCapacity,lootCapacity,lootTotal} from "./axolotl-civilisation-expeditions.mjs?v=dungeon-hero-1";

const valleyIcons = {"forest":"🌲","hills":"⛰","desert":"▧","grassland":"🌾","lake":"≈","swamp":"🌿","plains":"◇"};
const valleyOutputs = {food:"Food",wood:"Wood",stone:"Stone",iron:"Iron"};
const lootOutputs={...valleyOutputs,gold:"Gold"};
const names = Object.fromEntries(TROOPS.map(t => [t.id,t.name]));
const fortNames = {trap:"Traps",abatis:"Abatis",archerTower:"Archer towers",rollingLog:"Rolling logs",trebuchet:"Trebuchets"};
const format = n => Number(n ?? 0).toLocaleString("en-US");
const rationLine=q=>q?.foodCost>0?" · "+format(q.foodCost)+" Food for travel":"";
const foodBlock=q=>q?.foodAllowed===false?"Need "+format(q.foodShort)+" more Food for this march.":"";
const positive = (dict,names={}) => Object.entries(dict ?? {}).filter(([,value])=>value>0).map(([key,value])=>format(value)+" "+(names[key] ?? key)).join(" · ");
const secondsLabel = ms => {
  let seconds=Math.max(0,Math.ceil(ms/1000));
  const mins=Math.floor(seconds/60);
  return mins ? mins+"m "+seconds%60+"s" : seconds+"s";
};
const restockClock=ms=>{
  const seconds=Math.ceil(ms/1000);
  return Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
};
const DUNGEON_TRACKER_PREF="ptg-civ:dungeon-tracker:1";
export function trackedDungeonCountdown(state,now,level){
  const stage=DUNGEONS.find(row=>row.level===level);
  const tile=DUNGEON_TILES.find(row=>row.level===level);
  if(!stage||!tile)return null;
  const status=dungeonSiteStatus(state,tile,now);
  return status.unlocked&&status.resetAt>now?{level,name:stage.name,label:restockClock(status.resetAt-now)}:null;
}
const count = roster => Object.values(roster ?? {}).reduce((sum,n)=>sum+n,0);
const localBound=n=>Math.max(5,Math.min(WORLD_SIZE-6,n));
const coord=tile=>tile.x+", "+tile.y;
export function scoutableMapCity(site){
  return !!site&&(isBarbarian(site)||["rival-city","ancient-city","abandoned-city"].includes(site.kind));
}
export function scoutReportEvent(event,cityId){
  if((event?.type!=="scoutAttack"&&event?.type!=="scoutDefense")||event.cityId!==cityId)return null;
  return {id:"solo:"+event.id,type:event.type==="scoutAttack"?"attack":"defense",at:event.at,title:event.message,
    detail:event.detail??"",...reportLocations(event,{covert:event.type==="scoutDefense"}),facts:Array.isArray(event.facts)?event.facts.map(fact=>({label:fact?.label,value:fact?.value==null?"":String(fact.value)})):[]};
}
const coarseCounts=[25,100,250,500,1_000,2_500,5_000,10_000,25_000,50_000,100_000];
export function incomingMarchIntel(order){
  const level=Number.isInteger(order?.observerLevel)?order.observerLevel:0;
  if(level<5)return {strength:"Troop strength unknown (Observation Tower 5 needed)."};
  const size=count(order?.troops);
  if(level<10){
    if(typeof order.strength==="string")return {strength:"Estimated hostile troops: "+order.strength+"."};
    const next=coarseCounts.findIndex(n=>size<n);
    const range=next===0?"fewer than 25":next<0?"100,000 or more":format(coarseCounts[next-1])+"–"+format(coarseCounts[next]-1);
    return {strength:"Estimated hostile troops: "+range+"."};
  }
  return {strength:"Hostile troops: "+format(size)+".",composition:positive(order?.troops,names)||"None",
    ...(count(order?.support)?{support:"Allied reinforcements: "+format(count(order.support))+" ("+positive(order.support,names)+")."}:{})};
}
export function marchGroups(raw){
  const group=value=>Array.isArray(value)?value.filter(row=>row&&typeof row==="object"):[];
  return {outgoing:group(raw?.outgoing),returning:group(raw?.returning),
    incoming:group(raw?.incoming).filter(row=>!row.covert&&!["scout","spy"].includes(row.kind))};
}
export function raidLootFact(event){
  const stock=event?.lootByResource;
  if(stock&&typeof stock==="object"&&!Array.isArray(stock)){
    return {label:"Supplies plundered",value:Object.keys(lootOutputs).filter(id=>Number.isFinite(stock[id])&&stock[id]>0)
      .map(id=>format(stock[id])+" "+lootOutputs[id]).join(" · ")||"None"};
  }
  return Number.isFinite(event?.loot)?{label:"Supplies plundered",value:format(event.loot)+" total (resource breakdown not recorded)."}:null;
}
const routeValley=route=>{const from={worldX:route.fromX,worldY:route.fromY};return (route.terrainVersion===TERRAIN_VERSION?resourceTile(route.toX,route.toY,from):legacyResourceTile(route.toX,route.toY,from))??resourceTile(route.toX,route.toY,from);};

export function mountExpeditions(root,{send,onView,cityTile,canSend,reportsKey,reportsStorage,gatherResource,quoteResource,ownedCities,ownCityShipment,conquestSlot,soloReports,rivalCities,fightRival,rivalQuote,heroAway,heroName,allMarches,quoteSettlement,sendSettlement,scoutAncient,scoutAbandoned,quoteScout,sendScout,valleyFor,valleyStamp,marchBlocker,chargeMarchFood=false,eventDate=at=>at,autoDungeon,loadoutScope}={}) {
  const nav=root.querySelector("[data-civ-world]") ?? root.ownerDocument.querySelector("[data-civ-world-header] [data-civ-world]");
  const toolbar=nav?.closest("[data-civ-world-header]");
  const measure=()=>{if(toolbar)root.ownerDocument.body.style.setProperty("--civ-toolbar-height",toolbar.offsetHeight+"px");};
  if(toolbar) {
    measure();
    if(globalThis.ResizeObserver) new ResizeObserver(measure).observe(toolbar);
  }
  const panels=Object.fromEntries([...root.querySelectorAll("[data-civ-view-panel]")].map(el=>[el.dataset.civViewPanel,el]));
  if(!nav || !panels.city || !panels.map || !panels.dungeon) return {render(){},setView(){}};
  const document=root.ownerDocument;
  const el=(tag,className,copy)=>{
    const node=document.createElement(tag);
    if(className) node.className=className;
    if(copy!==undefined) node.textContent=copy;
    return node;
  };
  const txt=(node,value)=>{if(node.textContent!==value) node.textContent=value;};
  const button=(copy,className)=>{
    const node=el("button",className??"civ-exp-button",copy);
    node.classList.add("ptg-theme-exempt");
    node.type="button";
    return node;
  };
  const tabs=[...nav.querySelectorAll("[data-civ-view]")];
  const reportTab=tabs.find(tab=>tab.dataset.civView==="reports");
  const restockBadge=nav.querySelector("[data-dungeon-restock]");
  let trackedLevel=null;
  try{
    const saved=Number(document.defaultView?.localStorage.getItem(DUNGEON_TRACKER_PREF));
    if(DUNGEONS.some(stage=>stage.level===saved))trackedLevel=saved;
  }catch{/* Tracking still works for this session. */}
  const reportLog=createReportLog({getScope:reportsKey,getStorage:reportsStorage??(()=>document.defaultView?.localStorage)});
  let view="city", selected=DUNGEONS[0]?.level ?? 1, state, currentTime, error="", raidCity=null;
  const form=el("form","civ-exp-card civ-exp-order");
  const fields=new Map();
  for(const troop of TROOPS) {
    const label=el("label","civ-exp-unit");
    const name=el("span","",troop.name);
    const available=el("small","");
    const input=el("input");
    input.dataset.dungeonUnit=troop.id;
    input.type="number"; input.min="0"; input.step="1"; input.value="0"; input.inputMode="numeric";
    label.append(name,input,available);
    fields.set(troop.id,{label,input,available});
  }
  const stageList=el("div","civ-exp-levels");
  const stageButtons=new Map(DUNGEONS.map(stage=>{
    const control=button("", "civ-exp-level");
    const label=el("strong","",stage.level+". "+stage.name);
    const status=el("small");
    control.append(label,status);
    control.addEventListener("click",()=>{
      selected=stage.level; error=""; update();
    });
    stageList.append(control);
    return [stage.level,{control,status}];
  }));
  stageList.setAttribute("role","group");
  stageList.setAttribute("aria-label","Dungeon levels");
  const stageCard=el("section","civ-exp-card civ-exp-encounter");
  const heading=el("h2");
  const description=el("p","civ-exp-lede");
  const gate=el("p","civ-exp-status");
  const guards=el("p");
  const defenses=el("p");
  const research=el("p");
  const loot=el("p");
  const clearCount=el("p","civ-exp-muted");
  const locate=button("Show dungeon site on map");
  const track=button("Track restock on Dungeon tab"), trackerHint=el("p","civ-exp-muted");
  track.dataset.dungeonTrack="";
  trackerHint.dataset.dungeonTracking="";
  track.addEventListener("click",()=>{
    if(!state||raidCity||track.disabled)return;
    trackedLevel=trackedLevel===selected?null:selected;
    try{
      const storage=document.defaultView?.localStorage;
      if(trackedLevel===null)storage?.removeItem(DUNGEON_TRACKER_PREF);
      else storage?.setItem(DUNGEON_TRACKER_PREF,String(trackedLevel));
    }catch{/* Tracking still works for this session. */}
    update();
  });
  locate.addEventListener("click",()=>{
    const site=nearestDungeonSite(state,selected,currentTime,cityTile?.());
    if(!site)return;
    selectedSite=site;directory.value=site.id;
    center={x:localBound(site.x),y:localBound(site.y)};
    setView("map",true);openTilePopup();
  });
  stageCard.append(heading,description,gate,guards,defenses,research,loot,clearCount,locate,track,trackerHint);
  const unitList=el("div","civ-exp-units");
  for (const row of fields.values()) unitList.append(row.label);
  const heroPicker=el("label","civ-exp-hero","Commander (optional) ");
  const heroSelect=el("select");heroSelect.dataset.dungeonCommander="";
  heroPicker.append(heroSelect);
  const commanderHint=el("p","civ-exp-muted");
  const refreshCommanders=(picker,select,shown=true,always=false)=>{
    const eligible=HERO_IDS.filter(id=>canLeadArmy(state,id)&&!heroAway?.(id));
    const key=eligible.map(id=>id+":"+heroStats(state,id).level+":"+(heroName?.(id)??HEROES[id].name)).join(",");
    if(select.dataset.roster!==key){
      const prior=select.value;
      select.replaceChildren(...["",...eligible].map(id=>{
        const option=el("option","",id?(heroName?.(id)??HEROES[id].name)+" (Lv "+heroStats(state,id).level+")":"No hero");
        option.value=id;return option;
      }));
      if(eligible.includes(prior))select.value=prior;
      select.dataset.roster=key;
    }
    picker.hidden=!shown||!always&&!eligible.length;
    select.title=eligible.length?"Choose an idle hero from this city.":"Hire a hero or release one from mayor duty; heroes on marches must return first.";
    if(!shown)select.value="";
    select.disabled=picker.hidden||!eligible.length||canSend?.()===false;
  };
  const total=el("p","civ-exp-order-total");
  const travel=el("p","civ-exp-muted");
  const projectedCargo=el("p","civ-exp-muted");
  const tip=el("p","civ-exp-muted","Each dungeon level has one site. Dungeon marches take 1 minute each way; Barbarian travel still depends on distance and troop speed.");
  const formFooter=el("div","civ-exp-actions");
  const reset=button("Clear selection");
  reset.dataset.dungeonClear="";
  reset.addEventListener("click",()=>{
    for(const {input} of fields.values()) input.value="0";
    heroSelect.value="";error="";update();
  });
  const loadouts=createDungeonLoadouts({getStorage:()=>document.defaultView?.localStorage,scope:loadoutScope});
  const presets=mountDungeonLoadouts({el,button,fields,model:loadouts,update:()=>{error="";update();}});
  let sending=false;
  const dispatch=button("Send army","civ-exp-button civ-exp-primary");
  dispatch.type="submit";
  formFooter.append(reset,dispatch);
  const validation=el("p","civ-exp-muted");
  validation.setAttribute("aria-live","polite");
  form.append(el("h2","","Assemble your army"),tip,heroPicker,commanderHint,presets.box,unitList,total,projectedCargo,travel,validation,formFooter);
  const autoControl=mountAutoDungeonControl(form,autoDungeon);
  form.addEventListener("input",()=>{error="";update();});
  heroSelect.addEventListener("change",()=>{error="";update();});
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    if(dispatch.disabled||sending||event.submitter&&event.submitter!==dispatch)return;
    const troops=picked(), hero=heroSelect.value;
    const tile=raidCity??nearestDungeonSite(state,selected,currentTime,cityTile?.());
    const before=[...fields.values()].map(({input})=>[input,input.value]);
    sending=true;update();
    let accepted=false;
    try{accepted=!!tile&&await send?.(tile.level,troops,hero,tile);}
    catch{accepted=false;}
    finally{sending=false;}
    if(accepted){
      if(tile.kind==="dungeon")loadouts.remember(troops);
      error="";
      if(before.every(([input,value])=>value===input.value)&&heroSelect.value===hero){
        heroSelect.value="";for(const {input} of fields.values())input.value="0";
      }
    }else error="The army could not leave. Check your troops and try again.";
    update();
  });
  const marchStatus=el("p","civ-exp-banner");
  const results=el("section","civ-exp-card civ-exp-results");
  results.hidden=true;
  const resultTitle=el("h2");
  const resultLand=el("p");
  const resultReturned=el("p");
  const resultLosses=el("p"),resultWounded=el("p");
  const heroResult=el("p"), resultTime=el("p","civ-exp-muted"), cargoSummary=el("p"), walls=el("p");
  const own=el("div"), enemy=el("div"), enemyBefore=el("p"), enemyAfter=el("p"), playerBefore=el("p");
  own.append(el("h3","","Your army"),playerBefore,resultReturned,resultLosses,resultWounded);
  enemy.append(el("h3","","Defenders"),enemyBefore,enemyAfter,walls);
  const armies=el("div","civ-report-armies");
  armies.append(own,enemy);
  results.append(el("span","civ-exp-eyebrow","Latest battle report"),resultTitle,resultTime,armies,resultLand,cargoSummary,heroResult);
  const layout=el("div","civ-exp-layout");
  layout.append(stageCard,form);
  const dungeonContent=el("div","civ-exp-content");
  const dungeonIntro=el("div","civ-exp-intro");
  const restockRule="Sites reset "+DUNGEON_ATTACK_RESET_MS/3_600_000+" hour after the last attack, or "+DUNGEON_REGEN_MS/60_000+" minutes after being fully looted.";
  dungeonIntro.append(el("span","civ-exp-eyebrow","Expeditions"),el("h1","","Dungeon"),el("p","","Clear increasingly defended levels to bring home loot. You can attack again while loot remains. "+restockRule));
  dungeonContent.append(dungeonIntro,stageList,marchStatus,layout,results);
  (panels.dungeon.querySelector("[data-dungeon-workspace]")??panels.dungeon).append(dungeonContent);
  const mapContent=el("div","civ-exp-content");
  const mapIntro=el("div","civ-exp-intro");
  mapIntro.append(el("span","civ-exp-eyebrow","Server 1 · Solo"),el("h1","","World map"),
    el("p","","Drag to explore or jump to world coordinates. Select any tile to see what’s there."));
  const mapBox=el("div","civ-exp-card civ-exp-mapcard"), mapLegend=el("div","civ-exp-map-legend");
  const mapPosition=el("p"), mapGrid=el("div","civ-exp-world-grid");
  mapGrid.setAttribute("role","group");mapGrid.setAttribute("aria-label","Visible world tiles");
  const lookup=el("form","civ-map-coordinate-search");
  const coordLabel=el("label","","Coordinates"), coordInput=el("input"), coordStatus=el("small","");
  coordLabel.append(coordInput);
  coordInput.type="text";coordInput.placeholder="X, Y";coordInput.autocomplete="off";
  coordInput.setAttribute("aria-describedby","civ-world-coord-status");
  coordStatus.id="civ-world-coord-status";coordStatus.setAttribute("role","status");
  const goTo=button("Go");goTo.type="submit";lookup.append(coordLabel,goTo,coordStatus);
  txt(coordStatus,"Each coordinate: 0–"+(WORLD_SIZE-1));
  lookup.addEventListener("submit",event=>{
    event.preventDefault();
    const point=parseMapCoordinates(coordInput.value);
    coordInput.setAttribute("aria-invalid",String(!point));
    if(!point){txt(coordStatus,"Enter two coordinates from 0 to "+(WORLD_SIZE-1)+", like 82, 105.");return;}
    txt(coordStatus,"Showing "+coord(point)+".");
    panToCoordinates(point);
  });
  const directory=el("select");directory.setAttribute("aria-label","Find a dungeon");
  const blank=el("option","","Find a dungeon");blank.value="";directory.append(blank);
  const dungeonGroup=el("optgroup");dungeonGroup.label="Dungeons";
  for(const tile of [...DUNGEON_TILES].sort((a,b)=>a.level-b.level)){
    const details=DUNGEONS[tile.level-1];
    const option=el("option","","Level "+tile.level+" · "+details.name);
    option.value=tile.id;dungeonGroup.append(option);
  }
  directory.append(dungeonGroup);
  let center=null,lastMap="",selectedSite=null;
  const boundMapPoint=point=>({x:localBound(point.x),y:localBound(point.y)});
  const size=11;
  const compass=el("div","civ-exp-compass");
  for(const [label,dx,dy] of [["◀",-1,0],["▲",0,-1],["▼",0,1],["▶",1,0],["Home",0,0]]){
    const pan=button(label);
    pan.setAttribute("aria-label",dx<0?"Pan west":dx>0?"Pan east":dy<0?"Pan north":dy>0?"Pan south":"Center on city");
    pan.addEventListener("click",()=>{
      center=dx||dy?{x:localBound(center.x+dx*VECTOR_STEP),y:localBound(center.y+dy*VECTOR_STEP)}:boundMapPoint(worldCity(cityTile?.()));
      closeTilePopup();selectedSite=null;directory.value="";updateMap();
    });compass.append(pan);
  }
  const inspector=el("section","civ-exp-site-info civ-map-tile-popup"),siteDetails=el("p");
  const popupTitle=el("h2", "", "Map tile"), popupClose=button("Close", "civ-exp-button civ-map-tile-close");
  const popupTop=el("header","civ-map-tile-top");popupTop.append(popupTitle,popupClose);
  popupTitle.id="civ-map-tile-title";inspector.setAttribute("role","dialog");inspector.setAttribute("aria-labelledby",popupTitle.id);
  inspector.setAttribute("popover","manual");inspector.hidden=true;
  const popupScores=el("p","civ-map-tile-scores");popupScores.hidden=true;
  const popupActions=el("div","civ-map-tile-actions");
  const attackTile=button("Attack"), scoutTile=button("Scout");
  attackTile.setAttribute("aria-expanded","false");scoutTile.setAttribute("aria-expanded","false");
  const transferTile=button("Transfer"),reinforceTile=button("Reinforce");
  for(const [control,kind] of [[transferTile,"transport"],[reinforceTile,"reinforce"]]){
    control.dataset.cityShipmentMode=kind;control.hidden=true;control.addEventListener("click",()=>{
      if(control.hidden||control.disabled||selectedSite?.kind!=="owned-city")return;
      const site=selectedSite;
      closeTilePopup();ownCityShipment?.(site,kind);
    });
  }
  popupActions.append(attackTile,scoutTile,transferTile,reinforceTile);
  let popupPoint=null,popupTile=null,popupMode="";
  const viewport=root.ownerDocument.defaultView;
  const popupIsOpen=()=>!inspector.hidden;
  function placePopup(){
    if(!popupPoint||!popupIsOpen())return;
    const box=inspector.getBoundingClientRect(), width=root.ownerDocument.documentElement.clientWidth,height=root.ownerDocument.documentElement.clientHeight;
    const margin=8, gap=8;
    const x=Math.max(margin,Math.min(width-box.width-margin,popupPoint.x+gap));
    const y=Math.max(margin,Math.min(height-box.height-margin,popupPoint.y+gap+box.height<=height-margin?popupPoint.y+gap:popupPoint.y-box.height-gap));
    const left=x+"px",top=y+"px";
    if(inspector.style.left!==left)inspector.style.left=left;
    if(inspector.style.top!==top)inspector.style.top=top;
  }
  function closeTilePopup(focus=false){
    if(!popupIsOpen())return;
    if(inspector.matches?.(":popover-open"))inspector.hidePopover?.();
    inspector.hidden=true;popupPoint=null;popupMode="";
    if(focus){
      const trigger=popupTile&&mapGrid.querySelector('[data-world-x="'+popupTile.x+'"][data-world-y="'+popupTile.y+'"]');
      (trigger??coordInput).focus({preventScroll:true});
    }
  }
  function openTilePopup(event=null,anchor=null){
    if(view!=="map"||!selectedSite)return;
    popupTile={x:selectedSite.x,y:selectedSite.y};
    const origin=anchor??mapGrid.querySelector('[data-world-x="'+popupTile.x+'"][data-world-y="'+popupTile.y+'"]')??mapGrid;
    const rect=origin.getBoundingClientRect();
    popupPoint=event?.detail>0?{x:event.clientX,y:event.clientY}:{x:rect.left+rect.width/2,y:rect.top+rect.height/2};
    popupMode="";mapHero.value="";inspector.hidden=false;
    if(inspector.showPopover&&!inspector.matches(":popover-open"))inspector.showPopover();
    updateMap();placePopup();
    if(event?.detail===0)popupClose.focus({preventScroll:true});
  }
  popupClose.addEventListener("click",()=>closeTilePopup(true));
  root.ownerDocument.addEventListener("pointerdown",event=>{
    if(popupIsOpen()&&!inspector.contains(event.target)&&!mapGrid.contains(event.target))closeTilePopup();
  },true);
  viewport?.addEventListener("resize",placePopup,{passive:true});
  panels.map.addEventListener("scroll",()=>closeTilePopup(),{passive:true});
  attackTile.addEventListener("click",()=>{popupMode=popupMode==="attack"?"":"attack";updateMap();if(popupMode)gatherForm.querySelector("input:not([disabled])")?.focus({preventScroll:true});});
  scoutTile.addEventListener("click",()=>{popupMode=popupMode==="scout"?"":"scout";updateMap();if(popupMode)scoutForm.querySelector("input:not([disabled])")?.focus({preventScroll:true});});
  const openLevel=button("Open this dungeon level");
  const mapRaid=el("div","civ-exp-map-raid");
  const closeRaid=button("Close attack planner");
  mapRaid.hidden=true;mapRaid.append(closeRaid);
  function returnRaidLayout(){
    raidCity=null;mapRaid.hidden=true;dungeonContent.append(marchStatus,layout,results);
  }
  closeRaid.addEventListener("click",()=>{returnRaidLayout();openTilePopup();openLevel.focus({preventScroll:true});});
  openLevel.addEventListener("click",()=>{
    if(!selectedSite)return;
    if(isBarbarian(selectedSite)){
      raidCity=selectedSite;error="";closeTilePopup();
      mapRaid.append(marchStatus,layout,results);mapRaid.hidden=false;
      update();mapRaid.scrollIntoView({block:"nearest"});closeRaid.focus({preventScroll:true});
    }else{selected=selectedSite.level;setView("dungeon",true);}
  });
  const gatherForm=el("form","civ-exp-gather");gatherForm.hidden=true;
  const gatherUnits=el("div","civ-exp-units civ-exp-gather-units");
  const resourceInputs=new Map(TROOPS.map(troop=>{
    const label=el("label","civ-exp-unit",troop.name);
    const input=el("input");input.type="number";input.min="0";input.step="1";input.value="0";input.inputMode="numeric";
    const available=el("small");label.append(input,available);gatherUnits.append(label);return [troop.id,{label,input,available}];
  }));
  const mapHeroLabel=el("label","civ-exp-hero","Commander "),mapHero=el("select");
  mapHero.setAttribute("data-attack-commander","");mapHeroLabel.append(mapHero);
  const gatherHint=el("p","civ-exp-muted");
  const gatherButton=button("Send gathering team","civ-exp-button civ-exp-primary");gatherButton.type="submit";
  const gatherReset=button("Clear team");
  const gatherActions=el("div","civ-exp-actions");gatherActions.append(gatherReset,gatherButton);
  let gatherError="";
  const resourceTeam=()=>Object.fromEntries([...resourceInputs].flatMap(([id,{input}])=>Number(input.value)>0?[[id,Number(input.value)]]:[]));
  function clearGatherTeam(){
    for(const {input} of resourceInputs.values())input.value="0";mapHero.value="";gatherError="";
  }
  gatherReset.addEventListener("click",()=>{clearGatherTeam();updateMap();});
  gatherForm.addEventListener("input",()=>{gatherError="";updateMap();});
  gatherForm.addEventListener("submit",event=>{
    event.preventDefault();
    if(gatherButton.disabled||!selectedSite)return;
    const sendTeam=selectedSite.kind==="rival-city"||selectedSite.valley&&!selectedSite.valley.holding?.owner?fightRival:gatherResource;
    if(sendTeam?.(selectedSite,resourceTeam(),sendTeam===fightRival?mapHero.value:"")){clearGatherTeam();closeTilePopup(true);}
    else gatherError="Could not send the team. Check whether your troops are available.";
    updateMap();
  });
  const gatherHeading=el("h2","","Gather resources"), gatherDescription=el("p","civ-exp-muted","");
  gatherForm.append(gatherHeading,gatherDescription,mapHeroLabel,gatherUnits,gatherHint,gatherActions);
  const flagLabel={neutral:"Neutral",ally:"Ally",enemy:"Enemy",barbarian:"Barbarian city",dungeon:"Dungeon",ancient:"Ancient city",capital:"Ancient Capital"};
  const makeFlag=kind=>{
    const flag=el("span","civ-map-flag");flag.dataset.mapFlag=kind;flag.setAttribute("aria-hidden","true");return flag;
  };
  const flagKey=el("ul","civ-map-flag-key");flagKey.setAttribute("aria-label","Map flags");
  for(const [kind,label] of Object.entries(flagLabel)){
    const entry=el("li","");entry.append(makeFlag(kind),el("span","",label));flagKey.append(entry);
  }
  const captureStatus=el("p","civ-exp-muted");captureStatus.hidden=true;
  const settleBox=el("section","civ-exp-gather");
  const settleDetails=el("p","civ-exp-muted");
  const settleButton=button("Send settlers","civ-exp-button civ-exp-primary");
  settleBox.append(el("h2","","Found a city"),el("p","","250 Workers and 10,000 of each resource, including Gold. The new city keeps 5,000 of each. Requires an open city slot."),settleDetails,settleButton);
  settleButton.addEventListener("click",()=>{
    if(!settleButton.disabled&&selectedSite?.type==="plains"){if(sendSettlement?.(selectedSite))closeTilePopup(true);updateMap();}
  });
  const scoutingEnabled=typeof quoteScout==="function"&&typeof sendScout==="function";
  const scoutForm=el("form","civ-exp-gather");scoutForm.hidden=true;scoutForm.dataset.civScoutForm="";
  const scoutHeading=el("h2","","Spy mission"),scoutHint=el("p","civ-exp-muted");
  scoutHint.setAttribute("role","status");
  const scoutCount=el("input"),scoutLabel=el("label","civ-exp-unit","Scouts to send"),scoutAvailable=el("small");
  scoutCount.type="number";scoutCount.min="1";scoutCount.step="1";scoutCount.value="1";scoutCount.inputMode="numeric";scoutCount.required=true;
  const scoutButton=button("Send Spy Mission","civ-exp-button civ-exp-primary");scoutButton.type="submit";
  scoutLabel.append(scoutCount,scoutAvailable);
  scoutForm.append(scoutHeading,el("p","civ-exp-muted","Send Scouts only. A successful mission files its findings under Reports."),scoutLabel,scoutHint,scoutButton);
  let scoutKey="",scoutError="";
  function drawScout(home){
    const key=scoutingEnabled&&(scoutableMapCity(selectedSite)||selectedSite?.kind==="resource"&&!selectedSite?.valley?.holding?.owner)&&coord(selectedSite)!==coord(home)
      ?selectedSite.id+":"+coord(selectedSite):"";
    if(scoutKey!==key){scoutKey=key;scoutCount.value="1";scoutError="";}
    scoutForm.hidden=!key;
    if(!key)return;
    const qty=Number(scoutCount.value), valid=Number.isSafeInteger(qty)&&qty>0;
    const q=quoteScout(selectedSite,valid?qty:1);
    const available=Math.max(0,Math.floor(Number(state.troops?.scout)||0));
    const quotedMax=q?.maxQty??q?.maxScouts??q?.max??q?.available;
    const max=Math.min(available,Number.isSafeInteger(quotedMax)&&quotedMax>=0?quotedMax:available);
    scoutCount.max=String(max);scoutCount.disabled=!max;
    txt(scoutAvailable,format(available)+" available · "+format(max)+" max for this march");
    const blocker=canSend?.()===false?(marchBlocker?.()||"Finish your active march or save first."):
      !available?"Train Scouts before sending a scouting mission.":
      !valid?"Choose a whole number of Scouts.":q?.allowed===false?(q.reason||q.requirements?.[0]||"This scouting mission is unavailable."):
      !max||qty>max?"Choose a quantity within the scouting limit.":!q?"Scouts cannot reach this tile.":"";
    scoutButton.disabled=!!blocker;
    const travel=Number.isFinite(q?.travelMs)?secondsLabel(q.travelMs)+" each way":"";
    txt(scoutHint,scoutError||(blocker?(q?.foodAllowed===false?blocker+ rationLine(q):blocker):travel+rationLine(q)));
  }
  scoutCount.addEventListener("input",()=>{scoutError="";updateMap();});
  scoutForm.addEventListener("submit",event=>{
    event.preventDefault();
    if(scoutForm.hidden||scoutButton.disabled||!(scoutableMapCity(selectedSite)||selectedSite?.kind==="resource"&&!selectedSite?.valley?.holding?.owner))return;
    const quantity=Number(scoutCount.value);
    if(!Number.isSafeInteger(quantity)||quantity<1||quantity>Number(scoutCount.max)||canSend?.()===false)return;
    if(sendScout(selectedSite,quantity)){scoutCount.value="1";scoutError="";closeTilePopup(true);}
    else scoutError="Could not send Scouts. Check your available Scouts and active marches.";
    updateMap();
  });
  inspector.append(popupTop,siteDetails,popupScores,popupActions,openLevel,captureStatus,scoutForm,gatherForm,settleBox);
  directory.addEventListener("change",()=>{
    selectedSite=DUNGEON_TILES.find(site=>site.id===directory.value)??null;
    clearGatherTeam();
    if(selectedSite)center={x:localBound(selectedSite.x),y:localBound(selectedSite.y)};
    updateMap();
    if(selectedSite)openTilePopup();else closeTilePopup();
  });
  mountMapDrag(mapGrid,{
    getStep:()=>({x:mapGrid.clientWidth/size,y:mapGrid.clientHeight/size}),
    onDragStart:()=>closeTilePopup(),
    pan(dx,dy){
      if(!center)return false;
      const next={x:localBound(center.x+dx),y:localBound(center.y+dy)};
      if(next.x===center.x&&next.y===center.y)return false;
      center=next;updateMap();return true;
    },
  });
  mapLegend.append(compass,directory,lookup,mapPosition);
  if(rivalCities)mapLegend.append(flagKey);
  const mapStage=el("div","civ-map-board-stage");
  mapStage.append(mapGrid);
  mapBox.append(mapLegend,mapStage,inspector);
  mapContent.append(mapIntro,mapBox,mapRaid);(panels.map.querySelector("[data-queue-workspace]")??panels.map).append(mapContent);

  const reportIntro=el("header","civ-exp-intro");
  reportIntro.append(el("span","civ-exp-eyebrow","Army activity"),el("h1","","Reports"),
    el("p","","Track your armies on the way out and back, and review your latest battle."));
  const reportsContent=el("div","civ-exp-content");
  const movements=el("section","civ-exp-card civ-reports-movements");
  const movementHeading=el("h2","","Marches across all cities"), movementTabs=el("div","civ-march-tabs");
  movementTabs.setAttribute("role","tablist");movementTabs.setAttribute("aria-label","Army movements");
  movements.append(movementHeading,movementTabs);
  const directions=["outgoing","returning","incoming"];
  const movementTitle={outgoing:"Outgoing",returning:"Returning",incoming:"Incoming"};
  const movementEmpty={outgoing:"No armies marching out.",returning:"No armies returning home.",incoming:"No hostile marches approaching."};
  let activeMovement="outgoing";
  const movementRows=new Map();
  const movementPanels=new Map(directions.map((id,index)=>{
    const tab=button("","civ-exp-button civ-march-tab"),panel=el("div","civ-march-panel");
    const list=el("ul","civ-march-list"),empty=el("p","civ-exp-muted",movementEmpty[id]);
    const text=el("span","",movementTitle[id]),badge=el("span","civ-march-count","0");
    tab.append(text,badge);tab.dataset.movementDirection=id;
    tab.id="civ-march-tab-"+id;panel.id="civ-march-panel-"+id;
    tab.setAttribute("role","tab");tab.setAttribute("aria-controls",panel.id);
    panel.setAttribute("role","tabpanel");panel.setAttribute("aria-labelledby",tab.id);panel.tabIndex=0;
    tab.addEventListener("click",()=>chooseMovement(id));
    tab.addEventListener("keydown",event=>{
      const selected=event.key==="ArrowRight"?(index+1)%directions.length:event.key==="ArrowLeft"?(index+directions.length-1)%directions.length:
        event.key==="Home"?0:event.key==="End"?directions.length-1:-1;
      if(selected<0)return;
      event.preventDefault();chooseMovement(directions[selected],true);
    });
    panel.append(empty,list);movementTabs.append(tab);movements.append(panel);
    return [id,{tab,panel,badge,list,empty}];
  }));
  function chooseMovement(id,focus=false){
    activeMovement=id;
    for(const [key,{tab,panel}] of movementPanels){
      const selected=id===key;
      tab.setAttribute("aria-selected",String(selected));tab.tabIndex=selected?0:-1;panel.hidden=!selected;
      if(selected&&focus)tab.focus({preventScroll:true});
    }
    if(state&&view==="reports")update();
  }
  chooseMovement(activeMovement);
  function movementPoint(order){
    const region=order.region,activeRegion=cityTile?.()?.region??1;
    if(!Number.isInteger(region)||region!==activeRegion)return null;
    const x=order.route?.toX,y=order.route?.toY;
    return Number.isInteger(x)&&x>=0&&x<WORLD_SIZE&&Number.isInteger(y)&&y>=0&&y<WORLD_SIZE?{x,y}:null;
  }
  function movementDetails(order,id){
    const incoming=id==="incoming", returning=id==="returning", spy=["scout","spy"].includes(order.kind),
      settling=order.kind==="settlement", gathering=order.kind==="resource", raided=order.route&&battleTile(order.route.toX,order.route.toY);
    const destination=order.name??(gathering?(order.route&&routeValley(order.route)?.label||"Resource valley"):
      raided?(isBarbarian(raided)?BARBARIAN_CITIES:DUNGEONS)[raided.level-1]?.name:
      order.level!=null?"Level "+order.level+" target":"Target")??"Target";
    const city=order.cityName??(incoming?"Your city":"Active city");
    const title=incoming?"Attack on "+city+" by "+(order.attackerName||"a rival"):
      spy?(returning?"Spy returning from ":"Spy sent to ")+destination:
      settling?"Settlement party":gathering?(returning?"Gathering team returning from ":"Gathering team headed to ")+destination:
      returning?"Attack returning from "+destination:"Attack on "+destination;
    const coordinates=order.route, from=coordinates&&Number.isInteger(coordinates.fromX)&&Number.isInteger(coordinates.fromY)?coord({x:coordinates.fromX,y:coordinates.fromY}):"",
      to=coordinates&&Number.isInteger(coordinates.toX)&&Number.isInteger(coordinates.toY)?coord({x:coordinates.toX,y:coordinates.toY}):"";
    const route=from&&to?(returning?to+" → "+from:from+" → "+to):to||from;
    const point=movementPoint(order),due=returning?order.returnsAt:order.arrivesAt;
    const intel=incoming?incomingMarchIntel(order):null;
    const troops=incoming?[intel.strength,intel.composition?"Hostile forces: "+intel.composition+".":"",intel.support].filter(Boolean):
      [format(count(order.troops))+(spy?" Scouts":" troops")+(spy||!count(order.troops)?"":": "+positive(order.troops,names)),
        count(order.wounded)?"Wounded: "+positive(order.wounded,names):"",
        HEROES[order.hero]?"Commander: "+HEROES[order.hero].name:""].filter(Boolean);
    return {title,route:city+(order.region? " · Region "+order.region:"")+(route?" · "+route:""),point,due,troops};
  }
  function drawMovements(raw,peaceful){
    const groups=marchGroups(raw);
    for(const [id,{badge,tab}] of movementPanels){
      txt(badge,format(groups[id].length));
      tab.setAttribute("aria-label",movementTitle[id]+" ("+format(groups[id].length)+" orders)");
    }
    const {list,empty}=movementPanels.get(activeMovement), id=activeMovement, group=groups[id];
    empty.hidden=!!group.length;list.hidden=!group.length;
    txt(empty,id==="incoming"&&peaceful?"Peaceful: rivals do not attack your cities.":movementEmpty[id]);
    // Keep row and map-button focus stable as the live timer and troop estimates update.
    const keys=[], nextKeys=new Set();
    for(const [i,order] of group.entries()){
      const info=movementDetails(order,id), key=[id,order.cityId??order.cityName,order.id??order.target??info.title,i].join(":");
      nextKeys.add(key);let row=movementRows.get(key);
      if(!row){
        const node=el("li","civ-march-order"),title=el("strong"),route=el("p","civ-exp-muted"),timer=el("p","civ-movement-timer");
        const list=el("div"), locate=button("Show on map");
        row={node,title,route,timer,list,locate,point:null,troopsKey:""};
        locate.addEventListener("click",()=>{
          if(!row.point)return;
          setView("map",true);selectCoordinates(row.point);openTilePopup();
        });
        node.append(title,route,timer,list,locate);movementRows.set(key,row);
      }
      row.point=info.point;row.locate.hidden=!row.point;
      txt(row.title,info.title);txt(row.route,info.route);
      txt(row.timer,Number.isFinite(info.due)?marchCountdown(order,currentTime):"");
      const troopsKey=JSON.stringify(info.troops);
      if(troopsKey!==row.troopsKey){row.troopsKey=troopsKey;row.list.replaceChildren(...info.troops.map(value=>el("p","",value)));}
      keys.push(row.node);
    }
    for(const [key] of movementRows)if(key.startsWith(id+":")&&!nextKeys.has(key))movementRows.delete(key);
    if(list.children.length!==keys.length||keys.some((node,i)=>list.children[i]!==node))list.replaceChildren(...keys);
  }
  const noBattle=el("section","civ-exp-card civ-reports-empty");
  noBattle.append(el("h2","","Latest battle report"),el("p","civ-exp-muted","No battles to report yet."));
  const reportTypes=Object.entries(REPORT_TYPES);
  const reportBadges=new Map(reportTypes.map(([id,{label}])=>{
    const chip=el("span","civ-report-badge");chip.dataset.reportType=id;chip.title=label;
    chip.hidden=true;reportTab?.append(chip);return [id,chip];
  }));
  const filters=el("div","civ-report-filters");
  filters.setAttribute("role","group");filters.setAttribute("aria-label","Report categories");
  const filterRows=new Map(reportTypes.map(([id,{label}])=>{
    const toggle=button("","civ-exp-button civ-report-filter");toggle.dataset.reportType=id;
    toggle.append(el("span","",label));
    const badge=el("span","civ-report-badge","0");badge.dataset.reportType=id;toggle.append(badge);
    toggle.addEventListener("click",()=>{const log=reportLog.snapshot();reportLog.filter(id,!log.filters[id]);update();});
    filters.append(toggle);return [id,{toggle,badge}];
  }));
  const readButton=button("Mark visible read","civ-exp-button civ-report-mark");
  readButton.addEventListener("click",()=>{if(reportLog.markVisibleRead())update();});
  const history=el("section","civ-exp-card civ-report-history");
  const historyHead=el("div","civ-report-history-head");
  historyHead.append(el("h2","","Report history"),readButton);
  const reportEntries=el("ul","civ-report-list"), reportEmpty=el("p","civ-exp-muted");
  history.append(historyHead,filters,reportEmpty,reportEntries);
  const reportDialog=el("dialog","civ-report-dialog");
  reportDialog.setAttribute("aria-labelledby","civ-report-detail-title");
  const detailHeader=el("header"),detailHeading=el("h2");detailHeading.id="civ-report-detail-title";
  const detailControls=el("form");detailControls.method="dialog";
  const closeDetails=button("Close");closeDetails.type="submit";closeDetails.autofocus=true;
  detailControls.append(closeDetails);detailHeader.append(detailHeading,detailControls);
  const detailMeta=el("p","civ-exp-muted"),detailSummary=el("p","civ-report-detail-summary");
  const detailFields=el("dl","civ-report-detail-fields");
  const detailUnavailable=el("p","civ-exp-muted","No additional details were recorded for this report.");
  reportDialog.append(detailHeader,detailMeta,detailSummary,detailFields,detailUnavailable);root.append(reportDialog);
  let openReportId=null, focusAfterReport=true;
  reportDialog.addEventListener("close",()=>{
    if(focusAfterReport&&view==="reports")(rowButtons.get(openReportId)??reportTab)?.focus({preventScroll:true});
    openReportId=null;focusAfterReport=true;
  });
  function openReport(id){
    const event=reportLog.snapshot().events.find(row=>row.id===id);
    if(!event)return;
    openReportId=id;
    txt(detailHeading,event.title);
    const when=el("time","",new Date(eventDate(event.at)).toLocaleString());when.dateTime=new Date(eventDate(event.at)).toISOString();
    detailMeta.replaceChildren(el("span","civ-report-category",REPORT_TYPES[event.type].label),when);
    detailMeta.dataset.reportType=event.type;
    txt(detailSummary,event.detail);detailSummary.hidden=!event.detail;
    const facts=event.facts??[];
    const rows=facts.map(({label,value})=>{
      const row=el("div");row.append(el("dt","",label),el("dd","",value));return row;
    });
    for(const [label,point] of [["Attacker location",event.attackerLocation],["Defender location",event.defenderLocation]]){
      if(!point)continue;
      const row=el("div"), target=el("dd"), where=coord(point), sameMap=point.region==null||point.region===(cityTile?.()?.region??1);
      if(sameMap){
        const open=button(where,"civ-exp-button");
        open.dataset.reportLocation=label.startsWith("Attacker")?"attacker":"defender";
        open.setAttribute("aria-label","Show "+label.toLowerCase()+" "+where+" on the map");
        open.addEventListener("click",()=>{
          focusAfterReport=false;reportDialog.close();setView("map");panToCoordinates(point);
        });
        target.append(open);
      }else txt(target,where+" (region "+point.region+")");
      row.append(el("dt","",label),target);rows.push(row);
    }
    detailFields.hidden=!rows.length;detailUnavailable.hidden=!!rows.length;
    detailFields.replaceChildren(...rows);
    if(!reportDialog.open)reportDialog.showModal();
    if(reportLog.markRead(id))update();
  }
  let listKey="",rowButtons=new Map();
  function drawReportInbox(){
    const log=reportLog.snapshot(), counts=unreadReports(log);
    const navParts=[];
    for(const [id,{label}] of reportTypes){
      const n=counts[id], chip=reportBadges.get(id), {toggle,badge}=filterRows.get(id);
      chip.hidden=!n||!log.filters[id];txt(chip,String(n));
      if(!chip.hidden)navParts.push(label+": "+n+" unread");
      toggle.setAttribute("aria-pressed",String(log.filters[id]));txt(badge,String(n));
      toggle.setAttribute("aria-label",label+", "+n+" unread");
    }
    reportTab?.setAttribute("aria-label","Reports"+(navParts.length?", "+navParts.join(", "):""));
    if(view!=="reports")return log;
    const visible=log.events.filter(event=>log.filters[event.type]);
    readButton.setAttribute("aria-disabled",String(!visible.some(event=>!event.read)));
    const nextKey=JSON.stringify([log.filters,visible]);
    if(listKey!==nextKey){
      listKey=nextKey;
      reportEmpty.hidden=!!visible.length;
      txt(reportEmpty,reportTypes.every(([id])=>!log.filters[id])?"All categories are turned off.":"No reports in the enabled categories.");
      reportEntries.hidden=!visible.length;
      rowButtons=new Map();
      reportEntries.replaceChildren(...visible.map(event=>{
        const entry=el("li","civ-report-entry");entry.dataset.reportType=event.type;entry.dataset.unread=String(!event.read);
        const open=button("","civ-report-open");
        open.setAttribute("aria-haspopup","dialog");
        open.addEventListener("click",()=>openReport(event.id));
        open.addEventListener("keydown",keyEvent=>{
          if(keyEvent.key==="Enter"){keyEvent.preventDefault();openReport(event.id);}
        });
        rowButtons.set(event.id,open);
        const header=el("span","civ-report-row-heading"),title=el("strong","",event.title),meta=el("span","civ-report-row-meta civ-exp-muted");
        const affordance=el("span","civ-report-view","View report");affordance.setAttribute("aria-hidden","true");header.append(title,affordance);
        const when=el("time","",new Date(eventDate(event.at)).toLocaleString());when.dateTime=new Date(eventDate(event.at)).toISOString();
        meta.append(el("span","civ-report-category",REPORT_TYPES[event.type].label+(event.read?"":" · Unread")),when);
        open.append(header,meta);
        if(event.detail)open.append(el("span","civ-report-row-summary",event.detail));
        entry.append(open);return entry;
      }));
    }
    return log;
  }
  function observeBattle(battle){
    if(!battle)return;
    const tile=battle.route&&battleTile(battle.route.toX,battle.route.toY);
    const site=(isBarbarian(tile)?BARBARIAN_CITIES:DUNGEONS)[battle.level-1];
    const losses=count(battle.losses), cargo=lootTotal(battle.loot), wounded=count(battle.wounded);
    const detail=(tile?"Site "+coord(tile)+" · ":"")+format(losses)+" lost"+(wounded?" · "+format(wounded)+" wounded":"")+(cargo?" · "+format(cargo)+" resources looted":"");
    const facts=[];
    const field=(label,value)=>{if(value!==""&&value!=null)facts.push({label,value:String(value)});};
    if(tile)field("Battle site",coord(tile));
    if(Number.isFinite(battle.rounds))field("Battle rounds",format(battle.rounds));
    if(Object.hasOwn(battle,"returned"))field("Survivors",positive(battle.returned,names)||"None");
    if(Object.hasOwn(battle,"losses"))field("Troops lost",positive(battle.losses,names)||"None");
    if(Object.hasOwn(battle,"wounded"))field("Wounded",positive(battle.wounded,names)||"None");
    if(battle.enemyIntel===false)field("Enemy intelligence","Withheld: fewer than 10% of defending troops defeated.");
    if(battle.enemyIntel!==false&&Object.hasOwn(battle,"enemyBefore"))field("Defenders at start",positive(battle.enemyBefore,names)||"None");
    if(battle.enemyIntel!==false&&Object.hasOwn(battle,"enemyAfter"))field("Defenders remaining",positive(battle.enemyAfter,names)||"None");
    if(Object.hasOwn(battle,"loot"))field("Loot",positive(battle.loot,valleyOutputs)||"None");
    if(battle.buildersScript)field("Rare loot","1 Builder’s Script, credited on return.");
    if(Number.isFinite(battle.homeAt)&&battle.homeAt>0)field("Return scheduled",new Date(eventDate(battle.homeAt)).toLocaleString());
    reportLog.observe(battleReportEvent(battle,site,worldCity(cityTile?.()),detail,facts,cityTile?.()?.region));
  }
  document.defaultView?.addEventListener("storage",ev=>{if(reportLog.onStorage(ev))update();});
  const gatheringReport=el("section","civ-exp-card civ-reports-empty");
  const gatheringTarget=el("p"),gatheringResult=el("p","civ-exp-muted");
  gatheringReport.append(el("h2","","Latest gathering report"),gatheringTarget,gatheringResult);
  reportsContent.append(reportIntro,movements,gatheringReport,history,noBattle);(panels.reports?.querySelector("[data-queue-workspace]")??panels.reports)?.append(reportsContent);

  function setView(next,focus=false) {
    if(!Object.hasOwn(panels,next)) return false;
    measure();
    if(next!==view) error="";
    if(next!=="reports"&&reportDialog.open){focusAfterReport=false;reportDialog.close();}
    if(next!=="map"){closeTilePopup();if(raidCity)returnRaidLayout();}
    if(next==="reports")reportsContent.append(results);
    else if(view==="reports")dungeonContent.append(results);
    view=next;
    root.dataset.civWorldView=next;
    for(const [id,panel] of Object.entries(panels)) panel.hidden=id!==next;
    for(const tab of tabs) {
      const active=tab.dataset.civView===next;
      tab.setAttribute("aria-selected",String(active));
      tab.tabIndex=active?0:-1;
      if(active && focus) tab.focus({preventScroll:true});
    }
    update();
    onView?.(next);
    return true;
  }
  for(const [i,tab] of tabs.entries()){
    tab.classList.add("ptg-theme-exempt");
    tab.addEventListener("click",()=>setView(tab.dataset.civView,true));
    tab.addEventListener("keydown",event=>{
      const index=event.key==="ArrowRight"?(i+1)%tabs.length:event.key==="ArrowLeft"?(i+tabs.length-1)%tabs.length:event.key==="Home"?0:event.key==="End"?tabs.length-1:-1;
      if(index<0) return;
      event.preventDefault();setView(tabs[index].dataset.civView,true);
    });
  }
  const escape=event=>{
    if(event.key==="Escape"&&popupIsOpen()){event.preventDefault();closeTilePopup(true);return;}
    if(event.key==="Escape" && view!=="city" && !reportDialog.open && !event.defaultPrevented) {event.preventDefault();setView("city",true);}
  };
  root.addEventListener("keydown",escape);
  if(toolbar)nav.addEventListener("keydown",escape);
  function picked(){
    return Object.fromEntries([...fields].flatMap(([id,{input}])=>{
      const value=Number(input.value);
      return Number.isSafeInteger(value)&&value>0 ? [[id,value]] : [];
    }));
  }
  function liveValley(tile){
    if(!tile)return null;
    const valley=valleyFor?.(tile.x,tile.y,cityTile?.(),currentTime);
    return valley?{...tile,type:valley.type,label:valley.label,resource:valley.resource,level:valley.level,valley}:{...tile,valley:null};
  }
  // Navigation to already-known coordinates does not look up or open a city.
  // Scouting or inspecting a city starts by selecting its visible map tile.
  function panToCoordinates(point){
    if(raidCity)returnRaidLayout();
    closeTilePopup(true);clearGatherTeam();selectedSite=null;directory.value="";
    center=boundMapPoint(point);
    updateMap();
    const tile=mapGrid.querySelector('[data-world-x="'+point.x+'"][data-world-y="'+point.y+'"]');
    if(tile){tile.tabIndex=0;tile.focus({preventScroll:true});}
  }
  function selectCoordinates(point){
    const owned=(ownedCities?.()??[]).find(city=>coord(worldCity(city))===coord(point));
    const rival=(rivalCities?.()??[]).find(r=>coord(r)===coord(point));
    if(raidCity)returnRaidLayout();
    clearGatherTeam();
    center=boundMapPoint(point);
    selectedSite=owned?{...point,id:"owned-"+owned.id,label:owned.label,kind:"owned-city",level:owned.level}:
      rival?{...rival,label:rival.label??rival.name,level:rival.level??Math.min(10,rival.tier),historic:rival.kind==="ancient-city",abandoned:rival.kind==="abandoned-city",kind:"rival-city"}:
      battleTile(point.x,point.y)??liveValley(resourceTile(point.x,point.y,cityTile?.()))??
        {...point,id:"terrain-"+point.x+"-"+point.y,kind:"terrain",label:terrainAt(point.x,point.y)};
    directory.value=[...directory.options].some(option=>option.value===selectedSite.id)?selectedSite.id:"";
    updateMap();openTilePopup();
  }
  function updateMap(){
    if(!state)return;
    const city=worldCity(cityTile?.());
    if(!center)center=boundMapPoint(city);
    const hall=townHallLevel(state);
    const homeMarkers=new Map((ownedCities?.()??[]).map(other=>{
      const p=worldCity(other);return [coord(p),{...p,id:"owned-"+other.id,label:other.label,kind:"owned-city",level:other.level??1}];
    }));
    const npcMarkers=new Map((rivalCities?.()??[]).filter(r=>!homeMarkers.has(coord(r))).map(r=>[coord(r),{...r,label:r.label??r.name,level:r.level??Math.min(10,r.tier),historic:r.kind==="ancient-city",abandoned:r.kind==="abandoned-city",kind:"rival-city"}]));
    if(selectedSite?.kind==="rival-city")selectedSite=npcMarkers.get(coord(selectedSite))??null;
    if(selectedSite?.kind==="resource")selectedSite=liveValley(selectedSite);
    if(isBarbarian(selectedSite)&&(homeMarkers.has(coord(selectedSite))||npcMarkers.has(coord(selectedSite)))){
      selectedSite=homeMarkers.get(coord(selectedSite))??npcMarkers.get(coord(selectedSite));directory.value="";
      if(raidCity)returnRaidLayout();
    }
    const key=coord(city)+"|"+coord(center)+"|"+(selectedSite?.id??"")+"|"+hall+"|"+[...homeMarkers].map(([key,marker])=>key+":"+marker.label+":"+marker.level).join(";")+"|"+[...npcMarkers].map(([key,marker])=>key+":"+marker.id+":"+marker.level+":"+marker.relation).join(";")+"|"+(valleyStamp?.(currentTime)??"");
    if(key!==lastMap){
      const grid=[];
      for(let row=0;row<size;row++)for(let col=0;col<size;col++){
        const x=center.x+col-5,y=center.y+row-5,home=x===city.x&&y===city.y;
        const owned=homeMarkers.get(x+", "+y),rival=npcMarkers.get(x+", "+y),site=owned||home||rival?null:battleTile(x,y);
        const valley=!site&&!home&&!owned&&!rival?liveValley(resourceTile(x,y,cityTile?.())):null;
        const cell=button(site?String(site.level):"","civ-exp-world-tile");
        cell.dataset.terrain=valley?.type??terrainAt(x,y);
        cell.dataset.worldX=x;cell.dataset.worldY=y;
        const terrain={id:"terrain-"+x+"-"+y,x,y,kind:"terrain",label:cell.dataset.terrain};
        const target=owned??rival??site??valley??terrain;
        const matches=selectedSite?.x===x&&selectedSite?.y===y;
        if(matches)cell.dataset.coordinateTarget="true";
        const label=valley?valley.label+", Level "+valley.level+" ("+x+", "+y+")":(site?(isBarbarian(site)?BARBARIAN_CITIES:DUNGEONS)[site.level-1].name+(isBarbarian(site)?", Barbarian City Level ":", Dungeon Level ")+site.level:home?"Your city":cell.dataset.terrain)+" ("+x+", "+y+")";
        cell.title=owned?.label??label;
        cell.setAttribute("aria-pressed",String(matches));
        cell.setAttribute("aria-haspopup","dialog");
        cell.setAttribute("aria-label",label);
        cell.tabIndex=matches||(!selectedSite&&home)?0:-1;
        cell.addEventListener("click",event=>{
          selectedSite=target;
          directory.value=[...directory.options].some(option=>option.value===target.id)?target.id:"";
          clearGatherTeam();
          openTilePopup(event,cell);
        });
        cell.addEventListener("keydown",event=>{
          const step={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[event.key];
          if(!step)return;
          event.preventDefault();closeTilePopup();
          const peer=mapGrid.querySelector('[data-world-x="'+(x+step[0])+'"][data-world-y="'+(y+step[1])+'"]');
          if(peer){cell.tabIndex=-1;peer.tabIndex=0;peer.focus({preventScroll:true});}
        });
        if(rival){
          const relationship=rival.historic?(rival.objective?"capital":"ancient"):(rival.relation??"neutral");
          cell.dataset.rivalCity=rival.id;if(rival.historic)cell.dataset.ancientCity=rival.id;if(rival.abandoned)cell.dataset.abandonedCity=rival.id;cell.dataset.relation=relationship;
          cell.title=rival.label+" · "+flagLabel[relationship];
          cell.setAttribute("aria-label",cell.title+" at "+coord(rival));
          cell.append(createCitySprite(document,rival.level,relationship==="enemy"||relationship==="barbarian"),el("small","civ-exp-city-level",String(rival.level)),makeFlag(relationship));
        }
        if(owned){
          cell.setAttribute("aria-label",owned.label+", your city at "+coord(owned));cell.dataset.ownedCity=owned.id;
        }
        if(site){
          if(isBarbarian(site))cell.dataset.barbarianCity=site.id;else cell.dataset.dungeonSite=site.id;
          cell.append(makeFlag(isBarbarian(site)?"barbarian":"dungeon"));
        }
        if(valley){
          cell.dataset.valley=valley.type;
          if(valley.valley?.holding?.owner)cell.dataset.valleyControlled="true";
          cell.dataset.valleyX=x;cell.dataset.valleyY=y;
          const icon=el("span","civ-exp-valley-icon",valleyIcons[valley.type]);
          icon.setAttribute("aria-hidden","true");
          cell.append(icon,el("small","civ-exp-valley-level",String(valley.level)));
        }
        if(home||owned||isBarbarian(site)){
          if(home||owned){cell.dataset.city="";cell.textContent="";}
          if(home){cell.dataset.activeCity="";cell.setAttribute("aria-label",(owned?.label??"Your city")+", active city, Town Hall "+hall);}
          const level=home?hall:owned?owned.level:site.level;
          cell.dataset.cityTier=cityTier(level);
          cell.append(createCitySprite(document,level,!home&&!owned));
          const badge=el("small","civ-exp-city-level",String(level));cell.append(badge);
        }
        grid.push(cell);
      }
      mapGrid.replaceChildren(...grid);
      lastMap=key;
    }
    txt(mapPosition,"City "+coord(city)+" · View "+coord(center));
    if(!selectedSite||!popupIsOpen())return;
    const named=isBarbarian(selectedSite)?BARBARIAN_CITIES[selectedSite.level-1]?.name:selectedSite.kind==="dungeon"?DUNGEONS[selectedSite.level-1]?.name:null;
    txt(popupTitle,named??selectedSite.label??selectedSite.name??"Map tile");
    const npc=selectedSite.kind==="rival-city"||isBarbarian(selectedSite);
    popupScores.hidden=!npc;
    if(npc)txt(popupScores,"Prestige "+format(selectedSite.prestige??Math.max(0,selectedSite.level-1)*40)+" · Honor "+format(selectedSite.honor??0));
    drawScout(city);
    scoutTile.hidden=scoutForm.hidden;
    scoutForm.hidden=scoutForm.hidden||popupMode!=="scout";
    scoutTile.setAttribute("aria-expanded",String(!scoutForm.hidden));
    settleBox.hidden=selectedSite?.type!=="plains"||!quoteSettlement;
    if(!settleBox.hidden){
      const q=quoteSettlement(selectedSite);
      settleBox.hidden=!q;
      if(q){settleButton.disabled=!q.allowed;txt(settleDetails,q.allowed?"Arrives in "+secondsLabel(q.travelMs)+". "+(q.foodCost?format(q.costs.food)+" Food total, including "+format(q.foodCost)+" travel rations.":""):q.requirements.join(" "));}
    }
    const slot=isBarbarian(selectedSite)?conquestSlot?.():null;
    captureStatus.hidden=!slot;
    if(slot)txt(captureStatus,slot.reason);
    openLevel.hidden=["resource","owned-city","rival-city","terrain"].includes(selectedSite?.kind);
    const rival=selectedSite?.kind==="rival-city"&&(selectedSite.ownerId||selectedSite.historic||selectedSite.abandoned||/^rival-\d+$/.test(selectedSite.id));
    const valley=selectedSite?.valley, landBattle=!!(valley?.resource&&!valley.holding?.owner);
    gatherForm.hidden=!(rival||landBattle?typeof fightRival==="function"&&typeof rivalQuote==="function":
      selectedSite?.resource&&(!valley||valley.controlled)&&typeof gatherResource==="function"&&typeof quoteResource==="function");
    attackTile.hidden=gatherForm.hidden||(!rival&&!landBattle);
    txt(attackTile,landBattle?"Conquer":"Attack");
    if(!attackTile.hidden)gatherForm.hidden=popupMode!=="attack";
    attackTile.setAttribute("aria-expanded",String(!attackTile.hidden&&!gatherForm.hidden));
    const ownDestination=selectedSite?.kind==="owned-city"&&coord(selectedSite)!==coord(worldCity(cityTile?.()))&&typeof ownCityShipment==="function";
    transferTile.hidden=reinforceTile.hidden=!ownDestination;
    popupActions.hidden=attackTile.hidden&&scoutTile.hidden&&transferTile.hidden&&reinforceTile.hidden;
    refreshCommanders(mapHeroLabel,mapHero,!gatherForm.hidden&&!!(rival||landBattle));
    txt(gatherHeading,landBattle?"Conquer valley":selectedSite?.historic?"Attack Ancient City":rival?"Attack rival city":"Gather resources");
    txt(gatherButton,landBattle?"Conquer valley":rival?"Send army":"Send gathering team");
    txt(gatherDescription,landBattle?"Defeat the garrison to add its production bonus to this city. Surviving troops return after the battle.":selectedSite?.historic?"Repeated assaults can weaken the garrison and lower loyalty. An open city slot is needed to claim it.":rival?"An attack may provoke the rival’s alliance. Surviving troops return after the battle.":
      "Your troops gather what they can carry and bring it home. Higher-level sites hold more.");
    if(selectedSite?.kind==="resource"){
      const {label,level,resource}=selectedSite;
      const status=valley?.resource?(valley.holding?.owner?(valley.controlled?"Controlled by this city":"Controlled by another of your cities"):
        "Unoccupied · "+format(count(valley.troops))+" defenders")+" · +"+Math.round(valley.bonus*100)+"% gross "+valleyOutputs[valley.resource]:
        (resource?valleyOutputs[resource]:"City site only · no production bonus");
      txt(siteDetails,label+" · Level "+level+" · "+coord(selectedSite)+" · "+status);
      if(!gatherForm.hidden){
        const home=count(state.troops), team=resourceTeam(), qty=count(team), cap=marchCapacity(state);
        let invalid=false;
        for(const [id,{input,label,available}] of resourceInputs){
          const n=state.troops?.[id]??0;label.hidden=!n&&!Number(input.value);input.max=n;
          txt(available,format(n)+" at home");
          if(!label.hidden&&!input.validity.valid)invalid=true;
        }
        const q=!invalid&&(landBattle?rivalQuote(selectedSite,team):quoteResource(selectedSite,team));
        const busy=canSend?.()===false;
        const blocker=busy?(marchBlocker?.()||"Wait for the current march or save."):state.expeditions?.march?"Your Rally Spot already has an army away.":
          !cap?"Build a Rally Spot before sending troops.":!home?"Train troops in Military before sending a team.":
          invalid?"Choose whole quantities of troops that are available.":qty>cap?"Your team exceeds the Rally Spot limit.":
          !qty?"Choose troops to calculate travel and cargo.":!q?"This team cannot march to this tile.":foodBlock(q);
        gatherButton.disabled=!!blocker;gatherReset.disabled=!qty&&!invalid;
        txt(gatherHint,gatherError||(blocker?blocker+(q?.foodAllowed===false?rationLine(q):""):"")||(landBattle?"":format(q.quantity)+" "+valleyOutputs[resource]+" · ")+secondsLabel(q.travelMs)+" each way · "+format(qty)+" troops"+rationLine(q));
      }
    }else if(selectedSite?.kind==="rival-city"){
      const historic=(selectedSite.historic&&scoutAncient?.(selectedSite.id))||(selectedSite.abandoned&&scoutAbandoned?.(selectedSite.id));
      txt(siteDetails,historic?(selectedSite.abandoned?selectedSite.name:selectedSite.label)+" · Level "+selectedSite.level+" · "+coord(selectedSite)+" · Loyalty "+historic.loyalty+"%"+(scoutingEnabled?"":" · "+(positive(historic.troops,names)||"Garrison cleared")):
        selectedSite.label+" · "+flagLabel[selectedSite.relation??"neutral"]+" · Town Hall "+selectedSite.level+" · "+coord(selectedSite));
      if(!gatherForm.hidden){
        const team=resourceTeam(), qty=count(team), cap=marchCapacity(state);
        let invalid=false;
        for(const [id,{input,label,available}] of resourceInputs){
          const n=state.troops?.[id]??0;label.hidden=!n&&!Number(input.value);input.max=n;
          txt(available,format(n)+" at home");
          if(!label.hidden&&!input.validity.valid)invalid=true;
        }
        const q=!invalid&&rivalQuote(selectedSite,team);
        const blocker=canSend?.()===false?(marchBlocker?.()||"An army is already away or the city is busy."):!cap?"Build a Rally Spot first.":
          !count(state.troops)?"Train troops first.":invalid?"Choose available whole troop quantities.":qty>cap?"Your army exceeds Rally Spot capacity.":
          !qty?"Choose troops to calculate march time.":!q?"This army cannot march.":foodBlock(q);
        gatherButton.disabled=!!blocker;gatherReset.disabled=!qty&&!invalid;
        txt(gatherHint,gatherError||(blocker?blocker+(q?.foodAllowed===false?rationLine(q):""):"")||secondsLabel(q.travelMs)+" each way · "+format(qty)+" troops"+rationLine(q));
      }
    }else if(selectedSite?.kind==="terrain"){
      txt(siteDetails,selectedSite.label[0].toUpperCase()+selectedSite.label.slice(1)+" · "+coord(selectedSite)+" · No active site.");
    }else if(selectedSite?.kind==="owned-city"){
      txt(siteDetails,selectedSite.label+" · Your city · "+coord(selectedSite));
    }else if(selectedSite){
      const barb=isBarbarian(selectedSite), site=expeditionSiteStatus(state,selectedSite,currentTime), stock=lootTotal(site.stock);
      txt(openLevel,barb?"Attack":"Open dungeon");
      txt(siteDetails,(barb?BARBARIAN_CITIES:DUNGEONS)[selectedSite.level-1].name+(barb?" · Barbarian City Level ":" · Dungeon Level ")+selectedSite.level+" · "+coord(selectedSite)+" · "+
        (!site.unlocked?"Locked":site.ready?(barb&&scoutingEnabled?"Attack available":format(stock)+" resources remaining"+(!barb&&site.resetAt?" · Resets in "+secondsLabel(site.resetAt-currentTime):"")):"Restocking in "+secondsLabel(site.readyAt-currentTime))+
        (barb?" · Loyalty "+site.loyalty.value+"% · Public Grievance "+site.loyalty.grievance:""));
    }
    placePopup();
  }
  function update(){
    if(view==="map")updateMap();
    if(!state)return;
    if(restockBadge){
      const tracked=trackedDungeonCountdown(state,currentTime,trackedLevel);
      restockBadge.hidden=!tracked;
      if(tracked){
        txt(restockBadge,tracked.label);
        const tip=tracked.name+" restocks in "+tracked.label;
        if(restockBadge.getAttribute("aria-label")!==tip)restockBadge.setAttribute("aria-label",tip);
        const title="Tracking Level "+tracked.level+": "+tracked.name;
        if(restockBadge.title!==title)restockBadge.title=title;
      }
    }
    const exp=state.expeditions??{};
    observeBattle(exp.lastBattle);
    const solo=soloReports?.();
    for(const event of solo?.extraAttacks??[])if(event?.type==="attack")reportLog.observe(event);
    for(const event of solo?.marketReports??[])if(event?.type==="trade")reportLog.observe(event);
    for(const event of solo?.events??[]){const report=scoutReportEvent(event,solo.cityId);if(report)reportLog.observe({...report,facts:[{label:"Type",value:"Spy"},...report.facts.filter(row=>row.label!=="Type")]});}
    for(const event of solo?.events??[])if(event.type==="playerAttack"&&event.cityId===solo.cityId)reportLog.observe({id:"solo:"+event.id,type:"attack",at:event.at,title:event.message,detail:event.detail??"",...reportLocations(event),facts:[{label:"Type",value:"Attack"},...(event.facts??[]).filter(row=>row.label!=="Type")]});
    for(const event of solo?.events??[])if(["raid","siege","lost"].includes(event.type)&&(event.cityId===solo.cityId||event.type==="lost")){
      const facts=[];
      if(event.attackerName)facts.push({label:"Attacker",value:event.attackerName});
      const cityLabel=event.cityId===solo.cityId?cityTile?.()?.label:null;
      if(cityLabel)facts.push({label:"Defended city",value:cityLabel});
      if(event.type==="lost")facts.push({label:"Outcome",value:"City conquered"});
      else if(typeof event.won==="boolean")facts.push({label:"Outcome",value:event.won?"City breached":"Attack repelled"});
      if(event.type!=="lost")facts.push({label:"Type",value:"Attack"});
      if(Number.isFinite(event.rounds))facts.push({label:"Battle rounds",value:format(event.rounds)});
      if(event.lost&&typeof event.lost==="object")facts.push({label:"Troops lost",value:positive(event.lost,names)||"None"});
      const loot=raidLootFact(event);
      if(loot)facts.push(loot);
      if(Array.isArray(event.facts))facts.push(...event.facts.filter(row=>!facts.some(fact=>fact.label===row.label)));
      const detail=event.lootByResource?(event.detail??"").split(" · ").filter(part=>!part.startsWith("Plundered ")).join(" · "):event.detail??"";
      reportLog.observe({id:"solo:"+event.id,type:"defense",at:event.at,title:event.message,detail,facts,...reportLocations(event)});
    }
    const reportSnapshot=drawReportInbox();
    if(view==="reports"){
      const march=exp.march??solo?.scoutMarch??solo?.rivalMarch, place=cityTile?.();
      const fallback=march?{...march,cityName:place?.label,region:place?.region??1}:null;
      drawMovements(allMarches?.()??{outgoing:fallback&&!fallback.returnsAt?[fallback]:[],returning:fallback?.returnsAt?[fallback]:[],incoming:solo?.incoming},solo?.difficulty==="peaceful");
      noBattle.hidden=!!exp.lastBattle||!reportSnapshot.filters.attack;
      const found=exp.lastResource;
      gatheringReport.hidden=!found;
      if(found){
        const from=routeValley(found.route);
        txt(gatheringTarget,"Level "+found.level+" "+(from?.label??"valley")+" · "+found.route.toX+", "+found.route.toY);
        txt(gatheringResult,(found.completedAt?"Delivered: ":"Returning with: ")+(positive(found.loot,valleyOutputs)||"No cargo delivered")+(found.completedAt?"":" · Home in "+secondsLabel(found.homeAt-currentTime)));
      }
      updateBattleReport(exp);
      if(!reportSnapshot.filters.attack)results.hidden=true;
      return;
    }
    if(view!=="dungeon"&&!raidCity)return;
    const stage=raidCity?BARBARIAN_CITIES[raidCity.level-1]:(DUNGEONS.find(d=>d.level===selected) ?? DUNGEONS[0]);
    if(!stage) return;
    for(const [level,{control,status}] of stageButtons){
      const tile=DUNGEON_TILES[level-1];
      const preview=tile ? dungeonSiteStatus(state,tile,currentTime) : dungeonStatus(state,level,currentTime);
      const selectedState=level===stage.level;
      control.setAttribute("aria-pressed",String(selectedState));
      const timer=preview.resetAt>currentTime?" "+restockClock(preview.resetAt-currentTime):"";
      txt(status,!preview.unlocked?"Locked":!preview.ready?"Restocking"+timer:timer?"Resets in"+timer:preview.captured?"Loot available":"Ready");
    }
    const target=raidCity??nearestDungeonSite(state,stage.level,currentTime,cityTile?.());
    locate.hidden=!target||!!raidCity;
    const dungeonTile=DUNGEON_TILES[stage.level-1];
    const current=target ? expeditionSiteStatus(state,target,currentTime) : dungeonTile ? dungeonSiteStatus(state,dungeonTile,currentTime) : dungeonStatus(state,stage.level,currentTime);
    const trackedStage=DUNGEONS.find(row=>row.level===trackedLevel), trackingThis=trackedLevel===stage.level;
    track.hidden=trackerHint.hidden=!!raidCity;
    track.disabled=!trackingThis&&!current.unlocked;
    track.setAttribute("aria-pressed",String(trackingThis));
    track.setAttribute("aria-label","Track "+stage.name+" on the Dungeon tab");
    txt(track,trackingThis?"Stop tracking":"Track restock on Dungeon tab");
    txt(trackerHint,trackedStage?"Tracking: "+trackedStage.name+".":"No dungeon tracked.");
    const march=exp.march;
    refreshCommanders(heroPicker,heroSelect,true,true);
    heroSelect.disabled=heroSelect.disabled||!!march;
    txt(commanderHint,heroSelect.options.length>1?"An idle commander contributes attack and earns battle XP.":"No idle hero available. Hire one or release a mayor in the Feasting Hall; away heroes must return first.");
    txt(heading,(raidCity?"Barbarian City ":"")+"Level "+stage.level+" · "+stage.name);
    txt(description,stage.description??"");
    txt(gate,!current.unlocked?"Clear Level "+(stage.level-1)+" to unlock.":!target?"This dungeon is fully looted."+(current.readyAt>currentTime?" Restocks in "+restockClock(current.readyAt-currentTime)+".":""):raidCity?(current.ready?"Attack target: "+coord(target):"Stock replenishes in "+secondsLabel(current.readyAt-currentTime)):"Dungeon site: "+coord(target)+(current.resetAt?" · Resets in "+secondsLabel(current.resetAt-currentTime):""));
    const hiddenGarrison=scoutingEnabled&&!!raidCity;
    txt(guards,hiddenGarrison?"Scout this city on the map to learn about its defenders.":"Defenders: "+format(count(current.troops))+" total · "+(positive(current.troops,names)||"None remaining"));
    defenses.hidden=hiddenGarrison;research.hidden=hiddenGarrison;
    const fortLine=positive(current.forts,fortNames);
    txt(defenses,hiddenGarrison?"":current.wallHp||fortLine?"Wall: "+format(current.wallHp)+" HP"+(fortLine?" · "+fortLine:""):"No walls or fortifications");
    const tech=Object.entries(stage.tech ?? {}).filter(([,level])=>level>0)
      .map(([key,level])=>key.replace(/([a-z])([A-Z])/g,"$1 $2").toLowerCase()+" "+level).join(" · ");
    txt(research,hiddenGarrison?"":!raidCity&&stage.level===10?"Defender tech: all research maxed":tech?"Defender tech: "+tech:"No defender technology");
    const lootLine=positive(target?current.stock:stage.loot);
    txt(loot,hiddenGarrison?"Scout to estimate available loot.":(raidCity||current.captured?"Remaining loot: ":"Victory loot: ")+(lootLine||"None"));
    txt(clearCount,raidCity?"Every 6 minutes: +10% garrison and defenses, +3 Loyalty. Stock fully refills in 8 hours.":"Cleared "+format(state.expeditions.stages?.[stage.level]?.clears??0)+" time(s). "+restockRule);
    marchStatus.hidden=!march;
    if(march) {
      const cityMarch=march.route&&isBarbarian(battleTile(march.route.toX,march.route.toY));
      const route=(march.returnsAt?"Returning from ":"Marching to ")+(march.kind==="resource"?"resource valley Level ":cityMarch?"Barbarian City Level ":"Level ");
      txt(marchStatus,route+march.level+" · "+format(count(march.troops))+" troops"+(march.wounded?" · "+format(count(march.wounded))+" wounded":"")+" · "+marchCountdown(march,currentTime)+
        (march.hero?" · Commander: "+(heroName?.(march.hero)??HEROES[march.hero].name):""));
    }
    const troops=picked(), qty=count(troops), cap=marchCapacity(state), home=count(state.troops);
    const eta=target&&marchQuote(state,troops,worldCity(cityTile?.()),target);
    const rations=eta&&chargeMarchFood?quoteMarchFood(state,troops,eta.travelMs):null;
    txt(travel,eta?(raidCity?eta.distance.toFixed(1)+" tiles · "+secondsLabel(eta.travelMs)+" each way · Pace: "+names[eta.slowest]:"Dungeon travel: "+secondsLabel(eta.travelMs)+" each way")+rationLine(rations):
      target?"Choose troops to calculate travel to "+coord(target)+".":"");
    let bad=false;
    for(const [id,{input,available,label}] of fields){
      const owned=state.troops?.[id]??0;
      label.hidden=!owned && !Number(input.value);
      input.max=owned;
      txt(available,format(owned)+" at home");
      if((owned||input.value!=="0")&&!input.validity.valid) bad=true;
    }
    unitList.hidden=!home && [...fields.values()].every(({label})=>label.hidden);
    const blocker=(!current.unlocked?"Unlock this level before sending an army.":!target||!current.ready?"No stocked site is available.":march?march.returnsAt?"Wait for your army to return.":"An army is already out.":!cap?"Build a Rally Station to send troops.":!home?"Train troops in Military before sending an army.":bad?"Choose whole quantities that are available at home.":qty>cap?"Your selection exceeds the Rally Station limit.":canSend?.()===false?"Wait for the current save or shop action.":foodBlock(rations));
    txt(projectedCargo,qty?"Carrying capacity before battle: "+format(lootCapacity(state,troops))+" resources. Casualties reduce it.":"");
    txt(total,format(qty)+" / "+format(cap)+" troops selected");
    txt(validation,error || blocker);
    dispatch.disabled=sending||!!blocker||!qty;
    presets.render({exp,troops,raid:!!raidCity});
    reset.disabled=!qty&&!bad;
    autoControl.render({raid:!!raidCity,hall:townHallLevel(state),level:stage.level,troops,now:currentTime,
      allowed:current.unlocked&&!bad&&qty>0&&qty<=cap&&canSend?.()!==false,
      nameOf:level=>DUNGEONS[level-1]?.name??"Dungeon",troopName:id=>names[id]?.replace(/^Axolotl /,"")??id});
    updateBattleReport(exp);
  }
  function updateBattleReport(exp){
    const march=exp.march,battle=exp.lastBattle;
    results.hidden=!battle;
    if(battle){
      heroResult.hidden=!battle.hero;
      if(battle.hero)txt(heroResult,(heroName?.(battle.hero)??HEROES[battle.hero].name)+": +"+format(battle.heroXp)+" XP");
      const cityBattle=battle.route&&isBarbarian(battleTile(battle.route.toX,battle.route.toY));
      txt(resultTitle,(battle.won?battle.rounds?"Victory":"Loot run":"Defeat")+(cityBattle?" · Barbarian City Level ":" · Level ")+battle.level+(battle.rounds?" · "+format(battle.rounds)+" rounds":""));
      const modern=Number.isFinite(battle.capacity);
      const pending=march?.returnsAt && march.returnsAt===battle.homeAt;
      const clock=ms=>new Date(eventDate(ms)).toLocaleTimeString([], {hour:"numeric",minute:"2-digit",second:"2-digit"});
      txt(resultTime,(battle.route?"Site "+battle.route.toX+", "+battle.route.toY+" · ":"")+"Battle: "+clock(battle.at)+(pending?" · ETA "+clock(battle.homeAt)+" ("+secondsLabel(battle.homeAt-currentTime)+")":
        battle.homeAt?" · Returned at "+clock(battle.homeAt):modern?" · No troops returned":""));
      const sent={};
      for(const id of Object.keys(names)) sent[id]=(battle.returned[id]??0)+(battle.losses[id]??0)+(battle.wounded?.[id]??0);
      txt(playerBefore,"Sent: "+(positive(sent,names)||"None"));
      txt(resultReturned,(pending?"Returning: ":"Survived: ")+(positive(battle.returned,names)||"None"));
      txt(resultLosses,"Lost: "+(positive(battle.losses,names)||"None"));
      resultWounded.hidden=!battle.wounded;
      if(battle.wounded)txt(resultWounded,(pending?"Wounded en route: ":"Admitted to Hospital: ")+(positive(battle.wounded,names)||"None")+" · "+battle.recoveryPercent+"% eligible before bed limits");
      enemy.hidden=!modern;
      txt(enemyBefore,battle.enemyIntel===false?"Enemy intelligence withheld: fewer than 10% of defending troops defeated.":"At start: "+(positive(battle.enemyBefore,names)||"None"));
      enemyAfter.hidden=battle.enemyIntel===false;
      txt(enemyAfter,battle.enemyIntel===false?"":"Remaining: "+(positive(battle.enemyAfter,names)||"None"));
      walls.hidden=battle.enemyIntel===false||!battle.wallBefore;
      txt(walls,"Wall HP: "+format(battle.wallBefore)+" → "+format(battle.wallAfter));
      const gathered=positive(battle.loot);
      txt(resultLand,battle.won?(pending?"In transit: ":"Delivered: ")+(gathered||"No loot"):
        "No loot. Surviving defenders remain for the next attempt.");
      cargoSummary.hidden=!(modern&&battle.won);
      if(!cargoSummary.hidden){
        const stage=DUNGEONS[battle.level-1], carried=lootTotal(battle.loot);
        txt(cargoSummary,"Cargo: "+format(carried)+" / "+format(battle.capacity)+" capacity · "+format(battle.route?battle.stockLeft:Math.max(0,lootTotal(stage.loot)-carried))+" resources left behind");
      }
    }
  }
  setView("city");
  return {setView,resetCity(){closeTilePopup();center=null;selectedSite=null;directory.value="";lastMap="";error="";returnRaidLayout();},recordReport(event){const recorded=reportLog.observe(event);if(recorded)update();return recorded;},render(next,now){state=next;currentTime=now;update();}};
}
