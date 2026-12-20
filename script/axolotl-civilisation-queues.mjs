import {CITY_CATALOG,cityPlot} from "./axolotl-civilisation-city-plots.mjs";
import {cityBuildQuote,buildingQuote,constructionMillis,owned} from "./axolotl-civilisation-core.mjs";
import {FIELD_INFO,fieldLevel,plotQuote} from "./axolotl-civilisation-fields.mjs";
import {TECH,durationLabel,researchQuote,researchMillis} from "./axolotl-civilisation-tech.mjs?v=heroes-1";
import {BARBARIAN_CITIES} from "./axolotl-civilisation-barbarian-cities.mjs";
import {DUNGEONS,marchCapacity,MARCH_MS,RETURN_MS} from "./axolotl-civilisation-expeditions.mjs";
import {battleTile,resourceTile} from "./axolotl-civilisation-world-map.mjs";

const n=new Intl.NumberFormat("en-US");
const count=roster=>Object.values(roster??{}).reduce((sum,qty)=>sum+qty,0);
const remaining=(job,now)=>durationLabel(Math.max(0,Math.ceil((job-now)/1000)));
const idle=(kind,detail)=>({kind,idle:true,label:"Idle",detail,time:""});

export function cityQueueRows(state,now){
  const job=state.construction, tech=state.research, march=state.expeditions?.march;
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
    building={kind:"building",label,detail,target,direction,time:remaining(job.finishesAt,now)};
  }
  if(tech){
    const label=TECH[tech.id]?.label??tech.id;
    const target=tech.targetLevel??((state.techLevels?.[tech.id]??0)+1);
    research={kind:"research",label,target,detail:"Researching "+label+" to Lv "+n.format(target),direction:"up",time:remaining(tech.finishesAt,now)};
  }
  const level=state.buildings?.rallyStation??0,cap=marchCapacity(state);
  const stationed=count(state.troops), ready=Math.min(stationed,cap);
  let marching=idle("march",cap?n.format(ready)+" troop"+(ready===1?"":"s")+" ready to march":"Build a Rally Station to send troops");
  if(march){
    const route=march.route, target=route&&battleTile(route.toX,route.toY), returned=Boolean(march.returnsAt);
    const valley=route&&march.kind==="resource"?resourceTile(route.toX,route.toY,{worldX:route.fromX,worldY:route.fromY}):null;
    const label=target?.kind==="barbarian"?BARBARIAN_CITIES[target.level-1]?.name:valley?valley.label+" gathering":DUNGEONS[march.level-1]?.name;
    const troops=count(march.troops), wounded=count(march.wounded);
    marching={kind:"march",label:label??"Army march",detail:(returned?"Returning":"Outbound")+" · "+n.format(troops)+" troop"+(troops===1?"":"s")+(wounded?" · "+n.format(wounded)+" wounded":""),
      time:remaining(march.returnsAt??march.arrivesAt,now)};
  }
  marching.note=cap?"Rally Station Lv "+level+" · "+n.format(cap)+" per march"+(stationed>ready?" · "+n.format(stationed)+" at home":""):"Rally Station not built";
  return [building,research,marching];
}


export const queueFillPercent=(started,finishes,now)=>Math.max(0,Math.min(100,Math.floor((now-started)/Math.max(1,finishes-started)*100)));

export function queueTiming(state,kind){
  const job=state.construction, tech=state.research, march=state.expeditions?.march;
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
    const duration=march.route?.travelMs??(march.returnsAt?RETURN_MS:MARCH_MS);
    return {key:String(march.arrivesAt)+(march.returnsAt?":return":":out"),finish,duration,exactStart:finish-duration};
  }
  return null;
}

function setLayoutValue(node,name,value){
  if(node.style.getPropertyValue(name)!==value)node.style.setProperty(name,value);
}
export function placeRail(node,space,hasBoard){
  const gutter=Math.floor(space);
  const placement=hasBoard&&gutter>=172?"side":"strip";
  if(placement==="side")setLayoutValue(node,"--city-rail-gutter",gutter+"px");
  if(node.dataset.placement!==placement)node.dataset.placement=placement;
}

export function mountCityQueues(root){
  const panel=root.querySelector("[data-city-queues]");
  if(!panel||!root.ownerDocument)return {render(){}};
  const parent=panel.parentElement, resources=parent.querySelector("[data-city-resources]");
  const doc=root.ownerDocument, view=doc.defaultView;
  const drawPlacement=()=>{
    if(parent.hidden)return;
    const box=parent.getBoundingClientRect();
    const board=parent.querySelector("#city-grid-panel:not([hidden]) .civ-planner-board, #resources-panel:not([hidden]) .civ-field-grid");
    const boardBox=board?.getBoundingClientRect();
    const hasBoard=Boolean(boardBox?.width);
    if(hasBoard){
      setLayoutValue(parent,"--city-rail-top",Math.max(0,boardBox.top-box.top)+"px");
    }
    // Only occupy existing gutters; keep the board's dimensions and stack panels on small screens.
    const sidebar=doc.querySelector(".ptg-sidebar");
    const sidebarRight=sidebar&&view.matchMedia("(min-width:851px)").matches?sidebar.getBoundingClientRect().right:0;
    placeRail(panel,doc.documentElement.clientWidth-box.right,hasBoard);
    if(resources)placeRail(resources,box.left-Math.max(0,sidebarRight),hasBoard);
  };
  if(view?.ResizeObserver){
    const observer=new view.ResizeObserver(drawPlacement);
    for(const element of [parent,doc.documentElement,...parent.querySelectorAll(".civ-resources,#city-grid-panel,#resources-panel")])observer.observe(element);
  }
  view?.addEventListener("resize",drawPlacement,{passive:true});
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
  let previousState,wasHidden;
  return {render(state,time){
    if(state!==previousState){trackers.clear();previousState=state;}
    const rows=cityQueueRows(state,time);
    if(parent.hidden!==wasHidden){wasHidden=parent.hidden;drawPlacement();}
    for(const row of rows){
      const node=panel.querySelector('[data-city-queue="'+row.kind+'"]');
      const timing=queueTiming(state,row.kind), tracker=trackers.get(row.kind);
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
        const label=row.idle?"":row.label, target=row.idle?"":">> "+n.format(row.target);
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
