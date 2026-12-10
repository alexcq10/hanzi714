'use strict';
/* Hanzi 714 — the phone-app layer. When the trainer runs as an installed app (outside Claude): the back gesture
   closes sheets and search, swipes grade flashcards, light haptics, the screen stays on for cards and sessions,
   an install button, persistent storage, update and offline status, a Chinese-voice check and backup reminders. */

const MOB={inClaude:!!window.claude,install:null,wake:null,off:null,touch:matchMedia('(pointer: coarse)').matches};
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const buzz=ms=>{try{if(S.set.haptic!==false&&navigator.vibrate)navigator.vibrate(ms||8)}catch(e){}};

/* ---------- back gesture: a sheet or search is a layer in the history ---------- */
if(!MOB.inClaude){
  const _openSheet=openSheet,_openPal=openPal;
  const layer=()=>{if(!(history.state&&history.state.layer))history.pushState({layer:1},'')};
  openSheet=function(h,k){_openSheet(h,k);layer()};
  openPal=function(){_openPal();layer()};
  window.addEventListener('popstate',()=>{if(!$('#sheet').hidden){closeSheet();return}if(!$('#pal').hidden)closePal()});
  /* closing by hand goes back through the history, so the next back gesture leaves the page as expected */
  document.addEventListener('click',e=>{const b=e.target.closest('[data-act=closesheet],[data-act=closepal]');if(b&&history.state&&history.state.layer){e.preventDefault();e.stopPropagation();history.back()}},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&history.state&&history.state.layer&&(!$('#sheet').hidden||!$('#pal').hidden)){e.preventDefault();e.stopPropagation();history.back()}},true);
}

/* ---------- haptics ---------- */
document.addEventListener('click',e=>{if(e.target.closest('.gb,.opt,.tjchk,[data-act=tj-grade],[data-act=tj-pick],.sw'))buzz(8)},true);

/* ---------- swipe to grade: right = Good, left = Again; a swipe on the question shows the answer ---------- */
let SW=null;
const swipeOn=()=>S.set.swipe!==false&&(ROUTE.v==='study'||(ROUTE.v==='trip'&&ROUTE.a==='play'));
document.addEventListener('touchstart',e=>{if(!swipeOn()||e.touches.length!==1||e.target.closest('input,textarea,canvas,.wpad,.hw,svg.pad'))return SW=null;const t=e.touches[0];SW={x:t.clientX,y:t.clientY,t:Date.now()}},{passive:true});
document.addEventListener('touchend',e=>{if(!SW||!swipeOn())return;const t=e.changedTouches[0],dx=t.clientX-SW.x,dy=t.clientY-SW.y,dt=Date.now()-SW.t;SW=null;
  if(Math.abs(dx)<70||Math.abs(dx)<2*Math.abs(dy)||dt>700)return;
  if(ROUTE.v==='study'){if(!SES)return;if(!SES.flip){flip();buzz(6);return}swFlash(dx>0?3:1);buzz(dx>0?10:[14,40,14]);answer(dx>0?3:1)}
  else{if(!TS)return;if(!TS.flip){tjFlip();buzz(6);return}swFlash(dx>0?3:1);buzz(dx>0?10:[14,40,14]);tjGrade(dx>0?3:1)}},{passive:true});
function swFlash(g){const f=document.createElement('div');f.className='swflash g'+g;f.textContent=g===3?'Good':'Again';document.body.appendChild(f);setTimeout(()=>f.remove(),650)}

/* ---------- keep the screen on for cards and study sessions ---------- */
async function wakeSync(){const want=S.set.wake!==false&&document.visibilityState==='visible'&&('wakeLock' in navigator)&&
  (['study','drill'].includes(ROUTE.v)||(ROUTE.v==='tones'&&ROUTE.a==='play')||(ROUTE.v==='trip'&&/^(play|quiz|card\/)/.test(ROUTE.a||'')));
  try{if(want&&!MOB.wake){MOB.wake=await navigator.wakeLock.request('screen');MOB.wake.addEventListener('release',()=>{MOB.wake=null})}
    else if(!want&&MOB.wake){const w=MOB.wake;MOB.wake=null;await w.release()}}catch(e){MOB.wake=null}}
window.addEventListener('hashchange',()=>setTimeout(wakeSync,60));document.addEventListener('visibilitychange',wakeSync);

/* ---------- install, storage, updates ---------- */
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();MOB.install=e;if(ROUTE.v==='settings'||ROUTE.v==='today')rerenderKeep()});
window.addEventListener('appinstalled',()=>{MOB.install=null;toast('Installed. Open Hanzi 714 from your home screen.');if(ROUTE.v==='settings')rerenderKeep()});
async function mobInstall(){const p=MOB.install;if(!p){toast('Use your browser menu: Install app, or Add to Home screen.');return}p.prompt();try{await p.userChoice}catch(e){}MOB.install=null;rerenderKeep()}
if(!MOB.inClaude&&navigator.storage&&navigator.storage.persist)navigator.storage.persisted().then(p=>p||navigator.storage.persist()).then(p=>{MOB.persist=p}).catch(()=>{});
if(!MOB.inClaude&&'serviceWorker' in navigator){let had=!!navigator.serviceWorker.controller,pending=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had){had=true;return}const busy=()=>['study','drill'].includes(ROUTE.v)||(ROUTE.v==='trip'&&/^(play|quiz)/.test(ROUTE.a||''));
    if(!busy())location.reload();else if(!pending){pending=true;toast('An update is ready. It installs when you finish this session.');window.addEventListener('hashchange',function h(){if(!busy()){window.removeEventListener('hashchange',h);location.reload()}})}})}
async function offlineStatus(){if(!('caches' in window)||MOB.inClaude)return null;try{const ks=(await caches.keys()).filter(k=>k.startsWith('hanzi714-'));if(!ks.length)return{n:0,of:0};
  const c=await caches.open(ks[ks.length-1]);const need=['index.html','data.json','trip.json','fonts/ukai-cn.woff2','js/trip.js','sandhi.json',...Array.from({length:24},(_,i)=>`strokes/b${i}.json`)];
  let n=0;for(const u of need)if(await c.match(u,{ignoreSearch:true}))n++;return{n,of:need.length}}catch(e){return null}}

/* ---------- backups: progress lives only on this phone ---------- */
document.addEventListener('click',e=>{if(e.target.closest('[data-act=backup],[data-act=copyb]')){S.set.bk=today();save()}},true);
const bkDays=()=>{const b=S.set.bk;if(!b)return 999;const[y,m,d]=b.split('-').map(Number);return Math.round((dayStart()-new Date(y,m-1,d).getTime())/DAY)};
const hasProgress=()=>Object.keys(S.p.m||{}).length+Object.keys(S.p.c||{}).length+Object.keys((S.trip||{}).p||{}).length>0;
function mobBanner(){if(MOB.inClaude)return '';
  if(MOB.install&&!isStandalone())return `<div class="mobban">${IC.install}<p><b>Install Hanzi 714</b><span>Its own icon, full screen, and it works offline in China.</span></p><button class="btn sm pri" data-act="mob-install">Install</button></div>`;
  if(isStandalone()&&hasProgress()&&bkDays()>=14)return `<div class="mobban">${IC.dl}<p><b>Back up your progress</b><span>It is saved only on this phone. ${S.set.bk?`Last backup ${plural(bkDays(),'day')} ago.`:'No backup yet.'}</span></p><button class="btn sm" data-act="backup">Back up</button></div>`;
  return ''}
{const _vt=viewToday;viewToday=function(){const h=_vt(),b=mobBanner();if(!b)return h;const i=h.indexOf('</header>');return i<0?b+h:h.slice(0,i+9)+b+h.slice(i+9)}}

/* ---------- settings: a Phone app section ---------- */
{const _vs=viewSettings;viewSettings=function(){const h=_vs();const s=S.set;
  const tg=(k,l,d)=>`<div class="srow"><div><b>${l}</b>${d?`<small>${d}</small>`:''}</div><button class="sw" role="switch" data-act="toggle" data-k="${k}" aria-checked="${s[k]!==false}" aria-label="${esc(l)}"><i></i></button></div>`;
  const row=(l,d,ctl)=>`<div class="srow"><div><b>${l}</b>${d?`<small>${d}</small>`:''}</div>${ctl}</div>`;
  const voice=canHear('m')?'A Mandarin voice is installed.':'No Mandarin voice found. In Android settings, search for “Text-to-speech”, open the speech engine’s settings and install the Chinese (Mandarin) voice data, then restart the app.';
  const sec=`<section class="sgrp"><h2>Phone app</h2>
   ${MOB.inClaude?'':isStandalone()?row('Installed','Running as an app from your home screen.',`<span class="mobok">${IC.check}</span>`):row('Install as an app','Its own icon, full screen and offline use.',`<button class="btn" data-act="mob-install">${IC.install} Install</button>`)}
   ${MOB.inClaude?'':row('Works offline','Every screen, character stroke and the trip phrasebook are saved on the phone, so it all works with no signal.',`<span class="mobst" id="mobst">Checking…</span>`)}
   ${MOB.touch?tg('swipe','Swipe to grade','In reviews, swipe right for Good and left for Again; a swipe on the question shows the answer.'):''}
   ${'vibrate' in navigator?tg('haptic','Vibration','A light tap when you grade or answer.'):''}
   ${'wakeLock' in navigator?tg('wake','Keep the screen on','During reviews, drills and full-screen cards.'):''}
   ${row('Mandarin voice',voice,`<button class="btn sm ghost" data-act="say" data-t="你好，欢迎来到中国。" data-tr="m">Test</button>`)}
   ${MOB.inClaude?'':row('Backups',S.set.bk?`Last backup ${bkDays()===0?'today':plural(bkDays(),'day')+' ago'}. Back up weekly: progress is saved only on this phone.`:'No backup yet. Progress is saved only on this phone, so back up weekly.',`<button class="btn sm" data-act="backup">${IC.dl} Back up</button>`)}</section>`;
  const i=h.indexOf('<section class="sgrp"><h2>Your data</h2>');return i<0?h:h.slice(0,i)+sec+h.slice(i)}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="mob-"]');if(!b)return;if(b.dataset.act==='mob-install')mobInstall()});
{const _after=after;after=function(){_after();wakeSync();if(ROUTE.v==='settings'){const el=$('#mobst');if(el)offlineStatus().then(r=>{if(!el.isConnected)return;el.textContent=!r?'Open the installed app to check.':r.n===r.of?'Ready':`Saving… ${r.n} of ${r.of}`;el.classList.toggle('ok',!!r&&r.n===r.of)})}}}
{const _st=startStudy;startStudy=function(...a){const r=_st.apply(this,a);if(MOB.touch&&!S.set.swHint&&S.set.swipe!==false){S.set.swHint=1;save();setTimeout(()=>toast('Tip: swipe right for Good, left for Again.'),900)}return r}}
