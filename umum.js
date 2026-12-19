// limatest - fungsi bersama: bilah atas, jendela konfirmasi, notifikasi, sapaan.
(function(){
  document.body?.classList.add("lt-app");
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function bilah(){
    const h=document.querySelector("header.appbar");if(!h)return;
    const kembali=h.dataset.kembali,teks=h.dataset.kembaliTeks||"Beranda";
    h.innerHTML=`<img class="logo" src="logo.png?v=2" alt="Logo SMP Negeri 5"><div class="tt"><b><span class="lt-merk">Lima<em>test</em></span>${h.dataset.judul?" · "+esc(h.dataset.judul):""}</b><span>SMP Negeri 5 Kota Tangerang</span></div>
      ${kembali?`<a class="lt-header-back" href="${esc(kembali)}">${esc(teks)}</a>`:""}<div class="lt-akun" id="ltAkun"><button class="lt-akun-tombol" id="ltAkunTombol" type="button" aria-haspopup="menu" aria-expanded="false"><span class="lt-avatar" id="ltAvatar">?</span><span class="lt-akun-nama" id="ltNama">Profil</span><span class="lt-chevron">⌄</span></button><div class="lt-akun-menu" id="ltAkunMenu" role="menu" hidden><button type="button" data-profil="lihat">Profil saya</button><button type="button" data-profil="edit">Edit profil</button><button type="button" data-profil="sandi" id="ltMenuSandi">Ganti kata sandi</button><button type="button" data-profil="keluar" class="lt-menu-keluar">Keluar</button></div></div>`;
    h.querySelector("#ltAkunTombol").onclick=()=>{const m=h.querySelector("#ltAkunMenu"),b=h.querySelector("#ltAkunTombol");m.hidden=!m.hidden;b.setAttribute("aria-expanded",String(!m.hidden));};
    h.querySelector("#ltAkunMenu").onclick=async e=>{
      const b=e.target.closest("[data-profil]");if(!b)return;
      h.querySelector("#ltAkunMenu").hidden=true;h.querySelector("#ltAkunTombol").setAttribute("aria-expanded","false");
      if(b.dataset.profil==="keluar"){if(!await konfirmasi("Logout dari limatest?","Kamu perlu login lagi untuk melanjutkan.","Logout",true))return;try{await window.firebase?.auth?.().signOut();}catch(e){}location.href="./";return;}
      bukaProfil(b.dataset.profil);
    };
    document.addEventListener("pointerdown",e=>{if(!h.querySelector("#ltAkun")?.contains(e.target)){const m=h.querySelector("#ltAkunMenu");if(m)m.hidden=true;h.querySelector("#ltAkunTombol")?.setAttribute("aria-expanded","false");}});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"){const m=h.querySelector("#ltAkunMenu");if(m)m.hidden=true;h.querySelector("#ltAkunTombol")?.setAttribute("aria-expanded","false");document.querySelector(".lt-profil-ov")?.remove();}});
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
    if(d)perbaruiIdentitas(d);
    if(d&&(d.peran==="guru"||d.peran==="admin_pembantu"||d.peran==="admin")){navGuru(d);pembukaGuru(d);}
    const rapi=w=>w===w.toUpperCase()?w.charAt(0)+w.slice(1).toLowerCase():w;
    const nama=String(d?.nama||"");const depan=rapi(String(d?.panggilan||nama.split(/\s+/).find(w=>!/\.$/.test(w))||nama||""));
    if(d?.peran==="siswa")return depan;
    const inggris=(d?.mapel||[]).some(m=>/bahasa\s+inggris/i.test(m));
    return (inggris?(d.jk==="L"?"Mr. ":d.jk==="P"?"Miss ":""):(d?.jk==="L"?"Pak ":d?.jk==="P"?"Bu ":""))+depan;
  }
  // ---------- panel guru: layar pembuka Nelita, sekali per sesi browser ----------
  function pembukaGuru(d){
    if(!HAL_GURU.includes(HALAMAN))return;
    try{if(sessionStorage.getItem("lt-nelita-guru"))return;sessionStorage.setItem("lt-nelita-guru","1");}catch(e){return;}
    const sebutan=d.jk==="L"?"Pak Guru":d.jk==="P"?"Bu Guru":"Bapak/Ibu Guru";
    const mulai=()=>nelitaPembuka([["senang","Hai! Aku Nelita, alias NEgeri LIma TAngerang."],["semangat","Semangat, "+sebutan+"!"]]);
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mulai);else mulai();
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
    const bar=document.querySelector("header.appbar");if(bar){const akun=bar.querySelector(".lt-akun");if(akun)bar.insertBefore(n,akun);else bar.append(n);}else document.body.prepend(n);document.body.classList.add("lt-ada-nav");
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
  const warnaMapel=nama=>{const m=MAPEL.find(x=>x[0].test(String(nama||"")))||[0,"#FDF7E2","#4D3C0C"];return {bg:m[1],ink:m[2]};};
  // warna post-it menurut urutan (bukan mapel): kuning, ungu, hijau, pink, biru, peach, tosca, hijau muda; lalu mengulang
  const POSTIT=[["#FFE45C","#1D2B5E"],["#DDD3F7","#3F2F82"],["#BDEBCF","#13553A"],["#F9C6D4","#7A2442"],["#BFE0FA","#17407A"],["#FFD0B0","#7A3414"],["#B5E8EE","#0F5560"],["#D7F0A8","#34570F"]];
  const postit=i=>{const p=POSTIT[((+i||0)%POSTIT.length+POSTIT.length)%POSTIT.length];return {bg:p[0],ink:p[1]};};
  const ik=n=>'<i class="ic ic-'+n+'" aria-hidden="true"></i>';   // ikon SVG (lihat gaya.css)
  // maskot "Nelita" (Negeri Lima Tangerang): gambar rancangan asli di folder nelita/, satu file per ekspresi
  // (badan + hiasan terpisah supaya hiasannya bisa bergerak).
  // Ekspresi: senang, semangat, tenang, kaget, santai, bingung (sedih = bingung).
  const NELITA_EKSPRESI=["senang","semangat","tenang","kaget","santai","bingung"];
  function nelita(ekspresi="senang",ukuran=72){
    const e=NELITA_EKSPRESI.includes(ekspresi)?ekspresi:ekspresi==="sedih"?"bingung":"senang";
    return '<span class="nelita nelita-'+e+'" aria-hidden="true" style="--nelita:'+(+ukuran||72)+'px"><i class="nl-b"><img src="nelita/'+e+'.webp" alt="" draggable="false"><img class="nl-d" src="nelita/'+e+'-d.webp" alt="" draggable="false"></i></span>';
  }
  const lima=nelita;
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
  // tema musiman: aksen halaman di luar ujian berganti tiap periode (pink saat PTS, mint saat PAS); layar ujian tetap tenang
  try{const b=new Date().getMonth()+1,m=[3,9,10].includes(b)?"pink":[5,6,11,12].includes(b)?"mint":"";if(m)document.documentElement.dataset.musim=m;}catch(e){}

  // ---------- profil akun: foto & nama tampilan tersimpan di dokumen users ----------
  let profilAktif=null,profilUid=null;
  const labelPeran={admin:"ADMIN",admin_pembantu:"Admin",guru:"Guru",siswa:"Peserta didik"};
  function perbaruiIdentitas(d){
    profilAktif=d||profilAktif;
    const nama=String(d?.namaTampilan||d?.nama||"Pengguna"),avatar=document.getElementById("ltAvatar"),teks=document.getElementById("ltNama");
    if(teks)teks.textContent=nama;
    if(avatar){avatar.textContent=nama.trim().charAt(0).toUpperCase()||"?";avatar.style.backgroundImage=d?.fotoProfil?"url('"+String(d.fotoProfil).replace(/['()\\\s]/g,"")+"')":"none";avatar.classList.toggle("ada-foto",!!d?.fotoProfil);}
    const sandi=document.getElementById("ltMenuSandi");if(sandi)sandi.hidden=d?.peran==="siswa";
  }
  function identitasDariAuth(){
    const h=document.querySelector("header.appbar"),fb=window.firebase;
    if(!h||!fb?.apps?.length||!fb.firestore)return;
    try{fb.auth().onAuthStateChanged(async u=>{
      if(!u){profilAktif=null;profilUid=null;return;}
      try{
        let id=u.uid,s=await fb.firestore().collection("users").doc(id).get();
        if(!s.exists&&u.email&&u.emailVerified){const m=await fb.firestore().collection("guruEmail").doc(u.email.toLowerCase()).get();if(m.exists){id=m.data().uid;s=await fb.firestore().collection("users").doc(id).get();}}
        if(!s.exists)return;profilUid=id;const foto=await fb.firestore().collection("fotoProfil").doc(id).get();perbaruiIdentitas({...s.data(),fotoProfil:foto.exists?foto.data().data:""});
      }catch(e){}
    });}catch(e){}
  }
  function tutupProfil(){document.querySelector(".lt-profil-ov")?.remove();}
  function bukaProfil(mode){
    const fb=window.firebase,u=fb?.auth?.().currentUser,d=profilAktif;if(!u||!d||!profilUid)return;
    tutupProfil();
    const nama=String(d.namaTampilan||d.nama||""),foto=d.fotoProfil||"",role=labelPeran[d.peran]||"Pengguna";
    const ov=document.createElement("div");ov.className="lt-profil-ov";
    ov.innerHTML='<section class="lt-profil-modal" role="dialog" aria-modal="true" aria-labelledby="ltProfilJudul"><button class="lt-profil-tutup" type="button" aria-label="Tutup">×</button><h2 id="ltProfilJudul"></h2><div class="lt-profil-isi"></div></section>';
    document.body.appendChild(ov);
    const isi=ov.querySelector(".lt-profil-isi"),judul=ov.querySelector("#ltProfilJudul");
    const rapi=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    judul.textContent=mode==="sandi"?"Ganti kata sandi":mode==="edit"?"Edit profil":"Profil saya";
    ov.querySelector(".lt-profil-tutup").onclick=tutupProfil;ov.onclick=e=>{if(e.target===ov)tutupProfil();};
    if(mode==="sandi"){
      const adaPassword=u.providerData?.some(p=>p.providerId==="password");
      isi.innerHTML=adaPassword?'<p class="lt-profil-ket">Khusus akun guru dan administrator. Masukkan kata sandi saat ini untuk verifikasi.</p><form id="ltFormSandi"><label>Kata sandi saat ini<input type="password" id="ltSandiLama" autocomplete="current-password" required></label><label>Kata sandi baru (minimal 8 karakter)<input type="password" id="ltSandiBaru" autocomplete="new-password" minlength="8" required></label><label>Ulangi kata sandi baru<input type="password" id="ltSandiUlang" autocomplete="new-password" required></label><p class="lt-profil-pesan" id="ltSandiPesan" role="status"></p><button class="lt-profil-simpan" type="submit">Simpan kata sandi</button></form>':'<p class="lt-profil-ket">Akun ini menggunakan login Google/belajar.id. Pengaturan kata sandi dilakukan melalui penyedia akun tersebut.</p>';
      const form=isi.querySelector("#ltFormSandi");if(form)form.onsubmit=async e=>{
        e.preventDefault();const lama=isi.querySelector("#ltSandiLama").value,baru=isi.querySelector("#ltSandiBaru").value,ulang=isi.querySelector("#ltSandiUlang").value,p=isi.querySelector("#ltSandiPesan"),btn=form.querySelector("button");
        if(baru.length<8){p.textContent="Kata sandi baru minimal 8 karakter.";return;}if(baru!==ulang){p.textContent="Kedua kata sandi baru tidak sama.";return;}
        btn.disabled=true;p.textContent="Memproses…";
        try{const cred=fb.auth.EmailAuthProvider.credential(u.email,lama);await u.reauthenticateWithCredential(cred);await u.updatePassword(baru);p.textContent="Kata sandi berhasil diperbarui.";form.reset();}
        catch(e){p.textContent=e.code==="auth/wrong-password"||e.code==="auth/invalid-credential"?"Kata sandi saat ini tidak sesuai.":e.code==="auth/weak-password"?"Kata sandi terlalu lemah.":"Gagal memperbarui kata sandi ("+(e.code||"error")+").";}
        btn.disabled=false;
      };
    }else if(mode==="edit"){
      isi.innerHTML='<div class="lt-profil-preview">'+(foto?'<img src="'+rapi(foto)+'" alt="Foto profil">':'<span>'+rapi(nama.charAt(0).toUpperCase()||"?")+'</span>')+'</div><label>Nama tampilan<input id="ltNamaEdit" maxlength="50" autocomplete="nickname"></label><label>Foto profil<input id="ltFotoFile" type="file" accept="image/jpeg,image/png,image/webp"></label><p class="lt-profil-ket">Foto akan diperkecil otomatis. Maksimal 2 MB sebelum diproses; gunakan foto JPG, PNG, atau WebP.</p><button type="button" class="lt-profil-hapusfoto" id="ltHapusFoto">Hapus foto</button><p class="lt-profil-pesan" id="ltEditPesan" role="status"></p><button class="lt-profil-simpan" id="ltSimpanProfil" type="button">Simpan perubahan</button>';
      isi.querySelector("#ltNamaEdit").value=nama;
      let fotoBaru=foto;
      const file=isi.querySelector("#ltFotoFile"),preview=isi.querySelector(".lt-profil-preview");
      file.onchange=()=>{const f=file.files?.[0];if(!f)return;if(!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>2*1024*1024){isi.querySelector("#ltEditPesan").textContent="Pilih foto JPG, PNG, atau WebP maksimal 2 MB.";file.value="";return;}
        const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const cv=document.createElement("canvas"),sc=Math.min(1,256/Math.max(im.width,im.height));cv.width=Math.round(im.width*sc);cv.height=Math.round(im.height*sc);cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height);let q=.78;fotoBaru=cv.toDataURL("image/jpeg",q);while(fotoBaru.length>38000&&q>.35){q-=.08;fotoBaru=cv.toDataURL("image/jpeg",q);}if(fotoBaru.length>39000){fotoBaru=foto;isi.querySelector("#ltEditPesan").textContent="Ukuran foto masih terlalu besar. Coba foto lain.";return;}preview.innerHTML='<img src="'+fotoBaru+'" alt="Pratinjau foto">';};im.onerror=()=>{isi.querySelector("#ltEditPesan").textContent="Foto tidak dapat dibaca.";};im.src=rd.result;};rd.readAsDataURL(f);};
      isi.querySelector("#ltHapusFoto").onclick=()=>{fotoBaru="";preview.innerHTML='<span>'+rapi(nama.charAt(0).toUpperCase()||"?")+'</span>';};
      isi.querySelector("#ltSimpanProfil").onclick=async()=>{const nm=isi.querySelector("#ltNamaEdit").value.trim(),p=isi.querySelector("#ltEditPesan"),btn=isi.querySelector("#ltSimpanProfil");if(nm.length<2){p.textContent="Nama tampilan minimal 2 karakter.";return;}
        btn.disabled=true;p.textContent="Menyimpan…";
        try{const db=fb.firestore(),batch=db.batch();batch.update(db.collection("users").doc(profilUid),{namaTampilan:nm});
          const fotoRef=db.collection("fotoProfil").doc(profilUid);if(fotoBaru)batch.set(fotoRef,{data:fotoBaru,diperbarui:fb.firestore.FieldValue.serverTimestamp()});else if(foto)batch.delete(fotoRef);
          await batch.commit();profilAktif={...profilAktif,namaTampilan:nm,fotoProfil:fotoBaru};perbaruiIdentitas(profilAktif);p.textContent="Profil berhasil diperbarui.";setTimeout(tutupProfil,650);}
        catch(e){p.textContent="Gagal menyimpan profil ("+(e.code||"error")+").";btn.disabled=false;}
      };
    }else{
      isi.innerHTML='<div class="lt-profil-ringkas"><div class="lt-profil-preview">'+(foto?'<img src="'+rapi(foto)+'" alt="Foto profil">':'<span>'+rapi(nama.charAt(0).toUpperCase()||"?")+'</span>')+'</div><div><b>'+rapi(nama)+'</b><span>'+rapi(role)+'</span><small>'+rapi(u.email||"")+'</small></div></div><div class="lt-profil-detail"><span>Nama resmi akun</span><b>'+rapi(d.nama||"-")+'</b><span>Peran</span><b>'+rapi(role)+'</b></div><button type="button" class="lt-profil-simpan" id="ltKeEdit">Edit profil</button>';
      isi.querySelector("#ltKeEdit").onclick=()=>{tutupProfil();bukaProfil("edit");};
    }
  }

  function pasangNav(nav){
    const mq=matchMedia("(min-width:901px)");
    const taruh=()=>{const hd=document.querySelector(".wrap>header.appbar,main>header.appbar");
      if(mq.matches&&hd){if(nav.previousElementSibling!==hd)hd.after(nav);}
      else if(nav.parentNode!==document.body)document.body.appendChild(nav);};
    taruh();(mq.addEventListener?mq.addEventListener("change",taruh):mq.addListener(taruh));
  }
  window.LT={pasangNav,postit,warnaMapel,konfirmasi,kelasRingkas,salin,yakinHapus,rumus,catatAktif,lalu,toast,sapaan,ik,salam,chipMapel,nelita,nelitaSapa,nelitaPembuka,lima,setWho:t=>{const w=document.getElementById("who");if(w)w.textContent=t;}};
  function kaki(){if(document.querySelector(".lt-kaki"))return;const f=document.createElement("footer");f.className="lt-kaki";f.textContent="© Tim IT & Kurikulum SMPN 5 Tangerang";document.body.appendChild(f);}
  // putaran memuat selama teks "Memeriksa akun..." tampil; hilang begitu teksnya diganti
  function memuat(){const g=document.getElementById("gateMsg");if(!g||!/Memeriksa/.test(g.textContent))return;
    g.classList.add("lt-memuat");new MutationObserver((_,o)=>{g.classList.remove("lt-memuat");o.disconnect();}).observe(g,{childList:true,characterData:true,subtree:true});}
  const siap=()=>{if(HAL_GURU.includes(HALAMAN))document.body.classList.add("lt-guru");bilah();kaki();memuat();identitasDariAuth();};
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
  // Aplikasi Android (WebView) tidak bisa mengunduh blob, jadi XLSX.writeFile dialihkan ke jembatan aplikasi.
  function pasangUnduhApp(){
    const app=window.LimatestApp,X=window.XLSX;if(!app||!X||X.__ltApp)return;X.__ltApp=true;
    X.writeFile=(wb,nama,opsi={})=>{
      if(typeof app.simpanFile!=="function"){toast("Unduhan belum didukung versi aplikasi ini. Perbarui aplikasi Limatest atau buka lewat Chrome.","gagal");return;}
      const b64=X.write(wb,{...opsi,bookType:opsi.bookType||"xlsx",type:"base64"});
      if(!app.simpanFile(String(nama||"limatest.xlsx"),b64,"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))toast("Gagal menyimpan file ke folder Download.","gagal");
    };
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",pasangUnduhApp);else pasangUnduhApp();
  window.addEventListener("load",pasangUnduhApp);
})();
