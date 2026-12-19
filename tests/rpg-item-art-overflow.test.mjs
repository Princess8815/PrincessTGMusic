
import test from "node:test";
import assert from "node:assert/strict";
import {ensureItemArt,itemArtUrl} from "../rpg/script/item-art.js";
import {Inventory} from "../rpg/script/inventory.js";
import {deliverInventoryReward,rewardOverflowHint} from "../rpg/script/willowfin-onboarding.js";
import {chestEntries,withdrawReward} from "../rpg/script/reward-chest.js";
import {LifeSkills} from "../rpg/script/life-skills.js";

function fill(items,last=null){
 return Object.assign(Object.create(Inventory.prototype),{items,unlockedSlots:10,coins:0,slots:[...Array.from({length:9},()=>({id:"rock",quantity:1})),last],render(){}});
}
test("all eleven Vey rewards have distinct illustrated silhouettes or rune glyphs",()=>{
 const items={air_wand:{arcaneStaff:true},...Object.fromEntries(Object.entries({head:"hood",chest:"robe",legs:"leggings",gloves:"gloves",boots:"boots"}).map(([slot,name])=>["novice_wizard_"+name,{equipmentSlot:slot}])),...Object.fromEntries(["air","fire","earth","water","mind"].map(id=>["rune_"+id,{arcaneRune:id}]))};
 const fallback=ensureItemArt({unknown:{}}).unknown.iconAsset;
 ensureItemArt(items);const images=Object.values(items).map(i=>decodeURIComponent(itemArtUrl(i,import.meta.url)));
 assert.equal(images.length,11);assert.equal(new Set(images).size,11);
 assert.ok(images.every(svg=>svg.startsWith("data:image/svg+xml,<svg")&&!svg.includes("M10 24 32 12 54 24 54 47 32 58")&&svg!==decodeURIComponent(fallback)));
 const authored={custom:{iconAsset:"art.svg"}};ensureItemArt(authored);assert.equal(authored.custom.iconAsset,"art.svg");
});
test("reward split fills a partial stack, respects a full bank, and saves the rest for retrieval",()=>{
 const items={rock:{name:"Rock"},rune_air:{name:"Air Rune",arcaneRune:"air"}};
 const g={world:{items},inventory:fill(items,{id:"rune_air",quantity:9979}),bank:{capacity:1,stacks:{rune_air:999999980}}};
 const receipt=deliverInventoryReward(g,"rune_air",100);
 assert.deepEqual(receipt,{inventory:20,bank:20,chest:60});
 assert.match(rewardOverflowHint([receipt]),/20 to your bank and 60 to your Home Reward Chest/);
 assert.equal(withdrawReward(g,"rune_air"),0);
 g.dungeonRewards=JSON.parse(JSON.stringify(g.dungeonRewards));
 assert.deepEqual(chestEntries(g),[["rune_air",60]]);
 g.inventory.slots[0]=null;assert.equal(withdrawReward(g,"rune_air"),60);assert.deepEqual(chestEntries(g),[]);
 assert.equal(g.inventory.count("rune_air"),10059);assert.equal(g.bank.stacks.rune_air,1e9);
});
test("a successful multi-fish catch preserves fish that do not fit",()=>{
 const items={rock:{name:"Rock"},fish:{name:"Minnow",category:"Food"}},notices=[];
 const g={world:{items},inventory:fill(items),bank:{capacity:1,stacks:{rock:1}},featureState:{},skillsHUD:{render(){}},audio:{playEffect(){}},gainXp(){},notify:m=>notices.push(m)};
 const life={game:g,dialog:{close(){}},method:"net"};
 LifeSkills.prototype.rewardFish.call(life,[{raw:"fish",xp:5},{raw:"fish",xp:5},{raw:"fish",xp:5}]);
 assert.equal(g.inventory.count("fish"),1);assert.deepEqual(g.dungeonRewards,{fish:2});assert.equal(g.bank.stacks.rock,1);
 assert.match(notices.at(-1),/Caught 3 x Minnow.*2 to your Home Reward Chest/);
});
