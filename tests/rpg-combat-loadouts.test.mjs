import test from "node:test";
import assert from "node:assert/strict";
import {CombatLoadouts,restoreCombatLoadouts,swapCombatGear} from "../rpg/script/combat-loadouts.js";
import {Equipment} from "../rpg/script/equipment.js";
import {Inventory} from "../rpg/script/inventory.js";
import {createSkills} from "../rpg/script/skills.js";

function fixture(slots){
 const items={blade:{name:"Blade",category:"Weapon",equipmentSlot:"sword"},
  staff:{name:"Staff",category:"Weapon",equipmentSlot:"sword",arcaneStaff:true},
  bow:{name:"Bow",category:"Weapon",equipmentSlot:"sword",weaponClass:"bow"},
  shield:{name:"Shield",category:"Armor",equipmentSlot:"offhand"},
  hat:{name:"Hat",category:"Armor",equipmentSlot:"head"},
  crown:{name:"Crown",category:"Armor",equipmentSlot:"head",arcaneMembersOnly:true},
  arrow:{name:"Arrow",category:"Ammo",equipmentSlot:"ammo",maxStack:99},
  snack:{name:"Snack",heal:3,category:"Food"},meal:{name:"Meal",heal:7,category:"Food",healOverTime:3}};
 const p={skills:createSkills(),stats:{health:2,maxHealth:10}};
 p.equipment=new Equipment(items,()=>p.skills,()=>p);
 p.equipment.slots.sword={id:"blade",quantity:1};p.equipment.slots.offhand={id:"shield",quantity:1};
 const i=Object.assign(Object.create(Inventory.prototype),{items,slots:slots.map(id=>typeof id==="string"?{id,quantity:1}:id),unlockedSlots:slots.length,render(){}});
 return {active:true,player:p,world:{items},scene:{},inventory:i,paused:()=>false,combat:{hostile:()=>true},tools:{},eat(){}};
}
test("loadout settings persist by style with legacy spell migration and no active cooldown state",()=>{
 const s=restoreCombatLoadouts({lastTool:"hoe",styles:{magic:{autoSpell:"air_dust",manualSpell:"fire_dust",autoEat:true,autoEatBelow:130,manualFood:"snack",gear:{sword:"staff",offhand:null,bad:"blade"}},ranged:{autoSpell:"fire_dust",autoFood:"meal"}}});
 assert.equal(s.lastTool,"hoe");assert.equal(s.styles.magic.autoSpell,"air_dust");assert.equal(s.styles.magic.manualSpell,"fire_dust");
 assert.equal(s.styles.magic.autoEatBelow,100);assert.equal(s.styles.ranged.autoSpell,null);
 assert.equal(s.styles.magic.gear.sword,"staff");assert.equal(s.styles.magic.gear.bad,undefined);
 assert.equal(restoreCombatLoadouts(undefined,"air").styles.magic.manualSpell,"air_dust");
 assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
});
test("cross-style presets swap atomically, handle bows as two-handed, and transfer only actual ammunition",()=>{
 const g=fixture(["bow",{id:"arrow",quantity:17},null]);
 const melee=new CombatLoadouts(g);assert.equal(melee.capture("melee").ok,true);
 assert.equal(swapCombatGear(g,"ranged",{sword:"bow",ammo:"arrow",offhand:"shield"}).ok,true);
 assert.equal(g.player.equipment.get("offhand"),null);
 assert.equal(g.player.equipment.get("ammo").quantity,17);
 const g2=fixture(["bow",null]);assert.equal(swapCombatGear(g2,"ranged",{sword:"bow",ammo:"arrow"}).ok,true);
 assert.equal(g2.player.equipment.get("ammo"),null);
 assert.equal(g.inventory.count("shield"),1);
 assert.equal(g.inventory.count("blade"),1);
 assert.equal(swapCombatGear(g,"melee",melee.settings("melee").gear).ok,true);
 assert.equal(g.player.equipment.get("sword").id,"blade");
 assert.equal(g.inventory.count("arrow"),17);
});
test("no bag space, missing equipment, and revoked membership never delete gear",()=>{
 for(const [slots,desired] of [[["bow","snack"],{sword:"bow"}],[["bow","crown",null],{sword:"bow",head:"crown"}],[["snack"],{sword:"bow"}]]){
  const g=fixture(slots),before=JSON.stringify({slots:g.inventory.slots,gear:g.player.equipment.slots});
  assert.equal(swapCombatGear(g,"ranged",desired).ok,false);
  assert.equal(JSON.stringify({slots:g.inventory.slots,gear:g.player.equipment.slots}),before);
 }
});
test("sheathing restores the last farming tool; autoeat only runs in active combat below the threshold",()=>{
 const g=fixture(["snack",null]);const actions=[];
 g.eat=i=>actions.push(i);g.tools.refresh=type=>actions.push(type);
 const l=new CombatLoadouts(g);l.rememberTool("watering_can");l.rememberTool("sword");l.stowWeapon();
 l.update("melee",{autoEat:true,autoEatBelow:30,autoFood:"snack"});
 g.player.stats.health=4;l.tickFood();g.player.stats.health=3;l.tickFood();g.eatCooldown=2;l.tickFood();g.eatCooldown=0;
 g.player.weaponSheathed=true;l.tickFood();g.player.weaponSheathed=false;g.combat.hostile=()=>false;l.tickFood();
 assert.deepEqual(actions,["watering_can",0]);
});

test("all three bars save independently and switching never changes the auto spell",()=>{
 const g=fixture(["staff","snack","meal",null]),l=new CombatLoadouts(g,{styles:{magic:{autoSpell:"air",manualSpell:"water"}}});
 g.player.equipment.slots.sword={id:"staff",quantity:1};
 assert.equal(l.settings().bars.length,3);
 assert.equal(l.settings().manualSpell,"water_dust");
 assert.ok(l.cycleBar(1));l.update("magic",{manualSpell:"earth",manualFood:"snack"});
 assert.ok(l.cycleBar(1));l.update("magic",{manualSpell:"fire",manualFood:"meal"});
 assert.ok(l.cycleBar(1));assert.equal(l.settings().manualSpell,"water_dust");
 assert.ok(l.cycleBar(-1));assert.equal(l.settings().manualSpell,"fire_dust");
 const saved=restoreCombatLoadouts(JSON.parse(JSON.stringify(l.data)));
 assert.equal(saved.styles.magic.activeBar,2);
 assert.equal(saved.styles.magic.autoSpell,"air_dust");
 assert.deepEqual(saved.styles.magic.bars.map(b=>b.manualSpell),["water_dust","earth_dust","fire_dust"]);
 assert.deepEqual(saved.styles.magic.bars.map(b=>b.manualFood),[null,"snack","meal"]);
 assert.equal(saved.styles.melee.activeBar,0);
});
