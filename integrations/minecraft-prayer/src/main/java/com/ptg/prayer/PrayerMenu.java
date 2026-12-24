package com.ptg.prayer;
import net.minecraft.core.component.DataComponents;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.SimpleContainer;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.*;
import net.minecraft.world.item.*;
import net.minecraft.world.item.component.ItemLore;
import java.util.List;
import static com.ptg.prayer.PrayerRules.*;
final class PrayerMenu extends AbstractContainerMenu{
 final ServerPlayer owner;final SimpleContainer grid=new SimpleContainer(27);
 PrayerMenu(int id,Inventory inv,ServerPlayer owner){super(MenuType.GENERIC_9x3,id);this.owner=owner;
  for(int i=0;i<27;i++)addSlot(new Slot(grid,i,8+i%9*18,18+i/9*18,Slot.Section.CONTAINER){@Override public boolean mayPlace(ItemStack item){return false;}@Override public boolean mayPickup(Player p){return false;}});
  for(int r=0;r<3;r++)for(int c=0;c<9;c++)addSlot(new Slot(inv,c+r*9+9,8+c*18,85+r*18,Slot.Section.INVENTORY));
  for(int c=0;c<9;c++)addSlot(new Slot(inv,c,8+c*18,143,Slot.Section.HOTBAR));refresh();
 }
 void refresh(){Prayer v=PrayerMod.selected(PrayerMod.state(owner.getUUID()));int level=PrayerMod.prayerLevel(owner.getUUID()),points=PrayerMod.prayerPoints(owner.getUUID());
  for(int i=0;i<Prayer.values().length;i++){Prayer q=Prayer.values()[i];ItemStack icon=new ItemStack(q==v?Items.EMERALD:level<q.required?Items.CHARCOAL:Items.GOLD_NUGGET);
   icon.set(DataComponents.CUSTOM_NAME,Component.literal(q.label+(q==v?" · Active":level<q.required?" · Locked":"")));
   icon.set(DataComponents.LORE,new ItemLore(List.of(Component.literal("Prayer level "+q.required),Component.literal(q.description()),Component.literal("One point every "+(q.drainTicks/20.0)+" seconds"))));grid.setItem(i,icon);}
  ItemStack info=new ItemStack(Items.BOOK);info.set(DataComponents.CUSTOM_NAME,Component.literal("Prayer "+level+"/120 · "+points+"/"+level+" points"));
  info.set(DataComponents.LORE,new ItemLore(List.of(Component.literal("Active: "+PrayerMod.activePrayer(owner.getUUID())),Component.literal("Bury bones and restore at a registered altar."))));grid.setItem(22,info);
  ItemStack off=new ItemStack(Items.BARRIER);off.set(DataComponents.CUSTOM_NAME,Component.literal("Deactivate prayer"));grid.setItem(26,off);broadcastChanges();
 }
 @Override public boolean stillValid(Player p){return p==owner&&PrayerMod.active(owner);}
 @Override public ItemStack quickMoveStack(Player p,int slot){return ItemStack.EMPTY;}
 @Override public void clicked(int slot,int button,ContainerInput input,Player player){
  if(player!=owner||!stillValid(player))return;
  if(input==ContainerInput.PICKUP&&(button==0||button==1)){if(slot>=0&&slot<Prayer.values().length)PrayerMod.toggle(owner,Prayer.values()[slot].name());else if(slot==26)PrayerMod.toggle(owner,"off");refresh();}
  // No menu icon or real inventory movement occurs in this read-only screen.
 }
}
