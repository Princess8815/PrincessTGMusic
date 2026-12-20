import {HEROES,HERO_IDS,heroStats} from "./axolotl-civilisation-heroes.mjs";
import {TROOPS} from "./axolotl-civilisation-training.mjs";
import {DUNGEONS,dungeonStatus,marchCapacity,lootCapacity,lootTotal} from "./axolotl-civilisation-expeditions.mjs";

const names = Object.fromEntries(TROOPS.map(t => [t.id,t.name]));
const fortNames = {trap:"Traps",abatis:"Abatis",archerTower:"Archer towers",rollingLog:"Rolling logs",trebuchet:"Trebuchets"};
const format = n => Number(n ?? 0).toLocaleString("en-US");
const positive = (dict,names={}) => Object.entries(dict ?? {}).filter(([,value])=>value>0).map(([key,value])=>format(value)+" "+(names[key] ?? key)).join(" · ");
const secondsLabel = ms => {
  let seconds=Math.max(0,Math.ceil(ms/1000));
  const mins=Math.floor(seconds/60);
  return mins ? mins+"m "+seconds%60+"s" : seconds+"s";
};
const count = roster => Object.values(roster ?? {}).reduce((sum,n)=>sum+n,0);
const boundedTile = n => Number.isFinite(Number(n)) ? Math.max(0,Math.min(31,Math.trunc(Number(n)))) : 16;

export function mountExpeditions(root,{send,onView,cityTile,canSend}={}) {
  const nav=root.querySelector("[data-civ-world]") ?? root.ownerDocument.querySelector("[data-civ-world-header] [data-civ-world]");
  const toolbar=nav?.closest("[data-civ-world-header]");
  if(toolbar) {
    const measure=()=>root.ownerDocument.body.style.setProperty("--civ-toolbar-height",toolbar.offsetHeight+"px");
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
  let view="city", selected=DUNGEONS[0]?.level ?? 1, state, currentTime, error="";
  const form=el("form","civ-exp-card civ-exp-order");
  const fields=new Map();
  for(const troop of TROOPS) {
    const label=el("label","civ-exp-unit");
    const name=el("span","",troop.name);
    const available=el("small","");
    const input=el("input");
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
  stageCard.append(heading,description,gate,guards,defenses,research,loot,clearCount);
  const unitList=el("div","civ-exp-units");
  for (const row of fields.values()) unitList.append(row.label);
  const heroPicker=el("label","civ-exp-hero","Commander ");
  const heroSelect=el("select");
  heroPicker.append(heroSelect);
  let eligibleKey="";
  const total=el("p","civ-exp-order-total");
  const projectedCargo=el("p","civ-exp-muted");
  const tip=el("p","civ-exp-muted","60 seconds to the dungeon and 60 seconds home. Surviving troops carry the loot back.");
  const formFooter=el("div","civ-exp-actions");
  const reset=button("Clear selection");
  reset.addEventListener("click",()=>{
    for(const {input} of fields.values()) input.value="0";
    error="";update();
  });
  const dispatch=button("Send army","civ-exp-button civ-exp-primary");
  dispatch.type="submit";
  formFooter.append(reset,dispatch);
  const validation=el("p","civ-exp-muted");
  validation.setAttribute("aria-live","polite");
  form.append(el("h2","","Assemble your army"),tip,heroPicker,unitList,total,projectedCargo,validation,formFooter);
  form.addEventListener("input",()=>{error="";update();});
  form.addEventListener("submit",event=>{
    event.preventDefault();
    if(dispatch.disabled) return;
    const troops=picked();
    if(!send?.(selected,troops,heroSelect.value)) error="The army could not leave. Check your troops and try again.";
    else {error="";for(const {input} of fields.values()) input.value="0";}
    update();
  });
  const marchStatus=el("p","civ-exp-banner");
  const results=el("section","civ-exp-card civ-exp-results");
  results.hidden=true;
  const resultTitle=el("h2");
  const resultLand=el("p");
  const resultReturned=el("p");
  const resultLosses=el("p");
  const heroResult=el("p"), resultTime=el("p","civ-exp-muted"), cargoSummary=el("p"), walls=el("p");
  const own=el("div"), enemy=el("div"), enemyBefore=el("p"), enemyAfter=el("p"), playerBefore=el("p");
  own.append(el("h3","","Your army"),playerBefore,resultReturned,resultLosses);
  enemy.append(el("h3","","Defenders"),enemyBefore,enemyAfter,walls);
  const armies=el("div","civ-report-armies");
  armies.append(own,enemy);
  results.append(el("span","civ-exp-eyebrow","Latest battle report"),resultTitle,resultTime,armies,resultLand,cargoSummary,heroResult);
  const layout=el("div","civ-exp-layout");
  layout.append(stageCard,form);
  const dungeonContent=el("div","civ-exp-content");
  const dungeonIntro=el("div","civ-exp-intro");
  dungeonIntro.append(el("span","civ-exp-eyebrow","Expeditions"),el("h1","","Dungeon"),el("p","","Clear increasingly defended levels to claim land and plunder. Defenders you leave alive stay until you win."));
  dungeonContent.append(dungeonIntro,stageList,marchStatus,layout,results);
  panels.dungeon.append(dungeonContent);
  const mapContent=el("div","civ-exp-content");
  const mapIntro=el("div","civ-exp-intro");
  mapIntro.append(el("span","civ-exp-eyebrow","Server 1 · Solo"),el("h1","","World map"),el("p","","Your city and dungeon route. Other players are not shown on the Solo server."));
  const mapBox=el("section","civ-exp-card civ-exp-mapcard");
  const mapLegend=el("div","civ-exp-map-legend");
  const mapPosition=el("p","");
  const showDungeon=button("Open Dungeon","civ-exp-button civ-exp-primary");
  showDungeon.addEventListener("click",()=>setView("dungeon",true));
  mapLegend.append(mapPosition,showDungeon);
  const mapGrid=el("div","civ-exp-map-grid");
  mapGrid.setAttribute("role","img");
  const playerMarker=el("span","civ-exp-marker civ-exp-marker-city","◆");
  const dungeonMarker=el("span","civ-exp-marker civ-exp-marker-dungeon","▲");
  const mapLabel=el("span","civ-exp-map-size","32 × 32 area");
  mapGrid.append(playerMarker,dungeonMarker,mapLabel);
  mapBox.append(mapGrid,mapLegend);
  mapContent.append(mapIntro,mapBox);
  panels.map.append(mapContent);

  function setView(next,focus=false) {
    if(!Object.hasOwn(panels,next)) return false;
    if(next!==view) error="";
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
    if(event.key==="Escape" && view!=="city" && !event.defaultPrevented) {event.preventDefault();setView("city",true);}
  };
  root.addEventListener("keydown",escape);
  if(toolbar)nav.addEventListener("keydown",escape);
  function picked(){
    return Object.fromEntries([...fields].flatMap(([id,{input}])=>{
      const value=Number(input.value);
      return Number.isSafeInteger(value)&&value>0 ? [[id,value]] : [];
    }));
  }
  function updateMap(){
    const tile=cityTile?.() ?? {};
    const x=boundedTile(tile.x), z=boundedTile(tile.z ?? tile.y);
    const dx=x<20?x+8:x-8,dz=z<24?z+6:z-6;
    for(const [marker,px,pz] of [[playerMarker,x,z],[dungeonMarker,dx,dz]]){
      marker.style.left=((px+.5)/32*100)+"%";
      marker.style.top=((pz+.5)/32*100)+"%";
    }
    txt(mapPosition,"◆ Your city: "+x+", "+z+"  ·  ▲ Dungeon: "+dx+", "+dz);
    mapGrid.setAttribute("aria-label","Solo map, 32 by 32. Your city at "+x+", "+z+". Dungeon at "+dx+", "+dz+".");
  }
  function update(){
    if(view==="map"){updateMap();return;}
    if(view!=="dungeon"||!state) return;
    const exp=state.expeditions??{};
    const stage=DUNGEONS.find(d=>d.level===selected) ?? DUNGEONS[0];
    if(!stage) return;
    for(const [level,{control,status}] of stageButtons){
      const preview=dungeonStatus(state,level,currentTime);
      const selectedState=level===stage.level;
      control.setAttribute("aria-pressed",String(selectedState));
      txt(status,!preview.unlocked?"Locked":!preview.ready?"Respawning":preview.clears?"Replay ready":"Ready");
    }
    const current=dungeonStatus(state,stage.level,currentTime);
    const march=exp.march;
    const eligible=HERO_IDS.filter(id=>state.heroes?.[id]?.role==="military");
    const key=eligible.map(id=>id+":"+heroStats(state,id).level).join(",");
    if(heroSelect.options.length===0 || key!==eligibleKey){
      const prior=heroSelect.value;
      const options=["",...eligible].map(id=>{
        const option=el("option","",id?HEROES[id].name+" (Lv "+heroStats(state,id).level+")":"No hero");
        option.value=id;return option;
      });
      heroSelect.replaceChildren(...options);
      if(eligible.includes(prior))heroSelect.value=prior;
      eligibleKey=key;
    }
    heroPicker.hidden=!eligible.length;
    heroSelect.disabled=!!march;
    txt(heading,"Level "+stage.level+" · "+stage.name);
    txt(description,stage.description??"");
    txt(gate,!current.unlocked?"Clear Level "+(stage.level-1)+" to unlock.":!current.ready?"Defenders return in "+secondsLabel(current.readyAt-currentTime)+".":"Ready to challenge");
    txt(guards,"Defenders: "+(positive(current.troops,names)||"None remaining"));
    const fortLine=positive(current.forts,fortNames);
    txt(defenses,current.wallHp||fortLine?"Wall: "+format(current.wallHp)+" HP"+(fortLine?" · "+fortLine:""):"No walls or fortifications");
    const tech=Object.entries(stage.tech ?? {}).filter(([,level])=>level>0)
      .map(([key,level])=>key.replace(/([a-z])([A-Z])/g,"$1 $2").toLowerCase()+" "+level).join(" · ");
    txt(research,tech?"Defender tech: "+tech:"No defender technology");
    const lootLine=positive(stage.loot);
    txt(loot,"Victory rewards: "+format(stage.land)+" land"+(lootLine?" · "+lootLine:""));
    txt(clearCount,"Cleared "+format(current.clears)+" time"+(current.clears===1?"":"s")+". Respawns one hour after a win.");
    marchStatus.hidden=!march;
    if(march) {
      const route=march.returnsAt?"Returning from Level ":"Marching to Level ", due=march.returnsAt ?? march.arrivesAt;
      const destination=march.returnsAt?" · Home in ":" · Arrives in ";
      txt(marchStatus,route+march.level+" · "+format(count(march.troops))+" troops"+destination+secondsLabel(due-currentTime)+
        (march.hero?" · Commander: "+HEROES[march.hero].name:""));
    }
    const troops=picked(), qty=count(troops), cap=marchCapacity(state), home=count(state.troops);
    let bad=false;
    for(const [id,{input,available,label}] of fields){
      const owned=state.troops?.[id]??0;
      label.hidden=!owned && !Number(input.value);
      input.max=owned;
      txt(available,format(owned)+" at home");
      if((owned||input.value!=="0")&&!input.validity.valid) bad=true;
    }
    unitList.hidden=!home && [...fields.values()].every(({label})=>label.hidden);
    const blocker=(!current.unlocked?"Unlock this level before sending an army.":!current.ready?"This dungeon is respawning.":march?march.returnsAt?"Wait for your army to return.":"An army is already out.":!cap?"Build a Rally Station to send troops.":!home?"Train troops in Military before sending an army.":bad?"Choose whole quantities that are available at home.":qty>cap?"Your selection exceeds the Rally Station limit.":canSend?.()===false?"Wait for the current save or shop action.":"");
    txt(projectedCargo,qty?"Carrying capacity before battle: "+format(lootCapacity(state,troops))+" resources. Casualties reduce it.":"");
    txt(total,format(qty)+" / "+format(cap)+" troops selected");
    txt(validation,error || blocker);
    dispatch.disabled=!!blocker||!qty;
    reset.disabled=!qty&&!bad;
    const battle=exp.lastBattle;
    results.hidden=!battle;
    if(battle){
      heroResult.hidden=!battle.hero;
      if(battle.hero)txt(heroResult,HEROES[battle.hero].name+": +"+format(battle.heroXp)+" XP");
      txt(resultTitle,(battle.won?"Victory":"Defeat")+" · Level "+battle.level+" · "+format(battle.rounds)+" rounds");
      const modern=Number.isFinite(battle.capacity);
      const pending=march?.returnsAt && march.returnsAt===battle.homeAt;
      const clock=ms=>new Date(ms).toLocaleTimeString([], {hour:"numeric",minute:"2-digit",second:"2-digit"});
      txt(resultTime,"Battle: "+clock(battle.at)+(pending?" · ETA "+clock(battle.homeAt)+" ("+secondsLabel(battle.homeAt-currentTime)+")":
        battle.homeAt?" · Returned at "+clock(battle.homeAt):modern?" · No troops returned":""));
      const sent={};
      for(const id of Object.keys(names)) sent[id]=(battle.returned[id]??0)+(battle.losses[id]??0);
      txt(playerBefore,"Sent: "+(positive(sent,names)||"None"));
      txt(resultReturned,(pending?"Returning: ":"Survived: ")+(positive(battle.returned,names)||"None"));
      txt(resultLosses,"Lost: "+(positive(battle.losses,names)||"None"));
      enemy.hidden=!modern;
      txt(enemyBefore,"At start: "+(positive(battle.enemyBefore,names)||"None"));
      txt(enemyAfter,"Remaining: "+(positive(battle.enemyAfter,names)||"None"));
      walls.hidden=!battle.wallBefore;
      txt(walls,"Wall HP: "+format(battle.wallBefore)+" → "+format(battle.wallAfter));
      const gathered=positive(battle.loot);
      txt(resultLand,battle.won?(pending?"In transit: ":"Delivered: ")+format(battle.land)+" land"+(gathered?" · "+gathered:""):
        "No loot or land. Surviving defenders remain for the next attempt.");
      cargoSummary.hidden=!(modern&&battle.won);
      if(!cargoSummary.hidden){
        const stage=DUNGEONS[battle.level-1], carried=lootTotal(battle.loot);
        txt(cargoSummary,"Cargo: "+format(carried)+" / "+format(battle.capacity)+" capacity · "+format(Math.max(0,lootTotal(stage.loot)-carried))+" resources left behind");
      }
    }
  }
  setView("city");
  return {setView,render(next,now){state=next;currentTime=now;update();}};
}
