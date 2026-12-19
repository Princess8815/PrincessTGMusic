// Native architectural meshes for the three trial wings. Decorative geometry
// occupies the existing walls or sits above player movement; collision is untouched.
const TAU=Math.PI*2;
const theme=[
 {wall:0x55413f, mortar:0x2d262e, trim:0x87634b, base:0x3d3336, bright:0xd0945e, ceiling:0x382b33},
 {wall:0x798da1, mortar:0x39485d, trim:0x9bb8c4, base:0x4b6179, bright:0xc8e1dc, ceiling:0x496478},
 {wall:0x544959, mortar:0x302735, trim:0x938096, base:0x3f3544, bright:0xc6a47d, ceiling:0x3b2d44},
];
const shades=[
 [0x604747,0x6e534a,0x594345,0x77584d],
 [0x7d95a5,0x87a1ad,0x67859b,0x748d9e],
 [0x604e61,0x6c576b,0x57495a,0x6c5a65],
];
export function wingPerimeterTile(w,x,z){
 return w.essenceTrial&&!w.essenceTrialHub&&x>=0&&z>=0&&x<w.width&&z<w.height&&
  (x===0||z===0||x===w.width-1||z===w.height-1);
}
export function drawWingInterior(add,w){
 const i=w.essenceTrialIndex,mat=theme[i];if(!mat)return;
 const box=(c,x,y,z,a,b,d,ry=0,rz=0,rx=0)=>add("box",c,x,y,z,a,b,d,ry,rz,rx);
 const pipe=(c,x,y,z,a,b,d,ry=0,rz=0,rx=0)=>add("cylinder",c,x,y,z,a,b,d,ry,rz,rx);
 const rock=(c,x,y,z,a,b,d,ry=0,rz=0)=>add("rock",c,x,y,z,a,b,d,ry,rz);
 const lit=(c,x,y,z,a,b,d,ry=0,rz=0,rx=0)=>add("glow-box",c,x,y,z,a,b,d,ry,rz,rx);
 const wallFrame=(side,u,v,y,fn,...parts)=>{
  if(side===0)return fn(parts[0],u,y,v,...parts.slice(1));
  if(side===1)return fn(parts[0],w.width-v,y,u,parts[3],parts[2],parts[1],...(parts.slice(4)));
  if(side===2)return fn(parts[0],w.width-u,y,w.height-v,...parts.slice(1));
  return fn(parts[0],v,y,w.height-u,parts[3],parts[2],parts[1],...(parts.slice(4)));
 };
 for(let side=0;side<4;side++){
  const span=side%2?w.height:w.width;
  const f=(c,u,y,v,a,b,d)=>wallFrame(side,u,v,y,box,c,a,b,d);
  const e=(c,u,y,v,a,b,d)=>wallFrame(side,u,v,y,lit,c,a,b,d);
  f(mat.mortar,span/2,2.22,.46,span,4.44,.88);
  f(mat.base,span/2,.23,.91,span,.46,.18);
  f(mat.trim,span/2,.48,1.00,span,.12,.14);
  f(mat.trim,span/2,3.25,.96,span,.14,.17);
  f(mat.bright,span/2,3.40,.99,span,.045,.12);
  f(mat.trim,span/2,4.26,.96,span,.16,.21);
  for(let row=0;row<5;row++){
   for(let u=1.65-(row%2)*.55;u<span-1;u+=2.05){
    const c=shades[i][(row*11+Math.floor(u)*7+side)%4];
    f(c,u,.78+row*.48,.915,1.98,.445,.10);
   }
  }
  for(const u of [2.9,7.4,12,16.6,21.1]){
   f(mat.base,u,.36,1.02,.54,.65,.21);
   f(mat.wall,u,1.85,.99,.20,2.48,.22);
   f(mat.trim,u,2.96,.98,.44,.15,.23);
   f(mat.trim,u,3.88,.98,.66,.53,.29);
   if(i===0){
    // Warm, recessed vent slots and wide floor-to-ceiling flues.
    f(0x221d27,u,1.62,.99,2.08,1.21,.18);
    f(0x654643,u,2.20,1.03,2.24,.17,.24);
    for(let j=0;j<8;j++){
     const x=u+(j-3.5)*.253;
     f(mat.trim,x,1.56,1.12,.056,1.04,.15);
     e(j%3===0?0xf08c43:0xcf502d,x,1.25,1.074,.21,.23,.066);
    }
    f(0x906246,u,3.72,1.05,.47,1.1,.35);
    f(0xb28c6e,u,3.82,1.08,.57,.12,.38);
   }else if(i===1){
    // Leaded, pointed prism windows on a warm-white limestone frame.
    f(0x273d52,u,1.95,1.002,1.77,1.83,.12);
    f(mat.bright,u,1.01,1.08,1.86,.13,.17);
    f(mat.bright,u,2.92,1.06,1.12,.12,.15);
    for(let j=0;j<5;j++){
     const h=[.83,1.36,1.57,1.36,.83][j],c=[0x4886c4,0x5aa8a8,0xafd4d7,0x9b87b9,0x665e9f][(j+side)%5];
     e(c,u+(j-2)*.29,1.25+h/2,1.086,.22,h,.057);
    }
    f(mat.trim,u,1.32,1.14,1.70,.065,.085);
    f(mat.trim,u,2.15,1.14,1.70,.065,.085);
   }else{
    f(0x392b39,u,1.63,.985,1.79,1.93,.13);
    for(let shelf=0;shelf<4;shelf++){
     const y=.72+shelf*.47;
     f(mat.trim,u,y,1.04,1.69,.065,.19);
     for(let j=0;j<6;j++){
      if((j*13+shelf*3+side)%7===1)continue;
      const size=.16+((j+shelf*2)%4)*.049,c=[0x94574c,0x86704f,0x75637f,0x62807b][(j*3+shelf+side)%4];
      f(c,u+(j-2.5)*.23,y+.033+size/2,1.061,.14+.027*(j%3),size,.18);
      f(0xd2b17a,u+(j-2.5)*.23,y+.05+size*.76,1.16,.12,.027,.018);
     }
    }
    f(mat.bright,u,2.58,1.07,1.91,.10,.18);
    e(0xd8975e,u,3.09,1.09,.21,.30,.113);
   }
  }
 }
 // Structural ceilings, beams and overhead pieces above the guardian hitboxes.
 for(const z of [3.7,8.9,14,19.2]){
  if(i===0){
   box(mat.ceiling,12,5.04,z,22,.18,5.19);
   box(0x44313a,12,4.76,z,22.30,.29,.42);
   for(const x of [4.9,19.1]){
    pipe(0x8c674f,x,4.43,z,.24,4.78,.24,0,0,Math.PI/2);
    box(0x6e5349,x,4.59,z,.53,.14,.41);
    lit(0xe59451,x,4.45,z,.34,.07,.24);
   }
  }else if(i===1){
   box(mat.ceiling,4.4,5.26,z,6.7,.23,5.18);
   box(mat.ceiling,19.6,5.26,z,6.7,.23,5.18);
   box(mat.trim,12,4.88,z,22,.16,.30);
   box(mat.trim,12,5.05,z+2.47,8.65,.28,.27);
   for(const [j,x] of [9.4,14.6].entries()){
    pipe(mat.trim,x,4.66,z,.045,.36,.045);
    rock(j?0x8dc5e4:0xa5d7cc,x,4.24,z,.50,.84,.53,j*.6,.4);
    add("glow-ball",j?0x86c5de:0xb2e5db,x,4.15,z,.20,.28,.19);
   }
  }else{
   for(const x of [4.5,12,19.5])box(mat.ceiling,x,5.03,z,7.18,.16,4.78);
   box(0x554050,12,4.62,z,22.30,.18,.21);
   for(const x of [5.2,13.8,19]){
    pipe(mat.bright,x,4.28,z,.055,.61,.055);
    box(mat.base,x,3.93,z,.34,.30,.34);
    lit(0xe2ac6f,x,3.96,z,.29,.22,.38);
   }
  }
 }
 if(i===0){
  // Service grates, rivets and floor guides beside the real stone lanes.
  for(const x of [5.5,18.5]){
   box(0x3c3336,x,.025,12.25,1.09,.026,11.3);
   box(0xa47759,x,.042,12.25,1.13,.030,.10);
   for(let z=6.8;z<17.8;z+=.30)box(0x706068,x,.040,z,.91,.024,.059);
   for(const d of [-.59,.59])box(0x9a6d51,x+d,.037,12.25,.055,.025,11.3);
  }
 }else if(i===1){
  // Cool ornamental inlays linked to the physical mixing prism.
  for(const [r,c] of [[2.7,0x86bcc6],[3.07,0xb3c7c6],[4.9,0x6e9db1]])add("ring",c,12.5,.035+r*.002,8.5,r*2,r*2,1,0,0,-Math.PI/2);
  for(let n=0;n<12;n++){
   const a=n*TAU/12;
   box(n%2?0x538a9f:0x97bac6,12.5+Math.sin(a)*4.86,.052,8.5+Math.cos(a)*4.86,.25,.024,.52,a);
  }
  for(const x of [7.6,17.4])box(0x7ca5b2,x,.023,15.0,.10,.027,12);
 }
}
