// Render-only cabinet finishes. None of these surfaces participate in shot physics.
export function paintCabinetSurface(ctx, kind) {
 const w=ctx.canvas.width,h=ctx.canvas.height,carpet=kind==="carpet";
 ctx.fillStyle=carpet?"#75293a":"#cb632b";
 ctx.fillRect(0,0,w,h);
 // A deterministic pattern keeps surfaces and captures identical across reloads.
 let seed=carpet?12:29;
 const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<(carpet?4200:1700);i++){
  const x=noise()*w,y=noise()*h,i2=noise();
  ctx.fillStyle=carpet?(i%2?"#d58b7540":"#300a2455"):(i%2?"#ffb36074":"#70280658");
  ctx.fillRect(x,y,carpet?1.5+i2*2:1+i2*1.3,carpet?1+i2:1+i2*1.3);
 }
 if(carpet){
  ctx.fillStyle="#d3a36055";
  for(const x of [6,w-9])ctx.fillRect(x,0,3,h);
 }
}

const DIGITS=["abcfed","bc","abged","abgcd","fgbc","afgcd","afgecd","abc","abcdefg","abfgcd"];
const SEGMENTS={
 a:[3,0,17,3],b:[18,3,3,13],c:[18,19,3,13],d:[3,33,17,3],
 e:[0,19,3,13],f:[0,3,3,13],g:[3,16.5,17,3],
};
function digits(ctx,value,minLength,cx,y,lit,unit=1.22){
 const shown=String(Math.max(0,Math.floor(value??0))).padStart(minLength,"0");
 const x=cx-(shown.length*25-4)*unit/2;
 for(let i=0;i<shown.length;i++)for(const [segment,[sx,sy,w,h]] of Object.entries(SEGMENTS)){
  ctx.fillStyle=DIGITS[Number(shown[i])]?.includes(segment)?lit:"#30221f";
  ctx.fillRect(x+(i*25+sx)*unit,y+sy*unit,w*unit,h*unit);
 }
}
export function paintCabinetDisplay(ctx,id,state,seconds,finished=false){
 const skee=id==="skee",color=skee?"#ffc372":"#ff7653",trim=skee?"#a76543":"#508298",accent=skee?"#ffe2af":"#badde0";
 ctx.fillStyle=skee?"#221719":"#151c24";ctx.fillRect(0,0,512,128);
 ctx.strokeStyle=trim;ctx.lineWidth=2;ctx.strokeRect(5,4,502,120);
 ctx.fillStyle=trim;for(const x of [13,495])for(const y of [11,114])ctx.fillRect(x,y,4,3);
 ctx.textBaseline="alphabetic";ctx.textAlign="center";
 ctx.fillStyle=accent;ctx.font="bold 25px system-ui";ctx.fillText(skee?"STARLIGHT SKEE BALL":"STARLIGHT BASKETBALL",256,28);
 for(const [x,label,value,length,digitColor] of [
  [256,"SCORE",state?.score??0,3,color],
  [406,skee?"BALL":"SECONDS",skee?(state?.shots??0):(state?seconds:60),2,!skee&&state&&seconds<10?"#ff4e4e":accent],
  [106,"LAST SHOT",state?.lastShot??0,2,accent],
 ]){
  ctx.fillStyle="#0d1016";ctx.fillRect(x-51,35,102,66);
  ctx.strokeStyle=trim;ctx.strokeRect(x-51,35,102,66);
  ctx.fillStyle=accent;ctx.font="bold 14px system-ui";ctx.fillText(label,x,52);
  digits(ctx,value,length,x,59,digitColor,1.06);
 }
 ctx.fillStyle=accent;ctx.font="bold 14px system-ui";
 ctx.fillText(finished?"FINAL SCORE":state?(skee?"9-BALL ALLEY":"60-SECOND ROUND"):"INSERT COIN TO PLAY",256,118);
}
