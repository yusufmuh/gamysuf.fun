# Gamysuf Arcade 1.14.0 — Bipy Grand Line

Permintaan 20 Oktober 2026: melanjutkan game `08 bipy-angrybird`, menambahkan QR aplikasi Bpedia, lalu memasukkannya ke `gamysuf.fun`.

## Implementasi

- Game 8 menjadi entri bawaan ketujuh, berjudul **Bipy Grand Line**, pada `/g/sling/`. Tiga aktivitas: Bipy Sling!, Roulette Fanservice, dan Pilih Momenmu.
- Hero Zoro/Sanji, enam foto cosplay asli, tema hijau/kuning gelap, panduan registrasi dan QR unduhan resmi tetap tersedia. QR memiliki quiet zone empat modul dan mengarah ke `https://beautypediaofc.onelink.me/hebt/9fer7r7y`. GET desktop mengarah ke App Store; user agent Android mengarah ke `market://details?id=com.wot.beautypedia`.
- Video latar menggunakan loop senyap 20 detik/960 px (1.134.068 byte), dipotong dari sumber 809,7 detik/80.091.027 byte; sumber asli tetap di proyek game. Lapisan gelap dan blur tetap dipertahankan.
- Adapter `createApp` dan `Engine` memberi setiap pengunjung state di memori yang terpisah, termasuk sesi replay, tiket dan request idempoten. Data booth lokal tidak masuk paket.
- Hasil server yang sah menambah XP dan kartu album: 20 hadiah + 14 kombinasi host/momen = 34 kartu baru; seluruh katalog hub menjadi 159 kartu. ID tiket menentukan idempotensi; finish arena tanpa klaim hadiah tidak memberi kartu.
- Mode publik menolak semua admin, aktivasi booth, serta `demo:false`. Admin tanpa PIN tetap hanya tersedia dalam aplikasi lokal.
- Sync selektif: `npm run sync -- sling`. Berkas runtime tersalin dari sumber, tanpa maps, admin, tooling, data booth atau video sumber besar. Enam game sebelumnya dipertahankan.

## Bukti dan status

Tes sumber: **24/24**. Tes hub: **87/87**. Browser Game 8: **156/156**, tanpa error aplikasi/HTTP, Chrome/Firefox/WebKit pada 320, 390, 844 landscape dan 1449 px. Firefox headless memakai fallback fullscreen pada dua ukuran ponsel karena native fullscreen mengubah viewport; bukan bukti perangkat fisik. Dua puluh empat hasil fanservice dan tiga arena otomatis/replay/klaim server lulus. Browser tanpa WebAudio tetap dapat bermain; tiket produk memakai warna teks plum yang terbaca.

Portal/regresi hub: **20 screenshot, 0 error konsol** dan **212 pemeriksaan** hub/acara/Domain pada empat viewport Chromium. Suite lama yang menjalankan Heart Parade penuh sempat timeout; pemeriksaan terarah di atas tidak diklaim menggantikan validasi semua mekanik game lama.

Paket Hostinger final: **922 berkas, 269.136.245 byte**, SHA-256 `4f1aeaec5d580b08286412125ca135f6a6a1b58f3c86b94a675cde91a005ffdd`. Delapan kelompok smoke test lulus setelah ZIP diekstrak dan dependensi produksi dipasang dalam direktori terisolasi. Bukti ada di `artifacts/sling-ui/final-three-browser-matrix.json`, `artifacts/qa-responsive/report-chromium-all-domain.json`, `artifacts/qa/1600x900/qa.json` dan `artifacts/package/`.

Status pada commit kandidat: siap dipublikasikan. Selesainya deployment harus dibuktikan dari Hostinger dan pemeriksaan langsung domain utama; bukti produksi disimpan di `artifacts/deployment-1.14.0.json` serta `artifacts/sling-live/`.

## Operasional

Data hub produksi tetap di `~/gamysuf-data` atau `GAMYSUF_DATA_DIR` yang sudah diatur di hosting. Tidak ada migrasi atau reset data. Rilis memakai repository yang sudah tersambung ke Hostinger. Node.js 20/22; entry `hub/server.cjs`. Variabel autentikasi hosting yang sudah ada dipertahankan.

Rollback: deploy ulang commit produksi sebelumnya `abb9cae1fa3dc4f6c2e885931b168fd0ab9de2f6` melalui Hostinger bila halaman utama/game gagal. Jangan menghapus direktori data persisten atau mengganti PIN.

## Publikasi terverifikasi — 20 Oktober 2026

**Sudah live:** https://gamysuf.fun/g/sling/ dan entri Bipy Grand Line di https://gamysuf.fun/. Commit main `6388bfda180f397ca199cd210e62d57473b936a3`. Build Hostinger `01a15725-47c2-70f7-95a6-beb47d1271c4` completed pada 09:35:10 WIB. Percobaan awal timeout saat perpindahan clone ke build; retry commit yang sama berhasil. Tidak ada perubahan konfigurasi PIN atau direktori data.

`node scripts/verify-deployment.cjs` lulus **347 endpoint/berkas**, termasuk hash kode yang tersimpan di Git, piksel/payload QR, MIME/model/audio dan penutupan admin Game 8. Katalog produksi melaporkan v1.14.0, tujuh game, 159 kartu; jumlah profil awal 404 tetap tersedia setelah deploy.

Browser desktop publik berhasil membuka game dari tile portal, memilih kedua fanservice, mencatat album, serta menyelesaikan arena otomatis dengan replay/klaim server. Browser pengguna di dalam aplikasi juga menampilkan halaman game normal dengan QR dan tema karakter; bukti `artifacts/sling-live/public-in-app-browser.png`. Pemeriksaan ponsel headless dibatasi halaman browser-check Hostinger (403/validasi405), sehingga tidak diklaim sebagai clean mobile live pass. Pengujian responsif lokal tiga browser tetap lulus. Tidak menonaktifkan proteksi CDN.

Bukti: `artifacts/hostinger-1.14.0-completed.json`, `artifacts/deployment-1.14.0.json`, `artifacts/sling-live/initial-cdn-challenge-report.json`, `artifacts/sling-live/report.json`, dan screenshot publik. Perbaikan maxBuffer pada skrip QA serta catatan pascapublikasi disimpan lokal; runtime produksi identik dengan commit rilis di atas.
