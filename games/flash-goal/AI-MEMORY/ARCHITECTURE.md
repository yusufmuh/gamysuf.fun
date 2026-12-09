# Architecture & Code Map (`games/flash-goal/`)

## 1. Runtime Topology (Standalone vs Mounted under Gamysuf Hub)

- **Production Mount:** `hub/server.cjs` mounts `games/flash-goal/server.cjs` at `/g/flash-goal/` and registers metadata in `hub/registry.cjs`.
- **Version Coupling (`tests/hub.test.cjs`):** `hub.test.cjs` enforces that Market-In (`gacha`, `heart`) `cover` `?v=` strings in `hub/registry.cjs` match `package.json` `version`. Whenever bumping `package.json` version (currently `1.29.0`), update `?v=<version>` in `hub/registry.cjs` and `scripts/hostinger-package-smoke.cjs` together.

---

## 2. Backend Modules

### `games/flash-goal/core/engine.cjs` (`VERSION = '3.2.0'`)
- Pure deterministic game & inventory state machine with dependency-injected `rng`, `now`, and persistent store (`MemoryStore` in tests, JSON file store in `server.cjs`).
- **Settings:** `{ mode: 'live' | 'demo', shots: 3 | 5, keeper: 'mudah' | 'sedang' | 'sulit', minSpend: 50000, odds: { utamaMin: 10, utamaMax: 10, spesialMin: 40, spesialMax: 40 } }`.
- **Validation (`start`):**
  - If `official === true`: requires `settings.mode === 'live'`, `order.number.length >= 3` (unique case-insensitive across active sessions and `history`), `order.amount >= minSpend`, `order.nonCod === true`, and at least 1 active prize with `stock > 0`.
  - If `official === false`: demo session; no order required.
- **Shot Resolution (`shoot`):**
  - `auto === true`: server picks zone (`0..5`), `(x, y)`, `power >= 0.58`, and timing, ignoring client coords.
  - `auto === false`: accepts clamped `(x, y, power, flashMs)` validated against elapsed server time `elapsed + 800ms` so clients cannot forge historical lightning frames.
  - Points: `FLASH GOAL` (`zone === lit` inside goal) = `+2.000`, `goal` = `+1.000`, `post` = `+200`, `save` = `+100`, `miss` = `0`.
- **Prize Resolution (`pickPrize` & `finish`):**
  - Uses `chances(points, total)` linear interpolation from `Min` at `0` pts to `Max` at `maxPoints`.
  - Fallback tier chain if a tier runs out of active stock: e.g. `utama -> ['utama', 'spesial', 'hiburan']`. Weighted by remaining `stock` in official mode, equal weight (`1`) in demo mode.
  - **Official (`finish`):** decrements `prize.stock`, stamps `prize.updatedAt`, prepends to `state.history` (max `5000`).
  - **Demo (`finish` + `recordDemo`):** calls `recordDemo(result)` which prepends `{ id: 'DEMO-...', at, auto, points, goals, flashGoals, total, prize }` to `state.demoHistory` (max `1500`) without decrementing official stock or writing to `state.history`.
- **Exports & Snapshots:**
  - `historyCsv()`: UTF-8 BOM CSV with formula neutralization.
  - `historyXlsx()`: pure Node `fflate` ZIP builder producing 3 worksheets: `Ringkasan`, `Sheet1 Game Resmi`, and `Sheet2 Mode Demo`.
  - `sheetSnapshot()`: returns `{ updatedAt, stock, report, demoReport, summary }`.

### `games/flash-goal/sheet.cjs`
- Two-way sync engine (`debounceMs = 800`, `pullMs = 30000`):
  1. **Direct Google Sheets API v4 (Service Account JWT RS256):** active when `FLASH_GOAL_SHEETS_CREDENTIALS` / `BIPY_SHEETS_CREDENTIALS` / `GOOGLE_APPLICATION_CREDENTIALS` or sibling `../sling/sheets-service-account.json` exists.
  2. **Google Apps Script Web App (`/exec`):** active when admin configures a valid URL matching `^https://script\.google\.com/macros/s/[A-Za-z0-9_-]{20,200}/exec$`.
- Reads editable Column `K` (`Ubah Stok Ke`, index `10`) from `Sheet1!A3:K60`, applies changes via `engine.applyStock()`, then clears those cells so changes apply once.

### `games/flash-goal/server.cjs`
- **Public APIs:** `GET /api/state` (exposes `prizes`, `settings`, `sheet.connected`, `sheet.link`), `POST /api/start`, `POST /api/play`, `POST /api/login`, `POST /api/logout`.
- **Visitor Isolation:** Public visitors receive a per-IP `engineFor(req)` copy for Demo so they never race or lock booth sessions. When a Demo game finishes on `engineFor(req)` (`reply.done && reply.result?.demo`), `server.cjs` mirrors the record to persistent `engine.recordDemo(reply.result)` and triggers `sheet.schedule()`.
- **Admin APIs (`requireStaff`):** `GET /api/admin/state`, `GET /api/admin/sheet/script`, `GET /api/admin/export.csv`, `GET /api/admin/export.xlsx`, `POST /api/admin/settings`, `POST /api/admin/prizes`, `POST /api/admin/handed`, `POST /api/admin/sheet`, `POST /api/admin/sheet/test`, `POST /api/admin/sheet/push`, `POST /api/admin/sheet/pull`.
- **Media Streaming:** Supports HTTP `Range` (`206 Partial Content`) on `.mp4` intro video and audio files.

---

## 3. Frontend Architecture (`games/flash-goal/public/`)

- **`index.html` + `css/game.css` + `js/main.js`:**
  - `#cinema`: 4s skippable broadcast opener (`flash-goal-intro.mp4` + Bpedia × BSI lockup).
  - `#intro`: mode switcher (`Game Resmi` Sheet 1 vs `Demo` Sheet 2), `Tap otomatis` vs `Manual` selector, `#officialForm` with clickable `Buka Sheet ↗` + `Atur Sheet di Admin ↗` (`/admin.html#sheet`), labeled staff PIN unlock (`#quickPin`), customer order inputs, expandable `#prizeBox` gallery, and QR download card.
  - `#hud`, `#aimbar`, `#tapbar`, `#result`: Live HUD scoreboard, power charge bar, animated result reel + prize card with voucher pill.
- **`js/arena.js` (Three.js r180 + Blender GLB):**
  - Renders indoor futsal arena, perimeter LED scroller, Jumbotron texture canvas, steel roof trusses, 8 volumetric spot cones, `InstancedMesh` ~720 spectators with wave & glowsticks (`crowd-fans.glb`), team flags, deformed net vertices, comet-trail ball, confetti/fireworks.
  - Bipy Striker (`bipy-striker.glb`) & Bipy Keeper (`bipy-keeper.glb`) load skeletal rigs + keyframe actions (`Idle`, `Run`, `Kick`, `Celebrate`, `Sad`, `DiveLeft`, `DiveRight`, `Catch`) with `SkeletonUtils.clone` and symmetric per-node coloring (handling Blender `.001` / `_1` mesh naming).
- **`js/audio.js`:**
  - Plays neural MP3 commentary (`id-ID-ArdiNeural`) + Bipy MC (`id-ID-GadisNeural`) + exact prize announcements (`PRIZE_VOICE` map), mixed with crowd stadium pink-noise beds, referee whistle, ball kick thud, Bpedia festival BGM with auto-ducking, and sonic outro jingle.
- **`admin.html` + `js/admin.js`:**
  - 5 tabs: `Ringkasan`, `Pengaturan`, `Hadiah & stok`, `Laporan`, `Google Sheet`.
  - Hash/query deep-linking: `/admin.html#sheet` or `?tab=sheet` automatically activates `#tab-sheet` and fetches the Apps Script template immediately after staff login.
