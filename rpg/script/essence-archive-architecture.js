import {TRIAL_LEVER_GATES} from "./essence-trial-puzzles.js";
const floorTile=(w,x,z)=>w.roomTerrain?.get(x+","+z)??w.tiles?.[z]?.[x];
const gates=()=>[...Object.values(TRIAL_LEVER_GATES),[5,13]];
export function archiveWallTile(w,x,z){
 return w.essenceTrialIndex===2&&x>0&&z>0&&x<w.width-1&&z<w.height-1&&floorTile(w,x,z)==="#"&&!gates().some(([a,b])=>a===x&&b===z);
}
const s=[0x867d7c,0x958783,0x786d73,0xaca098], walnut=0x544039, varnish=0x8c6345, brass=0xc38c50, bronze=0x785132;
const cloth=[0x934e52,0x596b76,0x806c4f,0x57685d,0x8a627c,0xa27862,0x6c547d,0x43737c,0xa09374];
export function drawArchiveArchitecture(add,w){
 if(w.essenceTrialIndex!==2)return;
 // Box placement takes distance along a wall and then offset from its face.
 const bay=(x,z,railAngle)=>{
  const cs=Math.cos(railAngle),sn=Math.sin(railAngle);
  return (c,u,y,v,ww,h,d,type="box",tilt=0)=>add(type,c,x+u*cs+v*sn,y,z-u*sn+v*cs,ww,h,d,railAngle,tilt);
 };
 const W=(x,z)=>archiveWallTile(w,x,z);
 for(let z=1;z<w.height-1;z++)for(let x=1;x<w.width-1;x++){
  if(!W(x,z))continue;
  const horiz=Number(W(x-1,z))+Number(W(x+1,z)),vert=Number(W(x,z-1))+Number(W(x,z+1));
  const junction=horiz&&vert,angle=vert>horiz?Math.PI/2:0,k=(x*13+z*19)%29;
  const p=bay(x+.5,z+.5,angle);
  // No new structure crosses the tile boundary: cavity inside stone/books on both faces.
  p(s[k%4],0,1.15,0,.99,2.3,junction?.99:.43);
  p(s[1],0,.11,0,1,.22,.98);
  p(s[3],0,.255,0,.99,.11,.93);
  if(junction||k%6===0){
   p(s[0],0,1.37,0,.89,2.17,.86);
   for(const y of [.39,1.02,1.67,2.29])p(s[(k+Math.round(y*4))%4],0,y,0,.94,.08,.91);
   p(s[3],0,2.46,0,.97,.16,.97);
   continue;
  }
  p(walnut,0,1.27,0,.977,2.02,.62);
  for(const u of [-.44,.44])p(varnish,u,1.27,0,.10,2.06,.981);
  for(const side of [-1,1]){
   for(const [row,y] of [.32,.80,1.28,1.76,2.25].entries()){
    p(varnish,0,y,side*.37,.97,.075,.22);
    p(row===4?brass:bronze,0,y,side*.482,.97,.021,.011);
    if(row===4)continue;
    let u=-.37;
    for(let j=0;j<6;j++){
     const seed=k+row*17+j*31+(side+1)*7;
     const width=.079+(seed%4)*.012,h=.215+(seed%7)*.021;
     const gap=seed%9===0?.071:.015;u+=width/2;
     if(u+width/2>.39)break;
     const zz=side*(.39+(seed%3)*.009);
     p(cloth[seed%cloth.length],u,y+h/2+.042,zz,width,h,.137);
     // Raised headbands and gilt spine rules make these read as books, not colored bricks.
     p(seed%2?0xc2a36c:0xb8aa91,u,y+.103,side*.478,width*.74,.018,.007);
     if(seed%3===0)p(0xcbb785,u,y+h+.001,side*.476,width*.61,.014,.009);
     u+=width/2+gap;
    }
   }
  }
  p(walnut,0,2.30,0,.97,.13,.976);
  p(bronze,0,2.378,0,.99,.029,.982);
  p(s[k%4],0,2.464,0,.99,.14,.89);
  // Some carved cornices terminate to expose the upper gallery/sky.
  if(k%4!==2)p(s[1],0,2.59,0,.973,.11,.93);
 }
 // Masonry, brass lintels, lamp cages and threshold tracks mark actual openings.
 for(const [x,z] of gates()){
  if(x<=0||z<=0||x>=w.width-1||z>=w.height-1||floorTile(w,x,z)==="#")continue;
  const angle=(W(x,z-1)||W(x,z+1))&&!(W(x-1,z)||W(x+1,z))?Math.PI/2:0;
  const p=bay(x+.5,z+.5,angle);
  const gateTint=[0xffb96d,0xf7cf86,0xffaf64,0xffd485][(x+z)%4];
  for(const u of [-.466,.466]){
   p(s[2],u,1.42,0,.064,2.33,.8);
   p(brass,u,1.49,0,.041,1.45,.82);
   for(const y of [.58,2.10])p(s[3],u,y,0,.083,.09,.85);
   for(const side of [-1,1]){
    p(bronze,u,2.084,side*.455,.082,.37,.075);
    p(gateTint,u,2.08,side*.482,.062,.104,.06,"glow-ball");
    p(bronze,u,2.223,side*.469,.093,.072,.087);
   }
  }
  p(s[0],0,2.495,0,.99,.29,.86);
  p(s[3],0,2.662,0,.99,.075,.88);
  p(0x614d55,0,2.332,0,.997,.079,.80);
  for(const side of [-1,1]){
   p(brass,0,2.486,side*.447,.65,.068,.024);
   p(0xbfa172,0,2.485,side*.472,.112,.112,.023,"box",Math.PI/4);
  }
  for(const u of [-.31,.31])p(bronze,u,.012,0,.035,.014,.96);
 }
 // Worn paired tracks run parallel to the movable stacks. Render only on
 // authored floor cells; no overlay follows a door's dynamic collision state.
 for(let z=1;z<w.height-1;z++)for(let x=1;x<w.width-1;x++){
  if(floorTile(w,x,z)!==".")continue;
  const nearX=W(x-1,z)||W(x+1,z),nearZ=W(x,z-1)||W(x,z+1);
  if(!nearX&&!nearZ||nearX&&nearZ)continue;
  const p=bay(x+.5,z+.5,nearX?Math.PI/2:0);
  for(const v of [-.285,.285]){
   p(0x665955,0,.011,v,.996,.014,.055);
   p((x*3+z)%4===0?0x897967:0x93765c,.01,.019,v,.968,.012,.022);
   if((x+z)%2)p(bronze,0,.022,v,.096,.012,.077);
  }
 }
}
