package com.ptg.progression.mixin;
import com.ptg.progression.ProgressionMod;
import com.ptg.progression.ArmorGate;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.LivingEntity;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.ModifyVariable;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
@Mixin(LivingEntity.class)
public abstract class DefenceDamageMixin {
    @Unique private boolean ptg$insideArmor;
    @Inject(method="hurtServer",at=@At("HEAD"),cancellable=true)
    private void ptg$lockedArmor(ServerLevel level,DamageSource source,float amount,CallbackInfoReturnable<Boolean> cir){
        if(ptg$insideArmor||!((Object)this instanceof ServerPlayer p)||!ArmorGate.hasLocked(p))return;
        // An underlevel armor piece left equipped because inventory is full must grant no damage/enchantment protection.
        var hidden=ArmorGate.stripLocked(p);
        ptg$insideArmor=true;
        try{cir.setReturnValue(p.hurtServer(level,source,amount));}
        finally{ptg$insideArmor=false;ArmorGate.restore(p,hidden);}
    }
    @ModifyVariable(method="hurtServer",at=@At("HEAD"),argsOnly=true,ordinal=0)
    private float ptg$defence(float amount,ServerLevel level,DamageSource source,float original){
        return (Object)this instanceof ServerPlayer player&&!ArmorGate.hasLocked(player)?ProgressionMod.defend(player,source,amount):amount;
    }
}
