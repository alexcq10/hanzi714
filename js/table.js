'use strict';
/* Hanzi 714 — the 3D card table page: decks, game modes, the heads-up display and results.
   The 3D engine (table3d.js) loads only when this page opens. */

let TB={mode:'sort',deck:'all',grp:'',n:24,face:'front',by:'tone',pair:'meaning',pairs:8,prompt:'meaning',rounds:20,st:null,full:false,loaded:null,failed:'',piles:null,lastNo:[],timer:0,started:false,showPicker:true};
const TMODES=[['sort','分拣','Sort','Flip each card, then drag it onto Know it, Not sure or Don’t know.'],['classify','归类','Classify','Drag each character onto the pile for its tone or category.'],
  ['pairs','配对','Pairs','Turn two cards at a time; match each character to its meaning, pinyin or traditional form.'],['find','找字','Find','A clue appears; pick the character it describes from the spread.']];
const DSTYLE={all:['#9B2D1F','字'],N:['#9B2D1F','名'],V:['#22406E','动'],A:['#2D6A4F','形'],D:['#8C5A1B','副'],P:['#5A3A72','代'],Num:['#1E5F68','数'],M:['#2B2B2E','量'],R:['#70402B','介'],C:['#45612D','连'],T:['#73304F','助'],X:['#5C5531','专']};
function tableDecks(){const tr=S.set.tr,P=S.p[tr],now=Date.now();
  const due=CARDS.filter(c=>{const x=P[c.s];return x&&!S.sus[c.s]&&(isLearn(x)||x.due<=now)}).length;
  return [['all','全部','All 714',CARDS.length,'all'],['due','今日','Due today',due,'all'],['started','已学','Started',Object.keys(P).length,'all'],['new','新字','Next new',Math.min(40,CARDS.length-Object.keys(P).length),'all'],
    ['star','收藏','Starred',Object.keys(S.star).length,'all'],['slip','易忘','Slipping',CARDS.filter(c=>P[c.s]&&(P[c.s].leech||(P[c.s].l||0)>=2)).length,'all'],
    ...Object.keys(POSN).map(p=>[p,POSZH[p],POSN[p],CARDS.filter(c=>c.p===p).length,p])]}
function deckCards(){const tr=S.set.tr,P=S.p[tr],now=Date.now(),d=TB.deck;let L;
  if(d==='due')L=CARDS.filter(c=>{const x=P[c.s];return x&&!S.sus[c.s]&&(isLearn(x)||x.due<=now)});else if(d==='started')L=CARDS.filter(c=>P[c.s]&&!S.sus[c.s]);
  else if(d==='new')L=newOrder(tr).slice(0,40);else if(d==='star')L=CARDS.filter(c=>S.star[c.s]);else if(d==='slip')L=CARDS.filter(c=>P[c.s]&&(P[c.s].leech||(P[c.s].l||0)>=2));
  else if(d==='again')L=(TB.lastNo||[]).map(s=>BY[s]).filter(Boolean);else if(POSN[d])L=CARDS.filter(c=>c.p===d&&(!TB.grp||c.sc===TB.grp));else L=CARDS.slice();
  return L}
const deckStyle=()=>POSN[TB.deck]?TB.deck:'all';
const cardData=c=>({s:c.s,t:c.t,py:c.py,jp:c.jp,g:c.g,p:c.p,sc:c.sc||c.gr,gr:c.gr,pos:POSN[c.p],posZh:POSZH[c.p],n:c.n,k:c.k,x:c.x,xe:c.xe});
function deckBox([k,zh,en,n,sty]){const[col,glyph]=DSTYLE[sty]||DSTYLE.all;return `<button class="dbox${TB.deck===k?' on':''}" data-act="tdeck" data-v="${esc(k)}" aria-pressed="${TB.deck===k}" ${n?'':'disabled'}><span class="dback" style="--dc:${col}" aria-hidden="true"><i class="zh">${glyph}</i></span><span class="dtxt"><b class="zh">${esc(zh)}</b><span>${esc(en)}</span><small>${n}</small></span></button>`}
function modeOpts(){const m=TB.mode,seg=(k,opts,lbl)=>`<div class="fsel"><span>${lbl}</span><div class="seg sm" role="group" aria-label="${esc(lbl)}">${opts.map(([v,l])=>`<button data-act="topt" data-k="${k}" data-v="${v}" aria-pressed="${String(TB[k])===String(v)}">${l}</button>`).join('')}</div></div>`;
  const mixed=!POSN[TB.deck],groups=POSN[TB.deck]?Object.values(GROUPS).filter(g=>g.p===TB.deck).length:0;
  if(m==='sort')return seg('n',[[12,'12'],[24,'24'],[40,'40']],'Cards')+seg('face',[['front','Character'],['back','Meaning']],'Face up');
  if(m==='classify'){const by=[['tone','Tone']];if(mixed)by.push(['pos','Part of speech']);if(groups>1)by.push(['group','Group']);if(!by.some(b=>b[0]===TB.by))TB.by='tone';return seg('by',by,'Sort by')+seg('n',[[12,'12'],[24,'24'],[40,'40']],'Cards')}
  if(m==='pairs')return seg('pair',[['meaning','Meaning'],['pinyin',S.set.tr==='c'?'Jyutping':'Pinyin'],['trad','Traditional']],'Match with')+seg('pairs',[[6,'6'],[8,'8'],[10,'10'],[12,'12']],'Pairs');
  return seg('prompt',[['meaning','Meaning'],['sound','Sound'],['pinyin',S.set.tr==='c'?'Jyutping':'Pinyin']],'Clue')+seg('rounds',[[10,'10'],[20,'20'],[30,'30']],'Rounds')}
function viewTable(){const decks=tableDecks(),grps=POSN[TB.deck]?Object.values(GROUPS).filter(g=>g.p===TB.deck):[];
  return `<div class="page tablepg"><header class="ph"><h1>Card table</h1><p class="lede">Real cards on a calligraphy felt, with light, shadow and gravity. Click a card to flip it, press and hold to lift it up and read it, and drag or toss it. Drag the felt to turn the table; scroll or pinch to zoom.</p></header>
   <div class="tmodes" role="tablist" aria-label="Game">${TMODES.map(([k,zh,en,d])=>`<button role="tab" class="tmode${TB.mode===k?' on':''}" data-act="tmode" data-v="${k}" aria-selected="${TB.mode===k}"><b class="zh">${zh}</b><span><b>${en}</b><small>${esc(d)}</small></span></button>`).join('')}</div>
   <section class="tdecks" aria-label="Deck"><div class="tdh"><h2>Deck</h2><p class="hint">Each part of speech has its own card back.</p></div><div class="dboxes">${decks.map(deckBox).join('')}</div>
    ${grps.length>1?`<div class="chips" role="group" aria-label="Group">${[['','All '+POSN[TB.deck].toLowerCase()],...grps.map(g=>[g.code,g.name])].map(([v,l])=>`<button class="chip" data-act="tgrp" data-v="${esc(v)}" aria-pressed="${TB.grp===v}">${esc(l)}</button>`).join('')}</div>`:''}</section>
   <div class="tbar">${modeOpts()}<div class="tacts"><button class="btn pri" data-act="tdeal">${IC.lib} Deal</button>${TB.mode==='sort'?`<button class="btn ghost" data-act="tgather" title="Gather every card back into the deck">${IC.undo} Gather</button><button class="btn ghost" data-act="tflipall">Flip all</button>`:''}</div></div>
   <div class="tstage${TB.full?' full':''}" id="tstage"><div class="tmsg">${TB.failed?esc(TB.failed):'Setting out the table…'}</div>${hudHTML()}</div>
   <div class="tpiles" id="tpiles" aria-live="polite">${TB.mode==='sort'?pilesHTML():''}</div></div>`}
function fmtT(ms){const s=Math.max(0,Math.round(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function hudHTML(){const st=TB.st,m=TMODES.find(x=>x[0]===(st?st.mode:TB.mode));
  const tools=`<div class="htools"><button class="hb" data-act="tview" title="Reset view" aria-label="Reset view">${IC.eye}</button><button class="hb" data-act="tfull" title="${TB.full?'Exit full screen (Esc)':'Full screen'}" aria-label="${TB.full?'Exit full screen':'Full screen'}">${TB.full?IC.x:I('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')}</button></div>`;
  if(!st)return `<div class="thud">${tools}</div>`;
  const score=st.mode==='sort'?`<span><b>${(st.piles||{}).yes?st.piles.yes.length:0}</b> known</span><span><b>${st.piles?st.piles.deck.length:st.total}</b> in deck</span>`:`<span><b>${st.score}</b> / ${st.total}</span>${st.mode==='pairs'?`<span>${plural(st.moves,'move')}</span>`:''}${st.mistakes?`<span class="hm">${plural(st.mistakes,'miss','misses')}</span>`:''}`;
  const pr=st.prompt&&!st.done?`<div class="tprompt" aria-live="polite"><small>Round ${st.prompt.round} of ${st.prompt.of}</small>${st.prompt.kind==='sound'?`<b>Which character do you hear?</b>`:st.prompt.kind==='pinyin'?`<b class="ppy">${esc(st.prompt.text)}</b>`:`<b class="pmean">${esc(st.prompt.text)}</b>`}<div class="pact"><button class="hb wide" data-act="tsay">${IC.spk} ${st.prompt.kind==='sound'?'Again':'Hear it'}</button><button class="hb wide" data-act="thint">${IC.bulb} Hint</button></div></div>`:'';
  const last=st.last&&!st.done?`<div class="tlast ${st.last.ok?'ok':'no'}" role="status">${lastText(st)}</div>`:'';
  return `<div class="thud"><div class="hstat"><span class="hmode zh">${m[1]}</span>${score}<span class="htime" id="htime">${fmtT((st.t1||Date.now())-st.t0)}</span></div>${tools}</div>${pr}${last}${st.done?resultHTML(st):''}`}
function lastText(st){const l=st.last;if(st.mode==='classify'){if(!l.c)return '';return l.ok?`${IC.check} <b class="zh">${esc(l.c.s)}</b> ${esc(l.c.py)}: ${esc(l.cat.en)}`:`<b class="zh">${esc(l.c.s)}</b> ${esc(l.c.py)} belongs on <b>${esc(l.cat.en)}</b>, not ${esc(l.got.en)}`}
  if(st.mode==='pairs')return l.ok?`${IC.check} <b class="zh">${esc(l.c.s)}</b> ${esc(l.c.py)}: ${esc(l.c.g)}`:'Not a pair. Remember where they are.';
  if(st.mode==='find')return l.ok?`${IC.check} <b class="zh">${esc(l.c.s)}</b> ${esc(l.c.py)}: ${esc(l.c.g)}`:`That is <b class="zh">${esc(l.c.s)}</b> ${esc(l.c.py)}, ${esc(gloss1(BY[l.c.s]||{g:l.c.g}))}`;return ''}
function resultHTML(st){const ms=(st.t1||Date.now())-st.t0,acc=st.moves?Math.round(100*st.score/Math.max(st.score,st.moves)):null,key=bestKey(),best=S.tbest&&S.tbest[key];
  let title='',lines=[];
  if(st.mode==='sort'){const p=st.piles||{};title='Deck sorted';lines=[[ (p.yes||[]).length,'know it'],[(p.half||[]).length,'not sure'],[(p.no||[]).length,'don’t know']]}
  else if(st.mode==='pairs'){title=`All ${st.total} pairs matched`;lines=[[fmtT(ms),'time'],[st.moves,'moves'],[Math.round(100*st.total/Math.max(1,st.moves))+'%','first-try rate']]}
  else{title=`${st.score} of ${st.total} found`;const tries=st.score+st.mistakes;lines=[[fmtT(ms),'time'],[tries?Math.round(100*st.score/tries)+'%':'—','accuracy'],[st.mistakes,st.mistakes===1?'miss':'misses']]}
  if(st.mode==='classify'){title=`All ${st.total} cards placed`;const tries=st.score+st.mistakes;lines=[[fmtT(ms),'time'],[tries?Math.round(100*st.score/tries)+'%':'—','first-try accuracy'],[st.mistakes,st.mistakes===1?'miss':'misses']]}
  return `<div class="tres" role="dialog" aria-label="Results"><div class="tresb"><div class="seal-sm">${SEAL(46)}</div><h3>${esc(title)}</h3><dl>${lines.map(([v,l])=>`<div><dd>${esc(String(v))}</dd><dt>${esc(l)}</dt></div>`).join('')}</dl>
   ${best&&st.mode!=='sort'?`<p class="mute">Best on this deck: ${fmtT(best.ms)}${best.moves?`, ${plural(best.moves,'move')}`:''}${st.newBest?' (new best)':''}</p>`:''}
   <div class="acts c"><button class="btn pri" data-act="tdeal">${IC.lib} Deal again</button>${st.mode==='sort'&&(st.piles||{}).no&&st.piles.no.length?`<button class="btn" data-act="tpile" data-v="again">Deal the ${st.piles.no.length} I didn’t know</button>`:''}<button class="btn ghost" data-act="tpicker">Change deck or game</button></div></div></div>`}
function pilesHTML(){const p=TB.piles||{};const P=[['deck','牌堆','Deck'],['no','不会','Don’t know'],['half','半会','Not sure'],['yes','会了','Know it']];
  return P.map(([k,z,en])=>{const ids=p[k]||[];const n=ids.length;return `<div class="tp tp-${k}"><p><span class="zh">${z}</span> ${en} <b>${n}</b></p>${k==='no'&&n?`<div class="acts"><button class="btn sm" data-act="tpile" data-v="review">${IC.clock} Review today</button><button class="btn sm ghost" data-act="tpile" data-v="star">${IC.star} Star</button><button class="btn sm ghost" data-act="tpile" data-v="again">Deal these again</button></div>`:''}
   ${k==='half'&&n?`<div class="acts"><button class="btn sm ghost" data-act="tpile" data-v="drill">${IC.practice} Quiz these</button></div>`:''}${k!=='deck'&&n?`<p class="tids zh">${ids.slice(0,24).map(esc).join(' ')}${n>24?' …':''}</p>`:''}</div>`}).join('')+((p.loose||[]).length?`<div class="tp"><p>On the felt <b>${p.loose.length}</b></p></div>`:'')}
function bestKey(){return [TB.mode,TB.deck,TB.grp,TB.mode==='pairs'?TB.pair+TB.pairs:TB.mode==='find'?TB.prompt+TB.rounds:TB.by+TB.n,S.set.tr].join('|')}
function hudRefresh(){const st=$('#tstage');if(!st)return;st.querySelectorAll('.thud,.tprompt,.tlast,.tres').forEach(e=>e.remove());st.insertAdjacentHTML('beforeend',hudHTML());if(TB.mode==='sort'){const p=$('#tpiles');if(p)p.innerHTML=pilesHTML()}}
function loadTable(){if(window.Table3D)return Promise.resolve(window.Table3D);if(TB.loaded)return TB.loaded;
  return TB.loaded=new Promise((ok,bad)=>{const s=document.createElement('script');s.src='js/table3d.js';s.onload=()=>window.Table3D?ok(window.Table3D):bad(new Error('missing'));s.onerror=()=>{TB.loaded=null;bad(new Error('load'))};document.head.appendChild(s)})}
async function tableFonts(list){const z=uniq(list.flatMap(c=>[c.s,...c.k.map(k=>k.s),c.x].join('').split(''))).join('')+'繁體名动形副代数量介连助专字牌堆配对得分其他声轻一二三四五六第';const t=uniq(list.flatMap(c=>c.t)).join('')+'繁體';
  try{await Promise.all([document.fonts.load('228px "Kai SC"',z),document.fonts.load('40px "Kai TC"',t),document.fonts.load('600 31px "Literata"','Aa'),document.fonts.load('italic 17px "Literata"','Aa'),document.fonts.load('17px "Literata"','Aa'),
    document.fonts.load('600 44px "IBM Plex Sans"','Aā'),document.fonts.load('500 17px "IBM Plex Sans"','A'),document.fonts.load('400 19px "IBM Plex Sans"','A')])}catch(e){}}
function tableAfter(){const host=$('#tstage');if(!host)return;
  loadTable().then(async T3=>{if(ROUTE.v!=='table'||!document.body.contains(host))return;
    if(!T3.supported()){TB.failed='This table needs WebGL, which this browser has turned off. Every other part of the trainer works without it.';const m=host.querySelector('.tmsg');if(m)m.textContent=TB.failed;return}
    const m=host.querySelector('.tmsg');if(m)m.remove();
    T3.mount(host,{onState:st=>{if(st.summary&&!st.done)return;const prev=TB.st;TB.st={...(prev&&prev.mode===st.mode?prev:{}),...st};if(st.piles)TB.piles=st.piles;if(st.done&&!(prev&&prev.done))recordBest();hudRefresh();tickTimer()},
      onSay:(c,reveal)=>{if(S.set.sound)say(spText(BY[c.s]||{s:c.s,t:c.t},S.set.tr),S.set.tr,true)},
      onFlip:(c,back)=>{if(back&&S.set.auto&&TB.mode==='sort')say(spText(BY[c.s],S.set.tr),S.set.tr,true)},onPeek:(c,back)=>{if(back&&S.set.auto&&TB.mode==='sort')say(spText(BY[c.s],S.set.tr),S.set.tr,true)}});
    if(!T3.count()&&!TB.started)tableDeal()}).catch(()=>{const m=host.querySelector('.tmsg');if(m)m.textContent='The table could not load. Reload the page to try again.'})}
function tickTimer(){clearInterval(TB.timer);if(!TB.st||TB.st.done)return;TB.timer=setInterval(()=>{const e=$('#htime');if(!e||ROUTE.v!=='table'||!TB.st||TB.st.done){clearInterval(TB.timer);return}e.textContent=fmtT(Date.now()-TB.st.t0)},500)}
function recordBest(){const st=TB.st;if(!st||st.mode==='sort')return;const ms=(st.t1||Date.now())-st.t0,key=bestKey();S.tbest=S.tbest||{};const b=S.tbest[key];
  const better=!b||(st.mode==='pairs'?(st.moves<b.moves||(st.moves===b.moves&&ms<b.ms)):(st.mistakes<(b.miss??99)||(st.mistakes===(b.miss??99)&&ms<b.ms)));
  if(better&&st.score>=st.total){S.tbest[key]={ms,moves:st.moves,miss:st.mistakes,d:today()};st.newBest=!!b;save()}logAns(S.set.tr,true,Math.round(ms/1000),'drill')}
async function tableDeal(){const T3=window.Table3D;if(!T3)return;let list=deckCards();
  const need=TB.mode==='pairs'?Math.min(TB.pairs,portraitStage()?8:12):TB.mode==='find'?Math.max(TB.rounds,12):TB.n;
  if(TB.mode==='pairs'&&TB.pair==='trad')list=list.filter(c=>c.t.length);
  if(list.length<(TB.mode==='pairs'||TB.mode==='find'?4:1)){toast(TB.mode==='pairs'&&TB.pair==='trad'?'Too few characters in this deck have a different traditional form. Choose another deck or match with meaning.':'This deck has too few characters for that game. Choose a bigger deck.');return}
  list=TB.deck==='new'?list.slice(0,need):shuffle(list.slice()).slice(0,need);if(TB.mode==='pairs')list=uniqBy(list,TB.pair);
  TB.started=true;TB.st=null;TB.showPicker=false;hudRefresh();await tableFonts(list);
  T3.start(TB.mode,list.map(cardData),{face:TB.face,by:TB.by,pair:TB.pair,prompt:TB.prompt,rounds:TB.rounds,tr:S.set.tr,style:deckStyle(),sound:S.set.sound})}
/* in Pairs the two faces must not be confusable: drop cards whose meaning or reading repeats */
function uniqBy(list,pair){const seen=new Set();return list.filter(c=>{const k=pair==='pinyin'?(S.set.tr==='c'?c.jp:c.py):pair==='trad'?c.t[0]:gloss1(c);if(seen.has(k))return false;seen.add(k);return true})}
function portraitStage(){const s=$('#tstage');return s?s.clientWidth/s.clientHeight<1.05:false}
function tablePile(v){const ids=((TB.piles||{}).no||[]).slice(),tr=S.set.tr;
  if(v==='review'){let n=0;for(const id of ids){const x=S.p[tr][id];if(x&&x.st===2&&x.due>Date.now()){S.p[tr][id]={...x,due:Date.now()};n++}}save();toast(n?`${plural(n,'character')} added to today’s reviews`:'Those are new, already due or still in learning.')}
  else if(v==='star'){ids.forEach(i=>S.star[i]=1);save();toast(`${plural(ids.length,'character')} starred`)}
  else if(v==='again'){TB.lastNo=ids;TB.deck='again';TB.mode='sort';render();setTimeout(tableDeal,60)}
  else if(v==='drill'){startDrillIds(((TB.piles||{}).half||[]).slice())}}
function startDrillIds(ids){const tr=S.set.tr;const L=ids.map(s=>BY[s]).filter(Boolean);if(!L.length)return;const n=Math.max(L.length,Math.min(20,L.length*2));const pickN=[];while(pickN.length<n)pickN.push(...shuffle(L.slice()));
  DR={kind:'mix',pool:'',qs:pickN.slice(0,n).map(c=>makeQ(c,tr,'mix')),i:0,ans:null,t0:Date.now(),ts:Date.now(),ok:0,wrong:[],tr,timed:false,miss:0,typed:'',fb:null};go('drill')}
function tableFull(on){TB.full=on==null?!TB.full:on;const s=$('#tstage');if(s)s.classList.toggle('full',TB.full);document.body.classList.toggle('tfull',TB.full);hudRefresh();setTimeout(()=>window.Table3D&&window.Table3D.resetView(),60)}
