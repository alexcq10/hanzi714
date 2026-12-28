// Every sound is worked out on the spot: paper, plastic, wood, moving air.
let A=null,master,fanG,fanF,hum,humG,noise,room,vol=1;const now=()=>A.currentTime;
export function wake(){try{if(!A){A=new(window.AudioContext||window.webkitAudioContext)();master=A.createGain();master.gain.value=vol*.9;const c=A.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=3.5;master.connect(c).connect(A.destination);
    const n=A.sampleRate*2;noise=A.createBuffer(1,n,A.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
    // a small, book-lined room
    const L=A.sampleRate*.42|0,ir=A.createBuffer(2,L,A.sampleRate);for(let c=0;c<2;c++){const q=ir.getChannelData(c);for(let i=0;i<L;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/L,3.4)*(i<240?i/240:1)}room=A.createConvolver();room.buffer=ir;const rg=A.createGain();rg.gain.value=.22;room.connect(rg).connect(master);
    const s=A.createBufferSource();s.buffer=noise;s.loop=true;fanF=A.createBiquadFilter();fanF.type='lowpass';fanF.frequency.value=300;fanG=A.createGain();fanG.gain.value=0;s.connect(fanF).connect(fanG).connect(master);s.start();
    hum=A.createOscillator();hum.type='triangle';hum.frequency.value=96;humG=A.createGain();humG.gain.value=0;hum.connect(humG).connect(master);hum.start()}
  if(A.state!=='running')A.resume().catch(()=>{})}catch(e){A=null}}
export const volume=v=>{vol=v;if(A)master.gain.setTargetAtTime(v*.9,now(),.03)};
export const pause=p=>{if(!A)return;(p?A.suspend():A.resume()).catch(()=>{})};
function puff(t,f,q,g,d,type='bandpass',pan=0,wet=.5){const s=A.createBufferSource();s.buffer=noise;s.playbackRate.value=.7+Math.random()*.6;const b=A.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const e=A.createGain();e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+Math.min(.003,d*.2));e.gain.exponentialRampToValueAtTime(.0001,t+d);const p=A.createStereoPanner?A.createStereoPanner():A.createGain();if(p.pan)p.pan.value=pan;s.connect(b).connect(e).connect(p);p.connect(master);if(wet){const w=A.createGain();w.gain.value=wet;p.connect(w).connect(room)}s.start(t,Math.random()*1.5);s.stop(t+d+.05)}
function tone(t,f,g,d,type='sine',pan=0,to=0,wet=.4){const o=A.createOscillator(),e=A.createGain(),p=A.createStereoPanner?A.createStereoPanner():A.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+.002);e.gain.exponentialRampToValueAtTime(.0001,t+d);if(p.pan)p.pan.value=pan;o.connect(e).connect(p);p.connect(master);if(wet){const w=A.createGain();w.gain.value=wet;p.connect(w).connect(room)}o.start(t);o.stop(t+d+.05)}
const R=(a,b)=>a+Math.random()*(b-a);
export const S={
  crumple(){const t=now();for(let i=0;i<58;i++){const u=Math.pow(Math.random(),.8)*.42;puff(t+u,R(1800,7800),R(.8,5),R(.03,.16)*(1-u*1.2),R(.006,.035),'bandpass',R(-.2,.2),.2)}puff(t,900,.7,.10,.32,'bandpass',0,.2)},
  sheet(){const t=now();puff(t,3200,.6,.10,.16,'highpass',R(-.2,.2),.2);for(let i=0;i<7;i++)puff(t+R(0,.14),R(2500,6000),2,.05,.02)},
  toss(){const t=now(),s=A.createBufferSource(),b=A.createBiquadFilter(),e=A.createGain();s.buffer=noise;b.type='bandpass';b.Q.value=.9;b.frequency.setValueAtTime(500,t);b.frequency.exponentialRampToValueAtTime(1700,t+.10);b.frequency.exponentialRampToValueAtTime(380,t+.36);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(.16,t+.07);e.gain.exponentialRampToValueAtTime(.0001,t+.38);s.connect(b).connect(e).connect(master);s.start(t);s.stop(t+.42)},
  hit(k,v,pan=0){const t=now(),g=Math.min(1,v/5),c=()=>{for(let i=0;i<4;i++)puff(t+R(0,.03),R(2200,6200),2,.09*g,.022,'bandpass',pan)};c();
    if(k==='bin'){puff(t,240,1.6,.55*g,.09,'bandpass',pan);tone(t,R(168,182),.34*g,.20,'sine',pan,150);tone(t,R(405,430),.13*g,.11,'triangle',pan);tone(t,690,.05*g,.07,'sine',pan)}
    else if(k==='rim'){tone(t,R(520,560),.20*g,.10,'triangle',pan);tone(t,R(880,930),.09*g,.07,'sine',pan);puff(t,1500,2,.2*g,.04,'bandpass',pan)}
    else if(k==='floor'){puff(t,320,1.1,.30*g,.07,'lowpass',pan);tone(t,118,.10*g,.08,'sine',pan,80)}
    else if(k==='wood'){puff(t,620,2,.26*g,.05,'bandpass',pan);tone(t,R(230,260),.12*g,.09,'triangle',pan)}
    else if(k==='cage'){for(const f of[1240,1865,2710])tone(t,f*R(.98,1.02),.07*g,.28,'sine',pan);puff(t,2600,3,.2*g,.06,'bandpass',pan)}
    else if(k==='tin'){for(const f of[640,1130])tone(t,f*R(.98,1.02),.09*g,.16,'sine',pan);puff(t,1300,2,.15*g,.04,'bandpass',pan)}
    else if(k==='paper'){puff(t,1500,1,.22*g,.05,'bandpass',pan)}else if(k==='leaf'){for(let i=0;i<9;i++)puff(t+R(0,.16),R(1800,4200),1.5,.05,.05,'bandpass',pan)}else puff(t,420,1,.25*g,.06,'lowpass',pan)},
  // the carriage bell: one more line done
  bell(n=0){const t=now(),f=1568*Math.pow(2,[0,2,4,7,9,12,14,16][Math.min(n,7)]/12);for(const[m,g,d]of[[1,.20,1.1],[2.76,.07,.5],[5.4,.03,.25],[.5,.04,.6]])tone(t,f*m,g,d,'sine',0,0,.8);puff(t,5200,2,.06,.02)},
  key(){const t=now();puff(t,R(1900,2500),1.6,.22,.022);tone(t,R(300,340),.07,.03,'square');puff(t+.045,900,1.2,.07,.03)},
  carriage(){const t=now();for(let i=0;i<9;i++)puff(t+i*.022,2600-i*60,3,.09,.012);puff(t+.22,500,1,.3,.07);S.bell(0)},
  miss(){const t=now();puff(t,1100,1.4,.12,.16);tone(t,196,.09,.24,'triangle',0,147)},pencil(){const t=now();for(let i=0;i<3;i++)puff(t+i*.05,R(3000,4200),1.6,.07,.06)},
  click(n){const t=now();puff(t,2400,3,.24,.014);tone(t,n?820:560,.08,.03,'square')},
  best(){[0,4,7,12].forEach((s,i)=>setTimeout(()=>A&&S.bell([0,2,3,5][i]),i*130))}
};
export const play=(k,...a)=>{if(A&&A.state==='running'&&vol>0)try{S[k](...a)}catch(e){}};
export function fanSound(u,near=1){if(!A)return;const t=now(),k=Math.min(1,u/9);fanG.gain.setTargetAtTime((k*.13+.006)*near,t,.12);fanF.frequency.setTargetAtTime(240+k*1250,t,.12);humG.gain.setTargetAtTime(k*.028*near,t,.12);hum.frequency.setTargetAtTime(62+k*92,t,.2)}
