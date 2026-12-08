# Gamysuf Arcade 1.16.0 · Bipy Grand Line 7.0.0 r2

**Status 2 November 2026, 11.55 WIB:** paket final terverifikasi; **belum diunggah ke produksi**. Domain utama masih portal 1.15.0 / Game 8 6.0.0. Laptop booth sudah menjalankan Game 8 7.0.0 dan Google Sheets siap.

## Paket yang dipakai

- `release/Gamysuf-Arcade-1.16.0-r2-Hostinger.zip` (identik dengan nama kanonis `Gamysuf-Arcade-1.16.0-Hostinger.zip`).
- **270.221.738 byte**, 928 berkas.
- SHA-256: `E7DC3A9A0DD042D9B27BD47B6272F72100FB1A6DA6046FCAF895660B15BFC990`.
- Komit runtime `7ec082eb902e661d5a13a7a939d754f725ddb556`; verifier diperbaiki pada HEAD `a4c5011`. Tidak ada push ke GitHub. Main GitHub lama bukan sumber rilis ini.
- Paket awal sebelum audit disimpan sebagai `Gamysuf-Arcade-1.16.0-r1-original-Hostinger.zip` dengan hash FF7D54D444EE14A26B255C10E200CA8FE64BB08D03F5FC7FB3DE9CD77A6E5C4D. Gunakan r2.

## Perubahan final

V7 memperbaiki scrollbar dialog ponsel serta memoles cahaya, atmosfer, kamera, partikel, hasil dan kartu. Audit r2 menambahkan kepatuhan jeda operator, speed nol dan Latar bergerak, serta pelepasan tekstur background dan sun Sprite. Versi cache pada registry/HTML portal diselaraskan dengan package 1.16.0; satu tes portal yang sebelumnya gagal kini lulus. Verifier membedakan cache `7.0.0-r2` dari versi health `7.0.0`.

Pembelian, bobot 127, PIN Game 8, stok 294, pemisahan ledger privat dan pemeriksaan Sheets tetap mengikuti V6.

## Bukti

- 27/27 tes sumber; 88/88 tes portal sebelum penambahan satu regresi verifier; 7/7 tes verifier terkait termasuk kasus baru.
- QA motion r2, player dan dock portal lulus pada 390×900, 390×667 serta 900×390. Performa 72,5–144,9 fps merupakan hasil Chrome headless di komputer pengujian, bukan jaminan HP fisik.
- `artifacts/package/smoke-1.16.0.json`: delapan kelompok pemeriksaan boot dan ketujuh game setelah ekstraksi bersih + instalasi dependensi produksi.
- `artifacts/package/archive-proof-1.16.0-r2.json`: **349/349** pemeriksaan rute/hash/aset pada paket yang diekstrak dengan Host dan HTTPS proxy. Membandingkan 925 berkas sumber ke HEAD; 80 perbedaan hanya LF/CRLF; biner persis. **productionVerified:false**.
- `../08 bipy-angrybird/artifacts/qa-v7/release-r2/environment-checkpoint.json`: versi aktual laptop dan domain, sinkronisasi Google, stok dan proteksi admin.

## Lanjutkan deployment

Izin rilis ke **gamysuf.fun/g/sling/** sudah diberikan. Pada sesi 2 November, konektor hosting tidak tersedia. Akses browser ditolak sebagai *Local browser use is disabled in Work settings*, termasuk setelah pemilik mengaktifkan kembali, membuka ulang aplikasi, dan sesi otomasi direset. Jangan mengganti domain ke situs standalone yang kebetulan terbuka.

Setelah browser/konektor pulih: buka **website gamysuf.fun**, unggah ZIP r2 melalui alur Node.js **Other**, Node **22**, entry **hub/server.cjs**, tanpa build command atau output directory. Pertahankan environment dan `~/gamysuf-data`. Tunggu **Selesai**, lalu jalankan:

```powershell
node scripts/verify-deployment.cjs https://gamysuf.fun --archive release/Gamysuf-Arcade-1.16.0-r2-Hostinger.zip --sha256 E7DC3A9A0DD042D9B27BD47B6272F72100FB1A6DA6046FCAF895660B15BFC990
```

Periksa health Game 8 **7.0.0**, portal **1.16.0**, login admin, unduhan Excel dan demo browser. Status Google hosting masih false pada checkpoint; pemilik memilih memasang sendiri kunci ke folder privat sebagaimana STATUS-V6. Kunci tidak berada dalam ZIP. Penggantian password akun dilakukan langsung oleh pemilik, di luar proses deploy.

