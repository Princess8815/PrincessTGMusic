import {BLAST_RECOVERY_MS} from "./bat-sonic.js";
// Deep Mine bestiary: the visual model key is runtime-only and does not change Firestore monster schemas.
// Each encounter has its own silhouette, material palette, appendages and animation profile.
const rows=[
["cave_bat","bat",0x40364c,0x785364,0xe88b86,.82,0],["cellar_rat","rat",0x6e6257,0xc79587,0xe9ad67,.85,0],["slime","slime",0x4aa76a,0x9ce7ac,0x183b29,.9,0],["cave_beetle","beetle",0x354c42,0x6e9c67,0xe2c47c,.95,0],
["bronze_knight","knight",0x90603c,0xc18d56,0xe9be75,1,0],["tunnel_spider","spider",0x493b39,0x9b6853,0xe46254,1,0],["iron_knight","knight",0x586879,0xa9b2ba,0x93c4ea,1,1],["crystal_wisp","wisp",0x507aab,0xa3d9e8,0xe1fbff,.95,0],["steel_knight","knight",0x4c5b70,0xd5dce7,0x73a9d9,1,2],["deep_mole","mole",0x5b4840,0xd1b399,0xe49b95,1.05,0],
["platinum_sentinel","construct",0x9fa9b7,0xe5edf0,0xa5e6ff,1.05,0],["frost_wraith","wraith",0x7397bb,0xc4edff,0xe4ffff,1.05,0],["titanium_construct","construct",0x52677f,0x91aabe,0x79c8f0,1.15,1],["mithril_stalker","stalker",0x315d64,0x67d2d0,0x8dfff4,1.1,0],["abyssal_caster","mage",0x352745,0x855db2,0xdb9dff,1.05,0],["adamantite_brute","golem",0x416c4e,0x85b386,0xc5ff9e,1.2,0],["runic_shade","wraith",0x3a294b,0x9776cd,0xd8a7ff,1.1,1],["void_knight","knight",0x282333,0x74648e,0xe8a1ff,1.15,3],["runite_guardian","construct",0x463b86,0x927ce3,0xc1bbff,1.2,2],["abyssal_revenant","revenant",0x241e36,0x8f486e,0xff80be,1.15,0],
["bat_matriarch","bat",0x392239,0x9e496c,0xffb086,1.65,1],["rat_king","rat",0x675447,0xd1a65e,0xffd77d,1.65,1],["copper_golem","golem",0x9a5435,0xe19556,0xffdb83,1.7,1],["webspinner_queen","spider",0x33283d,0xa95485,0xffa9d7,1.65,1],["iron_golem","golem",0x4c535e,0xadb9c4,0xf5d9ad,1.75,2],["crystal_hydra","hydra",0x3b6885,0x75bfe8,0xcaffff,1.65,0],["mirror_wraith","wraith",0x778594,0xe3ebff,0xffffff,1.65,2],["obsidian_knight","knight",0x29252f,0x6a506f,0xff8656,1.7,4],["nickel_burrower","mole",0x5f6a56,0xc4c4a2,0xe5ff92,1.7,1],["deep_gatekeeper","construct",0x575a58,0xb49b6d,0xe6c06f,1.75,3],
["platinum_sentinel_prime","construct",0xb6c2cd,0xeef3f5,0x8dffff,1.85,4],["frostbound_leviathan","leviathan",0x497d9b,0x9fd5e8,0xe3ffff,1.8,0],["titanium_golem","golem",0x536478,0x9eb8d0,0x9eeaff,1.9,3],["echo_weaver","spider",0x3e315e,0x816bc3,0xe5c3ff,1.75,2],["mithril_archmage","mage",0x2b6672,0x66d5db,0xe4ffff,1.75,1],["adamantite_colossus","golem",0x3c6549,0x87bc8e,0xd5ffb7,2,4],["hollow_choir","choir",0x42304f,0xb79cc8,0xf4dcff,1.8,0],["runite_warden","knight",0x473778,0x9c83e8,0xd9c1ff,1.85,5],["runite_dragon","dragon",0x433677,0x8c68d5,0xffb7ff,1.95,0],["abyssal_king","revenant",0x241b35,0x965bca,0xf2a8ff,2,1]
];
export const DEEP_MODELS=Object.freeze(Object.fromEntries(rows.map(([id,family,base,trim,glow,size,variant])=>[id,Object.freeze({id,family,base,trim,glow,size,variant})])));
export function deepModel(id){return DEEP_MODELS[id]??null;}
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
export function creaturePose(e,time,combatTime,moving=0,phase=time*8){
 const attack=e.attackAnim?Math.sin(Math.PI*clamp((time-e.attackAnim.start)/.42)):0;
 const cast=e.specialCast??e.cast;const wind=cast?clamp((combatTime-(cast.start??combatTime-500))/Math.max(1,cast.until-(cast.start??combatTime-500))):0;
 const death=e.hp<=0?clamp((time-(e.deathAnim?.start??time))/.85):0;
 const hit=e.hitUntil>time&&e.hit>0?Math.max(0,Math.min(1,(e.hitUntil-time)/.35)):0;
 return {attack,wind,death,hit,moving,phase,breath:Math.sin(time*3.2),flap:Math.sin(time*(moving>.2?15:11)),cast:!!cast};
}
// The renderer owns shared geometry and materials; rigs own only transform nodes.
export function buildDeepCreature(T,group,piece,id){
 const p=deepModel(id);if(!p)return null;const {family:f,base:c,trim:t,glow:l,variant:v}=p;
 const root=new T.Group();group.add(root);root.scale.setScalar(p.size);
 const rig={p,root,legs:[],arms:[],wings:[],tails:[],heads:[],orbs:[],plates:[],last:null,phase:0,motion:0};
 const pivot=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;};
 const mesh=(g,type,col,x,y,z,w,h,d,ry=0,rz=0,fin="skin")=>piece(g,type,col,x,y,z,w,h,d,ry,rz,fin);
 const ball=(g,col,x,y,z,w,h,d,fin)=>mesh(g,"ball",col,x,y,z,w,h,d,0,0,fin);
 const box=(g,col,x,y,z,w,h,d,fin)=>mesh(g,"box",col,x,y,z,w,h,d,0,0,fin);
 const spike=(g,col,x,y,z,w,h,d,rx=0,rz=0)=>{const m=mesh(g,"cone",col,x,y,z,w,h,d,0,rz);m.rotation.x=rx;return m;};
 const head=(parent,x,y,z,scale=1)=>{const h=pivot(parent,x,y,z);h.scale.setScalar(scale);rig.heads.push(h);return h;};
 const eyes=(h,w=.13,y=.04,z=.24)=>{for(const s of [-1,1]){ball(h,0x18141f,s*w,y,z,.11,.10,.065);ball(h,l,s*w,y,z+.033,.055,.055,.025,"gloss");}};
 const jaw=(h,y=-.12,z=.18,w=.35)=>{const j=pivot(h,0,y,z);ball(j,t,0,-.025,.035,w,.11,.26);rig.jaw=j;return j;};
 const leg=(x,y,z,length=.35,side=1,spread=0)=>{const h=pivot(root,x,y,z),k=pivot(h,side*spread,-length*.52,0);mesh(h,"branch",c,side*spread*.5,-length*.23,0,.14,length*.58,.14,0,side*spread);mesh(k,"branch",t,0,-length*.25,0,.12,length*.58,.12);ball(k,c,0,-length*.47,.055,.18,.10,.25);rig.legs.push({h,k,side,spread,offset:rig.legs.length%2*Math.PI});return h;};
 const arm=(x,y,z,len=.55,side=1,weapon="")=>{const h=pivot(root,x,y,z),k=pivot(h,0,-len*.47,0);ball(h,t,0,0,0,.34,.32,.35,"metal");mesh(h,"branch",c,0,-len*.23,0,.24,len*.52,.24);mesh(k,"branch",t,0,-len*.23,0,.22,len*.48,.22);ball(k,c,0,-len*.46,.04,.26,.26,.26);if(weapon){const grip=pivot(k,0,-len*.45,.10);if(weapon==="staff"){mesh(grip,"cylinder",t,0,.25,0,.065,1.1,.065);ball(grip,l,0,.82,0,.24,.26,.24,"gloss");}else if(weapon==="shield"){mesh(grip,"shield",t,0,.04,.12,.48,.63,.10,0,0,"metal");box(grip,l,0,.04,.19,.10,.36,.05);}else{box(grip,0x3e2d31,0,.08,0,.08,.22,.08);box(grip,t,0,.2,0,.29,.065,.09,"metal");const b=spike(grip,l,0,.54,0,.17,.62,.075);b.rotation.z=0;}}rig.arms.push({h,k,side});return h;};
 const tail=(x,y,z,n=4,scale=1)=>{let g=pivot(root,x,y,z);for(let i=0;i<n;i++){const q=pivot(g,0,0,i?-.20*scale:0),r=(1-i/(n+1))*.24*scale;ball(q,i%2?c:t,0,0,-.10*scale,r,r,.30*scale);rig.tails.push(q);g=q;}};
 const wing=(side,x,y,z,span=1,dragon=false)=>{const h=pivot(root,side*x,y,z),tip=pivot(h,side*span*.47,0,-.03);const membrane=mesh(h,"deep-wing",t,side*span*.24,0,0,side*span*.52,span*.60,span*.52,0,0,"cloth");const out=mesh(tip,"deep-wing",t,side*span*.25,0,-.08,side*span*.52,span*.52,span*.50,0,0,"cloth");for(const [parent,xx,len] of [[h,side*span*.22,span*.54],[tip,side*span*.22,span*.52]]){const m=mesh(parent,"cylinder",c,xx,.02,.04,.045,len,.045);m.rotation.z=Math.PI/2;for(let i=0;i<3;i++){const b=mesh(parent,"branch",c,xx+side*(i-1)*span*.11,-.06,-.09,.032,span*.38,.032);b.rotation.x=-.8;b.rotation.z=side*(i-1)*.48;}}if(dragon)spike(tip,l,side*span*.42,0,.03,.10,.20,.10,0,-side*Math.PI/2);rig.wings.push({h,tip,side});};
 const crown=h=>{mesh(h,"cylinder",t,0,.29,0,.50,.12,.50,0,0,"metal");for(let i=0;i<5;i++){const a=i*Math.PI*2/5;spike(h,l,Math.sin(a)*.19,.42,Math.cos(a)*.19,.12,.25,.12,0,Math.sin(a)*-.2);}};
 const crystals=(g,n=5,r=.35,y=.6)=>{for(let i=0;i<n;i++){const a=i*Math.PI*2/n;const q=pivot(g,Math.cos(a)*r,y,Math.sin(a)*r);const m=spike(q,l,0,.12,0,.14,.42,.15,0,Math.sin(a)*.35);rig.orbs.push({g:q,x:q.position.x,y,z:q.position.z,phase:a});}};
 if(f==="bat"){
  ball(root,c,0,.43,0,.33,.50,.34);const h=head(root,0,.65,.12);ball(h,c,0,0,0,.38,.34,.34);eyes(h,.095,.025,.15);ball(h,t,0,-.05,.17,.14,.11,.10);for(const s of [-1,1]){spike(h,c,s*.13,.24,-.04,.17,.35,.12,0,-s*.20);spike(h,t,s*.13,.20,.018,.09,.22,.07,0,-s*.20);spike(h,0xffe9cb,s*.065,-.14,.17,.035,.095,.035,Math.PI);wing(s,.12,.47,0,v?1.33:1.03);leg(s*.07,.23,0,.15,s);}if(v&&id!=="bat_matriarch")crown(h);jaw(h,-.095,.13,.16);if(id==="bat_matriarch"){rig.sonicGlow=ball(h,0x7bc2cc,0,-.11,.23,.12,.12,.12,"gloss");rig.sonicGlow.visible=false;}
 }else if(f==="rat"||f==="mole"||f==="stalker"){
  const mole=f==="mole",stalker=f==="stalker";ball(root,c,0,.32,0,stalker?.49:.63,.50,.84);const h=head(root,0,.40,.34);ball(h,c,0,0,0,.43,.40,.43);ball(h,t,0,-.07,.22,.30,.22,.34);ball(h,0x342a30,0,-.04,.39,.13,.11,.09);eyes(h,.15,.07,.22);jaw(h,-.12,.18,.26);
  for(const s of [-1,1]){if(!mole){ball(h,c,s*.18,.20,-.025,.22,.24,.12);ball(h,t,s*.18,.20,.035,.14,.16,.035);}for(const z of [-.26,.26]){const g=leg(s*.22,.24,z,.29,s);if(mole||stalker)for(let i=0;i<3;i++)spike(g,l,(i-1)*.07,-.25,.15,.04,.15,.04,Math.PI/2);}if(stalker)spike(root,t,s*.21,.63,-.16,.13,.38,.13,0,-s*.35);}
  if(!mole)tail(0,.24,-.4,stalker?5:6,.8);if(v&&!mole)crown(h);if(v&&mole){for(let i=0;i<3;i++)spike(root,t,0,.59,-.32+i*.24,.22,.34,.25);}
 }else if(f==="spider"||f==="beetle"){
  const beetle=f==="beetle",count=beetle?3:4;ball(root,c,0,.34,-.18,beetle?.62:.74,.54,.83,"gloss");ball(root,t,0,.31,.25,.44,.35,.42,"gloss");const h=head(root,0,.31,.44);ball(h,c,0,0,0,.34,.26,.26);eyes(h,.095,.035,.11);
  for(const s of [-1,1]){for(let i=0;i<count;i++){const h=pivot(root,s*.19,.31,(i-(count-1)/2)*.20),k=pivot(h,s*.32,.14,0);const m=mesh(h,"branch",c,s*.16,.07,0,.09,.35,.09);m.rotation.z=-s*1.1;const m2=mesh(k,"branch",t,s*.10,-.17,0,.075,.40,.075);m2.rotation.z=s*.5;rig.legs.push({h,k,side:s,spread:.5,offset:i*Math.PI+s*Math.PI/2,arthropod:true});}const a=pivot(h,s*.10,-.04,.10);spike(a,t,s*.08,-.03,.12,.11,.27,.11,Math.PI/2,s*.4);rig.arms.push({h:a,k:a,side:s,fang:true});if(beetle){const q=pivot(root,s*.17,.50,-.17);ball(q,t,0,0,0,.34,.19,.69,"metal");rig.plates.push({g:q,side:s});}}
  if(v){for(let i=0;i<3;i++)spike(root,l,0,.64,-.46+i*.23,.15,.26,.14);if(v===2)crystals(root,4,.40,.62);}
 }else if(f==="slime"){
  ball(root,c,0,.31,0,.85,.63,.77,"gloss");ball(root,t,0,.48,.10,.52,.24,.48,"gloss");const h=head(root,0,.32,.31);eyes(h,.15,.04,.03);ball(h,0x294439,0,-.08,.07,.20,.055,.06);
 }else if(["knight","construct","golem","mage","revenant"].includes(f)){
  const heavy=f==="golem"||f==="construct",mage=f==="mage",rev=f==="revenant",width=heavy?.78:.56;
  mesh(root,heavy?"rock":"ball",c,0,.68,0,width,.65,heavy?.54:.42,0,0,heavy?"metal":"cloth");box(root,t,0,.62,.22,width*.75,.15,.12,"metal");ball(root,l,0,.77,.29,.19,.22,.09,"gloss");
  const h=head(root,0,1.07,.02);mesh(h,heavy?"rock":"ball",c,0,0,0,.43,.40,.40,0,0,heavy?"metal":"skin");box(h,t,0,.02,.18,.34,.09,.06,"metal");eyes(h,.11,.025,.22);
  for(const s of [-1,1]){leg(s*.17,.40,0,.40,s);arm(s*(width*.5+.06),.88,0,heavy?.65:.53,s,mage?s===1?"staff":"":f==="knight"||rev?s===1?"sword":v>1?"shield":"":"");if(heavy||v>=3){const q=pivot(root,s*(width*.5+.06),.96,-.04);spike(q,t,0,.14,0,.23,.37,.23,0,-s*.35);rig.plates.push({g:q,side:s});}}
  if(mage||rev){mesh(root,"cone",c,0,.37,-.05,.72,.70,.53,0,0,"cloth");if(mage)spike(h,t,0,.31,0,.43,.43,.43);else{for(const s of [-1,1])spike(h,t,s*.16,.26,0,.15,.38,.15,0,-s*.34);if(v)crown(h);}}
  else if(f==="knight"){mesh(h,"shade",t,0,.07,0,.48,.34,.44,0,0,"metal");box(h,0x202531,0,.015,.235,.31,.065,.03);if(v>=2)spike(h,l,0,.30,0,.14,.28,.19);}
  else{for(let i=0;i<2+v;i++){const x=(i%2?1:-1)*(.14+(i%3)*.08);spike(root,t,x,.92,-.23,.14,.24+i*.02,.16,0,x);}}
  if(v>=3||rev||mage)crystals(root,rev?5:3,.41,1.13);
 }else if(f==="wisp"||f==="wraith"||f==="choir"){
  ball(root,c,0,.66,0,.48,.60,.47,"gloss");const h=head(root,0,.88,.13);ball(h,t,0,0,0,.43,.36,.37);eyes(h,.12,.02,.18);jaw(h,-.10,.14,.24);
  for(const s of [-1,1]){const a=pivot(root,s*.21,.66,0);mesh(a,"cone",t,s*.12,-.21,0,.20,.55,.22,0,s*.40);rig.arms.push({h:a,k:a,side:s,ghost:true});}
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5,q=pivot(root,Math.cos(a)*.20,.45,Math.sin(a)*.20);spike(q,c,0,-.20,0,.21,.57,.21,Math.PI);rig.tails.push(q);}
  crystals(root,f==="choir"?6:v===2?5:3,.45,.83);
  if(f==="choir")for(const s of [-1,1]){const a=head(root,s*.44,.93,0,.7);ball(a,t,0,0,0,.43,.36,.37);eyes(a,.12,.02,.18);jaw(a,-.1,.14,.24);}
 }else if(["hydra","leviathan","dragon"].includes(f)){
  ball(root,c,0,.44,-.10,.70,.61,1.0,"gloss");for(const s of [-1,1])for(const z of [-.31,.27])leg(s*.26,.29,z,.36,s);tail(0,.35,-.52,7,1.18);
  const count=f==="hydra"?3:1;for(let i=0;i<count;i++){const x=(i-(count-1)/2)*.33,neck=pivot(root,x,.55,.24);mesh(neck,"branch",t,0,.22,.10,.20,.55,.20);const h=head(neck,0,.43,.21,.95);ball(h,c,0,0,0,.39,.36,.48);ball(h,t,0,-.08,.22,.32,.21,.37);eyes(h,.14,.06,.21);jaw(h,-.13,.18,.28);for(const s of [-1,1])spike(h,l,s*.14,.20,-.08,.12,.32,.11,0,-s*.30);rig.tails.push(neck);}
  for(let i=0;i<5;i++)spike(root,t,0,.77-i*.026,-.51+i*.18,.18,.30,.16);
  if(f==="dragon")for(const s of [-1,1])wing(s,.27,.66,-.08,1.13,true);if(f==="leviathan")for(const s of [-1,1])mesh(root,"deep-wing",t,s*.45,.45,-.12,s*.48,.29,.56);if(f==="hydra")crystals(root,4,.42,.92);
 }
 rig.height=["bat","rat","mole","spider","beetle","slime","stalker"].includes(f)?1.02:["dragon","hydra","leviathan"].includes(f)?1.50:1.65;
 return rig;
}
export function animateDeepCreature(rig,e,x,z,time,combatTime){
 const dt=rig.last?clamp(time-rig.last.time,0,.12):0,speed=rig.last&&dt>0?Math.hypot(x-rig.last.x,z-rig.last.z)/dt:0;rig.last={x,z,time};rig.motion+=(clamp(speed/1.0)-rig.motion)*Math.min(1,dt*10);rig.phase+=dt*(3+rig.motion*10);
 const a=creaturePose(e,time,combatTime,rig.motion,rig.phase),f=rig.p.family,flight=["bat","wisp","wraith","choir"].includes(f),s=a.death,root=rig.root;
 root.position.set(0,(flight?.19+.09*a.breath:.025*a.breath+Math.abs(Math.sin(a.phase))*.045*a.moving)*(1-s)-.10*s,.12*a.attack*(1-s));
 root.rotation.set(-.12*a.attack+.14*a.wind+.20*a.hit,0,(f==="slime"?0:Math.sin(a.phase)*.04*a.moving)+s*Math.PI*.48);
 const k=rig.p.size*(1-.13*s);root.scale.set(k*(f==="slime"?1+.14*Math.sin(a.phase)*a.moving:1),k*(f==="slime"?1-.14*Math.sin(a.phase)*a.moving:1-.30*s),k);
 for(const leg of rig.legs){const cycle=Math.sin(a.phase+leg.offset)*a.moving;leg.h.rotation.x=cycle*.65*(1-s);leg.h.rotation.z=leg.arthropod?leg.side*(.22*cycle+.28*a.attack):leg.side*.10*a.wind;leg.k.rotation.x=Math.max(0,-cycle)*.9;leg.k.rotation.z=leg.arthropod?leg.side*.18*Math.cos(a.phase+leg.offset)*a.moving:0;}
 for(const arm of rig.arms){const swing=Math.sin(a.phase+(arm.side>0?0:Math.PI))*a.moving;if(arm.fang){arm.h.rotation.y=arm.side*(.15+.55*a.attack);continue;}arm.h.rotation.x=.45*swing-1.35*a.attack-1.55*a.wind;arm.h.rotation.z=arm.side*(.09+.25*a.wind+.35*s);if(arm.k!==arm.h)arm.k.rotation.x=-.20-.65*a.attack-.5*a.wind;}
 for(const w of rig.wings){w.h.rotation.z=w.side*(.15+.72*a.flap*(1-s)+.55*a.wind+1.2*s);w.h.rotation.y=w.side*.15*a.flap;w.tip.rotation.z=w.side*(.35*a.flap+.45*s);}
 for(const [i,g] of rig.heads.entries()){g.rotation.y=Math.sin(time*2+i)*.10*(1-s);g.rotation.x=-.25*a.attack-.15*a.wind+.16*a.hit;}
 if(rig.jaw)rig.jaw.rotation.x=.55*a.attack+.25*a.wind;
 if(rig.sonicGlow){
  const c=e.sonicCast,q=c?clamp((combatTime-c.start)/Math.max(1,c.until-c.start),0,1):0;
  rig.sonicGlow.visible=!!c;
  if(c){const scale=.085+q*.105+.008*Math.sin(time*14);rig.sonicGlow.scale.setScalar(scale);rig.jaw.rotation.x=.30+q*.50;for(const h of rig.heads){h.rotation.y=0;h.rotation.x=0;}}
  else if(e.sonicRecoverUntil>combatTime){
   const recoil=clamp((e.sonicRecoverUntil-combatTime)/BLAST_RECOVERY_MS,0,1);
   root.rotation.x-=.22*recoil;rig.jaw.rotation.x=.31*recoil;
   for(const wing of rig.wings)wing.h.rotation.z+=wing.side*.26*recoil;
  }
 }
 for(const [i,g] of rig.tails.entries()){g.rotation.y=Math.sin(a.phase-i*.8)*(.18+.20*a.moving)*(1-s);g.rotation.x=.07*Math.sin(time*4-i)+.15*a.attack;}
 for(const o of rig.orbs){o.g.position.set(o.x+Math.sin(time*2+o.phase)*.055,o.y+Math.sin(time*3+o.phase)*.08+.25*a.wind,o.z+Math.cos(time*2+o.phase)*.055);o.g.rotation.y=time*1.5+o.phase;}
 for(const o of rig.plates)o.g.rotation.z=o.side*(.15*a.wind+.08*Math.sin(a.phase)*a.moving);
}

// Classic/mobile fallback mirrors the 3D bestiary silhouettes rather than reverting to slime icons.
const css=n=>"#"+n.toString(16).padStart(6,"0");
export function drawDeepCreature2D(c,e,x,y,time,combatTime){
 const p=deepModel(e.modelId);if(!p)return false;const {family:f,base,trim,glow,variant:v}=p,C=css(base),T=css(trim),L=css(glow),a=creaturePose(e,time,combatTime,e.alert?.9:.45);
 const oval=(x,y,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
 const poly=(points,col)=>{c.fillStyle=col;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
 const line=(x,y,X,Y,col,w=3)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap="round";c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();};
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const eyes=(x,y)=>{for(const s of [-1,1]){oval(x+s*5,y,3,3,"#171620");oval(x+s*5,y,1.6,1.8,L);}};
 const crown=(x,y)=>poly([[x-10,y],[x-12,y-10],[x-5,y-5],[x,y-13],[x+5,y-5],[x+12,y-10],[x+10,y]],L);
 c.save();c.translate(x,y);const scale=e.boss?p.size/1.8:p.size;c.scale(scale,scale);c.translate(0,-a.attack*3);if(a.hit)c.shadowColor=L,c.shadowBlur=6*a.hit;if(a.cast)c.shadowColor=L,c.shadowBlur=10*a.wind;
 const gait=Math.sin(time*12)*a.moving*3,bob=Math.sin(time*5)*2;
 if(f==="bat"){
  c.translate(0,-9+bob);for(const s of [-1,1]){const tip=25+8*a.flap;poly([[s*4,0],[s*15,-11],[s*tip,-9+a.flap*6],[s*(tip-3),12],[s*19,3],[s*13,12],[s*8,4]],T);line(s*5,-1,s*tip,-9+a.flap*6,C,2);line(s*13,-7,s*19,3,C,1.7);}oval(0,1,8,13,C);oval(0,-10,9,8,C);for(const s of [-1,1]){poly([[s*3,-15],[s*8,-28],[s*11,-14]],C);poly([[s*4,-16],[s*8,-23],[s*9,-15]],T);poly([[s*3,-4],[s*5,1],[s*6,-4]],"#fff2d9");}eyes(0,-11);if(v&&e.modelId!=="bat_matriarch")crown(0,-20);
 }else if(["rat","mole","stalker"].includes(f)){
  for(const s of [-1,1])for(const i of [-1,1]){line(s*9,i*9,s*(16+gait*i),i*11,T,5);if(f==="mole"||f==="stalker")for(let j=0;j<3;j++)line(s*15+i,j*3+i*10,s*20,j*3+i*10,L,1.4);}
  if(f!=="mole"){c.strokeStyle=T;c.lineWidth=3;c.beginPath();c.moveTo(0,12);c.quadraticCurveTo(15+gait,24,2+gait,31);c.stroke();}oval(0,0,13,19,C);oval(0,-13,10,11,T);oval(0,-23,5,4,C);eyes(0,-15);if(f!=="mole")for(const s of [-1,1])oval(s*9,-20,5,6,T);if(v)crown(0,-25);
 }else if(f==="spider"||f==="beetle"){
  for(const s of [-1,1])for(let i=0;i<(f==="beetle"?3:4);i++){const yy=-12+i*8;line(s*8,yy,s*(20+gait*(i%2?1:-1)),yy-7,C,3);line(s*(20+gait*(i%2?1:-1)),yy-7,s*27,yy+6,T,2);}oval(0,5,13,18,C);oval(0,-11,9,11,T);eyes(0,-15);if(f==="beetle")line(0,-6,0,22,C,2);else for(const s of [-1,1])line(s*4,-17,s*9,-24-a.attack*7,L,2);if(v)for(let j=0;j<3;j++)poly([[-4,3+j*5],[0,-3+j*5],[4,3+j*5]],L);
 }else if(f==="slime"){oval(0,-3+bob,18+gait,13-gait*.6,C);oval(-6,-8+bob,7,4,T);eyes(0,-4+bob);}
 else if(["wisp","wraith","choir"].includes(f)){
  c.translate(0,-8+bob);poly([[-16,4],[-13,-14],[0,-23],[13,-14],[16,4],[10,19],[2,12],[-5,22],[-12,12]],C);oval(0,-13,11,9,T);eyes(0,-14);for(let i=0;i<3+v;i++){const q=time*1.8+i*Math.PI*2/(3+v);oval(Math.cos(q)*24,Math.sin(q)*9-6,3,5,L);}if(f==="choir")for(const s of [-1,1]){oval(s*15,-20,7,8,T);eyes(s*15,-20);}
 }else if(["dragon","hydra","leviathan"].includes(f)){
  if(f!=="hydra")for(const s of [-1,1])poly([[0,1],[s*12,-9],[s*(32+4*a.flap),-13],[s*24,12],[s*15,3],[s*9,15]],T);
  line(0,12,gait*2,32,T,7);oval(0,1,14,21,C);for(const s of [-1,1])for(const yy of [-7,10])line(s*8,yy,s*17,yy+gait,T,5);
  for(let i=0;i<(f==="hydra"?3:1);i++){const xx=f==="hydra"?(i-1)*13:0;line(xx*.5,-6,xx,-19,T,8);oval(xx,-23,8,10,C);eyes(xx,-24);poly([[xx-8,-28],[xx-6,-37],[xx-3,-29]],L);poly([[xx+8,-28],[xx+6,-37],[xx+3,-29]],L);}for(let i=0;i<4;i++)poly([[-4,2+i*5],[0,-4+i*5],[4,2+i*5]],L);
 }else{
  const heavy=f==="construct"||f==="golem",w=heavy?15:11;for(const s of [-1,1]){rect(s*8-4,5+gait*s,8,15,C);line(s*w,-8,s*(w+9),3-15*a.attack-11*a.wind,T,heavy?10:6);}
  poly([[-w,-19],[w,-19],[w+3,4],[0,12],[-w-3,4]],C);rect(-w,-8,w*2,5,T);oval(0,-13,4,5,L);oval(0,-25,10,11,T);eyes(0,-24);
  if(f==="knight"||f==="revenant"){line(17,5-12*a.attack,25,-21-12*a.attack,L,4);line(11,-2,24,2,T,4);}
  if(f==="mage"){line(18,12,18,-34,T,3);oval(18,-36,5,6,L);poly([[-12,-30],[2,-48],[15,-30]],C);}
  if(f==="revenant"||v>=3)crown(0,-34);if(heavy)for(const s of [-1,1])poly([[s*w,-12],[s*(w+6),-27],[s*(w+9),-10]],T);
 }
 c.restore();return true;
}
