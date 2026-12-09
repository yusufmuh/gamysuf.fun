# BIPY FLASH GOAL! 3.3 — Bpedia × BSI FLASH 2027

> **AI Agents — Read First:** Start with [`MEMORY.md`](./MEMORY.md), then inspect [`AI-MEMORY/ARCHITECTURE.md`](./AI-MEMORY/ARCHITECTURE.md), [`AI-MEMORY/GOOGLE-SHEET-SYNC.md`](./AI-MEMORY/GOOGLE-SHEET-SYNC.md), [`AI-MEMORY/BOOTH-OPERATIONS-AND-PRIZES.md`](./AI-MEMORY/BOOTH-OPERATIONS-AND-PRIZES.md), [`AI-MEMORY/TOOLS-AND-SKILLS.md`](./AI-MEMORY/TOOLS-AND-SKILLS.md), and [`AI-MEMORY/CHANGELOG.md`](./AI-MEMORY/CHANGELOG.md), and **[`AI-MEMORY/CORRECTIONS.md`](./AI-MEMORY/CORRECTIONS.md)** (wins over older notes).

**BIPY FLASH GOAL!** is a 3D futsal penalty shootout booth activation game built in Three.js + Blender GLBs on top of **Gamysuf Arcade** (`hub/server.cjs`) for **Bpedia (PT Whiteopen Teknologi) × BSI FLASH 2027** (`https://gamysuf.fun/g/flash-goal/`).

## Quick Links

- **Live Game:** https://gamysuf.fun/g/flash-goal/
- **Staff Admin & Google Sheet Panel:** https://gamysuf.fun/g/flash-goal/admin.html#sheet
- **Event Hub Page:** https://gamysuf.fun/events/bsi-flash-2027
- **Target Google Spreadsheet (`Game BSI x Bpedia`):** https://docs.google.com/spreadsheets/d/1n58ZWzUSLd-dvONGHAFO_P8ycQYPgwPD0WM15_cWLGQ/edit?usp=sharing
- **GitHub Repository (`main`):** https://github.com/yusufmuh/gamysuf.fun/tree/main/games/flash-goal

## Folder Structure (`games/flash-goal/`)

- `MEMORY.md` — Current project memory, verified live status, invariants, and continuation guide for AI agents.
- `AI-MEMORY/` — Deep technical architecture, two-way `Sheet1` (Official) / `Sheet2` (Demo) sync spec, prize table, research stack, and changelog.
- `SOURCE.txt` — Provenance for Three.js r180, Blender models, fonts, neural voices, and visual assets.
- `core/engine.cjs` — Server-authoritative game engine (`VERSION = '3.2.0'`), prize gacha odds (`10% / 40% / 50%`), XLSX 3-sheet & CSV export, state migration.
- `sheet.cjs` — Real-time Google Sheets two-way sync (`800 ms` debounce push, `15 s` pull sejak 3.4) via Apps Script Web App (`/exec`) or Service Account v4.
- `server.cjs` — `node:http` router (tanpa Express), PIN auth (`scrypt` + lockout), Range 206 video streaming, official vs isolated visitor demo engine routing.
- `public/` — Client 3D Three.js stadium (`arena.js`), rigged Blender actors (`assets/models/*.glb`), neural Indonesian audio (`assets/voice/*.mp3`), UI (`index.html`, `admin.html`, `js/main.js`, `js/admin.js`, `js/audio.js`).

## Local Verification Commands (from repo root `00 gamysuf-arcade`)

```powershell
npm test                                    # Runs 97 unit & integration tests (incl. tests/flash-goal.test.cjs)
npm run package:hostinger                   # Builds release/Gamysuf-Arcade-<ver>-Hostinger.zip
node scripts/hostinger-package-smoke.cjs    # Verifies isolated ZIP extract + all 8 mounted games (10 checks)
```
