import {TUTORIAL_ID} from "./willowfin-tutorial.js";
import {FISHING_DOCK} from "./fishing-dock.js";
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
export function aimMapDestination(g,target){
 if(!target)return null;
 const s=g.scene,w=g.world,id=s===w?"outside":s.id;
 if(target.scene===id)return target;
 // Prefer the real transition graph, e.g. farmhouse exit or cellar stairs.
 const door=nextPortal(g,s,target.scene);
 if(door)return point(id,door,door.target==="outside"?"Exit toward "+target.label:door.label||target.label);
 const fallback=id==="outside"?w.returnPoints?.[target.scene]:null;
 return point(id,fallback,target.label);
}
const aim=aimMapDestination;
const woodTargetCache=new WeakMap();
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
  if(["arcadeCheckpoint","magicPractice","magicComplete"].includes(stage))return null;
  if(stage==="magicIntro"||stage==="magicReturn")return aim(g,named(w,"tutorial-vey","Sorcerer Vey")??named(w,"sorcerer-vey","Sorcerer Vey"));
  const t=w.tileSize??48;
  const marina=named(w,"tutorial-marina","Coralie"),aqualily=named(w,"tutorial-aqualily","Puddleton"),old=named(w,"old-fin","Old Fin");
  const forge=interiors.forge,smith=interiors.blacksmith;
  const ember=named(smith,"blacksmith-worker","Ember Flint")??connect("blacksmith","Blacksmith");
  const station=(scene,service,label)=>point(service,scene?.objects?.find(o=>o.type==="service"&&o.service===service),label)??connect(service,label);
  const closest=(objects,filter,scene=s)=>{const x=g.player.x/scene.tileSize-.5,y=g.player.y/scene.tileSize-.5;let best=null,min=Infinity;for(const a of objects){if(!filter(a))continue;const d=(a.x-x)**2+(a.y-y)**2;if(d<min){best=a;min=d;}}return best;};
  if(stage==="introductions"){
   const seen=g.featureState[id].met??[],villagers=w.objects?.filter(o=>o.type==="npc"&&!o.collected&&!seen.includes(o.id)&&!o.id.startsWith("tutorial-"));
   const next=closest(villagers??[],()=>true,w);
   if(next)target=point(outside,next,next.name??"Meet a villager");
  }else if(stage==="oldFin"){
   if(g.fisherQuest?.stage>0&&g.fisherQuest.stage<7){const step=trackedQuestTarget(g,"fishermens_lost_rod");if(step)return step;}
   target=old;
  }else if(stage==="mine"||stage==="oreReturn"&&["tin_ore","copper_ore"].some(a=>!g.inventory?.count(a))){
   const ore=["copper_ore","tin_ore"].filter(a=>!g.inventory?.count(a)||!g.featureState[id].mined?.includes(a));
   const rocks=s.rocks?.values()??[];
   const rock=closest(rocks,o=>ore.includes(o.dropItem)&&!o.paidRequired);
   if(rock)target=point(s.id,rock,rock.name);
   else {
    const site=ore.map(id=>w.tutorialOreSites?.get(id)).find(Boolean);
    const rich=w.portals?.find(p=>!p.paidRequired&&/^ore-mine-copper(?:-|$)/.test(p.target));
    const outsideRock=closest(w.rocks?.values()??[],o=>ore.includes(o.dropItem)&&!o.paidRequired,w);
    const region=w.regions?.find(r=>r.id==="mines");
    target=(site?point(site.scene,site,site.label):null)??point(outside,rich,rich?.label??"Tin & copper mine")??point(outside,outsideRock,outsideRock?.name??"Willowfin Mines")??
     (region?point(outside,{x:(region.startX+region.endX)/2,y:(region.startY+region.endY)/2},"Willowfin Mines"):ember);
   }
  }else if(stage==="smelt"){target=station(forge,"forge","Smeltery");}
  else if(stage==="smith"){target=station(smith,"blacksmith","Blacksmith's anvil");}
  else if(["smithIntro","oreReturn","barReturn","daggerReturn","equip","slimeIntro","bronzeReward"].includes(stage))target=ember;
  else if(stage==="slime"){
   const r=w.regions?.find(r=>r.id==="slime-meadow");
   const slime=closest(w.enemies??[],e=>!e.boss&&!e.dummy&&e.hp>0&&e.monsterId==="slime",{tileSize:1});
   target=slime?point(outside,{x:slime.x/t-.5,y:slime.y/t-.5},"Slime"):r?point(outside,{x:(r.startX+r.endX)/2,y:(r.startY+r.endY)/2},"Slime Meadow"):ember;
  }else if(stage==="fish"||stage==="cook"&&!g.inventory?.count(g.featureState[id].fish)){
   const dock=w.objects?.find(o=>!o.collected&&/fishing.*dock/.test(o.id));
   const bank=g.tutorial?.coralieRiverHome;
   target=(bank?.waterfront?point(outside,bank,"Willowfin riverbank"):null)??point(outside,dock,"Willowfin fishing spot")??{scene:outside,x:FISHING_DOCK.x,y:FISHING_DOCK.z,label:"Willowfin fishing dock"};
  }else if(stage==="cook"){
   const fire=closest(s.objects??[],o=>o.type==="fire"&&!o.collected&&o.expiresAt>performance.now());
   target=point(s.id,fire,"Your campfire")??aqualily??marina;
  }else if(stage==="arcade"){
   const portal=w.portals?.find(p=>!p.paidRequired&&interiors[p.target]?.arcade&&object(interiors[p.target],"range-master"));
   const scene=s.arcade?s:interiors[portal?.target];
   target=named(scene,"range-master","Range Master");
  }else if(["logs","rangeLog"].includes(stage)&&s===w){
   const p=g.player,px=Math.floor(p.x/t),py=Math.floor(p.y/t),now=performance.now(),cached=woodTargetCache.get(g);
   let nearest=cached?.world===w&&cached.stage===stage&&Math.abs(px-cached.px)<3&&Math.abs(py-cached.py)<3&&now<cached.until?cached.nearest:undefined;
   if(nearest===undefined){
    nearest=null;let distance=Infinity;
    for(let ring=0;ring<=12&&ring*ring<=distance;ring++)for(let y=py-ring;y<=py+ring;y++)for(let x=px-ring;x<=px+ring;x++){
     if(Math.max(Math.abs(x-px),Math.abs(y-py))!==ring)continue;
     const tree=w.trees?.get(x+","+y)??w.streamTreeAt?.(x,y);if(tree?.dropItem!=="wood"||tree.protected||tree.paidRequired)continue;
     const d=(x-px)**2+(y-py)**2;if(d<distance){nearest=tree;distance=d;}
    }
    woodTargetCache.set(g,{world:w,stage,px,py,nearest,until:now+750});
   }
   target=point(outside,nearest,nearest?.name??"Chop a log")??aqualily;
  }else if(["marina","till","plant","water","villageIntro","villageDone","oldFinDone","fishIntro","fishDone","chapterBreak"].includes(stage))target=marina;
  else target=aqualily??marina;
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
