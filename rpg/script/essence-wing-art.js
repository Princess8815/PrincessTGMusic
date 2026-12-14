// Visual dressing only. Keep all primitives off playable routes and puzzle tiles.
export function drawWingInterior(add,w){
 const wing=w.essenceTrialIndex;if(![0,1,2].includes(wing))return;
 const box=(c,x,y,z,a,b,d,ry=0,rz=0)=>add("box",c,x,y,z,a,b,d,ry,rz);
 const cyl=(c,x,y,z,a,b,d,ry=0,rz=0)=>add("cylinder",c,x,y,z,a,b,d,ry,rz);
 const rock=(c,x,y,z,a,b,d,ry=0,rz=0)=>add("rock",c,x,y,z,a,b,d,ry,rz);
 const light=(c,x,y,z,s)=>add("glow-ball",c,x,y,z,s,s,s);
 const far=w.width-1.2,north=.86;
 // Thin floor inlay signals the encounter center without covering the floor.
 const accents=[0xba744e,0x527f90,0x786791],accent=accents[wing],rx=(w.width+1)/2,rz=w.height-8.5;
 for(const side of [-1,1])for(let i=0;i<4;i++){
  const x=rx+side*(2.45+i*.39),z=rz+(i%2-.5)*.44;
  box(accent,x,.013,z,.22,.016,.22,Math.PI/4);
 }
 // Overhead plates enclose the chambers, above the jump and sight lines.
 const ceiling=[0x534042,0x405569,0x4e435f][wing],lining=[0xa7775c,0x80a0b0,0x8d809b][wing];
 for(const x of [4,9.4,14.6,20])for(const z of [4.2,12,19.7])box(ceiling,x,4.91,z,5.4,.20,7.75);
 for(const z of [4.2,12,19.7]){
  box(lining,12,4.70,z,22,.19,.22);
  for(const x of [7.3,16.7]){
   box(ceiling,x,4.28,z,.08,.76,.08);
   box(lining,x,3.91,z,.48,.16,.46);
   add("glow-box",[0xf4ad74,0x9ee3e6,0xc9adfa][wing],x,3.81,z,.34,.10,.30);
  }
 }
 if(wing===0){
  // Furnace bays: blackened frames, embers, slatted vents and copper conduits.
  const coal=0x342c30,iron=0x554850,copper=0xb57950;
  for(const x of [3.5,8,17,21]){
   box(coal,x,.48,north,2.72,.94,.68);
   box(iron,x,.96,north,2.80,.14,.73);
   box(0x36222a,x,.46,north+.35,2.18,.63,.055);
   for(let j=0;j<6;j++){
    const xx=x+(j-2.5)*.35;
    box(0x74606a,xx,.49,north+.425,.058,.69,.082);
    add("glow-box",j%2?0xff8650:0xc94d31,xx,.25,north+.40,.26,.07,.055);
   }
   for(const dx of [-1,1]){cyl(copper,x+dx,1.19,north,.14,.52,.14);cyl(iron,x+dx,1.45,north,.26,.10,.26);}
   box(copper,x,1.52,north,2.30,.09,.10);
  }
  for(const x of [.85,far])for(const z of [4.5,10.5,16.5,20.3]){
   box(coal,x,.77,z,.33,1.52,.41);box(iron,x,.23,z,.39,.11,.48);
   box(copper,x,1.43,z,.39,.105,.52);
   light(0xffb577,x,1.65,z,.12);
  }
 }else if(wing===1){
  // Optical gallery: cool silvery housings with individually prismatic crystal forms.
  const colors=[0xed7388,0x82ddb0,0x68b5ec,0xc294f6];
  for(const [j,x] of [3.65,7.65,16.65,20.65].entries()){
   const tint=colors[j];box(0x384a60,x,.12,north,2.3,.24,.70);
   box(0x657f9d,x,.29,north,1.94,.095,.65);
   for(let k=0;k<3;k++){
    const xx=x+(k-1)*.46,h=k===1?1.14:.71;
    rock(tint,xx,.33+h/2,north,.32,h,.37,j*.7+k*.41,(k-1)*.18);
   }
   add("glow-ring",tint,x,.67,north+.38,1.65,1.17,1,0,0,0);
  }
  for(const x of [.80,far])for(const [j,z] of [4.7,8.8,13.2,17.4,20.7].entries()){
   const tint=colors[j%4];box(0x314956,x,1.12,z,.34,1.58,.87);
   box(0x758ca8,x,1.87,z,.43,.09,.96);
   rock(tint,x,1.26,z,.34,.96,.51,j*.63);
   light(tint,x,1.85,z,.14);
  }
 }else{
  // Receded broken bookcases, worn tablets and exposed rack rails; no new walls.
  const oak=0x514256,stone=0x6c6273;
  for(const x of [2.6,6.8,14.55,20.5]){
   box(stone,x,.12,north,2.34,.24,.59);
   box(oak,x,1.08,north,2.23,1.71,.31);
   for(const dx of [-1,1])box(0x817183,x+dx,1.12,north+.14,.12,1.91,.40);
   for(const y of [.36,.91,1.45,2.01])box(0x927e8d,x,y,north+.20,2.14,.08,.40);
   for(let shelf=0;shelf<3;shelf++)for(let i=0;i<5;i++){
    if((shelf*3+i+Math.floor(x))%5===1)continue;
    const h=.20+((i*7+shelf*3)%4)*.048;
    box([0x9a7459,0x596577,0x806470,0x8e8371][(i+shelf)%4],x+(i-2)*.275,.40+shelf*.55+h/2,north+.31,.18,h,.20,0,i===4?-.23:0);
   }
  }
  for(const x of [.80,far])for(const [j,z] of [3.1,8.9,15.8,20.5].entries()){
   const shade=j%2?0x7d6c7e:0x9a8788;
   rock(stone,x,.30,z,.41,.54,.74,j*.68,.19);
   box(shade,x,.61,z,.33,.83,.65,0,j%2?.18:-.18);
   light(0xb997e0,x,1.08,z,.102);
  }
  for(const x of [3.1,8.5,14.6,20.7])for(const z of [1.38,1.58]){
   box(0x625b71,x,.012,z,1.56,.02,.045);
  }
 }
}
