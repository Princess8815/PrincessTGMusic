import {PLAN_SIZE,hallCells,normalizeTownPlan} from "./axolotl-civilisation-planner.mjs";

import {TOWN_WIDTH,TOWN_HEIGHT,PLANNER_SITES,makePlannerScene,makePlannerHall,PLANNER_HALL_BOX,makeTownBuilding,BUILDING_ART_BOX} from "./axolotl-civilisation-city-isometric.mjs?v=building-art-1";

import {CITY_CATALOG,CITY_WALL_INDEX} from "./axolotl-civilisation-city-plots.mjs?v=plan-iso-1";

const TOTAL=PLAN_SIZE*PLAN_SIZE;
const titleFor=id=>String(id).replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
const setText=(node,text)=>{if(node.textContent!==text)node.textContent=text;};

export function mountTownPlanner(host,{read,getPlot,onBuild,onOpen,directFacilities=false}={}){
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
  let state,selected=null,focusCell=0,message="",sceneKey="",hallKey="";
  const title=el("h2","civ-planner-title","City layout");
  const panel=el("section","civ-planner");
  panel.append(title);
  const controls=el("div","civ-planner-tools");
  const manage=makeButton("civ-planner-manage","Manage Town Hall",()=>onOpen?.("townHall",0));
  controls.append(manage);
  const help=el("p","civ-planner-help","Select an open plot to build, or a building to use it.");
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
  const wallControl=makeButton("civ-wall-keyboard","",()=>onBuild?.(CITY_WALL_INDEX));
  wallControl.dataset.cityWall="";wallControl.setAttribute("aria-haspopup","dialog");
  scene.addEventListener("click",event=>{if(event.target.closest(".civ-perimeter-wall-art")){wallControl.focus({preventScroll:true});wallControl.click();}});
  board.append(scene,models,targets);targets.append(wallControl);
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
    b.addEventListener("focus",()=>{focusCell=index;render();});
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
  const stage=el("div","civ-city-board-stage");
  stage.append(board);
  panel.append(controls,help,stage,feedback);
  host.append(panel);
  function planNow(){return normalizeTownPlan(read());}
  function choose(index){
    if(!state)return;
    const plan=planNow();
    if(hallCells(plan.hall).includes(index)){onOpen?.("townHall",0);return;}
    if(plan.roads.includes(index)){message="Road. Choose an open plot to build.";render();return;}
    selected=index;message="";render();
    const plot=getPlot(state,index+1);
    if(directFacilities&&["school","tavern","feastingHall"].includes(plot?.id)&&onOpen?.(plot.id,index+1))return;
    onBuild?.(index+1);
  }
  function render(){
    if(!state||host.hidden){return;}
    const wall=getPlot(state,CITY_WALL_INDEX);
    const wallName=wall?.pending?"Walls construction in progress":wall?.level?"Walls, level "+wall.level:"Build Walls";
    if(wallControl.getAttribute("aria-label")!==wallName)wallControl.setAttribute("aria-label",wallName);
    const plan=planNow();
    const hall=new Set(hallCells(plan.hall));
    const roads=new Set(plan.roads);
    manage.hidden=hall.size>0||typeof onOpen!=="function";
    controls.hidden=manage.hidden;
    const builtWalls=(wall?.level??0)>0;
    const nextSceneKey=plan.hall+"|"+plan.roads.join(",")+"|"+builtWalls;
    if(sceneKey!==nextSceneKey){scene.replaceChildren(makePlannerScene(doc,plan,builtWalls?1:0));sceneKey=nextSceneKey;}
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
    for(const [index,b] of tiles.entries()){
      const plot=getPlot(state,index+1);
      const id=plot?.id??plot?.pending?.id;
      const label=id?(plot?.label||CITY_CATALOG[id]?.label||titleFor(id)):"";
      const title=hall.has(index)?"Town Hall":roads.has(index)?"Road":label||"Empty plot";
      b.dataset.terrain=hall.has(index)?"hall":roads.has(index)?"road":id?"building":"empty";
      b.dataset.pending=String(!!plot?.pending);
      b.tabIndex=index===focusCell?0:-1;
      b.setAttribute("aria-label",title+", row "+(Math.floor(index/PLAN_SIZE)+1)+", column "+(index%PLAN_SIZE+1));
      b.setAttribute("aria-pressed",String(selected===index));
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
  }
  return {update(next){state=next;render();}};
}
