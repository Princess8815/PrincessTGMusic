package com.princesstg.universalchat;

import com.google.gson.*;
import net.fabricmc.api.DedicatedServerModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.fabricmc.fabric.api.message.v1.ServerMessageEvents;
import net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.commands.Commands;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.network.chat.ChatType;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.PlayerChatMessage;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import java.net.URI;
import java.net.http.*;
import java.nio.file.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import java.util.regex.Pattern;

public final class UniversalChatMod implements DedicatedServerModInitializer {
    private static final String API="https://princesstg-rpg-chat.transgirl1991.workers.dev/chat/bridge/";
    private static final String RULES="2026-12-universal-v1";
    private static final Pattern CODE=Pattern.compile("(?i)\\b[0-9a-f]{32}\\b|(?:^|\\s)/(?:ptglink|ptgchat|msg|tell|w|whisper|r|reply)\\b");
    private final Gson gson=new Gson();
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).followRedirects(HttpClient.Redirect.NEVER).build();
    private final Set<UUID> consent=ConcurrentHashMap.newKeySet(), rpg=ConcurrentHashMap.newKeySet(), sending=ConcurrentHashMap.newKeySet();
    private final Properties prefs=new Properties();
    private Path file;
    private volatile String cursor;
    private ScheduledExecutorService queue;
    private volatile MinecraftServer server;
    private String key(){String k=System.getenv("PTG_MINECRAFT_CHAT_SECRET");return k!=null&&k.matches("[a-fA-F0-9]{64}")?k:null;}
    private boolean enabled(){return "yes".equals(System.getenv("PTG_MINECRAFT_CHAT_ENABLED"))&&key()!=null;}
    @Override public void onInitializeServer(){
        ServerLifecycleEvents.SERVER_STARTED.register(this::start);
        ServerLifecycleEvents.SERVER_STOPPING.register(s->{if(queue!=null)queue.shutdownNow();});
        ServerPlayConnectionEvents.JOIN.register((handler,sender,s)->{
            if(enabled()&&identity(s,handler.player)!=null)
                handler.player.sendSystemMessage(Component.literal("Universal chat is opt-in. /ptgchat rules explains public Website and Discord relaying; /ptgchat on or off controls participation."));
        });
        CommandRegistrationCallback.EVENT.register((dispatcher,registries,environment)->{
            if(environment==Commands.CommandSelection.INTEGRATED)return;
            dispatcher.register(Commands.literal("ptgchat").executes(c->rules(c.getSource()))
                .then(Commands.literal("rules").executes(c->rules(c.getSource())))
                .then(Commands.literal("on").executes(c->change(c.getSource(),true,false)))
                .then(Commands.literal("off").executes(c->change(c.getSource(),false,false)))
                .then(Commands.literal("rpg").then(Commands.literal("on").executes(c->change(c.getSource(),true,true)))
                    .then(Commands.literal("off").executes(c->change(c.getSource(),false,true)))));
        });
        // This callback is for normal public player chat, not commands, team chat, system messages or relays.
        ServerMessageEvents.CHAT_MESSAGE.register((message,player,kind)->{
            MinecraftServer s=server;if(s==null||!enabled()||!consent.contains(player.getUUID())||!kind.chatType().is(ChatType.CHAT))return;
            if(message.isSystem()||message.isFullyFiltered()||!message.sender().equals(player.getUUID()))return;
            String body=message.signedContent().strip();
            if(!safe(body))return; String[] who=identity(s,player);if(who==null||sending.size()>=32||!sending.add(player.getUUID()))return;
            String data=gson.toJson(Map.of("id",UUID.randomUUID().toString(),"actorId",who[0],"name",who[1],"body",body,"acceptedRules",true));
            UUID uuid=player.getUUID();
            http.sendAsync(request("publish").header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofString(data)).build(),HttpResponse.BodyHandlers.discarding())
              .whenComplete((res,error)->{sending.remove(uuid);if(error!=null||res.statusCode()>=400)s.execute(()->{
                  if(s.getPlayerList().getPlayer(uuid)==player)player.sendSystemMessage(Component.literal("Universal chat could not publish this message; local Minecraft chat is unchanged."));
              });});
        });
    }
    static boolean safe(String t){return t!=null&&!t.isBlank()&&t.codePointCount(0,t.length())<=250&&!t.startsWith("/")&&!t.startsWith("!")&&!CODE.matcher(t).find()&&!t.matches("(?s).*[\\p{Cc}\\p{Cf}].*");}
    private int rules(CommandSourceStack source){
        source.sendSuccess(()->Component.literal("Public chat only: messages you send in normal Minecraft chat will also be visible on PrincessTG Creations and the dedicated Discord channel. No harassment, transphobia, private information, commands, links or linking codes. Moderation screens cross-platform posts. Already published posts may persist. /ptgchat on accepts these rules; /ptgchat off ends sharing and receiving. RPG feed separately: /ptgchat rpg on or off."),false);return 1;
    }
    private int change(CommandSourceStack source,boolean on,boolean rpgOnly)throws com.mojang.brigadier.exceptions.CommandSyntaxException{
        ServerPlayer p=source.getPlayerOrException();if(!enabled()||identity(source.getServer(),p)==null){source.sendFailure(Component.literal("Universal chat is not enabled for this authenticated session."));return 0;}
        UUID id=p.getUUID(); if(rpgOnly&&on&&!consent.contains(id)){source.sendFailure(Component.literal("Accept /ptgchat rules and /ptgchat on first."));return 0;}
        if(rpgOnly){if(on)rpg.add(id);else rpg.remove(id);}else{if(on)consent.add(id);else{consent.remove(id);rpg.remove(id);}}
        prefs.setProperty(id.toString(),consent.contains(id)?(rpg.contains(id)?RULES+":rpg":RULES):"off");
        try{save();}catch(Exception e){consent.remove(id);rpg.remove(id);prefs.setProperty(id.toString(),"off");source.sendFailure(Component.literal("Could not save your preference; universal chat remains off."));return 0;}
        source.sendSuccess(()->Component.literal(rpgOnly?"RPG feed "+(on?"enabled.":"hidden."):"Universal chat "+(on?"enabled.":"disabled.")),false);return 1;
    }
    private void start(MinecraftServer s){
        server=s;file=Path.of("config","ptg-universal-chat.properties");
        try{if(Files.isRegularFile(file))try(var reader=Files.newBufferedReader(file)){prefs.load(reader);}
            for(String k:prefs.stringPropertyNames())try{UUID id=UUID.fromString(k);String value=prefs.getProperty(k);if(value.equals(RULES)||value.equals(RULES+":rpg"))consent.add(id);if(value.equals(RULES+":rpg"))rpg.add(id);}catch(Exception ignored){}
        }catch(Exception ignored){consent.clear();rpg.clear();}
        // Fresh cursor on every process boot: do not relay historical offline messages.
        if(enabled()){queue=Executors.newSingleThreadScheduledExecutor(r->{Thread t=new Thread(r,"PTG-universal-chat");t.setDaemon(true);return t;});queue.scheduleWithFixedDelay(this::feed,0,3,TimeUnit.SECONDS);}
    }
    private synchronized void save()throws Exception{Files.createDirectories(file.getParent());Path temp=file.resolveSibling(file.getFileName()+".tmp");try(var writer=Files.newBufferedWriter(temp)){prefs.store(writer,"PrincessTG public chat opt-in; no private messages stored");}Files.move(temp,file,StandardCopyOption.REPLACE_EXISTING,StandardCopyOption.ATOMIC_MOVE);}
    private HttpRequest.Builder request(String path){return HttpRequest.newBuilder(URI.create(API+path)).timeout(Duration.ofSeconds(10)).header("Authorization","Bearer "+key());}
    private void feed(){
        if(!enabled()||server==null||!server.isRunning())return;
        try{
            String after=cursor==null?"":"?after="+cursor;
            HttpResponse<String> response=http.send(request("feed"+after).GET().build(),HttpResponse.BodyHandlers.ofString());
            if(response.statusCode()!=200||response.body().length()>150000)return;
            JsonObject data=JsonParser.parseString(response.body()).getAsJsonObject();String next=data.get("cursor").getAsString();if(!next.matches("[0-9]{1,15}"))return;
            JsonArray messages=data.getAsJsonArray("messages");List<Relay> rows=new ArrayList<>();
            for(JsonElement row:messages){JsonObject item=row.getAsJsonObject();String source=item.get("source").getAsString(),name=item.get("name").getAsString(),body=item.get("body").getAsString();
                if(Set.of("website","discord","rpg").contains(source)&&safe(body)&&name.length()<=64&&!name.matches("(?s).*[\\p{Cc}\\p{Cf}].*"))rows.add(new Relay(source,name,body));}
            if(!rows.isEmpty()){CompletableFuture<Void> done=new CompletableFuture<>();server.execute(()->{
                try{for(Relay relay:rows){String label=switch(relay.source){case "website"->"Website";case "discord"->"Discord";default->"RPG";};
                    Component line=Component.literal("["+label+"] "+relay.name+": "+relay.body);
                    for(ServerPlayer p:server.getPlayerList().getPlayers())if(consent.contains(p.getUUID())&&identity(server,p)!=null&&(!relay.source.equals("rpg")||rpg.contains(p.getUUID())))p.sendSystemMessage(line);}
                    done.complete(null);
                }catch(Exception ex){done.completeExceptionally(ex);}
            });done.get(5,TimeUnit.SECONDS);}
            cursor=next;
        }catch(Exception ignored){}
    }
    private record Relay(String source,String name,String body){}
    private String[] identity(MinecraftServer s,ServerPlayer p){
        UUID id=p.getUUID();if(s.getPlayerList().getPlayer(id)!=p)return null;
        // Bedrock is not yet physically verified on this server; fail closed if Floodgate session.
        try{if(FabricLoader.getInstance().isModLoaded("floodgate")){Class<?> c=Class.forName("org.geysermc.floodgate.api.FloodgateApi");Object a=c.getMethod("getInstance").invoke(null);if(a==null||(boolean)c.getMethod("isFloodgatePlayer",UUID.class).invoke(a,id))return null;}
            if(!s.usesAuthentication()||id.version()!=4)return null;
            Object profile=p.getGameProfile();String name;
            try{name=(String)profile.getClass().getMethod("name").invoke(profile);}catch(NoSuchMethodException e){name=(String)profile.getClass().getMethod("getName").invoke(profile);}
            if(name==null||!name.matches("[A-Za-z0-9_]{1,16}"))return null;return new String[]{id.toString(),name};
        }catch(Exception e){return null;}
    }
}

