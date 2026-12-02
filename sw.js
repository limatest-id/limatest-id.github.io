// limatest service worker: menyimpan tampilan aplikasi agar cepat dibuka.
// Halaman HTML selalu dicek ke internet dulu (agar pembaruan langsung terasa);
// data ujian (Firebase) tidak pernah disimpan di sini.
const CACHE="limatest-v57";
const FILES=["./","index.html","ujian.html","gaya.css","umum.js","beranda.html","wali.html","latihan.html","kartu.js","rumus.js","logo.png?v=2","sekolah.jpg","ikon-192.png","ikon-512.png","manifest.webmanifest"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==location.origin||u.pathname.includes("/unduh/"))return;   // Firebase & CDN langsung ke internet
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r;}).catch(()=>caches.match(e.request)));
});
