// Smooth global height field, independent of membership collision.
export function boundaryTerrain(distance,along,gx,gy,gate,paid){
 if(distance>=1)return null;
 if(gate&&Math.abs(along-12)<1.6)return paid===true?"?":"!";
 return "|";
}
// Smooth hills with no quantized shelves. Values are raw elevation units.
export function heightField(gx,gy,mountain=0){
 const hills=13.8+1.9*Math.sin(gx*.045+gy*.023)+1.6*Math.cos(gy*.052-gx*.017)+.65*Math.sin(gx*.115+gy*.083);
 const ridge=.5+.5*Math.sin(gx*.031+gy*.028+.65*Math.sin(gy*.039));
 return hills+mountain*(10+16*ridge);
}
// A single continuous lowland through the inhabited region. No road strips,
// city depressions, district rectangles or tile-type height discontinuities.
// Heights vary gently; the outer mountain and coastline blend over wide land.
export function outdoorElevation(x,z,atlasHeight,waterWeight){
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 const dx=Math.max(0,8-x,x-94),dz=Math.max(0,-65-z,z-68);
 const local=1-smooth(Math.hypot(dx,dz)/30);
 const rolling=14.1+1.1*Math.sin(x*.065+z*.031)+.75*Math.cos(z*.071-x*.023)+.27*Math.sin(x*.17+z*.12);
 // Broad eastern hillside, with a genuine accessible foot at the mine.
 // It blends into the surrounding mountain rather than carving a pit.
 const hill=smooth((x-86.4)/10)*smooth((11-z)/10)*smooth((z+26)/15)*19;
 const land=rolling+hill;
 const coast=1-smooth((waterWeight-.10)/.85);
 return (atlasHeight*(1-local)+land*local)*coast;
}
export function groveBorder(x,y,w,h){
 if(y===h-1&&[10,11].includes(x))return "?";
 if(x===0||y===0||x===w-1||y===h-1)return "|";
 return null;
}
