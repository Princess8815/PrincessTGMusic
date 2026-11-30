const $=id=>document.getElementById(id);
const units=[['Leviathan',5],['Guardian',4],['Reef Scout',3],['Wave Rider',3],['Tadpole Patrol',2]];
const blank=()=>units.map(([name,size])=>({name,size,cells:[],vertical:false}));
let friendly=blank(),enemy=blank(),ours=new Set(),theirs=new Set(),selected=0,phase='idle',timer,serial=0;
const coord=i=>'ABCDEFGHIJ'[Math.floor(i/10)]+(i%10+1);
const cells=(i,size,v)=>Array.from({length:size},(_,j)=>v?i+j*10:i+j);
function fits(fleet,k,i,v){const u=fleet[k];return i>=0&&i<100&&(v?Math.floor(i/10)+u.size<=10:i%10+u.size<=10)&&cells(i,u.size,v).every(c=>!fleet.some((x,j)=>j!==k&&x.cells.includes(c)));}
function randomFleet(){const f=blank();for(let k=0;k<f.length;k++){const options=[];for(let i=0;i<100;i++)for(const v of [false,true])if(fits(f,k,i,v))options.push([i,v]);const [i,v]=options[Math.floor(Math.random()*options.length)];f[k].vertical=v;f[k].cells=cells(i,f[k].size,v);}return f;}
const presets=[
  {
    "name": "Reef Guard",
    "positions": [
      [
        44,
        true
      ],
      [
        5,
        true
      ],
      [
        67,
        true
      ],
      [
        95,
        false
      ],
      [
        20,
        false
      ]
    ]
  },
  {
    "name": "Deepwater Patrol",
    "positions": [
      [
        22,
        true
      ],
      [
        56,
        true
      ],
      [
        20,
        true
      ],
      [
        73,
        true
      ],
      [
        58,
        true
      ]
    ]
  },
  {
    "name": "Northern Watch",
    "positions": [
      [
        64,
        false
      ],
      [
        50,
        false
      ],
      [
        23,
        true
      ],
      [
        7,
        false
      ],
      [
        32,
        true
      ]
    ]
  },
  {
    "name": "Southern Watch",
    "positions": [
      [
        81,
        false
      ],
      [
        58,
        true
      ],
      [
        37,
        true
      ],
      [
        39,
        true
      ],
      [
        31,
        false
      ]
    ]
  },
  {
    "name": "Eastern Shield",
    "positions": [
      [
        64,
        false
      ],
      [
        32,
        false
      ],
      [
        86,
        false
      ],
      [
        54,
        false
      ],
      [
        71,
        false
      ]
    ]
  },
  {
    "name": "Western Shield",
    "positions": [
      [
        44,
        false
      ],
      [
        31,
        false
      ],
      [
        71,
        true
      ],
      [
        53,
        true
      ],
      [
        70,
        true
      ]
    ]
  },
  {
    "name": "Crosscurrent",
    "positions": [
      [
        50,
        true
      ],
      [
        42,
        false
      ],
      [
        23,
        false
      ],
      [
        16,
        false
      ],
      [
        81,
        true
      ]
    ]
  },
  {
    "name": "Coral Bastion",
    "positions": [
      [
        56,
        true
      ],
      [
        43,
        true
      ],
      [
        26,
        false
      ],
      [
        59,
        true
      ],
      [
        30,
        false
      ]
    ]
  },
  {
    "name": "Tidal Wall",
    "positions": [
      [
        39,
        true
      ],
      [
        2,
        true
      ],
      [
        73,
        true
      ],
      [
        55,
        false
      ],
      [
        8,
        false
      ]
    ]
  },
  {
    "name": "Ocean Spear",
    "positions": [
      [
        14,
        false
      ],
      [
        53,
        false
      ],
      [
        42,
        true
      ],
      [
        75,
        true
      ],
      [
        72,
        false
      ]
    ]
  },
  {
    "name": "Silent Current",
    "positions": [
      [
        30,
        true
      ],
      [
        5,
        false
      ],
      [
        56,
        false
      ],
      [
        63,
        true
      ],
      [
        48,
        false
      ]
    ]
  },
  {
    "name": "Twin Reefs",
    "positions": [
      [
        34,
        true
      ],
      [
        58,
        true
      ],
      [
        81,
        false
      ],
      [
        84,
        false
      ],
      [
        61,
        false
      ]
    ]
  },
  {
    "name": "Outer Ring",
    "positions": [
      [
        48,
        true
      ],
      [
        7,
        true
      ],
      [
        72,
        true
      ],
      [
        10,
        true
      ],
      [
        62,
        false
      ]
    ]
  },
  {
    "name": "Inner Guard",
    "positions": [
      [
        55,
        true
      ],
      [
        9,
        true
      ],
      [
        10,
        true
      ],
      [
        14,
        false
      ],
      [
        47,
        true
      ]
    ]
  },
  {
    "name": "Broken Wave",
    "positions": [
      [
        41,
        false
      ],
      [
        5,
        false
      ],
      [
        16,
        false
      ],
      [
        48,
        true
      ],
      [
        19,
        true
      ]
    ]
  },
  {
    "name": "Sea Serpent",
    "positions": [
      [
        63,
        false
      ],
      [
        10,
        false
      ],
      [
        33,
        true
      ],
      [
        76,
        false
      ],
      [
        93,
        false
      ]
    ]
  },
  {
    "name": "Harbor Defense",
    "positions": [
      [
        5,
        true
      ],
      [
        50,
        true
      ],
      [
        17,
        false
      ],
      [
        56,
        true
      ],
      [
        0,
        true
      ]
    ]
  },
  {
    "name": "Storm Formation",
    "positions": [
      [
        8,
        true
      ],
      [
        90,
        false
      ],
      [
        17,
        true
      ],
      [
        66,
        true
      ],
      [
        67,
        true
      ]
    ]
  },
  {
    "name": "Scattered Fleet",
    "positions": [
      [
        92,
        false
      ],
      [
        72,
        false
      ],
      [
        57,
        false
      ],
      [
        67,
        false
      ],
      [
        23,
        true
      ]
    ]
  },
  {
    "name": "Royal Armada",
    "positions": [
      [
        23,
        false
      ],
      [
        62,
        false
      ],
      [
        43,
        false
      ],
      [
        33,
        false
      ],
      [
        94,
        false
      ]
    ]
  }
];
function loadPreset(index){
 if(phase!=='setup'||!presets[index])return;
 const preset=presets[index],fleet=blank();
 for(let k=0;k<fleet.length;k++){
  const [i,v]=preset.positions[k];
  if(!fits(fleet,k,i,v)){status('Invalid preset.');return;}
  fleet[k].vertical=v;fleet[k].cells=cells(i,fleet[k].size,v);
 }
 friendly=fleet;dragOffset=0;selected=0;
 status(preset.name+' deployed on the grid. Adjust your units or deploy fleet.');
 render();
}
const presetSelect=$('preset-select');
presets.forEach((preset,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=(i+1)+'. '+preset.name;presetSelect.append(option);});
$('apply-preset').onclick=()=>loadPreset(Number(presetSelect.value));
// Original shot-selection logic. Only public shot results and sunk-unit reports are used.
function chooseBotShot(level, reports, remaining, rng=Math.random){
 const available=Array.from({length:100},(_,i)=>i).filter(i=>!reports.has(i));
 if(!available.length)return null;
 const pick=a=>a[Math.floor(rng()*a.length)];
 if(level==='easy')return pick(available);
 const hits=[...reports].filter(([,v])=>v==='hit').map(([i])=>i);
 const neighbors=i=>[i>=10?i-10:-1,i<90?i+10:-1,i%10?i-1:-1,i%10<9?i+1:-1].filter(j=>j>=0&&!reports.has(j));
 if(level==='medium'){
  const targets=[...new Set(hits.flatMap(neighbors))];
  return pick(targets.length?targets:available);
 }
 const scores=Array(100).fill(0);
 for(const size of remaining)for(let i=0;i<100;i++)for(const vertical of [false,true]){
  if(vertical?Math.floor(i/10)+size>10:i%10+size>10)continue;
  const placement=Array.from({length:size},(_,j)=>i+j*(vertical?10:1));
  if(placement.some(j=>['miss','sunk'].includes(reports.get(j))))continue;
  const count=placement.filter(j=>reports.get(j)==='hit').length;
  if(placement.every(j=>reports.has(j)))continue;
  const weight=hits.length?(count?100**count:0):1;
  for(const j of placement)if(!reports.has(j))scores[j]+=weight;
 }
 const max=Math.max(...available.map(i=>scores[i]));
 if(!max){const targets=[...new Set(hits.flatMap(neighbors))];return pick(targets.length?targets:available);}
 return pick(available.filter(i=>scores[i]===max));
}

let botReports=new Map(),botRemaining=units.map(u=>u[1]),difficulty='easy';
const unitAt=(f,i)=>f.find(u=>u.cells.includes(i));
const sunk=(u,s)=>u.cells.length>0&&u.cells.every(c=>s.has(c));
const defeated=(f,s)=>f.every(u=>sunk(u,s));
const missions={
 '1':{title:'Mission 01: First Contact',brief:'Deploy five axolotl units, then alternate single shots with the opposing fleet until one fleet is defeated.'},
 '2':{title:'Mission 02: Fleet Salvo',brief:'Each surviving axolotl unit grants one shot per turn. Destroy enemy units to reduce their next salvo. Both fleets follow the same rules.'},
 '3':{title:'Mission 03: Relentless Assault',brief:'Keep firing as long as you hit an enemy unit. Every successful hit, including sinking a unit, grants another shot. The first miss ends your turn. Both fleets follow the same rules.'}
};
let mission='1',shotsLeft=0,turnBudget=0,hitStreak=0;
function resolveShot(hit){
 if(mission==='3'){hitStreak=hit?hitStreak+1:0;shotsLeft=hit?1:0;}
 else shotsLeft--;
}
function shotBudget(fleet,shots){return mission==='2'?fleet.filter(u=>!sunk(u,shots)).length:1;}
function missionInfo(){
 const m=missions[$('mission').value];
 $('mission-title').textContent='Fleet Command • '+m.title;
 $('brief').textContent=m.brief;
}
$('mission').onchange=missionInfo;
function beginPlayerTurn(){
 phase='player';hitStreak=0;turnBudget=shotBudget(friendly,theirs);shotsLeft=turnBudget;
 status('Your turn, Commander. '+(mission==='2'?shotsLeft+' shots available.':mission==='3'?'Hit to earn another shot. A miss ends your turn.':'Select a target.'));
 render();
}
let dragOffset=0;
const palette=['#f5a7ce','#7cd7ed','#bca1f5','#9de3b3','#ffd17c'];
function artwork(u,k,segment=null){
 const w=u.size*100,c=palette[k%5],v=u.vertical;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox',segment===null?'0 0 '+w+' 100':(segment*100)+' 0 100 100');
 svg.setAttribute('aria-hidden','true');
 svg.classList.add('ba-ax-art');
 if(v)svg.classList.add('vertical');
 const tail=w-5;
 svg.innerHTML='<path d="M65 50 Q'+(w-70)+' 9 '+tail+' 50 Q'+(w-70)+' 91 65 50Z" fill="'+c+'" stroke="#553b62" stroke-width="3"/><path d="M75 50 Q'+(w-80)+' 18 '+(w-12)+' 50 Q'+(w-80)+' 82 75 50" fill="#ffffff" opacity=".23"/><g fill="'+c+'" stroke="#553b62" stroke-width="3"><path d="M95 31 Q82 8 112 8 L124 32 M95 69 Q82 92 112 92 L124 68"/><path d="M'+(w-85)+' 35 q-12 -25 12 -24 l12 27 M'+(w-85)+' 65 q-12 25 12 24 l12 -27"/></g><g stroke="#b34d86" stroke-width="5" stroke-linecap="round"><path d="M42 29 L18 8 M53 25 L40 4 M65 29 L72 9 M42 71 L18 92 M53 75 L40 96 M65 71 L72 91"/></g><ellipse cx="47" cy="50" rx="37" ry="29" fill="'+c+'" stroke="#553b62" stroke-width="3"/><g fill="#29223b"><circle cx="30" cy="37" r="4.5"/><circle cx="30" cy="63" r="4.5"/></g><path d="M19 46 Q12 50 19 54" fill="none" stroke="#553b62" stroke-width="2.5" stroke-linecap="round"/>';
 return svg;
}
const audioBase=new URL('../audio/battle-axolotls/mission-01/',import.meta.url);
let voiceQueue=[],activeAudio=null,voiceGeneration=0,voiceWaiters=[];
function voiceIdle(){return !activeAudio&&!voiceQueue.length;}
function notifyVoiceIdle(){if(voiceIdle()){const callbacks=voiceWaiters.splice(0);callbacks.forEach(fn=>fn());}}
function afterVoice(fn){if(voiceIdle())fn();else voiceWaiters.push(fn);}
function stopVoice(){
 voiceGeneration++;voiceQueue=[];
 if(activeAudio){activeAudio.pause();activeAudio=null;}
 notifyVoiceIdle();
}
function say(...keys){
 if(!$('voice').checked)return;
 voiceQueue.push(...keys);playNextVoice();
}
function playNextVoice(){
 if(activeAudio||!voiceQueue.length||!$('voice').checked)return;
 const key=voiceQueue.shift(),generation=voiceGeneration;
 // These four recordings begin with sound effects before the narration.
 // Use a media fragment and a playback guard to preserve the original MP3s.
 const effectEnd={'direct-hit':1.45,'friendly-hit':1.45,'miss':0.45,'friendly-miss':0.45}[key];
 const url=new URL(key+'.mp3',audioBase);
 if(effectEnd)url.hash='t=0,'+effectEnd;
 const audio=new Audio(url);activeAudio=audio;
 let cutoffTimer;
 const stopAtEffectEnd=()=>{
  if(activeAudio!==audio)return;
  audio.pause();finish();
 };
 const finish=(error=false)=>{
  clearTimeout(cutoffTimer);
  if(generation!==voiceGeneration||activeAudio!==audio)return;
  activeAudio=null;
  $('voice-status').textContent=error?'Could not play '+key+'.mp3. Check that the recorded audio is deployed.':'Commander voice: recorded audio';
  if(error){voiceQueue=[];notifyVoiceIdle();return;}
  playNextVoice();notifyVoiceIdle();
 };
 audio.onended=()=>finish();audio.onerror=()=>finish(true);
 if(effectEnd){
  audio.onplaying=()=>{clearTimeout(cutoffTimer);cutoffTimer=setTimeout(stopAtEffectEnd,Math.max(0,(effectEnd-audio.currentTime)*1000));};
  audio.ontimeupdate=()=>{if(audio.currentTime>=effectEnd)stopAtEffectEnd();};
  audio.onpause=()=>{if(activeAudio===audio&&audio.currentTime>=effectEnd-.08)finish();};
 }
 audio.play().catch(()=>finish(true));
}
function status(msg){$('status').textContent=msg;}
function log(msg){const li=document.createElement('li');li.textContent=msg;$('log').prepend(li);}
function place(i){if(phase!=='setup')return;const u=friendly[selected];if(!fits(friendly,selected,i,u.vertical)){status('Invalid deployment: clear water required.');return;}u.cells=cells(i,u.size,u.vertical);status(u.name+' positioned.');render();}
function rotate(){if(phase!=='setup')return;const u=friendly[selected],v=!u.vertical;if(u.cells.length&&!fits(friendly,selected,u.cells[0],v)){status('No room to rotate here. Move the unit first.');return;}u.vertical=v;if(u.cells.length)u.cells=cells(u.cells[0],u.size,v);render();}
function preview(i){clearPreview();const u=friendly[selected],ok=fits(friendly,selected,i,u.vertical);for(const c of cells(i,u.size,u.vertical)){if(c>=0&&c<100)$('friendly').querySelector('[data-cell="'+c+'"]')?.classList.add(ok?'preview':'invalid');}}
function clearPreview(){document.querySelectorAll('.ba-grid .preview,.ba-grid .invalid').forEach(e=>e.classList.remove('preview','invalid'));}
function board(id,f,shots,own){const root=$(id);root.replaceChildren();for(let row=-1;row<10;row++)for(let col=-1;col<10;col++){if(row<0||col<0){const label=document.createElement('span');label.className='ba-label';label.textContent=row<0?(col<0?'':col+1):'ABCDEFGHIJ'[row];root.append(label);continue;}const i=row*10+col,u=unitAt(f,i),shot=shots.has(i),b=document.createElement('button');b.type='button';b.dataset.cell=i;b.setAttribute('aria-label',coord(i)+(shot?(u?' hit':' miss'):own&&u?' '+u.name:''));b.disabled=own?phase!=='setup':phase!=='player'||shot;b.textContent=shot?(u?'✕':'•'):'';if(u&&(own||sunk(u,shots))){b.classList.add('unit');b.prepend(artwork(u,f.indexOf(u),u.cells.indexOf(i)));if(shot)b.classList.add('damaged-art');}if(shot)b.classList.add(u?(sunk(u,shots)?'sunk':'hit'):'miss');if(own&&phase==='setup'){b.onclick=()=>{if(u){selected=f.indexOf(u);render();}else place(i);};const anchor=()=>{const v=friendly[selected].vertical;const a=i-dragOffset*(v?10:1);return !v&&Math.floor(a/10)!==row?-1:a;};b.ondragover=e=>{e.preventDefault();e.dataTransfer.dropEffect='move';preview(anchor());};b.ondragleave=clearPreview;b.ondrop=e=>{e.preventDefault();clearPreview();place(anchor());dragOffset=0;};if(u){b.draggable=true;b.ondragstart=e=>{selected=f.indexOf(u);dragOffset=u.cells.indexOf(i);e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(selected));};b.ondragend=()=>{dragOffset=0;clearPreview();};}}else if(!own)b.onclick=()=>fire(i);root.append(b);}}
function render(){ $('mission').disabled=['setup','briefing','player','player-report','bot'].includes(phase); $('salvo-count').hidden=mission==='1'||!['player','player-report','bot'].includes(phase); $('salvo-count').textContent=mission==='3'?(phase==='bot'?'Enemy':'Your')+' hit streak: '+hitStreak+' • '+(shotsLeft?'Hit to continue':'Turn ending'):(phase==='bot'?'Enemy salvo':'Your salvo')+': '+shotsLeft+' / '+turnBudget+' shots remaining'; $('difficulty').disabled=['briefing','player','player-report','bot'].includes(phase); $('enemy').classList.toggle('turn-locked',phase!=='player'); $('enemy').setAttribute('aria-disabled',String(phase!=='player')); $('deploy').disabled=phase!=='setup'; $('retreat').disabled=!['setup','briefing','player','player-report','bot'].includes(phase); $('setup').hidden=phase!=='setup';$('fleet').replaceChildren();friendly.forEach((u,k)=>{const b=document.createElement('button');b.textContent=u.name+' · '+u.size+' · '+(u.vertical?'Vertical':'Horizontal')+(u.cells.length?' ✓':'');b.prepend(artwork(u,k));b.className=k===selected?'selected':'';b.draggable=true;b.onclick=()=>{selected=k;render();};b.ondragstart=e=>{selected=k;dragOffset=0;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(k));};b.ondragend=()=>{dragOffset=0;clearPreview();};$('fleet').append(b);});$('deploy').disabled=phase!=='setup'||!friendly.every(u=>u.cells.length===u.size);board('friendly',friendly,theirs,true);board('enemy',enemy,ours,false);$('counts').textContent='Friendly units afloat: '+friendly.filter(u=>!sunk(u,theirs)).length+' / 5 • Enemy units afloat: '+enemy.filter(u=>!sunk(u,ours)).length+' / 5';}
function strike(f,s,i,who){s.add(i);const u=unitAt(f,i);log(who+' '+coord(i)+': '+(u?(sunk(u,s)?u.name+' defeated':'Hit'):'Miss'));return u;}
function end(won){phase='done';status(won?'Victory! Enemy fleet defeated.':'Defeat. Friendly fleet lost.');stopVoice();say(won?'victory':'defeat');render();}
function fire(i){
 if(phase!=='player'||shotsLeft<=0||ours.has(i))return;
 phase='player-report';
 const token=serial;
 const hit=strike(enemy,ours,i,'You fired at');
 resolveShot(Boolean(hit));
 if(defeated(enemy,ours)){end(true);return;}
 const destroyed=hit&&sunk(hit,ours);
 status((hit?'Direct hit.':'Miss.')+(shotsLeft?(mission==='3'?' Bonus shot earned!':' '+shotsLeft+' shots remaining.'):' Enemy turn approaching.'));
 render();
 say(destroyed?'enemy-destroyed':hit?'direct-hit':'miss');
 if(destroyed&&enemy.filter(u=>!sunk(u,ours)).length===1)say('last-enemy');
 afterVoice(()=>{
  if(token!==serial||phase!=='player-report')return;
  if(shotsLeft>0){
   phase='player';status(mission==='3'?'Bonus shot earned! Select another target.':'Your turn, Commander. '+shotsLeft+' shots remaining.');render();
  }else{
   phase='bot';hitStreak=0;turnBudget=shotBudget(enemy,ours);shotsLeft=turnBudget;
   status('Enemy turn. Targeting locked.');render();scheduleBotShot(token);
  }
 });
}
function scheduleBotShot(token){
 timer=setTimeout(()=>{
  if(token!==serial||phase!=='bot')return;
  const j=chooseBotShot(difficulty,botReports,botRemaining);
  if(j===null){end(false);return;}
  const result=strike(friendly,theirs,j,'Enemy fired at');
  resolveShot(Boolean(result));
  botReports.set(j,result?'hit':'miss');
  if(result&&sunk(result,theirs)){
   for(const c of result.cells)botReports.set(c,'sunk');
   const index=botRemaining.indexOf(result.size);
   if(index!==-1)botRemaining.splice(index,1);
  }
  if(defeated(friendly,theirs)){end(false);return;}
  const lost=result&&sunk(result,theirs);
  status((result?'Enemy hit ':'Enemy missed ')+coord(j)+'.'+(mission==='2'?' '+shotsLeft+' enemy shots remaining.':mission==='3'?(result?' Enemy earns another shot.':' Enemy turn ends.'):' Awaiting combat report.'));
  render();
  say(lost?'friendly-destroyed':result?'friendly-hit':'friendly-miss');
  if(lost&&friendly.filter(u=>!sunk(u,theirs)).length===1)say('last-friendly');
  afterVoice(()=>{
   if(token!==serial||phase!=='bot')return;
   if(shotsLeft>0)scheduleBotShot(token);else beginPlayerTurn();
  });
 },mission==='1'?1000:550);
}
$('start').onclick=()=>{clearTimeout(timer);serial++;voiceWaiters=[];stopVoice();mission=$('mission').value;shotsLeft=0;turnBudget=0;hitStreak=0;missionInfo();friendly=blank();enemy=randomFleet();ours=new Set();theirs=new Set();botReports=new Map();botRemaining=units.map(u=>u[1]);selected=0;phase='setup';$('log').replaceChildren();presetSelect.selectedIndex=0;status('Deploy your axolotl fleet.');if(mission==='1')say('mission-01-intro','deploy-fleet');else say('deploy-fleet');render();};
$('retreat').onclick=()=>{if(!['setup','briefing','player','player-report','bot'].includes(phase))return;clearTimeout(timer);serial++;voiceWaiters=[];phase='done';stopVoice();say('retreat');status('Fleet recalled. Mission ended.');render();};
$('rotate').onclick=rotate;$('random').onclick=()=>{if(phase==='setup'){friendly=randomFleet();render();}};$('deploy').onclick=()=>{if(phase!=='setup'||!friendly.every(u=>u.cells.length===u.size))return;difficulty=$('difficulty').value;phase='briefing';status('Battle stations! Stand by to engage.');stopVoice();say('battle-start');render();const token=serial;afterVoice(()=>{if(token!==serial||phase!=='briefing')return;beginPlayerTurn();});};document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='r'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&phase==='setup'){e.preventDefault();rotate();}});$('voice').onchange=()=>{if(!$('voice').checked)stopVoice();};render();
