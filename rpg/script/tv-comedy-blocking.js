// Blocking for Gills & Grievances. Coordinates are in the 700x420 stage.
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
// [lead, verb, location]. Every action cue is staged with a performer, not a cutaway.
const casting={
 yard:[0,"greet","yard"],map:[0,"unfold","yard"],water:[2,"wade","yard"],
 permit:[2,"write","yard"],cart:[1,"push","lane"],sign:[0,"lift","lane"],bridge:[1,"cross","bridge"],
 bakery:[1,"serve","bakery"],pots:[1,"trim","lane"],bun:[0,"serve","bakery"],
 door:[0,"knock","door"],keyboard:[0,"type","shop"],printer:[1,"print","shop"],
 lost:[2,"search","shop"],terminal:[1,"type","shop"],bell:[2,"ring","shop"],
 phone:[1,"call","shop"],run:[0,"run","door"],tickets:[2,"write","shop"],
 footprint:[0,"inspect","shop"],bucket:[0,"carry","lobby"],frog:[0,"welcome","lobby"],
 blanket:[1,"spread","room"],train:[0,"board","station"],crowd:[1,"welcome","lobby"],
 desk:[1,"write","lobby"],rain:[2,"catch","porch"],gutter:[1,"catch","porch"],clock:[2,"point","station"],
 kettle:[2,"pour","kitchen"],buffet:[1,"serve","kitchen"],toast:[2,"serve","kitchen"],guestbook:[0,"write","lobby"]
};
const cues={
 "[running footsteps]":"run","[footsteps]":"cross","[splash]":"wade","[mud squelch]":"wade","[knocking]":"knock",
 "[door knock]":"knock","[window knock]":"knock","[printer chatter]":"print","[tray rattle]":"serve",
 "[telephone ring]":"call","[cart rattle]":"push","[hedge snip]":"trim","[water pour]":"pour",
 "[paper flip]":"unfold","[sign tap]":"point","[train whistle]":"board"
};
const people=["Marina","Aqualily","Old Fin"];
const stops={
 greet:[250,340,168],unfold:[259,350,201],wade:[275,375,260],write:[268,352,239],
 push:[223,348,315],lift:[246,330,254],cross:[543,450,290],serve:[266,352,233],
 trim:[246,335,246],knock:[476,556,230],type:[264,355,234],print:[257,344,227],
 search:[261,347,260],ring:[266,350,234],call:[268,347,215],run:[536,485,255],
 inspect:[269,342,230],carry:[389,480,270],welcome:[255,361,218],spread:[263,350,210],
 board:[516,462,222],catch:[277,371,276],point:[263,357,212],pour:[265,347,234]
};
const wideMoves=new Set(["cross","run","board","push","carry","wade"]);
export function sitcomBlocking(set,beat,time,cue,reduced=false){
 const [defaultLead,defaultVerb,defaultPlace]=casting[beat.action]??casting.yard;
 let lead=defaultLead,verb=defaultVerb,place=defaultPlace;
 // Staged beats match what the cast says and does, instead of sweeping an icon across them.
 if(set==="permit"&&beat.action==="sign"&&time<234&&time>=198){verb=time<207?"inspect":"lift";lead=0;}
 if(set==="permit"&&beat.action==="cart"&&time>=459&&time<480){verb="load";lead=0;}
 if(set==="hotel"&&beat.action==="buffet"&&time>=1398&&time<1416){verb="serve";lead=1;}
 const effect=cue&&!cue.name&&cues[cue.text?.toLowerCase()];
 const seconds=Math.max(0,time-beat.start),span=wideMoves.has(verb)?(verb==="run"?3.2:9):3.5;
 const progress=reduced?1:ease(seconds/span);
 const clock=reduced?0:time;
 const [destination,px,py]=stops[verb]??[257,346,259];
 const isFar=destination>410;
 const start=wideMoves.has(verb)?isFar?151:101:isFar?405:180;
 const y=verb==="board"?mix(228,190,progress):verb==="wade"?265:verb==="cross"?283-Math.sin(progress*Math.PI)*27:verb==="push"?316:verb==="carry"?295:verb==="knock"||verb==="run"?304:284;
 const heroX=mix(start,destination,progress);
 const controlIn=reduced?1:ease((seconds-1.15)/1.7);
 const actorPhase=reduced?0:(seconds*Math.PI*2);
 const cueElapsed=reduced?0:Math.max(0,time-(cue?.start??time));
 const strike=reduced?0:Math.exp(-cueElapsed*1.9)*Math.abs(Math.sin(cueElapsed*(effect==="knock"?21:11)));
 const moving=progress>0&&progress<.999||effect==="run";
 const action=effect||verb;
 const prop={x:px,y:py,angle:0};
 switch(verb){
 case "push":prop.x=heroX+106;prop.y=310;prop.angle=Math.sin(actorPhase*.6)*(moving?4:0);break;
 case "carry":prop.x=heroX+86;prop.y=270-Math.sin(actorPhase)*4;break;
 case "load":prop.x=346;prop.y=302;break;
 case "lift":prop.x=heroX+93;prop.y=mix(311,216,controlIn);prop.angle=mix(-67,-7,controlIn);break;
 case "unfold":prop.y=mix(269,208,controlIn);prop.angle=mix(17,-4,controlIn);break;
 case "print":prop.y=248;break;
 case "call":prop.y=274;break;
 case "board":prop.x=time<320?mix(-270,340,progress):mix(340,955,ease((seconds-11)/16));prop.y=224;break;
 case "spread":prop.x=mix(294,370,controlIn);prop.y=278;prop.angle=mix(-26,2,controlIn);break;
 case "pour":prop.y=240;prop.angle=-39*controlIn;break;
 case "knock":prop.x=557;prop.y=230;break;
 }
 const poses=people.map((name,i)=>{
  const hero=i===lead,talking=name===cue?.name;
  const chair=hero?heroX:i===(lead+1)%3?(isFar?191:468):(isFar?342:573);
  const step=hero&&moving&&!reduced?Math.sin(actorPhase*2.1):0;
  const attention=!reduced&&talking?Math.sin(cueElapsed*5)*.55+.45:0;
  const x=chair+(hero?0:Math.sin(clock*.39+i)*4), feet=(hero?y:270+i*13)-Math.abs(step)*8;
  const gesture=talking?mix(9,29,attention):0;
  let right=[x+54+gesture,feet-38-gesture*.46],left=[x-53-gesture*.35,feet-35-gesture*.35];
  if(hero){
   let hand=[prop.x-40,prop.y-10],other=[prop.x-59,prop.y+9];
   if(verb==="type"){hand=[342,252+Math.sin(actorPhase*2.2)*5];other=[320,253-Math.sin(actorPhase*2.2)*5];}
   else if(verb==="knock"){hand=[541-strike*19,221];other=[x+21,feet-58];}
   else if(verb==="print"){hand=[341,232-(effect?58*clamp(cueElapsed):17*controlIn)];other=[318,247];}
   else if(verb==="wade"||verb==="cross"||verb==="run"||verb==="board"){hand=[x+49,feet-63+step*25];other=[x-49,feet-65-step*25];}
   else if(verb==="call"){hand=[x+45,feet-98];other=[x+54,feet-53];}
   else if(verb==="lift"){hand=[prop.x-42,prop.y+22];other=[prop.x-66,prop.y+43];}
   else if(verb==="write"||verb==="trim"){hand=[prop.x-33+Math.sin(actorPhase*.9)*9,prop.y-2+strike*19];other=[prop.x-62,prop.y+15];}
   else if(verb==="welcome"||verb==="greet"){hand=[x+67,feet-109+Math.sin(actorPhase)*16];other=[x-53,feet-41];}
   else if(verb==="point"){hand=[prop.x-23,prop.y-15];other=[x-42,feet-42];}
   else if(verb==="pour"){hand=[prop.x-20,prop.y-22];other=[prop.x-68,prop.y+18];}
   if(effect==="knock")hand=[x+64+24*strike,feet-78];
   if(effect==="serve")hand=[prop.x-31,prop.y-27];
   const reach=wideMoves.has(verb)?(.65+.35*controlIn):controlIn;
   const blend=(a,b)=>a.map((v,j)=>mix(v,b[j],reach));
   right=blend(right,hand);left=blend(left,other);
  }
  return {name,x,y:feet,step,lean:hero?(verb==="push"?7:verb==="inspect"?12:verb==="lift"?-6:step*3):talking?2:0,right,left,
   blink:!reduced&&(clock+i*1.73)%4.9<.12,show:true};
 });
 return {lead,verb,action,place,progress,prop,poses,clock,seconds,strike,controlIn};
}
