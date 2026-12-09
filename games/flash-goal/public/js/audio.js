/* Suara BIPY FLASH GOAL! 3.0 (PES/FIFA Broadcast Edition):
   - Suara komentator bola natural (id-ID-ArdiNeural) + MC Bipy ceria (id-ID-GadisNeural)
     hasil sintesis neural MP3 — bukan suara robot browser!
   - Ucapan hadiah spesifik untuk seluruh 8 hadiah resmi Game 8 (Voucher Rp500rb,
     Voucher Rp100rb, Voucher 50%, Voucher 25%, Kuas Hello Kitty, Kuas Doraemon,
     Sponge Mickey, Animate Lip Serum) + katalog cadangan.
   - Suasana stadion realistis (dengung tribun, gemuruh gol, trompet/airhorn FLASH GOAL,
     tepuk tangan bergelombang, "ooh" penonton, peluit wasit bergetar, tendangan kulit bola).
   - Musik resmi Bpedia (bpedia-main-bgm.mp3, 3 menit) mulai di sentuhan pertama layar pembuka,
     otomatis mengecil (ducking) saat komentator bicara, + jingle Bpedia di hasil. */
const KEY='flash-goal-muted';
const BGM_VOL=0.42,BGM_DUCK=0.13;
const asset=path=>new URL(`../assets/${path}`,import.meta.url).href;

const PRIZE_VOICE={
 'bpfolka-500k':'prize-voucher-500k',
 'bpfolka-100k':'prize-voucher-100k',
 'bpfolka-50':'prize-voucher-50',
 'bpfolka-25':'prize-voucher-25',
 'cermin-lipat-3d':'prize-cermin-lipat',
 'sisir':'prize-sisir',
 'salsa-vinylash':'prize-salsa-vinylash',
 'salsa-eyebrow-ash':'prize-salsa-eyebrow',
 'voucher-500k':'prize-voucher-500k',
 'voucher-100k':'prize-voucher-100k',
 'voucher-50':'prize-voucher-50',
 'voucher-25':'prize-voucher-25',
 'saput-mickey':'prize-saput-mickey',
 'kuas-hello-kitty':'prize-kuas-hello-kitty',
 'kuas-doraemon':'prize-kuas-doraemon',
 'animate-lip-serum':'prize-animate-lip-serum',
 'bundling-1':'prize-bundling','bundling-2':'prize-bundling','bundling-3':'prize-bundling',
 'powder-000':'prize-powder-000','foundation-04':'prize-foundation-04','foundation-03':'prize-foundation-03',
 'duo-m03':'prize-duo-m03','stick-hs03':'prize-stick-hs03','creamy-or01':'prize-creamy-or01','creamy-rd01':'prize-creamy-rd01',
 'glossy-g03':'prize-glossy-g03','watery-nu02':'prize-watery-nu02','balm-pk01':'prize-balm-pk01'
};

export class Sound{
 constructor(){
  this.ctx=null;this.master=null;this.noise=null;this.crowdBed=null;this.voice=null;this.voices=new Map();
  this.goalPick=0;this.flashPick=0;
  try{this.muted=localStorage.getItem(KEY)==='1';}catch{this.muted=false;}
  /* 3.4: musik resmi Bpedia (master pemilik "3 menit", sama dengan Heart Parade). */
  this.bgm=new Audio(asset('audio/bpedia-main-bgm.mp3'));
  this.bgm.loop=true;this.bgm.preload='auto';this.bgm.volume=BGM_VOL;
  this.jingle=new Audio(asset('audio/bpedia-jingle.mp3'));
  this.jingle.preload='none';this.jingle.volume=0.45;
  window.addEventListener('gamysuf:audio',event=>this.setMuted(Boolean(event.detail?.muted),false));
  window.addEventListener('gamysuf:audio-query',()=>this.announce());
  document.addEventListener('visibilitychange',()=>{if(document.hidden){this.bgm.pause();this.ctx?.suspend?.();}else if(this.started&&!this.muted){this.music(true);this.ctx?.resume?.();}});
 }

 announce(){window.dispatchEvent(new CustomEvent('gamysuf:audio-state',{detail:{muted:this.muted}}));}

 setMuted(muted,announce=true){
  this.muted=muted;
  try{localStorage.setItem(KEY,muted?'1':'0');}catch{}
  if(this.master)this.master.gain.value=muted?0:0.85;
  if(muted){this.bgm.pause();this.voice?.pause();this.jingle.pause();}
  else if(this.started)this.music(true);
  if(announce)this.announce();
  return muted;
 }

 unlock(){
  this.started=true;
  if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();this.music(true);return;}
  const Ctx=window.AudioContext||window.webkitAudioContext;
  if(Ctx){
   this.ctx=new Ctx();
   this.master=this.ctx.createGain();this.master.gain.value=this.muted?0:0.85;this.master.connect(this.ctx.destination);
   const length=this.ctx.sampleRate*3;
   this.noise=this.ctx.createBuffer(1,length,this.ctx.sampleRate);
   const data=this.noise.getChannelData(0);
   let b0=0,b1=0,b2=0;
   for(let i=0;i<length;i++){
    const white=Math.random()*2-1;
    b0=0.997*b0+white*0.029;b1=0.985*b1+white*0.032;b2=0.95*b2+white*0.048;
    data[i]=(b0+b1+b2+white*0.18)*0.65; // pink-ish noise untuk suara penonton lebih hangat & realistis
   }
   this.startCrowd();
  }
  this.music(true);
 }

 /* Coba putar musik tanpa sentuhan (laptop booth yang sering memutar suara biasanya diizinkan Chrome). */
 tryAutoplay(){
  if(this.muted||this.started)return;
  this.bgm.play().then(()=>{this.started=true;}).catch(()=>{});
 }

 music(on){
  if(!on||this.muted){this.bgm.pause();return;}
  this.bgm.play().catch(()=>{});
 }

 duck(on){
  const target=on?BGM_DUCK:BGM_VOL;
  clearInterval(this.duckTimer);
  this.duckTimer=setInterval(()=>{
   const v=this.bgm.volume+(target-this.bgm.volume)*0.25;
   this.bgm.volume=Math.max(0,Math.min(1,v));
   if(Math.abs(v-target)<0.01){this.bgm.volume=target;clearInterval(this.duckTimer);}
  },40);
 }

 say(name,{volume=1}={}){
  if(this.muted||!name)return;
  let clip=this.voices.get(name);
  if(!clip){clip=new Audio(asset(`voice/${name}.mp3`));clip.preload='auto';this.voices.set(name,clip);}
  if(this.voice&&this.voice!==clip)this.voice.pause();
  this.voice=clip;clip.volume=volume;
  try{clip.currentTime=0;}catch{}
  this.duck(true);
  clip.onended=()=>this.duck(false);clip.onpause=()=>this.duck(false);
  clip.play().catch(()=>this.duck(false));
 }

 comment(kind){
  if(kind==='flash')this.say(++this.flashPick%2?'com-flash-1':'com-flash-2');
  else if(kind==='goal')this.say(++this.goalPick%2?'com-goal-1':'com-goal-2');
  else if(kind==='save')this.say('com-save');
  else if(kind==='post')this.say('com-post');
  else if(kind==='miss')this.say('com-miss');
 }

 prizeVoice(prizeId){this.say(PRIZE_VOICE[prizeId]||'mc-mantap');}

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
  const src=this.ctx.createBufferSource();src.buffer=this.noise;src.loop=true;src.playbackRate.value=0.92+Math.random()*0.18;
  const filter=this.ctx.createBiquadFilter();filter.type=type;filter.frequency.value=freq;filter.Q.value=q;
  const amp=this.ctx.createGain();
  amp.gain.setValueAtTime(0.0001,t);amp.gain.exponentialRampToValueAtTime(gain,t+attack);amp.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  src.connect(filter).connect(amp).connect(out);src.start(t,Math.random()*2);src.stop(t+dur+0.1);
  return filter;
 }

 /* ── Suasana Stadion PES/FIFA ───────────────────── */
 startCrowd(){
  if(!this.ctx||this.crowdBed)return;
  const ctx=this.ctx;
  const bed=ctx.createGain();bed.gain.value=0.08;bed.connect(this.master);
  for(const [freq,q,rate] of [[340,0.7,0.19],[820,0.9,0.29],[1650,1.2,0.41]]){
   const src=ctx.createBufferSource();src.buffer=this.noise;src.loop=true;
   const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=q;
   const amp=ctx.createGain();amp.gain.value=0.55;
   const lfo=ctx.createOscillator();lfo.frequency.value=rate;const depth=ctx.createGain();depth.gain.value=0.24;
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

 hush(){this.crowdLevel(0.03,0.45);}
 calm(){this.crowdLevel(0.08,1.1);}

 /* Gemuruh gol + teriakan stadion + airhorn saat FLASH GOAL! */
 roar(big=false){
  if(!this.ctx||this.muted)return;
  this.crowdLevel(0.12,0.12);
  const dur=big?4.6:3.6;
  this.hiss({dur,gain:big?0.58:0.46,freq:860,q:0.45,attack:0.15});
  this.hiss({dur:dur-0.3,gain:big?0.4:0.3,freq:360,q:0.55,attack:0.2});
  this.hiss({at:0.08,dur:dur-0.5,gain:0.22,freq:2200,q:0.75,attack:0.25});
  const f=this.hiss({dur:1.8,gain:0.16,freq:680,q:3.5,attack:0.16});
  if(f){f.frequency.setValueAtTime(580,this.ctx.currentTime);f.frequency.linearRampToValueAtTime(1150,this.ctx.currentTime+0.9);}
  if(big){
   /* Trompet / stadium brass chord */
   [440,554.37,659.25].forEach(hz=>this.tone(hz,{type:'sawtooth',at:0.08,dur:0.65,gain:0.045}));
   [523.25,659.25,783.99,1046.5].forEach(hz=>this.tone(hz,{type:'sawtooth',at:0.78,dur:0.85,gain:0.04}));
  }
  this.claps(1.6,big?4.2:3.0,big?28:18);
 }

 ooh(){
  if(!this.ctx||this.muted)return;
  for(const [freq,q,gain] of [[320,4.5,0.38],[740,5.5,0.16],[2200,3,0.04]]){
   const f=this.hiss({dur:1.6,gain,freq,q,attack:0.15});
   if(f){const t=this.ctx.currentTime;f.frequency.setValueAtTime(freq*1.15,t);f.frequency.exponentialRampToValueAtTime(freq*0.78,t+1.35);}
  }
  this.hiss({dur:1.5,gain:0.1,freq:560,q:0.6,attack:0.25});
 }

 claps(at=0,seconds=2.5,perSecond=16){
  if(!this.ctx||this.muted)return;
  const n=Math.round(seconds*perSecond);
  for(let i=0;i<n;i++){
   const when=at+Math.random()*seconds;
   const fade=1-(when-at)/seconds*0.65;
   this.hiss({at:when,dur:0.045+Math.random()*0.03,gain:(0.06+Math.random()*0.07)*fade,freq:1350+Math.random()*1600,q:0.85,attack:0.003});
  }
 }

 /* Peluit wasit bergetar (pea whistle FM) */
 whistle(){
  if(!this.ctx||this.muted)return;
  const blast=(at,dur)=>{
   const t=this.ctx.currentTime+at;
   const osc=this.ctx.createOscillator(),lfo=this.ctx.createOscillator(),depth=this.ctx.createGain(),amp=this.ctx.createGain();
   osc.type='sine';osc.frequency.setValueAtTime(2650,t);
   lfo.frequency.value=42;depth.gain.value=120;
   lfo.connect(depth).connect(osc.frequency);
   amp.gain.setValueAtTime(0.0001,t);amp.gain.exponentialRampToValueAtTime(0.11,t+0.015);amp.gain.exponentialRampToValueAtTime(0.0001,t+dur);
   osc.connect(amp).connect(this.master);
   osc.start(t);lfo.start(t);osc.stop(t+dur+0.04);lfo.stop(t+dur+0.04);
  };
  blast(0,0.13);blast(0.17,0.42);
 }

 kick(power=0.65){
  this.tone(155,{dur:0.18,gain:0.55+power*0.32,to:42});
  this.hiss({dur:0.09,gain:0.3,freq:2100,q:0.9,attack:0.004});
 }
 tick(){this.tone(1320,{type:'triangle',dur:0.045,gain:0.05});}
 tap(){this.tone(660,{type:'triangle',dur:0.08,gain:0.09,to:1040});}
 net(){this.hiss({dur:0.38,gain:0.28,freq:340,q:0.65,attack:0.008});}

 goal(flash){
  this.net();this.roar(flash);
  [523,659,784,1047].forEach((f,i)=>this.tone(f,{type:'triangle',at:i*0.085,dur:0.32,gain:0.15}));
  if(flash)[1319,1568,2093].forEach((f,i)=>this.tone(f,{type:'triangle',at:0.36+i*0.075,dur:0.28,gain:0.1}));
 }
 save(){this.tone(118,{dur:0.18,gain:0.44,to:68});this.ooh();this.claps(0.85,1.5,12);}
 post(){this.tone(1180,{type:'triangle',dur:0.65,gain:0.22,to:1090});this.tone(1770,{type:'sine',dur:0.45,gain:0.1});this.ooh();}
 miss(){this.tone(330,{type:'triangle',dur:0.35,gain:0.13,to:175});this.ooh();}
 spinTick(i){this.tone(860+((i*7)%5)*95,{type:'triangle',dur:0.05,gain:0.07});}

 reveal(tier){
  const notes=tier==='utama'?[523,659,784,1047,1319]:tier==='spesial'?[523,659,784,1047]:[523,659,784];
  notes.forEach((f,i)=>this.tone(f,{type:'triangle',at:i*0.08,dur:0.36,gain:0.14}));
  if(tier==='utama'){
   this.roar(true);
   if(!this.muted){try{this.jingle.currentTime=0;this.jingle.play().catch(()=>{});}catch{}}
  }else this.claps(0.1,2.5,22);
 }
}
