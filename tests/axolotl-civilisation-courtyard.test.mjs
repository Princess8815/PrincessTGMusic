import test from "node:test";
import assert from "node:assert/strict";
import {COURTYARD_LINES as line,TOWN_HALL_SITE as hall,TOWN_SITES as sites,HALL_PLAZA,LOT_WIDTH,TOWN_WALL_RESERVES,EMPTY_TOWN_TRACE,TOWN_SITE_CELLS,TOWN_WIDTH,TOWN_HEIGHT,directionalTownSite} from "../script/axolotl-civilisation-city-isometric.mjs";

test("Town Hall and all 32 plots snap to the same courtyard lines without overlap",()=>{
  assert.equal(sites.length,32);
  assert.equal(TOWN_SITE_CELLS.length,32);
  const toRef=(p)=>[p.px*EMPTY_TOWN_TRACE.viewport.width/TOWN_WIDTH+EMPTY_TOWN_TRACE.viewport.left,p.py*EMPTY_TOWN_TRACE.viewport.height/TOWN_HEIGHT+EMPTY_TOWN_TRACE.viewport.top].map(Math.round);
  assert.deepEqual(toRef(hall),[154,53]);
  assert.equal(hall.px,TOWN_WIDTH/2);
  assert.ok(hall.py<Math.min(...sites.map(s=>s.py)));
  assert.deepEqual(toRef(sites.find(p=>p.col===0&&p.row===3)),[83,91]);
  assert.deepEqual(HALL_PLAZA,{width:LOT_WIDTH,depth:LOT_WIDTH});
  assert.ok(line[3]-line[2]>1.5);
  assert.equal(new Set(sites.map(s=>s.x+","+s.y)).size,32);
  assert.equal(hall.x,hall.y);
  assert.ok(sites.some(({col,row})=>col===1&&row===0));
  assert.ok(sites.some(({col,row})=>col===3&&row===0));
  for(const p of sites){
    assert.ok(line.includes(p.x)&&line.includes(p.y));
    assert.ok(Math.abs(p.x-hall.x)>(HALL_PLAZA.width+.74)/2 || Math.abs(p.y-hall.y)>(HALL_PLAZA.depth+.74)/2);
  }
  assert.deepEqual([sites[6].x,sites[6].y],[line[0],line[5]]);
  assert.deepEqual([sites[13].x,sites[13].y],[line[3],line[1]]);
  const quadrants=[0,0,0,0];
  for(const {row,col} of sites)quadrants[Number(row>=3)*2+Number(col>=3)]++;
  assert.deepEqual(quadrants,[7,7,9,9]);
  assert.equal(TOWN_WALL_RESERVES.length,4);
  assert.ok(TOWN_WALL_RESERVES.every(([c,r])=>!sites.some(s=>s.col===c&&s.row===r)));
  assert.equal(sites.filter(p=>p.x===line[5]&&p.y===line[5]).length,1);
  assert.ok(directionalTownSite(6,"ArrowRight")>=0);
});
