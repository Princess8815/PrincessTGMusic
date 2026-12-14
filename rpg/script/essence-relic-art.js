// The clues belong to the ruins: use carved stone and inlaid metal, not message boards.
const stone=0x394551,edge=0x697e8a,shade=0x29353e;
const hues={
 mist:0x96cbdc,stone:0x92a1a6,spark:0xf7b56d,
 copper:0xba7956,silver:0xbdcdd8,gold:0xe8c471,
 amber:0xd7a45b,jade:0x63b698,violet:0xac8bcc
};
const prismKeys=new Set(["amber","jade","violet"]);
export function drawEssenceRelic(add,o,x,y,z){
 const piece=(type,color,dx,dy,dz,w,h,d,ry=0,rz=0,rx=0)=>add(type,color,x+dx,y+dy,z+dz,w,h,d,ry,rz,rx);
 if(o.relicForm==="tablet"){
  piece("box",shade,0,.06,0,.58,.12,.42);
  piece("box",stone,0,.25,0,.46,.31,.31,0,0,-.33);
  piece("box",edge,0,.425,.035,.47,.058,.34,0,0,-.33);
  for(const [dx,dz,angle] of [[-.10,.01,.67],[.10,.01,-.67],[0,.08,0]]){
   piece("box",0xadd6d8,dx,.455-dz*.30,dz,.035,.011,.115,angle,0,-.33);
  }
  return;
 }
 const glow=hues[o.trialKey]??(o.ruinSite?(o.focusAwake?0xaff4f5:0x80719a):0xb5dddc);
 piece("cylinder",shade,0,.064,0,.49,.13,.49);
 piece("cylinder",stone,0,.22,0,.33,.19,.33);
 piece("cylinder",edge,0,.34,0,.38,.065,.38);
 piece("cylinder",glow,0,.376,0,.23,.013,.23);
 if(o.relicForm==="focus"){
  for(let i=0;i<3;i++){
   const a=i*2*Math.PI/3;
   piece("rock-2",edge,.17*Math.cos(a),.48,.17*Math.sin(a),.08,.26,.08,a,.26);
  }
  piece("rock-3",glow,0,.59,0,.15,.33,.15,.64,.10);
  if(o.focusAwake)piece("glow-ball",0xa0faff,0,.87,0,.14,.14,.14);
 }else if(prismKeys.has(o.trialKey)){
  piece("rock-2",glow,0,.56,0,.19,.36,.21,.38,.29);
  piece("rock-6",0xd7e9e6,.08,.47,-.035,.07,.15,.09,.85,.23);
 }else{
  const count={copper:2,silver:3,gold:4}[o.trialKey]??1;
  for(let i=0;i<count;i++)piece("cylinder",glow,(i-(count-1)*.5)*.064,.423,0,.049,.081,.065);
 }
}
