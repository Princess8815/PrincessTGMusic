// Northern trading city, in global outdoor tile coordinates (north of Willowfin).
export const CITY={name:"Silverfin City",x:42,y:-36,r:11};
export function cityTile(x,y){
 const dx=x-CITY.x,dy=y-CITY.y;
 if(Math.abs(dx)<=1&&dy>=12&&dy<=36)return "P";
 if(Math.abs(dx)>11||Math.abs(dy)>11)return null;
 if(Math.abs(dx)===11||Math.abs(dy)===11)return "G"; // Open city perimeter, no stone cube wall.
 for(const [a,b,w,h] of [[-9,-8,5,4],[5,-8,5,4],[-9,3,5,4],[5,3,5,4]])if(dx>=a&&dx<a+w&&dy>=b&&dy<b+h)return "F";
 return "P";
}
export function addNorthernCity(w){
 const {x,y}=CITY;
 w.regions.unshift({id:"silverfin",name:CITY.name,startX:x-11,endX:x+12,startY:y-11,endY:y+12});
 for(const [dx,dy,label] of [[-9,-8,"Merchant Hall"],[5,-8,"City Archives"],[-9,3,"Silverfin Inn"],[5,3,"Guild Hall"]])w.buildings.push({x:x+dx,y:y+dy,width:5,height:4,type:"townhall",label});
 for(const [dx,dy,type,label] of [[0,-3,"exchange-counter","Grand Exchange"],[0,3,"city-bank","Bank"]])w.objects.push({id:"silverfin-"+type,type,name:label,label,x:x+dx,y:y+dy});
 for(const [dx,dy,name] of [[-4,-1,"Opal Fin"],[4,-1,"Marigold"],[-4,7,"Silver Pebble"],[4,7,"Jasper"]])w.objects.push({id:"silverfin-"+name.toLowerCase().replaceAll(" ","-"),type:"npc",name,x:x+dx,y:y+dy,skin:"#d4d7ec",gills:"#8978be",facing:"down"});
 w.objects.push({id:"silverfin-sign",type:"sign",x:x+2,y:y+10,text:"Silverfin City · Grand Exchange and Bank in the central plaza."});
 w.city=CITY;
}
