'use strict';
/* Hanzi 714 — writing studio and printable practice sheets */

let WS={mode:'anim',trad:false,step:0,res:'',set:'today'};
function wsChar(){const id=ROUTE.a&&BY[ROUTE.a]?ROUTE.a:(CARDS.find(c=>S.p[S.set.tr][c.s]&&isLearn(S.p[S.set.tr][c.s]))||CARDS[0]).s;return BY[id]}
function wsSets(){const P=S.p[S.set.tr],d0=dayStart();return{
  today:['Learned today',CARDS.filter(c=>P[c.s]&&(P[c.s].r||0)<=3&&(P[c.s].last||0)>=d0-DAY*0.5||(P[c.s]&&isLearn(P[c.s])))],
  star:['Starred',CARDS.filter(c=>S.star[c.s])],
  slip:['Slipping',CARDS.filter(c=>P[c.s]&&(P[c.s].leech||(P[c.s].l||0)>=2))],
  dense:['Most strokes',CARDS.slice().sort((a,b)=>b.st-a.st).slice(0,40)],
  trad:['Traditional differs',CARDS.filter(c=>c.t.length)]}}
function viewWrite(){const c=wsChar(),tr=S.set.tr,hasT=c.t.length>0,ch=WS.trad&&hasT?c.t[0]:c.s,sets=wsSets(),cur=sets[WS.set]||sets.today;
  const modes=[['anim','Watch',IC.play],['trace','Trace',IC.write],['quiz','From memory',IC.eye],['step','Stroke by stroke',IC.next]];
  return `<div class="page write"><header class="ph"><h1>Writing</h1><p class="lede">Watch the brush, trace it, then write from memory. The strokes follow the same Kai hand as the book.</p></header>
   <div class="wgrid"><div class="wmain">
     <div class="wtop"><div class="wpick">${IC.search}<input id="wq" type="search" placeholder="Character or pinyin" aria-label="Choose a character" autocomplete="off" spellcheck="false"></div>
       <div class="seg" role="group" aria-label="Mode">${modes.map(([k,l,i])=>`<button data-act="wmode" data-v="${k}" aria-pressed="${WS.mode===k}">${i}<span>${l}</span></button>`).join('')}</div></div>
     <div class="wstage"><div class="sq huge ${WS.trad&&hasT?'tc':'sc'}"><svg class="g" viewBox="0 0 1024 1024" aria-hidden="true">${gridSVG()}</svg>
       ${WS.mode==='step'?`<div class="stepv" data-step="${esc(ch)}"></div>`:`<div class="hw" data-hw="${esc(ch)}" data-mode="${WS.mode}" data-auto="${WS.mode==='anim'?1:0}"></div>`}</div>
       <p class="wres" id="wres" aria-live="polite">${esc(WS.res)}</p>
       <div class="acts c">${WS.mode==='anim'?`<button class="btn" data-act="animate">${IC.play} Play again</button>`:WS.mode==='step'?`<button class="btn" data-act="wstep" data-v="-1">${IC.back} Back</button><span class="stepn" id="stepn"></span><button class="btn" data-act="wstep" data-v="1">Next ${IC.next}</button>`:`<button class="btn" data-act="wreset">${IC.undo} Start again</button><button class="btn ghost" data-act="dhint">${IC.bulb} Hint</button>`}
       ${hasT?`<button class="btn ghost" data-act="wtrad" aria-pressed="${WS.trad}"><span class="${WS.trad?'zh':'zt'}">${esc(WS.trad?c.s:c.t[0])}</span> ${WS.trad?'Simplified':'Traditional'}</button>`:''}</div>
       <div class="wopts"><div class="seg sm" role="group" aria-label="Grid">${[['tian','田'],['mi','米'],['jiu','九宫'],['none','None']].map(([k,l])=>`<button data-act="grid" data-v="${k}" aria-pressed="${S.set.grid===k}"><span class="${k==='none'?'':'zh'}">${l}</span></button>`).join('')}</div>
         <label class="rng">Speed <input type="range" min="0.4" max="2.4" step="0.2" value="${S.set.speed||1}" data-set="speed" aria-label="Animation speed"></label></div></div></div>
     <div class="wside">${headHTML(c,tr,{mode:WS.trad?'trad':'simp'}).replace('class="face"','class="face sm"')}${framesBox(c)}${partsHTML(c)}</div></div>
   <section class="wsets"><div class="wsh"><h2>Practise a set</h2><div class="chips">${Object.entries(sets).map(([k,[l,L]])=>`<button class="chip" data-act="wset" data-v="${k}" aria-pressed="${WS.set===k}">${esc(l)} <small>${L.length}</small></button>`).join('')}</div></div>
     <div class="ccs">${cur[1].length?cur[1].slice(0,60).map(d=>chipC(d.s)).join(''):'<p class="mute">Nothing here yet.</p>'}</div>
     <div class="acts"><button class="btn" data-act="printsheet" data-v="one">${IC.print} Print a sheet for ${esc(ch)}</button>${cur[1].length?`<button class="btn ghost" data-act="printsheet" data-v="set">${IC.print} Print a sheet for this set (${Math.min(cur[1].length,30)})</button>`:''}<button class="btn ghost" data-act="drill" data-v="write">${IC.practice} Writing drill</button></div></section></div>`}
function writeAfter(){const el=$('[data-step]');if(el)drawStep();const q=$('#wq');if(q)q.addEventListener('keydown',e=>{if(e.key!=='Enter')return;const v=q.value.trim();if(!v)return;
    const z=[...v].find(ch=>BY[ch]||CARDS.some(c=>c.t.includes(ch)));if(z){const s=BY[z]?z:CARDS.find(c=>c.t.includes(z)).s;WS.res='';go('write',s);return}
    const n=norm(v);const hit=CARDS.find(c=>norm(c.py).split('/').includes(n))||CARDS.find(c=>norm(c.py).startsWith(n))||CARDS.find(c=>c.g.toLowerCase().includes(v.toLowerCase()));if(hit){WS.res='';go('write',hit.s)}else toast('No character matches that.')})}
function drawStep(){const el=$('[data-step]');if(!el)return;const ch=el.dataset.step;strokeData(ch).then(d=>{const n=d.s.length;WS.step=clamp(WS.step,0,n);let p='';
  for(let j=0;j<n;j++){const col=j<WS.step-1?'var(--ink)':j===WS.step-1?'var(--zhu)':'var(--faint2)';p+=`<path d="${d.s[j]}" style="fill:${col}"/>`}
  el.innerHTML=`<svg viewBox="0 0 1024 1024" role="img" aria-label="${esc(ch)}, stroke ${WS.step} of ${n}"><g transform="translate(0,900) scale(1,-1)">${p}</g></svg>`;const sn=$('#stepn');if(sn)sn.textContent=`${WS.step} of ${n}`}).catch(()=>{el.innerHTML=`<b class="zh">${esc(ch)}</b>`})}
function quizDoneWrite(m){WS.res=m===0?'Perfect: no mistakes.':`Done with ${plural(m,'mistake')}. Try once more from memory.`;const r=$('#wres');if(r)r.textContent=WS.res;logAns(S.set.tr,m<=2,0,'drill');save()}
function printSheet(list){const rows=list.slice(0,30).map(c=>{const ch=WS.trad&&c.t.length?c.t[0]:c.s;const cls=WS.trad&&c.t.length?'zt':'zh';
    return `<div class="prow"><div class="pcap"><b class="${cls}">${esc(ch)}</b><span>${esc(mainR(c,'m'))}</span><small>${esc(gloss1(c))}</small></div><div class="pcells">${Array.from({length:10},(_,k)=>`<span class="pcell ${k===0?'solid':k<4?'trace':''}"><b class="${cls}">${k<4?esc(ch):''}</b></span>`).join('')}</div></div>`}).join('');
  let p=$('#print');if(!p){p=document.createElement('div');p.id='print';document.body.appendChild(p)}
  p.innerHTML=`<header><b>Hanzi 714</b> practice sheet <span>${new Date().toLocaleDateString()}</span></header>${rows}`;document.body.classList.add('printing');
  const done=()=>{document.body.classList.remove('printing')};window.addEventListener('afterprint',done,{once:true});
  const pr=DESK&&DESK.window?DESK.window.print().catch(()=>{try{window.print()}catch(e){toast('Printing is blocked here. Open the app in its own window to print.')}}):Promise.resolve().then(()=>{try{window.print()}catch(e){toast('Printing is blocked here. Open the app in its own window to print.')}});
  pr.finally?pr.finally(()=>setTimeout(done,500)):setTimeout(done,1500)}
