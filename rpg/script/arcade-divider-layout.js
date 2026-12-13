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
