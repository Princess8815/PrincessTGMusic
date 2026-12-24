package com.ptg.progression;
import net.minecraft.core.component.DataComponents;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.EquipmentSlotGroup;
import net.minecraft.world.entity.ai.attributes.AttributeModifier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.component.CustomData;
import net.minecraft.world.item.component.ItemAttributeModifiers;
import net.minecraft.world.item.component.ItemLore;
import net.minecraft.world.item.component.Tool;
import java.util.List;
import java.util.Locale;
import static com.ptg.progression.SkillRules.*;

public final class RewardGear {
    public static Gear read(ItemStack stack){
        if(stack.isEmpty())return null;
        Gear carrier=vanillaGear(BuiltInRegistries.ITEM.getKey(stack.getItem()).getPath());
        if(carrier==null)return null;
        CustomData custom=stack.get(DataComponents.CUSTOM_DATA);
        if(custom!=null){
            String saved=custom.copyTag().getStringOr("ptg_progression_tier","");
            try{
                Tier t=Tier.valueOf(saved);
                if(t.rewardOnly)return new Gear(t,carrier.kind());
            }catch(IllegalArgumentException ignored){}
        }
        return carrier;
    }
    public static ItemStack reward(Tier tier,Kind kind){
        if(!tier.rewardOnly)throw new IllegalArgumentException("Only reward tiers may use custom grant.");
        Item carrier=switch(tier){
            case EMERALD->switch(kind){case SWORD->Items.IRON_SWORD;case AXE->Items.IRON_AXE;case PICKAXE->Items.IRON_PICKAXE;};
            case OBSIDIAN->switch(kind){case SWORD->Items.DIAMOND_SWORD;case AXE->Items.DIAMOND_AXE;case PICKAXE->Items.DIAMOND_PICKAXE;};
            case TITANS,GOD->switch(kind){case SWORD->Items.NETHERITE_SWORD;case AXE->Items.NETHERITE_AXE;case PICKAXE->Items.NETHERITE_PICKAXE;};
            default->throw new IllegalArgumentException("Invalid reward tier");
        };
        ItemStack s=new ItemStack(carrier);
        CompoundTag tag=new CompoundTag();
        tag.putString("ptg_progression_tier",tier.name());
        s.set(DataComponents.CUSTOM_DATA,CustomData.of(tag));
        s.set(DataComponents.CUSTOM_NAME,Component.literal(tier.label+" "+switch(kind){case SWORD->"Sword";case AXE->"Axe";case PICKAXE->"Pickaxe";}));
        s.set(DataComponents.LORE,new ItemLore(List.of(
            Component.literal("Attack level "+tier.required+" to fight"),
            Component.literal((kind==Kind.SWORD?"Weapon":"Requires "+kind.skill.name().toLowerCase(Locale.ROOT)+" "+tier.required+" for gathering")),
            Component.literal("PrincessTG Survival reward gear")
        )));
        int durability=switch(tier){case EMERALD->450;case OBSIDIAN->2200;case TITANS->3200;case GOD->6000;default->throw new IllegalArgumentException();};
        s.set(DataComponents.MAX_DAMAGE,durability);
        double swordDamage=switch(tier){case EMERALD->6;case OBSIDIAN->10;case TITANS->13;case GOD->17;default->0;};
        double damage=switch(kind){case SWORD->swordDamage;case AXE->swordDamage+2;case PICKAXE->Math.max(2,swordDamage-2);};
        double speed=switch(kind){case SWORD->-2.4;case AXE->-3.0;case PICKAXE->-2.8;};
        s.set(DataComponents.ATTRIBUTE_MODIFIERS,ItemAttributeModifiers.builder()
            .add(Attributes.ATTACK_DAMAGE,new AttributeModifier(Item.BASE_ATTACK_DAMAGE_ID,damage,AttributeModifier.Operation.ADD_VALUE),EquipmentSlotGroup.MAINHAND)
            .add(Attributes.ATTACK_SPEED,new AttributeModifier(Item.BASE_ATTACK_SPEED_ID,speed,AttributeModifier.Operation.ADD_VALUE),EquipmentSlotGroup.MAINHAND)
            .build());
        if(kind!=Kind.SWORD){
            Tool original=s.get(DataComponents.TOOL);
            float factor=switch(tier){case EMERALD->1.15f;case OBSIDIAN->1.3f;case TITANS->1.5f;case GOD->1.9f;default->1f;};
            if(original!=null)s.set(DataComponents.TOOL,new Tool(
                original.rules().stream().map(r->new Tool.Rule(r.blocks(),r.speed().map(v->v*factor),r.correctForDrops())).toList(),
                original.defaultMiningSpeed(),original.damagePerBlock(),original.canDestroyBlocksInCreative()));
        }
        return s;
    }
}
