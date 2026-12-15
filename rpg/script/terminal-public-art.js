import {STATION_ROOMS,STATION_WALLS,STATION_APRON,CENTRAL_BRIDGE as B,CENTRAL_RAMPS as RAMPS,CENTRAL_TRACKS as TRACKS,centralRampLift} from "./terminal-public-layout.js";
const brick=0xa47761,trim=0xe3d1ad,plinth=0x7e766f,beam=0x304757,roof=0x33505b,glass=0x9bc4d2,light=0xffe6b0;
const colors={lobby:0xd8ba93,platforms:0xafb3ac,tickets:0xb9a08a,waiting:0xc4a47b,market:0xbd9773,restrooms:0xb8d0c9};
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
  box(colors[q.id]??0xb5a58c,u,-.06,v,w,.155,d);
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
     if(!primary)label(name,at-.233,2.71,mid,w,.335,"u",-1);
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
 // For each separate restroom, a toilet and basin remain inside the room.
 for(const [v,broad] of [[-4.5,false],[-.73,true]]){
  box(0xe2e7dc,19.30,.48,v,.76,.43,.88);
  box(0xe8ede4,19.64,.76,v,.25,.49,.59);
  box(0xe6eee6,18.33,.91,v+(broad?1.1:-1.12),.72,.13,.43);
  box(glass,18.39,1.48,v+(broad?1.32:-1.34),.54,.55,.027);
 }
 // Arrival is a clear axis into the lobby. Wayfinding is fixed to the
 // masonry at the cross hall, not hanging in front of the doors.
 box(beam,8.675,2.24,-.15,.13,.55,2.70);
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
 for(let u=8.9;u<13.55;u+=.63)box(0x9b9181,u,.025,-6.55,.56,.035,1.63);
 box(0x455c58,11.12,.034,-5.30,3.55,.037,1.22);
 box(0x9a8868,11.12,.026,-4.66,3.60,.033,.065);
 // Fences beside the railway discourage track access; the platform doors
 // face the train and boarding is by interaction, not by stepping down.
 for(const [i,u] of TRACKS.entries()){
  for(const side of [-1,1]){
   const a=u+side*.68;
   for(const v of [-8,-6,-4,-2,2,4,6,8])box(beam,a,.57,v,.11,1.16,.10);
   for(const v of [-5,5])box(beam,a,.92,v,.070,.09,7.7);
  }
  label(`PLATFORM ${i+1}`,RAMPS[i],2.35,-6.52,1.38,.26);
 }
 // Track overbridge is glazed all the way across, with its deck safely
 // above the coach roof. Four long, shallow access ramps land on platforms.
 const lo=RAMPS.at(-1)-B.width/2,hi=RAMPS[0]+B.width/2,width=hi-lo,v=(B.landing+B.end)/2;
 box(beam,(lo+hi)/2,B.rise-.10,v,width,.25,B.end-B.landing);
 box(trim,(lo+hi)/2,B.rise+.02,v,width,.07,B.end-B.landing-.10);
 box(roof,(lo+hi)/2,B.rise+2.24,v,width+.17,.17,B.end-B.landing+.22);
 for(let u=lo+.18;u<hi;u+=1.06)for(const edge of [B.end-.075,B.landing+.075]){
  box(beam,u,B.rise+1.06,edge,.076,2.14,.11);
  if(edge>B.landing+.2||!RAMPS.some(r=>Math.abs(u-r)<1))box(glass,u+.49,B.rise+1.27,edge,.97,1.30,.055);
 }
 for(const [i,u] of RAMPS.entries()){
  const span=B.landing-B.start,angle=Math.atan2(B.rise,span),distance=Math.hypot(span,B.rise);
  box(beam,u,B.rise/2-.07,(B.landing+B.start)/2,B.width,.24,distance,0,-angle);
  box(trim,u,B.rise/2+.045,(B.landing+B.start)/2,B.width-.15,.08,distance,0,-angle);
  for(let z=B.start+.4;z<B.landing;z+=1.14){
   const h=centralRampLift(z);
   for(const side of [-1,1])box(beam,u+side*(B.width/2-.05),h+.52,z,.08,1.06,.08);
  }
  for(const side of [-1,1])box(beam,u+side*(B.width/2-.05),B.rise/2+1.04,(B.landing+B.start)/2,.105,.10,distance,0,-angle);
  label(i===0?"FOOTBRIDGE":"P"+(i+1)+"  ·  RAMP",u,B.rise+1.90,B.landing-.07,1.42,.25);
 }
}
