/* Suara BIPY FLASH GOAL!
   - Efek (peluit, tendangan, tiang) dibuat langsung dengan Web Audio.
   - Penonton: dengung tribun, sorakan, "ooh" dan tepuk tangan dari noise
     yang disaring, jadi tidak perlu berkas besar.
   - Musik: Bpedia Festival BGM, otomatis mengecil saat MC berbicara.
   - Suara MC dan ucapan hadiah: rekaman Gadis (id-ID) yang sama dengan
     game Bpedia lain, bukan suara robot hasil sintesis di browser.
   Mengikuti tombol suara di game bar Gamysuf lewat event gamysuf:audio. */
const KEY='flash-goal-muted';
const asset=path=>new URL(`../assets/${path}`,import.meta.url).href;

/* Ucapan selamat per hadiah. Hadiah tanpa rekaman khusus memakai mc-mantap. */
const PRIZE_VOICE={
 'bundling-1':'prize-bundling','bundling-2':'prize-bundling','bundling-3':'prize-bundling',
 'voucher-100k':'prize-voucher-100000','voucher-50':'prize-voucher-50','voucher-25':'prize-voucher-25',
 'powder-000':'prize-powder-000','foundation-04':'prize-foundation-04','foundation-03':'prize-foundation-03',
 'duo-m03':'prize-duo-m03','stick-hs03':'prize-stick-hs03','creamy-or01':'prize-creamy-or01','creamy-rd01':'prize-creamy-rd01',
 'glossy-g03':'prize-glossy-g03','watery-nu02':'prize-watery-nu02','balm-pk01':'prize-balm-pk01'
};

export class Sound{
 constructor(){
  this.ctx=null;this.master=null;this.noise=null;this.crowdBed=null;this.voice=null;this.voices=new Map();
  try{this.muted=localStorage.getItem(KEY)==='1';}catch{this.muted=false;}
  this.bgm=new Audio(asset('audio/bpedia-festival-bgm.mp3'));
  this.bgm.loop=true;this.bgm.preload='none';this.bgm.volume=0.22;
  window.addEventListener('gamysuf:audio',event=>this.setMuted(Boolean(event.detail?.muted),false));
  window.addEventListener('gamysuf:audio-query',()=>this.announce());
  document.addEventListener('visibilitychange',()=>{if(document.hidden){this.bgm.pause();this.ctx?.suspend?.();}else if(this.started&&!this.muted){this.music(true);this.ctx?.resume?.();}});
 }

 announce(){window.dispatchEvent(new CustomEvent('gamysuf:audio-state',{detail:{muted:this.muted}}));}

 setMuted(muted,announce=true){
  this.muted=muted;
  try{localStorage.setItem(KEY,muted?'1':'0');}catch{/* Pilihan suara opsional. */}
  if(this.master)this.master.gain.value=muted?0:0.8;
  if(muted){this.bgm.pause();this.voice?.pause();}
  else if(this.started)this.music(true);
  if(announce)this.announce();
  return muted;
 }

 /* Browser hanya mengizinkan suara setelah sentuhan pertama. */
 unlock(){
  this.started=true;
  if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();this.music(true);return;}
  const Ctx=window.AudioContext||window.webkitAudioContext;
  if(Ctx){
   this.ctx=new Ctx();
   this.master=this.ctx.createGain();this.master.gain.value=this.muted?0:0.8;this.master.connect(this.ctx.destination);
   const length=this.ctx.sampleRate*2;
   this.noise=this.ctx.createBuffer(1,length,this.ctx.sampleRate);
   const data=this.noise.getChannelData(0);
   for(let i=0;i<length;i++)data[i]=Math.random()*2-1;
   this.startCrowd();
  }
  this.music(true);
 }

 music(on){
  if(!on||this.muted){this.bgm.pause();return;}
  this.bgm.play().catch(()=>{});
 }

 /* Musik mengecil saat MC berbicara lalu kembali. */
 duck(on){
  const target=on?0.07:0.22;
  clearInterval(this.duckTimer);
  this.duckTimer=setInterval(()=>{
   const v=this.bgm.volume+(target-this.bgm.volume)*0.25;
   this.bgm.volume=Math.max(0,Math.min(1,v));
   if(Math.abs(v-target)<0.01){this.bgm.volume=target;clearInterval(this.duckTimer);}
  },40);
 }

 /* Putar satu rekaman suara (nama berkas tanpa .mp3). */
 say(name,{volume=1}={}){
  if(this.muted||!name)return;
  let clip=this.voices.get(name);
  if(!clip){clip=new Audio(asset(`voice/${name}.mp3`));clip.preload='auto';this.voices.set(name,clip);}
  if(this.voice&&this.voice!==clip)this.voice.pause();
  this.voice=clip;clip.volume=volume;
  try{clip.currentTime=0;}catch{/* Belum dimuat. */}
  this.duck(true);
  clip.onended=()=>this.duck(false);clip.onpause=()=>this.duck(false);
  clip.play().catch(()=>this.duck(false));
 }

 prizeVoice(prizeId){this.say(PRIZE_VOICE[prizeId]||'mc-mantap');}

 /* Muat sebagian rekaman lebih awal supaya tidak terlambat di booth. */
 preload(names){for(const name of names)if(!this.voices.has(name)){const clip=new Audio(asset(`voice/${name}.mp3`));clip.preload='auto';this.voices.set(name,clip);}}

 tone(freq,{type='sine',at=0,dur=0.2,gain=0.3,to=null}={}){
  if(!this.ctx||this.muted)return;
  const t=this.ctx.currentTime+at;
  const osc=this.ctx.createOscillator(),amp=this.ctx.createGain();
  osc.type=type;osc.frequency.setValueAtTime(freq,t);
  if(to)osc.frequency.exponentialRampToValueAtTime(to,t+dur);
  amp.gain.setValueAtTime(0.0001,t);amp.gain.exponentialRampToValueAtTime(gain,t+0.01);amp.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  osc.connect(amp).connect(this.master);osc.start(t);osc.stop(t+dur+0.05);
 }

 hiss({at=0,dur=1,gain=0.2,freq=900,q=0.6,attack=0.15,type='bandpass',out=this.master}={}){
  if(!this.ctx||this.muted)return null;
  const t=this.ctx.currentTime+at;
  const src=this.ctx.createBufferSource();src.buffer=this.noise;src.loop=true;src.playbackRate.value=0.9+Math.random()*0.2;
  const filter=this.ctx.createBiquadFilter();filter.type=type;filter.frequency.value=freq;filter.Q.value=q;
  const amp=this.ctx.createGain();
  amp.gain.setValueAtTime(0.0001,t);amp.gain.exponentialRampToValueAtTime(gain,t+attack);amp.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  src.connect(filter).connect(amp).connect(out);src.start(t,Math.random()*1.5);src.stop(t+dur+0.1);
  return filter;
 }

 /* ── Penonton ───────────────────────────────────── */
 startCrowd(){
  if(!this.ctx||this.crowdBed)return;
  const ctx=this.ctx;
  const bed=ctx.createGain();bed.gain.value=0.05;bed.connect(this.master);
  /* Dengung tribun: dua pita noise dengan riak pelan seperti banyak orang bicara. */
  for(const [freq,q,rate] of [[520,0.8,0.23],[1250,1.1,0.37]]){
   const src=ctx.createBufferSource();src.buffer=this.noise;src.loop=true;
   const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=q;
   const amp=ctx.createGain();amp.gain.value=0.6;
   const lfo=ctx.createOscillator();lfo.frequency.value=rate;const depth=ctx.createGain();depth.gain.value=0.25;
   lfo.connect(depth).connect(amp.gain);lfo.start();
   src.connect(filter).connect(amp).connect(bed);src.start();
  }
  this.crowdBed=bed;
 }

 crowdLevel(level,seconds=0.6){
  if(!this.crowdBed||!this.ctx)return;
  const g=this.crowdBed.gain,t=this.ctx.currentTime;
  g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(level,t+seconds);
 }

 /* Hening tegang sebelum tendangan. */
 hush(){this.crowdLevel(0.025,0.5);}
 calm(){this.crowdLevel(0.05,1.2);}

 /* Sorakan gol: gemuruh naik, puncak, lalu tepuk tangan. */
 roar(big=false){
  if(!this.ctx||this.muted)return;
  this.crowdLevel(0.05,0.1);
  const dur=big?4.2:3.4;
  this.hiss({dur,gain:big?0.42:0.34,freq:900,q:0.5,attack:0.18});
  this.hiss({dur:dur-0.4,gain:0.26,freq:420,q:0.6,attack:0.22});
  this.hiss({at:0.1,dur:dur-0.6,gain:0.16,freq:2300,q:0.8,attack:0.3});
  /* Teriakan "yeee" naik: pita sempit yang frekuensinya diayun. */
  const f=this.hiss({dur:1.6,gain:0.12,freq:700,q:4,attack:0.2});
  if(f){f.frequency.setValueAtTime(600,this.ctx.currentTime);f.frequency.linearRampToValueAtTime(1100,this.ctx.currentTime+0.9);}
  this.claps(1.8,big?4:3,big?26:18);
 }

 /* "Ooh" kecewa: formant vokal rendah yang turun. */
 ooh(){
  if(!this.ctx||this.muted)return;
  for(const [freq,q,gain] of [[330,5,0.32],[760,6,0.14],[2400,3,0.03]]){
   const f=this.hiss({dur:1.5,gain,freq,q,attack:0.18});
   if(f){const t=this.ctx.currentTime;f.frequency.setValueAtTime(freq*1.12,t);f.frequency.exponentialRampToValueAtTime(freq*0.82,t+1.3);}
  }
  this.hiss({dur:1.4,gain:0.08,freq:600,q:0.6,attack:0.3});
 }

 /* Tepuk tangan: banyak letupan noise pendek acak. */
 claps(at=0,seconds=2.5,perSecond=16){
  if(!this.ctx||this.muted)return;
  const n=Math.round(seconds*perSecond);
  for(let i=0;i<n;i++){
   const when=at+Math.random()*seconds;
   const fade=1-(when-at)/seconds*0.7;
   this.hiss({at:when,dur:0.05+Math.random()*0.03,gain:(0.05+Math.random()*0.06)*fade,freq:1400+Math.random()*1600,q:0.9,attack:0.003});
  }
 }

 /* ── Efek permainan ─────────────────────────────── */
 whistle(){this.tone(2350,{type:'square',dur:0.12,gain:0.08});this.tone(2350,{type:'square',at:0.16,dur:0.42,gain:0.08});}
 kick(power=0.6){this.tone(140,{dur:0.18,gain:0.5+power*0.3,to:45});this.hiss({dur:0.08,gain:0.25,freq:2400,q:1,attack:0.005});}
 tick(){this.tone(1320,{type:'triangle',dur:0.05,gain:0.05});}
 tap(){this.tone(660,{type:'triangle',dur:0.08,gain:0.08,to:990});}
 net(){this.hiss({dur:0.35,gain:0.22,freq:300,q:0.7,attack:0.01});}
 goal(flash){
  this.net();this.roar(flash);
  [523,659,784,1047].forEach((f,i)=>this.tone(f,{type:'triangle',at:i*0.09,dur:0.3,gain:0.14}));
  if(flash)[1319,1568,2093].forEach((f,i)=>this.tone(f,{type:'square',at:0.4+i*0.08,dur:0.25,gain:0.05}));
 }
 save(){this.tone(110,{dur:0.16,gain:0.4,to:70});this.ooh();this.claps(0.9,1.4,10);}
 post(){this.tone(1180,{type:'triangle',dur:0.6,gain:0.18,to:1100});this.tone(1770,{type:'sine',dur:0.4,gain:0.08});this.ooh();}
 miss(){this.tone(330,{type:'triangle',dur:0.35,gain:0.12,to:180});this.ooh();}
 /* Putaran undian hadiah: ketukan makin pelan. */
 spinTick(i){this.tone(880+((i*7)%5)*90,{type:'triangle',dur:0.05,gain:0.06});}
 reveal(tier){
  const notes=tier==='utama'?[523,659,784,1047,1319]:tier==='spesial'?[523,659,784,1047]:[523,659,784];
  notes.forEach((f,i)=>this.tone(f,{type:'triangle',at:i*0.08,dur:0.35,gain:0.13}));
  if(tier==='utama')this.roar(true);else this.claps(0.1,2.4,20);
 }
}
