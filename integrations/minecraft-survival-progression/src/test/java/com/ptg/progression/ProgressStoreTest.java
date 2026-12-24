package com.ptg.progression;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import java.nio.file.*;
import java.io.IOException;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static com.ptg.progression.SkillRules.*;

class ProgressStoreTest{
 @TempDir Path dir;
 @Test void persistedIsolatedXpAndPlacement()throws Exception{
   Path file=dir.resolve("skills.json");
   UUID a=UUID.randomUUID(),b=UUID.randomUUID();
   ProgressStore s=new ProgressStore(file);
   s.award(a,Skill.ATTACK,40);s.award(a,Skill.MINING,120);
   s.award(b,Skill.WOODCUTTING,100);s.markPlaced(1234L);s.flush();
   ProgressStore next=new ProgressStore(file);
   assertEquals(40,next.player(a).attack);assertEquals(120,next.player(a).mining);
   assertEquals(0,next.player(b).attack);assertEquals(100,next.player(b).woodcutting);
   assertTrue(next.placed(1234L));next.forgetPlaced(1234L);next.flush();
   assertFalse(new ProgressStore(file).placed(1234L));
 }
 @Test void dimensionsKeepIndependentPlacedBlocks()throws Exception{
   Path file=dir.resolve("skills.json");ProgressStore s=new ProgressStore(file);s.markPlaced(123L);
   assertFalse(s.placed("nether",123L));assertFalse(s.placed("end",123L));s.markPlaced("nether",123L);s.flush();
   s=new ProgressStore(file);assertTrue(s.placed("overworld",123L));assertTrue(s.placed("nether",123L));assertFalse(s.placed("end",123L));
   s.forgetPlaced("nether",123L);s.flush();s=new ProgressStore(file);assertTrue(s.placed(123L));assertFalse(s.placed("nether",123L));
 }
 @Test void oldRecordsMigrateHealthOnceAndKeepXp()throws Exception{
   Path file=dir.resolve("skills.json");UUID a=UUID.randomUUID();
   Files.writeString(file,"{\"schema\":1,\"players\":{\""+a+"\":{\"attack\":45}},\"placed\":[]}");
   ProgressStore s=new ProgressStore(file);assertEquals(1154,s.player(a).health);assertEquals(45,s.player(a).attack);assertEquals(0,s.player(a).strength);
   s.award(a,Skill.HEALTH,100);s.award(a,Skill.STRENGTH,200);assertTrue(s.setCombatStyle(a,Skill.DEFENCE));assertFalse(s.setCombatStyle(a,Skill.MINING));s.award(a,Skill.DEFENCE,300);s.flush();
   s=new ProgressStore(file);assertEquals(1254,s.player(a).health);assertEquals(200,s.player(a).strength);assertEquals(300,s.player(a).defence);assertEquals(Skill.DEFENCE,s.combatStyle(a));
 }
 @Test void cooldownPersistsAcrossRestart()throws Exception{
   Path file=dir.resolve("skills.json");UUID a=UUID.randomUUID(),b=UUID.randomUUID();
   ProgressStore s=new ProgressStore(file);assertTrue(s.reserveMidas(a,100000L));
   ProgressStore next=new ProgressStore(file);assertFalse(next.reserveMidas(a,159999L));
   assertTrue(next.reserveMidas(b,100001L));assertTrue(next.reserveMidas(a,160000L));
 }
 @Test void corruptFileNeverSilentlyOverwritten()throws Exception{
   Path file=dir.resolve("skills.json");Files.writeString(file,"invalid");
   assertThrows(IOException.class,()->new ProgressStore(file));assertEquals("invalid",Files.readString(file));
 }
}
