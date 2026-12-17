// Rotatable pipe connectors: north/east/south/west are bits 1/2/4/8.
export const rotatePipe=m=>((m<<1)|(m>>3))&15;
export const PIPE_SIZE=5;
const dirs=[[0,-1,1,4],[1,0,2,8],[0,1,4,1],[-1,0,8,2]];
const shuffled=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export function poweredPipes(board){
 const n=Math.sqrt(board.length),end=board.length-1,seen=new Set(),queue=[];if(!Number.isInteger(n))return {seen,solved:false};
 if(board[0]&8){seen.add(0);queue.push(0);}
 for(let i=0;i<queue.length;i++){const j=queue[i],x=j%n,y=Math.floor(j/n);for(const [dx,dy,bit,back] of dirs){const xx=x+dx,yy=y+dy,k=yy*n+xx;if(xx<0||xx>=n||yy<0||yy>=n||seen.has(k)||!(board[j]&bit)||!(board[k]&back))continue;seen.add(k);queue.push(k);}}
 return {seen,solved:seen.has(end)&&Boolean(board[end]&2)};
}
// Generate a new winding, guaranteed-solvable route for every seed.
// A randomized depth-first traversal produces a simple source-to-sink path.
export function pipeLayout(random=Math.random,n=5){
 n=Math.max(3,Math.min(9,Math.round(n)));const end=n*n-1;let path=[];
 for(let trial=0;trial<12;trial++){const visited=new Set([0]),stack=[0];while(stack.length){const i=stack.at(-1);if(i===end)break;const x=i%n,y=Math.floor(i/n),choices=shuffled(dirs,random).map(([dx,dy])=>[x+dx,y+dy]).filter(([a,b])=>a>=0&&a<n&&b>=0&&b<n&&!visited.has(b*n+a));if(!choices.length){stack.pop();continue;}const [a,b]=choices[0],j=b*n+a;visited.add(j);stack.push(j);}if(stack.length>path.length)path=[...stack];if(path.length>=Math.min(n*n-2,n*3))break;}
 if(path.at(-1)!==end)throw Error("Pipe route generation failed");
 const solution=Array.from({length:n*n},()=>[3,5,6,9,10,12][Math.floor(random()*6)]);for(const i of path)solution[i]=0;
 solution[0]|=8;solution[end]|=2;
 for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b%n-a%n,dy=Math.floor(b/n)-Math.floor(a/n),d=dirs.find(v=>v[0]===dx&&v[1]===dy);solution[a]|=d[2];solution[b]|=d[3];}
 const board=solution.map(m=>{for(let i=0,k=Math.floor(random()*4);i<k;i++)m=rotatePipe(m);return m;});
 if(poweredPipes(board).solved)while(board[0]&8)board[0]=rotatePipe(board[0]);
 return {board,solution,path,n};
}
export function makePipes(random=Math.random,n=5){return pipeLayout(random,n).board;}
const NS="http://www.w3.org/2000/svg";
function svgNode(tag,attrs){const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el;}
export function pipeGraphic(mask,powered=false){
 const svg=svgNode("svg",{viewBox:"0 0 64 64","aria-hidden":"true"}),metal=powered?"#78b9bc":"#a18c74",inner=powered?"#65e8f1":"#383c42";
 const ends=[[1,32,0],[2,64,32],[4,32,64],[8,0,32]].filter(([bit])=>mask&bit);
 for(const [,x,y] of ends){const d="M32 32 L"+x+" "+y;for(const [stroke,width] of [["#171b20",23],[metal,19],["#31343b",13],[inner,9]])svg.append(svgNode("path",{d,stroke,"stroke-width":width,"stroke-linecap":"round",fill:"none"}));}
 svg.append(svgNode("circle",{cx:32,cy:32,r:10,fill:metal,stroke:"#181b21","stroke-width":2}),svgNode("circle",{cx:32,cy:32,r:6,fill:inner}));
 for(const [bit,x,y] of ends){const horizontal=bit===2||bit===8;svg.append(svgNode("rect",{x:horizontal?x-3:24,y:horizontal?24:y-3,width:horizontal?6:16,height:horizontal?16:6,rx:1,fill:metal,stroke:"#282931","stroke-width":1}));}
 return svg;
}
export function openPipeLock(g,door,onUnlock){
 const d=document.getElementById("pipe-lock-dialog"),grid=document.getElementById("pipe-lock-grid"),status=document.getElementById("pipe-lock-status");if(d.open||document.querySelector("dialog[open]"))return;
 const size=door.puzzleSize??PIPE_SIZE,board=door.pipes??=makePipes(Math.random,size);grid.style.gridTemplateColumns="repeat("+size+",minmax(0,1fr))";g.clearKeys();
 function render(){const power=poweredPipes(board),focused=document.activeElement?.dataset?.pipeIndex;grid.replaceChildren(...board.map((mask,i)=>{const b=document.createElement("button");b.type="button";b.dataset.pipeIndex=i;b.className="pipe-cell"+(power.seen.has(i)?" powered":"");b.setAttribute("aria-label","Rotate pipe row "+(Math.floor(i/size)+1)+", column "+(i%size+1));b.append(pipeGraphic(mask,power.seen.has(i)));b.onclick=()=>{board[i]=rotatePipe(board[i]);g.audio.playEffect("select");render();};return b;}));if(focused!==undefined)grid.children[Number(focused)]?.focus();
 status.textContent=power.solved?"Circuit connected. Lock released.":"Connect the inlet (upper left) to the outlet (lower right).";
 if(power.solved){onUnlock();for(const b of grid.children)b.disabled=true;document.getElementById("pipe-lock-close").textContent="Continue";}}
 const close=document.getElementById("pipe-lock-close");close.textContent="Cancel";close.onclick=()=>d.close();d.addEventListener("close",()=>{g.clearKeys();g.canvas.focus();},{once:true});render();d.showModal();
}
