import {TOWN_WIDTH,TOWN_HEIGHT,TOWN_SITES,TOWN_HALL_SITE,HALL_ART_BOX,directionalTownSite,makeTownScene,makeTownBuilding,makeTownHall,BUILDING_ART_BOX} from "./axolotl-civilisation-city-isometric.mjs?v=hall-top-center-1";
import {CITY_PAGE_SIZE} from "./axolotl-civilisation-city-plots.mjs";
const SHAPES={
  mansion:"M2 21V11l5-4h10l5 4v10zM7 7l5-4 5 4M5 13h3m8 0h3m-9 8v-7h4v7M6 17h2m8 0h2",
  castle:"M2 21V8h3V5h2v3h3v3h4V8h3V5h2v3h3v13zM10 21v-6q2-3 4 0v6M6 12v3m12-3v3",
  hut:"M3 13 12 5l9 8v8H3zM10 21v-6h4v6",
  house:"M3 12 12 4l9 8v9H3zM10 21v-6h4v6M6 13h2m8 0h2",
  bigHouse:"M2 12 12 3l10 9v9H2zM9 21v-6h6v6M5 14h2m10 0h2m-8-5h2",
  townHall:"M2 10 12 4l10 6zM4 20h16M5 11v7m5-7v7m4-7v7m5-7v7",
  barracks:"M3 21V9h4V5h4v4h2V5h4v4h4v12zM10 21v-6h4v6",
  rallyStation:"M4 22V3m1 2h14l-3 4 3 4H5m5 5h8m-10 4h12",
  academy:"M2 10 12 5l10 5-10 5zM6 12v5c4 3 8 3 12 0v-5m4-2v8",
  school:"M3 21V10l9-6 9 6v11zM10 21v-6h4v6M12 4V2m0 0h6",
  researchFacility:"M9 3h6m-5 1v6l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V4M8 15h8",
  inn:"M3 19V5m0 9h18v5M3 16h18M7 14v-4h5a3 3 0 0 1 3 3v1",
  tavern:"M5 8h12v11H5zM17 10h2a2 2 0 0 1 0 4h-2M5 8c-2-3 2-5 4-3 1-3 5-3 6 0 3-1 5 1 2 3M8 11v5m6-5v5",
  feastingHall:"M5 22V4m0 1h14l-3 4 3 4H5m5 8h9m-7-4h5",
  embassy:"M3 15l4-4 3 2 3-3 8 6-4 4-5-3-2 1-7-3zM3 15l-1-5 5-2 2 4m12 4 1-6-5-2-2 3",
  beaconTower:"M4 21h16M8 21l1-12h6l1 12M7 9h10M12 1q6 5 0 7-5-1 0-7",
  workshop:"M3 21V11l9-6 9 6v10zM9 17l6-6m-6 0 6 6m-8-4 2-2m6 0 2 2",
  forge:"M3 12h17l-5 4H9l-2-2zM10 16v4m-3 1h10M9 9l5-6 3 3-4 4",
  stable:"M3 21V9l9-5 9 5v12zM8 21v-5l3-5V8l4 3 2 5H9",
  reliefStation:"M3 9h18M3 15h18m-6-9 4 3-4 3m-6 0-4 3 4 3",
  marketplace:"M3 9l3-5h12l3 5v3H3zM5 12v8h14v-8m-9 8v-5h4v5",
  warehouse:"M3 21V9l9-5 9 5v12zM7 21v-8h10v8m-10-4h10",
  storehouse:"M4 9h16v11H4zM3 5h18v4H3zM9 12h6",
  hospital:"M4 6h16v15H4zM9 6V3h6v3m-3 3v8m-4-4h8",
  walls:"M2 20V8h4v4h4V8h4v4h4V8h4v12zM8 20v-4h8v4",
};
const OPENABLE=new Set(["townHall","barracks","rallyStation","academy","researchFacility","school","tavern","hospital","walls","wall","storehouse"]);
const GROUPS={
  townHall:"Civic",hut:"Housing",house:"Housing",bigHouse:"Housing",mansion:"Housing",castle:"Housing",cottage:"Housing",
  barracks:"Military",rallyStation:"Military",beaconTower:"Military",walls:"Military",wall:"Military",stable:"Military",hospital:"Military",
  academy:"Research",school:"Research",researchFacility:"Research",forge:"Research",workshop:"Research",
  inn:"Services",tavern:"Services",feastingHall:"Services",embassy:"Services",reliefStation:"Services",
  marketplace:"Trade & storage",warehouse:"Trade & storage",storehouse:"Trade & storage",
};
const ORDER=["Housing","Civic","Military","Research","Services","Trade & storage"];
const RESOURCE=["wood","stone","iron","food","gold","land"];
const LABELS={wood:"Wood",stone:"Stone",iron:"Iron",food:"Food",gold:"Gold",land:"Land"};
const fmt=new Intl.NumberFormat(undefined,{maximumFractionDigits:2});
const text=(node,string)=>{if(node.textContent!==string)node.textContent=string;};
const duration=seconds=>{
  const n=Math.max(1,Math.ceil(seconds));
  return n<60?n+"s":n<3600?Math.floor(n/60)+"m "+n%60+"s":Math.floor(n/3600)+"h "+Math.floor(n/60)%60+"m";
};
function costLabel(costs={}){
  const labels=RESOURCE.filter(key=>costs[key]>0).map(key=>fmt.format(costs[key])+" "+LABELS[key]);
  return labels.length?labels.join(" · "):"No resource cost";
}
export function mountCityGrid(root,{catalog={},plots,quote,place,upgrade,onOpen,onResources}){
  const host=root.querySelector("[data-city-grid]");
  if(!host||!plots||!quote)return ()=>{};
  const doc=host.ownerDocument;
  function el(tag,className,label){
    const node=doc.createElement(tag);
    if(className)node.className=className;
    if(label)node.textContent=label;
    return node;
  }
  function button(className,label,onClick){
    const node=el("button","ptg-theme-exempt "+className,label);
    node.type="button";
    node.addEventListener("click",onClick);
    return node;
  }
  function icon(id){
    const shape=SHAPES[id]??(id==="wall"?SHAPES.walls:id==="cottage"?SHAPES.house:undefined);
    if(!shape)return el("span","civ-city-plot-glyph",id?(catalog[id]?.icon||"▣"):"+");
    const svg=doc.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 24 24");
    const path=doc.createElementNS("http://www.w3.org/2000/svg","path");
    path.setAttribute("d",shape);
    svg.append(path);
    return svg;
  }
  let page=0,selection=null,choice=null,state,time,rows=[],district=[],hall=null,lastHallStyle;
  host.classList.add("civ-city-plot-board");
  const header=el("header","civ-city-plot-header");
  const head=el("div"), title=el("h2","","Your City");
  head.append(title,el("p","","Town Hall opens city management. Select a plot to build."));
  const pagination=el("nav","civ-city-plot-pages");
  pagination.setAttribute("aria-label","City plot pages");
  const goBack=button("civ-city-plot-nav","‹",()=>turnPage(-1)), goNext=button("civ-city-plot-nav","›",()=>turnPage(1));
  goBack.setAttribute("aria-label","Previous city plots");goNext.setAttribute("aria-label","Next city plots");
  const pageLabel=el("span");
  pagination.append(goBack,pageLabel,goNext);header.append(head,pagination);
  if(typeof onResources==="function")pagination.append(button("civ-city-plot-resources","Resource Fields",onResources));
  const board=el("div","civ-city-plot-layout");
  const scene=el("div","civ-city-plot-scene");
  scene.style.setProperty("--building-width",BUILDING_ART_BOX.width/TOWN_WIDTH/.08*100+"%");
  scene.style.setProperty("--building-height",BUILDING_ART_BOX.height/TOWN_HEIGHT/.08*100+"%");
  scene.style.setProperty("--building-anchor",BUILDING_ART_BOX.base/BUILDING_ART_BOX.height*100+"%");
  const ramparts=el("div","civ-town-ramparts");
  ramparts.setAttribute("aria-hidden","true");
  for(const part of ["north","east","south","west","tower-nw","tower-ne","tower-sw","tower-se","gate"])ramparts.append(el("i","civ-town-"+part));
  const plaza=el("div","civ-city-plot-plaza");
  const diorama=makeTownScene(doc);
  plaza.append(el("span","civ-city-plaza-gardens"));
  for(const [key,value] of Object.entries({left:HALL_ART_BOX.left/TOWN_WIDTH,top:HALL_ART_BOX.top/TOWN_HEIGHT,width:HALL_ART_BOX.width/TOWN_WIDTH,height:HALL_ART_BOX.height/TOWN_HEIGHT}))plaza.style.setProperty("--hall-"+key,value*100+"%");
  const hallButton=button("civ-city-plot-hall","",()=>{
    if(!hall)return;
    selection=hall.index;choice=null;render();
    if(onOpen)onOpen("townHall",hall.index);else detailTitle.focus();
  });
  hallButton.addEventListener("keydown",event=>{
    if(event.key==="ArrowDown"&&district.length){
      event.preventDefault();
      const near=TOWN_SITES.map((s,i)=>({i,d:s.py>=TOWN_HALL_SITE.py?Math.abs(s.px-TOWN_HALL_SITE.px)*1.35+s.py-TOWN_HALL_SITE.py:Infinity})).sort((a,b)=>a.d-b.d)[0];
      tileNodes[near?.i??0]?.b.focus();
    }
  });
  const hallPicture=el("span","civ-city-hall-art"),hallCaption=el("span","civ-city-hall-caption","Town Hall"),hallLevel=el("span","civ-city-hall-level");
  hallButton.append(hallPicture,hallCaption,hallLevel);plaza.append(hallButton);
  const tiles=el("div","civ-city-plot-tiles");
  tiles.setAttribute("role","group");tiles.setAttribute("aria-label","City plot selection");
  const detail=el("section","civ-city-plot-detail");
  const detailTitle=el("h3","","Select a plot");detailTitle.tabIndex=-1;
  const description=el("p");
  const picker=el("div","civ-city-plot-picker");
  const pickerLabel=el("label","","Building"), select=el("select");
  pickerLabel.append(select);picker.append(pickerLabel);
  let options=[];
  const entries=Object.entries(catalog).filter(([,info])=>info.placeable!==false);
  const byGroup=new Map();
  for(const [id,info] of entries){
    const group=info.group??GROUPS[id]??"Civil buildings";
    if(!byGroup.has(group))byGroup.set(group,[]);
    byGroup.get(group).push([id,info]);
  }
  const placeholder=el("option","","Choose a building");placeholder.value="";select.append(placeholder);
  for(const group of [...ORDER,...[...byGroup.keys()].filter(name=>!ORDER.includes(name))]){
    if(!byGroup.has(group))continue;
    const opts=el("optgroup");opts.label=group;
    for(const [id,info] of byGroup.get(group)){
      const option=el("option","",info.label);option.value=id;opts.append(option);options.push({id,option});
    }
    select.append(opts);
  }
  select.addEventListener("change",()=>{choice=select.value||null;render();});
  const quoteLine=el("p","civ-city-plot-quote");
  const availability=el("p","civ-city-plot-notice");
  const actions=el("div","civ-city-plot-actions");
  const submit=button("civ-city-plot-build","Build",()=>{
    const plot=rows.find(row=>row.index===selection);
    if(!plot)return;
    if(plot.pending){upgrade?.(plot.index);return;}
    const id=plot.id||choice;
    if(!id||!quote(state,plot.index,id)?.allowed)return;
    if(plot.id)upgrade?.(plot.index);
    else place?.(plot.index,id);
  });
  const open=button("civ-city-plot-open","Open",()=>{
    const plot=rows.find(row=>row.index===selection);
    if(plot?.id)onOpen?.(plot.id,plot.index);
  });
  actions.append(submit,open);
  detail.append(detailTitle,description,picker,quoteLine,availability,actions);
  scene.append(diorama,ramparts,plaza,tiles);board.append(scene,detail);host.append(header,board);
  const tileNodes=Array.from({length:CITY_PAGE_SIZE},(_,slot)=>{
    const b=button("civ-city-plot-tile","",()=>{
      const plot=district[slot];
      if(!plot)return;
      const repeated=selection===plot.index;
      selection=plot.index;
      if(!repeated)choice=null;
      render();
      if(plot.pending)upgrade?.(plot.index);
      else if(repeated)detailTitle.focus();
    });
    b.addEventListener("keydown",event=>{
      const columns=Number(doc.defaultView?.getComputedStyle(tiles).getPropertyValue("--city-columns"))||5;
      const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[event.key];
      if(step===undefined)return;
      const next=hall?directionalTownSite(slot,event.key):slot+step;
      if(next<0&&event.key==="ArrowUp"&&hall){event.preventDefault();hallButton.focus();return;}
      if(next<0||next>=tileNodes.length||tileNodes[next].b.hidden)return;
      event.preventDefault();
      tileNodes[next].b.focus();
    });
    const picture=el("span","civ-city-plot-icon");picture.setAttribute("aria-hidden","true");
    const name=el("span","civ-city-plot-name");
    const level=el("span","civ-city-plot-level");
    const lot=el("span","civ-city-lot-illustration");
    const model=el("span","civ-town-building-model");
    model.setAttribute("aria-hidden","true");
    const spot=TOWN_SITES[slot];
    if(spot){b.style.setProperty("--town-x",spot.px/TOWN_WIDTH*100+"%");b.style.setProperty("--town-y",spot.py/TOWN_HEIGHT*100+"%");b.style.zIndex=String(Math.round(spot.py));}
    lot.setAttribute("aria-hidden","true");
    b.append(lot,model,picture,name,level);tiles.append(b);
    return {b,picture,name,level,model,displayed:null};
  });
  function turnPage(delta){
    if(delta<0&&page===0||delta>0&&goNext.disabled)return;
    page+=delta;selection=null;choice=null;
    render();
    if(doc.activeElement?.disabled)tileNodes[0].b.focus();
  }
  function render(){
    if(!state)return;
    rows=plots(state,page)??[];
    if(selection!==null&&!rows.some(row=>row.index===selection)){selection=null;choice=null;}
    hall=rows.find(row=>row.index===0&&row.id==="townHall")??null;
    district=rows.filter(row=>row!==hall);
    plaza.hidden=!hall;
    if(hall){
      const style=hall.level+":"+Boolean(hall.pending);
      if(lastHallStyle!==style){hallPicture.replaceChildren(makeTownHall(doc,hall.level,Boolean(hall.pending)));lastHallStyle=style;}
      const level="Level "+hall.level;
      text(hallLevel,level+" · Manage city"+(hall.pending?" · Upgrading":""));
      hallButton.setAttribute("aria-label","Town Hall, "+level+", manage city");
      hallButton.setAttribute("aria-pressed",String(selection===hall.index));
    }
    goBack.disabled=page===0;
    goNext.disabled=!rows.length||rows.some(row=>!row.id&&!row.pending);
    tiles.dataset.district=hall?"central":"outer";
    scene.classList.toggle("civ-city-iso",Boolean(hall));
    diorama.hidden=!hall;
    text(pageLabel,page?"Outer district":"Town center");
    for(const [slot,node] of tileNodes.entries()){
      const plot=district[slot];
      node.b.hidden=!plot;
      if(!plot)continue;
      const pending=plot.pending===true?state.construction:plot.pending;
      const id=plot.id||pending?.id||"";
      const name=catalog[id]?.label??(id||"Empty plot");
      const level=pending?"Building · "+duration((pending.finishesAt-time)/1000):plot.id?"Level "+plot.level:"";
      if(node.displayed!==id){
        node.picture.replaceChildren(icon(id));
        node.model.replaceChildren(...(id?[makeTownBuilding(doc,id,catalog[id]?.group)]:[]));
        node.displayed=id;
      }
      node.b.dataset.building=id;
      node.b.dataset.group=catalog[id]?.group??GROUPS[id]??"";
      node.b.dataset.pending=String(!!plot.pending);
      node.b.setAttribute("aria-pressed",String(selection===plot.index));
      node.b.setAttribute("aria-label",level?name+", "+level:"Empty building site");
      node.b.removeAttribute("title");
      text(node.name,id?name:"");text(node.level,level);
    }
    const selected=rows.find(row=>row.index===selection);
    picker.hidden=!selected||!!selected.id||!!selected.pending;
    quoteLine.hidden=true;availability.hidden=true;submit.hidden=true;open.hidden=true;
    detail.hidden=!selected;
    if(!selected){
      text(detailTitle,"Select a plot");
      text(description,"Pick an empty plot to place a building, or select an existing one to see its next level.");
      return;
    }
    const pending=selected.pending===true?state.construction:selected.pending;
    const id=selected.id||pending?.id||choice;
    const info=catalog[id];
    text(detailTitle,info?.label??"Empty building site");
    text(description,info?.description??"Choose what to build here.");
    if(pending||selected.pending){
      const remaining=Number(pending?.finishesAt)-time;
      text(quoteLine,Number.isFinite(remaining)?"Construction in progress · "+duration(remaining/1000)+" left":"Construction in progress");
      quoteLine.hidden=false;
      text(submit,"Use speedup");submit.disabled=typeof upgrade!=="function";submit.hidden=false;
      return;
    }
    if(!selected.id){
      if(select.value!==(choice??""))select.value=choice??"";
      // Keep unaffordable and locked buildings visible; selecting one explains why.
      for(const {id:optionId,option} of options)option.title=catalog[optionId]?.description??"";
    }
    if(!id||!info)return;
    const next=quote(state,selected.index,id);
    if(selected.id&&onOpen&&(info.opens??OPENABLE.has(id))){
      open.hidden=false;text(open,"Open "+info.label);
    }
    if(next){
      text(quoteLine,costLabel(next.costs)+(next.seconds>0?" · "+duration(next.seconds):""));
      quoteLine.hidden=false;
      if(!next.allowed&&next.reason){text(availability,next.reason);availability.hidden=false;}
      text(submit,selected.id?"Upgrade to Level "+((selected.level??1)+1):"Place building");
      submit.disabled=!next.allowed||(selected.id?typeof upgrade!=="function":typeof place!=="function");
      submit.hidden=false;
    }else if(selected.id){
      text(availability,Number.isInteger(info.cap)&&selected.level>=info.cap?"Maximum level reached.":"No upgrade available.");
      availability.hidden=false;
    }else{
      text(availability,"This building can’t be placed on this plot right now.");availability.hidden=false;
    }
  }
  return (nextState,nextTime=Date.now())=>{state=nextState;time=nextTime;render();};
}
