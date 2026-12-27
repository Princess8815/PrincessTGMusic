package com.princesstg.minecraftlink;
import java.text.NumberFormat;
import java.util.Locale;
import java.util.List;
import java.util.Optional;
import java.util.function.Consumer;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.numbers.BlankFormat;
import net.minecraft.network.protocol.Packet;
import net.minecraft.network.protocol.game.ClientboundSetObjectivePacket;
import net.minecraft.network.protocol.game.ClientboundSetDisplayObjectivePacket;
import net.minecraft.network.protocol.game.ClientboundSetScorePacket;
import net.minecraft.world.scores.Scoreboard;
import net.minecraft.world.scores.Objective;
import net.minecraft.world.scores.DisplaySlot;
import net.minecraft.world.scores.criteria.ObjectiveCriteria;
/** One transient view per connected player. Never registers anything with the world/server scoreboard. */
final class SidebarView {
 enum Status { CHECKING, LINKED, UNLINKED, UNAVAILABLE }
 record Model(Status status,long coins) {
  static Model checking(){return new Model(Status.CHECKING,0);}
  static Model unlinked(){return new Model(Status.UNLINKED,0);}
  static Model unavailable(){return new Model(Status.UNAVAILABLE,0);}
  static Model linked(long coins){if(coins<0)throw new IllegalArgumentException();return new Model(Status.LINKED,coins);}
 }
 private final Objective objective=new Objective(new Scoreboard(),"ptg_own_sidebar",ObjectiveCriteria.DUMMY,
   Component.literal("PrincessTG Creations").withStyle(ChatFormatting.LIGHT_PURPLE,ChatFormatting.BOLD),
   ObjectiveCriteria.RenderType.INTEGER,false,BlankFormat.INSTANCE);
 private boolean shown;
 private Model last;
 boolean shown(){return shown;}
 static List<Component> lines(Model m){
  Component state,detail;
  switch(m.status()){
   case LINKED -> {state=Component.literal("Star Coins").withStyle(ChatFormatting.GOLD);detail=Component.literal(NumberFormat.getIntegerInstance(Locale.US).format(m.coins())).withStyle(ChatFormatting.YELLOW);}
   case UNLINKED -> {state=Component.literal("Link acct to see Star Coins").withStyle(ChatFormatting.GOLD);detail=Component.literal("My Profile > Minecraft").withStyle(ChatFormatting.GRAY);}
   case CHECKING -> {state=Component.literal("Checking Star Coins...").withStyle(ChatFormatting.GRAY);detail=Component.empty();}
   default -> {state=Component.literal("Star Coins unavailable").withStyle(ChatFormatting.RED);detail=Component.literal("Try again shortly").withStyle(ChatFormatting.GRAY);}
  }
  return List.of(Component.literal("princesstg-creations.com").withStyle(ChatFormatting.AQUA),Component.empty(),state,detail,Component.empty(),
    Component.literal("/hide panel t").withStyle(ChatFormatting.WHITE).append(Component.literal(" - Hide").withStyle(ChatFormatting.GRAY)),
    Component.literal("/hide panel f").withStyle(ChatFormatting.WHITE).append(Component.literal(" - Show").withStyle(ChatFormatting.GRAY)));
 }
 void show(Consumer<Packet<?>> send,Model model){
  if(!shown){
   send.accept(new ClientboundSetObjectivePacket(objective,ClientboundSetObjectivePacket.METHOD_ADD));
   shown=true;last=null;
   update(send,model);
   send.accept(new ClientboundSetDisplayObjectivePacket(DisplaySlot.SIDEBAR,objective));
  } else update(send,model);
 }
 void update(Consumer<Packet<?>> send,Model model){
  if(!shown||model.equals(last))return;
  var rows=lines(model);
  for(int i=0;i<rows.size();i++)send.accept(new ClientboundSetScorePacket("ptg_panel_"+i,objective.getName(),rows.size()-i,Optional.of(rows.get(i)),Optional.of(BlankFormat.INSTANCE)));
  last=model;
 }
 void hide(Consumer<Packet<?>> send){
  if(shown)send.accept(new ClientboundSetObjectivePacket(objective,ClientboundSetObjectivePacket.METHOD_REMOVE));
  shown=false;last=null;
 }
}

