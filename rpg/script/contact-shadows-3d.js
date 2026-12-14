// Soft terrain-conforming contact shadows supplement the directional shadow map.
export function shadowAlpha(u,v){const r=Math.hypot(u*2-1,v*2-1),t=Math.max(0,1-r);return Math.round(255*t*t*(3-2*t));}
export function shadowPose(bob=0,boss=false,mounted=false){const lift=Math.max(0,bob),spread=1+Math.min(lift,.8)*.45;return {width:(boss?1.55:mounted?1.02:.84)*spread,depth:(boss?1.35:mounted?1.35:.73)*spread,opacity:Math.max(.10,.42-lift*.25)};}
export function shadowTexture(T){const size=64,data=new Uint8Array(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4;data[i]=data[i+1]=data[i+2]=255;data[i+3]=shadowAlpha(x/(size-1),y/(size-1));}const texture=new T.DataTexture(data,size,size,T.RGBAFormat);texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;texture.needsUpdate=true;return texture;}
export function createContactShadow(T,texture){const geometry=new T.PlaneGeometry(1,1,4,4);geometry.rotateX(-Math.PI/2);const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({map:texture,color:0x172015,transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));mesh.frustumCulled=false;mesh.renderOrder=1;return mesh;}
// A planted actor with unchanged terrain casts exactly the same contact
// shadow every frame. Avoid re-sampling 25 slopes and re-uploading its mesh.
export function positionContactShadow(mesh,x,z,height,bob=0,boss=false,mounted=false,scene=null,baseY){
 const lift=Math.max(0,bob),y=baseY??height(x,z),state=mesh.userData??= {},old=state.contactPose;
 if(scene&&old&&old.scene===scene&&old.x===x&&old.y===y&&old.z===z&&old.lift===lift&&old.boss===boss&&old.mounted===mounted&&old.tiles===scene.tiles&&old.water===scene.waterModel&&old.revision===scene.terrainRevision&&old.assets===scene.assetRevision&&old.paths===scene.pathRevision)return false;
 if(scene)state.contactPose={scene,x,y,z,lift,boss,mounted,tiles:scene.tiles,water:scene.waterModel,revision:scene.terrainRevision,assets:scene.assetRevision,paths:scene.pathRevision};
 else delete state.contactPose;
 const pose=shadowPose(bob,boss,mounted);
 mesh.position.set(x,y,z);mesh.scale.set(pose.width,1,pose.depth);mesh.material.opacity=pose.opacity;
 const a=mesh.geometry.attributes.position;
 for(let i=0;i<a.count;i++)a.setY(i,height(x+a.getX(i)*pose.width,z+a.getZ(i)*pose.depth)-y+.022);
 a.needsUpdate=true;
 return true;
}
