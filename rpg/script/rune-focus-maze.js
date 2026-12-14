const TAU=2*Math.PI, STEP=Math.PI/4, WALL=7, BALL=5.4;
const TILT_STEP=1/120;
export const RUNE_RIM=202;
const sides=['North','East','South','West'];
const entrances=[-Math.PI/2,0,Math.PI/2,Math.PI];
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));

const at=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
// Openings have a comparable physical width on all rings. Odd rings have
// staggered detents, so lining everything up cannot solve the later rounds.
const gap=(ring)=>Math.asin(ring.opening/(2*ring.radius));
function rimSegments(ring){
 const a=ring.phase+ring.turn*STEP, h=gap(ring);
 const arc=TAU-2*h, count=Math.ceil(arc*ring.radius/5);
 return Array.from({length:count},(_,i)=>[...at(ring.radius,a+h+i*arc/count),...at(ring.radius,a+h+(i+1)*arc/count)]);
}
export function makeRuneBoard(stage){
 const entrance=entrances[stage], [x,y]=at(185,entrance);
 const offsets=[[2,-2,0],[1,3,-2,2],[2,-3,2,3,-1],[3,2,-3,-2,1,3]][stage];
 const rings=offsets.map((offset,i)=>{
  const radius=39+(168-39)*i/(offsets.length-1);
  const ring={radius,phase:entrance-(i%2)*STEP/2,turn:(offset+8)%8,opening:stage===0?40:stage===1?37:34};
  ring.segments=rimSegments(ring);return ring;
 });
 return {side:sides[stage],rings,ball:{x,y,vx:0,vy:0},sunk:false};
}
export function turnRuneRing(board,i,direction){
 const ring=board.rings[i];if(!ring||board.sunk)return false;
 const {x,y}=board.ball;
 // Don't close a stone gate through the ball. Roll it clear of the gate first.
 if(Math.abs(Math.hypot(x,y)-ring.radius)<BALL+WALL/2+1)return false;
 ring.turn=(ring.turn+(direction<0?7:1))%8;
 ring.segments=rimSegments(ring);
 return true;
}
function collide(ball,ax,ay,bx,by){
 const dx=bx-ax,dy=by-ay;
 const t=clamp(((ball.x-ax)*dx+(ball.y-ay)*dy)/(dx*dx+dy*dy),0,1);
 const px=ball.x-ax-t*dx,py=ball.y-ay-t*dy,d=Math.hypot(px,py),limit=BALL+WALL/2;
 if(d>=limit)return;
 const l=Math.hypot(dx,dy),nx=d>1e-7?px/d:-dy/l,ny=d>1e-7?py/d:dx/l;
 ball.x+=nx*(limit-d);ball.y+=ny*(limit-d);
 const into=ball.vx*nx+ball.vy*ny;
 if(into<0){ball.vx-=1.16*into*nx;ball.vy-=1.16*into*ny;}
}
export function stepRuneBall(board,tx,ty){
 if(board.sunk)return;
 const b=board.ball, scale=Math.max(1,Math.hypot(tx,ty)), dt=TILT_STEP;
 b.vx=(b.vx+650*tx/scale*dt)*.976;b.vy=(b.vy+650*ty/scale*dt)*.976;
 const speed=Math.hypot(b.vx,b.vy);
 if(speed>141){b.vx*=141/speed;b.vy*=141/speed;}
 b.x+=b.vx*dt;b.y+=b.vy*dt;
 for(let pass=0;pass<2;pass++){
  for(const {radius,segments} of board.rings){
   if(Math.abs(Math.hypot(b.x,b.y)-radius)>BALL+WALL)continue;
   for(const seg of segments)collide(b,...seg);
  }
  const r=Math.hypot(b.x,b.y),max=RUNE_RIM-BALL;
  if(r>max){
   const nx=b.x/r,ny=b.y/r,out=b.vx*nx+b.vy*ny;
   b.x=nx*max;b.y=ny*max;
   if(out>0){b.vx-=1.2*out*nx;b.vy-=1.2*out*ny;}
  }
 }
 if(Math.hypot(b.x,b.y)<10){board.sunk=true;b.vx=b.vy=0;}
}

const svgNS='http://www.w3.org/2000/svg';
const svg=(tag,attrs={})=>{
 const node=document.createElementNS(svgNS,tag);
 for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
 return node;
};
function gateArc(ring){
 const r=ring.radius,a=ring.phase+ring.turn*STEP,h=gap(ring);
 return 'M'+at(r,a+h).join(' ')+' A'+r+' '+r+' 0 1 1 '+at(r,a-h).join(' ');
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
 dialog.style.cssText='color:#fff0c4;background:#172830;border:1px solid #bc9d62;border-radius:1rem;padding:clamp(.62rem,2vw,1rem);width:min(31rem,91vw);box-sizing:border-box;max-height:94dvh;overflow:auto;text-align:center;';
 dialog.innerHTML=`
 <style>
 dialog[data-rune-focus-maze]::backdrop{background:#071015b8}
 dialog[data-rune-focus-maze] h2{margin:0;font-size:1.38rem}
 dialog[data-rune-focus-maze] p{margin:.4rem 0;line-height:1.3}
 dialog[data-rune-focus-maze] button{color:#fff5d5;background:#253d45;border:1px solid #9eadab;border-radius:.35rem;padding:.33rem .62rem;min-height:2.15rem;font:inherit;cursor:pointer}
 dialog[data-rune-focus-maze] button:focus-visible{outline:3px solid #fded84;outline-offset:2px}
 dialog[data-rune-focus-maze] .rune-dial{display:block;width:min(100%,49dvh,24rem);height:auto;margin:auto;overflow:visible;transform-origin:center}
 dialog[data-rune-focus-maze] [data-wheel-actions]{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.48rem}
 dialog[data-rune-focus-maze] [data-tilt-pad]{display:grid;place-items:center;width:2.85rem;height:2.85rem;padding:0;border-radius:50%;touch-action:none;user-select:none;color:#bafcf1;background:radial-gradient(circle,#345c65,#152c38)}
 </style>
 <h2>Rune Focus</h2><p data-stage role="status"></p><div data-dial></div>
 <p data-rune-selected style="font-weight:700;color:#fff096"></p>
 <div data-wheel-actions>
 <button type="button" data-turn="-1" aria-label="Rotate selected ring counterclockwise">↶ Turn</button>
 <button type="button" data-turn="1" aria-label="Rotate selected ring clockwise">Turn ↷</button>
 <button type="button" data-tilt-pad aria-label="Drag to tilt board, or use W A S D">⤢</button>
 <button type="button" data-reset>Reset</button><button type="button" data-exit>Close</button>
 </div>
 <p style="font-size:.79rem;color:#dbebea">Turn the rings to open gaps. Tilt to roll the ball into the center.<br>
 Left stick: Select · A / X: Turn · Right stick: Tilt · Y: Reset · B: Close<br>
 Arrows: Select · Q / E: Turn · WASD: Tilt · Touch: Tap a ring, drag ⤢ to tilt</p>`;
 const status=dialog.querySelector('[data-stage]'),label=dialog.querySelector('[data-rune-selected]');
 const pad=dialog.querySelector('[data-tilt-pad]'),holder=dialog.querySelector('[data-dial]');
 const reset=dialog.querySelector('[data-reset]');
 const dial=svg('svg',{class:'rune-dial',viewBox:'-222 -222 444 444','aria-label':'Circular stone maze'});
 holder.append(dial);
 let stage=0, selected=0, board, ringEls, marble, well, arrow, frame, closed=false, last=null, accumulator=0;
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
  ringEls.forEach(({halo,path,hit},j)=>{
   const on=j===selected;
   halo.setAttribute('opacity',on?'1':'0');
   path.setAttribute('stroke',on?'#fff9c0':'#9cb7ac');
   hit.setAttribute('aria-pressed',String(on));
  });
  label.textContent='Selected: Ring '+(selected+1)+' of '+board.rings.length+' (center out)';
 }
 function turn(direction){
  if(board.sunk)return;
  if(!turnRuneRing(board,selected,direction)){
   warning=performance.now()+1600;
   label.textContent='Roll the ball clear of this gate first.';
   return;
  }
  for(const el of [ringEls[selected].path,ringEls[selected].halo])el.setAttribute('d',gateArc(board.rings[selected]));
  select(selected);
 }
 function render(){
  board=makeRuneBoard(stage);sinkAt=null;accumulator=0;lastNav=0;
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
  const start=at(184,entrances[stage]);
  dial.append(svg('circle',{cx:start[0],cy:start[1],r:10,fill:'none',stroke:'#7abdb1','stroke-dasharray':'2 3'}));
  well=svg('circle',{r:15,fill:'#0a151b',stroke:'#77b8ae','stroke-width':3});
  dial.append(svg('circle',{r:21,fill:'#142227',stroke:'#907c57','stroke-width':2}),well);
  ringEls=board.rings.map((r,j)=>{
   const halo=svg('path',{d:gateArc(r),fill:'none',stroke:'#f8df60','stroke-width':13,'stroke-linecap':'round',opacity:0});
   const path=svg('path',{d:gateArc(r),fill:'none',stroke:'#9cb7ac','stroke-width':WALL,'stroke-linecap':'round'});
   const hit=svg('circle',{r:r.radius,fill:'none',stroke:'transparent','stroke-width':20,role:'button',tabindex:'0','aria-label':'Select ring '+(j+1),style:'cursor:pointer;'});
   hit.addEventListener('click',()=>select(j));hit.addEventListener('focus',()=>select(j));
   hit.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(j);}});
   dial.append(halo,path,hit);return {halo,path,hit};
  });
  arrow=svg('path',{fill:'none',stroke:'#97e1da','stroke-width':2,'stroke-linecap':'round',opacity:0,'pointer-events':'none'});
  marble=svg('circle',{r:BALL+2,fill:'url(#rf-ball)',stroke:'#d9ffff','stroke-width':1,'pointer-events':'none'});
  dial.append(arrow,marble);
  status.textContent='Ball '+(stage+1)+' of 4 · '+board.side;
  select(board.rings.length-1);
  paint(0,0,1);
 }
 function paint(tx,ty,scale){
  const {x,y}=board.ball;
  marble.setAttribute('cx',x);marble.setAttribute('cy',y);marble.setAttribute('r',Math.max(.1,(BALL+2)*scale));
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
  if(key.startsWith('arrow'))select(selected+(['arrowup','arrowright'].includes(key)?1:-1));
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
  const current=[0,1,2,3].map(k=>Boolean(p?.buttons[k]?.pressed||p?.buttons[k]?.value>.55));
  const hit=k=>priorPad===p?.index&&prev.length&&current[k]&&!prev[k];
  if(hit(1)){close();return;}
  if(hit(3))restart();
  const lx=p?.axes[0]||0,ly=p?.axes[1]||0,axis=Math.abs(lx)>Math.abs(ly)?lx:-ly;
  if(Math.abs(axis)<.35)lastNav=0;
  else if(Math.abs(axis)>.62&&lastNav!==Math.sign(axis)){lastNav=Math.sign(axis);select(selected+lastNav);}
  if(hit(0))turn(1);if(hit(2))turn(-1);
  priorPad=p?.index;prev=current;
  const kx=Number(keys.has('d'))-Number(keys.has('a')),ky=Number(keys.has('s'))-Number(keys.has('w'));
  let [tx,ty]=stick(p?.axes[2],p?.axes[3]);
  if(kx||ky)[tx,ty]=stick(kx,ky,0);
  if(pointer!==null)[tx,ty]=touch;
  accumulator+=last===null?0:Math.min(.045,(now-last)/1000);last=now;
  while(accumulator>=TILT_STEP){stepRuneBall(board,tx,ty);accumulator-=TILT_STEP;}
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
