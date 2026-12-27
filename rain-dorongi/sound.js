// 비 배달부 도롱이 - 소리 (직접 만든 가락과 효과음)
let AC=null,master=null,musG=null,NB=null,sndOn=true,musOn=true;
function initAudio(){
  if(AC){if(AC.state!=='running')AC.resume();return}
  try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  master=AC.createGain();master.gain.value=.5;const cp=AC.createDynamicsCompressor();master.connect(cp);cp.connect(AC.destination);
  musG=AC.createGain();musG.gain.value=.5;musG.connect(master);
  NB=AC.createBuffer(1,AC.sampleRate*.5,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
}
function tone(f,dur,type='triangle',vol=.15,to=0,at=0,out){if(!AC)return;const t=(at||AC.currentTime),o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(out||master);o.start(t);o.stop(t+dur+.02)}
function hiss(dur,vol,freq,type='bandpass',at=0,out){if(!AC)return;const t=at||AC.currentTime,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=NB;s.loop=true;f.type=type;f.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f);f.connect(g);g.connect(out||master);s.start(t,Math.random()*.3);s.stop(t+dur+.02)}
const N=()=>AC.currentTime;let dropN=0,dropT=0;
const SFX={
  jump(){tone(260,.16,'triangle',.2,520);hiss(.08,.05,1800)},
  leaf(){hiss(.22,.1,2600)},
  land(){hiss(.05,.06,500)},
  shoot(){tone(780,.1,'sine',.18,300);hiss(.06,.06,3200)},
  splash(){hiss(.14,.1,1500);tone(420,.07,'sine',.08,220)},
  drop(){dropN=N()-dropT<.6?Math.min(dropN+1,9):0;dropT=N();const p=[0,2,4,7,9,12,14,16,19,21][dropN];tone(660*2**(p/12),.12,'sine',.16,700*2**(p/12))},
  seed(){[0,4,7,11,14].forEach((n,i)=>tone(440*2**(n/12),.3,'triangle',.16,0,N()+i*.07))},
  bloom(){tone(330,.2,'triangle',.17,660);tone(990,.25,'sine',.08,0,N()+.08);hiss(.12,.06,2400)},
  hit(){tone(210,.09,'square',.07,120);hiss(.06,.08,900)},
  hurt(){tone(300,.28,'sawtooth',.1,90);hiss(.12,.1,700)},
  fall(){tone(500,.5,'sine',.16,80)},
  stomp(){tone(180,.12,'triangle',.22,420)},
  drum(){tone(150,.35,'sine',.5,60);hiss(.05,.15,300,'lowpass');tone(320,.2,'triangle',.12,640)},
  jar(){hiss(.18,.14,2800);tone(520,.08,'square',.05,200);tone(740,.06,'square',.04,300,N()+.04)},
  grow(){for(let i=0;i<7;i++)tone(300*2**(i*2/12),.1,'triangle',.1,0,N()+i*.05)},
  save(){[0,7,12].forEach((n,i)=>tone(392*2**(n/12),.35,'sine',.16,0,N()+i*.1))},
  heal(){[0,3,7].forEach((n,i)=>tone(520*2**(n/12),.18,'triangle',.14,0,N()+i*.06))},
  fizz(){hiss(.35,.13,4200,'highpass')},
  quake(){tone(90,.35,'sine',.45,35);hiss(.25,.16,250,'lowpass')},
  warn(){tone(700,.09,'square',.05);tone(700,.09,'square',.05,0,N()+.14)},
  roar(){tone(120,.7,'sawtooth',.14,55);hiss(.6,.12,400)},
  click(){tone(600,.05,'triangle',.12)},
  buy(){[0,5,9].forEach((n,i)=>tone(500*2**(n/12),.14,'triangle',.14,0,N()+i*.06))},
  rain(){hiss(2.4,.12,3800,'highpass');[0,2,4,7,9,12,14].forEach((n,i)=>{tone(392*2**(n/12),.5,'triangle',.14,0,N()+i*.13);tone(196*2**(n/12),.5,'sine',.1,0,N()+i*.13)})},
};
let lastS={};
function sfx(n){if(!AC||!sndOn)return;const t=AC.currentTime;if(t-(lastS[n]??-9)<.04)return;lastS[n]=t;SFX[n]()}
// 가락: 5음계(0도~) 숫자, '-'는 쉼, '.'는 이어짐. 한 줄 = 16박
const SCALE=[0,2,4,7,9];
const TUNES=[
 {bpm:132,root:62,lead:'triangle',m:['4.35.4.3.2.0.1.2.','3.24.3.1.0.-.2.3.','4.35.6.5.4.3.4.5.','3.4.2.1.0...-.0.1'],b:['0.4.0.4.','3.6.3.6.','1.5.1.5.','0.4.2.0.'],p:'k.h.s.hhk.k.s.h.'},
 {bpm:112,root:57,lead:'square',m:['0.-.3.2.1.-.0.-.','2.3.5...4.3.2.-.','0.1.3.2.1.0.1.-.','4.3.2.1.0...-...'],b:['0...3.0.','1...4.1.','0...3.2.','1.3.0...'],p:'k..hs..hk.khs..h'},
 {bpm:100,root:64,lead:'sine',m:['5...7.6.4...3...','2.4.5...3.....-.','5...7.8.6...5...','4.2.3...0.....-.'],b:['0.2.4.2.','3.5.7.5.','1.3.5.3.','0.2.4.2.'],p:'k...h...k.h.h...'},
 {bpm:144,root:65,lead:'triangle',m:['2.4.5.7.6.5.4.5.','6.5.4.2.3...4.5.','2.4.5.7.9.8.7.5.','6.4.5.3.2...-.2.'],b:['0.2.4.2.','3.5.4.3.','0.2.4.5.','1.4.0.0.'],p:'k.hhs.h.k.hhs.hh'},
 {bpm:156,root:57,lead:'square',m:['0.0.3.0.4.0.3.2.','0.0.3.0.5.4.3.4.','5.5.7.5.8.7.5.4.','3.2.0.2.3.4.2.-.'],b:['00.000.0','00.003.4','11.110.1','33.32.1.'],p:'k.hks.hkk.hks.ss'},
];
const MU={i:-1,step:0,next:0};
const deg=(root,d)=>440*2**((root-69+SCALE[d%5]+12*(d/5|0))/12);
function playTune(i){if(MU.i===i)return;MU.i=i;MU.step=0;MU.next=0}
setInterval(()=>{if(!AC||!musOn||MU.i<0||AC.state!=='running')return;const T=TUNES[MU.i],sp=60/T.bpm/4*2/1.5;if(MU.next<AC.currentTime)MU.next=AC.currentTime+.05;
  while(MU.next<AC.currentTime+.2){const s=MU.step,bar=(s>>4)%4,k=s%16,at=MU.next,rep=(s>>6)%2;
    const c=T.m[bar][k];if(c>='0'&&c<='9'){let l=1;while(T.m[bar][k+l]==='.'&&l<6)l++;const f=deg(T.root,+c);tone(f,sp*l*1.1,T.lead,T.lead==='square'?.06:.16,0,at,musG);if(rep)tone(f*2,sp*l*.8,'sine',.05,0,at,musG)}
    if(k%2===0){const b=T.b[bar][k/2];if(b>='0'&&b<='9')tone(deg(T.root-24,+b),sp*2,'triangle',.24,0,at,musG)}
    const p=T.p[k];if(p==='k')tone(120,.12,'sine',.3,45,at,musG);if(p==='s')hiss(.09,.1,1700,'bandpass',at,musG);if(p==='h')hiss(.03,.05,7000,'highpass',at,musG);
    MU.step++;MU.next+=sp}},60);
