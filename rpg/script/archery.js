// Archery materials and two-stage bow production. Existing finished bow and
// arrow IDs stay intact so current inventories and equipment remain valid.
export const BOW_TIERS={
 wooden_bow:{wood:"wood",level:1,range:6,attack:2,strength:1,draw:4},
 oak_bow:{wood:"oak_log",level:5,range:7,attack:5,strength:3,draw:4},
 pine_bow:{wood:"pine_log",level:5,range:7,attack:6,strength:3,draw:3}
};
export const ARROW_TIERS=["bronze","iron","zinc","steel","brass","nickel","stainless_steel","platinum","titanium","mithril","adamantite","runite","axolotlite"];
export const isBow=item=>Boolean(item&&(item.weaponClass==="bow"||item.category==="Weapon"&&(/\bbow\b/i.test(item.name??"")||/_bow$/.test(item.id??""))));
export const isArrow=id=>typeof id==="string"&&/_arrow$/.test(id);
export const archeryRecipe=id=>id==="arrow_shaft"||/_bow(?:_u)?$|_arrow(?:_tip)?$/.test(id);
export function registerArcheryItems(items,stock){
 items.bow_string={...items.bow_string,name:"Bow String",category:"Supply",icon:"🧶",maxStack:1,stackLimit:1,source:"Spinning Wheel / General Store"};
 for(const [id,d] of Object.entries(BOW_TIERS)){
  const bow=items[id];if(!bow)continue;
  Object.assign(bow,{weaponClass:"bow",twoHanded:true,rangedLevel:d.level,bowRange:d.range,attackLevel:1,rangedAttack:d.attack,rangedStrength:d.strength,attackSpeed:d.draw,description:"Hold interact to draw; release to shoot. Full draw: "+d.range+" tiles."});
  items[id+"_u"]={name:bow.name+" (u)",category:"Material",icon:"🏹",maxStack:1,stackLimit:1,source:"Fletching",description:"Unstrung bow. Add one Bow String to finish it."};
 }
 for(const [i,metal] of ARROW_TIERS.entries()){
  const id=metal+"_arrow",a=items[id];if(!a)continue;
  Object.assign(a,{maxStack:9999,stackLimit:9999,rangedStrength:i+1,rangedAttack:Math.floor(i/2)});
  items[id+"_tip"]={name:a.name+" Tip",category:"Material",icon:"➶",maxStack:9999,stackLimit:9999,source:"Smithing",description:"Smith 15 from one "+items[metal+"_bar"]?.name+"."};
 }
 for(const id of ["arrow_shaft","feather"])if(items[id])Object.assign(items[id],{maxStack:9999,stackLimit:9999});
 stock.bow_string={stock:5,price:2};stock.wooden_bow={stock:1,price:10};stock.bronze_arrow={stock:100,price:1};
}
export function archeryRecipes(base){
 const out={...base};
 for(const [id,d] of Object.entries(BOW_TIERS)){
  const r=base[id];if(!r)continue;const wood=r.ingredients.find(i=>i.id===d.wood);
  const xp=Math.max(2,r.xp??10),cut=Math.ceil(xp/2);
  out[id+"_u"]={skill:"fletching",level:r.level,xp:cut,quantity:1,ingredients:[{id:d.wood,quantity:wood?.quantity??1}],requires:["knife"]};
  out[id]={skill:"fletching",level:r.level,xp:xp-cut,quantity:1,ingredients:[{id:id+"_u",quantity:1},{id:"bow_string",quantity:1}],requires:[]};
 }
 for(const metal of ARROW_TIERS){
  const id=metal+"_arrow",r=base[id];if(!r)continue;
  out[id+"_tip"]={skill:"smithing",level:r.level,xp:Math.max(1,r.xp),quantity:15,ingredients:[{id:metal+"_bar",quantity:1}],requires:[]};
  out[id]={skill:"fletching",level:r.level,xp:Math.max(1,r.xp*2),quantity:10,ingredients:[{id:"arrow_shaft",quantity:10},{id:"feather",quantity:10},{id:id+"_tip",quantity:10}],requires:[]};
 }
 if(out.arrow_shaft)out.arrow_shaft={...out.arrow_shaft,quantity:10};
 return out;
}
export function bowCharge(elapsed,drawTime){return Math.max(0,Math.min(1,elapsed/Math.max(1,drawTime)));}
export function arrowDistance(maxRange,charge){return maxRange*Math.max(0,Math.min(1,charge));}
export function arrowStep(shot,dt,scene,canOccupy,enemies,targetable){
 let remaining=Math.min(shot.remaining,Math.max(0,dt)*shot.speed);
 // Substeps prevent tunnelling through walls and monsters at high draw.
 while(remaining>0.0001){
  const step=Math.min(remaining,3),x=shot.x+shot.dx*step,y=shot.y+shot.dy*step;
  if(!canOccupy(scene,x,y,1))return {done:true,reason:"blocked"};
  shot.x=x;shot.y=y;shot.remaining-=step;remaining-=step;
  const hit=enemies.find(e=>targetable(e)&&!e.jump&&Math.hypot(e.x-x,e.y-y)<=shot.hitRadius);
  if(hit)return {done:true,enemy:hit};
 }
 return {done:shot.remaining<=.0001,reason:shot.remaining<=.0001?"range":""};
}
