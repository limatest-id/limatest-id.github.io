/* global module */
/* Pembersihan sesi ujian secara idempoten.
 * Hapus subkoleksi terdalam terlebih dahulu; Firestore tidak menghapus subkoleksi otomatis.
 */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.LTSesiLifecycle=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  async function hapusDokumen(db,refs,ukuran=400){
    for(let i=0;i<refs.length;i+=ukuran){
      const batch=db.batch();
      refs.slice(i,i+ukuran).forEach(ref=>batch.delete(ref));
      await batch.commit();
    }
  }
  async function hapusKoleksi(db,refKoleksi){
    const snap=await refKoleksi.get();
    await hapusDokumen(db,snap.docs.map(d=>d.ref));
  }
  async function hapusSesi(db,refSesi){
    // Paket individual memiliki subkoleksi soal; hapus isinya sebelum dokumen induk.
    const paketIndividu=await refSesi.collection("paketPeserta").get();
    for(const dok of paketIndividu.docs){
      await hapusKoleksi(db,dok.ref.collection("soal"));
    }
    await hapusDokumen(db,paketIndividu.docs.map(d=>d.ref));

    // Koleksi lain tidak memiliki subkoleksi pada skema sesi saat ini.
    for(const nama of ["peserta","paket","rahasia"]){
      await hapusKoleksi(db,refSesi.collection(nama));
    }
    // Dokumen sesi dihapus paling akhir. Aman dipanggil ulang jika proses sebelumnya terputus.
    await refSesi.delete();
  }
  return {hapusDokumen,hapusKoleksi,hapusSesi};
});
