// Plant art is render-only. Crop IDs, growth timing, yields and saved plots are unchanged.
const registry={};
function group(family,ids,fruit,opts={}){ids.split(" ").forEach((id,i)=>{registry[id]={family,fruit:Array.isArray(fruit)?fruit[i%fruit.length]:fruit,...opts};});}
group("grain","oat wheat barley rye spelt triticale", [0xc8b57b,0xe3bb66,0xcdb36a,0xab985d,0xc8a86b,0xd3ac58]);
group("grain","millet sorghum teff amaranth quinoa",[0xe8c87b,0xa44b3c,0x9f7845,0xb7476a,0xe4c994],{cluster:true});
group("grain","rice black_rice red_rice wild_rice",[0xe7dcb0,0x403547,0xab5c48,0x725b42],{wet:true});
group("flower","buckwheat flax rapeseed safflower sesame cotton",[0xf3e4e1,0x7799ed,0xf0cd30,0xe48939,0xe9c4d3,0xfff5e8],{petals:5});
group("root","radish beet parsnip rutabaga salsify scorzonera turnip carrot black_radish daikon watermelon_radish golden_beet chioggia_beet celeriac burdock",[0xd83e62,0x84294f,0xe8d6ad,0xd5ad5a,0xc4a47b,0x524038,0xe5d9cb,0xf18c32,0x37343b,0xeee6ce,0x91b46a,0xf0be45,0xc76f80,0xb0a283,0x876447]);
group("tuber","potato early_potato fingerling_potato purple_potato sweet_potato purple_sweet_potato taro cassava yam ginger turmeric galangal jerusalem_artichoke",[0xb89b60,0xe0c58a,0xd0a66d,0x77508c,0xc3754a,0x8a4c91,0x91867a,0xa78960,0x74573e,0xd9b16b,0xe5a53d,0xe6cbb1,0xae8566]);
group("bulb","spring_onion leek chive shallot garlic onion red_onion white_onion green_garlic fennel",[0xe7f1d4,0xd7e7bf,0xb6d797,0xb36b61,0xe9ded0,0xdca95b,0x963c6c,0xf6ebd7,0xdde9c4,0xe3ead0]);
group("rosette","lettuce spinach arugula watercress mustard_greens collard_greens kale bok_choy tatsoi mizuna endive chicory sorrel mache claytonia winter_purslane",[0x8fc15e,0x3d8a4b,0x78a747,0x4a9664,0x77a83c,0x507f58,0x456b61,0x9fcb77,0x377e53,0x81a653,0xc4d58d,0x9dad64,0x80b65a,0x6d9f52,0x85bb81,0x84b67f]);
group("head","cabbage red_cabbage savoy_cabbage napa_cabbage kohlrabi globe_artichoke",[0x9fbd7e,0x794c8b,0x719c51,0xc1d3a0,0x9bb57d,0x73945a]);
group("floret","broccoli cauliflower romanesco purple_cauliflower broccolini broccoli_rabe",[0x387b47,0xeee5ce,0x9cc954,0x9e66b6,0x3c8251,0x709e46]);
group("sprouts","brussels_sprouts",0x79a352);
group("stalk","asparagus rhubarb celery lemongrass sugarcane",[0x648b46,0xbd5764,0xa7c987,0xb6c76a,0xa0bd74]);
group("pod","pea snow_pea snap_pea green_bean wax_bean runner_bean lima_bean soybean edamame cowpea mung_bean adzuki_bean yardlong_bean lentil chickpea kidney_bean black_bean pinto_bean navy_bean fava_bean cranberry_bean peanut okra",[0x8fba5b,0x79b957,0xa2c66c,0x448d45,0xe8cb72,0x5e9a53,0xa8c97d,0x92aa5e,0x80a95b,0xb9ad6a,0x7fa55d,0xb04a4e,0x4c9e57,0x8caa63,0xc3b97c,0xa84a4d,0x4e434c,0xbb8961,0xe5dccc,0x99c57e,0xc87575,0xcb9c69,0x5d983c]);
group("vine","cucumber pickling_cucumber lemon_cucumber zucchini yellow_squash pattypan_squash bitter_melon bottle_gourd luffa chayote",[0x397c3b,0x5c954c,0xe3cb59,0x286f3d,0xf1c943,0xe7d58a,0x6caa48,0xa2bb7c,0x79a151,0xa0be6c]);
group("gourd","pumpkin giant_pumpkin white_pumpkin mini_pumpkin watermelon yellow_watermelon cantaloupe honeydew galia_melon crenshaw_melon butternut_squash acorn_squash delicata_squash spaghetti_squash kabocha_squash hubbard_squash turban_squash red_kuri_squash",[0xde812e,0xe38d2f,0xe9e2cb,0xeb9e3e,0x397e43,0x99ae4e,0xc6a46a,0xdde4b3,0xcdb75f,0xe8c66e,0xdab680,0x456b40,0xe4dca0,0xe8ce75,0x456e47,0x6e97a1,0xde8850,0xc45e32]);
group("fruit","tomato cherry_tomato plum_tomato beefsteak_tomato yellow_tomato purple_tomato green_tomato ground_cherry tomatillo",[0xd94836,0xed4539,0xcf3d37,0xe85b47,0xf1c54a,0x82485e,0x91b65a,0xe9b24b,0x94bd60]);
group("pepper","bell_pepper jalapeno serrano habanero poblano anaheim_pepper cayenne_pepper shishito_pepper banana_pepper ghost_pepper",[0xd7453b,0x397e3b,0x4e9846,0xef8b31,0x35663a,0x80a34e,0xd83c2e,0x85a64b,0xe6d35a,0xc8323d]);
group("eggplant","eggplant white_eggplant thai_eggplant",[0x593676,0xe9e8ce,0x92b96b]);
group("corn","sweet_corn blue_corn popcorn",[0xf2cd58,0x6c6a9d,0xe9c083]);
group("berry","strawberry white_strawberry alpine_strawberry cranberry gooseberry blackcurrant redcurrant elderberry rosehip",[0xdb3e4e,0xf7e1dc,0xc73547,0xa73149,0xb7c76d,0x49384f,0xd8404a,0x54436c,0xc95d38]);
group("grape","grape concord_grape passionfruit",[0x8fbd65,0x6a448d,0x8e486f]);
group("herb","parsley cilantro dill chervil mint lemon_balm lovage basil thai_basil purple_basil oregano marjoram thyme rosemary sage perilla shiso tarragon summer_savory cardamom",[0x4c9d43,0x73a84c,0x8ab95c,0x97b86d,0x549b65,0x8db968,0x6b9449,0x67a34a,0x637d48,0x845275,0x6b9b53,0x9eaf75,0x80975c,0x537d65,0x8ba59b,0x8e537d,0x765074,0x75a66b,0x87a066,0x7b9c4a]);
group("flower","chamomile borage nasturtium violet pansy sweet_alyssum calendula lavender sunflower",[0xf9f1d5,0x739bd6,0xf18a36,0x9063bd,0x7955ad,0xfff6df,0xf5a337,0x9d79ce,0xf2ca42]);
group("orchard","chestnut hazelnut walnut pecan almond apple green_apple pear asian_pear quince persimmon pomegranate fig guava mango",[0x825337,0xa77d48,0x8c6c49,0xa2764d,0xd1b18a,0xd94743,0x96bb51,0xb9c75e,0xd8b875,0xe8c564,0xe78137,0xbd344b,0x805078,0x9cc176,0xe9b443]);
group("tropical","papaya banana plantain pineapple dragon_fruit",[0xeb9b3e,0xeace5f,0x88af4c,0xd6a345,0xe94e94]);
group("wetland","lotus_root water_spinach malabar_spinach",[0xf3b4cf,0x65a55e,0x4f8654]);
group("flower","rose tulip daisy bluebell pink-flower white-flower",[0xd84557,0xe7a34b,0xfff9eb,0x7292e0,0xe68bb7,0xf5eadc]);
group("fern","fern",0x70a458);group("shrub","shrub berry-shrub",[0x64964b,0xc74661]);group("blade","reed ornamental-grass",[0x967347,0xc2bf82]);group("succulent","succulent",0x81b8a1);group("mushroom","mushrooms",0xba7056);
group("flower","wild-daisy wild-violet wild-buttercup",[0xf6efdd,0x9b80d3,0xf2cc53]);
group("mushroom","wild-chanterelle wild-porcini wild-inkcap",[0xdfa653,0x997254,0x657784]);
group("shrub","wild-shrub wild-berry",[0x729b56,0x70519d]);
const aliases={winter_wheat:"wheat",winter_rye:"rye",winter_barley:"barley",winter_pea:"pea",winter_spinach:"spinach",winter_lettuce:"lettuce",winter_kale:"kale",winter_radish:"radish",snow_carrot:"carrot",winter_leek:"leek",winter_cabbage:"cabbage",winter_broccoli:"broccoli",winter_cauliflower:"cauliflower",winter_turnip:"turnip",winter_beet:"beet",winter_parsnip:"parsnip",winter_chicory:"chicory"};
for(const [id,base] of Object.entries(aliases))registry[id]={...registry[base],cold:true,fruit:id==="snow_carrot"?0xe9e2c8:registry[base].fruit};
export const PLANT_VISUALS=Object.freeze(registry);
function hash(s){let n=2166136261;for(const ch of String(s))n=Math.imul(n^ch.charCodeAt(0),16777619);return n>>>0;}
const mix=(a,b,q)=>[16,8,0].reduce((v,k)=>v|(Math.round(((a>>k)&255)*(1-q)+((b>>k)&255)*q)<<k),0);
const clamp=v=>Math.max(0,Math.min(1,v)),tau=Math.PI*2;
export function plantProfile(id){
 const h=hash(id),p=registry[id]??{family:"herb",fruit:0x84a85d},leaf=p.cold?0x64948c:mix(0x397b43,0x8fb75c,(h%101)/100);
 return {...p,id,leaf,light:mix(leaf,0xc7df91,.35),stem:mix(leaf,0x304d2b,.35),height:.84+(h%21)/50,spread:.85+((h>>>8)%21)/60,count:4+(h>>>16)%4,angle:(h%360)*Math.PI/180,variant:h%5};
}
// Shared geometric botanical silhouettes. Position randomness is stable per plot.
// The same primitive stream is consumed by both 3D and canvas renderers.
export function plantModel(add,id,growth,x,y,z,dead=false){
 const p=plantProfile(id),g=clamp(Number(growth)||0),h0=hash(id+":"+Math.floor(x)+":"+Math.floor(z)),phase=p.angle+(h0%101)/100*.7,H=p.height*(.91+(h0%17)/100),S=p.spread*(.94+(h0%11)/100),f=p.family;
 const a=(t,c,dx,dy,dz,w,h,d,ry=0,rz=0,rx=0)=>add(t,dead?mix(c,0x80664a,.78):c,x+dx*S,y+dy*H,z+dz*S,w*S,h*H,d*S,ry,dead?rz+.12:rz,rx);
 const stem=(dx,dz,h,w=.038)=>a("cylinder",p.stem,dx,h/2,dz,w,h,w);
 const leaf=(dx,dy,dz,w,h,d,angle=0,tilt=0)=>a("leaf",p.leaf,dx,dy,dz,w,h,d,angle,tilt);
 const ball=(c,dx,dy,dz,w,h=w,d=w)=>a("ball",c,dx,dy,dz,w,h,d);
 const radial=(n,fn)=>{for(let i=0;i<n;i++){const q=phase+i*tau/n;fn(i,q,Math.cos(q),Math.sin(q));}};
 const foliage=(n,r,h,w=.20)=>radial(n,(i,q,dx,dz)=>leaf(dx*r,h+(i%2)*.045,dz*r,w,.10,w*1.55,-q,Math.sin(q)*.20));
 const flower=(dx,dy,dz,c,r=.10,n=5)=>{for(let i=0;i<n;i++){const q=phase+i*tau/n;ball(c,dx+Math.cos(q)*r*.72,dy,dz+Math.sin(q)*r*.72,r*.88,r*.44,r*.88);}ball(id==="sunflower"?0x65462b:0xf2c96d,dx,dy+.025,dz,r*.85,r*.52,r*.85);};
 if(g<=0&&!dead){for(let i=0;i<3;i++)ball(0xc3a16b,(i-1)*.08,.025,(i%2)*.07,.045,.028,.055);return;}
 const size=.30+.70*g,ripe=g>=.83&&!dead,blossom=g>=.58&&!dead;
 if(g<.24&&!dead){stem(0,0,.13+.18*g,.022);foliage(2+(p.count%2),.065,.13+.18*g,.12);return;}
 if(f==="root"||f==="tuber"||f==="bulb"){const h=(f==="bulb"?.64:f==="tuber"?.37:.43)*size;radial(p.count,(i,q,dx,dz)=>{if(f==="bulb")a("leaf",i%2?p.light:p.leaf,dx*.075,h*.53,dz*.075,.055,h,.055,-q,dx*.25,dz*.25);else leaf(dx*.16*size,h*.64+(i%2)*.05,dz*.16*size,.13,h*.64,.09,-q,dx*.50);});
 if(ripe){if(f==="tuber"){radial(3,(i,q,dx,dz)=>ball(p.fruit,dx*.15,.045,dz*.15,.14,.095,.17));}else{const long=/carrot|parsnip|daikon|salsify|scorzonera|burdock/.test(id),r=long?.15:.25;ball(p.fruit,0,.06,0,r,long?.17:.15,r);if(f==="bulb")a("branch",p.light,0,.17,0,.09,.19,.09);}}return;}
 if(f==="rosette"||f==="head"||f==="succulent"){const h=(f==="head"?.38:.25)*size,n=p.count+3;radial(n,(i,q,dx,dz)=>{const r=.20*size;leaf(dx*r,h*.52+(i%3)*.035,dz*r,.22*size,.13*size,.33*size,-q,dx*.28);});radial(Math.max(4,n-2),(i,q,dx,dz)=>leaf(dx*.10,h*.84,dz*.10,.16*size,.17*size,.23*size,-q));if(f==="head"&&ripe){ball(p.fruit,0,h*.88,0,.40*size,.34*size,.40*size);foliage(4,.11,h*1.15,.16);}return;}
 if(f==="floret"||f==="sprouts"){const h=(f==="sprouts"?.85:.52)*size;stem(0,0,h,.075);foliage(6,.21,h*.40,.23);if(ripe){if(f==="sprouts"){for(let i=0;i<7;i++){const q=phase+i*2.4;ball(p.fruit,Math.cos(q)*.095,.18+i*.085,Math.sin(q)*.095,.14);}}else{const n=/broccolini|rabe/.test(id)?3:7;radial(n,(i,q,dx,dz)=>ball(p.fruit,dx*.12,h+(i%2)*.06,dz*.12,.20,.17,.19));ball(p.fruit,0,h+.09,0,.24,.20,.24);}}return;}
 if(f==="grain"||f==="stalk"||f==="corn"||f==="blade"){const h=(f==="corn"?1.2:f==="stalk"?.78:f==="blade"?.67:.85)*size,n=f==="corn"?2:p.count-1;radial(n,(i,q,dx,dz)=>{const xx=dx*.15,zz=dz*.15,hh=h*(.84+(i%3)*.09);stem(xx,zz,hh,.035);for(let j=0;j<(f==="corn"?4:2);j++){const k=q+j*2.4;leaf(xx+Math.cos(k)*.12,hh*(.33+j*.14),zz+Math.sin(k)*.12,.12,.07,.31,-k,.3);}if(blossom){if(f==="corn"){for(let j=0;j<2;j++){ball(ripe?p.fruit:p.light,xx+.075,hh*(.48+j*.18),zz,.11,.24,.10);}}else if(f==="grain"||f==="blade"){for(let j=0;j<4;j++)ball(ripe?p.fruit:p.light,xx+(j%2?.034:-.034),hh+j*.035,zz,.08,.10,.065);}else if(ripe)ball(p.fruit,xx,hh*.60,zz,.08,.30,.08);}});return;}
 if(f==="flower"||f==="herb"||f==="fern"||f==="wetland"){const tall=/sunflower|lavender|rosemary|reed/.test(id),h=(tall?.85:f==="fern"?.44:.48)*size,n=f==="fern"?7:f==="flower"?3+(p.variant%2):p.count;radial(n,(i,q,dx,dz)=>{const xx=dx*.17,zz=dz*.17,hh=h*(.78+(i%3)*.13);stem(xx,zz,hh,.028);for(let j=0;j<(f==="fern"?5:3);j++){const q2=q+(j%2?1:-1)*.8;leaf(xx+Math.cos(q2)*.10,hh*(.23+j*.14),zz+Math.sin(q2)*.10,.12,.055,.20,-q2);}if(blossom&&f==="flower"){const c=ripe?p.fruit:p.light;if(/lavender|bluebell|cotton/.test(id)){for(let j=0;j<4;j++)ball(c,xx+(j%2?.04:-.04),hh+j*.046,zz,.10,.08,.10);}else if(id==="tulip"){for(let j=0;j<4;j++){const q3=j*tau/4;ball(c,xx+Math.cos(q3)*.035,hh+.035,zz+Math.sin(q3)*.035,.085,.13,.085);}}else flower(xx,hh,zz,c,id==="sunflower"?.16:.09,id==="sunflower"?10:5+p.variant%3);}else if(ripe&&f==="herb")leaf(xx,hh,zz,.14,.10,.20,q);else if(ripe&&f==="wetland"&&id==="lotus_root")flower(xx,hh,zz,p.fruit,.12,7);});return;}
 if(f==="mushroom"){radial(3+(p.variant%2),(i,q,dx,dz)=>{const xx=dx*.19,zz=dz*.19,h=(.16+i*.055)*size;a("cylinder",0xe6d9bf,xx,h/2,zz,.075,h,.075);ball(p.fruit,xx,h,zz,.22,.12+(p.variant%3)*.025,.22);if(p.variant%2===0)ball(0xe8d8bc,xx-.035,h+.055,zz,.04,.02,.04);});return;}
 if(f==="orchard"||f==="tropical"){const h=(f==="orchard"?1.05:1.0)*size;if(id==="pineapple"){foliage(8,.18,.22,.17);if(ripe){ball(p.fruit,0,.30,0,.32,.41,.32);radial(6,(i,q,dx,dz)=>leaf(dx*.07,.57,dz*.07,.08,.26,.08,q,dx*.24));}return;}stem(0,0,h,.10);radial(6,(i,q,dx,dz)=>{const yy=h*.78+(i%3)*.13;leaf(dx*.24*size,yy,dz*.24*size,f==="tropical"?.20:.34,f==="tropical"?.10:.27,f==="tropical"?.61:.32,-q,.3);if(ripe&&i%2===0)ball(p.fruit,dx*.25,yy-.14,dz*.25,.16,.19,.15);else if(blossom&&i%2===0)flower(dx*.24,yy,dz*.24,0xf4e0b9,.06,5);});return;}
 if(f==="gourd"||f==="vine"){radial(p.count,(i,q,dx,dz)=>{leaf(dx*.27*size,.13+(i%2)*.07,dz*.27*size,.25,.075,.31,-q);a("cylinder",p.stem,dx*.12,.04,dz*.12,.028,.25,.028,0,dx*Math.PI/2,dz*Math.PI/2);});if(ripe){const long=/butternut|cucumber|zucchini|luffa|bottle|spaghetti|delicata|bitter/.test(id),r=/giant/.test(id)?.64:/mini/.test(id)?.23:f==="gourd"?.46:.27;ball(p.fruit,.09,r*.37,.04,r,long?r*.64:r*.72,long?r*1.55:r);if(/pumpkin|squash|watermelon/.test(id))radial(6,(i,q,dx,dz)=>ball(mix(p.fruit,0x8a6841,.13),.09+dx*r*.22,r*.37,.04+dz*r*.22,r*.58,r*.70,r*.58));stem(.09,.04,r*.72,.06);}else if(blossom)flower(0,.22,0,0xf2d25f,.12,5);return;}
 const h=(f==="shrub"||f==="berry"?.40:f==="grape"?.82:.72)*size;stem(0,0,h,.045);radial(p.count,(i,q,dx,dz)=>{const r=.18+(i%2)*.055,yy=h*(.40+(i%3)*.23);leaf(dx*r,yy,dz*r,.22,.13,.27,-q,.24);if(ripe){const color=p.fruit,xx=dx*r*1.18,zz=dz*r*1.18;if(f==="grape"){for(let j=0;j<4;j++)ball(color,xx+(j%2)*.05,yy-.08-j*.043,zz,.085);}else if(f==="pepper"||f==="pod"||f==="eggplant"){const long=f==="pod"||/serrano|cayenne|anaheim|yardlong|jalapeno|banana_pepper/.test(id);ball(color,xx,yy-.065,zz,long?.085:.16,long?.23:.20,long?.09:.15);}else if(f!=="shrub"||/berry/.test(id))ball(color,xx,yy-.06,zz,f==="berry"?.11:.16,f==="berry"?.13:.16,f==="berry"?.11:.16);}else if(blossom&&i%2===0)flower(dx*r,yy,dz*r,0xf8efd7,.065,5);});
}
export function drawPlant2D(c,id,growth,x,y,t,dead=false){
 const parts=[];plantModel((...a)=>parts.push(a),id,growth,0,0,0,dead);parts.sort((a,b)=>(a[3]*.6+a[4])-(b[3]*.6+b[4]));
 c.save();c.translate(x,y);const scale=t*.83;for(const [type,col,dx,dy,dz,w,h,d,ry,rz=0] of parts){c.fillStyle="#"+col.toString(16).padStart(6,"0");c.beginPath();c.ellipse(dx*scale,(dz*.65-dy*.58)*scale,Math.max(1,w*scale/2),Math.max(1,(h*.56+d*.50)*scale/2),-rz,0,tau);c.fill();}c.restore();
}
export function wildPlantId(kind,x,z,seed=0){const h=hash(kind+":"+Math.floor(x)+":"+Math.floor(z)+":"+seed);const ids=kind==="flowers"?["wild-daisy","wild-violet","wild-buttercup"]:kind==="mushrooms"?["wild-chanterelle","wild-porcini","wild-inkcap"]:["wild-shrub","wild-berry"];return ids[h%ids.length];}
