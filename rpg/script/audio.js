// Reusable Web Audio engine. No third-party files or dependencies.
import { VILLAGE_TEMPO, VILLAGE_BARS } from "./village-music.js";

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
    this.musicVolume = .55;
    this.effectsVolume = .70;
    this.step = 0;
    this.nextStepTime = 0;
    this.timer = null;
    this.hidden = document.hidden;
    this.unlocked = false;
    this.supported = Boolean(AudioContextClass);
  }

  setVolumes(music, effects) {
    this.musicVolume = Math.max(0, Math.min(1, music));
    this.effectsVolume = Math.max(0, Math.min(1, effects));
    if (this.context) {
      const now = this.context.currentTime;
      for (const [bus, value] of [[this.musicBus,this.musicVolume],[this.effectsBus,this.effectsVolume]]) {
        bus.gain.cancelScheduledValues(now);
        bus.gain.setTargetAtTime(value, now, .015);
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
        this.musicBus.gain.value = this.musicVolume;
        this.effectsBus.gain.value = this.effectsVolume;
        const master = this.context.createGain();
        master.gain.value = .65;
        this.musicBus.connect(master);
        this.effectsBus.connect(master);
        master.connect(this.context.destination);
      }
      if (this.context.state === "running") {
        this.unlocked = true;
        this.startScheduler();
        return Promise.resolve(true);
      }
      return this.context.resume().then(() => {
        if (this.hidden) {
          this.context.suspend().catch(() => {});
          return false;
        }
        this.unlocked = this.context.state === "running";
        if (this.unlocked) this.startScheduler();
        return this.unlocked;
      }).catch(() => false);
    } catch (error) {
      console.warn("RPG audio unavailable.", error);
      return Promise.resolve(false);
    }
  }

  setHidden(hidden) {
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

  // Available to future game screens as well as the home menu.
  playEffect(name) {
    if (this.hidden || this.context?.state !== "running" || this.effectsVolume === 0) return;
    if (name === "chop" || name === "tree-fall") {
      this.woodcut(name === "tree-fall");
      return;
    }
    if(name==="mine"||name==="rock-break"){this.mineSound(name==="rock-break");return;}
    if(name==="deep-whisper"){const at=this.context.currentTime+.005;this.woodNoise(at,2.2,420,.7,.24,"bandpass");for(const [i,n] of [38,37,31].entries())this.note(this.effectsBus,n,at+i*.23,1.6,.055,"sine",.15);return;}
    if(name==="mine-roar"){const at=this.context.currentTime+.005;this.woodNoise(at,.65,480,.8,.48,"lowpass");this.woodThump(at,65,.65,.48);this.woodNoise(at+.08,.45,1300,1,.25,"bandpass");return;}
    if(name==="level-up"){const at=this.context.currentTime+.01;for(const [i,pitch] of [72,76,79,84,88].entries())this.note(this.effectsBus,pitch,at+i*.095,.26,.13,"triangle",.008);return;}
    if(name==="quest-complete"){this.questFanfare();return;}
    if(name==="anvil-strike"){const at=this.context.currentTime+.005;this.woodNoise(at,.055,4300,3,.28,"bandpass");for(const [pitch,length] of [[84,.32],[95,.20],[101,.13]])this.note(this.effectsBus,pitch,at,length,.09,"triangle",.004);return;}
    const atFx=this.context.currentTime+.005;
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

  woodNoise(at, duration, frequency, q, volume, type) {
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
    gain.connect(this.effectsBus);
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
