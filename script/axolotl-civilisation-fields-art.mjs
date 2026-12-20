const NS="http://www.w3.org/2000/svg";
const svg=(doc,tag,attrs={})=>{
  const node=doc.createElementNS(NS,tag);
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
  return node;
};
const poly=(doc,parent,points,fill,stroke="none")=>parent.append(svg(doc,"polygon",{points:points.map(p=>p.join(",")).join(" "),fill,stroke,"stroke-width":1.15,"stroke-linejoin":"round"}));
export const FIELD_COLS=8, FIELD_ROWS=5, FIELD_PAGE=FIELD_COLS*FIELD_ROWS, FIELD_VIEW=[960,600];
function project(u,v,z=0){return [348+(u-v)*61,128+(u+v)*28-z];}
function quad(doc,parent,u,v,w,d,z,fill,stroke){
  poly(doc,parent,[project(u,v,z),project(u+w,v,z),project(u+w,v+d,z),project(u,v+d,z)],fill,stroke);
}
function solid(doc,parent,u,v,w,d,h,[roof,right,left],z=0){
  poly(doc,parent,[project(u+w,v,z),project(u+w,v+d,z),project(u+w,v+d,z+h),project(u+w,v,z+h)],right);
  poly(doc,parent,[project(u,v+d,z),project(u+w,v+d,z),project(u+w,v+d,z+h),project(u,v+d,z+h)],left);
  quad(doc,parent,u,v,w,d,z+h,roof);
}
export function fieldSite(index){
  const col=index%FIELD_COLS,row=Math.floor(index/FIELD_COLS);
  const [x,y]=project(col+.5,row+.5);
  return {col,row,x,y};
}
export function makeFieldLandscape(doc,district=0,wallLevel=0){
  const node=svg(doc,"svg",{viewBox:"0 0 960 600","aria-hidden":"true",class:"civ-field-landscape"});
  const seed=n=>{const x=Math.sin((n+district*61)*127.1+37.2)*43758.5453;return x-Math.floor(x);};
  const rect=(x,y,width,height,fill)=>svg(doc,"rect",{x,y,width,height,fill});
  node.append(rect(0,0,960,600,"#809d56"));
  for(let i=0;i<370;i++){
    node.append(svg(doc,"ellipse",{cx:Math.round(seed(i*4)*960),cy:Math.round(seed(i*4+1)*600),rx:3+seed(i*4+2)*21,ry:1+seed(i*4+3)*6,fill:i%3?"#b0bb6e":"#42683d",opacity:.16}));
  }
  const path=(d,fill,stroke="none",width=1)=>node.append(svg(doc,"path",{d,fill,stroke,"stroke-width":width}));
  const stream="M-30 136Q95 165 68 251T78 395T145 483T159 649";
  path(stream,"none","#6b8252",75);path(stream,"none","#6f9b90",52);path(stream,"none","#8bb6af",39);
  path("M-20 147Q88 168 65 243T88 391T151 477T160 636","none","#b8d4b8",1.5);
  const tree=(u,v,i)=>{
    const [x,y]=project(u,v);
    node.append(svg(doc,"ellipse",{cx:x+5,cy:y+1,rx:13,ry:4,fill:"#426638",opacity:.55}),rect(x-2,y-13,4,13,"#674d35"));
    path("M"+x+" "+(y-40)+"q15 14 13 28q-12 9 -25 0q-2 -12 12 -28Z",["#455f35","#52713b","#648549"][i%3]);
    path("M"+x+" "+(y-35)+"q-7 12 -7 21","none","#859c58",1.4);
  };
  for(let i=0;i<18;i++)tree(-1.16-(i%3)*.25,i*.31-.7,i);
  for(let i=0;i<5;i++)tree(7+i*.34,-1.44-(i%2)*.42,i+2);
  quad(doc,node,-.075,-.075,8.15,5.15,0,"#baa478","#a38e5e");
  for(let index=0;index<FIELD_PAGE;index++){
    const {col,row}=fieldSite(index);
    quad(doc,node,col+.075,row+.075,.85,.85,.6,["#aeb772","#a8af67","#b5bb76"][Math.floor(seed(index)*3)],"#948855");
    for(let i=0;i<3;i++){
      const a=project(col+.18,row+.28+i*.18,1), b=project(col+.8,row+.28+i*.18,1);
      node.append(svg(doc,"line",{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:"#797f47",opacity:.4}));
    }
  }
  // The city is a distant landmark; it is not a second set of controls.
  quad(doc,node,1.5,-1.66,2.45,1.52,0,"#ad9b73");
  const walled=wallLevel>0, wall=["#bfc1ac","#757c71","#969e90"], wood=["#a47e4d","#604831","#86633d"];
  const perimeter=svg(doc,"g",{"data-field-town-boundary":walled?"wall":"fence"});
  const edge=(u,v,w,d,height)=>{
    if(walled){solid(doc,perimeter,u,v,w,d,height,wall);return;}
    const along=w>d, length=along?w:d, steps=Math.max(1,Math.ceil(length/.37));
    for(const z of [2,5])solid(doc,perimeter,u,v,along?w:.035,along?.035:d,1.1,wood,z);
    for(let i=0;i<=steps;i++){
      const offset=i*length/steps;
      solid(doc,perimeter,u+(along?offset:0),v+(along?0:offset),.055,.055,8,wood);
    }
  };
  node.append(perimeter);
  edge(1.5,-1.66,2.45,.15,23);
  edge(3.8,-1.65,.15,1.48,22);
  edge(1.54,-1.60,.16,1.45,19);
  solid(doc,perimeter,2.3,-1.28,.62,.57,21,["#827858","#615948","#a18b62"]);
  poly(doc,perimeter,[project(2.23,-.66,20),project(2.99,-.66,20),project(2.99,-1.00,40),project(2.23,-1.00,40)],"#484b43","#4c443a");
  edge(1.5,-.25,.98,.14,22);
  edge(2.85,-.25,1.1,.14,22);
  if(walled){
    for(const [u,v] of [[1.5,-1.66],[3.73,-1.66],[1.5,-.38],[3.73,-.38]]){
      solid(doc,perimeter,u-.03,v-.02,.28,.27,37,wall);
      for(const [a,b] of [[0,0],[.19,0],[0,.18],[.19,.18]])solid(doc,perimeter,u+a-.03,v+b-.02,.09,.09,5,wall,37);
    }
    for(let i=0;i<12;i++){
      if(i===5||i===6)continue;
      solid(doc,perimeter,1.55+.2*i,-.25,.08,.14,5,wall,21);
    }
  }
  for(let i=0;i<10;i++)tree(8.42+(i%3)*.24,.58+i*.41,i+1);
  return node;
}
export function makeFieldBuilding(doc,id){
  const node=svg(doc,"svg",{viewBox:"-57 -85 114 118","aria-hidden":"true"});
  // Use the same projection for scenery, models and selectable field centers.
  const g=svg(doc,"g",{transform:"translate(-348 -128)"});node.append(g);
  quad(doc,g,-.38,-.33,.78,.73,0,"#384b2a55");
  const wood=["#ad8356","#6b4b32","#94704a"];
  function shed(u,v,w,d,h,colors,roof){
    solid(doc,g,u,v,w,d,h,colors);
    const a=u-.05,b=u+w+.05,c=v-.05,e=v+d+.05,mid=(v+v+d)/2;
    poly(doc,g,[project(a,e,h),project(b,e,h),project(b,mid,h+13),project(a,mid,h+13)],roof[0],"#573e30");
    poly(doc,g,[project(a,c,h),project(b,c,h),project(b,mid,h+13),project(a,mid,h+13)],roof[1],"#573e30");
    poly(doc,g,[project(b,c,h),project(b,e,h),project(b,mid,h+13)],colors[1],"#573e30");
    for(let n=1;n<=3;n++){
      const a1=project(a,e+(mid-e)*n/4,h+13*n/4),b1=project(b,e+(mid-e)*n/4,h+13*n/4);
      g.append(svg(doc,"line",{x1:a1[0],y1:a1[1],x2:b1[0],y2:b1[1],stroke:"#e2b67c","stroke-width":1,opacity:.44}));
    }
  }
  if(id==="farm"){
    quad(doc,g,-.38,-.29,.72,.68,.8,"#694f35");
    for(let n=0;n<4;n++)quad(doc,g,-.35,.02+n*.09,.71,.043,2,["#b4bd51","#d1b458","#899e42","#d1c567"][n]);
    shed(-.38,-.38,.44,.29,15,wood,["#b78448","#8b6039"]);
    solid(doc,g,.11,-.31,.14,.16,22,["#d5b77c","#927954","#b49b61"]);
  }else if(id==="woodcutter"){
    shed(-.31,-.32,.54,.52,21,wood,["#8e6547","#6c5036"]);
    for(let n=0;n<4;n++)solid(doc,g,-.38+.16*n,.28,.13,.16,5,["#b08555","#6a4a30","#c99c62"]);
    solid(doc,g,.16,-.29,.11,.15,9,["#82694e","#4c4136","#76604c"],20);
  }else if(id==="quarry"){
    const rock=["#b3b9ad","#697677","#929b95"];
    solid(doc,g,-.34,-.29,.43,.52,15,rock);solid(doc,g,-.3,-.28,.36,.33,13,rock,15);
    solid(doc,g,-.27,-.23,.25,.22,9,rock,28);
    solid(doc,g,.08,.09,.25,.23,11,rock);solid(doc,g,-.03,.26,.14,.14,7,rock);
    solid(doc,g,.24,-.25,.045,.065,35,wood);solid(doc,g,.06,-.25,.23,.056,3,wood,34);
  }else{
    solid(doc,g,-.35,-.33,.66,.49,23,["#929493","#5e6269","#747b7e"]);
    solid(doc,g,-.20,-.24,.42,.38,12,["#979093","#62646e","#7a7378"],22);
    shed(-.18,.04,.44,.24,17,wood,["#6a5c57","#474747"]);
    poly(doc,g,[project(-.03,.29,0),project(.13,.29,0),project(.13,.29,12),project(-.03,.29,12)],"#252a2e","#594337");
    for(const p of [-.01,.10])quad(doc,g,p,.25,.02,.22,1,"#b1a39b");
  }
  return node;
}
