import {HOCKEY_GOAL,HOCKEY_HEIGHT,HOCKEY_RAIL,HOCKEY_WIDTH} from "./air-hockey.js";

export const HOCKEY_INK=Object.freeze({center:"#a04754",opponent:"#a04754",player:"#256689",rim:"#203347"});
const W=HOCKEY_WIDTH,H=HOCKEY_HEIGHT,R=HOCKEY_RAIL,X=W/2,Y=H/2;
export function paintHockeyPlayfield(canvas){
 canvas.width=W;canvas.height=H;
 const c=canvas.getContext("2d");
 const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const line=(color,width,x,y,u,v)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();};
 const arc=(color,width,x,y,r,a=0,b=Math.PI*2)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,a,b);c.stroke();};
 const circle=(color,x,y,r)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
 rect(HOCKEY_INK.rim,0,0,W,H);
 const enamel=c.createLinearGradient(R,R,W-R,H-R);
 enamel.addColorStop(0,"#e4eff2");enamel.addColorStop(.5,"#f6fafb");enamel.addColorStop(1,"#e2edf1");
 rect(enamel,R,R,W-2*R,H-2*R);
 c.strokeStyle="#8eacb9";c.lineWidth=1.25;c.strokeRect(R+3,R+3,W-2*R-6,H-2*R-6);
 // Printed face-off circle, center spot and half line. The goals are at
 // opposite short ends, aligned with the live scoring slot.
 line(HOCKEY_INK.center,4,R,Y,W-R,Y);
 arc(HOCKEY_INK.center,3.8,X,Y,56);
 circle(HOCKEY_INK.center,X,Y,4.5);
 for(const {y,color,angle} of [{y:R,color:HOCKEY_INK.opponent,angle:0},{y:H-R,color:HOCKEY_INK.player,angle:Math.PI}]){
  const half=HOCKEY_GOAL/2,crease=half+9,sign=y===R?1:-1;
  c.save();c.beginPath();c.rect(R,R,W-2*R,H-2*R);c.clip();
  c.fillStyle=y===R?"#a0475412":"#25668914";
  c.beginPath();c.moveTo(X,y);c.arc(X,y,crease,angle,angle+Math.PI);c.closePath();c.fill();
  arc(color,3.4,X,y,crease,angle,angle+Math.PI);c.restore();
  line(color,4,X-half,y+sign*2,X+half,y+sign*2);
  rect("#152333",X-half,y===R?0:y,HOCKEY_GOAL,R);
  line(color,3,X-half,y===R?2:H-2,X+half,y===R?2:H-2);
 }
 // Subtle, equally spaced blower holes, including through the printed ink.
 c.beginPath();
 for(let y=R+8;y<H-R;y+=12)for(let x=R+8;x<W-R;x+=12){c.moveTo(x+.68,y);c.arc(x,y,.68,0,Math.PI*2);}
 c.fillStyle="#3f5b6970";c.fill();
 return canvas;
}
let playfield;
export function hockeyPlayfield(){return playfield??=paintHockeyPlayfield(document.createElement("canvas"));}
