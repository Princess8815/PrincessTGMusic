import {PTGVoice} from './ptg-voice.js';
const $=id=>document.getElementById(id);
let cols=10;const rows=10,total=()=>rows*cols;
const units=[['Leviathan',5],['Guardian',4],['Reef Scout',3],['Wave Rider',3],['Tadpole Patrol',2]];
const blank=()=>units.map(([name,size])=>({name,size,cells:[],vertical:false}));
let friendly=blank(),enemy=blank(),ours=new Set(),theirs=new Set(),selected=0,phase='idle',timer,serial=0;
const coord=i=>'ABCDEFGHIJ'[Math.floor(i/cols)]+(i%cols+1);
const cells=(i,size,v)=>Array.from({length:size},(_,j)=>v?i+j*cols:i+j);
function fits(fleet,k,i,v){const u=fleet[k];return i>=0&&i<total()&&(v?Math.floor(i/cols)+u.size<=rows:i%cols+u.size<=cols)&&cells(i,u.size,v).every(c=>!fleet.some((x,j)=>j!==k&&x.cells.includes(c)));}
function randomFleet(){const f=blank();for(let k=0;k<f.length;k++){const options=[];for(let i=0;i<total();i++)for(const v of [false,true])if(fits(f,k,i,v))options.push([i,v]);const [i,v]=options[Math.floor(Math.random()*options.length)];f[k].vertical=v;f[k].cells=cells(i,f[k].size,v);}return f;}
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
  const [old,v]=preset.positions[k];const i=Math.floor(old/10)*cols+old%10;
  if(!fits(fleet,k,i,v)){status('Invalid preset.');return;}
  fleet[k].vertical=v;fleet[k].cells=cells(i,fleet[k].size,v);
 }
 friendly=fleet;if(mission==='4')resetDocked();dragOffset=0;selected=0;
 status(preset.name+' deployed on the grid. Adjust your units or deploy fleet.');
 render();
}
const presetSelect=$('preset-select');
presets.forEach((preset,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=(i+1)+'. '+preset.name;presetSelect.append(option);});
$('apply-preset').onclick=()=>loadPreset(Number(presetSelect.value));
// Original shot-selection logic. Only public shot results and sunk-unit reports are used.
function chooseBotShot(level, reports, remaining, rng=Math.random){
 const available=Array.from({length:total()},(_,i)=>i).filter(i=>!reports.has(i));
 if(!available.length)return null;
 const pick=a=>a[Math.floor(rng()*a.length)];
 if(level==='easy')return pick(available);
 const hits=[...reports].filter(([,v])=>v==='hit').map(([i])=>i);
 const neighbors=i=>[i>=cols?i-cols:-1,i<total()-cols?i+cols:-1,i%cols?i-1:-1,i%cols<cols-1?i+1:-1].filter(j=>j>=0&&!reports.has(j));
 if(level==='medium'){
  const targets=[...new Set(hits.flatMap(neighbors))];
  return pick(targets.length?targets:available);
 }
 const scores=Array(total()).fill(0);
 for(const size of remaining)for(let i=0;i<total();i++)for(const vertical of [false,true]){
  if(vertical?Math.floor(i/cols)+size>rows:i%cols+size>cols)continue;
  const placement=Array.from({length:size},(_,j)=>i+j*(vertical?cols:1));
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
 '3':{title:'Mission 03: Relentless Assault',brief:'Keep firing as long as you hit an enemy unit. Every successful hit, including sinking a unit, grants another shot. The first miss ends your turn. Both fleets follow the same rules.'},
 '4':{title:'Mission 04: Advanced Fleet Command',brief:'A–J × 1–14. Deploy two dragons on your carrier. Each turn choose one shot, special weapon, scan, reconnaissance flight, or anti-air shot.'}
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
 if(mission==='4'){$('advanced-action').value='shot';phase='player';status('Click an enemy square for a normal shot, or select a special action.');render();return;}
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
 PTGVoice.stop();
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
function place(i){if(phase!=='setup')return;const u=friendly[selected];if(!fits(friendly,selected,i,u.vertical)){status('Invalid deployment: clear water required.');return;}u.cells=cells(i,u.size,u.vertical);if(mission==='4'&&selected===0)resetDocked();status(u.name+' positioned.');render();}
function rotate(){if(phase!=='setup')return;const u=friendly[selected],v=!u.vertical;if(u.cells.length&&!fits(friendly,selected,u.cells[0],v)){status('No room to rotate here. Move the unit first.');return;}u.vertical=v;if(u.cells.length)u.cells=cells(u.cells[0],u.size,v);if(mission==='4'&&selected===0)resetDocked();render();}
function preview(i){clearPreview();const u=friendly[selected],ok=fits(friendly,selected,i,u.vertical);for(const c of cells(i,u.size,u.vertical)){if(c>=0&&c<total())$('friendly').querySelector('[data-cell="'+c+'"]')?.classList.add(ok?'preview':'invalid');}}
function clearPreview(){document.querySelectorAll('.ba-grid .preview,.ba-grid .invalid').forEach(e=>e.classList.remove('preview','invalid'));}
function board(id,f,shots,own){const root=$(id);root.style.gridTemplateColumns='repeat('+(cols+1)+',minmax(0,1fr))';root.classList.toggle('wide-grid',cols===14);root.replaceChildren();for(let row=-1;row<rows;row++)for(let col=-1;col<cols;col++){if(row<0||col<0){const label=document.createElement('span');label.className='ba-label';label.textContent=row<0?(col<0?'':col+1):'ABCDEFGHIJ'[row];root.append(label);continue;}const i=row*cols+col,u=unitAt(f,i),shot=shots.has(i),b=document.createElement('button');b.type='button';b.dataset.cell=i;b.setAttribute('aria-label',coord(i)+(shot?(u?' hit':' miss'):own&&u?' '+u.name:''));b.disabled=own?!(phase==='setup'||(mission==='4'&&phase==='player'&&u&&!sunk(u,shots)&&f.indexOf(u)<4)):phase!=='player'||(mission==='4'? !validAdvancedTarget(i):shot);b.textContent=shot?(u?'✕':'•'):'';if(u&&(own||sunk(u,shots))){b.classList.add('unit');b.prepend(artwork(u,f.indexOf(u),u.cells.indexOf(i)));if(shot)b.classList.add('damaged-art');}if(shot)b.classList.add(u?(sunk(u,shots)?'sunk':'hit'):'miss');if(mission==='4'){const dragons=advanced.player.dragons.filter(d=>d.cell===i&&d.state===(own?'dock':'air'));if(dragons.length){const marker=document.createElement('span');marker.className='ba-dragon';marker.textContent=(own?'♞':'🐉')+dragons.map(d=>advanced.player.dragons.indexOf(d)+1).join('/');marker.title=own?'Your docked dragon':'Your airborne dragon';b.append(marker);b.setAttribute('aria-label',b.getAttribute('aria-label')+'; '+marker.title);}if(own&&phase==='setup'&&placingDragon&&u===friendly[0])b.classList.add('dragon-placement');}if(mission==='4'&&!own&&advanced.player.intel.has(i)&&!shot)b.classList.add('recon-hit');if(mission==='4'&&!own&&advanced.player.scanMarkers.get(i)==='detected'){b.classList.add('scan-detected');b.title='Scan detected an enemy somewhere in this area; not an exact ship location.';}if(mission==='4'&&own&&phase==='player'&&u&&!sunk(u,shots)){const mode=['carrier','battle','torpedo','destroyer'][f.indexOf(u)];if(mode&&allowed(advanced.player,friendly,theirs,mode)){b.classList.add('weapon-ready');if($('advanced-action').value===mode)b.classList.add('weapon-selected');b.onclick=()=>selectAdvanced(mode);}}if(own&&phase==='setup'){b.onclick=()=>{if(mission==='4'&&placingDragon){placeDragon(i);return;}if(u){selected=f.indexOf(u);render();}else place(i);};const anchor=()=>{const v=friendly[selected].vertical;const a=i-dragOffset*(v?cols:1);return !v&&Math.floor(a/cols)!==row?-1:a;};b.ondragover=e=>{e.preventDefault();e.dataTransfer.dropEffect='move';preview(anchor());};b.ondragleave=clearPreview;b.ondrop=e=>{e.preventDefault();clearPreview();place(anchor());dragOffset=0;};if(u){b.draggable=true;b.ondragstart=e=>{selected=f.indexOf(u);dragOffset=u.cells.indexOf(i);e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(selected));};b.ondragend=()=>{dragOffset=0;clearPreview();};}}else if(!own)b.onclick=()=>mission==='4'?advancedFire(i):fire(i);root.append(b);}}
function render(){ renderAdvanced(); $('mission').disabled=['setup','briefing','player','player-report','bot'].includes(phase); $('salvo-count').hidden=['1','4'].includes(mission)||!['player','player-report','bot'].includes(phase); $('salvo-count').textContent=mission==='3'?(phase==='bot'?'Enemy':'Your')+' hit streak: '+hitStreak+' • '+(shotsLeft?'Hit to continue':'Turn ending'):(phase==='bot'?'Enemy salvo':'Your salvo')+': '+shotsLeft+' / '+turnBudget+' shots remaining'; $('difficulty').disabled=['briefing','player','player-report','bot'].includes(phase); $('enemy').classList.toggle('turn-locked',phase!=='player'); $('enemy').setAttribute('aria-disabled',String(phase!=='player')); $('deploy').disabled=phase!=='setup'; $('retreat').disabled=!['setup','briefing','player','player-report','bot'].includes(phase); $('setup').hidden=phase!=='setup';$('fleet').replaceChildren();friendly.forEach((u,k)=>{const b=document.createElement('button');b.textContent=u.name+(mission==='4'?' ('+roles[k]+')':'')+' · '+u.size+' · '+(u.vertical?'Vertical':'Horizontal')+(u.cells.length?' ✓':'');b.prepend(artwork(u,k));b.className=k===selected?'selected':'';b.draggable=true;b.onclick=()=>{selected=k;render();};b.ondragstart=e=>{selected=k;dragOffset=0;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(k));};b.ondragend=()=>{dragOffset=0;clearPreview();};$('fleet').append(b);});$('deploy').disabled=phase!=='setup'||!friendly.every(u=>u.cells.length===u.size)||(mission==='4'&&!advanced.player.dragons.every(d=>d.cell!==null));board('friendly',friendly,theirs,true);board('enemy',enemy,ours,false);$('counts').textContent='Friendly units afloat: '+friendly.filter(u=>!sunk(u,theirs)).length+' / 5 • Enemy units afloat: '+enemy.filter(u=>!sunk(u,ours)).length+' / 5';}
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

// Mission 4: all actions consume one turn; weapons belong to surviving units.
const roles=['Aircraft carrier','Battleship','Submarine','Destroyer','Patrol boat'];
const makeSide=()=>({ammo:[2,1,2,2,0],dragons:[{state:'dock',cell:null},{state:'dock',cell:null}],intel:new Set(),cleared:new Set(),scanAreas:[],scanMarkers:new Map(),dragonClues:[],lastScan:-10,turn:0});
let advanced={player:makeSide(),bot:makeSide()},placingDragon=false,selectedDragon=0;
function resetAdvanced(){advanced={player:makeSide(),bot:makeSide()};placingDragon=false;selectedDragon=0;$('advanced-action').value='shot';$('scan-result').textContent='';}
function resetDocked(){advanced.player.dragons.forEach(d=>{d.cell=null;d.state='dock';});placingDragon=false;}
function placeDragon(i){
 if(!friendly[0].cells.includes(i)||advanced.player.dragons.some(d=>d.cell===i)){status('Select an unused square on the aircraft carrier.');return;}
 const d=advanced.player.dragons.find(d=>d.cell===null);if(d)d.cell=i;
 placingDragon=advanced.player.dragons.some(d=>d.cell===null);status(placingDragon?'Place the second dragon.':'Both dragons ready. Deploy your fleet.');render();
}
$('place-dragon').onclick=()=>{if(phase==='setup'&&mission==='4'){resetDocked();placingDragon=true;status('Select two different squares on your aircraft carrier.');render();}};
const modes={shot:'Normal shot',destroyer:'Destroyer missile',torpedo:'Submarine torpedo',scan:'Submarine scan',battle:'Battleship missile',carrier:'Carrier missile',dragon:'Dragon reconnaissance',air:'Anti-air shot'};
const shipFor={destroyer:3,torpedo:2,scan:2,battle:1,carrier:0};
function canFly(d,damage){return !!d&&(d.state==='air'||(d.state==='dock'&&d.cell!==null&&!damage.has(d.cell)));}
function allowed(side,fleet,damage,mode){
 const k=shipFor[mode];if(k!==undefined&&(sunk(fleet[k],damage)||(mode!=='scan'&&side.ammo[k]<=0)))return false;
 if(mode==='dragon')return side.dragons.some(d=>canFly(d,damage));
 return true;
}
function area(i,mode,shape){
 const r=Math.floor(i/cols),c=i%cols,out=[];
 const add=(y,x)=>{if(y>=0&&y<rows&&x>=0&&x<cols)out.push(y*cols+x);};
 if(mode==='torpedo'){if(shape==='vertical'){for(let y=r;y<rows;y++)add(y,c);}else for(let x=c;x<cols;x++)add(r,x);return out;}
 const radius=mode==='scan'?1:mode==='shot'||mode==='air'?0:1;
 for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++){
 if(mode==='destroyer'&&(shape==='vertical'?x!==0:y!==0))continue;
 if((mode==='carrier'||mode==='dragon')&&(shape==='x'?Math.abs(y)!==Math.abs(x):Math.abs(y)+Math.abs(x)>1))continue;
 add(r+y,c+x);
 }return out;
}
function validTarget(i,mode,shape,shots){
 if(i<0||i>=total())return false;
 if(mode==='torpedo')return shape==='vertical'?Math.floor(i/cols)===0:i%cols===0;
 if(mode==='shot')return !shots.has(i);
 if(mode==='air'||mode==='scan'||mode==='dragon')return true;
 return area(i,mode,shape).some(c=>!shots.has(c));
}
function validAdvancedTarget(i){if($('advanced-action').value==='dragon'){const d=advanced.player.dragons[selectedDragon];if(!canFly(d,theirs)||(d.state==='air'&&d.cell===i))return false;}return allowed(advanced.player,friendly,theirs,$('advanced-action').value)&&validTarget(i,$('advanced-action').value,$('advanced-shape').value,ours);}
function renderAdvanced(){
 const on=mission==='4';$('advanced-panel').hidden=!on;$('dragon-setup').hidden=!on||phase!=='setup';
 if(!on)return;
 $('advanced-controls').hidden=!['player','player-report','bot'].includes(phase);
 $('dragon-setup-count').textContent=advanced.player.dragons.filter(d=>d.cell!==null).length+' / 2 dragons placed';
 $('advanced-action').disabled=phase!=='player';$('advanced-shape').disabled=phase!=='player';
 for(const option of $('advanced-action').options)option.disabled=!allowed(advanced.player,friendly,theirs,option.value);
 for(const mode of ['shot','scan','air','dragon']){const button=$('action-'+mode);button.disabled=phase!=='player'||!allowed(advanced.player,friendly,theirs,mode);button.setAttribute('aria-pressed',String($('advanced-action').value===mode));}
 const m=$('advanced-action').value;$('selected-action').textContent=modes[m];$('dragon-select').hidden=m!=='dragon';$('dragon-select-label').hidden=m!=='dragon';$('dragon-select').disabled=phase!=='player';for(const option of $('dragon-select').options){const d=advanced.player.dragons[+option.value];option.disabled=!canFly(d,theirs);option.textContent='Dragon '+(+option.value+1)+' • '+(d.state==='lost'?'Lost':d.state==='air'?'Airborne '+coord(d.cell):'On carrier');}$('dragon-select').value=String(selectedDragon);
 $('advanced-shape').hidden=!['destroyer','torpedo','carrier','dragon'].includes(m);
 $('advanced-shape-label').hidden=$('advanced-shape').hidden;
 $('advanced-inventory').textContent='Carrier '+advanced.player.ammo[0]+' • Battleship '+advanced.player.ammo[1]+' • Torpedoes '+advanced.player.ammo[2]+' • Destroyer '+advanced.player.ammo[3]+' • Dragons '+advanced.player.dragons.filter(d=>d.state!=='lost').length;
 $('advanced-help').textContent=m==='torpedo'?'Choose A-row (vertical) or column 1 (horizontal). Stops at first intact ship square.':m==='scan'?'Choose center of a 3 × 3 scan. Only presence or absence is reported.':m==='air'?'Choose exact airborne dragon location. Ships cannot be hit.':m==='dragon'?'Select Dragon 1 or 2, choose its search pattern, then click a new destination. Launch or relocation uses one turn.': 'Choose target center on enemy board.';
}
function selectAdvanced(mode){if(phase!=='player'||!allowed(advanced.player,friendly,theirs,mode))return;if(mode==='dragon'&&!canFly(advanced.player.dragons[selectedDragon],theirs))selectedDragon=advanced.player.dragons.findIndex(d=>canFly(d,theirs));$('advanced-action').value=mode;shapes();}
$('dragon-select').onchange=()=>{if(phase==='player'){selectedDragon=Number($('dragon-select').value);render();}};
 for(const mode of ['shot','scan','air','dragon'])$('action-'+mode).onclick=()=>selectAdvanced(mode);
function shapes(){const m=$('advanced-action').value;const options=['carrier','dragon'].includes(m)?[['x','X pattern'],['plus','+ pattern']]:[['horizontal','Horizontal'],['vertical','Vertical']];$('advanced-shape').replaceChildren();for(const [value,label] of options){const o=document.createElement('option');o.value=value;o.textContent=label;$('advanced-shape').append(o);}render();}
$('advanced-action').onchange=shapes;$('advanced-shape').onchange=render;
function triangulateDragon(found,defendingFleet,damage){
 if(!found.length)return [];
 const expected=new Set(found);
 const candidates=[];
 for(let center=0;center<total();center++){
  const possible=['x','plus'].some(shape=>{
   const report=area(center,'dragon',shape).filter(c=>unitAt(defendingFleet,c)&&!damage.has(c));
   return report.length===expected.size&&report.every(c=>expected.has(c));
  });
  if(possible)candidates.push(center);
 }
 return candidates;
}
function executeAdvanced(actor,mode,i,shape,dragonIndex){
 const player=actor==='player',side=advanced[actor],other=advanced[player?'bot':'player'],fleet=player?friendly:enemy,target=player?enemy:friendly,damage=player?theirs:ours,shots=player?ours:theirs;
 if(!allowed(side,fleet,damage,mode)||!validTarget(i,mode,shape,shots))return null;
 const flyer=mode==='dragon'?(dragonIndex===undefined?side.dragons.find(d=>canFly(d,damage)&&!(d.state==='air'&&d.cell===i)):side.dragons[dragonIndex]):null;
 if(mode==='dragon'&&(!canFly(flyer,damage)||(flyer.state==='air'&&flyer.cell===i)))return null;
 const k=shipFor[mode];if(k!==undefined&&mode!=='scan')side.ammo[k]--;
 side.turn++;
 const pattern=area(i,mode,shape),hits=[],misses=[],destroyed=[];let report='',dragonLost=0,found=[];
 if(mode==='air'){
 const d=other.dragons.find(d=>d.state==='air'&&d.cell===i);if(d)d.state='lost';side.dragonClues=side.dragonClues.filter(clue=>!clue.candidates?.includes(i));
 report=d?'Airborne dragon destroyed.':'Anti-air shot missed.';
 }else if(mode==='scan'){
 const detected=pattern.some(c=>unitAt(target,c));side.scanAreas.push({cells:pattern,detected});side.scanMarkers.set(i,detected?'detected':'clear');if(!detected)pattern.forEach(c=>{side.cleared.add(c);shots.add(c);if(!player)botReports.set(c,'miss');});
 report=detected?'Enemy detected.':'Scan missed. No enemy detected.';
 }else if(mode==='dragon'){
 const d=flyer;d.state='air';d.cell=i;
 found=pattern.filter(c=>unitAt(target,c)&&!shots.has(c));found.forEach(c=>side.intel.add(c));d.revealed=found;// A new flight may be a relocation. Discard stale clues rather than guessing which dragon moved.
 other.dragonClues=[{found:[...found],candidates:triangulateDragon(found,target,shots)}];
 report=found.length?'Dragon reconnaissance: '+found.map(coord).join(', '):'Dragon reconnaissance: no contacts.';
 }else{
 for(const c of pattern){
 if(shots.has(c))continue;
 const u=unitAt(target,c);shots.add(c);
 if(u){
 hits.push(c);side.intel.delete(c);
 for(const d of other.dragons)if(d.state==='dock'&&d.cell===c){d.state='lost';dragonLost++;}
 if(sunk(u,shots)){const idx=target.indexOf(u);other.ammo[idx]=0;destroyed.push(u.name);}
 if(mode==='torpedo')break;
 }else misses.push(c);
 }
 report=hits.length?'Hit at '+hits.map(coord).join(', '):'Miss.';
 if(destroyed.length)report+=' Destroyed: '+destroyed.join(', ')+'.';
 if(!player){for(const c of [...hits,...misses])botReports.set(c,hits.includes(c)?'hit':'miss');for(const u of target)if(sunk(u,shots))for(const c of u.cells)botReports.set(c,'sunk');botRemaining=target.filter(u=>!sunk(u,shots)).map(u=>u.size);}
 }
 log((player?'You: ':'Enemy: ')+modes[mode]+(['scan','dragon'].includes(mode)?'. ':' at '+coord(i)+'. ')+report);status(report);if(mode==='scan'&&player)$('scan-result').textContent=report;
 return {hits,misses,report,detected:mode==='scan'&&side.scanMarkers.get(i)==='detected',airHit:mode==='air'&&report==='Airborne dragon destroyed.',found,dragonLost,destroyed};
}
function advancedLines(actor,mode,i,result){
 const player=actor==='player', lines=[];
 if(mode==='scan')return [result.detected?'enemy detected':'scan clear'];
 if(mode==='dragon'){
  lines.push(player?'reconnaissance dragon deployed':'enemy reconnaissance dragon detected');
  if(result.found.length)for(const c of result.found)lines.push((player?'enemy vessel located at ':'friendly vessel exposed at ')+coord(c));
  else lines.push('no vessels located');
  return lines;
 }
 if(mode==='air')return [result.airHit?(player?'enemy dragon destroyed':'friendly dragon lost'):'anti-air shot missed'];
 if(mode==='torpedo'){
  lines.push(player?'torpedo launched':'incoming enemy torpedo');
  lines.push(result.hits.length?'direct hit at '+coord(result.hits[0]):'torpedo missed');
 }else{
  lines.push(mode==='shot'?(player?'firing at ':'incoming fire at ')+coord(i):player?'missile launched':'incoming enemy missile');
  if(result.hits.length>1)lines.push('multiple impacts confirmed');
  if(result.hits.length)for(const c of result.hits)lines.push('direct hit at '+coord(c));
  else lines.push('miss');
 }
 for(const _ of result.destroyed||[])lines.push(player?'enemy vessel destroyed':'friendly vessel destroyed');
 for(let k=0;k<(result.dragonLost||0);k++)lines.push(player?'enemy dragon destroyed':'friendly dragon lost');
 return lines;
}
async function advancedSpeech(actor,mode,i,result,token){
 if(!$('voice').checked)return;
 try{
  const lines=advancedLines(actor,mode,i,result);
  for(const [index,line] of lines.entries()){if(token!==serial||!$('voice').checked)return;await PTGVoice.speak(line,{gap:0.005,rate:1.04});if(index<lines.length-1)await new Promise(resolve=>setTimeout(resolve,220));}
  $('voice-status').textContent='Commander voice: shared indexed recordings';
 }catch(e){$('voice-status').textContent='Indexed voice unavailable: '+e.message;}
}
async function reportAdvanced(actor,mode,i,result,token){
 if(!$('voice').checked)return;
 let timeout;
 const duration=Math.min(45000,Math.max(4000,advancedLines(actor,mode,i,result).join(' ').split(/\s+/).length*1100+2000));
 try{await Promise.race([advancedSpeech(actor,mode,i,result,token),new Promise(resolve=>{timeout=setTimeout(()=>{if(token===serial)PTGVoice.stop();resolve();},duration);})]);}finally{clearTimeout(timeout);}
}
async function advancedFire(i){
 if(phase!=='player'||!validAdvancedTarget(i))return;
 if($('voice').checked)PTGVoice.unlock().catch(()=>{});
 phase='player-report';const token=serial,mode=$('advanced-action').value,shape=$('advanced-shape').value;
 const result=executeAdvanced('player',mode,i,shape,mode==='dragon'?selectedDragon:undefined);render();if(!result){beginPlayerTurn();return;}
 if(defeated(enemy,ours)){end(true);return;}
 await reportAdvanced('player',mode,i,result,token);
 if(token!==serial||phase!=='player-report')return;
 phase='bot';status((mode==='scan'?result.report+' ':'')+'Enemy turn. Targeting locked.');render();timer=setTimeout(()=>advancedBot(token),1000);
}
function chooseAdvanced(){
 const side=advanced.bot,available=Array.from({length:total()},(_,i)=>i).filter(i=>!theirs.has(i));
 const known=[...side.intel].filter(i=>!theirs.has(i)),hits=[...botReports].filter(([,v])=>v==='hit').map(([i])=>i);
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 const endangered=['carrier','battle','torpedo','destroyer'].filter(mode=>allowed(side,enemy,ours,mode)&&enemy[shipFor[mode]].cells.some(c=>ours.has(c)));
 // Fire only when one current public report identifies exactly one possible center.
 const certain=side.dragonClues.filter(clue=>clue.candidates?.length===1);
 if(!endangered.length&&certain.length)return ['air',certain[0].candidates[0],'plus'];
 const target=known.length?pick(known):chooseBotShot(difficulty==='easy'?'medium':difficulty,botReports,botRemaining);
 if(!endangered.length&&side.turn%6===0&&allowed(side,enemy,ours,'dragon')){const idx=side.dragons.findIndex(d=>d.state==='dock'&&canFly(d,ours));const k=idx>=0?idx:side.dragons.findIndex(d=>canFly(d,ours)&&d.cell!==target);if(k>=0)return ['dragon',target,'plus',k];}
 if(!endangered.length&&side.turn%7===0&&allowed(side,enemy,ours,'scan'))return ['scan',target,'plus'];
 const options=[];
 for(const mode of (endangered.length?endangered:['battle','carrier','destroyer','torpedo']))if(allowed(side,enemy,ours,mode)){
 for(const shape of mode==='carrier'?['x','plus']:['horizontal','vertical']){
 for(let i=0;i<total();i++)if(validTarget(i,mode,shape,theirs)){
 const a=area(i,mode,shape),fresh=a.filter(c=>!theirs.has(c));let score=fresh.reduce((n,c)=>n+(known.includes(c)?6:side.cleared.has(c)?0:hits.some(h=>Math.abs(Math.floor(h/cols)-Math.floor(c/cols))+Math.abs(h%cols-c%cols)===1)?3:1),0);
 if(mode==='torpedo')score=Math.min(score,5);
 options.push({mode,i,shape,score});}
 }}
 if(options.length&&(endangered.length||side.turn%3===0||known.length>1)){options.sort((a,b)=>b.score-a.score);const o=options[0];return [o.mode,o.i,o.shape];}
 return ['shot',target??pick(available),'plus'];
}
async function advancedBot(token){
 if(token!==serial||phase!=='bot')return;
 const [mode,i,shape,dragonIndex]=chooseAdvanced(),result=executeAdvanced('bot',mode,i,shape,dragonIndex);render();
 if(defeated(friendly,theirs)){end(false);return;}
 if(result)await reportAdvanced('bot',mode,i,result,token);
 await new Promise(resolve=>setTimeout(resolve,900));
 if(token!==serial||phase!=='bot')return;beginPlayerTurn();
}

$('start').onclick=()=>{clearTimeout(timer);serial++;voiceWaiters=[];stopVoice();mission=$('mission').value;cols=mission==='4'?14:10;resetAdvanced();shotsLeft=0;turnBudget=0;hitStreak=0;missionInfo();friendly=blank();enemy=randomFleet();if(mission==='4'){advanced.bot.dragons.forEach((d,i)=>d.cell=enemy[0].cells[i*2]);}ours=new Set();theirs=new Set();botReports=new Map();botRemaining=units.map(u=>u[1]);selected=0;phase='setup';$('log').replaceChildren();presetSelect.selectedIndex=0;status('Deploy your axolotl fleet.');if(mission==='1')say('mission-01-intro','deploy-fleet');else say('deploy-fleet');render();};
$('retreat').onclick=()=>{if(!['setup','briefing','player','player-report','bot'].includes(phase))return;clearTimeout(timer);serial++;voiceWaiters=[];phase='done';stopVoice();say('retreat');status('Fleet recalled. Mission ended.');render();};
$('rotate').onclick=rotate;$('random').onclick=()=>{if(phase==='setup'){friendly=randomFleet();if(mission==='4')resetDocked();render();}};$('deploy').onclick=()=>{if(phase!=='setup'||!friendly.every(u=>u.cells.length===u.size))return;if(mission==='4'&&!advanced.player.dragons.every(d=>d.cell!==null))return;difficulty=$('difficulty').value;phase='briefing';status('Battle stations! Stand by to engage.');stopVoice();say('battle-start');render();const token=serial;afterVoice(()=>{if(token!==serial||phase!=='briefing')return;beginPlayerTurn();});};document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='r'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&phase==='setup'){e.preventDefault();rotate();}});$('voice').onchange=()=>{if(!$('voice').checked)stopVoice();};render();
