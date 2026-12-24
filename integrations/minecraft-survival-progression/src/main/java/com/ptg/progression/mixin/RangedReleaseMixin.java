package com.ptg.progression.mixin;
import com.ptg.progression.ProgressionMod;
import com.ptg.progression.RangedGate;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.item.BowItem;
import net.minecraft.world.item.CrossbowItem;
import net.minecraft.world.item.TridentItem;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
@Mixin({BowItem.class,CrossbowItem.class,TridentItem.class})
public abstract class RangedReleaseMixin {
    @Inject(method="releaseUsing",at=@At("HEAD"),cancellable=true)
    private void ptg$checkRelease(ItemStack item,Level level,LivingEntity living,int remaining,CallbackInfoReturnable<Boolean> cir){
        if(living instanceof ServerPlayer p&&ProgressionMod.active(p)&&(!ProgressionMod.allowedRanged(p,item)||!RangedGate.allowedAmmo(p,item))){
            ProgressionMod.hint(p,"Ranged level too low for this weapon or ammunition.");cir.setReturnValue(false);
        }
    }
}
