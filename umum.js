// limatest – fungsi bersama: bilah atas, jendela konfirmasi, notifikasi, sapaan.
(function(){
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function bilah(){
    const h=document.querySelector("header.appbar");if(!h)return;
    const kembali=h.dataset.kembali,teks=h.dataset.kembaliTeks||"Beranda";
    h.innerHTML=`<img class="logo" src="logo.png" alt="Logo SMP Negeri 5"><div class="tt"><b>limatest${h.dataset.judul?" · "+esc(h.dataset.judul):""}</b><span>SMP Negeri 5 Kota Tangerang</span></div>
      <div class="sp"></div><span class="who" id="who"></span>${kembali?`<a href="${esc(kembali)}">${esc(teks)}</a>`:""}<button class="keluar" type="button">Keluar</button>`;
    h.querySelector(".keluar").onclick=async()=>{
      if(!await konfirmasi("Keluar dari limatest?","Kamu perlu masuk lagi untuk melanjutkan.","Keluar",true))return;
      try{await window.firebase?.auth?.().signOut();}catch(e){}location.href="./";
    };
  }
  function konfirmasi(judul,teks,ya="Ya",bahaya=false,tidak="Batal"){
    return new Promise(res=>{
      const o=document.createElement("div");o.className="lt-ov";
      o.innerHTML=`<div class="lt-mdl" role="dialog" aria-modal="true"><h3>${esc(judul)}</h3><p>${esc(teks)}</p><div class="a"><button type="button" class="n">${esc(tidak)}</button><button type="button" class="y${bahaya?" bahaya":""}">${esc(ya)}</button></div></div>`;
      const tutup=v=>{o.remove();res(v);};
      o.querySelector(".n").onclick=()=>tutup(false);o.querySelector(".y").onclick=()=>tutup(true);
      o.onclick=e=>{if(e.target===o)tutup(false);};
      document.body.appendChild(o);o.querySelector(".y").focus();
    });
  }
  let tt=null;
  function toast(pesan,jenis=""){
    document.querySelector(".lt-toast")?.remove();clearTimeout(tt);
    const t=document.createElement("div");t.className="lt-toast "+jenis;t.textContent=pesan;t.setAttribute("role","status");
    document.body.appendChild(t);tt=setTimeout(()=>t.remove(),3200);
  }
  function sapaan(d){
    const rapi=w=>w===w.toUpperCase()?w.charAt(0)+w.slice(1).toLowerCase():w;
    const nama=String(d?.nama||"");const depan=rapi(String(d?.panggilan||nama.split(/\s+/).find(w=>!/\.$/.test(w))||nama||""));
    if(d?.peran==="siswa")return depan;
    const inggris=(d?.mapel||[]).some(m=>/bahasa\s+inggris/i.test(m));
    return (inggris?(d.jk==="L"?"Mr. ":d.jk==="P"?"Miss ":""):(d?.jk==="L"?"Pak ":d?.jk==="P"?"Bu ":""))+depan;
  }
  // hapus permanen: tanya 3 kali
  async function yakinHapus(nama,akibat){
    return await konfirmasi("Hapus "+nama+"?",akibat,"Lanjut",true)
      && await konfirmasi("Yakin? (2 dari 3)","Data yang dihapus tidak bisa dikembalikan. Kalau hanya ingin merapikan, pakai Arsipkan.","Ya, yakin",true,"Batal")
      && await konfirmasi("Konfirmasi terakhir (3 dari 3)","Tekan Hapus permanen untuk menghapus "+nama+" sekarang.","Hapus permanen",true);
  }
  window.LT={konfirmasi,yakinHapus,toast,sapaan,setWho:t=>{const w=document.getElementById("who");if(w)w.textContent=t;}};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",bilah);else bilah();
  if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
})();
