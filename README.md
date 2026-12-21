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

Tahan lompat untuk membidik pijakan, lalu lepaskan. Di menu jeda tersedia opsi kembali ke sofa. Progres otomatis tersimpan di IndexedDB setiap 30 detik, ketika jeda dan saat rekap. Simpanan terpisah per browser dan asal situs.

## Implementasi dan pengujian

React, Three.js, React Three Fiber, Zustand dan idb. Fisika menggunakan pengendali kinematik serta kotak tabrakan pada 60 langkah per detik. Model sementara Lopi dan perabot dibangun dari geometri prosedural. Ilustrasi pembuka dari pemilik proyek tampil sebagai menu statis dengan partikel. Gerakan kucing, efek dan musik dibuat lewat kode. Benda jatuh memakai perubahan posisi sederhana. Adegan kepulangan diwakili suara dan rekap.

`npm test` menjalankan Chrome lokal dengan Playwright. Pengujian mencakup gerak, jeda, pemulihan, interaksi misi, simulasi akhir hari, koin dan lompat sentuh. Posisi misi serta waktu diatur langsung pada sebagian tes. Emulasi layar sentuh belum mengukur performa pada ponsel fisik.
