# Gamysuf Arcade 1.15.0 · Bipy Grand Line booth

**Rilis publik:** 2 November 2026, 09.43.05 WIB. Portal: https://gamysuf.fun/ · Game 8: https://gamysuf.fun/g/sling/ · panel operator: https://gamysuf.fun/g/sling/admin.html.

## Rilis yang aktif

- Hostinger build `01a19a23-3b0b-70fd-9dad-3c18af22b205` berstatus `completed`. hPanel menampilkan **Selesai**. Deploy awal menunggu lebih dari batas 300 detik konektor saat mengirim arsip. Satu unggahan itu tetap selesai; tidak ada deploy kedua.
- Portal menjawab versi 1.15.0 dengan tujuh game; Game 8 versi 6.0.0, `hostedBooth: true`. Rute transaksi resmi hanya aktif jika Sheets terverifikasi.
- Komit runtime lokal `f591c3382db7a1301b70b5907672ed82aea18f10`. Arsip `release/Gamysuf-Arcade-1.15.0-Hostinger.zip`, 263126921 byte, SHA-256 `3f5af1ce5b7a4efafd854b4eb2fd6881b8028af8f1dd293f04005aa5678c40e1`. Paket memuat portal lengkap. Node 20, npm, entry `hub/server.cjs`.
- Sumber deploy ini arsip. Branch GitHub lama tidak diubah dan tidak berisi rilis ini. Hostinger masih melaporkan tautan auto-deploy Git aktif pada saat pemeriksaan. Sebelum deploy dari GitHub, cocokkan commit sumbernya; build dari main lama dapat mengembalikan Game 8 ke demo v5.

## Operasi stok

- Empat voucher dialokasikan 40 per jenis. Empat produk fisik 40/20/50/24. Jumlah 294. Bobot manual 1:2:10:10:37:10:20:37; persentase dinormalisasi pada inventaris aktif.
- Spreadsheet publik menyimpan konfigurasi dan stok. Struk, tiket, kode main dan ledger diletakkan di workbook privat. Dashboard mengekspor enam lembar Excel.
- Laptop booth terhubung ke Google. Hostinger belum diberi kunci oleh pemilik: demo dan dashboard dapat digunakan; transaksi resmi terkunci. Petunjuk aktivasi dan pemulihan: [serah terima Game 8](<../../08 bipy-angrybird/docs/STATUS-V6.md>).

## Bukti

- `artifacts/hostinger-1.15.0-completed.json`: bukti deployment dari Hostinger.
- `../08 bipy-angrybird/artifacts/qa-v6/production/`: tangkapan layar hPanel, halaman pemain dan admin, hasil pembacaan katalog lokal/hosting, serta pemeriksaan login PIN dan unduhan Excel melalui browser publik.
- Sumber: 27 tes; portal: 88 tes; paket lengkap lolos delapan pemeriksaan boot. Perhatikan bahwa file teks Windows di arsip dapat menggunakan CRLF sementara blob Git menggunakan LF.
