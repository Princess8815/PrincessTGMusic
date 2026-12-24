package com.ptg.progression;
import net.minecraft.commands.arguments.StringArgument;
import com.mojang.brigadier.context.CommandContext;
import com.mojang.brigadier.exceptions.CommandSyntaxException;
import net.fabricmc.api.DedicatedServerModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.event.player.PlayerBlockBreakEvents;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.fabricmc.fabric.api.event.player.UseItemCallback;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.damagesource.DamageTypes;
import net.fabricmc.fabric.api.entity.event.v1.ServerLivingEntityEvents;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.commands.arguments.EntityArgument;
import net.minecraft.commands.arguments.coordinates.BlockPosArgument;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.commands.CommandPermissionLevels;
import net.minecraft.tags.BlockTags;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.monster.Enemy;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.ai.attributes.AttributeInstance;
import net.minecraft.world.entity.ai.attributes.AttributeModifier;
import net.minecraft.resources.Identifier;
import net.fabricmc.fabric.api.entity.event.v1.ServerPlayerEvents;
import net.fabricmc.fabric.api.entity.event.v1.ServerEntityLevelChangeEvents;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.GameType;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.storage.LevelResource;
import java.io.IOException;
import java.util.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import static com.ptg.progression.SkillRules.*;

public final class ProgressionMod implements DedicatedServerModInitializer {
    private static final Logger LOG=LoggerFactory.getLogger("PrincessTG Survival Progression");
    private static ProgressStore store;
    private static GroveStore groves;
    private static int ticks;
    private static final Identifier HEALTH_ID=Identifier.fromNamespaceAndPath("ptg_survival_progression","health_training");
    private static final Identifier STRENGTH_ID=Identifier.fromNamespaceAndPath("ptg_survival_progression","strength_training");
    private static final Map<LivingEntity,Integer> combatBudget=new WeakHashMap<>();
    private record Attempt(long packed,Skill skill,int xp) {}
    private static final Map<UUID,Attempt> attempts=new HashMap<>();
    public static boolean inSurvival(Level level){var d=level.dimension();return d.equals(Level.OVERWORLD)||d.equals(Level.NETHER)||d.equals(Level.END)||d.identifier().toString().equals("ptg:claims")||d.identifier().toString().equals("ptg:houses");}
    private static String dimensionId(Level level){return level.dimension().equals(Level.NETHER)?"nether":level.dimension().equals(Level.END)?"end":level.dimension().equals(Level.OVERWORLD)?"overworld":level.dimension().identifier().toString();}
    public static boolean active(ServerPlayer player){return inSurvival(player.level())&&player.gameMode()==GameType.SURVIVAL;}
    public static int skillLevel(UUID id,String skill){
        try{return store==null?0:store.level(id,Skill.valueOf(skill.toUpperCase(Locale.ROOT)));}
        catch(IllegalArgumentException e){return 0;}
    }
    public static long skillXp(UUID id,String skill){
        try{return store==null?0:store.player(id).xp(Skill.valueOf(skill.toUpperCase(Locale.ROOT)));}
        catch(IllegalArgumentException e){return 0;}
    }
    public static int rangedRequirement(ItemStack item){return RangedGate.requirement(item);}
    public static boolean allowedRanged(ServerPlayer p,ItemStack item){return !active(p)||level(p,Skill.RANGED)>=rangedRequirement(item);}
    public static boolean allowedArmor(ServerPlayer p,ItemStack item){return !active(p)||level(p,Skill.DEFENCE)>=ArmorGate.requirement(item);}
    public static String combatStyle(UUID id){return (store==null?Skill.ATTACK:store.combatStyle(id)).name().toLowerCase(Locale.ROOT);}
    public static boolean setCombatStyle(UUID id,String style){
        if(store==null||style==null)return false;
        try{return store.setCombatStyle(id,Skill.valueOf(style.toUpperCase(Locale.ROOT)));}catch(IllegalArgumentException e){return false;}
    }
    public static float defend(ServerPlayer p,net.minecraft.world.damagesource.DamageSource source,float amount){
        if(store==null||!active(p)||!(source.getEntity() instanceof LivingEntity enemy)||!(enemy instanceof Enemy)||enemy.level()!=p.level()||!ClaimsBridge.allowed(p,p.level(),p.blockPosition()))return amount;
        return (float)(amount*(1d-defenceReduction(level(p,Skill.DEFENCE))));
    }
    /** Trusted server recipe/activation integration only. Caller must first complete a legitimate charged rune action. No client command exposes this hook. */
    public static boolean awardMagicXp(ServerPlayer p,int amount){
        if(p==null||store==null||!active(p)||amount<=0||amount>500||!p.level().getServer().isSameThread())return false;
        award(p,Skill.MAGIC,amount);return true;
    }
    private static int level(ServerPlayer p,Skill s){return store==null?0:store.level(p.getUUID(),s);}
    public static boolean allowedAttack(ServerPlayer p,Gear gear){
        return gear==null||canUse(gear,level(p,Skill.ATTACK));
    }
    public static void hint(ServerPlayer p,String text){p.sendOverlayMessage(Component.literal(text));}
    private static void award(ServerPlayer p,Skill skill,int amount){
        if(store==null||amount<=0)return;
        int before=level(p,skill);store.award(p.getUUID(),skill,amount);int after=level(p,skill);
        if(after>before){p.sendSystemMessage(Component.literal(cap(skill.name())+" reached level "+after+"!"));syncAttributes(p);}
    }
    public static void syncAttributes(ServerPlayer p){
        boolean enabled=store!=null&&active(p);
        int health=enabled?healthBonus(level(p,Skill.HEALTH)):0;
        int strength=enabled?strengthBonus(level(p,Skill.STRENGTH)):0;
        updateModifier(p.getAttribute(Attributes.MAX_HEALTH),HEALTH_ID,health);
        updateModifier(p.getAttribute(Attributes.ATTACK_DAMAGE),STRENGTH_ID,strength);
        if(p.getHealth()>p.getMaxHealth())p.setHealth(p.getMaxHealth());
    }
    private static void updateModifier(AttributeInstance attr,Identifier id,int bonus){
        if(attr==null)return;
        AttributeModifier old=attr.getModifier(id);
        if(old!=null&&old.amount()==bonus)return;
        if(old!=null)attr.removeModifier(id);
        if(bonus>0)attr.addTransientModifier(new AttributeModifier(id,bonus,AttributeModifier.Operation.ADD_VALUE));
    }
    private static boolean validHostileCombat(LivingEntity enemy,ServerPlayer p){
        return enemy instanceof Enemy&&enemy!=p&&active(p)&&enemy.level()==p.level()&&ClaimsBridge.allowed(p,p.level(),enemy.blockPosition());
    }
    private static Skill combatSkill(DamageSource damage,ServerPlayer p){
        if(damage.getEntity()!=p)return null;
        if(damage.is(DamageTypes.PLAYER_ATTACK)&&damage.getDirectEntity()==p)return store==null?Skill.ATTACK:store.combatStyle(p.getUUID());
        if(damage.is(DamageTypes.ARROW)||damage.is(DamageTypes.TRIDENT)||damage.is(DamageTypes.FIREWORKS))return Skill.RANGED;
        if(damage.is(DamageTypes.INDIRECT_MAGIC))return Skill.MAGIC;
        return null;
    }
    private static void combatXp(LivingEntity enemy,ServerPlayer p,Skill skill,int damage){
        int max=Math.max(1,Math.min(400,(int)Math.ceil(enemy.getMaxHealth()*2)));
        int used=combatBudget.getOrDefault(enemy,0),gain=Math.max(0,Math.min(max-used,damage));
        if(gain>0){combatBudget.put(enemy,used+gain);if(store!=null)award(p,skill,scaledXp(gain));}
    }
    private static String cap(String s){return s.substring(0,1)+s.substring(1).toLowerCase(Locale.ROOT);}
    private static void flush(){
        if(store==null)return;
        try{store.flush();}
        catch(IOException e){LOG.error("Survival progression save failed; will retry without replacing old save.",e);}
    }
    public static String blockPath(BlockState state){return BuiltInRegistries.BLOCK.getKey(state.getBlock()).getPath();}
    /** Fail closed origin lookup for authoritative cooperating server mods. */
    public static boolean isPlayerPlaced(ServerLevel level,BlockPos pos){return store==null||!inSurvival(level)||store.placed(dimensionId(level),pos.asLong());}
    /** Snapshot BEFORE a real vanilla break; the caller must still await the AFTER event. */
    public static boolean eligibleNaturalCopper(ServerPlayer player,ServerLevel level,BlockPos pos,BlockState state){
        String path=blockPath(state);
        if(!active(player)||player.level()!=level||(!path.equals("copper_ore")&&!path.equals("deepslate_copper_ore"))||isPlayerPlaced(level,pos)||!ClaimsBridge.allowed(player,level,pos))return false;
        return canHarvest(resource(path),RewardGear.read(player.getMainHandItem()),level(player,Skill.MINING),player.hasCorrectToolForDrops(state),false);
    }
    public static void recordPlacement(ServerLevel level,BlockPos pos,BlockState state){
        // Includes creative/admin placed blocks; no skill XP can be earned by
        // moving a natural resource into a player's inventory and re-placing it.
        if(store!=null&&inSurvival(level)&&resource(blockPath(state))!=null)store.markPlaced(dimensionId(level),pos.asLong());
    }

    @Override public void onInitializeServer(){
        ServerLifecycleEvents.SERVER_STARTED.register(server->{
            try{store=new ProgressStore(server.getWorldPath(LevelResource.ROOT).resolve("data").resolve("ptg_survival_progression.json"));
                groves=new GroveStore(server.getWorldPath(LevelResource.ROOT).resolve("data").resolve("ptg_survival_groves.json"));}
            catch(IOException e){store=null;groves=null;LOG.error("Progression save unavailable; gates fail closed until the existing file is repaired.",e);}
            ticks=0;attempts.clear();combatBudget.clear();
        });
        ServerTickEvents.END_SERVER_TICK.register(server->{for(ServerPlayer p:server.getPlayerList().getPlayers()){syncAttributes(p);ArmorGate.enforce(p);}if(++ticks%20==0&&groves!=null){try{groves.tick(server);}catch(IOException e){LOG.error("Grove regrowth save failed",e);}}if(ticks%200==0)flush();});
        ServerPlayerEvents.AFTER_RESPAWN.register((oldPlayer,newPlayer,alive)->syncAttributes(newPlayer));
        ServerEntityLevelChangeEvents.AFTER_PLAYER_CHANGE_LEVEL.register((player,origin,destination)->syncAttributes(player));
        ServerLifecycleEvents.SERVER_STOPPING.register(server->{flush();if(groves!=null)try{groves.flush();}catch(IOException e){LOG.error("Grove save failed",e);}attempts.clear();});
        ServerLifecycleEvents.SERVER_STOPPED.register(server->{store=null;groves=null;});

        PlayerBlockBreakEvents.BEFORE.register((world,raw,pos,state,blockEntity)->{
            if(!(raw instanceof ServerPlayer p)||!(world instanceof ServerLevel serverLevel)||!inSurvival(world))return true;
            attempts.remove(p.getUUID());
            Resource r=resource(blockPath(state));
            if(r==null||!active(p))return true;
            if(store==null){hint(p,"Skill progress unavailable. Try again later.");return false;}
            if(!ClaimsBridge.allowed(p,serverLevel,pos)){hint(p,"This resource is protected.");return false;}
            if(store.placed(dimensionId(world),pos.asLong()))return true; // no XP from placed resources
            if(r.skill()==Skill.WOODCUTTING&&!validTreeLog(serverLevel,pos,state)){hint(p,"Harvest trees only at registered woodcutting groves or your verified grown farm trees.");return false;}
            Gear gear=RewardGear.read(p.getMainHandItem());
            int skillLevel=level(p,r.skill());
            boolean correct=p.hasCorrectToolForDrops(state);
            if(!canHarvest(r,gear,skillLevel,correct,false)){
                if(skillLevel<r.level())hint(p,cap(r.skill().name())+" level "+r.level()+" required.");
                else if(gear!=null&&gear.kind().skill==r.skill()&&!canUse(gear,skillLevel))
                    hint(p,cap(r.skill().name())+" level "+gear.tier().required+" required for this tool.");
                else hint(p,"Use the appropriate unlocked "+(r.skill()==Skill.MINING?"pickaxe":"axe")+".");
                return false;
            }
            int xp=r.xp();
            if(r.skill()==Skill.WOODCUTTING&&(gear==null||gear.kind()!=Kind.AXE)){
                // Initial bare-hand oak gathering provides no arbitrary
                // weapon XP and only a small amount of Woodcutting.
                xp=2;
            }
            attempts.put(p.getUUID(),new Attempt(pos.asLong(),r.skill(),xp));
            return true;
        });
        PlayerBlockBreakEvents.CANCELED.register((world,raw,pos,state,blockEntity)->{
            if(raw instanceof ServerPlayer p)attempts.remove(p.getUUID());
        });
        PlayerBlockBreakEvents.AFTER.register((world,raw,pos,state,blockEntity)->{
            if(!(raw instanceof ServerPlayer p)||!inSurvival(world)||store==null)return;
            Attempt a=attempts.remove(p.getUUID());
            boolean wasPlaced=store.placed(dimensionId(world),pos.asLong());store.forgetPlaced(dimensionId(world),pos.asLong());
            if(!wasPlaced&&active(p)&&a!=null&&a.packed==pos.asLong()){
                award(p,a.skill,scaledXp(a.xp));
                if(a.skill==Skill.WOODCUTTING&&world instanceof ServerLevel sl){
                    if(FarmTreeBridge.grown(sl,pos))FarmTreeBridge.consume(sl,pos);
                    if(groves!=null)try{groves.finishIfEmpty(sl,pos);}catch(IOException e){LOG.error("Grove cooldown save failed",e);}
                }
            }
        });
        // Combat XP is awarded once per genuine hostile-mob death from a
        // direct melee attack, including fists. No PvP/armor stand boosting.
        ServerLivingEntityEvents.AFTER_DEATH.register((dead,damage)->{
            if(damage.getEntity() instanceof ServerPlayer p&&combatSkill(damage,p)!=null&&validHostileCombat(dead,p)){
                int max=Math.max(1,(int)dead.getMaxHealth());
                award(p,Skill.HEALTH,scaledXp(Math.min(60,10+max)));
                combatXp(dead,p,combatSkill(damage,p),4);
            }
            combatBudget.remove(dead);
        });
        ServerLivingEntityEvents.AFTER_DAMAGE.register((entity,damage,base,taken,blocked)->{
            if(!blocked&&taken>0&&damage.getEntity() instanceof ServerPlayer p&&combatSkill(damage,p)!=null&&validHostileCombat(entity,p))
                combatXp(entity,p,combatSkill(damage,p),Math.max(1,Math.min(12,(int)Math.ceil(taken))));
        });
        UseItemCallback.EVENT.register((raw,world,hand)->{
            if(!(raw instanceof ServerPlayer p)||!active(p))return InteractionResult.PASS;
            ItemStack item=p.getItemInHand(hand);
            if(!allowedArmor(p,item)){hint(p,"Defence level "+ArmorGate.requirement(item)+" required for that armour.");return InteractionResult.FAIL;}
            if(!allowedRanged(p,item)){hint(p,"Ranged level "+rangedRequirement(item)+" required for that equipment.");return InteractionResult.FAIL;}
            if(!RangedGate.allowedAmmo(p,item)){hint(p,"Ranged level too low for selected ammunition.");return InteractionResult.FAIL;}
            return InteractionResult.PASS;
        });
        UseBlockCallback.EVENT.register((raw,world,hand,hit)->{
            if(!(raw instanceof ServerPlayer p)||!(world instanceof ServerLevel sl)||!active(p))return InteractionResult.PASS;
            if(p.getItemInHand(hand).is(net.minecraft.world.item.Items.BONE_MEAL)&&isTreePlant(sl.getBlockState(hit.getBlockPos()))&&(!FarmTreeBridge.canGrow(sl,hit.getBlockPos())||!ClaimsBridge.allowed(p,sl,hit.getBlockPos()))){hint(p,"This tree is not an authorized planted tree in your own claim.");return InteractionResult.FAIL;}
            if(hand!=InteractionHand.MAIN_HAND||!p.isShiftKeyDown())return InteractionResult.PASS;
            Gear gear=RewardGear.read(p.getMainHandItem());
            if(gear==null||gear.tier()!=Tier.GOLD)return InteractionResult.PASS;
            BlockPos pos=hit.getBlockPos();
            Resource r=resource(blockPath(sl.getBlockState(pos)));
            if(gear.kind()==Kind.AXE&&r!=null&&r.skill()==Skill.WOODCUTTING)
                return goldenHarvest(p,sl,pos);
            if(gear.kind()==Kind.PICKAXE&&r!=null&&r.ordinaryMidas())
                return midas(p,sl,pos);
            return InteractionResult.PASS;
        });
        commands();
    }

    private static TreePlan.Point point(BlockPos p){return new TreePlan.Point(p.getX(),p.getY(),p.getZ());}
    private static BlockPos pos(TreePlan.Point p){return new BlockPos(p.x(),p.y(),p.z());}
    public static boolean isTreePlant(BlockState state){
        String path=blockPath(state);
        return path.endsWith("_sapling")||path.equals("mangrove_propagule")||path.equals("azalea")||path.equals("flowering_azalea")||path.equals("crimson_fungus")||path.equals("warped_fungus");
    }
    public static boolean blockPlanting(ServerPlayer player,ServerLevel level,BlockPos pos,BlockState state){
        return active(player)&&((isTreePlant(state)&&!FarmTreeBridge.canPlant(player,level,pos,state.getBlock()))||groves!=null&&groves.protectedPiece(level,pos));
    }
    public static boolean allowTreeGrowth(ServerLevel level,BlockPos pos){return !inSurvival(level)||FarmTreeBridge.canGrow(level,pos);}
    private static boolean validTreeLog(ServerLevel level,BlockPos pos,BlockState state){return (groves!=null&&groves.eligible(level,pos,state))||FarmTreeBridge.grown(level,pos);}
    public static boolean unregisterTree(ServerLevel level,BlockPos root){
        if(groves==null||!inSurvival(level))return false;
        try{return groves.unregister(level,root);}catch(IOException e){LOG.error("Unregister grove failed",e);return false;}
    }
    public static boolean registerTree(ServerLevel level,BlockPos start){
        if(groves==null||store==null||!inSurvival(level)||!level.hasChunkAt(start))return false;
        String tree=blockPath(level.getBlockState(start));Resource resource=resource(tree);
        if(!treeLog(tree)||resource==null)return false;
        TreePlan.Grid grid=new TreePlan.Grid(){
            public boolean loaded(TreePlan.Point p){return level.hasChunkAt(pos(p));}
            public boolean sameLog(TreePlan.Point p){return tree.equals(blockPath(level.getBlockState(pos(p))));}
            public boolean playerPlaced(TreePlan.Point p){return false;} // trusted operator can register newly built grove nodes
            public boolean permitted(TreePlan.Point p){return !groves.protectedPiece(level,pos(p));}
            public boolean leaves(TreePlan.Point p){BlockState s=level.getBlockState(pos(p));return s.is(BlockTags.LEAVES)||s.is(Blocks.NETHER_WART_BLOCK)||s.is(Blocks.WARPED_WART_BLOCK);}
            public boolean soil(TreePlan.Point p){String name=blockPath(level.getBlockState(pos(p)));return Set.of("dirt","grass_block","coarse_dirt","rooted_dirt","podzol","mycelium","mud","moss_block","pale_moss_block","crimson_nylium","warped_nylium","netherrack").contains(name);}
        };
        List<BlockPos> plan=TreePlan.collect(grid,point(start)).stream().map(ProgressionMod::pos).toList();
        if(plan.isEmpty())return false;
        try{
            if(!groves.register(level,start,plan,resource.level()))return false;
            for(BlockPos p:plan)store.forgetPlaced(dimensionId(level),p.asLong());
            store.flush();return true;
        }catch(IOException e){LOG.error("Register grove failed",e);return false;}
    }
    private static InteractionResult goldenHarvest(ServerPlayer player,ServerLevel level,BlockPos start){
        if(store==null||groves==null){hint(player,"Grove progress unavailable.");return InteractionResult.FAIL;}
        GroveStore.Node node=groves.at(level,start);Resource r=resource(blockPath(level.getBlockState(start)));
        int wc=level(player,Skill.WOODCUTTING);
        if(r==null||!validTreeLog(level,start,level.getBlockState(start))||wc<Math.max(Tier.GOLD.required,node==null?r.level():node.level)){
            hint(player,"Golden Harvest requires Woodcutting 30 and an eligible registered or verified farm tree.");return InteractionResult.FAIL;
        }
        List<BlockPos> plan=node==null?FarmTreeBridge.node(level,start):groves.remaining(level,node);
        if(plan.isEmpty()||plan.stream().anyMatch(p->store.placed(dimensionId(level),p.asLong())||!ClaimsBridge.allowed(player,level,p))){
            hint(player,"Golden Harvest needs one unobstructed, permitted registered tree.");return InteractionResult.FAIL;
        }
        ItemStack original=player.getMainHandItem();int broken=0;
        try{
            for(BlockPos target:plan){
                BlockState state=level.getBlockState(target);
                if(!validTreeLog(level,target,state)||!ClaimsBridge.allowed(player,level,target))break;
                ItemStack working=original.copy();working.setDamageValue(0);player.setItemInHand(InteractionHand.MAIN_HAND,working);
                if(!player.gameMode.destroyBlock(target)||level.getBlockState(target).is(state.getBlock()))break;
                broken++;
                // Normal native break already awards one drop and one XP event. Only the bonus log is additional.
                net.minecraft.world.level.block.Block.popResource(level,target,new ItemStack(state.getBlock().asItem()));
            }
        }finally{
            if(broken>0)original.shrink(1);player.setItemInHand(InteractionHand.MAIN_HAND,original);
        }
        if(broken>0){hint(player,"Golden Harvest: "+broken+" logs doubled. Your gold axe broke.");return InteractionResult.SUCCESS;}
        hint(player,"Golden Harvest was blocked; your axe was preserved.");return InteractionResult.FAIL;
    }

    private static InteractionResult midas(ServerPlayer player,ServerLevel level,BlockPos pos){
        if(store==null){hint(player,"Skill progress unavailable.");return InteractionResult.FAIL;}
        Resource r=resource(blockPath(level.getBlockState(pos)));
        long now=System.currentTimeMillis(),readyAt=store.player(player.getUUID()).midasReadyAt;
        if(!canMidas(r,store.placed(dimensionId(level),pos.asLong()),ClaimsBridge.allowed(player,level,pos),level(player,Skill.MINING),now,readyAt)
            ||level.getBlockEntity(pos)!=null||!level.getFluidState(pos).isEmpty()){
            if(now<readyAt)hint(player,"Midas Touch ready in "+Math.max(1,(readyAt-now+999)/1000)+"s.");
            else hint(player,"Midas Touch needs Mining 30 and natural, unprotected ordinary stone.");
            return InteractionResult.FAIL;
        }
        ItemStack pick=player.getMainHandItem();
        try{if(!store.reserveMidas(player.getUUID(),now))return InteractionResult.FAIL;}
        catch(IOException error){LOG.error("Could not persist Midas cooldown",error);hint(player,"Midas Touch unavailable; your tool is safe.");return InteractionResult.FAIL;}
        if(!ClaimsBridge.mutate(player,()->level.setBlockAndUpdate(pos,Blocks.GOLD_BLOCK.defaultBlockState()))){
            hint(player,"The block did not change; your pickaxe was preserved.");return InteractionResult.FAIL;
        }
        // One real gold block; no skill XP and no overflow/drop duplication.
        // The pick is consumed even from full durability; cooldown persists.
        pick.shrink(1);
        hint(player,"Midas Touch: gold block formed. Your pickaxe broke.");
        return InteractionResult.SUCCESS;
    }

    public static boolean canGoldSwipe(ServerPlayer player,LivingEntity target,ItemStack weapon,Gear gear){
        return gear!=null&&gear.kind()==Kind.SWORD&&gear.tier()==Tier.GOLD&&player.isShiftKeyDown()
            &&player.getAttackStrengthScale(0.5f)>=0.9f
            &&weapon.getMaxDamage()-weapon.getDamageValue()>GOLD_SWIPE_COST
            &&!target.getMainHandItem().isEmpty()&&target.isAlive()&&target.level()==player.level()
            &&(!(target instanceof ServerPlayer other)||other.gameMode()==GameType.SURVIVAL)
            &&ClaimsBridge.allowed(player,player.level(),target.blockPosition());
    }
    public static void finishGoldSwipe(ServerPlayer player,LivingEntity victim,ItemStack original){
        if(!victim.isAlive()||victim.getMainHandItem().isEmpty()||player.getMainHandItem()!=original||original.isEmpty())return;
        ItemStack disarmed=victim.getMainHandItem().copy();
        if(victim.spawnAtLocation(player.level(),disarmed)==null)return;
        victim.setItemInHand(InteractionHand.MAIN_HAND,ItemStack.EMPTY);
        int newDamage=original.getDamageValue()+GOLD_SWIPE_COST;
        if(newDamage>=original.getMaxDamage())original.shrink(1);
        else original.setDamageValue(newDamage);
        hint(player,"Gold Swipe: disarmed! The dropped item can be recovered.");
    }
    private static void commands(){
        CommandRegistrationCallback.EVENT.register((dispatcher,registry,environment)->{
            if(environment==Commands.CommandSelection.INTEGRATED)return;
            dispatcher.register(Commands.literal("skills").executes(ProgressionMod::show)
                .then(Commands.literal("style").then(Commands.argument("style",StringArgument.word()).executes(ProgressionMod::selectStyle))));
            dispatcher.register(Commands.literal("ptgskills").executes(ProgressionMod::show)
              .then(Commands.literal("registertree").requires(Commands.hasPermission(CommandPermissionLevels.LEVEL_ADMINS)).then(Commands.argument("pos",BlockPosArgument.blockPos()).executes(c->groveCommand(c,true))))
              .then(Commands.literal("unregistertree").requires(Commands.hasPermission(CommandPermissionLevels.LEVEL_ADMINS)).then(Commands.argument("pos",BlockPosArgument.blockPos()).executes(c->groveCommand(c,false))))
              .then(Commands.literal("grant").requires(Commands.hasPermission(CommandPermissionLevels.LEVEL_ADMINS))
                .then(Commands.argument("player",EntityArgument.player())
                  .then(Commands.argument("tier",StringArgument.word())
                    .then(Commands.argument("kind",StringArgument.word()).executes(ProgressionMod::grant))))));
        });
    }
    private static int show(CommandContext<CommandSourceStack> context) throws CommandSyntaxException {
        ServerPlayer p=context.getSource().getPlayerOrException();
        if(store==null){context.getSource().sendFailure(Component.literal("Skill progress unavailable."));return 0;}
        p.sendSystemMessage(Component.literal("PrincessTG Survival skills"));
        for(Skill skill:Skill.values()){
            long xp=store.player(p.getUUID()).xp(skill);int lvl=level(p,skill);
            p.sendSystemMessage(Component.literal(cap(skill.name())+" "+lvl+"/120 · "+xp+" XP"+(lvl==MAX_LEVEL?" · MAX":" · next: "+threshold(lvl+1))));
        }
        p.sendSystemMessage(Component.literal("Attack: select /skills style attack; successful hostile melee hits train that skill. Weapons unlock at 1/5/10/20/25/30/45/50/65/70/85/90/99/120. Woodcutting: chop natural logs; Mining: mine natural rocks/ores with the right tool."));
        p.sendSystemMessage(Component.literal("Health: hostile combat kills; begins at 10, +half-heart every 6 levels after 10. Strength: choose strength style, +1 damage every 12 levels after 1. Defence: choose defence style, up to 30% hostile attack reduction at 120."));
        p.sendSystemMessage(Component.literal("Ranged: accurate ranged hits; Magic: successful spells. Current melee XP style: "+cap(combatStyle(p.getUUID()))+". All skills use RuneScape XP thresholds. Gold sword: sneak + full-charge hit. Gold axe: Golden Harvest, sneak + use registered tree. Gold pickaxe: sneak + use natural stone."));
        return 1;
    }
    private static int groveCommand(CommandContext<CommandSourceStack> c,boolean add)throws CommandSyntaxException{
        BlockPos pos=BlockPosArgument.getBlockPos(c,"pos");ServerLevel level=c.getSource().getLevel();
        boolean ok=add?registerTree(level,pos):unregisterTree(level,pos);
        if(!ok){c.getSource().sendFailure(Component.literal("Tree node operation failed; ensure a loaded complete isolated tree."));return 0;}
        c.getSource().sendSuccess(()->Component.literal(add?"Tree node registered.":"Tree node unregistered."),true);return 1;
    }
    private static int selectStyle(CommandContext<CommandSourceStack> context)throws CommandSyntaxException{
        ServerPlayer player=context.getSource().getPlayerOrException();String style=StringArgument.getString(context,"style");
        if(!setCombatStyle(player.getUUID(),style)){context.getSource().sendFailure(Component.literal("Choose attack, strength or defence."));return 0;}
        player.sendSystemMessage(Component.literal("Combat XP training: "+cap(combatStyle(player.getUUID()))));return 1;
    }
    private static int grant(CommandContext<CommandSourceStack> context) throws CommandSyntaxException {
        ServerPlayer player=EntityArgument.getPlayer(context,"player");
        try{
            Tier t=Tier.valueOf(StringArgument.getString(context,"tier").toUpperCase(Locale.ROOT));
            Kind k=Kind.valueOf(StringArgument.getString(context,"kind").toUpperCase(Locale.ROOT));
            ItemStack stack=RewardGear.reward(t,k);
            if(!player.getInventory().add(stack)){context.getSource().sendFailure(Component.literal("Target inventory is full. No item delivered."));return 0;}
            context.getSource().sendSuccess(()->Component.literal("Granted "+t.label+" "+cap(k.name())+" to "+player.getName().getString()+"."),true);
            return 1;
        }catch(IllegalArgumentException ignored){
            context.getSource().sendFailure(Component.literal("Reward tier: emerald, obsidian, titans, god; kind: sword, axe, pickaxe."));return 0;
        }
    }
}
