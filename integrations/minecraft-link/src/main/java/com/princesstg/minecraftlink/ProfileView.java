package com.princesstg.minecraftlink;

import com.google.gson.JsonParser;
import com.google.gson.JsonObject;
import java.util.Set;

/** Small validated wire response. Never parses or displays account UID or email. */
record ProfileView(State state, Long starCoins, String bonusStatus) {
    enum State { CHECKING, LINKED, UNLINKED, UNAVAILABLE }
    static final ProfileView CHECKING=new ProfileView(State.CHECKING,null,"checking");
    static final ProfileView UNAVAILABLE=new ProfileView(State.UNAVAILABLE,null,"unavailable");
    static ProfileView parse(String body) {
        try {
            if(body==null||body.length()>4096)return UNAVAILABLE;
            JsonObject json=JsonParser.parseString(body).getAsJsonObject();
            if(!json.has("linked")||!json.get("linked").isJsonPrimitive()||
              !json.get("linked").getAsJsonPrimitive().isBoolean()||
              !json.has("bonusStatus")||!json.get("bonusStatus").isJsonPrimitive()||
              !json.get("bonusStatus").getAsJsonPrimitive().isString())return UNAVAILABLE;
            boolean linked=json.get("linked").getAsBoolean();
            String bonus=json.get("bonusStatus").getAsString();
            if(linked) {
                if(!Set.of("claimed","used","pending","disabled").contains(bonus)||
                   !json.has("starCoins")||!json.get("starCoins").isJsonPrimitive()||
                   !json.get("starCoins").getAsJsonPrimitive().isNumber())return UNAVAILABLE;
                long coins=json.get("starCoins").getAsBigDecimal().longValueExact();
                if(coins<0||coins>9007199254740991L)return UNAVAILABLE;
                return new ProfileView(State.LINKED,coins,bonus);
            }
            if(!Set.of("eligible","disabled","unavailable").contains(bonus)||
              !json.has("starCoins")||!json.get("starCoins").isJsonNull())return UNAVAILABLE;
            return new ProfileView(State.UNLINKED,null,bonus);
        } catch(RuntimeException e){return UNAVAILABLE;}
    }
}
