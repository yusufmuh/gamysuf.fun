'use strict';

/* Daftar game bawaan hub. Setiap entri memuat teks panduan untuk halaman
   depan dan adapter kecil yang membaca respons hasil permainan di gateway,
   supaya XP dan kartu koleksi dicatat di server (tidak bisa dipalsukan dari
   browser). Menambah game Node baru = tambah folder games/<slug> berisi
   server.cjs dengan createApp({cloud}) lalu tambah satu entri di sini. */
const RARITY={bundling:'legendary',grand:'legendary',voucher:'rare',fanservice:'epic',collab:'epic',product:'common',newuser:'common'};
const rarityOf=tier=>RARITY[tier]||'common';
const prizeCard=prize=>prize&&!['zonk','empty','bonus'].includes(prize.tier)
 ?{cardId:prize.id,name:prize.name||prize.fullName,image:prize.image,rarity:rarityOf(prize.tier)}
 :null;
const HEART_HOST_IDS=['zoro','sanji'];
const HEART_SERVICE_IDS=['cinderella','twirl','whisper','offering','vow','hug','pat'];
function heartMomentImage(hostId,serviceId){
 if(!HEART_HOST_IDS.includes(hostId)||!HEART_SERVICE_IDS.includes(serviceId))return null;
 return `/assets/stickers/${hostId}-${serviceId}.webp`;
}
// ID kartu = ID album lama; ganti artwork atau nama tidak mereset koleksi pemain.
function heartMomentCard(host,service,name){
 const image=heartMomentImage(host?.id,service?.id);
 return image?{cardId:`${host.id}-${service.id}`,name:name||`${service.name} · ${host.name}`,image,rarity:'epic'}:null;
}
function domainRewardCard(reward,host){
 if(!reward?.id)return null;
 if(reward.track==='fanservice')return host?.id?{cardId:`${host.id}-${reward.id}`,name:`${reward.name} · ${host.name}`,image:host.image,rarity:'epic'}:null;
 return {cardId:reward.id,name:reward.name,image:reward.image,rarity:reward.id.startsWith('voucher-')?'rare':'common'};
}
function slingRewardCard(ticket){
 if(!ticket?.itemId)return null;
 const bloomHost=ticket.hostId==='zoro'?{name:'Zoro',image:'/assets/hosts/zoro-fullbody.png'}:ticket.hostId==='sanji'?{name:'Sanji',image:'/assets/hosts/sanji-fullbody.png'}:null;
 return {cardId:ticket.hostId?ticket.hostId+'-'+ticket.itemId:ticket.itemId,name:ticket.hostName?ticket.itemName+' · '+(bloomHost?.name||ticket.hostName):ticket.itemName,image:bloomHost?.image||ticket.image,rarity:ticket.hostId?'epic':'common'};
}
const FLASH_RARITY={utama:'legendary',spesial:'epic',hiburan:'common'};
const flashGoalRarity=prize=>FLASH_RARITY[prize?.tier]||'common';

/* Event booth yang menyatukan beberapa game di beranda. Game tetap berdiri
   sendiri; eventGroup hanya mengelompokkan tampilan. Jadwal cosplayer tanpa
   jam karena jam sesi diumumkan langsung oleh petugas booth. */
const EVENTS={
 'bsi-flash-2027':{
  id:'bsi-flash-2027',title:'Bpedia × BSI FLASH 2027',place:'BSI Sport Center UBSI Kampus BSD',dates:'10 & 16 Des 2026',
  startDate:'2026-12-10',endDate:'2026-12-16',page:'/g/flash-goal/',
  headline:'BIPY FLASH GOAL! 3.3 — Adu Penalti 3D di Booth Bpedia.',
  summary:'Tiga tendangan penalti 3D ala PES/FIFA melawan Bipy kiper (Tap Otomatis Gacha atau Manual). Belanja min. Rp50.000 non-COD di aplikasi Bpedia: 100% pasti dapat hadiah!',
  teaser:'Opening 10 Des & Closing 16 Des · 3 nyawa pasti dapat hadiah',
  logo:'/hub/assets/covers/flash-goal.jpg?v=1.30.0',schedule:[]
 },
 'trademark-2026':{
  id:'trademark-2026',title:'Trademark Market × JKTGO',place:'Trans Convention Centre',dates:'5–8 Nov 2026',
  startDate:'2026-11-05',endDate:'2026-11-08',page:'/g/domain/',
  headline:'Gojo vs Geto: Bipy Domain Clash.',
  summary:'Infinity Convergence dan Spirit Absorption: otomatis satu ketukan atau kontrol layar sentuh, lalu buka portal hadiah dan tiket hasil.',
  teaser:'13 Bipy · dua domain · sekali klik atau sentuh',
  logo:'/g/domain/assets/scene/domain-city.png',schedule:[]
 },
 'market-in-6':{
  id:'market-in-6',title:'Marketing 6.0',place:'Urban Forest Cipete',city:'Jakarta',dates:'3–4 Okt 2026',
  startDate:'2026-10-03',endDate:'2026-10-04',page:'/market-in',
  headline:'Dua game, satu booth Bpedia.',
  summary:'Gacha Pop untuk hadiah beauty dan voucher belanja, Grand Line Desire untuk kartu fanservice bersama Zoro & Sanji. Dua game berbeda, satu profil dan satu album koleksi.',
  cosplay:'Zoro & Sanji hadir 3–4 Okt — dua hari di booth Bpedia',
  teaser:'Gacha Pop & Grand Line Desire di satu booth. Zoro & Sanji hadir dua hari.',
  logo:'/hub/assets/market-in/market-in-6.webp?v=1.30.0',
  schedule:[
   {date:'2026-10-03',day:'Sabtu',label:'Sabtu, 3 Okt 2026',hosts:['Zoro','Sanji'],note:'Hari pertama di booth Bpedia. Jam sesi foto dan fanservice diumumkan petugas.'},
   {date:'2026-10-04',day:'Minggu',label:'Minggu, 4 Okt 2026',hosts:['Zoro','Sanji'],note:'Hari kedua di booth Bpedia. Datang lagi untuk melengkapi kartumu.'}
  ]
 }
};

const GAMES=[
 {
  slug:'spin',
  title:'Spin Wheels',
  brandTitle:'Bpedia Spin & Win',
  event:'Pesta Folka 2026',
  mechanic:'Roda keberuntungan · Mystery Beauty Box',
  accent:'#E62B5E',
  cover:'/hub/assets/covers/spin.jpg?v=1.1.0',
  tagline:'Putar roda, buka Mystery Beauty Box, temukan kartu favorit.',
  description:'Roda hadiah dengan produk PINKFLASH, FOCALLURE, SALSA, dan voucher belanja Bpedia. Kalau jarum berhenti di Mystery Beauty Box, kamu memilih satu dari tiga kotak dan semuanya berhadiah.',
  howTo:[
   'Pilih Demo untuk bermain online, lalu tekan tombol Putar atau Spasi.',
   'Tunggu roda berhenti. Hadiahnya langsung muncul sebagai kartu.',
   'Jarum di Mystery Beauty Box? Pilih satu dari tiga kotak; tidak ada zonk di dalamnya.',
   'Setiap hadiah baru masuk album koleksi dan menambah XP.'
  ],
  tips:['Mystery Beauty Box adalah jalan tercepat mendapat kartu langka.','Main tiap hari untuk menjaga streak dan misi harian.'],
  controls:[['Sentuh / klik','Putar roda atau pilih kotak'],['Spasi','Putar roda'],['M','Senyap']],
  admin:{path:'admin.html',login:'Username johan123, password = ADMIN_PIN'},
  loginRoutes:['/api/login'],
  resultRoutes:['/api/spin','/api/bonus'],
  extract(_route,json){
   if(!json||json.stage!=='result')return null;
   if(json.prize?.tier==='zonk')return {zonk:true};
   return prizeCard(json.prize);
  },
  cards(state){return state.prizes.map(prizeCard).filter(Boolean);},
  engineOptions(real){return {layoutSeed:real.layoutSeed};}
 },
 {
  slug:'nyapit',
  title:'Nyapit Bareng Bpedia',
  brandTitle:'NYAPIT BARENG BPEDIA',
  event:'Cozzone UP 2026',
  mechanic:'Mesin capit digital · maskot B!',
  accent:'#7B3FC4',
  cover:'/hub/assets/covers/nyapit.jpg?v=1.1.0',
  tagline:'Bidik kapsul, jatuhkan capit, dan rasakan tegangnya detik terakhir.',
  description:'Mesin capit penuh kapsul hadiah dengan maskot B! yang berlarian. Kamu mengarahkan capit ke kapsul pilihan; hadiah ditentukan mesin secara acak saat capit mengangkat kapsul.',
  howTo:[
   'Tekan Main Sekarang. Koin virtual masuk, gratis.',
   'Arahkan capit dengan panah, A/D, atau klik langsung kapsul di dalam kaca.',
   'Tekan Capit Sekarang atau Spasi untuk menurunkan capit.',
   'Kapsul yang terangkat terbuka jadi kartu hadiah lengkap dengan kode NY-.'
  ],
  tips:['Mengaduk bola dengan menggeser tidak menghabiskan percobaan.','Voucher pengguna baru bisa langsung dipakai di aplikasi Bpedia.'],
  controls:[['Sentuh / geser','Bidik kapsul'],['← → / A D','Gerakkan capit'],['Spasi / Enter','Turunkan capit'],['M','Senyap']],
  admin:{path:'admin.html',login:'PIN = ADMIN_PIN'},
  loginRoutes:['/api/login'],
  resultRoutes:['/api/play'],
  extract(_route,json){
   if(!json?.prize)return null;
   if(json.prize.tier==='zonk')return {zonk:true};
   return prizeCard(json.prize);
  },
  cards(state){return state.prizes.map(prizeCard).filter(Boolean);}
 },
 {
  slug:'drop',
  title:'Bipy Beauty Drop',
  brandTitle:'BIPY BEAUTY DROP',
  event:'TAKEOVER X 2026',
  mechanic:'Papan pin vault · kapsul mekar · kartu koleksi',
  accent:'#F5B83D',
  cover:'/hub/assets/covers/drop.jpg?v=1.1.0',
  tagline:'Bipy menjatuhkan kapsul kelopak; tunggu ia mekar jadi kartu hadiah.',
  description:'Kapsul memantul di papan pin bergaya The Vault of Time, mendarat di pintu misteri, lalu mekar menjadi kartu koleksi berkilau. Ada juga Gacha Fanservice bersama cosplayer Zoro & Sanji.',
  howTo:[
   'Pilih Beauty Drop, isi nama (opsional), lalu tekan DROP! atau Spasi.',
   'Kapsul memantul di 10 baris pin dan mendarat di salah satu pintu vault.',
   'Kapsul bergetar lalu mekar menjadi kartu hadiah; kuncup berarti belum mekar.',
   'Coba juga Gacha Fanservice: pilih cosplayer, lalu kapsul memilih fanservice-mu.'
  ],
  tips:['Semua kapsul berpeluang sama: murni hoki, tanpa persentase.','Kartu fanservice terhitung kartu epik di album.'],
  controls:[['Sentuh / klik','DROP! atau pilih cosplayer'],['Spasi / Enter','Aktifkan tombol yang dipilih'],['1 / 2','Pilih game di beranda'],['Esc','Kembali']],
  admin:{path:'admin.html',login:'PIN = ADMIN_PIN'},
  loginRoutes:['/api/login'],
  resultRoutes:['/api/play'],
  extract(_route,json){
   if(!json)return null;
   if(json.game==='fanservice'&&json.fanservice)return {cardId:`fs-${json.fanservice.id}`,name:`Fanservice ${json.fanservice.name}`,image:json.host?.id==='zoro'?'/assets/images/host-zoro.jpg':'/assets/images/host-sanji.jpg',rarity:'epic'};
   if(!json.prize)return null;
   if(json.prize.tier==='zonk')return {zonk:true};
   return prizeCard(json.prize);
  },
  cards(state){
   return [
    ...state.prizes.map(prizeCard).filter(Boolean),
    ...(state.fanservices||[]).map((item,index)=>({cardId:`fs-${item.id}`,name:`Fanservice ${item.name}`,image:index%2?'/assets/images/host-zoro.jpg':'/assets/images/host-sanji.jpg',rarity:'epic'}))
   ];
  }
 },
 {
  slug:'gacha',
  title:'Bipy Gacha Pop',
  brandTitle:'BIPY GACHA POP',
  event:'Marketing 6.0',
  eventGroup:'market-in-6',
  mechanic:'Mesin gacha satu tap · kapsul pop · kartu stiker',
  accent:'#39A7E5',
  cover:'/hub/assets/covers/gacha.jpg?v=1.30.0',
  tagline:'Sekali tap: tuas berputar, kapsul keluar, lalu pop jadi kartu stiker hadiah.',
  description:'Mesin kapsul gashapon bergaya Y2K Marketing 6.0. Cukup satu tap, tanpa isian apa pun: kapsul menggelinding dari corong lalu pop menjadi kartu stiker. Isinya Bundling Paket 1–3, kuas set kolab karakter, Saput Mickey, voucher belanja Bpedia, serta produk PINKFLASH & FOCALLURE.',
  howTo:[
   'Tekan GACHA!, sentuh mesinnya, atau tekan Spasi. Nama boleh dikosongkan.',
   'Tuas berputar dan kapsul di kubah berguncang, lalu satu kapsul keluar dari corong.',
   'Kapsul pop menjadi kartu stiker hadiah lengkap dengan kode GP-.',
   'Kelas hadiah tertera di kartu: bundling legendaris, kolab karakter epik, voucher belanja langka, beauty pick umum.'
  ],
  quickStart:['Tekan GACHA! sekali saja.','Kapsul keluar dan pop jadi kartu stiker.','Tunjukkan kode GP- ke petugas booth.'],
  tips:['Setiap kapsul berpeluang sama: murni hoki, tanpa persentase.','Kartu kolab karakter dihitung epik dan voucher belanja dihitung langka di album.'],
  controls:[['Sentuh / klik','GACHA! atau sentuh mesin'],['Spasi / Enter','Putar tuas'],['N','Isi nama (opsional)'],['M','Senyap'],['Esc','Tutup kartu hasil']],
  admin:{path:'admin.html',login:'PIN = ADMIN_PIN'},
  loginRoutes:['/api/login'],
  resultRoutes:['/api/play'],
  extract(_route,json){
   if(!json?.prize)return null;
   if(json.prize.tier==='empty')return {zonk:true};
   return prizeCard(json.prize);
  },
  cards(state){return state.prizes.map(prizeCard).filter(Boolean);}
 },
 {
  slug:'heart',title:'Bipy Grand Line Desire',brandTitle:'BIPY GRAND LINE DESIRE',event:'Marketing 6.0',eventGroup:'market-in-6',
  mechanic:'Zoro & Sanji fanservice · atraksi gacha atau pilih momen · poster bounty',accent:'#D45778',cover:'/hub/assets/covers/heart.jpg?v=1.30.0',
  tagline:'Kartu fanservice Zoro & Sanji bergaya poster bounty. Harga normal dicoret, gratis untuk pelanggan Bpedia.',
  description:'Belanja Rp100.000 di booth untuk Gacha Fanservice, atau Rp150.000 untuk memilih fanservice favoritmu. Pilih Zoro dengan dek hijau atau Sanji dengan dek kuning. Kenali tujuh cuplikannya, lihat atraksi Bipy, lalu ketuk kartu untuk membuka momen dan membaliknya menjadi poster bounty GRATIS.',
  howTo:['Pilih Zoro atau Sanji terlebih dahulu.','Belanja Rp100.000: kenali kartu, lihat Bipy mengocok, lalu pilih satu kartu tertutup.','Belanja Rp150.000: ketuk bagian mana pun pada kartu favoritmu untuk langsung membukanya.','Ketuk hasil kartu untuk membalik ke poster bounty. Demo online gratis untuk mencoba.'],
  quickStart:['Pilih Zoro atau Sanji.','Gacha Rp100.000 atau pilih momen Rp150.000.','Buka kartu, cuplikan Bipy, dan poster bounty.'],
  tips:['Kenali ketujuh momen lewat cuplikan sebelum membuka kartu.','Setiap momen punya alternatif tanpa sentuhan. Tamu dan cosplayer boleh berhenti kapan saja.'],
  controls:[['Sentuh / klik','Pilih karakter, mode, dan kartu'],['Tab / Enter','Pindah dan pilih kartu dengan keyboard'],['M','Senyap'],['Esc','Tutup pilihan atau selesaikan kartu']],
  admin:{path:'admin.html',login:'PIN booth Game 5: 1234'},loginRoutes:['/api/login'],resultRoutes:['/api/play'],
  extract(_route,json){return heartMomentCard(json?.host,json?.service);},
  cards(state){
   const named=(list,id)=>({id,name:list?.find(item=>item.id===id)?.name});
   if(Array.isArray(state.cards)&&state.cards.length)return state.cards.map(card=>heartMomentCard(named(state.hosts,card.hostId),named(state.services,card.serviceId),card.name)).filter(Boolean);
   return state.hosts.flatMap(host=>state.services.map(service=>heartMomentCard(host,service))).filter(Boolean);
  }
 },
 {
  slug:'domain',title:'Bipy Domain Clash',brandTitle:'BIPY DOMAIN CLASH',event:'Trademark Market × JKTGO',eventGroup:'trademark-2026',
  mechanic:'Infinity Convergence · Spirit Absorption · sekali klik atau layar sentuh',accent:'#168AFF',cover:'/g/domain/assets/characters/bipy-cast-atlas.png',
  tagline:'Gojo, Geto dan Bipy membuka dua aktivitas dalam satu festival.',
  description:'Bidik dan satukan energi di Infinity Convergence, atau rangkai delapan spirit di Spirit Absorption. Pilih Gojo biru-putih atau Suguru Geto ungu gelap; kenali 13 varian Bipy bergerak, tampilan ilustrasi dan model 3D. Kedua arena dapat selesai otomatis dari satu ketukan atau dimainkan dengan layar sentuh. Menu fanservice dan beauty terlihat sebelum mulai; demo bukan tiket booth.',
  howTo:['Langsung tekan Main sekali klik, atau pilih karakter/arena lebih dulu.','Otomatis berjalan segera; kontrol sentuh dapat dipilih.','Bidik energi atau sambungkan delapan spirit, lalu buka portal hadiah.','Tiket hasil demo masuk album; klaim booth mengikuti stok, verifikasi dan ketersediaan petugas.'],
  quickStart:['Tekan Main sekali klik untuk langsung bermain otomatis.','Satukan energi atau serap delapan spirit bersama Bipy.','Buka portal hadiah dan tiket hasil.'],
  tips:['Skor visual tidak mengubah undian hadiah server.','Peran cosplayer dan jadwal sesi dikonfirmasi petugas.'],
  controls:[['Sentuh / klik','Mulai, bidik energi atau rangkai spirit'],['Panah','Gerakkan bidikan'],['Tab / Enter','Pilih dan mulai']],
  admin:{path:'admin.html',login:'PIN = ADMIN_PIN'},loginRoutes:['/api/login'],resultRoutes:['/api/play'],
  extract(_route,json){return domainRewardCard(json?.reward,json?.host);},
  cards(state){return (state.rewards||[]).flatMap(reward=>reward.track==='fanservice'?(state.hosts||[]).map(host=>domainRewardCard(reward,host)):[domainRewardCard(reward)]).filter(Boolean);}
 },
 {
  slug:'sling',title:'Bipy Bloom Festival',brandTitle:'BIPY BLOOM FESTIVAL',event:'Petualangan Bpedia',
  mechanic:'Bipy Sling! · Roulette Fanservice · Pilih Momenmu',accent:'#A9194F',cover:'/hub/assets/covers/sling-bloom.webp',
  tagline:'Tarik Bipy, jelajahi taman bunga, dan buka momen bersama Zoro atau Sanji.',
  description:'Tiga pilihan dalam festival Bipy orisinal: ketapel dengan sepuluh kekuatan petualang, kartu momen keberuntungan, dan pilihan momen bersama Zoro atau Sanji. Jelajahi Kebun Embun, Lembah Cahaya, dan Taman Bintang. Main langsung dicatat server dan spreadsheet; pilih Demo untuk latihan tanpa stok resmi.',
  howTo:['Pilih Bipy Sling!, Roulette Fanservice, atau Pilih Momenmu.','Di arena, tarik Bipy atau gunakan bidikan otomatis. Tiga amunisi harus menembus penjaga dan menyentuh hadiah.','Pembelian Rp100.000 membuka gacha empat momen normal. Mulai Rp150.000, pilih satu momen normal atau spesial.','Mulai Rp50.000, sentuh peti hadiah di arena. Satu struk memberikan satu kesempatan sesuai tingkat pembelian.'],
  tips:['Suara dan tombol Kembali tersedia langsung di arena.','QR di beranda membuka unduhan aplikasi Bpedia; akun dibuat di aplikasi.'],
  controls:[['Sentuh / tarik','Bidik dan lepaskan Bipy'],['Pengaturan','Bidikan otomatis, sudut dan kekuatan'],['Sentuh / klik','Pilih karakter dan kartu momen']],
  admin:{path:'admin.html',login:'PIN petugas Game 8'},loginRoutes:[],resultRoutes:['/api/game/claim','/api/fanservice'],
  extract(_route,json){return slingRewardCard(json?.ticket);},
  cards(state){const config=state.config;return [...config.products.filter(item=>item.enabled).map(item=>slingRewardCard({itemId:item.id,itemName:item.name,image:item.image})),...config.hosts.filter(host=>host.enabled).flatMap(host=>config.fans.filter(fan=>fan.enabled).map(fan=>slingRewardCard({itemId:fan.id,itemName:fan.name,image:host.image,hostId:host.id,hostName:host.name})))];}
 },
 {
  slug:'flash-goal',title:'BIPY FLASH GOAL!',brandTitle:'BIPY FLASH GOAL! 3.3',event:'Bpedia × BSI FLASH 2027',eventGroup:'bsi-flash-2027',
  mechanic:'Adu penalti futsal 3D · Tap Otomatis (Gacha) & Manual · 3 nyawa pasti dapat hadiah',accent:'#EA2E61',cover:'/hub/assets/covers/flash-goal.jpg?v=1.30.0',
  tagline:'Tiga tendangan penalti 3D melawan Bipy kiper — makin tinggi poin, makin besar peluang Hadiah Utama!',
  description:'Stadion futsal 3D lengkap dengan Bipy penendang, Bipy kiper, ±720 penonton bersorak, Jumbotron dinamis, dan komentator bola Indonesia natural. Pilih Tap Otomatis (gacha sekali tap) atau Manual (arahkan bola ke zona petir FLASH = +2.000 poin). Tiga nyawa, 100% pasti dapat hadiah!',
  howTo:[
   'Di booth Bpedia × BSI FLASH: ambil freebies → scan QR download & daftar App Bpedia → belanja min. Rp50.000 wajib non-COD → tunjukkan ke petugas, lalu langsung main.',
   'Pilih mode Tap Otomatis (sekali tap Bipy langsung menendang) atau Manual (tahan di gawang untuk membidik & isi tenaga, lepas untuk menendang).',
   'Incar zona petir FLASH yang menyala untuk FLASH GOAL (+2.000 poin). Setiap pemain punya 3 nyawa = 3 tendangan.',
   'Selesai 3 tendangan, undian gacha otomatis memutar hadiah — makin tinggi poinmu, makin besar peluang Hadiah Utama!'
  ],
  quickStart:['Pilih Tap Otomatis atau Manual.','Tiga tendangan penalti lawan Bipy kiper.','100% pasti dapat hadiah; poin tinggi naikkan peluang Utama!'],
  tips:['Di mode Manual, arahkan ke zona petir FLASH yang menyala agar kiper tidak bisa menepis dan raih +2.000 poin.','Main online selalu demo dan tercatat di Sheet 2; hadiah asli hanya dari main resmi di booth Bpedia setelah belanja non-COD min. Rp50.000.'],
  controls:[['TAP / Spasi','Tendang otomatis (mode Tap)'],['Tahan / seret','Bidik dan isi tenaga (Manual)'],['Lepas','Tendang bola (Manual)'],['Panah + Spasi','Bidik & tendang dengan keyboard'],['M','Senyap']],
  admin:{path:'admin.html',login:'PIN = ADMIN_PIN'},loginRoutes:['/api/login'],resultRoutes:['/api/play'],
  extract(_route,json){
   if(!json?.done||!json.result)return null;
   const prize=json.result.prize;
   if(!prize)return {zonk:true};
   return {cardId:prize.id,name:prize.name,image:prize.image,rarity:flashGoalRarity(prize)};
  },
  cards(state){return state.prizes.filter(prize=>prize.active).map(prize=>({cardId:prize.id,name:prize.name,image:prize.image,rarity:flashGoalRarity(prize)}));}
 }
];

module.exports={GAMES,EVENTS,rarityOf,heartMomentImage,HEART_HOST_IDS,HEART_SERVICE_IDS,domainRewardCard,slingRewardCard};
