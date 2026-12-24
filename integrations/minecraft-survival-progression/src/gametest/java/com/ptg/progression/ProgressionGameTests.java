package com.ptg.progression;

import net.fabricmc.fabric.api.gametest.v1.GameTest;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.EntityTypes;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.GameType;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.Vec3;
import com.ptg.progression.mixin.LivingEquipmentInvoker;
import java.lang.reflect.Field;
import static com.ptg.progression.SkillRules.*;

public final class ProgressionGameTests {
    private static ServerPlayer player(GameTestHelper h){
        ServerPlayer mock=h.makeMockServerPlayerInLevel();
        ServerPlayer p=new ServerPlayer(h.getLevel().getServer(),h.getLevel(),new com.mojang.authlib.GameProfile(java.util.UUID.randomUUID(),"PTGTest"),net.minecraft.server.level.ClientInformation.createDefault());
        p.connection=mock.connection; // test-only no-op transport; actual Survival ServerPlayer, not creative mock subclass
        try{Field loaded=net.minecraft.server.network.ServerGamePacketListenerImpl.class.getDeclaredField("clientLoadedTimeoutTimer");loaded.setAccessible(true);loaded.setInt(p.connection,0);}catch(ReflectiveOperationException e){throw new IllegalStateException(e);}
        p.setGameMode(GameType.SURVIVAL);
        h.assertTrue(ProgressionMod.active(p),"fixture inactive: mode="+p.gameMode()+", dimension="+p.level().dimension());
        h.moveTo(p,2,2,2);
        p.setOnGround(true);
        p.setSprinting(false);
        return p;
    }
    private static ProgressStore store(){
        try{
            Field field=ProgressionMod.class.getDeclaredField("store");field.setAccessible(true);return (ProgressStore)field.get(null);
        }catch(ReflectiveOperationException e){throw new IllegalStateException(e);}
    }
    private static void level(ServerPlayer p,Skill skill,int lvl){
        ProgressStore data=store();
        data.player(p.getUUID()).setXp(skill,threshold(lvl));data.dirty=true;
    }
    private static void charged(ServerPlayer p){
        ((LivingEquipmentInvoker)p).ptg$refreshEquipment();
        try{
            for(String name:new String[]{"attackStrengthTicker","itemSwapTicker"}){
                Field f=LivingEntity.class.getDeclaredField(name);f.setAccessible(true);f.setInt(p,100);
            }
        }catch(ReflectiveOperationException e){throw new IllegalStateException(e);}
        p.setOnGround(true);p.setSprinting(false);
    }
    private static BlockHitResult blockHit(BlockPos p){return new BlockHitResult(Vec3.atCenterOf(p),Direction.UP,p,false);}
    private static InteractionResult special(ServerPlayer p,BlockPos target){
        p.setShiftKeyDown(true);
        return UseBlockCallback.EVENT.invoker().interact(p,p.level(),InteractionHand.MAIN_HAND,blockHit(target));
    }

    @GameTest public void lockedToolsUseActualFistDamage(GameTestHelper h){
        ServerPlayer p=player(h);level(p,Skill.ATTACK,1);
        LivingEntity first=h.spawnWithNoFreeWill(EntityTypes.PIG,3,2,3);
        p.setItemInHand(InteractionHand.MAIN_HAND,ItemStack.EMPTY);charged(p);
        float before=first.getHealth();p.attack(first);float fist=before-first.getHealth();
        h.assertTrue(fist>0,"real fists did not deal damage");
        for(ItemStack held:new ItemStack[]{new ItemStack(Items.DIAMOND_SWORD),new ItemStack(Items.DIAMOND_AXE),new ItemStack(Items.DIAMOND_PICKAXE)}){
            LivingEntity next=h.spawnWithNoFreeWill(EntityTypes.PIG,3,2,3);
            p.setItemInHand(InteractionHand.MAIN_HAND,held);charged(p);before=next.getHealth();
            p.attack(next);
            h.assertTrue(Math.abs(before-next.getHealth()-fist)<0.001f,"locked tool damage differs from the actual fist");
            h.assertTrue(p.getMainHandItem()==held&&held.getDamageValue()==0,"locked tool was not restored or suffered durability");
        }
        h.succeed();
    }
    @GameTest public void trainedStatsAreScopedAndDoNotHeal(GameTestHelper h){
        ServerPlayer p=player(h);level(p,Skill.HEALTH,120);level(p,Skill.STRENGTH,120);level(p,Skill.DEFENCE,120);
        float original=p.getHealth();ProgressionMod.syncAttributes(p);
        h.assertTrue(Math.abs(p.getMaxHealth()-38f)<0.001f,"incorrect Health 120 maximum");
        h.assertTrue(p.getHealth()<=original,"leveling healed the player for free");
        h.assertTrue(p.getAttributeValue(net.minecraft.world.entity.ai.attributes.Attributes.ATTACK_DAMAGE)>=10,"Strength bonus absent");
        LivingEntity enemy=h.spawnWithNoFreeWill(EntityTypes.ZOMBIE,3,2,3);
        p.setHealth(20);
        float result=ProgressionMod.defend(p,p.damageSources().mobAttack(enemy),10);
        h.assertTrue(Math.abs(result-7)<.001f,"Defence 120 mitigation incorrect");
        h.assertTrue(ProgressionMod.setCombatStyle(p.getUUID(),"defence")&&ProgressionMod.combatStyle(p.getUUID()).equals("defence"),"Combat style persistence failed");
        h.assertFalse(ProgressionMod.setCombatStyle(p.getUUID(),"mining"),"Invalid combat style accepted");
        p.setGameMode(GameType.CREATIVE);ProgressionMod.syncAttributes(p);
        h.assertTrue(Math.abs(p.getMaxHealth()-20f)<0.001f,"Health persisted outside Survival");
        h.succeed();
    }
    @GameTest public void onlySelectedMeleeStyleTrains(GameTestHelper h){
        ServerPlayer p=player(h);level(p,Skill.ATTACK,1);level(p,Skill.STRENGTH,1);level(p,Skill.DEFENCE,1);
        h.assertTrue(ProgressionMod.setCombatStyle(p.getUUID(),"defence"),"could not select Defence");
        LivingEntity target=h.spawnWithNoFreeWill(EntityTypes.ZOMBIE,3,2,3);
        p.setItemInHand(InteractionHand.MAIN_HAND,new ItemStack(Items.WOODEN_SWORD));charged(p);
        p.attack(target);
        h.assertTrue(ProgressionMod.skillXp(p.getUUID(),"defence")>0,"selected Defence did not train");
        h.assertTrue(ProgressionMod.skillXp(p.getUUID(),"attack")==0&&ProgressionMod.skillXp(p.getUUID(),"strength")==0,"non-selected combat skill trained");
        long before=ProgressionMod.skillXp(p.getUUID(),"defence");
        LivingEntity magicTarget=h.spawnWithNoFreeWill(EntityTypes.ZOMBIE,4,2,4);
        magicTarget.hurtServer(p.level(),p.damageSources().indirectMagic(p,p),4f);
        h.assertTrue(ProgressionMod.skillXp(p.getUUID(),"defence")==before,"indirect magic gave melee training XP");
        h.assertTrue(ProgressionMod.skillXp(p.getUUID(),"magic")>0,"actual magic hit gave no Magic XP");
        h.succeed();
    }
    @GameTest public void rangedActualDamageAndEquipmentGate(GameTestHelper h){
        ServerPlayer p=player(h);level(p,Skill.RANGED,1);
        p.setItemInHand(InteractionHand.MAIN_HAND,new ItemStack(Items.CROSSBOW));
        h.assertTrue(net.fabricmc.fabric.api.event.player.UseItemCallback.EVENT.invoker().interact(p,p.level(),InteractionHand.MAIN_HAND)==InteractionResult.FAIL,"locked crossbow use succeeded");
        level(p,Skill.RANGED,10);
        h.assertTrue(net.fabricmc.fabric.api.event.player.UseItemCallback.EVENT.invoker().interact(p,p.level(),InteractionHand.MAIN_HAND)==InteractionResult.PASS,"unlocked crossbow not allowed");
        LivingEntity target=h.spawnWithNoFreeWill(EntityTypes.ZOMBIE,3,2,3);
        var arrow=h.spawn(EntityTypes.ARROW,3,3,3);long before=ProgressionMod.skillXp(p.getUUID(),"ranged");
        target.hurtServer(p.level(),p.damageSources().arrow(arrow,p),4f);
        h.assertTrue(ProgressionMod.skillXp(p.getUUID(),"ranged")>before,"actual ranged hit gave no XP");
        h.succeed();
    }
    @GameTest public void lockedArmorPreservedAndNoProtection(GameTestHelper h){
        ServerPlayer p=player(h);level(p,Skill.DEFENCE,1);
        ItemStack diamond=new ItemStack(Items.DIAMOND_CHESTPLATE);
        p.setItemSlot(net.minecraft.world.entity.EquipmentSlot.CHEST,diamond);ArmorGate.enforce(p);
        h.assertTrue(p.getItemBySlot(net.minecraft.world.entity.EquipmentSlot.CHEST).isEmpty()&&p.getInventory().contains(diamond),"locked armor was not safely retained in inventory");
        for(int i=0;i<36;i++)p.getInventory().setItem(i,new ItemStack(Items.COBBLESTONE,64));
        p.setItemSlot(net.minecraft.world.entity.EquipmentSlot.CHEST,diamond);charged(p);ArmorGate.enforce(p);
        h.assertTrue(p.getItemBySlot(net.minecraft.world.entity.EquipmentSlot.CHEST)==diamond,"full-inventory armor lost");
        h.assertTrue(p.getArmorValue()==0,"locked armor provided armor protection");
        ServerPlayer bare=player(h);bare.getAbilities().invulnerable=false;bare.setHealth(20);
        boolean bareHit=bare.hurtServer(bare.level(),bare.damageSources().generic(),4f);
        p.getAbilities().invulnerable=false;p.setHealth(20);
        boolean hit=p.hurtServer(p.level(),p.damageSources().generic(),4f);
        h.assertTrue(bareHit&&bare.getHealth()<20,"fixture bare player could not be damaged; HP="+bare.getHealth());
        h.assertTrue(hit&&Math.abs(p.getHealth()-bare.getHealth())<.001f&&p.getItemBySlot(net.minecraft.world.entity.EquipmentSlot.CHEST)==diamond,"locked armor differs from bare damage or was lost: hit="+hit+", locked HP="+p.getHealth()+", bare HP="+bare.getHealth()+", intact="+(p.getItemBySlot(net.minecraft.world.entity.EquipmentSlot.CHEST)==diamond));
        level(p,Skill.DEFENCE,50);ArmorGate.enforce(p);
        h.assertTrue(p.getArmorValue()>0,"unlocked armor not restored");h.succeed();
    }
    @GameTest public void smithingCreatesOnlyAuthorizedMetalTiers(GameTestHelper h){
        for(Tier t:new Tier[]{Tier.BRONZE,Tier.STEEL,Tier.MITHRIL,Tier.ADAMANT,Tier.RUNITE})for(Kind kind:Kind.values()){
            ItemStack item=RewardGear.smithing(t.name(),kind.name());
            h.assertTrue(new Gear(t,kind).equals(RewardGear.read(item)),"smithing metal not recognized");
            h.assertTrue(item.getMaxDamage()==switch(t){case BRONZE->100;case STEEL->350;case MITHRIL->900;case ADAMANT->1700;case RUNITE->1950;default->0;},"custom smithing durability mismatch");
        }
        boolean rejected=false;try{RewardGear.smithing("GOD","SWORD");}catch(IllegalArgumentException e){rejected=true;}
        h.assertTrue(rejected,"smithing granted boss reward");
        for(Tier t:new Tier[]{Tier.BRONZE,Tier.STEEL,Tier.MITHRIL,Tier.ADAMANT,Tier.RUNITE})for(String slot:new String[]{"helmet","chestplate","leggings","boots"}){
            ItemStack armor=RewardGear.smithArmor(t.name(),slot);h.assertTrue(ArmorGate.requirement(armor)==t.required,"smith armor tier not recognized");
        }
        ItemStack dagger=RewardGear.smithing("steel","dagger"),sword=RewardGear.smithing("steel","sword"),heavy=RewardGear.smithing("steel","heavy");
        h.assertTrue(RewardGear.read(dagger).kind()==Kind.DAGGER&&RewardGear.read(heavy).kind()==Kind.HEAVY,"weapon style not retained");
        h.assertTrue(!dagger.get(net.minecraft.core.component.DataComponents.ATTRIBUTE_MODIFIERS).equals(sword.get(net.minecraft.core.component.DataComponents.ATTRIBUTE_MODIFIERS))&&!heavy.get(net.minecraft.core.component.DataComponents.ATTRIBUTE_MODIFIERS).equals(sword.get(net.minecraft.core.component.DataComponents.ATTRIBUTE_MODIFIERS)),"weapon styles do not vary");h.succeed();
    }
    @GameTest public void boundedMagicActionXpHook(GameTestHelper h){
        ServerPlayer p=player(h);level(p,Skill.MAGIC,1);long before=ProgressionMod.skillXp(p.getUUID(),"magic");
        h.assertTrue(ProgressionMod.awardMagicXp(p,100),"successful authoritative action award rejected");
        h.assertTrue(ProgressionMod.skillXp(p.getUUID(),"magic")==before+100,"Magic action XP incorrect");
        h.assertFalse(ProgressionMod.awardMagicXp(p,501)||ProgressionMod.awardMagicXp(p,0)||ProgressionMod.awardMagicXp(p,-1),"invalid XP accepted");
        p.setGameMode(GameType.CREATIVE);h.assertFalse(ProgressionMod.awardMagicXp(p,100),"Creative Magic XP accepted");h.succeed();
    }
    @GameTest public void rewardsUseVerifiedComponents(GameTestHelper h){
        for(Tier t:Tier.values())if(t.rewardOnly)
           for(Kind k:Kind.values()){
               ItemStack s=RewardGear.reward(t,k);
               h.assertTrue(new Gear(t,k).equals(RewardGear.read(s)),"custom tier identity not retained");
               h.assertTrue(s.getMaxDamage()>0&&s.getDamageValue()==0,"invalid special tool durability");
           }
        ItemStack ordinary=new ItemStack(Items.NETHERITE_SWORD);
        ordinary.set(net.minecraft.core.component.DataComponents.CUSTOM_NAME,net.minecraft.network.chat.Component.literal("God Sword"));
        h.assertTrue(RewardGear.read(ordinary).tier()==Tier.NETHERITE,"anvil name must not elevate tier");
        h.succeed();
    }
    @GameTest public void realBlockBreakAndPlacementHooks(GameTestHelper h){
        ServerPlayer p=player(h);level(p,Skill.MINING,1);
        h.setBlock(3,1,2,Blocks.STONE);
        BlockPos natural=h.absolutePos(new BlockPos(3,1,2));
        p.setItemInHand(InteractionHand.MAIN_HAND,new ItemStack(Items.WOODEN_PICKAXE));
        long xp=ProgressionMod.skillXp(p.getUUID(),"mining");
        h.assertTrue(p.gameMode.destroyBlock(natural),"level one stone could not be mined");
        h.assertTrue(ProgressionMod.skillXp(p.getUUID(),"mining")==xp+scaledXp(5),"successful stone mining did not award exact XP");
        h.setBlock(4,1,2,Blocks.DIRT);
        BlockPos support=h.absolutePos(new BlockPos(4,1,2)),placed=support.above();
        ItemStack stone=new ItemStack(Items.STONE);
        p.setItemInHand(InteractionHand.MAIN_HAND,stone);
        ((BlockItem)Items.STONE).place(new BlockPlaceContext(p,InteractionHand.MAIN_HAND,stone,blockHit(support)));
        h.assertTrue(p.level().getBlockState(placed).is(Blocks.STONE)&&store().placed(placed.asLong()),"actual placement was not tracked");
        p.setItemInHand(InteractionHand.MAIN_HAND,new ItemStack(Items.WOODEN_PICKAXE));
        long afterMining=ProgressionMod.skillXp(p.getUUID(),"mining");
        h.assertTrue(p.gameMode.destroyBlock(placed),"placed material could not be reclaimed");
        h.assertTrue(ProgressionMod.skillXp(p.getUUID(),"mining")==afterMining,"placed stone gave duplicate XP");
        h.setBlock(5,1,2,Blocks.DIAMOND_ORE);
        h.assertFalse(p.gameMode.destroyBlock(h.absolutePos(new BlockPos(5,1,2))),"locked ore was mined");
        h.succeed();
    }
    @GameTest public void tinOriginProofRequiresNaturalAuthorizedCopper(GameTestHelper h){
        ServerPlayer p=player(h);level(p,Skill.MINING,10);
        h.setBlock(3,1,2,Blocks.COPPER_ORE);BlockPos target=h.absolutePos(new BlockPos(3,1,2));
        p.setItemInHand(InteractionHand.MAIN_HAND,new ItemStack(Items.STONE_PICKAXE));
        h.assertTrue(ProgressionMod.eligibleNaturalCopper(p,p.level(),target,p.level().getBlockState(target)),"eligible natural copper not detected");
        ProgressionMod.recordPlacement(p.level(),target,p.level().getBlockState(target));
        h.assertTrue(ProgressionMod.isPlayerPlaced(p.level(),target),"origin not tracked");
        h.assertFalse(ProgressionMod.eligibleNaturalCopper(p,p.level(),target,p.level().getBlockState(target)),"placed copper would award tin");h.succeed();
    }
    @GameTest public void midasRealGoldAndCooldown(GameTestHelper h){
        ServerPlayer p=player(h);level(p,Skill.MINING,30);store().player(p.getUUID()).midasReadyAt=0;
        h.setBlock(3,1,2,Blocks.STONE);h.setBlock(4,1,2,Blocks.STONE);
        BlockPos a=h.absolutePos(new BlockPos(3,1,2)),b=h.absolutePos(new BlockPos(4,1,2));
        p.setItemInHand(InteractionHand.MAIN_HAND,new ItemStack(Items.GOLDEN_PICKAXE));
        long xp=ProgressionMod.skillXp(p.getUUID(),"mining");
        special(p,a);
        h.assertTrue(p.level().getBlockState(a).is(Blocks.GOLD_BLOCK),"Midas did not create one real gold block");
        h.assertTrue(p.getMainHandItem().isEmpty(),"Midas did not consume the whole gold pick");
        h.assertTrue(ProgressionMod.skillXp(p.getUUID(),"mining")==xp,"Midas improperly awarded mining XP");
        p.setItemInHand(InteractionHand.MAIN_HAND,new ItemStack(Items.GOLDEN_PICKAXE));special(p,b);
        h.assertTrue(p.level().getBlockState(b).is(Blocks.STONE)&&!p.getMainHandItem().isEmpty(),"cooldown failed or wrongly consumed pick");
        h.succeed();
    }
    @GameTest public void goldenHarvestDoublesRegisteredTree(GameTestHelper h){
        ServerPlayer p=player(h);level(p,Skill.WOODCUTTING,30);
        h.setBlock(4,1,4,Blocks.DIRT);
        for(int y=2;y<=5;y++)h.setBlock(4,y,4,Blocks.OAK_LOG);
        h.setBlock(5,5,4,Blocks.OAK_LEAVES);
        BlockPos root=h.absolutePos(new BlockPos(4,2,4));
        p.setItemInHand(InteractionHand.MAIN_HAND,new ItemStack(Items.GOLDEN_AXE));
        h.assertFalse(p.gameMode.destroyBlock(root),"unregistered tree could be harvested");
        h.assertTrue(ProgressionMod.registerTree(p.level(),root),"world-builder tree registration failed");
        long xp=ProgressionMod.skillXp(p.getUUID(),"woodcutting");
        special(p,root);
        h.assertTrue(p.getMainHandItem().isEmpty(),"Golden Harvest failed to consume axe");
        for(int y=2;y<=5;y++)h.assertTrue(p.level().getBlockState(h.absolutePos(new BlockPos(4,y,4))).isAir(),"a connected log remained");
        h.assertTrue(ProgressionMod.skillXp(p.getUUID(),"woodcutting")==xp+scaledXp(40),"tree logs did not award exactly four valid breaks");
        var drops=p.level().getEntitiesOfClass(net.minecraft.world.entity.item.ItemEntity.class,new net.minecraft.world.phys.AABB(root).inflate(6));
        int logs=drops.stream().filter(e->e.getItem().is(Items.OAK_LOG)).mapToInt(e->e.getItem().getCount()).sum();
        h.assertTrue(logs==8,"Golden Harvest did not yield exactly double logs: "+logs);
        try{Field field=ProgressionMod.class.getDeclaredField("groves");field.setAccessible(true);GroveStore data=(GroveStore)field.get(null);
            GroveStore.Node node=data.at(p.level(),root);h.assertTrue(node!=null&&node.readyAt>System.currentTimeMillis(),"regrowth cooldown not persisted");
            node.readyAt=System.currentTimeMillis()-1;data.tick(p.level().getServer());
            h.assertTrue(p.level().getBlockState(root).is(Blocks.OAK_LOG)&&node.readyAt==0,"registered tree did not regrow");
        }catch(Exception e){throw new IllegalStateException(e);}
        h.succeed();
    }
    @GameTest public void saplingPlantingAndGrowthDenied(GameTestHelper h){
        ServerPlayer p=player(h);h.setBlock(3,1,2,Blocks.DIRT);BlockPos soil=h.absolutePos(new BlockPos(3,1,2));
        h.assertTrue(ProgressionMod.blockPlanting(p,p.level(),soil.above(),Blocks.OAK_SAPLING.defaultBlockState()),"sapling placement not gated");
        h.setBlock(3,2,2,Blocks.OAK_SAPLING);BlockPos sapling=soil.above();
        ((net.minecraft.world.level.block.SaplingBlock)Blocks.OAK_SAPLING).advanceTree(p.level(),sapling,p.level().getBlockState(sapling),p.level().getRandom());
        h.assertTrue(p.level().getBlockState(sapling).is(Blocks.OAK_SAPLING),"sapling growth was not prevented");h.succeed();
    }
    @GameTest public void swipeDropsVictimsHeldItemWithDurabilityCost(GameTestHelper h){
        ServerPlayer p=player(h);level(p,Skill.ATTACK,30);
        LivingEntity target=h.spawnWithNoFreeWill(EntityTypes.ZOMBIE,3,2,3);
        target.setItemInHand(InteractionHand.MAIN_HAND,new ItemStack(Items.WOODEN_SWORD));
        ItemStack gold=new ItemStack(Items.GOLDEN_SWORD);
        p.setItemInHand(InteractionHand.MAIN_HAND,gold);p.setShiftKeyDown(true);charged(p);
        float before=target.getHealth();p.attack(target);
        h.assertTrue(target.isAlive()&&target.getHealth()<before,"gold swipe must perform a real successful hit");
        h.assertTrue(target.getMainHandItem().isEmpty(),"gold swipe did not disarm");
        h.assertTrue(gold.getDamageValue()>=GOLD_SWIPE_COST,"gold swipe missing heavy durability cost");
        h.succeed();
    }
}
