package com.ptg.prayer;
import java.util.*;
public final class PrayerRules {
 private PrayerRules(){}
 public enum Bone {
  BONES("Bones",45),BIG("Big Bones",150),ANCIENT("Ancient Bones",300),DRAGON("Dragon Bones",720);
  public final String label;public final int xp;Bone(String label,int xp){this.label=label;this.xp=xp;}
 }
 public enum Style {MELEE,RANGED,MAGIC,OTHER}
 public enum Prayer {
  THICK_SKIN("Thick Skin",1,100,0,0,0,10,0,0,0,false),
  BURST_OF_STRENGTH("Burst of Strength",4,100,10,0,0,0,0,0,0,false),
  ROCK_SKIN("Rock Skin",10,80,0,0,0,15,0,0,0,false),
  SUPERHUMAN_STRENGTH("Superhuman Strength",13,80,15,0,0,0,0,0,0,false),
  RAPID_RESTORE("Rapid Restore",19,100,0,0,0,0,0,0,0,true),
  PROTECT_MAGIC("Protect from Magic",37,40,0,0,0,0,0,35,0,false),
  PROTECT_MISSILES("Protect from Missiles",40,40,0,0,0,0,35,0,0,false),
  PROTECT_MELEE("Protect from Melee",43,40,0,0,0,35,0,0,0,false),
  EAGLE_EYE("Eagle Eye",44,60,0,15,0,0,0,0,0,false),
  MYSTIC_MIGHT("Mystic Might",45,60,0,0,15,0,0,0,0,false),
  PIETY("Piety",70,40,20,0,0,20,0,0,0,false),
  RIGOUR("Rigour",74,40,0,20,0,0,15,0,0,false),
  AUGURY("Augury",77,40,0,0,20,0,0,15,0,false),
  DEVOTION("Devotion",99,30,0,0,0,25,25,25,25,false),
  TRANSCENDENCE("Transcendence",120,20,20,20,20,30,30,30,30,false);
  public final String label;public final int required,drainTicks,melee,ranged,magic,defMelee,defRanged,defMagic,defOther;public final boolean heal;
  Prayer(String l,int req,int drain,int m,int r,int g,int dm,int dr,int dg,int dOther,boolean h){label=l;required=req;drainTicks=drain;melee=m;ranged=r;magic=g;defMelee=dm;defRanged=dr;defMagic=dg;defOther=dOther;heal=h;}
  public int attack(Style s){return switch(s){case MELEE->melee;case RANGED->ranged;case MAGIC->magic;default->0;};}
  public int defence(Style s){return switch(s){case MELEE->defMelee;case RANGED->defRanged;case MAGIC->defMagic;default->defOther;};}
  public String description(){StringJoiner j=new StringJoiner(", ");for(Style s:Style.values()){if(attack(s)>0)j.add("+"+attack(s)+"% "+s.name().toLowerCase(Locale.ROOT)+" attack");if(defence(s)>0)j.add("-"+defence(s)+"% "+s.name().toLowerCase(Locale.ROOT)+" hostile damage");}if(heal)j.add("Heal 1 HP every 10 seconds");return j.toString();}
 }
 static final long[] XP=new long[121];static{long sum=0;for(int l=2;l<=120;l++){int n=l-1;sum+=(long)Math.floor(n+300*Math.pow(2,n/7.0));XP[l]=sum/4;}}
 public static long threshold(int level){return XP[Math.max(1,Math.min(120,level))];}
 public static int level(long xp){int low=1,high=120;while(low<high){int mid=(low+high+1)/2;if(XP[mid]<=xp)low=mid;else high=mid-1;}return low;}
 static final Set<String> REGULAR=Set.of("axolotl","bat","chicken","cod","salmon","tropical_fish","pufferfish","tadpole","frog","rabbit","parrot","cat","ocelot","fox","wolf","skeleton","stray","bogged","parched","zombie","husk","drowned","zombie_villager","villager","wandering_trader","pillager","vindicator","evoker","illusioner","witch","piglin","piglin_brute","zombified_piglin","enderman","phantom","guardian","strider");
 static final Set<String> BIG=Set.of("cow","mooshroom","pig","sheep","horse","donkey","mule","skeleton_horse","zombie_horse","goat","llama","trader_llama","camel","camel_husk","polar_bear","panda","hoglin","zoglin","ravager","sniffer","turtle","dolphin","armadillo","elder_guardian");
 static final Set<String> ANCIENT=Set.of("wither_skeleton","wither","giant","warden");
 public static Bone bone(String id){if(id==null)return null;return id.equals("ender_dragon")?Bone.DRAGON:ANCIENT.contains(id)?Bone.ANCIENT:BIG.contains(id)?Bone.BIG:REGULAR.contains(id)?Bone.BONES:null;}
 public static long award(long xp,int amount){return Math.min(threshold(120),Math.max(0,xp)+Math.max(0,amount));}
}
