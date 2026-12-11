const CACHE = "frmcc-v6-shell-10";
const CORE = ["./","./index.html","./styles.css","./manifest.json","./assets/icon.svg","./src/main.js","./src/i18n.js","./src/db.js","./src/operations.js","./src/equipment.js","./src/facility-map.js","./src/rescue-command.js","./src/incident-command.js"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("frmcc-v6-")&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
  const request=event.request;
  if(request.method!=="GET"||new URL(request.url).origin!==self.location.origin)return;
  event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{
    if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));}
    return response;
  }).catch(()=>caches.match("./index.html"))));
});
