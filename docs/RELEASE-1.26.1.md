# Game 9.4.1 / Portal 1.26.1 — pencatatan hadiah langsung

Perubahan atas laporan Yusuf 6 November 2026: hadiah sudah terlihat di permainan, tetapi admin dan Sheet tidak berubah. Status rilis publik terverifikasi dicatat di bawah.

## Penyebab terverifikasi

Sesi 6 November pukul 10.07 WIB menyimpan 8.608 poin, kerusakan 98%, dan rewardProductId kuas-doraemon. Tidak ada ticketId. Tombol Ambil hadiah masih diperlukan oleh versi 9.4.0; navigasi kembali pada 10.08 membatalkan sesi dengan alasan otomatis Pemain mengulang/mengganti lokasi. Hadiah belum menjadi tiket sehingga stok kembali penuh. Hasil ini resmi, bukan demo.

## Perilaku baru

- Replay dan pemilihan hadiah tetap ditentukan server. Selesai ronde resmi membuat satu tiket berstatus final pada transaksi yang sama sebelum respons sukses dikirim.
- Permainan aktif tidak menahan stok. Hasil mengambil stok terkini saat commit. Dua hasil tetap tidak boleh menghabiskan unit yang sama.
- Permintaan finish/claim berulang mengembalikan tiket yang sama. Kembali ke taman tidak membatalkan hadiah yang sudah tercatat.
- Rute claim tetap kompatibel untuk klien lama; ID produk berbeda ditolak.
- Fanservice resmi langsung tercatat. Demo tetap berada pada state terpisah dan tidak memotong persediaan resmi.
- Dashboard memakai empat ringkasan: total, sisa, hadiah tercatat, selisih. Label ditahan dihilangkan. Status internal redeemed berarti award tercatat; bukan bukti penyerahan fisik produk.
- Rincian transaksi tetap pada workbook privat yang sudah ada; spreadsheet publik yang diminta tetap ID 1UZda6hAIu81ja2MVpx0Jxy2gCiZo-aysZ8P9qkEKq7M, tab Stok & Klaim Hadiah dan Bipy Inventory.
- Jika private commit berhasil tetapi proyeksi Sheet publik tertunda, UI menyatakan penundaan tersebut. Sinkronisasi berikutnya memperbarui proyeksi tanpa hadiah tambahan.
- Pemulihan hasil lama membutuhkan admin, replay yang cocok, hadiah tersimpan dan alasan audit. Hanya pembatalan akibat navigasi yang dapat dipulihkan; pembatalan petugas ditolak. Tidak ada pemulihan massal otomatis.

## Validasi

TypeScript check/build lulus. 54 tes sumber dan 89 tes portal lulus. Uji baru mencakup hadiah langsung, nol reservasi, idempotensi finish/claim, respons hilang setelah commit, pemulihan dengan audit, penolakan demo/hasil palsu/pembatalan petugas, dan persaingan stok terakhir. UI browser pada fixture terisolasi menjalankan tiga tembakan, menerima tiket tanpa request claim, menunjukkan stok 483 dan hadiah tercatat 1, lalu kembali tanpa pembatalan. Tidak ada pageerror aplikasi pada fixture. Screenshot desktop dan mobile di artifacts/award-recording-v941. Ini bukti fixture, bukan draw produksi.

Paket compact diuji terisolasi: seluruh byte Sling dipertahankan, 317 aset publik lama dipulihkan dengan hash pin, lifecycle npm lulus. Tidak mengubah konfigurasi PIN, Host/Origin, kredensial, atau data booth. Tidak mengubah game lain.

## Rilis publik terverifikasi

Game 9.4.1 / Portal 1.26.1 sudah LIVE. Build final 01a1af0b-9e1c-7355-ac92-8412344268ba, Hostinger completed 6 November 2026 pukul 11.09.36 WIB, Node 22. Archive Gamysuf-Arcade-1.26.1-r2-Compact-Hostinger.zip, SHA256 b919113a08fca56f319d3e11c75d2cc435b33523abe48e5a8dc04f471d5cecb8. Respons MCP upload sempat melewati batas tunggu 300 detik; status build dibaca ulang dan membuktikan completed. Tidak mengirim ulang permintaan yang statusnya belum diperiksa. Build awal 01a1aeff-743d-738d-9355-534a6c34da81 sudah memperbaiki pencatatan; r2 menyamakan target label ringkasan dengan merged anchor E4 dan membersihkan sel nonanchor F4.

Satu hasil resmi Yusuf dipulihkan dari sesi tersimpan pukul 10.07 WIB (8.608 poin, kerusakan 98%, kuas-doraemon). Tiket BP-2C6646D6B3 dibuat pukul 11.00.10 WIB. Pemulihan diulang sesudah r2 untuk membuktikan idempotensi; tetap satu tiket yang sama. Tidak menjalankan draw/gameplay resmi baru untuk QA. Hasil lain yang lama tidak dipulihkan massal.

Pembacaan akhir pukul 11.11 WIB: alokasi 484, sisa 483, hadiah tercatat 1, reserved internal 0, selisih 0. Enam pembatalan lama dan tiga audit pelepasan tetap. Tiket total tujuh. Ada 39 walkup pada pembacaan akhir, dibanding 38 sebelum rilis; satu sesi baru berasal dari aktivitas live terpisah dan dipertahankan. Data booth tidak direset. Bukti after-report.json disimpan dengan laporan UI di artifacts/award-recording-v941. Backup state privat disimpan di profil lokal di luar repo dan tidak masuk ZIP.

Spreadsheet asli tetap 1UZda6hAIu81ja2MVpx0Jxy2gCiZo-aysZ8P9qkEKq7M. Pembacaan ulang Stok & Klaim Hadiah!E5 = 1 Unit, H5 = 483 Unit, H15:J15 = 50 / 1 / 49. Bipy Inventory!A8:H8 menunjukkan kuas-doraemon allocated 50 / awards_recorded 1 / available 49. Label ditahan diganti Hadiah tercatat.

Production UI read-only verification lulus: empat kartu ringkasan dan satu baris tiket BP-2C6646D6B3, Kuas Doraemon, Tercatat. Tidak ada pageerror aplikasi. Screenshot production-admin.png dan production-ticket.png merupakan halaman produksi, bukan fixture. Native Computer Use berhasil membaca penyebab awal pada admin; kontrol klik/screenshot kemudian bermasalah pada tab tersembunyi. Bukti UI final memakai pengujian Playwright headless terisolasi pada URL produksi. Tidak menyatakan koneksi jaringan semua pengguna telah pulih permanen.
