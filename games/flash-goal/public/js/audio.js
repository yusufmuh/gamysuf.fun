/* Suara dibuat langsung dengan Web Audio (tanpa berkas besar), kecuali jingle
   Bpedia untuk layar hadiah. Mengikuti tombol suara di game bar Gamysuf
   lewat event gamysuf:audio dan gamysuf:audio-query. */
const KEY='flash-goal-muted';

export class Sound{
 constructor(){
  this.ctx=null;this.master=null;this.noise=null;
  try{this.muted=localStorage.getItem(KEY)==='1';}catch{this.muted=false;}
  this.jingle=new Audio(new URL('../assets/audio/bpedia-jingle.mp3',import.meta.url).href);
  this.jingle.preload='none';this.jingle.volume=0.55;
  window.addEventListener('gamysuf:audio',event=>this.setMuted(Boolean(event.detail?.muted),false));
  window.addEventListener('gamysuf:audio-query',()=>this.announce());
 }

 announce(){window.dispatchEvent(new CustomEvent('gamysuf:audio-state',{detail:{muted:this.muted}}));}

 setMuted(muted,announce=true){
  this.muted=muted;
  try{localStorage.setItem(KEY,muted?'1':'0');}catch{/* Pilihan suara opsional. */}
  if(this.master)this.master.gain.value=muted?0:0.8;
  if(muted)this.jingle.pause();
  if(announce)this.announce();
  return muted;
 }

 /* Browser hanya mengizinkan suara setelah sentuhan pertama. */
 unlock(){
  if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return;}
  const Ctx=window.AudioContext||window.webkitAudioContext;
  if(!Ctx)return;
  this.ctx=new Ctx();
  this.master=this.ctx.createGain();this.master.gain.value=this.muted?0:0.8;this.master.connect(this.ctx.destination);
  const length=this.ctx.sampleRate*2;
  this.noise=this.ctx.createBuffer(1,length,this.ctx.sampleRate);
  const data=this.noise.getChannelData(0);
  for(let i=0;i<length;i++)data[i]=Math.random()*2-1;
 }

 tone(freq,{type='sine',at=0,dur=0.2,gain=0.3,to=null}={}){
  if(!this.ctx||this.muted)return;
  const t=this.ctx.currentTime+at;
  const osc=this.ctx.createOscillator(),amp=this.ctx.createGain();
  osc.type=type;osc.frequency.setValueAtTime(freq,t);
  if(to)osc.frequency.exponentialRampToValueAtTime(to,t+dur);
  amp.gain.setValueAtTime(0.0001,t);amp.gain.exponentialRampToValueAtTime(gain,t+0.01);amp.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  osc.connect(amp).connect(this.master);osc.start(t);osc.stop(t+dur+0.05);
 }

 hiss({at=0,dur=1,gain=0.2,freq=900,q=0.6,attack=0.15}={}){
  if(!this.ctx||this.muted)return;
  const t=this.ctx.currentTime+at;
  const src=this.ctx.createBufferSource();src.buffer=this.noise;src.loop=true;
  const filter=this.ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=q;
  const amp=this.ctx.createGain();
  amp.gain.setValueAtTime(0.0001,t);amp.gain.exponentialRampToValueAtTime(gain,t+attack);amp.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  src.connect(filter).connect(amp).connect(this.master);src.start(t);src.stop(t+dur+0.1);
 }

 whistle(){this.tone(2350,{type:'square',dur:0.12,gain:0.08});this.tone(2350,{type:'square',at:0.16,dur:0.42,gain:0.08});}
 kick(power=0.6){this.tone(140,{dur:0.18,gain:0.5+power*0.3,to:45});this.hiss({dur:0.08,gain:0.25,freq:2400,q:1,attack:0.005});}
 tick(){this.tone(1320,{type:'triangle',dur:0.05,gain:0.05});}
 zap(){this.tone(880,{type:'sawtooth',dur:0.12,gain:0.05,to:1760});}
 goal(flash){
  this.hiss({dur:2.6,gain:0.32,freq:1100,q:0.4,attack:0.25});
  this.hiss({dur:2.2,gain:0.18,freq:450,q:0.5,attack:0.2});
  [523,659,784,1047].forEach((f,i)=>this.tone(f,{type:'triangle',at:i*0.09,dur:0.3,gain:0.16}));
  if(flash)[1319,1568,2093].forEach((f,i)=>this.tone(f,{type:'square',at:0.4+i*0.08,dur:0.25,gain:0.06}));
 }
 save(){this.tone(110,{dur:0.16,gain:0.4,to:70});this.hiss({at:0.05,dur:1.2,gain:0.16,freq:380,q:0.7,attack:0.3});}
 post(){this.tone(1180,{type:'triangle',dur:0.6,gain:0.18,to:1100});this.tone(1770,{type:'sine',dur:0.4,gain:0.08});}
 miss(){this.tone(330,{type:'triangle',dur:0.35,gain:0.12,to:180});}
 win(){if(this.muted)return;try{this.jingle.currentTime=0;this.jingle.play().catch(()=>{});}catch{/* Jingle opsional. */}}
}
