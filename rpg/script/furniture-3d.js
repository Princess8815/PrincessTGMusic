// Furniture meshes use original footprint coordinates, rotated about the placement center.
// All artwork is render-only; the construction catalogue and collision rules remain authoritative.
export const CATALOG_MODELS=["oak chair","pine chair","rocking chair","dining table","coffee table","writing desk","bookcase","small bookcase","blue sofa","rose sofa","green armchair","floor lamp","table lamp","potted fern","potted palm","flower pot","red rug","blue rug","kitchen counter","kitchen sink","stove","refrigerator","cupboard","sideboard","garden bench","picnic table","garden lantern","birdbath","stone fountain","flower planter","garden statue","barrel","wooden crate","decorative basket","coat rack","mirror","clock","display cabinet","tea trolley","nightstand","toy axolotl","painting","outdoor umbrella","hedge planter","stone seat","storage chest","vanity","aquarium decoration","iron sprinkler","bed","dragon statue","spinning wheel","tannery","tabletop radio","reef boombox radio","starlight console radio","willowfin pocket radio","willowfin axolotl statue","willowfin desktop","willowfin bargain tv","reef color television","starlight widescreen tv"];
export const FIXTURE_MODELS=["range","sink","fridge","trophy display","workbench","grinder","small aquarium","medium aquarium","large aquarium","worldwide music upgrade","personal lodestone","nexus portal"];
export const LEGACY_MODELS=["bed","wardrobe","counter","bank-counter","anvil","furnace"];
export function furnitureModel(add,name,x,y,z,w=1,d=1,rotation=0){
 const n=String(name??"").toLowerCase(),a=-((rotation%4+4)%4)*Math.PI/2,cs=Math.cos(a),sn=Math.sin(a),W=0xa7774e,D=0x63452f,L=0xd3a775,M=0x9ca9ac,B=0xd7b36d,C=0xe9e1ce;
 const wood=n.includes("pine")?0xd4ae77:W;
 const at=(type,c,xx,yy,zz,ww,hh,dd,ry=0,rz=0,rx=0)=>{const u=xx*w,v=zz*d;add(type,c,x+u*cs+v*sn,y+yy,z-u*sn+v*cs,ww*w,hh,dd*d,ry+a,rz,rx);};
 const box=(...q)=>at("box",...q),ball=(...q)=>at("ball",...q),cyl=(...q)=>at("cylinder",...q),cone=(...q)=>at("cone",...q);
 const legs=(h=.43,c=wood)=>{for(const i of [-1,1])for(const j of [-1,1])box(c,i*.36,h/2,j*.35,.085,h,.085);};
 const handle=(xx,yy,zz=.447)=>{box(B,xx,yy,zz,.09,.035,.055);ball(B,xx-.04,yy,zz,.035,.045,.045);ball(B,xx+.04,yy,zz,.035,.045,.045);};
 const boards=(yy,width=.88,depth=.84,c=wood)=>{box(c,0,yy,0,width,.09,depth);for(let i=1;i<5;i++)box(D,0,yy+.047,-depth/2+i*depth/5,width*.97,.003,.009);};
 const cabinet=(h=.85,doors=2)=>{box(D,0,h/2,0,.86,h,.78);box(wood,0,h/2,.01,.82,h-.045,.79);box(wood,0,h/2,-.403,.80,h-.065,.035);for(const side of [-1,1])box(L,side*.37,h/2,-.428,.044,h-.07,.025);box(L,0,h+.025,0,.92,.07,.87);for(let i=0;i<doors;i++){const u=(i+.5)/doors-.5;box(D,u*.78,h*.51,.416,.76/doors,h*.81,.035);box(wood,u*.78,h*.51,.44,.66/doors,h*.72,.035);handle(u*.78+.12/doors,h*.52,.47);}for(const s of [-1,1])box(D,s*.32,.045,0,.13,.09,.63);};
 const drawer=(yy,xx=0,ww=.78)=>{box(D,xx,yy,.411,ww,.15,.04);box(wood,xx,yy,.438,ww-.045,.12,.03);handle(xx,yy,.47);};
 const lamp=(h,lantern=false)=>{cyl(D,0,.035,0,.39,.07,.39);cyl(B,0,h*.43,0,.055,h*.8,.055);if(lantern){box(D,0,h*.87,0,.32,.065,.32);box(0xffdf92,0,h,0,.24,.31,.24);for(const s of [-1,1])for(const j of [-1,1])box(D,s*.14,h,j*.14,.035,.34,.035);cone(D,0,h+.24,0,.43,.2,.43);}else{ball(0xffe4a9,0,h-.07,0,.19,.21,.19);at("shade",0xe8cfa2,0,h,0,.43,.31,.43);cyl(B,0,h+.17,0,.08,.05,.08);}};
 const plant=(kind)=>{const long=kind==="potted palm",wide=/planter/.test(kind);if(wide){box(0x99664a,0,.16,0,.89,.31,.66);box(D,0,.315,0,.81,.025,.59);box(L,0,.32,0,.94,.055,.70);}else{at("shade",0xb77353,0,.16,0,.46,.32,.46,0,0,Math.PI);cyl(0x59422e,0,.32,0,.43,.035,.43);cyl(0xcf9470,0,.31,0,.50,.06,.50);}const h=long?.92:.40;if(long)cyl(W,0,.56,0,.075,.60,.075);for(let i=0;i<(wide?10:8);i++){const q=i*2.4,xx=wide?(i%5-2)*.16:Math.cos(q)*.13,zz=wide?(i<5?-.13:.13):Math.sin(q)*.13;at("leaf",i%2?0x709f54:0x3d743e,xx,h+.05+(i%3)*.06,zz,long?.30:.24,long?.12:.24,.16,q,.45);if(/flower/.test(kind)){cyl(0x53814b,xx,.40,zz,.025,.21,.025);for(let k=0;k<5;k++){const a=k*1.256;ball(i%2?0xe78eac:0xf4c867,xx+Math.cos(a)*.045,.53,zz+Math.sin(a)*.045,.075,.05,.075);}ball(0xf6db7f,xx,.55,zz,.065,.05,.065);}}};
 const tank=()=>{const h=n.includes("large")?1.25:n.includes("small")?.82:1.02;box(D,0,.22,0,.90,.44,.76);box(L,0,.45,0,.94,.075,.80);box(0x467e93,0,.47+h*.38,0,.83,h*.76,.67);box(0xa0d8d9,0,.48+h*.76,0,.84,.035,.69);for(const s of [-1,1])for(const j of [-1,1])box(M,s*.44,.47+h*.4,j*.36,.035,h*.8,.035);box(0x4a5d62,0,.47+h*.81,0,.91,.065,.76);for(let i=0;i<5;i++){at("rock",0xa7a388,(i-2)*.14,.50,.29,.13,.09,.08,i);ball(i%2?0xefa65b:0xd8dd75,(i-2)*.14,.59+(i%3)*.09,.35,.12,.065,.035);cone(0xe0a35f,(i-2)*.14-.06,.59+(i%3)*.09,.35,.07,.08,.035,0,Math.PI/2);} };
 if(n==="dragon statue"){const stone=0x6e8793,light=0x9eb1b8,dark=0x465b6c;box(dark,0,.09,0,.88,.18,.82);box(light,0,.20,0,.77,.10,.71);ball(stone,0,.48,.06,.40,.55,.48);ball(stone,0,.77,-.10,.26,.48,.28,0,0,-.30);ball(light,0,1.00,-.23,.34,.25,.38);ball(stone,0,.94,-.42,.25,.16,.24);for(const s of [-1,1]){ball(dark,s*.12,1.04,-.37,.045,.05,.055);cone(light,s*.11,1.16,-.12,.10,.23,.10,0,-s*.24);ball(stone,s*.20,.33,.16,.21,.18,.25);ball(light,s*.17,.34,-.12,.14,.16,.24);for(let i=0;i<5;i++){const f=i/4;box(stone,s*(.20+.17*f),.70+.23*f,.10+.11*f,.09,.36-.12*f,.065,0,-s*.62);box(light,s*(.20+.17*f),.78+.23*f,.13+.11*f,.07,.035,.08,0,-s*.62);}cone(dark,s*.37,1.03,.20,.10,.29,.075,0,-s*.64);}for(let i=0;i<7;i++){const a=i*.38;ball(stone,.28*Math.sin(a),.35-i*.017,.16+.25*Math.cos(a),.17-i*.012,.17-i*.012,.17-i*.012);}for(let i=0;i<4;i++)cone(light,0,.73-i*.095,.16+i*.04,.09,.13,.09);return n;}
 if(n==="spinning wheel"){box(D,0,.12,0,.85,.11,.60);for(const i of [-1,1])box(W,i*.28,.48,0,.075,.73,.10);for(let i=0;i<12;i++){const a=i*Math.PI/6;box(W,.29*Math.cos(a),.65+.29*Math.sin(a),0,.17,.065,.09,0,a);box(L,.15*Math.cos(a),.65+.15*Math.sin(a),0,.29,.025,.04,0,a);}ball(D,0,.65,0,.13,.13,.15);box(W,.33,.31,.05,.18,.52,.08);ball(C,.35,.48,.1,.14,.18,.15);return n;}
 if(n==="tannery"){for(const i of [-1,1]){box(D,i*.38,.29,0,.08,.58,.75);box(W,0,.62,i*.35,.85,.13,.09);}box(W,0,.37,0,.85,.12,.70);box(0x705137,0,.45,0,.70,.04,.55);box(0xbe9566,0,.64,0,.60,.06,.48,0,.05);for(const i of [-1,1])box(D,i*.36,.85,0,.055,.45,.06);box(W,0,1.04,0,.80,.06,.06);return n;}
 if(/willowfin bargain tv|reef color television|starlight widescreen tv/.test(n)){
  const cheap=n.includes("bargain"),wide=n.includes("widescreen"),rim=cheap?0x755240:wide?0xa35c83:0x397982,center=cheap?.78:wide?1.04:.96;
  box(cheap?0x694d39:0x313749,0,.30,0,.80,.60,.60);box(rim,0,center,0,.92,cheap?.64:.78,cheap?.62:.28);
  box(0x172637,cheap?-.07:0,center,.34,cheap?.69:.83,cheap?.48:.62,.038);
  box(0x31516a,cheap?-.07:0,center+.01,.365,cheap?.60:.74,cheap?.38:.52,.014);
  if(cheap){for(const y of [center-.15,center+.08])ball(0xd9b475,.365,y,.34,.08,.08,.08);box(0xaaa18f,0,1.18,0,.045,.28,.045,0,.46);box(0xaaa18f,0,1.18,0,.045,.28,.045,0,-.46);}
  else{box(wide?0x55c4ce:0x71cbc4,.34,center-.32,.348,.054,.035,.023);for(const x of [-.29,.29])box(rim,x,.61,0,.09,.12,.34);}
  return n;
 }
 if(n==="willowfin desktop"){
  const teal=0x365e65,dark=0x29343f,cream=0xd3d6c5,screen=0x2b8d95,light=0x83c9b6;
  box(0x665547,0,.36,0,.91,.07,.71);
  for(const sx of [-1,1])for(const sz of [-1,1])box(0x625241,sx*.38,.17,sz*.27,.055,.34,.055);
  box(cream,-.16,.57,-.074,.46,.37,.26);box(dark,-.16,.59,.063,.39,.28,.035);
  box(screen,-.16,.60,.085,.35,.24,.017);box(light,-.185,.65,.096,.18,.016,.008);box(light,-.21,.61,.096,.11,.012,.008);
  box(cream,-.16,.39,-.025,.24,.045,.21);box(teal,.30,.55,-.06,.22,.33,.38);box(dark,.30,.548,.135,.17,.29,.022);
  box(light,.30,.65,.15,.035,.021,.012);for(let i=0;i<4;i++)box(0x627d77,.30,.51-i*.025,.15,.12,.009,.009);
  box(cream,-.13,.411,.22,.37,.037,.16);for(let i=0;i<4;i++)box(0x798d8c,-.13,.431,.163+i*.031,.32,.009,.019);
  ball(cream,.15,.423,.25,.084,.050,.102);return n;
 }
 if(n==="willowfin pocket radio"){
  box(0x2c857e,0,.25,0,.81,.42,.46);box(0xf2e1b3,0,.26,.235,.74,.33,.038);
  ball(0xb79952,-.19,.26,.25,.30,.29,.06);ball(0x253038,-.19,.26,.28,.25,.24,.045);
  box(0x243538,.18,.34,.264,.29,.10,.04);box(0xf3d882,.18,.345,.288,.24,.064,.014);box(0xd36c66,.19,.345,.3,.012,.055,.01);
  for(const u of [.10,.25])ball(0x273537,u,.199,.267,.084,.082,.045);
  box(0xd5c6a1,0,.53,-.055,.40,.052,.07);for(const u of [-.17,.17])box(0x324847,u,.48,-.055,.063,.14,.077);
  box(0xafbfb9,.29,.56,-.135,.023,.32,.025,0,-.42);return n;
 }
 if(n==="willowfin axolotl statue"){
  const stone=0x9baba9;box(0x596d6d,0,.075,0,.81,.15,.69);box(0xafc8b7,0,.156,0,.71,.047,.59);
  ball(stone,0,.365,.015,.32,.35,.36);ball(0xb8c3bf,0,.56,.06,.51,.30,.37);ball(stone,.20,.26,-.10,.40,.16,.22,.42);
  for(const s of [-1,1]){ball(0x455555,s*.12,.58,.236,.046,.053,.033);ball(stone,s*.16,.20,.15,.17,.13,.2);
   for(let i=0;i<3;i++)box(i%2?0xa9c4b3:stone,s*(.29+i*.01),.60-i*.075,.055,.23,.062,.085,0,s*(.53-i*.32));}
  return n;
 }
 if(n.endsWith(" radio")){
  const retro=n.startsWith("tabletop"),console=n.includes("console"),body=retro?0xb17341:console?0x73503d:0x348d87,front=retro?0xf0c682:console?0xd39c5c:0x8edaad;
  const height=console?.86:retro?.43:.37, depth=console?.74:.52;
  if(console)legs(.15,D);
  box(body,0,height*.53,0,.88,height*.88,depth);box(front,0,height*.56,depth*.503,.79,height*.69,.03);
  for(const u of retro?[-.23]:[-.27,.27]){ball(0x202632,u,height*.53,depth*.53,.24,height*.53,.055);ball(0x51596a,u,height*.53,depth*.568,.17,height*.34,.035);ball(0x252a36,u,height*.53,depth*.59,.068,.069,.036);}
  box(0x203438,retro?.15:0,height*.69,depth*.546,retro?.31:.20,.081,.038);
  box(0x9df1d0,retro?.15:0,height*.69,depth*.57,retro?.25:.15,.044,.024);
  for(const x of retro?[.08,.27]:[-.062,.068])ball(0x303c41,x,height*.37,depth*.55,.075,.07,.05);
  if(retro)box(M,.28,.61,-.13,.028,.42,.029,0,-.37);
  if(!retro&&!console){box(0x253b3c,0,.53,-.03,.44,.054,.08);for(const s of [-1,1])box(0x253b3c,s*.20,.47,-.03,.055,.13,.08);}
  if(console){box(L,0,.94,0,.94,.08,.78);box(D,0,.25,depth*.52,.77,.08,.04);}
  return n;
 }
 if(n==="hammer"){box(W,0,.34,0,.09,.64,.09);box(M,0,.68,0,.49,.20,.22);box(0x55636a,-.23,.68,0,.06,.20,.22);return n;}
 if(n==="bed"){const bw=.84,bd=.90;for(const s of [-1,1])for(const j of [-1,1])box(D,s*.36,.13,j*.39,.10,.26,.09);box(wood,0,.25,0,bw,.17,bd);box(D,0,.33,-.43,.91,.65,.085);box(L,0,.66,-.43,.94,.075,.12);box(wood,0,.22,.43,.91,.40,.085);box(L,0,.43,.43,.94,.055,.12);box(0xf3ede0,0,.39,0,.81,.15,.81);ball(0xfff6e4,0,.505,-.265,.65,.12,.26);box(0x699cbb,0,.485,.105,.80,.065,.58);box(0x9ac6d9,0,.527,-.15,.79,.045,.085);for(const s of [-1,1])box(0x527e9b,s*.395,.437,.13,.055,.14,.53);for(let i=0;i<3;i++)box(0x83b4cc,0,.52,.01+i*.16,.76,.005,.012);return "bed";}
 if(n==="wardrobe"){cabinet(1.35,2);box(D,0,1.45,0,.96,.08,.91);for(const s of [-1,1]){box(L,s*.2,.82,.46,.28,.65,.028);box(wood,s*.2,.82,.48,.23,.56,.025);}drawer(.19);return n;}
 if(/rug/.test(n)){const base=n.includes("blue")?0x477fa5:0xa94e62,rim=n.includes("blue")?0xb7d9e4:0xf4c291;box(base,0,.018,0,.94,.028,.90);for(const s of [-1,1]){box(rim,s*.42,.035,0,.035,.009,.85);box(rim,0,.035,s*.39,.87,.009,.035);for(let i=0;i<16;i++)box(rim,(i-7.5)*.052,.016,s*.47,.024,.018,.07);}for(const i of [-1,0,1])for(const j of [-1,0,1])box(rim,i*.23,.036,j*.22,.072,.01,.072,Math.PI/4);return "rug";}
 if(/sofa|armchair/.test(n)){const c=n.includes("blue")?0x628fc0:n.includes("rose")?0xc98098:0x6d9c7a;legs(.13,D);box(D,0,.19,0,.89,.17,.81);box(c,0,.38,-.31,.88,.53,.22);const seats=n.includes("armchair")?1:2;for(let i=0;i<seats;i++){const xx=(i+.5)/seats*.62-.31;ball(c,xx,.34,.05,.64/seats,.18,.64);ball(c,xx,.53,-.24,.65/seats,.39,.21);}for(const s of [-1,1]){box(c,s*.39,.34,.02,.16,.30,.70);ball(c,s*.39,.49,.02,.18,.13,.73);}return "upholstery";}
 if(/chair|garden bench|stone seat/.test(n)){const stone=n.includes("stone"),rocking=n.includes("rocking"),c=stone?0xa3a7a0:wood;legs(.40,stone?0x777c76:c);boards(.43,.87,.74,c);if(!stone){for(const s of [-1,1])box(c,s*.37,.67,-.32,.07,.50,.08);for(let i=0;i<5;i++)box(c,(i-2)*.15,.69,-.32,.08,.43,.07);box(L,0,.91,-.32,.88,.08,.12);if(rocking)for(const s of [-1,1]){ball(D,s*.36,.06,0,.09,.11,.91);box(c,s*.39,.63,.02,.09,.055,.65);}}return "seat";}
 if(/dining table|coffee table|writing desk|picnic table|workbench/.test(n)){const h=n.includes("coffee")?.37:.77;legs(h-.08);boards(h);if(/desk|workbench/.test(n)){box(wood,0,h-.17,.25,.78,.20,.25);drawer(h-.17);if(n==="workbench"){box(M,-.27,h+.13,0,.22,.17,.35);box(D,-.27,h+.24,0,.27,.06,.38);}else{box(C,-.19,h+.057,.04,.23,.02,.30, .16);box(D,.17,h+.075,-.15,.17,.045,.22);}}if(n==="picnic table"){for(const s of [-1,1]){box(wood,0,.40,s*.37,.88,.085,.22);for(const i of [-1,1])box(D,i*.32,.20,s*.37,.09,.4,.10);}}return "table";}
 if(/bookcase|display cabinet|trophy display/.test(n)){const h=n.includes("small")?.85:1.45;box(D,0,h/2,-.35,.88,h,.08);for(const s of [-1,1])box(wood,s*.43,h/2,0,.08,h,.78);for(let j=0;j<4;j++){const yy=.07+j*(h-.12)/3;box(L,0,yy,0,.92,.065,.82);if(j===3)continue;for(let i=0;i<6;i++){const xx=(i-2.5)*.12;if(/display/.test(n)){if(i%2)continue;cyl(B,xx,yy+.07,0,.11,.09,.11);ball(0xe8ca82,xx,yy+.17,0,.13,.15,.12);}else box([0x9cb3a0,0xc66b66,0xe6c17a,0x7797bb][(i+j)%4],xx,yy+.15,0,.085,.20+(i%3)*.035,.35,0,i===5?.09:0);}}return "shelves";}
 if(/floor lamp|table lamp|garden lantern/.test(n)){lamp(n==="table lamp"?.62:1.30,n.includes("lantern"));return "lamp";}
 if(/fern|palm|flower pot|flower planter|hedge planter/.test(n)){plant(n);return "plant";}
 if(/counter|sideboard|nightstand|cupboard|vanity|tea trolley/.test(n)){const h=n==="nightstand"?.55:n==="cupboard"?1.22:.83;cabinet(h,n==="nightstand"?1:2);if(/nightstand|sideboard|vanity/.test(n))drawer(h-.15);if(n==="vanity"){box(D,0,h+.38,-.30,.57,.65,.08);box(0xb9d5df,0,h+.38,-.25,.50,.58,.025);box(C,.30,h+.08,.1,.10,.14,.10);}if(n==="tea trolley"){for(const s of [-1,1])for(const j of [-1,1])cyl(M,s*.34,.08,j*.32,.15,.045,.15,0,0,Math.PI/2);ball(C,0,h+.12,0,.25,.22,.24);cyl(B,0,h+.24,0,.12,.04,.12);}if(n==="bank-counter"){box(0x546f70,0,h+.08,0,.25,.12,.33);ball(B,.03,h+.15,.10,.08,.035,.08);}return "cabinet";}
 if(/sink/.test(n)){cabinet(.79,2);box(M,0,.86,0,.93,.10,.86);box(0x4b646b,0,.917,0,.65,.035,.51);box(0x829da5,0,.939,0,.52,.022,.40);cyl(M,0,1.04,-.26,.065,.25,.065);box(M,0,1.16,-.15,.065,.055,.23);return "sink";}
 if(/stove|range/.test(n)){box(0x66767b,0,.43,0,.89,.86,.82);box(M,0,.87,0,.93,.075,.86);box(0x303d43,0,.45,.428,.70,.40,.045);box(M,0,.68,.46,.67,.045,.065);for(const s of [-1,1])for(const j of [-1,1]){cyl(0x30383a,s*.23,.93,j*.20,.27,.035,.27);cyl(0x919998,s*.23,.954,j*.20,.14,.018,.14);}for(let i=0;i<4;i++)ball(D,(i-1.5)*.16,.78,.46,.075,.075,.05);return "range";}
 if(/refrigerator|fridge/.test(n)){box(M,0,.77,0,.86,1.54,.82);for(const [yy,hh] of [[.47,.86],[1.21,.57]]){box(0xe3e9e5,0,yy,.426,.82,hh,.09);box(M,.30,yy,.49,.045,.30,.05);}box(0x657278,0,.055,0,.79,.11,.76);return "fridge";}
 if(/birdbath|fountain/.test(n)){const h=n.includes("fountain")?.62:.82;cyl(0x7c8583,0,.08,0,.71,.16,.70);cyl(0x989e95,0,h*.48,0,.26,h*.75,.26);cyl(0xaeb9ad,0,h,0,.89,.14,.88);cyl(0x70b5cd,0,h+.075,0,.73,.035,.72);if(n.includes("fountain")){cyl(0xb9c1b5,0,h+.24,0,.20,.46,.20);for(let i=0;i<8;i++){const q=i*Math.PI/4;ball(0x9cd9e7,Math.cos(q)*.24,h+.21,Math.sin(q)*.24,.025,.20,.025,0,.45);}}return "water ornament";}
 if(n==="garden statue"||n==="toy axolotl"){const stone=n==="garden statue",c=stone?0x9ba79e:0xe992b9,h=stone?.72:.38;cyl(stone?0x7d8780:0xe5b3c5,0,.075,0,.55,.15,.55);ball(c,0,h*.52,0,.34,h*.61,.30);ball(c,0,h*.95,.04,.52,.33,.39);for(const s of [-1,1]){ball(stone?0x68796d:0x4c3944,s*.13,h,.21,.045,.055,.03);for(let j=0;j<3;j++)ball(stone?c:0xc65f98,s*.29,h+.07-j*.07,0,.22,.07,.075,0,s*.4);}return "axolotl";}
 if(n==="barrel"||n==="decorative basket"){const basket=n.includes("basket"),c=basket?0xc19c61:wood,h=basket?.35:.67;ball(c,0,h/2,0,.72,h,.72);cyl(c,0,h*.48,0,.66,h*.85,.66);for(const yy of [h*.2,h*.8])cyl(basket?D:M,0,yy,0,.73,.048,.73);cyl(basket?D:L,0,h,0,.58,.035,.58);if(basket)at("ring",D,0,h+.12,0,.55,.50,.11);else for(let i=0;i<10;i++){const q=i*Math.PI/5;box(D,Math.cos(q)*.33,h*.5,Math.sin(q)*.33,.015,h*.68,.014,q);}return "container";}
 if(/crate|storage chest/.test(n)){box(D,0,.26,0,.81,.51,.73);box(wood,0,.26,0,.76,.47,.70);for(const s of [-1,1]){box(L,s*.32,.27,.37,.07,.48,.045);box(L,0,.26+s*.20,.37,.75,.065,.045);}if(n.includes("chest")){ball(wood,0,.51,0,.81,.23,.73);box(B,0,.42,.40,.15,.16,.035);}else box(L,0,.26,.40,.07,.65,.035,0,.90);return "storage";}
 if(n==="coat rack"){cyl(D,0,.055,0,.56,.11,.56);cyl(wood,0,.68,0,.085,1.28,.085);for(let i=0;i<4;i++){const q=i*Math.PI/2;box(L,Math.sin(q)*.17,1.13,Math.cos(q)*.17,.06,.055,.32,q);ball(B,Math.sin(q)*.31,1.16,Math.cos(q)*.31,.07,.10,.07);}return n;}
 if(/mirror|painting|clock/.test(n)){const yy=.98;box(D,0,yy,-.38,.74,.69,.09);box(wood,0,yy,-.437,.66,.61,.025);box(D,0,yy+.20,-.456,.12,.035,.02);box(L,0,yy,-.324,.65,.60,.035);if(n==="mirror"){box(0xb4d9e2,0,yy,-.30,.58,.53,.025);box(0xeafaff,-.09,yy,-.28,.035,.43,.009,0,-.35);}else if(n==="painting"){box(0xa3c9d6,0,yy,-.30,.58,.53,.025);ball(0xf0ce76,.15,yy+.14,-.28,.13,.13,.015);for(let i=0;i<3;i++)cone(0x789a83,(i-1)*.15,yy-.1,-.27,.24,.27,.025);}else{ball(C,0,yy,-.29,.52,.52,.04);for(let i=0;i<12;i++){const q=i*Math.PI/6;ball(D,Math.sin(q)*.20,yy+Math.cos(q)*.20,-.263,.025,.025,.012);}box(D,0,yy+.075,-.25,.025,.18,.012);box(D,.05,yy+.02,-.24,.025,.16,.012,0,-1.1);}return "wall art";}
 if(n==="outdoor umbrella"){cyl(D,0,.065,0,.50,.13,.50);cyl(W,0,.83,0,.055,1.65,.055);cone(0xd98e91,0,1.67,0,.95,.32,.95);cyl(B,0,1.86,0,.055,.09,.055);return n;}
 if(/aquarium/.test(n)){tank();return "aquarium";}
 if(n==="iron sprinkler"){cyl(M,0,.07,0,.30,.14,.30);cyl(0x68767c,0,.23,0,.065,.34,.065);for(const s of [-1,1])box(M,s*.15,.40,0,.30,.05,.055);cyl(B,0,.43,0,.12,.045,.12);return n;}
 if(n==="anvil"||n==="grinder"){box(D,0,.18,0,.73,.36,.60);box(wood,0,.35,0,.77,.09,.64);if(n==="anvil"){box(M,0,.49,0,.32,.24,.43);box(0x66737d,0,.64,0,.66,.12,.43);cone(M,-.38,.64,0,.35,.35,.32,0,Math.PI/2);}else{box(M,0,.50,0,.50,.25,.43);cyl(0x747b78,0,.75,0,.37,.13,.37,0,0,Math.PI/2);}return n;}
 if(n==="furnace"){
  const brick=0x695b51,stone=0x8d7e6b,iron=0x383b3e,heat=0xffa13a;
  // Thick masonry, recessed fire chamber, arched firebrick opening and iron flue.
  box(0x45423e,0,.09,0,.94,.18,.91);
  box(brick,0,.69,-.20,.88,1.06,.44);
  for(const s of [-1,1]){
   box(brick,s*.33,.66,.15,.22,1.02,.56);
   for(let i=0;i<5;i++)box(i%2?stone:brick,s*.33,.24+i*.18,.435,.23,.16,.045);
  }
  box(0x24201d,0,.56,-.045,.46,.74,.05);
  box(iron,0,.19,.23,.51,.12,.48);
  for(let i=0;i<7;i++){const q=i*Math.PI/6;box(stone,Math.cos(q)*.235,.67+Math.sin(q)*.36,.425,.125,.18,.12,0,q-Math.PI/2);}
  box(brick,0,1.14,.07,.88,.27,.75);box(stone,0,1.30,0,.94,.09,.86);
  at("shade",iron,0,1.47,-.12,.43,.30,.44);cyl(iron,0,1.81,-.12,.27,.49,.27);cyl(0x55565a,0,2.06,-.12,.33,.07,.33);
  // Coals, layered tongues of flame and a metal grate, all in the recess.
  for(let i=0;i<7;i++){at("rock",i%2?0xc54821:0x56352b,(i%4-1.5)*.10,.28, .14+Math.floor(i/4)*.12,.14,.12,.12,i*.5);}
  for(let i=0;i<5;i++){const xx=(i-2)*.072,hh=.24+(i%3)*.12;at("ball",0xff6a21,xx,.31+hh*.27,.20,.105,hh,.14,0,(i-2)*.15);at("ball",heat,xx,.31+hh*.25,.25,.072,hh*.75,.10,0,(i-2)*.12);at("ball",0xffe69a,xx,.33,.29,.045,hh*.38,.055);}
  for(let i=0;i<5;i++)box(iron,(i-2)*.09,.235,.25,.025,.045,.40);
  // Pouring spout, ingot moulds and a riveted iron air inlet.
  box(iron,.31,.49,.415,.17,.12,.15);box(0xaeb0a9,.31,.45,.43,.14,.05,.14);
  box(iron,.32,.15,.32,.26,.09,.22);box(0xbe733e,.32,.20,.33,.19,.025,.15);
  for(const s of [-1,1]){box(iron,s*.435,.63,0,.025,.16,.47);for(let i=0;i<3;i++)ball(0xa2a2a0,s*.45,.63,(i-1)*.16,.035,.05,.05);}
  return n;
 }
 if(n==="worldwide music upgrade"){cabinet(.72,2);for(const s of [-1,1]){box(D,s*.29,.99,0,.24,.44,.38);ball(0x414e51,s*.29,1.01,.20,.17,.17,.035);}box(M,0,.80,.03,.27,.07,.38);return n;}
 if(n==="personal lodestone"||n==="nexus portal"){cyl(M,0,.10,0,.82,.20,.82);if(n.includes("portal")){at("ring",0x9d84d8,0,.85,0,.79,1.42,.15);at("circle",0x6976ac,0,.85,.025,.70,1.27,.05);}else{at("rock",0xa69ce1,0,.73,0,.48,1.16,.48);cyl(0x788b99,0,.22,0,.49,.12,.49);}return n;}
 // Unknown future catalogue entries get an authored cabinet rather than an invisible object.
 cabinet();return "fallback";
}

export function furnitureIcon(name,w=1,d=1){const rows=[];furnitureModel((...a)=>rows.push(a),name,0,0,0,w,d,0);const project=(x,y,z)=>[(x-z)*.707,(x+z)*.32-y*.9],polys=[],points=[];const color=(c,b=1)=>"#"+[16,8,0].map(s=>Math.min(255,Math.round(((c>>s)&255)*b)).toString(16).padStart(2,"0")).join("");
const face=(verts,c,brightness)=>{const p=verts.map(v=>project(...v));points.push(...p);polys.push({p,c:color(c,brightness),depth:verts.reduce((s,v)=>s+v[0]+v[2]+v[1]*.35,0)/verts.length});};
for(const [type,c,x,y,z,sx,sy,sz,ry=0,rz=0,rx=0] of rows){const transform=(a,b,d)=>{a*=sx;b*=sy;d*=sz;let q=b*Math.cos(rx)-d*Math.sin(rx);d=b*Math.sin(rx)+d*Math.cos(rx);b=q;q=a*Math.cos(rz)-b*Math.sin(rz);b=a*Math.sin(rz)+b*Math.cos(rz);a=q;return [x+a*Math.cos(ry)+d*Math.sin(ry),y+b,z-a*Math.sin(ry)+d*Math.cos(ry)];};
if(["ball","leaf","rock","cylinder","cone","shade"].includes(type)){const rings=type==="ball"||type==="leaf"||type==="rock"?[[-.5,.01],[-.3,.40],[0,.5],[.3,.40],[.5,.01]]:type==="cone"?[[-.5,.5],[.5,.01]]:type==="shade"?[[-.5,.5],[.5,.30]]:[[-.5,.5],[.5,.5]];const n=8;for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){const theta=i*Math.PI*2/n,t2=(i+1)*Math.PI*2/n,[y0,r0]=rings[j],[y1,r1]=rings[j+1];face([transform(Math.cos(theta)*r0,y0,Math.sin(theta)*r0),transform(Math.cos(t2)*r0,y0,Math.sin(t2)*r0),transform(Math.cos(t2)*r1,y1,Math.sin(t2)*r1),transform(Math.cos(theta)*r1,y1,Math.sin(theta)*r1)],c,.77+.25*Math.max(0,Math.sin(theta+.7)));}const [yy,rr]=rings.at(-1);face(Array.from({length:n},(_,i)=>transform(Math.cos(i*Math.PI*2/n)*rr,yy,Math.sin(i*Math.PI*2/n)*rr)),c,1.09);}
else{const a=Array.from({length:8},(_,i)=>transform(i&1?.5:-.5,i&2?.5:-.5,i&4?.5:-.5));for(const [idx,b] of [[[0,1,3,2],.76],[[4,5,7,6],.89],[[0,4,6,2],.72],[[1,5,7,3],.83],[[2,3,7,6],1.12]])face(idx.map(i=>a[i]),c,b);}}
const minX=Math.min(...points.map(p=>p[0])),maxX=Math.max(...points.map(p=>p[0])),minY=Math.min(...points.map(p=>p[1])),maxY=Math.max(...points.map(p=>p[1])),scale=50/Math.max(maxX-minX,maxY-minY,.01),ox=32-(minX+maxX)*scale/2,oy=30-(minY+maxY)*scale/2;
return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><ellipse cx="32" cy="56" rx="19" ry="4" fill="#152b26" opacity=".20"/>'+polys.sort((a,b)=>a.depth-b.depth).map(o=>'<polygon fill="'+o.c+'" points="'+o.p.map(([x,y])=>(x*scale+ox).toFixed(1)+','+(y*scale+oy).toFixed(1)).join(' ')+'"/>').join('')+'</svg>';}
