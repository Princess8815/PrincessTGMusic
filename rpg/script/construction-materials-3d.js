// Small, render-only material stacks show the resources already committed to a project.
// Bounded counts keep the visual cost independent of the total cost of high-level rooms.
export function materialStackCount(used,required,max){if(!(used>0&&required>0))return 0;return Math.min(max,Math.max(1,Math.ceil(used/required*max)));}
export function constructionSitePose(site,scene){
 const w=site.w??1,h=site.h??1;let x=site.x+w/2,z=site.y+h/2;
 if(site.entrance){const side=site.building.side??1,[dx,dz]=[[0,1],[-1,0],[0,-1],[1,0]][side];x+=dx;z+=dz;return {x,z,w:1,h:1,doorway:true};}
 if(site.indoor&&site.x>=scene.width-1){x=scene.width-1.5;z=Math.max(1.5,Math.min(scene.height-1.5,z));return {x,z,w:1,h:2,doorway:true};}
 return {x,z,w,h,doorway:false};
}
export function constructionMaterials(add,site,plan,scene,height){
 const b=site.building;if(!b||!plan)return;
 const p=constructionSitePose(site,scene),x=p.x,z=p.z,y=height(x,z),w=Math.min(p.w,.95),d=Math.min(p.h,.95);
 const at=(type,c,dx,dy,dz,sx,sy,sz,ry=0,rz=0,rx=0)=>add(type,c,x+dx*w,y+dy,z+dz*d,sx*w,sy,sz*d,ry,rz,rx);
 // Leave the center approach clear; the piles are low and arranged against its edges.
 const used=b.used??{},req=plan.materials??{},ratio=Object.values(req).reduce((s,n)=>s+n,0),progress=ratio?Object.values(used).reduce((s,n)=>s+n,0)/ratio:0;
 const wood=materialStackCount(used.plank,req.plank,6),stones=materialStackCount(used.stone,req.stone,5),nails=materialStackCount(used.iron_nails,req.iron_nails,5),bars=materialStackCount(used.iron_bar,req.iron_bar,4);
 // Boundary stakes and a thin ground outline stay visible even before the first delivery.
 for(const a of [-1,1])for(const s of [-1,1])at("box",0xc59b5d,a*.43,.075,s*.43,.045,.15,.045);
 for(let i=0;i<wood;i++){const row=Math.floor(i/2);at("box",i%2?0xba8a52:0xd1a26d,-.26+(i%2)*.17,.035+row*.065,-.18,.15,.065,.57);}
 for(let i=0;i<stones;i++){at("rock",i%2?0x858d8c:0xa5a9a0,.23+(i%2)*.15,.085+Math.floor(i/4)*.10,-.21+(Math.floor(i/2)%2)*.18,.20,.16,.19,i*.8);}
 if(nails){at("box",0x79573b,-.23,.055,.32,.37,.11,.22);at("box",0xb98e5d,-.23,.117,.32,.39,.026,.24);for(let i=0;i<nails;i++){at("cylinder",0x89969f,-.36+i*.055,.153,.31,.024,.13,.024,0,0,Math.PI/2);at("ball",0xb2bcc0,-.36+i*.055,.153,.255,.045,.024,.038);}}
 for(let i=0;i<bars;i++){at("box",0x687782,.19+(i%2)*.15,.04+Math.floor(i/2)*.065,.30,.13,.065,.23);at("box",0xb0b9bf,.19+(i%2)*.15,.076+Math.floor(i/2)*.065,.30,.11,.012,.20);}
 // On outdoor plots and fixture footprints, progressively assemble visible framing.
 if(!p.doorway&&progress>=.34){const h=progress>=.67?.68:.39;for(const a of [-1,1])for(const s of [-1,1])at("box",0x98734c,a*.40,h/2,s*.40,.075,h,.075);for(const s of [-1,1])at("box",0xc19b6c,0,h*.88,s*.40,.85,.065,.07);if(progress>=.67){for(const a of [-1,1])at("box",0xb59167,a*.40,h*.88,0,.075,.065,.85);}}
}
