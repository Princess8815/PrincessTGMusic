package com.ptg.progression.mixin;
import com.ptg.progression.ProgressionMod;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.RandomSource;
import net.minecraft.world.level.block.AzaleaBlock;
import net.minecraft.world.level.block.NetherFungusBlock;
import net.minecraft.world.level.block.MangrovePropaguleBlock;
import net.minecraft.world.level.block.BonemealSource;
import net.minecraft.world.level.block.state.BlockState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
@Mixin({AzaleaBlock.class,NetherFungusBlock.class,MangrovePropaguleBlock.class})
public abstract class OtherTreeGrowthMixin {
    @Inject(method="performBonemeal",at=@At("HEAD"),cancellable=true)
    private void ptg$noPlantGrowth(ServerLevel level,RandomSource random,BlockPos pos,BlockState state,BonemealSource source,CallbackInfo ci){
        if(!ProgressionMod.allowTreeGrowth(level,pos))ci.cancel();
    }
}
