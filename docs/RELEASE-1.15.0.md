# Gamysuf Arcade 1.15.0 · BIPY FLASH GOAL! 2.0

Kandidat rilis, 8 Desember 2026. Belum live: produksi baru berubah setelah PR digabung ke `main` dan Hostinger selesai deploy.

## Yang baru

**Game 9 · BIPY FLASH GOAL!** (`games/flash-goal`, mesin 2.0.0) di `/g/flash-goal/` untuk booth **Bpedia × BSI FLASH 2027** (BSI Sport Center, UBSI Kampus BSD). Booth hadir saat Opening Kamis 10 Des dan Closing Rabu 16 Des 2026.

### Aturan main (revisi pemilik 8 Des)

- **3 nyawa = 3 tendangan** (bisa 5 di panel). **Setiap pemain pasti dapat hadiah.**
- Poin per tendangan: gol 1.000, FLASH GOAL 2.000, kena tiang 200, ditangkap kiper 100, melenceng 0. Maksimal 6.000 poin.
- **Makin tinggi poin, makin besar peluang Hadiah Utama.** Peluang kelas naik rata dari poin 0 ke poin maksimal. Bawaan: Utama 3% → 35%, Spesial 15% → 40%, sisanya Hiburan. Bisa diubah di panel.
- Kelas diundi dulu, lalu hadiah di kelas itu. Main resmi menimbang hadiah sesuai sisa stok; bila kelas terpilih habis, otomatis pindah ke kelas terdekat yang masih ada stok.
- **Dua cara main:**
  - **Tap otomatis** (gacha): tekan TAP, Bipy berlari dan menendang sendiri. Arah, tenaga dan waktu dipilih server, selalu ke dalam gawang.
  - **Manual**: tahan di gawang untuk membidik dan mengisi tenaga, lepas untuk menendang. Zona FLASH yang menyala di titik bidik = pasti gol.

### Hadiah

Sama dengan 20 hadiah produk **Bipy Grand Line** (Game 8), tanpa gacha fanservice. Kelas bawaan:

| Kelas | Hadiah | Stok contoh |
|---|---|---|
| Utama | Bundling Paket 1, 2, 3; Voucher Rp100.000 | 2, 2, 2, 3 |
| Spesial | Kuas Set Doraemon, Cony, Hello Kitty; Saput Mickey isi 4; Voucher 50% | 4 masing-masing, voucher 6 |
| Hiburan | 10 produk PINKFLASH/FOCALLURE; Voucher 25% | 8 masing-masing, voucher 10 |

Kelas dan stok hanya contoh. Pemilik mengisi stok fisik booth di panel atau di Google Sheet.

### Tampilan dan suara

- **Bipy 3D** (model GLB Bipy yang sudah ada di repo, diwarnai ulang): penendang pink berlari, mengayun kaki, menendang, lalu berbalik merayakan gol (berputar saat FLASH GOAL) atau memegang kepala saat gagal. **Bipy kiper** berjersey biru FLASH dan sarung tangan lime: bergoyang siaga, melompat ke arah tebakan server, dan **menangkap bola** saat tepisan.
- **Penonton** ±600 orang (InstancedMesh: badan, kepala, dua lengan): bergoyang, tegang condong ke depan, bersorak melompat, "ooh" memegang kepala, tepuk tangan, dan ombak (Mexican wave). Bendera suporter berkibar, kilat kamera di tribun, lampu sorot berdenyut.
- **Pembuka sinematik**: kamera menyapu stadion, lalu "Bpedia × BSI FLASH 2027" dan judul BIPY FLASH GOAL! (logo Bpedia + teks; tanpa artwork logo BSI).
- **Undian hadiah** ala gacha: gambar hadiah berputar lalu berhenti di hadiah dari server, lengkap dengan lencana kelas dan batang peluang.
- **Musik** Bpedia Festival BGM (mengecil saat MC bicara). **Penonton**: dengung tribun, sorakan, "ooh", tepuk tangan (Web Audio). **Suara MC** dan ucapan selamat per hadiah memakai rekaman suara perempuan Indonesia (Gadis) yang sudah dipakai game Bpedia lain, bukan suara robot browser.

### Panel petugas (`/g/flash-goal/admin.html`, PIN = `ADMIN_PIN`)

Lima tab: **Ringkasan** (main hari ini/total, hadiah diserahkan, keluar dan sisa stok per kelas, status Sheet) · **Pengaturan** (mode Demo/Resmi, nyawa 3/5, kiper, minimal belanja, peluang kelas + pratinjau) · **Hadiah & stok** (gambar, nama, kelas, jenis, stok, aktif) · **Laporan** (riwayat, cari, centang diserahkan, unduh CSV) · **Google Sheet**.

### Google Sheet untuk atasan

- Pemilik menempel satu kode Apps Script di Sheet (Ekstensi → Apps Script), deploy sebagai aplikasi web, lalu menempel URL `/exec` di tab Google Sheet. Tanpa kunci API dan tanpa login akun Google di server.
- Server mengirim isi lengkap beberapa detik setelah main resmi atau perubahan panel: tab **Stok Hadiah**, **Laporan Main**, **Ringkasan**.
- Kolom pink **Ubah stok ke** di tab Stok Hadiah: isi angka stok baru, server membacanya tiap ±90 detik (atau tombol "Ambil ubahan stok"), menerapkannya, lalu mengosongkan sel.
- Hanya URL `https://script.google.com/macros/s/…/exec` yang diterima (cegah SSRF). Setiap kiriman membawa kode rahasia acak per server; kode tidak pernah muncul di data panel, hanya di teks Apps Script untuk petugas.

**Alur booth** tetap: freebies → unduh & daftar aplikasi Bpedia lewat QR → belanja minimal Rp50.000 di aplikasi, **wajib non-COD** → main resmi di perangkat petugas. Server menolak COD, belanja di bawah minimal, dan nomor pesanan yang sudah dipakai. Pengunjung online selalu memakai mesin demo pribadi (`DEMO-XXXXXX`).

**Hub**: event `bsi-flash-2027` jadi event utama beranda. Kartu album Flash Goal memakai kelangkaan sesuai kelas (Utama = legendaris, Spesial = epik). Studio `09`, game bar dan panduan diperbarui.

## Keseimbangan (simulasi 6.000 permainan per baris, kiper sedang, peluang bawaan)

| Cara main | Rata-rata poin | 0/1/2/3 gol | Utama / Spesial / Hiburan |
|---|---|---|---|
| Tap otomatis | 2.493 | 3% / 19% / 44% / 34% | 17% / 26% / 57% |
| Manual, jarang kena FLASH (15%) | 2.075 | 13% / 37% / 38% / 12% | 14% / 24% / 62% |
| Manual, cukup jago (35%) | 2.991 | 5% / 28% / 44% / 23% | 18% / 28% / 54% |
| Manual, sangat jago (60%) | 4.165 | 1% / 13% / 40% / 45% | 25% / 33% / 42% |

Dengan peluang bawaan, sekitar 1 dari 6 pemain resmi masuk kelas Utama. Bila stok Utama sedikit, turunkan peluang Utama di tab Pengaturan; saat stok Utama habis, sistem otomatis memberi Spesial.

## Yang masih perlu dari pemilik

1. **Stok asli** tiap hadiah (dan kelas bila ingin diubah). Bisa di panel atau kolom "Ubah stok ke" di Sheet.
2. **Tempel kode Apps Script** di Sheet laporan dan masukkan URL web app di tab Google Sheet panel (±2 menit, langkah ada di panel).
3. Aktifkan mode **Resmi** di perangkat booth pada 10 dan 16 Des.
4. Setujui penggabungan PR ke `main` (= deploy Hostinger).

## Keamanan

- POST wajib origin sama, header `x-flashgoal-client: web` dan JSON; batas body 256 KB.
- PIN di-hash scrypt, dibandingkan timing-safe, kunci 60 detik setelah 5 PIN salah. PIN lokal 1234 hanya saat game berjalan sendiri tanpa hub; di cloud tidak berlaku (diuji).
- Cookie `fg_session`: HttpOnly, SameSite=Strict, Secure di HTTPS, Path ke API game.
- Mode Tap otomatis: arah, tenaga dan waktu dari server; isian browser diabaikan. Mode Manual: waktu zona yang diklaim dibatasi waktu nyata server.
- Tanpa script inline; CSP `script-src 'self'`. Teks dinamis memakai `textContent`.
- Nama hadiah dibersihkan, gambar hanya dari daftar tetap, CSV dan Sheet menetralkan sel rumus (`=`, `+`, `-`, `@`); nomor pesanan di Sheet disimpan sebagai teks.
- Sheet: URL dibatasi ke Apps Script, kode rahasia di berkas `sheet.json` mode 0600, tarikan stok tanpa perubahan tidak menulis data.
- Kredensial Hostinger yang dikirim di chat **tidak dipakai**; deploy hanya lewat penggabungan PR. Pemilik disarankan mengganti password tersebut.

## Bukti

- `npm test`: 98/98 lulus. `tests/flash-goal.test.cjs` (11 tes): 3 nyawa dan poin, peluang naik rata, undian kelas + stok + pindah kelas, Tap otomatis dari server, klaim waktu palsu, syarat main resmi, retry, validasi panel + rumus CSV/Sheet + migrasi data v1, Google Sheet (URL, rahasia, kirim, tarik stok, error), isolasi demo dan login lewat hub.
- Playwright (Chromium, WebGL swiftshader) lewat hub lokal `/g/flash-goal/`: Tap otomatis sampai undian hadiah di 1280×720, 1024×768, 844×390 dan 390×844; Manual di 1280×720 dan 390×844; panel petugas 5 tab di 1280 dan 390; alur resmi login → mode Resmi → pesanan non-COD → main → stok berkurang → riwayat/CSV; nomor pesanan ganda dan COD ditolak. Tanpa error halaman.
- Paket Hostinger: 997 berkas, smoke test terisolasi lulus 9 pemeriksaan termasuk Flash Goal 2.0 (katalog, GLB, suara, musik, kode Sheet terkunci).
- `npm run qa` (tur Electron) butuh `electron.exe` di PC Windows pemilik; belum dijalankan dari cloud.

## Alat dan aset

- **Three.js r187** (MIT) + GLTFLoader, dibundel esbuild hanya kelas yang dipakai. Pola dari **Three.js Skills**: InstancedMesh, tekstur canvas sekali buat, objek bantu dipakai ulang, `setAnimationLoop`, reduced-motion.
- Model Bipy: `games/domain/assets/models/toge.glb` (sudah di repo), kerah khusus disembunyikan dan diwarnai ulang ke Bipy pink/kiper biru.
- Suara: rekaman `games/drop/assets/audio` (Gadis, id-ID) dikonversi ke MP3 mono. BGM: `bpedia-festival-bgm.mp3` dari Game 7. Gambar hadiah: `games/sling/public/assets/products`.
- Generator gambar/video AI dan Google TTS tidak bisa dijangkau dari lingkungan cloud ini (jaringan memblokir layanan Google/Microsoft), jadi animasi dibuat langsung dalam 3D dan suara memakai rekaman Bpedia yang sudah ada.
