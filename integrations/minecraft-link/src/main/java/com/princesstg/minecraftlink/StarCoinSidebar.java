package com.princesstg.minecraftlink;
import com.google.gson.*;
import com.mojang.brigadier.context.CommandContext;
import com.mojang.brigadier.exceptions.CommandSyntaxException;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.Component;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
/** Read-only per-player HUD. All view/session state and sends occur on the server thread. */
final class StarCoinSidebar {
 private static final URI ENDPOINT=URI.create("https://princesstg-cd-store-live.transgirl1991.workers.dev/minecraft/server-sidebar");
 private static final long REFRESH_NANOS=30_000_000_000L;
 private static final int LIMIT=16;
 private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).followRedirects(HttpClient.Redirect.NEVER).build();
 private final Gson gson=new Gson();
 private final SidebarPreferences prefs=new SidebarPreferences(FabricLoader.getInstance().getConfigDir().resolve("princesstg-sidebar-hidden.json"));
 private final Map<UUID,Session> sessions=new HashMap<>();
 private int pending;
 private int tick;
 private static final class Session {
  final ServerPlayer player;
  final SidebarView view=new SidebarView();
  long nextRefresh;
  long revision;
  boolean requested;
  Session(ServerPlayer player){this.player=player;}
 }
 void register(){
  CommandRegistrationCallback.EVENT.register((dispatcher,registry,environment)->{
   if(environment!=Commands.CommandSelection.INTEGRATED)
    dispatcher.register(Commands.literal("hide").then(Commands.literal("panel")
       .then(Commands.literal("t").executes(ctx->command(ctx,true)))
       .then(Commands.literal("f").executes(ctx->command(ctx,false)))));
  });
  ServerPlayConnectionEvents.JOIN.register((handler,sender,server)->server.execute(()->{
   if(server.getPlayerList().getPlayer(handler.player.getUUID())==handler.player)session(server,handler.player);
  }));
  ServerPlayConnectionEvents.DISCONNECT.register((handler,server)->server.execute(()->{
   var id=handler.player.getUUID();var existing=sessions.get(id);
   if(existing!=null&&existing.player==handler.player)sessions.remove(id);
  }));
  ServerTickEvents.END_SERVER_TICK.register(server->{
   if(++tick%20!=0)return;
   for(var player:server.getPlayerList().getPlayers()){
    var s=session(server,player);
    if(!prefs.hidden(player.getUUID())&&System.nanoTime()-s.nextRefresh>=0)refresh(server,s);
   }
   sessions.entrySet().removeIf(e->server.getPlayerList().getPlayer(e.getKey())!=e.getValue().player);
  });
 }
 private Session session(MinecraftServer server,ServerPlayer player){
  // A respawn can replace ServerPlayer while retaining the connection. Remove only our view; then recreate.
  UUID id=player.getUUID();
  Session old=sessions.get(id);
  if(old!=null&&old.player==player)return old;
  if(old!=null&&old.view.shown()&&old.player.connection==player.connection)old.view.hide(player.connection::send);
  Session s=new Session(player);sessions.put(id,s);
  if(!prefs.hidden(id)){
   s.view.show(player.connection::send,SidebarView.Model.checking());
   refresh(server,s);
  }
  return s;
 }
 private int command(CommandContext<CommandSourceStack> ctx,boolean hide) throws CommandSyntaxException {
  ServerPlayer player=ctx.getSource().getPlayerOrException();MinecraftServer server=ctx.getSource().getServer();
  if(server.getPlayerList().getPlayer(player.getUUID())!=player)return 0;
  if(!prefs.set(player.getUUID(),hide)){ctx.getSource().sendFailure(Component.literal("Couldn't save your panel preference; no settings changed."));return 0;}
  Session s=session(server,player);
  s.revision++;
  if(hide){s.view.hide(player.connection::send);}
  else{s.view.show(player.connection::send,SidebarView.Model.checking());s.nextRefresh=0;refresh(server,s);}
  ctx.getSource().sendSuccess(()->Component.literal(hide?"Panel hidden. /hide panel f to show.":"Panel shown. /hide panel t to hide."),false);
  return 1;
 }
 private void refresh(MinecraftServer server,Session s){
  if(s.requested||prefs.hidden(s.player.getUUID())||!s.view.shown())return;
  if(pending>=LIMIT){s.nextRefresh=System.nanoTime()+1_000_000_000L;return;}
  s.nextRefresh=System.nanoTime()+REFRESH_NANOS;
  String secret=System.getenv("PTG_MINECRAFT_SIDEBAR_SECRET");
  if(secret==null||secret.length()!=64||!secret.matches("[0-9a-fA-F]{64}")){
   s.view.update(s.player.connection::send,SidebarView.Model.unavailable());return;
  }
  AccountLinkMod.Identity identity;
  try{identity=AccountLinkMod.authenticatedIdentity(server,s.player);}
  catch(ReflectiveOperationException|RuntimeException e){s.view.update(s.player.connection::send,SidebarView.Model.unavailable());return;}
  if(identity==null||!identity.edition().equals("java")){
   // Java-only linking is live; unsupported editions can see the linking instructions but no wallet data.
   s.view.update(s.player.connection::send,SidebarView.Model.unlinked());return;
  }
  long revision=s.revision;UUID id=s.player.getUUID();
  // Strict server identity obtained from the currently authenticated player. Never send a target name/UID/code.
  String body=gson.toJson(Map.of("edition","java","minecraftId",identity.id()));
  HttpRequest req=HttpRequest.newBuilder(ENDPOINT).timeout(Duration.ofSeconds(10)).header("Content-Type","application/json")
   .header("Authorization","Bearer "+secret).POST(HttpRequest.BodyPublishers.ofString(body)).build();
  s.requested=true;pending++;
  http.sendAsync(req,HttpResponse.BodyHandlers.ofString()).whenComplete((response,error)->{
   final SidebarView.Model model=error==null&&response.statusCode()==200?parse(response.body()):SidebarView.Model.unavailable();
   server.execute(()->{
    pending=Math.max(0,pending-1);
    s.requested=false;
    if(sessions.get(id)!=s||server.getPlayerList().getPlayer(id)!=s.player||prefs.hidden(id))return;
    if(revision!=s.revision){s.nextRefresh=0;return;}
    s.view.update(s.player.connection::send,model);
   });
  });
 }
 static SidebarView.Model parse(String text){
  try{
   if(text==null||text.length()>2048)return SidebarView.Model.unavailable();
   JsonObject obj=JsonParser.parseString(text).getAsJsonObject();String status=obj.get("status").getAsString();
   if(status.equals("unlinked"))return SidebarView.Model.unlinked();
   if(status.equals("linked")){
    JsonPrimitive n=obj.getAsJsonPrimitive("starCoins");
    if(n==null||!n.isNumber()||!n.getAsString().matches("\\d+"))return SidebarView.Model.unavailable();
    long coins=Long.parseLong(n.getAsString());
    if(coins<=9007199254740991L)return SidebarView.Model.linked(coins);
   }
  }catch(RuntimeException ignored){}
  return SidebarView.Model.unavailable();
 }
}

