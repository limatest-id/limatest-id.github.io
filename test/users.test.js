const { assertFails, assertSucceeds } = require("@firebase/rules-unit-testing");
const { doc, getDoc, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp } = require("firebase/firestore");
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

test("admin_pembantu mendapat akses dasar guru tetapi tidak bisa mengubah role atau pengaturan inti", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/helper1"), { peran: "admin_pembantu", mapel: ["Informatika"] });
    await setDoc(doc(db, "users/guru2"), { peran: "guru" });
    await setDoc(doc(db, "pengaturan/inti"), { nama: "Sekolah" });
  });
  const helper = testEnv.authenticatedContext("helper1").firestore();
  await assertSucceeds(getDoc(doc(helper, "users/guru2")));
  await assertFails(updateDoc(doc(helper, "users/guru2"), { peran: "admin" }));
  await assertFails(getDoc(doc(helper, "pengaturan/inti")));
});

test("ADMIN dapat mengangkat guru menjadi admin_pembantu dengan audit dalam satu batch", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/admin1"), { peran: "admin" });
    await setDoc(doc(db, "users/guru1"), { peran: "guru", nama: "Guru Satu" });
  });
  const db = testEnv.authenticatedContext("admin1").firestore();
  const batch = writeBatch(db);
  batch.update(doc(db, "users/guru1"), { peran: "admin_pembantu", auditPeranId: "audit1" });
  batch.set(doc(db, "auditPeran/audit1"), {
    targetUid: "guru1", dari: "guru", ke: "admin_pembantu",
    olehUid: "admin1", waktu: serverTimestamp()
  });
  await assertSucceeds(batch.commit());
});

test("ADMIN dapat mempromosikan Admin Pembantu menjadi ADMIN dengan audit", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/admin1"), { peran: "admin" });
    await setDoc(doc(db, "users/helper1"), { peran: "admin_pembantu" });
  });
  const db = testEnv.authenticatedContext("admin1").firestore();
  const batch = writeBatch(db);
  batch.update(doc(db, "users/helper1"), { peran: "admin", auditPeranId: "audit2" });
  batch.set(doc(db, "auditPeran/audit2"), {
    targetUid: "helper1", dari: "admin_pembantu", ke: "admin",
    olehUid: "admin1", alasan: "Dibutuhkan untuk pengelolaan sistem dan keamanan ujian.",
    waktu: serverTimestamp()
  });
  await assertSucceeds(batch.commit());
});
test("ADMIN tidak dapat mempromosikan Admin Pembantu menjadi ADMIN tanpa alasan tertulis", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/admin1"), { peran: "admin" });
    await setDoc(doc(db, "users/helper1"), { peran: "admin_pembantu" });
  });
  const db = testEnv.authenticatedContext("admin1").firestore();
  const batch = writeBatch(db);
  batch.update(doc(db, "users/helper1"), { peran: "admin", auditPeranId: "audit3" });
  batch.set(doc(db, "auditPeran/audit3"), {
    targetUid: "helper1", dari: "admin_pembantu", ke: "admin",
    olehUid: "admin1", waktu: serverTimestamp()
  });
  await assertFails(batch.commit());
});


test("ADMIN tidak dapat menurunkan akun ADMIN melalui klien", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/admin1"), { peran: "admin" });
    await setDoc(doc(db, "users/admin2"), { peran: "admin" });
  });
  const db = testEnv.authenticatedContext("admin1").firestore();
  await assertFails(updateDoc(doc(db, "users/admin2"), { peran: "guru" }));
});

test("perubahan role tanpa catatan audit ditolak", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/admin1"), { peran: "admin" });
    await setDoc(doc(db, "users/guru1"), { peran: "guru" });
  });
  const db = testEnv.authenticatedContext("admin1").firestore();
  await assertFails(updateDoc(doc(db, "users/guru1"), { peran: "admin_pembantu" }));
});

test("akun ADMIN tidak dapat dinonaktifkan atau dihapus melalui klien", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/admin1"), { peran: "admin", aktif: true });
    await setDoc(doc(db, "users/admin2"), { peran: "admin", aktif: true });
  });
  const db = testEnv.authenticatedContext("admin1").firestore();
  await assertFails(updateDoc(doc(db, "users/admin2"), { aktif: false }));
  await assertFails(deleteDoc(doc(db, "users/admin2")));
});
