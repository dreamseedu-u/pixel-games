// 비 배달부 도롱이 - 게임 본체
const $=id=>document.getElementById(id);
const DT=1/120,GRAV=950,JUMPV=335,RUN=106,HW=10,HH=15;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a,b)=>a+Math.random()*(b-a);
/* ---------- 저장 ---------- */
const KEY='rain_dorongi_v1';
let SAVE={drops:0,un:1,st:{},up:{hp:0,tank:0,glide:0,pow:0,mag:0},coat:0,snd:true,mus:true,vib:true,intro:false};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s)SAVE={...SAVE,...s,up:{...SAVE.up,...s.up}}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(SAVE))}catch(e){}}
const seedsOf=n=>{const b=SAVE.st[n]?SAVE.st[n].seeds:0;return(b&1)+(b>>1&1)+(b>>2&1)};
const seedTotal=()=>{let t=0;for(let i=0;i<12;i++)t+=seedsOf(i);return t};
const UPS=[
 {id:'hp',n:'든든한 주먹밥',d:'최대 체력 +1',c:[60,150,300]},
 {id:'tank',n:'커다란 물통',d:'물방울 저장 +2, 더 빨리 차요',c:[40,110,220]},
 {id:'glide',n:'질긴 연잎',d:'활공 시간이 길어져요',c:[50,130,260]},
 {id:'pow',n:'굵은 물줄기',d:'물방울 위력이 세져요',c:[90,240]},
 {id:'mag',n:'이슬 부르기',d:'가까운 물방울을 끌어와요',c:[40,100,200]},
];
const maxHp=()=>3+SAVE.up.hp,maxTank=()=>4+SAVE.up.tank*2,glideMax=()=>.9+SAVE.up.glide*.4,power=()=>[1,1.5,2][SAVE.up.pow],magR=()=>[0,30,48,70][SAVE.up.mag];
function vib(ms){if(SAVE.vib)try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}}

/* ---------- 움직임(순수 함수: 자동 점검에서도 그대로 씀) ---------- */
function tile(w,tx,ty){if(tx<0||tx>=w.w)return 1;if(ty<0)return w.m[0][tx]===1?1:0;if(ty>=ROWS)return 0;return w.m[ty][tx]}
const isSolid=v=>v===1||v===4,isTop=v=>v===1||v===4||v===2||v===5||v===6;
function hitSolid(w,x,y,W,H){for(let ty=Math.floor(y/16);ty<=Math.floor((y+H-.01)/16);ty++)for(let tx=Math.floor(x/16);tx<=Math.floor((x+W-.01)/16);tx++)if(isSolid(tile(w,tx,ty)))return true;return false}
function moverPos(m,t){const a=Math.sin(t*1.25+m.ph)*m.r;return m.ax==='x'?[m.x0+a,m.y0]:[m.x0,m.y0+a]}
function newHero(x,y){return{x,y,vx:0,vy:0,face:1,ground:false,coy:0,buf:0,jumping:false,glide:.9,gliding:false,ride:null,kb:0}}
// inp:{l,r,j(누름),jp(방금 누름)}  lim:[왼쪽벽,오른쪽벽]
function stepHero(w,h,inp,dt,lim){
  let ev='';const want=h.kb>0?0:(inp.r?1:0)-(inp.l?1:0);h.kb-=dt;
  if(want){h.face=want;const a=(want*h.vx<0?1100:h.ground?700:560)*dt;h.vx=clamp(h.vx+want*a,-RUN,RUN)}
  else{const f=(h.kb>0?120:h.ground?800:420)*dt;h.vx=Math.abs(h.vx)<=f?0:h.vx-Math.sign(h.vx)*f}
  if(inp.jp)h.buf=.13;else h.buf-=dt;
  h.coy=h.ground?.1:h.coy-dt;
  if(h.buf>0&&h.coy>0){h.vy=-JUMPV;h.buf=0;h.coy=0;h.ground=false;h.ride=null;h.jumping=true;ev+='j'}
  if(h.jumping&&!inp.j&&h.vy<-120){h.vy=-120;h.jumping=false}if(h.vy>=0)h.jumping=false;
  const wasG=h.gliding;h.gliding=!h.ground&&inp.j&&h.vy>30&&h.glide>0;
  h.vy=Math.min(h.vy+GRAV*dt,h.gliding?38:300);if(h.gliding){h.glide-=dt;if(!wasG)ev+='g'}
  // 뗏목에 탄 채 이동
  if(h.ride){const m=h.ride,p0=moverPos(m,w.t-dt),p1=moverPos(m,w.t);if(!hitSolid(w,h.x+p1[0]-p0[0],h.y,HW,HH))h.x+=p1[0]-p0[0];h.y=p1[1]-HH}
  // 가로
  let nx=h.x+h.vx*dt;if(lim){if(nx<lim[0]){nx=lim[0];h.vx=0}if(nx+HW>lim[1]){nx=lim[1]-HW;h.vx=0}}
  if(hitSolid(w,nx,h.y,HW,HH)){nx=h.vx>0?Math.floor((nx+HW)/16)*16-HW-.01:Math.floor(nx/16+1)*16;if(hitSolid(w,nx,h.y,HW,HH))nx=h.x;h.vx=0}h.x=nx;
  // 세로
  const wasGr=h.ground,ov=h.vy;h.ground=false;h.ride=null;let ny=h.y+h.vy*dt;
  if(h.vy<0){if(hitSolid(w,h.x,ny,HW,HH)){let ok=false;for(const s of[-4,-2,2,4])if(!hitSolid(w,h.x+s,ny,HW,HH)){h.x+=s;ok=true;break}if(!ok){ny=Math.floor(ny/16+1)*16;h.vy=0}}}
  else{const fb=h.y+HH,nb=ny+HH;
    for(let ty=Math.floor((fb-.01)/16);ty<=Math.floor(nb/16)&&!h.ground;ty++){if(ty*16<fb-.02)continue;
      for(let tx=Math.floor(h.x/16);tx<=Math.floor((h.x+HW-.01)/16);tx++)if(isTop(tile(w,tx,ty))&&ty*16<=nb){ny=ty*16-HH;h.ground=true;break}}
    if(!h.ground)for(const m of w.movers){const p=moverPos(m,w.t),q=moverPos(m,w.t-dt);if(h.x+HW>p[0]+1&&h.x<p[0]+m.w-1&&fb<=Math.max(p[1],q[1])+1.5&&nb>=p[1]-(wasGr?1.5:0)){ny=p[1]-HH;h.ground=true;h.ride=m;break}}
    if(h.ground){h.vy=0;h.glide=h.gmax||.9;h.gliding=false;if(!wasGr&&ov>90)ev+='l'}}
  h.y=ny;
  for(const e of w.ents)if(e.k==='drum'&&h.vy>=0&&(ov>20||h.ground)&&h.x+HW>e.x-10&&h.x<e.x+10&&h.y+HH>e.y-12&&h.y+HH<e.y+2){h.vy=-470;h.y=e.y-12-HH;h.ground=false;h.ride=null;h.jumping=false;h.glide=h.gmax||.9;ev+='n';e.t=.3}
  return ev}
function inHazard(w,h){for(let ty=Math.floor((h.y+3)/16);ty<=Math.floor((h.y+HH-1)/16);ty++)for(let tx=Math.floor((h.x+2)/16);tx<=Math.floor((h.x+HW-2)/16);tx++)if(tile(w,tx,ty)===3&&h.y+HH>ty*16+6)return true;
  for(const e of w.ents)if(e.k==='fire'&&!e.off&&h.x+HW>e.x-5&&h.x<e.x+5&&h.y+HH>e.y-11&&h.y<e.y)return true;return false}
function growSprout(w,e){e.on=true;e.t=0;const tx=Math.floor(e.x/16),ty=Math.round(e.y/16);for(let u=3;u<=e.p;u++)if(u%3===0||u===e.p&&e.p%3!==0)for(let i=-1;i<2;i++){if(ty-u>=0&&tile(w,tx+i,ty-u)===0)w.m[ty-u][tx+i]=6}}

/* ---------- 상태 ---------- */
let G=null,state='title',VW=224,VH=300,SC=3,ctx=$('cv').getContext('2d'),clock=0;
const inp={l:false,r:false,j:false,jp:false,s:false,sp:false};
const BGCACHE={};
function bgOf(wd,wet){const k=wd+'_'+(wet?1:0);return BGCACHE[k]||(BGCACHE[k]=makeBG(wd,wet))}
function loadLevel(n){
  for(const k in BGCACHE)if(k[0]!==String(n/3|0))delete BGCACHE[k];
  const w=buildLevel(n);
  G={n,w,dry:drawTerrain(w,false),wet:drawTerrain(w,true),bgd:bgOf(w.world,false),bgw:bgOf(w.world,true),h:newHero(40,12*16-HH),cam:{x:0,y:0},shots:[],foe:[],parts:[],pops:[],flowers:[],
    hp:maxHp(),tank:maxTank(),got:0,seeds:0,time:0,hurts:0,inv:0,shootT:0,shootA:0,an:0,safe:[40,12*16-HH],cp:[40,12*16-HH],shake:0,boss:null,lock:false,wetR:-1,over:false,sq:0,deadT:0,msg:null,banner:{a:WORLDS[w.world].n,b:(w.world+1)+'-'+(n%3+1)+'  '+WORLDS[w.world].st[n%3],t:2.6}};
  G.h.gmax=glideMax();let si=0;for(const e of w.ents)if(e.k==='seed')e.id=si++;
  spawnFoes();camSnap()}
function spawnFoes(){G.ens=G.w.ents.filter(e=>e.k==='en').map(e=>({...EN[e.e],e:e.e,x:e.x,y:e.y,x0:e.x,y0:e.y,vx:0,vy:0,dir:-1,t:Math.random()*3,mh:EN[e.e].hp,stun:0,flash:0,on:false,c:1.6}));
  G.boss=null;G.lock=false;G.foe=[]}
function camTarget(){const h=G.h;let x=h.x+HW/2-VW/2+(VW<300?h.face*26:h.face*20),y=h.y+HH/2-VH*.55;return[clamp(x,0,G.w.w*16-VW),clamp(y,-200,ROWS*16-VH)]}
function camSnap(){const t=camTarget();G.cam.x=t[0];G.cam.y=t[1]}
function burst(x,y,cols,n,sp=70,g=220,life=.6){for(let i=0;i<n;i++){const a=Math.random()*6.283,v=sp*(.3+Math.random()*.7);G.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-sp*.3,g,l:life*(.5+Math.random()*.5),c:cols[i%cols.length],s:Math.random()<.4?3:2})}if(G.parts.length>260)G.parts.splice(0,G.parts.length-260)}
function pop(s,x,y,c='#fff'){G.pops.push({s,x,y,c,t:.9})}
const WAT=['#4fb8ff','#a6e4ff','#2f86dd'];
function addDrop(n){G.got+=n}
function hurt(dir,pit){if(G.inv>0&&!pit||G.over||G.deadT>0)return;G.hp--;G.hurts++;G.shake=.25;vib(60);
  if(G.hp<=0){G.deadT=1.1;sfx('fall');G.h.vy=-220;G.h.kb=9;burst(G.h.x+5,G.h.y+8,WAT,18);return}
  if(pit){sfx('fall');const s=G.safe;Object.assign(G.h,newHero(s[0],s[1]),{gmax:glideMax()});G.inv=1.6;G.h.kb=.25;burst(s[0]+5,s[1]+8,WAT,14);return}
  sfx('hurt');G.inv=1.4;G.h.vx=dir*130;G.h.vy=-170;G.h.kb=.28;G.h.ground=false;G.h.ride=null}
function respawn(){G.hp=maxHp();G.tank=maxTank();Object.assign(G.h,newHero(G.cp[0],G.cp[1]),{gmax:glideMax()});G.safe=G.cp.slice();G.inv=1.5;G.deadT=0;G.shots=[];spawnFoes();camSnap();playTune(G.w.world)}
function bloom(e){sfx('bloom');vib(15);burst(e.x,e.y-e.h/2,['#ffd75e','#ff8fb5','#a8ec7c','#a6e4ff'],16);addDrop(3);pop('+3',e.x,e.y-e.h-4,'#a6e4ff');
  let ty=Math.floor((e.y-2)/16);for(let i=0;i<8;i++,ty++)if(isTop(tile(G.w,Math.floor(e.x/16),ty))){G.flowers.push({x:e.x,y:ty*16,s:Math.random()*4|0,t:0});break}}
function damage(e,d){e.hp-=d;e.flash=.1;if(e.hp<=0){e.dead=true;bloom(e)}else sfx('hit')}

function update(dt){
  const w=G.w,h=G.h;w.t+=dt;clock+=dt;G.an+=dt;
  if(G.banner&&(G.banner.t-=dt)<0)G.banner=null;
  if(G.deadT>0){G.deadT-=dt;h.vy+=GRAV*dt*.7;h.y+=h.vy*dt;fx(dt);if(G.deadT<=0)respawn();return}
  if(!G.over)G.time+=dt;
  const lim=G.lock?[w.arena.x0,w.arena.x1]:null;
  const I=G.over?{l:0,r:0,j:0,jp:0}:inp;
  const ev=stepHero(w,h,I,dt,lim);inp.jp=false;
  if(ev){if(ev.includes('j')){sfx('jump');G.sq=.12;puffs(h.x+5,h.y+HH,3)}if(ev.includes('l')){sfx('land');G.sq=-.12;puffs(h.x+5,h.y+HH,4)}if(ev.includes('g'))sfx('leaf');if(ev.includes('n')){sfx('drum');vib(20);puffs(h.x+5,h.y+HH,8);G.sq=.2}}
  if(G.sq>0)G.sq=Math.max(0,G.sq-dt);else G.sq=Math.min(0,G.sq+dt);
  if(h.y>ROWS*16+24&&!G.over)hurt(0,true);
  if(G.deadT>0)return;
  if(h.ground&&!h.ride){const tx=Math.floor((h.x+5)/16),ty=Math.floor((h.y+HH+1)/16);if([-1,0,1].every(i=>tile(w,tx+i,ty)===1&&tile(w,tx+i,ty-1)===0)&&!w.ents.some(e=>e.k==='fire'&&!e.off&&Math.abs(e.x-h.x)<30))G.safe=[tx*16+3,ty*16-HH]}
  G.inv-=dt;if(G.inv<=0&&inHazard(w,h))hurt(-h.face);
  if(G.deadT>0)return;
  // 진흙판
  for(const c of w.crumb){if(c.s===0){if(h.ground&&Math.floor((h.y+HH+1)/16)===c.y&&h.x+HW>c.x*16&&h.x<c.x*16+16)c.s=1,c.t=0}
    else if(c.s===1){c.t+=dt;if(c.t>.5){c.s=2;c.t=0;w.m[c.y][c.x]=0;burst(c.x*16+8,c.y*16+4,['#b98a4e','#8d5f42'],6,50);sfx('land')}}else if((c.t+=dt)>2.6&&!(h.x+HW>c.x*16&&h.x<c.x*16+16&&h.y+HH>c.y*16&&h.y<c.y*16+16)){c.s=0;w.m[c.y][c.x]=5}}
  // 물 쏘기
  G.shootT-=dt;G.shootA-=dt;G.tank=Math.min(maxTank(),G.tank+dt*((G.boss?1.9:1.1)+SAVE.up.tank*.4));
  if((inp.s||inp.sp)&&!G.over&&G.shootT<=0&&h.kb<=0){if(G.tank>=1){G.tank--;G.shootT=.24;G.shootA=.18;G.shots.push({x:h.x+5+h.face*8,y:h.y+7,vx:h.face*235+h.vx*.3,vy:-22,t:.62});sfx('shoot')}else if(inp.sp)sfx('click')}
  inp.sp=false;
  for(const s of G.shots){s.t-=dt;s.vy+=120*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;const tx=Math.floor(s.x/16),ty=Math.floor(s.y/16),v=tile(w,tx,ty);
    if(v===1)s.t=0;else if(v===4){w.m[ty][tx]=0;s.t=0;sfx('jar');addDrop(4);pop('+4',tx*16+8,ty*16,'#a6e4ff');burst(tx*16+8,ty*16+8,['#94553a','#c98a5e','#4fb8ff'],14)}
    for(const e of w.ents){if(s.t<=0)break;if(Math.abs(e.x-s.x)<11&&s.y>e.y-20&&s.y<e.y+2){
      if(e.k==='sprout'&&!e.on){growSprout(w,e);s.t=0;sfx('grow')}else if(e.k==='fire'&&!e.off){e.off=true;s.t=0;sfx('fizz');for(let i=0;i<8;i++)G.parts.push({x:e.x+rnd(-5,5),y:e.y-8,vx:rnd(-12,12),vy:rnd(-50,-20),g:-20,l:.8,c:'#dfe4f0',s:3})}}}
    for(const e of G.ens){if(s.t<=0)break;if(!e.dead&&Math.abs(e.x-s.x)<e.w/2+5&&s.y>e.y-e.h-4&&s.y<e.y+3){s.t=0;damage(e,power())}}
    const B=G.boss;if(B&&!B.dead&&s.t>0&&Math.abs(B.x-s.x)<B.w/2+2&&s.y>B.y-B.h&&s.y<B.y){s.t=0;hitBoss(power())}
    if(s.t<=0){burst(s.x,s.y,WAT,6,50,200,.35);sfx('splash')}}
  G.shots=G.shots.filter(s=>s.t>0);
  // 물건
  const hx=h.x+5,hy=h.y+8,mr=magR();G.msg=null;
  for(const e of w.ents){if(e.gone)continue;const dx=e.x-hx,dy=e.y-hy;
    if(e.k==='drop'){if(mr&&dx*dx+dy*dy<mr*mr||e.pull){e.pull=true;const d=Math.hypot(dx,dy)||1;e.x-=dx/d*210*dt;e.y-=dy/d*210*dt}if(Math.abs(dx)<11&&Math.abs(dy)<13){e.gone=true;addDrop(1);G.tank=Math.min(maxTank(),G.tank+.5);sfx('drop');burst(e.x,e.y,WAT,4,40,60,.3)}}
    else if(e.k==='seed'){if(Math.abs(dx)<13&&Math.abs(e.y-8-hy)<16){e.gone=true;G.seeds|=1<<e.id;sfx('seed');vib(30);burst(e.x,e.y-8,['#ff7fb0','#ffd0e2','#ffe27a'],22);pop('연꽃씨!',e.x,e.y-20,'#ffd0e2')}}
    else if(e.k==='rice'){if(Math.abs(dx)<12&&Math.abs(e.y-7-hy)<15&&G.hp<maxHp()){e.gone=true;G.hp++;sfx('heal');burst(e.x,e.y-7,['#fff','#ff9db0'],12);pop('+1',e.x,e.y-16,'#ff9db0')}}
    else if(e.k==='cairn'){if(!e.on&&Math.abs(dx)<14&&Math.abs(e.y-10-hy)<24){e.on=true;G.cp=[e.x-5,e.y-HH];G.hp=Math.min(maxHp(),G.hp+1);sfx('save');burst(e.x,e.y-16,['#7fe3ff','#a8ec7c','#fff'],20);pop('여기부터 다시!',e.x,e.y-28,'#c8f5a8')}}
    else if(e.k==='sign'){if(Math.abs(dx)<30&&Math.abs(dy)<50)G.msg=SIGNS[e.p]}
    else if(e.k==='boss'){if(!G.boss&&!G.bossDone&&h.x>w.arena.x0+50&&h.x<w.arena.x1)startBoss(e)}
    else if(e.k==='well'){if(!G.over&&Math.abs(dx)<17&&h.ground&&Math.abs(dy)<20)finish(e)}
    else if(e.k==='sprout'&&e.on)e.t=Math.min(1,(e.t||0)+dt*2.2);
    if(e.k==='drum'&&e.t>0)e.t-=dt}
  updEnemies(dt);if(G.boss)updBoss(dt);updFoeShots(dt);
  if(G.wetR>=0){const p=G.wetR;G.wetR+=dt*(120+G.wetR*.9);for(const e of G.ens)if(!e.dead&&Math.abs(e.x-G.wellX)<G.wetR&&Math.abs(e.x-G.wellX)>=p-30&&e.x>G.cam.x-20){e.dead=true;bloom(e)}
    if(Math.random()<.7)for(let i=0;i<2;i++)G.parts.push({x:G.cam.x+rnd(0,VW+40),y:G.cam.y-5,vx:-40,vy:330,g:0,l:1.1,c:'#bfe8ff',s:1,rain:1});
    G.endT-=dt;if(G.endT<=0&&state==='play')showResult()}
  fx(dt);
  const t=camTarget(),k=1-Math.exp(-dt*5);G.cam.x+=(t[0]-G.cam.x)*k;G.cam.y+=(t[1]-G.cam.y)*(1-Math.exp(-dt*6))}
function puffs(x,y,n){for(let i=0;i<n;i++)G.parts.push({x:x+rnd(-5,5),y,vx:rnd(-35,35),vy:rnd(-22,-4),g:-10,l:.35,c:'#ffffffb0',s:2})}
function fx(dt){for(const p of G.parts){p.l-=dt;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}G.parts=G.parts.filter(p=>p.l>0);for(const p of G.pops){p.t-=dt;p.y-=24*dt}G.pops=G.pops.filter(p=>p.t>0);for(const f of G.flowers)f.t=Math.min(1,f.t+dt*3);G.shake=Math.max(0,G.shake-dt)}

/* ---------- 적 ---------- */
function walkable(e,dir,sp,dt){const nx=e.x+dir*sp*dt,fx=nx+dir*e.w/2,ty=Math.floor((e.y-2)/16),tx=Math.floor(fx/16);if(isSolid(tile(G.w,tx,ty))||!isTop(tile(G.w,tx,ty+1))||tile(G.w,tx,ty)===3)return false;for(const q of G.w.ents)if(q.k==='fire'&&!q.off&&Math.abs(q.x-fx)<8&&Math.abs(q.y-e.y)<8)return false;e.x=nx;return true}
function groundFall(e,dt){e.vy=Math.min(e.vy+700*dt,280);const oy=e.y,ny=e.y+e.vy*dt;if(e.vy>=0)for(let ty=Math.floor((oy-.01)/16);ty<=Math.floor(ny/16);ty++)if(ty*16>=oy-.02&&ty*16<=ny&&isTop(tile(G.w,Math.floor(e.x/16),ty))){e.y=ty*16;e.vy=0;return true}e.y=ny;return false}
function updEnemies(dt){const h=G.h,hx=h.x+5;
  for(const e of G.ens){if(e.dead)continue;if(!e.on){if(e.x<G.cam.x+VW+30&&e.x>G.cam.x-60)e.on=true;else continue}
    e.t+=dt;e.flash-=dt;
    if(e.stun>0){e.stun-=dt;if(e.e!=='a'||e.y<e.y0+20)groundFall(e,dt)}
    else if(e.e==='e'){if(groundFall(e,dt)&&!walkable(e,e.dir,26,dt))e.dir*=-1}
    else if(e.e==='a'){e.x+=e.dir*30*dt;if(Math.abs(e.x-e.x0)>44)e.dir=Math.sign(e.x0-e.x);e.y=e.y0+Math.sin(e.t*2.6)*13}
    else if(e.e==='r'){groundFall(e,dt);const near=Math.abs(hx-e.x)<120&&Math.abs(h.y+HH-e.y)<40;if(!e.roll&&near){e.roll=.35;e.dir=Math.sign(hx-e.x)||1}if(e.roll>0){e.roll-=dt;if(e.roll<=0)e.roll=-1}else if(e.roll<0){e.an=(e.an||0)+dt*e.dir*14;if(!walkable(e,e.dir,72,dt))e.dir*=-1}}
    else if(e.e==='i'){e.dir=hx>e.x?1:-1;e.c-=dt;if(e.c<=0&&Math.abs(hx-e.x)<150){e.c=2.4;const d=clamp(hx-e.x,-120,120);G.foe.push({k:'ember',x:e.x,y:e.y-16,vx:d/.95,vy:-190,g:400,t:3});sfx('hit')}}
    else if(e.e==='h'){if(e.air){const nx=e.x+e.dir*58*dt;if(!isSolid(tile(G.w,Math.floor((nx+e.dir*8)/16),Math.floor((e.y-3)/16))))e.x=nx;if(groundFall(e,dt)){e.air=false;e.c=1.1;puffs(e.x,e.y,4)}}else{e.c-=dt;if(e.c<=0){e.dir=hx>e.x?1:-1;const tx=Math.floor((e.x+e.dir*48)/16),ty=Math.round(e.y/16);if(isTop(tile(G.w,tx,ty))||isTop(tile(G.w,tx,ty+1))){e.air=true;e.vy=-235}else e.c=.5}}}
    if(e.y>ROWS*16+30){e.dead=true;continue}
    if(G.over||G.deadT>0)continue;
    if(Math.abs(e.x-hx)<e.w/2+3&&h.y+HH>e.y-e.h&&h.y<e.y-2){const top=h.vy>25&&h.y+HH<e.y-e.h+9;
      if(top&&(!e.spiky||e.stun>0)){h.vy=inp.j?-300:-215;h.jumping=inp.j;h.glide=h.gmax;h.y=e.y-e.h-HH-1;e.stun=2.6;e.flash=.08;sfx('stomp');vib(12);puffs(e.x,e.y-e.h,5)}
      else if(e.stun<=0)hurt(hx<e.x?-1:1)}}
  G.ens=G.ens.filter(e=>!e.dead)}
function updFoeShots(dt){const h=G.h,hx=h.x+5,hy=h.y+8;for(const f of G.foe){f.t-=dt;if(f.wait>0){f.wait-=dt;if(f.wait<=0&&f.k==='salt')sfx('hit');continue}
    f.vy=(f.vy||0)+(f.g||0)*dt;f.x+=(f.vx||0)*dt;f.y+=(f.vy||0)*dt;
    let hit=false;if(f.k==='pillar'||f.k==='ray')hit=Math.abs(f.x-hx)<f.r+3&&h.y+HH>f.y-f.hh;else if(f.k==='wave')hit=Math.abs(f.x-hx)<9&&h.y+HH>f.y-10;else hit=Math.abs(f.x-hx)<8&&Math.abs(f.y-hy)<11;
    if(hit&&!G.over&&G.deadT<=0)hurt(hx<f.x?-1:1);
    if(f.k==='ember'||f.k==='salt'||f.k==='bolt'){if(tile(G.w,Math.floor(f.x/16),Math.floor(f.y/16))===1&&f.vy>0){f.t=0;burst(f.x,f.y,f.k==='salt'?['#fff','#bcd2ff']:['#ff5d2e','#ffe27a'],7,50)}}
    for(const s of G.shots)if((f.k==='ember'||f.k==='bolt')&&Math.hypot(f.x-s.x,f.y-s.y)<11){f.t=0;s.t=0;sfx('fizz');burst(f.x,f.y,['#dfe4f0','#a6e4ff'],8,40)}}
  G.foe=G.foe.filter(f=>f.t>0&&f.y<ROWS*16+40)}

/* ---------- 대장 ---------- */
function startBoss(e){const b=BOSS[e.b];G.lock=true;const A=G.w.arena;G.boss={b:e.b,...b,mh:b.hp,x:A.x1-70,y:e.b===3?A.top-42:A.top,top:A.top,vx:0,vy:0,dir:-1,st:'in',t:1.5,an:0,flash:0,n:0};G.banner={a:b.n,b:'물방울을 쏘아 적셔 주세요!',t:2.2};sfx('roar');vib(120);G.shake=.5;playTune(4)}
function hitBoss(d){const B=G.boss;if(B.st==='in')return;B.hp-=d;if(!B.gift&&B.hp<=B.mh*.5){B.gift=true;const A=G.w.arena;G.w.ents.push({k:'rice',x:(A.x0+A.x1)/2,y:A.top});pop('주먹밥!',(A.x0+A.x1)/2,A.top-22,'#ffd0e2')}B.flash=.09;sfx('hit');burst(B.x+rnd(-12,12),B.y-B.h*.5,WAT,5,60);if(B.hp<=0){B.dead=true;B.t=1.8;G.foe=[];G.ens=[];sfx('roar');vib(200);G.shake=.6}}
function updBoss(dt){const B=G.boss,h=G.h,A=G.w.arena,hx=h.x+5;B.an+=dt;B.flash-=dt;B.t-=dt;
  if(B.dead){if(Math.random()<.3)burst(B.x+rnd(-20,20),B.y-rnd(5,B.h),['#ffd75e','#ff8fb5','#a8ec7c','#a6e4ff'],6,80);B.x+=Math.sin(B.an*60)*.4;if(B.t<=0){sfx('bloom');addDrop(25);pop('+25',B.x,B.y-30,'#a6e4ff');burst(B.x,B.y-20,['#ffd75e','#ff8fb5','#a8ec7c','#fff'],50,150);for(let i=-3;i<4;i++)G.flowers.push({x:B.x+i*9,y:A.top,s:(i+4)%4,t:0});G.boss=null;G.bossDone=true;G.lock=false;playTune(G.w.world)}return}
  const rage=B.hp<B.mh*.5,sp=rage?1.3:1;const wave=()=>{for(const d of[-1,1])G.foe.push({k:'wave',x:B.x+d*20,y:A.top,vx:d*95*sp,t:1.1});G.shake=.3;sfx('quake');vib(25);puffs(B.x,A.top,14)};
  const keep=()=>{B.x=clamp(B.x,A.x0+B.w/2+4,A.x1-B.w/2-4)};
  if(B.st==='in'){if(B.t<=0){B.st='idle';B.t=.6}}
  else if(B.b===0||B.b===2){
    if(B.st==='idle'){B.dir=hx>B.x?1:-1;if(B.t<=0){B.n++;B.st='air';const far=B.b===2?140:110;B.vx=clamp((hx-B.x)*1.05,-far,far);B.vy=B.b===2?-350:-290;sfx('jump')}}
    else if(B.st==='air'){B.vy+=620*dt;B.x+=B.vx*dt;B.y+=B.vy*dt;keep();if(B.y>=B.top){B.y=B.top;wave();
        if(B.b===0){if(B.n%3===0){B.st='dizzy';B.t=2;if(G.ens.length<3)for(const d of[-1,1])G.ens.push({...EN.e,e:'e',x:clamp(B.x+d*34,A.x0+12,A.x1-12),y:B.y,x0:0,y0:0,vx:0,vy:-150,dir:d,t:0,mh:1,stun:0,flash:0,on:true})}else{B.st='idle';B.t=.85/sp}}
        else{const k=rage?5:3;for(let i=0;i<k;i++)G.foe.push({k:'salt',x:clamp(hx+(i-(k-1)/2)*44+rnd(-8,8),A.x0+10,A.x1-10),y:A.top-150,vx:0,vy:0,g:330,wait:.55+i*.12,t:4});sfx('warn');if(B.n%3===0){B.st='dizzy';B.t=2.4}else{B.st='idle';B.t=1.35/sp}}}}
    else if(B.t<=0){B.st='idle';B.t=.4}
  }else if(B.b===1){B.dir=hx>B.x?1:-1;
    if(B.st==='idle'){B.x+=B.dir*22*sp*dt;keep();if(B.t<=0){B.n++;if(B.n%3===0){B.st='fire';B.t=1.5;for(let i=0;i<(rage?4:3);i++)G.foe.push({k:'pillar',x:clamp(hx+(i-1)*52,A.x0+14,A.x1-14),y:A.top,r:9,hh:74,wait:.85,t:1.75});sfx('warn')}else{B.st='throw';B.t=.5}}}
    else if(B.st==='throw'){if(B.t<=0){const k=rage?5:3;for(let i=0;i<k;i++)G.foe.push({k:'ember',x:B.x,y:B.y-46,vx:(hx-B.x)*.75+(i-(k-1)/2)*48,vy:-230,g:380,t:4});sfx('roar');B.st='idle';B.t=1.7/sp}}
    else if(B.t<=0){B.st='idle';B.t=1.3/sp}
    if(G.foe.some(f=>f.k==='pillar'&&f.wait<=0&&f.wait>-.02))sfx('quake')}
  else{const fy=A.top-42;
    if(B.st==='idle'){B.x+=Math.sin(B.an*.9)*70*sp*dt;keep();B.y+=(fy+Math.sin(B.an*2)*9-B.y)*Math.min(1,dt*4);if(B.t<=0){B.n++;const k=B.n%3;if(k===1){B.st='bolt';B.t=.5;B.m=rage?5:3}else if(k===2){B.st='ray';B.t=1.7;for(let i=0;i<(rage?3:2);i++)G.foe.push({k:'ray',x:clamp(hx+(i?(i===1?70:-70):0),A.x0+12,A.x1-12),y:A.top,r:9,hh:400,wait:.95,t:1.6});sfx('warn')}else{B.st='aim';B.t=.8;sfx('warn')}}}
    else if(B.st==='bolt'){if(B.t<=0){const a=Math.atan2(h.y+8-(B.y-18),hx-B.x);G.foe.push({k:'bolt',x:B.x,y:B.y-18,vx:Math.cos(a)*125,vy:Math.sin(a)*125,t:3});sfx('shoot');B.t=.38;if(--B.m<=0){B.st='idle';B.t=1.3/sp}}}
    else if(B.st==='ray'){if(B.t<=0){B.st='idle';B.t=1/sp}}
    else if(B.st==='aim'){B.x+=((B.x>(A.x0+A.x1)/2?A.x1-34:A.x0+34)-B.x)*Math.min(1,dt*4);B.dir=hx>B.x?1:-1;if(B.t<=0){B.st='swoop';B.t=2.1/sp;B.T=B.t;B.sx=B.x}}
    else if(B.st==='swoop'){const p=1-B.t/B.T,ex=B.sx<(A.x0+A.x1)/2?A.x1-34:A.x0+34;B.x=B.sx+(ex-B.sx)*p;B.y=fy+Math.sin(p*Math.PI)*(A.top-3-fy);if(B.t<=0){B.st='rest';B.t=2.1}}
    else if(B.st==='rest'){B.y+=(A.top-26-B.y)*Math.min(1,dt*3);if(B.t<=0){B.st='idle';B.t=.7/sp}}}
  if(B.st!=='in'&&!G.over&&G.deadT<=0&&Math.abs(B.x-hx)<B.w/2+1&&h.y+HH>B.y-B.h+4&&h.y<B.y){
    if((B.b===0||B.b===2)&&h.vy>25&&h.y+HH<B.y-B.h+16){h.vy=-310;h.jumping=false;h.y=B.y-B.h-HH+2;h.glide=h.gmax;sfx('stomp');puffs(hx,h.y+HH,5)}else hurt(hx<B.x?-1:1)}}
function finish(e){G.over=true;G.wetR=0;G.wellX=e.x;G.wellY=e.y-20;G.endT=4;G.foe=[];sfx('rain');vib(80);G.shake=.2;playTune(-1);
  const old=SAVE.st[G.n]||{seeds:0,best:0,nohit:false};G.newBest=!old.best||G.time<old.best;SAVE.st[G.n]={seeds:old.seeds|G.seeds,best:G.newBest?G.time:old.best,nohit:old.nohit||G.hurts===0};
  G.bonus=(G.hurts===0?20:0);SAVE.un=Math.max(SAVE.un,Math.min(12,G.n+2));G.final=G.got+G.bonus;SAVE.drops+=G.final;save()}

/* ---------- 그리기 ---------- */
const snap=v=>Math.round(v*SC)/SC;
function spr(c,x,y,flip,sx=1,sy=1){const w=c.width*sx,h=c.height*sy;if(flip){ctx.save();ctx.translate(snap(x),0);ctx.scale(-1,1);ctx.drawImage(c,snap(-w/2),snap(y-h),w,h);ctx.restore()}else ctx.drawImage(c,snap(x-w/2),snap(y-h),w,h)}
const WHT=new Map();const white=c=>{if(!WHT.has(c))WHT.set(c,silh(c,'#fff'));return WHT.get(c)};
function text(s,x,y,size,col,al='center',ol=INK){ctx.font=`900 ${size}px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif`;ctx.textAlign=al;ctx.lineJoin='round';ctx.lineWidth=size*.32;ctx.strokeStyle=ol;ctx.strokeText(s,x,y);ctx.fillStyle=col;ctx.fillText(s,x,y)}
function drawBack(bg,terr,cx,cy){const by=VH-BGH-(cy-(ROWS*16-VH))*.15;ctx.drawImage(bg.s,0,Math.min(0,by));if(VW>BGW)ctx.drawImage(bg.s,BGW,Math.min(0,by));
  for(const l of bg.L){let x=-((cx*l.f)%BGW);const y=snap(VH-BGH+20*l.f+Math.min(0,-(cy-(ROWS*16-VH))*l.f*.6));for(x=snap(x);x<VW;x+=BGW)ctx.drawImage(l.c,x,y)}
  const sx=Math.max(0,Math.floor(cx)),sw=Math.min(terr.width-sx,VW+2);ctx.drawImage(terr,sx,0,sw,ROWS*16,snap(sx-cx),snap(-cy),sw,ROWS*16);
  if(ROWS*16-cy<VH){ctx.fillStyle=INK;ctx.fillRect(0,ROWS*16-cy,VW,VH)}
  // 천장 위쪽 채우기
  if(cy<0&&G.w.world===2){ctx.fillStyle='#24264e';ctx.fillRect(0,0,VW,snap(-cy)+1)}}
function render(){
  const w=G.w,h=G.h,t=G.an;ctx.setTransform(SC,0,0,SC,0,0);ctx.imageSmoothingEnabled=false;
  let cx=snap(G.cam.x),cy=snap(G.cam.y);if(G.shake>0){cx+=rnd(-2,2)*G.shake*4;cy+=rnd(-2,2)*G.shake*4}
  if(G.wetR<900)drawBack(G.bgd,G.dry,cx,cy);
  if(G.wetR>=0){ctx.save();ctx.beginPath();ctx.arc(G.wellX-cx,G.wellY-cy,G.wetR,0,7);ctx.clip();drawBack(G.bgw,G.wet,cx,cy);ctx.restore();if(G.wetR<700){ctx.strokeStyle='#dff6ff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(G.wellX-cx,G.wellY-cy,G.wetR,0,7);ctx.stroke()}}
  ctx.save();ctx.translate(-cx,-cy);
  const vis=(x,m=60)=>x>cx-m&&x<cx+VW+m;
  const x0=Math.max(0,Math.floor(cx/16)),x1=Math.min(w.w-1,Math.ceil((cx+VW)/16));
  for(let y=0;y<ROWS;y++)for(let x=x0;x<=x1;x++)if(w.m[y][x]===4)spr(SPR.jar,x*16+8,y*16+16);
  for(const c of w.crumb){if(c.s===2||!vis(c.x*16))continue;const j=c.s===1?rnd(-1,1):0,X=c.x*16+j,Y=c.y*16;ctx.fillStyle=INK;ctx.fillRect(X,Y-1,16,11);ctx.fillStyle='#c79b63';ctx.fillRect(X+1,Y,14,9);ctx.fillStyle='#e6c086';ctx.fillRect(X+1,Y,14,2);ctx.fillStyle='#7a5236';ctx.fillRect(X+5,Y+2,1,4);ctx.fillRect(X+6,Y+5,3,1);ctx.fillRect(X+10,Y,1,5);ctx.fillRect(X+3,Y+7,2,2)}
  for(const m of w.movers){const p=moverPos(m,w.t);if(vis(p[0],120)){const c=SPR.raft(m.w/16);ctx.drawImage(c,snap(p[0]-1),snap(p[1]-2))}}
  for(const e of w.ents){if(e.gone||!vis(e.x))continue;const b=Math.sin(t*3+e.x*.05)*1.6;
    if(e.k==='drop')spr(SPR.drop[Math.floor(t*7+e.x*.06)%4],e.x,e.y+6+b);
    else if(e.k==='seed'){ctx.globalAlpha=.25+Math.sin(t*4)*.1;ctx.fillStyle='#ffd0e2';ctx.beginPath();ctx.arc(e.x,e.y-8+b,13,0,7);ctx.fill();ctx.globalAlpha=1;const had=SAVE.st[G.n]&&SAVE.st[G.n].seeds>>e.id&1;if(had)ctx.globalAlpha=.55;spr(SPR.seed,e.x,e.y+1+b);ctx.globalAlpha=1}
    else if(e.k==='rice')spr(SPR.rice,e.x,e.y-1+b);
    else if(e.k==='cairn')spr(SPR.cairn[e.on?1:0],e.x,e.y+1);
    else if(e.k==='sign')spr(SPR.sign,e.x,e.y+1);
    else if(e.k==='well')spr(SPR.well,e.x,e.y+1);
    else if(e.k==='drum'){const q=e.t>0?1-Math.sin(e.t/.3*Math.PI)*.35:1;spr(SPR.drum,e.x,e.y+1,false,2-q,q)}
    else if(e.k==='fire')e.off?spr(SPR.coal,e.x,e.y+1):(glow(e.x,e.y-8,22,'#ff9a3c'),spr(SPR.fire[Math.floor(t*9+e.x)%3],e.x,e.y+1));
    else if(e.k==='sprout'){if(!e.on){spr(SPR.sprout,e.x,e.y+1);if(Math.floor(t*2)%2)spr(SPR.bubble,e.x,e.y-12)}
      else{const top=e.p*16*e.t;ctx.fillStyle=INK;ctx.fillRect(e.x-3,e.y-top,6,top);ctx.fillStyle='#4ea653';ctx.fillRect(e.x-2,e.y-top,4,top);ctx.fillStyle='#8ade6e';ctx.fillRect(e.x-2,e.y-top,1,top);for(let u=3;u<=e.p;u++)if((u%3===0||u===e.p&&e.p%3!==0)&&u*16<=top+1)ctx.drawImage(SPR.leafp,e.x-25,e.y-u*16-2)}}}
  for(const f of G.flowers)if(vis(f.x))spr(SPR.flower[f.s],f.x,f.y+1,false,f.t,f.t);
  for(const e of G.ens){if(!vis(e.x))continue;let fr=0;if(e.e==='e')fr=Math.floor(e.t*5)%2;else if(e.e==='a')fr=Math.floor(e.t*18)%2;else if(e.e==='r')fr=((Math.floor(e.an||0)%4)+4)%4;else if(e.e==='i')fr=Math.floor(e.t*7)%2;else fr=e.air?1:0;
    const c=SPR[e.e][fr],j=e.roll>0?rnd(-1,1):0;spr(e.flash>0?white(c):c,e.x+j,e.y+1,e.e==='a'||e.e==='e'||e.e==='i'?e.dir<0:false,1,e.stun>0?.72:1);if(e.stun>0)for(let i=0;i<3;i++){const a=t*6+i*2.1;ctx.fillStyle='#ffe27a';ctx.fillRect(snap(e.x+Math.cos(a)*8),snap(e.y-e.h*.8-5+Math.sin(a)*2),2,2)}}
  const B=G.boss;if(B){const c=B.s[B.b===3?Math.floor(B.an*5)%2:B.st==='air'?1:B.b===1?Math.floor(B.an*6)%2:Math.floor(B.an*2)%2],q=B.st==='dizzy'||B.st==='rest'?.88:1;if(B.b===3)glow(B.x,B.y-20,58,'#ffb84a');spr(B.flash>0?white(c):c,B.x,B.y+(B.b===3?13:2),false,1,q);if(B.st==='dizzy'||B.st==='rest')for(let i=0;i<4;i++){const a=t*5+i*1.57;ctx.fillStyle='#ffe27a';ctx.fillRect(snap(B.x+Math.cos(a)*18),snap(B.y-B.h+Math.sin(a)*3-4),3,3)}}
  for(const f of G.foe){if(f.k==='ember'||f.k==='bolt'){glow(f.x,f.y,13,'#ff9a3c');spr(SPR.ember,f.x,f.y+5)}
    else if(f.k==='salt'){if(f.wait>0){ctx.globalAlpha=.6;ctx.fillStyle='#ff5d7a';ctx.fillRect(f.x-6,G.w.arena.top-2,12,2);ctx.globalAlpha=1}spr(SPR.salt,f.x+(f.wait>0?rnd(-.6,.6):0),f.y+6,false,1.2,1.2)}
    else if(f.k==='wave')spr(SPR.puff,f.x,f.y+1);
    else{const w2=f.r*2;if(f.wait>0){ctx.globalAlpha=.25+.25*Math.sin(t*30);ctx.fillStyle='#ff5d7a';ctx.fillRect(f.x-f.r,f.y-f.hh,w2,f.hh);ctx.globalAlpha=1;ctx.fillStyle='#ffe27a';ctx.fillRect(f.x-f.r,f.y-2,w2,2)}
      else if(f.k==='ray'){ctx.fillStyle='#ff9a3c';ctx.fillRect(f.x-f.r,f.y-f.hh,w2,f.hh);ctx.fillStyle='#ffe27a';ctx.fillRect(f.x-f.r+3,f.y-f.hh,w2-6,f.hh);ctx.fillStyle='#fff';ctx.fillRect(f.x-3,f.y-f.hh,6,f.hh)}
      else{glow(f.x,f.y-30,40,'#ff7a3c');for(let i=0;i<5;i++)spr(SPR.fire[Math.floor(t*12+i)%3],f.x+rnd(-1,1),f.y+1-i*14,i%2,1.2-i*.1,1.2)}}}
  // 도롱이
  if(!(G.inv>0&&G.deadT<=0&&Math.floor(t*16)%2)){let p='idle';if(G.deadT>0||h.kb>0)p='hurt';else if(h.gliding)p='glide';else if(G.shootA>0)p=h.ground?'shoot':'shootj';else if(!h.ground)p='jump';else if(Math.abs(h.vx)>12)p='r'+Math.floor(G.time*11)%4;
    const c=heroSpr(SAVE.coat,p),q=G.sq*1.4,bob=p==='idle'?Math.sin(t*3.2)*.03:0;const fx=h.x+5,fy=h.y+HH+1+(p==='r1'||p==='r3'?-1:0);spr(c,fx,fy,h.face<0,1-q*.6-bob,1+q+bob);
    if(h.gliding)spr(LEAF,fx+Math.sin(t*9),h.y-1,h.face<0);
    if(G.over&&G.wetR>10)spr(SPR.bubble,fx+h.face*8,h.y+2)}
  for(const s of G.shots){spr(SPR.bubble,s.x,s.y+4);ctx.fillStyle='#a6e4ff';ctx.fillRect(snap(s.x-Math.sign(s.vx)*7),snap(s.y),2,2)}
  for(const p of G.parts){ctx.fillStyle=p.c;if(p.rain)ctx.fillRect(p.x,p.y,1,8);else ctx.fillRect(snap(p.x),snap(p.y),p.s,p.s)}
  for(const p of G.pops){ctx.globalAlpha=Math.min(1,p.t*2);text(p.s,p.x,p.y,9,p.c);ctx.globalAlpha=1}
  if(G.w.world===3&&!G.over)for(let i=0;i<10;i++){const X=cx+((i*57-t*(40+i*6))%(VW+40)+VW+40)%(VW+40)-20;ctx.fillStyle='#ffffff66';ctx.fillRect(X,cy+(i*37%VH),14,1)}
  ctx.restore();
  if(state==='title')return;
  // 정보 표시
  const ox=SAFE.l;for(let i=0;i<maxHp();i++)ctx.drawImage(SPR.heart[i<G.hp?0:1],6+ox+i*12,6);
  const mt=maxTank();ctx.fillStyle=INK;ctx.fillRect(6+ox,19,mt*7+3,8);for(let i=0;i<mt;i++){const f=clamp(G.tank-i,0,1);ctx.fillStyle='#2b3566';ctx.fillRect(8+ox+i*7,21,6,4);ctx.fillStyle=f>=1?'#4fb8ff':'#37649c';ctx.fillRect(8+ox+i*7,21,6*f,4)}
  ctx.drawImage(SPR.drop[0],6+ox,29);text(String(G.got),18+ox,38,9,'#fff','left');
  const rx=VW-34-SAFE.r;let si=0;for(let i=0;i<3;i++){ctx.globalAlpha=G.seeds>>i&1?1:.3;ctx.drawImage(SPR.seed,rx-48+i*15,3,14,14)}ctx.globalAlpha=1;
  text(fmtT(G.time),rx-2,27,8,'#fff','right');
  if(B){const bw=Math.min(180,VW-60),bx=(VW-bw)/2,by=VH<230?30:48;text(BOSS[B.b].n,VW/2,by-3,9,'#ffd98a');ctx.fillStyle=INK;ctx.fillRect(bx-2,by,bw+4,8);ctx.fillStyle='#5a3040';ctx.fillRect(bx,by+2,bw,4);ctx.fillStyle='#ff7a5a';ctx.fillRect(bx,by+2,bw*Math.max(0,B.hp/B.mh),4);ctx.fillStyle='#ffc2a0';ctx.fillRect(bx,by+2,bw*Math.max(0,B.hp/B.mh),1)}
  if(G.banner){const k=Math.min(1,G.banner.t*2.5,1);ctx.globalAlpha=k;const y=VH*.34;ctx.fillStyle='#1b1730c0';ctx.fillRect(0,y-18,VW,40);text(G.banner.a,VW/2,y,14,'#ffe27a');text(G.banner.b,VW/2,y+15,9,'#fff');ctx.globalAlpha=1}
  else if(G.msg){const ls=G.msg.split('\n'),y=VH*.24;ctx.fillStyle='#1b1730d8';const bw=Math.min(VW-16,196);ctx.fillRect((VW-bw)/2,y-13,bw,ls.length*13+8);ctx.fillStyle='#d39c62';ctx.fillRect((VW-bw)/2,y-13,bw,2);ls.forEach((l,i)=>text(l,VW/2,y+i*13,9.5,'#fff'))}}
const GLO={};function glow(x,y,r,col){const k=col+r;let c=GLO[k];if(!c){c=GLO[k]=cv(r*2,r*2);const g=c.getContext('2d'),d=g.createRadialGradient(r,r,0,r,r,r);d.addColorStop(0,col+'88');d.addColorStop(1,col+'00');g.fillStyle=d;g.fillRect(0,0,r*2,r*2)}ctx.drawImage(c,x-r,y-r)}
const fmtT=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+'.'+Math.floor(t*10%10);

/* ---------- 화면 크기 ---------- */
const SAFE={l:0,r:0};
function resize(){const sw=innerWidth,sh=innerHeight,port=sh>sw*1.05,wide=sw/sh;document.body.classList.toggle('port',port);document.body.classList.toggle('desk',!('ontouchstart'in window)&&matchMedia('(pointer:fine)').matches);
  const desk=document.body.classList.contains('desk');let cw=sw,ch=sh;
  if(port){if(!desk)ch=Math.round(sh-clamp(sh*.29,150,260));VW=224;VH=Math.round(VW*ch/cw);if(VH>300){VH=300;VW=Math.round(300*cw/ch);if(VW<200){VW=200;VH=300}}if(VH<200){VH=200;VW=Math.round(200*cw/ch)}}
  else{VH=192;VW=Math.round(192*wide);if(VW>470){VW=470;VH=Math.round(470/wide)}if(VW<256){VW=256;VH=Math.round(256/wide)}}
  const cs=getComputedStyle(document.documentElement);SAFE.l=Math.round((parseFloat(cs.getPropertyValue('--sl'))||0)*VW/cw);SAFE.r=Math.round((parseFloat(cs.getPropertyValue('--sr'))||0)*VW/cw);
  SC=clamp(Math.ceil(cw*Math.min(devicePixelRatio||1,3)/VW),2,5);const c=$('cv');c.width=VW*SC;c.height=VH*SC;c.style.width=cw+'px';c.style.height=ch+'px';document.documentElement.style.setProperty('--gh',ch+'px');if(G)camSnap()}
addEventListener('resize',resize);

/* ---------- 조작 ---------- */
function press(k){initAudio();if(k==='j'){if(!inp.j)inp.jp=true;inp.j=true}if(k==='s'){if(!inp.s)inp.sp=true;inp.s=true}}
{const mv=$('mv'),ptr={};const calc=()=>{inp.l=inp.r=false;for(const id in ptr){if(ptr[id]<0)inp.l=true;else inp.r=true}$('bl').classList.toggle('on',inp.l);$('br').classList.toggle('on',inp.r)};
  const at=e=>{const r=mv.getBoundingClientRect();ptr[e.pointerId]=e.clientX<r.left+r.width/2?-1:1;calc()};
  mv.addEventListener('pointerdown',e=>{e.preventDefault();initAudio();try{mv.setPointerCapture(e.pointerId)}catch(_){}at(e)});mv.addEventListener('pointermove',e=>{if(e.pointerId in ptr)at(e)});
  for(const n of['pointerup','pointercancel','lostpointercapture'])mv.addEventListener(n,e=>{delete ptr[e.pointerId];calc()});
  for(const[id,k]of[['bj','j'],['bs','s']]){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}press(k);b.classList.add('on')});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>{inp[k]=false;b.classList.remove('on')})}
  addEventListener('blur',()=>{for(const i in ptr)delete ptr[i];calc();inp.j=inp.s=false});
  const KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',Space:'j',ArrowUp:'j',KeyW:'j',KeyZ:'j',KeyX:'s',KeyJ:'s',KeyK:'j',ControlLeft:'s'};
  addEventListener('keydown',e=>{if(e.code==='Escape'||e.code==='KeyP'){if(state==='play')pause();else if(state==='pause')resume();return}const k=KM[e.code];if(!k||state!=='play')return;e.preventDefault();if(e.repeat)return;if(k==='l'||k==='r'){inp[k]=true;initAudio()}else press(k)});
  addEventListener('keyup',e=>{const k=KM[e.code];if(k)inp[k]=false})}
document.addEventListener('contextmenu',e=>e.preventDefault());
for(const n of['touchmove','gesturestart','dblclick'])document.addEventListener(n,e=>{if(!e.target.closest||!e.target.closest('.scroll'))e.preventDefault()},{passive:false});

/* ---------- 화면(메뉴) ---------- */
function show(id){for(const e of document.querySelectorAll('.ov'))e.classList.toggle('show',e.id===id);document.body.classList.toggle('playing',!id)}
const url=c=>c._u||(c._u=c.toDataURL());
function play(n){loadLevel(n);state='play';show(null);Object.assign(inp,{l:false,r:false,j:false,jp:false,s:false,sp:false});playTune(G.w.world);if(!SAVE.intro){SAVE.intro=true;save()}}
function pause(){if(state!=='play'||G.over)return;state='pause';show('pause');$('pt').textContent=(G.w.world+1)+'-'+(G.n%3+1)+'  '+WORLDS[G.w.world].st[G.n%3];syncSet();if(AC)AC.suspend()}
function resume(){state='play';show(null);last=0;initAudio()}
function title(){state='title';loadLevel(Math.min(SAVE.un-1,11));show('title');playTune(G.w.world);$('stitle').textContent=SAVE.un>1||SAVE.st[0]?'이어서 배달하기':'배달 시작';$('tstat').innerHTML=`<img src="${url(SPR.drop[0])}">${SAVE.drops}<img src="${url(SPR.seed)}">${seedTotal()}/36`}
function openMap(){state='map';show('map');playTune(clamp((SAVE.un-1)/3|0,0,3));$('mstat').innerHTML=`<img src="${url(SPR.drop[0])}">${SAVE.drops}<img src="${url(SPR.seed)}">${seedTotal()}/36`;
  $('mlist').innerHTML=WORLDS.map((W,i)=>`<div class="wd w${i}"><h3>${i+1}. ${W.n}</h3><div class="sts">${W.st.map((s,j)=>{const n=i*3+j,o=SAVE.st[n],lock=n>=SAVE.un;return`<button class="stg${o?' done':''}${lock?' lock':''}" data-n="${n}" ${lock?'disabled':''}><b>${lock?'🔒':(i+1)+'-'+(j+1)}</b><span>${s}</span><i>${[0,1,2].map(k=>`<img class="${o&&o.seeds>>k&1?'':'no'}" src="${url(SPR.seed)}">`).join('')}</i><small>${o?fmtT(o.best)+(o.nohit?' ✨':''):'&nbsp;'}</small></button>`}).join('')}</div></div>`).join('');
  const el=$('mlist').querySelector(`[data-n="${SAVE.un-1}"]`);if(el)el.scrollIntoView({block:'center'})}
$('mlist').addEventListener('click',e=>{const b=e.target.closest('.stg');if(b&&!b.disabled){initAudio();sfx('click');play(+b.dataset.n)}});
let shopBack='map';
function openShop(){state='shop';show('shop');const sd=seedTotal();$('sstat').innerHTML=`<img src="${url(SPR.drop[0])}">${SAVE.drops}<img src="${url(SPR.seed)}">${sd}/36`;
  $('slist').innerHTML=UPS.map(u=>{const l=SAVE.up[u.id],m=l>=u.c.length;return`<div class="it"><div><b>${u.n}</b> <em>${'●'.repeat(l)}${'○'.repeat(u.c.length-l)}</em><p>${u.d}</p></div><button class="bt s" data-u="${u.id}" ${m||SAVE.drops<u.c[l]?'disabled':''}>${m?'완료':'물방울 '+u.c[l]}</button></div>`}).join('')
   +`<h3>옷장 <small>연꽃씨를 모으면 열려요</small></h3><div class="coats">${COATS.map((c,i)=>`<button class="ct${SAVE.coat===i?' sel':''}" data-c="${i}" ${sd<c.need?'disabled':''}><img src="${url(heroSpr(i,'idle'))}"><span>${sd<c.need?'연꽃씨 '+c.need+'개':c.n}</span></button>`).join('')}</div>`}
$('slist').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;initAudio();if(b.dataset.u){const u=UPS.find(x=>x.id===b.dataset.u),c=u.c[SAVE.up[u.id]];if(SAVE.drops>=c){SAVE.drops-=c;SAVE.up[u.id]++;sfx('buy');save()}}else if(b.dataset.c){SAVE.coat=+b.dataset.c;sfx('click');save()}openShop()});
function showResult(){state='result';const n=G.n,last12=n===11;show('result');const o=SAVE.st[n];
  $('rt').textContent=last12?'온 세상에 비가 내려요!':'비 배달 완료!';
  $('rs').innerHTML=`<div class="rsd">${[0,1,2].map(k=>`<img class="${o.seeds>>k&1?'':'no'}" src="${url(SPR.seed)}">`).join('')}</div><p>물방울 <b>+${G.final}</b>${G.bonus?' <em>안 다치기 보너스 20 포함</em>':''}</p><p>걸린 시간 <b>${fmtT(G.time)}</b>${G.newBest?' <em>새 기록!</em>':''}</p>${last12?'<p>도롱이 덕분에 네 마을이 모두 푸르러졌어요. 고마워요!</p>':''}`;
  $('rn').style.display=last12?'none':'';playTune(G.w.world)}
function syncSet(){for(const[k,n]of[['snd','효과음'],['mus','음악'],['vib','진동']])for(const b of document.querySelectorAll(`[data-set=${k}]`)){b.textContent=n+(SAVE[k]?' 켜짐':' 꺼짐');b.classList.toggle('off',!SAVE[k])}}
sndOn=SAVE.snd;musOn=SAVE.mus;
const ACT={start(){if(!SAVE.intro){show('story');state='story'}else openMap()},storygo(){play(0)},map:openMap,shop:openShop,title,pause,resume,retry(){play(G.n)},next(){play(Math.min(11,G.n+1))},
  async share(){const u=location.href.split(/[?#]/)[0];try{if(navigator.share)await navigator.share({title:document.title,text:'비 배달부 도롱이 - 점프 액션 게임',url:u});else{await navigator.clipboard.writeText(u);toast('링크를 복사했어요')}}catch(e){}},
  async full(){try{if(document.fullscreenElement){await document.exitFullscreen();return}await document.documentElement.requestFullscreen({navigationUI:'hide'});await screen.orientation.lock('landscape')}catch(e){if(!document.fullscreenElement)toast('휴대폰을 가로로 돌려도 커져요')}}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a],[data-set]');if(!b)return;initAudio();sfx('click');if(b.dataset.set){const k=b.dataset.set;SAVE[k]=!SAVE[k];sndOn=SAVE.snd;musOn=SAVE.mus;save();syncSet()}else ACT[b.dataset.a]()});
let toT;function toast(s){const t=$('toast');t.textContent=s;t.classList.add('on');clearTimeout(toT);toT=setTimeout(()=>t.classList.remove('on'),2200)}
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();if(AC)AC.suspend()}else if(AC&&state!=='pause')AC.resume()});

/* ---------- 반복 ---------- */
let last=0,acc=0,manual=false;
function frame(ts){if(!manual)requestAnimationFrame(frame);const d=last?Math.min(.05,(ts-last)/1000):0;last=ts;
  if(state==='play'||state==='result'){acc+=d;while(acc>=DT){update(DT);acc-=DT}render()}
  else if(state==='title'){G.an+=d;G.w.t+=d;const m=G.w.w*16-VW;G.cam.x=(Math.sin(G.an*.05-1.57)*.5+.5)*m;G.cam.y=ROWS*16-VH;render()}}
resize();title();syncSet();requestAnimationFrame(frame);
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js',{scope:'./'}).catch(()=>{});
