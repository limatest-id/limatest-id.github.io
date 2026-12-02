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
    return await konfirmasi("Hapus "+nama+"?",akibat,"Hapus",true)
      && await konfirmasi("Yakin hapus?","Data yang dihapus tidak bisa dikembalikan.","Ya, hapus",true)
      && await konfirmasi("Konfirmasi hapus permanen","Tekan Hapus permanen untuk menghapus "+nama+" sekarang.","Hapus permanen",true);
  }
  // rumus LaTeX ($...$, $$...$$, \(...\), \[...\]): KaTeX dimuat hanya bila ada rumus
  const ADA_RUMUS=/\$[^$]+\$|\\\(|\\\[/;let katexJanji=null;
  function muatKatex(){
    if(katexJanji)return katexJanji;
    const B="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/";
    const css=document.createElement("link");css.rel="stylesheet";css.href=B+"katex.min.css";document.head.appendChild(css);
    const js=src=>new Promise((ok,no)=>{const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s);});
    return katexJanji=js(B+"katex.min.js").then(()=>js(B+"contrib/auto-render.min.js")).catch(()=>{katexJanji=null;});
  }
  async function rumus(el){
    if(!el||!ADA_RUMUS.test(el.textContent))return;
    await muatKatex();
    try{window.renderMathInElement?.(el,{delimiters:[{left:"$$",right:"$$",display:true},{left:"$",right:"$",display:false},{left:"\\(",right:"\\)",display:false},{left:"\\[",right:"\\]",display:true}],throwOnError:false,ignoredTags:["script","noscript","style","textarea","pre","code","option","input"]});}catch(e){}
  }
  window.LT={konfirmasi,yakinHapus,rumus,toast,sapaan,setWho:t=>{const w=document.getElementById("who");if(w)w.textContent=t;}};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",bilah);else bilah();
  if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
})();
