// limatest service worker: menyimpan tampilan aplikasi agar cepat dibuka.
// Halaman HTML selalu dicek ke internet dulu (agar pembaruan langsung terasa);
// data ujian (Firebase) tidak pernah disimpan di sini.
const FILES=["./","index.html","ujian.html","gaya.css","umum.js","beranda.html","wali.html","latihan.html","kartu.js","rumus.js","logo.png?v=2","sekolah.jpg","ikon-192.png","ikon-512.png","privasi.html","ikon-512-maskable.png","apple-touch-icon.png","favicon-64.png","manifest.webmanifest","guru.html","sesi.html","monitor.html","admin.html","nelita/senang.webp","nelita/senang-d.webp","nelita/semangat.webp","nelita/semangat-d.webp","nelita/tenang.webp","nelita/tenang-d.webp","nelita/santai.webp","nelita/santai-d.webp","nelita/bingung.webp","nelita/bingung-d.webp","nelita/kaget.webp","nelita/kaget-d.webp"];
// Nama cache dihitung dari isi daftar FILES sendiri (bukan diketik manual):
// begitu ada file ditambah/dihapus/diganti nama di atas, nama cache otomatis
// berubah, dan baris "activate" di bawah otomatis membuang cache versi lama.
function hashFiles(daftar){let h=5381;const s=daftar.join("|");for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h.toString(36);}
const CACHE="limatest-"+hashFiles(FILES);
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==location.origin)return;   // Firebase, CDN & APK (GitHub Releases) langsung ke internet
  // Selalu tanya server apakah berkasnya berubah. Tanpa ini, browser memakai
  // simpanannya sendiri sampai 10 menit, jadi pembaruan aplikasi telat terasa.
  let minta=e.request;
  try{minta=new Request(e.request.url,{cache:"no-cache",credentials:"same-origin"});}catch(err){}
  e.respondWith(fetch(minta).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));}return r;})
    .catch(async()=>(await caches.match(e.request,{ignoreSearch:true}))||(e.request.mode==="navigate"?putus():Response.error())));
});
// halaman ramah saat internet putus dan halaman belum tersimpan; mencoba lagi otomatis
function putus(){
  return new Response(`<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Koneksi terputus</title>
<style>body{margin:0;font-family:system-ui,sans-serif;background:#FFFCF2;color:#1B2433;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px;box-sizing:border-box}
b{font-size:22px;display:block;margin:12px 0 6px}p{color:#5B6577;margin:0 0 20px}button{font:inherit;font-weight:700;font-size:17px;padding:12px 28px;border:0;border-radius:12px;background:#1D5FBF;color:#fff}</style></head>
<body><div><svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#1D5FBF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h.01M8.5 16.4a5 5 0 0 1 7 0M2 8.8a15 15 0 0 1 4.2-2.7M22 8.8a15 15 0 0 0-11.3-3.8M5 12.9a10 10 0 0 1 5.2-2.7M19 12.9a10 10 0 0 0-1.4-1.1M2 2l20 20"/></svg><b>Koneksi internet terputus</b><p>Periksa Wi-Fi atau data seluler.<br>Mencoba lagi otomatis...</p><button onclick="location.reload()">Coba lagi</button></div>
<script>setInterval(function(){fetch(location.href,{method:"HEAD",cache:"no-store"}).then(function(r){if(r.ok)location.reload();}).catch(function(){});},5000);</script></body></html>`,
    {status:503,headers:{"Content-Type":"text/html; charset=utf-8"}});
}
