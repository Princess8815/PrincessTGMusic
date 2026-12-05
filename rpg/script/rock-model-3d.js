// Stable, inexpensive rock variations shared by surface and underground resources.
export const ROCK_VARIANTS=8;
const TAU=Math.PI*2;
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0;}
function random(seed){let n=seed>>>0;return ()=>{n=(n+0x6D2B79F5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
const mix=(a,b,t)=>a+(b-a)*t;
const shade=(c,t)=>[16,8,0].reduce((v,s)=>v|(Math.min(255,Math.max(0,Math.round(((c>>>s)&255)*t)))<<s),0);
const stoneColors=[0x777a76,0x8d8980,0x82898b,0x79756e,0x94938a,0x777e81,0x8b8175];
const oreColors={tin:0xc4c9ce,copper:0xc17b4d,iron:0x925b4b,coal:0x30343a,silver:0xdce3ea,gold:0xe4b84b,nickel:0x849f82,zinc:0xa5a7be,platinum:0xc3d0d5,titanium:0x748da5,mithril:0x439baf,adamantite:0x5e9b61,runite:0x6858aa,axolotlite:0xdd75a5};
export const rockGeometryKey=n=>n===0?"rock":"rock-"+n;

// Four irregular rings form a grounded, fractured boulder with a broad crown.
// Shared ring vertices ensure there are no cracks between faces.
export function rockShape(variant){
 const rand=random(hash("stone-mesh:"+variant)),N=8,rings=[],triangles=[];
 const angle=Array.from({length:N},(_,i)=>i*TAU/N+(rand()-.5)*.22);
 const profile=[.33,.49,.39,.20],levels=[-.50,-.22,.16,.39];
 const leanX=(rand()-.5)*.25,leanZ=(rand()-.5)*.25;
 for(let j=0;j<4;j++){
  const ring=[];
  for(let i=0;i<N;i++){const a=angle[i]+(j===3?.16:0),radius=profile[j]*(.78+rand()*.45),y=levels[j]+(j===0?0:(rand()-.5)*.20),lean=j/3;ring.push([Math.cos(a)*radius+lean*leanX,y,Math.sin(a)*radius+lean*leanZ]);}
  rings.push(ring);
 }
 const bottom=[0,-.5,0],top=[leanX+(rand()-.5)*.12,.5,leanZ+(rand()-.5)*.12];
 for(let i=0;i<N;i++){const k=(i+1)%N;triangles.push([rings[0][i],rings[0][k],bottom]);for(let j=0;j<3;j++){const a=rings[j][i],b=rings[j][k],c=rings[j+1][i],d=rings[j+1][k];triangles.push([a,c,b],[b,c,d]);}triangles.push([rings[3][i],top,rings[3][k]]);}
 // Every variant has the same normalized unit bounds; scaling controls height.
 const vertices=[...rings.flat(),bottom,top],lo=[0,1,2].map(a=>Math.min(...vertices.map(v=>v[a]))),hi=[0,1,2].map(a=>Math.max(...vertices.map(v=>v[a])));
 for(const v of vertices)for(let a=0;a<3;a++)v[a]=(v[a]-lo[a])/(hi[a]-lo[a])-.5;
 const positions=[],uv=[],faces=[];
 for(const tri of triangles){for(const v of tri){positions.push(...v);uv.push(v[0]+v[1]*.46+.5,v[2]+v[1]*.58+.5);}const center=[0,1,2].map(a=>(tri[0][a]+tri[1][a]+tri[2][a])/3);if(center[1]>-.16)faces.push(center);}
 return {positions,uv,faces};
}
const shapes=Array.from({length:ROCK_VARIANTS},(_,i)=>rockShape(i));
export function rockGeometries(T){
 return Object.fromEntries(shapes.map((s,i)=>{const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(s.positions,3));g.setAttribute("uv",new T.Float32BufferAttribute(s.uv,2));g.computeVertexNormals();g.computeBoundingSphere();return [rockGeometryKey(i),g];}));
}

// Position and map seed the appearance, never the render frame or mining state.
export function rockAppearance(mapId,x,z,id="stone",color=null){
 const rand=random(hash(String(mapId)+":"+x+","+z+":"+id)),variant=Math.floor(rand()*ROCK_VARIANTS),form=Math.floor(rand()*4);
 const h=mix([.40,.58,.74,.91][form],[.56,.75,.94,1.13][form],rand()),w=mix(.70,.92,rand()),d=mix(.69,.92,rand()),yaw=rand()*TAU;
 const base=shade(stoneColors[Math.floor(rand()*stoneColors.length)],mix(.88,1.10,rand())),ore=oreColors[id]??(id!=="stone"&&typeof color==="string"&&/^#[0-9a-f]{6}$/i.test(color)?parseInt(color.slice(1),16):null);
 const deposits=[];
 if(ore!==null){const faces=shapes[variant].faces,used=new Set(),count=4+Math.floor(rand()*4);
  // Sample actual face centers distributed around the rock. Embed the mineral
  // pieces halfway in those faces rather than hovering in a fixed front row.
  const phase=rand()*TAU;
  for(let i=0;i<count;i++){const angle=phase+i*TAU/count+(rand()-.5)*.40,targetY=mix(-.04,.43,rand());let best=-1,score=-Infinity;
   for(let j=0;j<faces.length;j++){if(used.has(j))continue;const p=faces[j],s=Math.cos(angle)*p[0]+Math.sin(angle)*p[2]-.55*Math.abs(p[1]-targetY);if(s>score){best=j;score=s;}}
   if(best<0)break;used.add(best);const p=faces[best],size=mix(.095,.185,rand());deposits.push({point:p,color:shade(ore,mix(.85,1.14,rand())),size,variant:Math.floor(rand()*ROCK_VARIANTS),yaw:rand()*TAU});
  }
 }
 return {variant,w,h,d,yaw,base,deposits};
}
export function drawNaturalRock(add,mapId,x,y,z,id="stone",color=null){
 const a=rockAppearance(mapId,Math.floor(x),Math.floor(z),id,color),cy=y+a.h/2-.035,cos=Math.cos(a.yaw),sin=Math.sin(a.yaw);
 add(rockGeometryKey(a.variant),a.base,x,cy,z,a.w,a.h,a.d,a.yaw);
 for(const ore of a.deposits){const [px,py,pz]=ore.point,dx=px*a.w,dz=pz*a.d,s=ore.size;add(rockGeometryKey(ore.variant),ore.color,x+dx*cos+dz*sin,cy+py*a.h,z-dx*sin+dz*cos,s*1.15,s*.83,s,ore.yaw);}
}
