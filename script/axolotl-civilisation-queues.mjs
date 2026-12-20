import {CITY_CATALOG,cityPlot} from "./axolotl-civilisation-city-plots.mjs";
import {FIELD_INFO,fieldLevel} from "./axolotl-civilisation-fields.mjs";
import {TECH,durationLabel} from "./axolotl-civilisation-tech.mjs?v=heroes-1";
import {BARBARIAN_CITIES} from "./axolotl-civilisation-barbarian-cities.mjs";
import {DUNGEONS,marchCapacity} from "./axolotl-civilisation-expeditions.mjs";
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
    const upgrade=job.field!==undefined?fieldLevel(state,job.id,job.field)+1:plot?.id?(plot.level??0)+1:null;
    building={kind:"building",label,detail:upgrade?"Upgrading to level "+n.format(upgrade):"Under construction",time:remaining(job.finishesAt,now)};
  }
  if(tech)research={kind:"research",label:TECH[tech.id]?.label??tech.id,detail:"Researching level "+((state.techLevels?.[tech.id]??0)+1),time:remaining(tech.finishesAt,now)};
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

export function mountCityQueues(root){
  const panel=root.querySelector("[data-city-queues]");
  if(!panel||!root.ownerDocument)return {render(){}};
  const parent=panel.parentElement;
  const doc=root.ownerDocument, view=doc.defaultView;
  const drawPlacement=()=>{
    if(parent.hidden)return;
    const box=parent.getBoundingClientRect();
    const openSpace=doc.documentElement.clientWidth-box.right;
    // Keep the existing city width. When the side gutter is too narrow, use the compact strip above it.
    const gutter=Math.floor(openSpace);
    const placement=gutter>=172?"side":"strip";
    if(placement==="side"&&panel.style.getPropertyValue("--queue-gutter")!==gutter+"px")panel.style.setProperty("--queue-gutter",gutter+"px");
    if(panel.dataset.placement!==placement)panel.dataset.placement=placement;
  };
  if(view?.ResizeObserver){const observer=new view.ResizeObserver(drawPlacement);observer.observe(parent);observer.observe(doc.documentElement);}
  view?.addEventListener("resize",drawPlacement,{passive:true});
  let prior,wasHidden;
  return {render(state,time){
    const rows=cityQueueRows(state,time);
    // The view may have just been revealed after switching from Map or Dungeon.
    if(parent.hidden!==wasHidden){wasHidden=parent.hidden;drawPlacement();}
    const key=JSON.stringify(rows);
    if(key===prior)return;
    prior=key;
    for(const row of rows){
      const node=panel.querySelector('[data-city-queue="'+row.kind+'"]');
      const text=(selector,value)=>{const field=node.querySelector(selector);if(field&&field.textContent!==value)field.textContent=value;};
      node.dataset.idle=String(Boolean(row.idle));
      text("[data-queue-label]",row.label);
      text("[data-queue-detail]",row.detail);
      text("[data-queue-time]",row.time);
      text("[data-queue-note]",row.note??"");
      node.querySelector("[data-queue-time]").hidden=!row.time;
    }
  }};
}
