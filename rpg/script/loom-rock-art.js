// Counterclockwise as seen from underneath: a jagged outline, not a tile mask.
const outlines=[
 [[-.49,-.20],[-.39,-.42],[-.11,-.50],[.16,-.43],[.35,-.47],[.44,-.26],[.50,.03],[.45,.20],[.28,.43],[.04,.50],[-.20,.43],[-.41,.36],[-.50,.12]],
 [[-.50,-.08],[-.34,-.40],[-.09,-.50],[.19,-.43],[.50,-.15],[.43,.08],[.33,.28],[.11,.50],[-.18,.46],[-.38,.32]],
 [[-.49,-.24],[-.27,-.37],[.00,-.50],[.25,-.40],[.47,-.22],[.50,.12],[.28,.28],[.16,.48],[-.09,.50],[-.29,.41],[-.50,.19]],
 [[-.50,-.04],[-.40,-.24],[-.13,-.44],[.13,-.50],[.32,-.33],[.46,-.32],[.50,.04],[.35,.32],[.11,.50],[-.21,.40],[-.34,.20]],
 [[-.50,-.12],[-.45,-.36],[-.14,-.43],[.07,-.50],[.31,-.37],[.49,-.07],[.50,.18],[.30,.40],[.08,.50],[-.18,.41],[-.44,.22]],
 [[-.50,.06],[-.43,-.20],[-.23,-.45],[.08,-.50],[.39,-.38],[.50,-.10],[.37,.18],[.29,.42],[.06,.50],[-.17,.40],[-.36,.29]],
];
const variant=i=>i===0?0:1+(i-1)%5;
const noise=(i,j)=>.5+.5*Math.sin(i*93.411+j*41.317+Math.sin(i+j)*25.117);
export function loomRockOutline(i){return outlines[variant(i)];}
export function loomRockSupported(i,x,z,w,d){
 if(x<0||z<0||x>w||z>d)return false;
 const xx=x/w-.5,zz=z/d-.5,outline=loomRockOutline(i);
 let inside=false;
 for(let j=0,k=outline.length-1;j<outline.length;k=j++){
  const [a,b]=outline[j],[c,h]=outline[k];
  if((b>zz)!==(h>zz)&&xx<(c-a)*(zz-b)/(h-b)+a)inside=!inside;
 }
 return inside;
}
export function loomRockGeometries(T){
 const out={};
 for(const [i,line] of outlines.entries()){
  const n=line.length,shift=[-.13,.07,-.10,.18,-.09,.17][i],drift=[.08,-.07,.13,-.17,.14,.02][i];
  const rings=[
   line.map(([x,z])=>[x,0,z]),
   line.map(([x,z],j)=>[x*(.88+.13*noise(i,j)),-.10-.09*noise(i,j+167),z*(.88+.13*noise(i,j+31))]),
   line.map(([x,z],j)=>[x*(.72+.33*noise(i,j+6))+shift*.25,-.26-.13*noise(i,j+59),z*(.75+.20*noise(i,j+81))+drift*.24]),
   line.map(([x,z],j)=>[x*(.53+.29*noise(i,j+13))+shift*.65,-.46-.25*noise(i,j+45),z*(.45+.26*noise(i,j+102))+drift*.56]),
   line.map(([x,z],j)=>[.26*x+shift,-.80-.19*noise(i,j+95),.26*z+drift])
  ];
  const mesh=(name,tris)=>{
   const pts=tris.flat(),g=new T.BufferGeometry();
   g.setAttribute("position",new T.Float32BufferAttribute(pts.flat(),3));
   g.setAttribute("uv",new T.Float32BufferAttribute(pts.flatMap(([x,y,z])=>[x+.5,z-y*.53+.5]),2));
   const colors=tris.flatMap((_,j)=>{const shade=name==="cap"?.84+.16*noise(i,j+8):.60+.4*noise(i,j+14);
    return Array.from({length:3},()=>[shade,shade,shade]).flat();});
   g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();out["loom-rock-"+name+"-"+i]=g;
  };
  // The playable top is flat; several layers of offset cross-sections give the
  // underside overhangs, broken faces and a broad, uneven keel instead of a cone.
  const inner=line.map(([x,z],j)=>[x*(.39+.23*noise(i,j)),0,z*(.43+.17*noise(i,j+50))]);
  mesh("cap",line.flatMap((_,j)=>{const k=(j+1)%n,a=rings[0];return [[[0,0,0],inner[k],inner[j]],[inner[j],inner[k],a[k]],[inner[j],a[k],a[j]]];}));
  for(const [level,name] of ["seam","shoulder","ridge","root"].entries()){
   const hi=rings[level],lo=rings[level+1],tris=line.flatMap((_,j)=>{const k=(j+1)%n;return j%2?[[hi[j],hi[k],lo[j]],[hi[k],lo[k],lo[j]]]:[[hi[j],hi[k],lo[k]],[hi[j],lo[k],lo[j]]];});
   if(level===3)tris.push(...line.map((_,j)=>[lo[j],lo[(j+1)%n],[shift,-.97,drift]]));
   mesh(name,tris);
  }
 }
 return out;
}
const stone=[
 [0x87929c,0x84a39e,0x566e82,0x48566e,0x343d56],
 [0x7e9195,0x94a68a,0x5e7680,0x4d5d74,0x393d57],
 [0x979692,0xa9a087,0x777483,0x626174,0x4a435c],
 [0x8b9da5,0x8daeb1,0x567587,0x435c78,0x343f5e],
 [0x9390a0,0xa49ab0,0x726980,0x595670,0x3c415c],
 [0x818994,0x909ea2,0x5f7080,0x4e5c75,0x393f60],
];
export function drawLoomRock(add,i,l,t,w,d,y=0,distant=false){
 const n=variant(i),x=l+w/2,z=t+d/2,h=Math.min(distant?9:6.1,1.2+(w+d)*(.22+noise(i,7)*.20));
 const colors=distant?[0x788fa4,0x7897a4,0x62768f,0x536282,0x445371]:stone[n];
 for(const [j,layer] of ["cap","seam","shoulder","ridge","root"].entries())add("loom-rock-"+layer+"-"+n,colors[j],x,y,z,w,h,d);
 if(distant)return;
 // Vegetation and weathered boulders sit along the shoulders, leaving the
 // seam-to-seam jumps and the central mining area clear.
 for(let j=0;j<(i===0?17:8);j++){
  const a=i*2.197+j*2.39996,r=.30+.085*noise(i,j+43);
  const xx=Math.cos(a)*w*r,zz=Math.sin(a)*d*r;
  if(!loomRockSupported(i,xx+w/2,zz+d/2,w,d)||i>0&&(Math.abs(xx)<.55||Math.abs(zz)<.55))continue;
  if(i===0&&Math.hypot(xx,zz)<2.38)continue;
  const s=.10+noise(i,j)*.25;
  add("rock-"+(1+j%6),j%3===0?0x709c88:j%3===1?0x73818a:0x949892,x+xx,y+s*.12,z+zz,s*2.7,s*.63,s*1.73,a);
  if(j%2===0)for(let k=0;k<3;k++){
   const p=.14*k,nx=x+xx+p*Math.cos(a),nz=z+zz+p*Math.sin(a);
   add("grass",k===1?0x99b691:0x6f9a86,nx,y,nz,.26,.27+k*.065,.30,a+k);
  }
  if(j%4===1)add("rock-4",0x9bc1ba,x+xx-.09,y+.24,z+zz,.10,.48,.10,a,.28);
 }
}
