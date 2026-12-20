import test from "node:test";
import assert from "node:assert/strict";
import {applyVerifiedHeroCommand as run,verifiedHeroView as view} from "../civilisation-verified-heroes.mjs";
import {restoreCivilisation} from "../../../script/axolotl-civilisation-core.mjs";
import {awardHeroXp,HERO_IDS,HEROES,heroStats,INN_REFRESH_MS} from "../../../script/axolotl-civilisation-heroes.mjs";
import {HERO_LOYALTY_REWARD_COOLDOWN_MS} from "../../../script/axolotl-civilisation-hero-loyalty.mjs";

function context({slots=3,inn=1,gold=5000}={}){
  const at=INN_REFRESH_MS*6;
  return {at,accountId:"test-user",cityId:1,loyalty:{},state:restoreCivilisation({economyVersion:17,
    buildings:{tavern:inn},city:{base:{townHall:1,tavern:inn},levels:{feastingHall:slots}},
    resources:{gold}},at,{classicResources:true})};
}
const first=ctx=>view(ctx).candidates[0].id;
function hire(ctx){
  const id=first(ctx);assert.ok(run(ctx,"hire-hero",{id}));return id;
}
test("only trusted rotating offers can be purchased, with stable preview, normal gold, and starting loyalty",()=>{
  const ctx=context();
  const offers=view(ctx).candidates, [candidate]=offers;
  assert.notDeepEqual(view({...ctx,at:ctx.at+INN_REFRESH_MS}).candidates,offers);
  assert.deepEqual(view({...ctx,at:ctx.at+INN_REFRESH_MS-1}).candidates,offers);
  assert.notDeepEqual(view({...ctx,cityId:2}).candidates,offers);
  const outside=HERO_IDS.find(id=>!offers.some(o=>o.id===id));
  const before=structuredClone(ctx);
  assert.equal(run(ctx,"hire-hero",{id:outside}),false);
  assert.equal(run(ctx,"hire-hero",{id:candidate.id,xp:1e6}),false);
  assert.deepEqual(ctx,before);
  assert.equal(hire(ctx),candidate.id);
  assert.equal(ctx.state.resources.gold,5000-HEROES[candidate.id].gold);
  assert.equal(ctx.loyalty[candidate.id].loyalty,70);
  const stats=heroStats(ctx.state,candidate.id);
  for(const key of ["level","politics","attack","intelligence"])assert.equal(stats[key],candidate[key]);
  assert.equal(run(ctx,"hire-hero",{id:candidate.id}),false);
  assert.equal(view(context({inn:0})).candidates.length,0);
  for(const opts of [{slots:0},{gold:0}]){
    const blocked=context(opts);
    assert.equal(run(blocked,"hire-hero",{id:first(blocked)}),false);
    assert.deepEqual(blocked.loyalty,{});
  }
  const full=context({slots:1});
  hire(full);
  assert.equal(run(full,"hire-hero",{id:first(full)}),false);
});
test("only valid role changes and actually earned points are accepted",()=>{
  const ctx=context(), a=hire(ctx), b=hire(ctx);
  assert.equal(run(ctx,"assign-hero",{id:a,role:"military"}),false);
  assert.ok(run(ctx,"assign-hero",{id:a,role:"mayor"}));
  assert.ok(run(ctx,"assign-hero",{id:b,role:"mayor"}));
  assert.equal(ctx.state.heroes[a].role,"idle");
  assert.equal(ctx.state.heroes[b].role,"mayor");
  assert.equal(run(ctx,"assign-hero",{id:b,role:"mayor"}),false);
  assert.equal(run(ctx,"invest-hero-point",{id:a,attribute:"attack"}),false);
  const original=heroStats(ctx.state,a);
  awardHeroXp(ctx.state,a,original.nextXp-original.xp);
  assert.equal(run(ctx,"invest-hero-point",{id:a,attribute:"constructor"}),false);
  assert.ok(run(ctx,"invest-hero-point",{id:a,attribute:"attack"}));
  assert.equal(heroStats(ctx.state,a).attack,original.attack+1);
  assert.equal(run(ctx,"invest-hero-point",{id:a,attribute:"attack"}),false);
});
test("loyalty reward charges the hero's level in hundreds of gold, caps at 100, and uses worker game time",()=>{
  const ctx=context(), id=hire(ctx);
  const price=heroStats(ctx.state,id).level*100;
  const gold=ctx.state.resources.gold;
  assert.equal(view(ctx).heroes[0].reward.goldCost,price);
  assert.ok(run(ctx,"reward-hero",{id}));
  assert.equal(ctx.state.resources.gold,gold-price);
  assert.equal(ctx.loyalty[id].loyalty,75);
  assert.equal(run(ctx,"reward-hero",{id,at:ctx.at+HERO_LOYALTY_REWARD_COOLDOWN_MS}),false);
  ctx.at+=HERO_LOYALTY_REWARD_COOLDOWN_MS-1;
  assert.equal(run(ctx,"reward-hero",{id}),false);
  ctx.at++;
  ctx.loyalty[id].loyalty=98;
  assert.ok(run(ctx,"reward-hero",{id}));
  assert.equal(ctx.loyalty[id].loyalty,100);
  assert.equal(ctx.state.resources.gold,gold-price*2);
  ctx.at+=HERO_LOYALTY_REWARD_COOLDOWN_MS;
  assert.equal(run(ctx,"reward-hero",{id}),false);
  ctx.loyalty[id].loyalty=95;
  ctx.state.resources.gold=price-.01;
  assert.equal(run(ctx,"reward-hero",{id}),false);
});
test("held heroes are excluded; a returning hero remains away only in its origin city",()=>{
  const ctx=context(), id=first(ctx);
  ctx.campaign={mayorCaptives:[{id:"player:1:"+id+"@0",kind:"attack",at:0,
    attacker:{kind:"rival",id:"rival-one",name:"Rival"},
    defender:{kind:"player",id:"1",name:"City One"},
    mayor:{id,xp:0,name:"The Mayor"},status:"rescued",returnPending:true,resolvedAt:1}]};
  assert.equal(view(ctx).candidates.some(row=>row.id===id),false);
  assert.equal(run(ctx,"hire-hero",{id}),false);
  delete ctx.campaign;
  assert.equal(hire(ctx),id);
  ctx.rivalMarch={origin:1,hero:id,returnsAt:ctx.at+5000};
  ctx.state.expeditions.march={hero:id};
  assert.equal(run(ctx,"assign-hero",{id,role:"mayor"}),false);
  assert.equal(run(ctx,"reward-hero",{id}),false);
  delete ctx.state.expeditions.march;
  assert.equal(view(ctx).heroes[0].away,true);
  assert.equal(view({...ctx,cityId:2}).heroes[0].away,false);
  ctx.loyalty[id].captured=true;
  assert.equal(view(ctx).heroes.length,0);
});

