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
      <div class="kp-k"><div class="kp-q">${qr()}</div><div>Masuk di <b>limatest-id.github.io</b><br>Tab Peserta didik · NISN + password · Bawa kartu ini saat ujian</div></div></div>`;
  }
  // cetak: daftar data kartu → halaman A4 (8 kartu per halaman)
  function cetak(list){
    let el=document.getElementById("cetakArea");if(!el){el=document.createElement("div");el.id="cetakArea";document.body.appendChild(el);}
    el.innerHTML=`<div class="kp-grid">${list.map(kartu).join("")}</div>`;
    const imgs=[...el.querySelectorAll("img")];
    Promise.all(imgs.map(i=>i.complete?1:new Promise(r=>{i.onload=i.onerror=r;}))).then(()=>{
      document.body.classList.add("mencetak");
      const selesai=()=>{document.body.classList.remove("mencetak");el.innerHTML="";window.removeEventListener("afterprint",selesai);};
      window.addEventListener("afterprint",selesai);
      setTimeout(()=>window.print(),50);
    });
  }
  window.Kartu={kartu,cetak,periode};
})();
