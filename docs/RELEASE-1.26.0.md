# Game 9.4.0 / Portal 1.26.0 — perapian web

**LIVE** di https://gamysuf.fun/g/sling/, selesai 5 November 2026 pukul11.07.27 WIB. Bukti lengkap di bagian rilis publik di bawah. Pengguna membatalkan kebutuhan APK pada 5 November 2026; pekerjaan ini khusus web. APK lama tidak dibangun ulang dan tautan promosi unduh APK di menu dihapus.

## Perubahan sesuai delapan komentar

- Hero memakai komposisi baru `hero-v94`, dengan panel konten normal-flow. Headline, tombol main, lalu QR mempunyai jarak nyata; tidak lagi diatur dengan dua koordinat absolut yang bertabrakan. Ukuran kartu QR dibatasi 316px desktop, 142px portrait, 130px landscape pendek.
- Tiga video tetap berbeda dan menjadi background tanpa blur. Panel UI memakai pantulan, border terang, bayangan dan backdrop blur lokal untuk efek liquid glass. Efek tersebut tidak diterapkan pada elemen video.
- Pemutaran dimiliki satu controller `src/hero-playback.ts`. Konten video tetap berputar pada reduced motion; pergantian pose dan animasi dekoratif tetap berhenti. Ada retry sesudah interaksi, status pemutaran, tombol pemulihan bila autoplay ditolak, serta fallback HD sesudah error/stall. Jeda pengguna, operator dan tab tersembunyi tetap dihormati. Refresh katalog hanya mengatur playbackRate, tidak lagi menjadi pemilik play/pause kedua.
- Berkas FHD baru memakai sumber asli 1080×1920 yang sudah dicocokkan dengan post persis dari pengguna. H264/yuv420p, 24fps, faststart, CRF24 / batas 1,8Mbps. Total FHD 10.275.367 byte dibanding 24.746.389 byte versi 9.3. HD 720×1280 24fps disediakan untuk fallback; tidak disebut 4K. Manifest sumber, rentang dan hash: `artifacts/qa-v94/media/manifest.json`; script `scripts/render-media-v94.py`.
- Dock tengah bawah lebih ringkas, dengan enam label kecil: Video, Layar, Menu, Admin, Demo, Main. Target tombol minimal 42×42px. Label “Narasi karakter AI” dihapus dari subtitle; audio dan informasi asal suara dalam kredit tidak diganti menjadi klaim rekaman asli cosplayer.
- Badge Zoro hijau dan Sanji kuning. Tiga thumbnail masing-masing memakai foto referensi asli yang sudah disediakan (`zoro-1/2/3.jpg`, `sanji-1/2/3.webp`), identitas @limcosfit dan @gelardino99 tetap. Fullbody besar masih ilustrasi hasil generasi, bukan foto autentik baru yang diunduh dari Instagram.
- Titik prediksi/trail di arena dihapus, diganti panah arah pink pendek. Arah dan panjang mengikuti sudut/kekuatan; arrow disembunyikan ketika proyektil aktif. Fisika dan replay server tidak diubah.
- Tombol “Klik main otomatis” berada di tengah bawah arena; kontrol ganda di pojok atas dihapus. Status aktif mengubah label menjadi “Hentikan otomatis”. Error worker memulihkan status tombol.
- Latar Kebun Embun, Lembah Cahaya dan Taman Bintang berbeda. Dua background baru dibuat memakai built-in imagegen dan disalin ke `public/assets/arena-v94/`. Pilihan lokasi menentukan latar awal; gerak normal menukar ketiganya dengan crossfade setiap 24 detik waktu presentasi. Reduced motion / jeda latar mempertahankan latar lokasi tanpa pergantian.

## Bukti lokal

- `npm run check` dan build lulus; **50 tes sumber** lulus secara serial. Pengujian server selalu memakai fixture sementara.
- `scripts/qa-welcome-v94.cjs`: enam viewport 1449×851, 1280×800, 900×390, 390×844, 800×1280, 1920×1080. Ketiga currentTime maju, video benar-benar terlihat, filter none; CTA/QR berjarak, heading tidak terpotong, semua dock hitbox di layar. Jeda bertahan sesudah refresh katalog. Skenario autoplay ditolak lalu dipulihkan dan FHD gagal lalu fallback HD lulus. Laporan/screenshot `artifacts/qa-v94/welcome/`.
- `scripts/qa-arena-v94.cjs`: tiga viewport desktop/landscape pendek/portrait; tombol auto berada di tengah bawah, latar lokasi dan siklus otomatis teruji. Tiga tembakan otomatis selesai dengan skor dan persentase kerusakan cocok dengan replay server. Laporan/screenshot `artifacts/qa-v94/arena/`. Hanya Demo; tidak ada tiket resmi.
- Review screenshot memperbaiki selector legacy yang menyembunyikan hero baru, prioritas media query, keterbacaan badge serta urutan transparansi WebGL yang sempat menutupi panah. Screenshot akhir memperlihatkan panah pink nyata.

Ini pengujian browser pada viewport emulasi, bukan sertifikasi perangkat fisik Samsung, Redmi atau TV. Bukti publik dan paket tersedia di bagian rilis publik di bawah. Data booth tidak direset.

## Serah terima

Ubah sumber di folder `08 bipy-angrybird`, build, lalu `node scripts/sync-games.cjs sling` di portal. `games/sling` hanya salinan runtime. Style baru wajib ada di allowlist `hub/rewrite.cjs`. Jangan mengembalikan kelas hero V9.3 karena koordinat lama menutup CTA dengan QR. Pertahankan controller tunggal untuk video. Pertahankan PIN, privasi Sheets, transaksi, skor, tiga amunisi dan aturan hadiah V9.3.


## Portal dan paket

Gateway memuat home-v94.css dan arena-v94.css melalui allowlist mount; seluruh sumber Sling disinkronkan ulang. 89 tes hub dan 12 pemeriksaan visual pada mount /g/sling/ lulus, termasuk playback Full HD nyata pada reduced motion, kontrol dapat diklik, dan margin galeri/hadiah. Tidak ada POST saat QA mount.

Snapshot pra-rilis 5 November 2026 10.43 WIB: alokasi484, tersedia484, ditahan0, ditukar0, selisih0, dibatalkan6; tiket6, walkup28, audit3. Sheets siap tanpa error. Ini keadaan yang diamati, bukan hasil reset agen. artifacts/stock-v94/before.json. Bukti deployment/paket tercatat di bagian berikutnya.


## Rilis publik 5 November 2026

**LIVE Game9.4.0 / Portal1.26.0**, Hostinger completed **5 November 2026 11.07.27 WIB** (04:07:27Z), build `01a1a9e3-5d9d-705e-88dd-0d5870f21cf2`, Node22, entry`hub/server.cjs`. Runtime commit`713a77c2e63097078df295817346344d275549f6`. Situs asli https://gamysuf.fun/g/sling/; parameter `?v=9.4.0` boleh digunakan untuk membuka ulang halaman versi terbaru. Tidak perlu instalasi APK.

Paket canonical`Gamysuf-Arcade-1.26.0-Hostinger.zip`:298.017.936 byte, SHA256`15176bf9edbe7f9204aa15a834df49e15ffac0f4ab74fbbe840f82dd89dc6433`. Compact yang diunggah:113.070.463 byte, SHA256`a6c3fe944d1dd4327d751ae2624120da34fb4532963f35d8ac832509205187f4`. Seluruh169 file Sling ada langsung di compact;317 aset portal lama dipulihkan dengan hash pin. Verifikasi instalasi paket terisolasi dan991 perbandingan file lulus; smoke9 kelompok lulus. QA portal menghasilkan20 screenshot tanpa error konsol.

**Browser publik aktual lulus**, bukan hanya fixture: https://gamysuf.fun/g/sling/, viewport1506×869, gerak normal dan reduced motion. Tiga video berbeda1080×1920 terlihat, currentTime dan jumlah decoded frames bertambah, filter none. Delapan target (CTA, QR dan enam kontrol dock) tidak terhalang. Tidak ada page error/HTTP error pada hasil akhir, tidak ada POST aplikasi atau draw resmi. Tantangan CDN awal403 memerlukan validasi otomatis `/hcdn-cgi/jschallenge-validate`; sesudah validasi, halaman dan playback nyata berhasil. Bukti source:`artifacts/qa-v94/public/report.json`, `no-preference-live.png`, `reduce-live.png`. Pembukaan panel Codex hanya mengembalikan queued; bukti visual publik berasal dari Chrome/Playwright yang mengakses URL publik.

**33 halaman/CSS/JS/chunk publik cocok dengan arsip**; laporan portal`artifacts/sling-public-1.26.0.json`. **16 pemeriksaan media lulus** pada`artifacts/v94-public-media/report.json`: enam MP4 diambil lengkap melalui range206 tervalidasi dan hash persis; dua background baru serta tiga foto Sanji cocok byte. Tiga foto Zoro dikompres ulang HCDN, dimensi tetap1440×1920, perbandingan decoded pixels dibatasi MAE≤0,01/RMS≤0,035 dan lulus. QR mengalami optimasi PNG lossless: piksel sama dan payload persis`https://beautypediaofc.onelink.me/hebt/9fer7r7y`. Wordmark master3000×1085 diperkecil HCDN menjadi1600×579: komposisi dan proporsi cocok, MAE0,000481/RMS0,002701 sesudah penyamaan dimensi di latar Pearl. Tidak menyatakan semua gambar CDN sama hash.

**Snapshot admin setelah rilis, 11.12 WIB:**484 alokasi,484 tersedia,0 ditahan,0 ditukar,0 selisih,6 dibatalkan;6 tiket,29 walkup,3 audit. Sheets ready, lastSync04:12:08Z, error kosong. Jumlah tiket/audit tidak berkurang dibanding pra-rilis; satu walkup muncul di data resmi dan dipertahankan. Agen tidak melakukan reset atau draw resmi. Bukti portal`artifacts/stock-v94/{before,after}.json`. Akses admin anonim tetap401. State sumber lokal tetap SHA256`CF0CE93994F9382E269C8FCDDB2DCECFB6DC06E95CCEEF7CBB4792A9A3A578AB`; port3088 tidak direstart.


### Audit portal lengkap

Seluruh **366/366 pemeriksaan publik lulus**. Laporan`artifacts/deployment-1.26.0.json`, selesai`2026-11-05T04:37:07.136Z`. Audit awal menyimpan244 hasil sebelum transport Node timeout pada audio lama Domain Festival. Checkpoint immutable`artifacts/deployment-1.26.0.partial-244.json` dipertahankan;238 hasil di luar aset Domain dipakai dari audit rilis yang sama. Sebanyak96 pemeriksaan Domain (termasuk13 GLB, hash, MIME dan audio range) serta32 pemeriksaan Sling diselesaikan melalui HTTP Windows yang mengembalikan status/header/body nyata. Tidak mengubah DNS, proxy atau validasi TLS. Script resume`scripts/verify-deployment-tail-v126.cjs` mempertahankan assertion asal, QR dan admin401. Bukti16 media baru serta33 berkas halaman/chunk Sling diperiksa terpisah seperti tercatat di atas. Tidak ada permainan resmi selama audit ini.
