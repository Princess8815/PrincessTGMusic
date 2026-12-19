import {quarterTurn} from "./asset-rotation.js";
import {groundHeight} from "./landscape-3d.js";
export const RAIL_TYPES=[
 ["rail-straight","Straight railway",[0,2]],["rail-curve","Curved railway",[0,1]],["rail-split","Split railway",[0,1,2]],["rail-cross","Railway crossing",[0,1,2,3]],["rail-up","Ascending railway",[0,2]],["rail-down","Descending railway",[0,2]],["rail-bridge","Railway bridge",[0,2]],["rail-tunnel","Railway tunnel",[0,2]],["rail-station","Train station",[0,2]]
];
export const railKey=(x,y)=>x+","+y;
const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
const def=id=>RAIL_TYPES.find(t=>t[0]===id);
export const railCatalogue=()=>({name:"Railway",items:RAIL_TYPES.map(([id,name])=>({kind:"railway",id,name,w:1,h:1,rotation:0,entries:[],height:null,grade:id==="rail-up"?.25:id==="rail-down"?-.25:0,fare:5,stationName:"Train Station",route:"",stationSize:2,trainCount:1}))});
export function railAt(w,x,y){const a=w.railway?.get(railKey(x,y));return a?{...a,source:railKey(x,y),kind:"railway",w:1,h:1,entries:[],name:a.id==="rail-station"?a.stationName:def(a.id)?.[1]}:null;}
export function railPorts(a){if(Array.isArray(a.ports))return a.ports;return (def(a.id)?.[2]??[]).map(d=>(d+quarterTurn(a.rotation))%4);}
export function railEdge(a,d){if(Number.isFinite(a.edges?.[d]))return a.edges[d];const local=(d-quarterTurn(a.rotation)+4)%4;return (a.railHeight??a.height)+(local===0?a.grade/2:local===2?-a.grade/2:0);}
export function railHeight(w,x,y,a){if(Number.isFinite(a.railHeight??a.height))return a.railHeight??a.height;for(const d of railPorts(a)){const [dx,dy]=dirs[d],b=w.railway?.get(railKey(x+dx,y+dy));if(b&&railPorts(b).includes((d+2)%4))return railEdge(b,(d+2)%4)-(d===quarterTurn(a.rotation)?a.grade/2:d===(quarterTurn(a.rotation)+2)%4?-a.grade/2:0);}const h=groundHeight(w,x+.5,y+.5);const water=w.waterModel?.sample(x+.5,y+.5);return Math.max(h,water?.edge>=0?water.height+.45:h)+.12;}
export function applyRailEdit(w,e){if(w.id!=="outside"||!def(e.id)||!["place","move","remove"].includes(e.action)||typeof e.uid!=="string"||!Number.isInteger(e.x)||!Number.isInteger(e.y))return false;
 w.railway??=new Map();const k=railKey(e.x,e.y),old=w.railway.get(e.source);
 if(old?.terminalTrack||w.terminalOne?.keys.has(k))return false;
 if(e.action==="remove"){if(!old)return false;w.railway.delete(e.source);}
 else{if(!w.areaAt?.(e.x,e.y)||e.action==="move"&&!old)return false;
 const a={id:e.id,x:e.x,y:e.y,rotation:quarterTurn(e.rotation),grade:e.id==="rail-up"?.25:e.id==="rail-down"?-.25:0,stationName:String(e.stationName??"Train Station").trim().slice(0,50)||"Train Station",fare:Math.max(0,Math.min(100000,Math.trunc(Number(e.fare)||0))),route:String(e.route??"").slice(0,500),stationSize:Math.max(1,Math.min(8,Math.trunc(Number(e.stationSize??old?.stationSize??2)||2))),trainCount:Math.max(1,Math.min(12,Math.trunc(Number(e.trainCount??old?.trainCount??1)||1))),stationId:old?.stationId??e.uid};
 a.height=railHeight(w,e.x,e.y,{...a,height:typeof e.height==="number"&&Math.abs(e.height)<=100?e.height:null});
 if(e.action==="move")w.railway.delete(e.source);w.railway.set(k,a);}
 w.assetRevision=(w.assetRevision??0)+1;w.railTerrainRevision=(w.railTerrainRevision??0)+1;return true;
}
export const stations=w=>[...(w.railway?.values()??[])].filter(a=>a.id==="rail-station");
export function railPath(w,start,end,allowed=()=>true){
 const first=railKey(start.x,start.y),last=railKey(end.x,end.y),map=w.railway;if(!map?.has(first)||!map.has(last)||!allowed(map.get(first))||!allowed(map.get(last)))return null;
 const prev=new Map([[first,null]]),queue=[first];for(let i=0;i<queue.length;i++){const k=queue[i],a=map.get(k);if(k===last){const p=[];for(let q=k;q!==null;q=prev.get(q))p.push(map.get(q));return p.reverse();}
 for(const d of railPorts(a)){const [dx,dy]=dirs[d],nk=railKey(a.x+dx,a.y+dy),b=map.get(nk);if(!b||prev.has(nk)||!allowed(b)||!railPorts(b).includes((d+2)%4)||Math.abs(railEdge(a,d)-railEdge(b,(d+2)%4))>.08)continue;prev.set(nk,k);queue.push(nk);}
 }return null;
}
export function routeOptions(w,from,allowed=()=>true){
 const all=stations(w),ids=from.route.split(",").map(s=>s.trim()).filter(Boolean),ordered=ids.length?ids.map(id=>all.find(s=>s.stationId===id)).filter(Boolean):all.filter(s=>s!==from);
 let last=from,path=[];const result=[];for(const to of ordered){if(to===from||!allowed(to))continue;const leg=railPath(w,ids.length?last:from,to,allowed);if(!leg){if(ids.length)break;continue;}path=ids.length?[...path,...leg.slice(path.length?1:0)]:leg;result.push({to,path:[...path],fare:from.fare});last=to;}return result;
}

export function railTunnelCuts(w,x0,z0,x1,z1,height){
 const cuts=[];for(let row=z0;row<=z1;row++)for(let col=x0;col<=x1;col++){const a=w.railway?.get(railKey(col,row));if(!a||a.reserved||a.terminalTrack)continue;const x=a.x+.5,z=a.y+.5;if(a.id!=="rail-tunnel"&&height(x,z)<(a.railHeight??a.height)+.45)continue;cuts.push({id:"rail-cut",x:a.x,y:a.y,w:1,h:1,bottom:(a.railHeight??a.height)-.10,rail:a});}return cuts;
}
