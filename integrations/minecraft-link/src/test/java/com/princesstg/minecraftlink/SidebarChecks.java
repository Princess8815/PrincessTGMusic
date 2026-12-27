package com.princesstg.minecraftlink;
import java.nio.file.*;
import java.util.*;
import net.minecraft.network.protocol.Packet;
import net.minecraft.network.protocol.game.ClientboundSetScorePacket;
import net.minecraft.network.protocol.game.ClientboundSetObjectivePacket;
import net.minecraft.network.protocol.game.ClientboundSetDisplayObjectivePacket;
final class SidebarChecks {
 static void check(boolean v,String reason){if(!v)throw new AssertionError(reason);}
 static Set<String> rows(List<Packet<?>> packets){
  Set<String> result=new HashSet<>();for(var p:packets)if(p instanceof ClientboundSetScorePacket score)result.add(score.display().orElseThrow().getString());
  return result;
 }
 public static void main(String[] args)throws Exception{
  net.minecraft.SharedConstants.tryDetectVersion(); net.minecraft.server.Bootstrap.bootStrap();
  Path root=Path.of(args[0]);Files.createDirectories(root);
  Path p=root.resolve("hidden.json");if(Files.exists(p))throw new IllegalStateException("Fresh test dir required");
  UUID a=UUID.randomUUID(),b=UUID.randomUUID();
  SidebarPreferences one=new SidebarPreferences(p);check(!one.hidden(a)&&!one.hidden(b),"default false");
  check(one.set(a,true)&&one.hidden(a)&&!one.hidden(b),"A hide isolates B");
  SidebarPreferences restarted=new SidebarPreferences(p);check(restarted.hidden(a)&&!restarted.hidden(b),"persist A on restart");
  check(restarted.set(a,false),"show persists");check(!new SidebarPreferences(p).hidden(a),"persistent show");
  Path corrupt=root.resolve("corrupt.json");Files.writeString(corrupt,"broken");
  check(!new SidebarPreferences(corrupt).set(a,true),"protect corrupt preference file");
  List<Packet<?>> alice=new ArrayList<>(),bob=new ArrayList<>();SidebarView av=new SidebarView(),bv=new SidebarView();
  av.show(alice::add,SidebarView.Model.linked(123456789));bv.show(bob::add,SidebarView.Model.linked(45));
  check(rows(alice).contains("123,456,789")&&!rows(alice).contains("45"),"Alice only");
  check(rows(bob).contains("45")&&!rows(bob).contains("123,456,789"),"Bob only");
  check(rows(alice).contains("princesstg-creations.com")&&rows(alice).stream().anyMatch(x->x.startsWith("/hide panel t"))&&rows(alice).stream().anyMatch(x->x.startsWith("/hide panel f")),"website and commands");
  check(alice.stream().anyMatch(p1->p1 instanceof ClientboundSetDisplayObjectivePacket),"shown sidebar");
  int b0=bob.size();int a0=alice.size();av.hide(alice::add);
  check(!av.shown()&&bv.shown()&&bob.size()==b0&&alice.size()==a0+1,"hide only Alice");
  check(alice.get(alice.size()-1) instanceof ClientboundSetObjectivePacket remove&&remove.getMethod()==ClientboundSetObjectivePacket.METHOD_REMOVE,"remove only own objective");
  av.update(alice::add,SidebarView.Model.linked(100));check(alice.size()==a0+1,"hidden update cannot leak");
  av.show(alice::add,SidebarView.Model.unlinked());check(rows(alice).contains("Link acct to see Star Coins"),"unlinked prompt");
  av.update(alice::add,SidebarView.Model.unavailable());check(rows(alice).contains("Star Coins unavailable"),"unavailable state");
  check(StarCoinSidebar.parse("{\"status\":\"linked\",\"starCoins\":42}").coins()==42,"parse live balance");
  check(StarCoinSidebar.parse("{\"status\":\"linked\",\"starCoins\":-1}").status()==SidebarView.Status.UNAVAILABLE,"invalid amount rejected");
  check(StarCoinSidebar.parse("{\"status\":\"linked\",\"starCoins\":\"42\"}").status()==SidebarView.Status.UNAVAILABLE,"string amount rejected");
  check(StarCoinSidebar.parse("{\"status\":\"unlinked\",\"starCoins\":null}").status()==SidebarView.Status.UNLINKED,"parse unlinked");
  check(StarCoinSidebar.parse("failed response").status()==SidebarView.Status.UNAVAILABLE,"parse network failure");
  System.out.println("PASS sidebar model, two-player packet isolation, own objective removal, hidden callbacks, restart preference, default false, status and currency validation");
 }
}

