// West-facing entrance set into the eastern hillside of Gilded Grove.
// Only the timber doorway is exposed; the cliff itself forms the rear.
export const GROVE_MINE_MOUTH=Object.freeze({x:85,y:1,returnX:83,returnY:1,faceX:86,z:1.5,backX:86.12});
export const isGroveMineEntrance=p=>p?.target==="ore-mine-gilded-grove-mine-1";
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
export function groveMineRecess(w,x,z,ground,base){
 const m=GROVE_MINE_MOUTH,d=Math.abs(z-m.z);
 if(w.id!=="outside"||x<=83.5||x>=87.5||d>=1.35||!w.portals?.some(isGroveMineEntrance))return ground;
 const water=w.waterModel?.sample(x,z);
 if(water?.edge>=0||water?.forcedChannel)return ground;
 const tile=w.streamGroundTile?.(Math.floor(x),Math.floor(z))??w.visualTile?.(Math.floor(x),Math.floor(z));
 if(["W","B","P","H","F"].includes(tile))return ground;
 const floor=base(83.5,m.z)+.04;
 // Cut only the approach IN FRONT of the entrance. Leave the hill behind
 // it solid, with a continuous soil/rock cover over the portal roof.
 const across=smooth((1.35-d)/.66);
 const cut=smooth((x-83.5)/.75)*smooth((m.faceX+.50-x)/.38)*across;
 const lowered=ground+(Math.min(ground,floor)-ground)*cut;
 const cover=smooth((x-(m.faceX+.12))/.38)*smooth((87.5-x)/.55)*across;
 return lowered+(Math.max(lowered,floor+1.9)-lowered)*cover;
}
export function drawGroveMineEntrance(add,height){
 const {faceX:x,z,backX:back}=GROVE_MINE_MOUTH,y=height(85.5,z),wood=0x61432d,dark=0x191d1a;
 // Shallow shadowed doorway against the actual cliff. There is no
 // freestanding tunnel box, external rear wall, or exposed roof behind it.
 add("box",dark,back,y+.68,z,.035,1.36,1.05);
 for(const s of [-1,1]){
  const side=z+s*.59;
  add("box",0x4e5048,(x+back)/2,y+.68,side,back-x+.09,1.36,.13);
  add("box",wood,x,y+.68,side,.19,1.36,.19);
  add("box",0x827f73,x,y+.08,side,.23,.16,.23);
  // Small embedded stones flank the opening, never across the approach.
  const zz=z+s*.86,g=height(x+.08,zz);
  add("rock",0x777870,x+.08,Math.max(g+.10,y+.16),zz,.32,.43,.35,s*.25);
  const lampX=x-.28,lampZ=z+s*.87,lampY=height(lampX,lampZ);
  add("cylinder",wood,lampX,lampY+.32,lampZ,.065,.64,.065);
  add("glow-ball",0xffbd56,lampX,lampY+.68,lampZ,.12,.18,.12);
 }
 // Header and sill are the only visible horizontal timbers.
 add("box",wood,x,y+1.42,z,.23,.24,1.39);
 add("box",wood,x-.025,y+.035,z,.22,.07,1.14);
}
