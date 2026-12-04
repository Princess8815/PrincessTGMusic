// Smooth global height field, independent of membership collision.
export function boundaryTerrain(distance,along,gx,gy,gate,paid){
 if(distance>=1)return null;
 if(gate&&Math.abs(along-12)<1.6)return paid===true?"?":"!";
 return "|";
}
export function heightField(gx,gy,mountain=0){
 const hills=(Math.sin(gx*.095)+Math.cos(gy*.10)+Math.sin((gx+gy)*.058)+3)/6;
 const ridge=1-Math.abs(Math.sin(gx*.078+gy*.061+1.4*Math.sin(gy*.055))),summits=(1+Math.sin(gx*.036-gy*.045))/2;
 const rolling=hills*14+2.6*Math.sin(gx*.23+gy*.15)*Math.cos(gy*.19-gx*.08);
 return Math.max(0,rolling+mountain*(15+ridge*24+summits*17));
}
export function groveBorder(x,y,w,h){
 if(y===h-1&&[10,11].includes(x))return "?";
 if(x===0||y===0||x===w-1||y===h-1)return "|";
 return null;
}
