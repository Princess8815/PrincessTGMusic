import test from "node:test";
import assert from "node:assert/strict";
import {CombatLoadouts,restoreCombatLoadouts,swapCombatGear} from "../rpg/script/combat-loadouts.js";
import {Equipment,equipFromInventory} from "../rpg/script/equipment.js";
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

test("inventory shortcut assignment and swaps leave all inventory and equipment unchanged",()=>{
 const g=fixture(["snack","meal","hat","bow",null]),l=new CombatLoadouts(g);
 const snapshot=()=>JSON.stringify([g.inventory.slots,g.player.equipment.slots]);
 const original=snapshot();
 assert.equal(l.assignItem(0,"manualFood",0).ok,true);
 assert.equal(l.assignItem(1,"manualFood",2).ok,true);
 assert.equal(l.assignItem(2,"equip2",0).ok,true);
 assert.equal(l.assignItem(3,"equip1",1).ok,true);
 assert.equal(l.assignItem(0,"equip2").ok,false);
 assert.equal(l.moveItemShortcut({bar:0,key:"manualFood"},{bar:1,key:"equip1"}),false);
 assert.equal(l.moveItemShortcut({bar:0,key:"manualFood"},{bar:2,key:"manualFood"}),true);
 assert.equal(l.moveItemShortcut({bar:1,key:"equip1"},{bar:0,key:"equip2"}),true);
 assert.equal(snapshot(),original);
 const saved=restoreCombatLoadouts(JSON.parse(JSON.stringify(l.data))).styles.melee.bars;
 assert.deepEqual(saved.map(row=>[row.manualFood,row.equip1,row.equip2]),[["meal",null,"bow"],[null,"hat",null],["snack",null,null]]);
});
test("gear buttons use the normal atomic equip route, and absent food and gear stay assigned",()=>{
 const g=fixture(["snack","hat",null]),l=new CombatLoadouts(g);
 const used=[];g.flashHotbar=m=>used.push(m);g.eat=index=>used.push(index);
 g.equipIndex=index=>equipFromInventory(g.player.equipment,g.inventory,index,g.player.skills).ok;
 assert.equal(l.assignItem(0,"manualFood").ok,true);
 assert.equal(l.assignItem(1,"equip2").ok,true);
 assert.deepEqual(l.equipmentShortcutState("hat"),{index:1,equipped:false});
 assert.equal(l.useEquipmentShortcut(1),true);assert.equal(g.player.equipment.get("head").id,"hat");
 assert.deepEqual(l.equipmentShortcutState("hat"),{index:-1,equipped:true});
 assert.equal(l.useEquipmentShortcut(1),true);
 assert.equal(l.eatManual(),true);assert.deepEqual(used,[0]);
 g.inventory.slots[0]=null;g.player.equipment.set("head",null);
 assert.equal(l.foodIndex("snack"),-1);assert.deepEqual(l.equipmentShortcutState("hat"),{index:-1,equipped:false});
 assert.equal(l.eatManual(),true);assert.equal(l.useEquipmentShortcut(1),true);
 assert.equal(l.settings().manualFood,"snack");assert.equal(l.settings().equip2,"hat");
 assert.equal(l.setItemShortcut(0,"equip2",null),true);assert.equal(l.useEquipmentShortcut(1),false);
});

test("combat slots use selection plus normal Use, without changing the inventory selection",()=>{
 const g=fixture(["staff","snack","hat",null]),l=new CombatLoadouts(g,{styles:{magic:{manualSpell:"air"}}}),used=[];
 g.player.equipment.set("sword",{id:"staff",quantity:1});
 g.combat.manualCast=()=>used.push("spell");g.eat=i=>used.push(i);g.flashHotbar=m=>used.push(m);
 g.equipIndex=i=>{used.push(i);return true;};g.inventory.selected=7;
 assert.equal(l.assignItem(1,"manualFood").ok,true);
 assert.equal(l.assignItem(2,"equip2").ok,true);
 assert.equal(l.selectedHotbarIndex(),0);
 assert.ok(l.useSelectedHotbar());assert.deepEqual(used,["spell"]);
 assert.ok(l.stepHotbar(1));assert.equal(l.selectedHotbarIndex(),1);
 assert.deepEqual(used,["spell"]);
 assert.ok(l.useSelectedHotbar());assert.deepEqual(used,["spell",1]);
 assert.ok(l.selectHotbar(3));assert.ok(l.useSelectedHotbar());assert.deepEqual(used,["spell",1,2]);
 assert.ok(l.selectHotbar(9));assert.ok(l.useSelectedHotbar());assert.equal(used.at(-1),"Empty combat slot.");
 assert.ok(l.stepHotbar(1));assert.equal(l.selectedHotbarIndex(),0);
 assert.ok(l.selectHotbar(3));assert.ok(l.cycleBar(1));assert.equal(l.selectedHotbarIndex(),0);
 assert.ok(l.cycleBar(-1));assert.equal(l.selectedHotbarIndex(),3);
 assert.equal(g.inventory.selected,7);
 g.player.weaponSheathed=true;assert.equal(l.selectHotbar(2),false);assert.equal(l.useSelectedHotbar(),false);
});

test("ten-position bars hold multiple spells and arbitrary item shortcuts without changing the bag",()=>{
 const g=fixture(["staff","snack","hat",null]),l=new CombatLoadouts(g,{styles:{magic:{manualSpell:"air",manualFood:"snack",equip2:"hat"}}});
 g.player.equipment.set("sword",{id:"staff",quantity:1});
 const bag=JSON.stringify(g.inventory.slots),used=[];
 g.combat.manualCast=spell=>used.push(spell);g.eat=index=>used.push(index);
 assert.equal(l.settings().slots.length,10);
 assert.deepEqual(l.settings().slots[0],{key:"manualSpell",id:"air_dust"});
 assert.equal(l.assignCombatSpell("water",0,9).ok,true);
 assert.equal(l.assignCombatItem(2,2,8),true);
 assert.equal(l.moveCombatSlot({bar:0,slot:9},{bar:0,slot:1}),true);
 assert.equal(l.useSelectedHotbar(),true);assert.equal(l.selectHotbar(1),true);assert.equal(l.useSelectedHotbar(),true);
 assert.deepEqual(used,["air_dust","water_dust"]);
 assert.equal(l.moveCombatSlot({bar:0,slot:9},{bar:2,slot:8}),true);
 assert.deepEqual(l.settings().bars[2].slots[8],{key:"manualFood",id:"snack"});
 assert.deepEqual(l.settings().bars[0].slots[9],{key:"equip1",id:"hat"});
 const saved=restoreCombatLoadouts(JSON.parse(JSON.stringify(l.data)));
 assert.equal(saved.styles.magic.bars[0].slots[1].id,"water_dust");
 assert.equal(saved.styles.magic.bars[2].slots[8].id,"snack");
 assert.equal(JSON.stringify(g.inventory.slots),bag);
});


test("slot shadow clears clockwise from full darkness to ready",async()=>{
 const {cooldownSweep}=await import("../rpg/script/combat-loadouts.js");
 assert.equal(cooldownSweep({cooldownMs:250,cooldownTotal:250}),0);
 assert.equal(cooldownSweep({cooldownMs:125,cooldownTotal:250}),180);
 assert.equal(cooldownSweep({cooldownMs:0,cooldownTotal:250}),null);
});
