import {restoreEmpire,cityRoster,cityGoal,addEmpireCity,empireTotals,observeMedals,recordDaily} from "./axolotl-civilisation-empire.mjs?v=conquest-1";
import {grantMedal,medalName} from "./axolotl-civilisation-medals.mjs?v=1";
import {mountEmpireUi} from "./axolotl-civilisation-empire-ui.mjs?v=classic-gates-1";
import {STARTER_QUESTS,dailyQuests,watchQuestEvents,questEvents} from "./axolotl-civilisation-quests.mjs?v=classic-gates-1";
import {addPrestige} from "./axolotl-civilisation-prestige.mjs";
import {worldCity} from "./axolotl-civilisation-world-map.mjs";
import {conquestCheck,conquestSlot,inheritBarbarianCity} from "./axolotl-civilisation-conquest.mjs?v=auto-1";
import {battleTile} from "./axolotl-civilisation-world-map.mjs";
import {BUILDER_SCRIPT} from "./axolotl-civilisation-build-requirements.mjs";
import {plotQuote} from "./axolotl-civilisation-fields.mjs";
import {mountCityQueues} from "./axolotl-civilisation-queues.mjs?v=align-1";
import {mountFields} from "./axolotl-civilisation-fields-ui.mjs?v=classic-gates-1";
import {setFieldProduction} from "./axolotl-civilisation-fields.mjs";
import {healTroops} from "./axolotl-civilisation-hospital.mjs";
import {mountHospital} from "./axolotl-civilisation-hospital-ui.mjs";
import {mountPrestige,firestorePrestigeBoard} from "./axolotl-civilisation-rankings.mjs";
import {PRESTIGE_VERSION} from "./axolotl-civilisation-prestige.mjs";
import {createCitySprite,cityTier} from "./axolotl-civilisation-city-art.mjs";
import {investHeroPoint,innLevel} from "./axolotl-civilisation-heroes.mjs";
import {TOWN_HALL_MAX,townHallLevel,fieldsUsed,fieldsAllowed,hallRequirements,productionPercent} from "./axolotl-civilisation-town-hall.mjs";
import {mountTavern} from "./axolotl-civilisation-heroes-ui.mjs?v=hero-rolls-1";
import {hireHero,assignHero} from "./axolotl-civilisation-heroes.mjs";
import {mountShop} from "./axolotl-civilisation-shop-ui.mjs?v=hero-reset-1";
import {firestoreWalletReader} from "./axolotl-civilisation-wallet.mjs";
import {timedJobDuration} from "./axolotl-civilisation-shop-core.mjs?v=storage-1";
import {mountResearchTree,buildExtraTrees} from "./axolotl-civilisation-tree.mjs?v=city-plan-1";
import {TECH, techRequirements, researchRequirementLabel, techMaxLevel, techMultiplier, landLimit, landPurchaseGain, techPointRate, techUnlocked, researchQuote, researchMillis, canResearch, startResearch, canAcquireLand, acquireLand, durationLabel, LAND_PURCHASE_GOLD} from "./axolotl-civilisation-tech.mjs?v=heroes-1";
import {createVillageSaves, firestoreVillageStore, SAVE_KEY} from "./axolotl-civilisation-saves.mjs?v=empire-1";
import {armyFoodPerSecond} from "./axolotl-civilisation-training.mjs?v=heroes-1";
import {mountMilitary} from "./axolotl-civilisation-military.mjs?v=civic-singletons-1";
import {mountExpeditions} from "./axolotl-civilisation-expeditions-ui.mjs?v=auto-conquest-1";
import {FORTS} from "./axolotl-civilisation-battle.mjs";
import {marchCapacity,restoreExpeditions,dispatchDungeon,dispatchResourceExpedition,resourceExpeditionQuote,startFort,fortQuote,usedWallSpace,wallSpace,wallDurability,wallLevel} from "./axolotl-civilisation-expeditions.mjs";
import {mountController} from "./axolotl-civilisation-controller.mjs?v=hospital-1";

import {CITY_CATALOG,cityPlot,firstCityPlot} from "./axolotl-civilisation-city-plots.mjs";
import {mountTownPlanner} from "./axolotl-civilisation-planner-ui.mjs?v=click-walls-1";
import {mountPlotInspector} from "./axolotl-civilisation-plot-inspector.mjs?v=hall-capacity-1";
import {targetLoyalty} from "./axolotl-civilisation-loyalty.mjs";
import {setTownPlan,removePlacedHut,startCityBuilding,cityBuildQuote,effectivePopulationLimit,resourceCap, capacityForStorehouses, BUILDINGS, owned, restoreCivilisation, advanceCivilisation, grossProductionRate, resourceRates, freePopulation, populationLimit, nextPopulationBatch, buildingQuote, canBuild, gather, startBuilding, assignWorker, workerLimit, setTaxRate, serializeCivilisation, startTraining, constructionMillis, startFieldUpgrade, canUpgradeField} from "./axolotl-civilisation-core.mjs?v=civic-singletons-1";
export * from "./axolotl-civilisation-core.mjs?v=civic-singletons-1";

export function mountCivilisation(root, getStorage = () => globalThis.localStorage, now = Date.now) {
  let saved;
  try { saved = JSON.parse(getStorage().getItem(SAVE_KEY+":fresh-solo")??getStorage().getItem(SAVE_KEY)); } catch { /* Fresh or private session. */ }
  let state = restoreCivilisation(saved, now(),{upgradeAcademy:true});
  let buildWake = null, buildDeadline = null;
  for (const toggle of root.querySelectorAll("[data-resource-toggle]")) {
    const panel=root.querySelector("#"+toggle.getAttribute("aria-controls"));
    if(!panel)continue;
    const key="ptg:civilisation:resource-panel:"+toggle.dataset.resourceToggle;
    const setExpanded=expanded=>{
      panel.hidden=!expanded;
      toggle.setAttribute("aria-expanded",String(expanded));
    };
    try {setExpanded(getStorage().getItem(key)!=="closed");} catch {setExpanded(true);}
    toggle.addEventListener("click",()=>{
      const expanded=panel.hidden;
      setExpanded(expanded);
      try {getStorage().setItem(key,expanded?"open":"closed");} catch { /* No storage. */ }
    });
  }
  const byData = (selector, key) => new Map([...root.querySelectorAll(selector)]
    .filter(el => el.dataset[key]).map(el => [el.dataset[key], el]));
  const buttons = byData("[data-gather]", "gather");
  const counters = byData("[data-resource]", "resource");
  const rates = byData("[data-rate]", "rate");
  const fields = byData("[data-village]", "village");
  const builds = byData("[data-build]", "build");
  const quotes = byData("[data-quote]", "quote");
  const buildInfo = byData("[data-build-info]", "buildInfo");
  const workerFields = byData("[data-workers]", "workers");
  const jobs = [...root.querySelectorAll("[data-worker-job]")].filter(el => el.dataset.workerJob);
  const productionSliders=byData("[data-production-limit]","productionLimit");
  const productionValues=byData("[data-production-value]","productionValue");
  const fieldCounts=[...root.querySelectorAll("[data-field-count]")];
  const townArt=root.querySelector("[data-town-art]");
  const townLevel=root.querySelector("[data-town-hall-level]"), townNext=root.querySelector("[data-town-next]");
  const tax = root.querySelector?.("#civ-tax");
  const saveButton = root.querySelector?.("#civ-save");
  const loadButton = root.querySelector?.("#civ-load-cloud");
  const saveStatus = root.querySelector?.("#civ-save-status");
  const tabGroups = [...root.querySelectorAll("[data-civ-tabs]")].filter(group => group.querySelectorAll);
  buildExtraTrees(root,TECH,techRequirements);
  const techRank = byData("[data-tech-rank]", "techRank");
  const techButtons = byData("[data-tech]", "tech");
  const techInfo = byData("[data-tech-info]", "techInfo");
  const techLabel = byData("[data-tech-label]", "techLabel");
  const storageSummary = root.querySelector("#storage-panel [data-storage-summary]");
  const landButton = root.querySelector?.("#civ-acquire-land");
  const trees = [...root.querySelectorAll("[data-tech-viewport]")].map(viewport=>mountResearchTree(viewport.parentElement));
  const recruitScope=()=>saves.deviceKey()+":city:"+realm.active;
  const tavern = mountTavern(root,{
    recruitScope,
    hire:id=>action(()=>hireHero(state,id,recruitScope())),
    assign:(id,role)=>action(()=>assignHero(state,id,role)),
    invest:(id,attribute)=>action(()=>investHeroPoint(state,id,attribute)),
  });
  const hospital=mountHospital(root,{heal:(id,n)=>action(()=>healTroops(state,id,n))});
  const military = mountMilitary(root,{
    state:()=>state, free:()=>freePopulation(state), busy:()=>saves.isLoading() || saves.isShopBusy(),
    train:(id,qty,target)=>action(time=>startTraining(state,id,qty,target,time)),
  });
  const text = (el, value) => { if (el && el.textContent !== value) el.textContent = value; };
  const disable = (el, disabled) => { if (el && el.disabled !== disabled) el.disabled = disabled; };
  const displayNum = value => value.toLocaleString("en-US", {maximumFractionDigits: 2});
  function setTab(tabs, active, focus = false) {
    for (const tab of tabs) {
      const selected = active === tab;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    for (const tab of tabs) {
      const panel = root.querySelector("#" + tab.getAttribute("aria-controls"));
      if (panel) panel.hidden = tab !== active;
    }
    if (focus) active.focus();
  }
  for (const group of tabGroups) {
    const tabs = [...group.querySelectorAll('[role="tab"]')];
    for (const [index, tab] of tabs.entries()) {
      tab.addEventListener("click", () => setTab(tabs, tab));
    tab.addEventListener("keydown", event => {
      const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1
        : delta ? (index + delta + tabs.length) % tabs.length : null;
      if (next === null) return;
      event.preventDefault();
      setTab(tabs, tabs[next], true);
      });
    }
  }
  let shop;

  let realmKey=null, realm=restoreEmpire(), capitalRaw=saved, empireNotice="";
  const empireEnabled=!!root.querySelector('[data-civ-view-panel="quests"]');
  const pack=s=>JSON.parse(JSON.stringify(serializeCivilisation(s)));
  const shopHome=()=>shop?.meta()?.city??{x:16,y:16};
  const roster=()=>cityRoster(realm,shopHome());
  const currentPlace=()=>roster()[realm.active-1]??roster()[0];
  const mapCities=()=>roster().filter(city=>city.region===currentPlace().region).map(city=>({...city,level:townHallLevel(city.id===realm.active?state:city.state??capitalRaw)}));
  const isOwnCityTile=tile=>mapCities().some(city=>{const place=worldCity(city);return place.x===tile?.x&&place.y===tile?.y;});
  const totals=()=>empireTotals(realm,state,capitalRaw);
  const busy=()=>saves.isLoading()||saves.isShopBusy();
  function writeRealm(value=realm){
    if(!realmKey)return false;
    try{getStorage().setItem(realmKey,JSON.stringify(value));return true;}
    catch{empireNotice="This browser couldn't save the city changes.";return false;}
  }
  function alignRealm(rawCapital){
    capitalRaw=rawCapital;
    if(!empireEnabled)return;
    const key=saves.deviceKey()+":empire";
    if(realmKey!==key){
      realmKey=key;empireNotice="";
      try{realm=restoreEmpire(JSON.parse(getStorage().getItem(key)));}catch{realm=restoreEmpire();}
    }
  }
  // The quest panel only needs a read-only view of inactive capital stats.
  let priorCapital, capitalView;
  const cityState=()=>{
    if(realm.active===1)return state;
    if(priorCapital!==capitalRaw||!capitalView){priorCapital=capitalRaw;capitalView=restoreCivilisation(capitalRaw,now(),{upgradeAcademy:true});}
    return capitalView;
  };
  function cacheCity(played=false){
    if(realm.active===1)return saves.cache(state,played);
    realm.cities[realm.active-2].state=pack(state);
    return writeRealm();
  }
  function syncSieges(time){
    if(!empireEnabled||!realmKey)return;
    const region=currentPlace().region, current=state.expeditions.barbarians??{}, known=realm.sieges[region]??{};
    const latest={...known};
    for(const [id,row] of Object.entries(current)){
      const marker=item=>Math.max(item?.loyaltyAt??0,item?.defenseAt??0,item?.reserveAt??0);
      if(!known[id]||(row.loyaltyAt??0)>(known[id].loyaltyAt??0)||
        (!(row.loyaltyAt||known[id].loyaltyAt)&&marker(row)>marker(known[id])))latest[id]=row;
    }
    if(!Object.keys(latest).length)return;
    const safe=restoreExpeditions({barbarians:latest},time,true).barbarians??{};
    const currentText=JSON.stringify(current), safeText=JSON.stringify(safe);
    if(currentText!==safeText)state.expeditions.barbarians=safe;
    if(JSON.stringify(known)!==safeText){realm.sieges[region]=safe;writeRealm();}
  }
  function advanceCity(time){
    if(!empireEnabled)return advanceCivilisation(state,time);
    const before=watchQuestEvents(state), advanced=advanceCivilisation(state,time,{onBattle:automaticConquest});
    if(empireEnabled){
      // The reports are generated by actual completed game orders, including after reload.
      if(state.expeditions.lastBattle?.at!==before.battle)syncSieges(time);
      const medal=observeMedals(realm,state,time);
      if(medal.found)empireNotice="Found: "+medal.tiers.map(tier=>medalName(tier)).join(", ")+".";
      const dayChanged=recordDaily(realm,questEvents(before,state,time),time);
      if(medal.changed||dayChanged)writeRealm();
    }
    return advanced;
  }
  function showCity(id,proposed=realm){
    if(id===realm.active&&proposed===realm)return false;
    const time=now();
    if(realm.active===1){capitalRaw=pack(state);saves.cache(capitalRaw);}
    else{
      const snapshot=pack(state);
      realm.cities[realm.active-2].state=snapshot;
      proposed.cities[realm.active-2].state=snapshot;
    }
    proposed.sieges=realm.sieges;
    proposed.active=id;
    if(!writeRealm(proposed)){proposed.active=realm.active;render(time);return false;}
    realm=proposed;
    state=restoreCivilisation(id===1?capitalRaw:realm.cities[id-2].state,time,{upgradeAcademy:true});
    syncSieges(time);
    if(advanceCity(time))cacheCity();
    hall.resetCity?.();
    hall.setView("city",true);
    render(time);
    return true;
  }
  function cycleCity(delta){
    if(busy()||root.querySelector("dialog[open]"))return;
    if(advanceCity(now()))cacheCity();
    const count=realm.cities.length+1;
    if(count>1)showCity(((realm.active-1+delta+count)%count)+1,restoreEmpire(realm));
  }
  function foundCity(){
    if(busy()||root.querySelector("dialog[open]"))return;
    if(advanceCity(now()))cacheCity();
    const goal=cityGoal(realm.cities.length+1), score=totals();
    if(score.prestige<goal.prestige||realm.medals[goal.medalTier]<goal.medals)return;
    const next=restoreEmpire(realm), fresh=restoreCivilisation(null,now(),{upgradeAcademy:true});
    const capital=cityState();
    setTownPlan(fresh,capital.city?.plan?.hall!=null?capital.city.plan:{hall:3,roads:[]});
    const city=addEmpireCity(next,pack(fresh),score,shopHome());
    if(city&&showCity(city.id,next)){empireNotice="City "+city.id+" founded on this device.";render(now());}
  }
  function automaticConquest(report,time){
    const outcome=conquestCheck({state,empire:realm,totals:totals(),roster:roster(),place:currentPlace(),report,time});
    if(!outcome)return;
    if(!outcome.allowed){empireNotice="Loyalty reached 0%, but there was no open city slot.";return;}
    const inherited=inheritBarbarianCity(outcome,time), proposed=restoreEmpire(realm);
    if(!inherited)return;
    const city=addEmpireCity(proposed,pack(inherited.state),totals(),shopHome(),{...inherited.site,region:currentPlace().region});
    if(!city)return;
    // Keep the player in the attacking city; the surviving army and its raid cargo can return normally.
    proposed.active=realm.active;
    if(!writeRealm(proposed))return;
    realm=proposed;
    empireNotice="Barbarian City level "+outcome.tile.level+" conquered automatically. It is now City "+city.id+".";
  }
  const permitLimits=()=>({scripts:realm.builderScripts});
  function useBuilderScript(cost,run){
    if(!cost)return run();
    if(realm.builderScripts<cost)return false;
    const before=realm, next={...realm,builderScripts:realm.builderScripts-cost};
    if(!writeRealm(next))return false;
    realm=next;
    const ok=run();
    if(!ok){realm=before;writeRealm(before);}
    return ok;
  }
  function beginCityOrder(plot,id,time){
    const limits=permitLimits(), q=cityBuildQuote(state,plot,id,limits);
    if(!q?.allowed)return false;
    return useBuilderScript(q.scriptCost,()=>startCityBuilding(state,plot,id,time,shop?.meta(),limits));
  }
  function beginFieldUpgrade(id,index,time){
    const limits=permitLimits(), q=plotQuote(state,id,index,limits);
    if(!canUpgradeField(state,id,index,q))return false;
    return useBuilderScript(q.scriptCost,()=>startFieldUpgrade(state,id,index,time,shop?.meta(),limits));
  }
  function claimQuest(id,daily){
    if(busy())return;
    const time=now();
    advanceCity(time);
    const capital=cityState(), progress=restoreEmpire(realm);
    const quest=daily?dailyQuests(totals().townHall).find(q=>q.id===id):STARTER_QUESTS.find(q=>!realm.claims.includes(q.id));
    if(!quest||quest.id!==id||
      (daily?(progress.daily.claims.includes(id)||progress.daily.counts[id]<quest.need):!quest.done(capital,progress)))return;
    if(daily)progress.daily.claims.push(id);else progress.claims.push(id);
    const hall=totals().townHall;
    const scriptEarned=daily&&hall>=9&&!progress.daily.scriptAwarded&&dailyQuests(hall).every(q=>progress.daily.claims.includes(q.id));
    if(scriptEarned){progress.daily.scriptAwarded=true;progress.builderScripts++;}

    if(quest.medals)grantMedal(progress,quest.medalTier,quest.medals);
    if(!writeRealm(progress)){render(time);return;}
    realm=progress;
    const rewarded=daily?state:capital;
    addPrestige(rewarded,quest.prestige);
    if(rewarded.resources)for(const [material,quantity] of Object.entries(quest.resources??{})){
      const current=rewarded.resources[material];
      rewarded.resources[material]=Math.max(current,Math.min(resourceCap(rewarded),Math.round((current+quantity)*100)/100));
    }
    if(rewarded!==state){capitalRaw=pack(rewarded);saves.cache(capitalRaw,true);}
    else cacheCity(true);
    empireNotice=scriptEarned?"Daily tasks complete. You earned a "+BUILDER_SCRIPT+".":"Quest reward claimed.";
    render(time);
  }
  function openQuest(target){
    if(target==="found"){root.ownerDocument.querySelector("[data-empire-found]")?.focus();return;}
    if(realm.active!==1){if(advanceCity(now()))cacheCity();if(!showCity(1,restoreEmpire(realm)))return;}
    hall.setView("city",true);
    root.querySelector(target==="fields"?"#resources-tab":"#city-grid-tab")?.click();
    if(target==="hall")openCityBuilding("townHall",0);
    if(target==="barracks"&&freePopulation(state)===0){openCityBuilding("townHall",0);return;}
    if(target==="academy"||target==="barracks"){
      const id=target==="academy"?"school":"barracks", plot=firstCityPlot(state,id);
      if(plot!==null)openCityBuilding(id,plot);
    }
  }
  const openCityBuilding=(id,plot)=>{
    const names={townHall:"management",barracks:"military",hospital:"military",tavern:"tavern",feastingHall:"tavern",
      walls:"defenses",rallyStation:"defenses",workshop:"defenses",school:"tech",storehouse:"storage"};
    const name=names[id];
    if(!name)return false;
    if(name==="tavern"){tavern.setMode(id==="feastingHall"?"hall":"inn");tavern.render(state,busy());}
    const dialog=root.querySelector("#"+name+"-panel");
    if(dialog&&!dialog.open)dialog.showModal?.();
    if(id==="barracks")military.selectQueue?.(cityPlot(state,plot)?.slot);
    if(id==="hospital")root.querySelector("[data-hospital-summary]")?.scrollIntoView?.({block:"nearest"});
    return Boolean(dialog);
  };
  const removeHut=plot=>{
    if(!saves.isFreshSolo()){
      globalThis.alert?.("Hut removal is available only in your device-only Solo preview.");
      return false;
    }
    if(!globalThis.confirm?.("Remove this Hut from your Solo city? Your other buildings and cloud save won’t change."))return false;
    return action(()=>removePlacedHut(state,plot));
  };
  const plotInspector=mountPlotInspector(root,{
    catalog:CITY_CATALOG,
    getPlot:plot=>cityPlot(state,plot),
    quote:(plot,id)=>{
      const q=cityBuildQuote(state,plot,id,permitLimits());
      if(!q)return q;
      const unavailable=saves.isLoading()?"Wait for your city to finish loading.":saves.isShopBusy()?"Wait for the current shop action to finish.":"";
      return {...q,seconds:Math.ceil(timedJobDuration(shop?.meta(),now(),constructionMillis(state,q))/1000),
        allowed:q.allowed&&!unavailable,requirements:[unavailable,...(q.requirements??[q.reason])].filter(Boolean)};
    },
    build:(plot,id)=>action(time=>beginCityOrder(plot,id,time)),
    open:openCityBuilding,
    remove:removeHut,
    speedup:plot=>{
      const job=state.construction;
      if(job?.plot===plot&&job.finishesAt>now())shop.openSpeedups("construction",job,CITY_CATALOG[job.id].label);
    },
  });
  const cityQueues=mountCityQueues(root);
  const cityGrid=mountTownPlanner(root.querySelector("[data-city-grid]"),{
    read:()=>state.city?.plan,
    getPlot:cityPlot,
    onBuild:plot=>plotInspector.open(plot),
    onOpen:openCityBuilding,
  });
  const fieldUI=mountFields(root,{
    scripts:()=>realm.builderScripts,
    canBuild:id=>canBuild(state,id),canUpgrade:(id,index)=>canUpgradeField(state,id,index,plotQuote(state,id,index,permitLimits())),
    duration:(quote,time)=>durationLabel(Math.ceil(timedJobDuration(shop?.meta(),time,constructionMillis(state,quote))/1000)),
    place:id=>{const job=state.construction;if(job?.id===id&&job.field===undefined&&job.finishesAt>now())shop.openSpeedups("construction",job,BUILDINGS[id].label);else return action(time=>startBuilding(state,id,time,shop?.meta()));},
    upgrade:(id,index)=>{const job=state.construction;if(job?.id===id&&job.field===index&&job.finishesAt>now())shop.openSpeedups("construction",job,BUILDINGS[id].label+" field #"+(index+1));else action(time=>beginFieldUpgrade(id,index,time));},
  });
  const prestige=mountPrestige(root,{save:()=>{
    if(saves.isLoading()||saves.isShopBusy())return null;
    if(state.prestige>0)state.economyVersion=Math.max(state.economyVersion,PRESTIGE_VERSION);
    return saves.saveNow();
  }});
  const hall = root.querySelector("[data-civ-view-panel=city]") ? mountExpeditions(root,{
    send:(level,troops,hero,target)=>!isOwnCityTile(target)&&action(time=>{
      if(battleTile(target?.x,target?.y)?.kind==="barbarian"){
        const states=[realm.active!==1?capitalRaw:null,...realm.cities.filter(c=>c.id!==realm.active&&c.region===currentPlace().region).map(c=>c.state)];
        if(states.some(s=>{const route=s?.expeditions?.march?.route;return battleTile(route?.toX,route?.toY)?.kind==="barbarian";})){
          empireNotice="Return to the city with your active barbarian raid before sending another.";return false;
        }
        syncSieges(time);
      }
      return dispatchDungeon(state,level,troops,time,hero,target,currentPlace());
    }),
    conquestSlot:()=>conquestSlot(realm,totals()),
    gatherResource:(tile,troops)=>!isOwnCityTile(tile)&&action(time=>dispatchResourceExpedition(state,troops,time,tile,currentPlace())),
    quoteResource:(tile,troops)=>isOwnCityTile(tile)?null:resourceExpeditionQuote(state,troops,tile,currentPlace()),
    ownedCities:mapCities,
    reportsKey:()=>saves.deviceKey()+":city:"+realm.active,
    canSend:()=>!saves.isLoading() && !saves.isShopBusy(),
    onView:view=>{ const header=root.querySelector(".civ-city-heading"); if(header)header.inert=view!=="city"; },
    cityTile:()=>currentPlace(),
  }) : {render() {}};
  const fortForm = root.querySelector("[data-fort-form]");
  const defenseType = fortForm?.querySelector("[data-fort-type]");
  const defenseQty = fortForm?.querySelector("[data-fort-quantity]");
  const defenseButton = fortForm?.querySelector("[data-build-fort]");
  const defenseList = root.querySelector("[data-fort-roster]");
  if (fortForm) {
    for(const [id,item] of Object.entries(FORTS)) {
      const option=root.ownerDocument.createElement("option"), status=root.ownerDocument.createElement("li");
      option.value=id;option.textContent=item.label;defenseType.append(option);
      status.dataset.fortId=id;defenseList.append(status);
    }
    fortForm.addEventListener("submit",event=>{
      event.preventDefault();action(time=>startFort(state,defenseType.value,Number(defenseQty.value),time));
    });
    defenseType.addEventListener("change",()=>render(now()));
    defenseQty.addEventListener("input",()=>render(now()));
  }
  const saves = createVillageSaves({
    storage:getStorage,
    apply(raw) {
      alignRealm(raw);
      state = restoreCivilisation(realm.active===1?raw:realm.cities[realm.active-2].state, now(),{upgradeAcademy:true});
      syncSieges(now());
      render(now());
    },
    snapshot() {
      if(realm.active!==1)return capitalRaw??pack(restoreCivilisation(null,now(),{upgradeAcademy:true}));
      advanceCity(now());
      return pack(state);
    },
    notify({message, saving, loading, conflict}) {
      text(saveStatus, message);
      if (saveButton) saveButton.disabled = saving || loading || conflict;
      if (loadButton) {
        loadButton.hidden = !conflict;
        loadButton.disabled = saving || loading;
      }
      render(now());
    },
  });
  alignRealm(saved);
  if(realm.active!==1)state=restoreCivilisation(realm.cities[realm.active-2].state,now(),{upgradeAcademy:true});
  const empireUI=mountEmpireUi(root,{cycle:cycleCity,found:foundCity,claim:claimQuest,open:openQuest,tutorial:status=>{
    const progress=restoreEmpire(realm);progress.tutorial=status;
    if(writeRealm(progress))realm=progress;
    render(now());
  }});
  const cityShopSaves={...saves,isLoading:()=>realm.active!==1||saves.isLoading(),shopPurchase:run=>{
    if(realm.active!==1)throw Error("Star Coin purchases are available in City 1.");
    return saves.shopPurchase(run);
  }};
  shop = mountShop(root,{now,state:()=>state,saves:cityShopSaves,canSpend:()=>realm.active===1,grossRate:grossProductionRate});
  saveButton?.addEventListener("click", () => {
    if(realm.active===1){void saves.saveNow();return;}
    advanceCity(now());
    text(saveStatus,cacheCity(true)?"Saved on this device.":"This browser blocked the device save.");
    render(now());
  });
  loadButton?.addEventListener("click", () => void saves.loadCloud());
  root.querySelector("[data-reset-solo]")?.addEventListener("click",()=>{
    if(globalThis.confirm("Start a fresh Solo city on this device? Your old city is backed up. Your cloud city, RPG, and Star Coins will not change."))saves.startFreshSolo();
  });
  root.querySelector("[data-restore-solo]")?.addEventListener("click",()=>saves.restorePreviousSolo());
  if (saveButton || root.querySelector?.("[data-shop-items]")) {
    const cdn = "https://www.gstatic.com/firebasejs/13.2.0/";
    Promise.all([import("./firebase.js"), import(cdn + "firebase-auth.js"), import(cdn + "firebase-firestore.js")])
      .then(([{app,auth,db,usingLocalFirebaseEmulators}, {onAuthStateChanged}, sdk]) => {
        const store = firestoreVillageStore(sdk, db);
        onAuthStateChanged(auth, user => {
          prestige.connect(user&&!user.isAnonymous?firestorePrestigeBoard(sdk,db,user.uid):null);
          shop.connect(user,auth,usingLocalFirebaseEmulators,firestoreWalletReader(sdk,db));
          void saves.select(user && !user.isAnonymous ? {
            uid:user.uid, scope:app.options.projectId + (usingLocalFirebaseEmulators ? "-preview" : ""), store,
          } : {});
        });
      }).catch(() => { text(saveStatus, "Account connection unavailable. Save Game saves on this device."); });
  }
  function render(time) {
    cityGrid.update(state,time);
    cityQueues.render(state,time);
    plotInspector.refresh();
    const restoreSolo=root.querySelector("[data-restore-solo]");
    if(restoreSolo)restoreSolo.hidden=!saves.isFreshSolo();
    hall.render(state,time);
    if(empireEnabled)empireUI.render({empire:realm,capital:cityState(),totals:totals(),busy:busy(),message:empireNotice});
    prestige.render(state);
    text(fields.get("prestige"),"Prestige "+displayNum(state.prestige));
    tavern.render(state,saves.isLoading() || saves.isShopBusy());
    text(root.querySelector("[data-house-effect]"),"+"+(5 + state.techLevels.homeExtensions + 2*state.techLevels.upperStories)+" max pop");
    if(fortForm) {
      const quote=fortQuote(state,defenseType.value,Number(defenseQty.value));
      const pending=state.expeditions.fortJob;
      const level=wallLevel(state);
      text(root.querySelector("[data-rally-status]"), "Level "+owned(state,"rallyStation")+"/10 · "+displayNum(marchCapacity(state))+" troops per march");
      text(root.querySelector("[data-wall-status]"), "Wall level "+level+"/10 · "+displayNum(usedWallSpace(state))+" / "+displayNum(wallSpace(state))+" space · "+displayNum(wallDurability(state))+" durability");
      text(root.querySelector("[data-fort-quote]"),quote.costs ? Object.entries(quote.costs).map(([id,amount])=>displayNum(amount)+" "+id).join(" · ")+" · "+displayNum(quote.space)+" wall space · "+durationLabel(quote.seconds) : "");
      text(root.querySelector("[data-fort-note]"),pending ? "Building "+pending.count+" × "+FORTS[pending.id].label+" · "+durationLabel(Math.max(0,Math.ceil((pending.finishesAt-time)/1000)))+" left" : quote.error ?? "");
      disable(defenseButton,!!quote.error || saves.isLoading() || saves.isShopBusy());
      for(const label of defenseList.children){const id=label.dataset.fortId;text(label,FORTS[id].label+": "+displayNum(state.expeditions.forts[id])+" · "+FORTS[id].space+" space each");}
    }
    const perSecond = resourceRates(state), cap = resourceCap(state);
    if (storageSummary) {
      const next = capacityForStorehouses(owned(state,"storehouse") + 1);
      text(storageSummary, displayNum(cap) + " capacity per resource" +
        (next > cap ? " · Next: " + displayNum(next) : ""));
    }
    for (const [id, output] of counters) {
      const count = state.resources[id], rate = perSecond[id];
      text(output, displayNum(count) + " / " + displayNum(cap));
      disable(buttons.get(id), saves.isLoading() || count >= cap);
      const rateField = rates.get(id);
      if (rateField) {
        const precise = rate !== 0 && Math.abs(rate) < .01 ? rate.toFixed(5) : displayNum(rate);
        text(rateField, (rate > 0 ? "+" : "") + precise + "/s");
        if (id === "food") rateField.title = "Net food rate, including "+displayNum(armyFoodPerSecond(state))+" food/s in army upkeep";
        rateField.dataset.sign = rate > 0 ? "positive" : rate < 0 ? "negative" : "neutral";
      }
    }
    const free = freePopulation(state);
    text(fields.get("population"), state.population + " / " + populationLimit(state));
    const batch = nextPopulationBatch(state);
    const trend = fields.get("growth");
    text(trend, batch ? "Next " + (batch.count > 0 ? "+" : "−") + Math.abs(batch.count) + " in " + batch.seconds + "s" : "Stable");
    if (trend) trend.dataset.sign = !batch ? "neutral" : batch.count > 0 ? "positive" : "negative";
    military.render(time);
    fieldUI.render(state,time,saves.isLoading()||saves.isShopBusy());
    hospital.render(state,saves.isLoading()||saves.isShopBusy());
    text(fields.get("free"), String(free));
    text(fields.get("land"), state.land + " / " + landLimit(state));
    text(fields.get("tech-points"), displayNum(state.techPoints / 100));
    shop?.render();
    if(empireEnabled){
      const place=currentPlace(), cart=root.querySelector(".civ-cart-link");
      if(cart)cart.hidden=realm.active!==1;
      const inventory=root.querySelector("[data-army-inventory-open]");
      if(inventory)inventory.hidden=realm.active!==1;
      text(root.querySelector("[data-city]"),"City tile "+place.x+", "+place.y+(place.region>1?" · Region "+place.region:""));
    }
    const tpRate = techPointRate(state) / 100;
    text(fields.get("tech-rate"), (tpRate > 0 ? "+" : "") + displayNum(tpRate) + "/s");
    for (const [id, button] of techButtons) {
      const info = TECH[id];
      const level = state.techLevels[id];
      const quote = researchQuote(state, id);
      text(techLabel.get(id), info.label + " " + level + "/" + techMaxLevel(id));
      text(techRank.get(id), level + "/" + techMaxLevel(id));
      const active = state.research?.id === id;
      button.dataset.inProgress = String(active);
      button.dataset.locked = String(!techUnlocked(state,id));
      const effect = (info.maxLevel === 1 || info.tree || ["construction","stockpile"].includes(id)) ? info.description : info.description + " +10% per level (compounding); currently ×" + techMultiplier(level).toFixed(2);
      const status = active ? durationLabel(Math.ceil((state.research.finishesAt - time) / 1000)) + " left"
        : !techUnlocked(state,id) ? "Requires " + researchRequirementLabel(state,id)
        : quote ? (quote.costs?Object.entries(quote.costs).map(([key,n])=>displayNum(n)+" "+key).join(", "):displayNum(quote.cost)) + " · " + durationLabel(Math.ceil(timedJobDuration(shop?.meta(),time,researchMillis(state,quote))/1000)) : id === "house" ? "Researched" : "Max level";
      text(techInfo.get(id), effect + " · " + status + (active?" · Select to use a speedup.":""));
      button.setAttribute("aria-disabled", String(saves.isLoading() || (!active && !canResearch(state,id))));
    }
    for (const tree of trees) tree.update();
    if (landButton) {
      text(landButton, state.techLevels.landManagement ? "Acquire +" + landPurchaseGain(state) + " Land · " + LAND_PURCHASE_GOLD + " Gold" : "Acquire Land · Requires Land Management 1");
      landButton.setAttribute("aria-disabled",String(saves.isLoading() || !canAcquireLand(state)));
    }
    const hallLevel=townHallLevel(state), required=hallRequirements(state,realm.builderScripts), used=fieldsUsed(state.buildings), capacity=fieldsAllowed(state);
    text(townLevel,"Level "+hallLevel+" / "+TOWN_HALL_MAX);
    if(townArt&&Number(townArt.dataset.tier)!==cityTier(hallLevel)){
      townArt.dataset.tier=cityTier(hallLevel);
      townArt.replaceChildren(createCitySprite(root.ownerDocument,hallLevel));
    }
    for (const field of fieldCounts) text(field,used+" fields built · "+capacity+" surveyed"+(state.legacyFields?" (includes "+state.legacyFields+" existing fields kept)":"")+
      (used>=capacity && hallLevel<TOWN_HALL_MAX?" · Upgrade Town Hall to survey more fields.":""));
    text(root.querySelector("[data-builder-scripts]"),"Builder’s Scripts: "+displayNum(realm.builderScripts));
    text(townNext,required.length?(hallLevel===TOWN_HALL_MAX?required[0]:"Requires "+required.join(" and ")+"."):
      "Next level: +3 surveyed fields.");
    for(const [id,input] of productionSliders) {
      const percent=productionPercent(state,id);
      if(Number(input.value)!==percent)input.value=percent;
      text(productionValues.get(id),percent+"%");
      disable(input,saves.isLoading()||saves.isShopBusy());
    }
    text(fields.get("tax"), state.taxRate + "%");
    if(state.loyalty){
      const target=targetLoyalty(state.loyalty,state.taxRate);
      text(fields.get("loyalty"), state.loyalty.value+"%");
      text(fields.get("grievance"), String(state.loyalty.grievance));
      text(fields.get("loyalty-target"),"Target "+target+"% · Population settles at "+displayNum(effectivePopulationLimit(state))+"/"+displayNum(populationLimit(state))+".");
    }
    if (tax && Number(tax.value) !== state.taxRate) tax.value = state.taxRate;
    disable(tax, saves.isLoading());
    const pending = state.construction;
    if (pending?.finishesAt !== buildDeadline) {
      clearTimeout(buildWake);
      buildDeadline = pending?.finishesAt;
      if (pending) buildWake = setTimeout(tick, Math.max(1, buildDeadline - time));
    }
    const countdown = pending ? Math.ceil(Math.max(0, pending.finishesAt - time) / 1000) : 0;
    text(fields.get("building"), pending ? "Building " + (CITY_CATALOG[pending.id]?.label??BUILDINGS[pending.id]?.label??pending.id) + ": " + countdown + "s left"
      : !state.resources.food && armyFoodPerSecond(state)>0 ? "Out of food for troop upkeep." : "");
    for (const [id, button] of builds) {
      if (BUILDINGS[id].requires) button.closest(".civ-build-slot").hidden = !state.techLevels[BUILDINGS[id].requires];
      const quote = buildingQuote(id, owned(state, id),state);
      text(quotes.get(id), [...Object.entries(quote.costs).map(([resource, cost]) => cost + " " + resource), quote.land + " Land"].join(" · "));
      text(buildInfo.get(id), (timedJobDuration(shop?.meta(),time,constructionMillis(state,quote))/1000).toFixed(2).replace(/0$/,"") + "s build · " + owned(state, id) + " owned");
      const label=id==="townHall" ? (hallLevel===TOWN_HALL_MAX?"Town Hall · Max level":"Upgrade Town Hall to "+(hallLevel+1)) :
        id==="workshop" ? (state.buildings.workshop?"Workshop built":"Build Workshop") :
        id==="hospital"&&state.buildings.hospital ? "Upgrade Hospital to "+displayNum(state.buildings.hospital+1) :
        id==="tavern"&&innLevel(state) ? (innLevel(state)===10?"Inn · Max level":"Upgrade Inn to "+(innLevel(state)+1)) : BUILDINGS[id].label;
      text(button,label + (pending?.id === id ? " · " + countdown + "s" : ""));
      if(id==="townHall") {
        button.dataset.buildAction=String(pending?.id!==id);
        text(buildInfo.get(id),hallLevel===TOWN_HALL_MAX?"Maximum level":durationLabel(Math.ceil(timedJobDuration(shop?.meta(),time,constructionMillis(state,quote))/1000))+" build time");
        if(hallLevel===TOWN_HALL_MAX)text(quotes.get(id),"No further upgrades");
      }
      const disabled = String(saves.isLoading() || (pending?.id!==id && !(id==="townHall"?cityBuildQuote(state,0,id,permitLimits())?.allowed:canBuild(state, id, quote))));
      if (button.getAttribute("aria-disabled") !== disabled) button.setAttribute("aria-disabled", disabled);
    }
    for (const [id, field] of workerFields) text(field, state.workers[id] + " / " + workerLimit(state, id));
    for (const button of jobs) {
      const id = button.dataset.workerJob;
      disable(button, saves.isLoading() || (button.dataset.direction === "1"
        ? !free || state.workers[id] >= workerLimit(state, id) : !state.workers[id]));
    }
  }
  function tick() {
    const time = now();
    if (!busy() && advanceCity(time)) cacheCity();
    render(time);
  }
  function action(fn) {
    if (saves.isLoading() || saves.isShopBusy()) return false;
    const time = now();
    const advanced = advanceCity(time);
    const applied = fn(time);
    if (advanced || applied) cacheCity(applied);
    render(time);
    return applied;
  }
  for (const [id, button] of buttons) button.addEventListener("click", () => action(() => gather(state.resources, id, resourceCap(state))));
  for (const [id, button] of techButtons) button.addEventListener("click", () => {
    if(state.research?.id===id && state.research.finishesAt>now())shop.openSpeedups("research",state.research,TECH[id].label);
    else action(time => startResearch(state,id,time,shop?.meta()));
  });
  landButton?.addEventListener("click", () => action(() => acquireLand(state)));
  for (const [id, button] of builds) {
    const slot = button.closest(".civ-build-slot");
    button.addEventListener("pointerenter", () => slot.removeAttribute("data-tooltip-dismissed"));
    button.addEventListener("pointerdown", () => slot.setAttribute("data-pointer-focus", ""));
    button.addEventListener("focus", () => slot.removeAttribute("data-tooltip-dismissed"));
    button.addEventListener("blur", () => slot.removeAttribute("data-pointer-focus"));
    button.addEventListener("keydown", event => {
      slot.removeAttribute("data-pointer-focus");
      if (event.key === "Escape") slot.setAttribute("data-tooltip-dismissed", "");
    });
    button.addEventListener("click", () => {
      if(state.construction?.id===id && state.construction.finishesAt>now()){
        slot.setAttribute("data-tooltip-dismissed","");
        shop.openSpeedups("construction",state.construction,BUILDINGS[id].label);
      } else if(id==="townHall")action(time=>beginCityOrder(0,id,time));
      else action(time => startBuilding(state,id,time,shop?.meta()));
    });
  }
  for (const button of jobs) button.addEventListener("click", () => action(() => assignWorker(state, button.dataset.workerJob, Number(button.dataset.direction))));
  for(const [id,input] of productionSliders)input.addEventListener("input",()=>action(()=>setFieldProduction(state,id,Number(input.value))));
  tax?.addEventListener("input", () => action(() => setTaxRate(state, Number(tax.value))));
  syncSieges(now());
  tick();
  return tick;
}
const root = globalThis.document?.getElementById("civilisation");
if (root && new URLSearchParams(globalThis.location.search).get("server") !== "solo") {
  globalThis.location.replace("axolotl-civilisation.html");
} else if (root) {
  const tick = mountCivilisation(root);
  mountController(root);
  if(root.querySelector("[data-civ-radio]"))void import("./axolotl-civilisation-radio.mjs?v=music-tabs-1").then(m=>m.mountCityRadio(root)).catch(console.error);
  setInterval(tick, 200);
  // Returning via browser Back must rehydrate the purchase or relocated city.
  globalThis.addEventListener("pageshow", event => { if(event.persisted) globalThis.location.reload(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
}
