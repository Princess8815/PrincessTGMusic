// Render-only architectural identities. All coordinates stay within the authored footprint.
const profiles={
 arcade:[0x394b78,0x23253f,0x58b7c8,0xf2c777,"arcade"],
 forge:[0x655a52,0x42454b,0x453c36,0xb87148,"industrial"],
 blacksmith:[0x82766a,0x454e58,0x3f4145,0xadb9c0,"smith"],
 shop:[0xe4c99a,0x708e53,0x765139,0xe7c889,"market"],
 bank:[0xbfc7bb,0x42645d,0x687b73,0xd9b66b,"bank"],
 "willowfin-computer-shop":[0x82a6a4,0x324d60,0x315b66,0x9cdbb0,"showroom"],
 ikea:[0xd5d6c7,0x285b99,0x365b80,0xf3ce52,"showroom"],
 sawmill:[0xb58c5b,0x79604a,0x684930,0xd7ad6b,"mill"],
 "player-house":[0xe7bdad,0xa85c73,0x755347,0xf0d0a6,"home"],
 farmhouse:[0xe2d1aa,0x825b42,0x75513b,0xf0d4a1,"home"],
 barn:[0x9e4b42,0x5b4038,0xead8ae,0xead8ae,"barn"],
 coop:[0xd4b06a,0x9b6847,0x845234,0xe7d4a1,"coop"],
 stable:[0xac8c65,0x475d54,0x654a33,0xd1b37b,"stable"],
 seedmaker:[0x93a86a,0x4e7764,0x53664b,0xcad89b,"seed"],
 academy:[0xa2a6a6,0x46576e,0x646e79,0xb9a46f,"academy"],
 exchange:[0xd2b68b,0x8b6544,0x69553d,0xf0ce73,"market"],
 merchant:[0xd7ae76,0x7d453e,0x674b36,0xf2cf91,"market"],
 archives:[0xb6b9c0,0x5c6384,0x636777,0xc6c7c9,"bank"],
 inn:[0xe7c49a,0x8e5945,0x6c4b36,0xc9a56c,"home"],
 guild:[0x899e9f,0x414d5b,0x59646b,0xd1b975,"academy"],
 townhall:[0xe6d3b1,0x33545d,0x755038,0xd2ac64,"civic"],
 city:[0xc4b7aa,0x675c79,0x62534e,0xbda88c,"city"]
};
export function buildingKind(b){
 const s=[b.id,b.type,b.label,b.kind].filter(Boolean).join(" ").toLowerCase();
 if(/arcade|archery-range/.test(s))return "arcade";
 if(/merchant hall/.test(s))return "merchant";
 if(/archives/.test(s))return "archives";
 if(/guild hall/.test(s))return "guild";
 if(/\binn\b/.test(s))return "inn";
 if(/town\s*hall/.test(s))return "townhall";
 if(/forge|smelter/.test(s))return "forge";
 if(/blacksmith/.test(s))return "blacksmith";
 if(/ikea|axkea|furniture/.test(s))return "ikea";
 if(/exchange/.test(s))return "exchange";
 if(/bank/.test(s))return "bank";
 if(/sawmill/.test(s))return "sawmill";
 if(/academy|knight/.test(s))return "academy";
 if(/seed.?maker/.test(s))return "seedmaker";
 if(/barn/.test(s))return "barn";
 if(/coop/.test(s))return "coop";
 if(/stable/.test(s))return "stable";
 if(/player-house|your house/.test(s))return "player-house";
 if(/farmhouse|house|cottage/.test(s))return "farmhouse";
 if(s.includes("willowfin-computer-shop"))return "willowfin-computer-shop";
 if(/shop|store|market/.test(s))return "shop";
 return "city";
}
export function buildingStyle(b){return profiles[buildingKind(b)];}
// The bank entrance is a single physical door seen from opposite sides.
export const BANK_DOOR=Object.freeze({width:.82,height:1.58,sill:.08,color:0x526b61,frame:0x47665c});
// Keep the marquee, taller storefront and doorway header on one scale.
export const ARCADE_FACADE=Object.freeze({
 wallHeight:2.48,doorHeight:1.58,doorHeader:1.66,signY:2.075,signHeight:.43,
 signDepth:.19,fasciaY:2.075,fasciaHeight:.54
});
export function architectureDetails(add,b,x,y,z,w,d,floors=1){
 const [wall,roof,trim,accent,style]=buildingStyle(b),h=1.9+(floors-1)*1.12,front=z+d*.493,back=z-d*.39;
 const box=(c,a,v,q,s,t,u,ry=0,rz=0,rx=0)=>add("box",c,x+a,y+v,z+q,s,t,u,ry,rz,rx);
 const f=front-z;
 // Facades stay behind the porch and leave the center entrance open.
 if(style==="arcade"){
  const face=d*.5;
  const width=Math.min(4.35,w*.77)+.24;
  box(0x172238,0,ARCADE_FACADE.fasciaY,face+.025,width,ARCADE_FACADE.fasciaHeight,.23);
  for(const offset of [-.255,.255])box(trim,0,ARCADE_FACADE.fasciaY+offset,face+.15,width,.04,.060);
  for(const side of [-1,1]){
   const a=side*Math.min(w*.138,.95);
   box(0x172238,a,1.44,face+.065,.22,.35,.16);
   box(accent,a,1.44,face+.156,.105,.22,.027);
   box(trim,side*w*.295,.51,face+.04,w*.28,.072,.09);
  }
 }else if(style==="industrial"||style==="smith"){
  for(const s of [-1,1]){
   for(let i=0;i<4;i++)box(i%2?0x75685e:0x8b7b6c,s*w*.29,.35+i*.28,f,w*.36,.25,.07);
   box(trim,s*w*.29,1.12,f+.045,w*.38,.18,.12);
   for(let j=0;j<3;j++)box(0x292e30,s*w*.29+(j-1)*w*.075,1.12,f+.12,.045,.38,.035);
  }
  if(style==="industrial"){for(const s of [-1,1]){const a=s*w*.27;box(0x4b4844,a,h+.72,back-z,.48,1.62,.48);for(let j=0;j<4;j++)box(0x75645b,a,h+.15+j*.35,back-z,.51,.055,.51);box(0x242a2d,a,h+1.55,back-z,.61,.17,.61);}}
  else{box(0x393e42,w*.33,h+.55,-d*.25,.52,1.25,.55);for(const s of [-1,1])box(accent,s*w*.38,.63,f+.08,.12,.70,.10);}
 }else if(style==="market"||style==="showroom"){
  for(const s of [-1,1]){
   box(trim,s*w*.29,.83,f+.055,w*.38,.77,.10);
   box(style==="showroom"?0x79b9ca:0x93bac0,s*w*.29,.83,f+.115,w*.34,.66,.025);
   box(accent,s*w*.29,.83,f+.14,.045,.66,.035);
   box(accent,s*w*.29,.83,f+.14,w*.34,.045,.035);
   for(let i=0;i<5;i++)box(i%2?accent:roof,s*w*.29+(i-2)*w*.07,1.36,f+.13,w*.07,.11,.33,0,0,.20);
  }
 }else if(style==="civic"){
  for(const s of [-1,1]){box(trim,s*w*.37,.82,f+.04,.20,1.46,.20);box(accent,s*w*.37,1.52,f+.06,.31,.14,.24);box(trim,s*w*.23,.92,f+.055,w*.18,.86,.09);box(0x9cb9c1,s*w*.23,.92,f+.111,w*.145,.72,.025);box(accent,s*w*.23,.92,f+.13,.045,.72,.035);}
  box(trim,0,h-.04,f+.07,w*.97,.15,.20);box(accent,0,h+.08,f+.10,w*.84,.065,.18);
 }else if(style==="bank"||style==="academy"){
  for(const s of [-1,1])for(const a of [.22,.43]){
   box(trim,s*w*a,.15,f+.04,.26,.24,.20);box(accent,s*w*a,.84,f+.06,.16,1.22,.16);box(trim,s*w*a,1.48,f+.06,.28,.18,.21);
  }
  box(trim,0,h+.025,0,w*1.035,.12,d*1.035);
  if(style==="bank")box(roof,0,h+.28,0,w*.78,.20,d*.78);
  else for(const s of [-1,1])for(let j=0;j<4;j++)box(trim,s*w*.44,h+.18,(j-1.5)*d*.23,.30,.42,.28);
 }else if(style==="mill"||style==="barn"||style==="stable"||style==="coop"){
  for(const s of [-1,1]){
   if(style!=="coop"){for(let i=0;i<5;i++)box(trim,s*w*.28+(i-2)*w*.055,.74,f+.055,.045,1.1,.045);box(accent,s*w*.28,.72,f+.08,Math.min(.70,w*.17),.07,.07,0,s*.60);}
   if(style==="mill")for(let j=0;j<3;j++)add("cylinder",accent,x+s*w*.36,y+.20+j*.14,z-d*.29,.13,.65,.13,0,0,Math.PI/2);
   if(style==="stable"){box(0x493c30,s*w*.28,.67,f+.10,w*.25,.87,.07);for(let j=0;j<3;j++)box(accent,s*w*.28,.38+j*.22,f+.15,w*.26,.07,.05);}
   if(style==="coop"){const a=s*w*.29,vent=Math.min(.42,w*.12);box(trim,a,1.45,f+.025,vent+.10,.22,.08);box(0x827b64,a,1.45,f+.068,vent,.14,.018);for(let j=0;j<3;j++)box(accent,a,1.40+j*.05,f+.084,vent,.018,.026);}
  }
 }else if(style==="seed"){
  for(const s of [-1,1]){box(trim,s*w*.28,.80,f+.06,w*.37,.71,.11);box(0x91c7aa,s*w*.28,.80,f+.12,w*.32,.62,.04);for(let i=0;i<3;i++)box(accent,s*w*.28+(i-1)*w*.09,.80,f+.15,.045,.62,.04);box(accent,s*w*.28,.80,f+.15,w*.32,.045,.04);}
 }else{
  for(const s of [-1,1]){
   box(accent,s*w*.29,.57,f+.10,w*.30,.14,.19);
   for(let i=0;i<3;i++)add("ball",i%2?0xe6a2b0:0xeed378,x+s*w*.29+(i-1)*w*.065,y+.69,front+.10,.12,.14,.12);
   box(trim,s*w*.41,1.0,f+.06,.10,.68,.08);
  }
 }
}
export function interiorStyle(w){
 if(w.id==="willowfin-library")return "library";
 if(w.id==="willowfin-computer-shop")return "ikea";
 if(w.arcadeBar)return "lounge";
 if(w.arcade)return "arcade";
 if(w.id==="outside"||w.dungeon||w.mine||w.id?.startsWith("estate-"))return null;
 const k=buildingKind({id:w.id});
 if(!["forge","blacksmith","shop","bank","ikea","sawmill","farmhouse","barn","coop","stable","exchange","academy","townhall"].includes(k))return null;
 return k;
}
const rooms={
 library:[0xe5d6b4,0x8f6447,0xaf825a,"wood"],
 arcade:[0x353d65,0x63b5d2,0x283654,"tile"],
 lounge:[0x66534e,0xc59e69,0x9d7753,"wood"],
 bowlingLobby:[0x353d65,0x63b5d2,0xd4c1a6,"tile"],
 forge:[0x4d4946,0x6d5f51,0x827260,"stone"],blacksmith:[0x65594f,0x8e7258,0x776b5c,"stone"],
 shop:[0xbfa479,0x785234,0xc7a06a,"wood"],bank:[0xb7b9a8,0x47665c,0xb5b3a4,"tile"],
 ikea:[0xd6d8cf,0x38659b,0xd9c5a2,"wood"],sawmill:[0x9a7851,0x674a31,0xb58b59,"wood"],
 farmhouse:[0xe4c9ab,0x936d4d,0xc49a70,"wood"],barn:[0x9b6751,0x734d3b,0xb98d59,"wood"],
 coop:[0xc3a46e,0x896b43,0xc7a66d,"wood"],stable:[0xa88b67,0x675747,0xb29b72,"wood"],
 townhall:[0xe6d3b1,0x80512f,0xb68455,"wood"],
 exchange:[0xc7b593,0x86653c,0xc2ac87,"tile"],academy:[0x818c97,0x526274,0xa0a7aa,"stone"]
};
export function roomTile(add,kind,t,x,y,z,hash=0){
 const q=rooms[kind];if(!q)return false;const [wall,trim,floor,material]=q;
 if(t==="#"){
  add("box",wall,x,y+.70,z,1,1.4,1);
  add("box",trim,x,y+.10,z,1.015,.18,1.015);
  add("box",trim,x,y+1.35,z,1.015,.10,1.015);
  if(material==="stone")for(let j=0;j<3;j++)add("box",trim,x,y+.33+j*.29,z,1.004,.025,1.004);
  return true;
 }
 if(t==="."||t==="J"||t==="D"){
  const shade=hash%3===0?floor-0x080808:floor;
  if(material==="wood")for(let j=0;j<4;j++)add("box",j%2?shade:floor,x,y+.014,z-.375+j*.25,.995,.028,.238);
  else for(const a of [-1,1])for(const b of [-1,1])add("box",shade,x+a*.25,y+.018,z+b*.25,.48,.036,.48);
  return true;
 }
 return false;
}
// Wall-mounted decoration: meshes project only into the wall's blocked tile,
// with a thin facing surface, never into a service or exit corridor.
export function roomDetails(add,kind,w){
 // Homes use actual placed furniture; do not spawn blank wall frames.
 if(kind==="arcade"){for(let x=2;x<w.width-1;x+=3){for(const z of [1.1,11.2,18.8]){add("box",0x30334f,x,2.60,z,1.7,.13,.46);add("box",[0x6ce4ee,0xf09dc8,0xf4cb78][x%3],x,2.51,z,1.55,.06,.34);}}for(let x=1.5;x<10;x+=1){add("box",0x78573d,x,.62,9,.98,.13,.13);add("box",0x78573d,x,.31,9,.10,.62,.16);add("box",0xe8b15a,x,.025,9.4,.98,.025,.13);}for(let x=2;x<9;x+=2){add("box",0x987451,x,.48,1.2,.12,.96,.12);add("box",0xddc19a,x,1.0,1.2,1.18,.95,.13);add("box",0xa94f55,x,1.0,1.29,.64,.64,.07);add("box",0xe8c66c,x,1.0,1.34,.25,.25,.06);}return;}
 if(!rooms[kind]||!w.tiles||kind==="townhall"||kind==="farmhouse"||kind==="coop"||kind==="barn"||kind==="stable"||w.id==="house")return;
 const [wall,trim]=rooms[kind],width=w.width??w.tiles[0].length;
 for(let x=1;x<width-1;x++){
  if(w.tiles[0]?.[x]!=="#"||x%2===0)continue;
  const xx=x+.5,z=.99;
  if(kind==="forge"||kind==="blacksmith"||kind==="sawmill"){
   add("box",0x403a34,xx,.91,z,.73,.68,.035);
   for(let i=0;i<3;i++){add("box",0x9a7851,xx+(i-1)*.21,.84,z+.025,.035,.47,.04,0,i%2?.18:-.12);add("box",0xaeb4b7,xx+(i-1)*.21,1.04,z+.045,.17,.09,.07);}
  }else if(kind==="shop"||kind==="ikea"){
   add("box",trim,xx,.92,z,.91,.78,.05);
   for(let j=0;j<2;j++){add("box",0xd1a674,xx,.62+j*.36,z+.035,.88,.07,.10);for(let i=0;i<4;i++)add("box",[0xb66d55,0x88a075,0xc7a257,0x8ba9b8][(i+j)%4],xx+(i-1.5)*.20,.75+j*.36,z+.055,.15,.20,.07);}
  }else if(kind==="bank"||kind==="exchange"){
   add("box",0x3c514f,xx,.83,z,.85,.88,.065);add("box",0x9ca5a1,xx,.84,z+.045,.67,.66,.05);add("cylinder",0xd1b46e,xx,.84,z+.09,.23,.08,.23,0,0,Math.PI/2);
  }else{
   add("box",trim,xx,.92,z,.78,.67,.07);add("box",0xd9bb85,xx,.92,z+.05,.65,.54,.04);
  }
 }
}
