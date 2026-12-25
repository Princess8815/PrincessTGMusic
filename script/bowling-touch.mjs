// Touch gestures in CSS pixels, converted to the same logical lane units as desktop.
export function touchDefault({coarse=false,anyFine=false,touchPoints=0}={}){return coarse||(!anyFine&&touchPoints>0);}
export function touchShot({dx,dy,width,height,ms}){
 if(![dx,dy,width,height,ms].every(Number.isFinite)||width<=0||height<=0||ms<0)return null;
 // A taller portrait lane should not require a longer or harder swipe.
 const swipeHeight=Math.min(height,width*.75);
 if(dy<Math.max(12,Math.min(28,swipeHeight*.045))||dy<Math.abs(dx)*.8)return null;
 const up=dy*640/swipeHeight,side=dx*960/width;
 const ratio=side/Math.max(1,up);
 const steering=Math.sign(ratio)*Math.max(0,Math.min(1.2,Math.abs(ratio))-.10)*up;
 return {dx:steering,dy:up,ms:Math.max(16,ms)};
}
