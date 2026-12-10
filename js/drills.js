'use strict';
/* Hanzi 714 — practice drills */

const DRILLS=[
 ['Characters',[
  ['mix','Quick quiz','Reading, meaning, character and listening, mixed','char'],
  ['write','Write from memory','Meaning and sound in, character out, stroke by stroke','char'],
  ['typed','Type the reading','Type pinyin or Jyutping with the tone','char'],
  ['tone','Tones','Pick the tone of each character','char'],
  ['listen','Listening','Hear it, pick the character','char'],
  ['cloze','Sentences','Fill the gap in each example sentence','char'],
  ['trad','Simplified and traditional','Match each form to the other','char'],
  ['radical','Radicals','Which radical does it file under?','char'],
  ['poly','Readings in context','Characters with more than one reading','poly'],
  ['weak','Weak spots','Your lowest recall and most-forgotten characters','char']]],
 ['Grammar',[
  ['errors','Common errors','Pick the correct sentence, then read the rule','g'],
  ['vtype','Verb types','Classify each verb by type','g'],
  ['measure','Measure words','The classifier that fits the noun','g'],
  ['sandhi','一 and 不','Tone changes in real words','g'],
  ['register','Register','Literary, formal or colloquial?','g'],
  ['sent','Sentence workshop','Write your own sentence; Claude corrects it','ai']]],
 ['Classical and academic',[
  ['classical','Classical function words','之, 乎, 者, 也 and the rest','g'],
  ['academic','Academic phrases','The language of articles and theses','g'],
  ['kangxi','Kangxi radicals','All 214, by meaning','g'],
  ['punct','Punctuation','Names and uses of the marks','g'],
  ['dyn','Dynasties','Which came first?','g']]]];
const DNAME={};DRILLS.forEach(([,L])=>L.forEach(d=>DNAME[d[0]]=d[1]));
let DR=null,DOPT={pool:'',n:20,speed:false};
function poolCards(pool){const tr=S.set.tr,P=S.p[tr],now=Date.now();pool=pool||DOPT.pool||S.set.pool;let L=CARDS.filter(c=>!S.sus[c.s]);
  if(pool==='started'){const s=L.filter(c=>P[c.s]);if(s.length>=8)L=s}
  else if(pool==='star')L=L.filter(c=>S.star[c.s]);else if(pool==='slipped')L=(SES&&SES.slipped||[]).map(i=>BY[i]);
  else if(pool==='today'){const d0=dayStart();L=L.filter(c=>P[c.s]&&(P[c.s].last>=d0||(isLearn(P[c.s]))))}
  else if(pool.startsWith('pos:'))L=L.filter(c=>c.p===pool.slice(4));else if(pool.startsWith('grp:')){const[p,g]=pool.slice(4).split('|');L=L.filter(c=>c.p===p&&c.sc===g)}
  return L}
function similar(c,n,pool){const P=pool||CARDS;const near=CARDS.filter(d=>d.s!==c.s&&(d.rad===c.rad||(d.cp||[]).some(p=>(c.cp||[]).some(q=>q.c===p.c))));
  return shuffle(near).concat(shuffle(P.filter(d=>d.s!==c.s&&d.p===c.p))).concat(shuffle(CARDS.slice())).filter((d,k,a)=>d.s!==c.s&&a.findIndex(e=>e.s===d.s)===k).slice(0,n)}
function pickK(pool,n,excl,kf){const out=[],seen=new Set(excl);for(const d of shuffle(pool.slice())){const k=kf(d);if(!k||seen.has(k))continue;seen.add(k);out.push(k);if(out.length>=n)break}return out}
const mcq=(q,right,wrong,o={})=>{const opts=shuffle([{h:right,ok:true},...wrong.slice(0,o.n||3).map(h=>({h,ok:false}))]);return{...o,q,opts,k:opts.findIndex(x=>x.ok)}};
const pyH=p=>`<span class="m${S.set.tone?mTone(p):0}">${esc(p)}</span>`;
const rdH=(r,tr)=>tr==='m'?pyH(r):`<span class="c${S.set.tone?cTone(r):0}">${esc(r)}</span>`;
const zhO=(s,trad)=>`<b class="${trad?'zt':'zh'} oz">${esc(s)}</b>`;
function charEx(c,tr){return `<div class="exs"><b class="zh">${esc(c.s)}</b>${c.t.length?`<b class="zt">${esc(c.t.join(' '))}</b>`:''}<span>${rd(c,tr)}</span><span>${esc(c.g)}</span><button class="lnkb" data-act="char" data-id="${esc(c.s)}">Open entry</button></div>`}
function makeQ(c,tr,kind){const ex=charEx(c,tr),base={id:c.s,ex,say:spText(c,tr)};
  let types={mix:['read','read','mean','char','char'].concat(c.t.length?['trad']:[]).concat(canHear(tr)?['listen']:[]),tone:['tone'],listen:['listen'],cloze:['cloze'],trad:['trad','simp'],radical:['radical'],weak:['read','mean','char','cloze'],measure:['cloze'],poly:['poly'],typed:['typed'],write:['write']}[kind]||['read'];
  if(!c.t.length)types=types.filter(t=>t!=='trad'&&t!=='simp');if(!types.length)types=['read'];
  const t=pick(types),R0=mainR(c,tr);
  if(t==='read'){const sib=tr==='m'?pyVars(R0):jpVars(R0);const others=pickK(similar(c,12),6,[R0,...sib],d=>mainR(d,tr));const w=shuffle(sib).slice(0,2).concat(others).filter(x=>x!==R0);
    return{...base,t,...mcq(`<div class="qz">${zhO(c.s)}</div><p class="qp">Which reading?</p>`,rdH(R0,tr),uniq(w).map(x=>rdH(x,tr)))}}
  if(t==='mean')return{...base,t,...mcq(`<div class="qz">${zhO(c.s)}</div><p class="qp">What does it mean?</p>`,esc(c.g),pickK(similar(c,14).filter(d=>d.p===c.p).concat(similar(c,10)),3,[c.g],d=>d.g).map(esc),{wide:true})};
  if(t==='char')return{...base,t,...mcq(`<p class="qmean">${esc(c.g)}</p><p class="qp">${rd(c,tr)}</p>`,zhO(c.s),similar(c,3).map(d=>zhO(d.s)))};
  if(t==='trad')return{...base,t,...mcq(`<div class="qz">${zhO(c.s)}</div><p class="qp">Its traditional form?</p>`,zhO(c.t[0],1),uniq(similar(c,20).filter(d=>d.t.length).map(d=>d.t[0]).concat(c.t.slice(1))).filter(x=>x!==c.t[0]).slice(0,3).map(x=>zhO(x,1)))};
  if(t==='simp')return{...base,t,...mcq(`<div class="qz">${zhO(c.t[0],1)}</div><p class="qp">Its simplified form?</p>`,zhO(c.s),similar(c,3).map(d=>zhO(d.s)))};
  if(t==='listen')return{...base,t,listen:true,...mcq(`<button class="bigspk" data-act="replay" aria-label="Play again (R)">${IC.spk}</button><p class="qp">Which character did you hear?</p>`,zhO(c.s),similar(c,8).filter(d=>mainR(d,tr)!==R0).slice(0,3).map(d=>zhO(d.s)))};
  if(t==='cloze'){const blank=c.x.split(c.s).join('<span class="gap">＿</span>');const pool=kind==='measure'?CARDS.filter(d=>d.p==='M'):similar(c,12).filter(d=>!c.x.includes(d.s));
    return{...base,t,...mcq(`<p class="qcl zh">${blank}</p><p class="qp">${esc(c.xe)}</p>`,zhO(c.s),pickK(pool.filter(d=>d.s!==c.s&&!c.x.includes(d.s)),3,[c.s],d=>d.s).map(s=>zhO(s)))}}
  if(t==='radical'){const rads=uniq(CARDS.map(d=>d.rad));return{...base,t,...mcq(`<div class="qz">${zhO(c.s)}</div><p class="qp">Which radical does it file under?</p>`,zhO(c.rad),shuffle(rads.filter(r=>r!==c.rad&&!c.s.includes(r))).slice(0,3).map(r=>zhO(r)),{ex:ex+`<p class="mute">Radical ${esc(c.rad)}, ${plural(c.rs,'stroke')}${c.rt?`; in traditional dictionaries ${esc(c.rt)}`:''}.</p>`})}}
  if(t==='tone'){const nT=tr==='m'?5:6,own=tr==='m'?mTone(R0):cTone(R0);const b=tr==='m'?bare(R0):R0.replace(/\d/,'');
    const opts=[];for(let k=1;k<=nT;k++)opts.push({h:tr==='m'?`<span class="m${k}">${esc(k<5?markSyl(b+k):b)}</span><small>${k<5?'tone '+k:'neutral'}</small>`:`<span class="c${k}">${esc(b+k)}</span>`,ok:k===own});
    return{...base,t,q:`<div class="qz">${zhO(c.s)}</div><p class="qp">Which tone? <span class="mute">${esc(tr==='m'?b:b)}</span></p>`,opts,k:opts.findIndex(o=>o.ok),tones:true}}
  if(t==='poly'){const pp=(c.pp||[]).filter(p=>p[1]);const p=pick(pp),reads=allR(c,'m');const o=reads.map(r=>({h:pyH(r),ok:r===p[1]}));
    return{...base,t,q:`<p class="qcl zh">${hl(p[0],c.s)}</p><p class="qp">How is <b class="zh">${esc(c.s)}</b> read here? <span class="mute">${esc(p[2])}</span></p>`,opts:(()=>{shuffle(o);return o})(),get k(){return this.opts.findIndex(x=>x.ok)}}}
  if(t==='typed')return{...base,t,typed:true,q:`<div class="qz">${zhO(c.s)}</div><p class="qp">Type the ${tr==='m'?'pinyin with its tone (hao3 or hǎo)':'Jyutping with its tone (hou2)'}</p>`,want:allR(c,tr)};
  if(t==='write'){const ch=c.s;return{...base,t,write:true,q:`<p class="qmean">${esc(c.g)}</p><p class="qp">${rd(c,tr)} ${spk(spText(c,tr),tr,'Play')}</p>`,ch}}
  return makeQ(c,tr,'mix')}
function gramQs(kind,n,pool){const out=[];
  if(kind==='errors'){let items=[];REF.errors.forEach((e,k)=>{if(pool&&pool.startsWith('cat:')&&+pool.slice(4)!==k)return;e.items.forEach(it=>items.push({...it,cat:e.cat}))});
    for(const it of shuffle(items).slice(0,n)){const o=shuffle([{h:`<span class="zh">${esc(it.r)}</span>`,ok:true},{h:`<span class="zh">${esc(it.w)}</span>`,ok:false}]);
      out.push({t:'err',q:`<p class="qp">${esc(it.cat)}</p><p class="qmean">${esc(it.en)}</p><p class="qp">Which sentence is correct?</p>`,opts:o,k:o.findIndex(x=>x.ok),wide:true,say:it.r,ex:`<div class="erri"><p class="why">${zhNote(it.why)}</p><p class="ew"><span class="mk x">✗</span><span class="zh">${esc(it.w)}</span></p><p class="er"><span class="mk o">✓</span><span class="zh">${esc(it.r)}</span></p><p class="rp">${esc(it.rp)}</p></div>`})}}
  if(kind==='vtype'){const vs=CARDS.filter(c=>c.p==='V'&&c.vt);const names=uniq(vs.map(c=>c.vt));
    for(const c of shuffle(vs).slice(0,n)){const v=REF.vtypes[c.sc];out.push({id:c.s,say:c.s,...mcq(`<div class="qz">${zhO(c.s)}</div><p class="qp">${rd(c,S.set.tr)} · ${esc(gloss1(c))}</p><p class="qp">Which type of verb?</p>`,esc(c.vt),shuffle(names.filter(x=>x!==c.vt)).map(esc),{wide:true,ex:`${charEx(c,S.set.tr)}${v?`<p>${zhNote(v.what)}</p>`:''}${c.vn?`<p class="mute">${esc(c.vn)}</p>`:''}<p><a href="${hashFor('read','vt-'+c.sc)}">Read about ${esc(v?v.name:c.vt)}</a></p>`})})}}
  if(kind==='sandhi'){for(const it of shuffle(REF.sandhi.slice()).slice(0,n)){const ch=it.c,opts=ch==='一'?['yī','yí','yì']:['bù','bú'];const w=[...it.w];w[it.i]=`<em>${ch}</em>`;
      const o=opts.map(r=>({h:pyH(r),ok:r===it.a}));out.push({t:'sandhi',q:`<p class="qcl zh">${w.join('')}</p><p class="qp">${esc(it.e)}</p><p class="qp">How is <b class="zh">${ch}</b> pronounced here?</p>`,opts:o,k:o.findIndex(x=>x.ok),say:it.w,ex:`<p>${esc(it.why[0].toUpperCase()+it.why.slice(1))}.</p>`})}}
  if(kind==='register'){const rs=CARDS.filter(c=>c.rg);for(const c of shuffle(rs).slice(0,n)){const o=['lit','fml','coll'].map(r=>({h:esc(REGN[r]),ok:r===c.rg}));out.push({id:c.s,say:c.s,t:'reg',q:`<div class="qz">${zhO(c.s)}</div><p class="qp">${rd(c,S.set.tr)} · ${esc(gloss1(c))}</p><p class="qp">Which register?</p>`,opts:o,k:o.findIndex(x=>x.ok),ex:charEx(c,S.set.tr)})}}
  if(kind==='classical'){const L=REF.classical;for(const r of shuffle(L.slice()).slice(0,n)){const rev=Math.random()<.4;
      out.push(rev?{t:'cl',say:r.ex,...mcq(`<p class="qcl zh">${esc(r.ex)}</p><p class="qp">${esc(r.en)}</p><p class="qp">Which function word is used here in this sense: ${zhNote(r.f.split(';')[0])}?</p>`,zhO(r.w),pickK(L,3,[r.w],x=>x.w).filter(w=>!r.ex.includes(w)).map(w=>zhO(w)),{ex:`<p><b class="zh">${esc(r.w)}</b> ${zhNote(r.f)}</p><p class="zh">${esc(r.ex)}</p><p class="mute">${esc(r.en)}${r.src?' ('+esc(r.src)+')':''}</p>`})}:
        {t:'cl',say:r.w,...mcq(`<div class="qz">${zhO(r.w)}</div><p class="qp">What are its functions?</p>`,zhNote(r.f),pickK(L,3,[r.f],x=>x.f).map(zhNote),{wide:true,ex:`<p class="zh">${esc(r.ex)}</p><p class="mute">${esc(r.en)}${r.src?' ('+esc(r.src)+')':''}</p>`})})}}
  if(kind==='academic'){const L=[];REF.academic.forEach(g=>g.items.forEach(i=>L.push({...i,g:g.g})));for(const i of shuffle(L).slice(0,n))out.push({t:'ac',say:i.s,...mcq(`<p class="qcl zh">${esc(i.s)}</p><p class="qp">${esc(i.p)}</p>`,esc(i.e),pickK(L,3,[i.e],x=>x.e).map(esc),{wide:true,ex:`<p>${esc(i.g)}: <span class="zh">${esc(i.s)}</span> ${esc(i.e)}</p>`})})}
  if(kind==='kangxi'){const L=REF.kangxi;for(const r of shuffle(L.slice()).slice(0,n)){const rev=Math.random()<.35;
      out.push(rev?{t:'kx',...mcq(`<p class="qmean">${esc(r.en)}</p><p class="qp">Radical ${r.n}, ${plural(r.st,'stroke')}</p>`,zhO(r.c,1),pickK(L.filter(x=>Math.abs(x.st-r.st)<=1),3,[r.c],x=>x.c).map(c=>zhO(c,1)),{ex:`<p><b class="zt">${esc(r.c)}</b> ${r.v?`<span class="zt mute">${esc(r.v)}</span> `:''}${r.s?`<span class="zh">${esc(r.s)}</span> `:''}${esc(r.py)}, ${esc(r.en)}</p>`})}:
        {t:'kx',...mcq(`<div class="qz">${zhO(r.c,1)}${r.s?zhO(r.s):''}</div><p class="qp">Radical ${r.n}: what does it mean?</p>`,esc(r.en),pickK(L,3,[r.en],x=>x.en).map(esc),{ex:`<p>${esc(r.py)}, ${esc(r.en)}. ${(RADX[r.c]||[]).length?`In this list: ${(RADX[r.c]||[]).slice(0,12).map(s=>`<span class="zh">${esc(s)}</span>`).join(' ')}`:''}</p>`})})}}
  if(kind==='punct'){const L=REF.punct;for(const p of shuffle(L.slice()).slice(0,n))out.push({t:'pu',say:p[1],...mcq(`<div class="qz pm">${zhO(p[0])}</div><p class="qp">What is this mark called and what does it do?</p>`,`<span class="zh">${esc(p[1])}</span> ${esc(p[3].split(';')[0])}`,pickK(L,3,[p[1]],x=>x[1]).map(n=>{const x=L.find(y=>y[1]===n);return `<span class="zh">${esc(x[1])}</span> ${esc(x[3].split(';')[0])}`}),{wide:true,ex:`<p><span class="zh">${esc(p[1])}</span> ${esc(p[2])}: ${zhNote(p[3])}</p>`})})}
  if(kind==='dyn'){const L=REF.dynasties.filter(d=>!d.sub);for(let k=0;k<n;k++){const[a,b]=shuffle(L.map((d,i)=>[d,i])).slice(0,2);const o=shuffle([a,b]).map(([d,i])=>({h:`<b class="zh">${esc(d.n)}</b> <span>${esc(d.p)}</span>`,ok:i===Math.min(a[1],b[1])}));
      out.push({t:'dy',say:a[0].n,q:`<p class="qp">Which came first?</p>`,opts:o,k:o.findIndex(x=>x.ok),wide:true,ex:`<p><b class="zh">${esc(a[0].n)}</b> ${esc(a[0].d)}</p><p><b class="zh">${esc(b[0].n)}</b> ${esc(b[0].d)}</p>`})}}
  return out}
function startDrill(kind,pool){closeSheet(true);const tr=S.set.tr,n=DOPT.n||20;pool=pool||'';let qs=[];
  if(['errors','vtype','sandhi','register','classical','academic','kangxi','punct','dyn'].includes(kind)){if(!REF){toast('The grammar data is still loading.');return}qs=gramQs(kind,n,pool)}
  else if(kind==='sent'){if(!AI){toast('The sentence workshop needs Claude, which is not available here.');return}let L=poolCards(pool);if(L.length<3)L=CARDS;qs=shuffle(L.slice()).slice(0,Math.min(n,8)).map(c=>({t:'sent',id:c.s,sent:true}))}
  else{let L=poolCards(pool);
    if(kind==='weak'){const P=S.p[tr],now=Date.now();L=CARDS.filter(c=>P[c.s]&&!S.sus[c.s]).sort((a,b)=>((P[b.s].leech?1:0)-(P[a.s].leech?1:0))||((R(P[a.s],now)??0)-(R(P[b.s],now)??0))).slice(0,20);if(L.length<4){toast('Study a few characters first; weak spots come from your reviews.');return}}
    if(kind==='poly')L=CARDS.filter(c=>c.pp&&c.py.includes(' / ')&&c.pp.length);if(kind==='measure')L=CARDS.filter(c=>c.p==='M');
    if(kind==='listen'&&!canHear(tr)){toast(S.set.sound?`Listening needs a ${TR[tr].name} voice on this device.`:'Turn sound on to practise listening.');return}
    if(kind==='write'&&!HW()){toast('The writing pad could not load here.');return}
    if(!L.length){toast('No characters in that set yet.');return}
    const pickN=shuffle(L.slice());while(pickN.length<n&&L.length)pickN.push(...shuffle(L.slice()));qs=pickN.slice(0,kind==='write'?Math.min(n,12):n).map(c=>makeQ(c,tr,kind))}
  if(!qs.length){toast('Nothing to practise in that set.');return}
  DR={kind,pool,qs,i:0,ans:null,t0:Date.now(),ts:Date.now(),ok:0,wrong:[],tr,timed:DOPT.speed&&!['write','sent','typed'].includes(kind),miss:0,typed:'',fb:null};
  if(DR.timed)DR.deadline=Date.now()+60000;go('drill')}
function endDrill(){if(DR){clearInterval(DR.tick);DR.t1=DR.t1||Date.now()}hush()}
function viewPractice(){const pools=[['started','Started characters'],['all','All 714'],['star',`Starred (${Object.keys(S.star).length})`],...Object.entries(POSN).map(([k,v])=>['pos:'+k,v])];
  return `<div class="page prac"><header class="ph"><h1>Practice</h1><p class="lede">Drills for recall, writing, tones and grammar. They never change your review schedule; misses can be sent to review afterwards.</p></header>
   <div class="popts"><label class="fsel"><span>Characters from</span><select data-dopt="pool">${pools.map(([v,l])=>`<option value="${v}"${(DOPT.pool||S.set.pool)===v?' selected':''}>${esc(l)}</option>`).join('')}</select></label>
    <div class="seg sm" role="group" aria-label="Questions">${[10,20,40].map(n=>`<button data-act="dn" data-v="${n}" aria-pressed="${DOPT.n===n}">${n}</button>`).join('')}</div>
    <button class="chip" data-act="dspeed" aria-pressed="${DOPT.speed}">${IC.clock} Speed round, 60 seconds</button></div>
   <a class="dtable" href="#/table"><span class="dtc" aria-hidden="true"><i class="zh">字</i><i class="zh">书</i><i class="zh">学</i></span><span><b>Card table</b><small>3D cards with light, shadow and gravity. Four games, Sort, Classify, Pairs and Find, with a deck for each part of speech.</small></span>${IC.next}</a>
   <a class="dtable sdban" href="#/tones"><span class="dtc" aria-hidden="true"><i class="zh">变</i><i class="zh">调</i></span><span><b>Tone sandhi</b><small>The six rules of Mandarin tone change: lessons, a pitch lab, the twenty melodies, nine drills, rule tests and spaced review.</small></span>${IC.next}</a>
   ${DRILLS.map(([h,L])=>`<section class="dsec"><h2>${esc(h)}</h2><div class="dtiles">${L.filter(d=>d[3]!=='ai'||AI).map(([k,t,d])=>`<button class="dtile" data-act="drill" data-v="${k}"><span class="dg zh" aria-hidden="true">${({mix:'问',write:'写',typed:'拼',tone:'调',listen:'听',cloze:'句',trad:'繁',radical:'部',poly:'音',weak:'弱',errors:'错',vtype:'动',measure:'量',sandhi:'变',register:'雅',sent:'造',classical:'之',academic:'论',kangxi:'首',punct:'，',dyn:'朝'})[k]}</span><span><b>${esc(t)}</b><small>${esc(d)}</small></span></button>`).join('')}</div></section>`).join('')}</div>`}
function viewDrill(){const q=DR.qs[DR.i],tr=DR.tr,n=DR.qs.length,a=DR.ans;
  const left=DR.timed?Math.max(0,Math.ceil((DR.deadline-Date.now())/1000)):null;
  const bar=`<div class="sbar"><a class="ib" href="#/practice" aria-label="Leave the drill (Esc)">${IC.x}</a><div class="prog" role="progressbar" aria-label="Drill progress" aria-valuenow="${DR.i}" aria-valuemax="${n}"><i style="width:${Math.round(100*DR.i/n)}%"></i></div><p class="qn"><span>${DR.i+1} of ${n}</span>${left!=null?`<span class="timer" id="timer">${left}s</span>`:''}<span class="okn">${DR.ok} right</span></p></div>`;
  let body='';
  if(q.sent)body=sentHTML(q);
  else if(q.write){body=`<div class="qbox">${q.q}<div class="wq"><div class="sq big"><svg class="g" viewBox="0 0 1024 1024" aria-hidden="true">${gridSVG()}</svg><div class="hw" data-hw="${esc(q.ch)}" data-mode="quiz"></div></div><p class="hint wst" id="wst">${a==null?'Write it stroke by stroke.':''}</p>
     ${a==null?`<div class="acts c"><button class="btn sm ghost" data-act="dhint">${IC.bulb} Hint</button><button class="btn sm ghost" data-act="giveup">Show me</button></div>`:''}</div>${a!=null?fbHTML(q):''}</div>`}
  else if(q.typed)body=`<div class="qbox">${q.q}<form class="typed" onsubmit="return false"><div class="tin"><input id="din" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" value="${esc(DR.typed)}" ${a!=null?'disabled':''} aria-label="Your answer"><button class="btn" data-act="dcheck" ${a!=null?'disabled':''}>Check</button></div></form>${a!=null?fbHTML(q):''}</div>`;
  else body=`<div class="qbox">${q.q}<div class="opts${q.wide?' wide':''}${q.tones?' tones':''}" role="group" aria-label="Answers">${q.opts.map((o,k)=>{const cls=a==null?'':k===q.k?' right':k===a?' wrong':' dim';return `<button class="opt${cls}" data-act="pick" data-k="${k}" ${a!=null?'aria-disabled="true"':''}><kbd>${k+1}</kbd><span class="oh">${o.h}</span>${a!=null&&k===q.k?'<svg class="circ" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><path d="M50 4C18 4 4 16 4 31s18 26 46 26 46-10 46-26S78 3 44 6"/></svg>':''}${a!=null&&k===a&&k!==q.k?'<svg class="xm" viewBox="0 0 60 60" aria-hidden="true"><path d="M10 10L50 50M50 10L10 50"/></svg>':''}</button>`}).join('')}</div>${a!=null?fbHTML(q):''}</div>`;
  return `<div class="study drill">${bar}<p class="stag">${esc(DNAME[DR.kind]||'Practice')}</p>${body}${a!=null||q.sent?`<div class="gbar one"><button class="btn pri big" data-act="next">${DR.i+1<n?'Next':'Finish'} <kbd>Enter</kbd></button></div>`:''}</div>`}
function fbHTML(q){const ok=DR.fb&&DR.fb.ok;return `<div class="dfb ${ok?'ok':'no'}" role="status"><p class="fbh">${ok?IC.check+' Right':DR.ans===9?'Here it is':'Not this time'}${DR.fb&&DR.fb.msg?`: ${DR.fb.msg}`:''}${q.say?spk(q.say,DR.tr,'Play'):''}</p>${q.ex||''}</div>`}
function drillAfter(){const q=DR&&DR.qs[DR.i];if(!q)return;const din=$('#din');if(din&&DR.ans==null){din.focus();din.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();typedCheck()}})}
  if(q.listen&&DR.ans==null&&!q.played){q.played=true;setTimeout(()=>say(q.say,DR.tr,true),220)}
  if(DR.timed&&!DR.tick)DR.tick=setInterval(()=>{const t=$('#timer');const left=Math.max(0,Math.ceil((DR.deadline-Date.now())/1000));if(t)t.textContent=left+'s';if(left<=0){clearInterval(DR.tick);DR.qs=DR.qs.slice(0,DR.i+(DR.ans!=null?1:0));if(!DR.qs.length)DR.qs=[DR.qs[0]];DR.t1=Date.now();go('drilldone','',true)}},500);
  const s=$('.sentin');if(s&&!q.res)s.focus()}
function mark(ok,secs,id){DR.fb={ok};if(ok)DR.ok++;else if(id&&!DR.wrong.includes(id))DR.wrong.push(id);logAns(DR.tr,ok,secs,'drill');save()}
function choose(k){if(!DR||DR.ans!=null)return;const q=DR.qs[DR.i];if(!q.opts||!q.opts[k])return;DR.ans=k;const ok=k===q.k;mark(ok,(Date.now()-DR.ts)/1000,q.id||(!ok?'#'+DR.i:''));if(!ok)DR.wrongQ=(DR.wrongQ||[]).concat(DR.i);
  render();if(S.set.auto&&q.say&&(q.id||q.t==='err'||q.t==='sandhi'))say(q.say,DR.tr,true)}
function typedCheck(){if(!DR||DR.ans!=null)return;const q=DR.qs[DR.i],v=($('#din')||{}).value||'';DR.typed=v;const got=pyNum(v),want=q.want.map(pyNum);
  const ok=!!v.trim()&&want.includes(got),tone=!ok&&want.some(w=>w.replace(/\d/g,'')===got.replace(/\d/g,''));DR.ans=ok?0:1;mark(ok,(Date.now()-DR.ts)/1000,q.id);
  DR.fb.msg=ok?esc(q.want.join(' or ')):`${tone?'right syllable, wrong tone. ':''}You typed <b>${esc(v||'nothing')}</b>; the answer is <b>${esc(q.want.join(' or '))}</b>`;render();if(S.set.auto)say(q.say,DR.tr,true)}
function quizDoneDrill(m){if(!DR||DR.ans!=null)return;const q=DR.qs[DR.i];if(!q.write)return;DR.ans=m<=2?0:1;mark(m<=2,(Date.now()-DR.ts)/1000,q.id);DR.fb.msg=m===0?'no mistakes':plural(m,'mistake');render();if(S.set.auto)say(q.say,DR.tr,true)}
function nextQ(){if(!DR||ROUTE.v!=='drill')return;const q=DR.qs[DR.i];if(DR.ans==null&&!q.sent)return;DR.i++;DR.ans=null;DR.fb=null;DR.typed='';DR.ts=Date.now();
  if(DR.i>=DR.qs.length){DR.t1=Date.now();clearInterval(DR.tick);go('drilldone','',true);return}render();window.scrollTo(0,0)}
function viewDrillDone(){const secs=Math.round(((DR.t1||Date.now())-DR.t0)/1000),n=DR.qs.filter(q=>!q.sent).length,miss=DR.wrong.filter(i=>BY[i]).map(i=>BY[i]),pct=n?Math.round(100*DR.ok/n):0;
  const wq=(DR.wrongQ||[]).map(i=>DR.qs[i]).filter(q=>q&&!q.id);
  return `<div class="page done"><div class="seal-lg">${SEAL(84)}</div><h1>${esc(DNAME[DR.kind]||'Practice')}: ${n?`${DR.ok} of ${n}`:'done'}</h1><p class="lede">${n?`${pct}% right in ${secs<90?plural(secs,'second'):plural(Math.round(secs/60),'minute')}.`:''} ${pct>=90?'Excellent.':pct>=70?'Solid work.':n?'Run it again to fix what slipped.':''}</p>
   ${miss.length?`<section class="blk"><h3>To revisit</h3><div class="ccs">${miss.map(c=>chipC(c.s)).join('')}</div><div class="acts"><button class="btn" data-act="sendrev">${IC.clock} Add these to today’s reviews</button><button class="btn ghost" data-act="starall">${IC.star} Star them</button></div></section>`:''}
   ${wq.length?`<section class="blk"><h3>Points to review</h3>${wq.map(q=>`<div class="wqi">${q.ex||''}</div>`).join('')}</section>`:''}
   <div class="acts"><button class="btn pri" data-act="drill" data-v="${esc(DR.kind)}" data-pool="${esc(DR.pool||'')}">${IC.practice} Again</button><a class="btn ghost" href="#/practice">All drills</a><a class="btn ghost" href="#/today">Today</a></div></div>`}

/* ---------- sentence workshop (needs Claude) ---------- */
function sentHTML(q){const c=BY[q.id],tr=DR.tr;return `<div class="qbox sentw"><div class="sentc">${sqs(c,'both','','')}<div><div class="read">${rd(c,tr)}${spk(spText(c,tr),tr,'Play')}</div><p class="mean">${esc(c.g)}</p><p class="mute">Key words: ${c.k.map(k=>`<span class="zh">${esc(k.s)}</span> ${esc(k.e)}`).join('; ')}</p></div></div>
  <label class="lbl" for="sentin">Write a sentence in Chinese that uses <b class="zh">${esc(c.s)}</b>. Aim for natural, educated usage.</label>
  <textarea id="sentin" class="sentin zh" rows="3" lang="zh" ${q.busy?'disabled':''}>${esc(q.txt||'')}</textarea>
  <div class="acts"><button class="btn" data-act="sentgo" ${q.busy?'disabled':''}>${IC.spark} ${q.busy?'Checking…':'Check with Claude'}</button></div>
  <div class="aiout" aria-live="polite">${q.res?aiFmt(q.res):''}</div></div>`}
