// Seeded render-only cave dressing; nothing here adds a walkable obstacle.
const hash=(x,z,s=0)=>{let n=Math.imul(x+17,374761393)^Math.imul(z+31,668265263)^Math.imul(s+1,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
const blend=(a,b,t)=>[16,8,0].reduce((v,k)=>v|(Math.round(((a>>k)&255)*(1-t)+((b>>k)&255)*t)<<k),0);
export function deepCaveColor(f,x,z,seed=0,arena=null,gateY=9,theme=null){if(arena&&z>=(arena.y0??1)&&z<(arena.y1??gateY)&&x>=(arena.x0??1)&&x<(arena.x1??Infinity))return blend(arena.base,arena.accent,.08+hash(x,z,seed)*.24);const d=(f-1)/99,n=hash(x,z,5),vein=Math.sin(x*.83+Math.sin(z*.73)*2)*Math.cos(z*.31),base=blend(theme?.base??[0x63564a,0x48564e,0x685448,0x454e63,0x61545b][Math.abs(seed%5)],0x302940,d);return blend(base,blend(theme?.light??0x8c7660,0x51436b,d),Math.max(0,Math.min(1,.14+n*.28+vein*.16)));}
export function drawDeepCaveTile(add,w,x,z,y,t,mode){
 const d=(w.deepMineFloor-1)/99,r=(i)=>hash(x,z,i+(w.deepSeed??0)),xx=x+.5,zz=z+.5,theme=w.deepLayout?.theme,base=blend(theme?.base??0x62584c,0x383047,d*.55),light=blend(theme?.light??0x94806a,0x62527e,d*.55),dark=blend(base,0x201a2c,.57),crystal=blend(theme?.accent??0x7fabc0,0xaf7cf4,d*.42);
 const rock=(c,X,Y,Z,a,b,c2,i)=>add("rock-"+(1+Math.floor(r(i)*7)),c,X,Y,Z,a,b,c2,r(i+13)*6.28);
 // The moving panel is the only visible obstruction across these tiles.
 if((z===w.deepGateY||z===w.deepArena?.exitGateY)&&Math.abs(x-12)<=1)return;
 if(t==="#"){
  // A natural slab with an exposed engraving face at the clue's wall.
  // Keep the inscription free of the randomized overlapping rock meshes.
  if(z===w.deepGateY&&w.objects?.some(o=>o.type==="deep-clue-wall"&&o.x===x)){
   rock(base,xx,y+.84,zz,.98,1.68,.94,31);
   add("box",light,xx,y+1.32,z+.99,.83,.64,.16,0,0);
   add("box",dark,xx,y+.33,z+.97,.92,.50,.20,0,0);
   rock(base,xx,y+2.0,zz,.95,.85,.9,32);return;
  }
  const outside=x===0||z===0||x===w.width-1||z===w.height-1;
  // Irregular clustered stone rather than a smooth cube; cave shell closes the spaces behind it.
  for(let i=0;i<3;i++){const h=outside?1.1+r(i+7)*.7:.8+r(i+7)*1.1;rock(i%2?light:base,xx+(r(i+1)-.5)*.29,y+h*.48+i*.30,zz+(r(i+3)-.5)*.28,.88+r(i+5)*.18,h,.88+r(i+6)*.18,i+15);}
  if(mode==="first"&&r(28)<.32){const h=.65+r(29)*1.1;add("cone",dark,xx,y+4.6-h/2,zz,.42,h,.45,0,Math.PI);}
  if(r(30)<.20){for(let i=0;i<3;i++)add("rock-"+(1+i),crystal,xx+(i-1)*.16,y+.85+i*.24,zz+.44,.17,.40+i*.09,.13,0,(i-1)*.24);}
  return;
 }
 if(t!==":"||w.deepVoid?.has(x+","+z))return;
 // Surface cracks and small scree are flush to the floor and never block walking.
 if(r(1)<.34){const a=r(2)*6.28;add("box",dark,xx,y+.012,zz,.40+r(3)*.48,.018,.025,a);add("box",dark,xx+.14*Math.cos(a),y+.013,zz-.14*Math.sin(a),.26,.018,.020,a+.7);}
 if(r(4)<.22)for(let i=0;i<2;i++)rock(i?base:light,xx+(r(i+5)-.5)*.72,y+.045,zz+(r(i+8)-.5)*.72,.12+r(i+11)*.17,.09,.16,i+24);
 if(mode==="first"&&r(14)<.065){const h=.4+r(15)*.9;add("cone",dark,xx,y+4.55-h/2,zz,.35+r(16)*.30,h,.36,0,Math.PI);}
 // Old timber supports along the side walls, with no intrusion into walkable floor.
 if(z>1&&z<w.height-2&&z%7===3&&(x===1||x===w.width-2)){const edge=x===1?x+.10:x+.90;add("box",0x59432e,edge,y+1.55,zz,.18,3.1,.21);add("box",0x73563c,edge,y+3.03,zz,.29,.22,.34);}
}
export const DEEP_GATE_OPEN_MS=1200;
export function deepGateProgress(w,now){if(w.deepBossSealed){const t=Math.max(0,Math.min(1,(now-w.deepBossSealAt)/480));return 1-t*t;}if(Number.isFinite(w.deepBossUnsealAt)){const t=Math.max(0,Math.min(1,(now-w.deepBossUnsealAt)/DEEP_GATE_OPEN_MS));return t*t*(3-2*t);}if(w.deepGateOpen)return 1;if(!Number.isFinite(w.deepGateOpeningAt))return 0;const t=Math.max(0,Math.min(1,(now-w.deepGateOpeningAt)/DEEP_GATE_OPEN_MS));return t*t*(3-2*t);}
export function drawDeepGate(add,w,ground,panel=null,exit=false){
 const x=12.5,z=(exit?w.deepArena.exitGateY:w.deepGateY)+.99,y=ground(x,z),d=(w.deepMineFloor-1)/99,stone=blend(0x6d6256,0x443858,d),metal=blend(0xb08a59,0x8570c5,d),glow=blend(0xf9c87a,0xca9bff,d);
 for(const s of [-1,1]){
  for(let i=0;i<4;i++)add("rock-"+(1+i),stone,x+s*1.56,y+.35+i*.59,z,.60,.70,.66,i*.4);
  add("box",metal,x+s*1.31,y+1.30,z+.10,.13,2.55,.17);add("rock",glow,x+s*1.55,y+2.60,z+.14,.24,.38,.24);
 }
 for(let i=0;i<9;i++){const a=i*Math.PI/8;add("rock-"+(1+i%7),stone,x+Math.cos(a)*1.54,y+2.30+Math.sin(a)*.90,z,.62,.52,.70,0,a-Math.PI/2);}
 if(exit||!w.deepGateOpen||w.deepPlan?.boss){
  if(panel){panel((emit)=>drawDeepGatePanel(emit,x,y,z,stone,metal,glow));}else drawDeepGatePanel(add,x,y,z,stone,metal,glow);
 }
}
function drawDeepGatePanel(add,x,y,z,stone,metal,glow){
  add("box",0x232027,x,y+1.19,z+.04,2.66,2.40,.17);
  for(let i=0;i<7;i++)add("box",metal,x-1.15+i*.38,y+1.20,z+.15,.085,2.25,.085);
  for(const yy of [.32,2.05])add("box",stone,x,y+yy,z+.18,2.63,.18,.14);
  add("box",metal,x,y+1.23,z+.21,.60,.60,.11,0,Math.PI/4);add("glow-ball",glow,x,y+1.23,z+.30,.21,.21,.09);
}
// The last two tiles slope into a recessed landing. Walking and the camera
// follow the same step heights as the stone stair mesh.
export function deepStairSurface(w,x,z){
 const s=w.deepStair,half=(s?.width??1)/2;if(!s||x<s.x+.5-half||x>=s.x+.5+half||z<s.landingY||z>=s.topY)return null;
 const steps=10,run=s.topY-(s.landingY+1),index=Math.min(steps,Math.max(0,Math.ceil((s.topY-z)/run*steps)));
 return -s.depth*index/steps;
}
export function deepStairCut(w,x,z){const s=w.deepStair;return !!s&&Math.abs(x-s.x)<=((s.width??1)-1)/2&&z>=s.landingY&&z<s.topY;}
export function drawDeepDescent(add,x,y,z,f){
 const dark=0x423d36,stone=0x77716a,depth=2.1,top=z+2.5,bottom=z-.5,width=3;
 add("box",stone,x,y-depth-.08,z,width,.16,.99);
 for(let i=0;i<10;i++){const h=depth*(i+1)/10;add("box",i%2?stone:0x827c72,x,y-(depth+h)/2-.04,top-(i+.5)*.2,width,depth-h+.08,.202);}
 for(const s of [-1,1]){add("box",dark,x+s*1.49,y-depth/2,z+1,.09,depth,3);add("box",stone,x+s*1.48,y+.06,z+1,.12,.12,3);add("box",0x70563e,x+s*1.43,y+.42,top-.22,.085,.84,.085);add("glow-ball",f>=75?0xc397ff:0xffc06a,x+s*1.43,y+.88,top-.22,.17,.22,.17);}
 add("box",dark,x,y-depth/2,bottom+.04,width,depth,.12);
 for(const side of [-1,1]){
  for(let i=0;i<3;i++){const zz=top-.22-i*.92,yy=y-depth*(i+.2)/3;add("box",0x60452e,x+side*1.45,yy+.72,zz,.13,1.44,.13);add("box",0x443123,x+side*1.45,yy+1.43,zz,.27,.16,.27);}
  for(let i=0;i<10;i++){const zz=top-(i+.5)*.2,yy=y-depth*(i+1)/10;add("box",0x40332a,x+side*1.36,yy+.58,zz,.12,.12,.30);add("box",0x51483c,x+side*1.46,yy+.05,zz,.14,.20,.22);}
 }
 for(let i=0;i<3;i++){const zz=top-.28-i*.9,yy=y-depth*i/3;add("box",0x634a35,x,yy+2.55,zz,3.12,.20,.22);add("box",0x322a25,x,yy+2.68,zz,3.16,.13,.45);}
 for(const side of [-1,1])for(let i=0;i<5;i++)add("rock-"+(1+i%7),0x544c45,x+side*1.56,y-depth*.45+i*.32,bottom,.62,.68,.50,i*.2);
}
