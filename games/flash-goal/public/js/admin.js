/* Panel petugas: login PIN, mode resmi, hadiah/stok, riwayat dan CSV.
   Semua aturan tetap divalidasi server; halaman ini hanya formulir. */
const $=id=>document.getElementById(id);
let data=null;

async function api(path,body){
 const options=body?{method:'POST',headers:{'Content-Type':'application/json','x-flashgoal-client':'web'},body:JSON.stringify(body),credentials:'same-origin'}:{credentials:'same-origin'};
 const response=await fetch(path,options);
 const json=await response.json().catch(()=>({}));
 if(!response.ok){const error=new Error(json.error||'Server sedang sibuk.');error.status=response.status;throw error;}
 return json;
}

const rupiah=value=>`Rp${Number(value||0).toLocaleString('id-ID')}`;
const time=value=>new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'short',timeStyle:'short'}).format(value);
function flash(id,text){const node=$(id);node.textContent=text;setTimeout(()=>{if(node.textContent===text)node.textContent='';},3500);}

function showLogin(message=''){
 $('loginCard').hidden=false;$('dash').hidden=true;$('logout').hidden=true;
 $('loginError').textContent=message;$('pin').focus();
}

function render(){
 $('loginCard').hidden=true;$('dash').hidden=false;$('logout').hidden=false;
 const s=data.settings;
 $('statMode').textContent=s.mode==='live'?'RESMI':'DEMO';
 $('statMode').className=s.mode==='live'?'live':'';
 $('statToday').textContent=data.stats.todayPlays;
 $('statPlays').textContent=data.stats.plays;
 $('statStock').textContent=data.stats.stock;
 const form=$('settingsForm');
 form.querySelector(`[name=mode][value=${s.mode}]`).checked=true;
 form.shots.value=String(s.shots);form.keeper.value=s.keeper;form.rule.value=s.rule;
 form.minSpend.value=Number(s.minSpend).toLocaleString('id-ID');
 renderPrizes(data.prizes);
 renderHistory();
}

function prizeRow(prize){
 const row=$('prizeRow').content.firstElementChild.cloneNode(true);
 const image=row.querySelector('[data-f=image]');
 for(const path of data.images){const option=document.createElement('option');option.value=path;option.textContent=path.split('/').pop().replace('.webp','');image.append(option);}
 image.value=prize.image||data.images[0];
 const preview=row.querySelector('img');preview.src=image.value;
 image.addEventListener('change',()=>{preview.src=image.value;});
 row.dataset.id=prize.id||'';
 row.querySelector('[data-f=name]').value=prize.name||'';
 row.querySelector('[data-f=detail]').value=prize.detail||'';
 row.querySelector('[data-f=kind]').value=prize.kind||'product';
 row.querySelector('[data-f=minGoals]').value=prize.minGoals??0;
 row.querySelector('[data-f=stock]').value=prize.stock??0;
 row.querySelector('[data-f=given]').textContent=prize.given||0;
 row.querySelector('[data-f=active]').checked=prize.active!==false;
 row.querySelector('[data-remove]').addEventListener('click',()=>row.remove());
 return row;
}

function renderPrizes(prizes){
 const body=$('prizeRows');body.replaceChildren(...prizes.map(prizeRow));
}

function renderHistory(){
 const body=$('historyRows');body.replaceChildren();
 if(!data.history.length){const row=body.insertRow();const cell=row.insertCell();cell.colSpan=7;cell.className='empty';cell.textContent='Belum ada main resmi.';return;}
 for(const item of data.history){
  const row=body.insertRow();
  const cells=[item.id,time(item.at),item.order?.number||'-',rupiah(item.order?.amount),`${item.goals}/${item.total}${item.flashGoals?` · ${item.flashGoals} flash`:''}`,item.prize?.name||'Tanpa hadiah'];
  for(const text of cells){const cell=row.insertCell();cell.textContent=text;}
  const cell=row.insertCell();
  if(item.prize){
   const box=document.createElement('input');box.type='checkbox';box.checked=Boolean(item.handed);box.setAttribute('aria-label',`Hadiah ${item.id} sudah diserahkan`);
   box.addEventListener('change',async()=>{try{data=await api('/api/admin/handed',{id:item.id,handed:box.checked});render();}catch(error){box.checked=!box.checked;handle(error);}});
   cell.append(box);
  }else cell.textContent='-';
 }
}

function handle(error){
 if(error.status===401){showLogin(error.message);return;}
 alertBox(error.message);
}
function alertBox(message){flash('prizesSaved',message);flash('settingsSaved',message);}

async function load(){
 try{data=await api('/api/admin/state');render();}
 catch(error){if(error.status===401)showLogin();else showLogin(error.message);}
}

$('loginForm').addEventListener('submit',async event=>{
 event.preventDefault();
 try{await api('/api/login',{pin:$('pin').value});$('pin').value='';await load();}
 catch(error){$('loginError').textContent=error.message;}
});
$('logout').addEventListener('click',async()=>{try{await api('/api/logout',{});}finally{showLogin();}});
$('settingsForm').minSpend.addEventListener('input',event=>{const digits=event.target.value.replace(/\D/g,'').slice(0,9);event.target.value=digits?Number(digits).toLocaleString('id-ID'):'';});
$('settingsForm').addEventListener('submit',async event=>{
 event.preventDefault();
 const form=event.target;
 const body={mode:form.querySelector('[name=mode]:checked')?.value,shots:Number(form.shots.value),keeper:form.keeper.value,rule:form.rule.value,minSpend:Number(form.minSpend.value.replace(/\D/g,''))};
 try{data=await api('/api/admin/settings',body);render();flash('settingsSaved','Tersimpan.');}
 catch(error){handle(error);}
});
$('addPrize').addEventListener('click',()=>{
 const row=prizeRow({name:'',detail:'',kind:'product',minGoals:0,stock:0,image:data.images[data.images.length-1],active:true});
 $('prizeRows').append(row);row.querySelector('[data-f=name]').focus();
});
$('savePrizes').addEventListener('click',async()=>{
 const prizes=[...$('prizeRows').rows].map(row=>({
  id:row.dataset.id,
  name:row.querySelector('[data-f=name]').value,
  detail:row.querySelector('[data-f=detail]').value,
  kind:row.querySelector('[data-f=kind]').value,
  minGoals:Number(row.querySelector('[data-f=minGoals]').value),
  stock:Number(row.querySelector('[data-f=stock]').value),
  image:row.querySelector('[data-f=image]').value,
  active:row.querySelector('[data-f=active]').checked
 }));
 try{data=await api('/api/admin/prizes',{prizes});render();flash('prizesSaved','Hadiah tersimpan.');}
 catch(error){handle(error);}
});

load();
