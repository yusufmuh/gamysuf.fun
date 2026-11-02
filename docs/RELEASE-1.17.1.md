# Portal 1.17.1 · Bipy Bloom Festival 8.0.0

> Riwayat kandidat. Status aktif digantikan [RELEASE-1.18.0.md](RELEASE-1.18.0.md): rilis1.18/Game8.1 selesai, host fanservice dipulihkan dan credential hosting terpasang dengan izin pengguna.

Game 8 di /g/sling/ beralih ke identitas Bipy Bloom Festival. Folder sumber tetap 08 bipy-angrybird; ID crew/host lama hanya dipertahankan untuk kompatibilitas replay dan histori. Enam game lain tidak diretheme.

## Paket final

- release/Gamysuf-Arcade-1.17.1-Hostinger.zip, 922 berkas, 221.706.806 byte.
- SHA-256 C03932CC3B3897A498C30E4E1C8B507F033E36FDA5060D27E9F49B93A4BB448A.
- Commit runtime cd9611a; sebelumnya 0693b98 memuat penggantian gambar utama.
- Paket 1.17.0 merupakan tahap awal. Final 1.17.1 juga mengganti kartu album historis pada tampilan publik serta bantuan navigasi lama. Tiket asli dan kartu yang terkumpul tidak dihapus.

## Perubahan

35 gambar pemilik dikonversi ke WebP tanpa crop/ubah isi. Atlas transparan 16 kepala dan taman baru dihasilkan melalui imagegen dari referensi tersebut. Three.js menampilkan amunisi dan penjaga dari atlas baru, dengan kelopak, awan dan kilau latar bergerak. Beranda, galeri, pilihan host, reel, hasil, admin dan kartu hub memakai tema baru. 46 aset lama dipindahkan ke arsip di luar public dan paket.

Stok tetap 40/40/40/40/40/20/50/24, pembelian tiga tingkat, bobot 127, PIN 0000, ekspor dan ledger privat tetap berlaku. Kredensial hosting tidak dibundel atau dipasang agen.

## Validasi

- Sumber: 29/29; hub: 89/89; enam tes Sling diulang setelah perbaikan album.
- UI desktop/ponsel: nol page error, HTTP error atau permintaan aset lama; 35 gambar berhasil didekode.
- Portal terpasang: PIN, Excel asli, tab admin, stylesheet festival dan dock di 390×900, 390×667, 900×390 lulus.
- Paket final diekstrak dan diperiksa lokal: 350/350, termasuk 919 berkas sumber terhadap HEAD dan 85 perbedaan LF/CRLF saja; biner identik. Bukti artifacts/package/archive-proof-1.17.1.json diberi productionVerified:false.

## Status deployment

Unggahan 1.17.0 sedang diproses melalui konektor Hostinger. Batas tunggu tool 300 detik dapat habis sebelum unggahan/build selesai; jangan otomatis mengirim ulang. Periksa hosting_get-deployment pada gamysuf.fun sampai build baru terlihat. Setelah build tahap awal selesai, unggah final 1.17.1 satu kali dan verifikasi domain. Root memperbarui bagian ini setelah hasil aktual tersedia.

Game lokal sudah 8.0.0 pada port 3088 dan Sheets terhubung. User memilih memasang sendiri kunci Google di hosting; demo tetap tersedia sebelum koneksi resmi siap.
