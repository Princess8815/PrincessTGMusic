import {fireStrength} from "./campfire.js";
// Shared low-poly meshes; only nearby flames are animated, without rebuilding terrain.
export class CampfireView{
 constructor(T,scene){
  this.T=T;this.scene=scene;this.root=new T.Group();scene.add(this.root);this.fires=new Map();
  const flame=new T.LatheGeometry([[0,0],[.30,.035],[.47,.16],[.45,.32],[.32,.49],[.26,.67],[.13,.82],[0,1]].map(([r,y])=>new T.Vector2(r,y)),12);
  const pos=flame.attributes.position;
  for(let i=0;i<pos.count;i++){const y=pos.getY(i);pos.setX(i,pos.getX(i)+.18*y*y);pos.setZ(i,pos.getZ(i)+.055*Math.sin(y*5));}pos.needsUpdate=true;flame.computeVertexNormals();
  this.geo={flame,rock:new T.IcosahedronGeometry(.5,1),log:new T.CylinderGeometry(.5,.5,1,10),ball:new T.SphereGeometry(.5,8,6)};
  const lit=c=>new T.MeshStandardMaterial({color:c,roughness:.95}),glow=c=>new T.MeshBasicMaterial({color:c,toneMapped:false});
  this.mat={stone:lit(0x77766d),stone2:lit(0x959085),bark:lit(0x69432c),char:lit(0x30241d),end:lit(0xb18a56),coal:glow(0xb8330b),red:glow(0xf0440b),orange:glow(0xff9018),gold:glow(0xffcc43),core:glow(0xfff0a0),smoke:new T.MeshBasicMaterial({color:0x68655f,transparent:true,opacity:.13,depthWrite:false})};
  this.lights=Array.from({length:2},()=>{const l=new T.PointLight(0xff8b32,0,4.5,2);l.visible=false;scene.add(l);return l;});
 }
 mesh(g,type,mat,x,y,z,sx,sy,sz){const m=new this.T.Mesh(this.geo[type],this.mat[mat]);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m;}
 create(){
  const g=new this.T.Group();this.root.add(g);
  for(let i=0;i<10;i++){const a=i*Math.PI/5,r=.37;const m=this.mesh(g,"rock",i%2?"stone":"stone2",Math.cos(a)*r,.075,Math.sin(a)*r,.21,.17,.20);m.rotation.y=a;}
  for(let i=0;i<4;i++){const a=i*Math.PI/2+.4,m=this.mesh(g,"log",i%2?"bark":"char",Math.cos(a)*.085,.11+(i%2)*.065,Math.sin(a)*.085,.14,.60,.14);m.rotation.set(Math.PI/2,a,0,"YXZ");
   for(const s of [-1,1]){const e=this.mesh(g,"log","end",m.position.x+Math.sin(a)*s*.303,m.position.y,m.position.z+Math.cos(a)*s*.303,.115,.015,.115);e.rotation.copy(m.rotation);}
  }
  const coals=Array.from({length:6},(_,i)=>this.mesh(g,"rock","coal",Math.cos(i*2.4)*.16,.14,Math.sin(i*2.4)*.16,.13,.08,.12));
  const flames=Array.from({length:8},(_,i)=>this.mesh(g,"flame",["red","orange","gold","core"][Math.min(3,Math.floor(i/2))],0,.12,0,1,1,1));
  const smoke=Array.from({length:5},()=>this.mesh(g,"ball","smoke",0,.6,0,.2,.2,.2));
  const sparks=Array.from({length:6},()=>this.mesh(g,"ball","gold",0,.3,0,.035,.035,.035));
  return {g,flames,smoke,sparks,coals};
 }
 update(w,px,pz,time,ground,quality){
  const cycle=v=>v-Math.floor(v),now=time*1000,visible=(w.objects??[]).filter(o=>o.type==="fire"&&!o.collected&&o.expiresAt>now&&Math.hypot(o.x+.5-px,o.y+.5-pz)<20).sort((a,b)=>Math.hypot(a.x+.5-px,a.y+.5-pz)-Math.hypot(b.x+.5-px,b.y+.5-pz)).slice(0,12),ids=new Set(visible.map(o=>o.id));
  for(const [id,f] of this.fires)if(!ids.has(id)){f.g.removeFromParent();this.fires.delete(id);}
  for(let n=0;n<visible.length;n++){
   const o=visible[n],x=o.x+.5,z=o.y+.5,y=ground(x,z),strength=fireStrength(o,now),phase=time*5+x*2.7+z*1.3;
   let f=this.fires.get(o.id);if(!f){f=this.create();this.fires.set(o.id,f);}
   f.g.position.set(x,y,z);
   for(let i=0;i<f.flames.length;i++){const m=f.flames[i],a=i*2.39996+phase*.23,inner=i>=4,r=inner?.065:.15,osc=.84+.16*Math.sin(phase*1.7+i*2.1),h=(inner?.55:.77)*strength*osc;
    m.position.set(Math.cos(a)*r,.13+Math.sin(phase+i)*.016,Math.sin(a)*r);
    m.scale.set((inner?.19:.29)*(.65+.35*strength),h,(inner?.18:.28)*(.65+.35*strength));m.rotation.y=a+Math.sin(phase+i)*.5;m.rotation.z=.12*Math.sin(phase+i*1.3);}
   for(let i=0;i<f.smoke.length;i++){const m=f.smoke[i],q=cycle(time*.34+i/f.smoke.length+x*.1),s=(.12+q*.45)*Math.sqrt(strength)*Math.sin(Math.PI*q);m.visible=quality!=="low";m.position.set(Math.sin(q*4+phase*.25)*.18+q*.27,.5+q*1.75,Math.cos(q*4+phase*.2)*.13);m.scale.set(s,s*.85,s);}
   for(let i=0;i<f.sparks.length;i++){const m=f.sparks[i],q=cycle(time*.8+i*.173+x*.19),a=i*2.4+q*2;const s=.035*(1-q)*strength;m.position.set(Math.cos(a)*(.1+q*.21),.2+q*1.05,Math.sin(a)*(.1+q*.21));m.scale.set(s,s,s);m.visible=quality!=="low"&&strength>.25;}
   for(const m of f.coals)m.scale.y=.06+.025*Math.sin(phase*1.2)*strength;
   if(n<this.lights.length){const l=this.lights[n];l.visible=true;l.position.set(x,y+.5,z);l.intensity=(2.1+.55*Math.sin(phase*2)+.28*Math.sin(phase*4.2))*strength;}
  }
  for(let i=visible.length;i<this.lights.length;i++)this.lights[i].visible=false;
 }
 dispose(){this.root.removeFromParent();this.fires.clear();for(const l of this.lights)l.removeFromParent();for(const g of Object.values(this.geo))g.dispose();for(const m of Object.values(this.mat))m.dispose();}
}
