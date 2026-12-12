// Test untuk bagian paling kritikal: integritas ujian (token sesi, anti-kecurangan,
// dan kunci nilai) di sesi/{sid}/peserta/{uid}. Lihat firestore.rules untuk aturan aslinya.
const { assertFails, assertSucceeds } = require("@firebase/rules-unit-testing");
const {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  Timestamp,
} = require("firebase/firestore");
const { buatTestEnv, seed } = require("./helpers");

let testEnv;
const MENIT = 60 * 1000;

beforeAll(async () => {
  testEnv = await buatTestEnv();
});

afterAll(async () => {
  await testEnv.cleanup();
});

afterEach(async () => {
  await testEnv.clearFirestore();
});

// Menyiapkan satu sesi ujian kelas 7A yang sedang berjalan, dengan token "RAHASIA123",
// siswa1 & siswa2 di kelas 7A, dan guru1.
async function siapkanSesiBerjalan(opsi = {}) {
  const sekarang = Date.now();
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/guru1"), { peran: "guru", mapel: ["Informatika"] });
    await setDoc(doc(db, "users/siswa1"), { peran: "siswa", kelas: "7A" });
    await setDoc(doc(db, "users/siswa2"), { peran: "siswa", kelas: "7A" });
    await setDoc(doc(db, "sesi/s1"), {
      status: opsi.status || "berjalan",
      dibuatOleh: "guru1",
      mapel: "Informatika",
      kelas: ["7A"],
      jadwalMulai: Timestamp.fromMillis(sekarang - 5 * MENIT),
      jadwalSelesai: Timestamp.fromMillis(sekarang + 30 * MENIT),
    });
    await setDoc(doc(db, "sesi/s1/rahasia/token"), { token: "RAHASIA123" });
  });
}

test("siswa bisa mulai ujian (create peserta) dengan token yang benar", async () => {
  await siapkanSesiBerjalan();
  const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
  await assertSucceeds(
    setDoc(doc(siswa1, "sesi/s1/peserta/siswa1"), {
      token: "RAHASIA123",
      status: "mengerjakan",
      pelanggaran: 0,
      jawaban: {},
    })
  );
});

test("siswa TIDAK bisa mulai ujian dengan token yang salah", async () => {
  await siapkanSesiBerjalan();
  const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
  await assertFails(
    setDoc(doc(siswa1, "sesi/s1/peserta/siswa1"), {
      token: "TOKEN-NGAWUR",
      status: "mengerjakan",
      pelanggaran: 0,
      jawaban: {},
    })
  );
});

test("siswa TIDAK bisa mendaftar atas nama siswa lain", async () => {
  await siapkanSesiBerjalan();
  const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
  await assertFails(
    setDoc(doc(siswa1, "sesi/s1/peserta/siswa2"), {
      token: "RAHASIA123",
      status: "mengerjakan",
      pelanggaran: 0,
      jawaban: {},
    })
  );
});

test("siswa TIDAK bisa membuat lembar jawaban dengan nilai sendiri (curang)", async () => {
  await siapkanSesiBerjalan();
  const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
  await assertFails(
    setDoc(doc(siswa1, "sesi/s1/peserta/siswa1"), {
      token: "RAHASIA123",
      status: "mengerjakan",
      pelanggaran: 0,
      jawaban: {},
      nilai: 100,
    })
  );
});

test("siswa kelas lain tidak bisa ikut sesi kelas 7A", async () => {
  await siapkanSesiBerjalan();
  await seed(testEnv, async (ctx) => {
    await setDoc(doc(ctx.firestore(), "users/siswa8B"), { peran: "siswa", kelas: "8B" });
  });
  const siswa8B = testEnv.authenticatedContext("siswa8B").firestore();
  await assertFails(
    setDoc(doc(siswa8B, "sesi/s1/peserta/siswa8B"), {
      token: "RAHASIA123",
      status: "mengerjakan",
      pelanggaran: 0,
      jawaban: {},
    })
  );
});

test("siswa tidak bisa mengisi ulang sesi yang sudah ditandai selesai", async () => {
  await siapkanSesiBerjalan({ status: "selesai" });
  const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
  await assertFails(
    setDoc(doc(siswa1, "sesi/s1/peserta/siswa1"), {
      token: "RAHASIA123",
      status: "mengerjakan",
      pelanggaran: 0,
      jawaban: {},
    })
  );
});

async function siapkanPesertaMengerjakan() {
  await siapkanSesiBerjalan();
  await seed(testEnv, async (ctx) => {
    await setDoc(doc(ctx.firestore(), "sesi/s1/peserta/siswa1"), {
      token: "RAHASIA123",
      status: "mengerjakan",
      pelanggaran: 0,
      jawaban: { "1": "A" },
    });
  });
}

test("siswa bisa update jawaban sendiri saat masih mengerjakan", async () => {
  await siapkanPesertaMengerjakan();
  const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
  await assertSucceeds(
    updateDoc(doc(siswa1, "sesi/s1/peserta/siswa1"), { jawaban: { "1": "B" } })
  );
});

test("siswa TIDAK bisa menurunkan jumlah pelanggaran (menghapus jejak kecurangan)", async () => {
  await siapkanPesertaMengerjakan();
  await seed(testEnv, async (ctx) => {
    await updateDoc(doc(ctx.firestore(), "sesi/s1/peserta/siswa1"), { pelanggaran: 2 });
  });
  const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
  await assertFails(
    updateDoc(doc(siswa1, "sesi/s1/peserta/siswa1"), { pelanggaran: 0 })
  );
});

test("siswa TIDAK bisa menulis nilai/skorEssay sendiri lewat update", async () => {
  await siapkanPesertaMengerjakan();
  const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
  await assertFails(
    updateDoc(doc(siswa1, "sesi/s1/peserta/siswa1"), { nilai: 100 })
  );
});

test("siswa TIDAK bisa mengubah jawaban lagi setelah dikunci (status selesai)", async () => {
  await siapkanPesertaMengerjakan();
  await seed(testEnv, async (ctx) => {
    await updateDoc(doc(ctx.firestore(), "sesi/s1/peserta/siswa1"), { status: "selesai" });
  });
  const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
  await assertFails(
    updateDoc(doc(siswa1, "sesi/s1/peserta/siswa1"), { jawaban: { "1": "C" } })
  );
});

test("setelah tahap essay dimulai, jawaban PG terkunci dan tidak bisa balik ke tahap mengerjakan", async () => {
  await siapkanPesertaMengerjakan();
  await seed(testEnv, async (ctx) => {
    await updateDoc(doc(ctx.firestore(), "sesi/s1/peserta/siswa1"), { status: "essay" });
  });
  const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
  // Tidak bisa ubah jawaban PG lagi saat tahap essay.
  await assertFails(
    updateDoc(doc(siswa1, "sesi/s1/peserta/siswa1"), { jawaban: { "1": "Z" } })
  );
  // Tidak bisa pura-pura kembali ke tahap "mengerjakan" untuk membuka kunci PG.
  await assertFails(
    updateDoc(doc(siswa1, "sesi/s1/peserta/siswa1"), { status: "mengerjakan" })
  );
  // Tapi masih boleh mengisi jawaban essay.
  await assertSucceeds(
    updateDoc(doc(siswa1, "sesi/s1/peserta/siswa1"), { jawabanEssay: { "1": "jawaban essay" } })
  );
});

test("urutanSoal hanya bisa diisi sekali, tidak bisa diubah setelahnya", async () => {
  await siapkanPesertaMengerjakan();
  const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
  await assertSucceeds(
    updateDoc(doc(siswa1, "sesi/s1/peserta/siswa1"), { urutanSoal: [3, 1, 2] })
  );
  await assertFails(
    updateDoc(doc(siswa1, "sesi/s1/peserta/siswa1"), { urutanSoal: [1, 2, 3] })
  );
});

test("guru bisa membaca & menulis nilai peserta", async () => {
  await siapkanPesertaMengerjakan();
  const guru1 = testEnv.authenticatedContext("guru1").firestore();
  await assertSucceeds(
    updateDoc(doc(guru1, "sesi/s1/peserta/siswa1"), { status: "selesai", nilai: 90 })
  );
});

test("siswa lain tidak bisa membaca lembar jawaban milik siswa1", async () => {
  await siapkanPesertaMengerjakan();
  const siswa2 = testEnv.authenticatedContext("siswa2").firestore();
  await assertFails(getDoc(doc(siswa2, "sesi/s1/peserta/siswa1")));
});

test("token sesi di sesi/{sid}/rahasia hanya bisa dibaca guru, bukan siswa", async () => {
  await siapkanSesiBerjalan();
  const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
  await assertFails(getDoc(doc(siswa1, "sesi/s1/rahasia/token")));
  const guru1 = testEnv.authenticatedContext("guru1").firestore();
  await assertSucceeds(getDoc(doc(guru1, "sesi/s1/rahasia/token")));
});

test("siswa hanya bisa baca paket soal setelah terdaftar sebagai peserta", async () => {
  await siapkanSesiBerjalan();
  await seed(testEnv, async (ctx) => {
    await setDoc(doc(ctx.firestore(), "sesi/s1/paket/soal1"), { pertanyaan: "1+1=?" });
  });
  const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
  // Belum terdaftar (belum create peserta) -> belum boleh baca paket soal.
  await assertFails(getDoc(doc(siswa1, "sesi/s1/paket/soal1")));
  await seed(testEnv, async (ctx) => {
    await setDoc(doc(ctx.firestore(), "sesi/s1/peserta/siswa1"), {
      token: "RAHASIA123",
      status: "mengerjakan",
      pelanggaran: 0,
    });
  });
  await assertSucceeds(getDoc(doc(siswa1, "sesi/s1/paket/soal1")));
});
