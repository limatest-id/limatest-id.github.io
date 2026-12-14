# Rancangan Modul Periode, SKBM, dan Penugasan Guru

Dokumen ini menjadi kontrak implementasi sebelum data penugasan sekolah dimigrasikan ke Limatest.

## Keputusan yang sudah disepakati

- Satu penugasan adalah satu pasangan periode + guru + mata pelajaran + jenjang + kelas.
- Dalam satu periode, satu kombinasi jenjang + kelas + mata pelajaran hanya boleh memiliki satu guru.
- Guru boleh mengajar mata pelajaran yang sama di banyak kelas dan jenjang, serta beberapa mata pelajaran.
- Riwayat penugasan tidak dihapus saat guru atau penugasan berubah.
- Akun guru bersifat permanen; periode dan penugasan berubah secara terpisah.
- Impor menggunakan satu baris per guru–mata pelajaran–kelas. Daftar mapel dan daftar kelas tidak boleh dipasangkan secara Cartesian.
- Template harus tersedia terpisah dari tab impor.
- Data impor harus melalui validasi dan pratinjau sebelum penyimpanan.
- Hak akses kritis harus ditegakkan oleh Firestore Rules, bukan hanya menyembunyikan tombol di UI.

## Data awal yang telah diklarifikasi

Periode sumber: Tahun Ajaran 2026/2027, Semester Ganjil.

- Baris Informatika kelas 9A, 9B, dan 9C yang tidak memiliki identitas pada baris Excel lanjutan adalah milik Pak Maulana Safari.
- Baris lanjutan Seni Budaya kelas 7D–7J adalah milik Pak Muhammad Fajar Trianto.
- Empat guru agama yang tertulis “semua rombel (lintas kelas)” masing-masing mengajar pada 30 rombel: 7A–7J, 8A–8J, dan 9A–9J.

Angka 430 adalah hitungan kerja sementara dari 310 baris/slot eksplisit yang diparsing (termasuk dua baris lanjutan yang sudah diklarifikasi) ditambah 120 slot empat guru agama. Angka ini wajib dihitung ulang dari workbook dan akun guru saat pratinjau impor; bukan angka yang boleh langsung ditulis ke database.

## Model data yang diusulkan

### `periodePenugasan/{periodeId}`
Metadata periode: kode internal, tahun ajaran, semester, tanggal mulai/akhir, status draft/aktif/arsip, pembuat, waktu pembuatan, dan referensi SKBM aktif.

### `skbm/{skbmId}`
Satu dokumen per versi SKBM: periode, nomor surat resmi, tanggal surat, tanggal mulai/akhir berlaku, storage path PDF, nama file, status versi, pembuat, waktu unggah, dan catatan audit. Nomor surat resmi tidak dipakai sebagai ID periode internal.

### `penugasanGuru/{assignmentId}`
Riwayat penugasan yang tidak dihapus: periode, guruUid, NIP dan nama snapshot, mata pelajaran, jenjang, kelas, tanggal efektif, tanggal berakhir, status, serta metadata audit.

### `slotPenugasan/{slotId}`
Indeks penugasan aktif untuk kombinasi periode + jenjang + kelas + mata pelajaran. Dokumen ini mencegah dua guru aktif pada slot yang sama. Perubahan guru membuat riwayat lama tetap tersimpan dan memperbarui indeks slot melalui transaksi.

## Validasi impor

- NIP harus cocok dengan satu akun guru aktif.
- Mata pelajaran, jenjang, dan kelas wajib terisi.
- Kelas harus sesuai dengan jenjang dan daftar rombel sekolah.
- Satu baris hanya mewakili satu kelas.
- Duplikasi baris dan konflik slot harus ditolak.
- Nama guru dari Excel hanya menjadi pemeriksaan silang; identitas utama dicocokkan dengan NIP dan UID akun.
- Baris tidak lengkap atau identitas ambigu tidak boleh ditebak.
- Baris yang tidak ada pada file impor tidak otomatis dihapus/nonaktifkan.
- Perubahan penugasan harus mempertahankan rekam jejak penugasan sebelumnya.
- Pratinjau menampilkan jumlah baru, tetap, berubah, konflik, dan tidak valid sebelum tombol simpan diaktifkan.

## Tab antarmuka

1. **Periode** — daftar, pembuatan, aktivasi, dan arsip periode.
2. **Penugasan** — daftar penugasan dan filter periode/jenjang/kelas/mapel/guru.
3. **Impor Data** — unggah Excel, validasi, pratinjau, dan konfirmasi.
4. **Template & Panduan** — unduh template resmi dan petunjuk pengisian.
5. **SKBM** — unggah PDF, metadata surat, masa berlaku, versi aktif, dan arsip.

## Urutan implementasi dan pengamanan

1. Bangun model data, halaman ADMIN, template, dan validasi impor.
2. Tambahkan Firestore Rules dan Storage Rules serta pengujian emulator.
3. Uji impor pada data salinan dan cocokkan hasil dengan workbook sumber.
4. Migrasikan pemeriksaan akses bank soal, jadwal, dan sesi secara terpisah. Setiap jenis data harus mempertahankan hak pemilik/kolaborator dan snapshot ujian.
5. Uji manual dengan akun ADMIN, Admin, guru yang ditugaskan, dan guru yang tidak ditugaskan.
6. Publikasikan Rules hanya setelah ditinjau; jangan aktifkan migrasi produksi sebelum tes selesai.

## Batasan keselamatan

- Tidak menghapus akun guru atau riwayat penugasan.
- Tidak mengubah jadwal/ujian yang sudah berjalan hanya karena penugasan berubah.
- Perubahan penanggung jawab sesi ujian memerlukan proses transfer terpisah.
- Periode aktif tidak boleh berganti otomatis hanya karena tanggal kalender.
- SKBM baru tidak boleh mengubah tanggal efektif versi lama tanpa jejak audit.
- Import yang gagal sebagian harus dapat dideteksi dan dilanjutkan tanpa menggandakan penugasan.
