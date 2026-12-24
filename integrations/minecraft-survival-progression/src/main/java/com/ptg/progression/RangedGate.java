package com.ptg.progression;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.core.component.DataComponents;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.component.CustomData;
import java.util.Locale;
public final class RangedGate {
    private static int woodLevel(String wood){return switch(wood){case "oak","poplar"->1;case "birch","spruce"->10;case "bamboo","acacia"->20;case "jungle","cherry"->30;case "mangrove"->50;case "dark_oak"->70;case "pale_oak"->90;case "warped"->99;case "crimson"->120;default->1;};}
    private static int fletching(ItemStack item){
        try{
            Class<?> type=Class.forName("com.ptg.fletching.FletchingItems");
            Object result=type.getMethod("required",ItemStack.class).invoke(null,item);
            return result instanceof Number n?Math.max(0,n.intValue()):0;
        }catch(ClassNotFoundException missing){return 0;}
        catch(ReflectiveOperationException|LinkageError error){return 120;}
    }
    public static int requirement(ItemStack item){
        if(item.isEmpty())return 0;
        if(item.is(Items.BOW)){
            CustomData data=item.get(DataComponents.CUSTOM_DATA);
            int wood=data==null?1:woodLevel(data.copyTag().getStringOr("ptg_wood_bow","").toLowerCase(Locale.ROOT));
            return Math.max(wood,fletching(item));
        }
        if(item.is(Items.CROSSBOW)){int level=fletching(item);return level>0?level:10;}
        if(item.is(Items.TRIDENT))return 30;
        if(item.is(Items.ARROW)||item.is(Items.TIPPED_ARROW)||item.is(Items.SPECTRAL_ARROW))return Math.max(1,fletching(item));
        return 0;
    }
    public static boolean allowedAmmo(ServerPlayer player,ItemStack weapon){
        if(!weapon.is(Items.BOW)&&!weapon.is(Items.CROSSBOW))return true;
        ItemStack ammo=player.getProjectile(weapon);
        return ammo.isEmpty()||ProgressionMod.allowedRanged(player,ammo);
    }
}
