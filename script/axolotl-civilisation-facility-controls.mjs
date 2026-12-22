import {cityPlot,firstCityPlot,CITY_CATALOG} from "./axolotl-civilisation-city-plots.mjs";
import {describeCost} from "./axolotl-civilisation-plot-inspector.mjs?v=production-cap-1";
import {durationLabel} from "./axolotl-civilisation-tech.mjs?v=production-cap-1";

// A built Academy/Inn/Feasting Hall opens its management page directly, just
// like the Town Hall. Building actions remain on the same management page.
export function mountFacilityControls(root,{open,quote,upgrade,teardown,speedup}={}){
  const academy=root.querySelector("[data-academy-facility]"),heroes=root.querySelector("[data-hero-facility]");
  if(!academy||!heroes)return {select(){},render(){}};
  const doc=root.ownerDocument, nodes=new Map();let heroMode="tavern",current=null;
  for(const control of root.querySelectorAll("[data-facility-open]"))control.addEventListener("click",()=>open?.(control.dataset.facilityOpen));
  for(const host of [academy,heroes]){
    const status=doc.createElement("p"), price=doc.createElement("p"), buttons=doc.createElement("div");
    status.dataset.facilityStatus="";price.dataset.facilityQuote="";buttons.className="civ-town-actions";
    const action=label=>{const b=doc.createElement("button");b.type="button";b.className="ptg-theme-exempt";b.textContent=label;buttons.append(b);return b;};
    const build=action("Upgrade"),down=action("Downgrade");build.dataset.facilityUpgrade="";down.dataset.facilityDowngrade="";
    const context=()=>{const id=host===academy?"school":heroMode,state=current?.state,plot=state?firstCityPlot(state,id):null;return {id,state,plot,row:plot===null?null:cityPlot(state,plot)};};
    build.addEventListener("click",()=>{const {id,plot,row}=context();if(build.disabled||plot===null)return;if(row?.pending){speedup?.(plot,id);return;}upgrade?.(plot,id);});
    down.addEventListener("click",()=>{const {id,plot}=context();if(!down.disabled&&plot!==null)teardown?.(id,plot,host.closest("dialog"));});
    host.append(status,price,buttons);nodes.set(host,{context,status,price,build,down});
  }
  function paint(){
    if(!current)return;
    const {now,busy}=current;
    for(const [host,{context,status,price,build,down}] of nodes){
      if(!host.closest("dialog")?.open)continue;
      const {id,row,plot}=context(),label=CITY_CATALOG[id].label;
      const show=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
      if(!row?.id){show(status,"Build "+label+" on an empty city plot first.");show(price,"");build.hidden=down.hidden=true;continue;}
      show(status,label+" Level "+row.level+" / 10");
      const q=quote?.(plot,id),pending=row.pending;
      show(price,pending?(pending.finishesAt<=now?"Confirming construction.":"Construction finishes in "+durationLabel(Math.ceil((pending.finishesAt-now)/1000))+"."):row.level>=10?"Maximum level":describeCost(q)+(q?.allowed?"":" | "+(q?.requirements?.join(" ")||q?.reason||"Unavailable")));
      build.hidden=pending?!speedup||pending.downgrade:row.level>=10;build.disabled=busy||(!pending&&!q?.allowed);
      show(build,pending?"Use speedup":"Upgrade to Level "+(row.level+1));
      down.hidden=!teardown||!!pending;down.disabled=busy||!!current.state.construction;
    }
    for(const b of root.querySelectorAll("[data-hero-switch]"))b.setAttribute("aria-pressed",String(b.dataset.facilityOpen===heroMode));
  }
  return {select(id){if(id==="tavern"||id==="feastingHall")heroMode=id;paint();},render(state,now,busy){current={state,now,busy};paint();}};
}
