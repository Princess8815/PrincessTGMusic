import {LODESTONES,areaInfo,access,regionInfo,areaColors} from "./world-atlas.js";
export function restoreLodestones(raw){return Array.isArray(raw)?LODESTONES.filter(l=>raw.includes(l.id)).map(l=>l.id):[];}
export function nearLodestone(game){
 const p=game.player,s=game.scene;
 return s.objects.find(o=>o.type==="lodestone"&&Math.hypot(p.x-(o.x+.5)*s.tileSize,p.y-(o.y+.5)*s.tileSize)<s.tileSize*1.4);
}
export class LodestoneHUD{
 constructor(game){
  this.game=game;this.dialog=document.getElementById("lodestone-dialog");this.list=document.getElementById("lodestone-list");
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
  const g=this.game;if(!g.active||!g.player?.character?.name||!["outside","expedition"].includes(g.player.mapId)||g.combat.hostile()||g.saves?.blocked||g.saves?.bankPending||g.saves?.deathPending||this.busy||document.querySelector("dialog[open]"))return;
  if(nearLodestone(g)?.lodestone!==source||!restoreLodestones(g.player.lodestones).includes(source))return;
  this.source=source;this.list.replaceChildren();
  const canvas=document.createElement("canvas");canvas.width=canvas.height=480;canvas.setAttribute("aria-label","Simplified world terrain");canvas.className="lodestone-terrain";
  const ctx=canvas.getContext("2d"),size=15;
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){ctx.fillStyle=areaColors(regionInfo(x,y));ctx.fillRect(x*size,y*size,size,size);}
  this.list.append(canvas);
  for(const l of LODESTONES){
   const active=restoreLodestones(g.player.lodestones).includes(l.id),reason=access(areaInfo(l.x,l.y),g.player),b=document.createElement("button");
   b.type="button";b.className="lodestone-pin "+(source===l.id?"current":active&&!reason?"activated":"undiscovered");
   b.style.left=((l.x+.5)/96*100)+"%";b.style.top=((l.y+.5)/96*100)+"%";
   b.textContent="◆";b.title=l.name+" · "+(source===l.id?"You are here":reason||(!active?"Undiscovered":"Travel"));b.setAttribute("aria-label",b.title);
   b.disabled=!active||Boolean(reason)||source===l.id;
   b.onclick=()=>{
    if(!this.dialog.open||nearLodestone(g)?.lodestone!==this.source||!restoreLodestones(g.player.lodestones).includes(this.source)||g.combat.hostile()||!restoreLodestones(g.player.lodestones).includes(l.id)||access(areaInfo(l.x,l.y),g.player))return;
    g.workQueue.cancel("");g.combat.stop();g.expedition.teleport(g,l);g.clearKeys();this.dialog.close();g.notify("Arrived at "+l.name+".");
   };
   this.list.append(b);
  }
  g.clearKeys();this.dialog.showModal();
 }
}
