// Test untuk aturan lain yang masih berpengaruh ke privasi data siswa:
// hasil ujian, bank soal, foto siswa, dan log pelanggaran.
const { assertFails, assertSucceeds } = require("@firebase/rules-unit-testing");
const { doc, getDoc, getDocs, collection, query, where, setDoc, updateDoc, writeBatch, serverTimestamp, Timestamp } = require("firebase/firestore");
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

describe("bank soal, kolaborator, gambar & kunci jawaban", () => {
  async function siapkanBank(jenis = "UH", kolaborator = ["kolab"]) {
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/pemilik"), { peran: "guru", mapel: ["Informatika"] });
      await setDoc(doc(db, "users/guruInf"), { peran: "guru", mapel: ["Informatika"] });
      await setDoc(doc(db, "users/guruMat"), { peran: "guru", mapel: ["Matematika"] });
      await setDoc(doc(db, "users/kolab"), { peran: "guru", mapel: ["Matematika"] });
      await setDoc(doc(db, "users/admin1"), { peran: "admin" });
      await setDoc(doc(db, "users/siswa1"), { peran: "siswa", kelas: "7A" });
      await setDoc(doc(db, "bankSoal/b1"), {
        pembuat: "pemilik", namaPembuat: "Pemilik", jenis, mapel: "Informatika",
        jenjang: "9", periode: "2026/2027", dibuat: Timestamp.now(),
        kolaborator, pg: [], essay: [], wacana: [], jumlahPG: 0, jumlahEssay: 0
      });
      await setDoc(doc(db, "kunciJawaban/b1"), { kunci: ["A"], kataEssay: [] });
      await setDoc(doc(db, "bankSoal/b1/gambar/g1"), { data: "gambar" });
    });
  }

  test("siswa tidak bisa membaca bank soal, gambar, atau kunci jawaban", async () => {
    await siapkanBank();
    const siswa = testEnv.authenticatedContext("siswa1").firestore();
    await assertFails(getDoc(doc(siswa, "bankSoal/b1")));
    await assertFails(getDoc(doc(siswa, "bankSoal/b1/gambar/g1")));
    await assertFails(getDoc(doc(siswa, "kunciJawaban/b1")));
  });

  test("guru mapel yang sama boleh membaca dan mengedit UH beserta kunci dan gambarnya", async () => {
    await siapkanBank("UH", []);
    const guru = testEnv.authenticatedContext("guruInf").firestore();
    await assertSucceeds(getDoc(doc(guru, "bankSoal/b1")));
    await assertSucceeds(getDoc(doc(guru, "kunciJawaban/b1")));
    await assertSucceeds(getDoc(doc(guru, "bankSoal/b1/gambar/g1")));
    await assertSucceeds(updateDoc(doc(guru, "bankSoal/b1"), { pg: [{ q: "Soal baru" }], periode: "2027/2028" }));
    await assertSucceeds(updateDoc(doc(guru, "kunciJawaban/b1"), { kunci: ["B"] }));
    await assertSucceeds(setDoc(doc(guru, "bankSoal/b1/gambar/g2"), { data: "gambar baru" }));
  });

  test("guru mapel lain tanpa undangan tidak bisa membaca atau mengubah bank UH", async () => {
    await siapkanBank("UH", []);
    const guru = testEnv.authenticatedContext("guruMat").firestore();
    await assertFails(getDoc(doc(guru, "bankSoal/b1")));
    await assertFails(getDoc(doc(guru, "kunciJawaban/b1")));
    await assertFails(getDoc(doc(guru, "bankSoal/b1/gambar/g1")));
    await assertFails(updateDoc(doc(guru, "bankSoal/b1"), { pg: [] }));
    await assertFails(setDoc(doc(guru, "bankSoal/b1/gambar/g2"), { data: "tidak boleh" }));
    await assertFails(updateDoc(doc(guru, "kunciJawaban/b1"), { kunci: ["C"] }));
  });

  test("guru mapel sama boleh membaca PTS/ASTS, tetapi tidak boleh mengedit atau membaca kunci", async () => {
    await siapkanBank("PTS", []);
    const guru = testEnv.authenticatedContext("guruInf").firestore();
    await assertSucceeds(getDoc(doc(guru, "bankSoal/b1")));
    await assertSucceeds(getDoc(doc(guru, "bankSoal/b1/gambar/g1")));
    await assertFails(getDoc(doc(guru, "kunciJawaban/b1")));
    await assertFails(updateDoc(doc(guru, "bankSoal/b1"), { pg: [{ q: "Tidak boleh" }] }));
    await assertFails(setDoc(doc(guru, "bankSoal/b1/gambar/g2"), { data: "tidak boleh" }));
  });

  test("kolaborator lintas mapel boleh membaca dan mengedit UH maupun PTS", async () => {
    for (const jenis of ["UH", "PTS"]) {
      await siapkanBank(jenis, ["kolab"]);
      const guru = testEnv.authenticatedContext("kolab").firestore();
      await assertSucceeds(getDoc(doc(guru, "bankSoal/b1")));
      await assertSucceeds(getDoc(doc(guru, "kunciJawaban/b1")));
      await assertSucceeds(getDoc(doc(guru, "bankSoal/b1/gambar/g1")));
      await assertSucceeds(updateDoc(doc(guru, "bankSoal/b1"), { pg: [{ q: "Kolaborasi" }] }));
      await assertSucceeds(updateDoc(doc(guru, "kunciJawaban/b1"), { kunci: ["B"] }));
      await testEnv.clearFirestore();
    }
  });

  test("kolaborator tidak boleh mengganti pemilik, jenis, mapel, atau daftar kolaborator", async () => {
    await siapkanBank("PTS", ["kolab"]);
    const guru = testEnv.authenticatedContext("kolab").firestore();
    const bank = doc(guru, "bankSoal/b1");
    await assertFails(updateDoc(bank, { pembuat: "kolab" }));
    await assertFails(updateDoc(bank, { jenis: "UH" }));
    await assertFails(updateDoc(bank, { mapel: "Matematika" }));
    await assertFails(updateDoc(bank, { kolaborator: ["guruMat"] }));
    await assertSucceeds(updateDoc(bank, { pg: [{ q: "Isi soal" }] }));
  });

  test("hanya pemilik/admin yang boleh mengelola kolaborator, arsip, dan menghapus bank", async () => {
    await siapkanBank("PTS", ["kolab"]);
    const kolab = testEnv.authenticatedContext("kolab").firestore();
    const guruInf = testEnv.authenticatedContext("guruInf").firestore();
    const pemilik = testEnv.authenticatedContext("pemilik").firestore();
    const admin = testEnv.authenticatedContext("admin1").firestore();
    await assertFails(updateDoc(doc(kolab, "bankSoal/b1"), { kolaborator: [] }));
    await assertFails(updateDoc(doc(guruInf, "bankSoal/b1"), { arsip: true }));
    await assertFails((async()=>{const b=writeBatch(kolab);b.delete(doc(kolab,"bankSoal/b1"));await b.commit();})());
    await assertSucceeds(updateDoc(doc(pemilik, "bankSoal/b1"), { kolaborator: ["guruMat"] }));
    await assertSucceeds(updateDoc(doc(pemilik, "bankSoal/b1"), { arsip: true }));
    await assertSucceeds(updateDoc(doc(admin, "bankSoal/b1"), { kolaborator: [] }));
    const hapus=writeBatch(pemilik);
    hapus.delete(doc(pemilik,"bankSoal/b1/gambar/g1"));
    hapus.delete(doc(pemilik,"bankSoal/b1"));
    hapus.delete(doc(pemilik,"kunciJawaban/b1"));
    await assertSucceeds(hapus.commit());
  });

  test("kunci jawaban tidak bisa dibuat tanpa dokumen bank induk", async () => {
    await seed(testEnv, async (ctx) => {
      await setDoc(doc(ctx.firestore(), "users/guru1"), { peran: "guru", mapel: ["Informatika"] });
    });
    const guru = testEnv.authenticatedContext("guru1").firestore();
    await assertFails(setDoc(doc(guru, "kunciJawaban/tanpa-bank"), { kunci: ["A"] }));
  });

  test("guru boleh membuat bank sendiri lalu menyimpan kuncinya; guru lain tidak boleh", async () => {
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/guru1"), { peran: "guru", mapel: ["Informatika"] });
      await setDoc(doc(db, "users/guru2"), { peran: "guru", mapel: ["Matematika"] });
    });
    const guru1 = testEnv.authenticatedContext("guru1").firestore();
    const guru2 = testEnv.authenticatedContext("guru2").firestore();
    await assertSucceeds(setDoc(doc(guru1, "bankSoal/b2"), {
      pembuat: "guru1", kolaborator: [], jenis: "PTS", mapel: "Informatika",
      jenjang: "9", dibuat: Timestamp.now(), pg: [], essay: [], wacana: []
    }));
    await assertSucceeds(setDoc(doc(guru1, "kunciJawaban/b2"), { kunci: ["A"] }));
    await assertFails(getDoc(doc(guru2, "bankSoal/b2")));
    await assertFails(setDoc(doc(guru2, "kunciJawaban/b2"), { kunci: ["B"] }));
    await assertFails(setDoc(doc(guru2, "bankSoal/b3"), {
      pembuat: "guru2", kolaborator: [], jenis: "UH", mapel: "Informatika",
      jenjang: "9", dibuat: Timestamp.now(), pg: [], essay: [], wacana: []
    }));
  });

  test("query bank mapel sendiri diizinkan, sedangkan query bank tanpa batas akses ditolak", async () => {
    await siapkanBank("PTS", []);
    const guru = testEnv.authenticatedContext("guruInf").firestore();
    const sesuai = await getDocs(query(collection(guru, "bankSoal"),
      where("mapel", "in", ["Informatika"])));
    expect(sesuai.size).toBe(1);
    await assertFails(getDocs(collection(guru, "bankSoal")));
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
      const db = ctx.firestore();
      await setDoc(doc(db, "users/siswa1"), { peran: "siswa", nama: "Siswa Satu", kelas: "7A" });
      const now = Date.now();
      await setDoc(doc(db, "sesi/s1"), {
        status: "berjalan", kelas: ["7A"],
        jadwalMulai: Timestamp.fromMillis(now - 60000),
        jadwalSelesai: Timestamp.fromMillis(now + 600000)
      });
      await setDoc(doc(db, "sesi/s1/peserta/siswa1"), { status: "mengerjakan" });
    });
    const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
    await assertSucceeds(setDoc(doc(siswa1, "logPelanggaran/l1"), {
      uid: "siswa1", sesi: "s1", nama: "Siswa Satu", kelas: "7A",
      jenis: "keluar aplikasi/tab", ke: 1, waktu: serverTimestamp()
    }));
    await assertFails(setDoc(doc(siswa1, "logPelanggaran/l-extra"), {
      uid: "siswa1", sesi: "s1", nama: "Siswa Satu", kelas: "7A",
      jenis: "keluar aplikasi/tab", ke: 1, waktu: serverTimestamp(), hadiah: true
    }));
    await assertFails(getDoc(doc(siswa1, "logPelanggaran/l1")));
  });

  test("siswa tidak bisa membuat log pelanggaran atas nama siswa lain", async () => {
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/siswa1"), { peran: "siswa", nama: "Siswa Satu", kelas: "7A" });
      const now = Date.now();
      await setDoc(doc(db, "sesi/s1"), {
        status: "berjalan", kelas: ["7A"],
        jadwalMulai: Timestamp.fromMillis(now - 60000),
        jadwalSelesai: Timestamp.fromMillis(now + 600000)
      });
      await setDoc(doc(db, "sesi/s1/peserta/siswa1"), { status: "mengerjakan" });
    });
    const siswa1 = testEnv.authenticatedContext("siswa1").firestore();
    await assertFails(setDoc(doc(siswa1, "logPelanggaran/l2"), {
      uid: "siswa2", sesi: "s1", nama: "Siswa Satu", kelas: "7A",
      jenis: "keluar aplikasi/tab", ke: 1, waktu: serverTimestamp()
    }));
  });

  test("guru bisa membaca log pelanggaran", async () => {
    await seed(testEnv, async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/guru1"), { peran: "guru", mapel: ["Informatika"] });
      await setDoc(doc(db, "sesi/s1"), { dibuatOleh: "guru1", mapel: "Informatika" });
      await setDoc(doc(db, "logPelanggaran/l1"), { uid: "siswa1", sesi: "s1", nama: "Siswa Satu", kelas: "7A", jenis: "keluar aplikasi/tab", ke: 1, waktu: Timestamp.now() });
    });
    const guru1 = testEnv.authenticatedContext("guru1").firestore();
    await assertSucceeds(getDoc(doc(guru1, "logPelanggaran/l1")));
  });
});
