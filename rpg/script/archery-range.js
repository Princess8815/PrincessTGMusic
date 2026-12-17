import {depositAll,bankDeposit} from "./bank.js";
export const RANGE_BOW="range_loan_bow",RANGE_ARROW="range_loan_arrow",TICKET="range_ticket";
export const ROUND_MS=60000;
export function registerRangeItems(items){
 items[TICKET]={name:"Arcade Ticket",category:"Currency",icon:"🎟️",maxStack:9999,stackLimit:9999,description:"Earned at Starlight Village Arcade."};
 items[RANGE_BOW]={name:"Range Master’s Bow",category:"Weapon",equipmentSlot:"sword",weaponClass:"bow",twoHanded:true,bowRange:20,rangedAttack:100,rangedStrength:1,attackSpeed:1,maxStack:1,temporary:true};
 items[RANGE_ARROW]={name:"Range Arrow",category:"Ammo",equipmentSlot:"ammo",rangedStrength:1,maxStack:9999,temporary:true};
}
export function depositChest(g){
 g.clearKeys();const d=document.createElement("dialog");d.style.cssText="max-width:420px;width:90%;padding:20px";const title=document.createElement("h2");title.textContent="Bank Deposit Chest";d.append(title);
 const status=document.createElement("p");status.textContent="Deposit only. Visit a bank to withdraw.";d.append(status);
 const list=document.createElement("div");list.style.cssText="max-height:45vh;overflow:auto";d.append(list);
 const btn=(label,fn,parent=d)=>{const b=document.createElement("button");b.textContent=label;b.onclick=fn;parent.append(b);return b;};
 const refresh=()=>{list.replaceChildren();for(const id of new Set(g.inventory.slots.slice(0,g.inventory.unlockedSlots).filter(Boolean).map(s=>s.id))){const n=g.inventory.count(id);btn(g.world.items[id].name+" ×"+n,()=>{const error=bankDeposit(g,id,n);status.textContent=error||"Deposited "+n;refresh();if(!error)void g.saves?.save();},list);}};
 btn("Deposit all",()=>{const r=depositAll(g);status.textContent=r.error||"Deposited "+r.moved+" items.";refresh();void g.saves?.save();});btn("Close",()=>d.close());d.addEventListener("close",()=>d.remove());document.body.append(d);refresh();d.showModal();
}
const TYPES=[{name:"Target",points:10,radius:.42,color:"#e8d4aa",life:4200},{name:"Small target",points:20,radius:.22,color:"#64b9e8",life:3300},{name:"Fast target",points:25,radius:.36,color:"#e58b48",life:2500,speed:1.8},{name:"Far target",points:30,radius:.36,color:"#ab84e8",life:3500,far:true},{name:"Bonus target",points:50,radius:.26,color:"#ffcf39",life:1800},{name:"Axolotl",points:-25,radius:.38,color:"#f4a5c7",life:3500,axolotl:true}];
export function startRange(g){
 if(g.rangeRun||!g.scene.arcade)return;
 const p=g.player,i=g.inventory,e=p.equipment;
 const slots=structuredClone(e.slots),free=g.tutorial?.freeArcade?.()===true;
 // Tutorial loaners do not require empty bag slots. Personal equipment
 // remains in the saved equipment snapshot, and tickets can wait for space.
 if(!free){
  const displaced=["sword","offhand","ammo"].map(k=>slots[k]).filter(Boolean);
  const coins=i.coins;
  if(!i.exchange([],displaced,false)){g.notify("Range Master: You need more space to equip my bow. Use the bank deposit chest.");return;}
  const before=structuredClone(i.slots);i.exchange([],displaced);const empty=i.slots.slice(0,i.unlockedSlots).some(s=>!s);i.slots=before;i.coins=coins;i.render();
  if(!empty||i.capacityFor(TICKET)<1){g.notify("Range Master: Free one more inventory slot using the deposit chest. I'll take my bow back.");return;}
  if(!i.exchange([{id:"coin",quantity:50}],[])){g.notify("Range Master: You need 50 Village Coins.");return;}
 }
 g.combat.stop();g.workQueue.cancel("");g.clearKeys();
 if(g.scene.arcade){p.x=5.5*g.scene.tileSize;p.y=9.5*g.scene.tileSize;p.facing="up";p.moving=false;g.renderer.yaw=0;}
 g.rangeRun={scene:g.scene,slots,free,tool:g.tools.currentType,sheathed:p.weaponSheathed,start:performance.now()+3000,score:0,next:0,serial:0};
 e.slots.sword={id:RANGE_BOW,quantity:1};e.slots.ammo={id:RANGE_ARROW,quantity:9999};e.slots.offhand=null;p.weaponSheathed=false;
 g.tools.refresh("sword");g.equipmentHUD.render();void g.saves?.save();
 const hud=document.createElement("div");hud.style.cssText="position:fixed;top:12%;left:50%;transform:translateX(-50%);z-index:5000;background:#15282ded;color:white;border:2px solid #e6c76c;border-radius:12px;padding:12px 20px;text-align:center;pointer-events:none;font:bold 18px system-ui";document.body.append(hud);g.rangeRun.hud=hud;g.audio?.playEffect("arcade-start");hud.style.minWidth="240px";hud.style.fontVariantNumeric="tabular-nums";
}
export function endRange(g,complete=false){
 const r=g.rangeRun;if(!r)return;g.rangeRun=null;r.hud.remove();r.scene.enemies=(r.scene.enemies??[]).filter(e=>!e.rangeTarget);g.combat.stop();g.combat.projectiles=[];g.player.arrowProjectiles=[];g.player.equipment.slots=r.slots;g.player.weaponSheathed=r.sheathed;g.tools.refresh(r.tool);g.equipmentHUD.render();
 if(!complete){g.notify("Range Master: Round cancelled. Your equipment has been returned.");return;}
 g.tutorial?.finishArcade?.(r.free===true);g.audio?.playEffect("arcade-end");const points=Math.max(0,r.score),tickets=Math.floor(points/100);const state=g.featureState??={};const range=state.archeryRange??={best:0,scores:[],pending:0};range.best=Math.max(range.best||0,points);range.scores=[...(range.scores??[]),points].sort((a,b)=>b-a).slice(0,20);range.pending=(range.pending||0)+tickets;
 if(range.pending&&g.inventory.add(TICKET,range.pending))range.pending=0;
 g.notify("Range Master: Score "+points+" · Personal best "+range.best+" · "+tickets+" tickets"+(range.pending?" waiting. Use the deposit chest to make space.":""));void g.saves?.save();
}
export function rangeHit(g,e){const r=g.rangeRun;if(!r||!e.rangeTarget||e.hp<=0)return;e.hp=0;r.score+=e.points;g.audio.playEffect(e.points<0?"arcade-lose":"arcade-score");g.notify((e.points>0?"+":"")+e.points+" points");}
export function tickRange(g,now){
 const r=g.rangeRun;if(!r)return;if(g.scene!==r.scene||g.dying||g.sleeping||g.developer?.active){endRange(g);return;}
 const remaining=r.start+ROUND_MS-now;if(remaining<=0){endRange(g,true);return;}
 r.hud.textContent=now<r.start?String(Math.ceil((r.start-now)/1000)):"SHOOT!  ·  "+Math.ceil(remaining/1000)+"s  ·  Score "+r.score;
 if(now<r.start)return;
 const t=r.scene.tileSize;r.scene.enemies=(r.scene.enemies??[]).filter(e=>!e.rangeTarget||e.hp>0&&e.expires>now);
 for(const e of r.scene.enemies)if(e.rangeTarget&&e.targetSpeed)e.x=(4.5+Math.sin((now-e.created)/1000*e.targetSpeed+e.phase)*3.1)*t;
 if(now<r.next)return;r.next=now+850;
 const d=TYPES[Math.floor(Math.random()*TYPES.length)],x=(1.5+Math.random()*6)*t,y=(d.far?1.5:2.5+Math.random()*3)*t;
 r.scene.enemies.push({id:"range-target-"+(++r.serial),rangeTarget:true,points:d.points,hitRadius:d.radius*t,targetSpeed:d.speed??0,phase:Math.random()*6.28,created:now,expires:now+d.life,x,y,homeX:x,homeY:y,hp:1,maxHp:1,level:1,def:{name:d.name,appearance:d.axolotl?"range_axolotl":"range_target",color:d.color,rangeRadius:d.radius},dummy:true});
}
export function rangeMaster(g){
 const state=g.featureState?.archeryRange;if(state?.pending){if(g.inventory.add(TICKET,state.pending)){state.pending=0;void g.saves?.save();}else if(!g.tutorial?.freeArcade?.()){g.notify("Range Master: Use the deposit chest to make room for your tickets.");return;}}
 g.clearKeys();const d=document.createElement("dialog");const h=document.createElement("h2");h.textContent="Range Master";const p=document.createElement("p");const free=g.tutorial?.freeArcade?.();p.textContent=(free?"Free practice round. Finish to redeem it; no minimum score. ":"Entry: 50 Village Coins. ")+"Use the loaned bow and arrows for 60 seconds. Regular +10, small +20, moving +25, far +30, bonus +50; avoid axolotls (−25). One ticket per 100 points. Personal best: "+(state?.best??0)+". Top scores: "+(state?.scores?.slice(0,5).join(", ")||"None");const b=document.createElement("button");b.textContent=free?"Start free tutorial round":"Start round (50 coins)";b.onclick=()=>{d.close();startRange(g);};const c=document.createElement("button");c.textContent="Cancel";c.onclick=()=>d.close();d.append(h,p,b,c);d.addEventListener("close",()=>d.remove());document.body.append(d);d.showModal();
}
