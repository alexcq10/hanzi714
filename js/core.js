'use strict';
/* Hanzi 714 — core: helpers, state, saving, dates, audio, readings, scheduler, data, brush */

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const shuffle=a=>{for(let k=a.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]]}return a};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const uniq=a=>[...new Set(a)];
const fmt=d=>d<1?Math.max(1,Math.round(d*1440))+'m':d<30?Math.round(d)+'d':d<365?Math.round(d/30)+'mo':(d/365).toFixed(1)+'y';
const plural=(n,w,p)=>n+' '+(n===1?w:(p||w+'s'));
const DAY=864e5,MIN=6e4,KEY='hanzi.v2',OLDKEY='hanzi500.v1';
const CJK=/[\u3400-\u9fff\uf900-\ufaff\u2e80-\u2fdf\u3000-\u303f\uff01-\uff5e]+/g;
const TR={m:{name:'Mandarin',zh:'普',lang:'zh-CN'},c:{name:'Cantonese',zh:'粵',lang:'zh-HK'}};
const POSN={N:'Nouns',V:'Verbs',A:'Adjectives',D:'Adverbs',P:'Pronouns',Num:'Numbers',M:'Measure words',R:'Prepositions',C:'Conjunctions',T:'Particles',X:'Names'};
const POSZH={N:'名词',V:'动词',A:'形容词',D:'副词',P:'代词',Num:'数词',M:'量词',R:'介词',C:'连词',T:'助词',X:'专名'};
const REGN={lit:'literary',fml:'formal',coll:'colloquial'};
const ETYN={pictographic:'Pictograph: a drawing of the thing',ideographic:'Meaning compound: the parts combine their meanings',pictophonetic:'Sound–meaning compound: one part gives the meaning, the other the sound'};

/* icons: 24-unit line icons */
const I=(d,extra='')=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${d}</svg>`;
const IC={
  today:I('<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/><path d="M12 3.5v17M3.5 12h17" stroke-dasharray="2 2.2"/>'),
  study:I('<path d="M4 5.5h7a2 2 0 0 1 2 2V20a2 2 0 0 0-2-2H4zM20 5.5h-5a2 2 0 0 0-2 2V20a2 2 0 0 1 2-2h5z"/>'),
  lib:I('<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/>'),
  read:I('<path d="M6 3.5h11a1.5 1.5 0 0 1 1.5 1.5v15.5H7.5A2 2 0 0 1 5.5 18.5V4a.5.5 0 0 1 .5-.5zM5.5 18.5A2 2 0 0 1 7.5 16.5h11M9 8h6M9 11h4"/>'),
  practice:I('<path d="M12 3l2.4 5.2 5.6.6-4.2 3.8 1.2 5.6L12 15.4 7 18.2l1.2-5.6L4 8.8l5.6-.6z"/>'),
  write:I('<path d="M15.5 4.5l4 4L9 19H5v-4z"/><path d="M13.5 6.5l4 4"/>'),
  stats:I('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  set:I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  search:I('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
  spk:I('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" stroke="none"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>'),
  mute:I('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" stroke="none"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
  play:I('<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>'),
  undo:I('<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
  star:I('<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z"/>'),
  starf:I('<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" fill="currentColor"/>'),
  x:I('<path d="M6 6l12 12M18 6L6 18"/>'),
  back:I('<path d="M15 5l-7 7 7 7"/>'),
  next:I('<path d="M9 5l7 7-7 7"/>'),
  menu:I('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  more:I('<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>'),
  pause:I('<path d="M9 5v14M15 5v14"/>'),
  eye:I('<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  key:I('<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>'),
  dl:I('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
  ul:I('<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>'),
  moon:I('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
  sun:I('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>'),
  spark:I('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>'),
  check:I('<path d="M4.5 12.5l5 5 10-11"/>'),
  flag:I('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'),
  ban:I('<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>'),
  print:I('<path d="M6 9V3.5h12V9M6 17H4a1.5 1.5 0 0 1-1.5-1.5V10.5A1.5 1.5 0 0 1 4 9h16a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 20 17h-2"/><rect x="6" y="14" width="12" height="6.5"/>'),
  install:I('<rect x="3" y="4" width="18" height="12.5" rx="1.5"/><path d="M8 20.5h8M12 16.5v4M12 7v6M9.5 10.5L12 13l2.5-2.5"/>'),
  link:I('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  bulb:I('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>'),
  clock:I('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  table:I('<rect x="6.5" y="3.5" width="11" height="15" rx="1.5" transform="rotate(12 12 11)"/><rect x="5.5" y="5.5" width="11" height="15" rx="1.5" transform="rotate(-8 11 13)"/><path d="M3 21.5h18"/>'),
  filter:I('<path d="M3.5 5h17l-6.5 8v6l-4 1.5V13z"/>'),
};

/* ---------- state ---------- */
const DEF_SET={tr:'m',np:10,maxrev:400,front:'mix',auto:true,sound:true,rate:.85,tone:true,pics:true,write:true,haptic:true,wake:true,swipe:true,dirs:{rec:true,prod:true,lis:true},
  ret:.9,pool:'started',order:'book',focus:'',typed:false,theme:'auto',grid:'tian',zsize:1,pinyin:true,showTrad:true,readSize:1,
  voice:'auto',tray:false,remind:false,spoken:'auto',sentence:true,speed:1};
const blank=()=>({v:3,u:0,set:JSON.parse(JSON.stringify(DEF_SET)),p:{m:{},c:{}},day:{d:'',m:0,c:0,mr:0,cr:0},streak:{last:'',n:0,best:0},log:{},notes:{},
  star:{},sus:{},bury:{},read:{},mark:'',ai:{},tbest:{}});
function fix(o){const b=blank();o=o&&typeof o==='object'?o:{};const set={...b.set,...(o.set||{})};set.dirs={...b.set.dirs,...((o.set||{}).dirs||{})};
  if(['learned','t100','t250','all'].includes(set.pool))set.pool=set.pool==='learned'?'started':'all';
  const obj=k=>({...(o[k]&&typeof o[k]==='object'?o[k]:{})});
  return{v:o.v||1,u:+o.u||0,set,p:{m:{...(o.p&&o.p.m||{})},c:{...(o.p&&o.p.c||{})}},day:{...b.day,...(o.day||{})},streak:{...b.streak,...(o.streak||{})},
    log:obj('log'),notes:obj('notes'),star:obj('star'),sus:obj('sus'),bury:obj('bury'),read:obj('read'),mark:typeof o.mark==='string'?o.mark:'',ai:obj('ai'),tbest:obj('tbest'),sd:obj('sd'),trip:obj('trip')}}
let S=blank();
/* progress saved by the 500-character version was keyed by frequency rank and scheduled with SM-2 */
function migrate(st){if(st.v<2){
    for(const tr of['m','c']){const old=st.p[tr],np={};
      for(const[k,x]of Object.entries(old)){const c=/^\d+$/.test(k)?BYOI[k]:BY[k];if(!c||!x)continue;
        if(x.st===1)np[c.s]={st:1,step:x.step||0,due:x.due||Date.now(),r:x.n||0,l:x.l||0};
        else{const iv=Math.max(.5,x.iv||1);np[c.s]={st:2,S:iv,D:clamp(5-((x.ef||2.5)-2.5)*4,1,10),due:x.due||Date.now(),last:(x.due||Date.now())-iv*DAY,r:x.n||0,l:x.l||0}}}
      st.p[tr]=np}}
  st.v=3;return st}
function loadLocal(){try{const a=localStorage.getItem(KEY);if(a)return fix(JSON.parse(a));const b=localStorage.getItem(OLDKEY);return fix(b?JSON.parse(b):null)}catch(e){return blank()}}

/* ---------- dates: a study day runs 4 am to 4 am ---------- */
const sd=(t=Date.now())=>new Date(t-4*36e5);
const ds=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
const today=()=>ds(sd());
const dayOff=n=>ds(new Date(sd().getTime()+n*DAY));
const dayStart=()=>{const d=sd();d.setHours(0,0,0,0);return d.getTime()+4*36e5};
function rollDay(){if(S.day.d!==today()){S.day={d:today(),m:0,c:0,mr:0,cr:0};S.bury={}}}
function bump(){const t=today();if(S.streak.last===t)return;const n=S.streak.last===dayOff(-1)?S.streak.n+1:1;S.streak={last:t,n,best:Math.max(S.streak.best||0,n)}}
const streak=()=>S.streak.last===today()||S.streak.last===dayOff(-1)?S.streak.n:0;
/* per day and track: [answers, correct, seconds, new cards, reviews, reviews correct, mature reviews, mature correct, drill answers, drill correct] */
function logAns(tr,ok,secs,kind,mature){const t=today(),L=S.log[t]||(S.log[t]={});const a=L[tr]||(L[tr]=[0,0,0,0,0,0,0,0,0,0]);while(a.length<10)a.push(0);
  a[0]++;if(ok)a[1]++;a[2]+=Math.min(120,Math.max(0,Math.round(secs||0)));
  if(kind==='new')a[3]++;else if(kind==='rev'){a[4]++;if(ok)a[5]++;if(mature){a[6]++;if(ok)a[7]++}}else if(kind==='drill'){a[8]++;if(ok)a[9]++}
  const keys=Object.keys(S.log);if(keys.length>400){keys.sort((x,y)=>new Date(x)-new Date(y));for(const k of keys.slice(0,keys.length-400))delete S.log[k]}}
function unlog(tr,ok,secs,kind,mature){const L=S.log[today()];const a=L&&L[tr];if(!a)return;a[0]--;if(ok)a[1]--;a[2]=Math.max(0,a[2]-Math.round(secs||0));
  if(kind==='new')a[3]--;else if(kind==='rev'){a[4]--;if(ok)a[5]--;if(mature){a[6]--;if(ok)a[7]--}}}

/* ---------- saving: this device at once, the Claude account shortly after ---------- */
let DBREF=null,writing=false,dirty=false,tmr=0,cloud=false;
function save(){S.u=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(DBREF){dirty=true;clearTimeout(tmr);tmr=setTimeout(flush,1200)}badge()}
async function flush(){if(!DBREF||writing||!dirty)return;writing=true;dirty=false;
  try{await DBREF.set(JSON.parse(JSON.stringify(S)));cloud=true}
  catch(e){const c=e&&e.code;if(c==='unavailable'||c==='resource_exhausted')dirty=true;else{DBREF=null;cloud=false}}
  writing=false;if(dirty&&DBREF){clearTimeout(tmr);tmr=setTimeout(flush,4000)}syncDot()}
const use=n=>{try{const c=window.claude;return c&&typeof c.use==='function'?c.use(n).catch(()=>null):Promise.resolve(null)}catch(e){return Promise.resolve(null)}};
async function initCloud(){
  try{const[db,user]=await Promise.all([use('db'),use('user')]);if(!db||!user)return;
    const id=await user.id();if(!id)return;
    const ref=db.collection('data/users/'+id).doc('progress');
    const snap=await Promise.race([ref.get(),new Promise((_,r)=>setTimeout(()=>r({code:'timeout'}),10000))]);
    DBREF=ref;cloud=true;
    if(snap.exists){const r=migrate(fix(JSON.parse(JSON.stringify(snap.data()||{}))));
      if(r.u>S.u){S=r;rollDay();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(!['study','drill'].includes(ROUTE.v))render()}
      else if(S.u>r.u){dirty=true;flush()}}
    else if(S.u){dirty=true;flush()}
    syncDot()}catch(e){DBREF=null;cloud=false;syncDot()}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&dirty){clearTimeout(tmr);flush()}});

/* ---------- audio: the device's Chinese voices, or Claude's voice where the device has none ---------- */
const VOX={m:null,c:null},HAS_TTS='speechSynthesis' in window;let CTTS=null;
function pickV(){if(!HAS_TTS)return;let vs=[];try{vs=speechSynthesis.getVoices()||[]}catch(e){}
  const best=(re)=>vs.filter(v=>re.test(v.lang)).sort((a,b)=>(/premium|enhanced|natural|neural/i.test(b.name)-/premium|enhanced|natural|neural/i.test(a.name)))[0]||null;
  VOX.m=best(/^zh[-_]CN/i)||best(/^(cmn|zh[-_](TW|SG|Hans|Hant))/i);VOX.c=best(/^(yue|zh[-_]HK)/i)}
if(HAS_TTS){pickV();try{speechSynthesis.addEventListener('voiceschanged',()=>{pickV();if(typeof syncDot==='function')syncDot()})}catch(e){}}
const hasVoice=tr=>(HAS_TTS&&!!VOX[tr])||!!CTTS;
const canHear=tr=>S.set.sound&&hasVoice(tr);
let lastSpoken=0;
function say(t,tr,quiet){if(!t)return;tr=tr||S.set.tr;
  if(!S.set.sound){if(!quiet)toast('Sound is off. Turn it on with the speaker button.');return}
  const v=VOX[tr];lastSpoken=Date.now();
  if(HAS_TTS&&v&&S.set.voice!=='claude'){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.voice=v;u.lang=v.lang;u.rate=S.set.rate||.85;speechSynthesis.speak(u);return}catch(e){}}
  if(CTTS){CTTS.speak(String(t).slice(0,1900),{language:TR[tr].lang,rate:clamp((S.set.rate||.85)+.1,.7,1.5)}).catch(e=>{if(!quiet&&e&&e.code!=='viewer_stopped')toast(e&&e.code==='not_granted'?'Claude’s voice is turned off for this page.':'Audio could not play just now.')});return}
  if(!quiet)toast(`No ${TR[tr].name} voice is installed on this device. Add one in your system’s text-to-speech settings.`)}
function hush(){try{speechSynthesis.cancel()}catch(e){}try{CTTS&&CTTS.stop()}catch(e){}}
const spText=(c,tr)=>tr==='m'?c.s:(c.t[0]||c.s);

/* ---------- tones and readings ---------- */
const TM={};'āēīōūǖ'.split('').forEach(c=>TM[c]=1);'áéíóúǘ'.split('').forEach(c=>TM[c]=2);'ǎěǐǒǔǚ'.split('').forEach(c=>TM[c]=3);'àèìòùǜ'.split('').forEach(c=>TM[c]=4);
const mTone=s=>{for(const ch of s)if(TM[ch])return TM[ch];return 5};
const cTone=s=>{const m=String(s).match(/[1-6]/);return m?+m[0]:0};
const MK={a:'āáǎà',e:'ēéěè',i:'īíǐì',o:'ōóǒò',u:'ūúǔù','ü':'ǖǘǚǜ'};
const PLAIN={};for(const[k,v]of Object.entries(MK))for(const ch of v)PLAIN[ch]=k;
const bare=p=>[...String(p)].map(ch=>PLAIN[ch]||ch).join('');
function pyVars(p){const base=bare(p),own=mTone(p);let ix=base.search(/[ae]/);if(ix<0)ix=base.indexOf('ou');
  if(ix<0)for(let k=base.length-1;k>=0;k--)if('iouü'.includes(base[k])){ix=k;break}
  if(ix<0)return[];const out=[];for(let t=1;t<=4;t++)if(t!==own)out.push(base.slice(0,ix)+MK[base[ix]][t-1]+base.slice(ix+1));return out}
function jpVars(p){const m=p.match(/^([a-z]+)([1-6])$/);return m?[1,2,3,4,5,6].filter(t=>t!=+m[2]).map(t=>m[1]+t):[]}
/* tone-mark a numbered syllable: hao3 -> hǎo */
function markSyl(s){const m=String(s).toLowerCase().replace(/v|u:/g,'ü').match(/^([a-zü]+)([0-5])?$/);if(!m)return s;const b=m[1],t=+(m[2]||5);if(t<1||t>4)return b;
  let ix=b.search(/[ae]/);if(ix<0)ix=b.indexOf('ou');if(ix<0)for(let k=b.length-1;k>=0;k--)if('iouü'.includes(b[k])){ix=k;break}if(ix<0)return b;
  return b.slice(0,ix)+MK[b[ix]][t-1]+b.slice(ix+1)}
/* normalise typed or stored pinyin to numbered form: jiāo / jiao1 -> jiao1 ; ma / ma5 / ma0 -> ma5 */
function pyNum(p){const s=String(p).toLowerCase().trim().replace(/u:|v/g,'ü').replace(/[^a-zü0-9āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g,'');
  let t=0;const b=[...s].map(ch=>{if(TM[ch]){t=TM[ch];return PLAIN[ch]}return ch}).join('');const m=b.match(/^([a-zü]+)([0-5])?$/);if(!m)return b;
  const tn=m[2]!=null?(+m[2]===0?5:+m[2]):(t||0);return m[1]+(tn||'')}
const mainR=(c,tr)=>tr==='m'?c.py.split(' / ')[0]:((c.jp.split(' / ')[0].match(/^[a-z]+[1-6]/)||[c.jp])[0]);
const allR=(c,tr)=>tr==='m'?c.py.split(' / ').map(s=>s.trim()):c.jp.split(' / ').map(p=>(p.match(/^[a-z]+[1-6]/)||[p])[0]);
function rd(c,tr,big){const on=S.set.tone;
  if(tr==='m')return c.py.split(' / ').map(p=>`<span class="m${on?mTone(p):0}">${esc(p)}</span>`).join('<i class="sl">/</i>');
  return c.jp.split(' / ').map(p=>{const m=p.match(/^([a-z]+[1-6])(.*)$/);return m?`<span class="c${on?cTone(m[1]):0}">${esc(m[1])}</span>${m[2]?`<small>${esc(m[2].trim())}</small>`:''}`:esc(p)}).join('<i class="sl">/</i>')}
const toneCls=(c,tr)=>S.set.tone?(tr==='m'?'km'+mTone(mainR(c,'m')):'kc'+cTone(c.jp)):'';
const gloss1=c=>c.g.split(/[;,(]/)[0].trim();

/* ---------- FSRS-4.5 with default weights ---------- */
const W=[0.4872,1.4003,3.7145,13.8206,5.1618,1.2298,0.8975,0.031,1.6474,0.1367,1.0461,2.1072,0.0793,0.3246,1.587,0.2272,2.8755];
const FAC=19/81,DEC=-0.5;
const retr=(t,s)=>Math.pow(1+FAC*t/s,DEC);
const ivl=s=>clamp(Math.round(s/FAC*(Math.pow(S.set.ret||.9,1/DEC)-1)),1,36500);
const D0=g=>clamp(W[4]-(g-3)*W[5],1,10);
const S0=g=>W[g-1];
const nD=(d,g)=>clamp(W[7]*D0(4)+(1-W[7])*(d-W[6]*(g-3)),1,10);
const sRec=(d,s,r,g)=>s*(1+Math.exp(W[8])*(11-d)*Math.pow(s,-W[9])*(Math.exp((1-r)*W[10])-1)*(g===2?W[15]:1)*(g===4?W[16]:1));
const sFor=(d,s,r)=>Math.min(s,W[11]*Math.pow(d,-W[12])*(Math.pow(s+1,W[13])-1)*Math.exp((1-r)*W[14]));
const isLearn=x=>x&&(x.st===1||x.st===3);
function R(x,now){if(!x||x.st!==2||!x.S)return null;return retr(Math.max(0,((now||Date.now())-(x.last||now))/DAY),x.S)}
/* grade g (1 Again, 2 Hard, 3 Good, 4 Easy) -> {x, back}; back = cards until it returns in this session */
function sched(x0,g,now,fuzz=true){const x={...x0};x.r=(x.r||0)+1;const d0=dayStart();
  if(x.S==null){x.D=D0(g);x.S=S0(g)}
  if(isLearn(x)){
    if(g===1){x.step=0;return{x,back:3}}
    if(g===2){return{x,back:5}}
    if(g===3){x.step=(x.step||0)+1;if(x.step<(x.st===3?1:2))return{x,back:7}}
    if(g===4&&x.st===1)x.S=Math.max(x.S,S0(4));
    if(x.st===1)x.S=Math.min(x.S,g===4?7:g===3?3:1.5);
    x.st=2;x.step=0;x.last=now;const iv=ivl(x.S);x.due=d0+iv*DAY;return{x,back:null}}
  const r=retr(Math.max(0,(now-(x.last||now))/DAY),x.S);
  if(g===1){x.l=(x.l||0)+1;x.S=Math.max(.2,sFor(x.D,x.S,r));x.D=nD(x.D,1);x.st=3;x.step=0;x.last=now;if(x.l>=5)x.leech=true;return{x,back:3}}
  x.S=sRec(x.D,x.S,r,g);x.D=nD(x.D,g);x.last=now;let iv=ivl(x.S);if(fuzz&&iv>4)iv=Math.round(iv*(0.95+Math.random()*.1));x.due=d0+iv*DAY;return{x,back:null}}
function preview(x,g){const y=sched(x||{st:1,step:0},g,Date.now(),false);if(y.back!=null)return y.back<=3?'<1m':y.back<=5?'5m':'10m';return fmt(Math.max(1,(y.x.due-dayStart())/DAY))}
const stOf=x=>!x?'n':isLearn(x)?'l':(x.S||0)>=21?'s':'k';
const ST_NAME={n:'not started',l:'learning',k:'young',s:'mature'};
const isDue=(x,now)=>x&&((x.st===2&&x.due<=now)||(isLearn(x)&&x.due<=now+12*36e5));

/* ---------- data ---------- */
let CARDS=[],BY={},BYOI={},CHB={},REF=null,PHON={},RADX={},APPEAR={},GROUPS={},ORDER={};
function index(){for(const c of CARDS){BY[c.s]=c;if(c.oi)BYOI[c.oi]=c;CHB[c.s]=c.b;for(const t of c.t)CHB[t]=c.b;ORDER[c.s]=c.n}
  for(const c of CARDS){const et=c.et||{};if(et.ty==='pictophonetic'&&et.ph)(PHON[et.ph]=PHON[et.ph]||[]).push(c.s);
    (RADX[c.rad]=RADX[c.rad]||[]).push(c.s);if(c.rt&&c.rt!==c.rad)(RADX[c.rt]=RADX[c.rt]||[]).push(c.s);
    const g=c.p+'|'+(c.sc||c.gr);(GROUPS[g]=GROUPS[g]||{p:c.p,code:c.sc,name:c.gr,ids:[]}).ids.push(c.s);
    const seen=new Set();for(const k of c.k)for(const ch of k.s)if(ch!==c.s&&BY[ch]&&!seen.has(ch)){seen.add(ch);(APPEAR[ch]=APPEAR[ch]||[]).push([c.s,k])}}}
const phonSeries=c=>{const et=c.et||{};const out=new Set();if(et.ph&&PHON[et.ph])PHON[et.ph].forEach(s=>out.add(s));if(PHON[c.s])PHON[c.s].forEach(s=>out.add(s));out.delete(c.s);return[...out].map(s=>BY[s])};

/* ---------- stroke data and the brush ---------- */
const BUN={},PEND={};
function bundle(b){if(BUN[b])return Promise.resolve(BUN[b]);if(PEND[b])return PEND[b];
  return PEND[b]=fetch('strokes/b'+b+'.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(j=>(BUN[b]=j)).catch(e=>{delete PEND[b];throw e})}
function strokeData(ch){const b=CHB[ch];if(b==null)return Promise.reject(new Error('no data'));return bundle(b).then(j=>{const d=j[ch];if(!d)throw new Error('no data');return d})}
const HW=()=>window.HanziWriter;
function colors(){const p=document.createElement('span');document.body.appendChild(p);const g=v=>{p.style.color=`var(${v})`;return getComputedStyle(p).color};
  const o={ink:g('--ink'),zhu:g('--zhu'),faint:g('--faint'),mute:g('--mute'),guide:g('--guide'),lu:g('--lu'),zhe:g('--zhe'),bg:g('--bg'),trace:g('--trace')};p.remove();return o}
function mountWriters(root){const H=HW();root=root||document;if(!H)return;const C=colors();
  root.querySelectorAll('[data-hw]').forEach(el=>{if(el._w)return;const ch=el.dataset.hw,mode=el.dataset.mode,w=Math.round(el.clientWidth||200);
    try{const wr=H.create(el,ch,{width:w,height:w,padding:Math.round(w*.07),showCharacter:mode==='anim'||mode==='show',showOutline:mode!=='quiz',
        strokeColor:C.ink,radicalColor:mode==='anim'&&S.set.radcol!==false?C.zhu:null,outlineColor:mode==='trace'?C.trace:C.faint,drawingColor:C.ink,highlightColor:C.zhu,drawingWidth:Math.max(16,Math.round(w/13)),
        strokeAnimationSpeed:(S.set.speed||1)*1.05,delayBetweenStrokes:Math.round(240/(S.set.speed||1)),strokeHighlightSpeed:2,
        charDataLoader:(c,ok,bad)=>{strokeData(c).then(d=>ok({strokes:d.s,medians:d.m,radStrokes:d.r})).catch(bad)},
        onLoadCharDataError:()=>{el.innerHTML=`<b class="zh hwfb" style="font-size:${Math.round(w*.72)}px">${esc(ch)}</b>`}});
      el._w=wr;
      if(mode==='anim'&&el.dataset.auto!=='0')setTimeout(()=>{try{wr.animateCharacter()}catch(e){}},380);
      if(mode==='quiz'||mode==='trace')startQuiz(el,wr,mode)}catch(e){}});
  root.querySelectorAll('[data-frames]:empty').forEach(el=>{strokeData(el.dataset.frames).then(d=>{el.innerHTML=framesSVG(d)}).catch(()=>{el.textContent=''})});
  root.querySelectorAll('[data-build]:empty').forEach(el=>{const c=BY[el.dataset.build];if(!c)return;strokeData(c.s).then(d=>{el.innerHTML=buildSVG(c,d)}).catch(()=>{el.innerHTML=''})})}
function startQuiz(el,wr,mode){let miss=0;
  wr.quiz({leniency:1.2,showHintAfterMisses:mode==='trace'?2:3,highlightOnComplete:true,
    onMistake:()=>{miss++},onCorrectStroke:()=>{},
    onComplete:r=>{const m=r&&typeof r.totalMistakes==='number'?r.totalMistakes:miss;el.dispatchEvent(new CustomEvent('quizdone',{bubbles:true,detail:{m,mode,ch:el.dataset.hw}}))}})}
function gridSVG(kind){kind=kind||S.set.grid;const d='stroke-dasharray="26 20"';
  if(kind==='none')return '';
  const cross=`<path d="M0 512H1024M512 0V1024" style="stroke:var(--guide)" stroke-width="7" ${d}/>`;
  const diag=`<path d="M0 0L1024 1024M1024 0L0 1024" style="stroke:var(--guide2)" stroke-width="5" ${d}/>`;
  const nine=`<path d="M341 0V1024M683 0V1024M0 341H1024M0 683H1024" style="stroke:var(--guide)" stroke-width="6" ${d}/>`;
  return kind==='mi'?cross+diag:kind==='jiu'?nine:cross}
function framesSVG(d){const n=d.s.length,cap=Math.min(n,32);let h='';
  for(let k=0;k<cap;k++){let p='';for(let j=0;j<n;j++){const col=j<k?'var(--ink)':j===k?'var(--zhu)':'var(--faint2)';p+=`<path d="${d.s[j]}" style="fill:${col}"/>`}
    h+=`<svg viewBox="0 0 1024 1024" aria-hidden="true"><rect width="1024" height="1024" style="fill:none;stroke:var(--line)" stroke-width="16"/>${gridSVG('tian')}<g transform="translate(0,900) scale(1,-1)">${p}</g><text x="34" y="120" class="fnum">${k+1}</text></svg>`}
  return h}
function buildSVG(c,d){const et=c.et||{},comp=et.ty==='pictographic'?[]:(c.cp||[]).map(x=>x.c);let p='';
  d.s.forEach((path,k)=>{const ix=(c.mt||[])[k];let col='var(--ink)';
    if(ix!=null&&ix>=0&&comp[ix]){const ch=comp[ix];col=ch===et.sm?'var(--lu)':ch===et.ph?'var(--zhe)':ix===0?'var(--lu)':'var(--zhe)';if(!et.sm&&!et.ph)col=ix===0?'var(--lu)':'var(--zhe)'}
    p+=`<path d="${path}" style="fill:${col}"/>`});
  return `<svg viewBox="0 0 1024 1024" role="img" aria-label="${esc(c.s)}, coloured by component">${gridSVG('tian')}<g transform="translate(0,900) scale(1,-1)">${p}</g></svg>`}

/* wrap runs of Chinese in a text so each can be tapped to hear it */
function zhRich(t,cls){return esc(t).replace(CJK,m=>/[\u3400-\u9fff]/.test(m)?`<span class="zr${cls?' '+cls:''}" data-act="sayzh" lang="zh-Hans">${m}</span>`:m)}
/* the book's footnote markers [1] and italics */
function zhNote(t){return zhRich(t).replace(/\[(\d+)\]/g,'<sup class="fn" data-act="fn" data-n="$1">$1</sup>').replace(/&lt;i&gt;/g,'<i>').replace(/&lt;\/i&gt;/g,'</i>')}
