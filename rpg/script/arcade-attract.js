// Shared cabinet artwork: idle demos and paid rounds use the same game renderer.
export const SCREEN_GAMES=["pacolotl","lights","whack","breakout"];
export const isScreenGame=id=>SCREEN_GAMES.includes(id);
const W=720,H=440;
function wall(x,y){return x<1||x>19||y<1||y>11||((x%4===0&&y%4!==2&&y!==1&&y!==11)||(y%4===0&&x%4!==2&&x!==1&&x!==19));}
export function drawScreenGame(c,id,s){
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const circle=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
 const label=(v,x,y,size=18,col="#fff")=>{c.fillStyle=col;c.font="bold "+size+"px system-ui";c.textAlign="center";c.textBaseline="alphabetic";c.fillText(v,x,y);};
 const line=(a,b,col="#fff",width=2)=>{c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();};
 rect(0,0,W,H,"#14263e");
 if(id==="pacolotl"){const a=32;for(let y=0;y<13;y++)for(let x=0;x<21;x++)if(wall(x,y))rect(24+x*a,12+y*a,a-2,a-2,"#245f8a");for(const q of s.dots)circle(40+q.x*a,28+q.y*a,q.big?9:3,"#ffdc72");for(const f of s.fish){circle(40+f.x*a,28+f.y*a,13,s.power?"#7fdbff":"#ff785e");label("><",40+f.x*a,33+f.y*a,13);}const [x,y]=s.cell;circle(40+x*a,28+y*a,12,"#f9a9c7");for(const z of [-1,1])for(let i=-1;i<=1;i++)line({x:40+x*a+z*8,y:28+y*a+i*4},{x:40+x*a+z*17,y:28+y*a+i*7},"#ef79a9",3);}
 if(id==="lights"){const n=24;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,x=W/2+Math.cos(a)*155,y=H/2+Math.sin(a)*155;circle(x,y,17,i===Math.floor(s.time*13)%24?"#fff":i===0?"#ffcf55":["#4fa6da","#d46bc4","#6cd3a4"][i%3]);}label("JACKPOT",W/2,H/2,24);}
 if(id==="whack"){for(const b of s.blocks){circle(b.x,b.y,42,"#2f5675");circle(b.x,b.y,30,b.on>s.time?"#ffcf66":"#102035");}}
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
