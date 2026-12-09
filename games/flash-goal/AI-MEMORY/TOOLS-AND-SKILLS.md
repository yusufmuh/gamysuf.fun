# Tools, Plugins, MCP Servers & Skills Applied (`v3.0` -> `v3.2`)

This file documents the engineering stack, external tools, and skills used to design, build, test, and operate **BIPY FLASH GOAL!** cleanly.

## 1. Core Tools & Skills Applied in Production

| Tool / Skill / Repo | Source / Capability | Concrete Role in `games/flash-goal/` |
|---|---|---|
| **Three.js Skills** (`r180`) | `CloudAI-X/threejs-skills` | `InstancedMesh` stadium crowd (~720 fans), zero-GC animation loop vector/quaternion reuse, procedural LED perimeter & Jumbotron canvas textures, volumetric spot lights, deformed goal net, comet-trail VFX, `prefers-reduced-motion` compliance. |
| **Blender + `blender-mcp`** | `ahujasid/mcp-for-blender` | Authored rigged 3D GLB actors (`bipy-striker.glb`, `bipy-keeper.glb`) with embedded `Idle`, `Run`, `Kick`, `Celebrate`, `Sad`, `DiveLeft`, `DiveRight`, `Catch` clips + articulated `crowd-fans.glb` variants. |
| **Claude Code Game Studios & Awesome GameDev** | `Donchitos/claude-code-game-studios` | Shot/keeper Finite State Machine (FSM), broadcast camera transitions, slow-mo hit-stop on `FLASH GOAL!`, confetti/firework celebration timing. |
| **Hallmark + Taste Design + Astryx** | `Nutlope/hallmark` | High-contrast varsity sport UI (BSI Navy `#0A1440`, Bpedia Pink `#EA2E61`, Gold `#FFD166`), `Anton + Poppins` typography, non-cluttered 3D viewport, separated Staff PIN vs Google Sheet pills vs customer order form. |
| **Cloudflare Security Audit** | `cloudflare/security-audit-skill` | Strict `script-src 'self'` CSP, `scrypt` + `timingSafeEqual` + 60s auth lock, server-authoritative draws, SSRF regex whitelist on Apps Script `/exec`, CSV/XLSX formula-injection escaping (`^[=+\-@]`). |
| **Microsoft Edge-TTS + FFmpeg** | `rany2/edge-tts` + `ffmpeg` | Natural Indonesian neural audio without robotic `speechSynthesis`: commentator (`id-ID-ArdiNeural`) + Bipy MC (`id-ID-GadisNeural`) + all booth product/voucher announcements normalized to MP3 + streaming MP4 intro (`HTTP 206`). |
| **Image Generation + Pillow (`PIL`)** | Studio product renders & voucher cards | Custom studio product cards (`cermin-lipat-3d.webp`, `sisir.webp`, `salsa-vinylash.webp`, `salsa-eyebrow-ash.webp`) + pixel-matched `BPFOLKA*` overlays preserving ornate gold borders. |
| **Google Sheets Plugin (`gsheets`)** | `antigravity-plugins-official/plugin/gsheets` | Direct `raw-batch` & `readonly` CLI synchronization and formatting on `Game BSI x Bpedia` (`Sheet1` Oficial + `Sheet2` Demo). |
| **Playwright (`chromium`) & Node Test Runner** | `playwright` + `node --test` | Automated visual QA screenshots across viewport sizes (`0` console/page errors) + 97-test regression suite + isolated Hostinger ZIP extraction smoke test. |

## 2. Recommended Next Tools for Future Expansion

- **Promo Video / Reels Pipeline:** `HyperFrames` (`heygen-com/hyperframes`), `Remotion Skills`, `Motion Skills`, `Whisper` for automated 9:16 TikTok/Instagram event recaps from booth winners.
- **Growth & SEO / Market Intel:** `Claude SEO`, `OpenSEO`, `last30days`, `Firecrawl` for auditing landing pages & regional event trends.
- **Persistent AI Cross-Tool Continuity:** Local Bpedia mirror stays synced in `C:\Users\Yusuf\coding\00 game\Bpedia-Flash-Goal-2.0` and `_Knowledge Base/06-AI-Handoff/`.
