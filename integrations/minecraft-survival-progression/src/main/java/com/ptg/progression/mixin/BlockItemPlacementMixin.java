package com.ptg.progression.mixin;

import com.ptg.progression.ProgressionMod;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.block.state.BlockState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(BlockItem.class)
public abstract class BlockItemPlacementMixin {
    @Inject(method="placeBlock",at=@At("HEAD"),cancellable=true)
    private void ptg$rejectSaplings(BlockPlaceContext context,BlockState state,CallbackInfoReturnable<Boolean> result){
        if(context.getLevel() instanceof ServerLevel level&&context.getPlayer() instanceof net.minecraft.server.level.ServerPlayer p&&ProgressionMod.blockPlanting(p,level,context.getClickedPos(),state)){
            ProgressionMod.hint(p,"Protected grove or sapling farming disabled.");result.setReturnValue(false);
        }
    }
    @Inject(method="placeBlock",at=@At("RETURN"))
    private void ptg$recordPlacement(BlockPlaceContext context,BlockState state,CallbackInfoReturnable<Boolean> result){
        if(Boolean.TRUE.equals(result.getReturnValue())&&context.getLevel() instanceof ServerLevel level
            &&context.getPlayer()!=null)ProgressionMod.recordPlacement(level,context.getClickedPos(),state);
    }
}
