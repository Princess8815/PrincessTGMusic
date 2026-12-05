export const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function scoreFrames(frames){
 const rolls=frames.flat(),out=[];let offset=0,total=0,known=true;
 for(let i=0;i<10;i++){
  const f=frames[i]??[],a=f[0],b=f[1];let value=null;
  if(i===9){if(f.length>=2&&((a!==10&&a+b<10)||f.length===3))value=f.reduce((s,n)=>s+n,0);}
  else if(a===10){if(rolls.length>offset+2)value=10+rolls[offset+1]+rolls[offset+2];}
  else if(f.length===2){if(a+b<10)value=a+b;else if(rolls.length>offset+2)value=10+rolls[offset+2];}
  if(value===null)known=false;
  if(known)total+=value;
  out.push({value,total:known?total:null});offset+=f.length;
 }
 return {frames:out,total};
}
export function nextRoll(frames,frame,pins){
 const f=frames[frame];f.push(pins);let reset=false,advance=false;
 if(frame<9){advance=f[0]===10||f.length===2;reset=advance;}
 else if(f.length===1)reset=f[0]===10;
 else if(f.length===2){if(f[0]!==10&&f[0]+f[1]<10)advance=true;else reset=f[0]!==10||f[1]===10;}
 else advance=true;
 return {frame:frame+(advance?1:0),reset,done:frame===9&&advance};
}
export function rack(){return Array.from({length:4},(_,row)=>Array.from({length:row+1},(_,i)=>({x:240+(i-row/2)*32,y:128-row*28,vx:0,vy:0,standing:true,angle:0}))).flat();}
export function trajectory(position,curve,t){return 240+position*1.12+curve*1.65*t*t;}
export function rollSymbols(f,i){
 if(i<9)return f[0]===10?["","X"]:[f[0]===undefined?"":f[0]||"–",f[1]===undefined?"":f[0]+f[1]===10?"/":f[1]||"–"];
 return f.map((n,j)=>n===10?"X":j>0&&f[j-1]!==10&&f[j-1]+n===10&&!(j===2&&f[0]!==10)?"/":n||"–");
}
