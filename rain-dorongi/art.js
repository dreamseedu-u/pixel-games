// 비 배달부 도롱이 - 그림 (모두 코드로 그린 오리지널 도트)
const INK='#1b1730';
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
function outline(src,col=INK){const w=src.width+2,h=src.height+2,c=cv(w,h),g=c.getContext('2d');
  const s=cv(w,h),q=s.getContext('2d');q.drawImage(src,1,1);q.globalCompositeOperation='source-in';q.fillStyle=col;q.fillRect(0,0,w,h);
  for(const[x,y]of[[1,0],[-1,0],[0,1],[0,-1]])g.drawImage(s,x,y);g.drawImage(src,1,1);return c}
function fromMap(rows,pal){const w=Math.max(...rows.map(r=>r.length)),c=cv(w,rows.length),g=c.getContext('2d');
  rows.forEach((r,y)=>{for(let x=0;x<r.length;x++)if(pal[r[x]]){g.fillStyle=pal[r[x]];g.fillRect(x,y,1,1)}});return c}
function paint(w,h,fn,noOut){const c=cv(w,h),g=c.getContext('2d');
  const P=(x,y,col,pw=1,ph=1)=>{g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),pw,ph)};
  const O=(cx,cy,rx,ry,col)=>{g.fillStyle=col;for(let y=-ry;y<=ry;y++){const hw=Math.round(rx*Math.sqrt(Math.max(0,1-(y*y)/((ry+.3)*(ry+.3)))));if(hw>0||y===0)g.fillRect(Math.round(cx-hw),Math.round(cy+y),hw*2+1,1)}};
  fn(P,O,g);return noOut?c:outline(c)}
function silh(c,col){const s=cv(c.width,c.height),g=s.getContext('2d');g.drawImage(c,0,0);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,c.width,c.height);return s}

/* ---------- 주인공 도롱이 ---------- */
const COATS=[
 {n:'짚 도롱이',need:0,y:'#e6bd58',Y:'#b98333',o:'#ffe59a'},
 {n:'단풍 도롱이',need:6,y:'#e8703a',Y:'#a83a2e',o:'#ffb36b'},
 {n:'물결 도롱이',need:14,y:'#5b8df0',Y:'#3751ad',o:'#a9d0ff'},
 {n:'벚꽃 도롱이',need:24,y:'#f7a3c0',Y:'#c4618c',o:'#ffdbe8'},
 {n:'별밤 도롱이',need:36,y:'#5a4aa8',Y:'#322a68',o:'#ffe66b'},
];
const HEAD=[
'.......gG.......',
'...gglllggggg...',
'.gglllggGggggGg.',
'gglggGggggGgggGG',
'.GGttttttttttGG.',
'..tttttttttttt..',
'..tttttwkttwkt..',
'..tttttkkttkkt..',
'..ttttctttttct..',
'...tttttTTttt...'];
const HEADO=HEAD.slice(0,8).concat(['..ttttctttkkkt..','...tttttttkkt...']);
const HEADX=HEAD.slice(0,6).concat(['..ttttktkttktk..','..tttttkttttkt..','..ttttctttttct..','...tttttkkktt...']);
const BARE=['................','................','.....tttttt.....','...tttttttttt...','..tttttttttttt..'].concat(HEAD.slice(5));
const COAT=[
'...yoyyoyyoyy...',
't.yyoyyoyyoyyy..',
'tTyYyyYyyYyyYyt.',
'.tTYoyYoyYoyY.t.'];
const LEGS={
 a:['....ttt..ttt....','....TTT..TTT....'],
 b:['...ttt....ttt...','..TTT......TTT..'],
 c:['.....tttttt.....','.....TTT.TT.....'],
 d:['....ttt..tt.....','...TTT...TTT....'],
 j:['...ttt...ttt....','...TT......TT...'],
};
const HERO={};
function heroSpr(coat,pose){const key=coat+pose;if(HERO[key])return HERO[key];const C=COATS[coat];
  const pal={g:'#6cc95c',G:'#3b8f4e',l:'#a8ec7c',t:'#58c4cf',T:'#2f8fa6',w:'#ffffff',k:'#201a38',c:'#ff9db0',y:C.y,Y:C.Y,o:C.o};
  const[h,l]={idle:[HEAD,'a'],r0:[HEAD,'b'],r1:[HEAD,'c'],r2:[HEAD,'d'],r3:[HEAD,'c'],jump:[HEAD,'j'],glide:[BARE,'c'],shoot:[HEADO,'a'],shootj:[HEADO,'j'],hurt:[HEADX,'b']}[pose];
  return HERO[key]=outline(fromMap(h.concat(COAT,LEGS[l]),pal))}
const LEAF=paint(26,9,(P,O)=>{O(13,4,12,4,'#3b8f4e');O(13,3,11,3,'#6cc95c');O(10,2,6,1,'#a8ec7c');for(let i=-2;i<3;i++)P(13+i*4,5,'#3b8f4e',1,3);P(3,7,'#0000',20,2)});

/* ---------- 적 ---------- */
const FACE=(P,x,y,sp,c='#fff')=>{P(x,y,c,3,3);P(x+sp,y,c,3,3);P(x+1,y+1,INK,2,2);P(x+sp+1,y+1,INK,2,2)};
const SPR={
 e:[0,1].map(f=>paint(18,16,(P,O)=>{O(9,8+f,7,6-f,'#b59d86');O(8,7+f,6,4-f,'#d6c3a8');for(const[x,y]of[[1,5],[3,2],[7,0],[12,1],[16,4],[17,9]])P(x,y+f,'#d6c3a8',2,2);FACE(P,8,6+f,5);P(10,11,'#6a5348',4,1);P(5-f,14,'#8d745f',3,2);P(11+f,14,'#8d745f',3,2)})),
 a:[0,1].map(f=>paint(20,16,(P,O)=>{O(9,f?3:5,3,f?3:2,'#ffffffcc');O(14,f?3:6,3,f?3:2,'#dff3ffcc');O(10,9,6,4,'#e59a3c');P(6,7,'#8a4a2a',2,6);P(10,6,'#8a4a2a',2,7);FACE(P,12,7,3);P(17,11,'#5a3424',3,1);P(2,9,'#8a4a2a',3,2)})),
 r:[0,1,2,3].map(f=>paint(18,18,(P,O)=>{for(let i=0;i<14;i++){const a=(i+f*.25)*Math.PI/7;for(let r=5;r<9;r++)P(8.5+Math.cos(a)*r,8.5+Math.sin(a)*r,r>7?'#f0d58a':'#a3b04a')}O(8.5,8.5,5,5,'#7d8f3a');O(8,8,4,4,'#a04b2c');O(7,7,2,1,'#d07a48');FACE(P,6,7,4)})),
 i:[0,1].map(f=>paint(18,20,(P,O)=>{O(9,5,4,4,'#ff7a3c');P(6+f*3,0,'#ff7a3c',2,3);P(10-f*2,1,'#ffb84a',2,3);O(9,6,3,2,'#ffe27a');O(9,13,8,5,'#7c4b46');O(8,12,6,3,'#a56a5a');P(1,9,'#c98a72',17,2);FACE(P,6,12,5,'#ffe27a');P(4,18,'#533036',3,2);P(12,18,'#533036',3,2)})),
 h:[0,1].map(f=>paint(18,16,(P,O)=>{const y=f?0:2;O(9,8+y,8,5,'#7f86a8');O(8,6+y,6,3,'#aab2d0');P(3,2+y,'#aab2d0',4,4);P(11,2+y,'#aab2d0',4,4);P(4,3+y,'#fff',2,2);P(12,3+y,'#fff',2,2);P(5,3+y,INK,1,2);P(13,3+y,INK,1,2);P(5,10+y,'#4d5478',9,1);P(1,f?12:13,'#5c648a',4,f?4:2);P(13,f?12:13,'#5c648a',4,f?4:2)})),
};
const EN={e:{hp:1,w:14,h:13},a:{hp:1,w:14,h:12},r:{hp:2,w:14,h:15,spiky:1},i:{hp:2,w:15,h:17,spiky:1},h:{hp:3,w:15,h:13}};
/* ---------- 대장 ---------- */
const BOSS=[
 {n:'왕푸석',hp:14,w:44,h:38,s:[0,1].map(f=>paint(54,46,(P,O)=>{const r=rng(5);O(27,25+f,23,18-f,'#8d745f');O(26,23+f,21,16-f,'#b59d86');O(22,18+f,15,9,'#d6c3a8');
   for(let i=0;i<26;i++){const a=i/26*6.283;P(26+Math.cos(a)*(22+r()*3),23+f+Math.sin(a)*(17+r()*2),'#d6c3a8',3,3)}
   for(let i=0;i<14;i++)P(12+r()*28,28+r()*12,'#9a826c',3,1);
   O(20,22+f,5,5,'#fff');O(36,22+f,5,5,'#fff');P(20,21+f,INK,4,5);P(36,21+f,INK,4,5);P(14,14+f,'#5e4a3e',11,2);P(32,14+f,'#5e4a3e',11,2);P(23,32+f,INK,12,4);P(25,32+f,'#fff',2,2);P(31,32+f,'#fff',2,2);
   P(19,2,'#7fae4a',2,6);P(17,1,'#a8d86a',3,3);P(11,42,'#6a5348',9,4);P(33,42,'#6a5348',9,4)}))},
 {n:'불가마 대장',hp:18,w:44,h:48,s:[0,1].map(f=>paint(54,56,(P,O)=>{O(27,28,24,24,'#5b2f33');O(26,27,22,22,'#8c4a42');O(21,20,13,11,'#ad6752');P(3,50,'#5b2f33',48,4);
   for(let y=12;y<48;y+=6)for(let x=6+(y%12?4:0);x<48;x+=9)P(x,y,'#6e383a',7,1);
   P(20,0,'#6e383a',14,8);P(18,3,'#ad6752',18,3);P(23,f?0:1,'#ff8a3c',8,2);O(27,40,12,9,'#2a1424');O(27,42,10,7,'#ff6a2c');O(27,44-f,7,5,'#ffc24a');P(22,43-f*2,'#fff0a0',3,5);P(30,42+f,'#fff0a0',3,5);
   P(13,20,'#ffc24a',9,6);P(33,20,'#ffc24a',9,6);P(17,21,INK,4,5);P(34,21,INK,4,5);P(12,17,'#2a1424',10,3);P(33,17,'#2a1424',10,3);P(0,28,'#8c4a42',5,12);P(50,28,'#8c4a42',4,12)}))},
 {n:'소금두꺼비',hp:20,w:48,h:36,s:[0,1].map(f=>paint(60,46,(P,O)=>{const y=f?-3:0;O(30,28+y,26,13,'#4e5f9c');O(29,26+y,24,11,'#7c90cc');O(26,20+y,17,6,'#a9bdf0');O(16,11+y,8,7,'#7c90cc');O(44,11+y,8,7,'#7c90cc');O(16,10+y,5,5,'#ffe27a');O(44,10+y,5,5,'#ffe27a');P(15,7+y,INK,4,7);P(43,7+y,INK,4,7);
   for(const[x,h]of[[22,7],[29,10],[36,7]]){for(let i=0;i<h;i++)P(x+i*.3,14+y-i,'#eef6ff',Math.max(1,5-i*.6|0),1)}
   for(const[x,z]of[[10,26],[18,33],[47,30],[38,34],[52,24]])O(x,z+y,2,1,'#dce8ff');P(13,29+y,'#2c3668',34,2);P(12,27+y,'#2c3668',2,2);P(46,27+y,'#2c3668',2,2);O(30,37+y,16,4,'#dce8ff');
   O(8,40,8,4,'#4e5f9c');O(52,40,8,4,'#4e5f9c');if(f){P(6,34,'#4e5f9c',5,8);P(49,34,'#4e5f9c',5,8)}}))},
 {n:'땡볕탈',hp:20,w:34,h:42,s:[0,1].map(f=>paint(66,66,(P,O)=>{for(let i=0;i<12;i++){const a=(i+(f?.5:0))*Math.PI/6;for(let r=20;r<(i%2?28:32);r++)P(32+Math.cos(a)*r,32+Math.sin(a)*r,r>26?'#ffe27a':'#ff9a3c',r>27?2:4,r>27?2:4)}
   O(32,32,21,22,'#a8352e');O(32,31,19,20,'#e4553a');O(29,25,13,11,'#f58455');O(18,38,4,4,'#ffd23f');O(47,38,4,4,'#ffd23f');O(32,17,4,3,'#ffd23f');
   P(19,23,'#fff6d8',11,6);P(35,23,'#fff6d8',11,6);P(24,24,INK,4,5);P(37,24,INK,4,5);P(17,19,INK,7,3);P(23,21,INK,7,2);P(41,19,INK,7,3);P(35,21,INK,7,2);
   P(30,28,'#f58455',5,10);P(28,36,'#c43f30',9,3);O(32,45,11,4,INK);P(23,42,'#fff6d8',19,2);P(27,48,'#fff6d8',3,2);P(36,48,'#fff6d8',3,2)}))},
];
/* ---------- 물건 ---------- */
SPR.drop=[8,6,3,6].map(w=>paint(9,11,(P,O)=>{const r=w/2;O(4,7,r,3,'#3fa9f5');for(let y=0;y<5;y++)P(4-Math.min(r,y*.7),y,'#3fa9f5',Math.max(1,Math.round(Math.min(r,y*.7)*2+1)),1);if(w>4){P(3,5,'#d6f4ff',2,2);P(4,2,'#9ee2ff',1,2);P(4,9,'#2474c9',3,1)}else P(4,4,'#d6f4ff',1,3)}));
SPR.seed=paint(16,16,(P,O)=>{O(7.5,9,3,5,'#ff7fb0');O(3,10,3,3,'#ff9dc4');O(12,10,3,3,'#ff9dc4');O(7.5,10,2,4,'#ffd0e2');P(6,2,'#ff7fb0',4,3);P(2,13,'#6cc95c',12,2);P(7,9,'#ffe27a',2,2)});
SPR.rice=paint(15,14,(P,O)=>{for(let y=0;y<13;y++){const w=3+y*.85;P(7-w/2,y,'#fffaf0',Math.round(w)+1,1)}P(4,8,'#2e4a3a',7,5);P(5,2,'#fff',2,2);P(3,11,'#d9d2c4',1,2)});
SPR.jar=paint(14,14,(P,O)=>{O(6.5,7,6,6,'#6b3a2c');O(6,6,5,4,'#94553a');P(2,0,'#4e2920',10,2);P(3,3,'#c98a5e',2,5);P(4,9,'#4e2920',6,1);P(5,8,'#4e2920',1,1);P(8,8,'#4e2920',1,1)});
SPR.drum=paint(22,14,(P,O)=>{P(1,3,'#b5392f',20,8);P(1,5,'#e0573f',20,3);for(let i=0;i<5;i++){P(2+i*4,4,'#ffd75e',2,2);P(4+i*4,8,'#3f8f8a',2,2)}O(10.5,3,10,2,'#fff1cf');O(10.5,3,5,1,'#e8cf9a');P(1,11,'#7c2a2a',20,1)});
SPR.cairn=[0,1].map(l=>paint(18,22,(P,O)=>{const a=l?'#8fd07a':'#9b98a8',b=l?'#6f8f8a':'#77748a';O(8.5,19,8,2,b);O(8,18,7,1,a);O(9,14,6,2,b);O(8.5,13,5,1,a);O(8,10,5,2,b);O(8,9,4,1,a);O(9,6,3,1.6|0,b);P(7,5,a,4,1);if(l){O(8.5,2,2,2,'#7fe3ff');P(8,1,'#fff',1,2)}else P(8,3,b,2,2)}));
SPR.sprout=paint(10,9,(P,O)=>{O(4.5,7,4,1,'#8a5a3c');P(4,3,'#a98f5a',2,4);P(1,1,'#c7ad6c',3,2);P(6,2,'#c7ad6c',3,2)});
SPR.sign=paint(18,18,(P)=>{P(7,9,'#7a4a30',4,9);P(0,1,'#b07a48',18,9);P(0,1,'#d39c62',18,2);P(3,4,'#6b4028',12,1);P(3,7,'#6b4028',8,1)});
SPR.well=paint(40,40,(P,O)=>{P(2,8,'#6e4630',3,22);P(35,8,'#6e4630',3,22);for(let i=0;i<9;i++)P(18-i*2.2,i,i%2?'#c79a4a':'#e6bd58',5+i*4.4|0,1);P(0,9,'#a87c38',40,2);P(19,11,'#e8d9a8',1,8);P(16,18,'#8a5a3c',8,6);P(16,18,'#b07a48',8,2);
   O(19.5,28,17,3,'#5f6480');O(19.5,28,14,2,INK);P(2,28,'#878ca8',36,12);for(let y=0;y<3;y++)for(let x=0;x<5;x++)P(2+x*8-(y%2)*4+1,29+y*4,'#a9aec6',6,3)});
SPR.fire=[0,1,2].map(f=>paint(16,17,(P,O)=>{O(7.5,9,5,5,'#ff5d2e');P(4+f,2,'#ff5d2e',3,6);P(9-f,[4,1,3][f],'#ff5d2e',3,5);O(7.5,10,3,4,'#ffb03a');O(7.5,12,2,2,'#fff0a0');P(1,14,'#6b4028',14,2);P(3,13,'#8a5a3c',4,1);P(9,13,'#8a5a3c',4,1)}));
SPR.coal=paint(16,5,(P)=>{P(1,2,'#4a3a44',14,2);P(3,1,'#6a5864',4,1);P(9,1,'#6a5864',4,1)});
SPR.ember=paint(8,8,(P,O)=>{O(3.5,3.5,3,3,'#ff5d2e');O(3.5,3.5,1,1,'#ffe27a')});
SPR.salt=paint(8,12,(P)=>{for(let y=0;y<12;y++)P(4-(12-y)*.3,y,y<3?'#fff':'#bcd2ff',Math.max(1,(12-y)*.62|0),1)});
SPR.puff=paint(12,10,(P,O)=>{O(5,5,5,4,'#c9b396');O(4,4,3,2,'#e8d8bc')});
SPR.bubble=paint(8,8,(P,O)=>{O(3.5,3.5,3,3,'#4fb8ff');P(2,2,'#e8fbff',2,2)},true);
SPR.raft=n=>SPR['raft'+n]||(SPR['raft'+n]=paint(n*16,12,(P,O)=>{for(let i=0;i<n*2;i++)O(4+i*8,6+(i%2),5,4,'#c3d3ee');for(let i=0;i<n*2;i++)O(4+i*8,4+(i%2),4,3,'#ffffff');P(1,1,'#fff',n*16-2,3)}));
SPR.leafp=paint(48,8,(P,O)=>{O(23.5,3,23,3,'#3b8f4e');O(23.5,2,21,2,'#74cf60');for(let i=0;i<7;i++)P(5+i*6,3,'#3b8f4e',1,2);P(8,1,'#b4f088',12,1)});
SPR.flower=['#ff8fb5','#ffd75e','#fff','#b79bff'].map(c=>paint(9,12,(P,O)=>{P(4,6,'#3b8f4e',1,6);P(2,9,'#6cc95c',2,1);P(5,8,'#6cc95c',2,1);O(4,3,3,3,c);O(4,3,1,1,'#ffb03a')}));
SPR.heart=[1,0].map(f=>paint(9,8,(P)=>{const a=f?'#ff5d7a':'#4a4666';P(0,1,a,9,3);P(1,0,a,3,1);P(5,0,a,3,1);P(1,4,a,7,1);P(2,5,a,5,1);P(3,6,a,3,1);P(4,7,a);if(f)P(1,1,'#ffc2cf',2,2)}));

/* ---------- 땅 ---------- */
const TER=[
 {d:{t:'#d9b36b',u:'#b98a4e',b:'#8d5f42',c:'#76493a',k:'#5e3632',p:'#a97650'},w:{t:'#86d963',u:'#4ea653',b:'#7a5340',c:'#644038',k:'#4a2d33',p:'#936650'}},
 {d:{t:'#c9a58c',u:'#96685a',b:'#7d433b',c:'#653138',k:'#4a2233',p:'#97584a'},w:{t:'#7fce72',u:'#478f5c',b:'#74434a',c:'#5a3040',k:'#40203a',p:'#8c5658'}},
 {d:{t:'#e9ecf7',u:'#aab2d6',b:'#565c8e',c:'#444876',k:'#2f315a',p:'#7078ae'},w:{t:'#8ff5e2',u:'#45b8c0',b:'#41589a',c:'#33437e',k:'#252c5c',p:'#5c7cc4'}},
 {d:{t:'#ffe3b0',u:'#f2b183',b:'#cd8580',c:'#b06c78',k:'#874d68',p:'#e09c8c'},w:{t:'#ffffff',u:'#cfe6ff',b:'#93b5ea',c:'#7a97d6',k:'#566db0',p:'#b0ccf6'}},
];
function drawTerrain(w,wet){const T=TER[w.world][wet?'w':'d'],c=cv(w.w*16,ROWS*16),g=c.getContext('2d'),r=rng(w.n*97+7);
  const S=(x,y)=>x<0||x>=w.w||y>=ROWS?1:y<0?(w.m[0][x]===1):w.m[y][x]===1;const P=(x,y,col,a=1,b=1)=>{g.fillStyle=col;g.fillRect(x|0,y|0,a,b)};
  for(let y=0;y<ROWS;y++)for(let x=0;x<w.w;x++){const v=w.m[y][x],X=x*16,Y=y*16;
    if(v===1){P(X,Y,T.b,16,16);
      if(w.world===0){P(X,Y+5,T.c,16,1);P(X,Y+13,T.c,16,1);if(r()<.5)P(X+r()*12,Y+7+r()*4,T.p,3,2);if(r()<.4)P(X+r()*12,Y+14,T.p,2,1)}
      else if(w.world===1){P(X,Y+7,T.c,16,1);P(X,Y+15,T.c,16,1);P(X+7,Y,T.c,1,7);P(X+15,Y+8,T.c,1,7);P(X,Y,T.p,6,1);P(X+8,Y+8,T.p,6,1);if(r()<.25)P(X+8,Y,T.c,7,7)}
      else if(w.world===2){const k=r()*8|0;for(let i=0;i<8;i++){P(X+k+i*.5,Y+2+i,T.p,Math.max(1,6-i),1)}P(X+r()*12,Y+11,T.c,4,3);if(r()<.3){P(X+4,Y+6,T.u,1,4);P(X+3,Y+7,T.u,3,2)}}
      else{for(const[a,b]of[[3,4],[11,10]]){P(X+a-2,Y+b,T.p,6,2);P(X+a-1,Y+b-1,T.p,4,1);P(X+a-2,Y+b+2,T.c,6,1)}}
      let dp=0;while(dp<4&&S(x,y-1-dp))dp++;if(dp>=3){g.fillStyle=T.k;g.globalAlpha=.35;g.fillRect(X,Y,16,16);g.globalAlpha=1}
      if(!S(x-1,y)){P(X,Y,T.k,1,16);P(X+1,Y,T.p,1,16)}if(!S(x+1,y)){P(X+15,Y,T.k,1,16);P(X+14,Y,T.c,1,16)}
      if(!S(x,y+1)){P(X,Y+14,T.c,16,1);P(X,Y+15,T.k,16,1);if(w.world===2&&r()<.7){const h=4+r()*9|0,q=r()*8|0;for(let i=0;i<h;i++)P(X+3+q*.6+i*.25,Y+16+i,i<2?T.u:T.t,Math.max(1,5-i*.55|0),1)}}
      if(!S(x,y-1)){P(X,Y,T.u,16,5);P(X,Y,T.t,16,3);for(let i=0;i<16;i+=2)P(X+i,Y+3,T.t,1,(r()*4)|0);for(let i=1;i<16;i+=3)P(X+i,Y+5,T.u,2,(r()*3)|0);P(X,Y-1,INK,16,1);
        if(!S(x-1,y))P(X,Y,INK,1,3);if(!S(x+1,y))P(X+15,Y,INK,1,3);
        if(y>0&&w.m[y-1][x]===0&&r()<.45){const q=X+2+r()*8|0;
          if(wet){if(w.world===2){P(q,Y-4,'#8ff5e2',3,3);P(q+1,Y-6,'#dffff8',1,3)}else{P(q,Y-4,'#4ea653',1,4);P(q+2,Y-6,'#86d963',1,6);P(q+4,Y-3,'#4ea653',1,3);if(r()<.6){P(q+1,Y-8,['#ff8fb5','#ffd75e','#fff','#b79bff'][r()*4|0],3,3);P(q+2,Y-7,'#ffb03a')}}}
          else if(w.world===2){P(q,Y-3,'#c9d0ea',2,3);P(q+2,Y-5,'#fff',1,5);P(q+3,Y-2,'#aab2d6',2,2)}
          else if(w.world===3){P(q,Y-2,T.t,5,2);P(q+1,Y-3,T.t,3,1)}
          else{P(q,Y-4,T.u,1,4);P(q+1,Y-6,T.t,1,3);P(q+3,Y-3,T.u,1,3);P(q+4,Y-5,T.t,1,2)}}}
    }else if(v===2){P(X,Y,INK,16,8);const a=wet?'#8cc46a':'#d8b566',b=wet?'#5b9a50':'#a87c3c';P(X,Y+1,a,16,3);P(X,Y+4,b,16,2);P(X,Y+1,'#fff3c4',16,1);P(X+5,Y+1,b,1,5);P(X+13,Y+1,b,1,5);if(w.m[y][x-1]!==2)P(X,Y,INK,1,8);if(w.m[y][x+1]!==2)P(X+15,Y,INK,1,8)}
    else if(v===3){for(let i=0;i<2;i++){for(let j=0;j<12;j++){const q=X+i*8+4-j*.33;P(q-1,Y+4+j,INK,j*.66+3|0,1)}for(let j=0;j<12;j++){const q=X+i*8+4-j*.33;P(q,Y+5+j,j<4?'#f4e3d0':'#a2506a',j*.6+1|0,1)}}}
  }return c}

/* ---------- 배경 ---------- */
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const SKY=[
 {d:['#e98f5a','#f3b06c','#fad08a','#ffe9b8'],w:['#3f86d8','#64aeea','#97d3f2','#d4f3ee']},
 {d:['#2b1f4a','#5a2f5e','#a5484f','#ec8a4e'],w:['#1c2a5e','#2f4f8c','#5b83b4','#a9cfc6']},
 {d:['#15152f','#1f2146','#2d3264','#434a86'],w:['#0d1c3e','#14365c','#1b5a7c','#2f8f9c']},
 {d:['#c8577a','#ea7f7c','#fbb088','#ffe0ac'],w:['#4a7fe0','#7fb2f2','#b4d8fb','#eef8ff']},
];
const BGH=310,BGW=480;
function makeBG(wd,wet){const sk=SKY[wd][wet?'w':'d'],s=cv(BGW,BGH),g=s.getContext('2d'),r=rng(wd*31+3);
  for(let y=0;y<BGH;y++){const v=Math.min(2.999,Math.max(0,(y-40)/200)*3),i=v|0,f=v-i;for(let x=0;x<4;x++){g.fillStyle=sk[f*16>BAY[(y&3)*4+x]?i+1:i];for(let X=x;X<BGW;X+=4)g.fillRect(X,y,1,1)}}
  const layer=(f,fn)=>{const c=cv(BGW,BGH),q=c.getContext('2d');const P=(x,y,col,a=1,b=1)=>{q.fillStyle=col;x=((Math.round(x)%BGW)+BGW)%BGW;q.fillRect(x,Math.round(y),a,b);if(x+a>BGW)q.fillRect(x-BGW,Math.round(y),a,b)};
    const O=(cx,cy,rx,ry,col)=>{for(let y=-ry;y<=ry;y++){const h=Math.round(rx*Math.sqrt(Math.max(0,1-y*y/(ry*ry+.1))));P(cx-h,cy+y,col,h*2+1,1)}};
    const ridge=(base,a,k,col,step,col2)=>{for(let x=0;x<BGW;x++){let h=base;k.forEach((n,i)=>h-=a/(i+1)*Math.sin(x/BGW*6.2832*n+i*1.7+wd));if(step)h=Math.round(h/step)*step;h|=0;P(x,h,col,1,BGH-h);if(col2)P(x,h,col2,1,2)}};
    fn(P,O,ridge);return{c,f}};
  const L=[];
  if(wd===0){g.globalAlpha=1;const O=(cx,cy,R,col)=>{g.fillStyle=col;for(let y=-R;y<=R;y++){const h=Math.sqrt(R*R-y*y)|0;g.fillRect(cx-h,cy+y,h*2,1)}};if(!wet){O(150,120,30,'#ffd98a');O(150,120,24,'#fff0b8')}
    L.push(layer(.12,(P,O,R)=>{R(205,24,[2,5,9],wet?'#6fa9c9':'#dd9a6e');}));
    L.push(layer(.25,(P,O,R)=>{const a=wet?'#4f9a78':'#c67c55',b=wet?'#79c78a':'#dc9762';for(let i=0;i<5;i++)R(215+i*14,20-i*3,[1,3],i%2?a:b,6,wet?'#b6ecd8':'#efb67c')}));
    L.push(layer(.45,(P,O,R)=>{const a=wet?'#2f7458':'#9c5744';R(262,9,[2,5],a,0,wet?'#58a86a':'#b96e50');for(const x of[60,300]){P(x,236,wet?'#6b4a3a':'#7a4238',34,18);for(let i=0;i<14;i++)P(x-8+i*.8,236-i,i%3?'#d9a85a':'#b98440',50-i*1.6|0,1);P(x+12,243,'#3a2230',9,11)}
      for(const x of[170,220,410]){P(x,218,wet?'#4a3a34':'#6e3c36',4,40);if(wet){O(x+1,214,15,11,'#2f7458');O(x-3,210,10,7,'#58a86a')}else{for(let i=0;i<14;i++){P(x-i,224-i,'#6e3c36',2,2);P(x+4+i*.8,218-i,'#6e3c36',2,2)}}}}));
  }else if(wd===1){g.fillStyle=wet?'#eef7ff':'#ffd9a0';for(let y=-20;y<=20;y++){const h=Math.sqrt(400-y*y)|0;g.fillRect(330-h,95+y,h*2,1)}for(let i=0;i<50;i++){g.fillStyle='#ffffffaa';g.fillRect(r()*BGW|0,r()*130|0,1,1)}
    L.push(layer(.12,(P,O,R)=>R(200,28,[3,4,7],wet?'#34557f':'#6e3557')));
    L.push(layer(.27,(P,O,R)=>{const a=wet?'#29486a':'#4c2748';R(238,9,[2,3],a);for(const x of[50,190,330]){O(x,232,34,24,a);O(x,232,28,19,wet?'#355c80':'#5f3050');P(x+18,186,a,9,30);P(x-6,236,wet?'#cfe8ff':'#ff9a4a',12,12);P(x-4,239,wet?'#fff':'#ffe08a',8,9);if(!wet)for(let i=0;i<7;i++)O(x+22+i*4,180-i*9,3+i,2+i*.6|0,'#8a506a')}}));
    L.push(layer(.47,(P,O,R)=>{const a=wet?'#1c3350':'#301a38';R(272,5,[3,7],a);for(const x of[20,130,260,390]){for(let i=0;i<3;i++){O(x+i*24,262,10,12,a);P(x+i*24-6,249,a,13,3);P(x+i*24-5,256,wet?'#3c648a':'#6a3550',2,8)}}}));
  }else if(wd===2){
    L.push(layer(.12,(P,O,R)=>{const a=wet?'#1f6a88':'#333a70';for(let i=0;i<16;i++){const x=i*30+r()*14,h=40+r()*70;for(let y=0;y<h;y++)P(x-(h-y)*.13,y,a,(h-y)*.26+1|0,1);const k=30+r()*70;for(let y=0;y<k;y++)P(x+14-y*.13,BGH-60-k+y,a,y*.26+1|0,1)}P(0,248,a,BGW,70);P(0,0,a,BGW,34)}));
    L.push(layer(.3,(P,O,R)=>{const a=wet?'#123f5e':'#24264e';P(0,0,a,BGW,50);R(258,8,[3,5],a);for(let i=0;i<9;i++){const x=i*54+r()*20,h=26+r()*44;for(let y=0;y<h;y++)P(x-(h-y)*.2,50+y,a,(h-y)*.4+1|0,1);const cx=x+26,H=20+r()*26,cc=wet?['#7ff5e0','#3fb8c4']:['#c5cdf5','#7a84c4'];for(const[o,m]of[[0,1],[-7,.6],[7,.7]])for(let y=0;y<H*m;y++){const v=Math.min(6,y);P(cx+o-v/2,262-H*m+y,cc[0],v/2+1|0,1);P(cx+o,262-H*m+y,cc[1],v/2+1|0,1)}}}));
  }else{const cl=(P,O,y0,n,col,hi,seed)=>{const q=rng(seed);for(let i=0;i<n;i++){const x=i/n*BGW+q()*20,y=y0+q()*18,R0=14+q()*16;O(x,y,R0*1.5,R0*.7|0,hi);O(x+2,y+4,R0*1.5,R0*.7|0,col)}P(0,y0+16,col,BGW,BGH)};
    L.push(layer(.1,(P,O)=>{for(const[x,h]of[[90,90],[230,60],[380,110]]){const a=wet?'#8db4ee':'#d97886';for(let y=0;y<h;y++){const v=8+y*.34+Math.sin(y*.5)*2;P(x-v,210-h+y,a,v*2|0,1)}for(let y=0;y<14;y++)P(x-10-y*.5,210-h+y,wet?'#7fc79a':'#eba08e',20+y|0,1)}cl(P,O,205,14,wet?'#c3dcfa':'#f3a08c',wet?'#e8f4ff':'#ffc6a0',4)}));
    L.push(layer(.25,(P,O)=>cl(P,O,236,12,wet?'#dcecff':'#fbbf9c',wet?'#fff':'#ffdfb8',9)));
    L.push(layer(.45,(P,O)=>{for(const x of[80,270,430]){P(x,196,wet?'#6b5a68':'#8a4a60',2,80);P(x-9,193,wet?'#6b5a68':'#8a4a60',16,3);P(x-13,190,wet?'#6b5a68':'#8a4a60',5,3);P(x+5,190,wet?'#6b5a68':'#8a4a60',5,2)}cl(P,O,266,13,wet?'#f2f8ff':'#ffd9b4',wet?'#fff':'#fff0d2',15)}));
  }
  return{s,L}}
