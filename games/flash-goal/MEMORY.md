# AI Memory Hub · BIPY FLASH GOAL! 3.3 (`Gamysuf Arcade 1.30.0`)

> **Baca juga [`AI-MEMORY/CORRECTIONS.md`](./AI-MEMORY/CORRECTIONS.md)** — koreksi dari Claude (10 Des 2026) yang berlaku di atas catatan 3.2 di bawah: main resmi tanpa input pesanan, log Sheet1 11 kolom, `ADMIN_PIN` wajib 6–12 digit, foto produk masih render AI.

**Last Synced:** 2026-12-10 (`Asia/Jakarta`, WIB)  
**Production Repo:** `yusufmuh/gamysuf.fun` (`main` & `codex/bipy-grand-line`)  
**Engine Version:** `3.3.0` · **Hub Package Version:** `1.30.0`  
**Live URL:** `https://gamysuf.fun/g/flash-goal/` · **Admin Sheet Tab:** `https://gamysuf.fun/g/flash-goal/admin.html#sheet`  
**Live Spreadsheet:** `https://docs.google.com/spreadsheets/d/1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ/edit?usp=sharing`

---

## 1. Executive Context (So No Future AI Starts From Scratch)

1. **Why this game exists:**
   - Built for the **Bpedia × BSI FLASH 2027** booth (BSD Opening `10 Des 2026` & Closing `16 Des 2026`, `3×3m` tent, max `800W`).
   - Completely distinct from the older slingshot/card/drop games (`01`–`08`): a **3D PES/FIFA-inspired penalty shootout** featuring custom Blender-rigged **Bipy Striker**, **Bipy Keeper**, animated `InstancedMesh` stadium crowd (`~720` fans + glowsticks + team flags), LED perimeter boards, dynamic Jumbotron, comet-trail shots, slow-mo hit-stop, and Indonesian neural broadcast commentary.
   - **Booth Funnel Rule:** Customer downloads/registers Bpedia app via QR (`Salsa` / mirror / eyebrow freebie) -> shops min. **Rp50.000** **non-COD ONLY** (checked by staff in the app, not typed into the game since 3.3) -> plays directly on the staff-unlocked booth device (**3 lives = 3 kicks**, **100% guaranteed prize / 0% zonk**, **zero fanservice prizes**).

2. **Two Play Mechanics:**
   - **Tap Otomatis (Gacha):** Single tap triggers run-up + server-determined kick into the goal (`x`, `y`, `power`, `outcome`).
   - **Manual (Arahkan):** Player aims anywhere on the 6-zone goal, holds to charge kick power, and releases. Hitting the lit lightning **FLASH** zone guarantees a **`FLASH GOAL!` (+2.000 pts)** that bypasses the keeper; normal goal = `+1.000`, post = `+200`, save = `+100`, miss = `0`.

3. **Current Official Prize Catalog & Tier Odds (`v3.2.0`):**
   - **Default Tier Distribution (`10% / 40% / 50%`):** `DEFAULT_ODDS = {utamaMin: 10, utamaMax: 10, spesialMin: 40, spesialMax: 40}` (`Hiburan/Biasa` = remainder `50%`). Admin can optionally adjust min/max score scaling in `/admin.html`.
   - **8 Active Prizes (Total Default Stock: `357`):**
     - **Utama (`10%`)**: `bpfolka-500k` (`BPFOLKA500`, Rp500.000 off min. Rp750.000, Qty **`4`**)
     - **Spesial (`40%`)**: `bpfolka-100k` (`BPFOLKA100`, Rp100.000 off min. Rp150.000, Qty **`17`**), `cermin-lipat-3d` (`Cermin Lipat 3D Kecil`, Qty **`48`**), `sisir` (`Sisir`, Qty **`52`**)
     - **Biasa (`50%`)**: `salsa-vinylash` (`Salsa Vinilash`, Qty **`100`**), `salsa-eyebrow-ash` (`Salsa Eyebrows Ash Brown`, Qty **`100`**), `bpfolka-25` (`BPFOLKA25`, 25% off min. Rp25.000, Qty **`17`**), `bpfolka-50` (`BPFOLKA50`, 50% off min. Rp50.000, Qty **`19`**)

4. **Two-Sheet Real-Time Architecture (`Sheet1` vs `Sheet2`):**
   - **`Sheet1` (`gid=0`, Game Resmi):** Tracks booth inventory updates (`Sisa Stok`, `Sudah Keluar`, `Update Terakhir (WIB)`, editable pink column `K` **`Ubah Stok Ke`**) + `LOG PEMENANG GAME RESMI` (11 columns since 3.3, no order data).
   - **`Sheet2` (`gid=220987377`, Mode Demo):** Tracks Demo play counts (`demoGiven`) and exact **`Waktu Didapatkan (WIB)`** per demo win (`state.demoHistory`), strictly isolated from `state.history` and NEVER deducting official booth stock.
   - Both **Game Resmi** and **Mode Demo** trigger `sheet.schedule()` (`debounceMs = 800 ms`, `pullMs = 30000 ms`).

---

## 2. Hard Invariants & Security Rules (DO NOT BREAK)

- **Zero Secrets in Repo/Docs:** NEVER commit `ADMIN_PIN`, Google account passwords, Hostinger credentials, OAuth tokens, service-account JSONs, or Apps Script `RAHASIA` secret values. Authentication uses `ADMIN_PIN` env var (`scrypt` + `timingSafeEqual` + 5-attempt 60s lockout) with `HttpOnly; SameSite=Strict; Secure` session cookies.
- **Strict CSP (`script-src 'self'`):** Hub injects CSP meta tags. Zero inline `<script>` or `on*=` attributes in HTML. Keep cache-bust query strings (`?v=3.2.0`) aligned when changing CSS/JS/GLB/Hub covers (`hub/registry.cjs` cover `?v=` MUST match `package.json` `version` or `tests/hub.test.cjs` will fail!).
- **Formula Injection Neutralization:** Keep `sheetText()` (`^[=+\-@]` -> prefix `'`) across CSV, `.xlsx` (`sheet2.xml` & `sheet3.xml`), and Google Sheets payloads.
- **SSRF Guard:** `SheetSync.configure()` restricts Apps Script URLs strictly to `https://script.google.com/macros/s/<id>/exec` (`URL_PATTERN`).
- **Demo Isolation:** Visitor requests use `engineFor(req)` (isolated per-visitor `MemoryStore`), while completed demo results are forwarded explicitly via `engine.recordDemo(reply.result)` in `server.cjs` so only `state.demoHistory` -> `Sheet2` updates without touching `state.history` or `prizes.stock`.
- **Upgrading Persisted Production State (`migrateState`):** `engine.cjs` upgrades `< 3.2` saved JSON states to the new `3.2.0` BPFOLKA catalog and `10/40/50` odds while preserving existing `history`, `demoHistory`, and `audit`. Since 3.3, `sameSeries = /^3\.[23]\./` preserves staff edits for `3.2.*` and `3.3.*` states; extend the regex when bumping to 3.4.
- **Bipy Asset Rules:** Do NOT revert `bipy-striker.glb` / `bipy-keeper.glb` to primitive capsules or old 2D Bipy images (`cha1 1.png`, `maskot pose hai.png`). Always use the Blender-rigged GLBs and keep legacy `.webp`/`.mp3` files intact in `public/assets/` so older album cards/smoke checks keep passing.

---

## 3. Verified Deployment & Operational Status

- **Code & Tests:** `npm test` (`97/97` pass) and `node scripts/hostinger-package-smoke.cjs` (`10/10` pass for `Gamysuf-Arcade-1.29.0-Hostinger.zip`, 1,101 files).
- **Live Site (`https://gamysuf.fun/g/flash-goal/`):** Deployed via Hostinger GitHub integration (`main` branch). Live `/g/flash-goal/api/state` returns `version: "3.2.0"`, 8 BPFOLKA/BSI prizes, `odds: {utamaMin: 10, utamaMax: 10, spesialMin: 40, spesialMax: 40}`.
- **Live Google Sheet (`1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ`):** `Sheet1` and `Sheet2` headers, initial 357-unit table, and pink `Ubah Stok Ke` column are populated and formatted live.
- **Pending One-Time Server Hookup on Hostinger:** `/g/flash-goal/api/state` shows `sheet.connected: false` (`unconfigured`) because live Hostinger needs either:
  1. Deploying Apps Script from `Game BSI x Bpedia` -> `Ekstensi -> Apps Script` (script available in `/g/flash-goal/admin.html#sheet`) and pasting the `/exec` URL there, **OR**
  2. Setting `FLASH_GOAL_SHEETS_CREDENTIALS` env var pointing to a Google Service Account JSON shared as Editor on `1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ`.

---

## 4. Deep-Dive Reference Files

- [`AI-MEMORY/ARCHITECTURE.md`](./AI-MEMORY/ARCHITECTURE.md) — File-by-file module breakdown, 3D scene graph, Blender GLB node naming, API endpoints.
- [`AI-MEMORY/GOOGLE-SHEET-SYNC.md`](./AI-MEMORY/GOOGLE-SHEET-SYNC.md) — Exact `Sheet1`/`Sheet2` cell layout, Apps Script contract, direct API v4 & `gsheets` CLI workflows.
- [`AI-MEMORY/BOOTH-OPERATIONS-AND-PRIZES.md`](./AI-MEMORY/BOOTH-OPERATIONS-AND-PRIZES.md) — Booth event funnel, asset mapping (`products/*.webp` + `voice/*.mp3`), and WhatsApp template.
- [`AI-MEMORY/TOOLS-AND-SKILLS.md`](./AI-MEMORY/TOOLS-AND-SKILLS.md) — External skills, MCPs, generators, and tooling pipeline used & recommended.
- [`AI-MEMORY/CHANGELOG.md`](./AI-MEMORY/CHANGELOG.md) — Chronological release log (`v3.0.0` -> `v3.3.0`).
- [`AI-MEMORY/CORRECTIONS.md`](./AI-MEMORY/CORRECTIONS.md) — Koreksi memori, status terbuka, dan riwayat sesi Claude.
