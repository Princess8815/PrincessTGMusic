package com.ptg.prayer;
import net.fabricmc.fabric.api.gametest.v1.GameTest;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.server.level.*;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.*;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.item.*;
import net.minecraft.world.level.GameType;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.core.BlockPos;
import static com.ptg.prayer.PrayerRules.*;
public final class PrayerGameTests{
 static ServerPlayer player(GameTestHelper h){ServerPlayer mock=h.makeMockServerPlayerInLevel();ServerPlayer p=new ServerPlayer(h.getLevel().getServer(),h.getLevel(),new com.mojang.authlib.GameProfile(java.util.UUID.randomUUID(),"PrayerQa"),ClientInformation.createDefault());p.connection=mock.connection;p.setGameMode(GameType.SURVIVAL);h.moveTo(p,2,2,2);return p;}
 @GameTest public void buryAndPoints(GameTestHelper h){
  ServerPlayer p=player(h);p.setItemInHand(InteractionHand.MAIN_HAND,PrayerMod.boneStack(Bone.BIG));h.assertTrue(PrayerMod.bury(p,InteractionHand.MAIN_HAND),"bury genuine");
  h.assertTrue(p.getMainHandItem().isEmpty(),"one consumed");h.assertTrue(PrayerMod.prayerXp(p.getUUID())==150,"XP 150");h.assertTrue(PrayerMod.prayerLevel(p.getUUID())==2,"level 2");h.assertTrue(PrayerMod.prayerPoints(p.getUUID())==2,"level-up points");
  p.setItemInHand(InteractionHand.MAIN_HAND,new ItemStack(Items.BONE));h.assertFalse(PrayerMod.bury(p,InteractionHand.MAIN_HAND),"vanilla bone cannot forge XP");
  h.assertFalse(PrayerMod.toggle(p,"PIETY"),"level gate");h.assertTrue(PrayerMod.toggle(p,"THICK_SKIN"),"activate");h.assertTrue(PrayerMod.activePrayer(p.getUUID()).equals("Thick Skin"),"active label");h.succeed();
 }
 @GameTest public void altar(GameTestHelper h){ServerPlayer p=player(h);BlockPos pos=h.absolutePos(new BlockPos(2,1,2));h.getLevel().setBlockAndUpdate(pos,Blocks.QUARTZ_BLOCK.defaultBlockState());h.assertFalse(PrayerMod.restore(p,h.getLevel(),pos),"unregistered altar rejected");h.assertTrue(PrayerMod.registerAltar(h.getLevel(),pos),"register");PrayerMod.state(p.getUUID()).xp=threshold(43);PrayerMod.state(p.getUUID()).points=0;h.assertTrue(PrayerMod.restore(p,h.getLevel(),pos),"restore");h.assertTrue(PrayerMod.prayerPoints(p.getUUID())==43,"full points");h.assertFalse(PrayerMod.restore(p,h.getLevel(),pos),"cooldown");h.assertTrue(PrayerMod.unregisterAltar(h.getLevel(),pos),"unregister");h.succeed();}
 @GameTest public void realDeathLoot(GameTestHelper h){
  ServerPlayer p=player(h);var world=h.getLevel();var pos=h.absolutePos(new BlockPos(4,2,4));var cow=EntityTypes.COW.create(world,EntitySpawnReason.NATURAL);
  h.assertTrue(cow!=null,"cow");cow.setPos(pos.getX()+.5,pos.getY(),pos.getZ()+.5);world.addFreshEntity(cow);
  cow.hurtServer(world,world.damageSources().playerAttack(p),100f);
  var drops=world.getEntitiesOfClass(ItemEntity.class,new AABB(pos).inflate(3));long n=drops.stream().filter(i->PrayerMod.identify(i.getItem())==Bone.BIG).count();h.assertTrue(n==1,"one actual cow bone");
  var skeleton=EntityTypes.SKELETON.create(world,EntitySpawnReason.NATURAL);skeleton.setPos(pos.getX()+.5,pos.getY(),pos.getZ()+.5);world.addFreshEntity(skeleton);
  skeleton.hurtServer(world,world.damageSources().playerAttack(p),100f);
  var result=world.getEntitiesOfClass(ItemEntity.class,new AABB(pos).inflate(3));h.assertTrue(result.stream().filter(i->PrayerMod.identify(i.getItem())==Bone.BONES).count()==1,"one tagged skeleton bone");
  h.assertTrue(result.stream().noneMatch(i->i.getItem().is(Items.BONE)&&PrayerMod.identify(i.getItem())==null),"no duplicate vanilla bone");
  var spawned=EntityTypes.COW.create(world,EntitySpawnReason.SPAWNER);h.assertTrue(spawned.entityTags().contains("ptg_prayer_no_bones"),"spawner marked");h.assertFalse(PrayerMod.qualifyingMob(spawned,world.damageSources().playerAttack(p)),"spawner excluded");
  var familiar=EntityTypes.AXOLOTL.create(world,EntitySpawnReason.NATURAL);familiar.addTag("ptg_summoning_familiar");h.assertFalse(PrayerMod.qualifyingMob(familiar,world.damageSources().playerAttack(p)),"familiar excluded");h.succeed();
 }
 @GameTest public void actualDamage(GameTestHelper h){var world=h.getLevel();ServerPlayer p=player(h);var zombie=EntityTypes.ZOMBIE.create(world,EntitySpawnReason.NATURAL);var pos=h.absolutePos(new BlockPos(4,2,4));zombie.setPos(pos.getX()+.5,pos.getY(),pos.getZ()+.5);world.addFreshEntity(zombie);
  var data=PrayerMod.state(p.getUUID());data.xp=threshold(43);data.points=43;h.assertTrue(PrayerMod.toggle(p,"PROTECT_MELEE"),"enable protect");
  float before=p.getHealth();p.hurtServer(world,world.damageSources().mobAttack(zombie),10f);
  h.assertTrue(Math.abs((before-p.getHealth())-6.5f)<.1f,"actual native melee protection");h.succeed();
 }
}
