package com.ptg.prayer.mixin;
import net.minecraft.world.entity.*;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.storage.ValueInput;
import java.util.Optional;
import java.util.Set;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
@Mixin(EntityType.class)
public abstract class EntitySpawnMixin {
 private static boolean ptg$artificial(EntitySpawnReason reason){return Set.of("SPAWNER","TRIAL_SPAWNER","COMMAND","SPAWN_ITEM_USE","DISPENSER").contains(reason.name());}
 @Inject(method="create(Lnet/minecraft/world/level/Level;Lnet/minecraft/world/entity/EntitySpawnReason;)Lnet/minecraft/world/entity/Entity;",at=@At("RETURN"))
 private void ptg$direct(Level level,EntitySpawnReason reason,CallbackInfoReturnable<Entity> ci){Entity entity=ci.getReturnValue();if(entity instanceof LivingEntity&&ptg$artificial(reason))entity.addTag("ptg_prayer_no_bones");}
 @Inject(method="create(Lnet/minecraft/world/entity/EntityType;Lnet/minecraft/world/level/storage/ValueInput;Lnet/minecraft/world/level/Level;Lnet/minecraft/world/entity/EntitySpawnReason;)Ljava/util/Optional;",at=@At("RETURN"))
 private static void ptg$loaded(EntityType<?> type,ValueInput input,Level level,EntitySpawnReason reason,CallbackInfoReturnable<Optional<Entity>> ci){if(ptg$artificial(reason))ci.getReturnValue().ifPresent(entity->{if(entity instanceof LivingEntity)entity.addTag("ptg_prayer_no_bones");});}
}
