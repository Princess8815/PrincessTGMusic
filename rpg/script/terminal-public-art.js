import {STATION_ROOMS,STATION_WALLS,STATION_APRON,RESTROOMS,RESTROOM_STALLS} from "./terminal-public-layout.js?v=station-sweep-1-full-size-1-level-boarding-1-station-approach-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-guards-1";
const brick=0xa47761,trim=0xe3d1ad,plinth=0x7e766f,beam=0x304757,roof=0x33505b,glass=0x9bc4d2,light=0xffe6b0;
const colors={lobby:0xd8ba93,platforms:0xafb3ac,tickets:0xb9a08a,waiting:0xc4a47b,market:0xbd9773,restrooms:0xb8d0c9,downstairs:0xb0af9e};
export function drawCentralConcourse(add,terminal,ground,sign,frame){
 const y=terminal.height??ground(terminal.x,terminal.z),pos=frame.toWorld;
 const box=(c,u,h,v,w,t,d,rz=0,rx=0,kind="box")=>{const [x,z]=pos(u,v);add(kind,c,x,y+h,z,w,t,d,-frame.r*Math.PI/2,rz,rx);};
 const label=(text,u,h,v,w,t,axis="u",side=1)=>{
  const f=axis==="u"?{r:frame.r-1,toWorld:(a,b)=>pos(u+b,v-a)}:{r:frame.r,toWorld:(a,b)=>pos(u+a,v+b)};
  sign(text,0,y+h,0,w,t,false,f,side<0);
 };
 const block=(c,axis,a,m,h,length,height,thickness,kind="box")=>axis==="u"?box(c,a,h,m,thickness,height,length,0,0,kind):box(c,m,h,a,length,height,thickness,0,0,kind);
 for(const q of [...STATION_ROOMS,STATION_APRON]){
  const u=(q.u0+q.u1)/2,v=(q.v0+q.v1)/2,w=q.u1-q.u0,d=q.v1-q.v0;
  if(q.id==="downstairs"){
   // No slab across the descending stairwell. The side walls and roof are shared with the ticket hall.
   box(colors.downstairs,u,-.06,18.5,w,.155,1);
   box(roof,u,4.01,v,w+.25,.22,d+.2);
   box(trim,u,3.89,v,w-.1,.07,d-.1,0,0,"ceiling-box");
   continue;
  }
  box(colors[q.id]??0xb5a58c,u,-.0575,v,w,.155,d);
  box(plinth,u,-.25,v,w,.27,d);
  if(!q.id)continue;
  const inlay=q.id==="lobby"?0x9c785b:q.id==="platforms"?0x6a8c88:0xa58b71;
  for(const off of [-1,1])box(inlay,u+off*(w/2-.30),.022,v,.095,.018,d-.16);
  for(let x=q.u0+.62;x<q.u1-.2;x+=1.28)box(0xc6ac8f,x,.024,v,.018,.009,d-.35);
  if(q.id==="lobby"){
   // The taller atrium has a raised, glazed central lantern and arched trusses.
   const opening=1.38;
   for(const side of [-1,1]){
    box(roof,u+side*(w+opening)/4,5.53,v,(w-opening)/2+.33,.22,d+.53);
    box(trim,u+side*(w+opening)/4,5.40,v,(w-opening)/2+.15,.089,d+.06,0,0,"ceiling-box");
    box(glass,u+side*.62,5.92,v,1.45,.12,d+.36,-side*.30,0,"station-glass");
    box(beam,u+side*.75,5.78,v,.093,.16,d+.55);
   }
   box(beam,u,6.15,v,.17,.18,d+.51);
   for(let z=q.v0+.22;z<=q.v1;z+=3.35){
    for(let j=0;j<10;j++){
     const a=Math.PI*j/10,b=Math.PI*(j+1)/10,x1=u+2.75*Math.cos(a),x2=u+2.75*Math.cos(b),h1=4.22+1.46*Math.sin(a),h2=4.22+1.46*Math.sin(b);
     box(0x8b603e,(x1+x2)/2,(h1+h2)/2,z,Math.hypot(x2-x1,h2-h1)+.05,.11,.17,Math.atan2(h2-h1,x2-x1));
    }
    for(const cup of [-1,1])box(light,u+cup*1.72,4.22,z,.38,.17,.41,0,0,"glow-box");
   }
   for(const edge of [q.v0,q.v1]){box(brick,u,5.07,edge,w,.77,.24);box(glass,u,5.77,edge,1.54,.76,.12,0,0,"station-glass");}
  }else{
   box(roof,u,q.height+.17,v,w+.22,.22,d+.25);
   box(0xe2d6b9,u,q.height-.06,v,w-.13,.12,d-.13,0,0,"ceiling-box");
   for(let j=q.v0+1.24;j<q.v1-.55;j+=3.15)box(light,u,q.height-.19,j,1.16,.085,.19,0,0,"glow-box");
  }
 }
 for(const {axis,at,from,to,style,name} of STATION_WALLS){
  const mid=(from+to)/2,len=to-from;
  const lobby=axis==="u"&&(at===8.5||at===14.5)||axis==="v"&&(at===-6||at===18)&&mid>=8.5&&mid<=14.5;
  const top=lobby?5.42:3.78;
  if(style==="door"){
   const main=name==="WILLOWFIN CENTRAL",clear=main?3.28:2.56;
   block(trim,axis,at,mid,clear+.13,len+.16,.26,.40);
   for(const a of [from,to])block(trim,axis,at,a,clear/2,.16,clear,.38);
   if(top>clear+.30)block(brick,axis,at,mid,(clear+.30+top)/2,len,top-clear-.30,.22);
   const primary=name==="WILLOWFIN CENTRAL",w=Math.min(len+.10,primary?3.62:3.20);
   if(name){
    if(axis==="u"){
     label(name,at+.233,2.71,mid,w,.335,"u",1);
     if(!primary)label(name==="PLATFORM 1"?"TICKETS · EXIT":name,at-.233,2.71,mid,w,.335,"u",-1);
    }else{
     if(primary){
      block(beam,axis,at-.221,mid,3.77,len-.14,.52,.16);
      label(name,mid,3.77,at-.321,len-.32,.37,"v",-1);
     }else{
      label(name,mid,2.71,at-.233,w,.335,"v",-1);
      label(name,mid,2.71,at+.233,w,.335,"v",1);
     }
    }
   }
   continue;
  }
  if(style==="window"&&len>1.4){
   block(brick,axis,at,mid,.67,len,1.34,.25);
   block(trim,axis,at,mid,1.34,len,.125,.335);
   block(glass,axis,at,mid,2.03,len,1.30,.09,"station-glass");
   block(brick,axis,at,mid,(2.72+top)/2,len,top-2.72,.25);
   const n=Math.ceil(len/1.34);
   for(let i=0;i<=n;i++)block(beam,axis,at,from+i*len/n,2.04,.086,1.38,.17);
  }else block(style==="partition"?0xb7cbc4:style==="pier"?0xbc9278:brick,axis,at,mid,top/2,len,top,.24);
  block(plinth,axis,at,mid,.15,len,.28,.31);
  if(style!=="partition")block(trim,axis,at,mid,top-.22,len,.12,.30);
 }
 // Waiting room furniture is tucked inside the room instead of into the circulation aisles.
 for(const [u,v] of [[4.50,10.2],[4.50,15.6],[7.48,16.55]]){
  box(0x775641,u,.48,v,.85,.15,2.10);
  box(0x6f9d96,u+.05,.59,v,.79,.12,2.02);
  box(0x405e60,u-.37,.85,v,.12,.54,2.00);
  for(const z of [-.77,.77])box(beam,u,.23,v+z,.61,.45,.12);
 }
 // Tiled public washrooms: walk around each privacy screen before reaching
 // the sink counter and raised stall partitions.
 for(const q of RESTROOMS){
  const dir=Math.sign(q.front-q.back),divider=0x536c6b,porcelain=0xece9dd,chrome=0x9caeae;
  box(divider,15.51,1.20,q.back+(q.front-q.back)*.68,.16,2.40,2.10);
  for(let u=14.79;u<20;u+=.47)for(let v=q.v0+.235;v<q.v1;v+=.47)
   box(Math.floor(u/.47+v/.47)%2?0xc7d1c7:0xcdd7cc,u,.028,v,.453,.018,.453);
  box(0x596d69,18.38,.84,q.sinkV,2.72,.19,.65);
  for(const u of [17.54,18.38,19.22]){
   box(porcelain,u,.945,q.sinkV,.65,.052,.52);
   box(0x8aa7a4,u,.976,q.sinkV,.41,.019,.23);
   box(chrome,u,1.04,q.sinkV-dir*.16,.065,.16,.057);
   box(chrome,u,1.105,q.sinkV-dir*.12,.065,.046,.14);
   box(0x647475,u,1.55,q.sinkV+dir*.255,.61,.70,.055);
   box(0xb8d0d6,u,1.55,q.sinkV+dir*.22,.55,.64,.027);
  }
  for(const [a,b] of RESTROOM_STALLS){
   const m=(a+b)/2,wide=b-a>1.6,d=wide?1.23:.81,side=(b-a-d)/2;
   const stallV=(q.back+q.front)/2,toiletV=q.back+dir*.37;
   box(divider,a,1.02,stallV,.10,1.73,Math.abs(q.back-q.front));
   for(const u of [a+.05,b-.05])box(chrome,u,1.04,q.front,.06,2.08,.14);
   for(const u of [a+side/2,b-side/2])box(divider,u,1.02,q.front,side,1.73,.12);
   // An inward-open leaf leaves the actual doorway and its approach clear.
   box(divider,b-.075,1.01,q.front-dir*.39,.084,1.69,.78);
   box(chrome,b-.16,1.13,q.front-dir*.68,.09,.045,.16);
   if(wide){
    box(chrome,a+.19,.83,stallV,.08,.055,1.10);
    label("ACCESSIBLE",m,2.20,q.front+dir*.04,.97,.21);
   }
   box(porcelain,m,.22,toiletV+dir*.10,.37,.44,.46);
   box(porcelain,m,.48,toiletV+dir*.11,.54,.14,.58);
   box(0x829e9d,m,.553,toiletV+dir*.14,.28,.013,.31);
   box(porcelain,m,.71,toiletV-dir*.21,.53,.47,.22);
   box(chrome,m+.13,.97,toiletV-dir*.20,.08,.022,.034);
   box(0x687473,a+.13,.88,stallV,.13,.18,.22);
  }
 }
 // Arrival is a clear axis into the lobby. Wayfinding is fixed to the
 // masonry at the cross hall, not hanging in front of the doors.
 box(beam,8.675,2.24,-.15,.13,.55,2.70);
 box(beam,8.54,2.42,11.04,.19,.36,2.08);
 label("LOWER CONCOURSE  →",8.646,2.42,11.04,1.98,.26);
 for(let v=12.8;v<17.8;v+=.83)box(0x497377,6.32,.030,v,.115,.018,.73);

 label("← TICKETS     PLATFORMS →",8.76,2.24,-.15,2.59,.37);
 for(const u of [8.86,13.37]){
  box(plinth,u,.36,-6.15,.30,.72,.54);
  box(brick,u,1.85,-6.14,.28,2.36,.32);
  box(trim,u,3.14,-6.15,.40,.18,.62);
  box(beam,u,2.36,-6.37,.27,.21,.18);
  box(light,u,2.52,-6.38,.21,.21,.17,0,0,"glow-box");
 }
 // Open glazed door leaves stay parked against the jambs. One real threshold,
 // a shallow rain canopy and a stone apron establish the public address.
 for(const u of [9.23,13.00]){
  box(beam,u,1.48,-6.46,.10,2.91,1.01);
  box(glass,u+.002,1.77,-6.47,.112,1.72,.82,0,0,"station-glass");
  box(trim,u,2.98,-6.46,.15,.12,1.04);
  box(0xc9a26c,u,1.17,-6.83,.17,.075,.27);
 }
 box(trim,11.12,3.39,-6.30,4.07,.15,.70);
 box(roof,11.12,3.49,-6.46,4.60,.17,1.16);
 box(beam,11.12,3.42,-7.04,4.64,.19,.09);
 for(const u of [9.04,13.21])box(beam,u,3.16,-6.62,.075,.08,.83,0,-.31);
 for(let u=8.9;u<13.55;u+=.63)box(0x9b9181,u,.020,-6.55,.56,.012,1.63);
 box(0x455c58,11.12,.020,-5.30,3.55,.012,1.22);
 box(0x9a8868,11.12,.026,-4.66,3.60,.033,.065);
}
