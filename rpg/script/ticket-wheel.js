// Horizontal-axis redemption drum. The red pointer is fixed at the front center.
export const WHEEL_BANDS=[
 {value:25,size:78,color:"#d58a32"},{value:4,size:92,color:"#287cb7"},
 {value:1000,size:14,color:"#259b48"},{value:4,size:92,color:"#287cb7"},
 {value:20,size:78,color:"#bc6735"},{value:5,size:74,color:"#8755ab"},
 {value:10,size:78,color:"#307b9c"},{value:50,size:82,color:"#b84668"}
];
export const WHEEL_TOTAL=WHEEL_BANDS.reduce((sum,b)=>sum+b.size,0);
export const WHEEL_RADIUS=.72,WHEEL_WIDTH=1.04,WHEEL_ARC=1.20,WHEEL_CENTER_Z=-.16;
const TAU=2*Math.PI,mod=x=>((x%TAU)+TAU)%TAU;
export const WHEEL_IDLE_ANGLE=TAU*WHEEL_BANDS[0].size/2/WHEEL_TOTAL;
export function wheelIndex(angle){
 let position=mod(angle)/TAU*WHEEL_TOTAL;
 for(let i=0;i<WHEEL_BANDS.length;i++){if(position<WHEEL_BANDS[i].size)return i;position-=WHEEL_BANDS[i].size;}
 return 0;
}
export function wheelSpeed(strength=1){
 const level=Math.max(1,Math.min(90,Number(strength)||1));
 return 9+13*(level-1)/89;
}
export function startWheel(s,strength=1,random=Math.random){
 if(s.wheelSpin||s.wheelDone)return false;
 // Uniform position on the circumference: the thin jackpot is genuinely rarer.
 const target=mod(random()*TAU),from=mod(s.angle??WHEEL_IDLE_ANGLE),speed=wheelSpeed(strength);
 const turns=2+Math.floor(3*(speed-9)/13+1e-9),travel=TAU*turns+mod(target-from);
 s.angle=from;s.wheelSpin={from,travel,duration:3*travel/speed,elapsed:0,speed};return true;
}
export function tickWheel(s,dt){
 const q=s.wheelSpin;if(!q)return false;q.elapsed=Math.min(q.duration,q.elapsed+Math.max(0,dt));
 const t=q.elapsed/q.duration;s.angle=q.from+q.travel*(1-Math.pow(1-t,3));
 if(t<1)return false;s.angle=mod(s.angle);s.wheelSpin=null;s.wheelDone=true;s.score=WHEEL_BANDS[wheelIndex(s.angle)].value;return true;
}
// The atlas wraps around the drum; the visible curved surface scrolls by angular offset.
export function paintWheel(canvas){
 canvas.width=768;canvas.height=2048;const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
 let start=0;c.textAlign="center";c.textBaseline="middle";
 for(const b of WHEEL_BANDS){
  const y=start/WHEEL_TOTAL*h,hh=b.size/WHEEL_TOTAL*h;start+=b.size;
  c.fillStyle=b.color;c.fillRect(0,y,w,hh);
  c.fillStyle="#ffffff18";c.fillRect(0,y,w,hh*.12);
  c.strokeStyle="#192c40";c.lineWidth=3;c.strokeRect(1,y+1,w-2,hh-2);
  c.fillStyle="#f4e9c9";c.fillRect(12,y+3,12,hh-6);c.fillRect(w-24,y+3,12,hh-6);
  c.font="900 "+Math.floor(Math.min(132,hh*.76))+"px system-ui";c.strokeStyle="#182d39";c.lineWidth=b.value===1000?3:7;c.strokeText(String(b.value),w/2,y+hh/2);c.fillStyle="#fff8dc";c.fillText(String(b.value),w/2,y+hh/2);
  if(b.value!==1000){c.font="bold 25px system-ui";c.fillText("TICKETS",w/2,y+hh*.82);}
 }
 return canvas;
}
export function wheelSurfaceGeometry(T){
 const positions=[],uv=[],indices=[],steps=64;
 for(let i=0;i<=steps;i++){
  const a=-WHEEL_ARC+2*WHEEL_ARC*i/steps,y=WHEEL_RADIUS*Math.sin(a),z=WHEEL_RADIUS*Math.cos(a);
  for(const side of [-1,1]){positions.push(side*WHEEL_WIDTH/2,y,z);uv.push((side+1)/2,1+a/TAU);}
  if(i<steps){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}
