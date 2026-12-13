// The bowling lobby begins beyond this tile-thick, full-room partition.
// Only the two side entrances connect the arcade to the bowling floor.
export const ARCADE_DIVIDER_ROW=19;
export const ARCADE_DIVIDER_DOORS=[[2,4],[29,31]];
export const BOWLING_LOBBY_START=ARCADE_DIVIDER_ROW+1;
export const PRIZE_COUNTER_BACK=.47;
export function isArcadeDividerWall(x,z){
 return z===ARCADE_DIVIDER_ROW&&!ARCADE_DIVIDER_DOORS.some(([left,right])=>x>=left&&x<=right);
}
export function arcadePrizeCounter(){
 // The shelves' back edge meets the arcade-side wall face. The 180° turn
 // faces both the service counter and signs into the arcade (north).
 return {id:"arcade-prizes",type:"arcade-prizes",label:"Prize Counter",x:16.5,y:ARCADE_DIVIDER_ROW-PRIZE_COUNTER_BACK-.5,rotation:2};
}

// Each pair parks its leaves into the wall, leaving the original path clear.
export function arcadeGlassDoorFrame(left,right){
 const width=right-left+1;
 return {x:(left+right+1)/2,z:ARCADE_DIVIDER_ROW+.5,width,height:2.15,leafWidth:width/2-.055,travel:width/2+.03};
}
export function arcadeGlassDoorOpening(frame,px,pz){
 const offset=Math.max(0,Math.abs(px-frame.x)-frame.width*.41);
 const distance=Math.hypot(offset,pz-frame.z);
 const t=Math.max(0,Math.min(1,(3.4-distance)/2.12));
 return t*t*(3-2*t);
}
export function arcadeGlassLeafOffset(frame,side,opening){
 return side*(frame.leafWidth/2+.009+opening*frame.travel);
}
