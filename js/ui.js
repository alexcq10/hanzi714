'use strict';
/* Hanzi 714 — shell, routing and shared character components */

let ROUTE={v:'loading',a:''};
const app=()=>$('#app');
let toastT=0;
function toast(m,act){const t=$('#toast');t.innerHTML=`<span>${esc(m)}</span>${act?`<button class="tbtn" data-act="${esc(act[1])}"${act[2]?` data-v="${esc(act[2])}"`:''}>${esc(act[0])}</button>`:''}`;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),act?5200:3000)}
const SEAL=(s=40)=>`<svg class="seal" width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><defs><filter id="rough${s}"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="3.2"/></filter></defs><g filter="url(#rough${s})"><rect x="6" y="6" width="88" height="88" rx="9" style="fill:var(--zhu)"/><rect x="13" y="13" width="74" height="74" rx="5" fill="none" style="stroke:var(--onzhu)" stroke-width="2.4"/></g><text x="50" y="72" text-anchor="middle" class="sealc">字</text></svg>`;

/* ---------- navigation ---------- */
const NAV=[['today','Today','today'],['trip','Trip to China','trip'],['lib','Characters','lib'],['read','Grammar','read'],['practice','Practice','practice'],['tones','Tone sandhi','tones'],['table','Card table','table'],['write','Writing','write'],['stats','Progress','stats']];
const TABS=[['today','Today','today'],['trip','Trip','trip'],['lib','Characters','lib'],['practice','Practice','practice'],['more','More','more']];
const VTITLE={today:'Today',lib:'Characters',read:'Grammar',practice:'Practice',write:'Writing',stats:'Progress',settings:'Settings',tones:'Tone sandhi',table:'Card table',trip:'Trip to China',study:'Study',drill:'Practice',done:'Session complete',drilldone:'Practice complete'};
function hashFor(v,a){return '#/'+v+(a?'/'+encodeURIComponent(a):'')}
function go(v,a,replace){const h=hashFor(v,a||'');if(location.hash===h){route();return}
  if(replace)history.replaceState(null,'',h);else location.hash=h;if(replace)route()}
function parseHash(){const m=location.hash.match(/^#\/([a-z]+)(?:\/(.*))?$/);return m?{v:m[1],a:m[2]?decodeURIComponent(m[2]):''}:{v:'today',a:''}}
function route(){const r=parseHash();
  if(r.v==='study'&&!SES){go('today','',true);return}
  if((r.v==='drill'&&!DR)||(r.v==='done'&&!SES)||(r.v==='drilldone'&&!DR)){go(r.v==='drill'||r.v==='drilldone'?'practice':'today','',true);return}
  if(ROUTE.v==='study'&&r.v!=='study'&&r.v!=='done'&&SES)endStudy(true);
  if(ROUTE.v==='drill'&&r.v!=='drill'&&r.v!=='drilldone'&&DR)endDrill(true);
  if(ROUTE.v==='table'&&r.v!=='table'&&window.Table3D){window.Table3D.pause();if(TB.full)tableFull(false)}
  const changed=r.v!==ROUTE.v;ROUTE=r;closeSheet(true);closePal();render();if(changed)window.scrollTo(0,0);
  if(changed){const h=$('#app h1');if(h&&!['study','drill'].includes(r.v)){h.setAttribute('tabindex','-1');try{h.focus({preventScroll:true})}catch(e){}}}}
window.addEventListener('hashchange',route);

function chrome(){const v=ROUTE.v,imm=['study','drill'].includes(v)||(v==='tones'&&ROUTE.a==='play')||(v==='trip'&&/^(play|quiz|card\/)/.test(ROUTE.a||''));document.body.classList.toggle('imm',imm);
  const due=dueCount(S.set.tr);
  $('#rail').innerHTML=`<a class="brand" href="#/today" aria-label="Hanzi 714, today">${SEAL(38)}<span><b>Hanzi 714</b><small>Kai brush trainer</small></span></a>
    <nav class="rnav" aria-label="Sections">${NAV.map(([k,l,i])=>`<a href="#/${k}" class="${v===k||(k==='practice'&&v==='drilldone')||(k==='today'&&v==='done')?'on':''}" ${v===k?'aria-current="page"':''}>${IC[i]}<span>${l}</span>${k==='today'&&due?`<em class="bdg">${due}</em>`:''}</a>`).join('')}</nav>
    <button class="pal-open" data-act="pal">${IC.search}<span>Search or jump to…</span><kbd>${isMac?'⌘':'Ctrl'} K</kbd></button>
    <div class="rfoot">
      <div class="seg" role="group" aria-label="Spoken language">${['m','c'].map(k=>`<button data-act="track" data-v="${k}" aria-pressed="${S.set.tr===k}" title="${TR[k].name}"><span class="zh">${TR[k].zh}</span> ${TR[k].name}</button>`).join('')}</div>
      <div class="rrow"><button class="ib" data-act="sound" aria-pressed="${S.set.sound}" aria-label="${S.set.sound?'Sound on: turn off':'Sound off: turn on'}" title="Sound (M)">${S.set.sound?IC.spk:IC.mute}</button>
      <button class="ib" data-act="theme" aria-label="Switch light or dark" title="Light or dark">${isDark()?IC.sun:IC.moon}</button>
      <a class="ib ${v==='settings'?'on':''}" href="#/settings" aria-label="Settings" title="Settings">${IC.set}</a>
      <button class="ib" data-act="keys" aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)">${IC.key}</button>
      ${INSTALL?`<button class="ib" data-act="install" aria-label="Install as a desktop app" title="Install as a desktop app">${IC.install}</button>`:''}</div>
      <p class="sync" id="sync"></p></div>`;
  $('#top').innerHTML=`<a class="tbrand" href="#/today" aria-label="Hanzi 714">${SEAL(30)}</a><h2 class="ttl">${esc(VTITLE[v]||'')}</h2>
    <button class="ib" data-act="pal" aria-label="Search">${IC.search}</button>
    <button class="ib trk" data-act="track" data-v="${S.set.tr==='m'?'c':'m'}" aria-label="Spoken language: ${TR[S.set.tr].name}. Switch to ${TR[S.set.tr==='m'?'c':'m'].name}"><span class="zh">${TR[S.set.tr].zh}</span></button>
    <button class="ib" data-act="sound" aria-pressed="${S.set.sound}" aria-label="${S.set.sound?'Sound on: turn off':'Sound off: turn on'}">${S.set.sound?IC.spk:IC.mute}</button>`;
  $('#tabs').innerHTML=TABS.map(([k,l,i])=>{const on=k===v||(k==='more'&&['read','write','stats','settings','table','tones'].includes(v))||(k==='practice'&&v==='drilldone')||(k==='today'&&v==='done');
    return k==='more'?`<button data-act="more" class="${on?'on':''}">${IC.more}<span>${l}</span></button>`:`<a href="#/${k}" class="${on?'on':''}" ${k===v?'aria-current="page"':''}>${IC[i]}<span>${l}</span>${k==='today'&&due?`<em class="bdg">${due}</em>`:''}</a>`}).join('');
  syncDot()}
const isMac=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent);
function isDark(){const t=S.set.theme;return t==='dark'||(t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches)}
function applyTheme(){document.documentElement.dataset.theme=S.set.theme==='auto'?'':S.set.theme;document.documentElement.style.setProperty('--zs',S.set.zsize||1);document.documentElement.style.setProperty('--rs',S.set.readSize||1)}
function syncDot(){const e=$('#sync');if(!e)return;e.textContent=cloud?'Saved to your Claude account':(window.claude?'Saved on this device':'Saved on this device (offline app)')}

function render(){rollDay();applyTheme();chrome();const v=ROUTE.v;let h='';
  try{h=v==='today'?viewToday():v==='study'?viewStudy():v==='done'?viewDone():v==='lib'?viewLib():v==='read'?viewRead():v==='practice'?viewPractice():
    v==='drill'?viewDrill():v==='drilldone'?viewDrillDone():v==='write'?viewWrite():v==='table'?viewTable():v==='tones'?viewTones():v==='trip'?viewTrip():v==='stats'?viewStats():v==='settings'?viewSettings():viewToday()}
  catch(e){console.error(e);h=`<div class="page"><h1>Something went wrong</h1><p class="lede">This screen could not be drawn: ${esc(e.message)}. Go back to <a href="#/today">Today</a>.</p></div>`}
  app().innerHTML=h;app().dataset.v=v;after()}
function after(){mountWriters(app());const v=ROUTE.v;if(v==='study')studyAfter();if(v==='drill')drillAfter();if(v==='read')readAfter();if(v==='write')writeAfter();if(v==='stats')statsAfter();if(v==='table')tableAfter();if(v==='lib')libAfter();if(v==='tones')tonesAfter();if(v==='trip')tripAfter()}

/* ---------- sheet: side panel on wide screens, bottom sheet on phones ---------- */
let SHEET=null;
function openSheet(html,kind){const s=$('#sheet');SHEET=kind||'x';s.innerHTML=`<div class="scrim" data-act="closesheet"></div><div class="panel ${kind||''}" role="dialog" aria-modal="true" aria-label="Details"><button class="ib sx" data-act="closesheet" aria-label="Close">${IC.x}</button><div class="pin">${html}</div></div>`;
  s.hidden=false;requestAnimationFrame(()=>s.classList.add('on'));mountWriters(s);const p=s.querySelector('.panel');try{p.focus({preventScroll:true})}catch(e){}p.setAttribute('tabindex','-1')}
function closeSheet(now){const s=$('#sheet');if(s.hidden)return;SHEET=null;s.classList.remove('on');if(now){s.hidden=true;s.innerHTML='';return}setTimeout(()=>{if(!SHEET){s.hidden=true;s.innerHTML=''}},220)}

/* ---------- character components ---------- */
function sqs(c,mode,tc,anim){let cells;
  if(!c.t.length)cells=[[c.s,'sc','']];else if(mode==='simp')cells=[[c.s,'sc','简']];else if(mode==='trad')cells=c.t.map(t=>[t,'tc','繁']);else cells=[[c.s,'sc','简'],...c.t.map(t=>[t,'tc','繁'])];
  return `<div class="sqs n${cells.length}">${cells.map(([ch,cl,lb],k)=>`<div class="sq ${cl}"><svg class="g" viewBox="0 0 1024 1024" aria-hidden="true">${gridSVG()}</svg>${lb?`<i class="lb">${lb}</i>`:''}${anim&&k===0?`<div class="hw" data-hw="${esc(ch)}" data-mode="${anim}"></div>`:`<b class="${cl==='tc'?'zt':'zh'} ${tc||''}" lang="${cl==='tc'?'zh-Hant':'zh-Hans'}">${esc(ch)}</b>`}</div>`).join('')}</div>`}
const spk=(t,tr,label,cls)=>`<button class="spk ${cls||''}" data-act="say" data-t="${esc(t)}" data-tr="${tr||S.set.tr}" aria-label="${esc(label||'Play')}" title="${esc(label||'Play')}">${IC.spk}</button>`;
function tags(c){return `<div class="tags"><a class="tag pos" href="${hashFor('read','pos-'+c.p)}">${esc(POSN[c.p])}</a>${c.vt?`<a class="tag vt" href="${hashFor('read','vt-'+c.sc)}">${esc(c.vt)}</a>`:''}${c.rg?`<span class="tag rg rg-${c.rg}">${esc(REGN[c.rg]||c.rg)}</span>`:''}<span class="tag n">No. ${c.n}${c.rk&&c.rk<=500?`, rank ${c.rk}`:c.rk?', added':''}</span>${S.star[c.s]?`<span class="tag st">${IC.starf} starred</span>`:''}${S.sus[c.s]?'<span class="tag su">suspended</span>':''}</div>`}
function headHTML(c,tr,o={}){const ot=tr==='m'?'c':'m';
  return `<div class="face">${sqs(c,o.mode||'both',toneCls(c,tr),o.anim)}
   ${o.anim?`<div class="hwctl"><button class="btn sm ghost" data-act="animate">${IC.play} Animate</button><button class="btn sm ghost" data-act="trace">${IC.write} Trace</button></div>`:''}
   <div class="read">${rd(c,tr)}${spk(spText(c,tr),tr,'Play '+TR[tr].name+' (R)')}</div>
   <p class="alt">${TR[ot].name} ${rd(c,ot)}</p>
   <p class="mean">${esc(c.g)}</p>${tags(c)}
   <p class="alt rad"><span>Radical <b class="zh">${esc(c.rad)}</b> (${c.rs} strokes)${c.rt?`, traditional <b class="zt">${esc(c.rt)}</b> (${c.rts})`:''}</span><span>${c.st} strokes in all</span></p></div>`}
function partsHTML(c){const et=c.et||{},cp=et.ty==='pictographic'?[]:(c.cp||[]);if(!cp.length&&!et.h&&!c.pic)return '';
  const hint=et.ty==='pictophonetic'&&!/\s/.test(et.h||'')?'':(et.h||'');
  const rows=cp.map((x,k)=>{const role=x.c===et.sm?'sm':x.c===et.ph?'ph':(et.ty==='ideographic'||!et.ty)?(k===0?'sm':'ph'):'o';
    const what=x.c===et.sm?'gives the meaning':x.c===et.ph?`gives the sound${et.php?', '+esc(et.php):''}`:'';
    return `<div class="part ${role}"><span class="pc zh" lang="zh-Hans" data-act="sayzh">${esc(x.c)}</span><div><b>${esc(x.g||'component')}</b>${what?`<small>${what}</small>`:''}</div></div>`}).join('');
  return `<section class="blk"><h3>How it is built</h3><div class="build"><div class="cd" data-build="${esc(c.s)}"></div><div class="parts">${rows||(S.set.pics&&c.pic?`<div class="pic" aria-hidden="true">${c.pic}</div>`:'')}</div></div>
    ${et.ty?`<p class="ety"><b>${esc(ETYN[et.ty]||et.ty)}.</b> ${esc(hint)}</p>`:''}${S.set.pics&&c.pic&&rows?`<div class="pic sm" aria-hidden="true">${c.pic}</div>`:''}</section>`}
function framesBox(c){return `<section class="blk"><h3>Stroke order <span class="h3n">${plural(c.st,'stroke')}</span><a class="lnk" href="${hashFor('write',c.s)}">Practise writing</a></h3><div class="frames" data-frames="${esc(c.s)}"></div></section>`}
function kwHTML(c,tr){return `<section class="blk"><h3>Key words</h3>${c.k.map(k=>`<div class="kw"><div class="kz"><span class="kws zh" lang="zh-Hans">${hl(k.s,c.s)}</span>${k.t!==k.s&&S.set.showTrad?`<span class="kwt zt" lang="zh-Hant">${esc(k.t)}</span>`:''}</div><div class="kwr"><b>${esc(k.p)}</b><span>${esc(k.e)}</span></div>${spk(tr==='m'?k.s:k.t,tr,'Play '+k.s)}</div>`).join('')}</section>`}
const hl=(w,ch)=>esc(w).split(esc(ch)).join(`<em>${esc(ch)}</em>`);
function exHTML(c,tr){return `<section class="blk ex"><h3>Example${spk(tr==='m'?c.x:c.xt,tr,'Play the example')}</h3><p class="exc zh" lang="zh-Hans">${hl(c.x,c.s)}</p>${c.xt!==c.x&&S.set.showTrad?`<p class="ext zt" lang="zh-Hant">${esc(c.xt)}</p>`:''}
  <p class="exr">${esc(tr==='m'?c.xp:c.xj)}</p><p class="exe">${esc(c.xe)}</p>${c.vn?`<p class="exn">${esc(c.vn)}</p>`:''}</section>`}
function noteHTML(c,x){const v=S.notes[c.s]||'';return `<section class="blk note${x&&x.leech?' leech':''}"><h3>Memory hook${x&&x.leech?' <span class="tag lc">keeps slipping</span>':''}</h3>
  <p class="hint">${x&&x.leech?'This one keeps slipping. A vivid, absurd story that ties the parts to the meaning and the sound fixes it best.':'Tie the parts, the picture and the sound into one short scene.'}</p>
  <textarea data-note="${esc(c.s)}" aria-label="Memory hook for ${esc(c.s)}" rows="2" placeholder="${esc(hookIdea(c))}">${esc(v)}</textarea></section>`}
function hookIdea(c){const et=c.et||{};if(et.ty==='pictophonetic'&&et.sm&&et.ph)return `${et.sm} (${et.smg||'meaning'}) + ${et.ph} sounds like ${et.php||'…'} → ${gloss1(c)}`;
  if(et.h)return et.h;return `${c.s} looks like … and means ${gloss1(c)}`}
function chipC(s,extra){const c=BY[s];if(!c)return '';const x=S.p[S.set.tr][s];return `<button class="cc st-${stOf(x)}" data-act="char" data-id="${esc(s)}" title="${esc(gloss1(c))}"><b class="zh">${esc(s)}</b><small>${esc(mainR(c,S.set.tr))}</small>${extra?`<i>${esc(extra)}</i>`:''}</button>`}
function linksHTML(c){const ph=phonSeries(c),rad=(RADX[c.rad]||[]).filter(s=>s!==c.s).slice(0,18),ap=(APPEAR[c.s]||[]).slice(0,12),et=c.et||{};let h='';
  if(ph.length)h+=`<div class="lk"><h4>Same sound component ${et.ph?`<span class="zh">${esc(et.ph)}</span>`:''}</h4><p class="hint">A phonetic series: these characters share a sound part, so their readings are related.</p><div class="ccs">${ph.map(d=>chipC(d.s)).join('')}</div></div>`;
  if(rad.length)h+=`<div class="lk"><h4>Same radical <span class="zh">${esc(c.rad)}</span></h4><div class="ccs">${rad.map(s=>chipC(s)).join('')}</div></div>`;
  if(ap.length)h+=`<div class="lk"><h4>Also appears in</h4><div class="ccs">${ap.map(([s,k])=>chipC(s,k.s)).join('')}</div></div>`;
  if(c.pp&&c.pp.length&&c.py.includes(' / '))h+=`<div class="lk"><h4>Readings in context</h4>${c.pp.map(([w,r,e])=>`<p class="ppr"><span class="zh" data-act="sayzh">${hl(w,c.s)}</span> <b class="m${mTone(r)}">${esc(r)}</b> <span class="mute">${esc(e)}</span></p>`).join('')}</div>`;
  return h?`<section class="blk links"><h3>Connections</h3>${h}</section>`:''}
function grammarLink(c){const go=REF&&REF.going[c.p];const vt=c.p==='V'&&c.sc&&REF&&REF.vtypes[c.sc];
  return `<section class="blk gl"><h3>In the grammar</h3><p><a href="${hashFor('read','pos-'+c.p)}">${esc(POSN[c.p])}: introduction</a>${vt?` · <a href="${hashFor('read','vt-'+c.sc)}">${esc(vt.name)}</a>`:''}${go?` · <a href="${hashFor('read','go-'+c.p)}">${esc(go.title)}</a>`:''}</p><p class="mute">${esc(c.gr)}${(()=>{const g=(REF&&REF.pos.find(p=>p.code===c.p)||{groups:[]}).groups.find(g=>g.code===c.sc);return g&&g.note?': '+g.note:''})()}</p></section>`}
function statusTxt(c,tr){const x=S.p[tr][c.s],now=Date.now();if(!x)return'Not started';if(isLearn(x))return'Learning, back within the day';const d=Math.round((x.due-dayStart())/DAY);const r=R(x,now);
  return `${x.S>=21?'Mature':'Young'}: next review ${d<=0?'today':d===1?'tomorrow':'in '+fmt(d)} · recall chance now ${Math.round(r*100)}% · stability ${fmt(x.S)} · ${plural(x.r||0,'review')}${x.l?`, ${plural(x.l,'lapse')}`:''}`}
function charSheet(id){const c=BY[id];if(!c)return;const tr=S.set.tr,x=S.p[tr][c.s];
  openSheet(`<div class="sheet-char">${headHTML(c,tr,{anim:'anim'})}
    <p class="stline">${esc(statusTxt(c,tr))}</p>
    <div class="acts">${!x?`<button class="btn pri" data-act="learnnow" data-id="${esc(c.s)}">${IC.study} Learn now</button>`:`<button class="btn" data-act="soon" data-id="${esc(c.s)}">${IC.clock} Review today</button>`}
      <button class="btn ghost" data-act="star" data-id="${esc(c.s)}" aria-pressed="${!!S.star[c.s]}">${S.star[c.s]?IC.starf+' Starred':IC.star+' Star'}</button>
      <button class="btn ghost" data-act="suspend" data-id="${esc(c.s)}" aria-pressed="${!!S.sus[c.s]}">${IC.ban} ${S.sus[c.s]?'Unsuspend':'Suspend'}</button>
      <a class="btn ghost" href="${hashFor('write',c.s)}">${IC.write} Write</a>
      ${x?`<button class="btn ghost" data-act="forget" data-id="${esc(c.s)}">${IC.undo} Reset</button>`:''}</div>
    <div class="cols">${kwHTML(c,tr)}${exHTML(c,tr)}</div>${partsHTML(c)}${framesBox(c)}${noteHTML(c,x)}${aiBox(c)}${linksHTML(c)}${grammarLink(c)}</div>`,'charp')}
function aiBox(c){if(!AI)return '';return `<section class="blk ai"><h3>${IC.spark} Ask Claude</h3><div class="aib"><button class="btn sm ghost" data-act="ai" data-k="explain" data-id="${esc(c.s)}">Explain its history and use</button><button class="btn sm ghost" data-act="ai" data-k="more" data-id="${esc(c.s)}">Five more example sentences</button><button class="btn sm ghost" data-act="ai" data-k="mnemonic" data-id="${esc(c.s)}">Suggest a memory hook</button><button class="btn sm ghost" data-act="ai" data-k="confuse" data-id="${esc(c.s)}">Characters it is confused with</button></div>
  <div class="aiout" id="ai-${esc(c.s)}">${S.ai[c.s]?aiFmt(S.ai[c.s]):''}</div></section>`}

/* ---------- command palette ---------- */
let PAL={q:'',i:0,items:[]};
function openPal(){const p=$('#pal');p.hidden=false;p.innerHTML=`<div class="scrim" data-act="closepal"></div><div class="palb" role="dialog" aria-modal="true" aria-label="Search"><div class="palq">${IC.search}<input id="palq" type="search" autocomplete="off" spellcheck="false" placeholder="Character, pinyin, meaning, grammar topic or command" aria-label="Search"><kbd>Esc</kbd></div><ul id="palr" role="listbox"></ul></div>`;
  PAL={q:'',i:0,items:[]};palUpdate();const i=$('#palq');i&&i.focus();setTimeout(()=>{const j=$('#palq');j&&document.activeElement!==j&&j.focus()},30)}
function closePal(){const p=$('#pal');if(p.hidden)return;p.hidden=true;p.innerHTML=''}
function palItems(q){const out=[],qq=q.trim().toLowerCase(),qn=norm(qq);
  const cmds=[['Start today’s study','study',IC.study,'S'],['Go to Today','nav:today',IC.today,'G T'],['Trip to China','nav:trip',IC.trip,'G J'],['Trip: review phrases','tripreview',IC.trip,''],['Trip: SOS and emergency numbers','nav:trip/sos',IC.trip,''],['Trip: show-this cards','nav:trip/card',IC.trip,''],['Trip: phrasebook','nav:trip/phr',IC.trip,''],['Browse characters','nav:lib',IC.lib,'G C'],['Read the grammar','nav:read',IC.read,'G G'],['Practice drills','nav:practice',IC.practice,'G P'],['Flashcard table (3D)','nav:table',IC.table,'G F'],['Writing studio','nav:write',IC.write,'G W'],['Progress','nav:stats',IC.stats,'G R'],['Settings','nav:settings',IC.set,','],
    ['Switch to '+TR[S.set.tr==='m'?'c':'m'].name,'track',IC.spk,''],['Turn sound '+(S.set.sound?'off':'on'),'sound',S.set.sound?IC.mute:IC.spk,'M'],['Switch light or dark','theme',IC.moon,''],['Keyboard shortcuts','keys',IC.key,'?'],
    ['Drill: common errors','drill:errors',IC.practice,''],['Drill: write from memory','drill:write',IC.practice,''],['Drill: tones','drill:tone',IC.practice,''],['Drill: verb types','drill:vtype',IC.practice,''],['Drill: weak spots','drill:weak',IC.practice,'']];
  if(!qq){out.push(...cmds.slice(0,8).map(c=>({k:'cmd',t:c[0],a:c[1],i:c[2],kb:c[3]})));return out}
  const one=[...q.trim()].filter(ch=>/[\u3400-\u9fff]/.test(ch));
  for(const ch of uniq(one)){const s=BY[ch]?ch:CARDS.find(c=>c.t.includes(ch))?.s;if(s)out.push({k:'char',s})}
  if(!one.length){const hits=[];for(const c of CARDS){let sc=0;const pyn=norm(c.py),g=c.g.toLowerCase();
      if(qn&&pyn.split('/').some(p=>p===qn))sc=10;else if(qn&&pyn.startsWith(qn))sc=6;else if(qn&&norm(c.jp).split('/').some(p=>p===qn))sc=7;
      if(new RegExp('\\b'+qq.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).test(g))sc=Math.max(sc,g.startsWith(qq)?9:5);
      if(sc)hits.push([sc,c])}
    hits.sort((a,b)=>b[0]-a[0]||a[1].n-b[1].n);out.push(...hits.slice(0,8).map(h=>({k:'char',s:h[1].s})))}
  const secs=readIndex().filter(sec=>sec.title.toLowerCase().includes(qq)||(sec.zh&&sec.zh.includes(q.trim()))).map(sec=>({k:'sec',t:sec.title,a:sec.id,g:sec.group,top:sec.title.toLowerCase().startsWith(qq)||sec.title.toLowerCase().includes(' '+qq)}));
  out.unshift(...secs.filter(x=>x.top));out.push(...secs.filter(x=>!x.top));if(typeof tripPal==='function')out.push(...tripPal(q));
  for(const c of cmds)if(c[0].toLowerCase().includes(qq))out.push({k:'cmd',t:c[0],a:c[1],i:c[2],kb:c[3]});
  return out.slice(0,14)}
function palUpdate(){PAL.items=palItems(PAL.q);PAL.i=clamp(PAL.i,0,Math.max(0,PAL.items.length-1));const ul=$('#palr');if(!ul)return;
  ul.innerHTML=PAL.items.length?PAL.items.map((it,k)=>{const on=k===PAL.i?' on':'';
    if(it.k==='char'){const c=BY[it.s];return `<li role="option" class="pr${on}" data-pi="${k}" aria-selected="${!!on}"><b class="zh pz">${esc(c.s)}</b><span><b>${esc(c.py)}</b> ${esc(c.g)}</span><small>${esc(POSN[c.p])}</small></li>`}
    if(it.k==='sec')return `<li role="option" class="pr${on}" data-pi="${k}" aria-selected="${!!on}">${IC.read}<span>${zhRich(it.t)}</span><small>${esc(it.g)}</small></li>`;
    if(it.k==='trip'){const p=tjItem(it.id);return `<li role="option" class="pr${on}" data-pi="${k}" aria-selected="${!!on}">${IC.trip}<span><b class="zh">${esc(p.z)}</b> ${esc(p.e)}</span><small>Trip phrase</small></li>`}
    return `<li role="option" class="pr${on}" data-pi="${k}" aria-selected="${!!on}">${it.i}<span>${esc(it.t)}</span>${it.kb?`<kbd>${esc(it.kb)}</kbd>`:''}</li>`}).join(''):`<li class="pe">Nothing matches “${esc(PAL.q)}”. Try pinyin without tones (hao), an English word or a character.</li>`;
  const o=ul.querySelector('.on');o&&o.scrollIntoView({block:'nearest'})}
function palGo(k){const it=PAL.items[k];if(!it)return;closePal();
  if(it.k==='char')return charSheet(it.s);if(it.k==='sec')return go('read',it.a);if(it.k==='trip')return tjOpen(it.id);doCmd(it.a)}
function doCmd(a){if(a==='study')return startStudy();if(a==='tripreview')return tjStart();if(a.startsWith('nav:')){const[v,...r]=a.slice(4).split('/');return go(v,r.join('/'))}if(a.startsWith('drill:'))return startDrill(a.slice(6));
  if(a==='track'){setTrack(S.set.tr==='m'?'c':'m');return}if(a==='sound')return toggleSound();if(a==='theme')return toggleTheme();if(a==='keys')return showKeys()}
const norm=s=>bare(String(s).toLowerCase()).replace(/[1-6\s'’·]/g,'').replace(/ü/g,'v');

function showKeys(){const K=[['Anywhere',[[isMac?'⌘ K':'Ctrl K','Search and commands'],['G then T, J, C, G, P, N, F, W, R','Go to Today, Trip to China, Characters, Grammar, Practice, Tone sandhi, the card table, Writing, Progress'],['M','Sound on or off'],['?','This list'],['Esc','Close or leave']]],
  ['Studying',[['Space or Enter','Show the answer, then grade Good'],['1 2 3 4','Again, Hard, Good, Easy'],['Z','Undo the last grade'],['R','Hear it again'],['A','Animate the strokes'],['H','Show a hint while writing'],['S','Suspend this character'],['B','Bury it until tomorrow'],['F','Star it'],['E','Edit the memory hook'],['D','Open the full entry']]],
  ['Practice',[['1 2 3 4','Choose an answer'],['Enter','Next question'],['R','Hear it again']]],['Tone sandhi',[['1 2 3 4','Choose an answer, or mark syllable 1, 2, 3…'],['Enter','Check, then next question'],['R','Hear it'],['Esc','Leave the drill']]],['Trip to China',[['Space or Enter','Show the answer, then grade Good'],['1 2 3 4','Grade, or choose a quiz answer'],['R','Hear the phrase again'],['Esc','Leave a review, quiz or full-screen card']]]];
  openSheet(`<h2 class="sh">Keyboard shortcuts</h2>${K.map(([h,rows])=>`<h3 class="ksub">${h}</h3><dl class="keys">${rows.map(([k,d])=>`<div><dt>${k.split(' ').map(x=>/^(then|or|,)$/i.test(x)?`<span>${x}</span>`:`<kbd>${esc(x)}</kbd>`).join(' ')}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>`).join('')}`,'keysp')}
