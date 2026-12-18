// Render-only enclosed rooms. Door placement is derived from the existing
// boundary portal tiles; no movement, portal or save data is modified.
import {matchedDoorFinish} from "./door-finish-3d.js";
import {BANK_DOOR} from "./building-style-3d.js?v=matching-bank-door-1";
const palettes={
 library:[0xe5d6b4,0x8f6447,0xd4c2a0,0x765037,0x654733],
 arcade:[0x353d65,0x5a98b5,0x242b48,0xc38a63,0x3b4565],
 lounge:[0x66534e,0xc59e69,0x493c3c,0x9a683e,0x72564b],
 forge:[0x4d4946,0x6d5f51,0x393735,0x594c41,0x4e4a43],
 blacksmith:[0x65594f,0x8e7258,0x52483f,0x725139,0x50423a],
 shop:[0xbfa479,0x785234,0xc7ad84,0x885a37,0x775234],
 bank:[0xb7b9a8,0x47665c,0xd7d5c4,0x526b61,0x48645b],
 ikea:[0xd6d8cf,0x38659b,0xe2e2d8,0x416a98,0x416a98],
 sawmill:[0x9a7851,0x674a31,0xa27e53,0x6d4b30,0x684930],
 farmhouse:[0xe4c9ab,0x936d4d,0xd7b58a,0x805a38,0x805a38],
 barn:[0x9b6751,0x734d3b,0xb88c63,0x81533d,0x734d3b],
 coop:[0xc3a46e,0x896b43,0xc6a271,0x805735,0x896b43],
 stable:[0xa88b67,0x675747,0xb89b74,0x70543a,0x675747],
 exchange:[0xc7b593,0x86653c,0xd4c6a6,0x85633e,0x86653c],
 academy:[0x818c97,0x526274,0xa5acaf,0x576777,0x526274],
 townhall:[0xe6d3b1,0x80512f,0xc9a67d,0x79513a,0x61402c],
 home:[0xc8b89c,0x9a7453,0xd4bda0,0x9a6742,0x805c40],
 generic:[0x766e64,0x8b7764,0xb4a28b,0x805c40,0x71553e]
};
export const CEILING_HEIGHT=2.75;
export function enclosedBuilding(w){
 if(w?.arcadeBar)return true;
 if(!w?.tiles?.length||w.id==="outside"||w.id==="expedition"||w.themePark||w.dungeon||w.mine||w.hedgeMaze||w.balconyView||w.estateRoom==="balcony")return false;
 if(w.devRoom||w.id==="house"||w.id?.startsWith("estate-"))return true;
 return (w.portals??[]).some(p=>p.target==="outside"&&boundaryDoor(w,p))||w.tiles.some(row=>row.includes("#"))&&w.tiles.some(row=>row.includes("D"));
}
export function boundaryDoor(w,p){
 const x=Math.floor(p.x),z=Math.floor(p.y),width=w.width??w.tiles[0].length,height=w.height??w.tiles.length;
 if(w.tiles[z]?.[x]!=="D")return null;
 const side=z===0?0:x===width-1?1:z===height-1?2:x===0?3:-1;
 return side<0?null:{x:x+.5,z:z+.5,side};
}
export function roomPalette(w,kind){return palettes[kind]??palettes[w.id==="townhall"?"townhall":w.id==="house"||w.id?.startsWith("estate-")?"home":"generic"];}
export function interiorBase(w,ground){if(w.arcade)return 0;return w.roomTerrain?(w.elevation??0)*.16:ground((w.width??w.tiles[0].length)/2,(w.height??w.tiles.length)/2);}
export function interiorWall(add,w,kind,x,z,y,mode){
 const [wall,trim]=roomPalette(w,kind),h=mode==="top"?1.4:CEILING_HEIGHT;
 // Stack mutually exclusive vertical bands instead of putting overlapping
 // trim boxes on top of every neighboring wall. No coincident top faces.
 const box=(c,low,high)=>add("box",c,x+.5,y+(low+high)/2,z+.5,1,high-low,1);
 if(kind==="library"){
  box(0x71513a,-.04,.105);
  box((x+z)%4===1?0xa47853:0x9b6f4d,.105,.79);
  box(trim,.79,.87);
  box(wall,.87,h-.115);
  box(trim,h-.115,h);
 }else{box(trim,-.04,.15);box(wall,.15,h-.14);box(trim,h-.14,h);}
}
export function interiorShell(add,w,kind,mode,ground=()=>0,openPortal=p=>!!p.estatePortal,hingedDoor=null,doorFinish=p=>matchedDoorFinish(w,p)){
 if(!enclosedBuilding(w))return false;
 const [wall,,ceiling,,beam]=roomPalette(w,kind);
 const width=w.width??w.tiles[0].length,height=w.height??w.tiles.length,base=interiorBase(w,ground);
 const box=(c,x,y,z,s,h,d,ry=0)=>add("box",c,x,base+y,z,s,h,d,ry);
 const roof=(c,x,y,z,s,h,d)=>add("ceiling-box",c,x,base+y,z,s,h,d);
 // A solid floor underside and closed ceiling in BOTH ordinary camera modes.
 // Only the explicit quest/editor overhead mode retains a cutaway.
 if(!w.roomTerrain)box(kind==="forge"||kind==="blacksmith"?0x766b59:0xa98a62,width/2,-.105,height/2,width,.20,height);
 if(mode!=="top"){
  roof(ceiling,width/2,CEILING_HEIGHT+.09,height/2,width,.18,height);
  for(let z=1.5;z<height;z+=2)roof(beam,width/2,CEILING_HEIGHT-.065,z,width,.13,.17);
  // Connect every furnace's existing flue to the ceiling. Keep the
  // extension in the enclosed view only, so overhead cutaways stay clear.
  for(const f of w.furniture??[]){
   if(f.type!=="furnace")continue;
   const fw=f.width??1,fd=f.height??1,a=-(((f.rotation??0)%4+4)%4)*Math.PI/2;
   const x=f.x+fw/2,z=f.y+fd/2,v=-.12*fd,fx=x+v*Math.sin(a),fz=z+v*Math.cos(a);
   const bottom=ground(x,z)+2.025,top=base+CEILING_HEIGHT+.18;
   if(top<=bottom)continue;
   add("cylinder",0x383b3e,fx,(bottom+top)/2,fz,.27*fw,top-bottom,.27*fd,a);
   add("cylinder",0x55565a,fx,base+CEILING_HEIGHT-.035,fz,.39*fw,.07,.39*fd,a);
   add("cylinder",0x55565a,fx,base+CEILING_HEIGHT+.19,fz,.33*fw,.055,.33*fd,a);
  }
 }
 for(const p of w.portals??[]){
  const q=boundaryDoor(w,p);if(!q)continue;
  const angle=-q.side*Math.PI/2,cs=Math.cos(angle),sn=Math.sin(angle);
  // Local +Z points into the room, so -Z is the outside edge of the
  // doorway tile. Leave its walkable interior and interaction point clear.
  const doorOffset=w.arcade?ground(q.x,q.z)-base:0;
  const at=(c,x,y,z,s,h,d)=>box(c,q.x+x*cs+z*sn,y+doorOffset,q.z-x*sn+z*cs,s,h,d,angle);
  const open=openPortal(p),bankDoor=w.id==="bank"&&p.target==="outside"?BANK_DOOR:null,finish=doorFinish(p);
  const half=(finish.width??.70)/2,frameColor=finish.frame,leafHeight=finish.height??1.49;
  const jamb=bankDoor?.43:half+.046,post=bankDoor?.14:.09;
  for(const s of [-1,1])at(frameColor,s*jamb,.84,-.36,post,1.68,.25);
  at(frameColor,0,1.70,-.36,Math.min(1,2*jamb+post),.16,.25);
  at(frameColor,0,.025,-.35,Math.min(.98,2*jamb+post),.05,.27);
  if(hingedDoor){hingedDoor(p,{x:q.x+(bankDoor?half:-half)*cs-.35*sn,y:base+doorOffset+(bankDoor?.sill??.085),z:q.z-(bankDoor?half:-half)*sn-.35*cs,yaw:angle+(bankDoor?Math.PI:0),h:leafHeight,width:2*half,color:finish.color,frame:frameColor,metal:finish.metal});}
  else if(!open){
   at(0x40362d,0,.83,-.43,.75,1.56,.12);
   at(finish.color,0,.83,-.35,2*half,leafHeight,.08);
   for(let i=1;i<5;i++)at(frameColor,(i-2.5)*half*.4,.83,-.302,.015,1.42,.016);
   for(const y of [.29,1.37])at(frameColor,0,y,-.29,2*half-.015,.085,.035);
   for(const y of [.38,1.22])at(0x43464a,-.29,y,-.26,.17,.07,.035);
   at(0xb49a62,.23,.84,-.25,.075,.13,.045);
   add("ball",0xe2c27b,q.x+.23*cs-.20*sn,base+doorOffset+.84,q.z-.23*sn-.20*cs,.085,.085,.085);
  }
  if(mode!=="top"){
   // Close the gap above every doorway to meet the ceiling. For an estate
   // portal the opening below stays unobstructed for automatic transfers.
   at(wall,0,(1.78+CEILING_HEIGHT-doorOffset)/2,0,1,CEILING_HEIGHT-1.78-doorOffset,1);
  }
 }
 return true;
}

// Transform the linked room so its reciprocal doorway shares the source
// doorway's outside edge. Rendering only: no changes to travel coordinates.
export function linkedRoomTransform(w,portal,destination){
 const from=boundaryDoor(w,portal);if(!from||!destination||!enclosedBuilding(destination))return null;
 const back=(destination.portals??[]).find(p=>p.target===w.id&&boundaryDoor(destination,p));if(!back)return null;
 const to=boundaryDoor(destination,back),angle=(to.side-from.side+2)*Math.PI/2,cs=Math.round(Math.cos(angle)),sn=Math.round(Math.sin(angle)),out=[[0,-1],[1,0],[0,1],[-1,0]][from.side];
 const x=from.x+out[0]-to.x*cs-to.z*sn,z=from.z+out[1]+to.x*sn-to.z*cs;
 return {x,z,angle,cs,sn,from,to};
}
// A conservative swept volume for cameras and held models. All dimensions
// are in world tiles; sampling is finer than a typical camera near plane.
export function clearViewPoint(point,blocked,r=.12){
 const [x,y,z]=point;
 return [[0,0,0],[-r,0,0],[r,0,0],[0,-r,0],[0,r,0],[0,0,-r],[0,0,r],[-r,0,-r],[-r,0,r],[r,0,-r],[r,0,r]].every(([a,b,c])=>!blocked(x+a,y+b,z+c));
}
export function viewClearFraction(from,to,blocked,r=.12){
 const length=Math.hypot(...to.map((v,i)=>v-from[i])),n=Math.max(1,Math.ceil(length/.045));let last=0;
 for(let i=1;i<=n;i++){const q=i/n,point=from.map((v,j)=>v+(to[j]-v)*q);if(!clearViewPoint(point,blocked,r))break;last=q;}
 return last;
}
export function safeCameraPosition(from,to,blocked,r=.14){const q=viewClearFraction(from,to,blocked,r);return from.map((v,i)=>v+(to[i]-v)*q);}
