package com.princesstg.minecraftlink;
public class ProfileViewTest {
 public static void main(String[] args) {
  var linked=ProfileView.parse("{\"linked\":true,\"starCoins\":500,\"bonusStatus\":\"claimed\"}");
  if(linked.state()!=ProfileView.State.LINKED||linked.starCoins()!=500)throw new AssertionError("linked wallet");
  var unlinked=ProfileView.parse("{\"linked\":false,\"starCoins\":null,\"bonusStatus\":\"eligible\"}");
  if(unlinked.state()!=ProfileView.State.UNLINKED||unlinked.starCoins()!=null)throw new AssertionError("unlinked wallet");
  for(String bad:new String[]{null,"","[]","{}", "{\"linked\":true,\"starCoins\":-1,\"bonusStatus\":\"claimed\"}", "{\"linked\":true,\"starCoins\":9007199254740992,\"bonusStatus\":\"claimed\"}", "{\"linked\":true,\"starCoins\":5.5,\"bonusStatus\":\"pending\"}", "{\"linked\":true,\"starCoins\":0,\"bonusStatus\":\"unknown\"}", "{\"linked\":\"true\",\"starCoins\":500,\"bonusStatus\":\"claimed\"}", "{\"linked\":false,\"starCoins\":500,\"bonusStatus\":\"eligible\"}", "{\"linked\":true,\"starCoins\":\"500\",\"bonusStatus\":\"claimed\"}", " ".repeat(4097)}) {
   if(ProfileView.parse(bad)!=ProfileView.UNAVAILABLE)throw new AssertionError("unsafe response "+bad);
  }
  if(PlayerProfilePanel.xpAt(1)!=0||PlayerProfilePanel.xpAt(10)!=1154||PlayerProfilePanel.xpAt(99)!=13034431||PlayerProfilePanel.xpAt(120)!=104273167)throw new AssertionError("XP curve");
  for(String bad:new String[]{null,"{}","{\"tier\":\"owner\",\"validUntil\":30000}","{\"tier\":\"flowey\",\"validUntil\":0}","{\"tier\":\"flowey\",\"validUntil\":\"30000\"}"})
   if(MembershipAccess.parse(null,bad,1000,0)!=null)throw new AssertionError("invalid membership accepted");
  if(MembershipAccess.parse(null,"{\"tier\":\"flowey\",\"validUntil\":20000}",1000,0)==null)throw new AssertionError("valid membership denied");
  System.out.println("14 profile response checks, four XP thresholds and six membership wire checks passed.");
 }
}
