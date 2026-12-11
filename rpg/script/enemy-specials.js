// The original dungeon-specific mechanics remain independent. These 50
// selectable specials use a common warning/resolve/effect lifecycle.
const defs=[
 ["rockfall","Falling rocks","rock",80,1.1,1600,12000],
 ["quake","Earthquake","circle",115,1.4,1900,11000],
 ["stomp","Ground stomp","circle",62,1.6,1100,7500],
 ["meteor","Meteor strike","target",58,2,2100,14000],
 ["frost_burst","Frost burst","circle",95,.8,1500,10000,"slow"],
 ["fire_blast","Fire blast","target",50,1.5,1400,8500,"burn"],
 ["poison_pool","Poison pool","pool",47,.45,1000,11000,"poison"],
 ["lava_pool","Lava pool","pool",60,.65,1700,14000,"burn"],
 ["ice_patch","Ice patch","pool",56,.25,1200,9000,"slow"],
 ["static_field","Static field","pool",75,.35,1500,12000,"drain"],
 ["wide_slash","Wide slash","cone",100,1.2,1000,6500],
 ["piercing_thrust","Piercing thrust","line",125,1.4,850,7200],
 ["hammer_swing","Hammer swing","cone",78,1.8,1600,9500],
 ["venom_spit","Venom spit","shot",220,.85,900,8000,"poison"],
 ["fireball","Fireball","shot",240,1.3,1150,8000,"burn"],
 ["ice_shard","Ice shard","shot",260,.9,900,7000,"slow"],
 ["arrow_volley","Arrow volley","fan",240,.7,1250,9000],
 ["radial_burst","Radial burst","burst",180,.7,1800,12000],
 ["cross_beam","Cross beam","cross",160,1.1,1700,11500],
 ["shockwave","Shockwave","ring",140,1.3,1700,12500],
 ["charge","Charge","dash",170,1.5,1300,10500],
 ["leaping_strike","Leaping strike","leap",155,1.7,1400,11500],
 ["backstep","Backstep shot","retreat",90,.8,850,8000],
 ["flank","Flanking strike","flank",100,1.1,1200,10000],
 ["double_strike","Double strike","double",55,.8,650,5500],
 ["triple_strike","Triple strike","triple",55,.6,900,8500],
 ["life_drain","Life drain","drain",100,1,1300,12500],
 ["stamina_siphon","Stamina siphon","target",75,.4,1000,10000,"drain"],
 ["cripple","Crippling blow","cone",72,.7,1200,9000,"slow"],
 ["deep_wound","Deep wound","line",100,.85,1100,10000,"bleed"],
 ["regenerate","Regeneration","heal",0,.12,1300,13000],
 ["greater_heal","Greater heal","heal",0,.25,2300,24000],
 ["rally","Rally allies","rally",180,.15,1600,17000],
 ["stone_skin","Stone skin","guard",0,.35,1100,12000],
 ["iron_wall","Iron wall","guard",0,.65,1600,17000],
 ["reflect","Mirror guard","reflect",0,.50,1600,15000],
 ["evade","Evasion stance","evade",0,0,800,11000],
 ["berserk","Berserk","buff",0,1.5,1300,18000],
 ["haste","Haste","haste",0,.55,1000,13000],
 ["summon","Summon reinforcement","summon",0,0,2000,25000],
 ["pull","Gravity pull","pull",140,.55,1500,12000],
 ["knockback","Repelling blast","push",90,.9,1200,10000],
 ["safe_center","Outer ring","ring",105,1.4,1800,14000],
 ["safe_outer","Inner explosion","circle",70,1.8,1500,13000],
 ["delayed_mine","Delayed mine","target",40,2.2,2700,13000],
 ["seeking_orb","Seeking orb","seek",250,1.1,1600,14000],
 ["chain_lightning","Chain lightning","chain",150,.9,1400,12000],
 ["smoke_screen","Smoke screen","evade",0,0,1400,14000],
 ["execution","Execution strike","execute",80,2.4,2200,21000],
 ["rock_shield","Rock shield","rockShield",75,0,1500,30000]
];
export const SPECIALS=Object.fromEntries(defs.map(([id,name,kind,range,power,warning,cooldown,status])=>[id,{id,name,kind,range,power,warning,cooldown,status:status??null}]));
export const validSpecials=ids=>Array.isArray(ids)&&ids.length<=50&&new Set(ids).size===ids.length&&ids.every(id=>Object.hasOwn(SPECIALS,id));
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),ang=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function randomSpecial(ids,previous,random=Math.random){const list=ids.filter(id=>SPECIALS[id]),choices=list.length>1?list.filter(id=>id!==previous):list;return choices[Math.min(choices.length-1,Math.floor(random()*choices.length))];}
export function specialDamage(g,amount,status,time){
 const p=g.player,n=Math.max(1,Math.round(amount));p.stats.health=Math.max(0,p.stats.health-n);const now=performance.now()/1000;p.hitDisplay={hit:n,start:now,unblockable:true};p.damageFlash=now+.4;g.audio.playEffect("hurt");
 if(status==="drain")p.stats.stamina=Math.max(0,p.stats.stamina-n*2);
 else if(status){p.specialStatus??={};p.specialStatus[status]={until:time+4000,next:time+1000,damage:Math.max(1,Math.ceil(n/4))};}
 if(!p.stats.health){g.combat.clearEncounter();g.defeated();return true;}return false;
}
export function clearSpecials(scene,e){
 e.specialCast=null;e.specialNext=0;e.specialBuff=null;e.specialHaste=null;e.specialShield=null;e.specialMotion=null;e.specialEvade=0;e.specialReflect=0;
 if(scene.specialHazards)scene.specialHazards=scene.specialHazards.filter(h=>h.owner!==e.id);
 if(scene.mineHazards)scene.mineHazards=scene.mineHazards.filter(h=>h.owner!==e.id);if(scene.enemies)for(const minion of scene.enemies)if(minion.summonedBy===e.id){minion.hp=0;minion.respawn=Infinity;minion.alert=false;}
 e.shield=false;
}
function hazard(scene,h){(scene.specialHazards??=[]).push(h);}
function pushPlayer(g,e,range){const p=g.player,a=ang(e,p),step=range/12;for(let i=0;i<12;i++){const x=p.x+Math.cos(a)*step,y=p.y+Math.sin(a)*step;if(!g.canOccupy(g.scene,x,y,p.radius))break;p.x=x;p.y=y;}}
function moveEnemy(g,e,x,y){const a=ang(e,{x,y}),dist=d(e,{x,y});for(let i=0;i<Math.ceil(dist/8);i++){const n=Math.min(8,d(e,{x,y}));const nx=e.x+Math.cos(a)*n,ny=e.y+Math.sin(a)*n;if(!g.canOccupy(g.scene,nx,ny,10))break;e.x=nx;e.y=ny;}}
export function specialHit(s,c,e,p){
 const r=d(e,p),a=Math.abs(wrap(ang(e,p)-c.angle));
 switch(s.kind){case "circle":return r<=s.range;case "target":return d(c,p)<=s.range;case "cone":return r<=s.range&&a<=Math.PI/3;case "line":return r<=s.range&&a<=Math.atan2(19,Math.max(1,r));case "cross":return r<=s.range&&Math.abs(Math.sin((ang(e,p)-c.angle)*2))<.32;case "ring":return r>=s.range*.45&&r<=s.range;case "execute":return r<=s.range;default:return r<=s.range;}
}
export function specialAttackGuard(g,e,hit,time){
 if(e.shield&&e.def.specials?.includes("rock_shield"))return {blocked:true,message:"Mine the shield rocks first."};
 if(e.specialEvade>time)return {blocked:true,message:"The enemy evades the strike."};
 if(e.specialReflect>time){if(hit)specialDamage(g,hit*.5,null,time);return {blocked:true,message:"Reflected damage!"};}
 return {blocked:false,hit:e.specialShield?.until>time?Math.floor(hit*(1-e.specialShield.power)):hit};
}
export function specialAttackMultiplier(e,time){return e.specialBuff?.until>time?e.specialBuff.power:1;}
export function specialAttackCooldown(e,time){return e.specialHaste?.until>time?e.specialHaste.power:1;}
export function specialTick(g,time,dt){
 const scene=g.scene,p=g.player;
 for(const [key,s] of Object.entries(p.specialStatus??{})){if(time>=s.until){delete p.specialStatus[key];continue;}if(key==="slow")continue;if(time>=s.next){s.next=time+1000;if(specialDamage(g,s.damage,null,time))return true;}}
 for(const h of [...scene.mineHazards??[]])if(h.customSpecial&&h.kind==="fall"&&time>=h.until){scene.mineHazards=scene.mineHazards.filter(x=>x!==h);scene.mineHazards.push({...h,kind:"shield-rock",hp:3});if(d(p,h)<25&&specialDamage(g,h.damage,null,time))return true;}
 for(const h of [...scene.specialHazards??[]]){
  const remove=()=>{scene.specialHazards=scene.specialHazards.filter(x=>x!==h);};
  if(time>=h.until){remove();continue;}
  if(h.kind==="shot"||h.kind==="seek"){if(h.kind==="seek"){const a=ang(h,p);h.vx=Math.cos(a)*85;h.vy=Math.sin(a)*85;}h.x+=h.vx*dt;h.y+=h.vy*dt;if(!g.canOccupy(scene,h.x,h.y,1)){remove();continue;}if(d(p,h)<20){remove();if(specialDamage(g,h.damage,h.status,time))return true;}}
  else if(time>=(h.next??0)&&d(p,h)<=h.range){h.next=time+1000;if(h.kind!=="pool")remove();if(specialDamage(g,h.damage,h.status,time))return true;}
 }
 return false;
}
export function enemySpecial(g,e,time,random=Math.random){
 const ids=e.def.specials??[];if(!ids.length||!e.alert||e.dummy)return false;
 if(e.specialCast){
  const c=e.specialCast,s=SPECIALS[c.id];if(time<c.until)return true;e.specialCast=null;
  if(!s)return false;const p=g.player,scene=g.scene,damage=Math.max(1,(e.def.maxHit+Math.floor(e.def.strength/5))*s.power);
  const hit=()=>specialDamage(g,damage,s.status,time);
  const shoot=(a,kind="shot")=>hazard(scene,{kind,owner:e.id,x:e.x,y:e.y,vx:Math.cos(a)*180,vy:Math.sin(a)*180,damage,status:s.status,range:20,until:time+2200});
  switch(s.kind){
   case "rock":case "pool":hazard(scene,{kind:s.kind,owner:e.id,x:c.x,y:c.y,range:s.range,damage,status:s.status,next:time+(s.kind==="rock"?400:0),until:time+(s.kind==="rock"?1500:6000)});break;
   case "shot":case "seek":shoot(c.angle,s.kind);break;
   case "fan":for(const a of [-.32,0,.32])shoot(c.angle+a);break;
   case "burst":for(let i=0;i<8;i++)shoot(i*Math.PI/4);break;
   case "dash":case "leap":moveEnemy(g,e,c.x,c.y);if(d(e,p)<45)hit();break;
   case "retreat":moveEnemy(g,e,e.x-Math.cos(c.angle)*s.range,e.y-Math.sin(c.angle)*s.range);shoot(ang(e,p));break;
   case "flank":moveEnemy(g,e,p.x+Math.cos(c.angle+Math.PI/2)*45,p.y+Math.sin(c.angle+Math.PI/2)*45);if(d(e,p)<65)hit();break;
   case "double":case "triple":if(d(e,p)<=s.range){hit();if(!g.dying)hazard(scene,{kind:"follow",owner:e.id,x:e.x,y:e.y,range:s.range,damage,status:s.status,next:time+450,until:time+800});if(s.kind==="triple")hazard(scene,{kind:"follow",owner:e.id,x:e.x,y:e.y,range:s.range,damage,status:s.status,next:time+900,until:time+1250});}break;
   case "drain":if(specialHit(s,c,e,p)){hit();e.hp=Math.min(e.maxHp,e.hp+Math.ceil(damage));}break;
   case "heal":e.hp=Math.min(e.maxHp,e.hp+Math.ceil(e.maxHp*s.power));break;
   case "rally":for(const ally of scene.enemies??[])if(ally.hp>0&&d(e,ally)<=s.range)ally.hp=Math.min(ally.maxHp,ally.hp+Math.ceil(ally.maxHp*s.power));break;
   case "guard":e.specialShield={until:time+5000,power:s.power};break;
   case "reflect":e.specialReflect=time+3500;break;
   case "evade":e.specialEvade=time+2500;break;
   case "buff":e.specialBuff={until:time+6000,power:s.power};break;
   case "haste":e.specialHaste={until:time+6000,power:s.power};break;
   case "summon":{const minions=(scene.enemies??[]).filter(a=>a.summonedBy===e.id&&a.hp>0);if(!minions.length){const x=e.x+48,y=e.y;if(g.canOccupy(scene,x,y,10)){const bat=scene.deepMineFloor&&e.modelId==="bat_matriarch",hp=bat?5:Math.max(1,Math.ceil(e.maxHp*.20));scene.enemies.push({id:e.id+"-reinforcement-"+time,monsterId:bat?"deep_cave_bat_minion":e.monsterId,modelId:bat?"cave_bat":e.modelId,def:{...e.def,name:bat?"Cave Bat":e.def.name+" Minion",...(bat?{attack:1,strength:1,defense:1,maxHit:1,speed:52}:{}),specials:[],maxHealth:hp},x,y,homeX:x,homeY:y,hp,maxHp:hp,level:e.level,alert:true,attackAt:time+1500,respawn:Infinity,summonedBy:e.id});}}break;}
   case "pull":case "push":if(specialHit(s,c,e,p)){pushPlayer(g,e,s.kind==="pull"?-48:48);hit();}break;
   case "chain":if(specialHit(s,c,e,p)){hit();if(!g.dying)hazard(scene,{kind:"follow",owner:e.id,x:p.x,y:p.y,range:45,damage:damage*.6,next:time+700,until:time+1150});}break;
   case "execute":if(specialHit(s,c,e,p))specialDamage(g,damage*(p.stats.health<p.stats.maxHealth*.25?1.5:1),null,time);break;
   case "rockShield":{e.shield=true;const hazards=scene.mineHazards??=[];for(let i=0;i<3;i++){let a=i*Math.PI*2/3,x=e.x+Math.cos(a)*60,y=e.y+Math.sin(a)*60;if(!g.canOccupy(scene,x,y,10)){x=e.x;y=e.y;}hazards.push({kind:"fall",customSpecial:true,owner:e.id,x,y,start:time,until:time+1100,damage:Math.max(1,Math.ceil(e.def.maxHit*.7)),hp:3});}break;}
   default:if(specialHit(s,c,e,p))hit();
  }
  e.specialMotion={kind:s.kind,start:time,until:time+550};return true;
 }
 if(e.shield||e.specialNext>time)return false;
 if(!e.specialNext){e.specialNext=time+2500+random()*5000;return false;}
 if(d(e,g.player)>Math.max(72,e.def.aggroRange))return false;
 const id=randomSpecial(ids,e.lastSpecial,random),s=SPECIALS[id];if(!s)return false;
 const warning=g.scene.deepMineFloor&&e.boss?g.scene.deepPlan.boss.warning:s.warning;e.lastSpecial=id;e.specialNext=time+warning+s.cooldown*(.8+random()*.4);e.specialCast={id,kind:s.kind,x:g.player.x,y:g.player.y,angle:ang(e,g.player),start:time,until:time+warning,range:s.range};e.facingAngle=e.specialCast.angle;g.notify(e.def.name+" prepares "+s.name+"!");return true;
}
