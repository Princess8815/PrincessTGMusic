import {TUTORIAL_ID} from "./willowfin-tutorial.js";
import {portalMembershipAllowed} from "./house.js";

const point=(scene,at,label)=>at&&Number.isFinite(at.x)&&Number.isFinite(at.y)?{scene,x:at.x+.5,y:at.y+.5,label}:null;
const object=(scene,id)=>scene?.objects?.find(o=>o.id===id&&!o.collected);
const sceneId=scene=>scene?.id??"outside";
function boss(scene,id){
 const enemy=scene?.enemies?.find(e=>e.id===id||e.spawnId===id);
 if(enemy&&enemy.hp<=0)return null;
 if(enemy&&scene.tileSize&&Number.isFinite(enemy.x)&&Number.isFinite(enemy.y))return {x:enemy.x/scene.tileSize-.5,y:enemy.y/scene.tileSize-.5};
 return scene?.enemySpawns?.find(o=>o.id===id);
}
const named=(scene,id,label)=>point(sceneId(scene),object(scene,id),label);
// Use an actual doorway for the next leg, not an interior coordinate on the overworld.
function nextPortal(g,scene,destination){
 const w=g.world,from=scene===w?"outside":scene.id,seen=new Set([from]),queue=[[scene,null]];
 for(let i=0;i<queue.length;i++){
  const [current,first]=queue[i];
  for(const p of current.portals??[]){
   if(seen.has(p.target)||!portalMembershipAllowed(w,g.player,p)||!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;
   const next=p.target==="outside"?w:w.interiors?.[p.target];
   if(p.target===destination)return first??p;
   if(next){seen.add(p.target);queue.push([next,first??p]);}
  }
 }
 return null;
}
function aim(g,target){
 if(!target)return null;
 const s=g.scene,w=g.world,id=s===w?"outside":s.id;
 if(target.scene===id)return target;
 // Prefer the real transition graph, e.g. farmhouse exit or cellar stairs.
 const door=nextPortal(g,s,target.scene);
 if(door)return point(id,door,door.target==="outside"?"Exit toward "+target.label:door.label||target.label);
 const fallback=id==="outside"?w.returnPoints?.[target.scene]:null;
 return point(id,fallback,target.label);
}
export function trackedQuestTarget(g,id){
 if(!id||!g.world||!g.scene||!g.player||g.player.completedQuests?.includes(id))return null;
 const w=g.world,s=g.scene,interiors=w.interiors??{},outside="outside";
 const connect=(scene,label)=>point(outside,w.portals?.find(p=>p.target===scene)??w.returnPoints?.[scene],label);
 let target;
 if(id==="fishermens_lost_rod"){
  const stage=g.fisherQuest?.stage??0,old=named(w,"old-fin","Old Fin");
  if(stage<1||stage>=7)return null;
  const hasRod=Boolean(g.inventory?.count("broken_fishing_rod")||g.inventory?.count("repaired_fishing_rod")||g.dungeonRewards?.broken_fishing_rod);
  if(stage===1){
   const r=w.regions?.find(r=>r.id==="slime-meadow");
   if(r)target=point(outside,{x:((r.startX??0)+(r.endX??w.width))/2-.5,y:(r.startY+r.endY)/2-.5},"Slime Meadow");
  }else if(stage===3&&!hasRod){
   const burrow=s.id==="slime-dungeon"?s:interiors["slime-dungeon"];
   target=point("slime-dungeon",boss(burrow,"giant-slime"),"Giant Slime")
    ??named(w,"slime-burrow-dirt","Slime Burrow")??connect("slime-dungeon","Slime Burrow");
   // The entrance can initially be an interactable patch of dirt instead of a door.
   return aim(g,target)??aim(g,named(w,"slime-burrow-dirt","Slime Burrow")??connect("slime-dungeon","Slime Burrow"))??aim(g,old);
  }else if(stage===4){
   const smith=s.id==="blacksmith"?s:interiors.blacksmith;
   target=named(smith,"blacksmith-interaction","Blacksmith's anvil")
    ??point("blacksmith",smith?.objects?.find(o=>o.type==="anvil"&&!o.collected),"Blacksmith's anvil")
    ??connect("blacksmith","Blacksmith's anvil");
  }
  return aim(g,target)??aim(g,old);
 }
 if(id==="mayors_rat_problem"){
  const stage=g.ratQuest?.stage??0,hall=s.id==="townhall"?s:interiors.townhall,cellar=s.id==="rat-cellar"?s:interiors["rat-cellar"];
  if(stage!==1&&stage!==2)return null;
  const mayor=named(hall,"mayor-maribel","Mayor Maribel")??connect("townhall","Town Hall")??named(w,"townhall-marker","Town Hall");
  if(stage===1)target=point("rat-cellar",boss(cellar,"rat-king"),"Rat King")
   ??point("townhall",hall?.portals?.find(p=>p.target==="rat-cellar")??object(hall,"cellar-stairs"),"Mayor's Cellar");
  return aim(g,target)??aim(g,mayor);
 }
 if(id===TUTORIAL_ID){
  const stage=g.featureState?.[TUTORIAL_ID]?.stage;
  if(!stage||stage==="intro")return null;
  const marina=named(w,"tutorial-marina","Marina"),aqualily=named(w,"tutorial-aqualily","Aqualily"),old=named(w,"old-fin","Old Fin");
  if(stage==="oldFin"&&g.fisherQuest?.stage>0&&g.fisherQuest.stage<7){const prerequisite=trackedQuestTarget(g,"fishermens_lost_rod");if(prerequisite)return prerequisite;}
  const marinaTasks=["marina","till","plant","water","fire","chapterBreak"];
  target=stage==="oldFin"?old:marinaTasks.includes(stage)?marina:aqualily??marina;
  return aim(g,target)??aim(g,marina??point(outside,w.houseReturn,"Willowfin Farmhouse"));
 }
 return null;
}
export function trackingSelection(previous,active,selection){
 const started=previous===null?[]:active.filter(id=>!previous.includes(id));
 if(started.length)return started.at(-1);
 if(selection===undefined)return active[0]??null;
 return active.includes(selection)?selection:null;
}

export function drawQuestArrow(c,v,x,y,r=63){
 if(!v)return;
 const d=Math.hypot(v.dx,v.dy),a=Math.atan2(v.dy,v.dx);
 c.save();c.translate(x,y);c.fillStyle="#55baff";c.strokeStyle="#092940";c.lineWidth=2;
 c.beginPath();
 if(d<.65){
  c.translate(0,-15);c.moveTo(0,-5);c.lineTo(5,0);c.lineTo(0,5);c.lineTo(-5,0);
 }else{
  c.translate(Math.cos(a)*r,Math.sin(a)*r);c.rotate(a);
  c.moveTo(8,0);c.lineTo(-5,-5);c.lineTo(-2,0);c.lineTo(-5,5);
 }
 c.closePath();c.fill();c.stroke();c.restore();
}
