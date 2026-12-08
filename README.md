# Limatest

Aplikasi ujian digital untuk SMP Negeri 5 Kota Tangerang: PTS dan ulangan harian untuk peserta didik, guru, dan admin. Web app statis (HTML + vanilla JS) + Firebase (Auth & Firestore), plus pembungkus Android (WebView) di folder `android/`.

## Struktur

| File / folder | Isi |
|---|---|
| `index.html`, `beranda.html` | Login & beranda |
| `ujian.html` | Halaman siswa mengerjakan ujian (anti-kecurangan, token sesi, KaTeX) |
| `guru.html`, `sesi.html`, `monitor.html`, `admin.html` | Panel guru/admin: bank soal, kelola sesi ujian, pengawasan langsung |
| `wali.html`, `latihan.html` | Panel wali kelas & latihan soal |
| `umum.js` | Fungsi bersama (bilah atas, dialog konfirmasi, notifikasi, render rumus) |
| `kartu.js`, `rumus.js` | Cetak kartu peserta (QR/barcode) & utilitas rumus/export |
| `sw.js` + `manifest.webmanifest` | PWA: install ke HP, cache halaman untuk dibuka cepat/offline |
| `firestore.rules` | Aturan akses Firestore — bagian paling kritikal (lihat di bawah) |
| `android/` | Project Android (WebView) yang dirakit jadi APK oleh CI |
| `test/` | Test otomatis untuk `firestore.rules` |

Tidak ada proses build untuk web app-nya — semua file di root langsung disajikan apa adanya oleh GitHub Pages.

## Menjalankan & mengetes secara lokal

Perlu [Node.js](https://nodejs.org) (≥ 18) dan Java (untuk emulator Firestore saat test).

```bash
npm install        # sekali saja, memasang alat lint & test
npm audit            # cek dependensi lint/test dari lubang keamanan dikenal
npm run lint        # cek JS dari typo/variabel tak dikenal (ESLint)
npm run test:rules   # jalankan test firestore.rules di emulator lokal
npm test             # lint + test:rules
```

Untuk membuka web app-nya sendiri secara lokal, jalankan server statis apa saja dari root folder, misalnya `npx serve .`, lalu buka `http://localhost:3000`. Firebase (Auth/Firestore) yang dipakai tetap yang production, jadi hati-hati saat mencoba fitur yang menulis data (misalnya pakai akun uji coba, bukan akun sekolah asli).

### Kenapa ada test untuk `firestore.rules`?

`firestore.rules` adalah satu-satunya hal yang menjaga agar siswa tidak bisa mengisi nilai sendiri, mengintip token sesi ujian siswa lain, atau menurunkan jumlah pelanggarannya sendiri — semuanya diatur lewat kode, tidak lewat UI. `test/*.test.js` mensimulasikan percobaan semacam itu dan memastikan Firestore menolaknya, memakai [`@firebase/rules-unit-testing`](https://firebase.google.com/docs/rules/unit-tests) + emulator lokal (tidak menyentuh data production). Kalau menambah/mengubah aturan di `firestore.rules`, tambahkan juga test-nya di `test/`.

## Otomasi (GitHub Actions)

- **`.github/workflows/ci.yml`** — jalan di setiap push & pull request: cek `npm audit`, lint JS, lalu test `firestore.rules` di emulator. Kalau ini merah, berarti ada aturan keamanan yang kebuka atau kode JS error.
- **`.github/workflows/apk.yml`** — jalan saat ada push ke `main` yang menyentuh folder `android/`: merakit APK dan menerbitkannya sebagai [GitHub Release bertag `android-latest`](https://github.com/limatest-id/limatest-id.github.io/releases/tag/android-latest) (bukan di-commit ke `unduh/`, supaya git history tidak terus menggelembung tiap build). Link unduh aplikasi di `index.html`, `ujian.html`, dan `manifest.webmanifest` mengarah ke tag ini.
- **`.github/dependabot.yml`** — tiap minggu otomatis buka pull request kalau ada dependensi (npm, Gradle di `android/`, atau GitHub Actions) yang punya versi baru/ketahuan ada lubang keamanan.

Disarankan mengaktifkan *branch protection* di Settings → Branches untuk `main` agar `ci.yml` wajib hijau sebelum pull request bisa digabung — ini tidak bisa diatur lewat file, harus lewat pengaturan repo di GitHub.

## Deploy

Situs ini disajikan langsung oleh GitHub Pages dari branch `main` (tanpa build step) — begitu sebuah perubahan masuk ke `main`, situsnya ikut berubah. Karena itu, lebih aman mengerjakan perubahan di branch lain dan membuka pull request dulu daripada commit langsung ke `main`.
