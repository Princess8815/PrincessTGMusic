const D=[[-1,0],[0,1],[1,0],[0,-1]];
const routes=[
 ['N',5,[[0,2],[1,2],[1,1],[2,1],[2,2]]],
 ['E',5,[[1,4],[1,3],[0,3],[0,2],[0,1],[1,1],[2,1],[2,2]]],
 ['S',7,[[6,3],[5,3],[5,4],[6,4],[6,5],[5,5],[4,5],[4,4],[3,4],[3,3]]],
 ['W',7,[[3,0],[2,0],[2,1],[1,1],[0,1],[0,2],[1,2],[1,3],[1,4],[2,4],[3,4],[4,4],[4,3],[3,3]]],
];
const rotate=m=>((m<<1)&15)|(m>>3);
export function makeRuneBoard(i){
 const [side,n,route]=routes[i];
 const entrance='NESW'.indexOf(side), center=(n*n-1)/2, start=route[0][0]*n+route[0][1];
 const live=Array.from({length:n*n},(_,j)=>[3,5,6,10,9,12][(j*j+3*j+i*3)%6]);
 const edge=(a,b)=>D.findIndex(([r,c])=>b[0]===a[0]+r&&b[1]===a[1]+c);
 for(let k=0;k<route.length-1;k++){
   const p=route[k], a=k?edge(p,route[k-1]):entrance,b=edge(p,route[k+1]);
   live[p[0]*n+p[1]]=(1<<a)|(1<<b);
 }
 live[center]=15;
 const pieces=live.map((m,j)=>{if(j===center)return m;let turns=1+(j*7+i)%3;while(turns--)m=rotate(m);return m;});
 return { side,n,center,start,entrance,pieces,solution:live };
}
export function traceRuneBall({n,center,start,entrance,pieces}){
 const seen=new Set();let j=start, input=entrance;
 while(j!==center){
   if(seen.has(j)||!(pieces[j]&(1<<input)))return null;
   seen.add(j);
   const out=D.findIndex((_,k)=>k!==input&&(pieces[j]&(1<<k)));
   if(out<0)return null;
   const r=Math.floor(j/n)+D[out][0],c=j%n+D[out][1];
   if(r<0||c<0||r>=n||c>=n)return null;
   j=r*n+c;input=(out+2)%4;
 }
 return [...seen,center];
}
export function openRuneFocusMaze({onComplete,onClose}={}){
 const dialog=document.createElement('dialog');
 dialog.dataset.runeFocusMaze='true';
 dialog.setAttribute('aria-label','Rune focus maze');
 dialog.style.cssText='color:#fff0c4;background:#192c33;border:1px solid #c9aa67;border-radius:1rem;padding:1rem;width:min(25rem,92vw);max-height:90dvh;overflow:auto;text-align:center;';
 dialog.innerHTML='<h2 style="margin:.15em 0">Rune Focus</h2><p role="status"></p><div style="position:relative;display:grid;gap:2px;margin:auto;max-width:min(100%,49dvh)"></div><p style="font-size:.82rem">Turn the pieces to guide the light to the center.<br>D-pad or arrows: Move · A or Enter: Turn · B: Close</p><button type="button">Reset</button> <button type="button">Close</button>';
 const status=dialog.querySelector('p'), grid=dialog.querySelector('div'), [reset,exit]=dialog.querySelectorAll('button');
 let stage=0, board, buttons, dot, busy=false, closed=false, generation=0, frame, prev=[];
 function close(){
  if(closed)return;
  closed=true;generation++;cancelAnimationFrame(frame);dialog.close();dialog.remove();onClose?.();
 }
 function paint(j){
  const button=buttons[j], m=board.pieces[j];
  const cardinal=['north','east','south','west'];
  button.setAttribute('aria-label',j===board.center?'Center':(j===board.start?'Entrance, ':'')+'row '+(1+Math.floor(j/board.n))+', column '+(1+j%board.n)+': '+cardinal.filter((_,k)=>m&(1<<k)).join(' to '));
  const segments=['M16 16V0','M16 16H32','M16 16V32','M16 16H0'];
  button.innerHTML='<svg aria-hidden="true" viewBox="0 0 32 32" style="display:block;width:100%;height:100%;pointer-events:none">'+(j===board.center?'<circle cx="16" cy="16" r="9" fill="#151e20" stroke="#e4c679" stroke-width="2"/>':'<path d="'+segments.filter((_,k)=>m&(1<<k)).join(' ')+'" stroke="#e0be75" stroke-width="5"/><circle cx="16" cy="16" r="3" fill="#e0be75"/>')+(j===board.start?'<circle cx="'+[16,29,16,3][board.entrance]+'" cy="'+[3,16,29,16][board.entrance]+'" r="3" fill="#caffff"/>':'')+'</svg>';
 }
 function render(){
  generation++;busy=false;reset.disabled=false;
  board=makeRuneBoard(stage);
  status.textContent='Light '+(stage+1)+' of 4 · '+({N:'North',E:'East',S:'South',W:'West'}[board.side]);
  grid.replaceChildren();grid.style.gridTemplateColumns='repeat('+board.n+',minmax(0,1fr))';
  buttons=board.pieces.map((_,j)=>{
   const b=document.createElement('button');b.type='button';
   b.style.cssText='padding:0;aspect-ratio:1;border:1px solid #66848a;border-radius:.18rem;background:'+(j===board.start?'#346c70':'#274149')+';outline-offset:-3px;color:white;';
   b.addEventListener('click',()=>turn(j));grid.append(b);return b;
  });
  buttons.forEach((_,j)=>paint(j)); buttons[board.start].focus();
 }
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 async function animate(path){
  busy=true;const active=++generation;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  status.textContent='The light is moving…';
  dot=document.createElement('span');
  dot.style.cssText='pointer-events:none;position:absolute;width:.76rem;height:.76rem;background:#d8fffd;border-radius:50%;box-shadow:0 0 .9rem .32rem #9ff8ed;z-index:2;transform:translate(-50%,-50%);';
  grid.append(dot);
  for(let k=0;k<path.length;k++){
   if(active!==generation)return;
   const b=buttons[path[k]];
   dot.style.left=(b.offsetLeft+b.offsetWidth/2)+'px';dot.style.top=(b.offsetTop+b.offsetHeight/2)+'px';
   if(k===0){await sleep(reduced?0:85);dot.style.transition=reduced?'none':'left 110ms linear, top 110ms linear';}
   else await sleep(reduced?0:113);
  }
  if(active!==generation)return;
  dot.style.transition=reduced?'none':'transform 580ms ease-in, opacity 580ms ease-in';
  dot.style.transform='translate(-50%,-50%) scale(.04)';dot.style.opacity='0';
  await sleep(reduced?0:600);
  if(active!==generation)return;
  if(stage<3){stage++;render();}
  else{
   reset.disabled=true;
   buttons[board.center].style.boxShadow='inset 0 0 1rem #a0faed, 0 0 .7rem #a0faed';
   status.textContent='The focus awakens.';
   await sleep(700);
   if(active!==generation)return;
   close();onComplete?.();
  }
 }
 function turn(j){
  if(busy||j===board.center)return;
  board.pieces[j]=rotate(board.pieces[j]);paint(j);
  const path=traceRuneBall(board);
  if(path)void animate(path);
 }
 function move(dr,dc){
  const j=buttons.indexOf(document.activeElement);
  if(j<0){buttons[board.start].focus();return;}
  if(dr===1&&Math.floor(j/board.n)===board.n-1){(reset.disabled?exit:reset).focus();return;}
  const r=Math.max(0,Math.min(board.n-1,Math.floor(j/board.n)+dr));
  const c=Math.max(0,Math.min(board.n-1,j%board.n+dc));buttons[r*board.n+c].focus();
 }
 function nav(dr,dc){
  const el=document.activeElement;
  if(el===reset||el===exit){
   if(dr<0)buttons[board.n*(board.n-1)+Math.floor(board.n/2)].focus();
   if(dc&&(!reset.disabled||dc>0))(dc<0?reset:exit).focus();
  }else move(dr,dc);
 }
 dialog.addEventListener('keydown',e=>{
  const d=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key);
  if(d>=0){e.preventDefault();nav(...D[d]);}
  e.stopPropagation();
 });
 dialog.addEventListener('close',close,{once:true});
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 reset.addEventListener('click',()=>{stage=0;render();});
 exit.addEventListener('click',close);
 function poll(){
  const p=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected&&p.mapping==='standard');
  const now=[0,1,12,15,13,14].map(k=>Boolean(p?.buttons[k]?.pressed));
  const hit=k=>now[k]&&!prev[k];
  if(prev.length){
   if(hit(1)){close();return;}
   if(hit(0))document.activeElement?.click();
   D.forEach((d,i)=>{if(hit(i+2))nav(...d);});
  }
  prev=now;if(!closed)frame=requestAnimationFrame(poll);
 }
 document.body.append(dialog); dialog.showModal();render();frame=requestAnimationFrame(poll);
 return close;
}

