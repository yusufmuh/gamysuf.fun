> **Live1.21.1 / Game8.4.1:** logo Bpedia × JKTGO × Trademark2026, panduanSCANME+Bipy ringkas dan teksfanservice terbaca. Baca [RELEASE-1.21.1](RELEASE-1.21.1.md). Live2November2026pukul18:25:47WIB; admin/Sheet18:32WIB484/0/484, auditreset tetap.

> **Live1.21 / Game8.4:** hadiah hiburan tiga miss, reset reservasi dengan audit, persentase stok dan kartu animasi. Baca [RELEASE-1.21.0](RELEASE-1.21.0.md).354endpoint publik lulus; stok484/0/484 terverifikasi17:37:58WIB2November2026.

# PRD — GAMYSUF ARCADE (hub 7 game Bpedia)

> Sumber kebenaran + catatan serah-terima. AI mana pun yang melanjutkan: baca sampai habis,
> lanjutkan dari **§10 Status**, dan perbarui §10–§11 sebelum berhenti (termasuk karena limit).

## 1. Ringkasan
| Item | Isi |
|---|---|
| Produk | Gamysuf Arcade 1.20.0: dashboard 7 game booth Bpedia + slot game tambahan |
| Domain | **gamysuf.fun** (Hostinger, akun pemilik) |
| Folder | `C:\Users\Yusuf\coding\00 game\00 gamysuf-arcade` |
| Repo | GitHub `yusufmuh/gamysuf.fun` — lihat §10 |
| Pemilik | Muhammad Yusuf |
| Runtime | Node.js ≥20 (rilis Hostinger 1.18 terverifikasi: 22), satu proses, dependensi produksi hanya `fflate` |

Permintaan pengguna: "buat 3 game menjadi 1 dashboard interaktif yang bisa mengakses 3 game dan bisa menambahkan 1 project game lain; upload ke GitHub; domain gamysuf.fun di Hostinger; dashboard semenarik mungkin; seluruh game berjalan di cloud; buat petunjuk dll. yang profesional, menarik, dan membuat pemain ketagihan."

## 2. Game yang disatukan
| Slug | Sumber (sumber kebenaran kode) | Mekanik | Event |
|---|---|---|---|
| `spin` | `../01 spenweels` (v2.6.0) | Roda + Mystery Beauty Box | Pesta Folka 2026 |
| `nyapit` | `../02 nyapit` (v1.4.0) | Mesin capit + maskot B! | Cozzone UP 2026 |
| `drop` | `../03 bipy-beauty-drop` (v1.0.0) | Papan pin + kapsul mekar + gacha fanservice | TAKEOVER X 2026 |
| `gacha` · Game 4 | `../04 bipy-gacha-pop` (v1.0.1, katalog v2) | Gacha satu tap, 20 hadiah / 497 kapsul awal, kartu stiker | Market-In 6.0 (3–4 Okt 2026) |
| `heart` · Game 5 | `../05 bipy-heart-parade` (v2.2.4) | Gacha Rp100.000 / Pilih Rp150.000, 7 menu × Zoro/Sanji, 14 kartu BP06, 50 stiker | Market-In 6.0 (3–4 Okt 2026) |

`games/<slug>/` hanyalah **salinan** berkas runtime (`npm run sync`). Ubah game di folder aslinya, lalu sync.
Kelima game memiliki opsi `cloud` di `server.cjs` masing-masing (commit di repo lokal game 01/02/03, perilaku desktop/.exe tidak berubah).

### Market-In 6.0: dua game dalam satu acara

Halaman `/market-in` mengelompokkan Game 4 `/g/gacha/` dan Game 5 `/g/heart/` melalui `eventGroup: market-in-6`. Pengelompokan ini berada di beranda dan halaman acara; kedua game tetap memiliki mekanik, hasil, dashboard petugas, serta data operasional sendiri. Lokasi: Urban Forest Cipete, Jakarta; tanggal 3–4 Oktober 2026. Zoro dan Sanji dijadwalkan hadir pada kedua hari. Jam sesi foto/fanservice diumumkan petugas, sehingga dokumentasi tidak menetapkan jam tanpa sumber.

Game 4 memakai katalog final 20 hadiah/497 kapsul awal, termasuk voucher 25%, 50%, dan Rp100.000. Migrasi katalog v1→v2 menghitung stok tersisa setelah hadiah resmi keluar, mempertahankan foto/verifikasi, status aktif, pengaturan, hadiah buatan petugas, riwayat, serta pending. Voucher yang sudah diatur petugas dipertahankan. Migrasi idempoten, ditulis atomik dengan cadangan data lama, dan versi asing ditolak tanpa reset. Restore tetap mengikuti pengamanan demo + jeda. Stok awal katalog tidak membuktikan stok fisik booth saat ini.

Game 5 menyediakan 14 kartu BP06-001–014 dari tujuh menu: Cinderella's Fit, Princess Twirl, Blossom Whisper, Sweet Offering, Knight's Vow, Warm Hug, dan Pat on Head, masing-masing bersama Zoro dan Sanji. Gacha Booster memilih menu aktif di server; Pilih Kartu tersedia bila diizinkan petugas. Setiap momen memakai artwork, motif animasi, dan varian Bipy; Bipy Original/Jade/Golden Chef menjadi karakter utama. Poster bounty mencoret harga normal FS dalam Rupiah, lalu menampilkan **GRATIS untuk pelanggan Bpedia**. Harga bawaan adalah nilai referensi awal yang perlu dikonfirmasi tim booth, dapat diubah petugas, dan disimpan sebagai snapshot pada kartu. Nilai BERRY fiktif rilis sebelumnya telah dihapus; tidak ada pembayaran di game.

Home memperkenalkan karakter dan syarat belanja: Rp100.000 untuk gacha, Rp150.000 untuk memilih fanservice. Pilihan Zoro/Sanji wajib sebelum masuk meja; kartu gacha ditumpuk dan dikocok Bipy dealer, lalu pelanggan memilih satu kartu tertutup. Pemilihan langsung tidak diacak. Mode resmi memeriksa nominal belanja di server dan mencatat snapshot per tiket. Setiap hasil memiliki stempel bulat Bipy pink yang ikut diekspor.

Trailer berasal dari Gemini. Musik utama Bpedia disusun menjadi suite berulang 350,140 detik dengan dialog Jepang sintetis Zoro dan Sanji, serta jingle Bpedia dari berkas pemilik. Pemutaran menunggu ketukan pengguna. Tombol bisu menghentikan musik, jingle dan efek suara yang dijadwalkan. Keempat belas video momen mencakup 13 animasi ilustrasi dan satu video aksi yang tersedia; provenance dicatat di manifest. Tanpa sentuhan adalah default digital; persetujuan interaksi nyata dan izin dokumentasi dikonfirmasi petugas di booth. Demo online bukan tiket klaim booth.

## 3. Arsitektur
```
hub/server.cjs        gateway + API hub + Studio + penyaji game tambahan (createHub)
hub/rewrite.cjs       awalan URL /g/<slug> (keluar) & pelepasan awalan (body JSON masuk), cookie Path
hub/visitors.cjs      mesin demo per pengunjung (Engine asli game di atas MemoryStore)
hub/registry.cjs      metadata & panduan game bawaan + adapter hasil → kartu/XP
hub/public/market-in.html + js/market-in.js  halaman acara dua game, hadiah, kartu, dan jadwal
hub/players.cjs       profil, XP, level, streak, misi, lencana, album, peringkat (JSON di data dir)
hub/custom-games.cjs  slot game tambahan (ZIP HTML5 / tautan), sampul, pengaturan arcade
hub/public/           index.html (arcade), studio.html, css/, js/hub.js, js/studio.js, js/inject.js, assets/
games/{spin,nyapit,drop,gacha,heart}/  salinan runtime game
scripts/              sync-games.cjs, capture(-electron).cjs, package-hostinger.cjs
tests/*.test.cjs      tes gateway, isolasi pengunjung, PIN, XP, Studio, aset, migrasi, dan hosting
```

### Alur permintaan
1. `/g/<slug>/*` → gateway memeriksa Origin (POST wajib same-origin), menulis ulang Host/Origin ke server internal game (127.0.0.1:port acak), menambah header `x-gamysuf-visitor`, lalu memproksi.
2. Respons HTML/CSS/JS/JSON diberi awalan `/g/<slug>`; cookie sesi game dipindah ke `Path=/g/<slug>/api/` (+`Secure` di HTTPS); halaman utama menerima tema bersama dan `inject.js` (game bar, avatar/profil, screenshot lokal, navigasi, suara, layar penuh, panduan, notifikasi XP).
3. Di dalam game (mode `cloud`): permintaan tanpa sesi admin → `cloud.engineFor()` = mesin demo milik pengunjung itu (stok asli aman, tidak ada tabrakan antar pengunjung). Perangkat yang login dashboard game → mesin asli (mode resmi booth).
4. Respons hasil (`/api/play`, `/api/spin`, `/api/bonus`) dengan `demo:true` dicatat `players.record()` → XP/kartu/misi/lencana (anti-curang karena dibaca di server, idempoten per requestId).

### Keamanan
- `ADMIN_PIN` (6–12 digit) ditulis ke autentikasi Studio serta game 1–4 saat start. Game 5 memakai kode booth 1234 yang ditampilkan sesuai permintaan pemilik, terisolasi dari Studio/game lain; opsional `HEART_BOOTH_PIN` dapat menggantinya. Tanpa ADMIN_PIN: semua login terkunci (503), demo tetap bisa dimainkan.
- Ganti PIN/password dari dashboard game dimatikan di cloud (409) — PIN hanya dari env.
- Studio: sesi cookie `gamysuf_admin` (HttpOnly, SameSite=Strict, 8 jam), kunci 60 dtk setelah 5 PIN salah, POST wajib Origin + header `x-gamysuf-client: hub`.
- ZIP game tambahan: tolak path traversal/absolut, whitelist ekstensi, ≤4000 berkas, ≤200 MB; disajikan di `/play/<slug>/` dengan CSP longgar khusus game (hanya pemilik yang bisa unggah).
- Data persisten di `~/gamysuf-data` (di luar `hbuilds/` Hostinger yang dibuat ulang setiap deploy).

## 4. Fitur pemain (engagement sehat, tanpa pembelian)
- Onboarding: nama panggung + 6 avatar Bipy full body, galeri dan pratinjau karakter yang sama pada profil. ID profil lama dipertahankan.
- Tema terang/gelap tersimpan dan digunakan pada dashboard serta lima game; logo Gamysuf 3D serta wordmark resmi Bpedia pink/putih mengikuti tema. Album beranda berupa slider ringkas dengan jeda, sentuh dan keyboard.
- Semua game mencoba musik saat dibuka, memulihkan pada interaksi pertama bila autoplay dibatasi browser, dan menghormati pilihan bisu pemain.
- XP: main +10, belum beruntung +5, kartu baru +25, legendaris pertama +50, bonus harian +20, misi +30/+40/+50, lencana +30. Batas 60 permainan ber-XP per hari.
- Level: level n butuh 100 + 50(n−1) XP.
- Streak harian (WIB), 3 misi harian (main 3×, 2 game berbeda, 1 kartu baru), 11 lencana.
- Album 91 kartu (16 Spin + 18 Nyapit + 23 Drop termasuk 5 fanservice + 20 Gacha Pop + 14 Heart Parade), rarity Legendaris/Epik/Langka/Umum. Gacha Pop: bundling = legendaris, kolab karakter = epik, voucher = langka, produk = umum. ID kartu Heart Parade lama tetap dipakai; pergantian artwork tidak mereset koleksi/XP.
- Peringkat mingguan (reset Senin 00.00 WIB) & sepanjang masa; kode pemulihan untuk pindah perangkat.
- Panduan: cara kerja 4 langkah, aturan main adil, tabel XP, FAQ, modal "Cara main" per game (langkah, kontrol, tips).
- Kejujuran: online selalu demo; hadiah fisik hanya di booth. Beauty Drop menampilkan teks "simulasi demo" pada hasil demo.

## 5. Portal petugas (`/studio`)
Lima tautan dashboard admin/petugas dan tautan game. Tidak ada login pemilik terpusat. Pengaturan serta autentikasi dilakukan pada masing-masing game. API admin hub lama tetap dilindungi untuk kompatibilitas data; tidak ada UI publik untuk operasinya.

## 6. Menambah game
- Slot ZIP/tautan lama tetap dibaca oleh server; UI tambah game terpusat sudah dihapus sesuai revisi 1.8.0.
- **Game Node dengan server**: buat folder `games/<slug>/` berisi `server.cjs` yang mengekspor `createApp({dataDir,port,cloud})` (pola sama dengan game 03: `engineFor(req)` untuk rute publik), `core/engine.cjs` mengekspor `Engine`, lalu tambah entri di `hub/registry.cjs` (title, cover, howTo, resultRoutes, extract, cards). Tambahkan sumbernya di `scripts/sync-games.cjs`.

## 7. Deploy Hostinger
- Rekomendasi: hPanel → Websites → gamysuf.fun → Node.js web app → **Import Git repository** (repo `gamysuf-arcade`) → auto-deploy saat push.
- Alternatif: **Upload your files** → `release/Gamysuf-Arcade-<versi>-Hostinger.zip`.
- Pengaturan: Framework **Other**, Node **22**, Build command kosong, Entry file **hub/server.cjs**.
- Env: `ADMIN_PIN` (wajib, 4–12 digit angka sejak 1.31.1, diisi pemilik sendiri), `NODE_ENV=production`, opsional `ALLOWED_HOSTS=gamysuf.fun,www.gamysuf.fun`.
- Catatan Hostinger: bila domain sudah terdaftar sebagai website lain di paket, flow Node.js meminta website lama dihapus dulu.

## 8. Menjalankan & verifikasi
```bash
npm install && npm run dev      # 127.0.0.1:4400, PIN lokal 123456
npm test                        # tes hub dan hosting; hasil v1.6.0 pada §10
npm run qa                      # 18 tangkapan layar + daftar error konsol (artifacts/qa/1600x900)
npm run qa -- 1366x768
npm run qa:responsive           # Chromium/Firefox/WebKit + gameplay; perlu Playwright beserta browsernya
node scripts/hub-interaction-qa.cjs # dialog, keyboard, koneksi, preferensi, Studio
node scripts/capture-gameplay-covers.cjs # tinjau sampul di artifacts/cover-candidates
npm run package:hostinger
```
Tes game asli: `npm test` di folder 01 (83), 02 (54), 03 (29).

Target responsif: ponsel 280–430 px potret/lanskap; foldable 280×653, 344×882, 717×512, 884×1104; tablet 768–1366; laptop 1280–1440; desktop 1920. Uji Chromium, Firefox, dan WebKit, dua tema, kontrol sentuh/mouse/keyboard, fokus dialog, reduced motion, audio, pemulihan koneksi, kartu hasil, serta dashboard petugas. Kontrol penting harus terlihat di atas game bar, tanpa overflow horizontal; target sentuh dashboard minimal 44 px. Emulasi viewport bukan bukti uji seluruh perangkat fisik.

## 9. Keputusan terkunci
- Satu proses Node untuk hub + 5 game (satu web app Hostinger, satu domain).
- Awalan jalur `/g/<slug>/` + penulisan ulang otomatis, bukan menulis ulang kode front-end game.
- Pengunjung online = mesin demo pribadi; mode resmi hanya perangkat booth yang login.
- XP dihitung di server dari respons game, bukan dari laporan browser.

## 10. Status (PERBARUI SETIAP BERHENTI)

**10 Desember 2026 · 1.32.0 / Flash Goal 3.5.0 (Claude).** Keputusan pemilik: Game Resmi Flash Goal terbuka untuk semua pemain tanpa PIN dan tanpa blok booth. Setiap main resmi mengurangi stok asli dan tercatat ke Sheet1; Demo tetap tercatat ke Sheet2. PIN hanya untuk panel admin. Risiko pemakaian stok dari luar booth diterima pemilik.

**10 Desember 2026 · 1.31.1 (Claude).** Atas permintaan pemilik, hub menerima `ADMIN_PIN` 4–12 digit (sebelumnya 6–12) dan PIN Hostinger diganti sesuai permintaan pemilik. Nilai PIN tidak dicatat di repo atau memori.

**10 Desember 2026 · 1.31.0 / Flash Goal 3.4.0 (Claude).** Pemain tidak pernah melihat kotak PIN: tombol utama selalu MAIN SEKARANG, kotak PIN petugas dilipat dan hanya dipakai sekali di laptop booth (berlaku 12 jam). Musik latar diganti ke musik resmi Bpedia (master "3 menit") dan menyala di sentuhan pertama layar pembuka. Kerudung tulip Bipy dirapikan dan Bipy menoleh ke pemain sebelum menendang. Sheet menarik "Ubah Stok Ke" tiap 15 detik; kode Apps Script teruji lewat simulasi. Sheet realtime tetap menunggu pemilik menempel Apps Script dari panel admin (tab Google Sheet).

**10 Desember 2026 · 1.30.0 / Flash Goal 3.3.0 (Claude).** Main resmi Flash Goal tidak lagi meminta nomor pesanan, total belanja atau centang non-COD: petugas membuka perangkat booth sekali dengan PIN, lalu pemain langsung main. Log Sheet1, CSV dan XLSX jadi 11 kolom tanpa data pesanan. Pengunjung online mulai di Demo (tercatat ke Sheet2 beserta waktu). Google Sheet realtime masih menunggu pemilik menempel Apps Script dari panel admin. Hostinger `ADMIN_PIN` harus 6–12 digit (hub menolak 4 digit).

**6 November 2026 · 1.26.1 LIVE:** Game 9.4.1 membuat tiket saat hasil resmi selesai dan tidak menahan stok selama bermain. Retry mengembalikan tiket yang sama. Satu hasil lama Yusuf (8.608 poin, Kuas Doraemon) dipulihkan sebagai BP-2C6646D6B3, Sheet asli dan admin cocok: 484 alokasi / 483 sisa / 1 tercatat / 0 hold. Build final 01a1af0b-9e1c-7355-ac92-8412344268ba completed 11.09.36 WIB. Validasi 54 tes sumber, 89 tes portal dan UI fixture/produksi lulus. Lihat RELEASE-1.26.1.md.

**5 November 2026, 11.07.27 WIB · LIVE portal1.26.0 / Game9.4.0.** Web dirapikan sesuai delapan komentar: liquid glass, CTA dan QR terpisah, video playback/retry, foto referensi asli dan badge warna host, dock berlabel, panah bidik pink, auto tengah bawah, tiga latar berganti. Pengguna membatalkan kebutuhan APK. Sumber50/hub89 tes, enam viewport hero dan tiga arena, dua skenario pemulihan video serta QA mount12 pemeriksaan lulus. Hostinger completed;366 pemeriksaan publik lulus,33 berkas publik dan16 media lulus, playback tiga FHD nyata pada browser publik gerak normal/reduced motion. Status publik dan paket: [RELEASE-1.26.0.md](RELEASE-1.26.0.md).

**2 November 2026, 16.30 WIB · LIVE 1.20 / Game 8.3.** Completed 16:23:39 WIB, build `01a19b91-3a68-7277-8680-5bbb0edc9f88`, runtime commit `06e758d`. Tujuh komentar hero selesai: enam video Drive, pink transparan, tata letak kiri, logo Bpedia × JKTGO, enam pose/dua Bipy baru, tujuh headline. Sumber39/hub89 tes, empat viewport, 353 pemeriksaan publik dan18Sling lulus. Sheets siap, stok484alokasi/484tersedia/0selisih. Browser Work nonaktif: UI produksi belum diulang; fixture final serta kode/media publik terverifikasi. Rincian pada [RELEASE-1.20.0.md](RELEASE-1.20.0.md). Entri berikut adalah riwayat.

**2 November 2026, 14.38 WIB · LIVE 1.19.0 / Game 8.2.0.** Build `01a19b2a-6d6a-7387-94b3-9cf49da9b3aa` completed 14:31:32 WIB. Dashboard seluruh stok, rumus Sheet diperbaiki, ilustrasi tubuh utuh, video event asli, slogan/QR/CTA dan fullscreen hero sesuai sembilan komentar. Sumber 39 tes, hub 89 tes, empat viewport, 352 pemeriksaan publik dan 17 Sling lulus. Stok aktual 484 alokasi / 482 tersedia / 2 ditahan / 0 selisih; sesi pengguna tidak dihapus. Excel tujuh worksheet memuat semua stok. Lokal masih runtime 8.1 karena restart ditolak pemeriksaan otomatis. Lihat [RELEASE-1.19.0.md](RELEASE-1.19.0.md). Entri berikut adalah riwayat.

**2 November 2026, 13.37 WIB · LIVE 1.18.0, Game 8.1.0.** Hostinger completed 13:19:37 WIB, build `01a19ae9-55d4-7105-aa05-1e6732e66df8`; 350 pemeriksaan publik dan 15 khusus Sling lulus. Sepuluh komentar pengguna diterapkan: Zoro/Sanji dipulihkan pada fanservice, tujuh preview bergerak, arena Bipy orisinal, Main default tanpa kode kasir, Admin teks dan percobaan autoplay dengan fallback gestur. Credential privat telah dipasang dengan izin eksplisit, permission 0600; Sheets produksi siap, stok 294. Main langsung dicatat privat pada Bipy Plays dan Excel tujuh sheet. Sumber 36 dan hub 89 tes lulus. Lokal 8.1 aktif pada port 3088. Sumber utama status/paket/hash/bukti/koreksi audit ada pada [RELEASE-1.18.0.md](RELEASE-1.18.0.md). Semua entri berikut adalah riwayat; ketentuan kode kasir wajib serta credential hosting belum terpasang sudah digantikan.

**2 November 2026, 11.55 WIB · Kandidat 1.16.0-r2, Game 8 7.0.0.** Final ZIP dan 349 pemeriksaan ekstraksi bersih lulus, 27 tes sumber serta 88 tes portal lulus. Koreksi r2 meliputi gerak saat jeda, kamera/cleanup dan versi cache portal. Laptop booth sudah V7/Sheets siap; domain aktual masih 1.15.0 / V6 / Sheets belum siap. Unggah tertahan akses browser Work yang tetap nonaktif setelah restart; konektor hosting tidak tersedia. Target sebelumnya gamysuf.fun/g/sling/ tetap disahkan. Lihat RELEASE-1.16.0.md untuk hash final, bukti dan langkah lanjut. Jangan menganggap fixture sebagai deployment.

**2 November 2026 · Game 8 booth 6.0.0, portal 1.15.0.** Pembelian Rp50.000, Rp100.000 dan Rp150.000 menentukan permainan. Empat alokasi voucher berjumlah 40 masing-masing. Google Sheets stok publik terpisah dari ledger privat. Catatan operasional sumber ada di ../08 bipy-angrybird/docs/STATUS-V6.md.
**20 Oktober 2026 · 1.14.0 live:** Game 8 Bipy Grand Line dipasang pada `/g/sling/`, menjadi tujuh entri. QR unduhan aplikasi Bpedia menyertai panduan registrasi. Adapter server mengisolasi sesi/tiket per pengunjung dan menambah 34 kartu album; total 159. Admin tanpa PIN milik aplikasi lokal tidak dipublikasikan. Tes sumber 24/24 dan hub 87/87 lulus. Browser Game 8 156/156 pada Chrome/Firefox/WebKit, 212 pemeriksaan responsif portal/acara/Domain, capture 20 screenshot/0 error dan paket smoke test terisolasi lulus. Hostinger completed pada 09:35:10 WIB dengan commit 6388bfda; 347 endpoint/berkas publik dan ketiga mode desktop berhasil diverifikasi. Ponsel headless dibatasi browser-check CDN, sehingga tidak diklaim clean live mobile. Detail pada RELEASE-1.14.0.md.

**13 Oktober 2026 · rilis kandidat 1.13.0:** Game 7 menjadi Bipy Domain Clash, dua arena 14 detik: Infinity Convergence dan Spirit Absorption. Gojo biru-putih dan Suguru Geto ungu gelap memakai master transparan baru dari ChatGPT; Kenjaku menjadi varian terpisah. Cast memiliki 13 varian bergerak, atlas ilustrasi serta 13 GLB artikulasi dengan enam pose. Menu memperlihatkan tujuh fanservice dan dua puluh beauty. Audio aktif memakai berkas pemilik lengkap; narasi Jepang sintetis dan latar PV resmi ditandai sesuai sumbernya. Penugasan awal limcosfit → Geto, geraldino → Gojo, dapat diubah petugas; stok/kuota resmi nol dan pengunjung online tetap demo pribadi. Validasi: 12 tes sumber, 82 tes hub, 196 pemeriksaan Domain pada Chromium/Firefox/WebKit di 280–1920 px, serta 530 pemeriksaan responsif hub/acara lulus. Fokus tanpa scroll memperbaiki pergeseran arena Firefox; renderer yang tidak dipakai dihentikan dan konteks WebGL dilepas setelah ronde. ZIP Hostinger diekstrak dan di-boot dalam direktori terisolasi. Produksi menunggu publikasi dan verifikasi commit terbaru.

**Riwayat 13 Oktober 2026 · integrasi awal Game 7:** Registry dan sumber sync menambahkan `domain` dari `07 bipy-domain-festival`, menjadi enam entri game terpasang. Acara Trademark Market × JKTGO: 5–8 November 2026, Trans Convention Centre (PDF tenant p17); kota dan pemetaan cosplayer tidak ditetapkan tanpa sumber. Infinity Rush melewati gerbang energi dan Spirit Seal menelusuri segel, langsung otomatis dari satu ketukan atau kontrol sentuh. Paket suara kini berisi enam narasi Jepang sintetis asli (gaya Gojo/Geto; bukan rekaman aktor/cosplayer) yang memperkenalkan bpedia.id dan tagline Belanja Bikin Bahagia, ditambah jingle festival baru 7,5 detik dari komposisi synth asli dan vocal tag perempuan baru. Portal hadiah menampilkan tiket hasil; tidak memakai penyajian kartu pada Game 7. Adapter album memakai ID beauty asli dan ID fanservice `<host>-<reward>` dengan artwork karakter, total katalog bawaan 125 kartu (91 lama + 34 Domain). Stok resmi tetap terisolasi dari mesin demo per pengunjung. Integrasi lokal sudah disinkronkan. Sumber 9/9, hub 79/79 dan pemeriksaan sintaks lulus. Capture hub menghasilkan 19 screenshot dengan 0 error konsol aplikasi. Delapan ukuran viewport aktual lulus; kontrol pointer/drag/keyboard dan kedua aktivitas auto/manual ditinjau langsung. Gojo dan Geto Kenjaku memakai empat pose transparan dari percakapan ChatGPT pemilik. Audio aktif memakai BGM festival baru 37,5 detik, jingle baru 7,5 detik dan enam dialog Jepang sintetis. Detail bukti serta batas perangkat/voice ada di README dan docs/QA-REPORT.md sumber Game 7. Tidak ada bump versi, push atau deploy pada tahap ini.

**3 Oktober 2026 · 1.8.0 live:** Revisi 16 komentar browser diterapkan pada Game 5 sumber 2.3.0. Kartu dipilih satu ketukan, kotak tiket pemain dan blok musik Home dihapus, flip poster bounty langsung, duo Bipy konsisten dan trailer Gemini baru. Event tampil sebagai Marketing 6.0; `/studio` menjadi portal lima dashboard petugas. Validasi dan status deployment terkini ada di [RELEASE-1.8.0.md](RELEASE-1.8.0.md). Catatan versi lama di bawah adalah riwayat.

**3 Oktober 2026 · 1.7.0:** Game 5 2.2.4 menyediakan home pengenalan, pilihan karakter wajib, gacha belanja Rp100.000 dengan atraksi Bipy dan pilihan kartu tertutup, serta pilih langsung belanja Rp150.000. Seluruh permukaan kartu bisa diketuk. Tema terang/gelap memakai pink guideline Bpedia; 50 gambar pemilik dipakai di galeri, pratinjau dan pose dealer. Server memeriksa nominal, demo tetap terpisah, stempel Bipy masuk ekspor, dan setiap menu memiliki cuplikan. Musik Bpedia menjadi suite 350,140 detik dengan dialog Jepang sintetis. Bukti pengujian dan produksi dicatat pada [RELEASE-1.7.0.md](RELEASE-1.7.0.md). Angka 1.6.x di bawah merupakan riwayat.

**2 Oktober 2026 · 1.6.1 live:** Game 5 menjadi Bipy Grand Line Desire, kartu dibuka langsung, trailer masuk pembuka, Bipy terpisah dari leader, poster proporsional, dan tombol tema serta Demo/Main Tercatat eksplisit. Sumber 40/40 + check, hub 67/67, UI 21/21, responsif Game 5 4.140/4.140, animasi penuh 14 kartu lulus, dan paket 601 berkas lulus smoke test terisolasi. Produksi: 93/93 endpoint/hash/aset, 106/106 UI dan 107/107 gameplay demo. hPanel melaporkan main/49bdd502 selesai pukul 17:19 WIB. Lihat [RELEASE-1.6.1.md](RELEASE-1.6.1.md). Bukti 1.6.0 berikut adalah riwayat.

**2 Oktober 2026 · Gamysuf Arcade 1.6.0 sudah live di [gamysuf.fun](https://gamysuf.fun).** Lima game terdaftar; Game 4 dan Game 5 dikelompokkan pada halaman Market-In. Sumber game sudah disinkronkan, matriks lintas browser sudah lulus, paket Hostinger sudah diuji terisolasi, dan rilis produksi telah diverifikasi. Catatan rilis: [RELEASE-1.6.0.md](RELEASE-1.6.0.md).

| Bukti selesai | Hasil dan batas cakupan |
|---|---|
| Sumber Game 4 (setelah sinkronisasi final) | 30/30 tes + `npm run check`; QA Game 4 336/336; katalog 20 hadiah/497 kapsul dan migrasi aman |
| Sumber Game 5 | 37/37 tes + `npm run check`; kontrak engine/server Heart Parade 2.0.0 |
| Hub setelah sinkronisasi | 64/64 tes |
| QA Market-In terarah | 110/110 pemeriksaan |
| Nyapit sumber | 18 pemeriksaan browser + 54 tes |
| QA Nyapit melalui hub terarah | 124/124 pemeriksaan |
| QA Heart Parade ponsel terarah (putaran sebelumnya) | 85/85 pemeriksaan |
| UI Heart Parade setelah sinkronisasi final | 18/18 pemeriksaan UI dan tata letak; ekspor kartu 1080×1508 dan poster 1080×1528 |
| Suite tambahan sebelumnya | 866/866 pemeriksaan; cakupan tambahan, bukan pengganti matriks penuh setelah perubahan terakhir |
| Matriks responsif final | 2.331/2.331 pemeriksaan Chromium, Firefox, dan WebKit; ponsel, foldable, tablet, laptop, dan desktop |
| Paket Hostinger | 600 berkas; 134.124.400 byte; smoke test terisolasi lulus untuk hub, Market-In, Game 4, Game 5, API, video, audio, MIME, dan byte range; SHA-256 `cd0125d4bf5fa92f79b0b01124fbaf11ee15c7819dcafe1210e0dfba3ca52047` |
| Produksi | 89/89 endpoint, hash kode, dan aset lulus; katalog 1.6.0, 14 artwork Heart Parade unik, 7 varian Bipy, 4 audio, 1 video, serta byte range HTTP 206 terverifikasi |
| UI live | 50/50 pemeriksaan dashboard dan game lulus tanpa error konsol, HTTP, atau jaringan yang belum terverifikasi |

Matriks memakai browser dan viewport emulasi; perangkat fisik tetap dapat memiliki perilaku vendor yang berbeda. Bukti versi lama hanya berlaku pada rilis yang disebutkan di berkasnya. Bukti produksi 1.6.0 tersimpan di `artifacts/deployment-1.6.0.json`, `artifacts/live-ui-1.6.0/report.json`, dan `artifacts/live-image-verification/report-1.6.0.json`.

### Catatan runtime Hostinger
- Data produksi berada di luar direktori build (`~/gamysuf-data`); jangan hapus atau reset saat deployment.
- Loader Hostinger dapat membajak `http.Server.prototype.listen`; `createHub` memakai `net.Server.prototype.listen` asli saat membuat game, kemudian gateway memanggil handler game melalui `dispatchInMemory`.
- `shouldAutostart()` menangani entry loader dan pengecualian alat/test; `tests/hosting.test.cjs` memeriksa perilakunya. Hub tidak autostart dalam Electron QA.
- CDN dapat mengganti header CSP; kebijakan juga ditanam melalui meta CSP. Pemeriksaan produksi harus menguji respons yang benar-benar disajikan CDN.
- Push ke branch produksi dapat memicu deployment. Bukti lokal, commit, paket, dan produksi harus dicatat sesuai tahapnya.

## 11. Log serah-terima

**10 Desember 2026 · 1.32.0 (Flash Goal 3.5, Claude):** `/api/start` resmi tanpa login, `/api/state` memakai mesin asli, blok booth dihapus dari `index.html`/`main.js`, CLAUDE.md diberi pengecualian. Tes 99/99 termasuk main resmi pengunjung tanpa PIN mengurangi stok.

**10 Desember 2026 · 1.31.1 (Claude):** Regex PIN hub `\d{4,12}`, tes hub baru (4 digit diterima, 3 digit mengunci). PIN lama tidak diketahui siapa pun di tim saat Opening, jadi pemilik meminta PIN baru.

**10 Desember 2026 · 1.31.0 (BIPY FLASH GOAL! 3.4, Claude):** Menjawab keluhan pemilik: PIN membingungkan, musik Bpedia tidak terdengar, Sheet belum tersambung, bentuk Bipy aneh. Tes 98/98 (tambah simulasi Apps Script), QA Playwright lewat hub (HP pengunjung tanpa PIN, laptop booth aktif, main sampai hasil, musik berputar setelah klik pertama). Skill Unity (`craft-game-floors`, aturan siluet) dipakai sebagai acuan; game tetap Three.js karena Unity tidak bisa dibangun dan diuji sebelum Opening.

**10 Desember 2026 · 1.30.0 (BIPY FLASH GOAL! 3.3, Claude):** Dibangun di atas 3.2 (commit `7fc9d36`). Engine, UI, admin, Sheet1, CSV/XLSX dan tes disesuaikan untuk main resmi tanpa input pesanan. Tes 97/97, smoke paket 10/10, QA Playwright lewat hub (HP pengunjung, booth 1280×720 sampai hasil, admin, CSV). Koreksi memori AI lain ada di `games/flash-goal/AI-MEMORY/CORRECTIONS.md`.

**8 Desember 2026 · 1.27.0 (BIPY FLASH GOAL! 3.0):** Menambahkan Game 9 `/g/flash-goal/` untuk booth **Bpedia × BSI FLASH 2027** (BSD 10 & 16 Des 2026) di atas basis LIVE 1.26.1 / Sling 9.4.1 tanpa mengubah game lama. Katalog 100% menyamai 8 hadiah non-fanservice `08 bipy-angrybird` (Voucher Rp500rb/Rp100rb/50%/25%, Kuas Hello Kitty, Kuas Doraemon, Sponge Mickey, Animate Lip Serum) lengkap kode voucher & minimal belanja. Upgrade 3.0: perbaikan pewarnaan Bipy 3D (`Leg_1`/`Sleeve_1`), Giant 3D Jumbotron dinamis, 8 spotlight volumetrik, rangka atap, ±720 penonton + glowsticks, jejak bola komet, slow-mo hit-stop, video pembuka broadcast MP4, 26 suara neural Indonesia (komentator `ArdiNeural` + MC `GadisNeural`), ekspor Excel `.xlsx` 3-sheet + CSV, serta sinkron Google Sheet dua arah ke `1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ`. Validasi: 97/97 `npm test`, 10/10 Hostinger package smoke test, dan 11 tangkapan layar Playwright Chromium (desktop + HP + admin). Lihat `docs/RELEASE-1.27.0.md` dan folder memori `C:\Users\Yusuf\coding\00 game\Bpedia-Flash-Goal-2.0`.

**6 November 2026 · 1.26.1 LIVE:** Game 9.4.1 membuat tiket saat hasil resmi selesai dan tidak menahan stok selama bermain. Retry mengembalikan tiket yang sama. Satu hasil lama Yusuf (8.608 poin, Kuas Doraemon) dipulihkan sebagai BP-2C6646D6B3, Sheet asli dan admin cocok: 484 alokasi / 483 sisa / 1 tercatat / 0 hold. Build final 01a1af0b-9e1c-7355-ac92-8412344268ba completed 11.09.36 WIB. Validasi 54 tes sumber, 89 tes portal dan UI fixture/produksi lulus. Lihat RELEASE-1.26.1.md.

- 5 November 2026: LIVE web9.4/portal1.26, build01a1a9e3-5d9d-705e-88dd-0d5870f21cf2; sumber pada08 bipy-angrybird, runtime melalui sync, data booth tidak direset. RELEASE-1.26.0.md berisi bukti akhir dan cara melanjutkan.

- **2026-11-02, produksi1.20 / Game8.3:** runtime `06e758d`,353endpoint dan18Sling lulus. Enam video Drive, enam generasi gambar serta provenance PDF/logo dicatat di MEDIA-V8.3. Browser Work nonaktif pada UI check akhir; fixture empat viewport lulus. Main/Demo, stok dan credential tetap. Lihat RELEASE-1.20.0.

- **2026-11-02, produksi 1.19.0 / Game 8.2:** runtime commit3137da5, build selesai, proyeksi stok dan semua aset publik diverifikasi. Rincian sumber, media, paket, bukti dan batas restart lokal pada RELEASE-1.19.0 serta STATUS-V8.2. Tidak ada push GitHub atau perubahan credential.

- **2026-11-02, 13.37 WIB (Codex, produksi 1.18.0/Game 8.1):** runtime commit `6608e83d94b87a6640fba7586496dcb708f0a0b5`, tanpa push GitHub. Compact 52 MB selesai di Hostinger setelah memulihkan 317 aset publik dengan SHA; seluruh 113 berkas Sling disertakan utuh. Full ZIP 237031429 byte SHA `2cf71f31e409ef6cc2ec1639f76c0c00e6736e18706e118dabecdc36d32f7b0b`. Koneksi Google produksi dan Excel tujuh worksheet terbukti langsung. Uji Main memakai workbook QA terisolasi; uji UI publik memakai Demo. Satu tiket tes produksi sebelumnya sudah cancelled dan stok pulih dengan audit dipertahankan. Jalur kunci aktual `/home/u124773254/domains/gamysuf.fun/gamysuf-data/games/sling/sheets-service-account.json` 0600, di luar public_html; jangan masukkan kunci ke Git/ZIP. Ikuti RELEASE-1.18.0 dan STATUS-V8.1 sumber untuk melanjutkan.

- 2 November 2026, 11.55 WIB · Audit final V7 dan perbaikan r2 dikomit pada 7ec082e (runtime), a4c5011 (verifier). ZIP r2 SHA E7DC3A9A0DD042D9B27BD47B6272F72100FB1A6DA6046FCAF895660B15BFC990. Bukti lokal 349/349 ada di artifacts/package/archive-proof-1.16.0-r2.json; productionVerified:false. Tidak ada push/deploy atau pemasangan kredensial hosting pada sesi ini. Data lama state.json tetap memiliki hash CF0CE93994F9382E269C8FCDDB2DCECFB6DC06E95CCEEF7CBB4792A9A3A578AB.

- 2 November 2026 · Rilis booth Game 8 memakai commit lokal f591c33. Credential Google Hostinger akan dipasang pemilik. Periksa status /g/sling/api/health dan status sinkronisasi di admin sebelum membuka transaksi resmi.

- **2026-10-20 (Codex, integrasi Bipy Grand Line):** menambahkan adapter source Game 8, registry `sling`, sync selektif, rewrite CSS/worker, album/XP idempoten, QR aplikasi dan loop video web 20 detik. Tidak menyinkronkan ulang atau mengubah runtime enam game lama. Data booth sumber dan data cloud persisten dipertahankan. Bukti terbaru pada RELEASE-1.14.0.md.

- **2026-10-13 (Codex, Domain Clash 1.13.0):** remake Game 7, 13 cast dan dua view ilustrasi/model, master Gojo/Geto baru, pemisahan Kenjaku, audio pemilik, menu hadiah, perbaikan sentuh serta pembersihan konteks WebGL. Sumber 12/12, hub 82/82, QA Domain 196/196 dan responsif 530/530 lulus. Rilis kandidat; bukti publikasi dicatat setelah Hostinger selesai.

- **2026-10-13 (Codex, Game 7 lokal):** menambahkan registry `domain`, event `trademark-2026`, pemetaan sumber sync, adapter album dan tes `domain-hub.test.cjs`. Menyesuaikan hitungan tes lama menjadi enam game serta total album dinamis. Sumber game tetap di folder 07; salinan `games/domain` dibuat melalui sync. Validasi lokal: sumber 9/9, hub 79/79, capture 19 screenshot/0 error aplikasi, delapan viewport aktual dan permainan pointer/drag/keyboard lulus. Portal petugas memuat entri 07; paket lokal berisi jingle/BGM baru, Gojo dan Geto Kenjaku. Belum ada push/deploy produksi.

- **2026-10-03 (Codex, revisi browser 1.8.0)**: 47 tes sumber dan 75 tes integrasi lulus; 558 pemeriksaan browser serta 15 pemeriksaan panel belanja lokal lulus. Animasi Gemini baru dibuat dan diunduh; dua adegan kartu menggunakan potongan master tersebut. Produksi akhir 561/561 pemeriksaan browser, 42/42 pemutaran video dan 206/206 endpoint/hash/aset lulus. Paket 712 berkas lulus lima pemeriksaan terisolasi; detail commit dan hash akhir ada di RELEASE-1.8.0.md.

- **2026-10-03 (Codex, verifikasi akhir 1.7.0)**: sumber Game 5 2.2.4 melalui `b5bd236` menyederhanakan pengaturan volume efek saat bisu. Audio produksi 29/29 di tiga browser dengan sembilan hasil demo lulus; tes sumber 47/47 dan integrasi 75/75 diperiksa ulang. CSS 2.2.3 serta seluruh aset tetap identik dengan 361 pemeriksaan sentuh/tema yang sudah lulus. Endpoint/hash produksi 186/186 dan paket akhir 692 berkas lulus; SHA-256 dan catatan batasan dicatat di `RELEASE-1.7.0.md`.

- **2026-10-02 (Codex, produksi 1.7.0)**: Game 5 sumber 2.2.3 sudah dipublikasikan melalui implementasi `ee94b25`. Klik seluruh kartu, warna guideline terang/gelap dan seluruh 50 gambar terverifikasi: 361/361 pemeriksaan sentuh/galeri live pada 12 kasus. Perbaikan tinggi tombol Firefox menjaga pilihan berulang tetap dapat diklik. Tes sumber 47/47, integrasi 75/75 dan endpoint/aset live 186/186 lulus; paket 692 berkas lulus lima pemeriksaan terisolasi. Bukti lengkap, hash ZIP dan batasan media ada di `RELEASE-1.7.0.md`; PRD PDF/Word empat halaman ada di `outputs/heart-parade/`.

- **2026-10-02 (Codex, kandidat 1.7.0)**: menerapkan alur pembelian/karakter/dealer/kartu sesuai brief terbaru, suite musik Bpedia dan dialog Jepang, 14 video momen, POV Sanji, stempel Bipy, laporan nominal per tiket, tema, kontrol sentuh dan PIN Game 5 terpisah. PRD Game 5 serta provenance media diperbarui; verifikasi produksi dicatat setelah deployment.

- **2026-10-02 (Codex, produksi 1.6.1)**: menyelesaikan delapan komentar browser Game 5 dan bug tambahan pada ukuran ilustrasi, poster, lifecycle flip/video, serta cache. Commit implementasi `d53c5cab`, cache `49bdd502`, produksi 1.6.1 terverifikasi dengan 93 pemeriksaan berkas/aset, 106 UI, dan 107 gameplay demo. Game tetap `/g/heart/`, ID BP06 dan data resmi dipertahankan.

- **2026-10-02 (Codex, persiapan 1.6.0)**: menyelaraskan dokumentasi lima game, halaman Market-In 3–4 Oktober, katalog Game 4 dan migrasi, kartu BP06/mode/kenyamanan Game 5, serta album 91 kartu. Hasil lokal yang selesai dan gerbang rilis tersisa dicatat pada §10 dan `RELEASE-1.6.0.md`. Catatan persiapan `RELEASE-1.5.1.md` digantikan oleh catatan 1.6.0 agar versi tidak ambigu.
- **2026-10-02 (Codex, produksi 1.6.0)**: mendorong rilis ke `main`, memverifikasi katalog produksi 1.6.0, 89 endpoint/hash/aset, byte range audio/video, dan 50 pemeriksaan UI live. Game 4 dan Game 5 dapat diakses melalui halaman Market-In dan rute masing-masing.
- **Riwayat 1.5.0–1.1.0**: lihat masing-masing `docs/RELEASE-<versi>.md` dan berkas bukti dengan versi yang sama. Hasil lama tidak dijadikan bukti kelulusan rilis 1.6.0.

