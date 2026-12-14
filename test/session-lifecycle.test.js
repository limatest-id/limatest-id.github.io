const { hapusSesi, hapusDokumen } = require("../sesi-lifecycle");

function fakeDb(){
  const deleted=[],commits=[];
  return {
    deleted,commits,
    batch(){
      const refs=[];
      return {delete(ref){refs.push(ref);},async commit(){commits.push(refs.length);refs.forEach(r=>deleted.push(r.path));}};
    }
  };
}
function fakeDoc(path,children={},deleted=[]){
  return {
    path,
    collection(name){return children[name]||fakeCollection(path+"/"+name,[],deleted);},
    async delete(){deleted.push(path);}
  };
}
function fakeCollection(path,refs=[],deleted=[]){
  return {async get(){return {docs:refs.map(ref=>({ref}))};}};
}

test("hapusSesi menghapus soal paket individual sebelum dokumen induk dan sesi",async()=>{
  const db=fakeDb();
  const soal1=fakeDoc("sesi/s1/paketPeserta/u1/soal/pg_0");
  const soal2=fakeDoc("sesi/s1/paketPeserta/u1/soal/essay_0");
  const meta=fakeDoc("sesi/s1/paketPeserta/u1",{
    soal:fakeCollection("sesi/s1/paketPeserta/u1/soal",[soal1,soal2],db.deleted)
  },db.deleted);
  const peserta=fakeDoc("sesi/s1/peserta/u1");
  const paket=fakeDoc("sesi/s1/paket/soal");
  const rahasia=fakeDoc("sesi/s1/rahasia/token");
  const sesi=fakeDoc("sesi/s1",{
    paketPeserta:fakeCollection("sesi/s1/paketPeserta",[meta],db.deleted),
    peserta:fakeCollection("sesi/s1/peserta",[peserta],db.deleted),
    paket:fakeCollection("sesi/s1/paket",[paket],db.deleted),
    rahasia:fakeCollection("sesi/s1/rahasia",[rahasia],db.deleted)
  },db.deleted);
  await hapusSesi(db,sesi);
  expect(db.deleted).toEqual([
    soal1.path,soal2.path,meta.path,peserta.path,paket.path,rahasia.path,sesi.path
  ]);
});

test("hapusDokumen membatasi batch maksimal 400 dokumen",async()=>{
  const db=fakeDb();
  const refs=Array.from({length:901},(_,i)=>({path:"dok/"+i}));
  await hapusDokumen(db,refs);
  expect(db.commits).toEqual([400,400,101]);
  expect(db.deleted).toHaveLength(901);
});
