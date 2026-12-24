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
                if(t.custom()&&stack.getItem()==carrierFor(t,carrier.kind())&&stack.getMaxDamage()==durability(t))return new Gear(t,carrier.kind());
            }catch(IllegalArgumentException ignored){}
        }
        return carrier;
    }
    public static ItemStack reward(Tier tier,Kind kind){
        if(!tier.rewardOnly)throw new IllegalArgumentException("Only reward tiers may use custom grant.");
        return customGear(tier,kind);
    }
    public static ItemStack smithing(String tier,String kind){return smithing(Tier.valueOf(tier.toUpperCase(Locale.ROOT)),Kind.valueOf(kind.toUpperCase(Locale.ROOT)));}
    public static ItemStack smithing(Tier tier,Kind kind){if(!tier.smithable())throw new IllegalArgumentException("Only Bronze, Steel, Mithril, Adamant or Runite may use smithing output.");return customGear(tier,kind);}
    private static Item carrierFor(Tier tier,Kind kind){return switch(tier){
            case BRONZE->switch(kind){case SWORD->Items.STONE_SWORD;case AXE->Items.STONE_AXE;case PICKAXE->Items.STONE_PICKAXE;};
            case STEEL,MITHRIL->switch(kind){case SWORD->Items.IRON_SWORD;case AXE->Items.IRON_AXE;case PICKAXE->Items.IRON_PICKAXE;};
            case EMERALD->switch(kind){case SWORD->Items.IRON_SWORD;case AXE->Items.IRON_AXE;case PICKAXE->Items.IRON_PICKAXE;};
            case OBSIDIAN,ADAMANT,RUNITE->switch(kind){case SWORD->Items.DIAMOND_SWORD;case AXE->Items.DIAMOND_AXE;case PICKAXE->Items.DIAMOND_PICKAXE;};
            case TITANS,GOD->switch(kind){case SWORD->Items.NETHERITE_SWORD;case AXE->Items.NETHERITE_AXE;case PICKAXE->Items.NETHERITE_PICKAXE;};
            default->throw new IllegalArgumentException("Invalid reward tier");
        };}
    private static int durability(Tier tier){return switch(tier){case BRONZE->100;case STEEL->350;case MITHRIL->900;case ADAMANT->1700;case RUNITE->1950;case EMERALD->450;case OBSIDIAN->2200;case TITANS->3200;case GOD->6000;default->throw new IllegalArgumentException();};}
    private static ItemStack customGear(Tier tier,Kind kind){
        ItemStack s=new ItemStack(carrierFor(tier,kind));
        CompoundTag tag=new CompoundTag();
        tag.putString("ptg_progression_tier",tier.name());
        s.set(DataComponents.CUSTOM_DATA,CustomData.of(tag));
        s.set(DataComponents.CUSTOM_NAME,Component.literal(tier.label+" "+switch(kind){case SWORD->"Sword";case AXE->"Axe";case PICKAXE->"Pickaxe";}));
        s.set(DataComponents.LORE,new ItemLore(List.of(
            Component.literal("Attack level "+tier.required+" to fight"),
            Component.literal((kind==Kind.SWORD?"Weapon":"Requires "+kind.skill.name().toLowerCase(Locale.ROOT)+" "+tier.required+" for gathering")),
            Component.literal(tier.rewardOnly?"PrincessTG Survival reward gear":"PrincessTG Survival smithing gear")
        )));
        s.set(DataComponents.MAX_DAMAGE,durability(tier));
        double swordDamage=switch(tier){case BRONZE->3.5;case STEEL->5.5;case MITHRIL->5.8;case ADAMANT->6.5;case RUNITE->6.85;case EMERALD->6;case OBSIDIAN->10;case TITANS->13;case GOD->17;default->0;};
        double damage=switch(kind){case SWORD->swordDamage;case AXE->swordDamage+(tier.smithable()?3:2);case PICKAXE->Math.max(2,swordDamage-(tier==Tier.BRONZE?1:2));};
        double speed=switch(kind){case SWORD->-2.4;case AXE->-3.0;case PICKAXE->-2.8;};
        s.set(DataComponents.ATTRIBUTE_MODIFIERS,ItemAttributeModifiers.builder()
            .add(Attributes.ATTACK_DAMAGE,new AttributeModifier(Item.BASE_ATTACK_DAMAGE_ID,damage,AttributeModifier.Operation.ADD_VALUE),EquipmentSlotGroup.MAINHAND)
            .add(Attributes.ATTACK_SPEED,new AttributeModifier(Item.BASE_ATTACK_SPEED_ID,speed,AttributeModifier.Operation.ADD_VALUE),EquipmentSlotGroup.MAINHAND)
            .build());
        if(kind!=Kind.SWORD){
            Tool original=s.get(DataComponents.TOOL);
            float factor=switch(tier){case BRONZE->.85f;case STEEL->1.10f;case MITHRIL->1.25f;case ADAMANT->1.10f;case RUNITE->1.2f;case EMERALD->1.15f;case OBSIDIAN->1.3f;case TITANS->1.5f;case GOD->1.9f;default->1f;};
            if(original!=null)s.set(DataComponents.TOOL,new Tool(
                original.rules().stream().map(r->new Tool.Rule(r.blocks(),r.speed().map(v->v*factor),r.correctForDrops())).toList(),
                original.defaultMiningSpeed(),original.damagePerBlock(),original.canDestroyBlocksInCreative()));
        }
        return s;
    }
}
