// 오프라인 플레이용: 인터넷이 되면 최신 버전, 안 되거나 너무 느리면 저장된 버전으로 실행
const CACHE='pixel-hunter-v39';
const FILES=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png'];
const WAIT=2500;
const BASE=new URL('./',self.location).pathname;
// 이 게임 파일과, 서비스워커가 따로 없는 게임만 저장한다. 나머지 하위 폴더는 건드리지 않는다
const OWN=['','index.html','manifest.json','icon-192.png','icon-512.png'].map(p=>BASE+p);
const SHARED=['othello/','fortress/','jenga/'].map(p=>BASE+p);
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('pixel-hunter-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==self.location.origin||!(OWN.includes(u.pathname)||SHARED.some(p=>u.pathname.startsWith(p))))return;
  const home=u.pathname===BASE||u.pathname===BASE+'index.html';
  const saved=()=>caches.match(e.request,{ignoreSearch:true}).then(h=>h||(home?caches.match('./index.html'):undefined));
  let put;
  const net=fetch(e.request,{cache:'no-store'}).then(r=>{if(r&&r.ok){const c=r.clone();put=caches.open(CACHE).then(ca=>ca.put(e.request,c))}return r});
  e.waitUntil(net.then(()=>put).catch(()=>{}));
  e.respondWith((async()=>{
    const slow=new Promise(ok=>setTimeout(ok,WAIT));
    try{const r=await Promise.race([net,slow]);if(r&&r.status<500)return r}catch(err){}
    return await saved()||net;
  })());
});
