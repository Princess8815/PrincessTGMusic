package com.ptg.progression;

import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import java.lang.reflect.Method;

public final class ClaimsBridge {
    private static boolean checked;
    private static boolean present;
    private static Method allowed, withActor;
    static boolean allowed(ServerPlayer player,ServerLevel level,BlockPos pos){
        if(!level.hasChunkAt(pos)||!level.mayInteract(player,pos)||!level.getWorldBorder().isWithinBounds(pos))return false;
        if(!checked){
            present=FabricLoader.getInstance().isModLoaded("ptg-construction");
            if(present){
                try{allowed=Class.forName("com.ptg.construction.Claims").getMethod("allowed",ServerPlayer.class,ServerLevel.class,BlockPos.class);withActor=Class.forName("com.ptg.construction.Claims").getMethod("withActor",ServerPlayer.class,java.util.function.Supplier.class);}
                catch(ReflectiveOperationException|LinkageError ignored){allowed=null;}
            }
            checked=true;
        }
        if(!present)return true;
        if(allowed==null)return false;
        try{return Boolean.TRUE.equals(allowed.invoke(null,player,level,pos));}
        catch(ReflectiveOperationException|RuntimeException ignored){return false;}
    }
    static boolean mutate(ServerPlayer player, java.util.function.Supplier<Boolean> action){
        if(!present)return action.get();
        if(withActor==null)return false;
        try{return Boolean.TRUE.equals(withActor.invoke(null,player,action));}
        catch(ReflectiveOperationException|RuntimeException ignored){return false;}
    }
}
