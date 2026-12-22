import {marchTime} from "./axolotl-civilisation-march-clock.mjs?v=production-cap-1";
import {CITY_CATALOG,cityPlot} from "./axolotl-civilisation-city-plots.mjs";
import {cityBuildQuote,buildingQuote,constructionMillis,owned} from "./axolotl-civilisation-core.mjs?v=production-cap-1";
import {FIELD_INFO,fieldLevel,plotQuote} from "./axolotl-civilisation-fields.mjs?v=production-cap-1";
import {TECH,durationLabel,researchQuote,researchMillis} from "./axolotl-civilisation-tech.mjs?v=production-cap-1";
import {BARBARIAN_CITIES} from "./axolotl-civilisation-barbarian-cities.mjs?v=production-cap-1";
import {DUNGEONS,marchCapacity,MARCH_MS,RETURN_MS} from "./axolotl-civilisation-expeditions.mjs?v=production-cap-1";
import {battleTile,resourceTile} from "./axolotl-civilisation-world-map.mjs?v=production-cap-1";

const n=new Intl.NumberFormat("en-US");
const count=roster=>Object.values(roster??{}).reduce((sum,qty)=>sum+qty,0);
const remaining=(job,now)=>durationLabel(Math.max(0,Math.ceil((job-now)/1000)));
const idle=(kind,detail)=>({kind,idle:true,label:"Idle",detail,time:""});

export function dungeonQueueMarch(ordinary,waves,cityId,now,{awaitServer=false}={}){
  if(ordinary||cityId==null)return ordinary;
  let earliest;
  for(const wave of waves??[]){
    const due=wave.returnsAt??wave.arrivesAt;
    if(wave.cityId!==cityId||!Number.isFinite(due)||!awaitServer&&due<=now)continue;
    if(!earliest||due<(earliest.returnsAt??earliest.arrivesAt))earliest=wave;
  }
  return earliest?{...earliest,name:"Infinity Dungeon floor "+n.format(earliest.level),queueId:"infinity:"+earliest.id}:undefined;
}

// Private owned-city shipments appear on both cities while outbound. Returning or
// recalled shipments belong only to the sending city; waiting orders have no ETA.
export function selectedCityShipments(transport,cityId,cities=[],now=0,{awaitServer=false}={}){
  if(cityId==null)return [];
  const cityName=id=>cities.find(city=>city.uid===id)?.label??"Former city";
  return (transport?.orders??[]).flatMap(order=>{
    if(order.waiting||order.awaitingRations||!Number.isSafeInteger(order.returnsAt??order.arrivesAt)||(!awaitServer&&(order.returnsAt??order.arrivesAt)<=now))return [];
    const receiving=order.destination===cityId&&order.returnsAt===undefined;
    if(order.origin!==cityId&&!receiving)return [];
    const label=order.kind==="reinforce"?"Reinforcement":"Resource transfer";
    const name=label+(receiving?" from ":" to ")+cityName(receiving?order.origin:order.destination);
    return [{...order,receiving,shipment:true,name,queueId:"shipment:"+order.origin+":"+order.arrivesAt}];
  }).sort((a,b)=>(a.returnsAt??a.arrivesAt)-(b.returnsAt??b.arrivesAt)||a.origin-b.origin);
}
export function cityQueueRows(state,now,{march=state.expeditions?.march,awaitServer=false,pendingBuild=null}={}){
  const job=state.construction, tech=state.research;
  let building=idle("building","No building order"), research=idle("research","No research order");
  if(job){
    const label=CITY_CATALOG[job.id]?.label??FIELD_INFO[job.id]?.label??job.id;
    const plot=job.plot===undefined?null:cityPlot(state,job.plot);
    const current=job.field!==undefined?fieldLevel(state,job.id,job.field):job.plot!==undefined?
      (plot?.id===job.id?plot.level:undefined)??(job.id==="townHall"&&job.plot===0?state.buildings?.townHall??1:0):
      job.id==="townHall"?(state.buildings?.townHall??1):0;
    const target=job.downgrade?Math.max(0,(job.level??current)-1):current+1;
    const direction=job.downgrade?"down":"up";
    const detail=target===0?"Removing "+label:(direction==="down"?"Downgrading ":current?"Upgrading ":"Building ")+label+" to Lv "+n.format(target);
    building={kind:"building",label,detail,target,direction,time:awaitServer&&job.finishesAt<=now?"Confirming":remaining(job.finishesAt,now)};
  }
  if(!job&&pendingBuild){
    const label=CITY_CATALOG[pendingBuild.id]?.label??FIELD_INFO[pendingBuild.id]?.label??pendingBuild.id;
    building={kind:"building",label,detail:pendingBuild.retry?"Confirm previous construction order with Firebase":"Waiting for Firebase to accept construction",time:pendingBuild.retry?"Confirm order":"Submitting",pending:true};
  }
  if(tech){
    const label=TECH[tech.id]?.label??tech.id;
    const target=tech.targetLevel??((state.techLevels?.[tech.id]??0)+1);
    research={kind:"research",label,target,detail:"Researching "+label+" to Lv "+n.format(target),direction:"up",time:awaitServer&&tech.finishesAt<=now?"Confirming":remaining(tech.finishesAt,now)};
  }
  const level=state.buildings?.rallyStation??0,cap=marchCapacity(state);
  const stationed=count(state.troops), ready=Math.min(stationed,cap);
  let marching=idle("march",cap?n.format(ready)+" troop"+(ready===1?"":"s")+" ready to march":"Build a Rally Station to send troops");
  if(march){
    const route=march.route, target=route&&battleTile(route.toX,route.toY), returned=Boolean(march.returnsAt);
    const valley=route&&march.kind==="resource"?resourceTile(route.toX,route.toY,{worldX:route.fromX,worldY:route.fromY}):null;
    const label=march.name??(target?.kind==="barbarian"?BARBARIAN_CITIES[target.level-1]?.name:valley?valley.label+" gathering":DUNGEONS[march.level-1]?.name);
    const troops=count(march.troops), wounded=count(march.wounded);
    marching={kind:"march",label:label??"Army march",heading:returned?"Returning":march.receiving?"Receiving":"Marching",detail:(returned?"Returning":march.receiving?"Incoming":"Outbound")+" · "+n.format(troops)+" troop"+(troops===1?"":"s")+(wounded?" · "+n.format(wounded)+" wounded":""),
      time:marchTime(march,now),...(march.shipment?{shipment:true}:{})};
  }
  marching.note=cap?"Rally Station Lv "+level+" · "+n.format(cap)+" per march"+(stationed>ready?" · "+n.format(stationed)+" at home":""):"Rally Station not built";
  return [building,research,marching];
}


export const queueFillPercent=(started,finishes,now)=>Math.max(0,Math.min(100,Math.floor((now-started)/Math.max(1,finishes-started)*100)));

export function queueTiming(state,kind,{march=state.expeditions?.march}={}){
  const job=state.construction, tech=state.research;
  if(kind==="building"&&job){
    if(job.downgrade)return {key:"down:"+job.id+":"+(job.plot??job.field),finish:job.finishesAt,duration:job.duration,exactStart:job.finishesAt-job.duration};
    const q=job.plot!==undefined?cityBuildQuote({...state,construction:null},job.plot,job.id):
      Object.hasOwn(FIELD_INFO,job.id)?plotQuote(state,job.id,job.field??null):buildingQuote(job.id,owned(state,job.id),state);
    const duration=q?constructionMillis(state,q):1000;
    return {key:[job.id,job.plot,job.field].join(":"),finish:job.finishesAt,duration};
  }
  if(kind==="research"&&tech){
    const q=researchQuote(state,tech.id);
    return {key:tech.id,finish:tech.finishesAt,duration:q?researchMillis(state,q):1000};
  }
  if(kind==="march"&&march){
    const finish=march.returnsAt??march.arrivesAt;
    const duration=march.recalledAt!==undefined?Math.max(1,finish-march.recalledAt):march.route?.travelMs??march.travelMs??(march.returnsAt?RETURN_MS:MARCH_MS);
    return {key:String(march.queueId??march.arrivesAt)+(march.returnsAt?":return":":out"),finish,duration,exactStart:finish-duration};
  }
  return null;
}

export function incomingQueueRows(incoming,now,{awaitServer=false}={}){
  return (incoming??[]).filter(order=>order.kind!=="scout"&&order.kind!=="spy"&&!order.covert&&Number.isFinite(order.arrivesAt)&&(awaitServer||order.arrivesAt>now))
    .map(order=>({id:String(order.id),from:order.attackerName||"Enemy army",to:order.cityName||"Your city",time:marchTime(order,now)}));
}

function setLayoutValue(node,name,value){
  if(node.style.getPropertyValue(name)!==value)node.style.setProperty(name,value);
}
export function cityRailOffset(surfaceTop,deskTop){
  return Math.max(0,surfaceTop-deskTop);
}

export function mountCityQueues(root){
  const panel=root.querySelector("[data-city-queues]");
  if(!panel||!root.ownerDocument)return {render(){}};
  const parent=panel.parentElement, view=root.ownerDocument.defaultView;
  const doc=root.ownerDocument, cityView=parent.parentElement;
  const surfaces="#city-grid-panel:not([hidden]) .civ-planner-board, #resources-panel:not([hidden]) .civ-field-grid, #prestige-panel:not([hidden]), #army-panel:not([hidden])";
  const drawPlacement=()=>{
    if(cityView.hidden)return;
    const surface=[...parent.querySelectorAll(surfaces)].find(node=>node.getClientRects().length);
    const offset=surface?cityRailOffset(surface.getBoundingClientRect().top,parent.getBoundingClientRect().top):0;
    setLayoutValue(parent,"--city-rail-top",offset+"px");
  };
  let placementFrame=0;
  const schedulePlacement=()=>{
    if(!view||placementFrame||cityView.hidden)return;
    placementFrame=view.requestAnimationFrame(()=>{placementFrame=0;drawPlacement();});
  };
  if(view?.ResizeObserver){
    const observer=new view.ResizeObserver(schedulePlacement);
    for(const element of [parent,cityView,...parent.querySelectorAll("#village-panel, #city-grid-panel, #resources-panel, #prestige-panel, #army-panel, .civ-starter-strip, .civ-tabs")])observer.observe(element);
  }
  view?.addEventListener("resize",schedulePlacement,{passive:true});
  parent.addEventListener("click",schedulePlacement);
  drawPlacement();
  const otherQueues=[];
  for(const workspace of root.querySelectorAll("[data-queue-workspace]")){
    const viewName=workspace.dataset.queueWorkspace, rail=panel.cloneNode(true);
    rail.removeAttribute("data-city-queues");
    rail.dataset.selectedCityQueues=viewName;
    if(viewName==="dungeon")rail.dataset.dungeonQueues="";
    rail.classList.add("civ-selected-city-queues");
    rail.setAttribute("aria-label","Selected city queues");
    for(const node of rail.querySelectorAll("[id]"))node.id+="--"+viewName;
    for(const node of rail.querySelectorAll("[aria-describedby]")){
      node.setAttribute("aria-describedby",node.getAttribute("aria-describedby").split(/\s+/).map(id=>id+"--"+viewName).join(" "));
    }
    workspace.append(rail);otherQueues.push(mountQueuePanel(rail,doc));
  }
  const cityQueues=mountQueuePanel(panel,doc,schedulePlacement);
  return {render(state,time,movements={}){
    cityQueues.render(state,time,movements);
    const selected={...movements,march:movements.dungeonMarch??movements.march,incoming:movements.dungeonIncoming??movements.incoming};
    for(const rail of otherQueues)rail.render(state,time,selected);
  }};
}
function mountQueuePanel(panel,doc,schedulePlacement=()=>{}){
  const trackers=new Map(), visibleDetails=new Map();
  for(const kind of ["building","research"]){
    const node=panel.querySelector('[data-city-queue="'+kind+'"]');
    const summary=doc.createElement("div"), arrow=doc.createElement("span"), copy=doc.createElement("span");
    const transition=doc.createElement("span"), target=doc.createElement("span");
    summary.className="civ-queue-summary";
    summary.hidden=true;
    summary.setAttribute("aria-hidden","true");
    arrow.className="civ-queue-arrow";
    copy.className="civ-queue-copy";
    transition.className="civ-queue-transition";
    transition.append(target,arrow);
    summary.append(copy,transition);
    node.querySelector(".civ-queue-heading").after(summary);
    visibleDetails.set(kind,{summary,arrow,copy,target});
  }
  const marchNode=panel.querySelector('[data-city-queue="march"]');
  const shipmentLabel=doc.createElement("div");shipmentLabel.className="civ-queue-shipment-label";shipmentLabel.dataset.shipmentLabel="";shipmentLabel.hidden=true;
  marchNode.querySelector(".civ-queue-heading").after(shipmentLabel);
  const shipmentRows=doc.createElement("ul");shipmentRows.className="civ-queue-shipments";shipmentRows.dataset.shipmentQueues="";
  shipmentRows.setAttribute("aria-label","Other friendly city shipments");shipmentRows.hidden=true;
  marchNode.closest("ul").after(shipmentRows);
  let shipmentKey="";
  function drawShipments(orders,primary,time){
    const extra=(orders??[]).filter(order=>order.queueId!==primary?.queueId);
    const key=JSON.stringify(extra.map(order=>[order.queueId,order.name,order.returnsAt,order.receiving]));
    if(key!==shipmentKey){
      shipmentKey=key;shipmentRows.replaceChildren(...extra.map(order=>{
        const li=doc.createElement("li"),head=doc.createElement("div"),label=doc.createElement("span"),timer=doc.createElement("span"),detail=doc.createElement("div");
        head.className="civ-queue-heading";label.textContent=order.returnsAt?"Returning":order.receiving?"Receiving":"Marching";
        timer.dataset.shipmentTime="";detail.className="civ-queue-shipment-label";detail.textContent=order.name;
        head.append(label,timer);li.append(head,detail);return li;
      }));shipmentRows.hidden=!extra.length;
    }
    extra.forEach((order,index)=>{const timeNode=shipmentRows.children[index].querySelector("[data-shipment-time]"),value=marchTime(order,time);if(timeNode.textContent!==value)timeNode.textContent=value;});
  }
  const threatRows=panel.querySelector("[data-incoming-marches]"), announcement=panel.querySelector("[data-incoming-announcement]");
  let threatKey="", previousState;
  function drawIncoming(rows){
    if(!threatRows)return;
    const key=JSON.stringify(rows.map(({id,from,to})=>[id,from,to]));
    if(key!==threatKey){
      threatKey=key;
      threatRows.replaceChildren(...rows.map(({from,to})=>{
        const row=doc.createElement("li"), header=doc.createElement("div"), label=doc.createElement("span"), timer=doc.createElement("span"), details=doc.createElement("div");
        header.className="civ-queue-heading";label.textContent="Incoming";timer.dataset.incomingTime="";
        details.className="civ-queue-incoming-detail";details.textContent=from+" → "+to;
        header.append(label,timer);row.append(header,details);return row;
      }));
      threatRows.hidden=!rows.length;
      if(announcement)announcement.textContent=rows.length===0?"":rows.length+" incoming enemy "+(rows.length===1?"march":"marches")+". "+rows.map(r=>r.from+" targeting "+r.to).join(". ");
    }
    rows.forEach(({time},i)=>{const timer=threatRows.children[i].querySelector("[data-incoming-time]");if(timer.textContent!==time)timer.textContent=time;});
  }
  return {render(state,time,movements={}){
    if(state!==previousState){trackers.clear();previousState=state;}
    const rows=cityQueueRows(state,time,movements);
    drawShipments(movements.shipments,movements.march,time);
    drawIncoming(incomingQueueRows(movements.incoming,time,movements));
    schedulePlacement();
    for(const row of rows){
      const node=panel.querySelector('[data-city-queue="'+row.kind+'"]');
      const heading=node.querySelector("[data-march-heading]");
      if(row.kind==="march"){shipmentLabel.hidden=!row.shipment;const value=row.shipment?row.label:"";if(shipmentLabel.textContent!==value)shipmentLabel.textContent=value;}
      if(heading&&heading.textContent!==(row.heading??"Marching"))heading.textContent=row.heading??"Marching";
      const timing=queueTiming(state,row.kind,movements), tracker=trackers.get(row.kind);
      let percent=0;
      if(timing){
        const start=timing.exactStart??(tracker?.key===timing.key&&tracker.finish>time?tracker.start:
          tracker===null?time:Math.min(time,timing.finish-timing.duration));
        percent=queueFillPercent(start,timing.finish,time);
        trackers.set(row.kind,{key:timing.key,start,finish:timing.finish});
      }else trackers.set(row.kind,null);
      const idle=String(Boolean(row.idle));
      if(node.dataset.idle!==idle)node.dataset.idle=idle;
      const status=node.querySelector("[data-queue-time]"),display=row.time||"Idle";
      if(status.textContent!==display)status.textContent=display;
      const visible=visibleDetails.get(row.kind);
      if(visible){
        visible.summary.hidden=Boolean(row.idle);
        const direction=row.direction??"";
        if(visible.summary.dataset.direction!==direction)visible.summary.dataset.direction=direction;
        const label=row.idle?"":row.label, target=row.idle||row.pending?"":">> "+n.format(row.target);
        if(visible.copy.textContent!==label)visible.copy.textContent=label;
        if(visible.target.textContent!==target)visible.target.textContent=target;
        const arrow=direction==="up"?"↑":direction==="down"?"↓":"";
        visible.arrow.hidden=!arrow;
        if(visible.arrow.textContent!==arrow)visible.arrow.textContent=arrow;
      }
      const details=[row.idle||visible?"":row.label,row.detail,row.note].filter(Boolean).join(" · ");
      const desc=node.querySelector("[data-queue-description]");
      if(desc.textContent!==details){desc.textContent=details;node.title=details;}
      node.querySelector(".civ-queue-track").hidden=!timing;
      const fill=percent+"%";
      if(node.style.getPropertyValue("--queue-fill")!==fill)node.style.setProperty("--queue-fill",fill);
    }
  }};
}
