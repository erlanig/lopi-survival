# Lopi Survival — Until You're Home

Temani Lopi di rumah dari pukul 09.00 sampai 17.00. Satu hari berlangsung delapan menit aktif. Cari mangkuk di dapur, ketik tiga kali di laptop, lalu bawa boneka tikus dari bawah kursi ke karpet setelah pukul 13.00.

## Surat Melati

Buka surat di karpet pink. Ikuti petunjuk lewat ikon buku dan gunakan E atau tombol aksi di dekat benda yang bercahaya. Kisah **Lonceng yang hilang** dan **Foto pertama** bergantian setiap hari. Bungkus hadiah untuk memperoleh tambahan 30 koin di akhir hari. Tindakan Lopi memengaruhi ucapan Melati saat pulang.

Ikuti jalan setapak dari pintu taman melewati gerbang KEBUN. Di depan batang besar, pilih **Panjat pohon**. Di atas, dekati kandang bertanda PIPIT untuk masuk saat bermain sendiri atau bersembunyi. Pintu terbuka saat kucing masuk. Tekan Q atau tombol Tutup kandang untuk bersembunyi. Gunakan Q lagi untuk membukanya, atau E untuk langsung keluar. Pencari juga harus memanjat untuk memeriksa kandang. Kembali ke titik panjat untuk turun. Apel di meja kios bisa tersenggol dan jatuh.

## Main berdua lewat internet

Pilih **Main online** lalu **Buat room**. Bagikan tautan atau kode tujuh karakter kepada satu teman tepercaya. Pembuat room memilih Lopi atau Iwing dan mode permainan. Teman memilih **Gabung** lalu **Saya siap**. Pembuat room menekan **Mulai berdua**.

- **Kejar-kejaran** berlangsung dua menit atau sampai satu pemain mencapai lima poin. Setelah bersentuhan, berpisahlah dan bertukar peran.
- **Petak umpet** berlangsung dua ronde. Pencari menutup mata selama 15 detik, lalu punya satu menit untuk mencari. Tekan E di dekat kardus ruang keluarga atau ruang kerja untuk bersembunyi, keluar atau memeriksa isinya.
- **Usil bareng** memberi waktu tiga menit. Jatuhkan gelas di dapur, pulpen di meja kerja dan kotak tisu di rak dekat sofa. Tekan F di dekat pemilik di pintu. Kedua pemain harus berkontribusi.

- **Buru koin** mengadu jumlah koin yang dipungut di rumah dan halaman.
- **Reli rumah** mengajak kedua pemain melewati penanda secara berurutan.
- **Rebut zona** memberi poin saat satu pemain menguasai lingkaran yang berpindah.
- **Bola taman** dimainkan di halaman. Dorong bola ke gawang lawan.

- **Kejar laser** memberi satu poin tiap setengah detik di dalam lingkaran merah yang bergerak di taman.
- **Dua sahabat** mengharuskan kedua kucing menempati pos masing-masing bersamaan selama empat tahap.
- **Lampu merah** memberi poin untuk koin saat hijau. Berhentilah saat merah agar tidak kehilangan poin.
- **Kurir kardus** adalah lomba membawa kardus melewati lima pos.
- **Raja halaman** memberi satu poin tiap detik memegang mahkota. Sentuh lawan untuk merebutnya.

Tangga ada di sisi kanan ruang keluarga. Lewati pintu otomatis bertanda TAMAN untuk keluar ke halaman berpagar. Di dekat Raize putih, tekan **E** untuk membuka salah satu dari empat pintu atau bagasi. Tekan **E** lagi untuk masuk saat bermain solo atau menjadi pemain yang bersembunyi. Panel menutup otomatis. Tekan **E** untuk keluar atau untuk memeriksa tempat persembunyian saat menjadi pencari. **Q** menutup panel yang terbuka.

Dekati kardus kecil dan tekan **Q** untuk membawa atau meletakkannya di area kosong. Saat membawanya tekan **E** untuk berlindung. Di ponsel gunakan tombol aksi yang muncul. Koin yang dipungut dalam permainan solo bernilai 5 per keping. Menyelesaikan pertandingan berdua memberi 20 koin dan kemenangan memberi tambahan 10 koin.

Game mencoba WebSocket di /api/room terlebih dahulu. Server meneruskan pesan ke satu rekan dalam room. Setiap perangkat menyimpan token sementara untuk mengambil kembali kursinya jika koneksi terputus. Biarkan tab terbuka. Setelah tersambung kembali, pilih **Lanjutkan**. Jika terputus lebih dari 20 detik, buat room baru.

Daftar room berada di memori satu proses server. Bila kedua pemain masuk ke proses berbeda atau WebSocket server tidak tersedia, game mencoba koneksi langsung WebRTC melalui PeerJS. Koneksi langsung memerlukan dukungan jaringan kedua pemain. Pembuat room mengendalikan skor, waktu dan fisika. Jeda berlaku untuk keduanya dan sesi berdua terpisah dari simpanan solo.

Gunakan `node pair.mjs --live` untuk memeriksa jalur server dengan WebRTC dinonaktifkan dan `node pair.mjs --live --direct` untuk memeriksa jalur WebRTC dengan server room dinonaktifkan.

## Menjalankan proyek

Gunakan Node.js 24 dan npm. Jalankan `npm ci` lalu `npm run dev`. Untuk versi produksi, jalankan `npm run build` dan `npm run preview`. Vercel memakai preset Vite dan menyajikan folder dist. Game tidak memerlukan variabel lingkungan.

| Aksi | Komputer | Ponsel lanskap |
| --- | --- | --- |
| Gerak | WASD atau ↑ ↓ | Joystick |
| Belok | ← → | Geser layar |
| Lari | Shift | Tepi joystick |
| Kamera | Klik dan geser | Geser layar |
| Lompat | Spasi | Telapak |
| Interaksi | E | Tombol aksi |
| Meong | F | Kucing |
| Jeda | Esc | Jeda |

Di lantai satu, dekati Rawing di karpet pink. Pilih **Main bareng** (E) atau **Usili Rawing** (G). Interaksi pertama memberi 15 koin saat rekap. Bermain memulihkan suasana hati dan mengusili menambah kenakalan. Pukul 16.45, dekati pintu cokelat di sebelah sofa dan pilih **Sambut** untuk tambahan 15 koin. Pemilik pulang pada pukul 17.00.

Tahan lompat untuk membidik pijakan, lalu lepaskan. Di menu jeda tersedia opsi kembali ke sofa. Progres otomatis tersimpan di IndexedDB setiap 30 detik, ketika jeda dan saat rekap. Simpanan terpisah per browser dan asal situs.

## Implementasi dan pengujian

React, Three.js, React Three Fiber, Zustand dan idb. Fisika menggunakan pengendali kinematik serta kotak tabrakan pada 60 langkah per detik. Lopi, Rawing, pemilik dan perabot menggunakan geometri prosedural bergaya ilustrasi 3D. Tekstur bulu mengikuti permukaan tubuh. Kamera menyesuaikan posisi dan menyembunyikan bagian perabot yang menghalangi pandangan. Ilustrasi pembuka dari pemilik proyek tampil sebagai menu statis dengan partikel. Gerakan kucing, efek dan musik dibuat lewat kode. Cannon-es menghitung gerak benda, gravitasi, gesekan dan pantulan pada 120 langkah per detik. Adegan kepulangan menampilkan kedua kucing dan pemilik sebelum rekap.

`npm test` menjalankan Chrome lokal dengan Playwright. Pengujian mencakup gerak, jeda, pemulihan, interaksi misi, simulasi akhir hari, koin dan lompat sentuh. Posisi misi serta waktu diatur langsung pada sebagian tes. `npm run test:online` membuka dua sesi Chrome terpisah, memerlukan koneksi internet dan menguji dua belas mode dengan beberapa posisi dan waktu yang dipercepat. `node pair.mjs --live` memeriksa sambungan dua sesi di Vercel. `node controls.mjs` menguji berhenti, berbelok, pembatalan sentuhan dan dua alur cerita. `node tour.mjs` menguji tangga, gerbang, pohon, kandang dan apel. `node car-test.mjs` menguji kardus, pintu mobil dan bagasi. Emulasi layar sentuh belum mengukur performa pada ponsel fisik.
