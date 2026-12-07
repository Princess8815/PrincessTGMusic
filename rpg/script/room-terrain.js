// Grid authoring palette. Runtime walls remain # and water remains W, so
// collision and legacy saves use the existing terrain contract.
export const ROOM_WALLS=Object.freeze({
 "#":{name:"Natural rock",color:0x766d63,shape:"rock"},
 "g":{name:"Granite",color:0x858388,shape:"rock"},
 "s":{name:"Sandstone",color:0xb7986e,shape:"strata"},
 "l":{name:"Limestone",color:0xbcb5a0,shape:"rock"},
 "b":{name:"Basalt",color:0x4e5059,shape:"column"},
 "m":{name:"Mossy rock",color:0x6b7957,shape:"rock"},
 "i":{name:"Ice cavern",color:0x8cb7d0,shape:"crystal"},
 "c":{name:"Crystal cavern",color:0x786c99,shape:"crystal"},
 "o":{name:"Obsidian",color:0x383543,shape:"column"},
 "k":{name:"Stone bricks",color:0x8f8d84,shape:"brick"},
 "r":{name:"Red bricks",color:0xa2634e,shape:"brick"},
 "w":{name:"Timber",color:0x936b49,shape:"wood"},
 "a":{name:"Marble",color:0xd0ccc2,shape:"brick"},
 "d":{name:"Packed earth",color:0x80664e,shape:"strata"},
 "t":{name:"Slate",color:0x5c6871,shape:"strata"},
 "u":{name:"Coral stone",color:0xb8837a,shape:"rock"}
});
export const ROOM_WATER=Object.freeze({
 "1":{name:"Level water",height:-.06,depth:.46,color:0x63b9cf},
 "2":{name:"Mid cavern water",height:-1.15,depth:1.25,color:0x3b91b0},
 "3":{name:"Deep cavern water",height:-2.45,depth:2.1,color:0x285a87}
});
export const roomWall=t=>Object.hasOwn(ROOM_WALLS,t);
export const roomWet=t=>Object.hasOwn(ROOM_WATER,t);
export const roomDry=t=>[".","p","v","^","+"].includes(t);
export const roomCodeValid=t=>roomWall(t)||roomWet(t)||roomDry(t);
export const runtimeRoomTile=t=>roomWall(t)?"#":roomWet(t)?"W":".";
const dirs=[[1,0],[-1,0],[0,1],[0,-1]],key=(x,z)=>x+","+z,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),smooth=n=>{n=clamp(n);return n*n*(3-2*n);};
export function roomCode(w,x,z){return w.roomTerrain?.get(key(x,z));}
// Every same-height water component must touch a walkable bank. The
// generated ladders never end on another water tile or a wall.
export function waterEscapes(get,width,height){
 const seen=new Set(),ladders=[];let missing=0;
 for(let z=0;z<height;z++)for(let x=0;x<width;x++){
  const code=get(x,z),id=key(x,z);if(!roomWet(code)||seen.has(id))continue;
  const q=[[x,z]],banks=[];seen.add(id);
  for(let j=0;j<q.length;j++){const [a,b]=q[j];for(const [dx,dz] of dirs){const c=a+dx,d=b+dz,k=key(c,d),t=get(c,d);if(t===code&&!seen.has(k)){seen.add(k);q.push([c,d]);}else if(roomDry(t))banks.push({x:a,z:b,dx,dz});}}
  if(!banks.length){missing++;continue;}
  // Spread escape ladders along large pools, one per ~8 tiles of shoreline.
  const picks=[];for(const p of banks)if(!picks.some(a=>Math.hypot(a.x-p.x,a.z-p.z)<5))picks.push(p);
  for(const p of picks){const {x,z,dx,dz}=p,wet=ROOM_WATER[code];ladders.push({id:"pool:"+key(x,z)+":"+dx+":"+dz,x:x+.5+dx*.18,z:z+.5+dz*.18,topX:x+.5+dx*.49,topZ:z+.5+dz*.49,bottomX:x+.5-dx*.12,bottomZ:z+.5-dz*.12,landingX:x+.5+dx,landingZ:z+.5+dz,water:true,level:wet.height,range:.85,bidirectional:true});}
 }
 return {ladders,missing};
}
export function roomWaterHeight(w,x,z){
 const t=roomCode(w,Math.floor(x),Math.floor(z));return roomWet(t)?(w.roomWaterBase??0)+ROOM_WATER[t].height:null;
}
export function roomBed(w,x,z,base){
 if(!w.roomTerrain)return base;
 const i=Math.floor(x-.5),j=Math.floor(z-.5),u=x-.5-i,v=z-.5-j;
 let cut=0;for(const [a,b,q] of [[i,j,(1-u)*(1-v)],[i+1,j,u*(1-v)],[i,j+1,(1-u)*v],[i+1,j+1,u*v]]){const t=roomCode(w,a,b);if(roomWet(t))cut+=q*(ROOM_WATER[t].height-ROOM_WATER[t].depth);}
 const t=roomCode(w,Math.floor(x),Math.floor(z));
 // Keep dry walking tiles flat; the smooth excavation stays in the pool.
 if(t==="v"){const a=x-Math.floor(x),b=z-Math.floor(z),rim=smooth(Math.min(a,1-a,b,1-b)/.15);return base-.46*rim*smooth(b/.9);}
 if(!roomWet(t))return base;
 const wet=ROOM_WATER[t],localX=x-Math.floor(x),localZ=z-Math.floor(z);let shore=1;
 for(const [dx,dz] of dirs){if(roomWet(roomCode(w,Math.floor(x)+dx,Math.floor(z)+dz)))continue;const d=dx===1?1-localX:dx===-1?localX:dz===1?1-localZ:localZ;shore=Math.min(shore,smooth(d/.36));}
 return base+Math.min(wet.height-.06,cut)*shore;
}
export function installRoomTerrain(w){
 if(!w.roomTerrain?.size)return;
 const blocked=new Set((w.objects??[]).filter(o=>!o.collected&&!o.monsterLoot).map(o=>key(o.x,o.y)));const get=(x,z)=>blocked.has(key(x,z))?"#":roomCode(w,x,z)??(w.tiles[z]?.[x]===":"?".":undefined);
 w.poolLadders=waterEscapes(get,w.width,w.height).ladders;
 w.roomWaterBase=(w.elevation??0)*.16;
}
// Water surfaces per elevation. Shared edges between different heights get
// a single vertical cascade, not a sloped sheet connecting their centers.
export function roomWaterGeometry(w,x0,z0,x1,z1){
 const make=()=>({positions:[],colors:[],uv:[],flow:[],indices:[]}),water=make(),falls=make();
 const quad=(m,points,fall=false,dx=0,dz=1)=>{const i=m.positions.length/3;for(const [x,y,z] of points){m.positions.push(x,y,z);m.colors.push(...(fall?[.30,.68,.73]:[.10,.42,.49]));m.uv.push(x,z);m.flow.push(dx,dz,fall?1.8:.12,fall?1:.45);}m.indices.push(i,i+1,i+2,i,i+2,i+3);};
 const get=(x,z)=>roomCode(w,x,z),level=t=>(w.roomWaterBase??0)+ROOM_WATER[t].height;
 const inset=(x,z,dx,dz)=>roomWet(get(x+dx,z+dz))?0:.12;
 for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const t=get(x,z);if(!roomWet(t))continue;const y=level(t),a=x+inset(x,z,-1,0),b=x+1-inset(x,z,1,0),c=z+inset(x,z,0,-1),d=z+1-inset(x,z,0,1);
  // Beveled corners give the continuous pool a softer silhouette.
  const cut=.07,points=[[a+cut,y,c],[a,y,c+cut],[a,y,d-cut],[a+cut,y,d],[b-cut,y,d],[b,y,d-cut],[b,y,c+cut],[b-cut,y,c]];
  // Don't notch shared corners inside the same pool.
  if(roomWet(get(x-1,z))||roomWet(get(x,z-1)))points[0][0]=a,points[1][2]=c;
  if(roomWet(get(x-1,z))||roomWet(get(x,z+1)))points[2][2]=d,points[3][0]=a;
  if(roomWet(get(x+1,z))||roomWet(get(x,z+1)))points[4][0]=b,points[5][2]=d;
  if(roomWet(get(x+1,z))||roomWet(get(x,z-1)))points[6][2]=c,points[7][0]=b;
  const i=water.positions.length/3;for(const [px,py,pz] of points){water.positions.push(px,py,pz);water.colors.push(.10,.42,.49);water.uv.push(px,pz);water.flow.push(0,1,.12,.45);}for(let k=1;k<points.length-1;k++)water.indices.push(i,i+k,i+k+1);
  for(const [dx,dz] of dirs){const other=get(x+dx,z+dz);if(!roomWet(other)||level(other)>=y)continue;const low=level(other),edgeX=x+(dx>0?1:0),edgeZ=z+(dz>0?1:0);
   const p=dx?[[edgeX,y,z],[edgeX,y,z+1],[edgeX,low,z+1],[edgeX,low,z]]:[[x,y,edgeZ],[x+1,y,edgeZ],[x+1,low,edgeZ],[x,low,edgeZ]];
   quad(falls,p,true,dx,dz); // double sided for cascades
   const last=falls.indices.slice(-6);falls.indices.push(...last.reverse());
  }
 }
 return {water,falls};
}
const hash=(x,z,i)=>{const n=Math.sin(x*31.17+z*17.91+i*8.31)*43758.5453;return n-Math.floor(n);};
const tint=(c,f)=>((Math.min(255,Math.round((c>>16&255)*f))<<16)|(Math.min(255,Math.round((c>>8&255)*f))<<8)|Math.min(255,Math.round((c&255)*f)));
export function drawRoomWall(add,t,x,z,y){
 const p=ROOM_WALLS[t];if(!p)return false;const cx=x+.5,cz=z+.5;
 // Solid core never protrudes into walkable cells; visible faces vary by material.
 add("box",tint(p.color,.82),cx,y+1.48,cz,p.shape==="brick"||p.shape==="wood"?.97:.78,2.96,p.shape==="brick"||p.shape==="wood"?.97:.78);
 if(p.shape==="brick"||p.shape==="wood"){const rows=p.shape==="wood"?1:6,cols=p.shape==="wood"?5:2;for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){const a=(k+.5)/cols-.5,h=2.94/rows;add("box",tint(p.color,.86+hash(x,z,r*cols+k)*.24),cx+a,y+(r+.5)*h,cz,.96/cols,h-.025,.998);add("box",tint(p.color,.85+hash(x,z,r*cols+k+9)*.22),cx,y+(r+.5)*h,cz+a,.998,h-.025,.96/cols);}}
 else if(p.shape==="column"){for(let k=0;k<4;k++)add("cylinder",tint(p.color,.88+hash(x,z,k)*.24),cx+(k%2-.5)*.43,y+1.46,cz+(Math.floor(k/2)-.5)*.43,.53,2.9,.53);}
 else if(p.shape==="strata"){for(let k=0;k<7;k++)add("rock",tint(p.color,.85+hash(x,z,k)*.26),cx,y+.25+k*.42,cz,.995,.48,.995,hash(x,z,k+8)*.18);}
 else{for(let k=0;k<6;k++){const a=hash(x,z,k),b=hash(x,z,k+7);add("rock",tint(p.color,.83+a*.30),cx+(a-.5)*.12,y+.28+k*.47,cz+(b-.5)*.12,.91,.65,.91,b*.25);if(p.shape==="crystal"&&k%2===0)add("cone",tint(p.color,1.28),cx+(a-.5)*.56,y+.35+k*.47,cz+(b-.5)*.56,.20,.42,.22,b*2);}}
 return true;
}
export function drawPoolLadder(add,l,ground){
 const dx=l.topX-l.x,dz=l.topZ-l.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len,low=ground(l.bottomX,l.bottomZ),top=ground(l.landingX,l.landingZ),x=l.topX,z=l.topZ,yaw=Math.atan2(dx,dz);
 for(const side of [-1,1])add("box",0x795238,x+nx*side*.26,(low+top)/2+.12,z+nz*side*.26,.085,top-low+.24,.085);
 for(let y=low+.12;y<=top+.12;y+=.23)add("box",0xb78b57,x,y,z,.61,.065,.11,yaw);
}
export function drawRoomStairs(add,p,ground){
 const x=p.x+.5,z=p.y+.5,down=p.roomStair==="down",base=ground(x,z-.49);
 for(let i=0;i<5;i++){const a=z-.4+i*.2,y=ground(x,a),top=down?Math.max(y+.025,base-.085*i):base+.08*i;add("box",0x8d8373,x,(y+top)/2,a,.80,Math.max(.04,top-y),.2);}
 for(const s of [-1,1])add("box",0x564e42,x+s*.44,base+.26,z,.08,.52,.94);
}

export function drawRoomDoor(add,p,ground){const x=p.x+.5,z=p.y+.5,y=ground(x,z);for(const side of [-1,1])add("box",0x77573d,x+side*.40,y+.91,z,.12,1.82,.16);add("box",0x77573d,x,y+1.79,z,.94,.14,.16);add("box",0xb19063,x,y+.035,z,.79,.07,.22);}
