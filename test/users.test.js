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

test("siswa bisa baca profil sendiri, tidak bisa baca profil siswa lain", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/siswa1"), { peran: "siswa", kelas: "7A" });
    await setDoc(doc(db, "users/siswa2"), { peran: "siswa", kelas: "7A" });
  });
  const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
  await assertSucceeds(getDoc(doc(siswa1, "users/siswa1")));
  await assertFails(getDoc(doc(siswa1, "users/siswa2")));
});

test("guru bisa baca profil siswa manapun", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/guru1"), { peran: "guru" });
    await setDoc(doc(db, "users/siswa1"), { peran: "siswa", kelas: "7A" });
  });
  const guru1 = testEnv.authenticatedContext("guru1").firestore();
  await assertSucceeds(getDoc(doc(guru1, "users/siswa1")));
});

test("pengguna biasa tidak bisa bikin akun sendiri jadi admin (eskalasi peran)", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/siswa1"), { peran: "siswa", kelas: "7A" });
  });
  const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
  await assertFails(updateDoc(doc(siswa1, "users/siswa1"), { peran: "admin" }));
});

test("pemilik akun boleh mengubah perangkatAktif & terakhirAktif miliknya sendiri", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/siswa1"), { peran: "siswa", kelas: "7A", perangkatAktif: "" });
  });
  const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
  await assertSucceeds(
    updateDoc(doc(siswa1, "users/siswa1"), { perangkatAktif: "hp-A", terakhirAktif: new Date() })
  );
});

test("siswa tidak bisa menghapus akun (termasuk akun sendiri)", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/siswa1"), { peran: "siswa", kelas: "7A" });
  });
  const { deleteDoc } = require("firebase/firestore");
  const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
  await assertFails(deleteDoc(doc(siswa1, "users/siswa1")));
});

test("pengguna yang belum login tidak bisa baca apapun di users", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/siswa1"), { peran: "siswa", kelas: "7A" });
  });
  const anon = testEnv.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(anon, "users/siswa1")));
});
