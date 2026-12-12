# Limatest

**Limatest** adalah aplikasi asesmen digital untuk membantu sekolah menyelenggarakan ujian dan ulangan harian secara lebih terstruktur. Aplikasi ini dikembangkan untuk mendukung kegiatan penilaian di **SMP Negeri 5 Kota Tangerang**, dengan alur yang menghubungkan guru, peserta didik, admin, dan wali kelas.

Limatest bukan hanya halaman untuk mengerjakan soal. Aplikasi ini mencakup pengelolaan bank soal, pengaturan sesi ujian, pelaksanaan ujian, pemantauan, serta pengolahan hasil penilaian.

🌐 **Aplikasi:** https://limatest-id.github.io/

## Fitur utama

### Untuk guru
- Menyusun dan mengelola bank soal.
- Mengimpor soal dari dokumen Word serta menyunting soal secara manual.
- Menyusun soal dengan stimulus atau wacana dan mendukung penulisan rumus.
- Mengelola sesi dan jadwal ujian.
- Memantau pelaksanaan ujian dan melihat respons peserta.
- Mengolah hasil penilaian serta mengekspor data.

### Untuk peserta didik
- Mengakses sesi ujian sesuai pengaturan sekolah.
- Mengerjakan soal melalui antarmuka web.
- Menggunakan tampilan yang mendukung perangkat komputer maupun ponsel.
- Mengikuti latihan soal melalui halaman latihan.

### Untuk admin dan wali kelas
- Mengakses fungsi pengelolaan sesuai peran.
- Mendukung kebutuhan administrasi pelaksanaan ujian dan pemantauan kelas.

Ketersediaan menu dan tindakan ditentukan oleh peran serta hak akses akun.

## Penilaian pilihan ganda dan esai

Limatest mendukung pengolahan nilai pilihan ganda dan esai. Pada skema penilaian yang diterapkan saat ini, komposisi nilai adalah:

| Komponen | Bobot |
|---|---:|
| Pilihan ganda | 80% |
| Esai | 20% |

Penilaian esai menggunakan pencocokan konsep/kata kunci dan padanan kata sebagai bantuan penilaian awal. Mekanisme ini **bukan penilaian semantik yang dapat memahami seluruh konteks jawaban**. Karena itu:
- Jawaban yang terdeteksi sesuai dapat memperoleh nilai otomatis.
- Jawaban yang terdeteksi sebagian dapat memperoleh nilai parsial sesuai aturan penilaian.
- Jawaban yang tidak terdeteksi ditandai untuk diperiksa guru.
- Guru tetap dapat memeriksa dan mengubah nilai esai secara manual.

Nilai otomatis sebaiknya diperlakukan sebagai rekomendasi awal, bukan pengganti pertimbangan profesional guru.

## Teknologi

- **Frontend:** HTML, CSS, dan JavaScript (vanilla).
- **Backend layanan:** Firebase Authentication dan Cloud Firestore.
- **Hosting:** GitHub Pages.
- **PWA:** manifest dan service worker untuk mendukung instalasi serta caching halaman.
- **Android:** project WebView pada folder `android/`.
- **Pengujian:** ESLint dan pengujian Firestore Rules menggunakan Firebase Emulator.

Aplikasi web disajikan langsung dari file di root repository; tidak memerlukan proses bundling/build frontend.

## Struktur repository

| File/folder | Kegunaan |
|---|---|
| `index.html`, `beranda.html` | Akses awal, login, dan beranda |
| `guru.html` | Panel guru dan pengelolaan bank soal |
| `sesi.html` | Pengelolaan sesi ujian |
| `monitor.html` | Pemantauan ujian dan pengolahan nilai |
| `ujian.html` | Antarmuka peserta didik saat ujian |
| `admin.html` | Panel administrasi |
| `wali.html` | Panel wali kelas |
| `latihan.html` | Fitur latihan soal |
| `umum.js` | Fungsi antarmuka dan utilitas bersama |
| `kartu.js`, `rumus.js` | Utilitas kartu peserta, rumus, dan fungsi terkait |
| `firestore.rules` | Aturan keamanan akses Firestore |
| `test/` | Pengujian otomatis Firestore Rules |
| `sw.js`, `manifest.webmanifest` | Dukungan Progressive Web App |
| `android/` | Project aplikasi Android berbasis WebView |
| `.github/workflows/` | Otomasi pemeriksaan dan build |

## Menjalankan dan menguji secara lokal

Persyaratan:
- Node.js versi 18 atau lebih baru.
- Java, diperlukan untuk menjalankan Firebase Emulator pada pengujian Firestore Rules.

Perintah yang tersedia:

```bash
npm install
npm run lint
npm run test:rules
npm test
npm audit
```

Untuk menjalankan frontend secara lokal, gunakan server statis dari root repository, misalnya:

```bash
npx serve .
```

Lalu buka alamat lokal yang ditampilkan oleh server.

**Catatan:** konfigurasi Firebase pada aplikasi dapat terhubung ke proyek yang digunakan aplikasi. Hindari pengujian yang menulis atau mengubah data menggunakan akun dan data sekolah sebenarnya. Gunakan akun serta data uji yang sesuai.

## Keamanan dan pengujian

Aturan pada `firestore.rules` merupakan bagian penting dari keamanan aplikasi. Aturan tersebut perlu memastikan bahwa pengguna hanya dapat membaca atau mengubah data sesuai perannya dan tidak dapat memanipulasi data ujian yang bukan kewenangannya.

Perubahan pada aturan Firestore sebaiknya disertai pengujian di folder `test/`. Pengujian lokal menggunakan Firebase Emulator agar skenario aturan dapat diperiksa tanpa menguji langsung pada data production.

Repository juga menggunakan GitHub Actions untuk pemeriksaan kode dan pengujian. Periksa hasil workflow terbaru sebelum menganggap suatu perubahan telah lolos seluruh pengujian. Perintah audit dependensi perlu diperiksa hasilnya secara tersendiri; status workflow yang berhasil tidak selalu berarti tidak ada temuan audit.

## Deployment

GitHub Pages menyajikan aplikasi dari branch `main`. Perubahan yang masuk ke branch tersebut akan menjadi bagian dari situs yang dipublikasikan.

Untuk mengurangi risiko perubahan langsung pada aplikasi aktif, disarankan:
1. Membuat branch untuk pekerjaan baru.
2. Menguji perubahan secara lokal.
3. Membuka pull request.
4. Memeriksa hasil GitHub Actions.
5. Menggabungkan perubahan setelah pemeriksaan selesai.

Build APK Android dikelola melalui workflow pada folder `.github/workflows/`. Lihat bagian **Releases** pada repository untuk distribusi hasil build jika tersedia.

## Arah pengembangan

Pengembangan Limatest diarahkan pada empat kebutuhan utama:
1. **Kemudahan guru:** membuat dan mengelola asesmen tanpa alur yang rumit.
2. **Kenyamanan peserta didik:** mengerjakan ujian melalui antarmuka yang jelas dan responsif.
3. **Akuntabilitas penilaian:** menyediakan bantuan otomatis, pemeriksaan guru, dan jejak pengelolaan nilai yang dapat dipercaya.
4. **Kegunaan data:** membantu guru membaca hasil asesmen untuk tindak lanjut pembelajaran.

Limatest dikembangkan secara bertahap. Fitur yang tersedia, batasan teknis, dan hasil pengujian perlu terus dievaluasi berdasarkan penggunaan nyata di sekolah.

---

**Dikembangkan untuk mendukung asesmen digital di lingkungan SMP Negeri 5 Kota Tangerang.**
