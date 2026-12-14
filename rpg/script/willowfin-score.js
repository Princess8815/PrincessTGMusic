// Original score: sixteen 4/4 bars at 96 BPM. All arrangements use one
// transport, so a change of scene keeps the beat rather than restarting it.
export const BEAT=60/96,BARS=16,LOOP_SECONDS=4*BEAT*BARS,SAMPLE_RATE=22050;
export const SCORE_MODES=Object.freeze(["title","village","interior","night","cave","loom","combat","boss"]);
const warm=[[45,57,60,64,71],[41,53,57,60,67],[48,55,60,64,69],[43,55,59,62,69],
 [45,57,60,64,67],[41,53,57,60,64],[50,57,62,65,69],[40,52,56,59,62]];
const deep=[[38,50,53,57,64],[34,46,50,53,60],[36,48,51,55,62],[33,45,48,52,59],
 [38,50,53,57,60],[34,46,50,53,57],[31,43,46,50,57],[33,45,49,52,55]];
const brightThemes=[
 [[.5,72,.65],[1.5,76,.9],[2.75,79,.58],[3.5,76,.4]],
 [[0,74,1.1],[1.75,72,.68],[2.75,69,.66]],
 [[.5,67,.58],[1.25,72,.9],[2.75,76,1.35]],
 [[.5,74,.62],[1.5,71,.56],[2.5,67,1.42]],
 [[.5,69,.6],[1.5,72,.68],[2.5,76,1.46]],
 [[0,77,.75],[1,76,1.15],[2.75,72,.78]],
 [[.5,74,.7],[1.5,77,.72],[2.75,81,1.1]],
 [[0,76,.83],[1.25,74,.6],[2.25,71,1.5]]
];
export function scoreMood(scene,minutes,hostile=false,active=true){
 if(!active)return "title";
 if(hostile)return scene?.enemies?.some(e=>e.boss&&e.alert&&e.hp>0)?"boss":"combat";
 if(scene?.essenceTrialHub||scene?.airSanctuary)return "loom";
 if(scene?.dungeon||scene?.mine||scene?.customMineFloor||scene?.deepMineFloor)return "cave";
 const outside=scene?.id==="outside"||scene?.id==="expedition"||scene?.balconyView;
 return outside?(Number.isFinite(minutes)&&(minutes%1440<360||minutes%1440>=1200)?"night":"village"):"interior";
}
export function scoreEvents(mode){
 if(!SCORE_MODES.includes(mode))throw Error("Unknown score arrangement");
 const urgent=mode==="combat"||mode==="boss",dark=mode==="cave"||mode==="boss",quiet=mode==="night"||mode==="loom";
 const events=[];
 for(let i=0;i<BARS;i++){
  const b=i*4,more=i>=8,ch=(dark?deep:warm)[i%8],root=ch[0];
  const put=(kind,beat,n,len,v,pan=0)=>events.push({kind,beat:b+beat,n,len,v,pan});
  if(mode==="title"){
   // A title-only arrangement: nylon strings, felt keys and a sustained
   // cello-like answer. Low register and overlapping tails, no bell ostinato.
   const opening=[
    [[.18,64,1.26],[1.67,67,.72],[2.64,69,1.27]],
    [[.15,67,1.32],[1.82,64,1.56]],
    [[.2,62,.82],[1.42,64,.7],[2.48,67,1.18]],
    [[.2,62,2.55]],
    [[.16,64,1.05],[1.63,69,.68],[2.62,72,1.18]],
    [[.16,69,1.26],[1.76,67,.64],[2.66,64,1.19]],
    [[.12,65,1.43],[1.91,62,1.62]],
    [[.18,64,2.62]]
   ][i%8];
   put("bass",0,root-12,3.78,.17,.01);
   for(const [beat,j,len,v] of [[.02,1,2.4,.205],[.67,2,1.88,.14],[1.37,3,2.32,.17],[2.45,4,1.42,.115],[3.12,2,1.18,.11]])
    put("guitar",beat,ch[j],len,v,-.39);
   for(const [beat,n,len] of opening)put("keys",beat,n+(more&&i%4===0?12:0),len,.29,.22);
   put("bow",.12,ch[2]-12,3.8,.125,-.1);
   put("bow",more?.52:1.02,ch[3]-(more?0:12),3.75-(more?.52:1.02),more?.118:.077,.51);
   if(more){
    put("guitar",.34,ch[3],1.54,.095,.37);
    put("drum",0,37,.44,.085,-.08);
    if(i%2===1)put("drum",2.5,42,.36,.062,.22);
   }
  }else if(mode==="village"||mode==="interior"){
   for(const [beat,j,len,v] of [[0,1,1.06,.15],[.75,3,1,.105],[1.45,4,.88,.12],[2.1,2,1,.13],[3,3,.9,.11],[3.6,4,.68,.085]]){
    put(mode==="village"?"guitar":"keys",beat,ch[j],len,v,-.32);
   }
   put("bass",0,root,1.5,.17,.02);put("bass",2.35,root+(i%2?7:12),1.05,.11,.04);
   if(mode==="village"||more)for(const [beat,n,len] of brightThemes[i%8])put(mode==="village"?"wood":"keys",beat,n-(mode==="interior"?12:0),len,.145,.24);
   if(more)put("bow",.22,ch[2],3.55,.065,.44);
  }else if(quiet||mode==="cave"){
   for(const [j,n] of ch.slice(1).entries())put("bow",j*.085,n-(dark&&j===0?12:0),3.97-j*.08,quiet?.063:.072,-.64+j*.44);
   put("bass",0,root,2.7,mode==="loom"?.07:.117,.08);
   for(const [beat,j,v] of [[.32,2,.12],[1.62,3,.09],[2.8,4,.107]])put("keys",beat,ch[j]+(dark?0:12),1.5,v,beat>2?.33:-.27);
   if((i+1)%2===0||more)put("wood",1.04,(mode==="loom"?ch[4]+12:ch[3]),1.97,mode==="loom"?.15:.086,.33);
   if(dark&&more)put("drum",2.03,38,.72,.07);
  }else if(urgent){
   for(const [j,beat] of [0,.5,1.5,2,2.75,3.5].entries())
    put("guitar",beat,ch[1+(j*3+i%2)%4]-(mode==="boss"&&j%2?12:0),.55,j%3===0?.15:.10,j%2?.28:-.31);
   for(const beat of (mode==="boss"?[0,1.5,2,3.25]:[0,2,3.5]))put("drum",beat,mode==="boss"?38:43,.53,beat===0?.25:.12,.04);
   put("bass",0,root,1.58,.235,-.08);put("bass",2,root+(i%2===0?0:7),1.56,.18,.12);
   for(const [j,n] of ch.slice(1,4).entries())put("bow",j*.065,n,3.75,.085,-.67+j*.55);
   for(const [beat,n,len] of brightThemes[(i+2)%8].slice(0,more?4:2))put(mode==="boss"?"bow":"wood",beat,n-(mode==="boss"?12:0),len*.92,.13,.32);
  }
 }
 return events;
}
