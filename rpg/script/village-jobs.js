import {farmDay} from "./farming.js";
export const JOBS=[{id:"stick",quantity:5,pay:8},{id:"wood",quantity:5,pay:10},{id:"stone",quantity:4,pay:8},{id:"slime",quantity:5,pay:12}];
export function openJobs(g){
 const hud=g.servicesHUD;if(!hud.open({name:"Bramble",heading:"Odd jobs around Willowfin",empty:""},"village-jobs"))return;
 const content=hud.content,day=farmDay(g.clock.minutes);if(g.villageJob?.day!==day){g.villageJob={day,completed:0,index:(day*7)%JOBS.length};}
 function draw(){content.replaceChildren();const j=g.villageJob,d=JOBS[j.index%JOBS.length],item=g.world.items[d.id];
  const p=document.createElement("p");p.textContent="I've always got something that needs doing. Bring me a few resources and I'll pay you in village coins.";
  const b=document.createElement("button");b.type="button";b.className="inventory-close";
  const ask=document.createElement("p");
  if(j.completed>=5){ask.textContent="That's all the work I have today. Come back tomorrow.";content.append(p,ask);return;}
  ask.textContent="Job "+(j.completed+1)+"/5: Bring "+d.quantity+" "+item.name+" · Reward: "+d.pay+" village coins.";
  b.textContent="Complete job ("+g.inventory.count(d.id)+"/"+d.quantity+")";b.disabled=g.inventory.count(d.id)<d.quantity;
  b.onclick=()=>{if(!g.inventory.exchange([{id:d.id,quantity:d.quantity}],[{id:"coin",quantity:d.pay}])){g.notify("You need the resources and room for the coins.");return;}j.completed++;j.index=(j.index+1)%JOBS.length;g.audio.playEffect("pickup");g.notify("Job complete! +"+d.pay+" village coins.");void(async()=>{await g.saves?.pending;await g.saves?.save();})();draw();};
  content.append(p,ask,b);
 }draw();
}
