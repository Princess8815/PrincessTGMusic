package com.princesstg.minecraftlink;

import com.google.gson.Gson;
import net.minecraft.commands.arguments.StringArgument;
import com.mojang.brigadier.context.CommandContext;
import com.mojang.brigadier.exceptions.CommandSyntaxException;
import net.fabricmc.api.DedicatedServerModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.commands.Commands;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.MinecraftServer;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Server-only, authenticated ownership proof. The command recognises the
 * active player session; it never accepts a username, UUID, XUID, site UID,
 * URL or worker secret in player command arguments.
 */
public final class AccountLinkMod implements DedicatedServerModInitializer {
    private static final URI ENDPOINT = URI.create("https://princesstg-cd-store-live.transgirl1991.workers.dev/minecraft/server-verify");
    private final Gson gson = new Gson();
    private final HttpClient http = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(5)).followRedirects(HttpClient.Redirect.NEVER).build();
    private final Set<UUID> inFlight = ConcurrentHashMap.newKeySet();
    record Identity(String edition, String id, String name) {}

    @Override public void onInitializeServer() {
        PlayerMenuItem.register();
        MembershipAccess.register();
        SurvivalHud.register();
        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) -> {
            if (environment==Commands.CommandSelection.DEDICATED || environment==Commands.CommandSelection.ALL) {
                dispatcher.register(Commands.literal("ptglink")
                  .then(Commands.argument("code", StringArgument.word())
                  .executes(this::link)));
                dispatcher.register(Commands.literal("ptghud").executes(context -> SurvivalHud.toggle(context.getSource().getPlayerOrException())));
                dispatcher.register(Commands.literal("ptgmenu").executes(context -> PlayerMenuItem.grant(context.getSource().getPlayerOrException(),true)));
                dispatcher.register(Commands.literal("ptgprofile").executes(context -> {
                    ServerPlayer player=context.getSource().getPlayerOrException();
                    return PlayerProfilePanel.open(player);
                }));
            }
        });
    }

    private int link(CommandContext<CommandSourceStack> context) throws CommandSyntaxException {
        CommandSourceStack source=context.getSource();
        ServerPlayer player=source.getPlayerOrException();
        MinecraftServer server=source.getServer();
        UUID session=player.getUUID();
        // Never use a command block, simulated player or disconnected player.
        if (server.getPlayerList().getPlayer(session)!=player) {
            source.sendFailure(Component.literal("A signed-in Minecraft player is required."));
            return 0;
        }
        String code=StringArgument.getString(context,"code");
        if(!code.matches("[0-9a-fA-F]{32}")){
            source.sendFailure(Component.literal("Use the exact private code from your own PrincessTG profile."));
            return 0;
        }
        String secret=System.getenv("PTG_MINECRAFT_LINK_SECRET");
        if(secret==null||!secret.matches("[0-9a-fA-F]{64}")){
            source.sendFailure(Component.literal("PrincessTG account verification is not open yet."));
            return 0;
        }
        Identity identity;
        try { identity = authenticatedIdentity(server,player); }
        catch(ReflectiveOperationException|RuntimeException identityError){
            // Do not log a player's linking code or the service secret.
            source.sendFailure(Component.literal("Could not verify this game session. Contact the server administrator."));
            return 0;
        }
        if(identity==null){
            source.sendFailure(Component.literal("Your edition is not yet supported for account verification."));
            return 0;
        }
        if(inFlight.size()>=32||!inFlight.add(session)){
            source.sendFailure(Component.literal("Please wait before trying again."));
            return 0;
        }
        String payload=gson.toJson(Map.of("code",code,"edition",identity.edition(),"minecraftId",identity.id(),"minecraftName",identity.name()));
        HttpRequest request=HttpRequest.newBuilder(ENDPOINT)
            .timeout(Duration.ofSeconds(10))
            .header("Content-Type","application/json")
            .header("Authorization","Bearer "+secret)
            .POST(HttpRequest.BodyPublishers.ofString(payload)).build();
        source.sendSuccess(()->Component.literal("Checking your game account privately. Please wait…"),false);
        // HTTP never blocks the Minecraft server tick. Reply only to the
        // same session and do not reveal supplied code or backend error bodies.
        http.sendAsync(request,HttpResponse.BodyHandlers.ofString()).whenComplete((response,error)->{
            inFlight.remove(session);
            boolean accepted=false;
            if(error==null&&response.statusCode()==200){
                try { accepted=com.google.gson.JsonParser.parseString(response.body()).getAsJsonObject().get("accepted").getAsBoolean(); }
                catch(RuntimeException ignored) { }
            }
            final boolean ok=accepted;
            server.execute(()->{
                if(server.getPlayerList().getPlayer(session)!=player)return;
                if(ok) player.sendSystemMessage(Component.literal("Game account verified. Open your own PrincessTG profile, refresh, and confirm the link."));
                else player.sendSystemMessage(Component.literal("Linking failed. Generate a fresh code in your own profile or try later."));
            });
        });
        return 1;
    }

    static Identity authenticatedIdentity(MinecraftServer server,ServerPlayer player) throws ReflectiveOperationException {
        UUID uuid=player.getUUID();
        // Floodgate is optional. If installed, consult its authenticated
        // player-session API even when Bedrock verification is disabled.
        // Linked Floodgate players may otherwise resemble Java players.
        boolean bedrockEnabled="yes".equals(System.getenv("PTG_MINECRAFT_LINK_BEDROCK"));
        if(FabricLoader.getInstance().isModLoaded("floodgate")){
            Class<?> apiClass=Class.forName("org.geysermc.floodgate.api.FloodgateApi");
            Object api=apiClass.getMethod("getInstance").invoke(null);
            if(api==null)throw new IllegalStateException("Floodgate API unavailable");
            boolean bedrock=(boolean) apiClass.getMethod("isFloodgatePlayer",UUID.class).invoke(api,uuid);
            if(bedrock){
                if(!bedrockEnabled)return null;
                Object info=apiClass.getMethod("getPlayer",UUID.class).invoke(api,uuid);
                if(info==null)throw new IllegalStateException("Floodgate player unavailable");
                Class<?> playerApi=Class.forName("org.geysermc.floodgate.api.player.FloodgatePlayer");
                String xuid=(String)playerApi.getMethod("getXuid").invoke(info);
                String name=(String)playerApi.getMethod("getUsername").invoke(info);
                if(xuid==null||name==null)return null;
                return new Identity("bedrock",xuid,name);
            }
        } else if(bedrockEnabled){
            // Explicit Bedrock activation requires the server's Floodgate
            // mod/API, not a username prefix or an untrusted lookup.
            return null;
        }
        if(!"yes".equals(System.getenv("PTG_MINECRAFT_LINK_JAVA"))||!server.usesAuthentication()||uuid.version()!=4)return null;
        // Read the authenticated GameProfile name, never a display name.
        // Accommodate authlib's legacy getter and the newer record accessor.
        Object profile=player.getGameProfile();
        String name;
        try { name=(String)profile.getClass().getMethod("name").invoke(profile); }
        catch(NoSuchMethodException older) { name=(String)profile.getClass().getMethod("getName").invoke(profile); }
        return new Identity("java",uuid.toString(),name);
    }
}
