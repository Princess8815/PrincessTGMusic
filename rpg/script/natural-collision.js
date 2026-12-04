// Foliage is decorative; only actual trunks and rocks have compact solid footprints.
export function naturalRadius(terrain,tileSize){
 if(terrain.treeType==="stick"||terrain.treeType==="stump")return 0;
 if(terrain.treeType)return tileSize*(/^(oak|dark_oak)$/.test(terrain.treeType)?.23:.16);
 if(terrain.rockType)return tileSize*.27;
 return null;
}
export function overlapsNatural(x,y,radius,cx,cy,obstacle){return Math.hypot(x-cx,y-cy)<radius+obstacle;}
export function naturalExit(x,y,fromX,fromY,cx,cy){return Number.isFinite(fromX)&&Number.isFinite(fromY)&&Math.hypot(x-cx,y-cy)>Math.hypot(fromX-cx,fromY-cy)+1e-7;}
