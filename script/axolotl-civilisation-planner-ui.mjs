import {PLAN_SIZE,hallCells,normalizeTownPlan,editTownPlan} from "./axolotl-civilisation-planner.mjs";

import {TOWN_WIDTH,TOWN_HEIGHT,PLANNER_SITES,makePlannerScene,makePlannerHall,PLANNER_HALL_BOX,makeTownBuilding,BUILDING_ART_BOX} from "./axolotl-civilisation-city-isometric.mjs?v=front-wall-1";

import {CITY_CATALOG} from "./axolotl-civilisation-city-plots.mjs?v=plan-iso-1";

const MODES=[
  ["play","Play","Select an open plot to build, or a building to use it."],
  ["road","Road","Select a lot to lay a road."],
  ["hall","Town Hall","Select the first lot in a 3-column by 2-row footprint."],
  ["clear","Erase","Select a road or Town Hall square to clear it."],
];
const TOTAL=PLAN_SIZE*PLAN_SIZE;
const titleFor=id=>String(id).replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
const setText=(node,text)=>{if(node.textContent!==text)node.textContent=text;};

export function mountTownPlanner(host,{read,save,getPlot,onBuild,onOpen,onRemove,subscribe}={}){
  if(!host||typeof read!=="function"||typeof getPlot!=="function")return {update(){}};
  const doc=host.ownerDocument;
  const el=(tag,css,label)=>{
    const element=doc.createElement(tag);
    if(css)element.className=css;
    if(label)element.textContent=label;
    return element;
  };
  const makeButton=(css,label,handler)=>{
    const b=el("button","ptg-theme-exempt "+css,label);
    b.type="button";b.addEventListener("click",handler);return b;
  };
  let state,selected=null,hovered=null,focusCell=0,mode="play",message="",sceneKey="",hallKey="";
  const title=el("h2","civ-planner-title","City layout");
  const panel=el("section","civ-planner");
  panel.append(title);
  const controls=el("div","civ-planner-tools");
  controls.setAttribute("role","group");
  controls.setAttribute("aria-label","City layout tools");
  const modeNodes=new Map(MODES.map(([id,label])=>{
    const b=makeButton("civ-planner-tool",label,()=>{
      mode=id;message="";selected=null;hovered=null;render();
    });
    b.dataset.planTool=id;controls.append(b);return [id,b];
  }));
  if(typeof onOpen==="function"){
    controls.append(makeButton("civ-planner-manage","Manage Town Hall",()=>onOpen("townHall",0)));
  }
  const help=el("p","civ-planner-help");
  const board=el("div","civ-planner-board");
  board.setAttribute("role","group");board.setAttribute("aria-label","7 by 7 city layout");
  const percent=(value,total)=>value/total*100+"%";
  function modelPosition(model,point,box){
    model.style.setProperty("--model-x",percent(point.px-box.width/2,TOWN_WIDTH));
    model.style.setProperty("--model-y",percent(point.py-box.base,TOWN_HEIGHT));
    model.style.setProperty("--model-width",percent(box.width,TOWN_WIDTH));
    model.style.setProperty("--model-height",percent(box.height,TOWN_HEIGHT));
    model.style.zIndex=String(Math.round(point.py));
  }
  const scene=el("div","civ-planner-scene"),models=el("div","civ-planner-models"),targets=el("div","civ-planner-targets");
  scene.setAttribute("aria-hidden","true");models.setAttribute("aria-hidden","true");
  const hallArt=el("span","civ-planner-model civ-planner-hall");hallArt.hidden=true;models.append(hallArt);
  board.append(scene,models,targets);
  const lotModels=PLANNER_SITES.map(site=>{
    const frame=el("span","civ-planner-model");
    frame.hidden=true;modelPosition(frame,site,BUILDING_ART_BOX);models.append(frame);
    return {frame,id:null};
  });
  const tiles=Array.from({length:TOTAL},(_,index)=>{
    const b=makeButton("civ-planner-cell","",()=>choose(index));
    const site=PLANNER_SITES[index];
    b.style.setProperty("--lot-x",percent(site.px,TOWN_WIDTH));
    b.style.setProperty("--lot-y",percent(site.py,TOWN_HEIGHT));
    b.dataset.planCell=String(index);targets.append(b);
    b.addEventListener("pointerenter",()=>{hovered=index;if(mode==="hall")render();});
    b.addEventListener("pointerleave",()=>{hovered=null;if(mode==="hall")render();});
    b.addEventListener("focus",()=>{focusCell=index;hovered=index;render();});
    b.addEventListener("blur",()=>{hovered=null;if(mode==="hall")render();});
    b.addEventListener("keydown",event=>{
      const col=index%PLAN_SIZE,row=Math.floor(index/PLAN_SIZE);
      const next=event.key==="ArrowLeft"&&col>0?index-1:
        event.key==="ArrowRight"&&col<PLAN_SIZE-1?index+1:
        event.key==="ArrowUp"&&row>0?index-PLAN_SIZE:
        event.key==="ArrowDown"&&row<PLAN_SIZE-1?index+PLAN_SIZE:
        event.key==="Home"?index-col:event.key==="End"?index-col+PLAN_SIZE-1:null;
      if(next===null)return;
      event.preventDefault();tiles[next].focus();
    });
    return b;
  });
  const feedback=el("p","civ-planner-feedback");
  feedback.setAttribute("role","status");
  const remove=makeButton("civ-planner-remove","Remove Hut",()=>{
    const entry=selected===null?null:getPlot(state,selected+1);
    if(mode!=="play"||entry?.id!=="hut"||!onRemove)return;
    const index=selected;
    if(onRemove(index+1)!==false){
      selected=null;message="";render();
      if(doc.activeElement===remove||doc.activeElement===doc.body)tiles[index].focus();
    }
  });
  remove.hidden=true;
  panel.append(controls,help,board,feedback,remove);
  host.append(panel);
  function planNow(){return normalizeTownPlan(read());}
  function occupied(){
    const cells=[];
    for(let i=0;i<TOTAL;i++){
      const plot=getPlot(state,i+1);
      if(plot?.id||plot?.pending)cells.push(i);
    }
    return cells;
  }
  function choose(index){
    if(!state)return;
    const before=planNow();
    if(mode==="play"){
      if(hallCells(before.hall).includes(index)){onOpen?.("townHall",0);return;}
      if(before.roads.includes(index)){message="Road. Choose an open plot to build.";render();return;}
      selected=index;message="";render();onBuild?.(index+1);return;
    }
    const edited=editTownPlan(before,mode,index,occupied());
    if(edited.reason){message=edited.reason;render();return;}
    if(JSON.stringify(before)===JSON.stringify(edited.plan)){message="";render();return;}
    if(typeof save!=="function"||save(edited.plan)===false){message="Layout could not be saved.";render();return;}
    message=mode==="hall"?"Town Hall placed.":mode==="road"?(edited.plan.roads.includes(index)?"Road placed.":"Road removed."):"Tile cleared.";
    render();
  }
  function render(){
    for(const [id,b] of modeNodes)b.setAttribute("aria-pressed",String(mode===id));
    setText(help,MODES.find(([id])=>id===mode)[2]);
    if(!state||host.hidden){return;}
    const plan=planNow();
    const hall=new Set(hallCells(plan.hall));
    const roads=new Set(plan.roads);
    const nextSceneKey=plan.hall+"|"+plan.roads.join(",");
    if(sceneKey!==nextSceneKey){scene.replaceChildren(makePlannerScene(doc,plan));sceneKey=nextSceneKey;}
    const building=getPlot(state,0), hallLevel=building?.level??state.buildings?.townHall??1;
    const hallPending=!!building?.pending;
    const nextHallKey=plan.hall+"|"+hallLevel+"|"+hallPending;
    if(hallKey!==nextHallKey){
      hallArt.hidden=!hall.size;
      if(hall.size){
        const footprint=[...hall], a=PLANNER_SITES[footprint[0]], b=PLANNER_SITES[footprint.at(-1)];
        modelPosition(hallArt,{px:(a.px+b.px)/2,py:(a.py+b.py)/2},PLANNER_HALL_BOX);
        hallArt.replaceChildren(makePlannerHall(doc,plan.hall,hallLevel,hallPending));
      }else hallArt.replaceChildren();
      hallKey=nextHallKey;
    }
    let highlight=new Set(),invalid=false;
    if(mode==="hall"&&hovered!==null){
      highlight=new Set(hallCells(hovered));
      if(!highlight.size)highlight.add(hovered);
      invalid=!!editTownPlan(plan,"hall",hovered,occupied()).reason;
    }
    for(const [index,b] of tiles.entries()){
      const plot=getPlot(state,index+1);
      const id=plot?.id??plot?.pending?.id;
      const label=id?(plot?.label||CITY_CATALOG[id]?.label||titleFor(id)):"";
      const title=hall.has(index)?"Town Hall":roads.has(index)?"Road":label||"Empty plot";
      b.dataset.terrain=hall.has(index)?"hall":roads.has(index)?"road":id?"building":"empty";
      b.dataset.preview=highlight.has(index)?invalid?"blocked":"valid":"";
      b.dataset.pending=String(!!plot?.pending);
      b.tabIndex=index===focusCell?0:-1;
      b.setAttribute("aria-label",title+", row "+(Math.floor(index/PLAN_SIZE)+1)+", column "+(index%PLAN_SIZE+1));
      b.setAttribute("aria-pressed",String(mode==="play"&&selected===index));
      b.title=title;
      const model=lotModels[index], shownId=b.dataset.terrain==="building"?id:null;
      if(model.id!==shownId){
        model.frame.hidden=!shownId;
        model.frame.replaceChildren(...(shownId?[makeTownBuilding(doc,shownId,plot?.group??CITY_CATALOG[shownId]?.group)]:[]));
        model.id=shownId;
      }
      model.frame.dataset.pending=String(!!plot?.pending);
    }
    setText(feedback,message);
    feedback.hidden=!message;
    remove.hidden=mode!=="play"||selected===null||getPlot(state,selected+1)?.id!=="hut"||typeof onRemove!=="function";
  }
  subscribe?.(()=>render());
  return {update(next){state=next;render();}};
}
