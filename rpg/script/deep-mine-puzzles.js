import {makePipes,poweredPipes,rotatePipe,pipeGraphic} from "./pipe-lock.js";
export const PUZZLES=[
 ["pipes","Pipe puzzle",1],["slider","Axolotl slider",1],["runes","Rune Rotation",1],["lights","Lights Out",1],["switches","Switch Sequence",1],
 ["gears","Gear Mechanism",2],["pressure","Pressure Plates",2],["balance","Balance Scales",2],["water","Water Displacement",2],["crate","Crate Pusher",2],["circuit","Circuit Repair",2],
 ["ice","Ice Labyrinth",3],["flood","Flooded Chamber",3],["portal","Portal Network",3],["living","Living Maze",3],["magnet","Magnetic Manipulation",3],["elemental","Elemental Reactions",3],
 ["gravity","Gravity Chamber",4],["rewind","Time Rewind",4],["crumble","The Floor Is Crumbling",4],["rescue","Axolotl Rescue",4]
].map(([id,name,tier])=>({id,name,tier}));
export function seededRandom(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^(a>>>15),1|a);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};}
const pick=(a,r)=>a[Math.floor(r()*a.length)],shuffle=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export function choosePuzzle(floor,r=Math.random,previous=[]){const tier=floor<=20?1:floor<=50?2:floor<=75?3:4;const pool=PUZZLES.filter(p=>p.tier===tier),recent=previous.slice(-(pool.length-1));const eligible=pool.filter(p=>!recent.includes(p.id));return pick(eligible.length?eligible:pool,r).id;}
const DIRS=[[0,-1],[-1,0],[1,0],[0,1]],DIRECTION=["↑","←","→","↓"];
const index=(x,y,n)=>y*n+x,xy=(i,n)=>[i%n,Math.floor(i/n)],step=(i,dir,n)=>{const [x,y]=xy(i,n),[dx,dy]=DIRS[dir],a=x+dx,b=y+dy;return a<0||b<0||a>=n||b>=n?-1:index(a,b,n);};
const neighbors=(i,n)=>DIRS.map((_,d)=>step(i,d,n)).filter(j=>j>=0);
const range=n=>Array.from({length:n},(_,i)=>i);
export function makePuzzle(id,floor,random=Math.random){
 const difficulty=Math.min(4,1+Math.floor((floor-1)/25)),s={id,difficulty,solved:false,moves:0};
 if(id==="pipes"){s.n=floor>=76?7:floor>=26?6:5;s.board=makePipes(random,s.n);}
 if(id==="slider"){s.n=floor>25?4:3;s.board=range(s.n*s.n);let blank=s.board.length-1,last=-1;for(let i=0;i<15+difficulty*14;i++){const j=pick(neighbors(blank,s.n).filter(v=>v!==last),random);[s.board[j],s.board[blank]]=[s.board[blank],s.board[j]];last=blank;blank=j;}if(s.board.every((v,i)=>v===i)){const j=neighbors(blank,s.n)[0];[s.board[j],s.board[blank]]=[s.board[blank],s.board[j]];}}
 if(id==="runes"){s.n=3+Number(floor>50);s.board=range(s.n).map(()=>1+Math.floor(random()*7));}
 if(id==="lights"){s.n=floor>25?5:3;s.board=range(s.n*s.n).map(()=>0);for(let i=0;i<difficulty+4;i++)toggleLights(s,Math.floor(random()*s.board.length));if(!s.board.some(Boolean))toggleLights(s,0);}
 if(id==="switches"){s.n=5;s.order=shuffle(range(s.n),random);s.progress=0;}
 if(id==="gears"){s.items=shuffle([2,3,4,5,6],random);s.target=[pick([2,3],random),pick([4,5,6],random)];s.motor=4;s.lock=5;s.gaps=[s.motor+s.target[0],s.target[0]+s.target[1],s.target[1]+s.lock];s.slots=[null,null];}
 if(id==="pressure"){s.items=shuffle([2,3,4,6],random);s.plates=shuffle(["+","−","×","÷"],random);s.slots=range(4).map(()=>null);s.revealed=[];s.target=plateTotal(shuffle(s.items,random),s.plates);s.base=12;}
 if(id==="balance"){s.items=shuffle([1,2,3,4,5,7],random);s.slots=range(s.items.length).map(()=>0);}
 if(id==="water"){[s.caps,s.target]=pick([[[3,5],4],[[4,7],5],[[5,8],6],[[7,11],2]],random);s.amounts=[0,0];}
 if(id==="circuit"){s.items=[1,2,3,4,5,6];s.slots=[null,null,null];s.target=pick([3,4,5,6],random);s.switch=false;}
 if(id==="elemental"){s.order=shuffle(["Fire","Water","Ice","Electricity","Earth"],random);s.progress=0;}
 if(id==="crate"){s.n=floor>=40?8:7;Object.assign(s,crateLayout(s.n,random,difficulty));}
 if(id==="ice"||id==="gravity"){s.n=floor>=76?8:6;const layout=slideLayout(s.n,random,difficulty);s[id==="ice"?"player":"ball"]=layout.start;s.goal=layout.goal;s.walls=layout.walls;}
 if(id==="magnet"){s.n=6;s.ball=14;s.goal=35;s.pole=35;s.walls=[8,20,26];}
 if(id==="portal"){s.n=6;s.player=0;s.goal=35;s.walls=range(6).map(y=>y*6+3);s.portalA=2;s.portalB=23;s.pairs=[7,14,26,5,17,29];}
 if(id==="living"){s.n=6;s.player=0;s.goal=35;s.phase=0;s.walls=[3,9,15,21,27];}
 if(id==="flood"){s.n=6;s.player=0;s.goal=35;s.water=0;s.platforms=[2,3,8,9,14,15,20,21,26,27,32,33];s.float=7;s.floatGoal=10;s.floatDone=false;}
 if(id==="crumble"){s.n=4;s.player=0;s.goal=12;s.visited=[0];}
 if(id==="rewind"){s.n=5;s.player=0;s.ghost=0;s.record=[];s.playing=false;s.turn=0;s.plate=4;s.goal=20;}
 if(id==="rescue"){s.n=6;const layout=rescueLayout(s.n,random,difficulty);s.pets=layout.pets;s.goals=layout.goals;s.walls=layout.walls;s.petWalls=layout.petWalls;}
 if(["crate","ice","gravity","magnet","portal","living","flood","crumble","rewind","rescue"].includes(id)&&random()<.5){s.mirror=true;}
 return s;
}
function toggleLights(s,i){for(const j of [i,...neighbors(i,s.n)])s.board[j]^=1;}
export function plateTotal(values,ops){return values.reduce((v,n,i)=>n===null?v:ops[i]==="+"?v+n:ops[i]==="−"?v-n:ops[i]==="×"?v*n:v/n,12);}
function slide(i,d,n,walls){for(let j=step(i,d,n);j>=0&&!walls.includes(j);j=step(i,d,n))i=j;return i;}
function walk(i,d,n,walls=[]){const j=step(i,d,n);return j>=0&&!walls.includes(j)?j:i;}
// Choose the crate target by searching actual legal pushes from a randomized
// start. Every selected destination is reachable with the player and crate.
export function crateLayout(n,random,difficulty=1){
 let best=null;const rim=range(n*n).filter(i=>i%n===0||i%n===n-1||i<n||i>=n*(n-1));
 for(let trial=0;trial<20;trial++){
  const interior=range(n*n).filter(i=>!rim.includes(i)),extras=shuffle(interior,random).slice(0,Math.min(5,difficulty+1)),walls=[...rim,...extras],available=interior.filter(i=>!walls.includes(i));
  const starts=shuffle(available.filter(i=>neighbors(i,n).filter(j=>!walls.includes(j)).length>=3),random),crate=starts[0],player=starts.find(i=>i!==crate);if(player==null||crate==null)continue;
  const q=[{p:player,c:crate,m:0,pushes:0}],seen=new Set([player+","+crate]),dest=new Map([[crate,0]]);
  for(let i=0;i<q.length&&i<4500;i++){const a=q[i];for(let d=0;d<4;d++){const j=walk(a.p,d,n,walls);if(j===a.p)continue;let c=a.c,pushes=a.pushes;if(j===c){const k=walk(c,d,n,walls);if(k===c)continue;c=k;pushes++;}const key=j+","+c;if(seen.has(key))continue;seen.add(key);q.push({p:j,c,m:a.m+1,pushes});if(!dest.has(c))dest.set(c,pushes);}}
  for(const [goal,pushes] of dest)if(goal!==crate&&(!best||pushes>best.pushes)){best={player,crate,goal,walls,pushes};}
  if(best?.pushes>=4+difficulty)break;
 }
 if(!best){const player=n+1,crate=n+2,goal=n+3;return {player,crate,goal,walls:rim};}
 return best;
}
function slideLayout(n,random,difficulty){
 let best=null;for(let tries=0;tries<60;tries++){const walls=shuffle(range(n*n).filter(i=>i!==0),random).slice(0,Math.floor(n*n*.20)),start=0,q=[start],dist=new Map([[start,0]]);
 for(let i=0;i<q.length;i++)for(let d=0;d<4;d++){const j=slide(q[i],d,n,walls);if(!dist.has(j)){dist.set(j,dist.get(q[i])+1);q.push(j);}}
 const goal=q.reduce((a,b)=>dist.get(b)>dist.get(a)?b:a,start),length=dist.get(goal);
 if(!best||length>best.length)best={start,goal,walls,length};if(length>=4+difficulty*2)break;}
 return best&&best.goal!==best.start?best:{start:0,goal:n*n-1,walls:[]};
}
function rescueLayout(n,random,difficulty){
 const pets=[0,2,n-1];let best=null;
 for(let trial=0;trial<20;trial++){
 const walls=shuffle(range(n*n).filter(v=>!pets.includes(v)),random).slice(0,4);
 const petWalls=pets.map((p,i)=>shuffle(range(n*n).filter(v=>v!==p&&!walls.includes(v)),random).slice(0,3+difficulty));
 const queue=[{p:pets,len:0}],seen=new Set([pets.join(",")]);let goal=null;
 for(let i=0;i<queue.length&&i<2500;i++){const {p,len}=queue[i];if(new Set(p).size===p.length&&p.every((v,j)=>v!==pets[j])&&(!goal||len>goal.len))goal={p,len};
 for(let d=0;d<4;d++){const a=p.map((v,j)=>walk(v,d,n,[...walls,...petWalls[j]])),k=a.join(",");if(!seen.has(k)){seen.add(k);queue.push({p:a,len:len+1});}}}
 if(goal&&(!best||goal.len>best.length))best={pets:[...pets],goals:goal.p,walls,petWalls,length:goal.len};if(best?.length>=8+difficulty*2)break;}
 return best??{pets:[...pets],goals:[n*(n-1),n*(n-1)+2,n*n-1],walls:[],petWalls:[[],[],[]]};
}
export function actPuzzle(s,action,a,b){
 if(s.solved)return true;s.moves++;
 switch(s.id){
 case "pipes":s.board[a]=rotatePipe(s.board[a]);s.solved=poweredPipes(s.board).solved;break;
 case "slider":{const blank=s.board.indexOf(s.board.length-1);if(neighbors(blank,s.n).includes(a))[s.board[a],s.board[blank]]=[s.board[blank],s.board[a]];s.solved=s.board.every((v,i)=>v===i);break;}
 case "runes":s.board[a]=(s.board[a]+1)%8;s.solved=s.board.every(v=>!v);break;
 case "lights":toggleLights(s,a);s.solved=!s.board.some(Boolean);break;
 case "switches":case "elemental":s.progress=s.order[s.progress]===a?s.progress+1:0;s.solved=s.progress===s.order.length;break;
 case "gears":if(action==="slot"){s.slots[a]=b;const [x,y]=s.slots;s.solved=x!==null&&y!==null&&s.motor+x===s.gaps[0]&&x+y===s.gaps[1]&&y+s.lock===s.gaps[2];}break;
 case "pressure":if(action==="reveal"){if(!s.revealed.includes(a))s.revealed.push(a);}else if(action==="slot"){s.slots=s.slots.map(v=>v===b?null:v);s.slots[a]=b;s.solved=s.slots.every(v=>v!==null)&&Math.abs(plateTotal(s.slots,s.plates)-s.target)<1e-9;}break;
 case "balance":s.slots[a]=(s.slots[a]+1)%3;{let l=0,r=0;s.slots.forEach((v,i)=>{if(v===1)l+=s.items[i];if(v===2)r+=s.items[i];});s.solved=l>0&&l===r&&s.slots.every(Boolean);}break;
 case "water":if(action==="fill")s.amounts[a]=s.caps[a];if(action==="empty")s.amounts[a]=0;if(action==="pour"){const n=Math.min(s.amounts[a],s.caps[1-a]-s.amounts[1-a]);s.amounts[a]-=n;s.amounts[1-a]+=n;}s.solved=s.amounts.includes(s.target);break;
 case "circuit":if(action==="slot"){s.slots[a]=b;}if(action==="switch")s.switch=!s.switch;s.solved=s.switch&&s.slots.every(v=>v!==null)&&s.slots[0]+s.slots[1]-s.slots[2]===s.target;break;
 case "crate":{const j=walk(s.player,a,s.n,s.walls);if(j===s.crate){const k=walk(j,a,s.n,s.walls);if(k!==j){s.crate=k;s.player=j;}}else s.player=j;s.solved=s.crate===s.goal;break;}
 case "ice":s.player=slide(s.player,a,s.n,s.walls);s.solved=s.player===s.goal;break;
 case "gravity":s.ball=slide(s.ball,a,s.n,s.walls);s.solved=s.ball===s.goal;break;
 case "magnet":if(action==="pole")s.polarity=s.polarity==="repel"?"attract":"repel";else{s.pole=walk(s.pole,a,s.n,s.walls);const [x,y]=xy(s.ball,s.n),[u,v]=xy(s.pole,s.n),d=Math.abs(u-x)>Math.abs(v-y)?(u>x?2:1):(v>y?3:0);s.ball=walk(s.ball,s.polarity==="repel"?[3,2,1,0][d]:d,s.n,s.walls);}s.solved=s.ball===s.goal;break;
 case "portal":if(action==="portal"){if(a%6<3)s.portalA=a;else s.portalB=a;}else{let j=walk(s.player,a,s.n,s.walls);if(j!==s.player)j=j===s.portalA?s.portalB:j===s.portalB?s.portalA:j;s.player=j;}s.solved=s.player===s.goal;break;
 case "living":if(action==="switch"){s.phase=(s.phase+1)%2;s.walls=s.phase?[8,14,20,26,32]:[3,9,15,21,27];}else s.player=walk(s.player,a,s.n,s.walls);s.solved=s.player===s.goal;break;
 case "flood":if(action==="level")s.water=(s.water+1)%3;else if(action==="float"&&s.water===1){s.float=walk(s.float,a,s.n);if(s.float===s.floatGoal)s.floatDone=true;}else if(action==="move")s.player=walk(s.player,a,s.n,s.water===1?[]:s.platforms);s.solved=s.floatDone&&s.water===0&&s.player===s.goal;break;
 case "crumble":{const j=walk(s.player,a,s.n,s.visited);if(j!==s.player){s.player=j;s.visited.push(j);}s.solved=s.player===s.goal&&s.visited.length===s.n*s.n;break;}
 case "rewind":if(action==="rewind"){s.ghost=0;s.player=0;s.playing=true;s.turn=0;}else if(action==="move"){s.player=walk(s.player,a,s.n);if(!s.playing)s.record.push(a);else if(s.turn<s.record.length)s.ghost=walk(s.ghost,s.record[s.turn++],s.n);}s.solved=s.playing&&s.ghost===s.plate&&s.player===s.goal;break;
 case "rescue":s.pets=s.pets.map((p,i)=>walk(p,a,s.n,[...s.walls,...s.petWalls[i]]));s.solved=s.pets.every((p,i)=>p===s.goals[i]);break;
 }return s.solved;
}
const hints={pipes:"Rotate pipes until power travels from the left inlet to the right outlet.",slider:"Slide neighboring pieces into the empty space to reconstruct the axolotl.",runes:"Rotate each rune ring until its marked symbol points north.",lights:"Turn every light off. Pressing a light toggles it and its orthogonal neighbors.",switches:"Use the lever clues from this floor in order. A mistake resets the sequence.",gears:"Search the floor barrels for gears. The sum of adjacent gear tooth counts must equal the marked center distance, allowing rotation to transfer from the motor to the lock.",pressure:"Investigate numbered barrels and hidden plate operations. Start at 12 and apply each plate in order. Match the door total.",balance:"Move all objects onto the left or right scale. Their weights are hidden; balance the scales.",water:"Fill, empty and pour between the two jugs to measure the required amount.",circuit:"Choose two battery values and one resistor. Switch on when net power matches the target.",elemental:"Apply the elements in the order described by the clues.",crate:"Move the dot and push the crate onto the target. Reset if trapped.",ice:"Slide until you hit a wall or edge. Reach the exit.",gravity:"Rotate gravity to roll the stone to the target.",magnet:"Move the magnet; switch attraction and repulsion to guide the metal ball.",portal:"Set portal endpoints on opposite sides of the wall. Walk through one to reach the exit.",living:"Change the maze walls with the switch. Navigate to the exit.",flood:"Raise the water to level 1, float the wooden block to its target, then cross the channel and drain the chamber at the exit.",crumble:"Visit every tile exactly once and finish at the exit. Tiles collapse behind you.",rewind:"Record a route to the ghost plate. Rewind and move to your own plate while your ghost repeats your route.",rescue:"All three axolotls move together. Guide A, B and C to their matching exits. Colored barriers affect only their matching axolotl."};
const glyph=["","╵","╴","└","╷","│","┌","├","╶","┘","─","┴","┐","┤","┬","┼"];
// An original vector axolotl image, divided into actual image tiles.
// Inline vector art: no CSS data URL or external image loading.
export function sliderGraphic(value,n){
 const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),size=120/n;
 svg.setAttribute("viewBox",value%n*size+" "+Math.floor(value/n)*size+" "+size+" "+size);svg.setAttribute("aria-hidden","true");svg.setAttribute("preserveAspectRatio","xMidYMid slice");svg.setAttribute("width","100%");svg.setAttribute("height","100%");
 const node=(tag,attrs)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));svg.append(e);};
 node("rect",{width:120,height:120,fill:"#286c88"});node("path",{d:"M0 91 Q30 81 60 94 T120 91 V120 H0Z",fill:"#194a65"});
 node("path",{d:"M75 83Q110 95 105 55Q95 75 77 68",fill:"#f2a3c7"});node("ellipse",{cx:59,cy:82,rx:24,ry:26,fill:"#f8b7d4"});
 node("path",{d:"M33 44L9 18L14 52L2 55L31 64ZM86 44L111 18L106 52L118 55L89 64Z",fill:"#f06d9f"});
 node("ellipse",{cx:60,cy:54,rx:36,ry:27,fill:"#ffc9df"});for(const [cx,cy,r,fill] of [[46,51,4,"#38283d"],[75,51,4,"#38283d"],[36,61,4,"#f184ae"],[84,61,4,"#f184ae"]])node("circle",{cx,cy,r,fill});node("path",{d:"M53 61Q60 68 67 61",fill:"none",stroke:"#9c4167","stroke-width":2});
 return svg;
}

export const PUZZLE_SUCCESS_MS=1000;
export function showPuzzleSuccess(g,d,onDone){
 if(d.dataset.puzzleComplete)return;
 d.dataset.puzzleComplete="true";d.classList.add("deep-puzzle-complete");d.replaceChildren();
 const panel=document.createElement("div");panel.className="deep-puzzle-success";panel.setAttribute("role","status");panel.setAttribute("aria-live","polite");
 const check=document.createElement("span");check.className="deep-puzzle-check";check.setAttribute("aria-hidden","true");check.textContent="✓";const title=document.createElement("strong");title.textContent="Puzzle complete";panel.append(check,title);d.append(panel);
 d.addEventListener("cancel",e=>e.preventDefault());g.clearKeys();g.audio?.playEffect("unlock");
 if(!d.open)d.showModal();
 // Start the one-second hold after the success indicator is painted.
 requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>{if(!d.isConnected||!d.open)return;d.close();onDone();},PUZZLE_SUCCESS_MS)));
}
export function openDeepPuzzle(g,state,onSolved,{reset,inventory,clues}={}){
 if(document.querySelector("dialog[open]"))return false;g.clearKeys();
 const d=document.createElement("dialog"),title=document.createElement("h2"),desc=document.createElement("p"),status=document.createElement("p"),board=document.createElement("div"),controls=document.createElement("div");
 d.className="deep-puzzle-dialog";board.className="deep-puzzle-board";controls.className="deep-puzzle-controls";status.className="deep-puzzle-status";desc.className="deep-puzzle-hint";title.textContent=PUZZLES.find(p=>p.id===state.id).name;desc.textContent=hints[state.id];d.append(title,desc,status,board,controls);document.body.append(d);
 let s=state,focusIndex=0;const button=(label,fn,parent=controls)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.dataset.puzzleFocus=String(focusIndex++);b.onclick=()=>{const focus=b.dataset.puzzleFocus;fn();if(d.open){render();d.querySelector('button[data-puzzle-focus="'+focus+'"]')?.focus();}};parent.append(b);return b;};
 const act=(...args)=>actPuzzle(s,...args);
 function render(){focusIndex=0;board.replaceChildren();controls.replaceChildren();board.style.cssText="display:flex;flex-wrap:wrap;gap:8px";status.textContent="Moves: "+s.moves;
 if(s.solved){showPuzzleSuccess(g,d,()=>onSolved(s));return;}
 const grid=n=>{board.style.cssText="display:grid;grid-template-columns:repeat("+n+",minmax(0,1fr));gap:4px;max-width:440px;width:100%;margin-inline:auto";};
 const directions=()=>{const pad=document.createElement("div");pad.className="deep-direction-pad";controls.append(pad);DIRECTION.forEach((label,i)=>{const b=button(label,()=>act("move",s.mirror?[0,2,1,3][i]:i),pad);b.setAttribute("aria-label",["Up","Left","Right","Down"][i]);});};
 if(s.id==="pipes"){
 const power=poweredPipes(s.board),n=s.n??Math.sqrt(s.board.length);board.style.cssText="display:block;width:100%;";
 const wrap=document.createElement("div");wrap.className="deep-pipe-shell";wrap.style.setProperty("--pipe-size",n);
 const inlet=document.createElement("div");inlet.className="deep-pipe-inlet";inlet.innerHTML="<strong>INLET</strong><span>➜</span>";wrap.append(inlet);
 const cells=document.createElement("div");cells.className="deep-pipe-grid";wrap.append(cells);
 s.board.forEach((v,i)=>{const b=button("",()=>{g.audio?.playEffect("select");act("cell",i);},cells);b.className="deep-pipe-cell"+(power.seen.has(i)?" powered":"");b.setAttribute("aria-label","Rotate pipe, row "+(Math.floor(i/n)+1)+", column "+(i%n+1)+(power.seen.has(i)?", flowing":""));b.append(pipeGraphic(v,power.seen.has(i)));});
 const outlet=document.createElement("div");outlet.className="deep-pipe-outlet";outlet.innerHTML="<span>➜</span><strong>OUTLET</strong>";wrap.append(outlet);board.append(wrap);status.textContent+=" · "+power.seen.size+" connected";
 }else if(s.id==="runes"){
 board.style.cssText="display:grid;justify-items:center;width:100%;";
 const dial=document.createElement("div");dial.className="deep-rune-dial";const marker=document.createElement("span");marker.className="deep-rune-marker";marker.textContent="▼";dial.append(marker);
 s.board.forEach((v,i)=>{const ring=button("",()=>act("cell",i),dial);ring.className="deep-rune-ring";ring.style.setProperty("--ring-size",(96-i*23)+"%");ring.style.setProperty("--ring-angle",(v*45)+"deg");ring.style.setProperty("--ring-radius","calc("+((96-i*23)*.43)+"cqw)");ring.setAttribute("aria-label","Rotate ring "+(i+1)+", "+(v*45)+" degrees");for(let j=0;j<8;j++){const rune=document.createElement("span");rune.className="deep-rune-symbol"+(j===0?" selected":"");rune.style.setProperty("--rune-angle",(j*45+v*45)+"deg");rune.textContent=["ᚱ","ᚷ","ᛟ","ᛞ","ᚹ","ᛉ","ᚺ","ᚠ"][j];ring.append(rune);} });board.append(dial);
 const row=document.createElement("div");row.className="deep-rune-controls";s.board.forEach((v,i)=>button("Rotate "+(i+1),()=>act("cell",i),row));board.append(row);
 }else if(["slider","lights"].includes(s.id)){grid(s.n);s.board.forEach((v,i)=>{const b=button("",()=>act("cell",i),board);b.setAttribute("aria-label","Tile "+(i+1)+(s.id==="lights"?(v?", lit":", off"):""));b.className=s.id==="lights"?"deep-light "+(v?"lit":"unlit"):"deep-slider";if(s.id==="lights"){b.innerHTML="<span></span>";}else if(v!==s.board.length-1){b.append(sliderGraphic(v,s.n));b.setAttribute("aria-label","Image piece "+(v+1)+", position "+(i+1));}else b.classList.add("empty");});}
 else if(s.id==="switches"||s.id==="elemental"){status.textContent+=" · "+s.progress+"/"+s.order.length+" correct";if(clues){const found=clues();status.textContent+=" · Clues "+found.length+"/5";const journal=document.createElement("div");journal.className="deep-clue-journal";for(const clue of found){const row=document.createElement("div");row.textContent=clue;journal.append(row);}if(found.length)board.append(journal);}else status.textContent+=" · Clue: "+s.order.map(v=>typeof v==="number"?"Lever "+(v+1):v).join(" → ");for(const v of s.id==="switches"?range(s.n):["Fire","Water","Ice","Electricity","Earth"])button(typeof v==="number"?"Lever "+(v+1):v,()=>act("switch",v),board);}
 else if(["gears","pressure","circuit"].includes(s.id)){const items=s.id==="circuit"?s.items:(inventory?inventory():s.items);status.textContent+=s.id==="gears"?" · Motor 4 teeth · Lock 5 teeth · Meshing distances: "+s.gaps.join(" / "):s.id==="pressure"?" · Current: "+plateTotal(s.slots,s.plates).toFixed(2)+" / "+s.target.toFixed(2):" · Power target: "+s.target+" · Switch "+(s.switch?"on":"off");s.slots.forEach((v,i)=>{const row=document.createElement("div");row.style.flexBasis="100%";row.textContent=(s.id==="pressure"?"Plate "+(i+1)+" "+(s.revealed.includes(i)?s.plates[i]:"?"):s.id==="circuit"?["Battery A","Battery B","Resistor"][i]:"Gear socket "+(i+1))+": "+(v??"empty")+" ";board.append(row);if(s.id==="pressure")button("Inspect plate",()=>act("reveal",i),row);for(const value of items)button(String(value),()=>act("slot",i,value),row);});if(s.id==="circuit")button("Toggle switch",()=>act("switch"));}
 else if(s.id==="balance"){const l=s.slots.reduce((a,v,i)=>a+(v===1?s.items[i]:0),0),r=s.slots.reduce((a,v,i)=>a+(v===2?s.items[i]:0),0);status.textContent+=" · "+(l===r?"Balanced":l>r?"Left side heavier":"Right side heavier");const scale=document.createElement("div");scale.className="deep-balance-scale";const beam=document.createElement("div");beam.className="deep-balance-beam";beam.style.transform="rotate("+Math.max(-13,Math.min(13,(r-l)*2))+"deg)";for(const side of [1,2]){const pan=document.createElement("div");pan.className="deep-balance-pan";pan.textContent=s.slots.map((v,i)=>v===side?String(i+1):"").filter(Boolean).join(" · ")||"Empty";beam.append(pan);}scale.append(beam);board.append(scale);s.slots.forEach((v,i)=>button("Object "+(i+1)+" · "+["Unplaced","Left","Right"][v],()=>act("item",i),board));}
 else if(s.id==="water"){status.textContent+=" · Target "+s.target;for(let i=0;i<2;i++){const row=document.createElement("div");row.className="deep-jug-panel";const jug=document.createElement("div");jug.className="deep-jug";const water=document.createElement("span");water.style.height=(100*s.amounts[i]/s.caps[i])+"%";jug.append(water);const mark=document.createElement("strong");mark.textContent=s.amounts[i]+" / "+s.caps[i];jug.append(mark);row.append(jug);const heading=document.createElement("strong");heading.textContent="Jug "+(i+1);row.append(heading);board.append(row);for(const a of ["fill","empty","pour"])button(a,()=>act(a,i),row);}}
 else{grid(s.n);for(let i=0;i<s.n*s.n;i++){let k=s.mirror?Math.floor(i/s.n)*s.n+s.n-1-i%s.n:i;const b=document.createElement("div");b.className="deep-maze-tile";if(s.walls?.includes(k))b.classList.add("wall");if(s.visited?.includes(k)&&s.player!==k)b.classList.add("collapsed");if(s.platforms?.includes(k))b.classList.add("water");if(s.goal===k||s.goals?.includes(k)||s.plate===k||s.floatGoal===k)b.classList.add("goal");if(s.player===k||s.ball===k||s.crate===k||s.pets?.includes(k))b.classList.add("occupied");b.textContent=s.pets?.includes(k)?s.pets.map((v,j)=>v===k?["A","B","C"][j]:"").join(""):s.player===k?"●":s.ghost===k?"◌":s.ball===k?"◆":s.crate===k||s.float===k?"■":s.pole===k?"🧲":s.portalA===k?"A":s.portalB===k?"B":s.goals?.includes(k)?"◎"+["A","B","C"][s.goals.indexOf(k)]:s.goal===k||s.plate===k||s.floatGoal===k?"◎":s.walls?.includes(k)?"▩":s.visited?.includes(k)?"░":s.platforms?.includes(k)?"≈":s.petWalls?.some(a=>a.includes(k))?s.petWalls.map((a,j)=>a.includes(k)?["A","B","C"][j]:"").join("")+"▩":"";board.append(b);}directions();if(s.id==="portal")for(const p of s.pairs)button("Portal "+p,()=>act("portal",p));if(s.id==="living")button("Shift walls",()=>act("switch"));if(s.id==="flood"){button("Water level "+s.water,()=>act("level"));if(s.water===1)DIRECTION.forEach((label,i)=>button("Float "+label,()=>act("float",s.mirror?[0,2,1,3][i]:i)));status.textContent+=" · Float "+(s.floatDone?"docked":"not docked");}if(s.id==="magnet")button(s.polarity??"Attract",()=>act("pole"));if(s.id==="rewind"){status.textContent+=" · "+(s.playing?"Replaying "+s.turn+"/"+s.record.length:"Recording "+s.record.length+" moves");button("Rewind",()=>act("rewind"));}}
 button("Reset puzzle",()=>{const next=reset?.()??makePuzzle(s.id,1);for(const key of Object.keys(s))delete s[key];Object.assign(s,next);});button("Back to floor",()=>d.close());
 }
 d.addEventListener("close",()=>{d.remove();g.clearKeys();g.canvas?.focus();},{once:true});d.showModal();render();return true;
}
