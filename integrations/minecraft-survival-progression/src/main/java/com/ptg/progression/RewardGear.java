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
            CompoundTag tag=custom.copyTag();
            try{
                Tier t=Tier.valueOf(tag.getStringOr("ptg_progression_tier",""));
                Kind kind=Kind.valueOf(tag.getStringOr("ptg_progression_kind",carrier.kind().name()));
                if((t.custom()||t.forgeable()&&(kind==Kind.DAGGER||kind==Kind.HEAVY))
                  &&stack.getItem()==carrierFor(t,kind)&&stack.getMaxDamage()==durability(t,kind))return new Gear(t,kind);
            }catch(IllegalArgumentException ignored){}
        }
        return carrier;
    }
    public static ItemStack reward(Tier tier,Kind kind){
        if(!tier.rewardOnly)throw new IllegalArgumentException("Only reward tiers may use custom grant.");
        return customGear(tier,kind);
    }
    public static ItemStack smithing(String tier,String kind){return smithing(Tier.valueOf(tier.toUpperCase(Locale.ROOT)),Kind.valueOf(kind.toUpperCase(Locale.ROOT)));}
    public static ItemStack smithing(Tier tier,Kind kind){
        if(!tier.forgeable())throw new IllegalArgumentException("Metal not forgeable or reward-only.");
        if(!tier.smithable()&&kind!=Kind.DAGGER&&kind!=Kind.HEAVY)return new ItemStack(carrierFor(tier,kind));
        return customGear(tier,kind);
    }
    private static Item carrierFor(Tier tier,Kind kind){
        String base=switch(tier){
            case BRONZE->"stone";
            case COPPER->"copper";
            case STEEL,MITHRIL,IRON,EMERALD->"iron";
            case GOLD->"golden";
            case ADAMANT,RUNITE,OBSIDIAN->"diamond";
            case TITANS,GOD->"netherite";
            default->throw new IllegalArgumentException("Invalid custom tier");
        };
        String suffix=switch(kind){case SWORD,DAGGER->"sword";case AXE,HEAVY->"axe";case PICKAXE->"pickaxe";};
        return lookup(base+"_"+suffix);
    }
    private static Item lookup(String path){
        Item item=BuiltInRegistries.ITEM.getValue(net.minecraft.resources.Identifier.fromNamespaceAndPath("minecraft",path));
        if(item==null||item==Items.AIR)throw new IllegalArgumentException("Missing vanilla carrier "+path);
        return item;
    }
    private static int durability(Tier tier,Kind kind){return switch(tier){case BRONZE->100;case STEEL->350;case MITHRIL->900;case ADAMANT->1700;case RUNITE->1950;case EMERALD->450;case OBSIDIAN->2200;case TITANS->3200;case GOD->6000;default->new ItemStack(carrierFor(tier,kind)).getMaxDamage();};}
    private static String cap(String s){return s.substring(0,1)+s.substring(1).toLowerCase(Locale.ROOT);}
    private static ItemStack customGear(Tier tier,Kind kind){
        ItemStack s=new ItemStack(carrierFor(tier,kind));
        CompoundTag tag=new CompoundTag();
        tag.putString("ptg_progression_tier",tier.name());
        tag.putString("ptg_progression_kind",kind.name());
        s.set(DataComponents.CUSTOM_DATA,CustomData.of(tag));
        s.set(DataComponents.CUSTOM_NAME,Component.literal(tier.label+" "+switch(kind){case HEAVY->"Warhammer";default->cap(kind.name());}));
        s.set(DataComponents.LORE,new ItemLore(List.of(
            Component.literal("Attack level "+tier.required+" to fight"),
            Component.literal(kind.skill==Skill.ATTACK?"Weapon":("Requires "+kind.skill.name().toLowerCase(Locale.ROOT)+" "+tier.required+" for gathering")),
            Component.literal(tier.rewardOnly?"PrincessTG Survival reward gear":"PrincessTG Survival smithing gear")
        )));
        s.set(DataComponents.MAX_DAMAGE,durability(tier,kind));
        double swordDamage=switch(tier){case BRONZE->3.5;case COPPER->4;case IRON->5;case GOLD->3;case STEEL->5.5;case MITHRIL->5.8;case ADAMANT->6.5;case RUNITE->6.85;case EMERALD->6;case OBSIDIAN->10;case TITANS->13;case GOD->17;default->0;};
        double damage=switch(kind){case DAGGER->Math.max(1,swordDamage-1.6);case SWORD->swordDamage;case HEAVY->swordDamage+4;case AXE->swordDamage+(tier.smithable()?3:2);case PICKAXE->Math.max(2,swordDamage-(tier==Tier.BRONZE?1:2));};
        double speed=switch(kind){case DAGGER->-1.6;case SWORD->-2.4;case HEAVY->-3.3;case AXE->-3.0;case PICKAXE->-2.8;};
        s.set(DataComponents.ATTRIBUTE_MODIFIERS,ItemAttributeModifiers.builder()
            .add(Attributes.ATTACK_DAMAGE,new AttributeModifier(Item.BASE_ATTACK_DAMAGE_ID,damage,AttributeModifier.Operation.ADD_VALUE),EquipmentSlotGroup.MAINHAND)
            .add(Attributes.ATTACK_SPEED,new AttributeModifier(Item.BASE_ATTACK_SPEED_ID,speed,AttributeModifier.Operation.ADD_VALUE),EquipmentSlotGroup.MAINHAND)
            .build());
        if(kind==Kind.AXE||kind==Kind.PICKAXE){
            Tool original=s.get(DataComponents.TOOL);
            float factor=switch(tier){case BRONZE->.85f;case STEEL->1.10f;case MITHRIL->1.25f;case ADAMANT->1.10f;case RUNITE->1.2f;case EMERALD->1.15f;case OBSIDIAN->1.3f;case TITANS->1.5f;case GOD->1.9f;default->1f;};
            if(original!=null)s.set(DataComponents.TOOL,new Tool(
                original.rules().stream().map(r->new Tool.Rule(r.blocks(),r.speed().map(v->v*factor),r.correctForDrops())).toList(),
                original.defaultMiningSpeed(),original.damagePerBlock(),original.canDestroyBlocksInCreative()));
        }
        if(kind==Kind.HEAVY)s.remove(DataComponents.TOOL);
        return s;
    }
    private static String armorMaterial(Tier tier){return switch(tier){case BRONZE->"chainmail";case COPPER->"copper";case IRON,STEEL,MITHRIL->"iron";case GOLD->"golden";case ADAMANT,RUNITE->"diamond";default->throw new IllegalArgumentException("Metal not forgeable into armor.");};}
    private static boolean armorSlot(String slot){return List.of("helmet","chestplate","leggings","boots").contains(slot);}
    private static int armorDurability(Tier tier,Item carrier){return Math.max(1,Math.round(new ItemStack(carrier).getMaxDamage()*switch(tier){case BRONZE->.65f;case STEEL->1.25f;case MITHRIL->1.65f;case ADAMANT->1.1f;case RUNITE->1.2f;default->1f;}));}
    public static ItemStack smithArmor(String tierName,String slot){
        Tier tier=Tier.valueOf(tierName.toUpperCase(Locale.ROOT));slot=slot.toLowerCase(Locale.ROOT);
        if(!tier.forgeable()||!armorSlot(slot))throw new IllegalArgumentException("Unsupported armor recipe");
        Item carrier=lookup(armorMaterial(tier)+"_"+slot);ItemStack s=new ItemStack(carrier);
        if(!tier.smithable())return s;
        CompoundTag tag=new CompoundTag();tag.putString("ptg_progression_armor_tier",tier.name());s.set(DataComponents.CUSTOM_DATA,CustomData.of(tag));
        s.set(DataComponents.CUSTOM_NAME,Component.literal(tier.label+" "+cap(slot)));
        s.set(DataComponents.LORE,new ItemLore(List.of(Component.literal("Defence level "+tier.required+" required"),Component.literal("PrincessTG Survival smithing armor"))));
        s.set(DataComponents.MAX_DAMAGE,armorDurability(tier,carrier));
        ItemAttributeModifiers original=s.get(DataComponents.ATTRIBUTE_MODIFIERS);
        if(original!=null){
            var builder=ItemAttributeModifiers.builder();
            for(var entry:original.modifiers()){
                AttributeModifier mod=entry.modifier();
                double factor=switch(tier){case BRONZE->.8;case STEEL->1.05;case MITHRIL->1.12;case ADAMANT->1.04;case RUNITE->1.08;default->1d;};
                builder.add(entry.attribute(),new AttributeModifier(mod.id(),mod.amount()*factor,mod.operation()),entry.slot(),entry.display());
            }
            s.set(DataComponents.ATTRIBUTE_MODIFIERS,builder.build());
        }
        return s;
    }
    public static Tier customArmorTier(ItemStack stack){
        CustomData custom=stack.get(DataComponents.CUSTOM_DATA);if(custom==null)return null;
        try{
            Tier tier=Tier.valueOf(custom.copyTag().getStringOr("ptg_progression_armor_tier",""));
            if(!tier.smithable())return null;
            String path=BuiltInRegistries.ITEM.getKey(stack.getItem()).getPath();
            for(String slot:List.of("helmet","chestplate","leggings","boots"))if(path.equals(armorMaterial(tier)+"_"+slot)&&stack.getMaxDamage()==armorDurability(tier,stack.getItem()))return tier;
        }catch(IllegalArgumentException e){}
        return null;
    }
}
