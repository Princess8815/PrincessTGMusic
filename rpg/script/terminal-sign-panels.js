// A double-sided material shows the same UVs from behind, so lettering is
// mirrored. Give each side its own outward-facing plane instead.
export function mountTerminalPanel(T,group,geometry,material,frame,x,y,z,w,h,reverse=false){
 const [px,pz]=frame?frame.toWorld(x,z):[x,z],angle=-(frame?.r??0)*Math.PI/2+(reverse?Math.PI:0);
 const panels=[];
 for(let i=0;i<2;i++){
  const yaw=angle+i*Math.PI,m=new T.Mesh(geometry,material);
  m.rotation.y=yaw;m.scale.set(w,h,1);
  m.position.set(px+Math.sin(yaw)*.006,y,pz+Math.cos(yaw)*.006);
  group.add(m);panels.push(m);
 }
 return panels;
}
