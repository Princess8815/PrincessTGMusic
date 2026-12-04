// Gilded Grove's east-facing hillside, with the entrance facing west into
// the basin. The portal is on the dry approach, the tunnel extends east.
export const GROVE_MINE_MOUTH=Object.freeze({x:84,y:1,returnX:83,returnY:1,faceX:85.05,z:1.5,backX:86.05});
export const isGroveMineEntrance=p=>p?.target==="ore-mine-gilded-grove-mine-1";
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
export function groveMineRecess(w,x,z,ground,base){
 if(w.id!=="outside"||x<=83.5||x>=86.8||Math.abs(z-1.5)>=1.2||!w.portals?.some(isGroveMineEntrance))return ground;
 const water=w.waterModel?.sample(x,z);
 if(water?.edge>=0||water?.forcedChannel)return ground;
 const tile=w.streamGroundTile?.(Math.floor(x),Math.floor(z))??w.visualTile?.(Math.floor(x),Math.floor(z));
 if(["W","B","P","H","F"].includes(tile))return ground;
 const floor=base(83.5,1.5)+.04;
 const weight=smooth((x-83.5)/.7)*smooth((86.8-x)/.65)*smooth((1.2-Math.abs(z-1.5))/.55);
 return ground+(Math.min(ground,floor)-ground)*weight;
}
export function drawGroveMineEntrance(add,height){
 const {faceX:x,z,backX:back}=GROVE_MINE_MOUTH,y=height(84.5,z),wood=0x61432d,stone=0x777870,dark=0x191d1a;
 // Dark tunnel is recessed behind the timber portal, not painted on its front.
 add("box",dark,back,y+.68,z,.075,1.36,1.04);
 for(const s of [-1,1]){
  const side=z+s*.59;
  add("box",0x4e5048,(x+back)/2,y+.68,side,back-x+.1,1.36,.16);
  add("box",wood,x,y+.68,side,.20,1.36,.20);
  add("box",0x827f73,x,y+.08,side,.28,.16,.28);
  // Irregular side buttresses tie the tunnel to the natural hillside.
  for(let i=0;i<3;i++){
   const xx=x+.35+i*.35,zz=z+s*(.84+i*.055),g=height(xx,zz);
   add("rock",i%2?0x686b64:stone,xx,Math.max(g+.20,y+.35),zz,.85,.8,.62,s*.35+i*.3);
  }
  add("cylinder",wood,x-.18,y+.32,z+s*.84,.065,.64,.065);
  add("glow-ball",0xffbd56,x-.18,y+.68,z+s*.84,.12,.18,.12);
 }
 // A supported tunnel roof extends into the hill and is capped with rock.
 add("box",wood,x,y+1.42,z,.23,.24,1.39);
 add("box",0x51554d,(x+back)/2,y+1.46,z,back-x+.24,.21,1.32);
 for(let i=0;i<3;i++){
  const xx=x+.22+i*.36;
  add("rock",i%2?0x686b64:stone,xx,Math.max(y+1.56,height(xx,z)+.08),z,.82,.50,1.43,i*.26);
 }
 // Short timber sill sits directly on the cut floor.
 add("box",wood,x-.025,y+.035,z,.22,.07,1.14);
}
