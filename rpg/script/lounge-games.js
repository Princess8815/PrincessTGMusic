// Lounge matches: rules and fixed-step physics, independent of renderer/input.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
export const isLoungeGame=id=>id==="pool"||id==="darts";
export const POOL_MODES=[["eight","8-Ball"],["nine","9-Ball"],["ten","10-Ball"],["cut","Cutthroat (3 players)"],["straight","Straight Pool (25)"],["rotation","Rotation (61)"],["bank","Bank Pool (5)"],["one","One Pocket (8)"],["trick","Trick Shots"],["practice","Practice"]];
export const DART_MODES=[["301","301"],["501","501"],["701","701"],["cricket","Cricket"],["clock","Around the Clock"],["shanghai","Shanghai"],["high","High Score (9 darts)"],["count","Count Up (8 rounds)"],["double","Double Around the Clock"],["practice","Practice"]];
export const loungeModes=id=>id==="pool"?POOL_MODES:DART_MODES;
export const POOL={x:1.10,z:.55,y:.72,r:.029,pocket:.075};
export const POCKETS=[[-POOL.x,-POOL.z],[0,-POOL.z],[POOL.x,-POOL.z],[-POOL.x,POOL.z],[0,POOL.z],[POOL.x,POOL.z]];
export const BALL_COLORS=[0xf5f2e4,0xe8bb25,0x265ba9,0xc43439,0x75459c,0xe47927,0x22834e,0x862c31,0x171820,0xe8bb25,0x265ba9,0xc43439,0x75459c,0xe47927,0x22834e,0x862c31];
const ball=(n,x,z)=>({n,x,z,vx:0,vz:0,side:0,top:0,bank:0,roll:0});
const stopped=b=>Math.hypot(b.vx,b.vz)<.018;
const seatNames=n=>Array.from({length:n},(_,i)=>i?"Bot "+i:"You");
function rack(p){const n=p.mode==="nine"?9:p.mode==="ten"?10:15;const order=p.mode==="nine"?[1,2,3,4,9,5,6,7,8]:p.mode==="ten"?[1,2,3,4,10,5,6,7,8,9]:[1,9,2,10,8,3,4,11,5,12,13,6,14,7,15];let i=0;const rows=p.mode==="nine"?[1,2,3,2,1]:p.mode==="ten"?[1,2,3,4]:[1,2,3,4,5];p.balls=[ball(0,-.59,0)];for(let row=0;row<rows.length;row++)for(let j=0;j<rows[row]&&i<n;j++)p.balls.push(ball(order[i++],.36+row*POOL.r*1.77,(j-(rows[row]-1)/2)*POOL.r*2.04));}
const TRICK_GOALS=["Pocket the object ball","Bank a ball off a cushion into a pocket","Pot a ball in a side pocket","Combo: hit 1 first and pot 2","Pot both balls in one shot"];
function trickRack(p){const k=p.challenge%5;p.balls=[ball(0,-.68,-.20+.10*k),ball(1,.35,.12*k-.20),...(k>=2?[ball(2,.72,-.22)]:[])];p.message=TRICK_GOALS[k];}
export function initPool(mode,level=5,rules={}){const count=mode==="cut"?3:["trick","practice"].includes(mode)?1:2,p={mode,level,rules:{foul:rules.foul==="kitchen"?"kitchen":"hand",call:["slop","pocket","shot","eight"].includes(rules.call)?rules.call:"slop"},breaking:mode!=="trick"&&mode!=="practice",call:null,cursor:{x:0,z:0},soundSeq:0,turn:0,names:seatNames(count),points:Array(count).fill(0),groups:Array(count).fill(null),angle:0,englishX:0,englishY:0,charge:0,holding:false,phase:"aim",wait:0,shots:0,first:null,potted:[],scratch:false,rail:false,challenge:0,winner:null,message:"Break the rack",balls:[]};if(mode==="trick")trickRack(p);else rack(p);return p;}
export const cueBall=p=>p.balls.find(b=>b.n===0);
export const callRequired=p=>!p.breaking&&p.rules.call!=="slop"&&(p.rules.call!=="eight"||p.mode==="eight"&&legalBalls(p).some(b=>b.n===8));
export function preparePoolTurn(p,placement=false){
 p.call=null;p.cursor={x:0,z:0};p.holding=false;p.charge=0;
 if(placement){p.phase="place";const b=cueBall(p);p.cursor={x:b?.x??-.65,z:b?.z??0};return;}
 p.phase=callRequired(p)?"call":"aim";
}
export function poolPlacementValid(p,x,z){return Math.abs(x)<=POOL.x-POOL.r&&Math.abs(z)<=POOL.z-POOL.r&&(p.rules.foul!=="kitchen"||x<=-POOL.x/2)&&p.balls.every(b=>!b.n||Math.hypot(x-b.x,z-b.z)>=POOL.r*2.05)&&POCKETS.every(([a,b])=>Math.hypot(x-a,z-b)>POOL.pocket);}
export function movePoolCursor(p,x,z,dt,absolute=false){if(!p||p.turn!==0||!["place","call"].includes(p.phase))return;const dead=v=>Math.abs(v)<.18?0:v;p.cursor.x=clamp(absolute?x:p.cursor.x+dead(x)*dt*.95,-1.29,1.29);p.cursor.z=clamp(absolute?z:p.cursor.z+dead(z)*dt*.95,-.73,.73);if(p.phase==="place"&&poolPlacementValid(p,p.cursor.x,p.cursor.z)){const b=cueBall(p);if(b){b.x=p.cursor.x;b.z=p.cursor.z;}}}
export function poolPick(p){if(!p)return null;const {x,z}=p.cursor;const k=POCKETS.findIndex(([a,b])=>Math.hypot(x-a,z-b)<.095);if(k>=0)return {type:"pocket",id:k};const b=p.balls.find(b=>b.n&&Math.hypot(x-b.x,z-b.z)<.047);if(b)return {type:"ball",id:b.n};if(Math.abs(x)>1.08)return {type:"rail",id:x<0?"left":"right"};if(Math.abs(z)>.53)return {type:"rail",id:z<0?"top":"bottom"};return null;}
export function confirmPoolCursor(p){if(!p||p.turn!==0)return false;
 if(p.phase==="place"){if(!poolPlacementValid(p,p.cursor.x,p.cursor.z)){p.message="Choose a clear legal cue-ball position";return false;}const b=cueBall(p);b.x=p.cursor.x;b.z=p.cursor.z;preparePoolTurn(p);p.message="Cue ball placed";return true;}
 if(p.phase!=="call")return false;const pick=poolPick(p);if(!pick)return false;const c=p.call??={route:[],target:null,pocket:null};
 if(pick.type==="pocket"){if(c.target==null){p.message="Select the ball to pocket first";return false;}c.pocket=pick.id;p.phase="aim";p.message="Shot called · aim and shoot";return true;}
 if(p.rules.call==="shot"){
 if(pick.type==="ball"&&c.route.includes("b"+pick.id)){c.target=pick.id;p.message="Select the intended pocket";return true;}
 c.route.push((pick.type==="ball"?"b":"r")+pick.id);p.message="Select next contact; select scoring ball again to mark it green";return true;
 }
 if(pick.type==="ball"&&(p.rules.call!=="eight"||pick.id===8)){c.target=pick.id;c.route=[];p.message="Select the intended pocket";return true;}return false;
}
export function undoPoolCall(p){if(!p||p.turn!==0)return;if(p.phase==="aim"&&callRequired(p)&&!p.holding){p.phase="call";p.call=null;return;}if(p.phase==="call"){if(p.call?.target!=null)p.call.target=null;else p.call?.route.pop();}}
export function calledPot(p,b){if(!callRequired(p))return true;const c=p.call;if(!c||c.target!==b.n||c.pocket!==b.pocket)return false;return p.rules.call!=="shot"||JSON.stringify(b.route??[])===JSON.stringify(c.route);}
export const poolReady=p=>p.phase==="aim"&&p.turn===0&&p.winner===null;
export function adjustPool(p,ax,ex,ey,dt){if(!p||!poolReady(p))return;const dead=v=>Math.abs(v)>.20?v:0;p.angle=(p.angle+dead(ax)*dt*1.8)%TAU;p.englishX=clamp(p.englishX+dead(ex)*dt*.85,-1,1);p.englishY=clamp(p.englishY-dead(ey)*dt*.85,-1,1);}
export function holdPool(p){if(p&&poolReady(p)&&!p.holding){p.holding=true;p.charge=0;}}
function legalBalls(p){const list=p.balls.filter(b=>b.n);if(p.mode==="nine"||p.mode==="ten"||p.mode==="rotation")return list.slice().sort((a,b)=>a.n-b.n).slice(0,1);if(p.mode==="eight"&&p.groups[p.turn]!=null){const g=list.filter(b=>b.n!==8&&(b.n<8?0:1)===p.groups[p.turn]);return g.length?g:list.filter(b=>b.n===8);}if(p.mode==="cut")return list.filter(b=>Math.floor((b.n-1)/5)!==p.turn);return list.filter(b=>p.mode!=="eight"||b.n!==8);}
function strike(p,power,angle=p.angle){const b=cueBall(p);if(!b)return false;p.phase="moving";p.holding=false;p.charge=0;p.first=null;p.scratch=false;p.potted=[];p.rail=false;p.legal=legalBalls(p).map(b=>b.n);p.breakShot=p.breaking;p.railBalls=new Set();p.shots++;p.elapsed=0;for(const q of p.balls){q.bank=0;q.route=q.n===0?[]:null;}p.soundSeq++;p.sound="cue";const v=.55+4.4*clamp(power,.08,1);b.vx=Math.cos(angle)*v;b.vz=Math.sin(angle)*v;b.side=p.englishX;b.top=p.englishY;p.message=p.names[p.turn]+" shooting";return true;}
function cueStroke(p,power,angle=p.angle){p.stroke={power,angle,t:0};p.holding=false;p.phase="stroke";return true;}
export function releasePool(p){if(!p?.holding||!poolReady(p))return false;return cueStroke(p,Math.max(.08,p.charge));}
function respot(p,n){for(let i=0;i<30;i++){const x=(n===0?-.59:.36)+i*.035,z=0;if(p.balls.every(b=>Math.hypot(b.x-x,b.z-z)>POOL.r*2.1)){p.balls.push(ball(n,x,z));return;}}p.balls.push(ball(n,-.80,.30));}
function win(p,i){p.winner=i;p.phase="done";p.message=p.names[i]+" wins";}
function nextTurn(p){let k=p.turn;for(let i=0;i<p.names.length;i++){k=(k+1)%p.names.length;if(p.mode!=="cut"||p.balls.some(b=>b.n&&Math.floor((b.n-1)/5)===k))break;}p.turn=k;}
function settlePool(p){const player=p.turn,mode=p.mode,legal=p.legal.includes(p.first),isBreak=p.breakShot,qualified=p.potted.filter(b=>calledPot(p,b)),missedCall=callRequired(p)&&p.potted.length>0&&!qualified.length,foul=p.scratch||!legal||(!p.potted.length&&(isBreak&&mode==="eight"?(p.railBalls?.size??0)<4:!p.rail));let earned=0,keep=false;
 if(mode==="practice"||mode==="trick"){earned=p.potted.length;if(mode==="trick"){const ok=!foul&&p.potted.some(b=>p.challenge===0?b.n===1:p.challenge===1?b.bank>0:p.challenge===2?b.pocket===1||b.pocket===4:p.challenge===3?b.n===2&&p.first===1:b.n===1&&p.potted.some(q=>q.n===2));if(ok)p.points[0]+=10;p.challenge++;if(p.challenge>=5){win(p,0);return;}trickRack(p);}else{p.points[0]+=earned;if(!p.balls.some(b=>b.n))rack(p);}}
 else if(mode==="eight"){const eight=p.potted.some(b=>b.n===8);
 if(isBreak){if(eight)respot(p,8);earned=p.potted.filter(b=>b.n!==8).length;keep=!foul&&earned>0;}
 else{if(eight){const eligible=p.groups[player]!=null&&p.legal.includes(8),called=qualified.some(b=>b.n===8);win(p,!foul&&eligible&&called?player:1-player);return;}
 if(!foul&&p.groups[player]==null&&qualified.length){p.groups[player]=qualified[0].n<8?0:1;p.groups[1-player]=1-p.groups[player];}
 earned=qualified.filter(b=>(b.n<8?0:1)===p.groups[player]).length;keep=!foul&&earned>0;}}
 else if(mode==="nine"||mode==="ten"){const end=mode==="nine"?9:10;if(p.potted.some(b=>b.n===end)){if(!foul&&qualified.some(b=>b.n===end)&&(mode==="nine"||p.first===end)){win(p,player);return;}respot(p,end);}earned=qualified.filter(b=>b.n!==end).length;keep=!foul&&earned>0;}
 else if(mode==="cut"){earned=qualified.filter(b=>Math.floor((b.n-1)/5)!==player).length;const alive=p.names.map((_,i)=>i).filter(i=>p.balls.some(b=>b.n&&Math.floor((b.n-1)/5)===i));if(alive.length===1){win(p,alive[0]);return;}keep=!foul&&earned>0;}
 else{for(const b of p.potted){const qualifies=!foul&&qualified.includes(b)&&(mode!=="bank"||b.bank>0)&&(mode!=="one"||b.pocket===(player===0?0:3));if(qualifies)earned+=mode==="rotation"?b.n:1;else respot(p,b.n);}p.points[player]=Math.max(0,p.points[player]+earned-(foul?1:0));const target={straight:25,rotation:61,bank:5,one:8}[mode];if(p.points[player]>=target){win(p,player);return;}if(!p.balls.some(b=>b.n)){rack(p);}keep=!foul&&earned>0;}
 if(["eight","nine","ten","cut"].includes(mode))p.points[player]+=earned;
 if(p.scratch){p.balls=p.balls.filter(b=>b.n);respot(p,0);}if(!cueBall(p))respot(p,0);
 if(foul&&mode!=="practice"&&mode!=="trick"){const cue=cueBall(p);p.balls=p.balls.filter(b=>b!==cue);respot(p,0);}
 if(!keep&&p.names.length>1)nextTurn(p);p.breaking=false;preparePoolTurn(p,foul&&mode!=="practice"&&mode!=="trick");p.wait=.8;p.angle=0;p.englishX=0;p.englishY=0;p.message=mode==="trick"?TRICK_GOALS[p.challenge]:foul?"Foul — "+p.names[p.turn]+" next":missedCall?"Called shot missed — "+p.names[p.turn]+" next":p.names[p.turn]+" to shoot";
}
function poolStep(p,dt){for(const b of p.balls){const v=Math.hypot(b.vx,b.vz);if(v>.018){b.vx+=-b.vz*b.side*.12*dt;b.vz+=b.vx*b.side*.12*dt;const f=Math.max(0,1-(.30+v*.13)*dt/v);b.vx*=f;b.vz*=f;b.roll+=v*dt/POOL.r;b.x+=b.vx*dt;b.z+=b.vz*dt;}else b.vx=b.vz=0;b.side*=Math.exp(-dt*1.2);b.top*=Math.exp(-dt*1.4);}
 for(let i=0;i<p.balls.length;i++)for(let j=i+1;j<p.balls.length;j++){const a=p.balls[i],b=p.balls[j],x=b.x-a.x,z=b.z-a.z,d=Math.hypot(x,z),r=POOL.r*2;if(d>=r||d<1e-8)continue;const nx=x/d,nz=z/d,q=(r-d)/2;a.x-=nx*q;a.z-=nz*q;b.x+=nx*q;b.z+=nz*q;const v=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;if(v>0){if(p.first==null&&(a.n===0||b.n===0))p.first=a.n||b.n;const av=a.vx*nx+a.vz*nz,bv=-(b.vx*nx+b.vz*nz);const source=a.route!=null&&b.route==null?a:b.route!=null&&a.route==null?b:a.route!=null&&b.route!=null&&v>.025?(av>=bv?a:b):null;if(source){const dest=source===a?b:a;if(dest.n!==0)dest.route=[...source.route,"b"+dest.n];else if(v>.025)dest.route.push("b"+source.n);}p.sound="clack";p.soundSeq++;const impulse=v*.97;a.vx-=impulse*nx;a.vz-=impulse*nz;b.vx+=impulse*nx;b.vz+=impulse*nz;const cue=a.n===0?a:b.n===0?b:null;if(cue){const sign=cue===a?1:-1;cue.vx+=nx*sign*cue.top*v*.22;cue.vz+=nz*sign*cue.top*v*.22;cue.top*=.3;}}}
 p.balls=p.balls.filter(b=>{const k=POCKETS.findIndex(([x,z])=>Math.hypot(b.x-x,b.z-z)<POOL.pocket-.008);if(k>=0){if(b.n)p.potted.push({n:b.n,bank:b.bank,pocket:k,route:b.route?.slice()??[]});else p.scratch=true;p.sound="pocket";p.soundSeq++;return false;}for(const [pos,vel,limit,other] of [["x","vx",POOL.x,"vz"],["z","vz",POOL.z,"vx"]])if(Math.abs(b[pos])>limit-POOL.r){b[pos]=Math.sign(b[pos])*(limit-POOL.r);b[vel]=-Math.sign(b[pos])*Math.abs(b[vel])*.78;b[other]+=b.side*.11;b.bank++;if(b.route)b.route.push("r"+(pos==="x"?(b[pos]<0?"left":"right"):(b[pos]<0?"top":"bottom")));if(p.first!=null){p.rail=true;if(b.n)p.railBalls.add(b.n);}p.sound="rail";p.soundSeq++;}return true;});
}
function botPool(p,random){const cue=cueBall(p),targets=legalBalls(p);if(!cue||!targets.length){nextTurn(p);return;}let best=null;
 const pockets=p.mode==="one"?[POCKETS[p.turn===0?0:3]]:POCKETS;
 const clear=(x,z,xx,zz,exclude)=>{const dx=xx-x,dz=zz-z,l=dx*dx+dz*dz;return p.balls.every(b=>{if(exclude.includes(b.n))return true;const t=clamp(((b.x-x)*dx+(b.z-z)*dz)/Math.max(l,1e-9),0,1);return Math.hypot(b.x-x-t*dx,b.z-z-t*dz)>POOL.r*2.02;});};
 for(const t of targets)for(const pocket of pockets){const destinations=p.mode==="bank"?[-1,1].map(s=>[pocket[0],2*s*(POOL.z-POOL.r)-pocket[1]]):[pocket];for(const dest of destinations){const dx=dest[0]-t.x,dz=dest[1]-t.z,d=Math.hypot(dx,dz);if(d<.01)continue;const gx=t.x-dx/d*POOL.r*2,gz=t.z-dz/d*POOL.r*2,ax=gx-cue.x,az=gz-cue.z,l=Math.hypot(ax,az);if(ax*dx+az*dz<0)continue;const open=clear(cue.x,cue.z,gx,gz,[0,t.n])&&(p.mode==="bank"||clear(t.x,t.z,...pocket,[0,t.n]));const cost=l+d*.7+(open?0:5);if(!best||cost<best.cost)best={angle:Math.atan2(az,ax),cost,target:t.n,pocket:POCKETS.indexOf(pocket),route:["b"+t.n,...(p.mode==="bank"?["r"+(dest[1]<0?"top":"bottom")]:[])]};}}
 const t=targets[0];if(callRequired(p))p.call=best?{target:best.target,pocket:best.pocket,route:best.route}:{target:t.n,pocket:0,route:["b"+t.n]};const a=best?.angle??Math.atan2(t.z-cue.z,t.x-cue.x);p.angle=a+(random()-.5)*(.40-.035*p.level);p.englishX=0;p.englishY=0;cueStroke(p,.58+random()*.28,p.angle);}
export function tickPool(p,dt,random=Math.random){if(p.winner!==null)return true;if(p.holding)p.charge=Math.min(1,p.charge+dt*.65);if(p.phase==="stroke"){p.stroke.t+=dt;if(p.stroke.t>=.13){const {power,angle}=p.stroke;p.stroke=null;strike(p,power,angle);}return false;}if(p.phase==="place"){if(p.turn>0){const b=cueBall(p);outer:for(let x=-.95;x<=-.56;x+=.065)for(let z=-.42;z<=.42;z+=.065)if(poolPlacementValid(p,x,z)){b.x=x;b.z=z;break outer;}preparePoolTurn(p);}return false;}if(p.phase==="call"){if(p.turn>0){p.wait-=dt;if(p.wait<=0)botPool(p,random);}return false;}if(p.phase==="aim"){if(p.turn>0){p.wait-=dt;if(p.wait<=0)botPool(p,random);}return false;}p.elapsed+=dt;let left=dt;while(left>1e-7){const h=Math.min(left,1/240);poolStep(p,h);left-=h;}if(p.balls.every(stopped)||p.elapsed>15){for(const b of p.balls)b.vx=b.vz=0;settlePool(p);}return p.winner!==null;}
export function poolStatus(p){return (p.phase==="place"?(p.rules.foul==="kitchen"?"Place cue ball behind head string":"Ball in hand: place cue ball"):p.phase==="call"?"Call shot: select balls / rails / pocket":p.message)+" · "+p.names.map((n,i)=>n+": "+p.points[i]+(p.mode==="eight"&&p.groups[i]!=null?" ("+(p.groups[i]?"stripes":"solids")+")":p.mode==="cut"?" ("+(i*5+1)+"–"+(i*5+5)+")":"")).join(" | ")+(p.mode==="trick"?" · Challenge "+Math.min(5,p.challenge+1)+"/5":["nine","ten","rotation"].includes(p.mode)?" · Lowest ball: "+(legalBalls(p)[0]?.n??"—"):"");}
export const DART_NUMBERS=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5],DART_R=.46,DART_Y=1.35,DART_Z=.56;
export function dartHit(x,y){const r=Math.hypot(x,y);if(r>.89)return {n:0,m:0,value:0};if(r<.037)return {n:25,m:2,value:50};if(r<.094)return {n:25,m:1,value:25};const a=(Math.atan2(x,y)+TAU)%TAU,n=DART_NUMBERS[Math.floor((a+Math.PI/20)/(Math.PI/10))%20],m=r>.84?2:r>.49&&r<.545?3:1;return {n,m,value:n*m};}
const cricket=[15,16,17,18,19,20,25];
export function initDarts(mode,level=5,ranged=1){const solo=mode==="practice";return {mode,level,names:seatNames(solo?1:2),turn:0,round:1,throws:0,points:Array(solo?1:2).fill(/^\d+$/.test(mode)?Number(mode):0),marks:Array.from({length:solo?1:2},()=>Object.fromEntries(cricket.map(n=>[n,0]))),targets:Array(solo?1:2).fill(1),startScore:Number(mode)||0,flight:null,landed:[],aim:{x:0,y:0},ranged,sway:{x:0,y:0,tx:0,ty:0,time:0,next:0},wait:0,winner:null,message:"Your turn",playerScore:0,shanghai:[],visits:0};}
// Ranged improves steadiness and release accuracy, with a nonzero skill floor.
export function dartAccuracy(level=1){const t=Math.min(1,Math.max(0,(Number(level)||1)-1)/98);return {sway:.115-.083*Math.sqrt(t),release:.115-.078*Math.sqrt(t)};}
export function dartAimPoint(p){const s=p.sway??{x:0,y:0};return {x:clamp(p.aim.x+s.x,-1.08,1.08),y:clamp(p.aim.y+s.y,-1.08,1.08)};}
function tickDartSway(p,dt,random){
 const s=p.sway??=( {x:0,y:0,tx:0,ty:0,time:0,next:0} ),a=dartAccuracy(p.ranged).sway;
 s.time+=dt;s.next-=dt;
 if(s.next<=0){const angle=random()*TAU,r=a*(.35+.65*random());s.tx=Math.cos(angle)*r;s.ty=Math.sin(angle)*r;s.next=.13+random()*.20;}
 // Continuous, slightly irregular motion; no instantaneous jumps or accumulated aim drift.
 const smooth=1-Math.exp(-dt*10);s.x+=(s.tx-s.x)*smooth;s.y+=(s.ty-s.y)*smooth;
}
export function aimDarts(p,x,y,dt){if(!p||p.turn!==0||p.flight||p.winner!==null)return;const dead=v=>Math.abs(v)<.16?0:Math.sign(v)*(Math.abs(v)-.16)/.84;p.aim.x=clamp(p.aim.x+dead(x)*dt*.85,-1,1);p.aim.y=clamp(p.aim.y-dead(y)*dt*.85,-1,1);}
export function throwDart(p,random=Math.random){if(!p||p.flight||p.winner!==null)return false;let x=p.aim.x,y=p.aim.y;if(p.turn){const mode=p.mode,remaining=p.points[p.turn];let n=20,r=.515;
 if(mode==="clock"||mode==="double"){n=p.targets[p.turn];r=mode==="double"?.865:.68;}else if(mode==="shanghai"){n=p.round;r=[.68,.865,.515][p.throws%3];}else if(mode==="cricket"){n=cricket.find(n=>p.marks[p.turn][n]<3)??cricket.find(n=>p.marks[1-p.turn][n]<3)??20;}else if(/^\d+$/.test(mode)){if(remaining===50){n=25;r=0;}else if(remaining<=40&&remaining%2===0){n=remaining/2;r=.865;}else if(remaining<61){n=remaining>40?remaining-40:remaining%2===1?1:remaining-2;if(n<1||n>20)n=1;r=.68;}}
 const a=DART_NUMBERS.indexOf(n)*Math.PI/10;x=n===25?0:Math.sin(a)*r;y=n===25?0:Math.cos(a)*r;if(n===25&&r!==0)y=.065;const err=.26-.022*p.level;x+=(random()-.5)*err*2;y+=(random()-.5)*err*2;
 }else{const aim=dartAimPoint(p),a=random()*TAU,r=Math.sqrt(random())*dartAccuracy(p.ranged).release;x=aim.x+Math.cos(a)*r;y=aim.y+Math.sin(a)*r;}p.flight={x,y,t:0};return true;}
function dartWin(p,i){p.winner=i;p.message=i===-1?"Draw":p.names[i]+" wins";}
function nextDartTurn(p){p.throws=0;p.turn=(p.turn+1)%p.names.length;if(!p.turn)p.round++;p.startScore=p.points[p.turn];p.landed=[];p.shanghai=[];p.wait=.75;const limit=p.mode==="high"?3:p.mode==="count"?8:p.mode==="shanghai"?20:Infinity;if(p.round>limit){dartWin(p,p.points[0]===p.points[1]?-1:p.points[0]>p.points[1]?0:1);return;}p.message=p.names[p.turn]+" to throw";}
function applyDart(p,hit){const i=p.turn,mode=p.mode;p.throws++;p.visits++;p.message=hit.n?(hit.m===3?"Triple ":hit.m===2?"Double ":"")+hit.n:"Miss";
 if(/^\d+$/.test(mode)){const left=p.points[i]-hit.value;if(left<0||left===1||left===0&&hit.m!==2){p.points[i]=p.startScore;if(i===0)p.playerScore=Number(mode)-p.startScore;nextDartTurn(p);p.message="Bust — "+p.names[p.turn]+" next";return;}p.points[i]=left;if(i===0)p.playerScore=Number(mode)-left;if(left===0){dartWin(p,i);return;}}
 else if(mode==="cricket"){if(cricket.includes(hit.n)){const old=p.marks[i][hit.n],extra=Math.max(0,old+hit.m-3);p.marks[i][hit.n]=Math.min(3,old+hit.m);if(p.marks[1-i][hit.n]<3)p.points[i]+=extra*hit.n;if(cricket.every(n=>p.marks[i][n]===3)&&p.points[i]>=p.points[1-i])dartWin(p,i);}}
 else if(mode==="clock"||mode==="double"){if(hit.n===p.targets[i]&&(mode!=="double"||hit.m===2)){p.targets[i]++;p.points[i]++;if(p.targets[i]>20)dartWin(p,i);}}
 else if(mode==="shanghai"){if(hit.n===p.round){p.points[i]+=hit.value;p.shanghai.push(hit.m);if(new Set(p.shanghai).size===3)dartWin(p,i);}}
 else p.points[i]+=hit.value;
 if(p.winner!==null)return;if(p.throws>=3)nextDartTurn(p);else p.wait=.45;
}
export function tickDarts(p,dt,random=Math.random){if(p.winner!==null)return true;if(p.turn===0&&!p.flight)tickDartSway(p,dt,random);if(p.flight){p.flight.t+=dt;if(p.flight.t>=.32){const f=p.flight;p.flight=null;p.landed.push(f);applyDart(p,dartHit(f.x,f.y));}return p.winner!==null;}if(p.turn){p.wait-=dt;if(p.wait<=0)throwDart(p,random);}return false;}
export function dartsStatus(p){const mode=p.mode;return p.message+" · "+p.names.map((n,i)=>n+": "+(mode==="clock"||mode==="double"?p.targets[i]:p.points[i])+(mode==="cricket"?" ("+cricket.map(k=>k+":"+p.marks[i][k]).join(" ")+")":"")).join(" | ")+" · Round "+p.round+" · Dart "+Math.min(3,p.throws+1);}
export function loungeScore(id,p){return id==="pool"?Math.max(0,p.points[0]*10+(p.winner===0?100:0)):Math.max(0,(/^\d+$/.test(p.mode)?p.playerScore:p.points[0])+(p.winner===0?100:0));}
