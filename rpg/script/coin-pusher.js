// A shared, persistent redemption machine. Coordinates are centimeters on the lower tray.
export const PUSHER_W=100,PUSHER_EDGE=112,PUSHER_R=3.35;
export const PUSHER_PLUSH=["arcade_pink_plush","arcade_blue_plush","arcade_gold_plush"];
export const PUSHER_COLORS=[0xf49bc4,0x83cbe8,0xf3ca71];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a);
const coin=(x,y)=>({x,y,r:PUSHER_R});
export function pusherFront(m){return 17+18*(.5-.5*Math.cos(m.phase));}
export function createPusher(){
 const m={version:1,phase:0,coins:[],plush:[],incoming:[],bonus:0,npcWait:12,npcDrops:0,npcDelay:0,restock:0};
 for(let row=0;row<12;row++)for(let i=0;i<13;i++){const x=5+i*6.9+(row%2?3:0);if(x<96)m.coins.push(coin(x,36+row*6.05));}
 for(let i=0;i<3;i++)m.plush.push({x:18+i*32,y:61+(i%2)*18,r:8.8,kind:i});
 return m;
}
export function machineFor(g){const root=g.featureState??={};if(root.coinPusher?.version!==1)root.coinPusher=createPusher();return root.coinPusher;}
export function dropPusher(m,x){if(m.incoming.length>=60)return false;m.incoming.push({x:clamp(x,5,95),age:0});return true;}
function separate(a,b){
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),r=a.r+b.r;if(d>=r)return;
 const nx=d>.0001?dx/d:1,ny=d>.0001?dy/d:0,overlap=r-d,ma=a.kind==null?1:.24,mb=b.kind==null?1:.24;
 a.x-=nx*overlap*ma/(ma+mb);a.y-=ny*overlap*ma/(ma+mb);b.x+=nx*overlap*mb/(ma+mb);b.y+=ny*overlap*mb/(ma+mb);
}
export function advancePusher(m,dt,onFall){
 m.falling=(m.falling??[]).filter(a=>(a.age+=dt)<.65);m.phase=(m.phase+dt*2.4)%(Math.PI*2);const front=pusherFront(m);
 for(const d of m.incoming){d.age+=dt;if(d.age>=.72)m.coins.push(coin(d.x,front+PUSHER_R+.1));}
 m.incoming=m.incoming.filter(d=>d.age<.72);
 // Dense position-based contact solver. Only the advancing shelf and new coins supply force.
 const pieces=[...m.coins,...m.plush];
 for(let pass=0;pass<5;pass++){
  for(const a of pieces){a.x=clamp(a.x,a.r,100-a.r);a.y=Math.max(a.y,front+a.r);}
  // Spatial buckets avoid testing every pair in a full cabinet.
  const grid=new Map(),cell=19;for(let i=0;i<pieces.length;i++){const a=pieces[i],gx=Math.floor(a.x/cell),gy=Math.floor(a.y/cell);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)for(const b of grid.get((gx+dx)+":"+(gy+dy))??[])separate(a,b);
   const key=gx+":"+gy;const list=grid.get(key)??[];list.push(a);grid.set(key,list);
  }
 }
 for(const a of pieces){a.x=clamp(a.x,a.r,100-a.r);a.y=Math.max(a.y,front+a.r);}
 m.coins=m.coins.filter(a=>{if(a.y>PUSHER_EDGE){m.falling.push({...a,age:0});onFall(a);return false;}return true;});
 m.plush=m.plush.filter(a=>{if(a.y>PUSHER_EDGE+a.r*.3){m.falling.push({...a,age:0});onFall(a);return false;}return true;});
 // Attendant replenishes prizes and coins only when the field has been depleted.
 m.restock+=dt;if(m.restock>9){m.restock=0;if(m.coins.length<95){for(let i=0;i<8;i++)dropPusher(m,7+i*12);}
 if(m.plush.length<2){const kind=[0,1,2].find(k=>!m.plush.some(p=>p.kind===k))??0;m.plush.push({kind,r:8.8,x:rnd(12,88),y:front+12});}}
}
export function buyPusherDrop(g,m,x){if(m.incoming.length>=60||!g.inventory.exchange([{id:"coin",quantity:1}],[]))return false;return dropPusher(m,x);}
export function registerPusherPrizes(items){
 for(let i=0;i<3;i++){const id=PUSHER_PLUSH[i],name=["Pink","Blue","Golden"][i]+" Axolotl Plush";items[id]={name,category:"Misc",icon:"🧸",iconAsset:"assets/arcade/"+id+".svg",maxStack:1,stackLimit:1,description:"A plush won from the Starlight coin pusher."};}
}
export function claimPusherPrizes(g){
 const all=(g.featureState??={}).arcade??={};let moved=0;
 for(const id of PUSHER_PLUSH){const pending=all.plushPending??={};while((pending[id]??0)>0&&g.inventory.add(id,1)){pending[id]--;moved++;}}
 return moved;
}
export function tickPusherWorld(g,dt){
 const scene=g.scene;if(!scene?.arcade||g.developer?.active||dt<=0)return;
 const station=scene.objects.find(o=>o.game==="pusher");if(!station)return;
 const m=machineFor(g),round=g.pusherRound,visitors=scene.objects.filter(o=>o.id.startsWith("pusher-visitor")),active=round?.machine===m&&!round.done;
 scene.coinPusher=m;
 // One visitor occasionally approaches and makes several drops on the very same field.
 if(visitors.length&&g.arcadeRun){
  // Pause NPC input while a player is using any arcade station; paid coins already in flight still settle.
  for(const npc of visitors){npc.npcMoving=false;npc.npcActivity=null;}
 }else if(visitors.length){
  if(active){m.npcDrops=0;m.npcWait=Math.max(m.npcWait,6);}else{m.npcWait-=dt;if(m.npcWait<=0&&m.npcDrops===0){m.npcVisitor=((m.npcVisitor??-1)+1)%visitors.length;m.npcDrops=3+Math.floor(Math.random()*4);m.npcDelay=1.6;m.npcWait=rnd(22,42);}}
  for(const [i,npc] of visitors.entries()){
   const playing=!active&&m.npcDrops>0&&i===(m.npcVisitor??0),tx=playing?station.x:npc.homeX??station.x+1.6,ty=playing?station.y+1.6:npc.homeY??station.y+2.6;
   const dx=tx-npc.x,dy=ty-npc.y,len=Math.hypot(dx,dy),step=Math.min(len,dt*1.4);if(len>.001){npc.x+=dx/len*step;npc.y+=dy/len*step;}
   npc.npcMoving=len>.06;npc.facing=playing?"up":"left";npc.npcActivity=playing&&len<.15?"working":null;
   if(playing&&len<.15){m.npcDelay-=dt;if(m.npcDelay<=0){dropPusher(m,rnd(7,93));m.npcDrops--;m.npcDelay=rnd(.8,1.8);}}
  }
 }
 let changed=false;
 // NPC payouts become a shared bonus for the next player win, rather than vanishing.
 advancePusher(m,Math.min(.05,dt),a=>{changed=true;if(!active){if(a.kind==null)m.bonus=Math.min(200,m.bonus+1);else m.bonus=Math.min(200,m.bonus+10);return;}
  const all=(g.featureState??={}).arcade??={};
  if(a.kind==null){const reward=1+m.bonus;m.bonus=0;round.tickets+=reward;round.score+=reward;all.pending=(all.pending||0)+reward;}
  else{const id=PUSHER_PLUSH[a.kind],pending=all.plushPending??={};pending[id]=(pending[id]||0)+1;round.plushWon++;round.score+=25;g.notify("You won a "+g.world.items[id].name+"!");}
 });
 if(changed&&active)round.dirty=true;
}
