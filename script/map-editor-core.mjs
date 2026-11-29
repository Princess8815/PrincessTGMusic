// PTG Map v1: sparse, local integer coordinates (east +x, south +y).
export const LIMITS=Object.freeze({side:256,depth:12,grids:2048,cells:200000,bytes:32*1024*1024});
export const TERRAIN=Object.freeze({empty:"#f1efe8",grass:"#8bb678",forest:"#3e7351",water:"#528ba8",path:"#dbbe88",bridge:"#ae8c59",building:"#ad7977",rock:"#89958d",farm:"#c68f83",sand:"#e8d6a0",wall:"#785c4b",floor:"#d6b68d",mountain:"#777f87",snow:"#e4edf2",swamp:"#718953",custom:"#bca5d8"});
const text=(v,max,label)=>{if(typeof v!=="string"||v.length>max)throw Error("Invalid "+label);return v;};
const int=(v,min,max,label)=>{if(!Number.isInteger(v)||v<min||v>max)throw Error("Invalid "+label);return v;};
export const key=(x,y)=>x+","+y;
export function grid(name="World",width=32,height=32){
 return {name:text(name,120,"grid name"),width:int(width,1,LIMITS.side,"width"),height:int(height,1,LIMITS.side,"height"),notes:"",cells:{}};
}
export function newMap(){return {format:"ptgmap",version:1,name:"Untitled world",notes:"",root:grid()};}
export function inside(g,x,y){return Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<g.width&&y<g.height;}
export function cell(g,x,y){return inside(g,x,y)?g.cells[key(x,y)]:undefined;}
export function put(g,x,y,patch){
 if(!inside(g,x,y))throw Error("Cell outside grid");
 const k=key(x,y),next={...g.cells[k],...patch};
 for(const p of Object.keys(next))if(next[p]===undefined||next[p]===""||next[p]===null)delete next[p];
 if(next.terrain==="empty")delete next.terrain;
 if(Object.keys(next).length)g.cells[k]=next;else delete g.cells[k];
 return g.cells[k];
}
export function resize(g,w,h){
 int(w,1,LIMITS.side,"width");int(h,1,LIMITS.side,"height");
 for(const k of Object.keys(g.cells)){const [x,y]=k.split(",").map(Number);if(x>=w||y>=h)throw Error("Resize would remove occupied cells. Clear or move them first.");}
 g.width=w;g.height=h;
}
export function line(x0,y0,x1,y1){
 const points=[],dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1;
 let e=dx+dy;
 while(true){points.push([x0,y0]);if(x0===x1&&y0===y1)break;const t=2*e;if(t>=dy){e+=dy;x0+=sx;}if(t<=dx){e+=dx;y0+=sy;}}
 return points;
}
export function rectangle(x0,y0,x1,y1){const p=[];for(let y=Math.min(y0,y1);y<=Math.max(y0,y1);y++)for(let x=Math.min(x0,x1);x<=Math.max(x0,x1);x++)p.push([x,y]);return p;}
export function resolve(map,path){let g=map.root;for(const k of path){g=g.cells[k]?.child;if(!g)throw Error("Missing nested grid");}return g;}
// Special is a generic designation; retain memberOnly in v1 for older RPG blueprints.
export function setSpecial(map,path,x,y,enabled){
 const g=resolve(map,path);
 function mark(g,x,y,on){
  const child=cell(g,x,y)?.child;
  put(g,x,y,{memberOnly:on?true:undefined});
  if(child){
   if(on){for(let j=0;j<child.height;j++)for(let i=0;i<child.width;i++)mark(child,i,j,true);}
   else for(const k of Object.keys(child.cells)){const [i,j]=k.split(",").map(Number);mark(child,i,j,false);}
  }
 }
 mark(g,x,y,enabled);
 if(!enabled)for(let i=0;i<path.length;i++){
  const parent=resolve(map,path.slice(0,i)),[a,b]=path[i].split(",").map(Number);
  put(parent,a,b,{memberOnly:undefined});
 }
}
export function specialState(c){
 if(c?.memberOnly)return "all";
 if(c?.child&&Object.values(c.child.cells).some(v=>specialState(v)!=="none"))return "partial";
 return "none";
}
export function normalizeSpecial(map){
 function visit(g,inherited){
  if(inherited){
   for(let y=0;y<g.height;y++)for(let x=0;x<g.width;x++)put(g,x,y,{memberOnly:true});
  }
  for(const c of Object.values(g.cells))if(c.child)visit(c.child,c.memberOnly===true);
 }
 visit(map.root,false);return map;
}
export function validate(raw){
 if(!raw||raw.format!=="ptgmap"||raw.version!==1)throw Error("Unsupported PTG map format/version");
 let grids=0,cells=0;
 function readGrid(src,depth){
  if(!src||typeof src!=="object"||depth>LIMITS.depth||++grids>LIMITS.grids)throw Error("Grid limit exceeded");
  const g=grid(src.name,src.width,src.height);g.notes=text(src.notes??"",12000,"grid notes");
  if(!src.cells||typeof src.cells!=="object"||Array.isArray(src.cells))throw Error("Invalid cells");
  for(const [k,v] of Object.entries(src.cells)){
   if(++cells>LIMITS.cells)throw Error("Map cell limit exceeded");
   const [x,y]=k.split(",").map(Number);if(k!==key(x,y)||!inside(g,x,y)||!v||typeof v!=="object"||Array.isArray(v))throw Error("Invalid cell "+k);
   const c={};
   if(v.terrain!==undefined){if(!Object.hasOwn(TERRAIN,v.terrain))throw Error("Unknown terrain");c.terrain=v.terrain;}
   if(v.color!==undefined){if(typeof v.color!=="string"||!/^#[0-9a-f]{6}$/i.test(v.color))throw Error("Invalid color");c.color=v.color;}
   for(const [field,max] of Object.entries({label:120,notes:12000,region:120,climate:120,entity:120,exit:240,elevation:40})){if(v[field]!==undefined)c[field]=text(v[field],max,field);}
   if(v.memberOnly!==undefined){if(typeof v.memberOnly!=="boolean")throw Error("Invalid membership restriction");c.memberOnly=v.memberOnly;}
   if(v.walkable!==undefined){if(typeof v.walkable!=="boolean")throw Error("Invalid walkability");c.walkable=v.walkable;}
   if(v.child!==undefined)c.child=readGrid(v.child,depth+1);
   put(g,x,y,c);
  }
  return g;
 }
 const map={format:"ptgmap",version:1,name:text(raw.name,120,"map name"),notes:text(raw.notes??"",12000,"map notes"),root:readGrid(raw.root,0)};
 return {map,grids,cells};
}
export function encode(map){const result=JSON.stringify(validate(map).map,null,2);if(new TextEncoder().encode(result).length>LIMITS.bytes)throw Error("Map exceeds 32 MiB");return result;}
export function decode(str){if(new TextEncoder().encode(str).length>LIMITS.bytes)throw Error("Map exceeds 32 MiB");const map=normalizeSpecial(validate(JSON.parse(str)).map);validate(map);return map;}
