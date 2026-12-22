import {recallWindow} from "./axolotl-civilisation-march-recall.mjs";
import {battleTile} from "./axolotl-civilisation-world-map.mjs?v=production-cap-1";
import {DUNGEONS,MARCH_MS} from "./axolotl-civilisation-expeditions.mjs?v=production-cap-1";
import {BARBARIAN_CITIES} from "./axolotl-civilisation-barbarian-cities.mjs?v=production-cap-1";
import {marchCountdown,validMarch,marchEnded} from "./axolotl-civilisation-march-clock.mjs?v=production-cap-1";
const count=troops=>Object.values(troops??{}).reduce((n,x)=>n+x,0);
const num=n=>n.toLocaleString("en-US");
export function rallyMarchDetail(order, group, now){
  const returning=group==="returning", incoming=group==="incoming";
  const p=order.route, target=order.target, tile=p&&battleTile(p.toX,p.toY);
  const site=tile?.kind==="dungeon"?DUNGEONS[tile.level-1]?.name:
    tile?.kind==="barbarian"?BARBARIAN_CITIES[tile.level-1]?.name:null;
  const mission=order.kind==="infinity"?"Infinity wave":order.slot===2?"Settlement":order.kind==="reinforce"?"Reinforcement":order.kind==="transport"?"Resource transfer":order.kind==="resource"?"Gathering":
    ["scout","spy","scoutAbandoned"].includes(order.kind)?"Scouting":tile?.kind==="dungeon"?"Dungeon":"Attack";
  const x=p?.toX??target?.worldX??target?.x,y=p?.toY??target?.worldY??target?.y;
  const destination=order.targetName??order.name??site??(Number.isInteger(x)&&Number.isInteger(y)?x+", "+y:null);
  const title=incoming?(order.attackerName||order.from||"Rival army")+" → "+(order.cityName||order.city||"Your city"):
    mission+(destination?" · "+destination:"");
  const size=count(order.troops),wounded=count(order.wounded);
  const detail=incoming?order.strength?
      (order.observerLevel>=10?"Hostile troops: ":"Estimated hostile troops: ")+order.strength:
      order.observerLevel>=10&&size?"Hostile troops: "+num(size):"Hostile troop strength unknown":
    (returning?"To ":"From ")+(order.cityName||"Your city")+(size?" · "+num(size)+" troops":"")+
    (wounded?" · "+num(wounded)+" wounded":"");
  const eta=marchCountdown(order,now);
  return {title,detail,eta};
}
export function mountRallyMarches(dialog,{refresh,recall}={}){
  if(!dialog)return {render(){}};
  const doc=dialog.ownerDocument;
  const make=(tag,value)=>{const node=doc.createElement(tag);if(value)node.textContent=value;return node;};
  const text=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
  const notice=dialog.querySelector("[data-rally-notice]");
  const refresher=dialog.querySelector("[data-rally-refresh]");
  const groups=new Map();
  for(const [group,heading,emptyCopy] of [["outgoing","Outgoing","No outbound marches."],
    ["returning","Returning","No armies returning."],["incoming","Incoming","No incoming attacks."]]){
    const section=make("section"), title=make("h3",heading), empty=make("p",emptyCopy), list=make("ul");
    section.dataset.rallyGroup=group; list.setAttribute("aria-label",heading+" marches");
    section.append(title,empty,list);dialog.querySelector("[data-rally-groups]").append(section);
    groups.set(group,{list,empty,rows:new Map()});
  }
  refresher.addEventListener("click",()=>{text(notice,"");void refresh?.();});
  let pending=false;
  function render(view){
    if(!dialog.open)return;
    const {marches,now,blocked,refreshing,retry,awaitServer=false}=view;
    refresher.disabled=!!refreshing;
    text(refresher,retry?"Confirm last order":"Refresh marches");
    for(const [group,{list,empty,rows}] of groups){
      const orders=(marches?.[group]??[]).filter(row=>row&&!row.covert&&
        !(group==="incoming"&&["spy","scout","scoutAbandoned"].includes(row.kind))&&
        validMarch(row)&&(awaitServer||!marchEnded(row,now)));
      empty.hidden=orders.length>0;list.hidden=!orders.length;
      const next=[];
      for(const order of orders){
        const key=order.id??[order.cityId,order.slot,order.arrivesAt].join(":");
        let row=rows.get(key);
        if(!row){
          const node=make("li"), info=make("div"), title=make("strong"), detail=make("p"), tail=make("div"), eta=make("span");
          const control=group==="outgoing"?make("button","Recall"):null;
          node.dataset.rallyOrder=key;
          if(control){
            control.type="button";control.className="ptg-theme-exempt";control.dataset.rallyRecall="";
            control.addEventListener("click",async()=>{
              if(control.disabled||pending)return;
              pending=true;control.disabled=true;text(notice,"");
              try{text(notice,await recall(row.order)?"March recalled.":"Could not recall this march. Refresh to check its status.");}
              catch{text(notice,"Could not recall this march. Refresh to check its status.");}
              finally{pending=false;}
            });
          }
          info.append(title,detail);tail.append(eta);if(control)tail.append(control);
          node.append(info,tail);row={node,title,detail,eta,control};rows.set(key,row);
        }
        const info=rallyMarchDetail(order,group,now);
        row.order=order; text(row.title,info.title);text(row.detail,info.detail);text(row.eta,info.eta);
        if(row.control){
          row.control.disabled=!!(blocked||pending||!recallWindow(order,now,order.slot===0?MARCH_MS:0));
          row.control.setAttribute("aria-label","Recall "+info.title+" from "+(order.cityName??"your city"));
        }
        next.push(row.node);
      }
      const present=new Set(orders.map(order=>order.id??[order.cityId,order.slot,order.arrivesAt].join(":")));
      for(const id of rows.keys())if(!present.has(id))rows.delete(id);
      if(list.children.length!==next.length||next.some((node,i)=>list.children[i]!==node))list.replaceChildren(...next);
    }
  }
  return {render};
}
