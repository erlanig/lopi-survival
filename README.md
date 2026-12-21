# Lopi Survival — Until You're Home

Temani Lopi di rumah dari pukul 09.00 sampai 17.00. Satu hari berlangsung delapan menit aktif. Cari mangkuk di dapur, ketik tiga kali di laptop, lalu bawa boneka tikus dari bawah kursi ke karpet setelah pukul 13.00.

## Menjalankan proyek

Gunakan Node.js 24 dan npm. Jalankan `npm ci` lalu `npm run dev`. Untuk versi produksi, jalankan `npm run build` dan `npm run preview`. Vercel memakai preset Vite dan menyajikan folder dist. Game tidak memerlukan variabel lingkungan.

| Aksi | Komputer | Ponsel lanskap |
| --- | --- | --- |
| Gerak | WASD | Joystick |
| Lari | Shift | Tepi joystick |
| Kamera | Klik dan geser | Geser layar |
| Lompat | Spasi | Telapak |
| Interaksi | E | Tombol aksi |
| Meong | F | Kucing |
| Jeda | Esc | Jeda |

Di lantai satu, dekati Rawing di karpet pink. Pilih **Main bareng** (E) atau **Usili Rawing** (G). Interaksi pertama memberi 15 koin saat rekap. Bermain memulihkan suasana hati dan mengusili menambah kenakalan. Pukul 16.45, dekati pintu cokelat di sebelah sofa dan pilih **Sambut** untuk tambahan 15 koin. Pemilik pulang pada pukul 17.00.

Tahan lompat untuk membidik pijakan, lalu lepaskan. Di menu jeda tersedia opsi kembali ke sofa. Progres otomatis tersimpan di IndexedDB setiap 30 detik, ketika jeda dan saat rekap. Simpanan terpisah per browser dan asal situs.

## Implementasi dan pengujian

React, Three.js, React Three Fiber, Zustand dan idb. Fisika menggunakan pengendali kinematik serta kotak tabrakan pada 60 langkah per detik. Lopi, Rawing, pemilik dan perabot menggunakan geometri prosedural bergaya ilustrasi 3D. Tekstur bulu mengikuti permukaan tubuh. Kamera menyesuaikan posisi dan menyembunyikan bagian perabot yang menghalangi pandangan. Ilustrasi pembuka dari pemilik proyek tampil sebagai menu statis dengan partikel. Gerakan kucing, efek dan musik dibuat lewat kode. Benda jatuh memakai perubahan posisi sederhana. Adegan kepulangan menampilkan kedua kucing dan pemilik sebelum rekap.

`npm test` menjalankan Chrome lokal dengan Playwright. Pengujian mencakup gerak, jeda, pemulihan, interaksi misi, simulasi akhir hari, koin dan lompat sentuh. Posisi misi serta waktu diatur langsung pada sebagian tes. Emulasi layar sentuh belum mengukur performa pada ponsel fisik.
