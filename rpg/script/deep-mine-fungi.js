// Fictional dungeon fungi, with shared generation, effects and artwork.
export const FUNGI=[
 {id:"embercap",name:"Embercap",kind:"health",amount:4,cap:0xd96b42,stem:0xf2c599,shape:"cap",min:1},
 {id:"moonveil",name:"Moonveil",kind:"health",amount:7,cap:0xbfc9f6,stem:0xe5e6ff,shape:"bell",min:16},
 {id:"heartmorel",name:"Heartmorel",kind:"health",amount:10,cap:0xe97199,stem:0xf4c5bc,shape:"morel",min:41},
 {id:"sparkspore",name:"Sparkspore",kind:"stamina",amount:5,cap:0xf1c953,stem:0xe4d29a,shape:"cluster",min:1},
 {id:"azure_bolete",name:"Azure Bolete",kind:"stamina",amount:9,cap:0x4aade0,stem:0xc2e8f1,shape:"cap",min:16},
 {id:"storm_shelf",name:"Storm Shelf Fungus",kind:"stamina",amount:14,cap:0x9575eb,stem:0xbfb0e0,shape:"shelf",min:46},
 {id:"venomcup",name:"Venomcup",kind:"poison",amount:1,cap:0xa5cc45,stem:0x687c48,shape:"bell",min:1},
 {id:"inkrot",name:"Inkrot",kind:"poison",amount:2,cap:0x655276,stem:0xab96b9,shape:"morel",min:26},
 {id:"void_corals",name:"Void Coral Fungus",kind:"poison",amount:3,cap:0xb24ed7,stem:0x684483,shape:"coral",min:61}
];
export const fungusById=id=>FUNGI.find(v=>v.id===id);
export function floorFungi(floor,random){
 const available=FUNGI.filter(f=>f.min<=floor),pick=a=>a[Math.min(a.length-1,Math.floor(random()*a.length))];
 const result=["health","stamina","poison"].map(kind=>pick(available.filter(f=>f.kind===kind)).id);
 const count=5+Math.floor(random()*4);while(result.length<count)result.push(pick(available).id);
 for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;
}
export function eatFungus(g,o){
 const f=fungusById(o.fungus),s=g.scene,p=g.player,stats=p.stats;if(!f||o.collected||!s.deepMineFloor||g.dying)return false;
 const amount=f.amount+(f.kind==="poison"?0:Math.floor(s.deepMineFloor/25));
 if(f.kind==="health"&&stats.health>=stats.maxHealth){g.notify(f.name+": health already full.");return true;}
 if(f.kind==="stamina"&&stats.stamina>=stats.maxStamina){g.notify(f.name+": stamina already full.");return true;}
 if(f.kind==="poison"){const time=g.combat.time;p.specialStatus??={};const old=p.specialStatus.fungusPoison;p.specialStatus.fungusPoison={until:time+4100,next:Math.min(old?.next??Infinity,time+1000),damage:Math.max(old?.damage??0,f.amount)};g.notify(f.name+" poisoned you! "+f.amount+" HP per second for 4 seconds.");g.audio.playEffect("hurt");}
 else{const k=f.kind,max=k==="health"?"maxHealth":"maxStamina",n=Math.min(amount,stats[max]-stats[k]);stats[k]+=n;g.notify("Ate "+f.name+": +"+n+(k==="health"?" HP.":" SP."));g.audio.playEffect("pickup");}
 o.collected=true;s.assetRevision++;g.vitals.render(stats);return true;
}
export function drawFungus(add,id,x,y,z){
 const f=fungusById(id);if(!f)return;const a=(type,c,dx,dy,dz,w,h,d,ry=0,rz=0)=>add(type,c,x+dx,y+dy,z+dz,w,h,d,ry,rz);
 if(f.shape==="shelf"){for(let i=0;i<4;i++){a("ball",f.stem,(i%2-.5)*.18,.10+i*.10,0,.25,.10,.18);a("ball",f.cap,(i%2-.5)*.22,.15+i*.10,.06,.44-i*.045,.09,.34);}return;}
 if(f.shape==="coral"){for(let i=0;i<7;i++){const q=i*2.4,h=.18+(i%3)*.12,dx=Math.cos(q)*.12,dz=Math.sin(q)*.12;a("branch",f.stem,dx,h/2,dz,.065,h,.065,0,Math.cos(q)*.30);a("ball",f.cap,dx,h,dz,.14,.18,.14);}return;}
 const n=f.shape==="cluster"?5:f.shape==="morel"?2:3;
 for(let i=0;i<n;i++){const q=i*2.4,dx=Math.cos(q)*.16,dz=Math.sin(q)*.16,h=.15+(i%3)*.085;a("cylinder",f.stem,dx,h/2,dz,.065,h,.065);
  if(f.shape==="bell"){a("cone",f.cap,dx,h+.075,dz,.24,.20,.24);a("ball",f.stem,dx,h,dz,.20,.035,.20);}
  else if(f.shape==="morel"){a("ball",f.cap,dx,h+.09,dz,.19,.27,.19);for(let j=0;j<5;j++){const t=j*2.4;a("ball",f.stem,dx+Math.cos(t)*.075,h+.035+(j%3)*.055,dz+Math.sin(t)*.075,.045,.045,.045);}}
  else{a("ball",f.cap,dx,h+.045,dz,.29,.12,.28);a("ball",f.stem,dx,h-.006,dz,.24,.027,.23);if(f.id==="embercap"||f.id==="sparkspore")a("ball",0xffecc0,dx-.055,h+.10,dz,.045,.015,.045);}
 }
}
