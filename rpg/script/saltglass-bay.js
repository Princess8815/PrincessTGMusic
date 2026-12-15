// Crescent inlet on the west side of the Saltglass Bay terminus.
// Its open mouth joins the ocean. The rail bed and platform are outside the grading zone.
export const SALTGLASS_STATION=Object.freeze({x:-756,y:-924});
const centerY=SALTGLASS_STATION.y;
function shoreline(y){
 const z=y-centerY,half=25;
 const arc=Math.sqrt(Math.max(0,1-(z/half)**2));
 return -793+28*arc+1.1*Math.sin(z*.32)+.55*Math.sin(z*.77);
}
export function saltglassBayTile(x,y){
 if(x< -795||x> -758||Math.abs(y-centerY)>32)return null;
 const z=y-centerY,d=x-shoreline(y);
 if(Math.abs(z)<25&&d<=0)return "W";
 if((Math.abs(z)<25&&d<=4)||(Math.abs(z)>=25&&x>=-793&&x<=-766&&Math.abs(z)<30))return "@";
 return null;
}
export function saltglassBayElevation(x,y,raw){
 if(x< -795||x> -758||Math.abs(y-centerY)>32)return raw;
 const tile=saltglassBayTile(x,y),d=x-shoreline(y);
 if(tile==="W")return -1.6;
 if(tile!=="@")return raw;
 const t=Math.max(0,Math.min(1,d/4)),depth=t*t*(3-2*t);
 const edge=Math.max(0,Math.min(1,(32-Math.abs(y-centerY))/5,(x+795)/4));
 return raw+((.15+(raw-.15)*depth)-raw)*edge;
}
