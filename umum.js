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
  const NELITA_BADAN='<g stroke="none"><path d="M40.2 93.0C28.1 92.2 19.6 88.0 16.3 81.0C15.3 78.8 15.0 77.3 15.0 74.1C15.0 69.5 15.9 67.2 19.2 63.9C21.0 62.0 21.2 61.7 21.2 59.8C21.2 58.0 21.0 57.7 19.2 55.8C15.0 51.4 14.3 48.5 14.3 36.4C14.3 23.1 15.2 19.1 19.3 14.9C22.8 11.3 26.4 10.1 38.2 8.6C49.7 7.2 63.7 6.6 68.0 7.4C74.2 8.5 78.3 12.6 80.1 19.6C81.8 26.3 80.3 31.8 75.9 34.9C74.3 36.1 73.7 37.1 73.7 38.7C73.7 40.4 74.1 41.1 76.1 42.6C81.6 46.7 84.9 52.7 85.8 60.1C87.6 74.8 79.0 86.1 62.4 90.6C56.2 92.3 46.4 93.3 40.2 93.0Z" fill="#163E7A"/>'
    +'<path d="M40.2 90.7C26.1 89.8 17.6 83.9 17.2 74.7C16.9 67.1 22.4 61.9 30.5 62.2C33.6 62.3 35.3 63.0 37.7 65.1C38.8 66.1 39.9 66.8 41.0 67.3C44.1 68.7 49.3 68.6 52.6 67.1C58.4 64.3 57.9 58.4 51.6 56.4C48.7 55.5 45.9 55.5 39.8 56.6C35.4 57.3 35.1 57.3 33.1 57.5C24.2 58.2 18.6 54.5 17.1 47.0C16.3 43.1 16.2 32.1 16.9 26.1C17.9 17.7 21.7 13.8 30.5 12.1C41.2 10.0 61.7 8.5 67.2 9.5C72.9 10.5 76.3 14.0 77.8 20.2C79.8 27.8 77.4 32.7 70.7 34.9C67.9 35.8 65.8 36.1 58.4 36.6C49.2 37.4 47.2 37.9 47.6 39.7C47.9 40.8 48.5 41.0 50.8 40.6C69.2 37.4 81.6 45.0 83.6 60.6C85.4 75.8 74.9 86.7 55.7 89.7C50.2 90.6 44.3 90.9 40.2 90.7ZM44.6 65.2C42.3 64.8 41.1 64.2 39.5 62.7C39.0 62.3 38.3 61.7 37.8 61.4C36.6 60.5 36.6 60.2 38.0 60.0C38.4 59.9 39.6 59.7 40.7 59.5C46.0 58.6 49.3 58.7 51.7 59.8C54.8 61.1 53.7 63.9 49.7 64.9C48.8 65.1 45.4 65.3 44.6 65.2ZM52.6 28.5C54.3 27.7 55.3 25.8 54.6 24.8C54.1 24.3 53.5 24.3 53.0 24.9C52.8 25.1 52.7 25.4 52.7 25.5C52.7 25.6 52.5 25.8 52.4 26.0C51.5 27.0 50.2 26.9 49.2 25.7C48.0 24.4 46.5 25.6 47.5 27.2C48.5 28.8 50.8 29.4 52.6 28.5ZM37.8 26.6C38.0 26.4 38.2 26.1 38.3 25.7C38.9 24.0 40.6 23.8 41.6 25.3C42.3 26.2 43.0 26.4 43.5 25.8C44.3 24.9 43.0 22.8 41.3 22.2C39.2 21.4 36.8 22.8 36.2 25.0C35.8 26.4 36.8 27.4 37.8 26.6ZM59.5 23.9C59.6 23.8 59.8 23.4 59.9 23.1C60.5 21.3 62.4 21.2 63.4 22.9C64.0 23.9 65.4 23.6 65.4 22.5C65.4 21.3 64.1 19.9 62.7 19.5C60.4 18.9 57.8 20.7 57.8 23.0C57.8 24.1 58.7 24.6 59.5 23.9Z" fill="#F5E2A0"/>'
    +'<path d="M39.3 90.4C39.0 90.4 37.6 90.2 36.3 90.1C30.8 89.4 25.9 87.6 22.8 85.0C22.3 84.6 21.9 84.3 21.9 84.3C21.7 84.3 20.1 82.4 19.7 81.7C18.6 80.0 17.5 77.4 17.8 76.9C18.1 76.5 18.3 76.7 19.2 78.0C21.9 82.3 26.3 84.9 32.3 85.8C39.3 86.9 50.7 85.8 58.0 83.3C68.0 79.9 74.0 74.8 76.9 67.1C79.7 59.9 79.0 51.7 75.0 45.8C74.4 45.0 74.5 44.5 75.1 45.0C76.6 46.1 78.4 48.2 79.8 50.3C80.5 51.3 81.9 54.2 81.9 54.5C81.9 54.5 82.1 55.0 82.2 55.5C82.4 55.9 82.6 56.5 82.6 56.6C82.6 56.8 82.7 57.3 82.8 57.6C82.9 58.0 83.1 58.7 83.1 59.2C83.2 59.8 83.3 60.3 83.3 60.3C83.4 60.5 83.5 62.5 83.5 64.3C83.5 72.8 78.8 80.4 70.8 84.6C70.4 84.8 69.9 85.1 69.6 85.3C69.1 85.6 66.4 86.7 65.6 87.0C65.4 87.1 65.0 87.2 64.8 87.3C64.5 87.5 63.8 87.7 61.5 88.4C60.2 88.7 58.0 89.2 57.0 89.3C56.6 89.4 55.9 89.5 55.5 89.5C54.5 89.7 51.2 90.1 48.9 90.3C46.7 90.5 40.3 90.6 39.3 90.4ZM30.2 57.4C30.1 57.3 29.6 57.3 29.2 57.3C28.4 57.3 27.2 57.1 26.6 56.8C26.3 56.8 26.0 56.7 25.8 56.6C24.9 56.5 22.6 55.2 22.1 54.6C21.8 54.3 21.3 53.9 21.0 53.7C20.8 53.6 20.5 53.3 20.4 53.2C20.3 53.1 20.0 52.8 19.8 52.5C19.3 52.0 19.3 51.8 19.6 51.6C19.8 51.6 20.0 51.4 20.0 51.2C20.2 50.8 20.6 50.9 21.6 51.7C25.7 54.7 30.8 55.4 39.9 53.9C44.5 53.2 47.2 53.3 49.9 54.1C51.8 54.7 53.5 55.8 54.2 56.7C54.7 57.4 54.3 57.5 53.4 56.8C52.8 56.3 52.5 56.2 52.1 56.2C51.9 56.2 51.3 56.1 50.8 55.9C49.9 55.7 49.2 55.6 47.8 55.4C46.3 55.3 45.7 55.4 43.1 55.8C42.7 55.8 42.0 55.9 41.5 56.0C40.5 56.1 39.6 56.3 38.8 56.5C38.4 56.6 37.7 56.7 37.1 56.8C36.5 56.9 35.5 57.0 34.8 57.1C34.0 57.2 33.1 57.3 32.8 57.3C32.4 57.3 31.7 57.4 31.3 57.4C30.8 57.4 30.4 57.4 30.2 57.4ZM47.4 37.7C46.9 36.6 47.5 36.2 49.7 35.8C51.2 35.6 53.6 35.2 54.7 35.1C66.1 33.9 70.6 32.6 73.4 29.8C75.6 27.4 76.3 24.8 75.8 20.5C75.7 19.9 75.7 19.9 76.2 19.8C76.4 19.7 76.7 19.4 76.9 19.3C77.2 18.9 77.2 18.9 77.6 20.1C78.3 22.3 78.4 26.4 77.8 28.4C76.6 32.4 72.2 35.1 65.6 35.8C65.1 35.8 64.2 35.9 63.7 36.0C63.2 36.1 62.4 36.1 62.0 36.1C61.6 36.1 61.1 36.2 61.0 36.2C60.8 36.3 59.8 36.4 58.8 36.4C55.1 36.5 49.9 37.2 48.6 37.7C47.5 38.2 47.6 38.2 47.4 37.7Z" fill="#F2CD78"/>'
    +'<path d="M44.8 65.0C42.6 64.7 41.4 64.1 39.5 62.4C38.9 61.9 38.2 61.4 37.9 61.1C37.1 60.7 37.1 60.4 37.7 60.5C38.2 60.6 38.9 60.4 39.2 60.1C39.6 59.8 42.4 59.4 44.5 59.4C44.8 59.4 45.1 59.3 45.2 59.2C45.4 59.0 47.9 59.0 48.1 59.2C48.2 59.4 48.4 59.4 48.9 59.3C50.9 59.1 53.3 60.5 53.3 61.9C53.3 63.9 48.8 65.6 44.8 65.0Z" fill="#fff"/>'
    +'<path d="M21.0 32.4C19.5 31.7 19.9 29.2 21.5 28.7C22.8 28.4 24.0 29.6 23.7 30.9C23.5 32.3 22.2 32.9 21.0 32.4ZM22.6 25.6C19.5 24.5 22.6 18.1 27.1 16.3C29.1 15.5 30.7 16.4 30.5 18.3C30.4 19.1 30.2 19.4 29.1 20.2C27.9 21.0 26.7 22.3 26.0 23.5C25.7 24.0 25.4 24.6 25.2 24.9C24.7 25.6 23.6 25.9 22.6 25.6Z" fill="#FFFDF0"/></g>';
  const NELITA_WAJAH={
    senang:'<path d="M37.5 52q3.5-4.5 7 0M55.5 52q3.5-4.5 7 0"/><path d="M46.5 57.5q3.5 3.5 7 0"/>',
    semangat:'<circle cx="41" cy="51" r="3.6" fill="#163E7A" stroke="none"/><circle cx="59" cy="51" r="3.6" fill="#163E7A" stroke="none"/><circle cx="42.3" cy="49.7" r="1.2" fill="#fff" stroke="none"/><circle cx="60.3" cy="49.7" r="1.2" fill="#fff" stroke="none"/><path d="M42 57h16q0 9-8 9t-8-9z" fill="#163E7A"/><path d="M46 63q4-2.5 8 0" stroke="#F49FB0" stroke-width="2.4"/>',
    tenang:'<path d="M37 51q4 4 8 0M55 51q4 4 8 0"/><path d="M45 58q5 4 10 0"/>',
    santai:'<circle cx="41" cy="52" r="3" fill="#163E7A" stroke="none"/><path d="M55 52h8"/><path d="M44 58q6 5 12 0"/>',
    sedih:'<path d="M36 46l7-2.5M64 46l-7-2.5"/><circle cx="41" cy="52" r="3" fill="#163E7A" stroke="none"/><circle cx="59" cy="52" r="3" fill="#163E7A" stroke="none"/><path d="M45 62q5-4 10 0"/><path d="M63 56q-2.5 4 0 5.5t0-5.5z" fill="#9CCBF0" stroke="#4A86C8" stroke-width="1.5"/>'
  };
  const NELITA_KILAU='<g class="nelita-kilau"><path d="M0-9L4-1.5Q5 1 2 1H-1Q-3.5 1-2.5-1.5Z"/><path d="M7 3L13 0Q15.5-1 15 2L14 4Q13 6 10 5.5L6 5Z"/></g>';
  function nelita(ekspresi="senang",ukuran=72){
    const e=NELITA_WAJAH[ekspresi]?ekspresi:"senang",pipi=e==="sedih"?"":'<ellipse cx="33" cy="58.5" rx="3.4" ry="2.3" fill="#F4A493" stroke="none"/><ellipse cx="67" cy="58.5" rx="3.4" ry="2.3" fill="#F4A493" stroke="none"/>';
    return '<span class="nelita nelita-'+e+'" aria-hidden="true" style="--nelita:'+(+ukuran||72)+'px"><svg viewBox="0 0 100 100" fill="none" stroke="#163E7A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+NELITA_BADAN
      +'<g stroke-width="1.8" transform="translate(50.7 25.5) rotate(-5) scale(1.15) translate(-50 -56)">'+pipi+NELITA_WAJAH[e]+'</g>'+(e==="senang"||e==="semangat"?NELITA_KILAU:"")+'</svg></span>';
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
