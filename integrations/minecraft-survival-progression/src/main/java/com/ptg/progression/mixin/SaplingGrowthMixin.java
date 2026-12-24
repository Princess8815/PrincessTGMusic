package com.ptg.progression.mixin;
import com.ptg.progression.ProgressionMod;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.RandomSource;
import net.minecraft.world.level.block.SaplingBlock;
import net.minecraft.world.level.block.state.BlockState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
@Mixin(SaplingBlock.class)
public abstract class SaplingGrowthMixin {
    @Inject(method="advanceTree",at=@At("HEAD"),cancellable=true)
    private void ptg$noSaplingGrowth(ServerLevel level,BlockPos pos,BlockState state,RandomSource random,CallbackInfo ci){
        if(!ProgressionMod.allowTreeGrowth(level,pos))ci.cancel();
    }
}
