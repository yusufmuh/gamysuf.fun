# Google Sheet Real-Time Sync (`Sheet1` Resmi & `Sheet2` Demo)

**Target Spreadsheet:** [Game BSI x Bpedia](https://docs.google.com/spreadsheets/d/1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ/edit?usp=sharing)  
**Spreadsheet ID:** `1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ`  
**Timezone / Locale:** `Asia/Jakarta` (`WIB`), `in_ID`

---

## 1. Exact Worksheet Schema

### `Sheet1` (`gid = 0`) — Game Resmi (Booth Inventory Tracking & Official Winners)
- **Row 1 (`A1:K1` Summary Banner, Frozen with Row 2):**
  `BIPY FLASH GOAL! 3.2 · SHEET 1: GAME RESMI` | `Update (WIB)` | `<updatedAt>` | `Main Resmi` | `<plays>` | `Hari Ini` | `<todayPlays>` | `Sisa Stok` | `<stock>` | `Keluar Resmi` | `<givenTotal>`
- **Row 2 (`A2:K2` Headers, Navy `#0A1440`, Pink `#E62B5E` on `K2`):**
  `ID Hadiah` | `Nama Hadiah` | `Kelas (Peluang)` | `Jenis` | `Kode Voucher` | `Min. Belanja` | `Sisa Stok` | `Sudah Keluar` | `Update Terakhir (WIB)` | `Aktif` | `Ubah Stok Ke`
- **Rows 3–10 (`A3:K10`):** 8 active prizes.
  - **Two-Way Stock Edit:** Supervisor/staff can type any non-negative integer in **`Sheet1!K3:K10`** (`Ubah Stok Ke`). Every `15 s` (`pullMs = 15000`) or when clicking **Ambil ubahan stok** in Admin, `sheet.cjs` reads column `K`, updates `engine.state.prizes`, stamps `updatedAt`, pushes refreshed `Sheet1`, and clears column `K`.
- **Row 12:** Section Banner `LOG PEMENANG GAME RESMI (BOOTH BPEDIA · MIN. BELANJA Rp50.000 NON-COD)`
- **Row 13 (`A13:K13`, sejak 3.3 tanpa data pesanan):**
  `Kode` | `Waktu Didapatkan (WIB)` | `Cara Main` | `Poin` | `Gol` | `FLASH GOAL` | `Hadiah Didapatkan` | `Kelas` | `Kode Voucher` | `Min. Belanja` | `Diserahkan`
- **Rows 14+:** Official booth play records (`FG-...`), newest first.

### `Sheet2` (`gid = 220987377`) — Mode Demo (Counts + Mandatory Timestamps)
- **Row 1 (`A1:G1` Summary Banner, Frozen with Row 2):**
  `BIPY FLASH GOAL! 3.2 · SHEET 2: MODE DEMO (BESERTA WAKTU DIDAPATKAN)` | `Update (WIB)` | `<updatedAt>` | `Total Demo` | `<demoPlays>` | `Catatan` | `Mode Demo tidak mengurangi stok booth resmi`
- **Row 2 (`A2:G2` Headers):**
  `ID Hadiah` | `Nama Hadiah` | `Kelas (Peluang)` | `Jenis` | `Kode Voucher` | `Jumlah Keluar Demo` | `Terakhir Didapatkan (WIB)`
- **Rows 3–10 (`A3:G10`):** Aggregated demo wins per prize and timestamp of most recent win.
- **Row 12:** Section Banner `RIWAYAT HADIAH MODE DEMO (TERCATAT OTOMATIS BESERTA WAKTU DIDAPATKAN)`
- **Row 13 (`A13:J13`):**
  `Kode Demo` | `Waktu Didapatkan (WIB)` | `Cara Main` | `Poin` | `Gol` | `FLASH GOAL` | `Hadiah Didapatkan` | `Kelas` | `Kode Voucher` | `Min. Belanja`
- **Rows 14+:** Individual demo plays (`DEMO-...`) newest first, always stamped with `Waktu Didapatkan (WIB)` in Column `B`.

---

## 2. How Real-Time Sync Connects to Live Production (`gamysuf.fun`)

Two zero-secret integration modes exist in `games/flash-goal/sheet.cjs`:

1. **Apps Script Web App (`/exec` — Fastest Setup):**
   - Open live `https://gamysuf.fun/g/flash-goal/admin.html#sheet` and log in with `ADMIN_PIN`.
   - Click **Salin kode** (`GET /api/admin/sheet/script`).
   - Open [Game BSI x Bpedia](https://docs.google.com/spreadsheets/d/1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ/edit?usp=sharing) -> **Ekstensi -> Apps Script** -> paste -> **Terapkan -> Deployment baru -> Aplikasi web -> Jalankan sebagai: Saya · Akses: Siapa saja**.
   - Paste the generated `https://script.google.com/macros/s/.../exec` URL back into `/admin.html#sheet` and click **Simpan dan tes**.
2. **Google Sheets v4 Service Account (Direct Server-to-Server API):**
   - Share `1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ` as **Editor** with your Service Account email.
   - Set environment variable `FLASH_GOAL_SHEETS_CREDENTIALS=/path/to/service-account.json` on Hostinger (`gamysuf.fun`), outside the git repo.
   - `SheetSync` auto-detects credentials on startup and skips Apps Script configuration.

---

## 3. Direct Inspection & Recovery via `gsheets` CLI (For Authorized AI Agents)

Note modern `gsheets` CLI uses `readonly` and `mutate` namespaces:

```powershell
# Inspect sheet tabs & data
gsheets readonly list-sheets 1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ --json
gsheets readonly read 1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ "Sheet1!A1:K16"
gsheets readonly read 1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ "Sheet2!A1:J16"

# Full atomic format + data sync from JSON BatchUpdateSpreadsheetRequest
gsheets mutate raw-batch 1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ -f sheet_init.json
```
