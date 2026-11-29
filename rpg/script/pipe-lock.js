// Rotatable conductors: north/east/south/west are bits 1/2/4/8.
export const rotatePipe=m=>((m<<1)|(m>>3))&15;
export const PIPE_SIZE=5;
const solution=[6,12,6,10,12,5,3,9,6,9,3,12,6,9,12,6,9,5,6,9,3,10,9,3,10];
// Source enters the top-left from the west, sink exits bottom-right east.
solution[0]=12;solution[5]=3;solution[1]=12;solution[0]=10;
 // Guaranteed winding path: (0,0) -> (1,0) -> (1,1) -> (2,1) -> (2,2)
 // -> (3,2) -> (3,3) -> (4,3) -> (4,4) -> east.
const route=[[0,0,10],[1,0,12],[1,1,3],[2,1,12],[2,2,3],[3,2,12],[3,3,3],[4,3,12],[4,4,3]];
for(const [x,y,m] of route)solution[y*5+x]=m;
export function poweredPipes(board){
 const seen=new Set(),queue=[];if(board[0]&8){seen.add(0);queue.push(0);}
 for(let n=0;n<queue.length;n++){const i=queue[n],x=i%5,y=Math.floor(i/5);
  for(const [dx,dy,bit,back] of [[0,-1,1,4],[1,0,2,8],[0,1,4,1],[-1,0,8,2]]){const xx=x+dx,yy=y+dy,j=yy*5+xx;if(xx<0||xx>=5||yy<0||yy>=5||seen.has(j)||!(board[i]&bit)||!(board[j]&back))continue;seen.add(j);queue.push(j);}
 }
 return {seen,solved:seen.has(24)&&Boolean(board[24]&2)};
}
export function makePipes(random=Math.random){const board=solution.map(m=>{for(let i=0,n=Math.floor(random()*4);i<n;i++)m=rotatePipe(m);return m;});if(poweredPipes(board).solved)board[0]=rotatePipe(board[0]);return board;}
export function openPipeLock(g,door,onUnlock){
 const d=document.getElementById("pipe-lock-dialog"),grid=document.getElementById("pipe-lock-grid"),status=document.getElementById("pipe-lock-status");
 if(d.open||document.querySelector("dialog[open]"))return;
 const board=door.pipes??=makePipes();g.clearKeys();
 function render(){const power=poweredPipes(board);
  grid.replaceChildren(...board.map((mask,i)=>{const b=document.createElement("button");b.type="button";b.className="pipe-cell"+(power.seen.has(i)?" powered":"");b.setAttribute("aria-label","Rotate pipe row "+(Math.floor(i/5)+1)+", column "+(i%5+1));const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 40 40");for(const [bit,x,y] of [[1,20,0],[2,40,20],[4,20,40],[8,0,20]])if(mask&bit){const line=document.createElementNS(ns,"path");line.setAttribute("d","M20 20 L"+x+" "+y);line.setAttribute("stroke","currentColor");line.setAttribute("stroke-width","9");svg.append(line);}const hub=document.createElementNS(ns,"circle");hub.setAttribute("cx","20");hub.setAttribute("cy","20");hub.setAttribute("r","5");hub.setAttribute("fill","currentColor");svg.append(hub);b.append(svg);b.onclick=()=>{board[i]=rotatePipe(board[i]);g.audio.playEffect("select");render();};return b;}));
  status.textContent=power.solved?"Circuit connected. Lock released.":"Rotate the pipes to connect power to the electronic lock.";
  if(power.solved){onUnlock();for(const b of grid.children)b.disabled=true;document.getElementById("pipe-lock-close").textContent="Continue";}
 }
 const close=document.getElementById("pipe-lock-close");close.textContent="Cancel";close.onclick=()=>d.close();d.addEventListener("close",()=>{g.clearKeys();g.canvas.focus();},{once:true});render();d.showModal();
}
