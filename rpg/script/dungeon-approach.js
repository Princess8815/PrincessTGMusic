// Authored approach uses the actual portal, never a second independent location.
export function slimeApproachOffset(portal,x,z){if(!portal)return 0;const dx=(x-portal.x)/4.4,dz=(z-portal.y-.7)/5.2,d=Math.min(1,Math.hypot(dx,dz)),s=d*d*(3-2*d);return d===1?0:-5*(1-s);}
export const isSlimeBurrow=portal=>portal?.target==="slime-dungeon";
export function slimeBurrowDiscovered(player){return player?.slimeBurrowDiscovered===true;}
export function slimeBurrowPrompt(player){return slimeBurrowDiscovered(player)?"Enter Slime Burrow":"Dig";}
export function restoreBurrowDiscovery(position,quest){return position?.slimeBurrowDiscovered===true||(quest?.highestClear??0)>0||(quest?.stage??0)>=4;}
export function slimeHoleDistance(portal,x,z){return portal?Math.hypot(x-portal.x-.5,z-portal.y-.5):Infinity;}
export function slimeHoleOffset(portal,x,z){const r=slimeHoleDistance(portal,x,z);if(r>=.58)return 0;const t=1-r/.58;return -.16*t*t*(3-2*t);}
export function slimeHoleColor(portal,x,z){const r=slimeHoleDistance(portal,x,z);if(r<.24)return {color:0x211a14,weight:1};if(r<.43)return {color:0x523a27,weight:1};if(r<.68)return {color:0x936b45,weight:Math.min(1,(.68-r)/.18)};return null;}
export function entranceKind(portal){if(portal?.batCaveMouth)return "bat-cave";if(portal?.deepStairs)return "stairs";if(portal?.devRoomEntry)return portal.roomDungeon?"trapdoor":null;if(portal?.devRoomExit)return "trapdoor";if(portal?.devPitLadder||portal?.devPitDoor)return null;if(portal?.devShaft||portal?.devShaftExit)return "shaft";const t=String(portal?.target??""),l=String(portal?.label??"");if(t==="rat-cellar")return "trapdoor";if(t==="slime-dungeon")return "slime";if(t==="hedge-maze")return "mole";if(t==="knight-arena")return "academy";if(/abyssal|dungeon|cellar|burrow|mine|stairs/i.test(t+" "+l))return /stairs|leave|exit|up|down/i.test(l)?"stairs":"cave";return null;}
export function caveModel(add,x,y,z,kind){
 const stone=kind==="slime"?0x6f7760:kind==="mole"?0x7b8175:0x82827b,shade=0x53594e,at=(t,c,dx,dy,dz,w,h,d,ry=0,rz=0,rx=0)=>add(t,c,x+dx,y+dy,z+dz,w,h,d,ry,rz,rx);
 if(kind==="bat-cave"){
  // Uneven rock arch, with the dark tunnel set behind its visible lip.
  at("rock",0x77776d,0,1.29,-.94,2.75,2.46,2.1,.18);
  for(const side of [-1,1]){
   at("rock",0x686a62,side*.61,.51,-.31,.64,1.25,1.27,side*.32);
   at("rock",0x8b8980,side*.59,1.27,-.40,.57,.89,1.20,side*.29);
   at("rock",0x73766b,side*1.06,.23,-.63,.61,.54,1.20,side*.35);
   at("rock",0x978b74,side*.68,.075,.29,.29,.20,.35,side*.56);
   at("cylinder",0x6b4f36,side*.88,.43,.08,.065,.84,.065);
   at("glow-ball",0xe6a353,side*.88,.87,.08,.12,.18,.12);
  }
  at("rock",0x858479,0,1.61,-.52,1.48,.72,1.46,-.1);
  at("box",0x17171e,0,.73,-.45,.83,1.45,.06);
  at("rock",0x645a4d,0,.035,-.05,.98,.09,.70,.52);
  return;
 }
 if(kind==="trapdoor"){
  // Closed, walkable wooden hatch with iron hinges and a low ring pull.
  at("box",0x533922,0,.035,0,.98,.07,.98);
  for(let i=0;i<6;i++)at("box",i%2?0xa36d40:0xb57e4d,(i-2.5)*.14,.077,0,.132,.028,.84);
  for(const s of [-1,1]){at("box",0x43484a,s*.29,.103,0,.065,.025,.83);for(const dz of [-.31,0,.31])at("ball",0x9b9c94,s*.29,.119,dz,.038,.024,.038);}
  for(const dx of [-.28,.28])at("box",0x363d40,dx,.102,-.43,.16,.04,.12);
  at("box",0x4c5050,0,.103,.28,.17,.022,.18);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;at("ball",0x9e9c8d,Math.cos(a)*.088,.137,.28+Math.sin(a)*.088,.044,.045,.044);}
  return;
 }
 if(kind==="slime")return; // The hole is carved and shaded in the terrain itself.
 if(kind==="stairs"){for(let i=0;i<4;i++)at("box",i%2?stone:shade,0,.035+i*.018,-.32+i*.17,.78,.07,.17);for(const s of [-1,1])at("box",stone,s*.46,.18,0,.12,.36,.83);return;}
 for(const s of [-1,1]){at("rock",stone,s*.55,.38,-.35,.69,.80,.86,s*.4);at("rock",shade,s*.52,.86,-.43,.54,.63,.80,s*.7);at("rock",stone,s*.82,.26,-.60,.55,.55,.75,s);}
 at("rock",stone,0,1.20,-.51,1.48,.66,.94,.12);at("rock",shade,0,.65,-.98,1.25,1.22,.42);at("box",0x1b2526,0,.56,-.72,.77,1.10,.05);
 for(const s of [-1,1]){at("rock",0x999785,s*.53,.055,.14,.24,.12,.30);at("cylinder",0x69503a,s*.83,.26,.12,.06,.52,.06);at("ball",kind==="slime"?0xa7d878:0xe9b85a,s*.83,.55,.12,.16,.22,.16);}

}
