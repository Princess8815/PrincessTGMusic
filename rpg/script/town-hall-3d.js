// Willowfin civic interior: model coordinates coincide with solid furniture tiles.
export const HALL_FIXTURES=Object.freeze([
 {x:4,z:4,w:2,d:1,kind:"desk"},
 {x:1,z:1,w:2,d:1,kind:"records"},
 {x:1,z:5,w:1,d:2,kind:"bench"},
 {x:8,z:5,w:1,d:2,kind:"bench"},
 {x:8,z:1,w:1,d:1,kind:"plant"}
]);
export function townHallTiles(){
 const a=Array.from({length:10},(_,z)=>Array.from(z===0||z===9?"##########":"#........#"));
 a[9][5]="D";
 for(const f of HALL_FIXTURES)for(let z=f.z;z<f.z+f.d;z++)for(let x=f.x;x<f.x+f.w;x++)a[z][x]="J";
 return a.map(r=>r.join(""));
}
const wood=0x80512f,dark=0x513521,light=0xb38050,gold=0xd6ad62,blue=0x294d58,paper=0xf0dbad;
export function townHallDetails(add,w,ground=()=>0){
 const box=(c,x,y,z,a,h,d,ry=0,rz=0,rx=0)=>add("box",c,x,ground(x,z)+y,z,a,h,d,ry,rz,rx);
 const ball=(c,x,y,z,a,h,d)=>add("ball",c,x,ground(x,z)+y,z,a,h,d);
 // Low panelled reception desk, scaled to keep the mayor's axolotl face visible.
 for(const f of HALL_FIXTURES){
  const x=f.x+f.w/2,z=f.z+f.d/2;
  if(f.kind==="desk"){
   box(dark,x,.32,z,1.84,.64,.84);box(light,x,.69,z,1.98,.10,.94);
   box(wood,x,.35,z+.43,1.68,.48,.045);
   for(const a of [-.56,0,.56]){box(light,x+a,.35,z+.46,.49,.39,.035);box(dark,x+a,.35,z+.485,.38,.29,.025);}
   box(gold,x,.36,z+.505,.23,.15,.024);box(blue,x,.36,z+.52,.16,.10,.015);
   for(let i=0;i<3;i++)box([blue,0x934b43,0x526743][i],x-.66,.76+i*.055,z-.14,.30,.05,.23);
   box(paper,x+.10,.765,z+.02,.43,.045,.30);box(dark,x+.10,.792,z+.02,.018,.012,.30);
   for(const a of [-.08,.06])for(let k=0;k<4;k++)box(0x9c855e,x+.10+a,.794,z-.08+k*.05,.10,.006,.012);
   add("cylinder",dark,x+.69,ground(x+.69,z)+.77,z-.14,.22,.07,.22);
   add("cylinder",gold,x+.69,ground(x+.69,z)+.89,z-.14,.045,.20,.045);
   ball(0xffd98a,x+.69,1.04,z-.14,.20,.19,.20);
   box(dark,x+.69,1.15,z-.14,.25,.06,.25);
  }else if(f.kind==="records"){
   box(dark,x,.82,z,1.90,1.62,.80);box(light,x,1.65,z,1.98,.09,.87);
   for(let j=0;j<3;j++){box(light,x,.34+j*.46,z+.14,1.82,.08,.58);for(let k=0;k<8;k++)box([0x536d75,0x94614e,0xa39a6c,0x657d5b][(j+k)%4],x-.77+k*.22,.56+j*.46,z+.20,.16,.35,.36);}
   for(const a of [-.91,.91])box(light,x+a,.86,z+.40,.07,1.58,.07);
  }else if(f.kind==="bench"){
   const s=x<5?-1:1;
   box(dark,x,.18,z,.67,.36,1.75);box(wood,x,.40,z,.79,.12,1.90);
   box(blue,x,.49,z,.69,.08,1.74);box(wood,x+s*.33,.72,z,.11,.52,1.90);
   for(const a of [-.83,.83])box(light,x,.61,z+a,.76,.075,.10);
  }else{
   add("cylinder",0xa99b83,x,ground(x,z)+.22,z,.52,.44,.52);
   add("cylinder",dark,x,ground(x,z)+.44,z,.46,.04,.46);
   for(let i=0;i<7;i++){const a=i*2.4;add("leaf",i%2?0x527d49:0x78985b,x+Math.cos(a)*.20,ground(x,z)+.64+(i%3)*.15,z+Math.sin(a)*.20,.32,.38,.30,a);}
  }
 }
 // A walkable woven civic runner. Thickness stays below the step threshold.
 box(dark,5.5,.036,7,2.8,.018,2.3);
 box(gold,5.5,.047,7,2.68,.012,2.18);box(blue,5.5,.055,7,2.52,.012,2.02);
 box(gold,5.5,.064,7,.70,.012,.70,Math.PI/4);box(blue,5.5,.073,7,.55,.010,.55,Math.PI/4);
 // Wainscoting on the interior-facing surfaces, not across door openings.
 for(let i=1;i<9;i++){
  for(const [x,z,ry] of [[i+.5,.995,0],[1.005,i+.5,Math.PI/2],[8.995,i+.5,-Math.PI/2],...(i===5?[]:[[i+.5,9.005,Math.PI]])]){
   box(wood,x,.43,z,.97,.78,.035,ry);box(light,x,.86,z,.98,.075,.055,ry);
   box(dark,x,.12,z,.98,.12,.055,ry);box(light,x,.45,z,.06,.57,.04,ry);
  }
 }
 // Civic banners flanking the central name plaque.
 for(const x of [3.3,6.7]){
  box(dark,x,2.27,1.065,.91,.075,.10);box(gold,x,1.78,1.07,.76,.92,.055);
  box(blue,x,1.78,1.109,.64,.82,.035);
  box(gold,x,1.97,1.137,.42,.055,.025);box(gold,x,1.58,1.137,.42,.055,.025);
  for(const a of [-.14,0,.14])box(gold,x+a,1.77,1.137,.055,.32,.025);
 }
 // Framed decorative glazing and a notice board, mounted against existing walls.
 for(const x of [1.85,8.15]){
  box(dark,x,1.78,1.055,.93,1.05,.12);box(0x99bcc0,x,1.78,1.123,.76,.88,.025);
  box(light,x,1.78,1.145,.055,.88,.035);box(light,x,1.78,1.145,.76,.055,.035);
 }
 box(dark,8.945,1.52,4.0,1.56,.99,.11,-Math.PI/2);
 box(light,8.875,1.52,4.0,1.38,.82,.035,-Math.PI/2);
 for(let i=0;i<3;i++){
  const z=3.55+i*.45;box(paper,8.845,1.52,z,.34,.55,.025,-Math.PI/2,0,0);
  for(let j=0;j<4;j++)box(0x9c855e,8.823,1.67-j*.095,z,.23,.025,.018,-Math.PI/2);
 }
 // Warm wall lanterns, set above the circulation route.
 for(const x of [2.65,7.35]){
  box(dark,x,2.03,1.13,.14,.32,.17);box(dark,x,2.02,1.29,.07,.07,.29);
  box(0xffd88a,x,1.89,1.43,.20,.27,.19);
  box(dark,x,2.045,1.43,.27,.07,.25);box(dark,x,1.735,1.43,.24,.065,.23);
  for(const a of [-.095,.095])box(gold,x+a,1.89,1.53,.035,.27,.035);
 }
}
