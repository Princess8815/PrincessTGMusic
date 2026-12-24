package com.ptg.progression;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.level.block.Block;
import java.lang.reflect.Method;
import java.util.*;
final class FarmTreeBridge {
    private static Object call(String method,Class<?>[] types,Object... args){
        try{return Class.forName("com.ptg.farming.FarmingMod").getMethod(method,types).invoke(null,args);}
        catch(ReflectiveOperationException|LinkageError|RuntimeException error){return null;}
    }
    static boolean canPlant(ServerPlayer p,ServerLevel l,BlockPos pos,Block block){
        return Boolean.TRUE.equals(call("canPlantTree",new Class[]{ServerPlayer.class,ServerLevel.class,BlockPos.class,Block.class},p,l,pos,block));
    }
    static boolean canGrow(ServerLevel l,BlockPos pos){
        return Boolean.TRUE.equals(call("canGrowTree",new Class[]{ServerLevel.class,BlockPos.class},l,pos));
    }
    static boolean grown(ServerLevel l,BlockPos pos){
        return Boolean.TRUE.equals(call("grownTreeLog",new Class[]{ServerLevel.class,BlockPos.class},l,pos));
    }
    static void consume(ServerLevel l,BlockPos pos){
        call("consumeGrownTreeLog",new Class[]{ServerLevel.class,BlockPos.class},l,pos);
    }
    static List<BlockPos> node(ServerLevel l,BlockPos pos){
        Object result=call("grownTreeNode",new Class[]{ServerLevel.class,BlockPos.class},l,pos);
        if(!(result instanceof List<?> list)||list.isEmpty()||list.size()>SkillRules.MAX_TREE_LOGS)return List.of();
        ArrayList<BlockPos> out=new ArrayList<>();
        for(Object entry:list){if(!(entry instanceof BlockPos p)||!l.hasChunkAt(p)||!grown(l,p)||!out.add(p))return List.of();}
        if(!out.contains(pos)||new HashSet<>(out).size()!=out.size())return List.of();
        return List.copyOf(out);
    }
}
