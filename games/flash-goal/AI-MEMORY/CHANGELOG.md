# Release Changelog — BIPY FLASH GOAL!

## `v3.5.0` (Gamysuf Arcade `1.32.0`) — 2026-12-10 (Claude)
- **Keputusan pemilik: Game Resmi tanpa PIN untuk semua pemain.** Blok "Game Resmi · Booth Bpedia" (catatan pengunjung, kotak PIN petugas, Aktifkan Booth, bar Booth aktif, link Sheet) dihapus dari halaman game. Semua perangkat mulai di tab Game Resmi; tombol MAIN SEKARANG langsung main.
- `/api/start` resmi tidak lagi meminta login; `/api/play` memakai mesin asli bila sesi ada di mesin asli. `/api/state` memakai tampilan mesin asli (stok asli). Demo tetap mesin pribadi dan tercatat ke Sheet2.
- PIN hanya untuk `admin.html` (hadiah, stok, peluang, Google Sheet).
- Risiko yang diterima pemilik: siapa pun yang membuka link dari mana saja bisa memakai stok resmi.

## Hub `1.31.1` — 2026-12-10 (Claude)
- `ADMIN_PIN` hub boleh 4–12 digit (dulu 6–12), atas permintaan pemilik. Tes `tests/hub.test.cjs` ditambah.

## `v3.4.0` (Gamysuf Arcade `1.31.0`) — 2026-12-10 (Claude)
- **Pemain tidak pernah melihat kotak PIN.** Tombol utama selalu `MAIN SEKARANG`. Perangkat yang belum diaktifkan petugas main Demo; kotak PIN dilipat di "Khusus petugas: aktifkan laptop booth" dan hanya terbuka sendiri di laptop booth yang sesinya habis (12 jam).
- **Musik resmi Bpedia:** BGM diganti ke `assets/audio/bpedia-main-bgm.mp3` (master pemilik "3 menit", SHA-256 `473c767a…642e`, sama dengan Heart Parade). Volume 0,42 (duck 0,13). Musik menyala di sentuhan/klik/tombol pertama di layar pembuka, bukan baru saat tombol main. `bpedia-festival-bgm.mp3` tidak dipakai lagi.
- **Model Bipy:** `tuckHood()` di `arena.js` merapatkan kelopak kerudung tulip (kelopak samping tidak lagi seperti tanduk). Saat menunggu tap, Bipy penendang menoleh 3/4 ke pemain (wajah terlihat), lalu berbalik 0,2 detik ke bola.
- **Sheet:** tarik "Ubah Stok Ke" tiap 15 detik (dulu 30). Tes baru `tests/flash-goal-apps-script.test.cjs` menjalankan kode Apps Script asli di tiruan SpreadsheetApp: Sheet1 stok + log + waktu, Sheet2 demo + waktu, ubah stok dari Sheet masuk ke game, kolom K dikosongkan.
- `migrateState` mempertahankan stok untuk state `3.2.x`–`3.4.x`.

## `v3.3.1` (Gamysuf Arcade `1.30.0`) — 2026-12-10 (Claude)
- **Unggah foto asli hadiah dari panel admin** (tab Hadiah & stok → "Unggah foto asli"). Browser memperkecil foto ke WebP ≤ 900 px; server hanya menerima PNG/JPG/WebP asli (dicek dari byte awal), maks. 1,2 MB, khusus petugas. File disimpan di folder data (`gamysuf-data/games/flash-goal/uploads/`, aman dari deploy) dan disajikan di `/assets/uploads/<id>-<acak>.webp`.
- Memori digabung: `AI-MEMORY/CORRECTIONS.md` (koreksi + status), toolset Claude di `TOOLS-AND-SKILLS.md`, template WhatsApp format pemilik.

## `v3.3.0` (Gamysuf Arcade `1.30.0`) — 2026-12-10 (Claude)
- **Main resmi langsung main:** kolom No. pesanan, Total belanja dan centang non-COD dihapus dari game dan dari `engine.start()`. Perangkat booth cukup dibuka sekali dengan PIN petugas (cookie 12 jam); syarat belanja min. Rp50.000 non-COD dicek petugas di aplikasi Bpedia.
- **Sheet1 log resmi 11 kolom:** `Kode · Waktu Didapatkan (WIB) · Cara Main · Poin · Gol · FLASH GOAL · Hadiah Didapatkan · Kelas · Kode Voucher · Min. Belanja · Diserahkan` (sama di CSV, XLSX, Apps Script, Service Account). Sheet2 tetap.
- **Pengunjung online mulai di tab Demo;** perangkat yang pernah dibuka PIN (localStorage `fg-booth-device`) mulai di Game Resmi. Link Sheet hanya tampil untuk petugas.
- **Migrasi aman:** `migrateState` mempertahankan hadiah, stok dan peluang untuk state `3.2.x` dan `3.3.x`.
- `hostinger-package-smoke.cjs` kini jalan di Linux/macOS juga (sebelumnya hanya `cmd.exe`).

## `v3.2.0` (Gamysuf Arcade `1.29.0`) — 2026-12-10
- **Prize Catalog & Odds Overhaul (`10% / 40% / 50%`):**
  - Updated `defaultPrizes()` to exact 8 prizes (`357` total stock): `BPFOLKA500` (4, Utama `10%`), `BPFOLKA100` (17, Spesial `40%`), `Cermin Lipat 3D Kecil` (48, Spesial `40%`), `Sisir` (52, Spesial `40%`), `Salsa Vinilash` (100, Biasa `50%`), `Salsa Eyebrows Ash Brown` (100, Biasa `50%`), `BPFOLKA25` (17, min Rp25.000, Biasa `50%`), `BPFOLKA50` (19, min Rp50.000, Biasa `50%`).
  - Added 4 studio WebP product assets, re-rendered 4 `BPFOLKA*` voucher cards, synthesized 4 new neural MP3 announcements, and mapped all IDs in `audio.js`.
  - Configured `migrateState` so `< 3.2` saved production states automatically adopt the new prize list and `10/40/50` odds while preserving history/audit logs.
- **UI & UX Fixes (`#officialForm` & Admin `#sheet`):**
  - Added clickable `Buka Sheet ↗` and `Atur Sheet di Admin ↗` pills on `#officialForm`, clearly labeled `PIN Petugas Booth (Khusus Staff)` separately from customer order fields, and added hash/query deep-linking (`/admin.html#sheet`).
- **Two-Sheet Real-Time Sync (`Sheet1` Official & `Sheet2` Demo):**
  - `Sheet1` tracks inventory (`Sisa Stok`, `Sudah Keluar`, `Update Terakhir (WIB)`, editable `Ubah Stok Ke` col `K`) and official non-COD winner logs.
  - `Sheet2` tracks Mode Demo counts and mandatory `Waktu Didapatkan (WIB)` via `engine.recordDemo()` without decrementing official booth stock.
  - Accelerated sync debounce (`800 ms`) and pull cycle (`30 s`), updated `.xlsx` tabs (`Ringkasan`, `Sheet1 Game Resmi`, `Sheet2 Mode Demo`), and populated live Google Spreadsheet `1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ`.

## `v3.1.0` (Gamysuf Arcade `1.28.1`) — 2026-12-09
- Replaced primitive Bipy meshes with Blender-rigged skeletal `.glb` actors (`bipy-striker.glb`, `bipy-keeper.glb`) and articulated stadium crowd (`crowd-fans.glb`).
- Fixed symmetric node coloring for Blender duplicate indices (`Leg_1`, `Sleeve_1`, `RoundedBoot_1`, `Sole_1`) and normalized cache-busting query strings (`?v=3.1.1`) across modules/models.
- Enabled live booth mode as default with quick PIN unlock on the intro screen.

## `v3.0.0` (Gamysuf Arcade `1.27.0`) — 2026-12-08
- Initial launch of **BIPY FLASH GOAL!** mounted under Gamysuf Hub (`/g/flash-goal/`) + `/events/bsi-flash-2027` + 26 neural Indonesian MP3 clips + MP4 broadcast intro + 5-tab Admin panel.
