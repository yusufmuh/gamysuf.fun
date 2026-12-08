# Gamysuf Arcade 1.15.0

Satu dashboard interaktif untuk delapan game Bpedia, terbaru BIPY FLASH GOAL! (adu penalti 3D untuk booth Bpedia × BSI FLASH 2027), berjalan di cloud (Hostinger Node.js):

| Game | Alamat | Event |
|---|---|---|
| Spin Wheels (roda + Mystery Beauty Box) | `/g/spin/` | Pesta Folka 2026 |
| Nyapit Bareng Bpedia (mesin capit) | `/g/nyapit/` | Cozzone UP 2026 |
| Bipy Beauty Drop (papan pin + kapsul mekar) | `/g/drop/` | TAKEOVER X 2026 |
| Game 4 · Bipy Gacha Pop (gacha satu tap, 20 hadiah / 497 kapsul awal) | `/g/gacha/` | Marketing 6.0 · 3–4 Okt 2026 |
| Game 5 · Bipy Grand Line Desire (14 kartu BP06, 7 menu × Zoro/Sanji) | `/g/heart/` | Marketing 6.0 · 3–4 Okt 2026 |
| Game 7 · Bipy Domain Clash (13 Bipy; sekali klik atau sentuh; dua arena tanpa kartu) | `/g/domain/` | Trademark Market × JKTGO · 5–8 Nov 2026 |
| Game 8 · Bipy Grand Line (Bipy Sling!, Roulette Fanservice, Pilih Momenmu) | `/g/sling/` | Demo online Bpedia |
| Game 9 · BIPY FLASH GOAL! (adu penalti 3D, Tap otomatis atau Manual, pasti dapat hadiah) | `/g/flash-goal/` | Bpedia × BSI FLASH 2027 · 10 & 16 Des 2026 |

BIPY FLASH GOAL!: adu penalti futsal 3D bersama Bipy penendang dan Bipy kiper di stadion penuh penonton. 3 nyawa = 3 tendangan, setiap pemain pasti dapat hadiah Bipy Grand Line, dan poin tinggi memperbesar peluang Hadiah Utama. Dua cara main: Tap otomatis (Bipy menendang sendiri) atau Manual (bidik sendiri, zona FLASH = pasti gol). Main resmi di booth hanya dari perangkat petugas yang login, untuk pesanan aplikasi Bpedia minimal Rp50.000 yang dibayar non-COD (nomor pesanan sekali pakai). Panel petugas: `/g/flash-goal/admin.html` (PIN = `ADMIN_PIN`): ringkasan, pengaturan dan peluang, hadiah dan stok, laporan + CSV, serta sinkron Google Sheet untuk atasan. Detail: [RELEASE-1.15.0.md](docs/RELEASE-1.15.0.md).

Game 8 menyertakan QR aplikasi Bpedia dan panduan registrasi, foto cosplay Zoro @limcosfit dan Sanji @gelardino99, serta 34 kartu album. Mode publik terpisah per pengunjung dan tidak membuka admin booth lokal. Detail implementasi, pemeriksaan dan status publikasi: [RELEASE-1.14.0.md](docs/RELEASE-1.14.0.md).

Game 7 memiliki Infinity Convergence dan Spirit Absorption, Gojo biru-putih versus Suguru Geto ungu gelap, enam pose gerak, pilihan ilustrasi hidup/model GLB 3D, serta menu tujuh fanservice dan dua puluh beauty. Master Gojo/Geto baru dibuat di ChatGPT; Suguru Geto dan Kenjaku adalah varian berbeda. Musik memakai file lengkap milik pemilik. Narasi Jepang sintetis dan PV resmi ditandai sesuai asalnya. Stok dan kuota event baru mulai dari nol; penugasan awal limcosfit sebagai Geto dan geraldino sebagai Gojo dapat diubah petugas.

Halaman acara `/market-in` mengelompokkan Game 4 dan Game 5 di satu booth Bpedia di Urban Forest Cipete pada 3–4 Oktober 2026. Zoro dan Sanji dijadwalkan hadir kedua hari; jam sesi diumumkan petugas. Masing-masing game tetap memiliki rute, mekanik, stok atau antrean, serta dashboard petugas sendiri.

Gacha Pop memigrasikan katalog lama ke 20 hadiah/497 kapsul awal dengan memperhitungkan hadiah resmi yang sudah keluar dan mempertahankan pengaturan, foto, riwayat, hadiah tambahan, serta hasil tertunda. Tiga voucher belanja memiliki ketentuan sendiri. Grand Line Desire dibuka dengan trailer dan pilihan Zoro/Sanji wajib. **Belanja booth Rp100.000 mendapat gacha**: tujuh menu diperkenalkan, kartu ditumpuk dan dikocok bersama Bipy dealer, lalu pemain memilih satu kartu tertutup. **Belanja Rp150.000 mendapat pilih fanservice**: ketuk bagian mana pun pada kartu favorit untuk langsung membuka hasil; tombol cuplikan tetap tersedia terpisah. Server memeriksa nominal mode tercatat; demo terpisah dari stok dan antrean resmi. Setiap hasil memakai duo Bipy yang sesuai momen dan dapat diketuk untuk flip 3D menjadi poster bounty Wanted/Dead or Alive. Harga FS referensi dicoret dan diganti **GRATIS untuk pelanggan Bpedia** yang memenuhi syarat; harga bawaan perlu dikonfirmasi tim booth.

Musik Bpedia dari berkas pemilik disusun menjadi suite berulang hampir enam menit dengan dua dialog pengenalan Jepang sintetis. Trailer Gemini menggunakan referensi Bipy resmi. Lima cuplikan kartu memakai animasi karakter Gemini: Zoro Twirl/Hug dan Sanji Cinderella/Twirl/Vow; sembilan lainnya tetap motion graphics ilustrasi duo pemilik karena kuota generator habis. Video baru Zoro–Sanji bersaing secara lucu untuk Princess Bipy menggantikan parade. Dek memiliki latar cuplikan resmi Crunchyroll yang bisu, tombol jeda, belakang kartu kompas pelaut, toolbar Bipy bergerak, CTA 3D, dan gaya mode gacha/pilih yang berbeda. Tema terang pink/gelap, bisu, animasi, layar penuh dan Demo/Main Tercatat tersedia di header. Pemutaran suara menunggu interaksi pertama sesuai browser. Petugas mengonfirmasi interaksi nyata dan dokumentasi di booth.

Fitur pemain: profil & avatar Bipy, XP & level, streak harian, 3 misi harian, 11 lencana, album 125 koleksi, papan peringkat mingguan/sepanjang masa, kode pemulihan profil, panduan & FAQ. Online memakai demo pribadi; klaim hadiah atau fanservice dilakukan pada sesi booth resmi.
Portal petugas (`/studio`): tautan admin/petugas pada enam game, tanpa login pemilik terpusat. Admin setiap game mempertahankan autentikasinya.

## Menjalankan

```bash
npm install
npm run dev                 # http://127.0.0.1:4400 · PIN lokal 123456
npm test                    # tes gateway, pemain, Studio, keamanan ZIP
npm run sync                # salin ulang game dari folder 01/02/03/04/05/07
npm run qa                  # tur visual Electron → artifacts/qa
npm run qa:responsive       # Chromium, Firefox, WebKit; viewport 320–1920 px dan gameplay
node scripts/capture-gameplay-covers.cjs # sampul gameplay → artifacts/cover-candidates
npm run package:hostinger   # release/Gamysuf-Arcade-<versi>-Hostinger.zip
node scripts/heart-journey-qa.cjs # alur kartu lintas browser/viewport
node scripts/heart-audio-qa.cjs   # pemutaran, loop, bisu dan jingle nyata
node scripts/hostinger-package-smoke.cjs # instalasi paket terisolasi
node scripts/verify-deployment.cjs # byte kode/aset produksi vs commit
```

Produksi: `npm start` (entry `hub/server.cjs`), env `ADMIN_PIN` (6–12 digit, wajib), `NODE_ENV=production`, opsional `ALLOWED_HOSTS`, `GAMYSUF_DATA_DIR`. Game 5 memakai **PIN booth 1234** yang ditampilkan sesuai permintaan pemilik, terisolasi dari Studio serta game lain yang tetap memakai ADMIN_PIN. Opsional `HEART_BOOTH_PIN` dapat menggantinya saat startup. Tanpa ADMIN_PIN, dashboard terkunci.

Dokumen lengkap & status serah-terima: [docs/PRD-Gamysuf-Arcade.md](docs/PRD-Gamysuf-Arcade.md).

Status 3 Oktober 2026: rilis **1.12.1**, Game 5 **2.7.1**. Panel aksi mengikuti leader yang dipilih: tiga pose Bipy Zoro atau tiga pose Bipy Sanji dari folder asli pemilik, dengan gerakan berbeda dan label yang sesuai. Gerak berhenti di luar layar, saat dialog terbuka dan pada mode kurangi animasi. Validasi revisi: [docs/RELEASE-1.12.1.md](docs/RELEASE-1.12.1.md). Home, binder visual, 14 narasi hasil, leader VS dan atraksi footer dari [rilis 1.12.0](docs/RELEASE-1.12.0.md) tetap disertakan. Lima video kartu Gemini aktif; sembilan video generatif masih menunggu kuota. PRD: [docs/PRD-Bipy-Heart-Parade.md](docs/PRD-Bipy-Heart-Parade.md).
