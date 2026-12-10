'use strict';
/* Hanzi 714 — events, keyboard, Claude features, the desktop app and start-up */

let AI=null,DESK=null,INSTALL=false;
function setTrack(k){if(S.set.tr===k)return;hush();S.set.tr=k;save();if(['study','drill','done','drilldone'].includes(ROUTE.v)){SES=null;DR=null;go('today')}else render();toast(`Now studying ${TR[k].name}`)}
function toggleSound(){S.set.sound=!S.set.sound;if(!S.set.sound)hush();if(window.Table3D)window.Table3D.setSound(S.set.sound);save();chrome();toast(S.set.sound?'Sound on':'Sound off');if(ROUTE.v==='settings')render()}
function toggleTheme(){S.set.theme=isDark()?'light':'dark';save();rerenderKeep()}
function rerenderKeep(){if(ROUTE.v==='study'||ROUTE.v==='drill'){applyTheme();chrome();const s=window.scrollY;render();window.scrollTo(0,s)}else{const s=window.scrollY;render();window.scrollTo(0,s)}}

/* ---------- Claude: explanations, examples, mnemonics and sentence checking ---------- */
function aiFmt(t){return zhRich(String(t)).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/^#{1,4}\s*(.+)$/gm,'<b>$1</b>').replace(/^\s*[-•]\s+(.+)$/gm,'<span class="li">$1</span>').replace(/\n{2,}/g,'</p><p>').replace(/\n/g,'<br>').replace(/^/,'<p>')+'</p>'}
function aiCtx(c){return `Character: ${c.s}${c.t.length?` (traditional ${c.t.join(', ')})`:''}; Mandarin ${c.py}; Cantonese ${c.jp}; meaning: ${c.g}; part of speech: ${POSN[c.p]} (${c.gr}${c.vt?', '+c.vt:''}); radical ${c.rad}; key words: ${c.k.map(k=>`${k.s} ${k.p} ${k.e}`).join('; ')}; example: ${c.x} (${c.xe}).${c.et&&c.et.ty?` Structure: ${c.et.ty}${c.et.sm?`, meaning part ${c.et.sm}`:''}${c.et.ph?`, sound part ${c.et.ph}`:''}.`:''}`}
const AIP={explain:c=>`You are tutoring a PhD student of Chinese. In under 170 words, explain the character's origin and how its components relate to its meaning, how its meaning developed, and the register and collocations that matter in modern written and spoken use. Plain text, short paragraphs, no headings. ${aiCtx(c)}`,
  more:c=>`Give five natural example sentences using this character, graded from everyday to academic register. For each line: the sentence in simplified Chinese, then pinyin, then a short English translation, on one line separated by " | ". No numbering or extra commentary. ${aiCtx(c)}`,
  mnemonic:c=>`Suggest two vivid, concrete memory hooks (one sentence each) that link this character's visual components to its meaning and, if possible, its sound. Plain text, each on its own line starting with "- ". ${aiCtx(c)}`,
  confuse:c=>`List up to four characters a learner is likely to confuse with this one (look-alikes, near-homophones or near-synonyms). For each, one line: the character, its pinyin, and the key difference in under 20 words, starting with "- ". ${aiCtx(c)}`};
async function aiAsk(kind,id){const c=BY[id];if(!AI||!c)return;const out=document.getElementById('ai-'+id);if(!out)return;out.innerHTML='<p class="mute">Asking Claude…</p>';
  try{const r=await AI(AIP[kind](c),{modelTier:'default',onText:({text})=>{out.innerHTML=aiFmt(text)}});S.ai[id]=r.text.slice(0,4000);const ks=Object.keys(S.ai);if(ks.length>60)delete S.ai[ks[0]];save();out.innerHTML=aiFmt(r.text)}
  catch(e){out.innerHTML=`<p class="mute">${e&&e.code==='not_granted'?'Claude is turned off for this page.':e&&e.code==='rate_limited'?'Too many requests just now. Try again in a minute.':'Claude could not answer just now.'}</p>`;if(e&&e.code==='not_granted')AI=null}}
async function sentCheck(){const q=DR&&DR.qs[DR.i];if(!q||!q.sent||!AI)return;const t=($('#sentin')||{}).value||'';if(!t.trim()){toast('Write a sentence first.');return}
  const c=BY[q.id];q.txt=t;q.busy=true;q.res='';render();
  const p=`A PhD student of Chinese wrote this sentence to practise the character ${c.s} (${c.py}, "${c.g}"): «${t.slice(0,400)}»\nAssess it as a strict, kind teacher. Reply in plain text with these lines:\nVerdict: correct / mostly correct / incorrect (and whether ${c.s} is used appropriately)\nCorrected: the sentence with any fixes (or "no change")\nWhy: one to three short points on grammar, word choice and register, in English\nMore natural: one idiomatic alternative with pinyin\nStay under 120 words.`;
  try{const r=await AI(p,{modelTier:'default',onText:({text})=>{const o=$('.sentw .aiout');if(o)o.innerHTML=aiFmt(text)}});q.res=r.text;const ok=/^verdict:\s*correct/im.test(r.text);if(!q.scored){q.scored=true;if(ok)DR.ok++;logAns(DR.tr,ok,0,'drill');save()}}
  catch(e){q.res=e&&e.code==='rate_limited'?'Too many requests just now. Try again in a minute.':'Claude could not check it just now.'}
  q.busy=false;if(ROUTE.v==='drill')render()}

/* ---------- the desktop app (installed from the Claude desktop app) ---------- */
function drawIcon(px=256,tray){const c=document.createElement('canvas');c.width=c.height=px;const g=c.getContext('2d');const s=px/256;
  if(tray){g.fillStyle='#000';g.font=`${Math.round(30*px/36)}px "Kai SC"`;g.textAlign='center';g.textBaseline='middle';g.fillText('字',px/2,px/2+px*.04);return c.toDataURL('image/png')}
  g.fillStyle='#B8321E';const r=36*s;g.beginPath();g.moveTo(20*s+r,20*s);g.arcTo(236*s,20*s,236*s,236*s,r);g.arcTo(236*s,236*s,20*s,236*s,r);g.arcTo(20*s,236*s,20*s,20*s,r);g.arcTo(20*s,20*s,236*s,20*s,r);g.fill();
  g.strokeStyle='#FBF7F2';g.lineWidth=5*s;g.strokeRect(40*s,40*s,176*s,176*s);g.fillStyle='#FBF7F2';g.font=`${Math.round(150*s)}px "Kai SC"`;g.textAlign='center';g.textBaseline='middle';g.fillText('字',128*s,136*s);return c.toDataURL('image/png')}
function badge(){if(!DESK||!DESK.app||!CARDS.length)return;const n=dueCount(S.set.tr);DESK.app.dock.setBadge(n?String(n):'').catch(()=>{});if(S.set.tray&&DESK.tray)trayOn(true)}
async function trayOn(quiet){if(!DESK||!DESK.tray)return;const n=dueCount(S.set.tr);
  try{await DESK.tray.set({icon:drawIcon(36,true),title:n?String(n):'',toolTip:n?`${plural(n,'card')} to study`:'All done for today',menu:[{label:n?`Study ${plural(n,'card')}`:'Nothing due',enabled:!!n,click:()=>{DESK.window.show().catch(()=>{});startStudy()}},{label:'Open Hanzi 714',click:()=>DESK.window.show().catch(()=>{})}]})}
  catch(e){if(!quiet)toast(String(e.message||'').startsWith('EPERM')?'The menu bar item was not allowed.':'The menu bar item is not available here.');S.set.tray=false;save()}}
let remindT=0;
function remindTick(){if(!S.set.remind||!DESK||!DESK.notification)return;const n=dueCount(S.set.tr);const k='hz.remind';let last='';try{last=localStorage.getItem(k)||''}catch(e){}
  if(n>=5&&last!==today()&&new Date().getHours()>=9){DESK.notification.show({body:`${plural(n,'card')} waiting in Hanzi 714.`}).then(()=>{try{localStorage.setItem(k,today())}catch(e){}}).catch(()=>{})}}
async function initDesktop(){DESK=await use('desktop');
  if(DESK&&DESK.install&&!DESK.fs&&!DESK.app){try{INSTALL=(await DESK.install.state())==='available'}catch(e){}if(INSTALL)chrome()}
  if(!DESK||!DESK.app||!DESK.window)return;document.body.classList.add('desk');
  try{await document.fonts.load('150px "Kai SC"','字')}catch(e){}
  DESK.app.dock.setIcon(drawIcon(256)).catch(()=>{});
  DESK.window.setOptions({titleBarStyle:'hiddenInset',dragHeight:40,width:1240,height:860,minWidth:420,minHeight:600}).catch(()=>{});
  const nav=(v)=>()=>{DESK.window.show().catch(()=>{});go(v)};
  DESK.Menu.setApplicationMenu([{label:'Study',submenu:[{label:'Start studying',accelerator:'CmdOrCtrl+Return',click:()=>startStudy()},{label:'Custom study…',click:()=>{go('today');setTimeout(customSheet,50)}},{type:'separator'},{label:'Search…',accelerator:'CmdOrCtrl+K',click:()=>openPal()}]},
    {label:'Go',submenu:[['Today','today'],['Trip to China','trip'],['Characters','lib'],['Grammar','read'],['Practice','practice'],['Tone sandhi','tones'],['Card table','table'],['Writing','write'],['Progress','stats']].map(([l,v],k)=>({label:l,accelerator:'CmdOrCtrl+'+(k+1),click:nav(v)})).concat([{type:'separator'},{label:'Settings',accelerator:'CmdOrCtrl+,',click:nav('settings')}])},
    {role:'editMenu'},{label:'View',submenu:[{label:'Switch light or dark',accelerator:'CmdOrCtrl+Shift+D',click:()=>toggleTheme()},{label:'Sound on or off',accelerator:'CmdOrCtrl+Shift+M',click:()=>toggleSound()},{label:'Switch Mandarin or Cantonese',accelerator:'CmdOrCtrl+Shift+L',click:()=>setTrack(S.set.tr==='m'?'c':'m')},{type:'separator'},{role:'togglefullscreen'}]},
    {label:'Help',submenu:[{label:'Keyboard shortcuts',click:()=>showKeys()},{label:'About the book',click:nav('read')}]}]).catch(()=>{});
  badge();if(S.set.tray)trayOn(true);remindTick();clearInterval(remindT);remindT=setInterval(()=>{badge();remindTick()},30*MIN);if(ROUTE.v==='settings')render()}
async function initCaps(){initDesktop();
  use('tts').then(t=>{CTTS=t;if(t&&ROUTE.v==='settings')render()});
  use('sample').then(s=>{AI=s;if(s&&(['practice','lib','study'].includes(ROUTE.v)||(ROUTE.v==='trip'&&!/^(play|quiz)/.test(ROUTE.a||'')))&&ROUTE.v!=='study')render()})}

/* ---------- tooltips for charts ---------- */
document.addEventListener('mouseover',e=>{const t=e.target.closest&&e.target.closest('[data-tip]');const tip=$('#tip');if(!tip)return;if(!t){tip.hidden=true;return}
  tip.textContent=t.dataset.tip;tip.hidden=false;const r=t.getBoundingClientRect();const w=tip.offsetWidth;tip.style.left=clamp(r.left+r.width/2-w/2,8,innerWidth-w-8)+'px';tip.style.top=Math.max(8,r.top-tip.offsetHeight-8)+'px'});

/* ---------- clicks ---------- */
document.addEventListener('click',e=>{const pi=e.target.closest('[data-pi]');if(pi){palGo(+pi.dataset.pi);return}
  const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,v=b.dataset.v,id=b.dataset.id;
  switch(a){
  case 'noop':return;
  case 'pal':return openPal();case 'closepal':return closePal();case 'closesheet':return closeSheet();
  case 'track':return setTrack(v);case 'sound':return toggleSound();case 'theme':return toggleTheme();case 'keys':return showKeys();
  case 'install':if(DESK&&DESK.install)DESK.install.request().then(r=>{if(r==='installed'){INSTALL=false;chrome()}}).catch(()=>toast('Install is not available here.'));return;
  case 'more':return openSheet(`<h2 class="sh">More</h2><div class="menu"><a href="#/read">${IC.read} Grammar</a><a href="#/trip/sos">${IC.sos} Trip: SOS</a><a href="#/tones">${IC.tones} Tone sandhi</a><a href="#/table">${IC.table} Card table</a><a href="#/write">${IC.write} Writing</a><a href="#/stats">${IC.stats} Progress</a><a href="#/settings">${IC.set} Settings</a><button data-act="theme">${IC.moon} Light or dark</button><button data-act="keys">${IC.key} Keyboard shortcuts</button>${INSTALL?`<button data-act="install">${IC.install} Install as a desktop app</button>`:''}</div><p class="sync">${esc($('#sync')?$('#sync').textContent:'')}</p>`,'menup');
  case 'say':e.stopPropagation();return say(b.dataset.t,b.dataset.tr);
  case 'sayzh':{const t=b.dataset.t||b.textContent;if(t)say(t.trim(),S.set.tr);b.classList.add('said');setTimeout(()=>b.classList.remove('said'),600);return}
  case 'char':closePal();return charSheet(id);
  case 'study':return startStudy();
  case 'custom':return customSheet();
  case 'more5':S.day[S.set.tr]=(S.day[S.set.tr]||0)-(+v||5);save();closeSheet(true);return startStudy();
  case 'unfocus':S.set.focus='';save();return render();
  case 'setfocus':S.set.focus=($('#focussel')||{}).value||'';save();closeSheet();render();return toast(S.set.focus?`New characters now come from ${focusName(S.set.focus)}`:'New characters follow the book order');
  case 'focusset':S.set.focus=v;save();toast(`New characters now come from ${focusName(v)}`);return;
  case 'focusgrp':S.set.focus=LIB.pos+(LIB.grp!=='all'?'|'+LIB.grp:'');save();return toast(`New characters now come from ${focusName(S.set.focus)}`);
  case 'ahead':return startStudy(null,+v);
  case 'sheetall':{const s=$('.sheet714');s&&s.classList.toggle('all');b.textContent=s&&s.classList.contains('all')?'Show less':'Show the whole sheet';return}
  case 'learnnow':closeSheet(true);return startStudy(id);
  case 'soon':{const tr=S.set.tr,x=S.p[tr][id];if(x){S.p[tr][id]={...x,due:Date.now()};delete S.bury[id];save();toast(`${id} added to today’s reviews`);closeSheet();render()}return}
  case 'star':if(S.star[id])delete S.star[id];else S.star[id]=1;save();toast(S.star[id]?`${id} starred`:`${id} unstarred`);return charSheet(id);
  case 'suspend':if(S.sus[id])delete S.sus[id];else S.sus[id]=1;save();toast(S.sus[id]?`${id} suspended: it will not come up for review`:`${id} back in rotation`);return charSheet(id);
  case 'forget':if(b.dataset.sure){delete S.p[S.set.tr][id];save();toast(`${id} reset to new`);return charSheet(id)}b.dataset.sure='1';b.innerHTML=`${IC.undo} Reset ${esc(id)}: are you sure?`;b.classList.add('danger');return;
  case 'animate':{const el=(b.closest('.panel,.study,.page')||document).querySelector('[data-hw]');if(el&&el._w)try{el._w.showCharacter();el._w.animateCharacter()}catch(x){}return}
  case 'trace':{const el=(b.closest('.panel,.study,.page')||document).querySelector('[data-hw]');if(el&&el._w){try{el._w.hideCharacter();el._w.showOutline()}catch(x){}startQuiz(el,el._w,'trace');toast('Trace the character stroke by stroke.')}return}
  case 'hint':case 'dhint':{const el=document.querySelector('[data-hw][data-mode=quiz],[data-hw][data-mode=trace]');if(el&&el._w)try{el._w.showOutline()}catch(x){}if(SES&&ROUTE.v==='study')SES.sug=Math.min(SES.sug||2,2);return}
  case 'flip':return flip();case 'intro':return introNext();case 'grade':return answer(+b.dataset.g);case 'undo':return undo();
  case 'cardmenu':return cardMenu();case 'ca':closeSheet(true);return cardAction(v);
  case 'replay':{const it=ROUTE.v==='drill'?DR&&DR.qs[DR.i]:SES&&SES.q[0];if(!it)return;return say(ROUTE.v==='drill'?it.say:spText(BY[it.id],SES.tr),S.set.tr)}
  case 'drill':return startDrill(v,b.dataset.pool||'');
  case 'dn':DOPT.n=+v;return render();case 'dspeed':DOPT.speed=!DOPT.speed;return render();
  case 'pick':return choose(+b.dataset.k);case 'next':return nextQ();case 'dcheck':return typedCheck();
  case 'giveup':{if(DR&&DR.ans==null){const q=DR.qs[DR.i];DR.ans=9;mark(false,0,q.id);const el=document.querySelector('[data-hw]');if(el&&el._w)try{el._w.cancelQuiz();el._w.showCharacter()}catch(x){}render()}return}
  case 'sendrev':{const tr=DR.tr;let n=0;for(const i of DR.wrong){const x=S.p[tr][i];if(x&&x.st===2&&x.due>Date.now()){S.p[tr][i]={...x,due:Date.now()};n++}}save();return toast(n?`${plural(n,'character')} added to today’s reviews`:'Those are already due or still in learning.')}
  case 'starall':DR.wrong.filter(i=>BY[i]).forEach(i=>S.star[i]=1);save();return toast('Starred');
  case 'sentgo':return sentCheck();
  case 'tmode':TB.mode=v;TB.st=null;render();return setTimeout(tableDeal,80);
  case 'tdeck':TB.deck=v;TB.grp='';TB.st=null;render();return setTimeout(tableDeal,80);
  case 'tgrp':TB.grp=v;TB.st=null;render();return setTimeout(tableDeal,80);
  case 'topt':{const k=b.dataset.k;TB[k]=isNaN(+v)?v:+v;TB.st=null;render();return setTimeout(tableDeal,80)}
  case 'tdeal':return tableDeal();case 'tgather':return window.Table3D&&window.Table3D.gather();case 'tflipall':return window.Table3D&&window.Table3D.flipAll();
  case 'tview':return window.Table3D&&window.Table3D.resetView();case 'tpile':return tablePile(v);
  case 'tsay':return window.Table3D&&window.Table3D.repeatPrompt();case 'thint':return window.Table3D&&window.Table3D.hint();
  case 'tfull':return tableFull();case 'tpicker':tableFull(false);return document.querySelector('.tmodes')&&document.querySelector('.tmodes').scrollIntoView({behavior:'smooth',block:'start'});
  case 'libst':LIB.st=v;return render();case 'libgrid':LIB.grid=v==='1';return render();
  case 'libclear':LIB={...LIB,q:'',st:'all',pos:'all',grp:'all',reg:'all',str:'all',extra:'all'};return render();
  case 'rdtw':RD.tw=!RD.tw;return rerenderKeep();case 'rdpy':S.set.pinyin=!S.set.pinyin;save();return rerenderKeep();
  case 'rdsize':S.set.readSize=clamp(Math.round(((S.set.readSize||1)+(+v)*.08)*100)/100,.84,1.4);save();return rerenderKeep();
  case 'markread':if(S.read[v])delete S.read[v];else S.read[v]=today();save();return rerenderKeep();
  case 'toc':{const t=$('.rside');const on=t.classList.toggle('open');b.setAttribute('aria-expanded',String(on));return}
  case 'jump':{e.preventDefault();const t=document.getElementById(v);t&&t.scrollIntoView({behavior:'smooth',block:'start'});return}
  case 'kxrad':{const r=REF.kangxi[+v-1];const forms=[r.c,...[...(r.v||'')],...(r.s?[r.s]:[])];const L=uniq(forms.flatMap(f=>RADX[f]||[]));
    return openSheet(`<h2 class="sh"><span class="zt">${esc(r.c)}</span> ${esc(r.py)}, ${esc(r.en)}</h2><p class="hint">Kangxi radical ${r.n}, ${plural(r.st,'stroke')}${r.v?`; variants ${esc(r.v)}`:''}${r.s?`; simplified ${esc(r.s)}`:''}.</p>${L.length?`<div class="ccs">${L.map(s=>chipC(s)).join('')}</div>`:'<p class="mute">No character in this list files under it.</p>'}`)}
  case 'fn':{const n=b.dataset.n,t=document.getElementById('fn'+n);if(t){t.scrollIntoView({behavior:'smooth',block:'center'});t.classList.add('flash');setTimeout(()=>t.classList.remove('flash'),1600)}return}
  case 'wmode':WS.mode=v;WS.res='';WS.step=0;return render();case 'wstep':WS.step+=(+v);return drawStep();
  case 'wreset':WS.res='';return render();case 'wtrad':WS.trad=!WS.trad;WS.res='';WS.step=0;return render();case 'wset':WS.set=v;return render();
  case 'grid':S.set.grid=v;save();return rerenderKeep();
  case 'printsheet':{const sets=wsSets();return printSheet(v==='one'?[wsChar()]:(sets[WS.set]||sets.today)[1])}
  case 'ai':return aiAsk(b.dataset.k,id);
  case 'set':{const k=b.dataset.k;S.set[k]=isNaN(+v)?v:+v;save();if(k==='theme'||k==='zsize')applyTheme();return rerenderKeep()}
  case 'toggle':{const k=b.dataset.k;S.set[k]=!S.set[k];if(k==='sound'&&!S.set.sound)hush();
    if(k==='tray'){if(S.set.tray)trayOn();else DESK&&DESK.tray&&DESK.tray.remove().catch(()=>{})}
    if(k==='remind'&&S.set.remind&&DESK&&DESK.permissions)DESK.permissions.request(['notifications']).then(m=>{if(m.notifications!=='granted'){S.set.remind=false;save();render();toast('Notifications were not allowed.')}else remindTick()}).catch(()=>{});
    save();return rerenderKeep()}
  case 'dir':{const k=b.dataset.k;S.set.dirs[k]=!S.set.dirs[k];if(!Object.values(S.set.dirs).some(Boolean))S.set.dirs.rec=true;save();return render()}
  case 'backup':return saveFile(`hanzi714-backup-${today()}.json`,JSON.stringify(S),'application/json');
  case 'copyb':try{navigator.clipboard.writeText(JSON.stringify(S)).then(()=>toast('Backup copied. Paste it somewhere safe.'),()=>toast('Copying is blocked here; use Download.'))}catch(x){toast('Copying is blocked here; use Download.')}return;
  case 'restore':CONFIRM='restore';return render();case 'restore-go':return restoreFrom(($('#rtext')||{}).value||'');
  case 'cancel':CONFIRM='';return render();case 'reset':CONFIRM='reset';return render();
  case 'reset-yes':{const tr=S.set.tr;S.p[tr]={};S.day[tr]=0;S.day[tr+'r']=0;CONFIRM='';save();render();return toast(`${TR[tr].name} progress erased`)}
  case 'export':return exportTSV();
  }});
document.addEventListener('change',e=>{const t=e.target;
  if(t.dataset.lib){const k=t.dataset.lib;LIB[k]=t.value;if(k==='pos')LIB.grp='all';return render()}
  if(t.dataset.dopt){DOPT.pool=t.value;S.set.pool=t.value.startsWith('pos:')?S.set.pool:t.value;save();return}
  if(t.id==='rfile'&&t.files&&t.files[0]){t.files[0].text().then(restoreFrom);return}
  if(t.dataset.set){S.set[t.dataset.set]=+t.value;save();if(ROUTE.v==='write')render()}});
let libT=0;
document.addEventListener('input',e=>{const t=e.target;
  if(t.id==='libq'){LIB.q=t.value;clearTimeout(libT);libT=setTimeout(libRefresh,120);return}
  if(t.id==='palq'){PAL.q=t.value;PAL.i=0;palUpdate();return}
  if(t.dataset&&t.dataset.note){const k=t.dataset.note,v=t.value.slice(0,800);if(v.trim())S.notes[k]=v;else delete S.notes[k];save()}});
document.addEventListener('quizdone',e=>{const m=e.detail.m;if(e.target.closest('#sheet')){toast(m===0?'Traced with no mistakes.':`Traced with ${plural(m,'mistake')}.`);return}
  if(ROUTE.v==='study')quizDoneStudy(m);else if(ROUTE.v==='drill')quizDoneDrill(m);else if(ROUTE.v==='write')quizDoneWrite(m)});

/* ---------- keyboard ---------- */
let gPrefix=0;
document.addEventListener('keydown',e=>{const k=e.key,tag=(e.target.tagName||'').toLowerCase(),typing=tag==='input'||tag==='textarea'||tag==='select'||e.target.isContentEditable;
  if((e.metaKey||e.ctrlKey)&&k.toLowerCase()==='k'){e.preventDefault();$('#pal').hidden?openPal():closePal();return}
  if((e.metaKey||e.ctrlKey)&&k.toLowerCase()==='z'&&ROUTE.v==='study'&&!typing){e.preventDefault();undo();return}
  if(!$('#pal').hidden){if(k==='Escape'){closePal();return}if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();PAL.i=clamp(PAL.i+(k==='ArrowDown'?1:-1),0,PAL.items.length-1);palUpdate();return}if(k==='Enter'){e.preventDefault();palGo(PAL.i)}return}
  if(k==='Escape'){if(!$('#sheet').hidden){closeSheet();return}if(ROUTE.v==='table'&&TB.full){tableFull(false);return}if(typing){e.target.blur();return}if(ROUTE.v==='study')return go('today');if(ROUTE.v==='drill')return go('practice');return}
  if(e.metaKey||e.ctrlKey||e.altKey||typing)return;
  if(!$('#sheet').hidden){if(SHEET==='charp'&&(k==='r'||k==='R')){const c=BY[$('#sheet [data-act=say]')?.dataset.t]||null;const b=$('#sheet .read [data-act=say]');b&&b.click()}return}
  if(gPrefix&&Date.now()-gPrefix<1200){gPrefix=0;const m={t:'today',j:'trip',c:'lib',l:'lib',g:'read',p:'practice',n:'tones',f:'table',w:'write',r:'stats',s:'settings'}[k.toLowerCase()];if(m){go(m);return}}
  if(k==='?'){showKeys();return}
  if(ROUTE.v==='study'&&SES&&SES.q.length){const it=SES.q[0],kk=k.toLowerCase();
    if(k===' '||k==='Enter'){if(e.target.closest&&e.target.closest('button')&&k==='Enter')return;e.preventDefault();if(it.k==='intro')introNext();else if(!SES.flip)flip();else answer(SES.sug||3);return}
    if(SES.flip&&it.k!=='intro'&&/^[1-4]$/.test(k)){answer(+k);return}
    if(kk==='z')return undo();if(kk==='r')return say(spText(BY[it.id],SES.tr),SES.tr);if(kk==='s')return cardAction('suspend');if(kk==='b')return cardAction('bury');if(kk==='f')return cardAction('star');
    if(kk==='e'){e.preventDefault();return cardAction('edit')}if(kk==='d')return cardAction('open');if(kk==='h'){const x=$('[data-act=hint]');x&&x.click();return}
    if(kk==='a'){const x=$('[data-act=animate]');x&&x.click();return}if(kk==='m')return toggleSound();return}
  if(ROUTE.v==='drill'&&DR){const q=DR.qs[DR.i];if(DR.ans==null&&/^[1-9]$/.test(k)&&q&&q.opts){choose(+k-1);return}
    if((DR.ans!=null||(q&&q.sent))&&k==='Enter'){e.preventDefault();nextQ();return}if(k.toLowerCase()==='r'){const x=q&&q.say;x&&say(x,DR.tr);return}if(k.toLowerCase()==='h'){const x=$('[data-act=dhint]');x&&x.click();return}if(k.toLowerCase()==='m')toggleSound();return}
  if(k.toLowerCase()==='g'){gPrefix=Date.now();return}if(k.toLowerCase()==='m')return toggleSound();
  if(k.toLowerCase()==='s'&&ROUTE.v==='today')return startStudy();if(k==='/'){e.preventDefault();const q=$('#libq')||null;if(q)q.focus();else openPal()}});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(S.set.theme==='auto'&&!['study','drill'].includes(ROUTE.v))rerenderKeep()});

/* ---------- start-up ---------- */
async function boot(){S=loadLocal();applyTheme();chrome();app().innerHTML=`<div class="boot">${SEAL(64)}<p>Grinding the ink…</p></div>`;
  try{const[d,r]=await Promise.all([fetch('data.json').then(x=>{if(!x.ok)throw new Error(x.status);return x.json()}),fetch('ref.json').then(x=>x.ok?x.json():null).catch(()=>null)]);CARDS=d;REF=r}
  catch(e){app().innerHTML='<div class="boot"><p>The character list could not load. Reload the page to try again.</p></div>';return}
  index();const was=S.v;S=migrate(S);if(was!==3&&(Object.keys(S.p.m).length||Object.keys(S.p.c).length))save();rollDay();
  if(!location.hash)history.replaceState(null,'','#/today');route();initCloud();initCaps();
  if(!window.claude&&'serviceWorker'in navigator&&(location.protocol==='https:'||/[?&]sw/.test(location.search)))navigator.serviceWorker.register('sw.js').catch(()=>{})}
boot();
