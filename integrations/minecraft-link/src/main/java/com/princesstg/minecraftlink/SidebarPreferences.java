package com.princesstg.minecraftlink;
import com.google.gson.*;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
/** Persist just hidden UUIDs, never identity links, wallet values or challenge codes. Missing UUID defaults to false. */
final class SidebarPreferences {
 private final Path file;
 private final Set<UUID> hidden=new HashSet<>();
 private boolean readFailed;
 SidebarPreferences(Path file){
  this.file=file;
  if(!Files.exists(file))return;
  try{
   var json=JsonParser.parseString(Files.readString(file,StandardCharsets.UTF_8)).getAsJsonArray();
   for(var v:json)hidden.add(UUID.fromString(v.getAsString()));
  }catch(IOException|RuntimeException e){hidden.clear();readFailed=true;}
 }
 boolean hidden(UUID id){return hidden.contains(id);}
 boolean set(UUID id,boolean value){
  if(hidden(id)==value)return true;
  if(readFailed)return false;
  Set<UUID> next=new HashSet<>(hidden);
  if(value)next.add(id);else next.remove(id);
  Path temp=null;
  try{
   Files.createDirectories(file.toAbsolutePath().getParent());
   temp=Files.createTempFile(file.toAbsolutePath().getParent(),"sidebar-hidden-",".tmp");
   JsonArray array=new JsonArray();next.stream().map(UUID::toString).sorted().forEach(array::add);
   Files.writeString(temp,array.toString(),StandardCharsets.UTF_8);
   try{Files.move(temp,file,StandardCopyOption.ATOMIC_MOVE,StandardCopyOption.REPLACE_EXISTING);}
   catch(AtomicMoveNotSupportedException e){Files.move(temp,file,StandardCopyOption.REPLACE_EXISTING);}
   hidden.clear();hidden.addAll(next);return true;
  }catch(IOException e){return false;}
  finally{if(temp!=null)try{Files.deleteIfExists(temp);}catch(IOException ignored){}}
 }
}

