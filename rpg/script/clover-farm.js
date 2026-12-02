// A public livestock farm in Fernwood, west of the player's farm.
import {createHouse} from "./house.js";
export const CROP_TILES={"♠":"Turnip","♣":"Carrot","♥":"Tomato","♦":"Pumpkin"};
export function addCloverFarm(w){
 const area=w.regions.find(r=>r.id==="fernwood");if(!area)return;
 const ox=area.startX,oy=area.startY,rows=w.tiles.map(r=>r.split(""));
 const set=(x,y,t)=>{rows[oy+y][ox+x]=t;};
 w.cloverFarm={x:ox+2,y:oy+2,width:20,height:19};
 for(let y=2;y<20;y++)for(let x=2;x<22;x++)set(x,y,"G");
 // Broad central lane connects the southern woodland road to the player's farm.
 for(let y=2;y<area.endY-oy;y++)for(const x of [10,11])set(x,y,"P");
 for(let x=2;x<area.endX-ox;x++)set(x,12,"P");
 for(let y=3;y<10;y++)for(let x=3;x<9;x++)set(x,y,y<6?"♠":"♣");
 for(let y=3;y<10;y++)for(let x=13;x<20;x++)set(x,y,y<6?"♥":"♦");
 for(let y=15;y<18;y++)for(let x=3;x<9;x++)set(x,y,"F");
 w.buildings.push({id:"clover-farmhouse",type:"farmhouse",label:"Clover Farmhouse",x:ox+3,y:oy+15,width:6,height:3});
 w.portals.push({id:"clover-farm-door",target:"clover-farmhouse",x:ox+5.5,y:oy+18,label:"Enter Clover Farmhouse"});
 w.cloverReturn={x:ox+5.5,y:oy+18};
 w.objects.push({id:"chicken-farm-sign",type:"sign",x:ox+12,y:oy+12,text:"Clover Farm · Private crops, public livestock. Chickens live in the coop and cows in the barn. Select an empty bucket near a cow to collect milk."});
 // Separate livestock buildings, with a walkable aisle to both entrances.
 w.cloverAnimalReturns={};
 for(const b of [{id:"clover-barn",name:"Cow Barn",type:"barn",x:13,y:13,width:8,height:3},{id:"clover-coop",name:"Chicken Coop",type:"coop",x:13,y:17,width:8,height:3}]){
  for(let y=b.y;y<b.y+b.height;y++)for(let x=b.x;x<b.x+b.width;x++)set(x,y,"F");
  const x=ox+b.x+(b.width-1)/2,y=oy+b.y+b.height;
  set(Math.floor(x-ox),y-oy,"P");set(Math.ceil(x-ox),y-oy,"P");
  w.buildings.push({id:b.id,type:b.type,label:b.name,x:ox+b.x,y:oy+b.y,width:b.width,height:b.height});
  w.portals.push({id:b.id+"-door",target:b.id,x,y,label:"Enter "+b.name});
  w.cloverAnimalReturns[b.id]={x,y};
 }
 w.tiles=rows.map(r=>r.join(""));
}
export function cloverInterior(w){
 return createHouse({id:"clover-farmhouse",name:"Clover Farmhouse",width:10,height:10,tileSize:w.tileSize,tiles:["##########","#........#","#.JJ.....#","#........#","#......J.#","#........#","#.JJ.....#","#........#","#........#","#####D####"],spawn:{x:5,y:8},objects:[{id:"farmer-finn",type:"npc",name:"Farmer Finn",role:"Livestock trader",x:4,y:4,text:"Build animal housing on your farm and I can sell you livestock.",skin:"#c0dbaa",gills:"#779c64"}],portals:[{id:"clover-exit",target:"outside",x:5,y:9,label:"Leave farmhouse"}]},w);
}
export function cloverAnimalInteriors(w){
 return Object.fromEntries([{id:"clover-barn",name:"Cow Barn",animal:"cow",count:4},{id:"clover-coop",name:"Chicken Coop",animal:"chicken",count:6}].map(b=>{
  const scene=createHouse({id:b.id,name:b.name,width:10,height:10,tileSize:w.tileSize,tiles:["##########","#........#","#........#","#........#","#........#","#........#","#........#","#........#","#........#","#####D####"],spawn:{x:5,y:8},objects:[],portals:[{id:b.id+"-exit",target:"outside",x:5,y:9,label:"Leave "+b.name}]},w);
  scene.enemySpawns=Array.from({length:b.count},(_,i)=>({id:"clover-"+b.animal+"-"+i,monster:b.animal,x:2+i%3*2,y:2+Math.floor(i/3)*3}));
  return [b.id,scene];
 }));
}
export function nearbyMilkCow(g){
 if(g.scene.id!=="clover-barn")return null;
 return (g.scene.enemies??[]).filter(e=>e.monsterId==="cow"&&e.hp>0&&!e.alert&&Math.hypot(e.x-g.player.x,e.y-g.player.y)<=g.scene.tileSize*1.4&&g.canOccupy(g.scene,(e.x+g.player.x)/2,(e.y+g.player.y)/2,1)).sort((a,b)=>Math.hypot(a.x-g.player.x,a.y-g.player.y)-Math.hypot(b.x-g.player.x,b.y-g.player.y))[0]??null;
}
export function milkCow(g,index=g.inventory.selected){
 if(g.inventory.slots[index]?.id!=="bucket")return false;
 if(g.dying||g.combat.hostile()||g.inventory.isBusy?.()){g.notify("Cannot milk a cow right now.");return true;}
 const cow=nearbyMilkCow(g);if(!cow){g.notify("Move closer to a living cow.");return true;}
 if(!g.inventory.exchange([{id:"bucket",quantity:1}],[{id:"bucket_of_milk",quantity:1}])){g.notify("Not enough inventory space.");return true;}
 g.audio.playEffect("pickup");g.notify("Filled a bucket with milk.");return true;
}
