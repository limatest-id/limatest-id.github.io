const { evaluasi } = require("../essay-scoring");

test("mengenali padanan dan imbuhan sebagai konsep penuh",()=>{
  const r=evaluasi("Situs dapat diretas sehingga data pribadi bocor.",["retas situs","privasi data"],10);
  expect(r.jumlah).toBe(2);
  expect(r.skor).toBe(10);
});

test("satu kata yang kebetulan cocok tidak diberi skor parsial",()=>{
  const r=evaluasi("Keamanan sangat penting untuk semua pengguna internet karena kita harus selalu berhati hati.",["keamanan data pribadi"],10);
  expect(r.jumlah).toBe(0);
  expect(r.jumlahParsial).toBe(0);
  expect(r.skor).toBe(null);
});

test("dua unsur dari konsep tiga kata dapat menjadi parsial dengan konteks cukup",()=>{
  const r=evaluasi("Keamanan data harus dijaga dengan baik agar pengguna tidak mengalami masalah saat menggunakan layanan digital.",["keamanan data pribadi"],10);
  expect(r.jumlahParsial).toBe(1);
  expect(r.skor).toBe(3.5);
});

test("jawaban tanpa kecocokan harus diperiksa guru",()=>{
  const r=evaluasi("Saya belum memahami materi ini dan perlu belajar kembali.",["keamanan data","privasi pengguna"],10);
  expect(r.skor).toBe(null);
});

test("konsep satu kata hanya mendapat nilai jika kata tersebut benar-benar ditemukan",()=>{
  const r=evaluasi("Data dapat diretas oleh pihak lain.",["retas"],10);
  expect(r.jumlah).toBe(1);
  expect(r.skor).toBe(10);
});
