package com.ptg.prayer.mixin;
import com.ptg.prayer.PrayerMod;
import com.ptg.prayer.PrayerRules;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.item.Items;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import java.util.*;
@Mixin(LivingEntity.class)
public abstract class DeathLootMixin{
 @Unique private Set<UUID> ptg$existingBoneLoot;
 @Inject(method="dropAllDeathLoot",at=@At("HEAD"))
 private void ptg$before(ServerLevel world,DamageSource source,CallbackInfo ci){
  LivingEntity e=(LivingEntity)(Object)this;
  if(!PrayerMod.qualifyingMob(e,source))return;
  ptg$existingBoneLoot=new HashSet<>();for(ItemEntity item:world.getEntitiesOfClass(ItemEntity.class,e.getBoundingBox().inflate(4)))ptg$existingBoneLoot.add(item.getUUID());
 }
 @Inject(method="dropAllDeathLoot",at=@At("TAIL"))
 private void ptg$after(ServerLevel world,DamageSource source,CallbackInfo ci){
  if(ptg$existingBoneLoot==null)return;LivingEntity e=(LivingEntity)(Object)this;
  // Replace only new vanilla bone items from this synchronous death, never existing loot.
  for(ItemEntity item:world.getEntitiesOfClass(ItemEntity.class,e.getBoundingBox().inflate(4)))if(!ptg$existingBoneLoot.contains(item.getUUID())&&(item.getItem().is(Items.BONE)||item.getItem().is(Items.BONE_MEAL)))item.discard();
  ptg$existingBoneLoot=null;PrayerMod.dropBone(e,world,source);
 }
}
