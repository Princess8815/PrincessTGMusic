package com.princesstg.minecraftlink;
import com.google.gson.Gson;
import com.google.gson.JsonParser;
import net.minecraft.server.level.ServerPlayer;
import net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/** Non-blocking, fail-closed, authenticated membership for server-side gates. */
public final class MembershipAccess {
 private static final URI ENDPOINT=URI.create("https://princesstg-cd-store-live.transgirl1991.workers.dev/minecraft/server-membership");
 private static final HttpClient HTTP=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).followRedirects(HttpClient.Redirect.NEVER).build();
 private static final Gson GSON=new Gson();
 private static final Set<String> TIERS=Set.of("free","flowey","aqualily","marina");
 private record Entry(ServerPlayer session,String tier,int extraSlots,long expires,long retry){}
 private static final ConcurrentHashMap<UUID,Entry> CACHE=new ConcurrentHashMap<>();
 private static final ConcurrentHashMap<UUID,ServerPlayer> IN_FLIGHT=new ConcurrentHashMap<>();
 private MembershipAccess(){}
 static void register(){ServerPlayConnectionEvents.DISCONNECT.register((handler,server)->{CACHE.remove(handler.player.getUUID());IN_FLIGHT.remove(handler.player.getUUID(),handler.player);});}
 /** null = unavailable/checking; free = not entitled. All paid tiers verified.
  * Invoke on the server tick; refresh automatically begins when needed.
  * Never trust a tier from chat, a client packet, a name or local role.
  */
 public static String membershipTier(ServerPlayer player){
  var server=player.level().getServer();
  if(!PlayerProfilePanel.realSession(server,player))return null;
  String secret=System.getenv("PTG_MINECRAFT_PROFILE_SECRET");
  if(secret==null||!secret.matches("[0-9a-fA-F]{64}"))return null;
  long now=System.nanoTime();UUID id=player.getUUID();Entry cached=CACHE.get(id);
  if(cached!=null&&cached.session==player){
   if(cached.expires>now)return cached.tier;
   if(cached.retry>now)return null;
  }
  if(CACHE.size()>512)CACHE.entrySet().removeIf(e->e.getValue().retry<now&&e.getValue().expires<now);
  if(IN_FLIGHT.size()>=32||IN_FLIGHT.putIfAbsent(id,player)!=null)return null;
  AccountLinkMod.Identity identity;
  try{identity=AccountLinkMod.authenticatedIdentity(server,player);}catch(ReflectiveOperationException|RuntimeException e){identity=null;}
  if(identity==null){IN_FLIGHT.remove(id,player);CACHE.put(id,new Entry(player,null,0,0,now+5_000_000_000L));return null;}
  CACHE.put(id,new Entry(player,null,0,0,now+5_000_000_000L));
  String payload=GSON.toJson(Map.of("edition",identity.edition(),"minecraftId",identity.id(),"minecraftName",identity.name()));
  HttpRequest req=HttpRequest.newBuilder(ENDPOINT).timeout(Duration.ofSeconds(8)).header("Content-Type","application/json").header("Authorization","Bearer "+secret).POST(HttpRequest.BodyPublishers.ofString(payload)).build();
  HTTP.sendAsync(req,HttpResponse.BodyHandlers.ofString()).whenComplete((response,error)->{
   final Entry result=error==null&&response.statusCode()==200?parse(player,response.body(),System.currentTimeMillis(),System.nanoTime()):null;
   server.execute(()->{
    IN_FLIGHT.remove(id,player);
    if(!PlayerProfilePanel.realSession(server,player))return;
    CACHE.put(id,result==null?new Entry(player,null,0,0,System.nanoTime()+5_000_000_000L):result);
    if(player.containerMenu instanceof PlayerProfilePanel.ProfileMenu menu)menu.repaint();
   });
  });
  return null;
 }
 /** Permanent purchased slots verified for the linked website UID; free
  * members may have extra slots as well. Zero on unavailable/error, and
  * callers may not discard any saved holdings when capacity decreases. */
 public static int purchasedBankSlots(ServerPlayer player){
  String tier=membershipTier(player);if(tier==null)return 0;
  Entry e=CACHE.get(player.getUUID());
  return e!=null&&e.session==player&&e.expires>System.nanoTime()?e.extraSlots:0;
 }
 static Entry parse(ServerPlayer player,String body,long wall,long nano){
  try{
   if(body==null||body.length()>1024)return null;
   var obj=JsonParser.parseString(body).getAsJsonObject();
   if(!obj.get("tier").isJsonPrimitive()||!obj.get("tier").getAsJsonPrimitive().isString()||!obj.get("validUntil").isJsonPrimitive()||!obj.get("validUntil").getAsJsonPrimitive().isNumber())return null;
   String tier=obj.get("tier").getAsString();
   long until=obj.get("validUntil").getAsBigDecimal().longValueExact();
   long remaining=Math.min(20_000L,Math.subtractExact(until,wall));
   if(!TIERS.contains(tier)||remaining<=0)return null;
   int extra=0;
   if(obj.has("extraSlots")){
    var slots=obj.get("extraSlots");if(!slots.isJsonPrimitive()||!slots.getAsJsonPrimitive().isNumber())return null;
    extra=slots.getAsBigDecimal().intValueExact();if(extra<0||extra>2147482800||extra%50!=0)return null;
   }
   long expiry=nano+remaining*1_000_000L;return new Entry(player,tier,extra,expiry,expiry);
  }catch(RuntimeException e){return null;}
 }
}
