import {gearPalette} from "./world-art-3d.js";
export const ROTATING_TOOLS=["sword","hoe","watering_can","fishing_rod"];
export function heldType(item){const k=String(item?.id??item?.name??"").toLowerCase();return /bow/.test(k)?"bow":item?.toolType??(/hammer/.test(k)?"hammer":/seed/.test(k)?"seed":/shrimp/.test(k)?"shrimp":/log|stick|^wood$/.test(k)?"log":/plank/.test(k)?"plank":/stone|ore/.test(k)?"rock":/bar|ingot/.test(k)?"bar":/bucket/.test(k)?"bucket":/fish|trout|salmon|carp|bass|cod|tuna|perch|pike|catfish/.test(k)?"fish":/slime/.test(k)?"slime":/berr/.test(k)?"berries":"item");}
export function heldPalette(id){return /^rusty/.test(id)?[0x81624b,0xad8b6a,0x594239]:gearPalette(id);}
export function heldGeometry(T){
 // Diamond-section blade: sharp silhouette, central ridge, tapered point, two beveled faces.
 const positions=[],indices=[],rings=[[0,.36,.24],[.12,.5,.5],[.79,.43,.44],[1,0,0]];
 for(const [y,w,d] of rings)positions.push(-w,y-.5,0,0,y-.5,d,w,y-.5,0,0,y-.5,-d);
 for(let j=0;j<3;j++)for(let i=0;i<4;i++){const a=j*4+i,b=j*4+(i+1)%4;indices.push(a,b,a+4,b,b+4,a+4);}
 indices.push(0,2,1,0,3,2);const blade=new T.BufferGeometry();blade.setAttribute("position",new T.Float32BufferAttribute(positions,3));blade.setIndex(indices);const flat=blade.toNonIndexed();blade.dispose();flat.computeVertexNormals();
 const shape=(points)=>{const s=new T.Shape();s.moveTo(...points[0]);for(const p of points.slice(1))s.lineTo(...p);s.closePath();const geo=new T.ExtrudeGeometry(s,{depth:.8,bevelEnabled:true,bevelSize:.035,bevelThickness:.1,bevelSegments:1,steps:1});geo.translate(0,0,-.4);return geo;};
 return {blade:flat,axeHead:shape([[-.5,-.20],[-.12,-.22],[.26,-.49],[.45,-.32],[.5,0],[.45,.32],[.26,.49],[-.12,.23],[-.5,.20]]),pickHead:shape([[-.5,-.35],[-.42,.08],[-.22,.36],[0,.46],[.22,.36],[.42,.08],[.5,-.35],[.28,-.08],[0,.05],[-.28,-.08]]),hoeHead:shape([[-.47,.36],[.47,.36],[.38,-.46],[-.38,-.46]]),handleRing:new T.TorusGeometry(.35,.045,8,24)};
}
export function heldModel(add,item){
 const id=String(item?.id??item?.name??"").toLowerCase().replaceAll(" ","_"),type=heldType(item),[metal,edge,dark]=heldPalette(id),wood=/willow/.test(id)?0xa38b52:/oak/.test(id)?0x875b38:0x815b3a;
 const p=(k,c,x,y,z,w,h,d,ry=0,rz=0,finish="skin")=>add(k,c,x,y,z,w,h,d,ry,rz,finish);
 const shaft=(h=.52)=>{p("cylinder",wood,0,h*.23,0,.052,h,.052);p("cylinder",0x513b2d,0,-.03,0,.065,.16,.065,0,0,"leather");for(let i=0;i<4;i++)p("cylinder",0x8d7155,0,-.09+i*.038,0,.068,.009,.068);};
 if(type==="sword"||type==="dagger"){const h=type==="dagger"?.35:.72;shaft(.23);p("ball",metal,0,-.14,0,.085,.08,.075,0,0,"metal");p("box",dark,0,.12,0,.245,.045,.085,0,0,"metal");for(const s of [-1,1])p("ball",edge,s*.115,.12,0,.065,.06,.08,0,0,"metal");p("blade",metal,0,.15+h/2,0,.115,h,.055,0,0,"metal");p("box",edge,0,.19+h*.25,.024,.016,h*.43,.008,0,0,"metal");return type;}
 if(type==="hatchet"||type==="pickaxe"||type==="hoe"){shaft(.60);const k=type==="hatchet"?"axeHead":type==="pickaxe"?"pickHead":"hoeHead";p("cylinder",dark,0,.43,0,.083,.12,.08,0,0,"metal");p(k,metal,type==="hatchet"?.10:0,.47,0,type==="pickaxe"?.49:.27,type==="hoe"?.19:.22,.085,0,type==="hoe"?-.32:0,"metal");if(type==="hatchet")p("axeHead",edge,.194,.47,0,.10,.207,.035,0,0,"metal");return type;}
 if(type==="hammer"){shaft(.48);p("box",metal,0,.36,0,.27,.14,.14,0,0,"metal");p("cylinder",edge,.14,.36,0,.14,.045,.14,0,Math.PI/2,"metal");p("box",dark,-.13,.36,0,.08,.09,.12,0,.15,"metal");return type;}
 if(type==="watering_can"){p("ball",metal,.04,.10,0,.29,.25,.23,0,0,"metal");p("cylinder",dark,.04,.24,0,.14,.04,.14,0,0,"metal");p("cylinder",edge,.04,.26,0,.11,.012,.11,0,0,"metal");p("cylinder",metal,.24,.14,0,.065,.28,.065,0,-1.12,"metal");p("cylinder",edge,.37,.21,0,.12,.045,.12,0,-1.12,"metal");p("handleRing",dark,-.085,.13,0,.36,.41,.30,0,0,"metal");return type;}
 if(type==="bow"){for(let i=0;i<10;i++){const a=-1.15+i*.23;p("cylinder",wood,.27*(Math.cos(a)-1),.38*Math.sin(a),0,.034,.11,.034,0,-a);}p("cylinder",0xd3cbb6,-.155,0,0,.009,.70,.009);p("cylinder",0x554637,0,0,0,.065,.16,.065);return type;}
 if(type==="fishing_rod"){shaft(.32);for(let i=0;i<4;i++){p("cylinder",wood,.018*i,.28+i*.18,0,.045-i*.009,.20,.045-i*.009,0,-.12);p("handleRing",dark,.03+i*.018,.30+i*.18,.018,.08-i*.012,.08-i*.012,.08,0,0,"metal");}p("cylinder",metal,.065,.12,0,.12,.075,.12,0,Math.PI/2,"metal");p("cylinder",0xd8dfd8,.09,.68,.005,.006,.38,.006);return type;}
 if(type==="log"){p("cylinder",wood,0,.1,0,.16,.38,.16,0,Math.PI/2);for(const s of [-1,1]){p("cylinder",0xc69b65,s*.19,.1,0,.14,.01,.14,0,Math.PI/2);p("cylinder",0xa87949,s*.197,.1,0,.08,.006,.08,0,Math.PI/2);}return type;}
 if(type==="rock"){p("rock",0x939b96,0,.12,0,.24,.20,.22);if(/ore/.test(id))for(let i=0;i<3;i++)p("rock",metal,(i-1)*.055,.13+i*.025,.085,.065,.065,.045,0,0,"metal");return type;}
 if(type==="plank"){p("box",wood,0,.10,0,.15,.045,.37);return type;}
 if(type==="slime"){p("ball",0x6cba78,0,.09,0,.23,.16,.19,0,0,"gloss");return type;}
 if(type==="berries"){for(let i=0;i<6;i++)p("ball",0xa8346a,Math.cos(i)*.055,.09+Math.sin(i*2)*.03,Math.sin(i)*.055,.075,.075,.075);p("leaf",0x60874b,0,.15,0,.11,.035,.08);return type;}
 if(type==="bar"){p("box",metal,0,.10,0,.24,.09,.13,0,.12,"metal");return type;}
 if(type==="seed"){p("ball",0xb89b67,0,.13,0,.20,.25,.12);p("cylinder",wood,0,.25,0,.08,.05,.08);for(let i=0;i<3;i++)p("ball",0xd5b568,-.04+i*.04,.14,.064,.035,.05,.02);return type;}
 if(type==="shrimp"){for(let i=0;i<6;i++){const a=i*.48;p("ball",i%2?0xe79578:0xefb198,.09*Math.cos(a),.12+.095*Math.sin(a),0,.085-i*.005,.075-i*.004,.075-i*.004,0,a);}p("leaf",0xd86d58,-.10,.15,0,.10,.05,.08);return type;}
 if(type==="fish"){p("ball",0x82a4b0,0,.12,0,.27,.13,.09);p("cone",0x6c8d98,-.16,.12,0,.11,.12,.065,0,Math.PI/2);p("ball",0x222a31,.095,.14,.04,.025,.025,.015);return type;}
 if(type==="bucket"){p("shade",metal,0,.12,0,.23,.23,.23,0,0,"metal");p("cylinder",dark,0,.24,0,.20,.02,.20);p("handleRing",edge,0,.22,0,.32,.35,.30,0,0,"metal");return type;}
 p("ball",0xc6a879,0,.12,0,.18,.16,.13);return type;
}
