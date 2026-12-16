// Body footprints and vertical bounds in tile units. Gills and tails are decorative.
export const MELEE_REACH_TILES=1;
export function playerBody(player){return player?.mount?{radius:.37,height:1.7}:{radius:.28,height:1.23};}
export function monsterBody(enemy){
 const appearance=enemy?.dummy?"dummy":enemy?.def?.appearance??"";
 const [radius,height]=({slime:[.41,.63],rat:[.34,.64],mole:[.34,.64],chicken:[.22,.66],cow:[.40,1.19],horse:[.43,1.29],knight:[.34,1.34],dummy:[.27,1.15]})[appearance]??[.40,.72];
 const scale=enemy?.boss?1.7:1;
 return {radius:radius*scale,height:height*scale};
}
export function bodyGap(a,bodyA,b,bodyB,tileSize){
 return Math.hypot(a.x-b.x,a.y-b.y)/tileSize-bodyA.radius-bodyB.radius;
}
// Horizontal reach from the front of the body at level aim. The standard
// longsword extends one whole tile; shorter or longer models use their own size.
export const BLADE_LENGTH=Object.freeze({sword:.88,dagger:.50,short_sword:.72,long_sword:1,two_handed_sword:1.2,scimitar:.83,maul:.64});
export const SWING_MS=380,CONTACT_START=.18,CONTACT_END=.83;
export const bladeLength=weapon=>BLADE_LENGTH[weapon?.weaponClass??weapon?.toolType]??BLADE_LENGTH.sword;
export function bladePose(player,base,tileSize,aim,length,q){
 const phase=Math.max(0,Math.min(1,(q-CONTACT_START)/(CONTACT_END-CONTACT_START)));
 const heading=aim.angle+(.70-phase*1.4);
 const dx=Math.cos(heading),dy=Math.sin(heading);
 const reach=Math.cos(aim.pitch??0)*length;
 const drop=(Math.sin(aim.pitch??0)-.34*Math.cos(aim.pitch??0))*length;
 const body=playerBody(player),x=player.x/tileSize+dx*body.radius,y=player.y/tileSize+dy*body.radius,z=base+(player.mount?.96:.72);
 return {x,y,z,tipX:x+dx*reach,tipY:y+dy*reach,tipZ:z+drop};
}
// Test every part of the blade, not just its tip. The narrow capsule is
// clipped to the monster's vertical bounds before testing the footprint.
export function bladeContact(blade,enemy,body,bottom,tileSize,thickness=.04){
 const dx=blade.tipX-blade.x,dy=blade.tipY-blade.y,dz=blade.tipZ-blade.z;
 let near=0,far=1;
 if(Math.abs(dz)<1e-8){if(blade.z<bottom-thickness||blade.z>bottom+body.height+thickness)return null;}
 else{
  const a=(bottom-thickness-blade.z)/dz,b=(bottom+body.height+thickness-blade.z)/dz;
  near=Math.max(0,Math.min(a,b));far=Math.min(1,Math.max(a,b));if(near>far)return null;
 }
 const ex=enemy.x/tileSize-blade.x,ey=enemy.y/tileSize-blade.y,sq=dx*dx+dy*dy;
 const t=sq?Math.min(far,Math.max(near,(ex*dx+ey*dy)/sq)):near;
 return Math.hypot(ex-dx*t,ey-dy*t)<=body.radius+thickness+1e-8?{x:(blade.x+dx*t)*tileSize,y:(blade.y+dy*t)*tileSize,t}:null;
}
