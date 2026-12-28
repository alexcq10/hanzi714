import {makeRenderer} from './render.js';import {makeGame} from './game.js';import {makeUI} from './ui.js';import * as A from './audio.js';import {clamp} from './vec.js';
const $=id=>document.getElementById(id),root=$('ui'),cv=$('c'),Qp=new URLSearchParams(location.search);
// ── what is remembered ──
const FRESH=()=>({best:0,far:0,ten:0,tenDay:0,made:0,thrown:0,streak:0,runs:0,seen:{},paper:'typed',vol:.8,gfx:'auto',help:1,trail:1,rung:0,calm:matchMedia('(prefers-reduced-motion:reduce)').matches?1:0,buzz:1,flick:1500});
const save={d:FRESH(),put(){try{localStorage.setItem('roughdraft',JSON.stringify(save.d))}catch(e){}},reset(){save.d=FRESH();save.put()}};try{const s=JSON.parse(localStorage.getItem('roughdraft')||'null');if(s&&typeof s==='object')Object.assign(save.d,s)}catch(e){}
A.volume(save.d.vol);const ui=makeUI(root,$('say'),save,A);
const stop=(t,p)=>{const l=$('load');l.classList.remove('off');l.querySelector('h1').textContent=t;$('lt').textContent=p;l.querySelector('.bar').style.display='none'};
// ── loading, counted in bytes that have really arrived ──
const BASE=new URL('../assets/',import.meta.url).href,LATER=['dusk','night'];
async function grab(n,on){for(let k=0;;k++)try{const r=await fetch(BASE+n);if(!r.ok)throw new Error(n+' '+r.status);if(!r.body||!r.body.getReader){const b=await r.arrayBuffer();on(b.byteLength);return b}const rd=r.body.getReader(),c=[];let t=0;for(;;){const{done,value}=await rd.read();if(done)break;c.push(value);t+=value.length;on(value.length)}const o=new Uint8Array(t);let q=0;for(const x of c){o.set(x,q);q+=x.length}return o.buffer}catch(e){if(k>1)throw e;await new Promise(r=>setTimeout(r,400*(k+1)))}}
// numbers travel as text, because plain binary files are not served to everyone
const unpack=b=>{const s=atob(JSON.parse(new TextDecoder().decode(b))),o=new Uint8Array(s.length);for(let i=0;i<s.length;i++)o[i]=s.charCodeAt(i);return o.buffer};
const pic=b=>createImageBitmap(new Blob([b]),{premultiplyAlpha:'none',colorSpaceConversion:'none'}).catch(()=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=URL.createObjectURL(new Blob([b]))}));
const IMG=['oak','oak_n','walnut','walnut_n','wall_n','cork','cork_n','atlas','crease','street','street2','sun','soft'];
async function boot(){
  const man=JSON.parse(new TextDecoder().decode(await grab('files.json',()=>{})));let got=0;const need=['models.b64.json','models.json','light.json','lut.png',...IMG.map(n=>n+'.jpg'),'lm_day.jpg','env_day.jpg','probe_day.b64.json'],all=need.reduce((a,n)=>a+(man[n]||0),0),on=b=>{got+=b;const p=Math.min(1,got/all);$('lb').style.width=p*100+'%';$('lt').textContent=p<1?`Finding a clean sheet, ${Math.round(p*100)}%`:'Plugging in the fan'};
  const fonts=document.fonts?Promise.all(['400 40px "Special Elite"','700 40px Caveat','400 16px "Courier Prime"','700 16px "Courier Prime"'].map(f=>document.fonts.load(f))).catch(()=>{}):0;
  const raw={};await Promise.all(need.map(async n=>{raw[n]=await grab(n,on)}));const J=n=>JSON.parse(new TextDecoder().decode(raw[n])),light=J('light.json'),img={};await Promise.all([...IMG.map(async n=>{img[n]=await pic(raw[n+'.jpg'])}),(async()=>{img.lut=await pic(raw['lut.png'])})()]);await fonts;
  const low=save.d.gfx==='low'||Qp.has('low');
  let R=await makeRenderer(cv,{models:J('models.json'),bin:unpack(raw['models.b64.json']),img},{low,occ:low?14:22});if(!R)return stop('Out of paper','This game needs WebGL 2, which this browser does not offer. A recent Chrome, Safari or Edge will do.');R.frames=J('models.json').paper.frames;
  const set=async(k,a,b,c)=>R.addSet(k,light[k],await pic(a),await pic(b),new Uint16Array(unpack(c)));await set('day',raw['lm_day.jpg'],raw['env_day.jpg'],raw['probe_day.b64.json']);
  const G=makeGame(R,save,ui);ui.attach(G);window.RD={R,G,ui,save,opt:()=>O};
  // ── how much to draw ──
  const TIER={high:{msaa:4,dof:1,beam:1,refl:1,px:2.0},mid:{msaa:4,dof:1,beam:0,refl:1,px:1.5},low:{msaa:2,dof:0,beam:0,refl:0,px:1.15}},ladder=[['high',1],['high',.85],['mid',1],['mid',.85],['low',1],['low',.8]];let rung=clamp((save.d.rung|0)-1,0,ladder.length-1),O;const from=rung;
  const pick=()=>{const g=save.d.gfx,[t,s]=g==='auto'?ladder[rung]:[g,1];O={...TIER[t],s,t}};ui.apply=()=>{pick();A.volume(save.d.vol)};if(Qp.get('q')&&TIER[Qp.get('q')])save.d.gfx=Qp.get('q');pick();
  const px=()=>{const r=root.getBoundingClientRect(),m=Math.min(window.devicePixelRatio||1,O.px)*O.s,k=Math.min(1,Math.sqrt(3.0e6/Math.max(1,r.width*r.height*m*m)));return[Math.max(16,Math.round(r.width*m*k)),Math.max(16,Math.round(r.height*m*k))]};
  let last=0,hid=false,avg=.016,held=-2,capped=0,raf=0,err=0;const note=()=>{save.d.rung=rung;save.put();pick()};const T=Qp.has('still');
  const frame=t=>{raf=requestAnimationFrame(frame);if(hid)return;const raw=(t-last)/1000||.016,dt=Math.min(.1,raw);last=t;try{G.step(Math.min(dt,.05));const s=G.scene(Math.min(dt,.05)),[w,h]=px();if(!T)R.frame(s,w,h,O)}catch(e){console.error(e);if(++err>3){cancelAnimationFrame(raf);stop('The fan has tripped the fuse','Something went wrong with the picture. Reloading usually fixes it.')}return}
    // ease off if the phone is working too hard. If easing off changes nothing at all, the screen itself is capped at thirty, so put it back
    if(raw<.5)avg+=(raw-avg)*(1-Math.exp(-raw/1.1));held+=raw;
    if(save.d.gfx==='auto'&&!G.g.paused&&!capped&&t>3500&&held>2.6&&avg>.0215){if(rung>=from+3&&Math.abs(avg-1/30)<.0018){capped=1;rung=from;note()}else if(rung<ladder.length-1){rung=Math.min(ladder.length-1,rung+(avg>.05?2:1));held=0;note()}}};
  G.menu();ui.home();const go=()=>{raf=requestAnimationFrame(t=>{last=t;frame(t);$('load').classList.add('off')})};go();
  // ── fingers, mice, keys ──
  const at=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top,e.pointerId,e.timeStamp>0?e.timeStamp:performance.now()]};
  cv.addEventListener('pointerdown',e=>{A.wake();if(e.button>0)return;try{cv.setPointerCapture(e.pointerId)}catch(x){}G.inp.down(...at(e));e.preventDefault()});cv.addEventListener('pointermove',e=>{const l=e.getCoalescedEvents?e.getCoalescedEvents():[];for(const q of l.length?l:[e])G.inp.move(...at(q).map((v,i)=>i===2?e.pointerId:v))});cv.addEventListener('pointerup',e=>G.inp.up(...at(e)));cv.addEventListener('pointercancel',e=>G.inp.cancel(e.pointerId));cv.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('gesturestart',e=>e.preventDefault());
  const K={ArrowLeft:'left',ArrowRight:'right',a:'left',d:'right',' ':'go',Enter:'go'};addEventListener('keydown',e=>{if(e.key==='Tab')ui.keys();if(e.key==='Escape'||e.key==='p'){ui.back();return}const k=K[e.key],f=document.activeElement;if(!k||f&&f!==cv&&f!==document.body&&(f.tagName==='BUTTON'||f.tagName==='INPUT'))return;ui.keys();A.wake();if(e.repeat&&k==='go'){e.preventDefault();return}if(G.inp.key(k,true)){ui.tip('');e.preventDefault()}});addEventListener('keyup',e=>{const k=K[e.key];if(k&&G.inp.key(k,false))e.preventDefault()});
  document.addEventListener('visibilitychange',()=>{hid=document.hidden;if(hid){ui.pause();A.pause(true)}else{last=performance.now();A.pause(false)}});
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);stop('Lost the light','The picture was dropped by the browser. Reload to carry on; your progress is saved.')});
  // the evening and the night arrive while you play the afternoon
  for(const k of LATER)try{const[a,b,c]=await Promise.all([grab(`lm_${k}.jpg`,()=>{}),grab(`env_${k}.jpg`,()=>{}),grab(`probe_${k}.b64.json`,()=>{})]);await set(k,a,b,c)}catch(e){console.warn('light',k,e)}
}
boot().catch(e=>{console.error(e);stop('Paper jam','The room did not finish loading. Check the connection and reload.')});
