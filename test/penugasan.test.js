const { assertFails, assertSucceeds } = require("@firebase/rules-unit-testing");
const { doc, getDoc, setDoc, writeBatch, serverTimestamp } = require("firebase/firestore");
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

test("ADMIN dapat membuat periode penugasan, guru tidak dapat membaca atau mengubahnya", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/admin1"), { peran: "admin", aktif: true });
    await setDoc(doc(db, "users/guru1"), { peran: "guru", aktif: true });
  });

  const adminDb = testEnv.authenticatedContext("admin1").firestore();
  const guruDb = testEnv.authenticatedContext("guru1").firestore();
  await assertSucceeds(setDoc(doc(adminDb, "periodePenugasan/2627_GANJIL_001"), {
    kode: "2627_GANJIL_001",
    tahunAjaran: "2026/2027",
    semester: "GANJIL",
    mulaiBerlaku: "2026-07-01",
    akhirBerlaku: "2026-12-31",
    status: "draft",
    dibuatOleh: "admin1",
    dibuatPada: serverTimestamp()
  }));
  await assertFails(getDoc(doc(guruDb, "periodePenugasan/2627_GANJIL_001")));
  await assertFails(setDoc(doc(guruDb, "periodePenugasan/2627_GANJIL_002"), {
    kode: "2627_GANJIL_002",
    tahunAjaran: "2026/2027",
    semester: "GANJIL",
    mulaiBerlaku: "2026-07-01",
    akhirBerlaku: "2026-12-31",
    status: "draft",
    dibuatOleh: "guru1",
    dibuatPada: serverTimestamp()
  }));
});

test("guru hanya dapat membaca riwayat dan slot penugasannya sendiri", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/guru1"), { peran: "guru" });
    await setDoc(doc(db, "users/guru2"), { peran: "guru" });
    await setDoc(doc(db, "users/admin1"), { peran: "admin" });
    await setDoc(doc(db, "penugasanGuru/a1"), {
      periodeId: "p1", guruUid: "guru1", mapel: "Informatika", kelas: "9A", status: "aktif"
    });
    await setDoc(doc(db, "penugasanGuru/a2"), {
      periodeId: "p1", guruUid: "guru2", mapel: "Matematika", kelas: "9A", status: "aktif"
    });
    await setDoc(doc(db, "slotPenugasan/s1"), { periodeId: "p1", guruUid: "guru1" });
    await setDoc(doc(db, "slotPenugasan/s2"), { periodeId: "p1", guruUid: "guru2" });
  });

  const guru1 = testEnv.authenticatedContext("guru1").firestore();
  await assertSucceeds(getDoc(doc(guru1, "penugasanGuru/a1")));
  await assertFails(getDoc(doc(guru1, "penugasanGuru/a2")));
  await assertSucceeds(getDoc(doc(guru1, "slotPenugasan/s1")));
  await assertFails(getDoc(doc(guru1, "slotPenugasan/s2")));
  await assertFails(setDoc(doc(guru1, "slotPenugasan/s3"), { guruUid: "guru1" }));
});

test("ID slot kanonis mencegah guru kedua mengambil mapel-kelas yang sama", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/admin1"), { peran: "admin", aktif: true });
    await setDoc(doc(db, "users/guru1"), { peran: "guru" });
    await setDoc(doc(db, "users/guru2"), { peran: "guru" });
    await setDoc(doc(db, "periodePenugasan/p1"), {
      kode: "p1", tahunAjaran: "2026/2027", semester: "GANJIL",
      mulaiBerlaku: "2026-07-01", akhirBerlaku: "2026-12-31", status: "aktif"
    });
    await setDoc(doc(db, "penugasanGuru/a1"), {
      periodeId: "p1", guruUid: "guru1", mapel: "Informatika", mapelKey: "informatika",
      jenjang: "9", kelas: "9A", status: "aktif"
    });
    await setDoc(doc(db, "penugasanGuru/a2"), {
      periodeId: "p1", guruUid: "guru2", mapel: "Informatika", mapelKey: "informatika",
      jenjang: "9", kelas: "9A", status: "aktif"
    });
    await setDoc(doc(db, "slotPenugasan/p1__9__9A__informatika"), {
      periodeId: "p1", guruUid: "guru1", nipGuru: "198501012010011001",
      namaGuru: "Guru Lama", mapel: "Informatika", mapelKey: "informatika",
      jenjang: "9", kelas: "9A", assignmentId: "a1",
      diperbaruiOleh: "admin1", diperbaruiPada: new Date()
    });
  });
  const guru = testEnv.authenticatedContext("guru2").firestore();
  const admin = testEnv.authenticatedContext("admin1").firestore();
  const valid = {
    periodeId: "p1", guruUid: "guru2", nipGuru: "198501012010011002",
    namaGuru: "Guru Kedua", mapel: "Informatika", mapelKey: "informatika",
    jenjang: "9", kelas: "9A", assignmentId: "a2",
    diperbaruiOleh: "admin1", diperbaruiPada: serverTimestamp()
  };
  await assertFails(setDoc(doc(guru, "slotPenugasan/p1__9__9A__informatika"), valid));
  await assertFails(setDoc(doc(admin, "slotPenugasan/slot-palsu"), valid));
  await assertFails(setDoc(doc(admin, "slotPenugasan/p1__9__9A__informatika"), {
    ...valid, mapelKey: "matematika"
  }));
  await assertSucceeds(setDoc(doc(admin, "slotPenugasan/p1__9__9A__informatika"), {
    ...valid, diperbaruiPada: serverTimestamp()
  }));
  await assertFails(setDoc(doc(admin, "slotPenugasan/p1__9__9A__informatika"), {
    ...valid, kelas: "9B", diperbaruiPada: serverTimestamp()
  }));
});

test("SKBM berlaku surut wajib memiliki audit dengan alasan tertulis", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/admin1"), { peran: "admin", aktif: true });
    await setDoc(doc(db, "periodePenugasan/p1"), {
      kode: "p1", tahunAjaran: "2026/2027", semester: "GANJIL",
      mulaiBerlaku: "2026-07-01", akhirBerlaku: "2026-12-31", status: "aktif"
    });
  });
  const db = testEnv.authenticatedContext("admin1").firestore();
  const batch = writeBatch(db);
  batch.set(doc(db, "skbm/s1"), {
    periodeId: "p1", periodeKode: "2627_GANJIL_001", nomorSurat: "123/2026",
    tanggalSurat: "2026-07-01", berlakuMulai: "2026-07-01", berlakuSampai: "2026-12-31",
    status: "aktif", storagePath: "skbm/p1/s1.pdf", namaFile: "SKBM.pdf", ukuran: 1000,
    diunggahOleh: "admin1", diunggahPada: serverTimestamp(), berlakuSurut: true, auditSKBMId: "audit1"
  });
  batch.set(doc(db, "auditSKBM/audit1"), {
    skbmId: "s1", periodeId: "p1", nomorSurat: "123/2026",
    berlakuMulai: "2026-07-01", alasan: "Penyesuaian tanggal berlaku sesuai surat resmi.",
    olehUid: "admin1", waktu: serverTimestamp()
  });
  await assertSucceeds(batch.commit());
});

test("SKBM berlaku surut tanpa audit ditolak", async () => {
  await seed(testEnv, async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/admin1"), { peran: "admin", aktif: true });
    await setDoc(doc(db, "periodePenugasan/p1"), {
      kode: "p1", tahunAjaran: "2026/2027", semester: "GANJIL",
      mulaiBerlaku: "2026-07-01", akhirBerlaku: "2026-12-31", status: "aktif"
    });
  });
  const db = testEnv.authenticatedContext("admin1").firestore();
  await assertFails(setDoc(doc(db, "skbm/s1"), {
    periodeId: "p1", periodeKode: "2627_GANJIL_001", nomorSurat: "123/2026",
    tanggalSurat: "2026-07-01", berlakuMulai: "2026-07-01", berlakuSampai: "2026-12-31",
    status: "aktif", storagePath: "skbm/p1/s1.pdf", namaFile: "SKBM.pdf", ukuran: 1000,
    diunggahOleh: "admin1", diunggahPada: serverTimestamp(), berlakuSurut: true, auditSKBMId: ""
  }));
});
