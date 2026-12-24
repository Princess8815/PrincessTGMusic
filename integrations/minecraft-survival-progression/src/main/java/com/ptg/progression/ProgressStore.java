package com.ptg.progression;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import static com.ptg.progression.SkillRules.*;

public final class ProgressStore {
    public static final class PlayerData {
        public long attack,woodcutting,mining,strength,defence,ranged,magic,midasReadyAt;
        public String combatStyle="ATTACK";
        public long health=threshold(10);
        public long xp(Skill s){return switch(s){case ATTACK->attack;case WOODCUTTING->woodcutting;case MINING->mining;case HEALTH->health;case STRENGTH->strength;case DEFENCE->defence;case RANGED->ranged;case MAGIC->magic;};}
        void setXp(Skill s,long xp){switch(s){case ATTACK->attack=xp;case WOODCUTTING->woodcutting=xp;case MINING->mining=xp;case HEALTH->health=xp;case STRENGTH->strength=xp;case DEFENCE->defence=xp;case RANGED->ranged=xp;case MAGIC->magic=xp;}}
    }
    public static final class Data {
        public int schema=1;
        public Map<String,PlayerData> players=new HashMap<>();
        public Set<Long> placed=new HashSet<>(); // legacy/current Overworld
        public Map<String,Set<Long>> dimensionPlaced=new HashMap<>();
    }
    private final Path file;
    private final Gson gson=new GsonBuilder().create();
    private Data data;
    public boolean dirty;
    public ProgressStore(Path file) throws IOException {
        this.file=file;
        if(Files.exists(file)){
            try{
                data=gson.fromJson(Files.readString(file,StandardCharsets.UTF_8),Data.class);
                if(data==null||data.schema!=1||data.players==null||data.placed==null||data.players.values().stream().anyMatch(Objects::isNull)||data.placed.contains(null)||data.dimensionPlaced==null||data.dimensionPlaced.values().stream().anyMatch(s->s==null||s.contains(null)))
                    throw new IllegalArgumentException("Invalid progression store");
                for(PlayerData player:data.players.values())for(Skill skill:Skill.values())
                    player.setXp(skill,Math.max(skill==Skill.HEALTH?threshold(10):0,Math.min(threshold(MAX_LEVEL),player.xp(skill))));
            }catch(RuntimeException e){throw new IOException("Invalid progression save; refusing to replace it.",e);}
        }else data=new Data();
    }
    public PlayerData player(UUID id){return data.players.computeIfAbsent(id.toString(),k->{dirty=true;return new PlayerData();});}
    public Skill combatStyle(UUID id){try{Skill s=Skill.valueOf(player(id).combatStyle);return validCombatStyle(s)?s:Skill.ATTACK;}catch(IllegalArgumentException|NullPointerException error){return Skill.ATTACK;}}
    public boolean setCombatStyle(UUID id,Skill style){if(!validCombatStyle(style))return false;PlayerData p=player(id);if(!style.name().equals(p.combatStyle)){p.combatStyle=style.name();dirty=true;}return true;}
    public int level(UUID id,Skill s){return SkillRules.level(player(id).xp(s));}
    public void award(UUID id,Skill s,int amount){
        PlayerData p=player(id);long next=addXp(p.xp(s),amount);
        if(next!=p.xp(s)){p.setXp(s,next);dirty=true;}
    }
    private Set<Long> placedSet(String dim){return dim.equals("overworld")?data.placed:data.dimensionPlaced.computeIfAbsent(dim,k->new HashSet<>());}
    public boolean placed(String dim,long pos){return placedSet(dim).contains(pos);}
    public void markPlaced(String dim,long pos){if(placedSet(dim).add(pos))dirty=true;}
    public void forgetPlaced(String dim,long pos){if(placedSet(dim).remove(pos))dirty=true;}
    public boolean placed(long pos){return placed("overworld",pos);}
    public void markPlaced(long pos){markPlaced("overworld",pos);}
    public void forgetPlaced(long pos){forgetPlaced("overworld",pos);}
    public boolean reserveMidas(UUID id,long now) throws IOException{
        PlayerData p=player(id);
        if(now<p.midasReadyAt)return false;
        long old=p.midasReadyAt;p.midasReadyAt=now+MIDAS_COOLDOWN_MS;dirty=true;
        try{flush();}catch(IOException e){p.midasReadyAt=old;dirty=true;throw e;}
        return true;
    }
    public void flush() throws IOException {
        if(!dirty)return;
        Files.createDirectories(file.getParent());
        Path temp=file.resolveSibling(file.getFileName()+".tmp");
        Files.writeString(temp,gson.toJson(data),StandardCharsets.UTF_8,StandardOpenOption.CREATE,StandardOpenOption.TRUNCATE_EXISTING);
        try{Files.move(temp,file,StandardCopyOption.REPLACE_EXISTING,StandardCopyOption.ATOMIC_MOVE);}
        catch(AtomicMoveNotSupportedException ignored){Files.move(temp,file,StandardCopyOption.REPLACE_EXISTING);}
        dirty=false;
    }
}
