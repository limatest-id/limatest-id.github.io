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
  // maskot "Lima": angka 5 gendut berwarna butter, garis biru tua, wajah di kepala (bagian atas).
  // Ekspresi: senang, semangat, tenang, santai, sedih. Tanda petik "kilau" berpindah-pindah (senang, semangat).
  const LIMA_BENTUK='<rect x="18" y="8" width="66" height="33" rx="15"/><rect x="18" y="16" width="42" height="52" rx="16"/><path d="M50 38H70C85 38 90 51 90 66C90 85 75 95 54 95C34 95 19 91 19 82C19 74 26 69 40 69Z"/>';
  const LIMA_BADAN='<g fill="#163E7A" stroke="#163E7A" stroke-width="7">'+LIMA_BENTUK+'</g><g fill="#F5E2A0" stroke="none">'+LIMA_BENTUK+'</g>'
    +'<path d="M30 87Q55 93 80 83" stroke="#ECCB72" stroke-width="5" opacity=".7"/>'
    +'<path d="M84 39.5L58 41.5" stroke-width="3.2"/>'
    +'<path d="M22 69.5Q33 67.5 39 70.5Q44 73.5 48 71Q50 67.5 45 67Q41 67 38 69" fill="#fff" stroke-width="3"/>'
    +'<ellipse cx="27" cy="17" rx="3" ry="5" transform="rotate(35 27 17)" fill="#fff" stroke="none" opacity=".9"/><circle cx="23.5" cy="27" r="1.8" fill="#fff" stroke="none" opacity=".9"/>';
  const LIMA_WAJAH={
    senang:'<path d="M37 52q4-5 8 0M55 52q4-5 8 0"/><path d="M45 58q5 5 10 0"/>',
    semangat:'<circle cx="41" cy="51" r="3.6" fill="#163E7A" stroke="none"/><circle cx="59" cy="51" r="3.6" fill="#163E7A" stroke="none"/><circle cx="42.3" cy="49.7" r="1.2" fill="#fff" stroke="none"/><circle cx="60.3" cy="49.7" r="1.2" fill="#fff" stroke="none"/><path d="M42 57h16q0 9-8 9t-8-9z" fill="#163E7A"/><path d="M46 63q4-2.5 8 0" stroke="#F49FB0" stroke-width="2.4"/>',
    tenang:'<path d="M37 51q4 4 8 0M55 51q4 4 8 0"/><path d="M45 58q5 4 10 0"/>',
    santai:'<circle cx="41" cy="52" r="3" fill="#163E7A" stroke="none"/><path d="M55 52h8"/><path d="M44 58q6 5 12 0"/>',
    sedih:'<path d="M36 46l7-2.5M64 46l-7-2.5"/><circle cx="41" cy="52" r="3" fill="#163E7A" stroke="none"/><circle cx="59" cy="52" r="3" fill="#163E7A" stroke="none"/><path d="M45 62q5-4 10 0"/><path d="M63 56q-2.5 4 0 5.5t0-5.5z" fill="#9CCBF0" stroke="#4A86C8" stroke-width="1.5"/>'
  };
  const LIMA_KILAU='<g class="lima-kilau"><path d="M0-9L4-1.5Q5 1 2 1H-1Q-3.5 1-2.5-1.5Z"/><path d="M7 3L13 0Q15.5-1 15 2L14 4Q13 6 10 5.5L6 5Z"/></g>';
  function lima(ekspresi="senang",ukuran=72){
    const e=LIMA_WAJAH[ekspresi]?ekspresi:"senang",pipi=e==="sedih"?"":'<ellipse cx="34" cy="58" rx="4.5" ry="3" fill="#F49FB0" opacity=".75" stroke="none"/><ellipse cx="66" cy="58" rx="4.5" ry="3" fill="#F49FB0" opacity=".75" stroke="none"/>';
    return '<span class="lima lima-'+e+'" aria-hidden="true" style="--lima:'+(+ukuran||72)+'px"><svg viewBox="0 0 100 100" fill="none" stroke="#163E7A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+LIMA_BADAN
      +'<g stroke-width="4" transform="translate(51 24) scale(.74) translate(-50 -55)">'+pipi+LIMA_WAJAH[e]+'</g>'+(e==="senang"||e==="semangat"?LIMA_KILAU:"")+'</svg></span>';
  }
  window.LT={konfirmasi,kelasRingkas,salin,yakinHapus,rumus,catatAktif,lalu,toast,sapaan,ik,salam,chipMapel,lima,setWho:t=>{const w=document.getElementById("who");if(w)w.textContent=t;}};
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
