# Gamysuf Arcade 1.18.0 · Game 8.1.0 live

2 November 2026, deployment selesai 13:19:37 WIB (`2026-11-02T06:19:37Z`). Target yang disahkan pengguna: [Game 8](https://gamysuf.fun/g/sling/) dan [admin](https://gamysuf.fun/g/sling/admin.html). Build Hostinger `01a19ae9-55d4-7105-aa05-1e6732e66df8` berstatus `completed`; Node 22, npm, entry `hub/server.cjs`.

## Perilaku yang aktif

Sepuluh komentar browser pengguna diterapkan. Hero, dua kartu mode, pemilihan host, reel dan hasil fanservice kembali memakai foto/ilustrasi Zoro–Sanji yang disediakan. Koleksi 35 kepala di beranda diganti tujuh pratinjau fanservice bergerak, pengalih host dan tampilan diperbesar. Ketapel tetap memakai kepala Bipy orisinal dan taman baru. Animasi pratinjau merupakan gerak antarmuka dekoratif, bukan rig tubuh atau rekaman baru cosplayer.

Main dipilih saat masuk dan langsung bermain tanpa kode kasir sesuai keputusan pengguna terbaru. Server merekam sumber `walkup`, ID permintaan, sesi, hasil dan tiket tanpa membuat struk/nominal pembelian rekaan. Retry idempoten, replay ketapel dan reservasi stok tetap diperiksa server. Demo terpisah dan tidak mengurangi stok atau menambah ledger resmi. Main gagal tertutup jika Google Sheets tidak siap. Pengesahan struk admin tetap tersedia sebagai opsi.

Header menampilkan teks Admin. Musik mencoba mulai ketika katalog siap dan mencoba lagi pada gestur pointer/keyboard bila autoplay diblokir browser. Uji browser produksi membuktikan musik bermain setelah interaksi. Tidak ada upaya mematikan perlindungan autoplay browser.

## Stok dan privasi

Empat voucher masing-masing 40. Produk fisik 40/20/50/24. Total sisa resmi pada pemeriksaan `2026-11-02T06:37:31Z`: **294**. Bobot 1:2:10:10:37:10:20:37 dibagi proporsional pada hadiah aktif; admin dapat memilih bobot manual atau berdasarkan sisa stok. Kode voucher dan minimum belanja tetap berlaku saat penukaran.

Workbook publik hanya konfigurasi/stok: `1UZda6hAIu81ja2MVpx0Jxy2gCiZo-aysZ8P9qkEKq7M`. Workbook privat ledger: `1y_1d9ThaamYb3usjwcErPyXbR52luBweqFqENGYxaPo`. Tab ketujuh privat `Bipy Plays` merekam semua sesi resmi, termasuk yang belum/tidak mendapat hadiah; enam indeks tab lama tidak bergeser. Admin menampilkan Main Langsung dan ekspor Excel tujuh lembar: Persediaan, Fanservice, Host, Pengaturan, Tiket, Transaksi, Permainan.

Dengan izin eksplisit pengguna, service-account dipasang di `/home/u124773254/domains/gamysuf.fun/gamysuf-data/games/sling/sheets-service-account.json`, permission 0600, di luar `public_html`. Jalur ini hasil pembacaan File Manager aktual; abaikan asumsi prefix home lama. Kunci tidak masuk repo, ZIP atau laporan. Katalog dan panel admin produksi membuktikan `sync.ready:true`. Penulisan resmi menunggu commit Google; penyegaran perubahan stok antarhalaman memakai polling sekitar 5 detik, bukan WebSocket atau jaminan tanpa latensi.

Satu tiket tes sempat masuk produksi sebelum isolasi credential fixture diperbaiki. Tiket `BP-CDAA898F08` sudah dibatalkan dengan audit tetap ada; seluruh kuota pulih, tiket aktif nol pada QA akhir. Folder data fixture kini tidak otomatis mengambil kunci profil lokal. Uji resmi berikutnya hanya memakai pasangan workbook QA yang dijaga allowlist jaringan. Rincian dan audit ada pada STATUS-V8.1 sumber.

## Paket dan sumber

- Runtime commit lokal `6608e83d94b87a6640fba7586496dcb708f0a0b5`, branch `codex/bipy-grand-line`. Tidak ada push GitHub pada rilis ini.
- Kanonis: `release/Gamysuf-Arcade-1.18.0-Hostinger.zip`, 237031429 byte, SHA-256 `2cf71f31e409ef6cc2ec1639f76c0c00e6736e18706e118dabecdc36d32f7b0b`.
- Paket yang benar-benar diunggah: `release/Gamysuf-Arcade-1.18.0-Compact-Hostinger.zip`, 52083957 byte, SHA-256 `1c89ff01d8e2bee10337051d78abd3b51625827372f64be1915478905ec878ab`.
- Paket compact memuat seluruh 113 berkas Sling. Sebanyak 317 aset publik biner identik dari hub/enam game lain dipulihkan saat npm postinstall, dari repo publik `yusufmuh/gamysuf.fun` commit terkunci `6388bfda180f397ca199cd210e62d57473b936a3`. Setiap jalur, ukuran dan SHA diverifikasi. Build gagal jika pemulihan salah. Log Hostinger membuktikan `Verified 317 pinned public assets restored.`
- Verifikasi compact lifecycle lokal menghasilkan 935 berkas kanonis identik. Pemeriksa full ZIP membandingkan 934 berkas sumber terhadap HEAD; 85 perbedaan representasi teks LF/CRLF dinormalisasi dan biner tetap persis.
- Hostinger masih memiliki tautan auto-deploy branch main lama. Sebelum memakai alur Git pada masa berikutnya, cocokkan commit dengan sumber rilis ini agar tidak menerbitkan ulang versi lama. Paket arsip adalah sumber rilis saat ini.

## Bukti akhir

- Sumber Game 8: check/build dan 36/36 tes; hub 89/89 tes.
- Delapan pemeriksaan Google nyata pada pasangan workbook QA terisolasi: Main tanpa kode, retry, pemulihan kuota setelah pembatalan QA, tiga miss no_reward, Demo tanpa revisi resmi, Plays API, Excel tujuh lembar dan pembacaan Bipy Plays. Tidak menulis workbook produksi dalam run tersebut.
- UI fixture 1440×900 dan 390×900: nol page/HTTP error, host dipulihkan, tujuh preview, default Main, tanpa kode kasir dan musik berjalan.
- Paket kanonis boot terisolasi: delapan kelompok lulus untuk ketujuh game. Compact diuji instalasi/pemulihan jaringan sebenarnya.
- Produksi: **350 endpoint/aset/hash/gambar** lulus pada `artifacts/deployment-1.18.0.json`; **15 pemeriksaan Sling persis** pada `artifacts/sling-public-1.18.0.json`.
- Browser publik: login PIN 0000, Sheets siap, stok294, tabel Main Langsung, unduhan Excel aktual dibuka dan ketujuh worksheet diperiksa. Uji bermain publik memilih Demo: Sanji → Warm Hug. Tidak membuat hadiah resmi baru pada QA akhir.
- `artifacts/hostinger-1.18.0-completed.json`: metadata/log selesai dari konektor. `artifacts/sling-health-1.18.0.json`: versi lokal/publik, stok, bobot dan kesiapan sinkronisasi aktual.
- Bukti browser dan Excel asli: `../08 bipy-angrybird/artifacts/qa-v8.1/player/public-*.jpg`, `public-admin.json`, `public-dashboard.xlsx`.

Server lokal telah direstart ke8.1.0, PID17116, http://127.0.0.1:3088/, data `data/booth-v6`, credential privat eksplisit. Hash file V5 `data/state.json` tetap `CF0CE93994F9382E269C8FCDDB2DCECFB6DC06E95CCEEF7CBB4792A9A3A578AB`. Jangan reset data atau mengganti buku produksi dengan fixture.

Serah terima detail: [STATUS-V8.1 sumber](<../../08 bipy-angrybird/docs/STATUS-V8.1.md>) dan [peta sepuluh komentar](<../../08 bipy-angrybird/docs/PLAYER-V8.1.md>). Dokumen V6–V8.0 serta release1.15–1.17 tetap menjadi riwayat.
