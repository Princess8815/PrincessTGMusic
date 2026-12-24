package com.princesstg.minecraftlink;

import net.fabricmc.fabric.api.entity.event.v1.ServerPlayerEvents;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerBossEvent;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.BossEvent;
import net.minecraft.world.level.GameType;
import net.minecraft.world.level.Level;
import java.util.*;

/** Compact opt-out Survival-only native status strip. No actionbar overwrites,
 * no custom textures or client registry, and no hub/Skyblock clutter. */
public final class SurvivalHud {
    private static final String HIDDEN="ptg_survival_hud_hidden_v1";
    private record Bar(ServerPlayer player,ServerBossEvent event){}
    private static final Map<UUID,Bar> BARS=new HashMap<>();
    private static int ticks;
    private SurvivalHud(){}
    static void register(){
        ServerTickEvents.END_SERVER_TICK.register(server->{
            if(++ticks%20!=0)return;
            for(ServerPlayer p:server.getPlayerList().getPlayers())update(p);
        });
        ServerPlayConnectionEvents.DISCONNECT.register((handler,server)->remove(handler.player.getUUID()));
        ServerPlayerEvents.AFTER_RESPAWN.register((oldPlayer,newPlayer,alive)->{
            if(oldPlayer.entityTags().contains(HIDDEN))newPlayer.addTag(HIDDEN);
            remove(oldPlayer.getUUID());
        });
        ServerLifecycleEvents.SERVER_STOPPED.register(server->{for(Bar b:BARS.values())b.event.removeAllPlayers();BARS.clear();ticks=0;});
    }
    static boolean currentlyEnabled(ServerPlayer p){return !p.entityTags().contains(HIDDEN);}
    static int toggle(ServerPlayer p){
        if(currentlyEnabled(p)){p.addTag(HIDDEN);remove(p.getUUID());p.sendSystemMessage(Component.literal("Survival HUD off."));}
        else{p.removeTag(HIDDEN);update(p);p.sendSystemMessage(Component.literal("Survival HUD on in eligible Survival worlds."));}
        return 1;
    }
    private static boolean eligible(ServerPlayer p){
        if(!currentlyEnabled(p)||p.gameMode.getGameModeForPlayer()!=GameType.SURVIVAL)return false;
        var dimension=p.level().dimension();
        return dimension==Level.OVERWORLD||dimension==Level.NETHER||dimension==Level.END||dimension.identifier().toString().equals("ptg:claims");
    }
    private static void remove(UUID id){Bar b=BARS.remove(id);if(b!=null)b.event.removeAllPlayers();}
    private static String combatMode(ServerPlayer p){
        try{
            if(!FabricLoader.getInstance().isModLoaded("ptg-survival-progression"))return null;
            Object result=Class.forName("com.ptg.progression.ProgressionMod").getMethod("combatStyle",UUID.class).invoke(null,p.getUUID());
            return result instanceof String s&&Set.of("attack","strength","defence").contains(s)?s.substring(0,1).toUpperCase(Locale.ROOT)+s.substring(1):null;
        }catch(ReflectiveOperationException|RuntimeException|LinkageError e){return null;}
    }
    private record Prayer(int points,int max){}
    private static Prayer prayer(ServerPlayer p){
        try{
            if(!FabricLoader.getInstance().isModLoaded("ptg-prayer"))return null;
            Class<?> c=Class.forName("com.ptg.prayer.PrayerMod");
            int max=((Number)c.getMethod("prayerLevel",UUID.class).invoke(null,p.getUUID())).intValue();
            int pts=((Number)c.getMethod("prayerPoints",UUID.class).invoke(null,p.getUUID())).intValue();
            return max>0&&max<=120&&pts>=0&&pts<=max?new Prayer(pts,max):null;
        }catch(ReflectiveOperationException|RuntimeException|LinkageError e){return null;}
    }
    private static String stamina(ServerPlayer p){
        try{
            if(!FabricLoader.getInstance().isModLoaded("ptg-agility"))return null;
            Class<?> c=Class.forName("com.ptg.agility.AgilityMod");
            double value=((Number)c.getMethod("stamina",UUID.class).invoke(null,p.getUUID())).doubleValue();
            double max=((Number)c.getMethod("maxStamina",UUID.class).invoke(null,p.getUUID())).doubleValue();
            return Double.isFinite(value)&&Double.isFinite(max)&&max>0&&value>=0&&value<=max?Math.round(100*value/max)+"%":null;
        }catch(ReflectiveOperationException|RuntimeException|LinkageError e){return null;}
    }
    private static void update(ServerPlayer p){
        UUID id=p.getUUID();if(!eligible(p)||!PlayerProfilePanel.realSession(p.level().getServer(),p)){remove(id);return;}
        var prayer=prayer(p);var stamina=stamina(p);var combat=combatMode(p);
        String title=String.format(Locale.US,"HP %.0f/%.0f",p.getHealth(),p.getMaxHealth());
        if(prayer!=null)title+=" • Prayer "+prayer.points+"/"+prayer.max;
        if(combat!=null)title+=" • "+combat;
        if(stamina!=null)title+=" • Stamina "+stamina;
        Component name=Component.literal(title).withStyle(ChatFormatting.GOLD);
        float progress=prayer!=null?(float)prayer.points/prayer.max:p.getHealth()/Math.max(1,p.getMaxHealth());
        Bar b=BARS.get(id);
        if(b==null||b.player!=p){
            remove(id);ServerBossEvent bar=new ServerBossEvent(UUID.randomUUID(),name,BossEvent.BossBarColor.YELLOW,BossEvent.BossBarOverlay.PROGRESS);
            bar.addPlayer(p);b=new Bar(p,bar);BARS.put(id,b);
        }
        b.event.setName(name);
        b.event.setProgress(Math.max(0,Math.min(1,progress)));
    }
}
