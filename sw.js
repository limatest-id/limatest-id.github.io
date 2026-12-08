// limatest service worker: menyimpan tampilan aplikasi agar cepat dibuka.
// Halaman HTML selalu dicek ke internet dulu (agar pembaruan langsung terasa);
// data ujian (Firebase) tidak pernah disimpan di sini.
const CACHE="limatest-v100";
const FILES=["./","index.html","ujian.html","gaya.css","umum.js","beranda.html","wali.html","latihan.html","kartu.js","rumus.js","logo.png?v=2","sekolah.jpg","ikon-192.png","ikon-512.png","privasi.html","ikon-512-maskable.png","apple-touch-icon.png","favicon-64.png","manifest.webmanifest","guru.html","sesi.html","monitor.html","admin.html"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==location.origin||u.pathname.includes("/unduh/"))return;   // Firebase & CDN langsung ke internet
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));}return r;})
    .catch(async()=>(await caches.match(e.request,{ignoreSearch:true}))||(e.request.mode==="navigate"?putus():Response.error())));
});
// halaman ramah saat internet putus dan halaman belum tersimpan; mencoba lagi otomatis
function putus(){
  return new Response(`<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Koneksi terputus</title>
<style>body{margin:0;font-family:system-ui,sans-serif;background:#FFFCF2;color:#1B2433;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px;box-sizing:border-box}
b{font-size:22px;display:block;margin:12px 0 6px}p{color:#5B6577;margin:0 0 20px}button{font:inherit;font-weight:700;font-size:17px;padding:12px 28px;border:0;border-radius:12px;background:#1D5FBF;color:#fff}</style></head>
<body><div><div style="font-size:54px">📶</div><b>Koneksi internet terputus</b><p>Periksa Wi-Fi atau data seluler.<br>Mencoba lagi otomatis...</p><button onclick="location.reload()">Coba lagi</button></div>
<script>setInterval(function(){fetch(location.href,{method:"HEAD",cache:"no-store"}).then(function(r){if(r.ok)location.reload();}).catch(function(){});},5000);</script></body></html>`,
    {status:503,headers:{"Content-Type":"text/html; charset=utf-8"}});
}
