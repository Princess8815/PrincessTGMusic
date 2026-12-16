// Draw the same head geometry when WebGL isn't available (e.g. classic/mobile mode).
export function paintMeshHead(T,head,canvas,camera){
 const w=canvas.width,h=canvas.height,ctx=canvas.getContext("2d"),frame=ctx.createImageData(w,h),depth=new Float32Array(w*h).fill(Infinity);
 const light=new T.Vector3(-.35,.65,1).normalize(),normal=new T.Vector3(),normals=new T.Matrix3(),v=new T.Vector3(),color=new T.Color();
 camera.updateMatrixWorld();
 head.traverse(m=>{
  if(!m.isMesh)return;
  const g=m.geometry,pos=g.attributes.position,n=g.attributes.normal,index=g.index;
  const view=new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,m.matrixWorld);
  const matrix=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,view);
  normals.getNormalMatrix(m.matrixWorld);
  const points=[],shades=[];color.copy(m.material.color).convertLinearToSRGB();
  for(let i=0;i<pos.count;i++){
   v.fromBufferAttribute(pos,i).applyMatrix4(matrix);
   points.push([(v.x*.5+.5)*w,(.5-v.y*.5)*h,v.z]);
   shades.push(n?.count?Math.max(0,normal.fromBufferAttribute(n,i).applyMatrix3(normals).normalize().dot(light))*.42+.58:.88);
  }
  for(let i=0,end=index?.count??pos.count;i<end;i+=3){
   const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;
   const [x,y,z]=points[a],[bx,by,bz]=points[b],[cx,cy,cz]=points[c],dx=bx-x,dy=by-y,ex=cx-x,ey=cy-y;
   const det=dx*ey-ex*dy;if(det>=-.0001)continue;
   const x1=Math.min(w-1,Math.ceil(Math.max(x,bx,cx))),y1=Math.min(h-1,Math.ceil(Math.max(y,by,cy)));
   for(let py=Math.max(0,Math.floor(Math.min(y,by,cy)));py<=y1;py++)for(let px=Math.max(0,Math.floor(Math.min(x,bx,cx)));px<=x1;px++){
    const u=((px+.5-x)*ey-(py+.5-y)*ex)/det,t=(dx*(py+.5-y)-dy*(px+.5-x))/det;
    if(u<0||t<0||u+t>1)continue;
    const k=py*w+px,d=z+u*(bz-z)+t*(cz-z);if(d>=depth[k])continue;depth[k]=d;
    const j=k*4,s=shades[a]+u*(shades[b]-shades[a])+t*(shades[c]-shades[a]);
    frame.data[j]=color.r*s*255;frame.data[j+1]=color.g*s*255;frame.data[j+2]=color.b*s*255;frame.data[j+3]=255;
   }
  }
 });
 ctx.putImageData(frame,0,0);
}
