package com.ptg.progression;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static com.ptg.progression.SkillRules.*;

class SkillRulesTest {
 @Test void tiersExact(){
   assertEquals(1,Tier.WOOD.required);assertEquals(5,Tier.BRONZE.required);assertEquals(25,Tier.STEEL.required);assertEquals(45,Tier.MITHRIL.required);assertEquals(65,Tier.ADAMANT.required);assertEquals(85,Tier.RUNITE.required);assertEquals(10,Tier.STONE.required);
   assertEquals(20,Tier.IRON.required);assertEquals(30,Tier.GOLD.required);
   assertEquals(30,Tier.EMERALD.required);assertEquals(50,Tier.DIAMOND.required);
   assertEquals(70,Tier.OBSIDIAN.required);assertEquals(90,Tier.NETHERITE.required);
   assertEquals(99,Tier.TITANS.required);assertEquals(120,Tier.GOD.required);
   assertTrue(Tier.EMERALD.rewardOnly);assertTrue(Tier.OBSIDIAN.rewardOnly);
   assertTrue(Tier.TITANS.rewardOnly);assertTrue(Tier.GOD.rewardOnly);assertTrue(Tier.BRONZE.smithable());assertTrue(Tier.STEEL.smithable());assertFalse(Tier.GOD.smithable());
 }
 @Test void gateAllKinds(){
   for(Tier tier:Tier.values())for(Kind kind:Kind.values()){
      Gear gear=new Gear(tier,kind);
      assertFalse(canUse(gear,tier.required-1));assertTrue(canUse(gear,tier.required));
   }
   assertEquals(new Gear(Tier.DIAMOND,Kind.PICKAXE),vanillaGear("diamond_pickaxe"));
   assertEquals(new Gear(Tier.GOLD,Kind.AXE),vanillaGear("golden_axe"));
   assertNull(vanillaGear("stick"));
 }
 @Test void everyXpBoundary(){
   long previous=-1;
   for(int i=1;i<=120;i++){
      long t=threshold(i);assertTrue(t>previous);assertEquals(i,level(t));
      if(i>1)assertEquals(i-1,level(t-1));previous=t;
   }
   assertEquals(120,level(Long.MAX_VALUE));assertEquals(threshold(120),addXp(Long.MAX_VALUE,Integer.MAX_VALUE));
   assertEquals(0,addXp(-1,-10));assertEquals(1,level(0));
 }
 @Test void knownRuneScapeThresholdsAndBonuses(){
   assertEquals(83,threshold(2));assertEquals(1154,threshold(10));assertEquals(13034431,threshold(99));assertEquals(104273167,threshold(120));
   assertEquals(0,healthBonus(10));assertEquals(1,healthBonus(16));assertEquals(18,healthBonus(120));
   assertEquals(0,strengthBonus(1));assertEquals(1,strengthBonus(13));assertEquals(9,strengthBonus(120));
   assertEquals(0,defenceReduction(1));assertEquals(.30,defenceReduction(120),.00001);
   assertTrue(validCombatStyle(Skill.DEFENCE));assertFalse(validCombatStyle(Skill.HEALTH));assertFalse(validCombatStyle(Skill.RANGED));assertFalse(validCombatStyle(Skill.MAGIC));
 }
 @Test void resourceGatesAndHands(){
   Resource oak=resource("oak_log"),pale=resource("pale_oak_log"),diamond=resource("diamond_ore");
   assertEquals(1,oak.level());assertEquals(15,resource("poplar_log").level());assertEquals(120,pale.level());
   assertEquals(120,resource("amethyst_block").level());
   assertTrue(canHarvest(oak,null,1,true,false));
   assertFalse(canHarvest(pale,new Gear(Tier.GOD,Kind.AXE),119,true,false));
   assertTrue(canHarvest(pale,new Gear(Tier.GOD,Kind.AXE),120,true,false));
   assertFalse(canHarvest(diamond,null,120,true,false));
   assertFalse(canHarvest(diamond,new Gear(Tier.DIAMOND,Kind.PICKAXE),49,true,false));
   assertFalse(canHarvest(diamond,new Gear(Tier.DIAMOND,Kind.PICKAXE),50,false,false));
   assertTrue(canHarvest(diamond,new Gear(Tier.DIAMOND,Kind.PICKAXE),50,true,false));
   assertTrue(canHarvest(diamond,null,1,false,true)); // placements can be reclaimed, no XP
 }
 @Test void specialMidasRestrictions(){
   Resource ordinary=resource("stone");
   assertFalse(canMidas(ordinary,false,true,29,1000,1000));
   assertFalse(canMidas(ordinary,true,true,30,1000,1000));
   assertFalse(canMidas(ordinary,false,false,30,1000,1000));
   assertFalse(canMidas(ordinary,false,true,30,999,1000));
   assertTrue(canMidas(ordinary,false,true,30,1000,1000));
   assertFalse(canMidas(resource("diamond_ore"),false,true,120,1000,0));
   assertFalse(canMidas(resource("chest"),false,true,120,1000,0));
   assertFalse(canMidas(resource("bedrock"),false,true,120,1000,0));
   assertFalse(canMidas(resource("gold_block"),false,true,120,1000,0));
   assertEquals(60000,MIDAS_COOLDOWN_MS);
 }
}
