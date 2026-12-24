package com.ptg.prayer;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static com.ptg.prayer.PrayerRules.*;
class PrayerRulesTest {
 @Test void curve(){assertEquals(0,threshold(1));assertEquals(1154,threshold(10));assertEquals(13034431,threshold(99));assertEquals(104273167,threshold(120));for(int n=1;n<=120;n++)assertEquals(n,level(threshold(n)));}
 @Test void categories(){assertEquals(Bone.BONES,bone("chicken"));assertEquals(Bone.BIG,bone("cow"));assertEquals(Bone.ANCIENT,bone("wither"));assertEquals(Bone.DRAGON,bone("ender_dragon"));for(String x:new String[]{"slime","spider","bee","iron_golem","player","creeper","ghast","squid","snow_golem"})assertNull(bone(x));}
 @Test void balance(){assertEquals(104273167,award(104273166,720));for(Prayer p:Prayer.values()){assertTrue(p.drainTicks>=20);for(Style s:Style.values()){assertTrue(p.defence(s)<=35);assertTrue(p.attack(s)<=20);}}}
 @Test void persistence()throws Exception{var root=java.nio.file.Files.createTempDirectory("ptg-prayer-test");var file=root.resolve("prayer.json");var id=java.util.UUID.randomUUID();var s=new PrayerStore(file);s.get(id).xp=1154;s.get(id).points=7;s.get(id).prayer="ROCK_SKIN";s.get(id).drain=15;s.save();var copy=new PrayerStore(file).get(id);assertEquals(7,copy.points);assertEquals("ROCK_SKIN",copy.prayer);assertEquals(15,copy.drain);}
}
