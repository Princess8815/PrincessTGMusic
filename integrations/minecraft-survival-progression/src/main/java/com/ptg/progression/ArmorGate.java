package com.ptg.progression;
import com.ptg.progression.mixin.LivingEquipmentInvoker;
import net.minecraft.core.component.DataComponents;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.item.ItemStack;
import java.util.*;
public final class ArmorGate {
    public static final EquipmentSlot[] SLOTS={EquipmentSlot.HEAD,EquipmentSlot.CHEST,EquipmentSlot.LEGS,EquipmentSlot.FEET};
    private static final Map<UUID,Set<EquipmentSlot>> disabled=new HashMap<>();
    public static int requirement(ItemStack item){
        if(item.isEmpty())return 0;
        SkillRules.Tier custom=RewardGear.customArmorTier(item);if(custom!=null)return custom.required;
        String path=BuiltInRegistries.ITEM.getKey(item.getItem()).getPath();
        for(String suffix:List.of("_helmet","_chestplate","_leggings","_boots"))if(path.endsWith(suffix)){
            String material=path.substring(0,path.length()-suffix.length());
            return switch(material){case "leather","turtle"->1;case "chainmail"->10;case "copper","iron"->20;case "golden"->30;case "diamond"->50;case "netherite"->90;default->0;};
        }
        return 0;
    }
    public static boolean hasLocked(ServerPlayer p){for(EquipmentSlot s:SLOTS)if(!ProgressionMod.allowedArmor(p,p.getItemBySlot(s)))return true;return false;}
    public static EnumMap<EquipmentSlot,ItemStack> stripLocked(ServerPlayer p){
        EnumMap<EquipmentSlot,ItemStack> result=new EnumMap<>(EquipmentSlot.class);
        for(EquipmentSlot slot:SLOTS){ItemStack item=p.getItemBySlot(slot);if(!ProgressionMod.allowedArmor(p,item)){result.put(slot,item);p.setItemSlot(slot,ItemStack.EMPTY);}}
        if(!result.isEmpty())((LivingEquipmentInvoker)p).ptg$refreshEquipment();return result;
    }
    public static void restore(ServerPlayer p,Map<EquipmentSlot,ItemStack> items){
        if(items.isEmpty())return;items.forEach(p::setItemSlot);((LivingEquipmentInvoker)p).ptg$refreshEquipment();
        // If inventory is full, still disable armor/toughness/knockback bonuses.
        for(ItemStack item:items.values())removeModifiers(p,item);
    }
    private static void removeModifiers(ServerPlayer p,ItemStack item){
        var modifiers=item.get(DataComponents.ATTRIBUTE_MODIFIERS);
        if(modifiers==null)return;
        for(var entry:modifiers.modifiers()){
            var attr=p.getAttribute(entry.attribute());
            if(attr!=null)attr.removeModifier(entry.modifier().id());
        }
    }
    public static void enforce(ServerPlayer p){
        Set<EquipmentSlot> previous=disabled.getOrDefault(p.getUUID(),Set.of());
        Set<EquipmentSlot> next=EnumSet.noneOf(EquipmentSlot.class);
        for(EquipmentSlot slot:SLOTS){
            ItemStack item=p.getItemBySlot(slot);
            if(ProgressionMod.allowedArmor(p,item)){
                if(previous.contains(slot)&&!item.isEmpty()){
                    p.setItemSlot(slot,ItemStack.EMPTY);((LivingEquipmentInvoker)p).ptg$refreshEquipment();
                    p.setItemSlot(slot,item);((LivingEquipmentInvoker)p).ptg$refreshEquipment();
                }
                continue;
            }
            int free=p.getInventory().getFreeSlot();
            if(free>=0){
                p.setItemSlot(slot,ItemStack.EMPTY);
                try{p.getInventory().setItem(free,item);}
                catch(RuntimeException error){p.setItemSlot(slot,item);throw error;}
                ((LivingEquipmentInvoker)p).ptg$refreshEquipment();
                ProgressionMod.hint(p,"Defence level "+requirement(item)+" required; armor safely returned to inventory.");
            }else {
                next.add(slot); removeModifiers(p,item);
                if(!previous.contains(slot))ProgressionMod.hint(p,"Defence level "+requirement(item)+" required; armor disabled until you level up or free inventory space.");
            }
        }
        if(next.isEmpty())disabled.remove(p.getUUID());else disabled.put(p.getUUID(),next);
    }
}
