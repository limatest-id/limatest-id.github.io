/* global module */
/* Penilaian esai berbasis konsep yang konservatif.
 * Bukan pemahaman semantik/AI: skor otomatis adalah saran, guru tetap dapat mengoreksi.
 */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.LTEssayScore=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  const padanan={
    bobol:["retas","jebol"],retas:["bobol","hack"],jebol:["bobol","retas"],hack:["retas","bobol"],
    gampang:["mudah"],mudah:["gampang"],susah:["sulit","sukar"],sulit:["susah","sukar"],
    opini:["pendapat"],pendapat:["opini"],fakta:["kenyataan"],kenyataan:["fakta"],
    privasi:["pribadi"],pribadi:["privasi"],berkas:["file"],file:["berkas"]
  };
  const umum=new Set(["yang","dan","atau","dengan","untuk","dari","pada","dalam","adalah","agar","karena","sebagai","secara","dapat","bisa","akan","oleh","ke","di"]);
  const normalisasi=t=>String(t??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
  function varian(k){
    const hasil=new Set([k,...(padanan[k]||[])]);
    for(const awalan of ["di","me","mem","men","meng","meny","ber","ter"]){
      if(k.startsWith(awalan)&&k.length-awalan.length>=4)hasil.add(k.slice(awalan.length));
    }
    return hasil;
  }
  function evaluasi(jawaban,kelompok,maxSkor=10){
    const teks=normalisasi(jawaban),kata=teks.split(" ").filter(Boolean);
    const tokenJawaban=new Set(kata.flatMap(k=>[...varian(k)]));
    const cukupKonteks=teks.length>=35&&kata.length>=5;
    const penuh=[],parsial=[];
    (kelompok||[]).forEach(kel=>{
      let terbaik=0;
      for(const altRaw of String(kel).split("/")){
        const alt=normalisasi(altRaw);
        const inti=[...new Set(alt.split(" ").filter(k=>k&&!umum.has(k)))];
        if(!inti.length)continue;
        const cocok=inti.filter(k=>[...varian(k)].some(v=>tokenJawaban.has(v))).length;
        if(cocok===inti.length){terbaik=2;break;}
        // Parsial hanya jika minimal dua unsur konsep terdeteksi dan konteks jawaban memadai.
        // Satu kata kunci yang kebetulan disebut tidak cukup untuk memperoleh nilai parsial.
        const ambang=Math.max(2,Math.ceil(inti.length*0.5));
        if(cukupKonteks&&inti.length>=2&&cocok>=ambang)terbaik=Math.max(terbaik,1);
      }
      penuh.push(terbaik===2);parsial.push(terbaik===1);
    });
    const jumlah=penuh.filter(Boolean).length,jumlahParsial=parsial.filter(Boolean).length;
    const adaKecocokan=jumlah+jumlahParsial>0;
    const bobotParsial=0.35;
    const poin=jumlah+jumlahParsial*bobotParsial;
    const skor=(kelompok||[]).length&&adaKecocokan
      ?Math.min(maxSkor,Math.round((poin/(kelompok.length)*maxSkor)*2)/2):null;
    return {kelompok:kelompok||[],penuh,parsial,cocok:penuh.map((v,i)=>v||parsial[i]),jumlah,jumlahParsial,total:(kelompok||[]).length,skor,bobotParsial};
  }
  return {evaluasi,normalisasi};
});
