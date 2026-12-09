/* Panel petugas BIPY FLASH GOAL! 3.0:
   login PIN, ringkasan, pengaturan, hadiah & stok (dengan kode voucher & min belanja),
   laporan + ekspor Excel (.xlsx) & CSV, serta sinkron Google Sheet dua arah. */
const $=id=>document.getElementById(id);
let data=null,sheet=null,scriptLoaded=false;
const TIER={utama:'Utama',spesial:'Spesial',hiburan:'Biasa'};

async function api(path,body){
 const options=body?{method:'POST',headers:{'Content-Type':'application/json','x-flashgoal-client':'web'},body:JSON.stringify(body),credentials:'same-origin'}:{credentials:'same-origin'};
 const response=await fetch(path,options);
 const json=await response.json().catch(()=>({}));
 if(!response.ok){const error=new Error(json.error||'Server sedang sibuk.');error.status=response.status;throw error;}
 return json;
}

const rupiah=value=>value===''||value==null?'-':`Rp${Number(value||0).toLocaleString('id-ID')}`;
const num=value=>Number(value||0).toLocaleString('id-ID');
const time=value=>value?new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'short',timeStyle:'short'}).format(value):'-';
function flash(id,text){const node=$(id);node.textContent=text;setTimeout(()=>{if(node.textContent===text)node.textContent='';},4000);}
function notice(text){flash('notice',text);}

function showLogin(message=''){
 $('loginCard').hidden=false;$('dash').hidden=true;$('logout').hidden=true;
 $('loginError').textContent=message;$('pin').focus();
}

const tabs=[...document.querySelectorAll('[role=tab]')];
function selectTab(tab,focus=false){
 for(const other of tabs){
  const on=other===tab;
  other.setAttribute('aria-selected',String(on));other.tabIndex=on?0:-1;
  $(other.getAttribute('aria-controls')).hidden=!on;
 }
 if(focus)tab.focus();
 if(tab.id==='tab-sheet')loadScript();
 try{sessionStorage.setItem('fg-admin-tab',tab.id);}catch{}
}
tabs.forEach((tab,index)=>{
 tab.addEventListener('click',()=>selectTab(tab));
 tab.addEventListener('keydown',event=>{
  const step=event.key==='ArrowRight'?1:event.key==='ArrowLeft'?-1:0;
  if(!step)return;
  event.preventDefault();selectTab(tabs[(index+step+tabs.length)%tabs.length],true);
 });
});

function render(){
 renderLive();
 renderSettings();
 renderPrizes(data.prizes);
}

function renderLive(){
 $('loginCard').hidden=true;$('dash').hidden=false;$('logout').hidden=false;
 const s=data.settings;
 $('statMode').textContent=s.mode==='live'?'RESMI':'DEMO';
 $('statMode').className=s.mode==='live'?'live':'';
 $('statToday').textContent=num(data.stats.todayPlays);
 $('statPlays').textContent=num(data.stats.plays);
 $('statHanded').textContent=num(data.stats.handed);
 renderTiers();
 renderHistory();
 renderSheet();
 for(const tr of $('prizeRows').rows){const prize=data.prizes.find(item=>item.id===tr.dataset.id);if(prize)tr.querySelector('[data-f=given]').textContent=prize.given||0;}
}

function renderTiers(){
 const grid=$('tierGrid');grid.replaceChildren();
 for(const [key,label] of Object.entries(TIER)){
  const box=document.createElement('div');box.className=`tier-box ${key}`;
  const title=document.createElement('b');title.textContent=`Hadiah ${label}`;
  const given=document.createElement('span');given.textContent=`Keluar: ${num(data.stats.byTier[key])}`;
  const stock=document.createElement('span');stock.textContent=`Sisa stok: ${num(data.stats.stockByTier[key])}`;
  if(!data.stats.stockByTier[key])stock.className='empty-stock';
  box.append(title,given,stock);grid.append(box);
 }
}

function renderSettings(){
 const s=data.settings,form=$('settingsForm');
 form.querySelector(`[name=mode][value=${s.mode}]`).checked=true;
 form.shots.value=String(s.shots);form.keeper.value=s.keeper;
 form.minSpend.value=Number(s.minSpend).toLocaleString('id-ID');
 for(const key of ['utamaMin','utamaMax','spesialMin','spesialMax'])form[key].value=String(s.odds[key]);
 renderPreview();
}

function renderPreview(){
 const form=$('settingsForm');
 const odds=Object.fromEntries(['utamaMin','utamaMax','spesialMin','spesialMax'].map(key=>[key,Number(form[key].value)||0]));
 const shots=Number(form.shots.value)||3;
 const max=shots*2000;
 const body=$('previewRows');body.replaceChildren();
 for(const f of [0,0.25,0.5,0.75,1]){
  const utama=odds.utamaMin+(odds.utamaMax-odds.utamaMin)*f;
  const spesial=Math.min(100-utama,odds.spesialMin+(odds.spesialMax-odds.spesialMin)*f);
  const row=body.insertRow();
  for(const text of [num(Math.round(max*f)),`${Math.round(utama)}%`,`${Math.round(spesial)}%`,`${Math.round(Math.max(0,100-utama-spesial))}%`])row.insertCell().textContent=text;
 }
}

function prizeRow(prize){
 const row=$('prizeRow').content.firstElementChild.cloneNode(true);
 const image=row.querySelector('[data-f=image]');
 for(const path of data.images){const option=document.createElement('option');option.value=path;option.textContent=path.includes('/uploads/')?`foto asli · ${path.split('/').pop().replace(/-[a-f0-9]{8}\.(webp|png|jpg)$/,'')}`:path.split('/').pop().replace(/\.(webp|jpg)$/,'');image.append(option);}
 image.value=prize.image||data.images[0];
 const preview=row.querySelector('img');preview.src=image.value;
 image.addEventListener('change',()=>{preview.src=image.value;});
 row.dataset.id=prize.id||'';
 row.querySelector('[data-f=name]').value=prize.name||'';
 row.querySelector('[data-f=detail]').value=prize.detail||'';
 row.querySelector('[data-f=voucherCode]').value=prize.voucherCode||'';
 row.querySelector('[data-f=minimumPurchase]').value=prize.minimumPurchase??0;
 row.querySelector('[data-f=tier]').value=prize.tier||'hiburan';
 row.querySelector('[data-f=kind]').value=prize.kind||'product';
 row.querySelector('[data-f=stock]').value=prize.stock??0;
 row.querySelector('[data-f=given]').textContent=prize.given||0;
 row.querySelector('[data-f=active]').checked=prize.active!==false;
 row.querySelector('[data-remove]').addEventListener('click',()=>row.remove());
 const upload=row.querySelector('[data-upload]');
 upload?.addEventListener('change',async()=>{
  const file=upload.files?.[0];upload.value='';
  if(!file)return;
  if(!row.dataset.id){notice('Simpan hadiah baru dulu, baru unggah fotonya.');return;}
  const label=upload.closest('.upload-btn');label?.classList.add('busy');
  try{
   const dataUrl=await shrinkImage(file);
   const reply=await api('/api/admin/prize-image',{id:row.dataset.id,data:dataUrl});
   data.images=reply.images||data.images;
   const saved=reply.prizes?.find(item=>item.id===row.dataset.id)?.image;
   if(saved){
    if(![...image.options].some(option=>option.value===saved)){const option=document.createElement('option');option.value=saved;option.textContent='foto asli (unggahan)';image.prepend(option);}
    image.value=saved;preview.src=saved;
   }
   notice('Foto asli tersimpan dan langsung dipakai di game.');
  }catch(error){if(error.status===401)showLogin(error.message);else notice(error.message);}
  finally{label?.classList.remove('busy');}
 });
 return row;
}

/* Perkecil foto di browser (maks. 900 px, WebP) supaya unggahan ringan di HP petugas. */
async function shrinkImage(file){
 if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw new Error('Pilih foto PNG, JPG atau WebP.');
 if(file.size>15*1024*1024)throw new Error('Foto terlalu besar (maks. 15 MB).');
 const bitmap=await createImageBitmap(file);
 const scale=Math.min(1,900/Math.max(bitmap.width,bitmap.height));
 const canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
 bitmap.close?.();
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.86));
 if(!blob)throw new Error('Foto tidak bisa diproses di browser ini.');
 return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Foto tidak bisa dibaca.'));reader.readAsDataURL(blob);});
}

function renderPrizes(prizes){$('prizeRows').replaceChildren(...prizes.map(prizeRow));}

function renderHistory(){
 const body=$('historyRows');body.replaceChildren();
 const query=$('search').value.trim().toLowerCase();
 const items=data.history.filter(item=>!query||item.id.toLowerCase().includes(query)||String(item.prize?.name||'').toLowerCase().includes(query)||String(item.prize?.voucherCode||'').toLowerCase().includes(query));
 if(!items.length){const row=body.insertRow();const cell=row.insertCell();cell.colSpan=7;cell.className='empty';cell.textContent=data.history.length?'Tidak ada yang cocok.':'Belum ada main resmi.';return;}
 for(const item of items){
  const row=body.insertRow();
  const prize=item.prize?`${item.prize.name} (${TIER[item.prize.tier]||'-'})`:'Tanpa hadiah';
  const cells=[item.id,time(item.at),item.auto?'Tap otomatis':'Manual',num(item.points),`${item.goals}/${item.total}${item.flashGoals?` · ${item.flashGoals} flash`:''}`,prize];
  for(const text of cells){const cell=row.insertCell();cell.textContent=text;}
  const cell=row.insertCell();
  if(item.prize){
   const box=document.createElement('input');box.type='checkbox';box.checked=Boolean(item.handed);box.setAttribute('aria-label',`Hadiah ${item.id} sudah diserahkan`);
   box.addEventListener('change',async()=>{try{apply(await api('/api/admin/handed',{id:item.id,handed:box.checked}));}catch(error){box.checked=!box.checked;handle(error);}});
   cell.append(box);
  }else cell.textContent='-';
 }
}

function sheetLine(s){
 if(!s?.connected)return 'Belum tersambung. Buka tab Google Sheet untuk menyambungkan Apps Script ke Sheet atasan.';
 const modeLabel=s.mode==='service-account'?'API Service Account':'Apps Script';
 const parts=[`Jalur: ${modeLabel}`];
 if(s.lastOkAt)parts.push(`terakhir terkirim ${time(s.lastOkAt)} WIB`);
 if(s.lastPullAt)parts.push(`stok dicek ${time(s.lastPullAt)} WIB`);
 if(s.lastError)parts.push(`Masalah: ${s.lastError}`);
 return parts.join(' · ');
}

function renderSheet(){
 const s=sheet||{};
 $('sheetSummary').textContent=sheetLine(s);
 const link=$('sheetOpen');link.hidden=!s.link;if(s.link)link.href=s.link;
 const inline=$('sheetInlineLink');if(inline&&s.link)inline.href=s.link;
 const form=$('sheetForm');
 if(document.activeElement!==form.url)form.url.value=s.url||'';
 if(document.activeElement!==form.link)form.link.value=s.link||'';
 $('sheetStatus').textContent=sheetLine(s);
 $('sheetStatus').className=`sheet-status${s.lastError?' bad':s.lastOkAt?' ok':''}`;
}

async function loadScript(){
 if(scriptLoaded)return;
 try{
  const response=await fetch('/api/admin/sheet/script',{credentials:'same-origin'});
  if(!response.ok)throw new Error('Kode belum bisa dimuat.');
  $('scriptText').value=await response.text();scriptLoaded=true;
 }catch(error){$('scriptText').value=error.message;}
}

function apply(json){
 if(json.sheet)sheet=json.sheet;
 if(json.settings)data=json;
 render();
}

function handle(error){
 if(error.status===401){showLogin(error.message);return;}
 notice(error.message);
}

async function load(){
 try{
  const pub=await api('/api/state');
  if(!pub.staff){showLogin();return;}
  const json=await api('/api/admin/state');
  sheet=json.sheet;data=json;render();
 }catch(error){
  if(error.status===401)showLogin();
  else showLogin(error.message);
  return;
 }
 let wanted=null;
 const hash=String(location.hash||'').replace(/^#/,'').toLowerCase();
 const qTab=new URLSearchParams(location.search).get('tab')?.toLowerCase()||'';
 const key=hash||qTab;
 if(key)wanted=`tab-${key}`;
 else{try{wanted=sessionStorage.getItem('fg-admin-tab');}catch{}}
 const tab=tabs.find(item=>item.id===wanted);if(tab)selectTab(tab);
}

$('loginForm').addEventListener('submit',async event=>{
 event.preventDefault();
 try{await api('/api/login',{pin:$('pin').value});$('pin').value='';await load();}
 catch(error){$('loginError').textContent=error.message;}
});
$('logout').addEventListener('click',async()=>{try{await api('/api/logout',{});}finally{scriptLoaded=false;$('scriptText').value='';showLogin();}});

const settingsForm=$('settingsForm');
settingsForm.minSpend.addEventListener('input',event=>{const digits=event.target.value.replace(/\D/g,'').slice(0,9);event.target.value=digits?Number(digits).toLocaleString('id-ID'):'';});
for(const key of ['utamaMin','utamaMax','spesialMin','spesialMax','shots'])settingsForm[key].addEventListener('input',renderPreview);
settingsForm.addEventListener('submit',async event=>{
 event.preventDefault();
 const form=event.target;
 const odds=Object.fromEntries(['utamaMin','utamaMax','spesialMin','spesialMax'].map(key=>[key,Number(form[key].value.replace(/\D/g,''))]));
 const body={mode:form.querySelector('[name=mode]:checked')?.value,shots:Number(form.shots.value),keeper:form.keeper.value,minSpend:Number(form.minSpend.value.replace(/\D/g,'')),odds};
 try{apply(await api('/api/admin/settings',body));flash('settingsSaved','Tersimpan.');}
 catch(error){flash('settingsSaved',error.message);if(error.status===401)showLogin(error.message);}
});

$('addPrize').addEventListener('click',()=>{
 const row=prizeRow({name:'',detail:'',voucherCode:'',minimumPurchase:0,tier:'hiburan',kind:'product',stock:0,image:data.images[0],active:true});
 $('prizeRows').append(row);row.querySelector('[data-f=name]').focus();
});
$('savePrizes').addEventListener('click',async()=>{
 const prizes=[...$('prizeRows').rows].map(row=>({
  id:row.dataset.id,
  name:row.querySelector('[data-f=name]').value,
  detail:row.querySelector('[data-f=detail]').value,
  voucherCode:row.querySelector('[data-f=voucherCode]').value,
  minimumPurchase:Number(row.querySelector('[data-f=minimumPurchase]').value)||0,
  tier:row.querySelector('[data-f=tier]').value,
  kind:row.querySelector('[data-f=kind]').value,
  stock:Number(row.querySelector('[data-f=stock]').value),
  image:row.querySelector('[data-f=image]').value,
  active:row.querySelector('[data-f=active]').checked
 }));
 try{apply(await api('/api/admin/prizes',{prizes}));flash('prizesSaved','Hadiah tersimpan.');}
 catch(error){flash('prizesSaved',error.message);if(error.status===401)showLogin(error.message);}
});

$('search').addEventListener('input',renderHistory);

$('copyScript').addEventListener('click',async()=>{
 await loadScript();
 const text=$('scriptText').value;
 try{await navigator.clipboard.writeText(text);notice('Kode Apps Script tersalin.');}
 catch{$('scriptText').select();notice('Tekan Ctrl+C / salin manual: kode sudah dipilih.');}
});
$('sheetForm').addEventListener('submit',async event=>{
 event.preventDefault();
 const form=event.target;
 $('sheetStatus').textContent='Menyimpan dan menghubungi Google…';$('sheetStatus').className='sheet-status';
 try{
  const saved=await api('/api/admin/sheet',{url:form.url.value.trim(),link:form.link.value.trim()});
  sheet=saved.sheet;renderSheet();
  if(sheet.connected){
   const tested=await api('/api/admin/sheet/test',{});
   sheet=tested.sheet;renderSheet();
   notice(`Tersambung ke "${tested.name||'Google Sheet'}". Data sudah dikirim.`);
  }else notice('Sambungan Sheet dilepas.');
 }catch(error){
  try{sheet=(await api('/api/admin/state')).sheet;}catch{}
  renderSheet();$('sheetStatus').textContent=error.message;$('sheetStatus').className='sheet-status bad';
  if(error.status===401)showLogin(error.message);
 }
});
$('sheetPush').addEventListener('click',async()=>{
 try{sheet=(await api('/api/admin/sheet/push',{})).sheet;renderSheet();notice('Sheet diperbarui.');}
 catch(error){handle(error);try{sheet=(await api('/api/admin/state')).sheet;renderSheet();}catch{}}
});
$('sheetPull').addEventListener('click',async()=>{
 try{const json=await api('/api/admin/sheet/pull',{});apply(json);notice(json.changed?`${json.changed} stok diubah dari Sheet.`:'Tidak ada ubahan stok di Sheet.');}
 catch(error){handle(error);}
});

setInterval(async()=>{
 if($('dash').hidden||document.hidden)return;
 try{const json=await api('/api/admin/state');sheet=json.sheet;data=json;renderLive();}catch{}
},30000);

load();
