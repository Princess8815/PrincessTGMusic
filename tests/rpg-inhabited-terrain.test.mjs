import test from "node:test";
import assert from "node:assert/strict";
import {inhabitedGroundGrade} from "../rpg/script/road-grading.js";
import {planEscapeLadders,ESCAPE_LADDERS} from "../rpg/script/escape-ladders.js";
import {createWaterField} from "../rpg/script/water-system-3d.js";
test("inhabited grade repairs reported dry valleys without altering the mine hillside or protected surfaces",()=>{
 const target=()=>22;
 for(const [x,z] of [[48,-3],[85,20],[68,45],[68,59]])assert.ok(inhabitedGroundGrade(x,z,4,target,"G")>12);
 for(const tile of ["W","B","^","H","F","|"])assert.equal(inhabitedGroundGrade(48,-3,4,target,tile),4);
 for(let x=74;x<=90;x++)for(let z=-3;z<=5;z++)assert.equal(inhabitedGroundGrade(x,z,4,target,"G"),4);
 assert.equal(inhabitedGroundGrade(59,52,4,target,"G"),4);
});
test("additional ladders are planned only for genuinely enclosed dry terrain with usable landings",()=>{
 const w={id:"outside",streamGroundTile:()=> "G",areaAt:()=>({memberOnly:false})};
 assert.equal(planEscapeLadders(w,()=>4,[[110,110]]).length,ESCAPE_LADDERS.length);
 const bowl=(x,z)=>Math.min(5,Math.max(0,Math.hypot(x-110,z-110)-2)*2);
 const planned=planEscapeLadders(w,bowl,[[110,110]]);
 assert.equal(planned.length,ESCAPE_LADDERS.length+1);
 const l=planned.at(-1);
 assert.ok(bowl(l.landingX,l.landingZ)-bowl(l.x,l.z)>1.6);
 assert.equal(planEscapeLadders({...w,waterModel:{sample:()=>({edge:1})}},bowl,[[110,110]]).length,ESCAPE_LADDERS.length);
});
test("rounded shoreline preserves wet tile centers and dry tile centers",()=>{
 const w=createWaterField({tile:(x,z)=>x===0&&z===0?"W":"G",centerHeight:()=>4});
 assert.ok(w.sample(.5,.5).edge>0);
 assert.ok(!w.sample(1.5,.5)||w.sample(1.5,.5).edge<0);
});
