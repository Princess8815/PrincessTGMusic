package com.princesstg.minecraftlink;

import com.google.gson.Gson;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.ChatFormatting;
import net.minecraft.core.component.DataComponents;
import net.minecraft.network.chat.Component;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.stats.Stats;
import net.minecraft.world.SimpleContainer;
import net.minecraft.world.SimpleMenuProvider;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.inventory.ContainerInput;
import net.minecraft.world.inventory.MenuType;
import net.minecraft.world.inventory.Slot;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.component.ItemLore;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Collections;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.Arrays;
import java.text.NumberFormat;
import java.io.InputStream;

/**
 * Vanilla 3-row chest protocol, server-side only, compatible with Java and
 * Floodgate/Geyser clients. Its display stacks are never player inventory.
 */
public final class PlayerProfilePanel {
    private static final URI ENDPOINT=URI.create("https://princesstg-cd-store-live.transgirl1991.workers.dev/minecraft/server-profile");
    private static final String PROFILE_URL="https://princesstg-creations.com/pages/profile.html";
    private static final Gson GSON=new Gson();
    private static final HttpClient HTTP=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5))
        .followRedirects(HttpClient.Redirect.NEVER).build();
    private static final Set<UUID> IN_FLIGHT=ConcurrentHashMap.newKeySet();
    // Per-session cooldown avoids opening/closes creating a request flood. The
    // bounded map is pruned on use; entries expire after one minute.
    private static final ConcurrentHashMap<UUID,Long> LAST= new ConcurrentHashMap<>();
    private static final long THROTTLE=3_000_000_000L;
    private PlayerProfilePanel(){}

    /** Settings-menu integration hook. Use on the server thread with actual player. */
    public static int open(ServerPlayer player){
        MinecraftServer server=player.level().getServer();
        if(!realSession(server,player))return 0;
        boolean opened=player.openMenu(new SimpleMenuProvider((id,inventory,owner)->new ProfileMenu(id,inventory,player),
            Component.literal("PrincessTG | Player Menu").withStyle(ChatFormatting.LIGHT_PURPLE,ChatFormatting.BOLD))).isPresent();
        if(opened&&player.containerMenu instanceof ProfileMenu menu) refresh(player,menu);
        return opened?1:0;
    }
    static boolean realSession(MinecraftServer server,ServerPlayer player){
        return server!=null&&server.getPlayerList().getPlayer(player.getUUID())==player&&player.connection!=null;
    }

    private static void refresh(ServerPlayer player,ProfileMenu menu) {
        MinecraftServer server=player.level().getServer();
        if(!realSession(server,player)||player.containerMenu!=menu)return;
        String secret=System.getenv("PTG_MINECRAFT_PROFILE_SECRET");
        AccountLinkMod.Identity identity;
        try { identity=AccountLinkMod.authenticatedIdentity(server,player); }
        catch(ReflectiveOperationException|RuntimeException e){identity=null;}
        if(identity==null||secret==null||!secret.matches("[0-9a-fA-F]{64}")){
            menu.edition=identity==null?"Game session":edition(identity.edition());
            menu.draw(ProfileView.UNAVAILABLE); return;
        }
        menu.edition=edition(identity.edition());
        UUID session=player.getUUID();
        long now=System.nanoTime();
        if(LAST.size()>512)LAST.entrySet().removeIf(e->now-e.getValue()>60_000_000_000L);
        Long previous=LAST.get(session);
        if(previous!=null&&now-previous<THROTTLE){
            player.sendSystemMessage(Component.literal("Please wait a moment before refreshing your profile."));
            if(menu.view.state()==ProfileView.State.CHECKING)menu.draw(ProfileView.UNAVAILABLE);
            return;
        }
        if(IN_FLIGHT.size()>=32||!IN_FLIGHT.add(session)){
            player.sendSystemMessage(Component.literal("Profile server is busy. Refresh in a few seconds."));
            if(menu.view.state()==ProfileView.State.CHECKING)menu.draw(ProfileView.UNAVAILABLE);
            return;
        }
        LAST.put(session,now);
        menu.draw(ProfileView.CHECKING);
        String payload=GSON.toJson(Map.of("edition",identity.edition(),"minecraftId",identity.id(),"minecraftName",identity.name()));
        HttpRequest request=HttpRequest.newBuilder(ENDPOINT).timeout(Duration.ofSeconds(10))
            .header("Content-Type","application/json").header("Authorization","Bearer "+secret)
            .POST(HttpRequest.BodyPublishers.ofString(payload)).build();
        HTTP.sendAsync(request,HttpResponse.BodyHandlers.ofString()).whenComplete((response,error)->{
            IN_FLIGHT.remove(session);
            ProfileView result=ProfileView.UNAVAILABLE;
            if(error==null&&response.statusCode()==200)result=ProfileView.parse(response.body());
            final ProfileView resolved=result;
            // Avoid disclosing a stale result after disconnect/menu-close/menu-reopen.
            server.execute(()->{if(realSession(server,player)&&player.containerMenu==menu)menu.draw(resolved);});
        });
    }
    private static String edition(String edition){return edition.equals("bedrock")?"Bedrock":"Java";}
    static String format(long value){return NumberFormat.getIntegerInstance(Locale.US).format(value);}
    private static ItemStack label(Item item,String name,ChatFormatting color,String... lore) {
        ItemStack stack=new ItemStack(item);
        stack.set(DataComponents.CUSTOM_NAME,Component.literal(name).withStyle(color).withStyle(ChatFormatting.BOLD));
        stack.set(DataComponents.LORE,new ItemLore(Arrays.stream(lore).map(s->(Component)Component.literal(s).withStyle(ChatFormatting.GRAY)).toList()));
        return stack;
    }
    static String rewardLine(ProfileView view){
        return switch(view.bonusStatus()){
            case "claimed" -> "500 Star Coins • already received";
            case "used" -> "One-time reward already used";
            case "pending" -> "500 Star Coins • processing";
            case "eligible" -> "Link & confirm • 500 Star Coins once";
            case "disabled" -> "Link reward not enabled yet";
            case "checking" -> "Checking link reward…";
            default -> "Link reward unavailable";
        };
    }
    private record Skill(long xp,int level){}
    static Skill skill(UUID player,String key){
        try {
            if(key.equals("CONSTRUCTION")){
                if(!FabricLoader.getInstance().isModLoaded("ptg-construction"))return null;
                Class<?> c=Class.forName("com.ptg.construction.ConstructionMod");
                long xp=((Number)c.getMethod("constructionXp",UUID.class).invoke(null,player)).longValue();
                int level=((Number)c.getMethod("constructionLevel",UUID.class).invoke(null,player)).intValue();
                return xp<0||level<1?null:new Skill(xp,level);
            }
            if(key.equals("SAILING")){
                if(!FabricLoader.getInstance().isModLoaded("ptg_sailing"))return null;
                Class<?> c=Class.forName("com.ptg.sailing.SailingProgression");
                long xp=((Number)c.getMethod("getXp",UUID.class,String.class).invoke(null,player,"sailing")).longValue();
                int level=((Number)c.getMethod("getLevel",UUID.class,String.class).invoke(null,player,"sailing")).intValue();
                return xp<0||level<1?null:new Skill(xp,level);
            }
            if(key.equals("AGILITY")){
                if(!FabricLoader.getInstance().isModLoaded("ptg-agility"))return null;
                Class<?> c=Class.forName("com.ptg.agility.AgilityMod");
                long xp=((Number)c.getMethod("agilityXp",UUID.class).invoke(null,player)).longValue();
                int level=((Number)c.getMethod("agilityLevel",UUID.class).invoke(null,player)).intValue();
                return xp<0||level<1?null:new Skill(xp,level);
            }
            if(key.equals("PRAYER")){
                if(!FabricLoader.getInstance().isModLoaded("ptg-prayer"))return null;
                Class<?> c=Class.forName("com.ptg.prayer.PrayerMod");
                long xp=((Number)c.getMethod("prayerXp",UUID.class).invoke(null,player)).longValue();
                int level=((Number)c.getMethod("prayerLevel",UUID.class).invoke(null,player)).intValue();
                return xp<0||level<1?null:new Skill(xp,level);
            }
            if(key.equals("SUMMONING")){
                if(!FabricLoader.getInstance().isModLoaded("ptg_summoning"))return null;
                Class<?> c=Class.forName("com.ptg.summoning.SummoningProgression");
                long xp=((Number)c.getMethod("getXp",UUID.class,String.class).invoke(null,player,"summoning")).longValue();
                int level=((Number)c.getMethod("getLevel",UUID.class,String.class).invoke(null,player,"summoning")).intValue();
                return xp<0||level<1?null:new Skill(xp,level);
            }
            if(key.equals("FARMING")){
                if(!FabricLoader.getInstance().isModLoaded("ptg-farming"))return null;
                Class<?> c=Class.forName("com.ptg.farming.FarmingMod");
                long xp=((Number)c.getMethod("farmingXp",UUID.class).invoke(null,player)).longValue();
                int level=((Number)c.getMethod("farmingLevel",UUID.class).invoke(null,player)).intValue();
                return xp<0||level<1?null:new Skill(xp,level);
            }
            if(key.equals("RUNECRAFTING")){
                Class<?> c=Class.forName("com.ptg.runewands.RuneWands");
                long xp=((Number)c.getMethod("skillXp",UUID.class,String.class).invoke(null,player,"runecrafting")).longValue();
                int level=((Number)c.getMethod("skillLevel",UUID.class,String.class).invoke(null,player,"runecrafting")).intValue();
                return xp<0||level<1?null:new Skill(xp,level);
            }
            if(key.equals("FLETCHING")){
                if(!FabricLoader.getInstance().isModLoaded("ptg-fletching"))return null;
                Class<?> c=Class.forName("com.ptg.fletching.FletchingMod");
                long xp=((Number)c.getMethod("fletchingXp",UUID.class).invoke(null,player)).longValue();
                int level=((Number)c.getMethod("fletchingLevel",UUID.class).invoke(null,player)).intValue();
                return xp<0||level<1?null:new Skill(xp,level);
            }
            if(key.equals("SMITHING")){
                if(!FabricLoader.getInstance().isModLoaded("ptg_metals"))return null;
                Class<?> c=Class.forName("com.ptg.metals.MetalProgression");
                long xp=((Number)c.getMethod("getXp",UUID.class,String.class).invoke(null,player,"smithing")).longValue();
                int level=((Number)c.getMethod("getLevel",UUID.class,String.class).invoke(null,player,"smithing")).intValue();
                return xp<0||level<1?null:new Skill(xp,level);
            }
            if(key.equals("FISHING")||key.equals("COOKING")){
                if(!FabricLoader.getInstance().isModLoaded("ptg_fishing_cooking"))return null;
                Class<?> c=Class.forName("com.princesstg.fishingcooking.FishingCookingApi");
                long xp=((Number)c.getMethod("experience",UUID.class,String.class).invoke(null,player,key.toLowerCase(Locale.ROOT))).longValue();
                int level=((Number)c.getMethod("level",UUID.class,String.class).invoke(null,player,key.toLowerCase(Locale.ROOT))).intValue();
                return xp<0||level<1?null:new Skill(xp,level);
            }
            if(!FabricLoader.getInstance().isModLoaded("ptg-survival-progression"))return null;
            Class<?> c=Class.forName("com.ptg.progression.ProgressionMod");
            long xp=((Number)c.getMethod("skillXp",UUID.class,String.class).invoke(null,player,key.toLowerCase(Locale.ROOT))).longValue();
            int level=((Number)c.getMethod("skillLevel",UUID.class,String.class).invoke(null,player,key.toLowerCase(Locale.ROOT))).intValue();
            return xp<0||level<1?null:new Skill(xp,level);
        }catch(ReflectiveOperationException|RuntimeException|LinkageError ignored){return null;}
    }
    static long xpAt(int level){
        long points=0;for(int n=1;n<Math.max(1,Math.min(120,level));n++)points+=(long)Math.floor(n+300*Math.pow(2,n/7.0));
        return points/4;
    }
    static String xpProgress(Skill skill){
        return skill.level()>=120?"Max level reached":"Next level: "+format(Math.max(0,xpAt(skill.level()+1)-skill.xp()))+" XP remaining";
    }
    private static ItemStack skillLabel(ServerPlayer player,Item icon,String name,String key){
        Skill skill=skill(player.getUUID(),key);
        return skill==null?label(icon,name+" • unavailable",ChatFormatting.DARK_GRAY,"Skill service not installed or available.")
            :label(icon,name+" • Level "+skill.level(),ChatFormatting.AQUA,"XP: "+format(skill.xp()),xpProgress(skill),"Click for your skill guide.");
    }

    static final class ProfileMenu extends AbstractContainerMenu {
        private final ServerPlayer owner;
        private final SimpleContainer display=new SimpleContainer(27);
        private ProfileView view=ProfileView.UNAVAILABLE;
        private String edition="Game session";
        private String page="home";
        private final java.util.ArrayDeque<String> history=new java.util.ArrayDeque<>();
        ProfileMenu(int id,Inventory inventory,ServerPlayer owner){
            super(MenuType.GENERIC_9x3,id);
            this.owner=owner;
            for(int row=0;row<3;row++)for(int col=0;col<9;col++){
                int i=row*9+col;
                addSlot(new Slot(display,i,8+18*col,18+18*row,Slot.Section.CONTAINER){
                    @Override public boolean mayPlace(ItemStack stack){return false;}
                    @Override public boolean mayPickup(Player player){return false;}
                });
            }
            addStandardInventorySlots(inventory,8,85);
            draw(ProfileView.CHECKING);
        }
        void repaint(){draw(view);}
        void draw(ProfileView next){
            view=next;
            display.clearContent();
            if(!page.equals("profile")){drawGuide();broadcastChanges();return;}
            long seconds=Math.max(0,owner.getStats().getValue(Stats.CUSTOM,Stats.PLAY_TIME)/20L);
            display.setItem(0,label(Items.NAME_TAG,owner.getGameProfile().name(),ChatFormatting.LIGHT_PURPLE,
                "Edition: "+edition,"Game mode: "+owner.gameMode.getGameModeForPlayer().getName(),"Membership: "+java.util.Objects.toString(MembershipAccess.membershipTier(owner),"Checking / unavailable"),"Your own private profile"));
            display.setItem(2,label(Items.CLOCK,"Play time",ChatFormatting.AQUA,format(seconds/3600)+"h "+(seconds/60%60)+"m",
                "Deaths: "+format(Math.max(0,owner.getStats().getValue(Stats.CUSTOM,Stats.DEATHS))),
                "Mobs defeated: "+format(Math.max(0,owner.getStats().getValue(Stats.CUSTOM,Stats.MOB_KILLS)))));
            display.setItem(4,label(Items.EXPERIENCE_BOTTLE,"Minecraft XP • Level "+owner.experienceLevel,ChatFormatting.GREEN,
                "Vanilla total XP: "+format(Math.max(0,owner.totalExperience))));
            String status=switch(next.state()){
                case LINKED -> "Website account • Linked";
                case UNLINKED -> next.bonusStatus().equals("unavailable")?"Website account • unavailable":"Website account • Not linked";
                case CHECKING -> "Website account • Checking";
                case UNAVAILABLE -> "Website account • Unavailable";
            };
            ChatFormatting statusColor=next.state()==ProfileView.State.LINKED?ChatFormatting.GREEN:ChatFormatting.YELLOW;
            display.setItem(6,label(Items.BOOK,status,statusColor,"Click for account-link instructions.", "No website password is requested."));
            display.setItem(9,skillLabel(owner,Items.IRON_SWORD,"Attack","ATTACK"));
            display.setItem(10,skillLabel(owner,Items.BLAZE_POWDER,"Strength","STRENGTH"));
            display.setItem(11,skillLabel(owner,Items.SHIELD,"Defence","DEFENCE"));
            display.setItem(12,skillLabel(owner,Items.COOKED_BEEF,"Health","HEALTH"));
            display.setItem(13,skillLabel(owner,Items.IRON_AXE,"Woodcutting","WOODCUTTING"));
            display.setItem(14,skillLabel(owner,Items.IRON_PICKAXE,"Mining","MINING"));
            display.setItem(15,skillLabel(owner,Items.BOW,"Ranged","RANGED"));
            display.setItem(16,skillLabel(owner,Items.BLAZE_ROD,"Magic","MAGIC"));
            display.setItem(17,label(Items.ANVIL,"More skills →",ChatFormatting.AQUA,"Construction, Fishing, Cooking, Smithing","Fletching, Runecrafting, Farming","Summoning, Prayer, Agility and Sailing."));
            display.setItem(8,label(Items.APPLE,"Health & food",ChatFormatting.RED,
                String.format(Locale.US,"Health: %.1f / %.1f",owner.getHealth(),owner.getMaxHealth()),
                "Food heals directly in Survival.","Click for the food guide."));
            Long gold=localGold(owner.getUUID());
            display.setItem(18,label(Items.GOLD_NUGGET,"Gold Coins • "+(gold==null?"—":format(gold)),ChatFormatting.GOLD,
                gold==null?"Local currency service unavailable.":"In-game Survival economy.", "Separate from website Star Coins."));
            String coins=next.starCoins()!=null?"Star Coins • "+format(next.starCoins()):"Star Coins • —";
            display.setItem(19,label(Items.GOLD_INGOT,coins,ChatFormatting.GOLD,
                next.starCoins()!=null?"Live PrincessTG website wallet":"Balance shown only after verified account link",
                "Not a separate Minecraft currency."));
            display.setItem(22,label(Items.AMETHYST_SHARD,rewardLine(next),ChatFormatting.LIGHT_PURPLE,
                "One-time total for your verified linked account.","Visit your PrincessTG website profile to link.","Click for instructions."));
            display.setItem(21,label(Items.IRON_SWORD,"Combat XP • "+combatStyle(owner),ChatFormatting.GOLD,"Select Attack, Strength or Defence.","Health XP is trained separately."));
            display.setItem(20,label(Items.WRITABLE_BOOK,"Guides",ChatFormatting.LIGHT_PURPLE,"Click for all guides."));
            display.setItem(23,label(Items.BONE,"Prayer controls",ChatFormatting.GOLD,prayerStatus(owner),"Open native prayer selection."));
            display.setItem(24,label(Items.COMPASS,"Refresh profile",ChatFormatting.AQUA,"Updates skills and verified website balance."));
            display.setItem(25,label(Items.ARROW,"Back to Player Menu",ChatFormatting.AQUA));
            display.setItem(26,label(Items.BARRIER,"Close profile",ChatFormatting.RED,"Returns to the game."));
            broadcastChanges();
        }
        private static String prayerStatus(ServerPlayer p){
            try{
                if(!FabricLoader.getInstance().isModLoaded("ptg-prayer"))return "Prayer unavailable.";
                Class<?> c=Class.forName("com.ptg.prayer.PrayerMod");
                int points=((Number)c.getMethod("prayerPoints",UUID.class).invoke(null,p.getUUID())).intValue();
                int max=((Number)c.getMethod("prayerLevel",UUID.class).invoke(null,p.getUUID())).intValue();
                String active=(String)c.getMethod("activePrayer",UUID.class).invoke(null,p.getUUID());
                return points<0||max<1?"Prayer unavailable.":"Points: "+points+" / "+max+" • "+(active==null||active.isBlank()?"None":active);
            }catch(ReflectiveOperationException|RuntimeException|LinkageError e){return "Prayer unavailable.";}
        }
        private void openPrayerControls(){
            try{
                if(!FabricLoader.getInstance().isModLoaded("ptg-prayer")||!realSession(owner.level().getServer(),owner))throw new IllegalStateException();
                Class.forName("com.ptg.prayer.PrayerMod").getMethod("openMenu",ServerPlayer.class).invoke(null,owner);
            }catch(ReflectiveOperationException|RuntimeException|LinkageError e){owner.sendSystemMessage(Component.literal("Prayer controls are unavailable."));}
        }
        private void openBankControls(){
            try{
                if(!realSession(owner.level().getServer(),owner))throw new IllegalStateException();
                // Executes exactly the normal player command; the bank module
                // validates actual registered booth proximity and world scope.
                owner.level().getServer().getCommands().performPrefixedCommand(owner.createCommandSourceStack(),"bank");
            }catch(RuntimeException|LinkageError e){owner.sendSystemMessage(Component.literal("Bank is unavailable here. Visit a registered bank booth."));}
        }
        private static Long localGold(UUID who){
            try{
                long balance=((Number)Class.forName("com.ptg.exchange.GrandExchangeApi").getMethod("goldCoins",UUID.class).invoke(null,who)).longValue();
                return balance<0?null:balance;
            }catch(ReflectiveOperationException|LinkageError|RuntimeException e){return null;}
        }
        private static String claimCount(UUID who){
            try{return String.valueOf(Class.forName("com.ptg.construction.ConstructionMod").getMethod("claimedChunks",UUID.class).invoke(null,who));}
            catch(ReflectiveOperationException|LinkageError|RuntimeException e){return "—";}
        }
        private static String combatStyle(ServerPlayer p){
            try{
                if(!FabricLoader.getInstance().isModLoaded("ptg-survival-progression"))return "unavailable";
                String style=(String)Class.forName("com.ptg.progression.ProgressionMod").getMethod("combatStyle",UUID.class).invoke(null,p.getUUID());
                return Set.of("attack","strength","defence").contains(style)?style:"unavailable";
            }catch(ReflectiveOperationException|RuntimeException|LinkageError e){return "unavailable";}
        }
        private void combatChoice(int slot,Item icon,String style){
            String current=combatStyle(owner),name=style.substring(0,1).toUpperCase(Locale.ROOT)+style.substring(1);
            boolean selected=current.equals(style);
            display.setItem(slot,label(icon,(selected?"✓ ":"")+name,selected?ChatFormatting.GREEN:ChatFormatting.YELLOW,
                current.equals("unavailable")?"Combat progression unavailable.":selected?"Currently selected":"Click to train "+name,
                "XP from eligible hostile melee hits."));
        }
        private void selectStyle(String style){
            if(!Set.of("attack","strength","defence").contains(style))return;
            try {
                if(!FabricLoader.getInstance().isModLoaded("ptg-survival-progression"))throw new IllegalStateException();
                Object changed=Class.forName("com.ptg.progression.ProgressionMod").getMethod("setCombatStyle",UUID.class,String.class).invoke(null,owner.getUUID(),style);
                if(!Boolean.TRUE.equals(changed))throw new IllegalStateException();
                draw(view);
            }catch(ReflectiveOperationException|RuntimeException|LinkageError e){
                owner.sendSystemMessage(Component.literal("Combat progression is not available."));
            }
        }
        private void card(int slot,Item icon,String title,String... lore){display.setItem(slot,label(icon,title,ChatFormatting.AQUA,lore));}
        private void openPage(String newPage){history.push(page);page=newPage;draw(view);}
        private void backPage(){page=history.isEmpty()?"home":history.pop();draw(view);}
        private void drawGuide(){
            String back=history.peek();
            String backLabel=switch(back==null?"profile":back){case "guides"->"Back to guides";case "TRADE_STATS"->"Back to life & trade";case "MAGIC"->"Back to Magic";case "WANDS"->"Back to wands";case "ENCHANT"->"Back to inscriptions";case "home"->"Back to menu";default->"Back to stats";};
            if(!page.equals("home"))display.setItem(24,label(Items.ARROW,backLabel,ChatFormatting.AQUA));
            display.setItem(26,label(Items.BARRIER,"Close menu",ChatFormatting.RED));
            if(page.equals("home")){
                card(4,Items.CLOCK,"Player menu","RuneScape-inspired native game tabs.","Select a tab with mouse or controller.");
                card(9,Items.EXPERIENCE_BOTTLE,"Skills","All 19 skills, levels and XP.");
                card(10,Items.IRON_SWORD,"Combat","Select combat XP mode.");
                card(11,Items.BONE,"Prayer","Activate a prayer in the native menu.",prayerStatus(owner));
                card(12,Items.BLAZE_ROD,"Magic","Spell gates, runes and inscriptions.");
                card(13,Items.AXOLOTL_BUCKET,"Summoning","Familiar tiers and controls.");
                card(14,Items.NAME_TAG,"Character & inventory","Health, identity and carried items.");
                card(15,Items.ENDER_CHEST,"Bank","Bank information and booth access.");
                card(16,Items.WRITABLE_BOOK,"Quests","Not implemented yet.");
                card(17,Items.BOOK,"Guides","Complete guide directory.");
                card(20,Items.CLOCK,"Survival HUD • "+(SurvivalHud.currentlyEnabled(owner)?"On":"Off"),"Toggle compact status strip.","Only shown in eligible Survival worlds.");
                return;
            }
            if(page.equals("guides")){
                card(0,Items.IRON_SWORD,"Attack","Combat levels and gold sword.");
                card(1,Items.BLAZE_POWDER,"Strength","Train melee damage.");
                card(2,Items.SHIELD,"Defence","Train protection against hostile attacks.");
                card(3,Items.COOKED_BEEF,"Health","Train health and increase max hearts.");
                card(4,Items.IRON_AXE,"Woodcutting","Natural trees and gold axe.");
                card(5,Items.IRON_PICKAXE,"Mining","Natural resources and gold pickaxe.");
                card(6,Items.BRICKS,"Construction & land","Claims, portals, house upgrades.");
                card(7,Items.FISHING_ROD,"Fishing","Fishing tiers and rod use.");
                card(8,Items.COOKED_SALMON,"Cooking","Cook fish, avoid burns, heal.");
                card(10,Items.BOW,"Ranged","Bows, crossbows and projectiles.");
                card(12,Items.BLAZE_ROD,"Magic","Wands, spell damage and elements.");
                card(14,Items.AMETHYST_SHARD,"Runecrafting","Rune essence, altar tiers and output.");
                card(16,Items.WHEAT,"Farming","Grow crops on authorized land.");
                card(9,Items.IRON_SWORD,"Combat XP style","Choose Attack, Strength or Defence.");
                card(11,Items.BOOK,"Account linking","Website wallet and 500 Star Coins.");
                card(13,Items.PAPER,"Chat rules","Respect fellow players.");
                card(15,Items.CLOCK,"Player Menu","Controls and free replacement.");
                card(17,Items.BOW,"Wooden bows","Wood type determines bow properties.");
                card(18,Items.GOLD_NUGGET,"Grand Exchange","Local Gold Coins, escrow and trading.");
                card(20,Items.AXOLOTL_BUCKET,"Summoning","Actual axolotl familiars and buffs.");
                card(21,Items.ENDER_CHEST,"Bank","Shared personal bank and slot upgrades.");
                card(19,Items.AMETHYST_SHARD,"Wands & rune altars","Find altars, create runes and cast.");
                card(22,Items.ANVIL,"Smithing","Alloy preparation, smelting and forging.");
                card(23,Items.BOW,"Fletching","Craft bows, inert wands and arrows.");
                card(25,Items.BOOK,"More skill guides","Prayer, Agility and Sailing guides.");
                return;
            }
            card(23,Items.EXPERIENCE_BOTTLE,"XP curve","RuneScape curve for levels 1–120.","L10: 1,154 XP","L99: 13,034,431 XP","L120: 104,273,167 XP");
            switch(page){
                case "ATTACK","WOODCUTTING","MINING" -> {
                    Item icon=page.equals("ATTACK")?Items.IRON_SWORD:page.equals("WOODCUTTING")?Items.IRON_AXE:Items.IRON_PICKAXE;
                    String title=page.equals("ATTACK")?"Attack":page.equals("WOODCUTTING")?"Woodcutting":"Mining";
                    display.setItem(1,skillLabel(owner,icon,title,page));
                    card(3,Items.OAK_LOG,"How to train",page.equals("ATTACK")?"Choose Attack; hit hostile mobs directly.":page.equals("WOODCUTTING")?"Harvest eligible registered grove trees.":"Mine natural resources.","Vanilla Survival dimensions only.","Placed resources give no XP.");
                    card(5,Items.STONE,"Gear unlocks: 1–30","Wood: 1 • Bronze: 5 • Stone: 10","Iron/Copper: 20 • Steel: 25","Gold/Emerald: 30","Emerald also requires its quest.");
                    card(7,Items.DIAMOND,"Gear unlocks: 45–120","Mithril: 45 • Diamond: 50","Adamant: 65 • Obsidian: 70","Runite: 85 • Netherite: 90","Titans: 99 • God: 120","Obsidian/minigame & boss-tier access","depend on their respective unlocks.");
                    String[] special=page.equals("ATTACK")?new String[]{"Crouch + fully charged successful hit.","Disarms a surviving target.","Extra cost: 16 durability."}:page.equals("WOODCUTTING")?new String[]{"Golden Harvest: crouch + use grove tree.","Double logs from one eligible tree.","Tree regrows; XP is not doubled.","Cost: consumes gold axe."}:new String[]{"Crouch + use on natural ordinary stone.","Creates a real gold block.","Cost: destroys gold pickaxe.","60s cooldown; no XP."};
                    card(12,Items.GOLD_INGOT,"Gold special",special);
                    if(page.equals("WOODCUTTING"))card(10,Items.OAK_LOG,"Tree groves","Adventure trees: predefined groves only.","Eligible trees grown on own claim","can be harvested with Woodcutting level.","Placed building logs give no XP.","Poplar: Woodcutting level 15.");
                    card(14,Items.SHIELD,"Gear and protection","Axes need Attack for combat.","Picks need Attack for combat.","Locked weapons attack as fists.","Daggers: faster, lower damage.","Warhammers: slower, heavy damage.","World protections still apply.");
                }
                case "HEALTH" -> {
                    display.setItem(1,skillLabel(owner,Items.COOKED_BEEF,"Health","HEALTH"));
                    card(3,Items.APPLE,"How to train Health","Starts level 10: 1,154 XP, 10 hearts.","Earn XP from legitimate hostile kills","in melee, Ranged or Magic.","Max level: 120. No PvP XP.");
                    card(5,Items.GOLDEN_APPLE,"Extra maximum health","+1 HP (half heart) per 6 levels above 10.","Up to +18 HP at level 120.","Actual current/max HP is on your profile.");
                }
                case "STRENGTH" -> {
                    display.setItem(1,skillLabel(owner,Items.BLAZE_POWDER,"Strength","STRENGTH"));
                    card(3,Items.IRON_SWORD,"How to train Strength","Choose Strength as combat XP style.","Earn XP from successful hostile melee hits.","Starts at 1. Max level 120. No PvP XP.");
                    card(5,Items.SHIELD,"Melee damage bonus","+1 damage per 12 levels above 1.","Up to +9 damage at level 120.","Attack gear requirements still apply.","Locked weapons use trained fist damage.");
                }
                case "DEFENCE" -> {
                    display.setItem(1,skillLabel(owner,Items.SHIELD,"Defence","DEFENCE"));
                    card(3,Items.IRON_SWORD,"How to train Defence","Choose Defence as combat XP style.","Direct hostile melee hits earn XP.","Starts at 1. Max level 120. No PvP XP.");
                    card(5,Items.SHIELD,"Hostile damage reduction","Increases linearly to 30% at level 120.","Survival hostile attackers only.","No PvP, fall or fire immunity.");
                    card(7,Items.IRON_CHESTPLATE,"Armor requirements","Leather/Turtle: 1 • Chainmail: 10","Bronze: 5 • Copper/Iron: 20","Steel: 25 • Gold: 30 • Mithril: 45","Diamond: 50 • Adamant: 65","Runite: 85 • Netherite: 90");
                }
                case "STYLE" -> {
                    combatChoice(3,Items.IRON_SWORD,"attack");
                    combatChoice(4,Items.BLAZE_POWDER,"strength");
                    combatChoice(5,Items.SHIELD,"defence");
                    card(13,Items.COOKED_BEEF,"Health training","Health XP is earned separately","from legitimate hostile kills.","Selected combat XP style persists.");
                }
                case "CONSTRUCTION" -> {
                    card(1,Items.BRICKS,"Construction level","Earn Construction XP by building","approved house upgrades.","Level cap 120.");
                    card(3,Items.GRASS_BLOCK,"Claim capacity","Maximum = floor(level² / 10),","minimum 1 chunk. New claims","must be adjacent to your land.");
                    card(5,Items.LODESTONE,"Your house portal","Enter ptg:claims via a town center.","Use /claim in the claims world.","Place first portal on solid ground","inside your first claim.","Use it to enter your starter room.");
                    card(7,Items.RAW_COPPER_BLOCK,"Construction hotspots","Use hammer twice on copper hotspot","to confirm materials and build.","15 rooms; 10 furniture tiers.");
                    card(9,Items.BARREL,"Personal plot storage","Construction 1: 27 slots • 10: 54","25: 81 • 50: 108 • 80: 162","Use hammer twice on empty single chest.","Upgrades preserve local storage pages.","Not a linked bank.");
                    card(11,Items.WOODEN_AXE,"Claim / release land","Use hammer twice in unclaimed chunk.","Crouch + use twice to release.","Anchor must be removed first.");
                    card(13,Items.PAPER,"Construction commands","/construction status","/construction rooms","/construction hammer","/construction recoverportal","/construction removeportal","/construction leave","/construction leaveclaims");
                    card(15,Items.LODESTONE,"Returning home","Use the house's return lodestone","to return to your saved portal.","/construction leaveclaims returns","to your originating town.");
                    card(17,Items.FURNACE,"Personal stations • 30–60","Furnace 30 • Smoker 40","Brewing 50 • Blast furnace 60","Public facilities remain usable.");
                    card(19,Items.SMITHING_TABLE,"Personal stations • 65–80","Smithing table 65 • Anvil 70","Enchanting table 75","Linked private bank 80.");
                    card(21,Items.ENDER_CHEST,"Build your linked private bank","Requires Construction 80.","Crouch + hammer twice on an empty","vanilla single chest, or use bank","hotspot in your starter house.");
                }
                case "FISHING" -> {
                    display.setItem(1,skillLabel(owner,Items.FISHING_ROD,"Fishing","FISHING"));
                    card(3,Items.FISHING_ROD,"How to train Fishing","Fishable water in vanilla Survival.","Reel in when a fish bites.","Successful catches award Fishing XP.");
                    card(5,Items.COD,"Fishing tiers 1–50","1 Shrimp • 10 River Perch","20 Trout • 30 Salmon","40 Pike • 50 Lobster");
                    card(7,Items.SALMON,"Fishing tiers 60–120","60 Swordfish • 70 Monkfish","80 Shark • 90 Manta Ray","99 Dragonfish • 110 Starlight Snapper","120 Legendary Axofin");
                    card(13,Items.COOKED_SALMON,"Cooking your catches","Train Cooking separately.","Cooked fish restore health.");
                }
                case "COOKING" -> {
                    display.setItem(1,skillLabel(owner,Items.COOKED_SALMON,"Cooking","COOKING"));
                    card(3,Items.FURNACE,"How to train Cooking","Cook eligible raw fish in furnaces,","smokers or campfires.","Same minimum level as Fishing tier.","Successful cooks earn Cooking XP.");
                    card(5,Items.COD,"Burn chance","Starts at up to 40% per fish tier.","Drops 2 percentage points per level","above the tier; reaches 0 by +20.","Level 120 fish has 0% burn chance.");
                    card(7,Items.GOLDEN_APPLE,"Food and healing","Hunger is disabled in Survival.","Food directly restores missing HP.","Other foods heal via food nutrition.","Overworld, Nether and End Survival.","No PTG custom world changes.");
                    card(11,Items.COOKED_SALMON,"Cooked fish healing • HP","Shrimp 3 • Perch 4 • Trout 5","Salmon 6 • Pike 7 • Lobster 8","Swordfish 9 • Monkfish 10","Shark 11 • Manta Ray 12","Dragonfish 14 • Snapper 16 • Axofin 18");
                    card(13,Items.CLOCK,"Eating cooldown","Shared 2-second cooldown after eating.","Swapping food does not bypass it.");
                }
                case "BOWS" -> {
                    card(1,Items.BOW,"Wood-specific bows","Shots / percent of base bow damage.","Normal charge and enchantments apply.","Fletching level required to craft.","Ranged skill required to use.");
                    card(3,Items.OAK_PLANKS,"Oak and forest bows","Oak: 384 / 100%","Spruce: 430 / 98%","Birch: 310 / 104%","Jungle: 340 / 106%");
                    card(5,Items.ACACIA_PLANKS,"Acacia and oak family","Acacia: 420 / 101%","Dark Oak: 490 / 108%","Pale Oak: 440 / 112%","Mangrove: 460 / 103%");
                    card(7,Items.CRIMSON_PLANKS,"Nether and specialty wood","Crimson: 510 / 114%","Warped: 550 / 107%","Bamboo: 220 / 103%","Cherry: 345 / 109%","Poplar: 300 / 95%");
                    card(12,Items.CRAFTING_TABLE,"Craft a wood bow","3 matching planks + 3 string.","Use vanilla bow shape; replace sticks","with the planks of the chosen wood.");
                    card(14,Items.ANVIL,"Repairs","Same-type repairs preserve variant.","Existing ordinary bows are unaffected.");
                }
                case "CHARACTER" -> {
                    int filled=0;for(int i=0;i<36;i++)if(!owner.getInventory().getItem(i).isEmpty())filled++;
                    card(3,Items.NAME_TAG,owner.getGameProfile().name(),"Edition: "+edition,"Mode: "+owner.gameMode.getGameModeForPlayer().getName(),"Your current character.");
                    card(5,Items.APPLE,"Current condition","Health: "+String.format(Locale.US,"%.1f / %.1f",owner.getHealth(),owner.getMaxHealth()),"Vanilla XP Level: "+owner.experienceLevel,prayerStatus(owner));
                    card(7,Items.CHEST,"Carried items","Inventory slots occupied: "+filled+" / 36","Main hand: "+owner.getMainHandItem().getHoverName().getString(),"Close the menu to access inventory.");
                    card(13,Items.EXPERIENCE_BOTTLE,"Full stats and currencies","Open Skills to view all levels,","website Star Coins and local Gold Coins.");
                }
                case "QUESTS" -> {
                    card(4,Items.WRITABLE_BOOK,"Quests","Adventure quest journal is not implemented yet.","No active quest list is shown.");
                }
                case "TRADE_STATS" -> {
                    card(19,Items.ANVIL,"Life & special skills","Skill stats • page 2","Click a skill to open its guide.");
                    Skill construction=skill(owner.getUUID(),"CONSTRUCTION");
                    display.setItem(1,construction==null?skillLabel(owner,Items.BRICKS,"Construction","CONSTRUCTION"):
                      label(Items.BRICKS,"Construction • Level "+construction.level(),ChatFormatting.AQUA,"XP: "+format(construction.xp()),xpProgress(construction),
                      "Claims: "+claimCount(owner.getUUID())+" / "+Math.max(1,construction.level()*construction.level()/10),"Click for your construction guide."));
                    display.setItem(2,skillLabel(owner,Items.WHEAT,"Farming","FARMING"));
                    display.setItem(3,skillLabel(owner,Items.FISHING_ROD,"Fishing","FISHING"));
                    display.setItem(5,skillLabel(owner,Items.ANVIL,"Smithing","SMITHING"));
                    display.setItem(6,skillLabel(owner,Items.BOW,"Fletching","FLETCHING"));
                    display.setItem(13,skillLabel(owner,Items.BONE,"Prayer","PRAYER"));
                    display.setItem(11,skillLabel(owner,Items.AMETHYST_SHARD,"Runecrafting","RUNECRAFTING"));
                    display.setItem(12,skillLabel(owner,Items.AXOLOTL_BUCKET,"Summoning","SUMMONING"));
                    display.setItem(4,skillLabel(owner,Items.COOKED_SALMON,"Cooking","COOKING"));
                    display.setItem(14,skillLabel(owner,Items.FEATHER,"Agility","AGILITY"));
                    display.setItem(15,skillLabel(owner,Items.OAK_BOAT,"Sailing","SAILING"));
                    card(20,Items.WRITABLE_BOOK,"All guides","Open the complete guide directory.");
                }
                case "GUIDES_MORE" -> {
                    card(3,Items.BONE,"Prayer","Bury bones, activate prayers, refill points.");
                    card(5,Items.FEATHER,"Agility","Obstacle courses, shortcuts and stamina.");
                    card(7,Items.OAK_BOAT,"Sailing","Ship tiers, actual docks and voyages.");
                }
                case "PRAYER" -> {
                    display.setItem(1,skillLabel(owner,Items.BONE,"Prayer","PRAYER"));
                    card(3,Items.BONE,"Training Prayer","Right-click a genuine bone to bury one.","Bones 45 XP • Big bones 150","Ancient bones 300 • Dragon bones 720.","RuneScape 1–120 XP curve.");
                    card(5,Items.QUARTZ_BLOCK,"Prayer points","Max points equals Prayer level.","One mutually exclusive prayer at a time.","Active prayers drain 1 point per 1–5s.","Use registered quartz altar to restore.","Altar cooldown: 10 seconds.");
                    card(7,Items.SHIELD,"Early prayers • levels 1–19","Thick Skin 1 • Burst of Strength 4","Rock Skin 10 • Superhuman Strength 13","Rapid Restore 19 • periodic healing.");
                    card(9,Items.SHIELD,"Protection prayers","Protect from Magic 37","Protect from Missiles 40","Protect from Melee 43","35% relevant hostile damage reduction.");
                    card(11,Items.BOW,"Offensive prayers","Eagle Eye 44: 15% ranged damage","Mystic Might 45: 15% magic damage","Piety 70: 20% melee / protection","Rigour 74: 20% ranged /15% protection","Augury 77: 20% magic /15% protection");
                    card(13,Items.GOLDEN_APPLE,"Elite prayers","Devotion 99: 25% hostile reduction.","Transcendence 120: 30% reduction","and 20% eligible damage.");
                    card(15,Items.PAPER,"Limits","Survival only; no PvP benefit.","Deactivates outside Survival.","No points, no active prayer.");
                    card(19,Items.BONE,"Genuine bone drops","Regular: small mammals/fish/humanoids.","Big: livestock/large mammals/turtles.","Ancient: Wither/Warden/giant/wither skeleton.","Dragon: Ender Dragon. Eligible player kills only.","Artificial, familiar, practice/PvP excluded.");
                    card(21,Items.BONE,"Burying only","Vanilla death bone loot is replaced by","one tagged genuine bone of its tier.","Old untagged bones cannot be buried.","No XP on drop; XP only by burying.");
                    card(17,Items.BONE,"Open Prayer controls",prayerStatus(owner),"Toggle in native Prayer menu.","Use /prayer to open directly.");
                }
                case "SAILING" -> {
                    display.setItem(1,skillLabel(owner,Items.OAK_BOAT,"Sailing","SAILING"));
                    card(3,Items.OAK_BOAT,"Train Sailing","Real main Overworld docks, 64+ blocks apart.","Validated cross-dock journey earns XP.","No same-dock or stationary XP.","Exact RuneScape curve, level 1–120.");
                    card(5,Items.COMPASS,"Ship tiers: level / materials / hull","Reed Skiff 1: 12 oak planks / 30","Harbor Sloop 20: 32 spruce planks / 55","Corsair Cutter 45: 24 iron ingots / 90","Tide Frigate 75: 36 gold ingots / 140","Starlight Galleon 99: 32 diamonds / 220");
                    card(7,Items.COMPASS,"Dock and launch","At registered dock, sneak-use compass","to purchase/unlock ship tier permanently.","Use compass to launch or dock aboard.","Right-click boat for native steering.");
                    card(11,Items.BLAZE_ROD,"Ship combat and repairs","Aim/use blaze rod to fire cannon.","Iron ingot use repairs 12 hull.","Actual encounter after real journey.","Range/aim/LOS/cooldown checked.","Lost ship: returning to dock launches fresh hull.");
                    card(13,Items.PAPER,"Sailing commands","/sailing, /sailing ships","/sailing select <id>","/sailing launch /dock /fire /repair","Ship status and hull in Sailing module.");
                    card(15,Items.GRASS_BLOCK,"Docks and islands","Actual docks/sites must be registered.","No teleport or automatic island placement.","Existing native steering unchanged.");
                }
                case "AGILITY" -> {
                    display.setItem(1,skillLabel(owner,Items.FEATHER,"Agility","AGILITY"));
                    card(3,Items.FEATHER,"Train Agility","Complete an authored physical course.","Start at registered marker, pass ordered","balance, jump, climb, vault and gate","checkpoints by actual movement.","XP only on validated complete lap.");
                    card(5,Items.LEATHER_BOOTS,"Sprint stamina","100% maximum; higher level helps.","Drain Lv1 3%/s; Lv120 1.4%/s.","Standing recovery Lv1 2%/s to Lv120 5%/s.","Walking recovers half pace.");
                    card(7,Items.CLOCK,"Exhaustion","Sprint stops at exhausted stamina.","Resume sprint at 10%.","Normal walking, flying, riding and","swimming remain unchanged.");
                    card(11,Items.GRASS_BLOCK,"Courses and shortcuts","Authors set level gates; starter level 1.","Only actual registered courses count.","Shortcuts require assigned skill level.","No automatic world placement.");
                    card(13,Items.PAPER,"Agility guide","/agility displays status and guidance.","Teleporting/incomplete route earns no XP.");
                }
                case "FLETCHING" -> {
                    display.setItem(1,skillLabel(owner,Items.BOW,"Fletching","FLETCHING"));
                    card(3,Items.BOW,"How to train Fletching","Craft bows, inert wands and arrows.","Bows: 3 matching planks + 3 string.","Wands: cobblestone above two planks.","Level cap 120.");
                    card(5,Items.OAK_PLANKS,"Wood tiers 1–50","Oak/Bamboo: 1 • Birch: 10","Poplar: 15 • Spruce: 20","Jungle: 30 • Acacia: 40","Dark Oak: 50");
                    card(7,Items.CHERRY_PLANKS,"Wood tiers 70–120","Cherry: 70 • Mangrove: 90","Crimson: 99","Warped/Pale Oak: 120");
                    card(11,Items.ARROW,"Metal arrows 1–30","Metal tip + stick + feather.","Copper: 1 • Bronze: 5 • Tin: 10","Iron: 20 • Steel: 25","Gold: 30");
                    card(13,Items.ARROW,"Metal arrows 45–90","Mithril: 45 • Adamant: 65","Runite: 85 • Netherite: 90");
                    card(17,Items.CROSSBOW,"Crossbow and bolt recipes","Stock: 3 matching planks in L shape.","1 stock + 1 metal limb + 1 string.","Required level = max(wood, metal).","1 forged bolt blank + 1 feather = 1 bolt.","Copper 1 • Bronze 5 • Tin 10.");
                    card(15,Items.AMETHYST_SHARD,"Wand attunement","Craft inert wood wands first.","Attune them at elemental altars.","Attunement is separate from Fletching.");
                }
                case "SMITHING" -> {
                    display.setItem(1,skillLabel(owner,Items.ANVIL,"Smithing","SMITHING"));
                    card(3,Items.FURNACE,"Train one Smithing skill","Prepare alloys, smelt and forge equipment.","All three train the SAME skill.","Raw alloys require registered city forge.","Gear: city forge or owned workshop.");
                    card(5,Items.COPPER_INGOT,"Bronze and tin","Bronze: 1 raw copper + 1 tin ore.","Smelt bronze at level 1; gear at 5.","Copper: 1 • Tin: 10.","Tin is a rare extra from natural","copper at Mining 10.");
                    card(7,Items.IRON_INGOT,"Iron, steel, gold","Iron: 20 • Steel: 25 • Gold: 30.","Steel: raw iron or iron ingot + coal.","Mix in alloy table, smelt at city forge.");
                    card(9,Items.LAPIS_LAZULI,"Mithril alloy • Lv45","Steel ingot + lapis + coal.");
                    card(11,Items.DIAMOND,"Adamant alloy • Lv65","Mithril ingot + diamond + coal.");
                    card(13,Items.EMERALD,"Runite alloy • Lv85","Adamant ingot + emerald + coal.","Netherite: 90 (vanilla).");
                    card(15,Items.IRON_SWORD,"Forged equipment","Sword: 2 ingots + stick.","Axe/pickaxe: 3 ingots + sticks.","Reward-only gear is not craftable.");
                    card(17,Items.CROSSBOW,"Forge arrow and bolt components","1 ingot makes 10 arrow tips OR","10 bolt blanks OR 1 crossbow limb.","Finish at Fletching.");
                    card(21,Items.GOLD_NUGGET,"Storage","9 nuggets = 1 ingot.","9 ingots = 1 storage block.","Both are reversible.");
                }
                case "RANGED" -> {
                    display.setItem(1,skillLabel(owner,Items.BOW,"Ranged","RANGED"));
                    card(3,Items.ARROW,"Train Ranged","Successful hostile projectile hits.","Health XP from legitimate kills.","Melee style selection affects melee only.");
                    card(5,Items.OAK_PLANKS,"Wood weapon levels 1–30","Oak/Poplar: 1 • Birch/Spruce: 10","Bamboo/Acacia: 20","Jungle/Cherry: 30");
                    card(7,Items.DARK_OAK_PLANKS,"Wood weapon levels 50–120","Mangrove 50 • Dark Oak 70","Pale Oak 90 • Warped 99","Crimson 120");
                    card(11,Items.CROSSBOW,"Other ranged equipment","Vanilla crossbow: 10 • Trident: 30.","Custom crossbow uses wood and metal gate.","Fletching makes bows, arrows and bolts.");
                }
                case "MAGIC" -> {
                    display.setItem(1,skillLabel(owner,Items.BLAZE_ROD,"Magic","MAGIC"));
                    card(3,Items.AMETHYST_SHARD,"Train Magic","Successful offensive magic damage.","Health XP from legitimate kills.","No melee XP style selection needed.");
                    card(5,Items.OAK_PLANKS,"Wood wand levels 1–30","Oak/Poplar 1 • Birch/Spruce 10","Bamboo/Acacia 20 • Jungle/Cherry 30");
                    card(7,Items.DARK_OAK_PLANKS,"Wood wand levels 50–120","Mangrove 50 • Dark Oak 70","Pale Oak 90 • Warped 99","Crimson 120");
                    card(11,Items.FIRE_CHARGE,"Element requirements","Air 1 • Water 5 • Earth 9 • Fire 14.","Both wood and element Magic levels.","Attune wand at matching rune altar.");
                    card(13,Items.BLAZE_ROD,"Casting","Use wand on hostile target in sight.","12 blocks; one rune on successful hit.","Shared 2-second cooldown.","No PvP or protected areas.");
                    card(17,Items.ENCHANTING_TABLE,"Rune inscriptions & jewelry","Select to view deterministic enchanting.");
                }
                case "SUMMONING" -> {
                    display.setItem(1,skillLabel(owner,Items.AXOLOTL_BUCKET,"Summoning","SUMMONING"));
                    card(3,Items.AMETHYST_SHARD,"Summon a familiar","Charms: 25% genuine hostile kill drop.","Craft charm + paper + named material.","Right-click held pouch to summon.","Consumes pouch; only one active.");
                    card(5,Items.AXOLOTL_BUCKET,"Early familiars","Pondling 1 • 3m • Gold + cod","Lilyguard 10 • 4m • Gold + lily pad","Timberfin 25 • 5m • Green + oak log","Riverfang 40 • 6m • Green + iron ingot");
                    card(7,Items.AXOLOTL_BUCKET,"Advanced familiars","Deepglow 55 • 7m • Crimson + redstone","Brookweaver 70 • 8m • Crimson + salmon","Tidewarden 90 • 10m • Blue + prismarine","Starlight 120 • 12m • Blue + amethyst");
                    card(11,Items.IRON_SWORD,"Combat familiars","Pondling: 1.5 HP every 2s","Riverfang: 3 HP every 1.75s","Tidewarden: Resistance I + 4.5 HP/1.75s","Starlight: 6 HP/1.5s + heal 2 HP/6s");
                    card(13,Items.IRON_AXE,"Utility familiars","Lilyguard heals 1 HP every 5s.","Timberfin: Haste I holding axe.","Deepglow: Haste II holding pickaxe.","Brookweaver: rod Luck, 15% faster bite.");
                    card(15,Items.SHIELD,"Dismiss and limits","/summoning, /summoning list","/summoning dismiss or empty-hand sneak-use familiar.","Expires on death, logout, dimension change.","No PvP, protected damage or bucket capture.");
                }
                case "BANK" -> {
                    card(1,Items.ENDER_CHEST,"Your private bank","Shared vault at linked town/waystation","registered bank chests.","Use chest or /bank nearby.","/bank find <text> to search.");
                    card(11,Items.BARREL,"Plot chests are local storage","Ordinary plot chest upgrades do not","link to your bank.","At Construction 80 build your own","linked private bank on your plot.");
                    card(3,Items.CHEST,"Storage and stacking","Each exact item identity uses one slot.","Different damage/enchantments/custom","components use separate slots.","Max identical amount: 2,147,483,647.");
                    card(5,Items.NAME_TAG,"Membership allowance","Free 200 • Flowey 400","Aqualily 600 • Marina 800.","Only verified linked membership counts.");
                    int extra=MembershipAccess.purchasedBankSlots(owner);
                    card(7,Items.GOLD_INGOT,"Permanent purchased slots","50 additional slots per $5 plus tax.","Purchase only through website profile.","Verified extra slots: "+(MembershipAccess.membershipTier(owner)==null?"unavailable":format(extra)), "Additive to membership allowance.");
                    card(13,Items.PAPER,"Downgrades and refunds","Existing goods are never destroyed.","Withdraw at any time; above the cap","no new item type slots, but existing","identities can still accept deposits.");
                    card(15,Items.CHEST,"Deposits and withdrawals","Deposit from your inventory.","Withdraw 1, 5, 10, custom or all.","Full inventory never loses items.");
                    card(17,Items.ENDER_CHEST,"Open bank at booth","Only works at a registered bank.");
                }
                case "FARMING" -> {
                    display.setItem(1,skillLabel(owner,Items.WHEAT,"Farming","FARMING"));
                    card(3,Items.WHEAT_SEEDS,"How to train Farming","Harvest naturally mature crops you grew.","XP: 12 + 5 × crop tier level.","No crop bonemeal boost or seed XP.","Level cap 120.");
                    card(5,Items.CARROT,"Crop level requirements","Wheat 1 • Beetroot 10","Carrot 20 • Potato 30","Nether wart 50 • Cocoa 65");
                    card(7,Items.GRASS_BLOCK,"Where farming is allowed","Your own land in ptg:claims.","Your house garden and authorized sites.","Paid public gardens honor verified","membership rank.");
                    card(11,Items.OAK_SAPLING,"Claim-grown trees 15–60","Oak/Azalea 15 • Birch 20","Poplar 25 • Spruce 30","Jungle 40 • Acacia 50 • Dark Oak 60");
                    card(13,Items.CHERRY_SAPLING,"Claim-grown trees 75–120","Cherry 75 • Mangrove 90","Crimson fungus 99 • Warped fungus 110","Pale Oak 120");
                    card(15,Items.OAK_LOG,"Tree growing rules","Only your owned claim land.","Whole growth space inside owned chunks.","Woodcutting level required for harvesting.","Tree XP: 80 + 10 × tree tier level","on successful actual growth once.","No XP for planting or breaking sapling.","Adventure groves remain preset.");
                }
                case "RUNECRAFTING" -> {
                    display.setItem(1,skillLabel(owner,Items.AMETHYST_SHARD,"Runecrafting","RUNECRAFTING"));
                    card(3,Items.COBBLESTONE,"Rune Essence","Craft 1 cobblestone into 1 Rune Essence.","Plain amethyst may also substitute.","Right-click altar with one essence;","crouch + right-click batches held stack.");
                    card(5,Items.AMETHYST_SHARD,"Altars and level gates","Air 1 • Water 5 • Earth 9 • Fire 14.","Manually registered actual world altars.","/runes lists registered sites.");
                    card(7,Items.PAPER,"Rune yield","1 + floor(level / step).","Air step 11 • Water 19","Earth 26 • Fire 35.","More runes at higher skill; space needed.");
                    card(11,Items.EXPERIENCE_BOTTLE,"XP per essence","Air 100 • Water 120","Earth 130 • Fire 140.","Attunement XP 50/60/65/70.");
                    card(13,Items.COMPASS,"Find actual rune altars","Locator drop: 3% from genuine kills.","Hold or use locator for direction/distance.","No teleport. Altars have no-claim buffer.");
                }
                case "WANDS" -> {
                    card(1,Items.STICK,"Wood-specific wands","Vertical center column at craft table:","cobblestone at top; matching","wood planks middle and bottom.","All 13 woods; Fletching craft gates.");
                    card(3,Items.AMETHYST_SHARD,"Create elemental runes","Air, Water, Earth or Fire altar.","Use Rune Essence (or plain amethyst).","Output scales with Runecrafting level.","/runes lists registered actual sites.");
                    card(5,Items.BLAZE_ROD,"Attune your wand","Use inert wand on matching altar.","Consumes one matching rune.","Permanent attunement; wood + element","Magic requirements and Runecrafting gate.");
                    card(7,Items.FIRE_CHARGE,"Cast an elemental spell","Aim at hostile mob and use wand.","Cost: one rune per successful hit.","Range 12 blocks; line of sight.","Shared 2-second cooldown.");
                    card(11,Items.COMPASS,"Find rune altars","Locators drop 3% from genuine kills.","Hold or use for direction and distance.","No teleport.");
                    card(13,Items.SHIELD,"Combat protection","No PvP spell hits.","Protected areas remain protected.","Altars have a 2-chunk exclusion zone.");
                    card(15,Items.BOW,"Wood & elemental damage","Wood tiers and element change damage.","Air 1× • Water 1.07×","Earth 1.14× • Fire 1.20×.","Range across woods: 3.8–13.7 HP.");
                    card(17,Items.ENCHANTING_TABLE,"Rune inscriptions & jewelry","Select to view deterministic enchanting.");
                }
                case "ENCHANT" -> {
                    card(1,Items.ENCHANTING_TABLE,"Rune inscriptions","Hold equipment and use registered altar","center lodestone, or owned Construction75","enchant table. Fixed Magic level + runes.","No random lapis or XP roll.");
                    card(3,Items.IRON_SWORD,"Sharpness I / III / V","Magic 10 / 45 / 90","Air 3 / 8 / 18 • Fire 4 / 12 / 28","Magic XP 120 / 220 / 350");
                    card(5,Items.IRON_CHESTPLATE,"Protection I / III / IV","Magic 15 / 50 / 85","Water 4 / 12 / 22 • Earth 5 / 16 / 30","Magic XP 120 / 220 / 330");
                    card(7,Items.IRON_PICKAXE,"Efficiency I / III / V","Magic 10 / 45 / 90","Air 3 / 10 / 20 • Earth 4 / 14 / 30","Magic XP 120 / 220 / 350");
                    card(9,Items.ANVIL,"Unbreaking I / III","Magic 20 / 70","Water 3 / 15 • Earth 6 / 24","Magic XP 130 / 260");
                    card(11,Items.BOW,"Power I / III / V","Magic 15 / 50 / 90","Air 5 / 16 / 30 • Fire 3 / 9 / 20","Magic XP 120 / 220 / 350");
                    card(13,Items.PAPER,"Boss scroll recipes","Mending99: A12/W32/E40/F0, XP450","Fortune III90: A18/E45/F12, XP420","Looting III90: A24/E12/F40, XP420","Actual boss encounters not built.");
                    card(15,Items.BOOK,"Permanent recipe unlock","Read genuine scroll once to unlock.","/runeenchant readscroll; runes still required.","Scroll issue is future boss/admin hook only.");
                    card(17,Items.EMERALD,"Rings & amulets","Select for materials, charges and effects.");
                    card(19,Items.GRINDSTONE,"Survival restrictions","Random enchanting and new anvil","enchant additions blocked; repair/rename","without new enchant remains available.","Existing/loot enchants preserved.");
                    card(21,Items.AMETHYST_SHARD,"Actual rune costs","Menu shows exact costs and Magic XP.","Failed/incompatible upgrades spend none.","Books and wands excluded.");
                }
                case "JEWELRY" -> {
                    card(1,Items.GOLD_INGOT,"Craft and charge","At altar craft plain ingot + gemstone.","Hold jewelry; select Enchant/recharge.","Costs shown in Air/Water/Earth/Fire.","Refill half original runes, rounded up.");
                    card(3,Items.EMERALD,"Emerald Ward Ring","Gold + emerald • Magic30","A0/W4/E8/F0 • XP180 • 40 charges","+2 armor offhand; one charge on hurt","at least 2 seconds between debits.");
                    card(5,Items.LAPIS_LAZULI,"Lapis Diver Ring","Copper + lapis • Magic15","A4/W6/E0/F0 • XP120 • 30 charges","Underwater air refill offhand.","One charge per 30s air window.");
                    card(7,Items.ENDER_PEARL,"Lapis Wayfarer Amulet","Iron + lapis • Magic40","A10/W0/E8/F2 • XP220 • 5 charges","Return to safe actual public Air altar","in Adventure Overworld only.");
                    card(9,Items.DIAMOND,"Diamond Renewal Amulet","Gold + diamond • Magic65","A0/W10/E10/F6 • XP280 • 12 charges","Heals 6 HP; no use at full health.");
                    card(11,Items.CLOCK,"Equipment and cooldown","One ring in offhand. Hold amulet","and right-click or /runeenchant activate.","Shared 30s utility cooldown.","No passive benefits in storage.");
                    card(13,Items.PAPER,"Bind or recharge","Trade recipient binds held jewelry","at altar; previous bearer loses use.","Refill below full, same Magic gate.","Actual legitimate charge actions train XP.");
                    card(15,Items.COMPASS,"Return safely","Absent, unsafe, already nearby: no teleport.","Failed teleport refunds charge.","Teleport XP100; healing XP60.");
                }
                case "GE" -> {
                    card(3,Items.GOLD_NUGGET,"In-game Gold Coins","Distinct from website Star Coins.","100 starter Gold Coins once.","1 per eligible natural hostile kill,","up to 100 earned per UTC day.");
                    card(5,Items.LODESTONE,"Grand Exchange kiosk","Visit the registered main Survival city kiosk.","Right-click it or use /ge nearby.","No trade from outside the kiosk area.");
                    card(7,Items.CHEST,"Escrow & offline matching","Buy reserves Gold; sell reserves items.","Best price, oldest order at equal price.","Fills happen even when players are offline.","Cancel only the remaining unfilled portion.");
                    card(13,Items.ENDER_CHEST,"Collect your items","Purchased and canceled sell items wait.","Collect when back online, with room.","Seller Gold Coins credited automatically.");
                }
                case "ACCOUNT" -> {
                    card(3,Items.BOOK,"Link website and Minecraft","Website My Profile → Minecraft.","Generate your private code.","Use /ptglink <code> in the game.","Confirm the link on the website.");
                    card(5,Items.GOLD_INGOT,"500 Star Coins once","One-time verified link bonus","if eligible and enabled.","Your real website wallet is shown.");
                    card(7,Items.NAME_TAG,"Members-only adventure areas","Link your actual paid website account.","Flowey, Aqualily and Marina qualify","where their rank is required.","Status rechecks automatically; free or unavailable is denied.");
                }
                case "CHAT" -> {
                    card(4,Items.PAPER,"Chat rules","Respect everyone.","No harassment or transphobia.","Do not attempt to bypass filters.","Report problems to staff.");
                }
                case "MENU" -> {
                    card(3,Items.CLOCK,"Free Player Menu","Hold Player Menu and use/right-click.","Select a stat to read its guide.","No compass is replaced.");
                    card(5,Items.PAPER,"If your menu is missing","Clear one inventory slot.","Use /ptgmenu for a free replacement.","/ptgprofile opens it directly.");
                }
            }
        }
        @Override public boolean stillValid(Player player){return player==owner;}
        @Override public ItemStack quickMoveStack(Player player,int index){return ItemStack.EMPTY;}
        @Override public boolean canTakeItemForPickAll(ItemStack stack,Slot slot){return false;}
        @Override public boolean canDragTo(Slot slot){return false;}
        @Override public void clicked(int index,int button,ContainerInput input,Player player){
            if(player==owner&&(input==ContainerInput.PICKUP||input==ContainerInput.QUICK_MOVE)){
                if(index==26){owner.closeContainer();return;}
                if(!page.equals("profile")){
                    if(index==24&&!page.equals("home")){backPage();broadcastFullState();return;}
                    if(page.equals("home")&&index==11){openPrayerControls();return;}
                    if(page.equals("home")&&index==20){SurvivalHud.toggle(owner);draw(view);broadcastFullState();return;}
                    if(page.equals("BANK")&&index==17){openBankControls();return;}
                    if(page.equals("PRAYER")&&index==17){openPrayerControls();return;}
                    String next=null;
                    if(page.equals("home"))next=switch(index){case 9->"profile";case 10->"STYLE";case 12->"MAGIC";case 13->"SUMMONING";case 14->"CHARACTER";case 15->"BANK";case 16->"QUESTS";case 17->"guides";default->null;};
                    else if(page.equals("TRADE_STATS"))next=switch(index){case 1->"CONSTRUCTION";case 2->"FARMING";case 3->"FISHING";case 4->"COOKING";case 5->"SMITHING";case 6->"FLETCHING";case 11->"RUNECRAFTING";case 12->"SUMMONING";case 13->"PRAYER";case 14->"AGILITY";case 15->"SAILING";case 20->"guides";default->null;};
                    else if(page.equals("GUIDES_MORE"))next=switch(index){case 3->"PRAYER";case 5->"AGILITY";case 7->"SAILING";default->null;};
                    else if((page.equals("MAGIC")||page.equals("WANDS"))&&index==17)next="ENCHANT";
                    else if(page.equals("ENCHANT")&&index==17)next="JEWELRY";
                    else if(page.equals("STYLE")){String select=switch(index){case 3->"attack";case 4->"strength";case 5->"defence";default->null;};if(select!=null)selectStyle(select);}
                    else if(page.equals("guides"))next=switch(index){case 0->"ATTACK";case 1->"STRENGTH";case 2->"DEFENCE";case 3->"HEALTH";case 4->"WOODCUTTING";case 5->"MINING";case 6->"CONSTRUCTION";case 7->"FISHING";case 8->"COOKING";case 9->"STYLE";case 10->"RANGED";case 11->"ACCOUNT";case 12->"MAGIC";case 13->"CHAT";case 14->"RUNECRAFTING";case 15->"MENU";case 16->"FARMING";case 17->"BOWS";case 18->"GE";case 19->"WANDS";case 20->"SUMMONING";case 21->"BANK";case 22->"SMITHING";case 23->"FLETCHING";case 25->"GUIDES_MORE";default->null;};
                    if(next!=null)openPage(next);
                    broadcastFullState();return;
                }
                String next=switch(index){case 9->"ATTACK";case 10->"STRENGTH";case 11->"DEFENCE";case 12->"HEALTH";case 13->"WOODCUTTING";case 14->"MINING";case 15->"RANGED";case 16->"MAGIC";case 17->"TRADE_STATS";case 8->"COOKING";case 18->"GE";case 21->"STYLE";case 20->"guides";case 6->"ACCOUNT";default->null;};
                if(next!=null){openPage(next);broadcastFullState();return;}
                if(index==25){backPage();broadcastFullState();return;}
                if(index==23){openPrayerControls();return;}
                if(index==24)refresh(owner,this);
                if(index==22){
                    owner.sendSystemMessage(Component.literal("Link: "+PROFILE_URL+" → My Profile → Minecraft."));
                    owner.sendSystemMessage(Component.literal("Generate a private code, use /ptglink <code> here, then confirm on the site. One-time bonus: 500 Star Coins if eligible."));
                }
            }
            // Never invoke vanilla transfer, quick-move, hotbar swap, clone,
            // drag, throw or collect for any slot. Correct client prediction.
            broadcastFullState();
        }
    }
}
