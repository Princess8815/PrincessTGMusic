import {TAU, PITCH, SECTORS, WALL, BALL, EDGES, DT, polar as at, makeRuneBoard, mazeShapes,
 plateAngle, portWindows, seamWalls, stepRuneBall, turnRuneRing} from './rune-focus-board.js';
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const names=['Outer','Middle','Center'];
const portColors=['#86ded2','#e6b881','#d3afef'];
const portSigns=['●','◆','▲'];
const svgNS='http://www.w3.org/2000/svg';
const svg=(tag,attrs={})=>{
 const node=document.createElementNS(svgNS,tag);
 for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
 return node;
};
function strokePath(shapes){
 return shapes.map(({line,r,a,b})=>{
  if(line)return 'M'+line.slice(0,2).join(' ')+' L'+line.slice(2).join(' ');
  const span=b-a;
  if(span>TAU-.00001)return 'M'+at(r,a).join(' ')+' A'+r+' '+r+' 0 1 1 '+at(r,a+Math.PI).join(' ')+' A'+r+' '+r+' 0 1 1 '+at(r,a).join(' ');
  return 'M'+at(r,a).join(' ')+' A'+r+' '+r+' 0 '+(span>Math.PI?1:0)+' 1 '+at(r,b).join(' ');
 }).join(' ');
}
const stick=(x=0,y=0,dead=.15)=>{
 const d=Math.hypot(x,y);
 if(d<=dead)return [0,0];
 const m=clamp((d-dead)/(1-dead),0,1)/d;
 return [x*m,y*m];
};
export function openRuneFocusMaze({onComplete,onClose}={}){
 const dialog=document.createElement('dialog');
 dialog.dataset.runeFocusMaze='true';
 dialog.setAttribute('aria-label','Rune Focus tilt maze');
 dialog.style.cssText='color:#fff0c4;background:#172830;border:1px solid #bc9d62;border-radius:1rem;padding:clamp(.62rem,2vw,1rem);width:min(37rem,95vw);box-sizing:border-box;max-height:96dvh;overflow:auto;text-align:center;';
 dialog.innerHTML=`
 <style>
 dialog[data-rune-focus-maze]::backdrop{background:#071015b8}
 dialog[data-rune-focus-maze] h2{margin:0;font-size:1.38rem}
 dialog[data-rune-focus-maze] p{margin:.4rem 0;line-height:1.3}
 dialog[data-rune-focus-maze] button{color:#fff5d5;background:#253d45;border:1px solid #9eadab;border-radius:.35rem;padding:.33rem .62rem;min-height:2.15rem;font:inherit;cursor:pointer}
 dialog[data-rune-focus-maze] button:focus-visible{outline:3px solid #fded84;outline-offset:2px}
 dialog[data-rune-focus-maze] .rune-dial{display:block;width:min(100%,57dvh,29rem);height:auto;margin:auto;overflow:visible;transform-origin:center}
 dialog[data-rune-focus-maze] [data-wheel-actions]{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.48rem}
 dialog[data-rune-focus-maze] [data-tilt-pad]{display:grid;place-items:center;width:2.85rem;height:2.85rem;padding:0;border-radius:50%;touch-action:none;user-select:none;color:#bafcf1;background:radial-gradient(circle,#345c65,#152c38)}
 </style>
 <h2>Rune Focus</h2><p data-stage role="status"></p><div data-dial></div>
 <p data-rune-selected aria-live="polite" style="font-weight:700;color:#fff096"></p>
 <div data-wheel-actions>
 <button type="button" data-turn="-1" aria-label="Rotate selected ring counterclockwise">↶ Turn</button>
 <button type="button" data-turn="1" aria-label="Rotate selected ring clockwise">Turn ↷</button>
 <button type="button" data-tilt-pad aria-label="Drag to tilt board, or use W A S D">⤢</button>
 <button type="button" data-reset>Reset</button><button type="button" data-exit>Close</button>
 </div>
 <p style="font-size:.79rem;color:#dbebea">Match the gate symbols. The ball holds still when you stop tilting.<br>
 Left stick: Select · LB / RB: Turn · Right stick or D-pad: Tilt · Y: Reset · B: Close<br>
 Arrows: Select · Q / E: Turn · WASD: Tilt · Touch: Tap a ring, drag ⤢ to tilt</p>`;
 const status=dialog.querySelector('[data-stage]'),label=dialog.querySelector('[data-rune-selected]');
 const pad=dialog.querySelector('[data-tilt-pad]'),holder=dialog.querySelector('[data-dial]');
 const reset=dialog.querySelector('[data-reset]');
 const dial=svg('svg',{class:'rune-dial',viewBox:'-222 -222 444 444','aria-label':'Circular stone labyrinth'});
 holder.append(dial);
 let stage=0, selected=0, board, ringEls, seams, marble, well, arrow, frame, closed=false, last=null, accumulator=0, turning=null;
 let prev=[], priorPad, lastNav=0, sinkAt=null, pointer=null, touch=[0,0], warning=0;
 const keys=new Set(), clearInput=()=>{keys.clear();pointer=null;touch=[0,0];}, reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 function close(){
  if(closed)return;
  closed=true;cancelAnimationFrame(frame);window.removeEventListener('blur',clearInput);
  if(dialog.open)dialog.close();
  dialog.remove();onClose?.();
 }
 function select(i){
  warning=0;
  selected=clamp(i,0,board.rings.length-1);
  ringEls.forEach(({glow,path,hit,band},j)=>{
   const on=j===selected;
   glow.setAttribute('opacity',on?'1':'0');
   band.setAttribute('opacity',on?'.67':'.28');
   path.setAttribute('stroke',on?'#fff0ab':'#9db6b1');
   hit.setAttribute('aria-pressed',String(on));
  });
  const {turn,stops}=board.rings[selected];
  label.textContent=names[selected]+' ring selected · Stop '+(turn+1)+' of '+stops;
 }
 function turn(direction,now=performance.now()){
  if(board.sunk||turning)return;
  const before=plateAngle(board,selected);
  if(!turnRuneRing(board,selected,direction)){
   warning=now+1850;
   label.textContent='The ball is blocking this turn. Roll it clear or turn another ring.';
   return;
  }
  const delta=(direction<0?-1:1)*TAU/board.rings[selected].stops;
  if(!reduced)turning={index:selected,before,delta,start:now};
  else redraw();
  select(selected);
 }
 function redraw(){
  const shapes=mazeShapes(board);
  for(let i=0;i<ringEls.length;i++){
   const {group,stone,path,glow,marks}=ringEls[i];
   group.removeAttribute('transform');
   const d=strokePath(shapes[i].plate);
   path.setAttribute('d',d);glow.setAttribute('d',d);
   const ring=board.rings[i],base=plateAngle(board,i);
   const filled=[];
   for(let lane=0;lane<2;lane++)for(let j=0;j<SECTORS;j++){
    if(ring.occupied.has(j+lane*SECTORS))continue;
    const a=base+(j-.5)*PITCH,b=a+PITCH, hi=lane?ring.mid:ring.outer,lo=lane?ring.inner:ring.mid;
    filled.push('M'+at(hi,a).join(' ')+' A'+hi+' '+hi+' 0 0 1 '+at(hi,b).join(' ')+' L'+at(lo,b).join(' ')+' A'+lo+' '+lo+' 0 0 0 '+at(lo,a).join(' ')+' Z');
   }
   stone.setAttribute('d',filled.join(' '));
   marks.replaceChildren();
   for(const side of ['inward','outward'])for(const p of portWindows(board,i,side)){
    const r=side==='inward'?board.rings[i].inner+9:board.rings[i].outer-9,[x,y]=at(r,p.center);
    const sign=svg('text',{x,y,fill:portColors[p.key],'font-size':10,'font-family':'system-ui','font-weight':800,'text-anchor':'middle','dominant-baseline':'central'});
    sign.textContent=portSigns[p.key];marks.append(sign);
   }
   seams[i].setAttribute('d',strokePath(shapes[i].seam));
  }
 }
 function render(){
  board=makeRuneBoard(stage);sinkAt=null;accumulator=0;lastNav=0;turning=null;
  reset.disabled=false;
  dial.replaceChildren();
  const defs=svg('defs');
  const gradient=(id,stops)=>{
   const g=svg('radialGradient',{id,cx:'34%',cy:'32%'});
   for(const [offset,color] of stops)g.append(svg('stop',{offset,'stop-color':color}));
   defs.append(g);
  };
  gradient('rf-ground',[['0%','#253b42'],['72%','#172d33'],['100%','#142329']]);
  gradient('rf-ball',[['0%','#fff'],['37%','#c2fff1'],['77%','#54d6ce'],['100%','#2a737c']]);
  const texture=svg('pattern',{id:'rf-grain',width:11,height:11,patternUnits:'userSpaceOnUse'});
  texture.append(svg('circle',{cx:3,cy:7,r:.75,fill:'#b7d4cd',opacity:.19}));
  defs.append(texture);dial.append(defs);
  const floor=svg('circle',{r:212,fill:'url(#rf-ground)',stroke:'#987d4a','stroke-width':4});
  dial.append(floor,svg('circle',{r:200,fill:'url(#rf-grain)',stroke:'#dbc994','stroke-width':4}));
  for(let i=0;i<32;i++){
   const p=at(204,i*TAU/32),q=at(i%8===0?213:209,i*TAU/32);
   dial.append(svg('line',{x1:p[0],y1:p[1],x2:q[0],y2:q[1],stroke:i%8===0?'#f2ce89':'#927d58','stroke-width':i%8===0?2.5:1.4}));
  }
  const start=at(187,board.base);
  dial.append(svg('circle',{cx:start[0],cy:start[1],r:7,fill:'none',stroke:'#7abdb1','stroke-dasharray':'2 3'}));
  well=svg('circle',{r:14,fill:'#0a151b',stroke:'#77b8ae','stroke-width':3});
  dial.append(svg('circle',{r:21,fill:'#142227',stroke:'#907c57','stroke-width':2}),well);
  ringEls=board.rings.map((r,j)=>{
   const group=svg('g',{'pointer-events':'none'});
   const band=svg('circle',{r:r.mid,fill:'none',stroke:j===0?'#3b4d42':j===1?'#34545a':'#37525e','stroke-width':r.outer-r.inner-2});
   const stone=svg('path',{fill:'#17272d',opacity:.9});
   const glow=svg('path',{fill:'none',stroke:'#d8ae48','stroke-width':WALL+4,'stroke-linecap':'round','stroke-linejoin':'round',opacity:0});
   const path=svg('path',{fill:'none',stroke:'#9db6b1','stroke-width':WALL,'stroke-linecap':'round','stroke-linejoin':'round'});
   const marks=svg('g');
   const hit=svg('circle',{r:r.mid,fill:'none',stroke:'transparent','stroke-width':r.outer-r.inner-1,role:'button',tabindex:'0','aria-label':'Select '+names[j]+' ring',style:'cursor:pointer;'});
   hit.addEventListener('click',()=>select(j));hit.addEventListener('focus',()=>select(j));
   hit.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(j);}});
   dial.append(band,group);
   group.append(stone,glow,path,marks);
   return {group,stone,glow,path,marks,hit,band};
  });
  // Draw shared shutters above both plates. Gate symbols on the two faces show
  // which openings can connect; a seam only has a gap once they actually overlap.
  seams=EDGES.slice(1).map(()=>svg('path',{fill:'none',stroke:'#62817e','stroke-width':WALL,'stroke-linecap':'round','pointer-events':'none'}));
  dial.append(...seams,...ringEls.map(r=>r.hit));
  arrow=svg('path',{fill:'none',stroke:'#97e1da','stroke-width':2,'stroke-linecap':'round',opacity:0,'pointer-events':'none'});
  marble=svg('circle',{r:BALL+2,fill:'url(#rf-ball)',stroke:'#d9ffff','stroke-width':1,'pointer-events':'none'});
  dial.append(arrow,marble);
  status.textContent='Ball '+(stage+1)+' of 4 · '+board.side;
  redraw();select(0);
  paint(0,0,1);
 }
 function paint(tx,ty,scale){
  const {x,y}=board.ball;
  marble.setAttribute('cx',x);marble.setAttribute('cy',y);marble.setAttribute('r',Math.max(.1,(BALL+1.35)*scale));
  marble.setAttribute('opacity',Math.min(1,scale*2));
  const power=Math.hypot(tx,ty);
  if(power>.025){
   const a=Math.atan2(ty,tx),end=at(188,a),start=at(177-15*power,a);
   const tip1=[end[0]+7*Math.cos(a+2.5),end[1]+7*Math.sin(a+2.5)],tip2=[end[0]+7*Math.cos(a-2.5),end[1]+7*Math.sin(a-2.5)];
   arrow.setAttribute('d','M'+start.join(' ')+' L'+end.join(' ')+' M'+tip1.join(' ')+' L'+end.join(' ')+' L'+tip2.join(' '));
  }
  arrow.setAttribute('opacity',power>.025?'0.85':'0');
  if(!reduced)dial.style.transform='perspective(520px) rotateX('+(-ty*15)+'deg) rotateY('+(tx*15)+'deg)';
 }
 function restart(){stage=0;render();}
 dialog.addEventListener('keydown',e=>{
  e.stopPropagation();
  const key=e.key.toLowerCase(), controls=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','q','e','r','escape'];
  if(!controls.includes(key))return;
  e.preventDefault();
  keys.add(key);
  if(e.repeat)return;
  if(key==='q'||key==='e')turn(key==='e'?1:-1);
  if(key.startsWith('arrow'))select(selected+(['arrowdown','arrowright'].includes(key)?1:-1));
  if(key==='r')restart();
  if(key==='escape')close();
 });
 dialog.addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());e.stopPropagation();});
 dialog.addEventListener('close',close,{once:true});
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 for(const b of dialog.querySelectorAll('[data-turn]'))b.addEventListener('click',()=>turn(Number(b.dataset.turn)));
 reset.addEventListener('click',restart);
 dialog.querySelector('[data-exit]').addEventListener('click',close);
 function steer(e){
  if(e.pointerId!==pointer)return;
  const rect=pad.getBoundingClientRect();
  touch=stick((e.clientX-rect.left-rect.width/2)/23,(e.clientY-rect.top-rect.height/2)/23,.1);
 }
 pad.addEventListener('pointerdown',e=>{if(pointer!==null)return;pointer=e.pointerId;pad.setPointerCapture(pointer);steer(e);});
 pad.addEventListener('pointermove',steer);
 for(const name of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(name,e=>{if(e.pointerId===pointer){pointer=null;touch=[0,0];}});
 function poll(now){
  if(closed)return;
  let p;
  try{p=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected&&p.mapping==='standard');}catch{}
  const pressed=k=>Boolean(p?.buttons[k]?.pressed||p?.buttons[k]?.value>.55);
  const current=[0,1,2,3,4,5].map(pressed);
  const hit=k=>priorPad===p?.index&&prev.length&&current[k]&&!prev[k];
  if(hit(1)){close();return;}
  if(hit(3))restart();
  const lx=p?.axes[0]||0,ly=p?.axes[1]||0,axis=Math.abs(lx)>Math.abs(ly)?lx:ly;
  if(Math.abs(axis)<.35)lastNav=0;
  else if(Math.abs(axis)>.62&&lastNav!==Math.sign(axis)){lastNav=Math.sign(axis);select(selected+lastNav);}
  if(hit(4))turn(-1,now);if(hit(5))turn(1,now);
  priorPad=p?.index;prev=current;
  const kx=Number(keys.has('d'))-Number(keys.has('a')),ky=Number(keys.has('s'))-Number(keys.has('w'));
  let [tx,ty]=stick(p?.axes[2],p?.axes[3]);
  const px=Number(pressed(15))-Number(pressed(14)),py=Number(pressed(13))-Number(pressed(12));
  if(px||py)[tx,ty]=stick(px,py,0);
  if(kx||ky)[tx,ty]=stick(kx,ky,0);
  if(pointer!==null)[tx,ty]=touch;
  accumulator+=last===null?0:Math.min(.045,(now-last)/1000);last=now;
  if(turning){
   const {index,before,delta,start}=turning,t=clamp((now-start)/145,0,1);
   if(t===1){turning=null;redraw();}
   else{
    const f=t*t*(3-2*t),a=before+delta*f;
    ringEls[index].group.setAttribute('transform','rotate('+(delta*f*180/Math.PI)+')');
    seams[index].setAttribute('d',strokePath(seamWalls(board,index,index,a)));
    if(index)seams[index-1].setAttribute('d',strokePath(seamWalls(board,index-1,index,a)));
   }
   accumulator=0;tx=ty=0;
  }
  while(accumulator>=DT){stepRuneBall(board,tx,ty);accumulator-=DT;}
  if(board.sunk){
   if(sinkAt===null){
    sinkAt=now;well.setAttribute('fill','#66d8c7');
    status.textContent=stage===3?'The focus awakens.':'The ball drops into the focus…';
   }
   const t=clamp((now-sinkAt)/(reduced?180:650),0,1);
   if(t===1){
    if(stage===3){close();onComplete?.();return;}
    stage++;render();
   }else{
    paint(0,0,1-t); marble.setAttribute('cx',board.ball.x*(1-t));marble.setAttribute('cy',board.ball.y*(1-t));
   }
  }else paint(tx,ty,1);
  if(warning&&now>warning)select(selected);
  frame=requestAnimationFrame(poll);
 }
 window.addEventListener('blur',clearInput);document.body.append(dialog);dialog.showModal();render();frame=requestAnimationFrame(poll);
 return close;
}
