# Koreksi Memori · BIPY FLASH GOAL! (ditulis Claude, 10 Des 2026)

File ini mengoreksi catatan AI sebelumnya (3.0–3.2) dan menyatukan memori proyek Claude. Bila ada yang bertentangan dengan file lain di `AI-MEMORY/`, **file ini yang berlaku** sampai file lain diperbarui.

## 1. Koreksi fakta

| Catatan lama | Yang benar (diperiksa di kode / server) |
|---|---|
| Main resmi wajib isi No. pesanan, Total belanja ≥ Rp50.000 dan centang non-COD di game. | **Sejak 3.3 tidak lagi.** Petugas membuka perangkat booth sekali dengan PIN, lalu pemain langsung main. Syarat belanja min. Rp50.000 non-COD tetap aturan booth, dicek petugas di aplikasi Bpedia. `engine.start()` resmi hanya memeriksa mode `live` dan stok > 0. |
| Log Sheet1 punya kolom `No. Pesanan` dan `Total Belanja` (12 kolom). | Log Sheet1, CSV dan XLSX sekarang **11 kolom**: Kode, Waktu Didapatkan (WIB), Cara Main, Poin, Gol, FLASH GOAL, Hadiah Didapatkan, Kelas, Kode Voucher, Min. Belanja, Diserahkan. |
| `server.cjs` adalah "Express/HTTP mount router". | Tidak ada Express. `server.cjs` memakai `node:http` biasa; satu-satunya dependensi produksi repo adalah `fflate`. |
| `migrateState` akan menimpa hadiah bila versi naik ke 3.3.0. | Sudah diubah: state `3.2.x` dan `3.3.x` **mempertahankan** hadiah, stok dan peluang yang diubah petugas. Hanya state < 3.2 yang diganti katalog BPFOLKA. |
| PIN admin harus 6–12 digit. | Sejak hub 1.31.1 (10 Des 2026, permintaan pemilik) `ADMIN_PIN` boleh **4–12 digit angka**. Di luar itu semua dashboard terkunci. Nilai PIN hanya ada di env Hostinger. |
| `node scripts/hostinger-package-smoke.cjs` jalan di mana saja. | Versi 3.2 hanya jalan di Windows (`cmd.exe`). Sejak 3.3 jalan juga di Linux/macOS. |
| Foto 4 hadiah produk adalah "gambar asli produk". | `cermin-lipat-3d.webp`, `sisir.webp`, `salsa-vinylash.webp`, `salsa-eyebrow-ash.webp` adalah **render studio buatan AI**, bukan foto produk asli. Foto asli Salsa ada di Google Drive Bpedia (mis. `PK_P00_Vinylash.png`, `placeholder-vinylash-*.png`, `salsa.jpg`). Sejak 3.3.1 petugas bisa mengunggah foto asli per hadiah dari admin (tab Hadiah & stok). |
| Pengunjung online membuka game langsung di tab Game Resmi. | Sejak 3.3 pengunjung mulai di **Demo**. Perangkat yang pernah dibuka PIN (`localStorage fg-booth-device`) mulai di Game Resmi. Link Google Sheet hanya tampil untuk petugas. |
| BGM `bpedia-festival-bgm.mp3` adalah "musik Bpedia". | Asal berkas itu tidak tercatat. Musik resmi Bpedia adalah `bpedia-main-bgm.mp3` (master pemilik `02_Brand Guidline/10_music/3 menit.mp4`, lihat `docs/ASSETS-Heart-Parade.md`). Sejak 3.4 Flash Goal memakai berkas resmi itu dan memutarnya di sentuhan pertama layar pembuka (dulu baru menyala saat tombol main). |
| Bipy Blender "selaras artwork resmi". | Pemilik menilai bentuknya aneh: kelopak samping kerudung mekar seperti tanduk dan dari kamera belakang yang terlihat hanya gumpalan pink. Sejak 3.4 `tuckHood()` merapatkan kelopak dan Bipy menoleh ke pemain saat menunggu tap. |
| Pemain melihat kotak PIN di tab Game Resmi. | Sejak 3.4 kotak PIN dilipat; sejak 3.5 (keputusan pemilik) blok booth dan PIN dihapus total dari halaman game. Game Resmi terbuka untuk semua pemain, PIN hanya untuk admin. Ini sengaja menyimpang dari aturan CLAUDE.md "stok asli hanya untuk perangkat booth" (pengecualian dicatat di CLAUDE.md). |
| `package-lock.json` versi = versi paket. | `package-lock.json` masih `1.26.1` (tidak ikut dinaikkan sejak 1.27). Tidak memengaruhi build Hostinger. |

## 2. Status yang masih terbuka (10 Des 2026, pagi Opening)

- **Google Sheet belum tersambung realtime.** Server butuh salah satu: (a) pemilik menempel Apps Script dari `admin.html#sheet` ke Sheet `Game BSI x Bpedia` lalu menyimpan URL `/exec`, atau (b) env `FLASH_GOAL_SHEETS_CREDENTIALS` berisi path service account yang diberi akses Editor. Tanpa itu, Sheet hanya berisi tabel awal yang ditulis manual oleh AI.
- Server cloud Claude tidak bisa membuka `gamysuf.fun` atau `docs.google.com` lewat jaringan biasa; status live dibaca lewat konektor Hostinger (deployment + runtime log) dan isi Sheet lewat konektor Google Sheets.

## 3. Riwayat yang perlu diketahui

- 8 Des 2026: Claude membuat Flash Goal 1.0 dan 2.0 di PR #2 (hadiah 20 produk Bipy Grand Line, Apps Script). Versi itu **tidak** dipakai: `main` diganti AI lain dengan 3.0–3.2 (Blender GLB, BPFOLKA 10/40/50). Riwayat 2.0 ikut tergabung ke `main` lewat squash PR #2 (isi kode mengikuti 3.2 + perubahan 3.3).
- Deploy Hostinger: setiap push ke `main` memicu build Node.js otomatis (entry `hub/server.cjs`, Node 20). Data permanen ada di `/home/u124773254/domains/gamysuf.fun/gamysuf-data` (di luar `public_html`, aman dari deploy).
- Env Hostinger yang ada: `ADMIN_PIN`, `NODE_ENV` (nilai tersembunyi). Mengganti env lewat API = **ganti seluruh daftar**, jadi semua nilai harus dikirim ulang.

## 4. Aturan yang tetap (dari CLAUDE.md, jangan dilanggar)

- PIN hanya dari env `ADMIN_PIN`; jangan aktifkan PIN bawaan di cloud.
- Pengunjung online selalu mesin demo pribadi; stok asli hanya untuk perangkat booth yang login.
- XP/kartu dan hasil undian dihitung di server.
- Tanpa script inline (CSP `script-src 'self'`).
- Jangan pakai password akun pemilik; login GitHub/Hostinger dilakukan pemilik sendiri (konektor resmi boleh).
