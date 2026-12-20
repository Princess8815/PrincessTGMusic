// Original compact architectural models. Every drawing uses the same world vectors
// and anchor as the lot underneath; the artwork never moves the click target.
const brick=["#dcbea0","#91674f","#af8463"],cream=["#f3d9a9","#96765a","#ccab82"],
 stone=["#c5c4b7","#6a746f","#999c90"],darkStone=["#958d79","#534f49","#766d60"],
 timber=["#c2935f","#785332","#a4784b"],wood=["#a87d4c","#583b29","#7c5637"],iron=["#86908c","#404849","#606c69"],
 gold=["#f2c276","#a87741","#ca9858"],red=["#b25e52","#703c43","#8e4543"],
 teal=["#83a999","#526d60","#628978"],white=["#f0ead9","#a6a392","#cbc5b1"];
const shade="#4b3829",dark="#382d26",glass="#486766",light="#e2c793",rim="#5c4937";
export function drawTownBuildingArt(id,{box,tile,poly,line,ellipse}){
 const floor=(u=-.39,v=-.35,w=.78,d=.70)=>tile(u,v,w,d,.35,"#62553f4d");
 const front=(u,v,w,z,h,col)=>poly([[u,v,z],[u+w,v,z],[u+w,v,z+h],[u,v,z+h]],col);
 const side=(u,v,d,z,h,col)=>poly([[u,v,z],[u,v+d,z],[u,v+d,z+h],[u,v,z+h]],col);
 const upright=(u,v,d=.04,h=22,col=wood)=>box(u,v,d,d,h,col);
 const roof=(u,v,w,d,h,r,colA,colB=colA,gable=brick[1])=>{
   const left=u-.045,right=u+w+.045,low=v-.045,high=v+d+.045,mid=v+d/2;
   poly([[left,low,h],[right,low,h],[right,mid,h+r],[left,mid,h+r]],colB,rim,.6);
   poly([[left,high,h],[right,high,h],[right,mid,h+r],[left,mid,h+r]],colA,rim,.7);
   poly([[right,low,h],[right,high,h],[right,mid,h+r]],gable,rim,.65);
 };
 const hip=(u,v,w,d,h,r,colA,colB)=>{
   poly([[u-.03,v-.03,h],[u+w+.03,v-.03,h],[u+w*.80,v+d*.5,h+r],[u+w*.20,v+d*.5,h+r]],colB,rim,.5);
   poly([[u+w+.03,v-.03,h],[u+w+.03,v+d+.03,h],[u+w*.80,v+d*.5,h+r]],colB,rim,.5);
   poly([[u-.03,v+d+.03,h],[u+w+.03,v+d+.03,h],[u+w*.80,v+d*.5,h+r],[u+w*.20,v+d*.5,h+r]],colA,rim,.65);
 };
 const window=(u,v,z,w=.083,h=7,col=glass)=>{
   front(u,v,w,z,h,dark);front(u+.011,v+.004,w-.022,z+1.2,h-2.4,col);
   line([u+w*.5,v+.007,z+1],[u+w*.5,v+.007,z+h-1],light,.7);
   line([u-.012,v+.004,z],[u+w+.012,v+.004,z],light,.9);
 };
 const marker=(u,v,h,col)=>{
   line([u,v,0],[u,v,h],"#694a37",1.3);
   poly([[u,v,h-2],[u+.19,v,h-5],[u,v,h-11]],col,"#514039",.55);
 };
 const gabled=(u,v,w,d,h,r,wall,frontRoof,backRoof)=>{
   box(u,v,w,d,h,wall);roof(u,v,w,d,h+.6,r,frontRoof,backRoof,wall[1]);
 };
 const crenels=(u,v,w,d,z,h=4)=>{
   for(let k=0;k<3;k++)box(u+k*(w-.055)/2,v+d-.055,.055,.055,h,stone,z);
   box(u+w-.055,v,.055,.055,h,stone,z);
 };
 const cases={
  hut(){
   floor();gabled(-.24,-.22,.48,.44,13,19,timber,"#c7a15d","#987347");
   front(-.07,.224,.14,0,10,"#503322");line([-.27,.27,13],[.27,.27,13],"#ebc578",1.5);
  },
  house(){
   floor();box(-.05,-.19,.085,.092,13,red,25);
   gabled(-.29,-.245,.57,.49,21,12,cream,"#a45e47","#754335");
   box(-.03,-.17,.075,.085,9,red,30);front(-.067,.252,.13,0,13,"#643e2c");
   window(-.23,.254,8,.10);window(.12,.254,8,.10);
   box(-.245,.276,.14,.05,2,wood,5);box(.11,.276,.13,.05,2,wood,5);
   for(const x of [-.22,-.17,.135,.18])ellipse(x,.30,8,2.4,1.6,"#c88072");
  },
  bigHouse(){
   floor();gabled(-.36,-.27,.67,.52,22,14,brick,"#9e5a44","#75422f");
   gabled(.09,-.01,.26,.32,17,8,cream,"#c78658","#986041");
   for(const x of [-.27,-.10]){window(x,.256,7);window(x,.256,15);}
   front(.166,.316,.10,.2,12,"#483025");box(.18,-.14,.07,.08,8,red,30);
  },
  mansion(){
   floor();box(-.38,-.33,.76,.68,4,stone);box(-.32,-.28,.64,.53,24,white,4);hip(-.32,-.28,.64,.53,29,13,"#728480","#505c63");
   for(const x of [-.23,-.06,.13]){window(x,.257,12,.084,10);upright(x-.031,.31,.048,19,white);}
   front(-.13,.263,.26,4,16,"#604d3d");
   box(-.33,.29,.66,.12,2,white,20);
   poly([[-.35,.41,22],[.35,.41,22],[0,.41,35]],cream[0],rim,.75);
  },
  castle(){
   floor();box(-.27,-.30,.54,.54,35,stone);crenels(-.27,-.30,.54,.54,35,5);
   box(.17,-.24,.23,.22,39,stone);crenels(.17,-.24,.23,.22,39,6);
   box(-.37,.06,.23,.25,30,stone);crenels(-.37,.06,.23,.25,30);
   box(.17,.12,.21,.23,30,stone);crenels(.17,.12,.21,.23,30);
   front(-.092,.246,.19,0,16,dark);front(-.03,.248,.05,21,9,"#5a5b4a");marker(.24,-.07,51,"#a84e55");
  },
  barracks(){
   floor();gabled(-.37,-.25,.74,.50,16,9,stone,"#5b7180","#3e4f5c");
   for(const x of [-.27,-.08,.11]){front(x,.26,.13,1,11,"#433b36");line([x,.263,12],[x+.13,.263,12],"#c8b293");}
   marker(.34,.32,28,"#40778d");box(-.42,.23,.045,.10,6,wood);
  },
  tavern(){
   floor();gabled(-.32,-.23,.64,.49,25,9,brick,"#ac5647","#743e37");
   box(.22,-.13,.088,.08,13,red,25);
   front(-.073,.267,.16,0,13,"#553125");
   window(-.24,.267,15,.11,7,"#f2ba65");window(.13,.267,15,.11,7,"#f2ba65");
   line([.25,.274,18],[.30,.39,18],"#4f3526",1.4);
   front(.21,.392,.14,8,8,"#62432d");front(.247,.395,.06,10,4,"#e9a953");
   box(-.28,.29,.16,.075,4,wood);
  },
  feastingHall(){
   floor();box(-.39,-.26,.78,.54,3,stone);
   gabled(-.34,-.22,.67,.45,22,17,cream,"#567658","#415b49");
   box(-.26,.24,.52,.11,2,timber,12);
   for(const x of [-.22,.19])upright(x,.32,.04,14);
   front(-.089,.241,.18,3,14,shade);
   marker(-.37,.24,27,"#be9254");marker(.35,.24,27,"#be9254");
  },
  school(){
   floor();gabled(-.31,-.26,.61,.49,18,12,cream,"#756a8e","#504a69");
   box(-.12,.10,.24,.18,31,stone);roof(-.12,.10,.24,.18,31,11,"#8a7ba0","#574e70",stone[1]);
   front(-.06,.286,.12,2,11,dark);front(-.045,.286,.09,23,5,"#e0b965");
   window(.15,.234,8,.084);
  },
  researchFacility(){
   floor();box(-.28,-.19,.56,.48,20,stone);
   box(-.19,-.10,.38,.31,9,teal,20);box(-.13,-.06,.26,.24,6,teal,29);
   ellipse(0,.06,36,6.3,3.8,"#b3d2c2");
   line([-.025,.08,33],[.23,.01,51],"#575052",4.2);ellipse(.23,.01,51,4.1,2.4,"#deb771");
   front(-.06,.295,.12,1,11,dark);
  },
  storehouse(){
   floor();gabled(-.37,-.25,.71,.50,18,9,timber,"#786858","#4c4239");
   front(-.24,.256,.48,0,14,"#65472f");line([0,.258,0],[0,.258,14],"#d3a46d",1.4);
   for(const x of [-.23,.019])line([x,.260,2],[x+.20,.260,12],"#a68055",1.4);
   box(.13,.29,.16,.13,7,gold);box(.24,.19,.15,.13,5,wood);
  },
  marketplace(){
   floor(-.43,-.33,.86,.73);
   for(const [u,v] of [[-.34,-.25],[.34,-.25],[-.34,.29],[.34,.29]])upright(u,v,.035,16);
   for(let k=0;k<7;k++){
    const x=-.42+k*.12,one=k%2?"#f5e0aa":"#ae584e",two=k%2?"#d9c18e":"#824749";
    poly([[x,-.30,18],[x+.12,-.30,18],[x+.12,.01,25],[x,.01,25]],two);
    poly([[x,.01,25],[x+.12,.01,25],[x+.12,.37,16],[x,.37,16]],one);
    front(x,.37,.12,13,3,one);
   }
   box(-.32,.10,.64,.10,6,timber);
   for(const [x,col] of [[-.25,"#d69a56"],[-.06,"#80945a"],[.12,"#b75c58"]])ellipse(x,.16,9,4.9,2.9,col);
  },
  rallyStation(){
   floor();box(-.33,-.29,.66,.58,3,stone);box(-.27,-.22,.54,.44,2,timber,3);
   marker(-.26,-.17,43,"#875174");marker(.15,-.16,36,"#daab60");marker(.25,.11,26,"#597d73");
   for(const x of [-.20,-.06,.08])box(x,.25,.09,.04,6,wood);
  },
  workshop(){
   floor();gabled(-.36,-.27,.45,.45,19,10,timber,"#8f7357","#665749");
   for(const v of [-.27,.15])upright(.30,v,.035,16);
   poly([[-.02,-.29,22],[.38,-.29,13],[.38,.24,13],[-.02,.24,22]],"#9f8c66",rim);
   box(.08,.15,.26,.13,6,timber);box(.11,.15,.16,.09,2,iron,6);
   line([.17,.17,9],[.25,.19,15],"#cfc2a0",2.2);
  },
  forge(){
   floor();box(-.33,-.27,.42,.41,20,darkStone);
   box(-.25,-.19,.14,.12,21,brick,20);
   box(-.28,-.23,.20,.20,3,darkStone,41);
   roof(-.34,-.27,.44,.44,20,8,"#66534b","#4b4140",darkStone[1]);
   front(-.22,.179,.19,1,11,"#30282b");front(-.183,.183,.12,3,6,"#dd793e");
   box(.11,.15,.23,.15,5,timber);box(.145,.185,.15,.09,5,iron,5);
   ellipse(-.17,-.08,50,7,2.5,"#808680");
  },
  stable(){
   floor(-.42,-.32,.84,.72);
   gabled(-.38,-.25,.70,.46,14,13,timber,"#b18c51","#887044");
   for(const x of [-.29,-.08,.13]){front(x,.216,.15,0,11,"#4d392f");line([x,.22,5],[x+.14,.22,5],"#b2865a");}
   for(const v of [.24,.37])box(.32,v,.046,.042,9,wood);
   box(.32,.24,.040,.16,2,wood,5);ellipse(-.32,.30,3,5.5,3,"#d8ad58");
  },
  hospital(){
   floor();box(-.37,-.27,.72,.52,18,white);hip(-.37,-.27,.72,.52,18,8,"#72998a","#517e74");
   box(-.16,.10,.34,.22,22,white);box(-.18,.09,.38,.24,2,teal,22);
   front(-.09,.324,.18,0,12,"#526d68");
   front(-.024,.326,.055,15,7,"#4a8276");front(-.062,.329,.13,17,3,"#4a8276");
   window(-.285,.255,9,.09,6,"#9ac9b5");window(.235,.255,9,.08,6,"#9ac9b5");
  },
  beaconTower(){
   floor(-.29,-.27,.58,.54);
   box(-.23,-.19,.46,.38,4,darkStone);
   box(-.16,-.13,.32,.25,34,stone,4);
   front(-.03,.125,.06,20,8,dark);box(-.21,-.17,.42,.34,3,timber,38);
   for(const [x,v] of [[-.18,-.14],[.15,-.14],[-.18,.12],[.15,.12]])box(x,v,.04,.04,11,wood,41);
   box(-.21,-.18,.42,.37,3,gold,51);
   ellipse(0,.035,49,4.6,2.7,"#efa957");
  },
  embassy(){
   floor();box(-.37,-.31,.74,.62,3,stone);box(-.28,-.24,.56,.46,25,white,3);
   box(-.31,-.26,.62,.51,3,cream,27);
   box(-.19,-.13,.38,.33,7,teal,30);
   for(const x of [-.25,-.06,.14]){upright(x,.24,.045,24,cream);window(x+.047,.225,12,.067,9);}
   front(-.072,.249,.16,3,14,"#4d5047");
   marker(-.30,.32,40,"#627f8e");marker(.25,.32,40,"#8d647e");
  },
  reliefStation(){
   floor();box(-.38,-.13,.76,.37,2,timber);
   for(const [u,v] of [[-.34,-.11],[.33,-.11],[-.34,.20],[.33,.20]])upright(u,v,.04,15,wood);
   roof(-.37,-.17,.74,.42,15,8,"#909660","#6b744f",timber[1]);
   box(-.27,.11,.27,.13,6,timber);box(.08,.17,.20,.17,8,gold);
   ellipse(-.22,.25,2,5,2.8,"#514835");ellipse(-.05,.25,2,5,2.8,"#514835");
  },
  walls(){floor();box(-.36,-.16,.72,.31,23,stone);crenels(-.36,-.16,.72,.31,23,6);},
  farm(){
   floor(-.42,-.30,.84,.69);
   for(let i=0;i<5;i++)tile(-.39+i*.153,-.25,.12,.53,1,i%2?"#8a764b":"#736041");
   for(let i=0;i<5;i++)for(let j=0;j<3;j++)ellipse(-.34+i*.153,-.13+j*.143,4,2.5,1.6,"#789254");
  },
  woodcutter(){
   floor();for(const x of [-.19,.09]){box(x,-.17,.10,.11,12,timber);ellipse(x+.05,-.12,18,10,7,"#677e4b");}
   for(let i=0;i<3;i++){box(-.19,.16+i*.045,.43,.04,3,timber);ellipse(.26,.18+i*.045,2,3,2.2,"#d2ad71");}
  },
  quarry(){
   floor();for(const [x,v,h] of [[-.26,-.20,9],[.07,-.10,17],[-.15,.14,6],[.17,.16,9]])box(x,v,.22,.14,h,stone);
  },
  ironMine(){
   floor();for(const [x,v] of [[-.34,-.22],[.08,-.14],[.18,.08]])box(x,v,.22,.19,14,darkStone);
   gabled(-.28,-.01,.39,.31,13,9,darkStone,"#848579","#615d55");front(-.21,.305,.25,0,11,"#3d3836");
   for(const x of [-.16,-.01])line([x,.27,1],[x,.43,1],"#b9a184",1.5);
  }
 };
 (Object.hasOwn(cases,id)?cases[id]:cases.house)();
}
