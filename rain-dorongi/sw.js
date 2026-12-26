// 오프라인용: 인터넷이 되면 최신판, 안 되거나 3초 넘게 느리면 저장된 판으로 실행
const PREFIX='rain-dorongi-',CACHE=PREFIX+'v1';
const FILES=['./','./index.html','./levels.js','./art.js','./sound.js','./game.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url),s=new URL(self.registration.scope);
  if(r.method!=='GET'||u.origin!==s.origin||!u.pathname.startsWith(s.pathname))return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE),old=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?await c.match('./index.html'):undefined);
    const net=fetch(r,{cache:'no-cache'}).then(x=>{if(x.ok)c.put(u.origin+u.pathname,x.clone());return x});
    if(!old)return net;
    e.waitUntil(net.catch(()=>{}));
    return Promise.race([net.then(x=>x.ok?x:old).catch(()=>old),new Promise(k=>setTimeout(()=>k(old),3000))]);
  })());
});
