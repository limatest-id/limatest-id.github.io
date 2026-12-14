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

async function siapkanPenugasan() {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/guru1"), { peran: "guru", aktif: true, mapel: ["Informatika"] });
    await setDoc(doc(db, "users/guru2"), { peran: "guru", aktif: true, mapel: ["Informatika"] });
    await setDoc(doc(db, "pengaturan/penugasanAktif"), { periodeId: "2627_GANJIL_001" });
    await setDoc(doc(db, "otorisasiPenugasan/2627_GANJIL_001__guru1"), {
      periodeId: "2627_GANJIL_001",
      guruUid: "guru1",
      mapelKelas: { Informatika: ["9A"] }
    });
  });
}

const sesiBaru = (dibuatOleh, kelas=["9A"], mapel="Informatika") => ({
  dibuatOleh, mapel, kelas, status: "menyiapkan",
  jadwalMulai: new Date(Date.now() + 60_000),
  jadwalSelesai: new Date(Date.now() + 3_600_000)
});

test("guru hanya dapat membuat sesi untuk kelas yang tercantum pada penugasan periode aktif", async () => {
  await siapkanPenugasan();
  const db = testEnv.authenticatedContext("guru1").firestore();
  await assertSucceeds(setDoc(doc(db, "sesi/s1"), sesiBaru("guru1", ["9A"])));
  await assertFails(setDoc(doc(db, "sesi/s2"), sesiBaru("guru1", ["9B"])));
  await assertFails(setDoc(doc(db, "sesi/s3"), sesiBaru("guru1", ["9A"], "Matematika")));
});

test("sesi hanya dapat dikelola pembuatnya, bukan rekan satu mata pelajaran", async () => {
  await siapkanPenugasan();
  const owner = testEnv.authenticatedContext("guru1").firestore();
  const colleague = testEnv.authenticatedContext("guru2").firestore();
  await assertSucceeds(setDoc(doc(owner, "sesi/s1"), sesiBaru("guru1")));
  await assertSucceeds(setDoc(doc(owner, "sesi/s1/paket/soal"), { pg: [] }));
  await assertFails(updateDoc(doc(colleague, "sesi/s1"), { status: "selesai" }));
  await assertFails(setDoc(doc(colleague, "sesi/s1/paket/tambahan"), { pg: [] }));
  await assertFails(getDoc(doc(colleague, "sesi/s1/paket/soal")));
});

test("sesi tidak dapat diaktifkan sebelum paket, token, dan snapshot kunci tersedia", async () => {
  await siapkanPenugasan();
  const owner = testEnv.authenticatedContext("guru1").firestore();
  const ref = doc(owner, "sesi/s1");
  await assertSucceeds(setDoc(ref, sesiBaru("guru1")));
  await assertFails(updateDoc(ref, { status: "aktif" }));
  await assertSucceeds(setDoc(doc(owner, "sesi/s1/paket/soal"), { pg: [] }));
  await assertSucceeds(setDoc(doc(owner, "sesi/s1/rahasia/token"), { token: "TOKEN-UJI" }));
  await assertSucceeds(setDoc(doc(owner, "sesi/s1/rahasia/kunci"), { kunci: ["A"], kataEssay: [] }));
  await assertSucceeds(updateDoc(ref, { status: "aktif" }));
});

test("akun guru nonaktif tidak dapat membaca profil, periode aktif, atau membuat sesi", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/guruMati"), { peran: "guru", aktif: false, mapel: ["Informatika"] });
    await setDoc(doc(db, "pengaturan/penugasanAktif"), { periodeId: "p1" });
    await setDoc(doc(db, "otorisasiPenugasan/p1__guruMati"), {
      periodeId: "p1", guruUid: "guruMati", mapelKelas: { Informatika: ["9A"] }
    });
  });
  const db = testEnv.authenticatedContext("guruMati").firestore();
  await assertFails(getDoc(doc(db, "users/guruMati")));
  await assertFails(getDoc(doc(db, "pengaturan/penugasanAktif")));
  await assertFails(setDoc(doc(db, "sesi/s1"), sesiBaru("guruMati")));
});
