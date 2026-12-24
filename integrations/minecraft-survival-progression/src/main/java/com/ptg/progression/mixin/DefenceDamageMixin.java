package com.ptg.progression.mixin;
import com.ptg.progression.ProgressionMod;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.LivingEntity;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.ModifyVariable;
@Mixin(LivingEntity.class)
public abstract class DefenceDamageMixin {
    @ModifyVariable(method="hurtServer",at=@At("HEAD"),argsOnly=true,ordinal=0)
    private float ptg$defence(float amount,ServerLevel level,DamageSource source,float original){
        return (Object)this instanceof ServerPlayer player?ProgressionMod.defend(player,source,amount):amount;
    }
}
