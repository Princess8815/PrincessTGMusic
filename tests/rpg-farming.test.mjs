import test from "node:test";
import assert from "node:assert/strict";
import {farmTargets,farmTile,rectangleForRadius,advanceFarm,cropReady,CROPS,captureFarmPlots,restoreFarm,seedBagPlots,emptyPlotReverts,farmPrompt,interactFarm,priorityWateringCan,clearFarmSeedUnlessBag} from "../rpg/script/farming.js";
import {advanceCropTiming,cropDurationMs,FULL_MOISTURE_MS,soilMoisture,wetCropPlot} from "../rpg/script/crop-timing.js";
test("hoe radius yields exactly n tiles and chooses closest factor pair",()=>{assert.deepEqual([1,2,3,4,6,9].map(rectangleForRadius),[{width:1,length:1},{width:1,length:2},{width:1,length:3},{width:2,length:2},{width:2,length:3},{width:3,length:3}]);});


const now=1700000000000;
const plot=(crop="turnip",growth=0,watered=-1)=>({crop,growth,watered,dead:false});
test("soil loses exactly one point every six elapsed seconds and growth pauses at zero",()=>{
 const def=CROPS.turnip,p=plot("turnip");
 // Use a deliberately longer crop so drying can interrupt it before harvest.
 const slow={...def,level:99,days:19};wetCropPlot(p,slow,now,0);
 for(const [delta,moist] of [[0,100],[5999,100],[6000,99],[599999,1],[600000,0],[2400000,0]])assert.equal(soilMoisture(p,now+delta,0),moist);
 advanceCropTiming(p,slow,now+2400000);assert.equal(p.growthMs,FULL_MOISTURE_MS);
 wetCropPlot(p,slow,now+2400000,0);advanceCropTiming(p,slow,now+2410000);
 assert.equal(p.growthMs,FULL_MOISTURE_MS+10000);assert.equal(soilMoisture(p,now+2410000,0),99);
});
test("higher farming levels always grow slower while starter crops stay under a minute",()=>{
 assert.ok(cropDurationMs(CROPS.turnip)<60000);
 for(let level=1;level<99;level++)assert.ok(cropDurationMs({level,days:60})<cropDurationMs({level:level+1,days:1}));
 assert.ok(cropDurationMs({level:99,days:19})>FULL_MOISTURE_MS);
});
test("legacy levels and old save watering survive without fast-clock jumps accelerating crop growth",()=>{
 const a=plot("turnip",1,0),b=plot("turnip"),world={farmPlots:{a,b}},game={clock:{minutes:360},world,farmMigrationDay:0};
 const duration=cropDurationMs(CROPS.turnip);
 advanceFarm(game,now,0);assert.equal(a.growth,1);assert.equal(a.growthMs,Math.round(duration/3));assert.equal(b.growthMs,0);
 game.clock.minutes+=1440*365;advanceFarm(game,now+1000,0);
 assert.equal(a.growthMs,Math.round(duration/3)+1000);assert.equal(a.dead,false);assert.equal(b.growthMs,0);
 advanceFarm(game,now+duration,0);assert.ok(cropReady(world,a));assert.equal(cropReady(world,b),false);
});
test("saves round-trip wet expiration and completed growth without resetting the timer",()=>{
 const original=plot("kale"),def=CROPS.kale;
 wetCropPlot(original,def,now,0);advanceCropTiming(original,def,now+30000);
 const world={id:"outside",regions:[],tiles:["GGG","GGG","GGG"],objects:[],items:{},farmLand:[],areaAt:()=>({x:49,y:51}),farmPlots:{"1,1":original}};
 const game={world,player:{},clock:{minutes:360}};const farmTiles=captureFarmPlots(world);
 restoreFarm(game,{farmTiles,gameMinutes:360,farmEstateVersion:1},now+45000);
 advanceFarm(game,now+45000,0);const p=world.farmPlots["1,1"];
 assert.equal(p.growthMs,45000);assert.equal(p.wetUntilMs,now+FULL_MOISTURE_MS);assert.equal(soilMoisture(p,now+45000,0),93);
});
test("a 3×3 sprinkler keeps covered soil moist while other dry soil stays dry",()=>{
 const a=plot("turnip"),b=plot("turnip"),world={farmPlots:{"2,2":a,"4,4":b}},game={clock:{minutes:360},world,featureState:{construction:{furniture:[{kind:"f48",scene:"outside",x:1,y:1}]}}};
 advanceFarm(game,now,0);advanceFarm(game,now+60000,0);
 assert.equal(cropReady(world,a),true);assert.equal(soilMoisture(a,now+60000,0),100);
 assert.equal(b.growthMs,0);assert.equal(soilMoisture(b,now+60000,0),0);
});
test("regular cabbage is a level-one spring crop",()=>{assert.equal(CROPS.cabbage.level,1);assert.deepEqual(CROPS.cabbage.seasons,["Spring"]);assert.equal(CROPS.red_cabbage.level>1,true);});


test("a seed bag targets only empty plots inside the facing tool radius",()=>{
 const a={},b={},c={},far={},occupied={crop:"turnip"};
 const world={id:"outside",tileSize:10,areaAt:()=>({x:49,y:51}),visualTile:()=>"G",objects:[],farmPlots:{"9,9":far,"4,6":a,"5,6":b,"4,7":occupied,"5,7":c}};
 const player={x:55,y:55,facing:"down",tool:{toolType:"seed_bag",radius:4}};
 assert.deepEqual(seedBagPlots(world,player),[a,b,c]);
 player.tool.radius=1;assert.deepEqual(seedBagPlots(world,player),[b]);
});

test("pick once, plant across successive areas, and switching clears the choice",()=>{
 const make=()=>({children:[],append(...a){this.children.push(...a);},replaceChildren(){this.children=[];},setAttribute(){}});
 const original=globalThis.document;globalThis.document={createElement:make};
 try{
  const plot=()=>({crop:null,growth:0,dead:false,watered:-1});
  const world={id:"outside",tileSize:10,areaAt:()=>({x:49,y:51}),visualTile:()=>"G",objects:[],farmPlots:Object.fromEntries(["4,6","5,6","4,7","5,7","4,8","5,8","4,9","5,9"].map(k=>[k,plot()]))};
  world.farmPlots["5,6"].watered=0;
  const player={x:55,y:55,facing:"down",skills:{farming:{level:1}},tool:{toolType:"seed_bag",radius:4}};
  let qty=8,opens=0;
  const g={world,scene:world,player,clock:{minutes:360},inventory:{count:id=>id==="cabbage_seed"?qty:0,exchange:([{id,quantity}])=>{assert.equal(id,"cabbage_seed");qty-=quantity;return true;}},servicesHUD:{content:make(),open(){opens++;return true;},close(){}},notify(){},audio:{playEffect(){}}};
  assert(interactFarm(g));assert.equal(opens,1);g.servicesHUD.content.children.find(b=>b.textContent.startsWith("Cabbage")).onclick();
  assert.equal(qty,8);assert.equal(player.seedChoice,"cabbage_seed");
  assert(interactFarm(g));assert.equal(qty,4);player.y=75;assert(interactFarm(g));assert.equal(qty,0);assert.equal(opens,1);
  assert(Object.values(world.farmPlots).every(p=>p.crop==="cabbage"));assert.equal(world.farmPlots["5,6"].watered,0);
  clearFarmSeedUnlessBag(player,{toolType:"hoe"});assert.equal(player.seedChoice,undefined);
 }finally{globalThis.document=original;}
});

test("daily decay removes only unplanted plots, and does not reroll within the day",()=>{
 const plots=Object.fromEntries(Array.from({length:1000},(_,n)=>[n+",8",{crop:null,dead:false,watered:-1}]));
 const doomed=Object.keys(plots).find(k=>emptyPlotReverts(k,1));
 plots[doomed]={crop:"turnip",dead:false,watered:0,growth:0};
 const g={clock:{minutes:1800},farmLastDay:0,world:{farmPlots:plots}};
 advanceFarm(g);const remaining=Object.keys(plots).length;
 assert(remaining>850&&remaining<950);assert.equal(plots[doomed].crop,"turnip");
 advanceFarm(g);assert.equal(Object.keys(plots).length,remaining);
});

test("a watering can waters both dry crops and empty tilled soil in its area",()=>{
 const farmPlots={"5,6":{crop:"cabbage",growth:5,watered:-1},"4,6":{crop:"cabbage",growth:0,watered:-1},"5,7":{crop:null,watered:-1},"4,7":{crop:"cabbage",growth:0,watered:0},"5,8":{crop:"cabbage",growth:0,watered:-1}};
 const world={id:"outside",tileSize:10,areaAt:()=>({x:49,y:51}),visualTile:()=>"G",objects:[],regions:[],farmPlots};
 const g={world,scene:world,clock:{minutes:360},player:{x:55,y:55,facing:"down",tool:{toolType:"watering_can",radius:4,capacity:5}},tools:{currentId:"can"},waterSupply:{can:5},audio:{playEffect(){}},notify(){}};
 assert(priorityWateringCan(g));assert.match(farmPrompt(g),/Water dry plots/);assert(interactFarm(g));
 assert.equal(g.waterSupply.can,2);assert.equal(farmPlots["5,6"].growth,5);assert.equal(farmPlots["4,6"].watered,0);
 assert.equal(farmPlots["5,7"].watered,0);assert.equal(farmPlots["5,8"].watered,-1);
 assert(!priorityWateringCan(g));assert.match(farmPrompt(g),/Harvest Cabbage/);
});
test("a dry empty plot alone uses water once; untilled tiles never use water",()=>{
 const farmPlots={"5,6":{crop:null,watered:-1}};
 const world={id:"outside",tileSize:10,areaAt:()=>({x:49,y:51}),visualTile:()=>"G",objects:[],regions:[],farmPlots};
 const g={world,scene:world,clock:{minutes:360},player:{x:55,y:55,facing:"down",tool:{toolType:"watering_can",radius:2,capacity:5}},tools:{currentId:"can"},waterSupply:{can:5},audio:{playEffect(){}},notify(){}};
 assert(interactFarm(g));assert.equal(farmPlots["5,6"].watered,0);assert.equal(g.waterSupply.can,4);
 assert(!interactFarm(g));assert.equal(g.waterSupply.can,4);assert.equal(farmPlots["5,7"],undefined);
});

test("maximum farm-tool targeting scans distant object occupancy once per refresh",()=>{
 let reads=0;
 const objects=Array.from({length:1200},(_,i)=>({get x(){reads++;return 1000+i;},y:1000}));
 const world={id:"outside",tileSize:10,areaAt:()=>({x:49,y:51}),visualTile:()=>"G",objects};
 const player={x:55,y:55,facing:"down",tool:{toolType:"hoe",radius:30}};
 assert.equal(farmTargets(world,player).length,30);
 assert.equal(reads,1200,"scan each object once instead of once per eligible tile");
});

test("batch farming retains facing order and live blockers, plots and construction",()=>{
 const movingNpc={x:4.8,y:6.4},gone={x:5.3,y:6.2,collected:true};
 const world={id:"outside",tileSize:10,areaAt:(x,y)=>x===2?{x:47,y:51}:{x:49,y:51},
  visualTile:(x,y)=>x===3&&y===10?"W":"G",objects:[movingNpc,gone],estateObjects:[{x:5,y:7,w:1,h:1}],
  farmPlots:{"4,6":{},"5,6":{},"4,7":{crop:"turnip"},"5,7":{},"5,8":{dead:true},"5,9":{}}};
 const player={x:55,y:55,facing:"down",tool:{toolType:"hoe",radius:30}};
 const reference=()=>{
  const [dx,dy]=({up:[0,-1],down:[0,1],right:[1,0],left:[-1,0]})[player.facing],{width,length}=rectangleForRadius(player.tool.radius);
  const next=[];
  for(let d=1;d<=length;d++)for(let i=0;i<width;i++){
   const side=i-Math.floor((width-1)/2),x=5+dx*d-dy*side,y=5+dy*d+dx*side,plot=world.farmPlots[x+","+y];
   if(farmTile(world,x,y)&&(player.tool.toolType!=="seed_bag"||plot&&!plot.crop&&!plot.dead))next.push({x,y});
  }
  return next;
 };
 for(const facing of ["down","up","left","right"])for(const toolType of ["hoe","watering_can","seed_bag"]){
  player.facing=facing;player.tool.toolType=toolType;
  assert.deepEqual(farmTargets(world,player),reference(),facing+" "+toolType);
 }
 player.facing="down";player.tool.toolType="seed_bag";
 assert.deepEqual(farmTargets(world,player),[{x:5,y:6},{x:5,y:9}]);
 movingNpc.x=5.2;movingNpc.y=6.9;
 assert.deepEqual(farmTargets(world,player),[{x:4,y:6},{x:5,y:9}],"moving objects take effect immediately");
 movingNpc.collected=true;
 assert.deepEqual(farmTargets(world,player),[{x:5,y:6},{x:4,y:6},{x:5,y:9}],"collected objects no longer block targets");
});
