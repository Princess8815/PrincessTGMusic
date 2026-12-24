package com.ptg.prayer.mixin;
import com.ptg.prayer.PrayerMod;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
@Mixin(Player.class)
public abstract class PlayerPrayerDamageMixin {
 @ModifyVariable(method="actuallyHurt",at=@At("HEAD"),argsOnly=true,ordinal=0)
 private float ptg$prayer(float value,ServerLevel world,DamageSource source,float original){return PrayerMod.adjustDamage((LivingEntity)(Object)this,world,source,value);}
}
