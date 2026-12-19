import {canCharacterFastTravel} from "./character-modes.js";
import {LODESTONES,areaInfo,access,regionInfo,areaColors} from "./world-atlas.js?v=grove-visibility-1";
export function restoreLodestones(raw){return Array.isArray(raw)?LODESTONES.filter(l=>raw.includes(l.id)).map(l=>l.id):[];}
export function nearLodestone(game){
 const p=game.player,s=game.scene;
 return s.objects.find(o=>o.type==="lodestone"&&Math.hypot(p.x-(o.x+.5)*s.tileSize,p.y-(o.y+.5)*s.tileSize)<s.tileSize*1.4);
}
// Positions are in percentages, so the same spacing works at every map size.
// Preserve the true location with a short leader line for displaced markers.
export function spaceLodestonePins(stones){
 const positions=[],clamp=n=>Math.max(4,Math.min(96,n)),gap=8;
 for(const s of stones){
  const x=(s.x+.5)/96*100,y=(s.y+.5)/96*100;
  let best=null,score=Infinity;
  for(let r=0;r<=36;r+=1.5){
   const steps=r===0?1:Math.max(12,Math.ceil(r*4));
   for(let i=0;i<steps;i++){
    const a=i*Math.PI*2/steps,u=clamp(x+Math.cos(a)*r),v=clamp(y+Math.sin(a)*r);
    if(positions.some(p=>Math.hypot(p.u-u,p.v-v)<gap))continue;
    const d=Math.hypot(u-x,v-y);if(d<score){score=d;best={id:s.id,x,y,u,v};}
   }
   if(best&&r>score+3)break;
  }
  if(!best){for(let v=4;v<=96;v+=gap)for(let u=4;u<=96;u+=gap){if(positions.some(p=>Math.hypot(p.u-u,p.v-v)<gap))continue;const d=Math.hypot(u-x,v-y);if(d<score){score=d;best={id:s.id,x,y,u,v};}}}
  positions.push(best??{id:s.id,x,y,u:clamp(x),v:clamp(y)});
 }
 return positions;
}
export class LodestoneHUD{
 constructor(game){
  this.game=game;this.dialog=document.getElementById("lodestone-dialog");this.list=document.getElementById("lodestone-list");this.selection=document.getElementById("lodestone-selection");
  document.getElementById("lodestone-close").onclick=()=>this.dialog.close();
  this.dialog.addEventListener("close",()=>{game.clearKeys();game.canvas.focus();});
  this.dialog.addEventListener("close",()=>{this.source=null;});
 }
 async interact(o){
  const g=this.game;if(g.combat.hostile()||this.busy||nearLodestone(g)?.lodestone!==o.lodestone)return;
  const before=restoreLodestones(g.player.lodestones);
  if(!before.includes(o.lodestone)){
   this.busy=true;g.player.lodestones=[...before,o.lodestone];
   try{if(!await g.saves.save())throw Error("Save failed");g.notify(o.name+" lodestone activated!");}
   catch{g.player.lodestones=before;g.notify("Could not save lodestone activation. Try again.");return;}
   finally{this.busy=false;}
  }
  this.open(o.lodestone);
 }
 open(source){
  const g=this.game;if(!canCharacterFastTravel(g)){g.notify("Traveler mode disables fast travel.");return;}if(!g.active||!g.player?.character?.name||!["outside","expedition"].includes(g.player.mapId)||g.combat.hostile()||g.saves?.blocked||g.saves?.bankPending||g.saves?.deathPending||this.busy||document.querySelector("dialog[open]"))return;
  if(nearLodestone(g)?.lodestone!==source||!restoreLodestones(g.player.lodestones).includes(source))return;
  this.source=source;this.list.replaceChildren();this.selection.textContent="Choose an activated destination";
  const canvas=document.createElement("canvas");canvas.width=canvas.height=480;canvas.setAttribute("aria-label","Simplified world terrain");canvas.className="lodestone-terrain";
  const ctx=canvas.getContext("2d"),size=15;
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){ctx.fillStyle=areaColors(regionInfo(x,y));ctx.fillRect(x*size,y*size,size,size);}
  const positions=spaceLodestonePins(LODESTONES);
  for(const p of positions){if(Math.hypot(p.u-p.x,p.v-p.y)<.5)continue;
   ctx.strokeStyle="#243a42";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x*4.8,p.y*4.8);ctx.lineTo(p.u*4.8,p.v*4.8);ctx.stroke();
   ctx.fillStyle="#fff1cf";ctx.beginPath();ctx.arc(p.x*4.8,p.y*4.8,2.3,0,Math.PI*2);ctx.fill();
  }
  this.list.append(canvas);
  for(const l of LODESTONES){
   const active=restoreLodestones(g.player.lodestones).includes(l.id),reason=access(areaInfo(l.x,l.y),g.player),b=document.createElement("button");
   b.type="button";b.className="lodestone-pin "+(source===l.id?"current":active&&!reason?"activated":"undiscovered");
   const pin=positions.find(p=>p.id===l.id);b.style.left=pin.u+"%";b.style.top=pin.v+"%";
   b.textContent="◆";b.title=l.name+" · "+(source===l.id?"You are here":reason||(!active?"Undiscovered":"Travel"));b.setAttribute("aria-label",b.title);
   b.disabled=!active||Boolean(reason)||source===l.id;
   const describe=()=>{this.selection.textContent=b.title;};b.addEventListener("pointerenter",describe);b.addEventListener("focus",describe);
   b.onclick=()=>{
    if(!this.dialog.open||nearLodestone(g)?.lodestone!==this.source||!restoreLodestones(g.player.lodestones).includes(this.source)||g.combat.hostile()||!restoreLodestones(g.player.lodestones).includes(l.id)||access(areaInfo(l.x,l.y),g.player))return;
    if(!canCharacterFastTravel(g))return;
    g.workQueue.cancel("");g.combat.stop();if(!g.expedition.teleport(g,l))return;g.clearKeys();this.dialog.close();g.notify("Arrived at "+l.name+".");
   };
   this.list.append(b);
  }
  g.clearKeys();this.dialog.showModal();const first=this.list.querySelector("button:not(:disabled)");if(first){first.focus({preventScroll:true});this.selection.textContent=first.title;}
 }
}
