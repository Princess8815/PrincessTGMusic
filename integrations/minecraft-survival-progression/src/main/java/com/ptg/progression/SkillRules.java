package com.ptg.progression;
import java.util.*;

public final class SkillRules {
    public static final int MAX_LEVEL=120;
    public static final long MIDAS_COOLDOWN_MS=60000;
    public static final int GOLD_SWIPE_COST=16;
    public static final int MAX_TREE_LOGS=256;
    public enum Skill { ATTACK, WOODCUTTING, MINING, HEALTH, STRENGTH, DEFENCE, RANGED, MAGIC }
    public static final int XP_RATE=20;
    public static int healthBonus(int level){return Math.max(0,(Math.min(MAX_LEVEL,level)-10)/6);}
    public static int strengthBonus(int level){return Math.max(0,(Math.min(MAX_LEVEL,level)-1)/12);}
    public static double defenceReduction(int level){return .30*Math.max(0,Math.min(MAX_LEVEL,level)-1)/119d;}
    public static boolean validCombatStyle(Skill s){return s==Skill.ATTACK||s==Skill.STRENGTH||s==Skill.DEFENCE;}
    public static int scaledXp(int base){return Math.max(0,base)*XP_RATE;}
    public enum Kind {
        SWORD(Skill.ATTACK), DAGGER(Skill.ATTACK), HEAVY(Skill.ATTACK), AXE(Skill.WOODCUTTING), PICKAXE(Skill.MINING);
        public final Skill skill;
        Kind(Skill s){skill=s;}
    }
    public enum Tier {
        WOOD(1,"Wooden",false), BRONZE(5,"Bronze",false), STONE(10,"Stone",false),
        COPPER(20,"Copper",false), IRON(20,"Iron",false), STEEL(25,"Steel",false), GOLD(30,"Golden",false),
        EMERALD(30,"Emerald",true), MITHRIL(45,"Mithril",false), DIAMOND(50,"Diamond",false), ADAMANT(65,"Adamant",false),
        OBSIDIAN(70,"Obsidian",true), RUNITE(85,"Runite",false), NETHERITE(90,"Netherite",false),
        TITANS(99,"Titans",true), GOD(120,"God",true);
        public final int required;
        public final String label;
        public final boolean rewardOnly;
        Tier(int r,String l,boolean reward){required=r;label=l;rewardOnly=reward;}
        public boolean smithable(){return this==BRONZE||this==STEEL||this==MITHRIL||this==ADAMANT||this==RUNITE;}
        public boolean custom(){return rewardOnly||smithable();}
        public boolean forgeable(){return smithable()||this==COPPER||this==IRON||this==GOLD;}
    }
    public record Gear(Tier tier,Kind kind) {}
    public record Resource(Skill skill,int level,int xp,boolean ordinaryMidas) {}
    private static final Map<String,Resource> RESOURCES=new HashMap<>();
    static {
        tree("oak",1);
        tree("birch",10);
        tree("poplar",15);
        tree("spruce",20);
        tree("jungle",30);
        tree("acacia",40);
        tree("dark_oak",50);
        tree("cherry",70);
        tree("mangrove",90);
        tree("crimson",99);
        tree("warped",120);
        tree("pale_oak",120);
        rock(1,5,true,"stone","granite","diorite","andesite");
        rock(1,5,false,"cobblestone");
        rock(5,9,false,"coal_ore","deepslate_coal_ore");
        rock(10,7,true,"deepslate","tuff");
        rock(10,7,false,"cobbled_deepslate");
        rock(10,12,false,"copper_ore","deepslate_copper_ore");
        rock(20,18,false,"iron_ore","deepslate_iron_ore");
        rock(30,23,false,"gold_ore","deepslate_gold_ore","nether_gold_ore","emerald_ore","deepslate_emerald_ore");
        rock(35,25,false,"lapis_ore","deepslate_lapis_ore","nether_quartz_ore");
        rock(40,28,false,"redstone_ore","deepslate_redstone_ore");
        rock(50,40,false,"diamond_ore","deepslate_diamond_ore");
        rock(70,45,false,"obsidian");
        rock(90,55,false,"crying_obsidian","ancient_debris");
        rock(99,65,false,"amethyst_cluster");
        rock(120,75,false,"amethyst_block");
    }
    private static void tree(String type,int level){
        int xp=10+level/5;
        for(String suffix:List.of("_log","_wood","_stem","_hyphae")){
            RESOURCES.put(type+suffix,new Resource(Skill.WOODCUTTING,level,xp,false));
            RESOURCES.put("stripped_"+type+suffix,new Resource(Skill.WOODCUTTING,level,xp,false));
        }
    }
    private static void rock(int level,int xp,boolean midas,String... names){
        for(String name:names)RESOURCES.put(name,new Resource(Skill.MINING,level,xp,midas));
    }
    public static Resource resource(String path){return RESOURCES.get(path);}
    public static boolean treeLog(String path){
        return !path.startsWith("stripped_")&&(path.endsWith("_log")||path.endsWith("_stem"))
            &&resource(path)!=null&&resource(path).skill()==Skill.WOODCUTTING;
    }
    public static Tier vanillaTier(String material){
        return switch(material){
            case "wooden"->Tier.WOOD;case "stone"->Tier.STONE;case "copper"->Tier.COPPER;
            case "iron"->Tier.IRON;case "golden"->Tier.GOLD;case "diamond"->Tier.DIAMOND;
            case "netherite"->Tier.NETHERITE;default->null;
        };
    }
    public static Gear vanillaGear(String item){
        for(Kind kind:Kind.values()){
            String suffix="_"+kind.name().toLowerCase(Locale.ROOT);
            if(item.endsWith(suffix)){
                Tier tier=vanillaTier(item.substring(0,item.length()-suffix.length()));
                if(tier!=null)return new Gear(tier,kind);
            }
        }
        return null;
    }
    public static boolean canUse(Gear gear,int level){return gear==null||level>=gear.tier().required;}
    private static final long[] XP_THRESHOLDS=new long[MAX_LEVEL+1];
    static {
        long points=0;
        for(int level=2;level<=MAX_LEVEL;level++){
            int n=level-1; points+=(long)Math.floor(n+300d*Math.pow(2d,n/7d));
            XP_THRESHOLDS[level]=points/4;
        }
    }
    public static long threshold(int level){
        return XP_THRESHOLDS[Math.max(1,Math.min(MAX_LEVEL,level))];
    }
    public static int level(long xp){
        if(xp<=0)return 1;
        int lo=1,hi=MAX_LEVEL;
        while(lo<hi){
            int mid=(lo+hi+1)/2;
            if(threshold(mid)<=xp)lo=mid; else hi=mid-1;
        }
        return lo;
    }
    public static long addXp(long xp,int gained){
        long cap=threshold(MAX_LEVEL);return Math.min(cap,Math.min(cap,Math.max(0,xp))+Math.max(0,gained));
    }
    public static boolean canHarvest(Resource resource,Gear gear,int level,boolean correctDrops,boolean placed){
        if(resource==null||placed)return true;
        if(level<resource.level())return false;
        if(resource.skill()==Skill.WOODCUTTING){
            // Level 1 oak is available to punch for initial tools.
            if(gear==null||gear.kind()!=Kind.AXE)return resource.level()==1;
            return canUse(gear,level);
        }
        return gear!=null&&gear.kind()==Kind.PICKAXE&&canUse(gear,level)&&correctDrops;
    }
    public static boolean canMidas(Resource resource,boolean placed,boolean claim,int miningLevel,long now,long readyAt){
        return resource!=null&&resource.ordinaryMidas()&&!placed&&claim
          && miningLevel>=Tier.GOLD.required&&miningLevel>=resource.level()&&now>=readyAt;
    }
}
