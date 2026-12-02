// limatest - kartu peserta ujian (dicetak dari browser; foto tidak pernah diunggah)
(function(){
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const URL_APP="https://limatest-id.github.io";
  const periode=()=>{const d=new Date(),y=d.getFullYear(),m=d.getMonth()+1;return `PTS ${m>=7?"Ganjil":"Genap"} ${m>=7?y+"/"+(y+1):(y-1)+"/"+y}`;};
  let qrSvg=null;
  function qr(){
    if(qrSvg!==null)return qrSvg;
    try{const q=qrcode(0,"M");q.addData(URL_APP);q.make();qrSvg=q.createSvgTag({cellSize:2,margin:0,scalable:true});}catch(e){qrSvg="";}
    return qrSvg;
  }
  // d: {nama,nisn,kelas,password,foto,ttl,ruang,nomor} (semua kecuali nama/nisn/kelas opsional)
  function kartu(d){
    return `<div class="kp"><div class="kp-h"><img src="logo.png?v=2" alt=""><div><b>KARTU PESERTA UJIAN</b><span>SMP NEGERI 5 KOTA TANGERANG · ${esc(periode())}</span></div></div>
      <div class="kp-b"><div class="kp-f">${d.foto?`<img src="${esc(d.foto)}" alt="">`:"<span>Pas foto<br>3 × 4</span>"}</div>
        <table><tr><td>Nama</td><td><b>${esc(d.nama)}</b></td></tr><tr><td>NISN</td><td>${esc(d.nisn)}</td></tr><tr><td>Kelas</td><td>${esc(d.kelas)}</td></tr>
        ${d.ruang?`<tr><td>Ruang</td><td class="rg"><b>${esc(d.ruang)}</b>${d.nomor?` · No. ${esc(d.nomor)}`:""}</td></tr>`:""}
        ${d.ttl?`<tr><td>TTL</td><td>${esc(d.ttl)}</td></tr>`:""}${d.password?`<tr><td>Password</td><td class="pw">${esc(d.password)}</td></tr>`:""}</table></div>
      <div class="kp-k"><div class="kp-q">${qr()}</div><div>Login di <b>limatest-id.github.io</b><br>Tab Peserta didik · NISN + password · Bawa kartu ini saat ujian</div></div></div>`;
  }
  // ---------- kartu ujian sekolah (ASTS / ASAS / ASKA), desain A ----------
  const JENIS={
    ASTS:{judul:"KARTU PESERTA ASTS",sub:s=>`Asesmen Sumatif Tengah Semester ${s}`},
    ASAS:{judul:"KARTU PESERTA ASAS",sub:s=>`Asesmen Sumatif Akhir Semester ${s}`},
    ASKA:{judul:"KARTU PESERTA ASKA",sub:s=>`Asesmen Sumatif Akhir Kelas IX · ${s.replace(/^(Ganjil|Genap) /,"")}`},
  };
  const semester=()=>{const d=new Date(),y=d.getFullYear(),m=d.getMonth()+1;return `${m>=7?"Ganjil":"Genap"} ${m>=7?y+"/"+(y+1):(y-1)+"/"+y}`;};
  // d: {nama,nis,nisn,kelas,ruang,nomor,foto}; o: {jenis,tanggal,kota}
  function kartuUjian(d,o){
    const j=JENIS[d.jenis||o.jenis]||JENIS.ASTS;
    const draf=!d.ruang||!d.nomor;
    return `<div class="ku${draf?" draf":""}">${draf?'<div class="ku-wm"></div>':""}<div class="ku-h"><img src="logo.png?v=2" alt=""><div><b>${esc(j.judul)}</b><span>${esc(j.sub(semester()))}</span><span>SMP NEGERI 5 KOTA TANGERANG</span></div></div>
      <div class="ku-b"><div class="kp-f">${d.foto?`<img src="${esc(d.foto)}" alt="">`:"<span>Pas foto<br>3 × 4</span>"}</div>
        <table><tr><td>No. Peserta</td><td><b class="no">${esc(d.nomor||"-")}</b></td></tr><tr><td>Nama</td><td><b>${esc(d.nama)}</b></td></tr>
        <tr><td>NIS / NISN</td><td>${esc(d.nis||"-")} / ${esc(d.nisn||"-")}</td></tr><tr><td>Kelas</td><td>${esc(d.kelas)}</td></tr>
        <tr><td>Ruang</td><td><b class="rg">${esc(d.ruang||"-")}</b></td></tr></table></div>
      <div class="ku-f"><span>Kartu wajib dibawa selama ujian.<br>${esc(o.kota||"Tangerang")}, ${esc(o.tanggal||"")}</span>
        <div class="ku-bc">${barcode(d.nisn||d.nis||"")}</div></div></div>`;
  }
  // barcode CODE128 (NISN), butuh JsBarcode
  function barcode(v){
    if(!v||typeof JsBarcode==="undefined")return "";
    try{const el=document.createElementNS("http://www.w3.org/2000/svg","svg");JsBarcode(el,String(v),{format:"CODE128",width:1.4,height:34,displayValue:true,fontSize:12,textMargin:1,margin:0,background:"transparent"});return el.outerHTML;}catch(e){return "";}
  }
  // gambar → kompres JPEG 3×4 ≤ 25 KB
  async function kompres(file){
    const img=await bacaGambar(file);
    const sw=img.naturalWidth,sh=img.naturalHeight,r=3/4;let cw=sw,ch=sh;if(sw/sh>r)cw=sh*r;else ch=sw/r;
    for(const [W,H] of [[300,400],[240,320],[180,240]]){
      const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,W,H);
      x.drawImage(img,(sw-cw)/2,(sh-ch)/2,cw,ch,0,0,W,H);
      for(let q=0.85;q>=0.3;q-=0.1){const dt=c.toDataURL("image/jpeg",q);const kb=Math.round((dt.length-23)*3/4/1024);if(kb<=25)return {data:dt,kb};}
    }
    throw new Error("Foto terlalu rumit untuk dikecilkan, coba foto lain");
  }
  function bacaGambar(file){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);ok(i);};i.onerror=()=>{URL.revokeObjectURL(u);no(new Error("Gambar tidak bisa dibaca"));};i.src=u;});}
  // TTD / stempel: latar putih jadi transparan, lebar maks. 480 px, PNG
  async function transparan(file){
    const img=await bacaGambar(file);const s=Math.min(1,480/img.naturalWidth);
    const W=Math.round(img.naturalWidth*s),H=Math.round(img.naturalHeight*s);
    const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.drawImage(img,0,0,W,H);
    const p=x.getImageData(0,0,W,H),a=p.data;
    for(let i=0;i<a.length;i+=4){const t=(a[i]+a[i+1]+a[i+2])/3;if(t>215)a[i+3]=0;else if(t>160)a[i+3]=Math.round(a[i+3]*(215-t)/55);}
    x.putImageData(p,0,0);return c.toDataURL("image/png");
  }

  // cetak: daftar data kartu → halaman A4 (8 kartu per halaman)
  function cetak(list,buat){
    let el=document.getElementById("cetakArea");if(!el){el=document.createElement("div");el.id="cetakArea";document.body.appendChild(el);}
    el.innerHTML=`<div class="kp-grid">${list.map(buat||kartu).join("")}</div>`;
    const imgs=[...el.querySelectorAll("img")];
    Promise.all(imgs.map(i=>i.complete?1:new Promise(r=>{i.onload=i.onerror=r;}))).then(()=>{
      document.body.classList.add("mencetak");
      const selesai=()=>{document.body.classList.remove("mencetak");el.innerHTML="";window.removeEventListener("afterprint",selesai);};
      window.addEventListener("afterprint",selesai);
      setTimeout(()=>window.print(),50);
    });
  }
  // data ruang/nomor/jenis periode ini dari dokumen user
  function dataUjian(u){const r=u&&u.ruangUjian;return r&&r.periode===periode()?{ruang:r.ruang||"",nomor:r.nomor||"",jenis:r.jenis||""}:{};}
  const tglHariIni=()=>new Date().toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"});
  window.Kartu={dataUjian,tglHariIni,kartu,kartuUjian,cetak,periode,semester,kompres,transparan,JENIS};
})();
