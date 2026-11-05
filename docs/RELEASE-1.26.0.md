# Game 9.4.0 / Portal 1.26.0 — perapian web

Status: kandidat lokal, belum dinyatakan terbit. Target tetap https://gamysuf.fun/g/sling/. Pengguna membatalkan kebutuhan APK pada 5 November 2026; pekerjaan ini khusus web. APK lama tidak dibangun ulang dan tautan promosi unduh APK di menu dihapus.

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

Ini pengujian browser pada viewport emulasi, bukan sertifikasi perangkat fisik Samsung, Redmi atau TV. Status publik dan bukti paket ditambahkan setelah deployment selesai. Data booth tidak direset.

## Serah terima

Ubah sumber di folder `08 bipy-angrybird`, build, lalu `node scripts/sync-games.cjs sling` di portal. `games/sling` hanya salinan runtime. Style baru wajib ada di allowlist `hub/rewrite.cjs`. Jangan mengembalikan kelas hero V9.3 karena koordinat lama menutup CTA dengan QR. Pertahankan controller tunggal untuk video. Pertahankan PIN, privasi Sheets, transaksi, skor, tiga amunisi dan aturan hadiah V9.3.


## Portal dan paket

Gateway memuat home-v94.css dan arena-v94.css melalui allowlist mount; seluruh sumber Sling disinkronkan ulang. 89 tes hub dan 12 pemeriksaan visual pada mount /g/sling/ lulus, termasuk playback Full HD nyata pada reduced motion, kontrol dapat diklik, dan margin galeri/hadiah. Tidak ada POST saat QA mount.

Snapshot pra-rilis 5 November 2026 10.43 WIB: alokasi484, tersedia484, ditahan0, ditukar0, selisih0, dibatalkan6; tiket6, walkup28, audit3. Sheets siap tanpa error. Ini keadaan yang diamati, bukan hasil reset agen. artifacts/stock-v94/before.json. Bukti deployment/paket ditambahkan sesudah pemeriksaan publik.
