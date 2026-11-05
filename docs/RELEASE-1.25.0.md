# Portal 1.25.0 / Bipy Sling 9.3.0

Rilis publik untuk tiga video latar Full HD yang bergerak, ilustrasi tubuh utuh Zoro/Sanji, dan narasi karakter yang memperkenalkan Bpedia. Aktif di https://gamysuf.fun/g/sling/. Hostinger completed 4 November 2026 pukul 20.35.44 WIB, build `01a1a6c5-1f45-717a-ad4b-7663d96e6f22`, Node 22/entry hub/server.cjs.

## Hasil implementasi

Tiga post persis yang disediakan pengguna disandingkan dengan arsip asli 1080×1920, lalu dikodekan H264/yuv420p, 30fps, CRF21/max4Mbps, silent/faststart. Tiga loop 18/18/15 detik berjumlah 24.746.389 byte; sumber bukan 4K. Video tampil sebagai tiga panel latar tanpa blur, preload auto, retry canplay, dengan kontrol jeda dan reduced-motion opt-in.

Logo Bpedia pink × JKTGO × Trademark berada di tengah atas; QR SCAN ME+Bipy ringkas; ilustrasi fullbody Zoro @limcosfit/Sanji @gelardino99 kembali dengan enam pose; dock berada di tengah bawah. Chooser dibatasi agar kartu tidak melebar/meninggi berlebihan saat fullscreen, termasuk viewport 3840×2160.

Dua narasi sintetis AI (deep/fancy) disimpan lokal dan mengikuti host/subtitle. Musik mengecil ketika narasi/jingle, pulih sesudahnya, serta crossfade 2,2 detik pada loop. Voice ini merupakan narasi karakter AI, bukan rekaman autentik atau clone cosplayer. Media MP3/MP4/WebM mendukung byte ranges, suffix, HEAD, 206/416; status ditulis lewat writeHead agar tetap benar pada gateway in-memory.

## Validasi

TypeScript lulus; 50 tes source serial, 89 tes hub, lima viewport hero dengan currentTime bertambah pada tiga video, lima viewport chooser, QA dua suara/ducking/crossfade/mute, dan 12 pemeriksaan mount portal lulus. Semua QA memakai fixture/Demo; tidak melakukan draw resmi. Pemeriksaan viewport bukan sertifikasi perangkat fisik.

Canonical 282.491.557 byte SHA256 `6530922df6035ffe1adc517e8c154eb33972d8cad14ffa3c889253b0e229385c`. Compact 97.544.079 byte SHA256 `4d003253d7e5c37d1011f5c0b8c6e00de2b370b7c81583bbce7317baeefb4ca7`. Seluruh 159 file Sling disertakan. Restorasi compact memeriksa 981 file lengkap dan 317 aset pin; smoke sembilan kelompok lulus. Commit runtime `e535dc6452e00faec168631391e5f18b55c9f7de`.

## Melanjutkan

31 berkas Sling publik cocok dengan arsip. Sebelas aset lengkap cocok SHA256; seluruh byte tiga MP4 diperiksa lewat potongan 512KB 206 yang divalidasi dan dirangkai. Lima audio/video range 206 cocok. Snapshot admin 20.40 WIB: 484 alokasi/484 tersedia/0 ditahan/0 ditukar/0 selisih, 4 tiket/24 walkup/2 audit; Sheets ready tanpa error. Total sama dengan ringkasan 10.43 WIB sebelum rilis, tersimpan transparan pada stock-v93/predeployment-captured-summary.json. Audit lengkap portal lulus 364/364 pemeriksaan pada 4 November pukul 21.36.20 WIB. Tidak melakukan draw resmi atau reset. Credential dan data privat tetap di penyimpanan luar situs; paket tidak memuatnya. APK native 9.0.0 memuat web terbaru. Port lokal 3088 bukan fixture dan tidak direstart. Jangan push main lama yang auto-deploy atau mengikutsertakan perubahan working tree lain.

Unggahan compact melewati batas waktu konektor 300 detik lalu selesai di latar belakang. Pemeriksaan status mendeteksi completed, sehingga tidak ada unggahan kedua. Alternatif paket lebih kecil dibatalkan. IAB publik mengalami timeout kontrol saat reload; review visual memakai fixture lokal, dan publik dicocokkan melalui HTTP/hash. Browser dapat meminta satu gesture untuk audio.

Snapshot terbaru 4 November pukul 21.35 WIB: 484 alokasi, 482 tersedia, 2 ditahan, 0 ditukar/selisih; 6 tiket, 26 walkup, 2 audit. Dua tiket resmi baru dipertahankan; Sheets ready tanpa error. Snapshot 20.40 adalah historis, jangan dipakai sebagai saldo terbaru.

Bukti lengkap `artifacts/deployment-1.25.0.json`: 238 pemeriksaan checkpoint yang identitas arsip/base/versinya divalidasi, 96 pemeriksaan Domain ulang, 30 pemeriksaan Sling. Checkpoint 242 menyimpan empat pemeriksaan Domain yang diganti dengan hasil ulang; dua halaman HTML Domain tetap dipertahankan. Penggabungan sempat membuang dua halaman tersebut lalu dikoreksi dengan entry asli yang terverifikasi, tanpa mengendurkan assertion. Seluruh hash/HTTP/MIME/13 GLB/QR/range/admin401 lulus.

Unduhan media besar memakai 206 terikat Content-Range/Content-Length dan hash lengkap. Helper `scripts/read-public-binary.cjs` juga dipakai verifier utama untuk pemeriksaan berikutnya. Aset tetap dibandingkan terhadap canonical SHA di atas; percobaan GET penuh dan pengambilan ulang transport tidak mengubah kode game.

## Konfirmasi 5 November 2026

Rilis tetap aktif; Hostinger completed pada build yang sama dan API menunjukkan Game 9.3.0 serta Sheets ready. Pemeriksaan pukul 10.06 WIB: 31 berkas Sling cocok dengan paket, lima prefix streaming 206 cocok dengan byte rilis, APK memiliki HTTP 200/MIME/SHA yang sesuai, dan admin anonim ditolak dengan 401.

Snapshot pukul 09.58 WIB: 484 alokasi, 481 tersedia, 3 ditahan, 0 ditukar, 0 selisih; 6 tiket dan 27 walkup. Data operasional dipertahankan tanpa draw atau reset. Bukti: `artifacts/release-confirm-2026-11-05/report.json`. Pemeriksaan penuh 364 tetap merupakan bukti historis 4 November. Jalur Node/curl timeout; Windows HTTP berhasil tanpa perubahan DNS, proxy, atau sertifikat. Deployment kedua tidak diperlukan.
