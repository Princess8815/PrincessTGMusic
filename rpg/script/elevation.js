// Smooth global height field, independent of membership collision.
export function boundaryTerrain(distance,along,gx,gy,gate,paid){
 if(distance>=1)return null;
 if(gate&&Math.abs(along-12)<1.6)return paid===true?"?":"!";
 return "|";
}
export function heightField(gx,gy,mountain=0){
 const hills=(Math.sin(gx*.10)+Math.cos(gy*.12)+Math.sin((gx+gy)*.07)+3)/6;
 const ridge=(1+Math.sin(gx*.045+gy*.038+1.3*Math.sin(gy*.06)))/2;
 return Math.max(0,hills*6+mountain*(5+ridge*9));
}
export function groveBorder(x,y,w,h){
 if(y===h-1&&[10,11].includes(x))return "?";
 if(x===0||y===0||x===w-1||y===h-1)return "|";
 return null;
}
