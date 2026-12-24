package com.ptg.prayer.mixin;
import com.ptg.prayer.PrayerMod;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.LivingEntity;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
@Mixin(LivingEntity.class)
public abstract class PrayerDamageMixin {
 @ModifyVariable(method="actuallyHurt",at=@At("HEAD"),argsOnly=true,ordinal=0)
 private float ptg$prayer(float value,ServerLevel world,DamageSource source,float original){return PrayerMod.adjustDamage((LivingEntity)(Object)this,world,source,value);}
}
