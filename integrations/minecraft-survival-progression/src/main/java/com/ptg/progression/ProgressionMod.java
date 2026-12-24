package com.ptg.progression;
import com.mojang.brigadier.arguments.StringArgumentType;
import com.mojang.brigadier.context.CommandContext;
import com.mojang.brigadier.exceptions.CommandSyntaxException;
import net.fabricmc.api.DedicatedServerModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.event.player.PlayerBlockBreakEvents;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.fabricmc.fabric.api.entity.event.v1.ServerLivingEntityEvents;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.commands.arguments.EntityArgument;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.permissions.Permissions;
import net.minecraft.tags.BlockTags;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.monster.Enemy;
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
    private static int ticks;
    private record Attempt(long packed,Skill skill,int xp) {}
    private static final Map<UUID,Attempt> attempts=new HashMap<>();
    public static boolean inOverworld(Level level){return level.dimension().equals(Level.OVERWORLD);}
    public static boolean active(ServerPlayer player){return inOverworld(player.level())&&player.gameMode()==GameType.SURVIVAL;}
    public static int skillLevel(UUID id,String skill){
        try{return store==null?0:store.level(id,Skill.valueOf(skill.toUpperCase(Locale.ROOT)));}
        catch(IllegalArgumentException e){return 0;}
    }
    public static long skillXp(UUID id,String skill){
        try{return store==null?0:store.player(id).xp(Skill.valueOf(skill.toUpperCase(Locale.ROOT)));}
        catch(IllegalArgumentException e){return 0;}
    }
    private static int level(ServerPlayer p,Skill s){return store==null?0:store.level(p.getUUID(),s);}
    public static boolean allowedAttack(ServerPlayer p,Gear gear){
        return gear==null||canUse(gear,level(p,Skill.ATTACK));
    }
    public static void hint(ServerPlayer p,String text){p.sendOverlayMessage(Component.literal(text));}
    private static void award(ServerPlayer p,Skill skill,int amount){
        if(store==null||amount<=0)return;
        int before=level(p,skill);store.award(p.getUUID(),skill,amount);int after=level(p,skill);
        if(after>before)p.sendSystemMessage(Component.literal(cap(skill.name())+" reached level "+after+"!"));
    }
    private static String cap(String s){return s.substring(0,1)+s.substring(1).toLowerCase(Locale.ROOT);}
    private static void flush(){
        if(store==null)return;
        try{store.flush();}
        catch(IOException e){LOG.error("Survival progression save failed; will retry without replacing old save.",e);}
    }
    public static String blockPath(BlockState state){return BuiltInRegistries.BLOCK.getKey(state.getBlock()).getPath();}
    public static void recordPlacement(ServerLevel level,BlockPos pos,BlockState state){
        // Includes creative/admin placed blocks; no skill XP can be earned by
        // moving a natural resource into a player's inventory and re-placing it.
        if(store!=null&&inOverworld(level)&&resource(blockPath(state))!=null)store.markPlaced(pos.asLong());
    }

    @Override public void onInitializeServer(){
        ServerLifecycleEvents.SERVER_STARTED.register(server->{
            try{store=new ProgressStore(server.getWorldPath(LevelResource.ROOT).resolve("data").resolve("ptg_survival_progression.json"));}
            catch(IOException e){store=null;LOG.error("Progression save unavailable; gates fail closed until the existing file is repaired.",e);}
            ticks=0;attempts.clear();
        });
        ServerTickEvents.END_SERVER_TICK.register(server->{if(++ticks%200==0)flush();});
        ServerLifecycleEvents.SERVER_STOPPING.register(server->{flush();attempts.clear();});
        ServerLifecycleEvents.SERVER_STOPPED.register(server->store=null);

        PlayerBlockBreakEvents.BEFORE.register((world,raw,pos,state,blockEntity)->{
            if(!(raw instanceof ServerPlayer p)||!(world instanceof ServerLevel serverLevel)||!inOverworld(world))return true;
            attempts.remove(p.getUUID());
            Resource r=resource(blockPath(state));
            if(r==null||!active(p))return true;
            if(store==null){hint(p,"Skill progress unavailable. Try again later.");return false;}
            if(store.placed(pos.asLong()))return true; // no XP from placed resources
            if(!ClaimsBridge.allowed(p,serverLevel,pos)){hint(p,"This resource is protected.");return false;}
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
            if(!(raw instanceof ServerPlayer p)||!inOverworld(world)||store==null)return;
            Attempt a=attempts.remove(p.getUUID());
            boolean wasPlaced=store.placed(pos.asLong());store.forgetPlaced(pos.asLong());
            if(!wasPlaced&&active(p)&&a!=null&&a.packed==pos.asLong())award(p,a.skill,a.xp);
        });
        // Combat XP is awarded once per genuine hostile-mob death from a
        // direct melee attack, including fists. No PvP/armor stand boosting.
        ServerLivingEntityEvents.AFTER_DEATH.register((dead,damage)->{
            if(dead instanceof Enemy&&damage.getEntity() instanceof ServerPlayer p
                &&damage.getDirectEntity()==p&&active(p)&&dead.level()==p.level()){
                award(p,Skill.ATTACK,Math.min(150,20+Math.max(1,(int)dead.getMaxHealth())));
            }
        });
        UseBlockCallback.EVENT.register((raw,world,hand,hit)->{
            if(!(raw instanceof ServerPlayer p)||!(world instanceof ServerLevel sl)||!active(p)
                ||hand!=InteractionHand.MAIN_HAND||!p.isShiftKeyDown())return InteractionResult.PASS;
            Gear gear=RewardGear.read(p.getMainHandItem());
            if(gear==null||gear.tier()!=Tier.GOLD)return InteractionResult.PASS;
            BlockPos pos=hit.getBlockPos();
            Resource r=resource(blockPath(sl.getBlockState(pos)));
            if(gear.kind()==Kind.AXE&&r!=null&&r.skill()==Skill.WOODCUTTING)
                return fellTree(p,sl,pos);
            if(gear.kind()==Kind.PICKAXE&&r!=null&&r.ordinaryMidas())
                return midas(p,sl,pos);
            return InteractionResult.PASS;
        });
        commands();
    }

    private static TreePlan.Point point(BlockPos p){return new TreePlan.Point(p.getX(),p.getY(),p.getZ());}
    private static BlockPos pos(TreePlan.Point p){return new BlockPos(p.x(),p.y(),p.z());}
    private static InteractionResult fellTree(ServerPlayer player,ServerLevel level,BlockPos start){
        if(store==null){hint(player,"Skill progress unavailable.");return InteractionResult.FAIL;}
        String tree=blockPath(level.getBlockState(start));Resource r=resource(tree);
        int wc=level(player,Skill.WOODCUTTING);
        if(!treeLog(tree)||r==null||wc<Math.max(Tier.GOLD.required,r.level())){
            hint(player,"Gold Tree Feller requires Woodcutting "+Math.max(Tier.GOLD.required,r==null?1:r.level())+" and a natural tree.");
            return InteractionResult.FAIL;
        }
        TreePlan.Grid grid=new TreePlan.Grid(){
            public boolean loaded(TreePlan.Point p){return level.hasChunkAt(pos(p));}
            public boolean sameLog(TreePlan.Point p){return tree.equals(blockPath(level.getBlockState(pos(p))));}
            public boolean playerPlaced(TreePlan.Point p){return store.placed(pos(p).asLong());}
            public boolean permitted(TreePlan.Point p){return ClaimsBridge.allowed(player,level,pos(p));}
            public boolean leaves(TreePlan.Point p){BlockState s=level.getBlockState(pos(p));return s.is(BlockTags.LEAVES)||s.is(Blocks.NETHER_WART_BLOCK)||s.is(Blocks.WARPED_WART_BLOCK);}
            public boolean soil(TreePlan.Point p){
                String name=blockPath(level.getBlockState(pos(p)));
                return Set.of("dirt","grass_block","coarse_dirt","rooted_dirt","podzol","mycelium","mud","moss_block","pale_moss_block","crimson_nylium","warped_nylium","netherrack").contains(name);
            }
        };
        List<TreePlan.Point> plan=TreePlan.collect(grid,point(start));
        if(plan.isEmpty()){hint(player,"Tree Feller needs one complete, natural, unprotected tree.");return InteractionResult.FAIL;}
        ItemStack original=player.getMainHandItem();
        int broken=0;
        try{
            for(TreePlan.Point p:plan){
                BlockPos target=pos(p);
                if(!grid.sameLog(p)||grid.playerPlaced(p)||!grid.permitted(p))break;
                // Vanilla drop rules, Fabric break listeners and each block's
                // protection remain intact. A working copy prevents the
                // flimsy axe breaking halfway; the one real axe is consumed
                // once for the whole successful special.
                ItemStack working=original.copy();working.setDamageValue(0);
                player.setItemInHand(InteractionHand.MAIN_HAND,working);
                if(!player.gameMode.destroyBlock(target)||grid.sameLog(p))break;
                broken++;
            }
        }finally{
            if(broken>0)original.shrink(1);
            player.setItemInHand(InteractionHand.MAIN_HAND,original);
        }
        if(broken>0){hint(player,"Tree Feller: "+broken+" logs. Your gold axe broke.");return InteractionResult.SUCCESS;}
        hint(player,"Tree Feller was blocked; your axe was preserved.");return InteractionResult.FAIL;
    }

    private static InteractionResult midas(ServerPlayer player,ServerLevel level,BlockPos pos){
        if(store==null){hint(player,"Skill progress unavailable.");return InteractionResult.FAIL;}
        Resource r=resource(blockPath(level.getBlockState(pos)));
        long now=System.currentTimeMillis(),readyAt=store.player(player.getUUID()).midasReadyAt;
        if(!canMidas(r,store.placed(pos.asLong()),ClaimsBridge.allowed(player,level,pos),level(player,Skill.MINING),now,readyAt)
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
            if(!environment.includeDedicated)return;
            dispatcher.register(Commands.literal("skills").executes(ProgressionMod::show));
            dispatcher.register(Commands.literal("ptgskills").executes(ProgressionMod::show)
              .then(Commands.literal("grant").requires(source->source.permissions().hasPermission(Permissions.COMMANDS_ADMIN))
                .then(Commands.argument("player",EntityArgument.player())
                  .then(Commands.argument("tier",StringArgumentType.word())
                    .then(Commands.argument("kind",StringArgumentType.word()).executes(ProgressionMod::grant))))));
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
        p.sendSystemMessage(Component.literal("Gold sword: sneak + full-charge hit. Gold axe/pickaxe: sneak + use targeted natural resource."));
        return 1;
    }
    private static int grant(CommandContext<CommandSourceStack> context) throws CommandSyntaxException {
        ServerPlayer player=EntityArgument.getPlayer(context,"player");
        try{
            Tier t=Tier.valueOf(StringArgumentType.getString(context,"tier").toUpperCase(Locale.ROOT));
            Kind k=Kind.valueOf(StringArgumentType.getString(context,"kind").toUpperCase(Locale.ROOT));
            ItemStack stack=RewardGear.reward(t,k);
            if(!player.getInventory().add(stack)){context.getSource().sendFailure(Component.literal("Target inventory is full. No item delivered."));return 0;}
            context.getSource().sendSuccess(()->Component.literal("Granted "+t.label+" "+cap(k.name())+" to "+player.getName().getString()+"."),true);
            return 1;
        }catch(IllegalArgumentException ignored){
            context.getSource().sendFailure(Component.literal("Reward tier: emerald, obsidian, titans, god; kind: sword, axe, pickaxe."));return 0;
        }
    }
}
