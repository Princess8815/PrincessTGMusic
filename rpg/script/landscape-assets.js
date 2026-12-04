// Shared landscaping assets. An opening replaces a segment, retaining its host.
export const LANDSCAPE_CATALOGUE=[
 {name:"Fences",items:[["wood-fence","Wooden fence"],["white-fence","White picket fence"],["iron-fence","Iron fence"],["hedge-fence","Hedge fence"]]},
 {name:"Walls",items:[["stone-wall","Stone wall"],["brick-wall","Brick wall"],["wood-wall","Timber wall"],["castle-wall","Castle wall"]]},
 {name:"Gates",items:[["wood-gate","Wooden gate"],["iron-gate","Iron gate"]]},
 {name:"Doors",items:[["wood-door","Wooden door"],["iron-door","Iron door"]]},
 {name:"Flowers",items:[["rose","Red roses"],["tulip","Tulips"],["daisy","Daisies"],["lavender","Lavender"],["sunflower","Sunflowers"],["bluebell","Bluebells"],["pink-flower","Pink flowers"],["white-flower","White flowers"]]},
 {name:"Plants",items:[["fern","Fern"],["shrub","Green shrub"],["berry-shrub","Berry shrub"],["reed","Reeds"],["ornamental-grass","Ornamental grass"],["succulent","Succulent"],["mushrooms","Mushrooms"]]}
].map(c=>({name:c.name,items:c.items.map(([id,name])=>({kind:"landscape",id,name,w:1,h:1,rotation:0,entries:[]}))}));
const defs=new Map(LANDSCAPE_CATALOGUE.flatMap(c=>c.items.map(o=>[o.id,o])));
export const landscapeDef=id=>defs.get(id);
export const cellKey=(x,y)=>x+","+y;
export const landscapeAt=(w,x,y)=>w.sharedLandscape?.get(cellKey(x,y))??null;
export const family=id=>id?.endsWith("-fence")||id?.endsWith("-gate")?"fence":id?.endsWith("-wall")||id?.endsWith("-door")?"wall":null;
export const opening=id=>id?.endsWith("-gate")||id?.endsWith("-door");
export const signText=s=>typeof s==="string"?s.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g," ").slice(0,160):"Welcome";
function neighbors(w,o){
 const f=family(o.id),out=[];
 for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){
  const n=landscapeAt(w,o.x+dx,o.y+dz);
  if(!n||family(n.id)!==f)continue;
  if(opening(n.id)&&((n.rotation??0)%2===0)!==!!dx)continue;
  out.push([dx,dz]);
 }
 return out;
}
export function hostRotation(w,o){
 const ns=neighbors(w,o),horizontal=ns.some(([x])=>x),vertical=ns.some(([,z])=>z);
 if(horizontal&&vertical)return null;
 return horizontal?0:vertical?1:o.rotation??0;
}
export function landscapeAllowed(w,id,x,y,source){
 const at=landscapeAt(w,x,y);
 if(opening(id)){
  if(at&&at.key===source&&at.id===id)return true;
  return !!at&&!opening(at.id)&&family(at.id)===family(id)&&hostRotation(w,at)!==null;
 }
 return !at||at.key===source;
}
export function applyLandscape(w,e){
 const def=landscapeDef(e.id);if(!def)return false;
 const map=w.sharedLandscape??=new Map(),dest=cellKey(e.x,e.y),old=map.get(e.source),move=e.action==="move",remove=e.action==="remove";
 if((move||remove)&&(!old||old.id!==e.id))return false;
 if(!remove&&!landscapeAllowed(w,e.id,e.x,e.y,e.source))return false;
 const same=move&&e.source===dest,host=opening(e.id)?(same?old.host:map.get(dest)):null;
 if(!remove&&opening(e.id)&&!host)return false;
 if(move||remove){map.delete(e.source);if(old.host)map.set(e.source,{...old.host,key:e.source});}
 if(!remove){const rotation=(host?(same?old.rotation:hostRotation(w,host)):null)??(Number.isInteger(e.rotation)?((e.rotation%4)+4)%4:old?.rotation??0);
  map.set(dest,{id:e.id,key:dest,x:e.x,y:e.y,rotation,memberOnly:opening(e.id)&&(typeof e.memberOnly==="boolean"?e.memberOnly:old?.memberOnly===true),host:host?{...host,open:false}:null,open:false});
 }
 return true;
}
export function closedBarrier(o,p){return !!family(o?.id)&&(!opening(o.id)||!o.open||o.memberOnly&&p?.paidMembership!==true);}
export function barrierBlocked(w,x,z,r,p=w.assetPlayer,fromX,fromZ){
 if(!w.sharedLandscape?.size)return false;
 for(let j=Math.floor(z-r-.5);j<=Math.floor(z+r+.5);j++)for(let i=Math.floor(x-r-.5);i<=Math.floor(x+r+.5);i++){
  const o=landscapeAt(w,i,j);if(!closedBarrier(o,p))continue;
  // A segment spans its tile, with a real thin collision band; connectors
  // join adjacent perpendicular pieces at corners.
  for(const [a,b,c,d] of barrierSegments(w,o)){if(x+r>a&&x-r<c&&z+r>b&&z-r<d){
    if(!opening(o.id)&&Number.isFinite(fromX)&&Number.isFinite(fromZ)&&fromX+r>a&&fromX-r<c&&fromZ+r>b&&fromZ-r<d){const wide=c-a>d-b,mid=wide?(b+d)/2:(a+c)/2,old=(wide?fromZ:fromX)-mid,next=(wide?z:x)-mid;if((old===0||Math.sign(old)===Math.sign(next))&&Math.abs(next)>Math.abs(old)+1e-6)continue;}
    return true;
   }}
 }
 return false;
}
export function barrierSegments(w,o){
 const x=o.x+.5,z=o.y+.5,t=family(o.id)==="wall"?.15:.075,even=(o.rotation??0)%2===0;
 if(opening(o.id))return even?[[x-.5,z-t,x+.5,z+t]]:[[x-t,z-.5,x+t,z+.5]];
 let ns=neighbors(w,o);
 if(ns.length===0)ns=even?[[-1,0],[1,0]]:[[0,-1],[0,1]];
 else if(ns.length===1)ns=[ns[0],[-ns[0][0],-ns[0][1]]];
 const has=(dx,dz)=>ns.some(([a,b])=>a===dx&&b===dz),out=[];
 if(has(-1,0)&&has(1,0))out.push([x-.5,z-t,x+.5,z+t]);
 else if(has(-1,0))out.push([x-.5,z-t,x+t,z+t]);
 else if(has(1,0))out.push([x-t,z-t,x+.5,z+t]);
 if(has(0,-1)&&has(0,1))out.push([x-t,z-.5,x+t,z+.5]);
 else if(has(0,-1))out.push([x-t,z-.5,x+t,z+t]);
 else if(has(0,1))out.push([x-t,z-t,x+t,z+.5]);
 return out;
}
export function nearbyOpening(w,p){
 if(!w.sharedLandscape?.size)return null;
 const t=w.tileSize,x=p.x/t,z=p.y/t;let best=null,dist=1.65;
 for(let j=Math.floor(z)-2;j<=Math.floor(z)+2;j++)for(let i=Math.floor(x)-2;i<=Math.floor(x)+2;i++){
  const o=landscapeAt(w,i,j);if(!opening(o?.id))continue;
  const dx=i+.5-x,dz=j+.5-z,d=Math.hypot(dx,dz),facing={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[p.facing];if(d<dist&&(!facing||d<.45||dx*facing[0]+dz*facing[1]>=-.05)){best=o;dist=d;}
 }
 return best;
}
export function toggleOpening(w,o,p){
 if(!opening(o?.id))return "Not a door or gate";
 if(o.memberOnly&&!p.paidMembership)return "Members only";
 if(o.open&&Math.hypot(p.x/w.tileSize-o.x-.5,p.y/w.tileSize-o.y-.5)<.9)return "Move clear before closing";
 o.open=!o.open;w.assetRevision=(w.assetRevision??0)+1;return o.open?"Opened":"Closed";
}
export function strokeTiles(a,b,connected=false){
 if(!a)return [b];let x=a.x,y=a.y,dx=Math.abs(b.x-x),dy=Math.abs(b.y-y),sx=x<b.x?1:-1,sy=y<b.y?1:-1,err=dx-dy,out=[];
 if(Math.max(dx,dy)>24)return [b];
 while(true){out.push({x,y});if(x===b.x&&y===b.y)break;const e=2*err;if(e>-dy){err-=dy;x+=sx;if(connected&&e<dx)out.push({x,y});}if(e<dx){err+=dx;y+=sy;}}
 return out;
}
const plantColors={rose:0xd84959,tulip:0xe9a74c,daisy:0xffffff,lavender:0x9671c5,sunflower:0xf6ce42,bluebell:0x6b91e4,"pink-flower":0xe68fba,"white-flower":0xf3e9d6};
export function drawLandscape(add,w,o,height,p){
 const x=o.x+.5,z=o.y+.5,y=height(x,z),f=family(o.id);
 if(f){
  const host=o.host?.id??o.id,stone=host.includes("stone")||host.includes("castle"),wood=host.includes("wood"),color=stone?0x8c9292:host.includes("brick")?0xad6754:host.includes("iron")?0x424b50:host.includes("white")?0xe4e1d6:host.includes("hedge")?0x467b40:0x956c43;
  const h=f==="wall"?1.85:1.05,parts=barrierSegments(w,o);
  for(const [a,b,c,d] of parts){
   const cx=(a+c)/2,cz=(b+d)/2,wide=c-a>d-b,base=height(cx,cz),len=Math.max(c-a,d-b),thick=Math.min(c-a,d-b);
   const ground=along=>height(cx+(wide?along:0),cz+(wide?0:along));
   // Vertical posts have individual footings; rails follow the actual slope.
   const box=(col,along,v,length,tall,depth)=>add("box",col,cx+(wide?along:0),ground(along)+v,cz+(wide?0:along),wide?length:depth,tall,wide?depth:length);
   const rail=(col,v,tall,depth)=>{
    const n=4;for(let i=0;i<n;i++){const l=-len/2+len*i/n,r=-len/2+len*(i+1)/n,m=(l+r)/2,h0=ground(l),h1=ground(r),rise=h1-h0,run=r-l,angle=Math.atan2(rise,run),length=Math.hypot(run,rise)+.025;
     add("box",col,cx+(wide?m:0),(h0+h1)/2+v,cz+(wide?0:m),wide?length:depth,tall,wide?depth:length,0,wide?angle:0,wide?0:-angle);
    }
   };
   const filled=(col,h,depth)=>{
    const n=8;for(let i=0;i<n;i++){const l=-len/2+len*i/n,r=-len/2+len*(i+1)/n,m=(l+r)/2,lo=Math.min(ground(l),ground(m),ground(r))-.035,hi=Math.max(ground(l),ground(m),ground(r))+h;add("box",col,cx+(wide?m:0),(lo+hi)/2,cz+(wide?0:m),wide?len/n+.012:depth,hi-lo,wide?depth:len/n+.012);}
   };
   if(opening(o.id)){for(const s of [-1,1])box(color,s*.45,h/2,.10,h,Math.max(.15,thick));if(f==="wall")box(color,0,h-.12,len,.24,thick);
    const doorH=f==="wall"?h-.27:h-.20;
    if(closedBarrier(o,p)){box(o.id.includes("iron")?0x50595c:0x855c3a,0,doorH/2,.82,doorH,.09);for(let k=0;k<5;k++)box(0x534e43,(k-2)*.145,doorH/2,.022,doorH,.105);if(o.memberOnly)box(0xe9bf58,.20,doorH*.55,.10,.12,.15);}
    else for(const s of [-1,1])add("box",0x855c3a,cx+(wide?s*.42:.20),base+doorH/2,cz+(wide?.20:s*.42),wide?.08:.40,doorH,wide?.40:.08);
   }else if(f==="wall"||host.includes("hedge")){filled(color,h,thick);rail(stone?0xb1b4ad:color,h+.035,.07,thick+.035);if(f==="wall")for(let k=1;k<4;k++)rail(0x696961,h*k/4,.025,thick+.006);}
   else{for(const s of [-1,1])box(color,s*(len/2-.04),h/2,.09,h,.15);for(const v of [.35,.76])rail(color,v,.085,.095);if(!wood||host.includes("white"))for(let i=0;i<5;i++)box(color,(i-2)*len/5,h*.48,.055,h*.90,.075);}
  }
  return;
 }
 if(plantColors[o.id]){for(let k=0;k<5;k++){const a=k*2.4,xx=x+Math.cos(a)*.24,zz=z+Math.sin(a)*.24,b=height(xx,zz),h=o.id==="sunflower"?.65:o.id==="lavender"?.46:.28+(k%3)*.08;add("cylinder",0x467a3d,xx,b+h/2,zz,.035,h,.035);add("leaf",0x60994a,xx+.06,b+h*.4,zz,.14,.08,.07);for(let n=0;n<5;n++)add("ball",plantColors[o.id],xx+Math.cos(n*1.257)*.075,b+h,zz+Math.sin(n*1.257)*.075,.11,.075,.11);add("ball",o.id==="sunflower"?0x6c492d:0xf6cb53,xx,b+h+.035,zz,.09,.05,.09);}}
 else if(o.id==="mushrooms"){for(let k=0;k<4;k++){const a=k*2.4,xx=x+Math.cos(a)*.23,zz=z+Math.sin(a)*.23,b=height(xx,zz);add("cylinder",0xe9d7b2,xx,b+.11,zz,.08,.22,.08);add("ball",0xb86450,xx,b+.24,zz,.24,.13,.24);}}
 else if(o.id==="shrub"||o.id==="berry-shrub"){for(let k=0;k<7;k++){const a=k*2.4,xx=x+Math.cos(a)*.20,zz=z+Math.sin(a)*.20;add("leaf",k%2?0x548c40:0x396d3a,xx,y+.26+k%3*.09,zz,.35,.35,.35);if(o.id==="berry-shrub")add("ball",0xc44358,xx,y+.45,zz,.09,.09,.09);}}
 else {for(let k=0;k<8;k++){const a=k*Math.PI/4+(o.rotation??0)*Math.PI/2,h=o.id==="reed"?.65:o.id==="succulent"?.22:.43;add("leaf",o.id==="succulent"?0x71a991:0x689b49,x+Math.cos(a)*.14,y+h*.5,z+Math.sin(a)*.14,.12,h,.09,a,Math.sin(a)*.45,Math.cos(a)*.45);}}
}
