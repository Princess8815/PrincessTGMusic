// Dedicated outdoor mining sites, using the same world coordinates as trees.
export const MINE_SITES=[
 {name:"Westmarch Quarry",x:15,y:49,ores:["stone","tin","copper"]},
 {name:"Northwind Ironworks",x:49,y:29,ores:["iron","coal","zinc"]},
 {name:"Fernreach Silver Mine",x:20,y:35,ores:["silver","gold","nickel"]},
 {name:"Southwatch Deep Mine",x:49,y:70,ores:["platinum","titanium","mithril"]},
 {name:"Frostway Crystal Mine",x:70,y:70,ores:["adamantite","runite","axolotlite"]}
];
export function mineLayout(site,center,walkable){
 // Choose a compact excavation beside the lodestone, never on the travel route.
 for(const [dx,dy] of [[7,0],[-7,0],[0,7],[0,-7],[7,7],[-7,-7],[7,-7],[-7,7]]){
  const x=center.x+dx,y=center.y+dy;
  const cells=[];for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)cells.push({x:x+i,y:y+j,i,j});
  if(cells.every(p=>walkable(p.x,p.y)))return {site,x,y,cells};
 }
 return null;
}
export function mineCell(layout,x,y){
 const i=x-layout.x,j=y-layout.y;if(Math.abs(i)>3||Math.abs(j)>3)return null;
 if(Math.abs(i)===3&&Math.abs(j)===3)return {kind:"wall"};
 if((Math.abs(i)===3&&j!==0)||(Math.abs(j)===3&&i!==0))return {kind:"wall"};
 if(Math.abs(i)===2&&Math.abs(j)===2||Math.abs(i)===2&&j===0||i===0&&Math.abs(j)===2)
  return {kind:"ore",id:layout.site.ores[((i+3)*7+j+3)%layout.site.ores.length]};
 return {kind:i===0||j===0?"rail":"floor"};
}
