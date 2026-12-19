import {EXPRESS_CARS} from "./starlight-train-exterior.js?v=coach-1-full-size-1-boarding-solid-1-vestibule-scale-1-extra-trains-1";

export const COACH_SIZE=Object.freeze({width:8,height:23});
export const COACH=Object.freeze({wall:.99,wallDepth:.22,aisleHalf:1.66,ceiling:2.61,doorZ:3.5,doorWidth:1.02,seatX:1.75,seatHalfX:.402,seatHalfZ:.365,seatHeight:.50,seatBackTop:.78,windowLow:.72,windowHigh:1.68});
export const COACH_GANGWAY=Object.freeze({halfWidth:.74,overlap:.55});
export function coachNeighborIndex(w,direction){
 const i=w?.railCarIndex;
 if(!w?.terminalCar||!Number.isInteger(i)||i<0||i>=EXPRESS_CARS||(direction!==-1&&direction!==1))return null;
 const next=i+direction;return next>=0&&next<EXPRESS_CARS?next:null;
}
const cache=new Map();
export function coachLayout(width=COACH_SIZE.width,height=COACH_SIZE.height){
 const key=width+","+height,old=cache.get(key);if(old)return old;
 const center=width*.5,seats=[],windows=[];
 for(let row=1;row<height-2;row+=3)for(const x of [COACH.seatX,width-COACH.seatX]){
  const z=row+.46;
  seats.push({x,z,minX:x-COACH.seatHalfX,maxX:x+COACH.seatHalfX,minZ:z-COACH.seatHalfZ,maxZ:z+COACH.seatHalfZ});
 }
 // The door has its own glazed opening, not another full-size pane pasted over it.
 for(let z=1;z<height-1;z++){
  if(z===3){windows.push({start:3.25,end:3.75,low:.82,high:1.69,door:true});continue;}
  windows.push({start:z+.09,end:z+.91,low:COACH.windowLow,high:COACH.windowHigh,door:false});
 }
 const left=COACH.wall+COACH.wallDepth*.5,right=width-left,near=1.09,far=height-1.09;
 const plan={center,left,right,near,far,seats,windows};
 cache.set(key,plan);return plan;
}
export function coachBlocked(w,x,z,r=0,seats=true){
 const q=coachLayout(w.width,w.height);
 if(x-r<q.left||x+r>q.right)return true;
 if(z-r<q.near||z+r>q.far){
  const direction=z<q.near+r?-1:1;
  if(coachNeighborIndex(w,direction)===null||Math.abs(x-q.center)+r>COACH_GANGWAY.halfWidth||z<-COACH_GANGWAY.overlap||z>w.height+COACH_GANGWAY.overlap)return true;
 }
 return seats&&q.seats.some(s=>x+r>s.minX&&x-r<s.maxX&&z+r>s.minZ&&z-r<s.maxZ);
}
export function coachWindowBuffers(width,height,side,includeDoor=true){
 const {windows,left,right,near,far}=coachLayout(width,height),positions=[],uv=[];
 const x=side===0?left-.006:right+.006;
 for(const {start,end,low,high,door} of windows){
  if(door&&!includeDoor)continue;
  for(const [z,y] of [[start,low],[end,low],[end,high],[start,low],[end,high],[start,high]]){
   const progress=(z-near)/(far-near);
   positions.push(x,y,z);
   uv.push(.06+(side===0?1-progress:progress)*.88,.09+(y-COACH.windowLow)*.82/(COACH.windowHigh-COACH.windowLow));
  }
 }
 return {positions,uv};
}
