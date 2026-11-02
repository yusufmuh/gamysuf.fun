# Portal 1.19.0 / Game 8.2.0 · rilis publik

Selesai **2 November 2026, 14:31:32 WIB** (`2026-11-02T07:31:32Z`) pada https://gamysuf.fun/g/sling/. Admin: https://gamysuf.fun/g/sling/admin.html, PIN **0000**. Build `01a19b2a-6d6a-7387-94b3-9cf49da9b3aa` completed. Runtime commit `3137da5`, Node 22, entry `hub/server.cjs`. Tidak ada push GitHub.

## Perubahan yang diminta pengguna

Dashboard stok menjadi tab awal admin, mencakup seluruh 12 alokasi unik: delapan produk/voucher, pool normal 100 dan tiga spesial 30. Total 484 terdiri dari 294 produk dan 190 kuota fanservice. Metrik total/sisa/ditahan/ditukar/selisih, status pembatalan, pencarian, kategori dan filter stok menipis tersedia. Data refresh sekitar lima detik; form operator yang belum disimpan tidak ditimpa. Excel tetap tujuh worksheet; Persediaan kini 13 baris dan 12 kolom untuk seluruh stok beserta ditahan/ditukar/selisih/dibatalkan.

Dua sel Sheet utama I13/I15 kehilangan rumus dan menjadi angka 0. Rumus dikembalikan tanpa mengubah stok atau tiket. Runtime baru memproyeksikan H9:K20 dari Bipy Inventory, termasuk pool normal unik. Alokasi dan bobot diedit di Bipy Settings. Perubahan inventaris langsung diproyeksikan; TTL 60 detik memastikan rumus tampilan yang rusak dapat dipulihkan.

Hero menampilkan ilustrasi AI 1024×1536 tubuh utuh Zoro/limcosfit dan Sanji/gelardino99 berdasarkan referensi pemilik, memakai contain tanpa mask/crop. Keterangan ilustrasi membedakannya dari foto asli. Background 18 detik menampilkan kegiatan event Bpedia dari tiga arsip video asli 0901/0902/1005, tanpa audio sumber. Instagram resmi ditinjau sebagai referensi; download highlight gagal dan tidak diklaim dipakai.

Judul menjadi “Hanya di Bpedia, Belanja Bikin Bahagia”; paragraf lama dihapus, CTA dipusatkan di area teks, panduan aplikasi diringkas dan QR diperbesar. Tombol Perbesar tampilan memperlihatkan hanya hero, mendukung native fullscreen/fallback, Escape/tombol keluar dan pemulihan dock. Polling tidak mereset timer rotasi Zoro/Sanji. Gateway menambahkan rewrite CSS baru. Kepala dan taman arena Bipy orisinal tetap.

## Bukti dan keadaan produksi

- Sumber 39/39 tes, check/build 8.2 lulus. Delapan tes inventaris/rumus/server diulang setelah final build.
- Hub 89/89 tes lulus. Fixture UI empat viewport 1440×900, 390×900, 390×667, 900×390: contain, CTA, QR, fullscreen, Escape, rotasi Sanji, 12 baris/filter dan form dirty lulus. Tidak ada draw resmi pada QA akhir.
- Paket kanonis 943 berkas / 249809054 byte, SHA256 `5ec0106bd2646b6d402b4630e1f67caeba4e837c1ba58dfc8e2ad70c51002d22`.
- Paket diunggah Compact 64861574 byte, SHA256 `c3b6950933fe35392a6ec6825f96df72ad0643f15ddf0313f80407a4f838fea1`. Seluruh 119 berkas Sling utuh; 317 aset publik lama dipulihkan dengan SHA. Lifecycle compact membandingkan 941 berkas kanonis; smoke delapan kelompok untuk tujuh game lulus.
- Build sempat HTTP 503 ketika mengambil satu aset pinned. Retry npm otomatis berhasil; 317 aset lulus dan build akhir completed. Tidak ada unggahan/deploy kedua.
- Produksi 352 endpoint/aset/hash/gambar lulus (`artifacts/deployment-1.19.0.json`), ditambah 17 Sling persis (`artifacts/sling-public-1.19.0.json`). Bukti build: `artifacts/hostinger-1.19.0-completed.json`.
- Browser produksi membuktikan hero baru, PNG terdecode utuh, video berputar, Main bawaan, immersive/dock hidden, admin 0000 dan Sheets siap. Pemeriksaan 14.35 WIB: **484 alokasi / 482 tersedia / 2 ditahan / 0 ditukar / 0 selisih**; Sponge 39 dan Doraemon 49. Workbook publik dibaca dan identik. Dua sesi pengguna tetap dipertahankan.
- XLSX produksi diambil melalui endpoint admin terautentikasi dan dibuka: tujuh worksheet, Persediaan 13×12. Event browser download timeout sehingga keberhasilan unduhan browser tidak diklaim; pengambilan HTTP berhasil. Bukti di `../08 bipy-angrybird/artifacts/qa-v8.2/player/`.
- MP4/poster publik identik secara SHA dengan sumber. PNG melalui CDN berubah kemasan biner, namun ukuran dan setiap kanal piksel RGBA dibandingkan terhadap sumber; hasil rinci pada `public-media.json`. Jangan mengklaim SHA PNG publik sama.

Kunci Google privat 0600 di Hostinger dan workbook privat tidak diganti atau dimasukkan dalam repo/ZIP. Runtime lokal lama 8.1 belum direstart karena pemeriksaan persetujuan otomatis menolak tindakan restart; source/build lokal 8.2 siap. Hosting telah live 8.2.

Serah terima: [STATUS-V8.2](<../../08 bipy-angrybird/docs/STATUS-V8.2.md>), [provenance/prompt media](<../../08 bipy-angrybird/docs/MEDIA-V8.2.md>). Baca sebelum mengubah state, stok atau credential. Git main lama masih terhubung auto-deploy; jangan push versi lama.
