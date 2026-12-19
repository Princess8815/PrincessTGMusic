// Small vector illustrations for catalogue entries that do not ship their own art.
// Match shape to use (not emoji/font availability), and tint metal and materials by tier.
const metals={bronze:"#b77a43",iron:"#99a6b6",zinc:"#bbcac1",steel:"#9cb9cd",brass:"#c9a64b",nickel:"#a9b3aa",stainless_steel:"#d1e0ee",platinum:"#cee0db",titanium:"#b2a4d8",mithril:"#6b95dc",adamantite:"#68b37c",runite:"#38a3ac",axolotlite:"#da81cc",copper:"#bd724d",tin:"#b1b9d4",silver:"#c6d4e5",gold:"#edb94e",electrum:"#e3d97f"};
const metalKeys=Object.keys(metals).sort((a,b)=>b.length-a.length);
const palette=["#68b8a1","#cb8d54","#db7795","#aa92d8","#77aadc","#d5ac57","#8cb269"];
const colorOf=id=>palette[[...id].reduce((n,c)=>(33*n+c.charCodeAt(0))>>>0,0)%palette.length];
const path=(d,fill)=>'<path d="'+d+'" fill="'+fill+'"/>';
const line=(d,stroke="#fff0b6")=>'<path d="'+d+'" fill="none" stroke="'+stroke+'"/>';
const ellipse=(cx,cy,rx,ry,fill)=>'<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'"/>';
const blade={
 dagger:"M24 34 42 14 55 9 52 23 31 41Z",
 scimitar:"M22 38C35 32 51 23 51 8c12 11 5 28-22 38Z",
 short_sword:"M22 37 44 12 56 8 54 20 29 44Z",
 long_sword:"M22 37 48 7 59 5 56 16 29 44Z",
 two_handed_sword:"M22 37 44 9 58 5 55 20 30 45Z"
};

const runeArt={
 air:["#a0d9f8","M16 30H40q10-1 6-8-4-4-8 0M15 36h27q9 0 7 6-2 6-9 3M21 42h13"],
 fire:["#ed8a69","M32 46q-16-4-10-16 4 6 8 3-3-10 7-15-1 7 6 14 6 10-11 14Z"],
 earth:["#b99977","M17 42l13-19 7 9 5-7 8 17ZM27 29l3 5 4-4"],
 water:["#79bef4","M32 19q-11 14-11 19a11 11 0 0 0 22 0q0-5-11-19Zm-5 21q1 4 5 5"],
 mind:["#eac56f","M32 18v10m0 8v10M18 32h10m8 0h10m-20 0 6-6 6 6-6 6Z"],
 body:["#e0a575","M30 21h4v8h8v6h-8v8h-4v-8h-8v-6h8Z"],
 flesh:["#efa9ba","M18 32q7-17 14-7 7-10 14 7-3 6-14 13-11-7-14-13Z"],
 chaos:["#f69d6d","M36 16 21 34h10l-3 14 16-19H34Z"],
 cosmic:["#bfa6ed","M32 16 36 26 47 27 39 35 41 46 32 40 23 46 25 35 17 27 28 26Z"],
 astral:["#96d8ed","M40 20q-17 5-10 16 5 6 14 2-6 13-17 6-12-6-7-17 7-11 20-7Z"],
 death:["#b9bfd6","M19 32q0-13 13-13t13 13l-4 6-2 7H25l-2-7Z M26 33h1m10 0h1m-8 7h4"],
 blood:["#e488a3","M32 17q-4 11-10 18-6 12 10 13 16-1 10-13-6-7-10-18Z"],
 arcana:["#d0a1f8","M32 17 46 27 42 44H22l-4-17Z M32 17v27m-14-17 24 17m4-17L22 44"],
 axorune:["#f4a3cf","M20 33q0-11 12-11t12 11q0 9-12 9t-12-9ZM20 30l-7-5m7 11-7 2m31-8 7-5m-7 11 7 2M28 32h1m6 0h1"],
 law:["#e9d89c","M32 19v25m-11 0h22M17 26h30m-26 0-6 11h12zm22 0-6 11h12z"]
};
const noviceArt={
 head:"M15 42q2-19 17-31 15 12 17 31l-7 12-10-4-10 4Z",
 chest:"M24 12l8 8 8-8 13 8 7 25-13 4-4-15 3 22H18l3-22-4 15-13-4 7-25Z",
 legs:"M17 13h30l6 42H38l-6-25-6 25H11z",
 gloves:"M8 46 5 27q0-3 4-3l4 8V17q2-5 6-1l2 13 2-12q4-4 6 1l-1 22-4 12ZM56 46l3-19q0-3-4-3l-4 8V17q-2-5-6-1l-2 13-2-12q-4-4-6 1l1 22 4 12Z",
 boots:"M13 13h15l-2 25 3 7-3 9H5v-8l8-8ZM36 13h15v25l8 8v8H38l-3-9 3-7Z"
};
const noviceTrim={
 head:"M21 43q11-21 22 0M25 51l7-5 7 5",
 chest:"M24 15l8 11 8-11M32 29v25M9 39l11 4m24 0 11-4",
 legs:"M17 20h30M14 48h12m12 0h12M32 24v7",
 gloves:"M7 43l18 4m14 0 18-4M12 36l12 3m16 0 12-3",
 boots:"M13 19h14m11 0h13M6 48h21m10 0h21"
};

function art(id,item){
 const m=metals[metalKeys.find(k=>id.startsWith(k+"_"))]??colorOf(id),gold="#f1c47d",dark="#644b4b",wood="#a36242",cream="#fff0b6";
 const kind=item.weaponClass;

  // Individually drawn silhouettes for materials, tackle and quest pieces.
  switch(id){

   case "computer_case": return path("M15 9h34v45H15Z","#697d97")+path("M20 13h24v35H20Z","#26354b")+ellipse(32,24,7,7,"#345a79")+ellipse(32,40,6,6,"#5baeb2")+line("M20 51h24m-5-34h3","#b5d7ef");
   case "computer_board": return path("M10 13h44v39H10Z","#498475")+path("M20 20h17v17H20Z","#b2c4d5")+path("M41 18h6v26h-6ZM15 43h22v4H15Z","#e2b77a")+line("M14 17h8m-8 21h4m12-16v12m-8-6h13m14 18h3","#c3eccf");
   case "computer_memory": return path("M8 20h48v22H35l-3 4-4-4H8Z","#70a58d")+path("M12 24h9v11h-9zm12 0h9v11h-9zm12 0h9v11h-9zm12 0h4v11h-4Z","#263c55")+line("M14 37v5m4-5v5m4-5v5m4-5v5m13-5v5m4-5v5m4-5v5m4-5v5","#f8d17c");
   case "computer_display_kit": return path("M6 11h52v33H6Z","#3e516b")+path("M11 15h42v24H11Z","#80c7eb")+path("M28 44h8v7h14v5H14v-5h14Z","#8694af")+line("M17 31q9-14 23-10","#cef2ff");

   case "rat_meat": return path("M8 37Q11 22 28 23l9 5 10-10 8 1 4 6-14 15q-13 14-26 11Z","#c77981")+path("M38 28l10-11 8 2 3 6-12 9Z","#ebd9ca")+line("M16 39q8-9 17-7","#faacaa");
   case "raw_chicken": return path("M9 29Q15 17 27 20l14 12 10 1 3-5 6 3-2 8-13 4q-18 17-33 3Z","#edb392")+path("M39 34l12-1 3-5 6 3-2 8-13 4Z","#fff1d8")+line("M16 36q10-8 18-1","#fff0d1");
   case "bat_wing": return path("M7 18q11 11 23 6 2 13 10 13l15-7-9 23q-5-9-14-5-5-9-15-7Z","#8e6d9c")+line("M9 20l23 27M30 24l3 24M40 37l6 13","#d5a4c3");
   case "rat_tail": return path("M13 40q-3-17 14-24t26 4Q58 30 42 36l-4-6q14-5 9-9-12-2-22 9-6 9 1 15-5 4-10 1Z","#bf8e87")+line("M18 39q-1-14 18-20","#ebbbb2");
   case "cave_chitin": return path("M12 33q1-15 20-23 19 8 20 23-2 14-20 23-18-9-20-23Z","#804f59")+line("M32 12v42m-18-22q18-6 36 0m-32 10q14-6 28 0","#d19182");
   case "bronze_scrap": return path("M10 42 15 26 38 14 44 21 39 27 53 29 46 43 23 52Z","#bb7d4d")+line("M15 38l21-13m-9 20 17-12","#f2c18a");
   case "iron_scrap": return path("M12 25 21 12 33 16 32 26 47 23 55 37 39 51 29 47 25 53 11 39Z","#9faab7")+line("M21 18l-4 12 17 5m10-5 6 7-11 8","#e9f4fa");
   case "spider_silk": return path("M11 28 25 14 43 17 54 31 49 47 26 52 11 42Z","#c7beed")+line("M17 30l14-10 15 6 3 14-15 7-14-5ZM21 36l11-10 10 6-5 10-8 0m25 4 5 8","#f8efff");
   case "wisp_dust": return ellipse(30,41,20,10,"#8472db65")+path("M12 43q9-14 18-8 9-14 21 4l4 8H12Z","#a397e7")+path("M22 21l3-6 3 6 6 3-6 3-3 6-3-6-6-3Z M43 13l2-5 2 5 5 2-5 2-2 5-2-5-5-2Z","#f8e6ff");
   case "sentinel_shard": return path("M20 14 37 8 47 22 42 43 27 55 16 42Z","#72b1bc")+path("M23 32l9-13 8 11-8 11Z","#ffdb83")+line("M20 19l7-7m12 31-12 9","#c2eef0");
   case "frost_essence": return path("M12 35 19 17 32 9 48 19 54 36 40 52 24 54Z","#5fafd3")+line("M32 15v34M17 24l30 17m0-17L17 41m10-22 5 5 5-5m-10 26 5-5 5 5","#f0fcff");
   case "abyssal_essence": return path("M9 35 18 20 30 11 49 16 56 34 44 50 23 54Z","#5c58ae")+ellipse(32,32,15,12,"#282250")+line("M18 35q18-23 29-2-11 16-21 6 1-8 10-7","#d495fe");
   case "hydra_scale": return path("M11 24q21-15 42 0 1 21-21 31Q10 45 11 24Z","#579875")+path("M14 27q18-8 36 0-7 13-18 20-10-7-18-20Z","#8ed693")+line("M32 22v30M20 30l12 8 12-8","#d6ef9c");
   case "dungeon_wood": return path("M7 30 36 14q14-6 21 7l1 13-30 17Z","#536364")+ellipse(17,40,12,13,"#9da580")+ellipse(17,40,7,8,"#737e68")+line("M30 32l20-11M33 43l18-9","#adcfb5");
   case "deep_sword_tip": return path("M15 47 23 21 53 8 45 35 25 49 20 44Z","#7f9ce0")+line("M25 40 45 17","#d8eaff");
   case "deep_sword_edge": return path("M9 51 42 11 56 9 38 34 21 53 15 55Z","#a2c1ee")+line("M16 49 45 16","#eff8ff");
   case "deep_sword_spine": return path("M9 50 44 12 54 10 53 18 18 56Z","#6676b4")+line("M17 51l31-34m-22 22-3-3m9-4-3-3m10-4-3-3","#c9b8fa");
   case "deep_sword_core": return path("M16 32 26 13 39 13 49 32 38 52 26 52Z","#8a6fd1")+path("M22 31l10-13 10 13-10 15Z","#c7a6ff")+line("M32 22v17","#f3dcff");
   case "deep_sword_hilt": return path("M10 30l9-8 14 7 15-7 7 8-18 8-1 14-7 4-4-4 1-14Z","#a687cc")+ellipse(32,32,5,5,"#f8d794")+line("M29 42l6 1m-6 3 6 1","#ffe4b7");
   case "wool": return path("M14 43q-8-4-4-14 1-7 10-8 2-9 13-6 8-3 13 7 10 0 11 10 1 10-10 14-9 7-25 1Z","#f0e2c9")+line("M18 31q6-6 11 0m1-6q6-6 11-1m-12 14q8-5 14-1","#c5ae99");
   case "wooden_bow_u": case "oak_bow_u": case "pine_bow_u":{
    const c={wooden_bow_u:"#ab7753",oak_bow_u:"#d5a568",pine_bow_u:"#90a77b"}[id];
    return path("M12 53q18-5 27-19Q46 20 49 9l5 1q1 17-8 29-9 14-32 20Z",c)+line("M22 53q19-13 27-36","#fff0bd")+path("M29 43l7-8 6 4-8 9Z","#79535e");
   }
   case "bow_string": return ellipse(31,33,20,18,"#65504d")+ellipse(31,33,13,11,"#263e50")+line("M16 34q10-20 30-7m-26 17q19 8 35-5l3-8","#f9e1af").replace("<path ","<path stroke-width=\"4\" ");
   case "line_float": return line("M32 7v47","#f4d5a0")+ellipse(32,32,14,19,"#f4eee5")+path("M19 32h26q-1 17-13 19-12-2-13-19Z","#db777c")+line("M24 27q1-6 4-8","#fff");
   case "line_sinker": return ellipse(32,14,7,6,"#e5ded5")+path("M30 19q-13 11-14 23 1 12 16 12t16-12q-1-12-14-23Z","#8996a4")+line("M27 34q-7 13 1 15","#dce7f2");
   case "line_spinner": return line("M30 8l5 39 7 3 7-6","#f6db9f")+path("M27 20q10-16 23-7 6 15-16 22Z","#d29d58")+line("M32 19l12-5m-10 13 13-7","#fff0a8")+ellipse(35,42,5,4,"#d97581");
   case "shears": return path("M30 35 44 8 51 8 45 27 34 41ZM34 35 20 8 13 8 19 27 30 41Z","#c0d0db")+ellipse(22,46,10,9,"#d89175")+ellipse(42,46,10,9,"#d89175")+ellipse(22,46,5,4,"#38515d")+ellipse(42,46,5,4,"#38515d")+ellipse(32,34,4,4,"#f2c578");
   case "quest_broken_focus_spindle": return path("M9 49 27 35 32 41 15 56ZM33 26l11-15 13 4-2 13-12 7-4-6Z","#a882a1")+line("M13 50l12-11m20-23 8 2m-23 9 4-4m5 19 5-1","#e7baed");
   case "quest_focus_spindle": return path("M10 51 16 57 48 23 41 16Z","#9b76ad")+path("M36 21 41 10 54 8 58 19 49 30Z","#94b5eb")+line("M17 50 46 20m-23 17 7 2m5-13 7 2","#f0deff");
   case "quest_windwork_book": return path("M10 15 30 10l23 7v35l-22-4-21 6Z","#7175b4")+path("M14 17 29 14l20 6v26l-19-3-16 6Z","#f1d9ae")+line("M30 15v28m-12-15 9-4m7 2 11 4m-10 3 9 3","#7561a0")+line("M35 22q7-6 10 1","#5aaac1");
   case "quest_vey_enchanted_log": return path("M8 29 39 14q16-7 18 15l-1 9-30 15Z","#765e99")+ellipse(19,40,14,14,"#d4b6eb")+ellipse(19,40,8,9,"#8f709e")+line("M31 28l16-9m-13 19 16-9m-35 11 4-5 4 5-4 6Z","#f4d8fb");
   case "quest_trial_scroll": return path("M17 13h33l-5 8v24q1 9-10 9H14l5-9V24Z","#efe2b6")+ellipse(47,17,8,5,"#d0b68c")+ellipse(15,50,8,4,"#d0b68c")+line("M24 24h15m-15 5h15m-11 8 4-4 5 4-5 5Z","#8071b8")+ellipse(33,43,5,5,"#9ba2dc");
   case "quest_broken_locator": return path("M30 11q-20 0-21 23 1 21 21 21l6-9-6-6 7-6-6-9 6-8Z","#c59a73")+path("M34 18l10-5q12 7 12 22l-7 14-9-3-4-7 6-5-5-7Z","#5f6d9d")+path("M19 42l8-13 5 6-9 10Z","#b3d3ec")+line("M44 20l5 9","#ffe19e");
  }


 if(id.startsWith("novice_wizard_")&&Object.hasOwn(noviceArt,item.equipmentSlot)){
  const slot=item.equipmentSlot;
  return path(noviceArt[slot],"#8d69b6")+(slot==="head"?path("M25 43q1-12 7-16 6 4 7 16l-7 3Z","#46345e"):"")+line(noviceTrim[slot],"#f4d68b");
 }
 if(id==="air_wand")return path("M9 53 15 59 44 28 40 23Z","#8b586e")+path("M34 31 49 11 54 17 42 37Z","#e5b972")+path("M43 12 51 5 59 10 55 23 45 24Z","#b4eeff")+line("M14 51l21-22M49 20l4-12","#ffefc4")+line("M13 20q9-7 14-2t-7 8M32 10q6-4 8-2","#beeaff");
 if(item.arcaneStaff||kind==="staff"||id==="rod_of_runecrafting")return path("M13 55 18 59 42 24 36 20Z",wood)+path("M30 23 34 13 43 8 54 14 51 24 43 32Z",gold)+ellipse(42,20,6,7,/^#[\da-f]{6}$/i.test(item.arcaneColor)?item.arcaneColor:m)+line("M17 52l17-25");
 if(item.arcaneRune&&Object.hasOwn(runeArt,item.arcaneRune)){
  const [color,glyph]=runeArt[item.arcaneRune];
  return path("M12 20 24 10 43 11 53 22 55 39 45 52 25 55 12 44 8 31Z",color)+path("M15 22 25 14 42 15 49 23 49 38 41 47 24 49 15 41 12 30Z","#1b294d40")+line(glyph,"#fff6d5").replace("<path ","<path stroke-width=\"3\" ");
 }
 if(item.arcaneLocator){const c=runeArt[item.arcaneLocator]?.[0]??m;return ellipse(32,33,22,22,gold)+ellipse(32,33,17,17,"#354963")+path("M43 18 36 37 21 47 29 28Z",c)+ellipse(32,33,3,3,"#fff2ac");}
 if(id==="rune_essence")return path("M13 41 19 19 32 11 49 18 56 39 43 53 23 52Z","#cad9ed")+path("M19 19 36 26 32 11 49 18 56 39 36 26 43 53 23 52Z","#95afd0")+line("M24 22 22 35 29 44","#ffffff");

 if(Object.hasOwn(blade,kind))return path(blade[kind],m)+line(kind==="dagger"?"M30 34 49 16":"M28 38 51 16")+path("M17 33 36 48 40 43 21 28Z",gold)+path("M22 39 11 54 16 59 29 44Z",dark)+ellipse(13,56,4,4,m);
 if(kind==="maul")return path("M10 53 15 58 42 31 36 24Z",wood)+path("M26 24 41 8 57 22 43 39Z",m)+path("M27 21 39 8 44 12 32 25Z",gold)+line("M47 17 53 23 45 32");
 if(id.endsWith("_nails"))return path("M18 19 24 48 29 54 28 46 24 18ZM37 22 34 48 38 55 41 48 43 23Z",m)+ellipse(21,17,8,4,m)+ellipse(41,21,8,4,m);
 if(id==="plank"||id.endsWith("_plank"))return path("M10 43 39 13 55 22 55 32 27 58 10 51Z",m)+path("M10 43 27 49 55 22 39 13Z","#ffffff3a")+line("M18 43 41 21M26 45 47 25",dark);
 if(id.endsWith("_tip"))return path("M11 51 20 21 35 37ZM29 48 42 12 55 35Z",m)+line("M15 43 22 27M36 39 43 20");
 if(item.bowKind||kind==="bow")return line("M14 48 48 13",cream)+line("M14 48Q49 48 48 13",m).replace("<path ","<path stroke-width=\"5\" ")+path("M29 39 37 31 42 35 34 43Z",gold);
 if(item.category==="Ammo")return line("M12 52 48 16",m)+path("M37 17 55 9 47 28ZM13 43 23 43 21 52 10 56Z",gold);
 if(item.toolType==="seed_bag")return path("M20 23 16 14 27 10 35 15 46 11 43 23Q55 32 55 46 53 56 33 56T10 46Q9 36 20 23Z",/^#[\da-f]{6}$/i.test(item.seedBagColor)?item.seedBagColor:m)+path("M19 21Q32 24 44 21L44 27Q33 30 19 27Z",gold)+line("M32 46V35Q27 33 23 35 24 41 32 42 39 41 42 34 36 32 32 37");
 if(item.fishingMethod==="net")return path("M12 54 17 57 39 34 35 30Z",wood)+ellipse(43,22,15,13,"#8bd8d36a")+line("M31 16 51 31M37 10 55 24M31 28 47 10M37 33 55 16",m);
 if(item.fishingMethod==="harpoon")return path("M12 54 16 58 46 26 49 31 58 8 35 16 40 20Z",m)+line("M17 51 45 23");
 if(item.toolType==="fishing_rod"||item.equipmentSlot==="fishing_rod")return line("M12 55Q29 18 47 12L46 34Q45 43 51 41 57 39 53 34",m)+path("M11 51 15 56 25 38 21 35Z",wood)+ellipse(51,32,3,3,gold);
 if(item.equipmentSlot==="fishing_hook")return line("M40 13 28 38Q19 53 33 54 47 55 50 41L43 42",m)+ellipse(40,14,5,5,gold);
 if(item.equipmentSlot==="fishing_bait"||id==="feather")return path("M15 52Q12 31 34 15 52 5 54 13 55 25 31 43Z",m)+line("M10 57 46 17M28 35 27 25M37 29 47 29");
 if(/leather|hide/.test(id))return path("M13 14 23 10 29 17 36 17 42 10 53 15 47 27 51 41 55 51 45 55 34 47 23 51 13 56 9 47 16 29Z",m)+line("M19 21Q32 29 44 20M19 45Q32 39 46 45",cream);
 if(/(salt|pepper)/.test(id))return path("M24 22H40L47 51Q33 59 17 51Z",id.includes("pepper")?"#b78576":"#d0e4e7")+path("M22 15Q32 10 42 15L41 23H23Z",gold)+line("M23 43Q32 47 41 43");
 if(/(bucket|sprinkler)/.test(id))return path("M14 29H50L45 54H19Z",m)+ellipse(32,28,18,6,"#8fd9ec")+line("M17 29Q15 7 32 8 49 8 47 29",gold);
 if(/(bone|claw)/.test(id))return path("M11 20Q13 10 21 14L25 20 46 40Q54 35 57 43 63 46 56 54 49 60 43 54L21 32Q12 36 8 28Z","#edd8ba")+line("M25 25 46 45");
 if(/egg/.test(id))return path("M32 10C21 10 13 28 13 39c0 24 38 24 38 0 0-11-8-29-19-29Z","#f3d3a5")+ellipse(25,30,4,7,"#fff5d6");
 if(/(letter|scroll|ticket)/.test(id))return path("M9 19H55V47H9Z",id.includes("ticket")?m:"#f0d9a5")+line("M10 20 32 35 54 20",dark)+ellipse(32,35,5,5,"#c46162");
 if(/(lamp|trophy|crown|token)/.test(id))return path("M12 22 24 31 32 14 40 31 52 22 46 46H18Z",gold)+path("M18 46H46V51H18Z",m)+ellipse(32,37,4,5,"#cc71a2");
 if(item.category==="Food"){
  if(id.includes("soda"))return path("M18 19H46L41 55H23Z",m)+path("M16 15H48V22H16Z","#d9f0da")+line("M32 16 36 7 47 6",gold);
  if(id.includes("pretzel"))return line("M14 43C0 14 29 13 37 35 46 58 60 48 51 25 42 5 31 37 21 47Z",wood).replace("<path ","<path stroke-width=\"6\" ");
  if(id.startsWith("raw_")||id.includes("meat"))return path("M12 43C4 29 19 19 29 22c12 4 17-13 25-4 11 12-7 37-27 36-6 0-11-3-15-11Z","#cd786f")+line("M25 44Q32 47 41 39M18 31Q25 25 30 30");
  return ellipse(32,43,26,11,"#e4d8bd")+ellipse(32,40,22,9,"#b7754b")+path("M13 39Q20 23 32 25 46 22 51 39 35 50 13 39Z",m)+line("M20 39 26 35M32 37 36 32M40 41 46 36");
 }
 if(item.category==="Furniture")return path(id.includes("spinning")?"M19 52 29 45 33 28 36 45 45 52Z":"M12 22H52V35H12ZM16 35H22V53H16ZM42 35H48V53H42Z",wood)+(id.includes("spinning")?ellipse(32,26,17,17,m)+line("M32 10V42M16 26H48M20 14 44 38M44 14 20 38"):line("M17 28H47"));
 if(item.category==="Collectible")return ellipse(32,32,24,24,"#534d73")+ellipse(32,32,11,11,m)+ellipse(32,32,4,4,"#fff4ca")+line("M17 26Q20 16 29 15M35 49Q45 47 49 37");
 if(/pearl/.test(id))return ellipse(32,34,19,19,"#ba95e3")+ellipse(25,25,6,5,"#fcddfb");
 if(item.category==="Seed")return ellipse(32,35,15,20,m)+line("M25 38Q26 25 34 23",cream);
 if(item.category==="Plant"||item.category==="Forage")return path("M31 47Q6 42 12 20 24 20 32 32 40 13 53 14 56 38 34 46Z",m)+line("M31 55 32 35 45 24M32 42 19 29");
 return path("M10 24 32 12 54 24 54 47 32 58 10 47Z",m)+path("M10 24 32 35 54 24 32 12Z","#ffffff40")+line("M32 35V57M11 24 32 35 53 24",dark);
}
export function ensureItemArt(items){
 for(const [id,item] of Object.entries(items)){
  if(item.iconAsset)continue;
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g stroke="#35404a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+art(id,item)+'</g></svg>';
  item.iconAsset="data:image/svg+xml,"+encodeURIComponent(svg);
 }
 return items;
}
// Preserve genuine cover art and authored relative assets.
export function itemArtUrl(item,moduleUrl){
 const asset=item?.iconAsset;
 return item?.albumArt||(asset?.startsWith("data:image/svg+xml,")?asset:asset?new URL("../"+asset,moduleUrl).href:"");
}
