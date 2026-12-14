import {TAU, WALL, BALL, EDGES, DT, GROOVE, polar as at, makeRuneBoard, grooveCuts, grooveBridges, mazeShapes,
 plateAngle, portWindows, stepRuneBall, turnRuneRing} from './rune-focus-board.js';
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const names=['Outer','Middle','Center'];
const portColors=['#86ded2','#e6b881','#d3afef','#9bc9fa','#f2a0b2'];
const portSigns=['●','◆','▲','■','✚'];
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
export function openRuneFocusMaze({onComplete,onClose,canSkip=()=>false}={}){
 const dialog=document.createElement('dialog');
 dialog.dataset.runeFocusMaze='true';
 dialog.setAttribute('aria-label','Rune Focus tilt maze');
 dialog.style.cssText='color:#fff0c4;background:#172830;border:1px solid #bc9d62;border-radius:1rem;padding:clamp(.62rem,2vw,1rem);width:min(37rem,95vw);box-sizing:border-box;max-height:96dvh;overflow:auto;text-align:center;';
 dialog.innerHTML=`
 <style>
 dialog[data-rune-focus-maze]::backdrop{background:#071015b8}
 dialog[data-rune-focus-maze] [data-stage]{position:absolute;width:1px;height:1px;clip-path:inset(50%);margin:0;overflow:hidden;white-space:nowrap}
 dialog[data-rune-focus-maze] p{margin:.4rem 0;line-height:1.3}
 dialog[data-rune-focus-maze] button{color:#fff5d5;background:#253d45;border:1px solid #9eadab;border-radius:.35rem;padding:.33rem .62rem;min-height:2.15rem;font:inherit;cursor:pointer}
 dialog[data-rune-focus-maze] button:focus-visible{outline:3px solid #fded84;outline-offset:2px}
 dialog[data-rune-focus-maze] .rune-dial{display:block;width:min(100%,68dvh,32rem);height:auto;margin:auto;overflow:visible;transform-origin:center}
 dialog[data-rune-focus-maze] [data-wheel-actions]{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.48rem}
 dialog[data-rune-focus-maze] [data-tilt-pad]{display:grid;place-items:center;width:2.85rem;height:2.85rem;padding:0;border-radius:50%;touch-action:none;user-select:none;color:#bafcf1;background:radial-gradient(circle,#345c65,#152c38)}
 </style>
 <p data-stage role="status"></p><div data-dial></div>
 <div data-wheel-actions>
 <button type="button" data-turn="-1" aria-label="Rotate selected ring counterclockwise">↶</button>
 <button type="button" data-turn="1" aria-label="Rotate selected ring clockwise">↷</button>
 <button type="button" data-tilt-pad title="Drag to tilt" aria-label="Drag to tilt board, or use W A S D">⤢</button>
 <button type="button" data-reset>Reset</button><button type="button" data-exit>Close</button>
 </div>
 <p style="font-size:.79rem;color:#dbebea"> Left stick: Select · LB/RB: Turn · Right stick/D-pad: Tilt · Y: ${canSkip()?'Skip':'Reset'} · B: Close<br>
 Arrows: Select · Q/E: Turn · WASD: Tilt</p>`;
 const status=dialog.querySelector('[data-stage]');
 const pad=dialog.querySelector('[data-tilt-pad]'),holder=dialog.querySelector('[data-dial]');
 const reset=dialog.querySelector('[data-reset]');
 const dial=svg('svg',{class:'rune-dial',viewBox:'-222 -222 444 444','aria-label':'Circular stone labyrinth'});
 holder.append(dial);
 let stage=0, selected=0, board, ringEls, seams, bridges, marble, well, arrow, frame, closed=false, last=null, accumulator=0, turning=null;
 const queuedTurns=[];
 let prev=[], priorPad, lastNav=0, sinkAt=null, pointer=null, touch=[0,0], heldTurn=0, repeatAt=0;
 const keys=new Set(), clearInput=()=>{keys.clear();pointer=null;touch=[0,0];}, reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 function close(){
  if(closed)return;
  closed=true;cancelAnimationFrame(frame);window.removeEventListener('blur',clearInput);
  if(dialog.open)dialog.close();
  dialog.remove();onClose?.();
 }
 function select(i){
  selected=clamp(i,0,board.rings.length-1);
  ringEls.forEach(({selection,hit,band},j)=>{
   const on=j===selected;
   selection.setAttribute('opacity',on?'1':'0');
   band.setAttribute('stroke',on?'url(#rf-gold-stone)':'url(#rf-stone)');
   hit.setAttribute('aria-pressed',String(on));
  });
 }
 function turn(direction,now=performance.now(),index=selected){
  if(board.sunk)return;
  if(turning){queuedTurns.push({direction,index});return;}
  if(!turnRuneRing(board,index,direction))return;
  const motion=board.motion;
  const seating=Math.hypot(motion.start.x-motion.seated.x,motion.start.y-motion.seated.y)>.1?65:0;
  if(!reduced)turning={...motion,index,start:now,from:motion.start,seating,
   time:115+Math.min(90,Math.abs(motion.delta)*65)};
  else redraw();
 }
 function redraw(){
  const shapes=mazeShapes(board);
  for(let i=0;i<ringEls.length;i++){
   const {group,cut,bevel,marks,gearing}=ringEls[i];
   group.removeAttribute('transform');marks.removeAttribute('transform');
   const etched=strokePath(grooveCuts(board,i));
   cut.setAttribute('d',etched);bevel.setAttribute('d',etched);
   const connecting=strokePath(grooveBridges(board,i));
   for(const path of bridges[i]){path.setAttribute('d',connecting);path.removeAttribute('opacity');}
   const ring=board.rings[i],base=plateAngle(board,i);
   const dents=[];
   for(let j=0;j<ring.stops;j++){
    const a=base+j*TAU/ring.stops;
    dents.push('M'+at(ring.outer-2,a).join(' ')+' L'+at(ring.outer-(j===0?6:3.4),a).join(' '));
   }
   gearing.setAttribute('d',dents.join(' '));
   marks.replaceChildren();
   for(const side of ['inward','outward'])for(const p of portWindows(board,i,side)){
    const r=side==='inward'?ring.inner+8:ring.outer-8,[x,y]=at(r,p.center);
    const sign=svg('text',{x,y,fill:portColors[p.key],'font-size':8.5,'font-family':'system-ui','font-weight':800,'text-anchor':'middle','dominant-baseline':'central'});
    sign.textContent=portSigns[p.key];marks.append(sign);
   }
   seams[i].setAttribute('d',strokePath(shapes[i].seam));
  }
 }
 function render(){
  board=makeRuneBoard(stage);sinkAt=null;accumulator=0;lastNav=0;turning=null;queuedTurns.length=0;heldTurn=0;repeatAt=0;
  reset.disabled=false;
  dial.replaceChildren();
  const defs=svg('defs');
  const gradient=(id,stops)=>{
   const g=svg('radialGradient',{id,cx:'34%',cy:'32%'});
   for(const [offset,color] of stops)g.append(svg('stop',{offset,'stop-color':color}));
   defs.append(g);
  };
  gradient('rf-ground',[['0%','#645d4e'],['74%','#3d3a32'],['100%','#211e19']]);
  gradient('rf-stone',[['0%','#ada484'],['54%','#8f876c'],['100%','#706b54']]);
  gradient('rf-gold-stone',[['0%','#d0b47a'],['56%','#b5a376'],['100%','#938158']]);
  gradient('rf-groove',[['0%','#34484b'],['58%','#263a3b'],['100%','#1e2e30']]);
  gradient('rf-ball',[['0%','#fff'],['37%','#c2fff1'],['77%','#54d6ce'],['100%','#2a737c']]);
  const texture=svg('pattern',{id:'rf-grain',width:43,height:37,patternUnits:'userSpaceOnUse'});
  texture.append(svg('path',{d:'M3 5h11m15 4h3m-20 11h5m14 10h7m-32 4h3',stroke:'#29261a','stroke-width':.45,opacity:.32}));
  defs.append(texture);dial.append(defs);
  const floor=svg('circle',{r:212,fill:'url(#rf-ground)',stroke:'#987d4a','stroke-width':4});
  dial.append(floor,svg('circle',{r:205,fill:'none',stroke:'#bead78','stroke-width':2}));
  for(let i=0;i<32;i++){
   const p=at(204,i*TAU/32),q=at(i%8===0?213:209,i*TAU/32);
   dial.append(svg('line',{x1:p[0],y1:p[1],x2:q[0],y2:q[1],stroke:i%8===0?'#f2ce89':'#927d58','stroke-width':i%8===0?2.5:1.4}));
  }
  const start=at((EDGES[0]+(EDGES[0]+EDGES[1])/2)/2,board.base);
  well=svg('circle',{r:14,fill:'#0a151b',stroke:'#77b8ae','stroke-width':3});
  dial.append(svg('circle',{r:21,fill:'#142227',stroke:'#907c57','stroke-width':2}),well);
  ringEls=board.rings.map((r,j)=>{
   const group=svg('g',{'pointer-events':'none'});
   const band=svg('circle',{r:r.mid,fill:'none',stroke:'url(#rf-stone)','stroke-width':r.outer-r.inner});
   const grain=svg('circle',{r:r.mid,fill:'none',stroke:'url(#rf-grain)','stroke-width':r.outer-r.inner});
   const selection=svg('circle',{r:r.outer-2.8,fill:'none',stroke:'#ffdc83','stroke-width':2.1,opacity:0});
   const bevel=svg('path',{fill:'none',stroke:'#473d2b','stroke-width':GROOVE+3,'stroke-linecap':'round','stroke-linejoin':'round'});
   const cut=svg('path',{fill:'none',stroke:'url(#rf-groove)','stroke-width':GROOVE,'stroke-linecap':'round','stroke-linejoin':'round'});
   const clip=svg('clipPath',{id:'rf-ring-clip-'+j});
   // A clip uses a filled annulus, so each groove ends flush at its own rim.
   const annulus='M'+r.outer+' 0 A'+r.outer+' '+r.outer+' 0 1 1 '+(-r.outer)+' 0 A'+r.outer+' '+r.outer+' 0 1 1 '+r.outer+' 0 M'+r.inner+' 0 A'+r.inner+' '+r.inner+' 0 1 0 '+(-r.inner)+' 0 A'+r.inner+' '+r.inner+' 0 1 0 '+r.inner+' 0';
   clip.replaceChildren(svg('path',{d:annulus,'clip-rule':'evenodd'}));defs.append(clip);
   const cutLayer=svg('g',{'clip-path':'url(#rf-ring-clip-'+j+')'});
   cutLayer.append(bevel,cut);
   const gearing=svg('path',{fill:'none',stroke:'#473c26','stroke-width':1,opacity:.7});
   const marks=svg('g',{'pointer-events':'none'});
   const hit=svg('circle',{r:r.mid,fill:'none',stroke:'transparent','stroke-width':r.outer-r.inner-1,role:'button',tabindex:'0','aria-label':'Select '+names[j]+' ring',style:'cursor:pointer;'});
   hit.addEventListener('click',()=>select(j));hit.addEventListener('focus',()=>select(j));
   hit.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(j);}});
   group.append(band,grain,cutLayer,gearing);
   dial.append(group);
   return {group,cut,bevel,marks,gearing,hit,band,selection};
  });
  // These are solid seams until their actual carved exits meet. The same arcs
  // close the gap in the collision model.
  seams=EDGES.slice(1).map(()=>svg('path',{fill:'none',stroke:'#7b7259','stroke-width':WALL,'pointer-events':'none'}));
  bridges=EDGES.slice(1).map(()=>{
   const edge=svg('path',{fill:'none',stroke:'#473d2b','stroke-width':GROOVE+3,'stroke-linecap':'round','stroke-linejoin':'round'});
   const groove=svg('path',{fill:'none',stroke:'url(#rf-groove)','stroke-width':GROOVE,'stroke-linecap':'round','stroke-linejoin':'round'});
   return [edge,groove];
  });
  dial.append(...bridges.flat(),...seams,well);
  // Port marks stay visible above the closed seam and its connecting groove.
  for(const r of ringEls)dial.append(r.marks);
  dial.append(svg('circle',{r:201,fill:'none',stroke:'#6e5a3b','stroke-width':WALL}));
  dial.append(...ringEls.map(r=>r.selection));
  dial.append(svg('circle',{cx:start[0],cy:start[1],r:5.7,fill:'none',stroke:'#6ba69b','stroke-dasharray':'1.4 2.2'}));
  dial.append(...ringEls.map(r=>r.hit));
  arrow=svg('path',{fill:'none',stroke:'#97e1da','stroke-width':2,'stroke-linecap':'round',opacity:0,'pointer-events':'none'});
  marble=svg('circle',{r:BALL+2,fill:'url(#rf-ball)',stroke:'#d9ffff','stroke-width':1,'pointer-events':'none'});
  dial.append(arrow,marble);
  status.textContent='Ball '+(stage+1)+' of 4 · '+board.side;
  redraw();select(0);
  paint(0,0,1);
 }
 function paint(tx,ty,scale,position=board.ball){
  const {x,y}=position;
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
  const key=e.key.toLowerCase(), controls=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','q','e','r','y','escape'];
  if(!controls.includes(key))return;
  e.preventDefault();
  keys.add(key);
  if(e.repeat)return;
  if(key==='q'||key==='e')turn(key==='e'?1:-1);
  if(key.startsWith('arrow'))select(selected+(['arrowdown','arrowright'].includes(key)?1:-1));
  if(key==='r')restart();
  if(key==='y'&&canSkip()){close();onComplete?.();}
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
  if(hit(3)){if(canSkip()){close();onComplete?.();return;}restart();}
  const lx=p?.axes[0]||0,ly=p?.axes[1]||0,axis=Math.abs(lx)>Math.abs(ly)?lx:ly;
  if(Math.abs(axis)<.35)lastNav=0;
  else if(Math.abs(axis)>.62&&lastNav!==Math.sign(axis)){lastNav=Math.sign(axis);select(selected+lastNav);}
  const shoulder=Number(current[5])-Number(current[4]);
  if(heldTurn!==shoulder){
   heldTurn=shoulder;repeatAt=now+320;
   if((shoulder<0&&hit(4))||(shoulder>0&&hit(5)))turn(shoulder,now);
  }else if(shoulder&&now>=repeatAt&&!turning&&!queuedTurns.length){
   turn(shoulder,now);repeatAt=now+155;
  }
  priorPad=p?.index;prev=current;
  const kx=Number(keys.has('d'))-Number(keys.has('a')),ky=Number(keys.has('s'))-Number(keys.has('w'));
  let [tx,ty]=stick(p?.axes[2],p?.axes[3]);
  const px=Number(pressed(15))-Number(pressed(14)),py=Number(pressed(13))-Number(pressed(12));
  if(px||py)[tx,ty]=stick(px,py,0);
  if(kx||ky)[tx,ty]=stick(kx,ky,0);
  if(pointer!==null)[tx,ty]=touch;
  accumulator+=last===null?0:Math.min(.045,(now-last)/1000);last=now;
  if(turning&&now>=turning.start+turning.seating+turning.time){
   turning=null;redraw();
   const next=queuedTurns.shift();if(next)turn(next.direction,now,next.index);
  }
  let renderedBall=board.ball;
  if(turning){
   const {index,before,delta,start,time,seating,seated,carries}=turning;
   const elapsed=now-start,t=clamp((elapsed-seating)/time,0,1),f=t*t*(3-2*t);
   if(elapsed<seating){
    const q=clamp(elapsed/seating,0,1);
    renderedBall={x:turning.from.x+(seated.x-turning.from.x)*q,y:turning.from.y+(seated.y-turning.from.y)*q};
   }else if(carries){
    const co=Math.cos(delta*f),si=Math.sin(delta*f);
    renderedBall={x:seated.x*co-seated.y*si,y:seated.x*si+seated.y*co};
   }else renderedBall=seated;
   for(const el of [ringEls[index].group,ringEls[index].marks])el.setAttribute('transform','rotate('+(delta*f*180/Math.PI)+')');
   if(elapsed>=seating)for(const k of [index-1,index])if(seams[k]){
    for(const path of bridges[k])path.setAttribute('opacity','0');
    seams[k].setAttribute('d',strokePath([{r:EDGES[k+1],a:0,b:TAU}]));
   }
  }
  if(turning||shoulder){accumulator=0;tx=ty=0;}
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
  }else paint(tx,ty,1,renderedBall);
  frame=requestAnimationFrame(poll);
 }
 window.addEventListener('blur',clearInput);document.body.append(dialog);dialog.showModal();render();frame=requestAnimationFrame(poll);
 return close;
}
