# Gamysuf Arcade 1.27.0 · BIPY FLASH GOAL! 3.0

Tanggal: 8 Desember 2026  
Event: **Bpedia × BSI FLASH 2027** (BSI Sport Center UBSI Kampus BSD · Opening Kamis 10 Des & Closing Rabu 16 Des 2026)

## Ringkasan Upgrade dari 2.0 → 3.0 (Stadium Broadcast Edition)

1. **Dibangun di atas Portal 1.26.1 / Sling 9.4.1 LIVE** — Seluruh 7 game sebelumnya (termasuk Bipy Bloom Festival 9.4.1 beserta sinkronisasi Google Sheets-nya) tetap utuh 100%, ditambah Game 9 **BIPY FLASH GOAL! 3.0** di `/g/flash-goal/`.
2. **Katalog Hadiah 100% Sama dengan Game 8 (`08 bipy-angrybird`, Tanpa Gacha Fanservice)**:
   - **Hadiah Utama**: Voucher Rp500.000 (`BAHAGIA500`, min. Rp750.000 · stok 40), Voucher Rp100.000 (`BAHAGIA100`, min. Rp150.000 · stok 40)
   - **Hadiah Spesial**: Voucher 50% (`BIPY50`, min. Rp50.000 · stok 40), Kuas Hello Kitty (stok 20), Kuas Doraemon (stok 50)
   - **Hadiah Hiburan (100% Pasti Dapat Hadiah)**: Voucher 25% (`BIPY25`, min. Rp20.000 · stok 40), Sponge Mickey (stok 40), Animate Lip Serum (stok 24)
   - Total stok awal 294 unit + 22 pilihan gambar katalog Bpedia di Panel Petugas agar bisa tambah hadiah kapan saja.
3. **2 Cara Main + 3 Nyawa Pasti Dapat Hadiah**:
   - **Tap Otomatis (Gacha)**: Sekali tap, Bipy berlari dan menendang bola otomatis (arah & hasil ditentukan server).
   - **Manual**: Arahkan bola ke gawang, tahan untuk isi tenaga, lepas untuk menendang; incar zona petir **FLASH** (+2.000 poin, pasti gol!).
   - **3 nyawa = 3 tendangan**, 100% tanpa zonk, makin tinggi poin makin besar peluang **Hadiah Utama** (bawaan: Utama 3% → 35%, Spesial 18% → 42%).
4. **Stadion 3D Ala PES/FIFA + Fix Model 3D Bipy**:
   - Memperbaiki pewarnaan simpul duplikat `bipy.glb` (`Leg_1`, `Sleeve_1`, `RoundedBoot_1`, `Sole_1`) sehingga kedua kaki, lengan, sepatu, mata, dan pipi Bipy Penendang (Varsity Pink) & Bipy Kiper (BSI Electric Blue + sarung tangan neon lime) tampil sempurna.
   - Rangka atap baja stadion, 8 kerucut lampu sorot volumetrik, **Giant 3D Jumbotron** dinamis (tampil real-time saat gol/FLASH GOAL/penyelamatan/pemenang), lapangan futsal biru elektrik + tepi kayu parket + watermark `BPEDIA × BSI FLASH 2027`, ±720 penonton beranimasi + tongkat cahaya (glowstick) + 10 bendera + kilat kamera, jejak komet bola, slow-motion hit-stop pada FLASH GOAL, dan kamera siaran selebrasi.
5. **Visual AI, Video Pembuka & Suara Neural Non-Robot**:
   - Cover & backdrop stadion baru dihasilkan via AI Image Generation + dipadukan dengan maskot resmi Bipy Champion & logo Bpedia.
   - Video pembuka broadcast MP4 (`flash-goal-intro.mp4`, mendukung HTTP Range 206) dengan efek transisi Bpedia × BSI FLASH 2027.
   - **26 klip suara neural Indonesia asli** via Microsoft Edge-TTS (`id-ID-ArdiNeural` komentator bola stadion + `id-ID-GadisNeural` MC Bipy & seluruh 8 hadiah resmi Game 8), dinormalisasi & dikompres dengan `ffmpeg`, ditambah efek stadion Web Audio (gemuruh, trompet/airhorn, peluit FM, tendangan kulit bola, jingle Bpedia).
6. **Panel Petugas & Live Google Sheet Atasan**:
   - 5 tab lengkap: Ringkasan, Pengaturan, Hadiah & Stok (dengan Kode Voucher & Min. Belanja), Laporan + ekspor **Excel (.xlsx) 3-sheet** & **CSV**, dan Google Sheet dua arah.
   - Link Sheet default langsung tertaut ke `https://docs.google.com/spreadsheets/d/1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ/edit?usp=sharing` — mendukung **Apps Script Web App** maupun **Service Account API v4**.

## Bukti Validasi

- `npm test`: **97/97 lulus** (termasuk 8 suite baru `tests/flash-goal.test.cjs` mencakup katalog 8 hadiah Game 8, 3 nyawa pasti hadiah, scaling peluang, anti-cheat server, validasi non-COD, formula-injection CSV/XLSX, SSRF Google Sheet, dan integrasi Hub/album/XP).
- Paket Hostinger (`Gamysuf-Arcade-1.27.0-Hostinger.zip` & `Gamysuf-Arcade-1.27.0-Compact-Hostinger.zip`): **10/10 pemeriksaan smoke test terisolasi lulus**.
- QA Browser Playwright Chromium: verifikasi visual 11 tangkapan layar di desktop 1280×720, HP 390×844, mode Tap Otomatis, mode Manual, dan Panel Petugas (tersimpan di `C:\Users\Yusuf\coding\00 game\Bpedia-Flash-Goal-2.0\3-tangkapan-layar\`).
