// A split boulder: dark stone rims occlude the colored interior so the
// elemental color shows through seams, not as a painted coat on the rock.
function mix(a,b,q){
 return [16,8,0].reduce((out,s)=>out|(Math.round(((a>>s)&255)*(1-q)+((b>>s)&255)*q)<<s),0);
}
export function drawAltarStone(add,{x,y,z,color,yaw=0,scale=1}){
 const stone=0x424b4c,side=0x5c6665,foot=0x777e75,seam=mix(0x293a43,color,.58),glint=mix(color,0xfff5dc,.32);
 const put=(type,c,u,v,d,w,h,l,ry=0,rz=0)=>add(type,c,x+scale*(Math.cos(yaw)*u+Math.sin(yaw)*d),y+v*scale,z+scale*(Math.cos(yaw)*d-Math.sin(yaw)*u),w*scale,h*scale,l*scale,yaw+ry,rz);
 put("rock",foot,0,.24,0,2.18,.46,1.62,.12);
 // Light sits behind the uneven rock faces. The width narrows where the two halves almost touch.
 put("rock",seam,0,.98,.02,.84,1.71,1.02,.24);
 put("glow-rock",color,.01,1.05,.30,.40,1.52,.55,.03,-.19);
 put("rock",stone,-.45,1.03,-.005,1.17,1.98,1.35,.08,-.13);
 put("rock",side,.49,.90,-.04,1.15,1.66,1.33,.37,.18);
 put("rock",side,-.53,1.48,-.12,.99,1.07,1.05,-.46,-.31);
 put("rock",0x485554,.47,1.41,-.18,.79,1.04,.95,.49,.22);
 put("rock",stone,.42,.36,.40,.88,.61,.73,.28,.1);
 put("rock",side,-.44,.38,.48,.85,.66,.65,-.38);
 // Broken edge lit by the fissure. Short staggered facets avoid ruler-straight LED lines.
 put("glow-rock",color,-.065,.83,.645,.09,.43,.095,.10,.39);
 put("glow-rock",glint,.015,1.10,.67,.042,.23,.067,-.04,-.29);
 put("glow-rock",color,-.065,1.31,.59,.092,.36,.082,.03,.33);
 put("rock",seam,.04,1.53,.53,.100,.33,.085);
 put("rock",stone,-.99,.20,.14,.62,.38,.61,.14,.10);
 put("rock",side,.94,.15,-.22,.75,.30,.64,-.56);
}
