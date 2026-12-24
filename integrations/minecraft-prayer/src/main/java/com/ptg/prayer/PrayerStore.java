package com.ptg.prayer;
import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import java.io.IOException;
import java.util.*;
final class PrayerStore {
 static final class PlayerState {long xp=0;int points=1;String prayer="";int drain=0,heal=0;String pendingId="";int pendingBoneXp=0;}
 record Altar(String world,long pos){}
 static final class Data {Map<String,PlayerState> players=new HashMap<>();Set<Altar> altars=new HashSet<>();}
 final Path path;final Data data;private static final Gson GSON=new GsonBuilder().setPrettyPrinting().create();
 PrayerStore(Path path)throws IOException {this.path=path;if(Files.exists(path)){try{data=GSON.fromJson(Files.readString(path),Data.class);if(data==null||data.players==null||data.altars==null)throw new IOException("Invalid Prayer ledger");for(PlayerState p:data.players.values()){if(p==null||p.xp<0||p.xp>PrayerRules.threshold(120)||p.points<0||p.points>PrayerRules.level(p.xp)||p.prayer==null||p.drain<0||p.heal<0||p.pendingId==null||p.pendingBoneXp<0||p.pendingBoneXp>720||p.pendingId.isEmpty()!= (p.pendingBoneXp==0))throw new IOException("Invalid Prayer player state");}}catch(RuntimeException e){throw new IOException("Prayer ledger unreadable; refusing reset",e);}}else data=new Data();}
 PlayerState get(UUID id){return data.players.computeIfAbsent(id.toString(),k->new PlayerState());}
 void save()throws IOException{Files.createDirectories(path.getParent());Path tmp=path.resolveSibling(path.getFileName()+".tmp");Files.writeString(tmp,GSON.toJson(data),StandardCharsets.UTF_8);try{Files.move(tmp,path,StandardCopyOption.REPLACE_EXISTING,StandardCopyOption.ATOMIC_MOVE);}catch(AtomicMoveNotSupportedException e){Files.move(tmp,path,StandardCopyOption.REPLACE_EXISTING);}}
}
