# Portal 1.23.0 / Bipy Sling 9.1.0

Pengguna melaporkan video blur, HUD yang terlalu tinggi, margin dan tombol terpotong, serta latar hitam pada ilustrasi loading. Rilis ini memisahkan tiga video portrait asli tanpa blur; mengelompokkan enam ikon hero di kiri bawah; menghapus titik carousel dan headline bertumpuk; serta mengembalikan arena fullcanvas dengan overlay ringkas dan satu kartu bergilir.

Fanservice mendapat padding 20–28 px, ikon kembali/fullscreen Berry yang jelas, tombol gacha di dalam panggung reel, serta konfirmasi pilihan yang tidak menutupi kartu. Modal baru mereset scroll agar alur gacha, pilih momen, dan arena dapat diulang dalam halaman yang sama. Tombol jeda tetap berlaku ketika katalog disegarkan otomatis.

Dua ilustrasi Bipy dibuat melalui imagegen: loading bintang dan tim tiga Bipy. Runtime WebP berukuran 55.072 dan 95.230 byte dengan alpha transparan. PNG sumber, manifest, dan bukti render ada di proyek sumber. Screenshot loading otoritatif: artifacts/qa-v91/polish/*-loading.png. Aturan replay/hadiah, stok, dan privasi Sheets tetap.

Validasi: TypeScript lulus, 49 tes sumber, 89 tes hub, home aktual 5 viewport, arena 4 viewport, fanservice 8 alur sampai hasil, polish 3 viewport dengan navigasi berulang, serta regresi pause setelah katalog diperbarui. QA hanya memakai fixture/Demo. APK native Android 9.0.0 tetap valid dan memuat web terbaru tanpa instalasi ulang.

## Deployment

Hostinger completed pada 3 November 2026 pukul 14.53.27 WIB. Build `01a1a065-88e8-7259-95de-a612b1307be2`, Node 22, entry `hub/server.cjs`, target `gamysuf.fun`. Commit runtime `a7799738b0a5712236ce499f59448759c16bb1ca`.

Canonical ZIP SHA-256 `106f0c22eaaf8934ee7f458ca3c196a1ea508c45ac0f01db72c35cb506215dd2`; compact upload SHA-256 `a5618b7959a0bb5a6e340545b54bb9261f1fb0a2987c3425fe1be297bda8c304`. Paket compact memuat seluruh 149 file Sling dan memulihkan 317 aset publik game lain dengan hash yang dipin. Smoke test sembilan kelompok dan restorasi 971 file lulus.

26 halaman/kode/aset Sling publik cocok dengan arsip setelah rewrite gateway. Sembilan aset publik juga cocok byte demi byte: tiga MP4, tiga poster, dua ilustrasi Bipy, dan APK. Rekonsiliasi pukul 14.57 WIB sama dengan preflight: 484 alokasi, 482 tersedia, 2 ditahan, 0 ditukar, selisih 0; 4 tiket, 20 walkup, 2 audit. Tidak ada reset atau draw resmi QA. Sheets siap tanpa error. Status pemeriksaan seluruh portal dicatat pada artifacts/deployment-1.23.0.json.

Pemeriksaan seluruh portal pukul 15.03 WIB: **359 endpoint lulus**, versi 1.23.0. Pengulangan selesai tanpa retry transport; semua pemeriksaan HTTP/hash tetap ketat.

Bukti: artifacts/hostinger-1.23.0-completed.json, sling-public-1.23.0.json, v91-public-assets/report.json, stock-v91/{before,after}.json, dan package/*1.23.0.json. Percobaan pemeriksaan portal pertama berhenti karena koneksi GET gagal setelah 334 endpoint lulus; percobaan berikutnya memakai retry transport GET terbatas sambil mempertahankan pemeriksaan HTTP serta hash. Log retry ada di artifacts/public-probe-transport-1.23.0.json.

Dokumentasi sumber: `C:/Users/Yusuf/coding/00 game/08 bipy-angrybird/docs/STATUS-V9.1.md`. Jangan reset state/riwayat, memasukkan kunci privat ke paket, atau push main tanpa meninjau auto-deploy lama. Perubahan terpisah RELEASE-1.14.0.md, domain-release.cjs, dan qa-sling.cjs dipertahankan di working tree.
