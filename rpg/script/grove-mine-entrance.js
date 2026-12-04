// Upright west-facing timber mine mouth set into the foot of the eastern
// mountain. The terrain is not cut, raised, or covered by a bent black sheet.
export const GROVE_MINE_MOUTH=Object.freeze({x:86,y:1,returnX:84,returnY:1,faceX:87.15,z:1.5,backX:90.6});
export const isGroveMineEntrance=p=>p?.target==="ore-mine-gilded-grove-mine-1";
export function groveMineRecess(w,x,z,ground){return ground;}
export function drawGroveMineEntrance(add,height){
 const {faceX:x,z,backX:back}=GROVE_MINE_MOUTH,wood=0x60442f,stone=0x797b70;
 const y=Math.max(height(x-.18,z),height(x-.18,z-.45),height(x-.18,z+.45))+.025;
 // Vertical opening and upright timber supports. The visible face looks
 // west, toward the usable approach tile, not upward along the hillside.
 add("box",0x17201d,x+.09,y+.70,z,.075,1.40,1.09);
 for(const s of [-1,1]){
  const v=z+s*.63;
  add("box",wood,x,y+.71,v,.23,1.42,.21);
  add("box",0x8b897d,x,y+.075,v,.29,.15,.29);
  // Rough stone buttresses merge the mouth into the natural slope.
  // Stop at solid earth instead of building an exposed rear wall.
  for(let a=x+.35;a<=back;a+=.36){
   const g=height(a,v+s*.13),top=y+1.68;
   if(g>=top-.10)continue;
   const h=top-g;
   add("rock",stone,a,g+h*.46,v+s*.15,.63,h*1.15,.54,s*.1);
  }
  const lampX=x-.42,lampZ=z+s*.91,lampY=height(lampX,lampZ);
  add("cylinder",wood,lampX,lampY+.32,lampZ,.065,.64,.065);
  add("glow-ball",0xffbd56,lampX,lampY+.69,lampZ,.12,.18,.12);
 }
 add("box",wood,x,y+1.50,z,.28,.25,1.52);
 add("box",wood,x-.06,y+.035,z,.28,.07,1.12);
 // Stone roof embedded into the hill. No stand-alone box behind the entrance.
 for(let a=x+.34;a<=back;a+=.39){
  const g=height(a,z),top=y+1.70;
  if(g>=top-.10)continue;
  const h=Math.min(.60,Math.max(.20,top-g));
  add("rock",0x85867b,a,top-h*.27,z,.70,h,1.65,.12);
 }
}
