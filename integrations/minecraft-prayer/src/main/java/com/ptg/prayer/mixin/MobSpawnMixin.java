package com.ptg.prayer.mixin;
import net.minecraft.world.DifficultyInstance;
import net.minecraft.world.entity.*;
import net.minecraft.world.level.ServerLevelAccessor;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
import java.util.Set;
@Mixin(Mob.class)
public abstract class MobSpawnMixin {
 @Inject(method="finalizeSpawn",at=@At("HEAD"))
 private void ptg$markArtificial(ServerLevelAccessor level,DifficultyInstance difficulty,EntitySpawnReason reason,SpawnGroupData data,CallbackInfoReturnable<SpawnGroupData> ci){
  if(Set.of("SPAWNER","TRIAL_SPAWNER","COMMAND","SPAWN_ITEM_USE","DISPENSER").contains(reason.name()))((Mob)(Object)this).addTag("ptg_prayer_no_bones");
 }
}
