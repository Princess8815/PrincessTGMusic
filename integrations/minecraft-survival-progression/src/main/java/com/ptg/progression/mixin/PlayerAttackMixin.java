package com.ptg.progression.mixin;

import com.ptg.progression.*;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(Player.class)
public abstract class PlayerAttackMixin {
    @Unique private boolean ptg$insideAttack;
    @Inject(method="attack",at=@At("HEAD"),cancellable=true)
    private void ptg$skillAttack(Entity target,CallbackInfo ci){
        if(ptg$insideAttack||!((Object)this instanceof ServerPlayer p))return;
        ProgressionMod.syncAttributes(p);
        if(!ProgressionMod.active(p))return;
        ItemStack held=p.getMainHandItem();
        SkillRules.Gear gear=RewardGear.read(held);
        if(gear==null)return;
        if(!ProgressionMod.allowedAttack(p,gear)){
            // Call the actual vanilla attack path with the hand empty and
            // equipment attributes refreshed: no tool damage, sweep,
            // enchantments, bonus reach, knockback or tool durability.
            // The finally block restores the actual held tool.
            ptg$insideAttack=true;
            try{
                ((LivingEquipmentInvoker)p).ptg$refreshEquipment();
                p.setItemInHand(InteractionHand.MAIN_HAND,ItemStack.EMPTY);
                ((LivingEquipmentInvoker)p).ptg$refreshEquipment();
                p.attack(target);
            }finally{
                p.setItemInHand(InteractionHand.MAIN_HAND,held);
                ((LivingEquipmentInvoker)p).ptg$refreshEquipment();
                ptg$insideAttack=false;
            }
            ProgressionMod.hint(p,"Attack level "+gear.tier().required+" required — fighting with fist strength.");
            ci.cancel();return;
        }
        if(target instanceof LivingEntity living&&ProgressionMod.canGoldSwipe(p,living,held,gear)){
            // Only a successful unblocked vanilla hit can disarm.
            float before=living.getHealth()+living.getAbsorptionAmount();
            ptg$insideAttack=true;
            try{p.attack(target);}finally{ptg$insideAttack=false;}
            if(living.getHealth()+living.getAbsorptionAmount()<before)ProgressionMod.finishGoldSwipe(p,living,held);
            ci.cancel();
        }
    }
}
