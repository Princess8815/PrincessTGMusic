// Trial puzzle state is run-local: leaving the trials cannot bank a solved seal.
export const SLIDE_SIZE=7, SLIDE_WALLS=Object.freeze([9,11,23,25,37,39]);
export const SLIDE_START=Object.freeze([8,17,40]), SLIDE_GOAL=Object.freeze([4,6,41]);
export const SLIDE_DIRS=Object.freeze([[0,-1],[1,0],[0,1],[-1,0]]);
const wall=new Set(SLIDE_WALLS);
export function slideTrialBlock(blocks,index,direction){
 const axis=SLIDE_DIRS[direction];
 if(!axis||blocks[index]==null)return blocks;
 const [dx,dy]=axis;let pos=blocks[index];
 for(;;){
  const x=pos%SLIDE_SIZE+dx,y=Math.floor(pos/SLIDE_SIZE)+dy,n=y*SLIDE_SIZE+x;
  if(x<0||x>=SLIDE_SIZE||y<0||y>=SLIDE_SIZE||wall.has(n)||blocks.includes(n))break;
  pos=n;
 }
 return pos===blocks[index]?blocks:blocks.map((cell,i)=>i===index?pos:cell);
}
export const blockTrialSolved=blocks=>SLIDE_GOAL.every((target,i)=>blocks[i]===target);
export const TRIAL_COLOR_TARGET=Object.freeze([145,208,70]);
export const TRIAL_COLOR_TOLERANCE=24;
export function trialColorMatches(value){return Math.hypot(...value.map((v,i)=>v-TRIAL_COLOR_TARGET[i]))<=TRIAL_COLOR_TOLERANCE;}
export const TRIAL_LEVER_GATES=Object.freeze({ab:[11,10],bc:[17,7],cd:[11,4],da:[5,7]});
export const TRIAL_LEVER_SWITCHES=Object.freeze({a:[11,10],b:[18,10],c:[18,4],d:[4,4]});
export const trialLeverOn=(scene,id)=>Boolean(scene.trialLeverState?.[id]);
export function trialGateOpen(scene,id){
 if(scene.trialSealOpen)return Object.hasOwn(TRIAL_LEVER_GATES,id);
 const a=trialLeverOn(scene,"a"),b=trialLeverOn(scene,"b"),c=trialLeverOn(scene,"c"),d=trialLeverOn(scene,"d");
 return id==="ab"?a:id==="bc"?b&&!a:id==="cd"?b&&c:id==="da"?d:false;
}
export function trialLeverTile(scene,x,z,tile){
 for(const [id,[a,b]] of Object.entries(TRIAL_LEVER_GATES))if(x===a&&z===b)return trialGateOpen(scene,id)?".":"#";
 return tile;
}
export function toggleTrialLever(scene,id){
 if(!Object.hasOwn(TRIAL_LEVER_SWITCHES,id))return null;
 const state=scene.trialLeverState??=Object.create(null);
 return state[id]=!state[id];
}
export const resetTrialLevers=scene=>{delete scene.trialLeverState;};
export const allTrialLeversOn=scene=>Object.keys(TRIAL_LEVER_SWITCHES).every(id=>trialLeverOn(scene,id));

const blockRuns=new WeakMap(),colorRuns=new WeakMap();
const metal=["#f1bc70","#72d6e2","#d6aafa"],runes=["◆","✦","▲"];
const rgb=values=>"rgb("+values.map(Math.round).join(",")+")";
function elem(tag,text,css=""){const e=document.createElement(tag);if(text)e.textContent=text;if(css)e.style.cssText=css;return e;}
function button(text,fn,label){
 const b=elem("button",text,"min-height:42px;padding:6px 10px;color:#fff1cb;background:#244854;border:1px solid #9cb2ac;border-radius:6px;cursor:pointer");
 b.type="button";b.onclick=fn;if(label)b.setAttribute("aria-label",label);return b;
}
function row(){return elem("div","","display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:10px 0");}
function modal(game,title,tip){
 if(document.getElementById("essence-trial-puzzle")?.open)return null;
 game.clearKeys?.();const d=elem("dialog","","box-sizing:border-box;width:min(590px,94vw);max-height:90dvh;overflow:auto;background:#142e39;color:#fff1cb;text-align:center;padding:clamp(10px,3vw,24px);border:2px solid #c8a772;border-radius:14px");
 d.className="game-dialog";d.id="essence-trial-puzzle";d.setAttribute("aria-label",title);
 d.append(elem("h2",title,"margin:0"),elem("p",tip,"margin:8px 0"));document.body.append(d);
 d.addEventListener("close",()=>d.remove(),{once:true});return d;
}
export function resetBlockTrial(game){blockRuns.delete(game);if(game.scene)delete game.scene.trialStoneCells;}
export function resetEssenceTrialPuzzles(game){blockRuns.delete(game);colorRuns.delete(game);}
export function openBlockTrial(game,onsuccess){
 const d=modal(game,"Sliding Stones","Guide each stone into the matching socket.");
 if(!d)return false;
 const run=blockRuns.get(game)??{cells:[...SLIDE_START],selected:0};
 blockRuns.set(game,run);
 const board=elem("div","","margin:auto;width:min(100%,350px);aspect-ratio:1;position:relative;background:#10212a;border:5px solid #927957;border-radius:9px;overflow:hidden");
 board.setAttribute("role","img");board.setAttribute("aria-label","Sliding stone board");
 const cell=(pos,style)=>{const e=elem("span","","box-sizing:border-box;position:absolute;width:"+100/SLIDE_SIZE+"%;height:"+100/SLIDE_SIZE+"%;display:grid;place-items:center;"+style);e.style.left=(pos%SLIDE_SIZE)*100/SLIDE_SIZE+"%";e.style.top=Math.floor(pos/SLIDE_SIZE)*100/SLIDE_SIZE+"%";board.append(e);return e;};
 for(let i=0;i<SLIDE_SIZE**2;i++)cell(i,"border:1px solid #31454a;");
 for(const i of SLIDE_WALLS)cell(i,"background:linear-gradient(135deg,#7f796c,#423c35);border:3px outset #86705a;");
 for(const [k,i] of SLIDE_GOAL.entries()){const e=cell(i,"background:#0b171d;border:2px dashed "+metal[k]+";color:"+metal[k]+";");e.textContent=runes[k];}
 const stones=run.cells.map((i,k)=>{const e=cell(i,"border:3px outset "+metal[k]+";background:linear-gradient(150deg,"+metal[k]+",#515966);color:#101c22;font-size:1.45rem;border-radius:5px;transition:top .2s ease-out,left .2s ease-out;");e.textContent=runes[k];return e;});
 const select=row(),move=row(),selection=[];
 const scene=game.scene;
 const update=()=>{
  if(scene)scene.trialStoneCells=run.cells;
  selection.forEach((b,k)=>{const selected=k===run.selected;b.setAttribute("aria-pressed",String(selected));b.style.outline=selected?"2px solid #f6d39a":"none";});
  stones.forEach((e,k)=>{const i=run.cells[k];e.style.left=(i%SLIDE_SIZE)*100/SLIDE_SIZE+"%";e.style.top=Math.floor(i/SLIDE_SIZE)*100/SLIDE_SIZE+"%";e.style.outline=k===run.selected?"2px solid white":"none";e.style.zIndex=k===run.selected?"2":"1";});
 };
 let solved=false,timer;
 run.cells.forEach((_,k)=>{const b=button(runes[k],()=>{run.selected=k;update();},"Select "+["amber","cyan","violet"][k]+" stone");b.style.color=metal[k];selection.push(b);select.append(b);});
 const push=i=>{
  if(solved)return;
  const old=run.cells;run.cells=slideTrialBlock(old,run.selected,i);
  if(old!==run.cells)game.audio?.playEffect?.("interact");
  update();
  if(blockTrialSolved(run.cells)){solved=true;onsuccess?.();timer=setTimeout(()=>d.close(),230);}
 };
 ["↑","→","↓","←"].forEach((label,i)=>move.append(button(label,()=>push(i),"Push "+["up","right","down","left"][i])));
 const selectStone=delta=>{if(solved)return;run.selected=(run.selected+delta+selection.length)%selection.length;update();selection[run.selected].focus();};
 const reset=()=>{if(!solved){run.cells=[...SLIDE_START];update();}};
 let prevDir=-1;
 d.trialStoneController=({edge,x,y})=>{
  if(edge(1)){d.close();return;}
  if(edge(4)||edge(5))selectStone(edge(5)?1:-1);
  if(edge(2))reset();
  const dir=Math.max(Math.abs(x),Math.abs(y))<.35?-1:Math.abs(x)>Math.abs(y)?(x>0?1:3):(y>0?2:0);
  if(dir>=0&&prevDir!==dir)push(dir);
  prevDir=dir;
 };
 d.addEventListener("keydown",e=>{
  const key=e.key.toLowerCase();
  const i=[["w","arrowup"],["d","arrowright"],["s","arrowdown"],["a","arrowleft"]].findIndex(keys=>keys.includes(key));
  if(i>=0||key==="q"||key==="e"){e.preventDefault();e.stopPropagation();if(e.repeat)return;if(i>=0)push(i);else selectStone(key==="e"?1:-1);}
 });
 d.addEventListener("close",()=>clearTimeout(timer),{once:true});
 const actions=row();actions.append(button("Reset",reset),button("Back",()=>d.close()));
 const l=game.gamepad?.labels?.();
 const hint=game.gamepad?.active&&l?l.lb+"/"+l.rb+" Select · Stick/D-pad Push · "+l.x+" Reset · "+l.b+" Back":"Q/E Select · Arrows Push";
 d.append(board,select,move,actions,elem("small",hint));update();d.showModal();selection[run.selected].focus();return true;
}
export function openColorTrial(game,onsuccess,scene=game.scene){
 const d=modal(game,"Prism Valves","Open and close the valves to match the wall light.");
 if(!d)return false;
 const run=colorRuns.get(game)??{values:[0,0,0]};colorRuns.set(game,run);
 if(scene)scene.trialColorMix=run.values;
 const running=[false,false,false],controls=row(),actions=row(),lights=row(),valves=[],sources=[];
 const lamp=(label)=>{const wrap=elem("div");const light=elem("div","","width:clamp(68px,20vw,126px);aspect-ratio:1;border:7px ridge #9b855e;border-radius:50%;margin:4px auto 7px");wrap.append(light,elem("span",label));lights.append(wrap);return light;};
 const target=lamp("Wall"),mix=lamp("Center");target.style.backgroundColor=rgb(TRIAL_COLOR_TARGET);target.style.boxShadow="0 0 16px "+rgb(TRIAL_COLOR_TARGET);
 const render=()=>{mix.style.backgroundColor=rgb(run.values);mix.style.boxShadow="0 0 14px "+rgb(run.values);valves.forEach((b,i)=>{
  b.setAttribute("aria-pressed",String(running[i]));
  const channel=["#ff7973","#70efa8","#66b5ff"][i],bulb=sources[i];
  bulb.style.backgroundColor=channel;bulb.style.opacity=String(.18+.82*run.values[i]/255);
  bulb.style.boxShadow=running[i]?"0 0 10px "+channel:"none";
 });};
 const colors=["Red","Green","Blue"];
 let solved=false;
 const check=()=>{if(!solved&&!running.some(Boolean)&&trialColorMatches(run.values)){solved=true;d.close();onsuccess?.();}};
 colors.forEach((c,i)=>{const b=button(c+" valve",()=>{running[i]=!running[i];render();check();});b.style.borderColor=["#ee7972","#72d797","#7dbeff"][i];
 const bulb=elem("span","","display:inline-block;width:.75em;height:.75em;vertical-align:middle;margin-right:.55em;border-radius:50%");
 bulb.setAttribute("aria-hidden","true");b.prepend(bulb);sources.push(bulb);valves.push(b);controls.append(b);});
 const timer=setInterval(()=>{
  if(!running.some(Boolean))return;
  for(let i=0;i<3;i++)if(running[i]){run.values[i]+=5;if(run.values[i]>=255){run.values[i]=255;running[i]=false;}}
  render();check();
 },85);
 d.addEventListener("close",()=>clearInterval(timer),{once:true});
 actions.append(button("Drain",()=>{running.fill(false);run.values.fill(0);render();}),button("Back",()=>d.close()));
 d.append(lights,controls,actions);render();d.showModal();valves[0].focus();return true;
}
