package com.ptg.prayer;
import com.mojang.brigadier.exceptions.CommandSyntaxException;
import net.fabricmc.api.DedicatedServerModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents;
import net.minecraft.nbt.NbtIo;
import net.minecraft.nbt.NbtAccounter;
import java.nio.file.Files;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.fabricmc.fabric.api.event.player.UseItemCallback;
import net.fabricmc.fabric.api.event.player.PlayerBlockBreakEvents;
import net.minecraft.commands.Commands;
import net.minecraft.commands.CommandPermissionLevels;
import net.minecraft.commands.arguments.coordinates.BlockPosArgument;
import net.minecraft.core.BlockPos;
import net.minecraft.core.component.DataComponents;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.*;
import net.minecraft.server.MinecraftServer;
import net.minecraft.world.*;
import net.minecraft.world.damagesource.*;
import net.minecraft.world.entity.*;
import net.minecraft.world.entity.monster.Enemy;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.item.*;
import net.minecraft.world.item.component.CustomData;
import net.minecraft.world.item.component.ItemLore;
import net.minecraft.world.level.*;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.storage.LevelResource;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.SimpleMenuProvider;
import com.ptg.prayer.mixin.PlayerSaveInvoker;
import org.slf4j.*;
import java.io.IOException;
import java.util.*;
import static com.ptg.prayer.PrayerRules.*;

public final class PrayerMod implements DedicatedServerModInitializer {
 static final Logger LOG=LoggerFactory.getLogger("PrincessTG Prayer");static PrayerStore store;static long ticks=0;
 static final Map<UUID,Long> toggles=new HashMap<>(),altars=new HashMap<>();
 public static boolean survival(Level world){String id=world.dimension().identifier().toString();return Set.of("minecraft:overworld","minecraft:the_nether","minecraft:the_end","ptg:claims","ptg:houses").contains(id);}
 public static boolean active(ServerPlayer player){return player!=null&&survival(player.level())&&player.gameMode()==GameType.SURVIVAL;}
 static boolean save(){if(store==null)return false;try{store.save();return true;}catch(IOException e){LOG.error("Prayer ledger save failed; disabling Prayer until restart",e);store=null;return false;}}
 static PrayerStore.PlayerState state(UUID id){return store==null?null:store.get(id);}
 public static long prayerXp(UUID id){var s=state(id);return s==null?0:s.xp;}
 public static int prayerLevel(UUID id){return store==null?0:level(prayerXp(id));}
 public static int prayerPoints(UUID id){var s=state(id);return s==null?0:s.points;}
 static Prayer selected(PrayerStore.PlayerState x){if(x==null||x.points<=0)return null;try{Prayer v=Prayer.valueOf(x.prayer);return level(x.xp)>=v.required?v:null;}catch(IllegalArgumentException e){return null;}}
 public static String activePrayer(UUID id){Prayer v=selected(state(id));return v==null?"None":v.label;}
 public static boolean toggle(ServerPlayer p,String id){if(store==null||!active(p)||ticks<toggles.getOrDefault(p.getUUID(),0L))return false;
  PrayerStore.PlayerState x=state(p.getUUID());Prayer v=null;if(id!=null&&!id.equalsIgnoreCase("off"))try{v=Prayer.valueOf(id.toUpperCase(Locale.ROOT));}catch(IllegalArgumentException e){return false;}
  if(v!=null&&(x.points==0||level(x.xp)<v.required))return false;
  String next=v==null||v==selected(x)?"":v.name();
  // Preserve accumulated drain when changing prayer, so switching cannot reset point cost.
  if(!next.isEmpty()&&x.prayer.isEmpty()){if(x.points<=0)return false;x.drain=Math.max(0,x.drain);}
  x.prayer=next;toggles.put(p.getUUID(),ticks+20);return save();
 }
 static void tick(MinecraftServer server){ticks++;
  if(store==null)return;
  boolean changed=false;for(ServerPlayer p:server.getPlayerList().getPlayers())changed|=tickPlayer(p);
  if(changed||ticks%200==0)save();
 }
 static boolean tickPlayer(ServerPlayer p){PrayerStore.PlayerState x=state(p.getUUID());Prayer v=selected(x);if(v==null)return false;
  if(!active(p)||!p.isAlive()){x.prayer="";return true;}
  boolean changed=false;x.drain++;if(x.drain>=v.drainTicks){x.drain=0;x.points--;changed=true;if(x.points<=0){x.points=0;x.prayer="";p.sendSystemMessage(Component.literal("Prayer points depleted."));return true;}}
  if(v.heal){if(++x.heal>=200){x.heal=0;if(p.getHealth()<p.getMaxHealth())p.heal(1f);changed=true;}}else x.heal=0;
  return changed;
 }
 public static ItemStack boneStack(Bone b){ItemStack item=new ItemStack(Items.BONE);CompoundTag tag=new CompoundTag();tag.putString("ptg_prayer_bone",b.name());
  item.set(DataComponents.CUSTOM_DATA,CustomData.of(tag));item.set(DataComponents.CUSTOM_NAME,Component.literal(b.label));item.set(DataComponents.LORE,new ItemLore(List.of(Component.literal("Bury: +"+b.xp+" Prayer XP"))));return item;}
 public static Bone identify(ItemStack stack){if(!stack.is(Items.BONE))return null;CustomData data=stack.get(DataComponents.CUSTOM_DATA);if(data==null)return null;try{return Bone.valueOf(data.copyTag().getStringOr("ptg_prayer_bone",""));}catch(IllegalArgumentException e){return null;}}
 static boolean claimsAllowed(ServerPlayer p,ServerLevel level,BlockPos pos){try{return Boolean.TRUE.equals(Class.forName("com.ptg.construction.Claims").getMethod("allowed",ServerPlayer.class,ServerLevel.class,BlockPos.class).invoke(null,p,level,pos));}catch(ClassNotFoundException e){return true;}catch(ReflectiveOperationException|LinkageError|RuntimeException e){return false;}}
 public static boolean qualifyingMob(LivingEntity victim,DamageSource source){
  if(victim instanceof ServerPlayer||!(victim.level() instanceof ServerLevel world)||!survival(world)||!world.getGameRules().get(net.minecraft.world.level.gamerules.GameRules.MOB_DROPS))return false;
  if(victim.entityTags().stream().anyMatch(t->t.equals("ptg_prayer_no_bones")||t.equals("ptg_summoning_familiar")||t.startsWith("ptg_tutorial_")))return false;
  return source.getEntity() instanceof ServerPlayer p&&active(p)&&p.level()==world&&claimsAllowed(p,world,victim.blockPosition())&&bone(BuiltInRegistries.ENTITY_TYPE.getKey(victim.getType()).getPath())!=null;
 }
 public static boolean dropBone(LivingEntity victim,ServerLevel level,DamageSource source){
  if(!qualifyingMob(victim,source)||victim.entityTags().contains("ptg_prayer_dropped"))return false;
  Bone b=bone(BuiltInRegistries.ENTITY_TYPE.getKey(victim.getType()).getPath());if(b==null)return false;
  victim.addTag("ptg_prayer_dropped");ItemEntity entity=new ItemEntity(level,victim.getX(),victim.getY()+.2,victim.getZ(),boneStack(b));entity.setDefaultPickUpDelay();return level.addFreshEntity(entity);
 }
 static final String DEBIT_PREFIX="ptg_prayer_debit_";
 static void clearDebitMarkers(ServerPlayer p){for(String t:new ArrayList<>(p.entityTags()))if(t.startsWith(DEBIT_PREFIX))p.removeTag(t);}
 static void applyXp(PrayerStore.PlayerState x,int amount){int old=level(x.xp);x.xp=award(x.xp,amount);x.points=Math.min(level(x.xp),x.points+level(x.xp)-old);}
 static void recover(ServerPlayer p){if(store==null)return;var x=state(p.getUUID());if(x.pendingId!=null&&!x.pendingId.isEmpty()){if(p.entityTags().contains(DEBIT_PREFIX+x.pendingId))applyXp(x,x.pendingBoneXp);x.pendingId="";x.pendingBoneXp=0;if(!save()){p.connection.disconnect(Component.literal("Prayer recovery awaiting storage. Rejoin after staff repair."));return;}}clearDebitMarkers(p);}
 public static boolean bury(ServerPlayer p,InteractionHand hand){if(!active(p)||store==null)return false;ItemStack item=p.getItemInHand(hand);Bone b=identify(item);if(b==null)return false;
  PrayerStore.PlayerState x=state(p.getUUID());if(!x.pendingId.isEmpty()||x.xp>=threshold(120))return false;
  boolean connected=p.level().getServer().getPlayerList().getPlayers().contains(p);
  if(connected){
   String id=UUID.randomUUID().toString();x.pendingId=id;x.pendingBoneXp=b.xp;if(!save())return false;
   clearDebitMarkers(p);String marker=DEBIT_PREFIX+id;if(!p.addTag(marker)){x.pendingId="";x.pendingBoneXp=0;save();return false;}
   ItemStack previous=item.copy();item.shrink(1);
   try{
    ((PlayerSaveInvoker)p.level().getServer().getPlayerList()).ptg$save(p);
    var file=p.level().getServer().getWorldPath(LevelResource.PLAYER_DATA_DIR).resolve(p.getUUID()+".dat");boolean persisted=false;
    if(Files.isRegularFile(file)){var tags=NbtIo.readCompressed(file,NbtAccounter.create(32L*1024*1024)).getListOrEmpty("Tags");for(int i=0;i<tags.size();i++)if(tags.getStringOr(i,"").equals(marker))persisted=true;}
    if(!persisted){p.setItemInHand(hand,previous);p.removeTag(marker);((PlayerSaveInvoker)p.level().getServer().getPlayerList()).ptg$save(p);x.pendingId="";x.pendingBoneXp=0;save();return false;}
    applyXp(x,b.xp);x.pendingId="";x.pendingBoneXp=0;if(!save()){p.connection.disconnect(Component.literal("Prayer burial awaiting safe recovery. Rejoin after staff repair."));return false;}p.removeTag(marker);
   }catch(IOException|RuntimeException error){LOG.error("Prayer debit awaiting recovery",error);p.connection.disconnect(Component.literal("Prayer burial awaiting safe recovery. Rejoin to finish."));return false;}
  }else{item.shrink(1);applyXp(x,b.xp);if(!save())return false;}
  p.sendSystemMessage(Component.literal("Buried "+b.label+" · +"+b.xp+" Prayer XP · Level "+level(x.xp)));return true;
 }
 public static Style style(DamageSource source){if(source.is(DamageTypes.PLAYER_ATTACK)||source.is(DamageTypes.MOB_ATTACK)||source.is(DamageTypes.MOB_ATTACK_NO_AGGRO))return Style.MELEE;
  if(source.is(DamageTypes.ARROW)||source.is(DamageTypes.TRIDENT)||source.is(DamageTypes.FIREWORKS))return Style.RANGED;
  if(source.is(DamageTypes.MAGIC)||source.is(DamageTypes.INDIRECT_MAGIC)||source.is(DamageTypes.SONIC_BOOM))return Style.MAGIC;
  return Style.OTHER;}
 public static float adjustDamage(LivingEntity victim,ServerLevel world,DamageSource source,float amount){
  if(store==null||amount<=0||!survival(world)||victim.level()!=world)return amount;
  Entity attacker=source.getEntity();Style style=style(source);
  if(victim instanceof ServerPlayer p&&active(p)&&attacker instanceof Enemy&&attacker.level()==world&&claimsAllowed(p,world,p.blockPosition())){
   Prayer v=selected(state(p.getUUID()));if(v!=null)return amount*(1f-v.defence(style)/100f);
  }
  if(attacker instanceof ServerPlayer p&&victim instanceof Enemy&&active(p)&&p.level()==world&&claimsAllowed(p,world,victim.blockPosition())){
   // Under-level tool fallback empties the hand; no melee bonus for fists or invalid weapons.
   if(style==Style.MELEE&&p.getMainHandItem().isEmpty())return amount;
   Prayer v=selected(state(p.getUUID()));if(v!=null)return amount*(1f+v.attack(style)/100f);
  }return amount;
 }
 static PrayerStore.Altar altar(ServerLevel w,BlockPos pos){return new PrayerStore.Altar(w.dimension().identifier().toString(),pos.asLong());}
 public static boolean isProtected(ServerLevel w,BlockPos pos){return store!=null&&store.data.altars.contains(altar(w,pos));}
 public static boolean registerAltar(ServerLevel w,BlockPos pos){if(store==null||!survival(w)||!w.hasChunkAt(pos)||!w.getBlockState(pos).is(Blocks.QUARTZ_BLOCK))return false;store.data.altars.add(altar(w,pos));return save();}
 public static boolean unregisterAltar(ServerLevel w,BlockPos pos){if(store==null)return false;store.data.altars.remove(altar(w,pos));return save();}
 public static boolean restore(ServerPlayer p,ServerLevel w,BlockPos pos){if(!active(p)||p.level()!=w||store==null||!isProtected(w,pos)||!w.getBlockState(pos).is(Blocks.QUARTZ_BLOCK)||p.blockPosition().distSqr(pos)>36||!claimsAllowed(p,w,pos)||ticks<altars.getOrDefault(p.getUUID(),0L))return false;
  PrayerStore.PlayerState x=state(p.getUUID());x.points=level(x.xp);x.drain=0;x.heal=0;x.prayer="";altars.put(p.getUUID(),ticks+200);if(!save())return false;p.sendSystemMessage(Component.literal("Prayer restored to "+x.points+" points."));return true;}
 public static void openMenu(ServerPlayer p){if(!active(p)||store==null){p.sendSystemMessage(Component.literal("Prayer is available in Survival."));return;}p.openMenu(new SimpleMenuProvider((id,inv,player)->new PrayerMenu(id,inv,p),Component.literal("Prayer · "+prayerPoints(p.getUUID())+"/"+prayerLevel(p.getUUID()))));}
 @Override public void onInitializeServer(){
  ServerLifecycleEvents.SERVER_STARTED.register(server->{try{store=new PrayerStore(server.getWorldPath(LevelResource.ROOT).resolve("data/ptg-prayer.json"));ticks=0;toggles.clear();altars.clear();}catch(IOException e){LOG.error("Prayer disabled; ledger invalid",e);store=null;}});
  ServerPlayConnectionEvents.JOIN.register((handler,sender,server)->recover(handler.player));
  ServerLifecycleEvents.SERVER_STOPPING.register(server->save());ServerTickEvents.END_SERVER_TICK.register(PrayerMod::tick);
  UseItemCallback.EVENT.register((player,world,hand)->{if(!(player instanceof ServerPlayer p)||identify(p.getItemInHand(hand))==null||!active(p))return InteractionResult.PASS;bury(p,hand);return InteractionResult.SUCCESS;});
  UseBlockCallback.EVENT.register((player,world,hand,hit)->{if(!(player instanceof ServerPlayer p)||!(world instanceof ServerLevel w)||!isProtected(w,hit.getBlockPos()))return InteractionResult.PASS;restore(p,w,hit.getBlockPos());return InteractionResult.SUCCESS;});
  PlayerBlockBreakEvents.BEFORE.register((world,player,pos,state,entity)->!(world instanceof ServerLevel w)||!isProtected(w,pos));
  CommandRegistrationCallback.EVENT.register((d,r,e)->d.register(Commands.literal("prayer").executes(c->{openMenu(c.getSource().getPlayerOrException());return 1;})
   .then(Commands.literal("register").requires(Commands.hasPermission(CommandPermissionLevels.LEVEL_ADMINS)).then(Commands.argument("pos",BlockPosArgument.blockPos()).executes(c->registerAltar(c.getSource().getLevel(),BlockPosArgument.getBlockPos(c,"pos"))?1:0)))
   .then(Commands.literal("unregister").requires(Commands.hasPermission(CommandPermissionLevels.LEVEL_ADMINS)).then(Commands.argument("pos",BlockPosArgument.blockPos()).executes(c->unregisterAltar(c.getSource().getLevel(),BlockPosArgument.getBlockPos(c,"pos"))?1:0)))));
 }
}
