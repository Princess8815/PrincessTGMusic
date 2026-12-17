import {AdaptiveScore} from "./adaptive-score.js?v=loom-combat-2";
import {encounterScoreMode} from "./willowfin-score.js?v=loom-combat-2";
import {DOOR_RECORDINGS} from "./door-recordings.js";
// Web Audio engine with independent music, effects and location ambience.
import { VILLAGE_TEMPO, VILLAGE_BARS } from "./village-music.js";
import {roomWaterHeight} from "./room-terrain.js";

const AudioContextClass = window.AudioContext || window.webkitAudioContext;
const STEP_SECONDS = 60 / VILLAGE_TEMPO / 2;
const SCHEDULE_AHEAD = 0.18;
const MIDI_HZ = note => 440 * 2 ** ((note - 69) / 12);

const EFFECTS = {
  open:   [[72,0,.10],[76,.065,.13]],
  close:  [[76,0,.09],[72,.06,.13]],
  select: [[79,0,.09]],
  pickup: [[76,0,.08],[84,.075,.16],[88,.15,.19]],
  interact: [[67,0,.12],[72,.08,.18]],
  play:   [[72,0,.14],[76,.09,.14],[79,.18,.16],[84,.27,.32]]
};

export class RpgAudio {
  constructor() {
    this.context = null;
    this.musicBus = null;
    this.effectsBus = null;
    this.ambienceBus = null;
    this.ambienceVolume = .45;
    this.soundscape = "title";
    this.ambienceKind = "none";
    this.nextAmbient = 0;
    this.ambientLayers=new Map();this.locationTargets={};this.nextLocationScan=0;this.ambientNoise=null;this.loopBuffers=new Map();this.ambientRetry=new Map();
    this.nextCreature = 0;
    this.listener=null;this.animalVoice=null;this.animalCooldown=new Map();this.creatureCooldown=new WeakMap();this.animalBuffers=new Map();this.animalLoads=new Map();
    this.musicVolume = .55;
    this.radioVolume = .55;
    this.effectsVolume = .70;
    this.narrationActive = false;
    this.radioActive = false;
    this.titleScore = null;
    this.step = 0;
    this.nextStepTime = 0;
    this.timer = null;
    this.hidden = document.hidden;
    this.unlocked = false;
    this.supported = Boolean(AudioContextClass);
  }

  setVolumes(music, effects, ambience = this.ambienceVolume, radio = this.radioVolume) {
    const wasMuted=this.musicVolume===0;
    this.ambienceVolume = Math.max(0,Math.min(1,ambience));
    this.musicVolume = Math.max(0, Math.min(1, music));
    this.radioVolume = Math.max(0, Math.min(1, radio));
    this.effectsVolume = Math.max(0, Math.min(1, effects));
    this.applyVolumes();
    if(!wasMuted&&this.musicVolume===0)this.titleScore?.fadeOut();
    if(wasMuted&&this.musicVolume>0&&this.context)this.nextStepTime=this.context.currentTime+.045;
  }

  setNarrationActive(active) {
    const next = Boolean(active);
    if (this.narrationActive === next) return;
    this.narrationActive = next;
    this.applyVolumes();
  }

  setRadioActive(active){
    active=Boolean(active);if(this.radioActive===active)return;
    this.radioActive=active;
    if(!active&&this.context)this.nextStepTime=this.context.currentTime+.045;
    this.applyVolumes();
  }

  applyVolumes() {
    if (this.context) {
      const now = this.context.currentTime;
      const narration = this.narrationActive;
      for (const [bus, value] of [[this.musicBus,this.musicVolume*(narration ? .17 : 1)*(this.radioActive?0:1)],[this.effectsBus,this.effectsVolume*(narration ? .60 : 1)],[this.ambienceBus,this.ambienceVolume*(narration ? .25 : 1)]]) {
        bus.gain.cancelScheduledValues(now);
        if(value===0)bus.gain.setValueAtTime(0,now);
        else bus.gain.setTargetAtTime(value, now, .015);
      }
    }
  }

  // Attempt on page load, and retry directly during a trusted user gesture.
  // A blocked autoplay resume can remain pending, so never reuse it on a click.
  unlock() {
    if (!this.supported || this.hidden) return Promise.resolve(false);
    try {
      if (!this.context) {
        this.context = new AudioContextClass();
        this.musicBus = this.context.createGain();
        this.effectsBus = this.context.createGain();
        this.ambienceBus = this.context.createGain();
        this.ambienceBus.gain.value = this.ambienceVolume*(this.narrationActive ? .25 : 1);
        this.musicBus.gain.value = this.musicVolume*(this.narrationActive ? .17 : 1)*(this.radioActive?0:1);
        this.effectsBus.gain.value = this.effectsVolume*(this.narrationActive ? .60 : 1);
        const master = this.context.createGain();
        master.gain.value = .65;
        this.musicBus.connect(master);
        this.titleScore = new AdaptiveScore(this.context,this.musicBus);
        this.effectsBus.connect(master);
        this.ambienceBus.connect(master);
        master.connect(this.context.destination);
        void this.preloadDoorSounds();
      }
      if (this.context.state === "running") {
        this.unlocked = true;
        this.startScheduler();this.preloadDoorSounds();
        return Promise.resolve(true);
      }
      return this.context.resume().then(() => {
        if (this.hidden) {
          this.context.suspend().catch(() => {});
          return false;
        }
        this.unlocked = this.context.state === "running";
        if (this.unlocked){this.startScheduler();}
        return this.unlocked;
      }).catch(() => false);
    } catch (error) {
      console.warn("RPG audio unavailable.", error);
      return Promise.resolve(false);
    }
  }

  setHidden(hidden) {
    if(hidden){this.stopAnimalVoice();this.clearAmbientLayers();}
    this.hidden = hidden;
    if (hidden) {
      this.stopScheduler();
      if (this.context?.state === "running") this.context.suspend().catch(() => {});
    } else {
      // Also retry when a menu opened in a background tab becomes visible.
      this.unlock();
    }
  }

  startScheduler() {
    if (this.timer !== null || this.hidden) return;
    this.nextStepTime = Math.max(this.nextStepTime, this.context.currentTime + .045);
    this.schedule();
    this.timer = window.setInterval(() => this.schedule(), 70);
  }

  stopScheduler() {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
  }

  schedule() {
    if (this.hidden || this.context?.state !== "running") return;
    const now = this.context.currentTime;
    try{this.scheduleAmbience(now);this.scheduleAnimalIdle(now);}catch(error){if(now>(this.nextAudioWarning??0)){this.nextAudioWarning=now+10;console.warn("RPG ambience update",error);}}
    if(this.musicVolume===0||this.radioActive)return;
    if(this.soundscape==="title"||this.soundscape==="cosmic"||this.soundscape==="cosmicCombat"||this.soundscape==="combat"||this.soundscape==="boss"){
      this.titleScore?.update(this.soundscape);
      return; // Let the arranged battle and sky cues own the music bus.
    }
    this.titleScore?.fadeOut();
    // Recover gracefully after throttling rather than playing a burst of missed notes.
    if (this.nextStepTime < now) {
      const missed = Math.floor((now - this.nextStepTime) / STEP_SECONDS) + 1;
      this.step = (this.step + missed) % (VILLAGE_BARS.length * 8);
      this.nextStepTime += missed * STEP_SECONDS;
    }
    while (this.nextStepTime < now + SCHEDULE_AHEAD) {
      this.playMusicStep(this.step, this.nextStepTime);
      this.step = (this.step + 1) % (VILLAGE_BARS.length * 8);
      this.nextStepTime += STEP_SECONDS;
    }
  }

  playMusicStep(step, at) {
    if(this.soundscape!=="village"){this.adaptiveMusic(step,at);return;}
    const bar = VILLAGE_BARS[Math.floor(step / 8)];
    const slot = step % 8;
    const melody = bar.melody[slot];
    if (melody !== null) {
      // A soft bell/flute lead with a quieter upper harmonic.
      this.note(this.musicBus, melody, at, STEP_SECONDS * 1.7, .12, "sine", .035);
      this.note(this.musicBus, melody + 12, at, STEP_SECONDS * .75, .018, "sine", .012);
    }
    if (slot === 0 || slot === 4) {
      this.note(this.musicBus, bar.chord[0], at, STEP_SECONDS * 3.6, .095, "sine", .045);
    }
    const arp = [1,2,3,2,1,2,3,2];
    this.note(this.musicBus, bar.chord[arp[slot]], at, STEP_SECONDS * 1.4, .065, "triangle", .018);
    if (slot === 0) {
      for (const pitch of bar.chord.slice(1)) {
        this.note(this.musicBus, pitch, at, STEP_SECONDS * 7.8, .018, "sine", .23);
      }
    }
  }

  // Scene state drives the score and ambience independently of the volume controls.
  updateSoundscape(scene,player,weather,hostile=false,active=true){
    const outside=scene?.id==="outside"||scene?.id==="expedition"||scene?.balconyView;
    const encounter=encounterScoreMode(scene,hostile);
    const night=weather?.minutes!=null&&(weather.minutes%1440<360||weather.minutes%1440>=1200);
    const music=!active?"title":encounter??(scene?.dungeon||scene?.customMineFloor?"cave":outside?(night?"night":"village"):"interior");
    if(this.soundscape!==music){if(this.soundscape==="title")this.nextStepTime=(this.context?.currentTime??0)+.045;this.soundscape=music;this.step=0;}
    this.ambienceKind=!active?"none":scene?.dungeon||scene?.customMineFloor?"cave":outside?(/rain|storm/i.test(weather?.condition??"")?"rain":night?"night":"day"):"interior";
    this.setListener(scene,player,active);
    this.environmentWeather=weather;
  }
  scheduleAnimalIdle(now){
    const l=this.listener;if(!l||this.context?.state!=="running"||this.hidden||!this.ambienceVolume||now<this.nextCreature||this.animalVoice)return;
    const scene=l.scene;this.nextCreature=now+.65;
    const near=(scene.enemies??[]).filter(e=>!e.dummy&&e.hp>0&&this.animalKind(e)&&this.proximity(e)>0);
    for(const o of scene.objects??[]){if(!o.collected&&this.animalKind(o)){const source={...o,x:(o.x+.5)*scene.tileSize,y:(o.y+.5)*scene.tileSize};if(this.proximity(source)>0)near.push(source);}}
    const eligible=near.filter(e=>(this.animalCooldown.get(this.animalKind(e))??0)<=now);
    if(eligible.length){eligible.sort((a,b)=>this.proximity(b)-this.proximity(a));this.creatureSound(eligible[Math.floor(Math.random()*Math.min(3,eligible.length))],"idle");}
  }
  animalKind(e){const ids=[e?.monsterId,e?.def?.appearance,e?.type,e?.kind].map(v=>String(v??"").toLowerCase());return ["chicken","cow","horse"].find(kind=>ids.includes(kind))??null;}
  proximity(e){
    const l=this.listener;if(!l||!Number.isFinite(e?.x)||!Number.isFinite(e?.y)||!l.scene.tileSize)return 0;
    const d=Math.hypot(e.x-l.player.x,e.y-l.player.y)/l.scene.tileSize;
    const fade=Math.max(0,1-d/9);return fade;
  }
  setListener(scene,player,active=true){
    if(!active||!scene||!player){this.listener=null;this.stopAnimalVoice();this.clearAmbientLayers();return;}
    if(!this.listener||this.listener.scene.id!==scene.id){this.stopAnimalVoice();this.clearAmbientLayers();this.nextCreature=(this.context?.currentTime??0)+.25;this.animalCooldown.clear();this.nextLocationScan=0;}
    this.listener={scene,player};
    const voice=this.animalVoice;if(voice){const gain=this.proximity(voice.source);if(!gain||voice.source.hp<=0||this.hidden)this.stopAnimalVoice();else voice.gain.gain.setTargetAtTime(gain*.72,this.context.currentTime,.06);}
  }
  stopAnimalVoice(){const v=this.animalVoice;this.animalVoice=null;if(v){try{v.node.stop();}catch{}v.node.disconnect();v.gain.disconnect();}}
  loadAnimalBuffer(kind){
    if(this.animalBuffers.has(kind))return Promise.resolve(this.animalBuffers.get(kind));
    if(this.animalLoads.has(kind))return this.animalLoads.get(kind);
    const urls={chicken:"https://upload.wikimedia.org/wikipedia/commons/d/d6/Chickens_demanding_food.ogg",cow:"https://upload.wikimedia.org/wikipedia/commons/4/48/Mudchute_cow_1.ogg",horse:"https://upload.wikimedia.org/wikipedia/commons/d/db/Wiehern.ogg",waterfall:"https://upload.wikimedia.org/wikipedia/commons/5/5d/Water_fall.ogg",cavern:"https://upload.wikimedia.org/wikipedia/commons/d/d8/Water_drips_in_Treak_Cliff_Cavern%2C_Derbyshire.flac"};
    const task=fetch(urls[kind]).then(r=>{if(!r.ok)throw Error("Animal recording "+r.status);return r.arrayBuffer();}).then(data=>this.context.decodeAudioData(data)).then(buffer=>{this.animalBuffers.set(kind,buffer);return buffer;}).catch(error=>{console.warn("Animal recording unavailable",kind,error);return null;}).finally(()=>this.animalLoads.delete(kind));
    this.animalLoads.set(kind,task);return task;
  }
  playAnimalRecording(e,kind,event){
    const gain=this.proximity(e),now=this.context?.currentTime??0;if(!gain||this.hidden||!(event==="idle"?this.ambienceVolume:this.effectsVolume)||this.animalVoice)return;
    if(event==="idle"&&(this.animalCooldown.get(kind)??0)>now)return;
    const buffer=this.animalBuffers.get(kind);
    if(!buffer){this.animalCooldown.set(kind,now+4);this.loadAnimalBuffer(kind).then(b=>{if(b)this.animalCooldown.delete(kind);});return;}
    const node=this.context.createBufferSource(),level=this.context.createGain();node.buffer=buffer;level.gain.value=gain*.72;node.connect(level);level.connect(event==="idle"?this.ambienceBus:this.effectsBus);
    const duration=kind==="chicken"?Math.min(5,buffer.duration):buffer.duration;
    const offset=kind==="chicken"?Math.random()*Math.max(0,buffer.duration-duration):0;
    const voice={node,gain:level,source:e,event};this.animalVoice=voice;
    const gap=kind==="chicken"?.8+Math.random()*1.8:kind==="cow"?3+Math.random()*4:4+Math.random()*5;
    this.animalCooldown.set(kind,now+duration+gap);
    node.onended=()=>{if(this.animalVoice===voice)this.animalVoice=null;node.disconnect();level.disconnect();};
    node.start(now,offset,duration);
  }

  adaptiveMusic(step,at){
    const mode=this.soundscape,dark=mode==="cave";
    const chords=dark?[[38,45,50,53],[34,41,46,50],[36,43,48,51],[33,40,45,48]]:[[48,55,60,64],[45,52,57,60],[41,48,53,57],[43,50,55,59]];
    const chord=chords[Math.floor(step/8)%4],slot=step%8,bus=this.musicBus;
    if(slot===0){this.note(bus,chord[0],at,STEP_SECONDS*3.7,.065,"sine",.04);for(const n of chord.slice(1))this.note(bus,n,at,STEP_SECONDS*3.8,.035,"sine",.10);}
    if(slot%2===0)this.note(bus,chord[1+slot%3],at,STEP_SECONDS*.85,.043,"triangle",.025);
  }
  clearAmbientLayers(){
    for(const layer of this.ambientLayers.values()){try{layer.node.stop();}catch{}layer.node.disconnect();layer.filter?.disconnect();layer.gain.disconnect();}
    this.ambientLayers.clear();this.locationTargets={};this.nextLocationScan=0;
  }
  scanLocation(){
    const l=this.listener;if(!l)return {};const w=l.scene,p=l.player,t=w.tileSize||32,x=p.x/t,z=p.y/t;
    const outside=w.id==="outside"||w.id==="expedition"||w.balconyView, cave=!!(w.dungeon||w.mine||w.customMineFloor||w.deepMineFloor),weather=this.environmentWeather??{},night=weather.minutes!=null&&(weather.minutes%1440<360||weather.minutes%1440>=1200),rain=/rain|storm|shower/i.test(weather.condition??"");
    const id=String(w.id??"")+" "+String(w.name??"")+" "+String(w.areaAt?.(Math.floor(x),Math.floor(z))?.name??"");
    const out=cave?{caveAir:.30,cavern:.25}:outside?{wind:.26,[night?"night":"day"]:.16}: {room:.10};
    if(outside&&/forest|wood|grove|willow|fern/i.test(id))out.forest=.075;
    if(outside&&/mountain|peak|highland/i.test(id))out.wind=.24;
    if(/forge|blacksmith|sawmill/i.test(id)&&!outside)out.workshop=.055;
    if(outside&&rain)out.rain=.32;
    let still=0,stream=0,fall=0,sea=0;
    const heightAt=(a,b)=>w.roomTerrain?roomWaterHeight(w,a,b):null;
    for(let dz=-9;dz<=9;dz++)for(let dx=-9;dx<=9;dx++){
      const a=Math.floor(x)+dx+.5,b=Math.floor(z)+dz+.5,dist=Math.hypot(a-x,b-z),gain=Math.max(0,1-dist/9);if(!gain)continue;
      const sample=w.waterModel?.sample(a,b),h=heightAt(a,b),wet=h!==null||sample?.edge>=0||w.tiles?.[Math.floor(b)]?.[Math.floor(a)]==="W";
      if(!wet)continue;
      const surface=h??(sample?.edge>=0?sample.height:null);
      if(sample?.ocean&&h===null){sea=Math.max(sea,gain);continue;}
      let cascade=false;
      if(Number.isFinite(surface)&&(h!==null||(sample?.speed??0)>1.1)){
        for(const [i,j] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){
          const other=w.waterModel?.sample(a+i,b+j),room=heightAt(a+i,b+j);
          const next=room??(other?.edge>=0&&!other.ocean?other.height:null);
          if(Number.isFinite(next)&&Math.abs(surface-next)>.12){cascade=true;break;}
        }
      }
      if(cascade){fall=Math.max(fall,gain);continue;}
      if(h===null&&(sample?.stream||(sample?.speed??0)>.25))stream=Math.max(stream,gain);
      else still=Math.max(still,gain);
    }
    if(still)out.pond=still*.035;
    if(stream)out.stream=stream*.11;
    if(sea)out.shore=sea*.13;
    if(fall){out.waterfall=fall*.42;out.fallsNoise=fall*.15;}
    // Only actual animals emit animal voices; no continuous chicken loop.
    return out;
  }
  ambientNoiseBuffer(){
    if(this.ambientNoise)return this.ambientNoise;
    const rate=this.context.sampleRate,n=rate*12,buffer=this.context.createBuffer(1,n,rate),data=buffer.getChannelData(0);let brown=0;
    for(let i=0;i<n;i++){const white=Math.random()*2-1;brown=(brown+.035*white)/1.035;data[i]=white*.55+brown*1.5;}
    this.ambientNoise=this.seamlessBuffer(buffer);return this.ambientNoise;
  }
  seamlessBuffer(source){
    // Overlap the tail and head once, then let the audio engine loop without a JS timer.
    const n=source.length,fade=Math.min(Math.floor(source.sampleRate*.65),Math.floor(n/4));
    if(fade<2)return source;
    const result=this.context.createBuffer(source.numberOfChannels,n-fade,source.sampleRate);
    for(let ch=0;ch<source.numberOfChannels;ch++){const input=source.getChannelData(ch),out=result.getChannelData(ch);for(let i=0;i<fade;i++){const t=i/(fade-1);out[i]=input[n-fade+i]*(1-t)+input[i]*t;}out.set(input.subarray(fade,n-fade),fade);}
    return result;
  }
  ensureAmbientLayer(kind){
    if(this.ambientLayers.has(kind))return this.ambientLayers.get(kind);
    const recording=["waterfall","cavern","chicken"].includes(kind);let buffer;
    if(recording){buffer=this.loopBuffers.get(kind);if(!buffer&&this.animalBuffers.has(kind)){buffer=this.seamlessBuffer(this.animalBuffers.get(kind));this.loopBuffers.set(kind,buffer);}}
    else buffer=this.ambientNoiseBuffer();
    if(!buffer){if((this.ambientRetry.get(kind)??0)<=this.context.currentTime){this.ambientRetry.set(kind,this.context.currentTime+20);this.loadAnimalBuffer(kind);}return null;}
    const node=this.context.createBufferSource(),gain=this.context.createGain();node.buffer=buffer;node.loop=true;gain.gain.value=0;let filter=null;
    if(recording)node.connect(gain);else{const bands={wind:[230,.65],day:[1050,.55],night:[1800,1.1],forest:[650,.85],rain:[1900,.8],caveAir:[145,.8],room:[240,.7],workshop:[340,.8],pond:[190,.8],stream:[560,.9],shore:[360,.7],fallsNoise:[1200,.65]};const [f,q]=bands[kind]??[500,.8];filter=this.context.createBiquadFilter();filter.type="bandpass";filter.frequency.value=f;filter.Q.value=q;node.connect(filter);filter.connect(gain);}
    gain.connect(this.ambienceBus);node.start(this.context.currentTime,Math.random()*Math.max(0,buffer.duration-.1));
    const layer={node,gain,filter,target:0};this.ambientLayers.set(kind,layer);return layer;
  }
  scheduleAmbience(now){
    if(!this.listener){if(this.ambientLayers.size)this.clearAmbientLayers();return;}
    // Muting only changes the bus, never tears down its loops.
    if(now<this.nextLocationScan)return;this.nextLocationScan=now+.4;
    const targets=this.scanLocation();this.locationTargets=targets;
    const scene=this.listener?.scene;
    if((scene?.arcade||scene?.arcadeBar||scene?.lounge||/arcade|lounge|bowling|range/i.test(scene?.id??""))&&this.ambienceVolume&&this.musicVolume&&now>(this.nextArcadeAmbient??0)){
      this.nextArcadeAmbient=now+1.1+Math.random()*2.8;
      const phrase=[60,64,67,72,76,79,84],n=phrase[Math.floor(Math.random()*phrase.length)];
      this.note(this.musicBus,n,now+.01,.13,.022,"triangle",.01);
      this.note(this.musicBus,n+7,now+.13,.17,.014,"sine",.012);
    }
    for(const [kind,target] of Object.entries(targets)){const layer=this.ensureAmbientLayer(kind);if(layer){if(Math.abs(target-layer.target)>.005||layer.target===0){layer.gain.gain.setTargetAtTime(target,now,.32);layer.target=target;}layer.silentSince=null;}}
    for(const [kind,layer] of this.ambientLayers){if(targets[kind]>0)continue;if(layer.target!==0){layer.gain.gain.setTargetAtTime(0,now,.38);layer.target=0;}layer.silentSince??=now;if(now-layer.silentSince>12){try{layer.node.stop();}catch{}layer.node.disconnect();layer.filter?.disconnect();layer.gain.disconnect();this.ambientLayers.delete(kind);}}
  }
  creatureSound(e,event="idle",volume=1){
    if(this.hidden||this.context?.state!=="running")return;
    const kind=this.animalKind(e);if(kind){if(event!=="death")this.playAnimalRecording(e,kind,event);return;}
    // Do not emit generic idle grunts or beeps for monsters without recordings.
    const gain=this.proximity(e);if(event==="idle"||!gain||!this.effectsVolume)return;
    const now=this.context.currentTime;if((this.creatureCooldown.get(e)??0)>now)return;this.creatureCooldown.set(e,now+.65);
    volume*=gain;
    const id=[e.modelId,e.monsterId,e.def?.appearance,e.def?.name,e.type].join(" ").toLowerCase(),at=this.context.currentTime+.005,v=Math.max(.05,Math.min(1,volume))*(event==="idle"?.4:1),boss=e.boss?0.73:1;
    const noise=(offset,d,f,q,a,type="bandpass")=>this.woodNoise(at+offset,d,f*boss,q,a*v,type);
    const tone=(n,offset,d,a,w="sine")=>this.note(this.effectsBus,n+(e.boss?-5:0),at+offset,d,a*v,w,.008);
    if(/bat/.test(id)){noise(0,.16,3800,1.5,.10);noise(.08,.12,2600,2,.055);}
    else if(/rat|mouse|mole/.test(id)){tone(92,0,.12,.12,"triangle");tone(96,.08,.10,.065);noise(0,.11,2300,2,.09);}
    else if(/spider|beetle|insect/.test(id)){for(let i=0;i<4;i++)noise(i*.045,.04,3100+i*450,2,.14);}
    else if(/slime/.test(id)){noise(0,.19,460,2.4,.20);tone(46,.02,.24,.12);}
    else if(/knight|golem|construct|sentinel|guardian|warden/.test(id)){noise(0,.22,2100,3,.17);noise(.06,.13,420,1.2,.20);tone(43,0,.28,.11,"triangle");}
    else if(/wraith|wisp|spirit|mage|shade|choir/.test(id)){noise(0,.58,950,.9,.13);tone(55,0,.52,.085);tone(61,.14,.42,.05);}
    else if(/dragon|hydra|leviathan|revenant|brute/.test(id)){noise(0,.7,240,.9,.3,"lowpass");tone(31,0,.64,.13,"triangle");noise(.15,.28,900,1.4,.13);}

    else {noise(0,.28,620,1.3,.19);tone(45,0,.26,.10,"triangle");}
  }

  preloadDoorSounds(){
    if(this.doorLoad)return this.doorLoad;
    const ctx=this.context;this.doorClips??=new Map();
    this.doorLoad=Promise.all(Object.entries(DOOR_RECORDINGS).map(async([name,encoded])=>{
      try{const bytes=Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0));const buffer=await ctx.decodeAudioData(bytes.buffer);this.doorClips.set(name,buffer);}
      catch(error){console.warn("Door recording could not be decoded",name,error);}
    }));return this.doorLoad;
  }
  playDoor(name,at){
    const play=()=>{
      if(this.hidden||this.context?.state!=="running"||!this.effectsVolume)return;
      const clip=this.doorClips?.get(name);if(!clip)return;
      const node=this.context.createBufferSource(),gain=this.context.createGain();
      node.buffer=clip;gain.gain.value=.9;node.connect(gain);gain.connect(this.effectsBus);
      node.onended=()=>{node.disconnect();gain.disconnect();};node.start(Math.max(at,this.context.currentTime));
    };
    if(this.doorClips?.has(name))play();else this.preloadDoorSounds().then(()=>{if(this.context.currentTime-at<.35)play();});
  }
  // Available to future game screens as well as the home menu.
  playChatPing({mentioned=false}={}) {
    // Never start audio or wait for autoplay here; gameplay already unlocks it.
    if (this.hidden || document.hidden || !this.unlocked || this.context?.state !== "running" || !this.effectsBus || !this.effectsVolume) return false;
    const now=this.context.currentTime;
    if (now-(this.lastChatPing??-Infinity)<.45 ||
        now-(mentioned?this.lastMentionPing??-Infinity:this.lastChatPing??-Infinity)<(mentioned?1.25:2.1)) return false;
    this.lastChatPing=now;
    if(mentioned)this.lastMentionPing=now;
    const at=now+.008;
    this.note(this.effectsBus,mentioned?84:79,at,.16,mentioned?.36:.21,"triangle",.008);
    this.note(this.effectsBus,mentioned?91:84,at+.10,mentioned?.30:.22,mentioned?.42:.24,"triangle",.009);
    return true;
  }

  playEffect(name) {
    if (this.hidden || this.context?.state !== "running" || this.effectsVolume === 0) return;
    if(name.startsWith("arcade-")){
      const at=this.context.currentTime+.005,kind=name.slice(7),tone=(n,i=0,d=.12,a=.09)=>this.note(this.effectsBus,n,at+i*.075,d,a,"triangle",.004);
      if(kind==="pins"){for(let i=0;i<5;i++){this.woodThump(at+i*.043,130+i*31,.13,.19);this.woodNoise(at+i*.038,.08,1100+i*130,1.4,.14);}}
      else if(kind==="clack"||kind==="cue"||kind==="rail"||kind==="dart"){this.woodNoise(at,.04,kind==="dart"?1800:3200,2,.22);this.woodThump(at,kind==="rail"?110:220,.07,.16);}
      else if(kind==="roll"||kind==="pocket"){this.woodNoise(at,.24,kind==="roll"?360:750,1.1,.17);this.woodThump(at+.08,90,.15,.18);}
      else if(kind==="coin"){tone(92);tone(96,1,.11,.05);}
      else if(kind==="throw"){this.woodNoise(at,.10,2300,1.4,.12);}
      else if(kind==="spin"){for(let i=0;i<8;i++)tone(64+i%3,i,.06,.045);}
      else if(kind==="lose"){[67,61,55].forEach((n,i)=>tone(n,i));}
      else if(kind==="start"||kind==="end"||kind==="score"){(kind==="score"?[79,84]:kind==="start"?[60,67,72]:[72,76,79,84]).forEach((n,i)=>tone(n,i,.18));}
      else tone(76,0,.08,.06);return;
    }
    if (name === "chop" || name === "tree-fall") {
      this.woodcut(name === "tree-fall");
      return;
    }
    if(name==="mine"||name==="rock-break"){this.mineSound(name==="rock-break");return;}
    if(name==="deep-whisper"){const at=this.context.currentTime+.005;this.woodNoise(at,2.2,420,.7,.24,"bandpass");for(const [i,n] of [38,37,31].entries())this.note(this.effectsBus,n,at+i*.23,1.6,.055,"sine",.15);return;}
    if(name==="sonic-charge"){const at=this.context.currentTime+.005;for(let i=0;i<8;i++)this.woodNoise(at+i*.32,.36,850+i*180,2,.12,"bandpass");return;}
    if(name==="sonic-wave"||name==="sonic-blast"){const at=this.context.currentTime+.005,blast=name==="sonic-blast";this.woodNoise(at,blast?.65:.32,blast?1000:1800,2,blast?.38:.19,"bandpass");this.woodThump(at,blast?85:160,blast?.36:.16,blast?.35:.18);return;}
    if(name==="boss-gate-slam"){const at=this.context.currentTime+.005;this.woodNoise(at,.35,550,.9,.30,"lowpass");this.woodThump(at+.43,65,.48,.55);this.woodNoise(at+.43,.14,1800,1.5,.30,"bandpass");this.woodThump(at+.49,110,.23,.22);return;}
    if(name==="boss-emerge"){const at=this.context.currentTime+.005;this.woodNoise(at,1.5,220,.7,.38,"lowpass");this.woodNoise(at+.25,.95,800,1.2,.16,"bandpass");this.woodThump(at+1.2,72,.48,.35);return;}
    if(name==="deep-gate-open"){const at=this.context.currentTime+.005;this.woodThump(at,130,.18,.30);this.woodNoise(at,.10,2800,2,.20,"bandpass");this.woodNoise(at+.10,1.02,350,.85,.35,"lowpass");this.woodNoise(at+.13,.94,1050,1.4,.16,"bandpass");for(let i=0;i<5;i++)this.woodThump(at+.15+i*.16,70+i*8,.18,.12);this.woodThump(at+1.09,90,.25,.32);this.woodNoise(at+1.10,.08,2100,1.6,.14,"bandpass");return;}
    if(name==="mine-roar"){const at=this.context.currentTime+.005;this.woodNoise(at,.65,480,.8,.48,"lowpass");this.woodThump(at,65,.65,.48);this.woodNoise(at+.08,.45,1300,1,.25,"bandpass");return;}
    if(name==="level-up"){const at=this.context.currentTime+.01;for(const [i,pitch] of [72,76,79,84,88].entries())this.note(this.effectsBus,pitch,at+i*.095,.26,.13,"triangle",.008);return;}
    if(name==="quest-complete"){this.questFanfare();return;}
    if(name==="anvil-strike"){const at=this.context.currentTime+.005;this.woodNoise(at,.055,4300,3,.28,"bandpass");for(const [pitch,length] of [[84,.32],[95,.20],[101,.13]])this.note(this.effectsBus,pitch,at,length,.09,"triangle",.004);return;}
    const atFx=this.context.currentTime+.005;
    if(name==="door-open"||name==="door-close"||name==="iron-door-open"||name==="iron-door-close"){this.playDoor(name,atFx);return;}
    if(name==="barrel-open"){this.woodNoise(atFx,.16,360,.8,.22,"bandpass");this.woodThump(atFx+.035,100,.14,.22);return;}
    if(name==="construction-hammer"){const v=.9+Math.random()*.2;this.woodThump(atFx,190*v,.13,.32);this.woodNoise(atFx,.045,2600*v,1.5,.30,"bandpass");this.woodNoise(atFx,.025,5200*v,2,.13,"highpass");return;}
    if(name==="construction-stage"){this.woodThump(atFx,105,.18,.22);[67,72,76].forEach((n,i)=>this.note(this.effectsBus,n,atFx+.05+i*.09,.19,.09,"triangle",.008));return;}
    if(name==="construction-complete"){this.questFanfare();return;}
    if(name==="swing"||name==="miss"){this.woodNoise(atFx,.095,2200,1,.16,"bandpass");return;}
    if(name==="hit"||name==="hurt"){this.woodNoise(atFx,.055,1300,1.2,.24,"bandpass");this.woodThump(atFx, name==="hurt"?100:160,.12,.25);return;}
    if(name==="monster-death"){this.woodNoise(atFx,.16,950,.8,.22,"lowpass");this.woodThump(atFx,125,.24,.24);return;}
    if(name==="rat-death"||name==="rat-squeak"){this.ratVoice(name==="rat-death");return;}
    if(name==="player-death"){this.woodThump(atFx,95,.36,.27);for(const [pitch,offset,duration] of [[60,0,.35],[56,.25,.36],[53,.5,.45],[48,.8,.65]])this.note(this.effectsBus,pitch,atFx+offset,duration,.12,"triangle",.02);return;}
    if(name==="key"||name==="unlock"||name==="lamp"){const notes=name==="lamp"?[72,76,79,84]:name==="unlock"?[55,67]:[79,86];notes.forEach((pitch,i)=>this.note(this.effectsBus,pitch,atFx+i*.09,.18,.11,"triangle",.008));return;}
    if(name==="step"){this.woodNoise(atFx,.035,560,1,.055,"lowpass");return;}
    const effect = EFFECTS[name];
    if (!effect) return;
    const at = this.context.currentTime + .005;
    for (const [pitch, offset, length] of effect) {
      this.note(this.effectsBus, pitch, at + offset, length, .19, "triangle", .008);
      this.note(this.effectsBus, pitch + 12, at + offset, length * .65, .025, "sine", .008);
    }
  }

  // Original celebratory fanfare: ascending bells, warm brass-like harmony and a final chord.
  questFanfare(){
    const at=this.context.currentTime+.01,bus=this.effectsBus;
    const melody=[[72,0,.20],[76,.16,.20],[79,.32,.20],[84,.48,.29],[83,.76,.18],[84,.94,.65]];
    for(const [pitch,offset,length] of melody){
      this.note(bus,pitch,at+offset,length,.14,"triangle",.015);
      this.note(bus,pitch+12,at+offset,length*.75,.035,"sine",.01);
    }
    for(const [notes,offset,length] of [[[48,55,64],0,.46],[[53,60,69],.48,.42],[[55,62,71],.76,.22],[[48,60,64,67,72],.94,.76]]){
      for(const pitch of notes)this.note(bus,pitch,at+offset,length,.055,"triangle",.025);
    }
    for(const [pitch,offset] of [[91,1.02],[96,1.15],[100,1.28]])this.note(bus,pitch,at+offset,.35,.025,"sine",.008);
  }

  // Short filtered noise bursts and a damped wooden resonance, not musical notes.
  // Every swing has an axe impact; the last also has a crack and falling branches.
  mineSound(broken){
    const at=this.context.currentTime+.005,v=.9+Math.random()*.2;
    this.woodNoise(at,.055,3300*v,1.8,.45,"bandpass");this.woodThump(at,620*v,.12,.25);
    if(broken){this.woodNoise(at+.07,.18,1300,1,.4,"bandpass");this.woodNoise(at+.16,.12,4400,1.5,.2,"bandpass");this.woodThump(at+.09,110,.18,.22);}
  }
  woodcut(felled) {
    const at = this.context.currentTime + .005;
    const variation = .90 + Math.random() * .20;
    this.woodNoise(at, .105, 920 * variation, .85, .45, "bandpass");
    this.woodNoise(at, .035, 2700 * variation, .65, .24, "highpass");
    this.woodThump(at, 165 * variation, .16, .36);
    if (felled) {
      this.woodNoise(at + .11, .20, 1500, .8, .33, "bandpass");
      this.woodNoise(at + .24, .34, 700, .7, .26, "lowpass");
      this.woodNoise(at + .40, .22, 1900, .7, .16, "bandpass");
      this.woodThump(at + .48, 78, .25, .42);
    }
  }

  woodNoise(at, duration, frequency, q, volume, type, bus = this.effectsBus) {
    const ctx = this.context;
    const length = Math.ceil(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + .003);
    gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
    source.start(at);
  }

  ratVoice(death){
    const ctx=this.context,at=ctx.currentTime+.005,d=death?.48:.13;
    const osc=ctx.createOscillator(),gain=ctx.createGain(),vibrato=ctx.createOscillator(),depth=ctx.createGain(),filter=ctx.createBiquadFilter();
    osc.type="sawtooth";vibrato.frequency.value=death?43:32;depth.gain.value=death?210:110;vibrato.connect(depth);depth.connect(osc.frequency);
    const f=death?1850:2400;osc.frequency.setValueAtTime(f,at);osc.frequency.exponentialRampToValueAtTime(f*1.35,at+.035);osc.frequency.exponentialRampToValueAtTime(f*.48,at+d);
    filter.type="bandpass";filter.frequency.value=2600;filter.Q.value=1.6;
    gain.gain.setValueAtTime(.001,at);gain.gain.exponentialRampToValueAtTime(death?.40:.10,at+.018);gain.gain.exponentialRampToValueAtTime(.001,at+d);
    osc.connect(filter);filter.connect(gain);gain.connect(this.effectsBus);osc.start(at);vibrato.start(at);osc.stop(at+d+.01);vibrato.stop(at+d+.01);
    osc.onended=()=>{osc.disconnect();vibrato.disconnect();depth.disconnect();filter.disconnect();gain.disconnect();};
    if(death){this.woodNoise(at,.24,3400,1.2,.17,"bandpass");this.woodThump(at+.25,100,.18,.18);}
  }
  woodThump(at, frequency, duration, volume) {
    const ctx = this.context;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(frequency, at);
    osc.frequency.exponentialRampToValueAtTime(frequency * .58, at + duration);
    gain.gain.setValueAtTime(.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + .004);
    gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    osc.connect(gain);
    gain.connect(this.effectsBus);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    osc.start(at);
    osc.stop(at + duration + .01);
  }

  note(bus, pitch, at, duration, loudness, waveform, attack) {
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = waveform;
    oscillator.frequency.value = MIDI_HZ(pitch);
    envelope.gain.setValueAtTime(.0001, at);
    envelope.gain.exponentialRampToValueAtTime(loudness, at + attack);
    envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
    oscillator.connect(envelope);
    envelope.connect(bus);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
    oscillator.start(at);
    oscillator.stop(at + duration + .02);
  }
}
