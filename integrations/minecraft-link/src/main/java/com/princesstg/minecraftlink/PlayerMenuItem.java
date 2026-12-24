package com.princesstg.minecraftlink;
import net.fabricmc.fabric.api.event.player.UseItemCallback;
import net.fabricmc.fabric.api.event.player.UseBlockCallback;
import net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents;
import net.minecraft.ChatFormatting;
import net.minecraft.core.component.DataComponents;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.component.CustomData;
import net.minecraft.world.item.component.ItemLore;
import java.util.List;

/** Free owner-tagged clock, separate from any navigation compass. No physical drop on grant. */
final class PlayerMenuItem {
 static final String KEY="ptg_player_menu_v1", GRANTED="ptg_player_menu_received_v1";
 static void register(){
  ServerPlayConnectionEvents.JOIN.register((handler,sender,server)->{
   var p=handler.player;
   if(!p.entityTags().contains(GRANTED)){
    if(grant(p,false)==1 || has(p))p.addTag(GRANTED);
   }
  });
  UseItemCallback.EVENT.register((player,level,hand)->{
   if(!(player instanceof ServerPlayer p)||!isMenu(p.getItemInHand(hand)))return InteractionResult.PASS;
   return use(p,p.getItemInHand(hand));
  });
  UseBlockCallback.EVENT.register((player,level,hand,hit)->{
   if(!(player instanceof ServerPlayer p)||!isMenu(p.getItemInHand(hand)))return InteractionResult.PASS;
   return use(p,p.getItemInHand(hand));
  });
 }
 private static boolean isMenu(ItemStack stack){
  CustomData data=stack.get(DataComponents.CUSTOM_DATA);
  return stack.is(Items.CLOCK)&&data!=null&&data.copyTag().contains(KEY);
 }
 private static boolean owns(ServerPlayer p,ItemStack s){
  return isMenu(s)&&s.get(DataComponents.CUSTOM_DATA).copyTag().getStringOr(KEY,"").equals(p.getUUID().toString());
 }
 private static boolean has(ServerPlayer p){return p.getInventory().contains(s->owns(p,s));}
 static int grant(ServerPlayer p,boolean feedback){
  if(!PlayerProfilePanel.realSession(p.level().getServer(),p))return 0;
  if(has(p)){ if(feedback)p.sendSystemMessage(Component.literal("You already have your Player Menu."));return 1; }
  var s=new ItemStack(Items.CLOCK);
  var tag=new CompoundTag(); tag.putString(KEY,p.getUUID().toString());s.set(DataComponents.CUSTOM_DATA,CustomData.of(tag));
  s.set(DataComponents.MAX_STACK_SIZE,1);
  s.set(DataComponents.CUSTOM_NAME,Component.literal("Player Menu").withStyle(ChatFormatting.LIGHT_PURPLE,ChatFormatting.BOLD));
  s.set(DataComponents.LORE,new ItemLore(List.of(Component.literal("Use to view stats and guides."),Component.literal("Free replacement: /ptgmenu"))));
  if(!p.getInventory().add(s)){
    p.sendSystemMessage(Component.literal("Clear one inventory slot, then use /ptgmenu for your free Player Menu."));
    return 0;
  }
  p.getInventory().setChanged();p.addTag(GRANTED);
  p.sendSystemMessage(Component.literal("Your Player Menu is ready. Hold it and use/right-click to view stats and guides."));
  return 1;
 }
 private static InteractionResult use(ServerPlayer p,ItemStack stack){
  if(owns(p,stack))PlayerProfilePanel.open(p);
  else p.sendSystemMessage(Component.literal("That menu belongs to another player. Use /ptgmenu for your own free menu."));
  return InteractionResult.SUCCESS_SERVER;
 }
}
