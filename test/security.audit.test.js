// Regresi keamanan tambahan untuk temuan audit Firestore.
// Tes di file ini menyatakan perilaku yang diharapkan setelah hardening.
// Regresi untuk aturan yang telah diperketat di branch audit; jalankan di emulator sebelum review.

const { assertFails, assertSucceeds } = require("@firebase/rules-unit-testing");
const { doc, getDoc, setDoc, updateDoc } = require("firebase/firestore");
const { buatTestEnv, seed } = require("./helpers");

let testEnv;

beforeAll(async () => {
  testEnv = await buatTestEnv();
});

afterAll(async () => {
  await testEnv.cleanup();
});

afterEach(async () => {
  await testEnv.clearFirestore();
});

async function siapkanPeserta() {
  const sekarang = Date.now();
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/siswa1"), {
      peran: "siswa",
      nama: "Siswa Satu",
      nisn: "001",
      kelas: "7A",
    });
    await setDoc(doc(db, "sesi/s1"), {
      status: "berjalan",
      kelas: ["7A"],
      batasPelanggaran: 3,
      jadwalMulai: new Date(sekarang - 5 * 60 * 1000),
      jadwalSelesai: new Date(sekarang + 30 * 60 * 1000),
    });
    await setDoc(doc(db, "sesi/s1/rahasia/token"), { token: "TOKEN-UJI" });
    await setDoc(doc(db, "sesi/s1/peserta/siswa1"), {
      nama: "Siswa Satu",
      nisn: "001",
      kelas: "7A",
      token: "TOKEN-UJI",
      status: "mengerjakan",
      pelanggaran: 0,
      jawaban: { "1": "A" },
      ragu: [],
      perangkat: "device-1",
    });
  });
}

describe("audit: pembatasan field dokumen peserta", () => {
  test("siswa tidak boleh menyisipkan field di luar skema peserta melalui update", async () => {
    await siapkanPeserta();
    const siswa = testEnv.authenticatedContext("siswa1").firestore();

    // Field ini bukan bagian dari alur jawaban siswa. Rules seharusnya memakai
    // allowlist field yang boleh berubah, bukan hanya daftar field terlarang.
    await assertFails(
      updateDoc(doc(siswa, "sesi/s1/peserta/siswa1"), {
        aksesKhusus: true,
      })
    );
  });

  test("siswa tidak boleh menyisipkan field di luar skema saat membuat peserta", async () => {
    const sekarang = Date.now();
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/siswa1"), { peran: "siswa", nama: "Siswa Satu", nisn: "001", kelas: "7A" });
      await setDoc(doc(db, "sesi/s1"), {
        status: "berjalan",
        kelas: ["7A"],
        jadwalMulai: new Date(sekarang - 5 * 60 * 1000),
        jadwalSelesai: new Date(sekarang + 30 * 60 * 1000),
      });
      await setDoc(doc(db, "sesi/s1/rahasia/token"), { token: "TOKEN-UJI" });
    });
    const siswa = testEnv.authenticatedContext("siswa1").firestore();

    await assertFails(
      setDoc(doc(siswa, "sesi/s1/peserta/siswa1"), {
        nama: "Siswa Satu",
        nisn: "001",
        kelas: "7A",
        token: "TOKEN-UJI",
        status: "mengerjakan",
        pelanggaran: 0,
        jawaban: {},
        ragu: [],
        perangkat: "device-1",
        aksesKhusus: true,
      })
    );
  });

  test("hanya pembuat sesi yang dapat membaca lembar peserta; rekan satu mapel ditolak", async () => {
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/guru1"), { peran: "guru", mapel: ["Informatika"] });
      await setDoc(doc(db, "users/guru2"), { peran: "guru", mapel: ["Matematika"] });
      await setDoc(doc(db, "users/guru3"), { peran: "guru", mapel: ["Informatika"] });
      await setDoc(doc(db, "sesi/s1"), {
        dibuatOleh: "guru1", mapel: "Informatika", kelas: ["7A"],
        status: "berjalan"
      });
      await setDoc(doc(db, "sesi/s1/peserta/siswa1"), { nama: "Siswa Satu" });
    });
    const guruPemilik = testEnv.authenticatedContext("guru1").firestore();
    const guruMapelSama = testEnv.authenticatedContext("guru3").firestore();
    const guruMapelLain = testEnv.authenticatedContext("guru2").firestore();
    const path = "sesi/s1/peserta/siswa1";
    await assertSucceeds(getDoc(doc(guruPemilik, path)));
    await assertFails(getDoc(doc(guruMapelSama, path)));
    await assertFails(getDoc(doc(guruMapelLain, path)));
  });

  test("siswa tetap boleh memperbarui jawaban dan penanda ragu yang sah", async () => {
    await siapkanPeserta();
    const siswa = testEnv.authenticatedContext("siswa1").firestore();
    await assertSucceeds(updateDoc(doc(siswa, "sesi/s1/peserta/siswa1"), {
      jawaban: { "1": "B" },
      ragu: [1],
    }));
  });

  test("siswa tidak boleh mengubah identitas atau menyisipkan field tambahan", async () => {
    await siapkanPeserta();
    const siswa = testEnv.authenticatedContext("siswa1").firestore();
    await assertFails(updateDoc(doc(siswa, "sesi/s1/peserta/siswa1"), { kelas: "8A" }));
    await assertFails(updateDoc(doc(siswa, "sesi/s1/peserta/siswa1"), { aksesKhusus: true }));
  });
});


describe("audit: integritas kepemilikan sesi dan relasi hasil", () => {
  test("guru boleh mengubah konfigurasi sesi tetapi tidak boleh memindahkan pembuat atau mapel", async () => {
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/guru1"), { peran: "guru", mapel: ["Informatika"] });
      await setDoc(doc(db, "users/guru2"), { peran: "guru", mapel: ["Matematika"] });
      await setDoc(doc(db, "sesi/s1"), {
        dibuatOleh: "guru1", mapel: "Informatika", status: "berjalan", kelas: ["7A"]
      });
    });
    const guru = testEnv.authenticatedContext("guru1").firestore();
    const sesi = doc(guru, "sesi/s1");
    await assertSucceeds(updateDoc(sesi, { status: "selesai" }));
    await assertFails(updateDoc(sesi, { dibuatOleh: "guru2" }));
    await assertFails(updateDoc(sesi, { mapel: "Matematika" }));
  });

  test("guru tidak boleh mengubah relasi hasil ke sesi atau siswa", async () => {
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/guru1"), { peran: "guru", mapel: ["Informatika"] });
      await setDoc(doc(db, "sesi/s1"), {
        dibuatOleh: "guru1", mapel: "Informatika", status: "selesai", kelas: ["7A"]
      });
      await setDoc(doc(db, "hasil/h1"), { sesi: "s1", uid: "siswa1", nilai: 80, terbuka: false });
    });
    const guru = testEnv.authenticatedContext("guru1").firestore();
    const hasil = doc(guru, "hasil/h1");
    await assertSucceeds(updateDoc(hasil, { nilai: 90 }));
    await assertFails(updateDoc(hasil, { sesi: "sesi-lain" }));
    await assertFails(updateDoc(hasil, { uid: "siswa-lain" }));
  });

  test("admin tetap dapat melakukan koreksi administratif pada identitas sesi dan relasi hasil", async () => {
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/admin1"), { peran: "admin" });
      await setDoc(doc(db, "sesi/s1"), {
        dibuatOleh: "guru1", mapel: "Informatika", status: "selesai", kelas: ["7A"]
      });
      await setDoc(doc(db, "hasil/h1"), { sesi: "s1", uid: "siswa1", nilai: 80, terbuka: false });
    });
    const admin = testEnv.authenticatedContext("admin1").firestore();
    await assertSucceeds(updateDoc(doc(admin, "sesi/s1"), { dibuatOleh: "guru2", mapel: "Matematika" }));
    await assertSucceeds(updateDoc(doc(admin, "hasil/h1"), { sesi: "sesi-lain", uid: "siswa-lain" }));
  });
});

describe("audit: hak Admin Pembantu", () => {
  test("Admin Pembantu hanya mendapat akses bank soal sesuai mapelnya, bukan bypass ADMIN", async () => {
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/helper1"), { peran: "admin_pembantu", mapel: ["Informatika"] });
      await setDoc(doc(db, "bankSoal/if"), { pembuat: "guru1", mapel: "Informatika", jenis: "PTS", kolaborator: [] });
      await setDoc(doc(db, "bankSoal/mat"), { pembuat: "guru2", mapel: "Matematika", jenis: "PTS", kolaborator: [] });
    });
    const helper = testEnv.authenticatedContext("helper1").firestore();
    await assertSucceeds(getDoc(doc(helper, "bankSoal/if")));
    await assertFails(getDoc(doc(helper, "bankSoal/mat")));
  });
});


describe("audit: paket acak per siswa", () => {
  test("siswa hanya dapat membaca paket soalnya sendiri dan gambar yang dipakai paketnya", async () => {
    const sekarang = Date.now();
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/siswa1"), { peran: "siswa", nama: "Siswa Satu", nisn: "001", kelas: "7A", aktif: true });
      await setDoc(doc(db, "users/siswa2"), { peran: "siswa", nama: "Siswa Dua", nisn: "002", kelas: "7A", aktif: true });
      await setDoc(doc(db, "users/guru1"), { peran: "guru", aktif: true, mapel: ["Informatika"] });
      await setDoc(doc(db, "sesi/s1"), {
        dibuatOleh: "guru1", mapel: "Informatika", status: "aktif", versiPaket: 2,
        kelas: ["7A"], jadwalMulai: new Date(sekarang - 60_000),
        jadwalSelesai: new Date(sekarang + 30 * 60_000)
      });
      await setDoc(doc(db, "sesi/s1/peserta/siswa1"), { nama: "Siswa Satu", kelas: "7A", status: "mengerjakan" });
      await setDoc(doc(db, "sesi/s1/peserta/siswa2"), { nama: "Siswa Dua", kelas: "7A", status: "mengerjakan" });
      await setDoc(doc(db, "sesi/s1/paket/pg_0"), { pg: [{ q: "Soal pool rahasia" }] });
      await setDoc(doc(db, "sesi/s1/paket/im_0_g1"), { data: "gambar-yang-dipakai" });
      await setDoc(doc(db, "sesi/s1/paket/im_0_g2"), { data: "gambar-paket-lain" });
      await setDoc(doc(db, "sesi/s1/paketPeserta/siswa1"), {
        versi: 2, urutanSoal: [3], urutanEssay: [], urutanOpsi: ["0,1,2,3"],
        imgIds: ["im_0_g1"]
      });
      await setDoc(doc(db, "sesi/s1/paketPeserta/siswa2"), {
        versi: 2, urutanSoal: [7], urutanEssay: [], urutanOpsi: ["0,1,2,3"],
        imgIds: ["im_0_g2"]
      });
      await setDoc(doc(db, "sesi/s1/paketPeserta/siswa1/soal/pg"), { pg: [{ q: "Soal khusus siswa satu" }], wacana: [] });
      await setDoc(doc(db, "sesi/s1/paketPeserta/siswa1/soal/essay"), { essay: [] });
    });

    const siswa = testEnv.authenticatedContext("siswa1").firestore();
    const guru = testEnv.authenticatedContext("guru1").firestore();
    await assertSucceeds(getDoc(doc(siswa, "sesi/s1/paketPeserta/siswa1")));
    await assertSucceeds(getDoc(doc(siswa, "sesi/s1/paketPeserta/siswa1/soal/pg")));
    await assertSucceeds(getDoc(doc(siswa, "sesi/s1/paket/im_0_g1")));
    await assertFails(getDoc(doc(siswa, "sesi/s1/paketPeserta/siswa2")));
    await assertFails(getDoc(doc(siswa, "sesi/s1/paket/pg_0")));
    await assertFails(getDoc(doc(siswa, "sesi/s1/paket/im_0_g2")));
    await assertSucceeds(getDoc(doc(guru, "sesi/s1/paket/pg_0")));
    await assertSucceeds(getDoc(doc(guru, "sesi/s1/paketPeserta/siswa2")));
  });
});


describe("audit: bank soal mengikuti penugasan aktif", () => {
  test("guru dapat membaca bank mapel yang ditugaskan meski profil mapel belum disinkronkan", async () => {
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/guru1"), { peran: "guru", aktif: true, mapel: [] });
      await setDoc(doc(db, "users/pemilik"), { peran: "guru", aktif: true, mapel: ["Matematika"] });
      await setDoc(doc(db, "pengaturan/penugasanAktif"), { periodeId: "2627_GANJIL_001" });
      await setDoc(doc(db, "otorisasiPenugasan/2627_GANJIL_001__guru1"), {
        periodeId: "2627_GANJIL_001", guruUid: "guru1",
        mapelKelas: { Informatika: ["9A"] }
      });
      await setDoc(doc(db, "bankSoal/bankInformatika"), {
        pembuat: "pemilik", kolaborator: [], mapel: "Informatika", jenjang: "9", jenis: "PTS"
      });
      await setDoc(doc(db, "bankSoal/bankMatematika"), {
        pembuat: "pemilik", kolaborator: [], mapel: "Matematika", jenjang: "9", jenis: "PTS"
      });
      await setDoc(doc(db, "kunciJawaban/bankInformatika"), { kunci: [0], kataEssay: [] });
    });
    const guru = testEnv.authenticatedContext("guru1").firestore();
    await assertSucceeds(getDoc(doc(guru, "bankSoal/bankInformatika")));
    await assertSucceeds(getDoc(doc(guru, "kunciJawaban/bankInformatika")));
    await assertFails(updateDoc(doc(guru, "bankSoal/bankInformatika"), { judul: "Diubah tanpa izin" }));
    await assertFails(getDoc(doc(guru, "bankSoal/bankMatematika")));
  });
});
