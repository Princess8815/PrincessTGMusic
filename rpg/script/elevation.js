// Continuous elevation and irregular natural barriers, using atlas tile coordinates.
export function boundaryTerrain(distance,along,gx,gy,gate,paid){
 const width=2.8+1.4*Math.sin(along*.38)+.7*Math.cos(along*.91);
 if(gate&&Math.abs(along-12)<1.6&&distance<width+1)return paid?"?":"!";
 if(distance>=width)return null;
 const wave=Math.sin(gx*.19)+Math.cos(gy*.23);
 return wave>1.2?"W":wave<-.8?"|":"^";
}
export function heightField(gx,gy,mountain=0){
 const hills=(Math.sin(gx*.055)+Math.cos(gy*.068)+Math.sin((gx+gy)*.033)+3)/6;
 const ridge=Math.abs(Math.sin(gx*.083+gy*.064));
 return Math.max(0,Math.round(hills*3+mountain*(3+ridge*5)));
}
export function groveBorder(x,y,w,h){
 if(y===h-1&&[10,11].includes(x))return "?";
 const d=Math.min(x,y,w-1-x,h-1-y),width=1+Math.floor((1+Math.sin(x*.65+y*.48))*1.4);
 if(d>=width)return null;
 if(y>=h-3&&[10,11].includes(x))return "P";
 return Math.sin(x*.7+y*.3)>.7?"W":Math.cos(x*.4-y*.7)>.65?"|":"^";
}
