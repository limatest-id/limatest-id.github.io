// Test untuk aturan lain yang masih berpengaruh ke privasi data siswa:
// hasil ujian, bank soal, foto siswa, dan log pelanggaran.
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

describe("hasil ujian", () => {
  test("siswa belum bisa lihat hasil sebelum guru membukanya (terbuka=false)", async () => {
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/siswa1"), { peran: "siswa", kelas: "7A" });
      await setDoc(doc(db, "hasil/h1"), { uid: "siswa1", nilai: 90, terbuka: false });
    });
    const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
    await assertFails(getDoc(doc(siswa1, "hasil/h1")));
  });

  test("siswa bisa lihat hasil miliknya sendiri setelah dibuka guru", async () => {
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/siswa1"), { peran: "siswa", kelas: "7A" });
      await setDoc(doc(db, "hasil/h1"), { uid: "siswa1", nilai: 90, terbuka: true });
    });
    const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
    await assertSucceeds(getDoc(doc(siswa1, "hasil/h1")));
  });

  test("siswa tidak bisa lihat hasil milik siswa lain walau sudah terbuka", async () => {
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/siswa1"), { peran: "siswa", kelas: "7A" });
      await setDoc(doc(db, "users/siswa2"), { peran: "siswa", kelas: "7A" });
      await setDoc(doc(db, "hasil/h1"), { uid: "siswa1", nilai: 90, terbuka: true });
    });
    const siswa2 = testEnv.authenticatedContext("siswa2").firestore();
    await assertFails(getDoc(doc(siswa2, "hasil/h1")));
  });

  test("siswa sama sekali tidak boleh menulis dokumen hasil", async () => {
    await seed(testEnv, async (ctx) => {
      await setDoc(doc(ctx.firestore(), "users/siswa1"), { peran: "siswa", kelas: "7A" });
    });
    const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
    await assertFails(setDoc(doc(siswa1, "hasil/h2"), { uid: "siswa1", nilai: 100, terbuka: true }));
  });
});

describe("bank soal & kunci jawaban", () => {
  test("siswa tidak bisa membaca bank soal atau kunci jawaban", async () => {
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/siswa1"), { peran: "siswa", kelas: "7A" });
      await setDoc(doc(db, "bankSoal/b1"), { pertanyaan: "..." });
      await setDoc(doc(db, "kunciJawaban/b1"), { jawaban: "A" });
    });
    const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
    await assertFails(getDoc(doc(siswa1, "bankSoal/b1")));
    await assertFails(getDoc(doc(siswa1, "kunciJawaban/b1")));
  });

  test("guru bisa membaca & menulis bank soal dan kunci jawaban", async () => {
    await seed(testEnv, async (ctx) => {
      await setDoc(doc(ctx.firestore(), "users/guru1"), { peran: "guru" });
    });
    const guru1 = testEnv.authenticatedContext("guru1").firestore();
    await assertSucceeds(setDoc(doc(guru1, "bankSoal/b1"), { pertanyaan: "..." }));
    await assertSucceeds(setDoc(doc(guru1, "kunciJawaban/b1"), { jawaban: "A" }));
  });
});

describe("foto siswa", () => {
  const TA = (() => {
    const bulan = new Date().getMonth() + 1; // 1-12
    const tahun = new Date().getFullYear();
    return bulan >= 7 ? `${tahun}/${tahun + 1}` : `${tahun - 1}/${tahun}`;
  })();

  test("siswa bisa mengunggah pas foto sendiri untuk tahun ajaran berjalan", async () => {
    await seed(testEnv, async (ctx) => {
      await setDoc(doc(ctx.firestore(), "users/siswa1"), { peran: "siswa", kelas: "7A" });
    });
    const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
    await assertSucceeds(
      setDoc(doc(siswa1, "fotoSiswa/siswa1"), { data: "xx", ta: TA, diperbarui: Date.now() })
    );
  });

  test("siswa tidak bisa unggah ulang foto di tahun ajaran yang sama (sekali per tahun)", async () => {
    await seed(testEnv, async (ctx) => {
      await setDoc(doc(ctx.firestore(), "users/siswa1"), { peran: "siswa", kelas: "7A" });
      await setDoc(doc(ctx.firestore(), "fotoSiswa/siswa1"), { data: "xx", ta: TA, diperbarui: 1 });
    });
    const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
    await assertFails(
      setDoc(doc(siswa1, "fotoSiswa/siswa1"), { data: "yy", ta: TA, diperbarui: Date.now() })
    );
  });

  test("siswa tidak bisa mengunggah foto untuk akun siswa lain", async () => {
    await seed(testEnv, async (ctx) => {
      await setDoc(doc(ctx.firestore(), "users/siswa1"), { peran: "siswa", kelas: "7A" });
      await setDoc(doc(ctx.firestore(), "users/siswa2"), { peran: "siswa", kelas: "7A" });
    });
    const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
    await assertFails(
      setDoc(doc(siswa1, "fotoSiswa/siswa2"), { data: "xx", ta: TA, diperbarui: Date.now() })
    );
  });

  test("wali kelas yang sesuai bisa membaca foto siswanya, guru lain tidak", async () => {
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/siswa1"), { peran: "siswa", kelas: "7A" });
      await setDoc(doc(db, "users/wali7A"), { peran: "guru", waliKelas: "7A" });
      await setDoc(doc(db, "users/guruLain"), { peran: "guru", waliKelas: "8B" });
      await setDoc(doc(db, "fotoSiswa/siswa1"), { data: "xx", ta: TA, diperbarui: 1 });
    });
    const wali7A = testEnv.authenticatedContext("wali7A").firestore();
    await assertSucceeds(getDoc(doc(wali7A, "fotoSiswa/siswa1")));
    const guruLain = testEnv.authenticatedContext("guruLain").firestore();
    await assertFails(getDoc(doc(guruLain, "fotoSiswa/siswa1")));
  });
});

describe("log pelanggaran", () => {
  test("siswa bisa membuat log pelanggaran atas nama sendiri, tapi tidak bisa membacanya", async () => {
    await seed(testEnv, async (ctx) => {
      await setDoc(doc(ctx.firestore(), "users/siswa1"), { peran: "siswa", kelas: "7A" });
    });
    const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
    await assertSucceeds(setDoc(doc(siswa1, "logPelanggaran/l1"), { uid: "siswa1", jenis: "tab-pindah" }));
    await assertFails(getDoc(doc(siswa1, "logPelanggaran/l1")));
  });

  test("siswa tidak bisa membuat log pelanggaran atas nama siswa lain", async () => {
    await seed(testEnv, async (ctx) => {
      await setDoc(doc(ctx.firestore(), "users/siswa1"), { peran: "siswa", kelas: "7A" });
    });
    const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
    await assertFails(setDoc(doc(siswa1, "logPelanggaran/l2"), { uid: "siswa2", jenis: "tab-pindah" }));
  });

  test("guru bisa membaca log pelanggaran", async () => {
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/guru1"), { peran: "guru" });
      await setDoc(doc(db, "logPelanggaran/l1"), { uid: "siswa1", jenis: "tab-pindah" });
    });
    const guru1 = testEnv.authenticatedContext("guru1").firestore();
    await assertSucceeds(getDoc(doc(guru1, "logPelanggaran/l1")));
  });
});

describe("jadwal pengawas", () => {
  const jadwal = { tanggal: "2026-12-14", daftar: [{ sesi: 1, jam: "07.30", ruang: "R01", uid: "guru1", nip: "1", nama: "Guru Satu" }] };

  test("guru bisa membaca jadwal pengawas, tapi tidak bisa mengubahnya", async () => {
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/guru1"), { peran: "guru" });
      await setDoc(doc(db, "jadwalPengawas/2026-12-14"), jadwal);
    });
    const guru1 = testEnv.authenticatedContext("guru1").firestore();
    await assertSucceeds(getDoc(doc(guru1, "jadwalPengawas/2026-12-14")));
    await assertFails(setDoc(doc(guru1, "jadwalPengawas/2026-12-14"), { ...jadwal, daftar: [] }));
    await assertFails(setDoc(doc(guru1, "jadwalPengawas/2026-12-15"), jadwal));
  });

  test("admin bisa menulis jadwal pengawas", async () => {
    await seed(testEnv, async (ctx) => {
      await setDoc(doc(ctx.firestore(), "users/admin1"), { peran: "admin" });
    });
    const admin1 = testEnv.authenticatedContext("admin1").firestore();
    await assertSucceeds(setDoc(doc(admin1, "jadwalPengawas/2026-12-14"), jadwal));
  });

  test("siswa tidak bisa membaca atau menulis jadwal pengawas", async () => {
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/siswa1"), { peran: "siswa", kelas: "7A" });
      await setDoc(doc(db, "jadwalPengawas/2026-12-14"), jadwal);
    });
    const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
    await assertFails(getDoc(doc(siswa1, "jadwalPengawas/2026-12-14")));
    await assertFails(setDoc(doc(siswa1, "jadwalPengawas/2026-12-14"), jadwal));
  });
});
