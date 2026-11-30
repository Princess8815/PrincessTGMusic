// Shared recorded speech bank. Call speak from a user gesture to unlock audio.
const indexURL = new URL('../audio/voice-bank/commander.json', import.meta.url);
let context, bankPromise, queue = Promise.resolve(), generation = 0;
const active = new Set();
async function load() {
  if (!bankPromise) bankPromise = (async () => {
    const response = await fetch(indexURL);
    if (!response.ok) throw new Error('Voice index unavailable');
    const index = await response.json();
    const audio = await fetch(new URL(index.audio, indexURL));
    if (!audio.ok) throw new Error('Voice recording unavailable');
    const buffer = await context.decodeAudioData(await audio.arrayBuffer());
    return { index, buffer };
  })().catch(error => { bankPromise = null; throw error; });
  return bankPromise;
}
const numbers = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen'];
const letters = ['alpha','bravo','charlie','delta','echo','foxtrot','golf','hotel','india','juliet'];
function tokenize(text, segments) {
  const normalized = text.toLowerCase().replace(/\b([a-j])\s*(1[0-4]|[1-9])\b/g, (_,l,n) => `${letters[l.charCodeAt(0)-97]} ${numbers[+n]}`).replace(/\b(1[0-4]|[1-9])\b/g, (_,n)=>numbers[+n]).replace(/[^a-z0-9\s]/g,' ').trim();
  if(normalized==='miss'&&segments['miss at'])return ['miss'];
  const words = normalized.split(/\s+/), keys = Object.keys(segments).sort((a,b)=>b.split(' ').length-a.split(' ').length);
  const result=[];
  for(let i=0;i<words.length;) {
    const key=keys.find(k=>words.slice(i,i+k.split(' ').length).join(' ')===k);
    if(!key) throw new Error(`Missing voice vocabulary: ${words[i]}`);
    result.push(key); i+=key.split(' ').length;
  }
  return result;
}
export function speak(text, { rate=1, volume=1, gap=0.045 }={}) {
  if (!Number.isFinite(rate)||rate<0.5||rate>2||!Number.isFinite(volume)||volume<0||volume>1||!Number.isFinite(gap)||gap<0||gap>2) return Promise.reject(new RangeError('Invalid voice settings'));
  context ||= new (window.AudioContext || window.webkitAudioContext)();
  const resume = context.resume(), token=generation;
  const task=queue.catch(()=>{}).then(async()=>{
    await resume; const {index,buffer}=await load(); if(token!==generation)return;
    const keys=tokenize(text,index.segments); let when=context.currentTime+0.025;
    const done=[];
    for(const key of keys){
      const [start,end]=key==='miss'? [index.segments['miss at'][0],Math.min(index.segments['miss at'][0]+0.42,index.segments['miss at'][1])]:index.segments[key], length=Math.min(end,buffer.duration)-start;
      if(length<=0)throw new Error('Invalid segment: '+key);
      const source=context.createBufferSource(), gain=context.createGain();
      source.buffer=buffer; source.playbackRate.value=rate; gain.gain.value=volume;
      source.connect(gain); gain.connect(context.destination); active.add(source);
      done.push(new Promise(resolve=>{source.onended=()=>{active.delete(source);source.disconnect();gain.disconnect();resolve();};}));
      source.start(when,start,length); when+=length/rate+gap;
    }
    await Promise.all(done);
  });
  queue=task; return task;
}
export function stop(){generation++;for(const source of active){try{source.stop();}catch{}}active.clear();queue=Promise.resolve();}
export const PTGVoice={speak,stop};
