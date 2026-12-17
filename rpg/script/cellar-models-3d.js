import {CELLAR_COLORS} from "./cellar-maze.js";

const stone=[0x706657,0x7b7061,0x827667,0x695f52,0x786c58];
const flagstone=[0x8a7a64,0x837963,0x918271,0x82725f,0x97876f];
const directions=[[0,1],[1,0],[0,-1],[-1,0]];
const box=(add,c,x,y,z,w,h,d,angle=0,roll=0)=>add("box",c,x,y,z,w,h,d,angle,roll,0);
export function cellarAnchors(scene){return new Map(scene.objects.filter(o=>o.type==="rat-door").map(o=>[o.x+","+o.y,o]));}

export function drawCellarTile(add,scene,x,z,y,hash,first,door){
 const xx=x+.5,zz=z+.5;
 if(scene.tiles[z][x]==="#"&&!door){
  const faces=directions.filter(([a,b])=>scene.tiles[z+b]?.[x+a]===".");
  if(!faces.length)return;
  box(add,0x50473d,xx,y+1.12,zz,1.002,2.24,1.002);
  for(const [a,b] of faces){
   const angle=Math.atan2(a,b),along=(s)=>[xx+a*.5+b*s,zz+b*.5-a*s];
   for(let course=0;course<5;course++){
    const yy=y+.235+course*.442,split=(course+hash)%2?.36:.62;
    for(const [start,len,i] of [[0,split,0],[split,1-split,1]]){
     const [bx,bz]=along(start+len/2-.5);
     box(add,stone[(hash+course*2+i)%stone.length],bx,yy,bz,len-.025,.418,.065,angle);
    }
   }
  }
  return;
 }
 // Each tile has a continuous dark mortar bed, with broken-up paving slabs.
 box(add,0x51483d,xx,y-.052,zz,1.006,.104,1.006);
 for(const [i,b] of [-1,1].entries()){
  const seam=(hash+i)%2?.43:.58;
  for(const [start,len,j] of [[0,seam,0],[seam,1-seam,1]])box(add,flagstone[(hash+i*3+j)%flagstone.length],x+start+len/2,y+.007,zz+b*.247,len-.018,.025,.474);
 }
 if(first){
  box(add,0x554b3f,xx,y+2.275,zz,1.012,.15,1.012);
  if(z%4===0||door)box(add,0x483629,xx,y+2.15,zz,1.017,.16,.16);
 }
 if(scene.bossArena&&z===scene.bossArena.y1-1&&x>scene.bossArena.x0&&x<scene.bossArena.x1-1){
  box(add,0x826c4c,xx,y+.022,zz,.95,.024,.081);
 }
}

function emblem(add,key,x,y,z,angle){
 const c=CELLAR_COLORS[key].mark;
 if(key==="jade"){add("ball",c,x,y,z,.106,.106,.044,angle);return;}
 if(key==="amber"){
  for(let row=0;row<4;row++)box(add,c,x,y+.04-row*.025,z,.028+row*.032,.026,.031,angle);
  return;
 }
 box(add,c,x,y,z,.098,.098,.032,angle,key==="crimson"?Math.PI/4:0);
}
export function drawCellarDoor(add,o,x,y,z){
 const angle=o.axis==="x"?Math.PI/2:0,c=Math.cos(angle),s=Math.sin(angle);
 const piece=(color,dx,dy,dz,w,h,d,roll=0)=>box(add,color,x+c*dx+s*dz,y+dy,z-s*dx+c*dz,w,h,d,angle,roll);
 for(const side of [-1,1]){
  piece(0x8a7e69,side*.445,1.01,0,.19,2.02,.69);
  piece(0x615644,side*.46,.14,0,.22,.28,.73);
  for(let i=0;i<4;i++)piece(0x554c40,side*.445,.43+i*.39,0,.195,.017,.695);
 }
 piece(0x8c806e,0,2.09,0,1.08,.31,.74);
 piece(0x5b5246,0,1.98,0,1.0,.06,.78);
 if(o.collected)return;
 const paint=CELLAR_COLORS[o.key]?.paint??0x53646a;
 piece(0x322b24,0,.99,0,.75,1.92,.122);
 for(let i=0;i<6;i++)piece(paint,(i-2.5)*.117,.99,0,.106,1.86,.13);
 for(const side of [-1,1]){
  for(const dy of [.36,1.57]){
   piece(0x3d3b38,0,dy,side*.077,.76,.125,.043);
   for(let i=0;i<4;i++)piece(0xb3a38a,(i-1.5)*.203,dy,side*.105,.031,.031,.021);
  }
  if(o.key){
   piece(0x463527,0,1.26,side*.105,.25,.24,.075);
   emblem(add,o.key,x+s*side*.158,y+1.26,z+c*side*.158,angle);
   piece(0xbd9964,.20,.94,side*.11,.12,.15,.068);
   piece(0x2d231b,.20,.94,side*.149,.034,.059,.017);
  }else{
   piece(0x303c3f,0,1.03,side*.134,.47,.48,.159);
   piece(0x6b8c8b,0,1.03,side*.223,.38,.38,.022);
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    piece(0x383f3e,i*.114,1.03+j*.114,side*.239,.088,.085,.02);
    piece(0x9ccfbc,i*.114,1.03+j*.114,side*.256,.052,.019,.027,(i+j)%2===0?0:Math.PI/2);
   }
  }
 }
}
export function drawCellarKey(add,o,x,y,z){
 const {mark}=CELLAR_COLORS[o.key];
 // A small pedestal keeps the key visible on the winding cellar floor.
 box(add,0x655748,x,y+.123,z,.50,.245,.47);
 box(add,0x8a765b,x,y+.262,z,.57,.055,.54);
 box(add,0x3b3430,x,y+.297,z,.46,.025,.42);
 add("glow-ball",mark,x-.135,y+.40,z,.12,.14,.13);
 box(add,0xd8b878,x+.04,y+.395,z,.27,.051,.048,0);
 for(const i of [.13,.19])box(add,0xd8b878,x+i,y+.395,z+.038,.038,.050,.082,0);
 emblem(add,o.key,x,y+.174,z+.248,0);
}
export function cellarSconcePose(scene,o){
 const [dx,dz]=directions.find(([a,b])=>scene.tiles[o.y+b]?.[o.x+a]==="#")??[0,0];
 return {x:o.x+.5+dx*.31,z:o.y+.5+dz*.31,dx,dz,h:1.82};
}
export function drawCellarSconce(add,scene,o,y){
 const {x,z,dx,dz,h}=cellarSconcePose(scene,o),angle=Math.atan2(dx,dz);
 if(dx||dz){box(add,0x49413a,x+dx*.17,y+h+.10,z+dz*.17,.17,.24,.07,angle);box(add,0x4a4035,x+dx*.082,y+h+.16,z+dz*.082,.055,.066,.20,angle);}
 else box(add,0x74634c,x,y+2.05,z,.045,.40,.045);
 add("glow-ball",0xffc265,x,y+h,z,.125,.18,.125);
 for(const a of [-1,1])for(const b of [-1,1])box(add,0x584534,x+a*.079,y+h,z+b*.079,.024,.22,.024);
 box(add,0x66513d,x,y+h+.123,z,.20,.04,.20);
 box(add,0x5b4a3c,x,y+h-.12,z,.20,.043,.20);
}
export function drawCellarClue(add,x,y,z){
 // A yellowed scrap on a paving slab, rather than a waypoint or glowing arrow.
 box(add,0x665640,x,y+.024,z,.32,.014,.24,.2);
 box(add,0xc7ad79,x,y+.036,z,.29,.012,.21,.2);
 for(const dz of [-.05,0,.05])box(add,0x806849,x,y+.044,z+dz,.16,.006,.013,.2);
}
export function drawCellarExit(add,x,y,z){
 box(add,0x625040,x,y+.05,z,.96,.10,.87);
 for(let i=0;i<5;i++)box(add,0x967759,x-.34+i*.17,y+.107,z,.156,.036,.76);
 for(const side of [-1,1])box(add,0x3b3d3c,x+side*.29,y+.134,z,.052,.034,.73);
 box(add,0xf2c16f,x,y+.145,z-.17,.18,.043,.044);
}
