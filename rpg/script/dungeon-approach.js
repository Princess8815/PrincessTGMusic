// Authored approach uses the actual portal, never a second independent location.
export function slimeApproachOffset(portal,x,z){if(!portal)return 0;const dx=(x-portal.x)/4.4,dz=(z-portal.y-.7)/5.2,d=Math.min(1,Math.hypot(dx,dz)),s=d*d*(3-2*d);return d===1?0:-5*(1-s);}
export function entranceKind(portal){const t=String(portal?.target??""),l=String(portal?.label??"");if(t==="slime-dungeon")return "slime";if(t==="hedge-maze")return "mole";if(t==="knight-arena")return "academy";if(/abyssal|dungeon|cellar|burrow|mine|stairs/i.test(t+" "+l))return /stairs|leave|exit|up|down/i.test(l)?"stairs":"cave";return null;}
export function caveModel(add,x,y,z,kind){
 const stone=kind==="slime"?0x6f7760:kind==="mole"?0x7b8175:0x82827b,shade=0x53594e,at=(t,c,dx,dy,dz,w,h,d,ry=0,rz=0,rx=0)=>add(t,c,x+dx,y+dy,z+dz,w,h,d,ry,rz,rx);
 if(kind==="stairs"){for(let i=0;i<4;i++)at("box",i%2?stone:shade,0,.035+i*.018,-.32+i*.17,.78,.07,.17);for(const s of [-1,1])at("box",stone,s*.46,.18,0,.12,.36,.83);return;}
 for(const s of [-1,1]){at("rock",stone,s*.55,.38,-.35,.69,.80,.86,s*.4);at("rock",shade,s*.52,.86,-.43,.54,.63,.80,s*.7);at("rock",stone,s*.82,.26,-.60,.55,.55,.75,s);}
 at("rock",stone,0,1.20,-.51,1.48,.66,.94,.12);at("rock",shade,0,.65,-.98,1.25,1.22,.42);at("box",0x1b2526,0,.56,-.72,.77,1.10,.05);
 for(const s of [-1,1]){at("rock",0x999785,s*.53,.055,.14,.24,.12,.30);at("cylinder",0x69503a,s*.83,.26,.12,.06,.52,.06);at("ball",kind==="slime"?0xa7d878:0xe9b85a,s*.83,.55,.12,.16,.22,.16);}
 if(kind==="slime"){for(let i=0;i<5;i++)at("rock",i%2?0x71874f:0x84995d,(i-2)*.26,1.37,-.53,.30,.16,.40,i);}
}
