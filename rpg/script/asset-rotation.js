// Clockwise quarter turns in map coordinates (+x east, +z south).
export const quarterTurn=n=>Number.isInteger(n)?((n%4)+4)%4:0;
export const rotatedSize=(w,h,r)=>quarterTurn(r)%2?{w:h,h:w}:{w,h};
export function rotateOffset(x,z,r){
 switch(quarterTurn(r)){case 1:return [-z,x];case 2:return [-x,-z];case 3:return [z,-x];default:return [x,z];}
}
export function rotateTile(x,z,w,h,r){
 const q=rotatedSize(w,h,r),[a,b]=rotateOffset(x+.5-w/2,z+.5-h/2,r);
 return {x:a+q.w/2-.5,y:b+q.h/2-.5};
}
export function buildingFrame(b){
 const r=quarterTurn(b.rotation),w=b.width??1,h=b.height??1,cx=b.x+w/2,cz=b.y+h/2;
 const size=rotatedSize(w,h,r),local={...b,x:cx-size.w/2,y:cz-size.h/2,width:size.w,height:size.h,rotation:0};
 const toWorld=(x,z)=>{const [a,d]=rotateOffset(x-cx,z-cz,r);return [cx+a,cz+d];};
 const toLocal=(x,z)=>{const [a,d]=rotateOffset(x-cx,z-cz,-r);return [cx+a,cz+d];};
 return {r,cx,cz,local,toWorld,toLocal};
}
export function rotateFacing(facing,r){const a=["down","left","up","right"],i=a.indexOf(facing);return i<0?facing:a[(i+quarterTurn(r))%4];}
export function rotatedAdder(add,frame){
 return (type,color,x,y,z,w,h,d,ry=0,rz=0,rx=0,assetYaw=0,plantRoot=null)=>{
  const [a,b]=frame.toWorld(x,z);
  // Compose the asset yaw outside the part\u0027s original Euler rotation.
  const root=plantRoot?frame.toWorld(plantRoot[0],plantRoot[2]):null;
  add(type,color,a,y,b,w,h,d,ry,rz,rx,assetYaw-frame.r*Math.PI/2,root?[root[0],plantRoot[1],root[1]]:null);
 };
}
export function rotateAsset(asset,turn=1){
 const r=quarterTurn(turn),w=asset.w??1,h=asset.h??1,size=rotatedSize(w,h,r),x=asset.x??0,y=asset.y??0;
 return {...asset,x,y,...size,...(asset.centeredObject&&r%2?{modelW:asset.modelH,modelH:asset.modelW}:{}),rotation:quarterTurn((asset.rotation??0)+r),entries:(asset.entries??[]).map(e=>{const q=rotateTile(e.x-x,e.y-y,w,h,r);return {x:x+q.x,y:y+q.y};})};
}
