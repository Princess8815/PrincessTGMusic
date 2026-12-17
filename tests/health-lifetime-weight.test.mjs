import test from "node:test";
import assert from "node:assert/strict";
import {recordedWeights,weightPeriods,weightSummary,readWeightPages,timeOnWeightChart} from "../script/health-lifetime-weight.js";

test("lifetime weights preserve old dates and exclude missing, invalid or future data",()=>{
 const result=recordedWeights([{date:"2018-03-04",weightLb:182},{date:"2022-12-01",weightLb:160},
  {date:"2026-02-30",weightLb:161},{date:"2026-08-10",weightLb:155},{date:"2026-05-03",weightLb:0},
  {date:"2025-10-01",weightLb:159},{date:"2025-10-01",weightLb:null}],"2026-07-01");
 assert.deepEqual(result.map(x=>x.date),["2018-03-04","2022-12-01"]);
 assert.equal(weightSummary(result).change,-22);
 assert.equal(weightSummary([]),null);
});
test("monthly and annual grids average actual weigh-ins, not periods with no logs",()=>{
 const points=recordedWeights([{date:"2020-01-03",weightLb:160},{date:"2020-01-11",weightLb:164},
  {date:"2020-09-20",weightLb:158},{date:"2021-03-06",weightLb:170}],"2026-01-01");
 assert.deepEqual(weightPeriods(points).map(p=>[p.key,p.count,p.weightLb]),[["2020-01",2,162],["2020-09",1,158],["2021-03",1,170]]);
 assert.deepEqual(weightPeriods(points,"year").map(p=>[p.key,p.count,p.weightLb]),[["2020",3,482/3],["2021",1,170]]);
 assert.equal(timeOnWeightChart("2020-03-09")-timeOnWeightChart("2020-03-08"),1);
});
test("paged history keeps equal-weight dates and does not fetch a page after sign-out",async()=>{
 const mk=(id,weightLb)=>({id,data:()=>({weightLb,foods:["not copied"]})});
 const first=[mk("2018-01-01",150),mk("2020-06-01",150)],last=[mk("2026-01-01",151)];
 const seen=[];
 const result=await readWeightPages(async(cursor,n)=>{seen.push(cursor);return cursor?last:first;},{pageSize:2});
 assert.deepEqual(seen,[undefined,first[1]]);
 assert.deepEqual([...result.keys()],["2018-01-01","2020-06-01","2026-01-01"]);
 assert.deepEqual(result.get("2018-01-01"),{date:"2018-01-01",weightLb:150});
 let active=true,calls=0;
 assert.equal(await readWeightPages(async()=>{calls++;active=false;return first;},{pageSize:2,isCurrent:()=>active}),null);
 assert.equal(calls,1);
});
