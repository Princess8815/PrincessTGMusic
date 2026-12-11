// Shared wheel art and physical spin result. Angle increases clockwise on the face.
export const WHEEL_VALUES=[1,2,3,4,5,10,15,20,25,50];
const COLORS=["#196e9e","#b34462","#187a69","#8252a7","#b06925","#265ca5","#a73f79","#27815f","#c07829","#b83e42"];
const TAU=2*Math.PI,SLICE=TAU/WHEEL_VALUES.length,mod=x=>((x%TAU)+TAU)%TAU;
export function wheelIndex(angle){return Math.floor((mod(-angle+SLICE/2)+1e-10)/SLICE)%WHEEL_VALUES.length;}
export function startWheel(s,random=Math.random){
 if(s.wheelSpin||s.wheelDone)return false;
 const index=Math.min(WHEEL_VALUES.length-1,Math.floor(random()*WHEEL_VALUES.length));
 const target=mod(-index*SLICE+(random()-.5)*SLICE*.72),from=mod(s.angle??0);
 s.angle=from;s.wheelSpin={from,travel:TAU*(4+Math.floor(random()*3))+mod(target-from),duration:4.5+random()*1.2,elapsed:0};return true;
}
export function tickWheel(s,dt){
 const q=s.wheelSpin;if(!q)return false;q.elapsed=Math.min(q.duration,q.elapsed+Math.max(0,dt));
 const t=q.elapsed/q.duration;s.angle=q.from+q.travel*(1-Math.pow(1-t,3));
 if(t<1)return false;s.angle=mod(s.angle);s.wheelSpin=null;s.wheelDone=true;s.score=WHEEL_VALUES[wheelIndex(s.angle)];return true;
}
// Paint once; the actual 3D disc rotates, not the printed numbers independently.
export function paintWheel(canvas){
 canvas.width=canvas.height=768;const c=canvas.getContext("2d"),m=384;
 c.clearRect(0,0,768,768);
 const disc=(r,col)=>{c.beginPath();c.arc(m,m,r,0,TAU);c.fillStyle=col;c.fill();};
 disc(380,"#182b3e");disc(368,"#dfb46a");disc(355,"#192b3c");
 for(let i=0;i<WHEEL_VALUES.length;i++){
  const mid=-Math.PI/2+i*SLICE,a=mid-SLICE/2,b=mid+SLICE/2;
  c.beginPath();c.moveTo(m,m);c.arc(m,m,340,a,b);c.closePath();c.fillStyle=COLORS[i];c.fill();c.strokeStyle="#f4dba6";c.lineWidth=5;c.stroke();
  c.save();c.translate(m,m);c.rotate(mid+Math.PI/2);c.textAlign="center";c.textBaseline="middle";
  c.fillStyle="#fff7df";c.font="900 78px system-ui";c.fillText(String(WHEEL_VALUES[i]),0,-251);
  c.font="bold 22px system-ui";c.fillText(WHEEL_VALUES[i]===50?"JACKPOT":"TICKETS",0,-190);
  c.restore();
  // Flat metal peg marks at the slice boundaries, not protruding balloons.
  const px=m+Math.cos(a)*351,py=m+Math.sin(a)*351;c.beginPath();c.arc(px,py,7,0,TAU);c.fillStyle="#f9e6b8";c.fill();
 }
 disc(88,"#172a3d");disc(76,"#e5b966");disc(64,"#283e56");
 c.textAlign="center";c.textBaseline="middle";c.fillStyle="#fff2d2";c.font="bold 27px system-ui";c.fillText("SPIN",m,m-11);c.font="bold 17px system-ui";c.fillText("STARLIGHT",m,m+20);
 return canvas;
}
