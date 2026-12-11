// Shared cabinet artwork: idle demos and paid rounds use the same game renderer.
export const SCREEN_GAMES=["pacolotl","lights","whack","breakout"];
export const isScreenGame=id=>SCREEN_GAMES.includes(id);
const W=720,H=440;
function wall(x,y){return x<1||x>19||y<1||y>11||((x%4===0&&y%4!==2&&y!==1&&y!==11)||(y%4===0&&x%4!==2&&x!==1&&x!==19));}
// Clam Pop: one open clam at all times, with a fresh target after a hit or timeout.
export const CLAM_DURATION=30,CLAM_WINDOW=1.65,CLAM_RADIUS=48;
export function spawnClam(s,random=Math.random){
 const choices=s.blocks.filter((b,i)=>i!==s.clamIndex);
 const b=choices[Math.min(choices.length-1,Math.floor(random()*choices.length))]??s.blocks[0];
 for(const q of s.blocks)q.on=0;
 s.clamIndex=s.blocks.indexOf(b);b.on=s.time+CLAM_WINDOW;return b;
}
export function initClam(s,random=Math.random){
 s.blocks=Array.from({length:12},(_,i)=>({x:120+(i%4)*160,y:120+Math.floor(i/4)*110,on:0}));
 s.clamIndex=-1;s.clamFeedback=null;s.clamHits=0;spawnClam(s,random);
}
export function tickClam(s,random=Math.random){
 if(s.time>=CLAM_DURATION)return true;
 if(!(s.blocks[s.clamIndex]?.on>s.time))spawnClam(s,random);
 return false;
}
export function hitClam(s,aim,random=Math.random){
 if(s.time>=CLAM_DURATION||s.cool>0)return false;
 const b=s.blocks[s.clamIndex],hit=!!(b&&b.on>s.time&&Math.hypot(b.x-aim.x,b.y-aim.y)<=CLAM_RADIUS);
 s.clamFeedback={x:hit?b.x:aim.x,y:hit?b.y:aim.y,hit,until:s.time+.42};s.cool=.14;
 if(hit){s.score+=10;s.clamHits++;spawnClam(s,random);}return hit;
}
export function drawScreenGame(c,id,s,aim=null,finished=false){
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const circle=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
 const label=(v,x,y,size=18,col="#fff")=>{c.fillStyle=col;c.font="bold "+size+"px system-ui";c.textAlign="center";c.textBaseline="alphabetic";c.fillText(v,x,y);};
 const line=(a,b,col="#fff",width=2)=>{c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();};
 rect(0,0,W,H,"#14263e");
 if(id==="pacolotl"){const a=32;for(let y=0;y<13;y++)for(let x=0;x<21;x++)if(wall(x,y))rect(24+x*a,12+y*a,a-2,a-2,"#245f8a");for(const q of s.dots)circle(40+q.x*a,28+q.y*a,q.big?9:3,"#ffdc72");for(const f of s.fish){circle(40+f.x*a,28+f.y*a,13,s.power?"#7fdbff":"#ff785e");label("><",40+f.x*a,33+f.y*a,13);}const [x,y]=s.cell;circle(40+x*a,28+y*a,12,"#f9a9c7");for(const z of [-1,1])for(let i=-1;i<=1;i++)line({x:40+x*a+z*8,y:28+y*a+i*4},{x:40+x*a+z*17,y:28+y*a+i*7},"#ef79a9",3);}
 if(id==="lights"){const n=24;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,x=W/2+Math.cos(a)*155,y=H/2+Math.sin(a)*155;circle(x,y,17,i===Math.floor(s.time*13)%24?"#fff":i===0?"#ffcf55":["#4fa6da","#d46bc4","#6cd3a4"][i%3]);}label("JACKPOT",W/2,H/2,24);}
 if(id==="whack"){
  for(const b of s.blocks){
   const open=b.on>s.time,x=b.x,y=b.y;
   circle(x,y,44,open?"#ebbd66":"#345b75");circle(x,y,38,"#102b42");
   // Fan-shaped shell with radiating ridges; open clams expose a bright pearl.
   c.beginPath();c.moveTo(x,y+28);c.arc(x,y+10,31,Math.PI*1.08,Math.PI*1.92);c.closePath();c.fillStyle=open?"#eab2cc":"#758eaa";c.fill();
   for(let i=-2;i<=2;i++){const a=-Math.PI/2+i*.30;line({x,y:y+22},{x:x+Math.cos(a)*29,y:y+10+Math.sin(a)*29},open?"#ad537f":"#4b6988",2);}
   if(open){c.beginPath();c.ellipse(x,y+15,28,13,0,0,Math.PI*2);c.fillStyle="#bf668f";c.fill();circle(x,y+8,13,"#fff1aa");circle(x-4,y+4,4,"#fffdf0");}
   else{line({x:x-23,y:y+13},{x:x+23,y:y+13},"#b0c1d0",3);}
  }
  if(s.clamFeedback?.until>s.time){const f=s.clamFeedback;label(f.hit?"+10":"MISS",f.x,Math.max(20,f.y-46),25,f.hit?"#a7ffc0":"#ff9ba4");}
  if(aim&&!finished){c.strokeStyle="#0d1726";c.lineWidth=7;c.beginPath();c.arc(aim.x,aim.y,19,0,Math.PI*2);c.stroke();c.strokeStyle="#ffffff";c.lineWidth=3;c.beginPath();c.arc(aim.x,aim.y,19,0,Math.PI*2);c.stroke();for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5])line({x:aim.x+Math.cos(a)*13,y:aim.y+Math.sin(a)*13},{x:aim.x+Math.cos(a)*27,y:aim.y+Math.sin(a)*27},"#fff",3);circle(aim.x,aim.y,3,"#ffdf70");}
  if(aim)label("HITS "+(s.clamHits??0)+"     TIME "+Math.max(0,Math.ceil(CLAM_DURATION-s.time)),W/2,34,23,"#d8eff7");
 }
 if(id==="breakout"){for(const q of s.blocks)rect(q.x,q.y,q.w,q.h,["#ea7092","#f2bb6b","#77cbd1"][Math.floor(q.y/23)%3]);rect(s.player.x-65,H-28,130,12,"#e6cb8c");circle(s.ball.x,s.ball.y,8,"#fff");}
}
export function drawAttractScreen(canvas,id,time=0){
 const c=canvas.getContext("2d"),t=Math.max(0,time),s={time:t,blocks:[],dots:[],fish:[],power:0,cell:[1,1],player:{x:360},ball:{x:360,y:290}};
 if(id==="pacolotl"){const step=Math.floor(t*5)%36;s.cell=[step<=18?1+step:37-step,1];for(let y=1;y<12;y++)for(let x=1;x<20;x++)if(!wall(x,y)&&!(y===1&&x<=s.cell[0]))s.dots.push({x,y,big:(x===1||x===19)&&(y===1||y===11)});s.fish=[{x:19,y:1+Math.floor(t*3)%11},{x:1,y:11},{x:19,y:11}];}
 if(id==="whack"){for(let i=0;i<12;i++)s.blocks.push({x:120+(i%4)*160,y:120+Math.floor(i/4)*110,on:i===Math.floor(t*3)%12?t+1:0});}
 if(id==="breakout"){for(let y=0;y<5;y++)for(let x=0;x<10;x++)if((x+y*10+Math.floor(t))%13!==0)s.blocks.push({x:65+x*60,y:45+y*23,w:54,h:17});s.ball={x:360+Math.sin(t*2.2)*260,y:240+Math.sin(t*3.1)*155};s.player.x=Math.max(65,Math.min(655,s.ball.x+Math.sin(t)*45));}
 drawScreenGame(c,id,s);
 // Keep the gameplay visible behind a legible, persistent invitation.
 c.fillStyle="#0b172be8";c.fillRect(0,174,W,92);c.strokeStyle="#82dae4";c.lineWidth=2;c.strokeRect(0,174,W,92);
 c.textAlign="center";c.textBaseline="middle";c.fillStyle="#fff1ab";c.font="900 39px system-ui";c.fillText("INSERT COIN TO PLAY",W/2,212);
 c.fillStyle="#d3e9ef";c.font="bold 19px system-ui";c.fillText("1 VILLAGE COIN  ·  DEMO",W/2,245);
}
