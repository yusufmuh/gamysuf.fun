/* Alur layar BIPY FLASH GOAL! 3.1:
   pembuka video + 3D sweep → menu (Default: Game Resmi tercacat di Sheet, switch 1-klik ke Demo)
   → tendang (3 nyawa: Tap Otomatis / Manual) → undian hadiah gacha. */
import {Arena} from './arena.js?v=3.4.0';
import {Sound} from './audio.js?v=3.4.0';

const $=id=>document.getElementById(id);
const app=$('app');
const sound=new Sound();
const OUTCOME={
 goal:['GOOOOL!','Tendangan maut Bipy merobek jala gawang!'],
 flash:['FLASH GOAL!','Tepat di zona petir! Kiper tak berdaya!'],
 save:['DITANGKAP!','Bipy kiper terbang menangkap bola!'],
 post:['KENA TIANG!','Aduh, tipis sekali membentur tiang!'],
 miss:['MELENCENG!','Bola sedikit melebar dari gawang.']
};
const TIERS=[['utama','Hadiah Utama'],['spesial','Hadiah Spesial'],['hiburan','Hadiah Biasa']];
const TIER_NAME=Object.fromEntries(TIERS);
const KIND={voucher:'Voucher belanja Bpedia',product:'Produk gratis BPOM di booth'};
const rupiah=value=>`Rp${Number(value).toLocaleString('id-ID')}`;
const number=value=>Number(value||0).toLocaleString('id-ID');
const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;

let arena=null,state=null,game=null,phase='loading',sessionPlayMode='official',charge=null,aim=null,flashStart=0,lastLit=-2,pointerId=null,keyAim={x:0,y:0.5};
let bannerTimer=0,toastTimer=0,cinemaTimer=0,countTimer=0,revealTimer=0,shownPoints=0;

function requestId(){
 if(crypto.randomUUID)return crypto.randomUUID();
 return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
}

async function api(path,body){
 const options=body?{method:'POST',headers:{'Content-Type':'application/json','x-flashgoal-client':'web'},body:JSON.stringify(body),credentials:'same-origin'}:{credentials:'same-origin'};
 const response=await fetch(path,options);
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Object.assign(new Error(data.error||'Server sedang sibuk. Coba lagi.'),{status:response.status});
 return data;
}

function toast(message){
 const node=$('toast');node.textContent=message;node.hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>{node.hidden=true;},5200);
}

function setPhase(next){phase=next;app.dataset.state=next;}
function show(id,visible){$(id).hidden=!visible;}
function selectedMode(){return document.querySelector('input[name="mode"]:checked')?.value==='manual'?'manual':'auto';}

function chances(points,total){
 const odds=state?.settings?.odds||{utamaMin:10,utamaMax:10,spesialMin:40,spesialMax:40};
 const max=game?.maxPoints||state?.settings?.maxPoints||total*2000||6000;
 const frac=Math.max(0,Math.min(1,points/max));
 const utama=odds.utamaMin+(odds.utamaMax-odds.utamaMin)*frac;
 const spesial=Math.min(100-utama,odds.spesialMin+(odds.spesialMax-odds.spesialMin)*frac);
 return {utama,spesial,hiburan:Math.max(0,100-utama-spesial)};
}
const pct=value=>`${Math.round(value)}%`;

/* ── Pembuka sinematik (video stadion + 3D sweep) ─── */
function playCinema(){
 const node=$('cinema');
 if(!node||reduced){return Promise.resolve();}
 const vid=$('cinemaVideo');
 node.hidden=false;node.classList.remove('run');void node.offsetWidth;node.classList.add('run');
 if(vid){try{vid.currentTime=0;vid.play().catch(()=>{});}catch{}}
 arena?.playIntro(4.0);
 return new Promise(resolve=>{
  const done=()=>{
   clearTimeout(cinemaTimer);
   if(vid){try{vid.pause();}catch{}}
   node.classList.remove('run');node.hidden=true;$('cinemaSkip').onclick=null;
   resolve();
  };
  cinemaTimer=setTimeout(done,4300);
  $('cinemaSkip').onclick=done;
 });
}

/* ── Menu dan daftar hadiah ─────────────────────────── */
function renderPrizes(){
 const box=$('prizeList');box.replaceChildren();
 for(const [tier,label] of TIERS){
  const prizes=state.prizes.filter(prize=>prize.tier===tier);
  if(!prizes.length)continue;
  const group=document.createElement('section');group.className=`tier tier-${tier}`;
  const head=document.createElement('h3');head.textContent=label;
  const list=document.createElement('ul');list.className='prize-list';
  for(const prize of prizes){
   const item=document.createElement('li');
   if(!prize.available)item.className='sold';
   const img=document.createElement('img');img.src=prize.image;img.alt='';img.width=56;img.height=56;img.loading='lazy';
   const text=document.createElement('div');
   const name=document.createElement('b');name.textContent=prize.name;
   const detail=document.createElement('small');
   detail.textContent=prize.available?(prize.detail||KIND[prize.kind]):'Stok habis';
   text.append(name,detail);item.append(img,text);list.append(item);
  }
  group.append(head,list);box.append(group);
 }
 if(!state.prizes.length){const empty=document.createElement('p');empty.textContent='Daftar hadiah sedang disiapkan petugas.';box.append(empty);}
}

function boothDevice(){try{return localStorage.getItem('fg-booth-device')==='1';}catch{return false;}}

function setSessionPlayMode(next){
 sessionPlayMode=next==='demo'?'demo':'official';
 renderIntro();
}

function renderIntro(){
 const live=state.settings?.mode==='live';
 const isOfficialTab=sessionPlayMode==='official';
 const offBtn=$('modeOfficialBtn'),demoBtn=$('modeDemoBtn');
 if(offBtn&&demoBtn){
  offBtn.classList.toggle('is-on',isOfficialTab);
  offBtn.setAttribute('aria-pressed',String(isOfficialTab));
  demoBtn.classList.toggle('is-on',!isOfficialTab);
  demoBtn.setAttribute('aria-pressed',String(!isOfficialTab));
 }
 /* 3.4: pemain tidak pernah melihat kotak PIN. Perangkat yang belum diaktifkan
    petugas selalu punya tombol MAIN SEKARANG (Demo); kotak PIN terlipat di
    "Khusus petugas" dan hanya terbuka sendiri di laptop booth yang sesinya habis. */
 const staff=Boolean(state.staff);
 show('officialForm',isOfficialTab);
 show('playOfficialBtn',isOfficialTab&&staff);
 show('playDemo',!isOfficialTab||!staff);
 $('playDemo').textContent='MAIN SEKARANG';
 if($('switchModeHint'))$('switchModeHint').textContent=isOfficialTab?'Switch ke Demo':'Kembali ke Game Resmi';

 show('visitorNote',isOfficialTab&&!staff);
 if($('boothUnlock')){
  show('boothUnlock',isOfficialTab&&!staff);
  if(!staff&&boothDevice())$('boothUnlock').open=true;
 }
 if($('boothUnlockedBar'))show('boothUnlockedBar',staff);
 if($('sheetLinks'))show('sheetLinks',Boolean(state.staff));
 const pill=$('sheetPill');
 if(pill){
  const ok=Boolean(state.sheet?.connected);
  pill.textContent=ok?'Sheet tersambung ✓':'Sambungkan Sheet ↗';
  pill.classList.toggle('warn',!ok);
 }
 const viewLink=$('sheetViewLink');
 if(viewLink&&state.sheet?.link)viewLink.href=state.sheet.link;

 const spend=rupiah(state.settings.minSpend);
 const lives=state.settings.shots||3;
 document.querySelector('.lead b').textContent=`${lives} nyawa = ${lives} tendangan.`;
 const startBtn=$('playOfficialBtn');
 if(startBtn)startBtn.textContent='MAIN SEKARANG';
 $('introNote').textContent=isOfficialTab
  ?(state.staff
   ?(live?`Syarat main: belanja min. ${spend} non-COD di aplikasi Bpedia (cek di HP pemain). Hasil langsung tercatat ke Sheet 1.`:'Pengaturan Admin masih di mode Demo. Buka Admin → Pengaturan untuk aktifkan Mode Resmi.')
   :(boothDevice()?'Sesi booth habis (12 jam). Petugas: buka "Khusus petugas" dan masukkan PIN sekali lagi.':'Main gratis sepuasnya di HP. Hasil Demo tercatat di Sheet 2 beserta waktunya.'))
  :'Mode Demo: main sepuasnya, hasil tercatat di Sheet 2 beserta waktunya. Hadiah asli diambil di booth Bpedia.';
 renderPrizes();
}

function openIntro(){
 setPhase('intro');
 clearTimeout(revealTimer);
 for(const id of ['hud','aimbar','tapbar','result','banner'])show(id,false);
 show('intro',true);
 arena?.resetShot();arena?.setFlash(null,false);arena?.mood('idle');
 arena?.setBoard('BIPY FLASH GOAL!','BPEDIA × BSI FLASH 2027 · 3 TENDANGAN PASTI HADIAH','#ffd166','LIVE ARENA');
 sound.calm();
 renderIntro();
}

/* ── HUD Papan Skor Siaran ──────────────────────────── */
function renderHud(){
 const lives=$('lives');lives.replaceChildren();
 for(let i=0;i<game.total;i++){
  const heart=document.createElement('li');
  heart.className=i<game.lives?'on':'lost';
  heart.setAttribute('aria-label',i<game.lives?'Nyawa tersisa':'Nyawa terpakai');
  lives.append(heart);
 }
 const dots=$('shotDots');
 if(dots){
  dots.replaceChildren();
  for(let i=0;i<game.total;i++){
   const dot=document.createElement('li');
   const shot=game.shots[i];
   dot.className=shot?(shot.flash?'flash':shot.outcome):'pending';
   dot.title=shot?(shot.flash?'FLASH GOAL!':shot.outcome.toUpperCase()):`Tendangan ${i+1}`;
   dots.append(dot);
  }
 }
 countPoints(game.points);
 $('chanceUtama').textContent=pct(chances(game.points,game.total).utama);
 $('modeBadge').textContent=`${game.official?'RESMI':'DEMO'} · ${game.auto?'TAP':'MANUAL'}`;
 $('modeBadge').classList.toggle('live',game.official);
}

function countPoints(target){
 clearInterval(countTimer);
 const node=$('scorePoints');
 if(reduced||target<=shownPoints){shownPoints=target;node.textContent=number(target);return;}
 const start=shownPoints,began=performance.now();
 countTimer=setInterval(()=>{
  const p=Math.min(1,(performance.now()-began)/700);
  shownPoints=Math.round(start+(target-start)*p);node.textContent=number(shownPoints);
  if(p>=1)clearInterval(countTimer);
 },30);
}

async function startGame(official){
 sound.unlock();
 const auto=selectedMode()==='auto';
 const body={requestId:requestId(),official,auto};
 const data=await api('/api/start',body);
 game={official:data.official,auto:data.auto,sessionId:data.sessionId,total:data.total,lives:data.lives,points:0,maxPoints:data.maxPoints,shots:[],next:data.next,busy:false,reply:null,fails:0};
 shownPoints=0;
 show('intro',false);show('result',false);show('hud',true);
 renderHud();
 arena?.setBoard('SIAP MENENDANG!',`${game.total} NYAWA · ${game.auto?'MODE TAP OTOMATIS':'MODE MANUAL BIDIK ZONA FLASH'}`,'#5fb4ff','KICK OFF');
 sound.whistle();sound.claps(0,1.6,14);
 sound.preload(['com-goal-1','com-goal-2','com-flash-1','com-flash-2','com-save','com-post','com-miss','mc-tegang','draw-spin']);
 sound.say(game.auto?'mc-ayo':'mc-bidik');
 readyShot();
}

function readyShot(){
 arena.resetShot();
 game.reply=null;game.busy=false;
 sound.calm();
 const n=game.shots.length+1;
 if(n>1)arena?.setBoard(`TENDANGAN ${n} / ${game.total}`,`POIN ${number(game.points)} · PELUANG UTAMA ${pct(chances(game.points,game.total).utama)}`,'#ffd166','LIVE MATCH');
 if(game.auto){
  setPhase('tap');
  show('tapbar',true);show('aimbar',false);
  $('tapHint').textContent=`Tendangan ${n} dari ${game.total} · Tap agar Bipy menendang otomatis`;
  $('tapKick').focus({preventScroll:true});
 }else{
  setPhase('aim');
  show('aimbar',true);show('tapbar',false);
  $('aimHint').innerHTML=n>1?`Tendangan ${Number(n)} dari ${Number(game.total)}. Bidik zona <b>FLASH</b>, tahan lalu lepas.`:'Tahan di gawang untuk membidik & isi tenaga, lepas untuk menendang. Zona <b>FLASH</b> = pasti gol!';
  $('powerFill').style.width='0%';
  flashStart=performance.now();lastLit=-2;
  charge=null;aim=null;
 }
}

function flashMs(){return Math.max(0,Math.round(performance.now()-flashStart));}

function currentLit(){
 const flash=game?.next?.flash;
 if(!flash)return null;
 const ms=flashMs();
 return ms%flash.period<flash.lit?flash.seq[Math.floor(ms/flash.period)%flash.seq.length]:null;
}

function powerNow(){return charge===null?0:Math.min(1,(performance.now()-charge)/650);}

function beginCharge(nextAim){
 if(phase!=='aim'||!game||game.busy)return false;
 sound.unlock();
 charge=performance.now();
 aim=nextAim;arena.setReticle(aim);
 return true;
}

function moveAim(nextAim){
 if(phase!=='aim'||!nextAim)return;
 aim=nextAim;arena.setReticle(aim);
}

async function shoot(aimBody){
 game.busy=true;
 setPhase('kick');show('aimbar',false);show('tapbar',false);
 sound.hush();
 if(game.lives===1)sound.say('mc-tegang');
 let reply;
 try{
  reply=await api('/api/play',{requestId:requestId(),sessionId:game.sessionId,aim:aimBody});
 }catch(error){
  game.busy=false;toast(error.message);
  if(/tidak ditemukan|selesai/i.test(error.message)){openIntro();return;}
  readyShot();return;
 }
 game.reply=reply;
 arena.setFlash(null,false);
 arena.resolve(reply.shot);
}

function autoKick(){
 if(phase!=='tap'||!game||game.busy)return;
 sound.unlock();sound.tap();
 arena.kick(null);
 shoot({});
}

function releaseKick(){
 if(phase!=='aim'||charge===null||!aim)return;
 const power=powerNow(),ms=flashMs();
 const shotAim={x:Number(aim.x.toFixed(3)),y:Number(aim.y.toFixed(3)),power:Number(power.toFixed(2)),flashMs:ms};
 charge=null;
 arena.kick(aim);
 shoot(shotAim);
}

function onArrive(shot){
 const reply=game?.reply;
 if(!reply)return;
 game.shots.push(shot);game.points=reply.points;game.lives=reply.lives;game.next=reply.next;
 const kind=shot.flash?'flash':shot.outcome;
 if(shot.flash)arena.setFlash(shot.zone,true);
 banner(...OUTCOME[kind],kind,shot.points?`+${number(shot.points)} poin`:'+0 poin');
 renderHud();
 if(kind==='flash'||kind==='goal'){
  sound.goal(kind==='flash');
  setTimeout(()=>sound.comment(kind),220);
 }else{
  if(kind==='save')sound.save();else if(kind==='post')sound.post();else sound.miss();
  game.fails++;
  setTimeout(()=>sound.comment(kind),220);
 }
}

function afterShot(){
 const reply=game.reply;
 arena.setFlash(null,false);
 if(reply.done)showResult(reply.result);
 else readyShot();
}

function banner(title,text,kind,points){
 const node=$('banner');
 $('bannerTitle').textContent=title;$('bannerText').textContent=text;$('bannerPoints').textContent=points||'';
 node.dataset.kind=kind;node.hidden=false;
 node.classList.remove('pop');void node.offsetWidth;node.classList.add('pop');
 clearTimeout(bannerTimer);bannerTimer=setTimeout(()=>{node.hidden=true;},2000);
}

/* ── Hasil & Undian Hadiah Gacha ────────────────────── */
function setOdds(chance){
 for(const [key,id] of [['utama','Utama'],['spesial','Spesial'],['hiburan','Hiburan']]){
  $(`odd${id}`).style.width=`${Math.max(2,chance[key])}%`;
  $(`odd${id}Text`).textContent=pct(chance[key]);
 }
}

function showResult(result){
 setPhase('result');
 for(const id of ['hud','aimbar','tapbar','banner'])show(id,false);
 const {goals,total,points,flashGoals}=result;
 $('resultEyebrow').textContent=result.official?'Main resmi · Booth Bpedia × BSI':'Main demo · Gamysuf Arcade';
 $('resultTitle').textContent=`${number(points)} POIN`;
 $('resultSub').textContent=`${goals} gol dari ${total} tendangan${flashGoals?` · ${flashGoals} FLASH GOAL`:''}. Peluang kelas hadiahmu:`;
 setOdds(result.chance||chances(points,total));
 const card=$('prizeCard');
 card.dataset.tier='spin';card.classList.add('spinning');
 $('prizeTier').textContent='Mengundi…';$('prizeName').textContent='Mengundi hadiah…';$('prizeDetail').textContent='';
 show('voucherPill',false);show('codeBox',false);$('resultNote').textContent='';$('playAgain').hidden=true;
 show('result',true);
 sound.say('draw-spin');
 const prize=result.prize;
 const pool=(state.prizes.length?state.prizes:[prize].filter(Boolean)).map(item=>item.image);
 let i=0,delay=60;
 const spinFor=reduced?0:2300,began=performance.now();
 const step=()=>{
  if(pool.length&&performance.now()-began<spinFor){
   $('prizeImage').src=pool[i%pool.length];sound.spinTick(i);i++;
   delay=Math.min(260,delay*1.09);
   revealTimer=setTimeout(step,delay);
   return;
  }
  reveal(result);
 };
 step();
}

function reveal(result){
 const prize=result.prize;
 const card=$('prizeCard');card.classList.remove('spinning');
 if(prize){
  card.dataset.tier=prize.tier;
  $('prizeImage').src=prize.image;$('prizeImage').alt=prize.name;
  $('prizeTier').textContent=prize.tierName||TIER_NAME[prize.tier]||'Hadiah';
  $('prizeName').textContent=prize.name;
  $('prizeDetail').textContent=prize.detail||KIND[prize.kind]||'';
  if(prize.voucherCode){
   $('voucherCodeText').textContent=prize.voucherCode;
   $('voucherMinText').textContent=prize.minimumPurchase?`Min. belanja ${rupiah(prize.minimumPurchase)}`:'Gunakan di App Bpedia';
   show('voucherPill',true);
  }else show('voucherPill',false);
  card.classList.remove('pop');void card.offsetWidth;card.classList.add('pop');
  sound.reveal(prize.tier);
  setTimeout(()=>sound.prizeVoice(prize.id),520);
  arena?.finale(prize.tier);
 }else{
  card.dataset.tier='none';
  $('prizeTier').textContent='Stok habis';$('prizeName').textContent='Hadiah sedang habis';$('prizeDetail').textContent=result.reason||'Hubungi petugas booth.';
 }
 $('resultCode').textContent=result.id;show('codeBox',true);
 $('resultNote').textContent=result.official
  ?(prize?'Tunjukkan kode ini ke petugas booth untuk mengambil hadiahmu.':result.reason||'Terima kasih sudah bermain.')
  :`Ini hasil demo, bukan tiket hadiah. Hadiah asli ada di booth Bpedia setelah belanja minimal ${rupiah(state.settings.minSpend)} non-COD di aplikasi Bpedia.`;
 $('playAgain').textContent=result.official?'Pemain berikutnya':'Main lagi';
 $('playAgain').hidden=false;
 $('playAgain').focus({preventScroll:true});
}

/* ── Input: sentuh, mouse, keyboard ─────────────────── */
function bindInput(canvas){
 canvas.addEventListener('pointerdown',event=>{
  if(phase==='tap'){event.preventDefault();autoKick();return;}
  if(phase!=='aim'||pointerId!==null)return;
  const next=arena.aimFromPointer(event.clientX,event.clientY);
  if(!next||!beginCharge(next))return;
  pointerId=event.pointerId;canvas.setPointerCapture?.(event.pointerId);
  event.preventDefault();
 });
 canvas.addEventListener('pointermove',event=>{
  if(event.pointerId!==pointerId)return;
  moveAim(arena.aimFromPointer(event.clientX,event.clientY));
 });
 const end=event=>{
  if(event.pointerId!==pointerId)return;
  pointerId=null;
  if(event.type==='pointercancel'){charge=null;aim=null;arena.setReticle(null);return;}
  releaseKick();
 };
 canvas.addEventListener('pointerup',end);
 canvas.addEventListener('pointercancel',end);
 canvas.addEventListener('contextmenu',event=>event.preventDefault());
 $('tapKick').addEventListener('click',autoKick);

 const keys=new Set();
 window.addEventListener('keydown',event=>{
  if(event.target.closest?.('input,textarea,select'))return;
  if(event.key==='m'||event.key==='M'){sound.setMuted(!sound.muted);toast(sound.muted?'Suara dimatikan.':'Suara menyala.');return;}
  if(phase==='tap'&&(event.key===' '||event.key==='Enter')){
   if(event.target.closest?.('button'))return;
   event.preventDefault();autoKick();return;
  }
  if(phase!=='aim')return;
  const step=event.shiftKey?0.05:0.12;
  if(event.key==='ArrowLeft')keyAim.x=Math.max(-1.1,keyAim.x-step);
  else if(event.key==='ArrowRight')keyAim.x=Math.min(1.1,keyAim.x+step);
  else if(event.key==='ArrowUp')keyAim.y=Math.min(1.1,keyAim.y+step);
  else if(event.key==='ArrowDown')keyAim.y=Math.max(0,keyAim.y-step);
  else if(event.key===' '||event.key==='Enter'){
   event.preventDefault();
   if(!keys.has('kick')&&charge===null){keys.add('kick');beginCharge({...keyAim});}
   return;
  }else return;
  event.preventDefault();
  if(charge!==null)moveAim({...keyAim});else{aim={...keyAim};arena.setReticle(aim);}
 });
 window.addEventListener('keyup',event=>{
  if((event.key===' '||event.key==='Enter')&&keys.has('kick')){keys.delete('kick');event.preventDefault();releaseKick();}
 });
}

/* ── Formulir main resmi (perangkat petugas) ─────────── */
function bindForms(){
 $('modeOfficialBtn')?.addEventListener('click',()=>setSessionPlayMode('official'));
 $('modeDemoBtn')?.addEventListener('click',()=>setSessionPlayMode('demo'));
 $('switchModeHint')?.addEventListener('click',()=>setSessionPlayMode(sessionPlayMode==='official'?'demo':'official'));

 async function unlockBooth(){
  const err=$('officialError'),pinInput=$('quickPin');
  if(err)err.textContent='';
  const pin=String(pinInput?.value||'').trim();
  if(!pin){if(err)err.textContent='Isi PIN petugas terlebih dahulu.';pinInput?.focus();return;}
  try{
   await api('/api/login',{pin});
   if(pinInput)pinInput.value='';
   try{localStorage.setItem('fg-booth-device','1');}catch{}
   state=await api('/api/state');
   renderIntro();
   $('playOfficialBtn')?.focus();
   toast('Booth aktif! Pemain langsung main, hasil tercatat ke Google Sheet.');
  }catch(failure){
   if(err)err.textContent=failure.message;
  }
 }
 $('quickUnlockBtn')?.addEventListener('click',unlockBooth);
 $('quickPin')?.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();unlockBooth();}});
 $('quickLockBtn')?.addEventListener('click',async()=>{
  try{await api('/api/logout',{});try{localStorage.removeItem('fg-booth-device');}catch{}state=await api('/api/state');setSessionPlayMode('demo');toast('Sesi booth dikunci.');}
  catch(failure){toast(failure.message);}
 });

 $('playDemo').addEventListener('click',()=>startGame(false).catch(error=>toast(error.message)));
 $('playAgain').addEventListener('click',openIntro);
 $('showPrizes').addEventListener('click',()=>{
  const box=$('prizeBox');box.hidden=!box.hidden;
  $('showPrizes').setAttribute('aria-expanded',String(!box.hidden));
  $('showPrizes').textContent=box.hidden?'Lihat hadiah':'Tutup hadiah';
 });
 $('officialForm').addEventListener('submit',async event=>{
  event.preventDefault();
  const error=$('officialError');error.textContent='';
  if(!state.staff){
   error.textContent='Petugas: masukkan PIN lalu klik Buka Booth. Pengunjung online: klik Demo untuk main.';
   $('quickPin')?.focus();
   return;
  }
  try{await startGame(true);}
  catch(failure){
   error.textContent=failure.message;
   if(failure.status===403){state=await api('/api/state').catch(()=>state);renderIntro();}
  }
 });
}

function loop(){
 let last=performance.now();
 arena.renderer.setAnimationLoop(now=>{
  const dt=Math.min(0.08,(now-last)/1000);last=now;
  if(phase==='aim'&&game){
   const lit=currentLit();
   if(lit!==lastLit){if(lit!==null)sound.tick();lastLit=lit;}
   arena.setFlash(lit,lit!==null);
   if(charge!==null)$('powerFill').style.width=`${Math.round(powerNow()*100)}%`;
  }
  arena.frame(dt);
  if(phase==='kick'&&game?.reply&&arena.settled)afterShot();
 });
}

async function boot(){
 try{
  arena=new Arena($('arena'),{
   onContextLost:()=>toast('Grafis dimuat ulang. Muat ulang halaman bila arena kosong.'),
   onEvent:(name,data)=>{if(name==='contact')sound.kick(data.power);else if(name==='arrive')onArrive(data);}
  });
 }catch{
  $('fallback').hidden=false;
 }
 try{state=await api('/api/state');}
 catch(error){toast(error.message);state={settings:{mode:'demo',shots:3,minSpend:50000,odds:{utamaMin:10,utamaMax:10,spesialMin:40,spesialMax:40}},prizes:[],staff:false};}
 /* Perangkat booth (pernah dibuka PIN) mulai di Game Resmi; pengunjung online langsung di Demo. */
 sessionPlayMode=state.staff||boothDevice()?'official':'demo';
 bindForms();
 /* 3.4: musik Bpedia menyala di sentuhan/klik/tombol pertama di mana pun, termasuk layar pembuka. */
 const firstTouch=()=>{sound.unlock();for(const type of ['pointerdown','keydown','touchstart'])window.removeEventListener(type,firstTouch,true);};
 for(const type of ['pointerdown','keydown','touchstart'])window.addEventListener(type,firstTouch,true);
 sound.tryAutoplay();
 if(arena){bindInput($('arena'));window.addEventListener('resize',()=>arena.resize());loop();}
 else $('playDemo').disabled=true;
 sound.announce();
 if(arena){await arena.ready;await playCinema();}
 openIntro();
}

boot();
