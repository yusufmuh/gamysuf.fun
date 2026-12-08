# Gamysuf Arcade 1.15.0 · BIPY FLASH GOAL!

Kandidat rilis, 8 Desember 2026. Belum live: produksi baru berubah setelah PR digabung ke `main` dan Hostinger selesai deploy.

## Yang baru

**Game 9 · BIPY FLASH GOAL!** di `/g/flash-goal/` untuk booth **Bpedia × BSI FLASH 2027** (BSI Sport Center, UBSI Kampus BSD). Booth hadir saat Opening Kamis 10 Des dan Closing Rabu 16 Des 2026.

- Adu penalti futsal 3D (Three.js r187): gawang 3 × 2 m, kiper, penonton, papan LED, jaring yang menggembung, konfeti.
- Pemain menahan jari/mouse di gawang untuk membidik dan mengisi tenaga, lalu melepas untuk menendang. Keyboard: panah + Spasi.
- **Zona FLASH**: enam zona gawang menyala bergantian (900 ms per langkah, 560 ms menyala). Tendangan ke zona yang sedang menyala pasti gol. Di luar zona itu, kiper menebak arah (mudah 30%, sedang 42%, sulit 55%; tendangan pelan lebih mudah ditangkap; pojok atas hanya tertahan separuh kasus).
- 3 tendangan (bisa 5). Hasil, kiper dan hadiah ditentukan server. Browser hanya mengirim titik bidik, tenaga dan waktu zona; waktu yang diklaim tidak boleh melebihi waktu nyata di server.
- Hadiah: aturan **kelas gol** (bawaan), acak, atau minimal 1 gol, dapat diganti petugas. Bila stok kelas tertinggi habis, pemain mendapat kelas di bawahnya.
- Bipy Champion bersorak di pojok, jingle Bpedia di layar hadiah, efek suara Web Audio. Tombol suara game bar dan tombol M didukung.

**Alur booth** (sesuai brief pemilik): freebies → unduh & daftar aplikasi Bpedia lewat QR (produk gratis) → belanja minimal Rp50.000 di aplikasi, **wajib non-COD** → main resmi.

- Main resmi hanya dari perangkat yang login PIN (`ADMIN_PIN`) di `/g/flash-goal/admin.html`, dengan mode Resmi aktif.
- Petugas mengisi nomor pesanan, total belanja dan mencentang non-COD. Server menolak COD, belanja di bawah minimal, serta nomor pesanan yang sudah pernah dipakai.
- Kode hadiah `FG-XXXXXX`; stok berkurang, riwayat tersimpan, CSV bisa diunduh, dan status "diserahkan" dicentang di panel.
- Pengunjung online selalu memakai mesin demo pribadi (`DEMO-XXXXXX`), stok asli tidak tersentuh, hasil demo masuk album dan XP Gamysuf.

**Hub**: event `bsi-flash-2027` menjadi event utama di beranda (sebelumnya Trademark Market, sudah lewat). Kartu baru di Studio (`09`), game bar dan panduan kontrol. Total game 8, album bertambah sesuai hadiah aktif Flash Goal (bawaan 5).

## Yang masih perlu dari pemilik

1. **Daftar hadiah, nilai voucher dan stok asli.** Isi bawaan hanya contoh: Voucher Rp100rb (3 gol, stok 5), Voucher 50% (2 gol, 15), PINKFLASH Duo Lipgloss (2 gol, 10), Voucher 25% (1 gol, 25), Salsa Eyebrow Pencil (tanpa gol, 25). Ganti di panel petugas sebelum 10 Des.
2. Konfirmasi aturan hadiah (bawaan: kelas gol) dan tingkat kiper (bawaan: sedang).
3. `ADMIN_PIN` sudah ada di Hostinger (dipakai game lain); panel Flash Goal memakai PIN yang sama.

## Keseimbangan (simulasi 4.000 permainan per baris)

Pemain "FLASH x%" = peluang pemain tepat menendang ke zona yang menyala; sisanya bidikan acak termasuk meleset.

| Kiper | FLASH 15% | FLASH 35% | FLASH 60% |
|---|---|---|---|
| mudah · 0/1/2/3 gol | 5 / 25 / 44 / 26% | 2 / 17 / 42 / 38% | 1 / 7 / 37 / 56% |
| sedang | 9 / 32 / 42 / 18% | 4 / 23 / 43 / 29% | 1 / 10 / 39 / 50% |
| sulit | 14 / 37 / 36 / 12% | 6 / 29 / 43 / 22% | 1 / 13 / 41 / 45% |

Dengan stok contoh, voucher kelas 3 gol akan habis setelah belasan pemain di kiper sedang. Pilih **sulit** bila hadiah teratas sangat terbatas; sistem otomatis turun ke kelas berikutnya saat stok habis.

## Keamanan

- POST wajib origin sama, header `x-flashgoal-client: web` dan JSON; batas body 256 KB.
- PIN di-hash scrypt, dibandingkan timing-safe, kunci 60 detik setelah 5 PIN salah. PIN lokal 1234 hanya saat game dijalankan sendiri tanpa hub; di cloud tidak berlaku (diuji).
- Cookie `fg_session`: HttpOnly, SameSite=Strict, Secure di HTTPS, Path ke API game.
- Tanpa script inline; CSP `script-src 'self'`. Semua teks dinamis ditulis dengan `textContent`.
- Nama hadiah dibersihkan, gambar hadiah hanya dari daftar tetap, CSV menetralkan sel formula.
- Memori demo dibatasi: maksimal 30 permainan dan 80 jawaban tersimpan per mesin pengunjung.
- Catatan: kunci login berlaku global (sama seperti game lain), jadi spam PIN salah bisa menunda login petugas 60 detik.

## Bukti

- `npm test`: 95/95 lulus (87 lama + 8 baru di `tests/flash-goal.test.cjs`: zona FLASH, klaim waktu palsu, non-COD/minimal/nomor ganda, stok, retry, validasi hadiah/CSV, isolasi demo lewat hub, login dan cookie).
- Playwright (Chromium, WebGL swiftshader): main 3 tendangan sampai hasil di 1440×900, 820×1180, 390×844, 844×390 dan 360×640; alur petugas login → mode Resmi → main resmi → stok berkurang → riwayat. Tanpa error halaman.
- `npm run qa` (tur Electron) butuh `electron.exe` di PC Windows pemilik; belum dijalankan dari cloud.

## Alat dan skill yang dipakai

Dari daftar pemilik, yang dipakai karena benar-benar membantu game ini:

- **Three.js Skills**: pola InstancedMesh untuk ±560 penonton, tekstur canvas sekali buat, tanpa alokasi per frame, `setAnimationLoop`, dukungan reduced-motion, pelepasan konteks WebGL.
- **Agent Skills (Addy Osmani)**: spesifikasi dulu, langkah kecil, tes untuk setiap aturan bisnis, tinjauan keamanan.
- **Claude Code Game Studios**: cara cek keseimbangan lewat simulasi (tabel di atas).
- **Hallmark**: aturan dasar layar (target sentuh ≥44 px, fokus terlihat, kontras, tidak menutupi area main).
- **Humanizer**: teks Indonesia yang natural dan singkat.
- **Playwright CLI & Claude Security**: QA lintas ukuran layar dan tinjauan keamanan.

Tidak dipakai karena tidak relevan untuk game web booth ini: alat video/short (FFmpeg, Remotion, HyperFrames, MotionClone, Claude Shorts, Whisper), SEO, scraping (Firecrawl, Apify), Stripe/Supabase, Expo, Google Workspace CLI dan alat memori/desktop lain.
