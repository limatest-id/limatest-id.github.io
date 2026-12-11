// limatest - fungsi bersama: bilah atas, jendela konfirmasi, notifikasi, sapaan.
(function(){
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function bilah(){
    const h=document.querySelector("header.appbar");if(!h)return;
    const kembali=h.dataset.kembali,teks=h.dataset.kembaliTeks||"Beranda";
    h.innerHTML=`<img class="logo" src="logo.png?v=2" alt="Logo SMP Negeri 5"><div class="tt"><b><span class="lt-merk">Lima<em>test</em></span>${h.dataset.judul?" · "+esc(h.dataset.judul):""}</b><span>SMP Negeri 5 Kota Tangerang</span></div>
      <div class="sp"></div><span class="who" id="who"></span>${kembali?`<a href="${esc(kembali)}">${esc(teks)}</a>`:""}<button class="keluar" type="button">Logout</button>`;
    h.querySelector(".keluar").onclick=async()=>{
      if(!await konfirmasi("Logout dari limatest?","Kamu perlu login lagi untuk melanjutkan.","Logout",true))return;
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
    if(d&&(d.peran==="guru"||d.peran==="admin"))navGuru(d);
    const rapi=w=>w===w.toUpperCase()?w.charAt(0)+w.slice(1).toLowerCase():w;
    const nama=String(d?.nama||"");const depan=rapi(String(d?.panggilan||nama.split(/\s+/).find(w=>!/\.$/.test(w))||nama||""));
    if(d?.peran==="siswa")return depan;
    const inggris=(d?.mapel||[]).some(m=>/bahasa\s+inggris/i.test(m));
    return (inggris?(d.jk==="L"?"Mr. ":d.jk==="P"?"Miss ":""):(d?.jk==="L"?"Pak ":d?.jk==="P"?"Bu ":""))+depan;
  }
  // ---------- panel guru: navigasi bawah ----------
  // Dipanggil dari sapaan(), yang dipakai semua halaman guru begitu akun terbaca (termasuk monitor.html).
  const HALAMAN=location.pathname.split("/").pop().replace(/\.html$/,"");
  const HAL_GURU=["beranda","guru","sesi","monitor","wali","admin"];
  function navGuru(me){
    if(!HAL_GURU.includes(HALAMAN)||document.querySelector(".lt-nav"))return;
    const item=[["beranda","beranda.html","rumah","Beranda"],["guru","guru.html","buku","Bank soal"],["sesi","sesi.html","kalender","Jadwal"],["monitor","sesi.html","pantau","Monitor"]];
    if(me.peran==="admin")item.push(["admin","admin.html","grup","Data"]);
    const n=document.createElement("nav");n.className="lt-nav";n.setAttribute("aria-label","Menu utama");
    n.innerHTML=item.map(([h,url,i,t])=>`<a href="${url}" data-h="${h}"${h===HALAMAN?' class="on" aria-current="page"':""}>${ik(i)}<span>${t}</span></a>`).join("");
    n.querySelector('[data-h="monitor"]').onclick=async e=>{
      e.preventDefault();
      const tujuan=await tujuanMonitor(me);
      if(tujuan!==location.pathname.split("/").pop()+location.search)location.href=tujuan;
    };
    document.body.appendChild(n);document.body.classList.add("lt-ada-nav");
  }
  // satu ujian berlangsung: langsung ke monitornya; selain itu ke daftar jadwal. Query hanya saat diketuk.
  async function tujuanMonitor(me){
    try{
      const kini=Date.now(),uid=window.firebase.auth().currentUser?.uid;
      const q=await window.firebase.firestore().collection("sesi").where("jadwalSelesai",">",new Date(kini)).limit(20).get();
      const jalan=q.docs.filter(d=>{const x=d.data();return x.status!=="selesai"&&!x.arsip&&(x.jadwalMulai?.toMillis?.()??Infinity)<=kini
        &&(me.peran==="admin"||x.dibuatOleh===uid||me.mapel?.includes(x.mapel));});
      if(jalan.length===1)return "monitor.html?id="+jalan[0].id;
    }catch(e){}
    return "sesi.html";
  }
  // ringkas daftar kelas berurutan: 9A,9B,9C,...,9J -> "9A–9J"
  function kelasRingkas(daftar){
    const k=[...(daftar||[])].map(String).sort((a,b)=>a.localeCompare(b,"id",{numeric:true})),out=[];
    const lanjut=(a,b)=>a.slice(0,-1)===b.slice(0,-1)&&b.charCodeAt(b.length-1)===a.charCodeAt(a.length-1)+1;
    for(let i=0;i<k.length;){let j=i;while(j+1<k.length&&lanjut(k[j],k[j+1]))j++;
      if(j-i>=2)out.push(k[i]+"–"+k[j]);else out.push(...k.slice(i,j+1));i=j+1;}
    return out;
  }
  async function salin(nilai){
    try{await navigator.clipboard.writeText(nilai);return true;}
    catch(e){
      try{   // cadangan untuk peramban yang menolak clipboard
        const ta=document.createElement("textarea");ta.value=nilai;ta.style.position="fixed";ta.style.opacity="0";
        document.body.appendChild(ta);ta.select();const ok=document.execCommand("copy");ta.remove();return ok;
      }catch(e2){return false;}
    }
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
  // catat "terakhir aktif" sekali sehari per akun (hemat kuota tulis Firebase).
  // Daftar di beranda admin memang harian, jadi satu catatan per hari sudah cukup.
  function catatAktif(db,uid){
    if(!db||!uid)return;
    const k="limatest_aktif_"+uid;
    const hariIni=new Date().toLocaleDateString("en-CA");   // cth. 2026-12-08, mengikuti waktu HP
    try{if(localStorage.getItem(k)===hariIni)return;localStorage.setItem(k,hariIni);}catch(e){}
    db.collection("users").doc(uid).update({terakhirAktif:firebase.firestore.FieldValue.serverTimestamp()}).catch(()=>{});
  }
  function lalu(ms){if(!ms)return "-";const m=Math.floor((Date.now()-ms)/60000);if(m<1)return "baru saja";if(m<60)return m+" mnt lalu";const j=Math.floor(m/60);if(j<24)return j+" jam lalu";
    return new Date(ms).toLocaleDateString("id-ID",{day:"numeric",month:"short"})+" "+new Date(ms).toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"});}
  // salam sesuai jam di HP: pagi < 11.00, siang < 15.00, sore < 18.30, malam
  function salam(){const d=new Date(),m=d.getHours()*60+d.getMinutes();return "Selamat "+(m<660?"pagi":m<900?"siang":m<1110?"sore":"malam");}
  // warna pastel & ikon tiap mapel, dicocokkan dari nama mapel
  const MAPEL=[[/matematika|mtk/i,"#DCEBFB","#1D4F91","hitung"],[/\bipa\b|ilmu pengetahuan alam|sains/i,"#D9F2E6","#17603F","daun"],
    [/\bips\b|ilmu pengetahuan sosial/i,"#F3E7D3","#6B4A12","dunia"],[/inggris/i,"#E9E3F8","#4A3A8C","bahasa"],
    [/indonesia/i,"#FBE1E8","#8A2E4C","buku"],[/sunda|jawa|daerah/i,"#FDE3D6","#8A3B1E","bahasa"],[/informatika|tik/i,"#D6F1F4","#155E68","laptop"],
    [/agama|pabp|pai\b|islam|kristen|katolik|hindu|buddha|budha|konghucu/i,"#FDF3C8","#6B5A1E","hati"],
    [/pancasila|pkn|ppkn/i,"#FDE3D6","#8A3B1E","bendera"],[/pjok|olahraga|jasmani/i,"#E2F3D3","#3D6514","aktif"],[/seni|prakarya|budaya/i,"#F7E1F2","#7A2A6A","palet"]];
  function chipMapel(nama,kecil){const m=MAPEL.find(x=>x[0].test(String(nama||"")))||[0,"#FDF7E2","#4D3C0C","catat"];
    return '<span class="mp'+(kecil?" kecil":"")+'" style="--mpb:'+m[1]+';--mpi:'+m[2]+'" aria-hidden="true">'+ik(m[3])+'</span>';}
  const ik=n=>'<i class="ic ic-'+n+'" aria-hidden="true"></i>';   // ikon SVG (lihat gaya.css)
  // maskot "Nelita" (Negeri Lima Tangerang): angka 5 gendut, dijiplak dari gambar rancangan sekolah.
  // Ekspresi: senang, semangat, tenang, santai, sedih. Tanda petik berpindah-pindah (senang, semangat).
  const NELITA_BADAN='<g stroke="none"><path d="M74.4 9.4Q72.6 8.1 70.1 7.1Q67.5 6.2 62.9 6.1Q58.2 6.0 51.6 6.3Q45.0 6.7 44.7 6.9Q44.4 7.0 38.4 7.7Q32.4 8.4 29.3 9.1Q26.1 9.9 24.2 10.7Q22.3 11.5 21.0 12.5Q19.6 13.4 17.9 15.5Q16.2 17.5 15.4 19.5Q14.6 21.5 14.2 23.7Q13.8 25.8 13.7 27.3Q13.7 28.9 13.5 29.1Q13.3 29.3 13.2 33.4Q13.1 37.4 13.3 38.3Q13.4 39.1 13.4 41.1Q13.3 43.0 13.5 43.3Q13.7 43.5 13.8 45.4Q14.0 47.4 14.5 49.1Q15.0 50.9 16.5 53.1Q17.9 55.4 18.8 56.2Q19.7 57.1 21.7 58.1Q23.6 59.1 23.7 59.6Q23.8 60.1 21.6 61.3Q19.4 62.6 17.9 64.1Q16.5 65.7 15.5 67.7Q14.6 69.8 14.2 71.2Q13.9 72.6 13.9 74.0Q13.9 75.4 14.5 77.7Q15.0 80.1 16.6 82.5Q18.1 85.0 20.2 86.8Q22.3 88.6 24.0 89.6Q25.7 90.6 28.3 91.5Q30.9 92.5 35.3 93.2Q39.6 93.9 43.0 93.9Q46.5 93.9 51.7 93.3Q56.9 92.6 61.4 91.5Q66.0 90.3 69.5 88.6Q73.1 86.9 75.8 84.9Q78.5 82.9 80.8 80.2Q83.1 77.4 84.4 74.8Q85.7 72.2 86.2 69.8Q86.7 67.5 86.7 64.2Q86.8 60.9 85.9 57.3Q85.1 53.8 84.1 51.7Q83.1 49.7 81.6 47.5Q80.1 45.3 78.2 43.6Q76.3 41.9 73.4 40.3Q70.6 38.7 70.7 38.2Q70.8 37.8 73.3 36.7Q75.8 35.6 77.5 34.1Q79.1 32.6 80.0 31.1Q80.9 29.5 81.1 28.1Q81.3 26.7 80.7 26.5Q80.2 26.3 80.2 22.1Q80.2 17.8 79.8 16.7Q79.5 15.6 77.8 13.2Q76.2 10.8 74.4 9.4Z" fill="#163E7A"/>'
    +'<path d="M53.1 62.7Q53.3 62.3 53.3 61.8Q53.3 61.2 52.9 60.6Q52.4 60.1 51.7 59.7Q50.9 59.4 49.8 59.1Q48.6 58.9 46.5 58.9Q44.3 58.9 40.3 59.5Q36.4 60.2 36.5 60.3Q36.5 60.5 37.4 61.0Q38.2 61.5 39.7 62.7Q41.1 63.9 41.8 64.3Q42.6 64.6 43.7 64.9Q44.7 65.1 46.3 65.1Q47.9 65.1 49.1 64.9Q50.2 64.6 51.2 64.2Q52.2 63.7 52.5 63.4Q52.9 63.1 53.1 62.7ZM72.7 11.7Q71.8 11.0 70.4 10.4Q69.0 9.8 67.5 9.5Q66.0 9.2 61.7 9.1Q57.3 9.1 51.4 9.5Q45.5 9.9 39.9 10.6Q34.2 11.3 31.7 11.7Q29.1 12.2 27.1 12.8Q25.1 13.4 23.4 14.4Q21.8 15.4 20.9 16.3Q19.9 17.2 19.4 17.9Q18.9 18.7 18.2 20.3Q17.5 21.9 17.1 23.9Q16.7 26.0 16.5 29.4Q16.3 32.9 16.3 36.3Q16.3 39.8 16.5 42.4Q16.6 45.0 16.9 46.5Q17.2 48.1 17.9 49.7Q18.6 51.4 19.3 52.4Q20.1 53.4 21.0 54.2Q21.9 55.0 22.8 55.5Q23.7 56.1 25.0 56.5Q26.3 57.0 28.1 57.2Q29.8 57.4 32.3 57.3Q34.9 57.2 39.9 56.4Q45.0 55.6 46.6 55.6Q48.2 55.6 49.4 55.8Q50.6 55.9 51.5 56.2Q52.4 56.5 53.5 57.1Q54.6 57.8 55.3 58.5Q55.9 59.3 56.3 60.3Q56.6 61.3 56.6 62.1Q56.5 62.8 56.3 63.3Q56.2 63.7 55.3 64.8Q54.5 65.9 53.0 66.7Q51.6 67.5 49.8 67.9Q48.1 68.3 46.3 68.3Q44.6 68.3 43.1 67.9Q41.5 67.6 40.2 66.9Q38.8 66.1 37.8 65.2Q36.7 64.3 35.9 63.7Q35.0 63.1 34.3 62.9Q33.7 62.6 32.6 62.3Q31.5 62.1 29.8 62.1Q28.2 62.1 27.2 62.3Q26.2 62.5 25.2 62.8Q24.2 63.1 22.9 63.9Q21.5 64.6 20.6 65.5Q19.6 66.5 18.7 67.9Q17.9 69.3 17.5 70.9Q17.1 72.4 17.1 74.0Q17.1 75.6 17.5 77.3Q17.9 79.0 18.5 80.2Q19.0 81.3 19.7 82.2Q20.4 83.1 22.1 84.6Q23.7 86.0 25.5 87.0Q27.4 87.9 28.7 88.5Q30.1 89.0 31.7 89.4Q33.3 89.8 35.7 90.1Q38.0 90.5 39.8 90.6Q41.7 90.7 44.5 90.6Q47.4 90.6 52.5 89.9Q57.7 89.3 59.8 88.8Q62.0 88.3 63.8 87.7Q65.5 87.1 68.5 85.8Q71.4 84.4 72.7 83.5Q74.0 82.7 75.3 81.6Q76.6 80.5 77.5 79.5Q78.5 78.6 79.5 77.1Q80.5 75.7 81.3 74.2Q82.0 72.7 82.6 70.9Q83.1 69.0 83.4 67.4Q83.6 65.8 83.6 63.7Q83.6 61.5 83.3 59.4Q82.9 57.2 82.3 55.4Q81.8 53.5 80.8 51.7Q79.8 49.8 79.0 48.6Q78.1 47.5 77.0 46.3Q75.8 45.2 74.6 44.3Q73.3 43.4 72.0 42.7Q70.7 42.0 68.9 41.4Q67.0 40.7 64.1 40.3Q61.2 39.8 58.6 39.8Q55.9 39.8 52.3 40.3Q48.6 40.9 48.1 40.5Q47.6 40.2 47.4 39.8Q47.3 39.4 47.6 38.7Q47.9 38.0 49.1 37.7Q50.2 37.3 52.8 37.0Q55.4 36.6 59.6 36.3Q63.8 36.1 66.6 35.6Q69.3 35.1 71.2 34.5Q73.1 33.8 74.0 33.2Q74.9 32.6 75.7 31.9Q76.4 31.1 76.9 30.3Q77.4 29.5 77.8 28.2Q78.2 26.9 78.3 25.2Q78.3 23.5 78.1 22.0Q77.9 20.5 77.3 18.7Q76.7 17.0 76.1 15.8Q75.5 14.6 74.5 13.4Q73.5 12.3 72.7 11.7Z" fill="#F5E2A0"/>'
    +'<path d="M20.2 51.3Q19.8 51.7 20.1 52.5Q20.4 53.3 21.2 53.3Q22.0 53.2 21.9 53.7Q21.8 54.1 22.2 54.6Q22.6 55.0 23.1 55.0Q23.6 55.0 24.0 55.5Q24.4 56.1 26.6 56.6Q28.7 57.2 31.1 57.2Q33.4 57.2 39.8 56.2Q46.1 55.1 46.2 54.9Q46.3 54.7 46.6 55.0Q46.9 55.3 47.7 55.1Q48.5 55.0 48.7 55.2Q48.9 55.4 49.1 55.2Q49.4 55.0 49.4 55.3Q49.3 55.5 51.0 55.8Q52.6 56.1 53.5 56.7Q54.5 57.3 53.3 56.2Q52.2 55.0 50.1 54.3Q47.9 53.5 46.3 53.4Q44.7 53.3 39.7 53.9Q34.6 54.6 31.8 54.6Q29.1 54.6 27.3 54.2Q25.4 53.8 24.1 53.1Q22.7 52.4 22.3 52.6Q21.9 52.7 21.6 52.6Q21.3 52.4 21.5 52.1Q21.7 51.7 21.1 51.3Q20.6 50.9 20.2 51.3ZM81.5 54.1Q80.9 52.3 79.7 50.3Q78.5 48.4 78.0 48.2Q77.5 47.9 77.7 47.8Q77.8 47.6 76.1 46.2Q74.5 44.7 75.8 47.2Q77.1 49.7 77.8 52.3Q78.5 54.9 78.5 57.7Q78.6 60.5 77.9 63.3Q77.3 66.1 76.1 68.7Q74.8 71.4 72.7 73.8Q70.7 76.3 68.6 77.8Q66.6 79.4 63.9 80.7Q61.2 82.1 58.1 83.1Q55.0 84.2 52.1 84.8Q49.1 85.4 46.3 85.8Q43.5 86.1 39.5 86.2Q35.6 86.2 32.7 85.8Q29.9 85.4 27.5 84.6Q25.2 83.7 23.7 82.7Q22.1 81.7 20.1 79.4Q18.0 77.1 18.0 77.7Q18.0 78.3 18.3 78.5Q18.7 78.7 18.6 79.1Q18.5 79.6 20.0 81.8Q21.5 84.1 23.4 85.3Q25.2 86.6 27.4 87.6Q29.7 88.6 33.9 89.5Q38.2 90.3 42.5 90.4Q46.7 90.5 50.7 90.0Q54.7 89.5 58.1 88.9Q61.4 88.2 64.7 87.0Q68.1 85.9 71.2 84.1Q74.3 82.2 76.3 80.4Q78.2 78.6 79.5 76.7Q80.7 74.9 81.5 73.3Q82.2 71.6 82.8 69.0Q83.4 66.5 83.4 63.7Q83.4 61.0 82.8 58.4Q82.2 55.8 81.5 54.1ZM77.7 21.7Q77.2 19.1 77.0 19.6Q76.7 20.1 76.2 20.1Q75.7 20.1 75.7 20.2Q75.7 20.4 76.1 20.3Q76.5 20.3 76.5 20.9Q76.4 21.4 76.2 21.5Q75.9 21.5 75.9 23.3Q75.8 25.0 75.3 26.4Q74.8 27.8 73.9 28.9Q73.1 30.0 71.9 30.9Q70.7 31.7 67.7 32.7Q64.7 33.7 56.7 34.7Q48.7 35.8 48.1 36.1Q47.5 36.3 47.3 36.7Q47.0 37.2 47.4 37.5Q47.8 37.8 48.7 37.5Q49.7 37.2 49.6 36.9Q49.5 36.6 49.7 36.9Q49.9 37.1 50.4 37.0Q50.9 37.0 50.9 36.6Q50.9 36.2 51.3 36.5Q51.6 36.9 59.2 36.2Q66.8 35.5 68.3 35.1Q69.9 34.8 71.7 34.1Q73.5 33.3 74.9 32.2Q76.2 31.1 77.0 29.5Q77.8 27.8 78.0 26.0Q78.2 24.2 77.7 21.7Z" fill="#F2CD78"/>'
    +'<path d="M38.5 60.4Q38.3 60.5 38.5 60.9Q38.6 61.3 38.9 61.8Q39.3 62.2 39.7 62.3Q40.1 62.5 40.5 62.9Q40.9 63.3 41.5 63.5Q42.1 63.8 42.2 64.1Q42.2 64.3 42.5 64.2Q42.8 64.1 43.0 64.2Q43.1 64.4 43.9 64.4Q44.7 64.4 44.8 64.5Q44.9 64.6 46.1 64.6Q47.3 64.6 47.5 64.7Q47.7 64.9 48.2 64.6Q48.6 64.4 49.2 64.5Q49.8 64.5 49.8 64.3Q49.9 64.1 50.7 63.8Q51.6 63.6 52.3 62.9Q53.1 62.2 52.7 61.4Q52.3 60.5 51.9 60.4Q51.6 60.3 51.5 60.1Q51.4 59.9 51.1 59.9Q50.8 59.9 50.7 59.7Q50.6 59.5 50.2 59.6Q49.8 59.7 49.7 59.5Q49.7 59.3 48.6 59.4Q47.5 59.5 46.6 59.3Q45.7 59.0 45.7 59.1Q45.7 59.3 45.4 59.4Q45.2 59.5 44.6 59.4Q44.1 59.3 43.4 59.5Q42.7 59.7 42.1 59.6Q41.4 59.5 41.1 59.8Q40.9 60.1 40.2 59.9Q39.5 59.8 39.4 60.1Q39.4 60.3 39.0 60.3Q38.6 60.3 38.5 60.4Z" fill="#fff"/>'
    +'<path d="M21.9 28.7Q21.2 28.6 20.7 29.0Q20.2 29.4 20.1 29.8Q19.9 30.2 20.0 30.8Q20.1 31.4 20.5 31.8Q21.0 32.3 21.6 32.3Q22.2 32.4 22.6 32.2Q22.9 32.1 23.2 31.6Q23.5 31.1 23.5 30.4Q23.5 29.7 23.0 29.2Q22.6 28.7 21.9 28.7ZM29.9 16.7Q29.5 16.2 29.3 16.1Q29.1 15.9 28.0 16.1Q26.9 16.2 26.0 16.7Q25.1 17.2 24.2 18.1Q23.3 18.9 22.6 19.9Q21.9 21.0 21.5 21.9Q21.2 22.8 21.2 23.4Q21.2 23.9 21.5 24.5Q21.8 25.0 22.1 25.2Q22.5 25.4 23.1 25.5Q23.8 25.5 24.4 25.2Q25.0 24.9 25.4 24.0Q25.9 23.1 26.6 22.2Q27.4 21.2 28.7 20.1Q30.1 19.0 30.2 18.1Q30.3 17.2 29.9 16.7Z" fill="#FFFDF0"/></g>';
  const NELITA_WAJAH={
    senang:'<path d="M37 52q4-5 8 0M55 52q4-5 8 0"/><path d="M45 58q5 5 10 0"/>',
    semangat:'<circle cx="41" cy="51" r="3.6" fill="#163E7A" stroke="none"/><circle cx="59" cy="51" r="3.6" fill="#163E7A" stroke="none"/><circle cx="42.3" cy="49.7" r="1.2" fill="#fff" stroke="none"/><circle cx="60.3" cy="49.7" r="1.2" fill="#fff" stroke="none"/><path d="M42 57h16q0 9-8 9t-8-9z" fill="#163E7A"/><path d="M46 63q4-2.5 8 0" stroke="#F49FB0" stroke-width="2.4"/>',
    tenang:'<path d="M37 51q4 4 8 0M55 51q4 4 8 0"/><path d="M45 58q5 4 10 0"/>',
    santai:'<circle cx="41" cy="52" r="3" fill="#163E7A" stroke="none"/><path d="M55 52h8"/><path d="M44 58q6 5 12 0"/>',
    sedih:'<path d="M36 46l7-2.5M64 46l-7-2.5"/><circle cx="41" cy="52" r="3" fill="#163E7A" stroke="none"/><circle cx="59" cy="52" r="3" fill="#163E7A" stroke="none"/><path d="M45 62q5-4 10 0"/><path d="M63 56q-2.5 4 0 5.5t0-5.5z" fill="#9CCBF0" stroke="#4A86C8" stroke-width="1.5"/>'
  };
  const NELITA_KILAU='<g class="nelita-kilau"><path d="M0-9L4-1.5Q5 1 2 1H-1Q-3.5 1-2.5-1.5Z"/><path d="M7 3L13 0Q15.5-1 15 2L14 4Q13 6 10 5.5L6 5Z"/></g>';
  function nelita(ekspresi="senang",ukuran=72){
    const e=NELITA_WAJAH[ekspresi]?ekspresi:"senang",pipi=e==="sedih"?"":'<ellipse cx="33.5" cy="60" rx="4.5" ry="3" fill="#F4A493" stroke="none"/><ellipse cx="66.5" cy="58" rx="4.5" ry="3" fill="#F4A493" stroke="none"/>';
    return '<span class="nelita nelita-'+e+'" aria-hidden="true" style="--nelita:'+(+ukuran||72)+'px"><svg viewBox="0 0 100 100" fill="none" stroke="#163E7A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+NELITA_BADAN
      +'<g stroke-width="3" transform="translate(50.7 25.5) rotate(-5) scale(1.15) translate(-50 -56)">'+pipi+NELITA_WAJAH[e]+'</g>'+(e==="senang"||e==="semangat"?NELITA_KILAU:"")+'</svg></span>';
  }
  // Nelita muncul di pojok bawah dengan balon percakapan; pesan berganti satu per satu, lalu pamit sendiri.
  // daftar: [[ekspresi, teks], ...]. Ketuk Nelita atau tombol x untuk menutup.
  function nelitaSapa(daftar,jeda=2600){
    document.querySelector(".nelita-sapa")?.remove();
    const w=document.createElement("div");w.className="nelita-sapa";w.setAttribute("role","status");w.setAttribute("aria-live","polite");
    w.innerHTML='<div class="ns-balon"><button type="button" class="ns-tutup" aria-label="Tutup">×</button><p></p></div><div class="ns-tokoh"></div>';
    document.body.appendChild(w);
    let i=0,t=null;const p=w.querySelector("p"),tokoh=w.querySelector(".ns-tokoh");
    const luar=e=>{if(!w.contains(e.target))tutup();};
    const tutup=()=>{clearTimeout(t);document.removeEventListener("pointerdown",luar,true);w.classList.add("pamit");setTimeout(()=>w.remove(),260);};
    document.addEventListener("pointerdown",luar,true);
    const tampil=()=>{const [e,teks]=daftar[i];tokoh.innerHTML=nelita(e,78);p.textContent=teks;p.classList.remove("ganti");void p.offsetWidth;p.classList.add("ganti");
      t=setTimeout(()=>{i++;if(i<daftar.length)tampil();else tutup();},i<daftar.length-1?jeda:jeda*2);};
    w.querySelector(".ns-tutup").onclick=tutup;tokoh.onclick=tutup;
    tampil();
  }
  // layar pembuka ala aplikasi: logo di tengah, Nelita mengintip dari bawah dan menyapa lewat balon percakapan.
  // daftar: [[ekspresi, teks], ...]. Ketuk di mana saja untuk melewati.
  function nelitaPembuka(daftar,jeda=2000){
    document.querySelector(".nelita-pembuka")?.remove();
    const w=document.createElement("div");w.className="nelita-pembuka";w.setAttribute("role","status");w.setAttribute("aria-live","polite");
    w.innerHTML='<div class="np-logo"><span class="lt-merk">Lima<em>test</em></span><small>SMP Negeri 5 Kota Tangerang</small></div><div class="np-bawah"><div class="ns-balon np-balon"><p></p></div><div class="np-tokoh"></div></div><span class="np-lewati">Ketuk untuk lanjut</span>';
    document.body.appendChild(w);
    const p=w.querySelector("p"),tokoh=w.querySelector(".np-tokoh"),balon=w.querySelector(".np-balon");let i=0,t=null,selesai=false;
    const tutup=()=>{if(selesai)return;selesai=true;clearTimeout(t);w.classList.add("pamit");setTimeout(()=>w.remove(),400);};
    const tampil=()=>{const [e,teks]=daftar[i];tokoh.innerHTML=nelita(e,200);p.textContent=teks;balon.classList.remove("ganti");void balon.offsetWidth;balon.classList.add("ganti");
      t=setTimeout(()=>{i++;if(i<daftar.length)tampil();else tutup();},i<daftar.length-1?jeda:jeda*1.4);};
    w.onclick=tutup;
    t=setTimeout(tampil,700);
  }
  window.LT={konfirmasi,kelasRingkas,salin,yakinHapus,rumus,catatAktif,lalu,toast,sapaan,ik,salam,chipMapel,nelita,nelitaSapa,nelitaPembuka,lima:nelita,setWho:t=>{const w=document.getElementById("who");if(w)w.textContent=t;}};
  function kaki(){if(document.querySelector(".lt-kaki"))return;const f=document.createElement("footer");f.className="lt-kaki";f.textContent="© Tim IT & Kurikulum SMPN 5 Tangerang";document.body.appendChild(f);}
  // putaran memuat selama teks "Memeriksa akun..." tampil; hilang begitu teksnya diganti
  function memuat(){const g=document.getElementById("gateMsg");if(!g||!/Memeriksa/.test(g.textContent))return;
    g.classList.add("lt-memuat");new MutationObserver((_,o)=>{g.classList.remove("lt-memuat");o.disconnect();}).observe(g,{childList:true,characterData:true,subtree:true});}
  const siap=()=>{if(HAL_GURU.includes(HALAMAN))document.body.classList.add("lt-guru");bilah();kaki();memuat();};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",siap);else siap();
  // kotak isian tidak tertutup keyboard HP: beri ruang di bawah lalu geser kotak ke tengah layar yang terlihat
  (function(){
    const vv=window.visualViewport;if(!vv)return;let el=null,t=null;
    const isian=x=>x&&(x.tagName==="TEXTAREA"||(x.tagName==="INPUT"&&!/^(checkbox|radio|button|submit|file|range|color)$/.test(x.type)));
    const atur=()=>{
      if(!el)return;const kb=Math.max(0,innerHeight-vv.height-vv.offsetTop);
      document.body.style.paddingBottom=kb>80?(kb+40)+"px":"";
      const bar=document.querySelector(".bar,.appbar");const atas=vv.offsetTop+(bar&&getComputedStyle(bar).position==="sticky"?bar.offsetHeight:0)+12,bawah=vv.offsetTop+vv.height-12;
      const r=el.getBoundingClientRect();
      if(r.bottom>bawah||r.top<atas)scrollBy({top:r.bottom>bawah?Math.min(r.bottom-bawah,r.top-atas):r.top-atas,behavior:"smooth"});
    };
    document.addEventListener("focusin",e=>{if(!isian(e.target))return;el=e.target;clearTimeout(t);t=setTimeout(atur,350);});
    document.addEventListener("focusout",()=>{el=null;clearTimeout(t);t=setTimeout(()=>{if(!el)document.body.style.paddingBottom="";},250);});
    vv.addEventListener("resize",()=>{clearTimeout(t);t=setTimeout(atur,120);});
  })();
  // ---------- sirene lewat elemen <audio> (WAV dibuat di HP) ----------
  // Lebih andal di iPhone: tidak ikut dibisukan saklar senyap & bisa diputar lagi setelah kembali dari aplikasi lain
  (function(){
    let el=null,siap=false,nyala=false;
    function buatWav(){
      const sr=22050,dur=2,n=Math.floor(sr*dur),buf=new ArrayBuffer(44+n*2),v=new DataView(buf);
      const tulis=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i));};
      tulis(0,"RIFF");v.setUint32(4,36+n*2,true);tulis(8,"WAVEfmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
      v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tulis(36,"data");v.setUint32(40,n*2,true);
      let fase=0;for(let i=0;i<n;i++){const t=i/sr,f=Math.floor(t*6)%2===0?1700:2900;fase+=f/sr;
        v.setInt16(44+i*2,(fase%1)<0.5?32000:-32000,true);}
      return URL.createObjectURL(new Blob([buf],{type:"audio/wav"}));
    }
    function siapkan(){
      try{if(navigator.audioSession)navigator.audioSession.type="playback";}catch(e){}
      if(siap)return;try{el=el||new Audio(buatWav());el.loop=true;el.volume=1;el.setAttribute("playsinline","");
        const p=el.play();if(p&&p.then)p.then(()=>{if(!nyala){el.pause();el.currentTime=0;}siap=true;}).catch(()=>{});}catch(e){}
    }
    // dibuka (unlock) saat tombol tes suara diketuk, supaya bisa diputar lagi nanti tanpa sentuhan
    LT.sirene={
      siapkan,
      nyala(){nyala=true;try{el=el||new Audio(buatWav());el.loop=true;el.volume=1;el.play().catch(()=>{});}catch(e){}},
      mati(){nyala=false;try{if(el){el.pause();el.currentTime=0;}}catch(e){}},
      get aktif(){return nyala;}
    };
  })();
  if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
})();
