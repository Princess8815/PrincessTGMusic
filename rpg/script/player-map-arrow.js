// First person follows the actual camera bearing; other modes follow the character.
export function playerMapDirection(player,renderer,mapYaw=0){
 const dir={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[player?.facing]??[0,-1];
 const yaw=renderer?.yaw;
 const dx=renderer?.firstPersonActive&&Number.isFinite(yaw)?Math.sin(yaw):dir[0],dy=renderer?.firstPersonActive&&Number.isFinite(yaw)?-Math.cos(yaw):dir[1];
 const c=Math.cos(mapYaw),s=Math.sin(mapYaw);
 return {dx:dx*c+dy*s,dy:-dx*s+dy*c};
}
export function drawPlayerArrow(ctx,x,y,dir,r=10){
 ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dir.dy,dir.dx));
 ctx.fillStyle="#ff8eb8";ctx.strokeStyle="#fff5df";ctx.lineWidth=1.5;ctx.lineJoin="round";
 ctx.beginPath();ctx.moveTo(r,0);ctx.lineTo(-r*.68,-r*.65);ctx.lineTo(-r*.36,0);ctx.lineTo(-r*.68,r*.65);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}
export function drawHomeMapKey(ctx,home,width){
 if(!home||Math.hypot(home.dx,home.dy)<1)return;
 const x=width-38,y=24,a=Math.atan2(home.dy,home.dx);
 ctx.save();ctx.fillStyle="#102b30e8";ctx.fillRect(x-32,y-20,64,54);
 ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle="#ffdf72";ctx.strokeStyle="#26362a";ctx.lineWidth=1.5;
 ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(-7,-6);ctx.lineTo(-3,0);ctx.lineTo(-7,6);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
 ctx.save();ctx.font="bold 10px system-ui";ctx.textAlign="center";ctx.fillStyle="#ffdf72";ctx.fillText("Home",x,y+24);ctx.restore();
}
