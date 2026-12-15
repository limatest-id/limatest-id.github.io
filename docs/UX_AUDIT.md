# Audit UI/UX Limatest

Tanggal audit: 15 Desember 2026  
Basis: inspeksi statis repository pada branch `main`, termasuk HTML, CSS, JavaScript bersama, dan alur halaman.  
Status: audit heuristik; belum merupakan hasil usability testing atau audit aksesibilitas otomatis penuh.

## Ringkasan

Limatest adalah aplikasi asesmen sekolah dengan empat kelompok pengguna utama: guru, peserta didik, admin, dan wali kelas. Kebutuhan mereka berbeda sehingga satu pola visual tidak boleh dipaksakan ke semua layar. Arah desain yang disarankan adalah **Friendly Professional**: tetap mempertahankan identitas buku tulis, warna biru-navy dan butter, tetapi meningkatkan keterbacaan, konsistensi, kepadatan informasi, dan kejelasan tindakan.

## Temuan audit

| Area | Temuan dari repository | Dampak potensial | Prioritas |
|---|---|---|---|
| Sistem visual | `gaya.css` berisi banyak lapisan aturan dan override; sejumlah halaman juga memiliki blok CSS internal. | Perubahan satu komponen berisiko menghasilkan tampilan berbeda atau saling menimpa. | Tinggi |
| Header dan navigasi | Header dirender oleh `umum.js`; navigasi utama disisipkan secara dinamis. Tautan kembali halaman dapat menjadi redundan pada halaman yang sudah memiliki navigasi utama. | Pengguna dapat melihat terlalu banyak jalur navigasi yang mengulang tujuan sama. | Tinggi |
| Konsistensi halaman | Beranda, Bank Soal, Jadwal, Monitor, Admin, Penugasan, Wali, Latihan, dan Ujian memiliki struktur serta kebutuhan lebar konten yang berbeda. | Pengguna perlu mempelajari ulang pola tata letak saat berpindah halaman. | Tinggi |
| Bank Soal | Halaman memuat banyak fungsi dalam satu ruang: tambah soal, pratinjau, daftar soal, wacana, edit, dan tindakan lanjutan. | Kepadatan tindakan dapat meningkatkan beban kognitif dan risiko salah memilih tindakan. | Tinggi |
| Jadwal | Pengelolaan sesi menggunakan form/dialog dan daftar sesi per hari. | Form panjang perlu dikelompokkan dan diberi umpan balik progres/validasi yang jelas. | Tinggi |
| Monitor dan nilai | Memadukan pemantauan ujian, respons peserta, serta penilaian esai. | Status operasional dan tindakan koreksi nilai perlu dibedakan secara visual. | Tinggi |
| Admin dan Penugasan | Memuat tabel, impor Excel, data akun, periode, dan SKBM. | Tabel lebar dan proses impor membutuhkan responsivitas, ringkasan langkah, dan validasi sebelum perubahan massal. | Tinggi |
| Ujian siswa | Layar ujian memiliki pola khusus: soal, navigasi nomor, status jawaban, dialog kirim, dan peringatan keluar. | Konsistensi visual perlu dijaga tanpa menambah distraksi saat asesmen berlangsung. | Kritis |
| Aksesibilitas | Beberapa komponen sudah memakai label/atribut ARIA, tetapi pola fokus keyboard, pengelolaan fokus dialog, dan pengujian kontras belum terverifikasi menyeluruh. | Sebagian pengguna keyboard atau perangkat bantu dapat kesulitan. | Tinggi |
| Umpan balik | Status kosong, status ujian, dan notifikasi sudah tersedia di beberapa alur, tetapi belum seluruhnya mengikuti pola komponen bersama. | Pesan sistem dapat terasa tidak seragam. | Sedang |

## Prinsip desain yang diterapkan

1. Pertahankan palet identitas Limatest: biru-navy, biru aksi, krem, dan butter.
2. Gunakan tipografi sans-serif yang jelas untuk antarmuka kerja; dekorasi visual tidak boleh mengganggu keterbacaan.
3. Gunakan skala radius, border, bayangan, jarak, dan fokus interaksi yang konsisten.
4. Header desktop menyatukan identitas di kiri, navigasi utama di tengah, dan akun di kanan.
5. Pada tablet dan ponsel, navigasi pindah ke baris tersendiri agar label tetap terbaca dan target sentuh tidak terlalu sempit.
6. Pertahankan antarmuka ujian sebagai ruang fokus; hindari animasi dan dekorasi tambahan yang tidak membantu pengerjaan soal.
7. Gunakan status yang memiliki teks, bukan warna saja.
8. Jangan mengubah autentikasi, hak akses, aturan Firestore, perhitungan nilai, atau struktur data sebagai bagian dari perombakan visual.

## Perubahan dalam pekerjaan ini

- Menambahkan `ux.css` sebagai lapisan sistem visual bersama yang dimuat setelah CSS halaman.
- Menetapkan token warna permukaan, teks, border, radius, bayangan, fokus, dan jarak.
- Menormalkan tipografi, fokus keyboard, tinggi kontrol, tabel, kartu, dialog, dan transisi.
- Menata ulang header responsif menjadi satu baris pada desktop lebar dan dua tingkat pada tablet/ponsel.
- Menandai tautan kembali header agar dapat disembunyikan ketika navigasi utama tersedia, menghindari navigasi ganda.
- Memuat sistem visual bersama pada Beranda, Bank Soal, Admin, Monitor, Jadwal, Ujian, Penugasan, Latihan, dan Wali.
- Tidak mengubah logika bisnis atau data aplikasi.

## Batasan dan langkah validasi

Audit ini tidak dapat menyatakan skor UX maksimal hanya dari kode. Validasi berikut tetap diperlukan sebelum perubahan digabungkan ke `main`:

- Jalankan lint dan seluruh tes otomatis.
- Periksa tampilan desktop lebar, laptop, tablet, dan ponsel.
- Uji alur guru: membuat bank soal, mengedit soal, menjadwalkan ujian, memantau, dan mengoreksi esai.
- Uji alur siswa: login, masuk ruang tunggu, menjawab, menandai ragu, dan mengirim ujian.
- Uji alur admin: mencari akun, mengimpor penugasan, dan memeriksa periode.
- Uji keyboard: Tab, Shift+Tab, Enter, Space, Escape, serta fokus saat dialog dibuka/ditutup.
- Uji dengan pengguna nyata; catat waktu penyelesaian, kesalahan, dan titik kebingungan.

**Catatan:** nilai UX yang dapat dipertanggungjawabkan memerlukan pengujian pengguna. Audit heuristik ini merupakan dasar perbaikan, bukan klaim bahwa seluruh masalah telah selesai.

## Implementasi sistem desain lintas halaman — 15 Desember 2026

PR #20 memperluas fondasi sebelumnya menjadi lapisan visual lintas halaman. Cakupan aktual perubahan:
- `ux.css`: token sistem visual, aturan komponen bersama, penyesuaian per halaman, breakpoint responsif, fokus keyboard, reduced motion, dan tema login.
- `index.html`: memuat `ux.css` dan menandai halaman login dengan `lt-login`.
- `umum.js`: menandai halaman berdasarkan nama route (`lt-page-*`) agar styling per halaman tidak perlu mengubah logika bisnis.

Halaman yang ditargetkan: login, beranda, Bank Soal, jadwal, monitor, penugasan, admin, nilai kelas/wali, ujian, dan latihan.

### Batas validasi implementasi

Pemeriksaan sintaks dasar CSS (keseimbangan kurung kurawal), keberadaan stylesheet login, dan penanda route telah dilakukan. CI pada commit sebelumnya telah menjalankan lint JavaScript serta tes Firestore Security Rules, tetapi perubahan token terakhir perlu memperoleh hasil CI pada commit terbaru. Belum ada verifikasi visual browser lintas ukuran layar atau pengujian usability langsung pada PR ini.

### Checklist sebelum rilis

- [ ] CI hijau pada commit PR terbaru.
- [ ] Screenshot dan inspeksi visual desktop, tablet, serta ponsel untuk setiap kelompok halaman.
- [ ] Login guru dan siswa serta navigasi role ADMIN/Admin.
- [ ] CRUD Bank Soal, unggah DOCX, pratinjau, edit, arsip, dan prompt.
- [ ] Buat/edit jadwal, token, monitor peserta, penilaian esai, dan ekspor.
- [ ] Ujian siswa: masuk, navigasi soal, jawaban PG/esai, timer, peringatan, dan submit.
- [ ] Tabel dan impor massal pada Admin/Penugasan.
- [ ] Keyboard-only, kontras, zoom 200%, dan reduced motion.

**Penting:** lapisan desain ini adalah penyelarasan visual dan responsif tahap pertama. Ia belum menggantikan refaktor struktur halaman, audit aksesibilitas WCAG menyeluruh, atau usability testing. Jangan menyatakan UI/UX final sebelum checklist di atas diuji.