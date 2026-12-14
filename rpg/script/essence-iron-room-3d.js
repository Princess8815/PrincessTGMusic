import {SLIDE_SIZE,SLIDE_WALLS,SLIDE_GOAL,SLIDE_COLORS,SLIDE_ORIGIN,slideCells,slideCell,trialGuardianAlive} from "./essence-trial-puzzles.js";

function rune(view,g,k,color,x,y,z,s){
 const bar=(dx,dz,w,d,a=0)=>view.piece(g,"box",color,x+dx*s,y,z+dz*s,w*s,.017,d*s,a,0,"emissive");
 if(k===0)bar(0,0,.29,.29,Math.PI/4);
 if(k===1){bar(0,0,.43,.092);bar(0,0,.092,.43);}
 if(k===2){bar(0,.132,.36,.071);bar(-.087,-.019,.074,.333,-Math.PI/5);bar(.087,-.019,.074,.333,Math.PI/5);}
}

export function updateIronRoom(view,w,time){
 const field=view.entity("trial-stone-field","entrance"),[x,z]=SLIDE_ORIGIN;
 field.position.set(x,view.height(w,x+.5,z+.5),z);
 const live=!trialGuardianAlive(w),color=0xa29a94;
 if(!field.userData.walls){
  const part=(shape,c,a,y,b,s,h,d)=>view.piece(field,shape,c,a,y,b,s,h,d);
  for(let j=0;j<SLIDE_SIZE;j++)for(let i=0;i<SLIDE_SIZE;i++){
   const shade=(i*11+j*7)%4;
   part("box",[0x667480,0x606d78,0x687480,0x5c6977][shade],i+.5,.009,j+.5,.986,.027,.986);
  }
  const edge=SLIDE_SIZE/2;for(const a of [.022,SLIDE_SIZE-.022]){
   part("box",color,a,.024,edge,.038,.022,SLIDE_SIZE);
   part("box",color,edge,.024,a,SLIDE_SIZE,.022,.038);
  }
  const walls=field.userData.walls=[];
  for(const pos of SLIDE_WALLS){
   const [a,b]=slideCell(pos),wx=a-x,wz=b-z,g=new view.T.Group();
   field.add(g);walls.push(g);g.position.set(wx,0,wz);
   view.piece(g,"box",0x554f5f,0,.105,0,.83,.21,.83);
   view.piece(g,"box",0x857682,0,.33,0,.75,.45,.75);
   view.piece(g,"box",0xaca3a6,0,.56,0,.83,.11,.83);
  }
  for(const [k,pos] of SLIDE_GOAL.entries()){
   const [a,b]=slideCell(pos),sx=a-x,sz=b-z;
   part("box",0x292b40,sx,.030,sz,.87,.035,.87);
   for(const t of [-.39,.39]){
    part("box",SLIDE_COLORS[k],sx+t,.05,sz,.04,.025,.82);
    part("box",SLIDE_COLORS[k],sx,.05,sz+t,.82,.025,.04);
   }
   rune(view,field,k,SLIDE_COLORS[k],sx,.058,sz,1.20);
  }
 }
 for(const wall of field.userData.walls)wall.visible=live;
 for(const [k,pos] of slideCells(w).entries()){
  const stone=view.entity("trial-slide-stone:"+k,"entrance"),[a,b]=slideCell(pos);
  if(!stone.children.length){
   view.piece(stone,"box",0x383449,0,.115,0,.68,.22,.68);
   view.piece(stone,"box",[0x997257,0x507d8b,0x776494][k],0,.36,0,.60,.31,.60);
   view.piece(stone,"box",0x9b929f,0,.532,0,.66,.06,.66);
   rune(view,stone,k,SLIDE_COLORS[k],0,.57,0,1.05);
   view.piece(stone,"box",SLIDE_COLORS[k],0,.355,.306,.32,.06,.022,0,0,"emissive");
   view.piece(stone,"box",SLIDE_COLORS[k],.306,.355,0,.022,.06,.32,0,0,"emissive");
   view.piece(stone,"box",SLIDE_COLORS[k],0,.355,-.306,.32,.06,.022,0,0,"emissive");
   view.piece(stone,"box",SLIDE_COLORS[k],-.306,.355,0,.022,.06,.32,0,0,"emissive");
  }
  const state=stone.userData;
  if(state.cell===undefined||!live){state.cell=pos;state.fromX=a;state.fromZ=b;state.beat=time-.5;}
  if(state.cell!==pos){state.cell=pos;state.fromX=stone.position.x;state.fromZ=stone.position.z;state.beat=time;}
  const t=Math.min(1,Math.max(0,(time-state.beat)/.26)),q=1-(1-t)**3;
  stone.position.set(state.fromX+(a-state.fromX)*q,field.position.y+.008,state.fromZ+(b-state.fromZ)*q);
  stone.visible=live;
 }
}
