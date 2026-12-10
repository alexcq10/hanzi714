'use strict';
/* Hanzi 714 — Today and the study session */

function counts(tr){const P=S.p[tr],now=Date.now();let due=0,lrn=0,kn=0,st=0,seen=0,lch=0;
  for(const c of CARDS){const x=P[c.s];if(!x)continue;seen++;if(x.leech)lch++;if(S.sus[c.s])continue;if(isLearn(x)){lrn++;continue}if(x.due<=now&&!S.bury[c.s])due++;if((x.S||0)>=21)st++;else kn++}
  return{due,lrn,kn,st,seen,lch}}
const seenCount=tr=>Object.keys(S.p[tr]).length;
const newLeft=tr=>Math.max(0,Math.min(S.set.np-(S.day[tr]||0),CARDS.filter(c=>!S.p[tr][c.s]&&!S.sus[c.s]).length));
const revLeft=tr=>Math.max(0,(S.set.maxrev||400)-(S.day[tr+'r']||0));
function dueCount(tr){if(!CARDS.length)return 0;const cn=counts(tr);return Math.min(cn.due,revLeft(tr))+cn.lrn+newLeft(tr)}
function forecast(tr,n=14){const P=S.p[tr],d0=dayStart(),out=Array(n).fill(0);for(const c of CARDS){const x=P[c.s];if(!x||S.sus[c.s])continue;const k=Math.max(0,Math.floor((x.due-d0)/DAY));if(k<n)out[k]++}return out}
function retention(tr,days){let n=0,ok=0;for(let k=0;k<days;k++){const a=(S.log[dayOff(-k)]||{})[tr];if(a&&a.length>5){n+=a[4];ok+=a[5]}}return n?ok/n:null}
function minsEst(tr){const cn=counts(tr);return Math.max(1,Math.round((Math.min(cn.due,revLeft(tr))*8+cn.lrn*10+newLeft(tr)*45)/60))}
function newOrder(tr){const P=S.p[tr];let pool=CARDS.filter(c=>!P[c.s]&&!S.sus[c.s]);
  const f=S.set.focus;if(f){const[p,g]=f.split('|');const inF=c=>c.p===p&&(!g||c.sc===g);pool=[...pool.filter(inF),...pool.filter(c=>!inF(c))]}
  if(S.set.order==='freq'&&!f)pool.sort((a,b)=>(a.rk||999)-(b.rk||999));return pool}

/* ---------- Today ---------- */
function viewToday(){const tr=S.set.tr,cn=counts(tr),nl=newLeft(tr),rv=Math.min(cn.due,revLeft(tr)),total=rv+cn.lrn+nl,P=S.p[tr],now=Date.now();
  const L=(S.log[today()]||{})[tr]||[0,0,0,0,0,0];const doneToday=L[0]||0;const goal=doneToday+total;const fc=forecast(tr,8);
  const dt=new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'});
  const head=total?`${rv?plural(rv,'review'):''}${rv&&(nl||cn.lrn)?' and ':''}${cn.lrn?plural(cn.lrn,'card')+' in learning':''}${cn.lrn&&nl?' and ':''}${nl?plural(nl,'new character'):''}`:
    seenCount(tr)>=CARDS.length?'Every character has been introduced':'All done for today';
  const sub=total?`About ${plural(minsEst(tr),'minute')}. ${streak()?`Day ${streak()} of your streak.`:'Start a streak today.'}`:`${doneToday?`You answered ${plural(doneToday,'card')} today. `:''}Tomorrow brings ${plural(fc[1],'review')}. Practice drills and the grammar are open any time.`;
  const unread=readIndex().find(s=>!S.read[s.id]);const err=dailyError();const leeches=CARDS.filter(c=>P[c.s]&&P[c.s].leech&&!S.sus[c.s]).slice(0,12);
  const ret=retention(tr,30);
  return `<div class="page today">
  <header class="hero"><div class="htxt"><p class="kick">${esc(dt)} <span class="trk zh">${TR[tr].zh}</span> ${TR[tr].name}</p><h1>${esc(head)}</h1><p class="lede">${esc(sub)}</p>
    <div class="acts">${total?`<button class="btn pri big" data-act="study">${IC.study} Start studying <kbd>S</kbd></button>`:`<button class="btn pri big" data-act="more5">${IC.study} Learn 5 more</button>`}<button class="btn ghost" data-act="custom">${IC.filter} Custom study</button></div>
    ${S.set.focus?`<p class="focus">New characters come first from <b>${esc(focusName(S.set.focus))}</b>. <button class="lnkb" data-act="unfocus">Clear</button></p>`:''}</div>
    <div class="dial">${dialSVG(goal?doneToday/goal:1)}<div class="dtx"><b>${doneToday}</b><span>of ${goal||doneToday} today</span></div></div></header>
  ${typeof tripTodayCard==='function'?tripTodayCard():''}
  <section class="sheet714" aria-labelledby="sh714"><div class="shh"><h2 id="sh714">Your practice sheet</h2><p class="hint">All 714 characters in book order. Ink shows what you know; red tracing shows what is still to learn.</p>
    <ul class="legend"><li><i class="lg n"></i>Not started</li><li><i class="lg l"></i>Learning</li><li><i class="lg k"></i>Young</li><li><i class="lg s"></i>Mature</li><li><i class="lg d"></i>Due</li></ul></div>
    <div class="sheet" id="sheet714" role="list">${sheetCells(tr)}</div><button class="lnkb more714" data-act="sheetall">Show the whole sheet</button></section>
  <div class="tcols">
    <section class="tc"><h2>Coming up</h2><div class="fcst">${fc.slice(0,8).map((n,k)=>`<div class="fb"><span class="fbar" style="--h:${Math.round(100*n/Math.max(1,...fc))}%"><i>${n}</i></span><small>${k===0?'Today':k===1?'Tmrw':new Date(dayStart()+k*DAY).toLocaleDateString(undefined,{weekday:'short'})}</small></div>`).join('')}</div>
      <dl class="mini"><div><dt>Started</dt><dd>${cn.seen} <small>of ${CARDS.length}</small></dd></div><div><dt>Mature</dt><dd>${cn.st}</dd></div><div><dt>Recall, 30 days</dt><dd>${ret==null?'—':Math.round(ret*100)+'%'}</dd></div><div><dt>Best streak</dt><dd>${S.streak.best||0}</dd></div></dl></section>
    ${err?`<section class="tc err"><h2>Common error</h2><p class="ecat">${esc(err.cat)} <span class="zh">${esc(err.zh)}</span></p><p class="ew"><span class="mk x">✗</span><span class="zh" data-act="sayzh">${esc(err.it.w)}</span></p><p class="er"><span class="mk o">✓</span><span class="zh" data-act="sayzh">${esc(err.it.r)}</span></p><p class="rp">${esc(err.it.rp)}</p><p class="why">${esc(err.it.why)}</p><button class="btn sm ghost" data-act="drill" data-v="errors">${IC.practice} Drill all ${REF.errors.reduce((a,c)=>a+c.items.length,0)} errors</button></section>`:''}
    ${unread?`<section class="tc rd"><h2>Continue reading</h2><p class="rg">${esc(unread.group)}</p><a class="rt" href="${hashFor('read',unread.id)}">${zhRich(unread.title)}</a><p class="mute">${Object.keys(S.read).length} of ${readIndex().length} sections read</p></section>`:''}
    ${leeches.length?`<section class="tc lch"><h2>Keeps slipping</h2><p class="hint">Characters you have forgotten five times or more. Write a memory hook for each, or practise them now.</p><div class="ccs">${leeches.map(c=>chipC(c.s)).join('')}</div><button class="btn sm ghost" data-act="drill" data-v="weak">Practise weak spots</button></section>`:''}
  </div></div>`}
function sheetCells(tr){const P=S.p[tr],now=Date.now();let h='',lastP='';
  for(const c of CARDS){const x=P[c.s],st=stOf(x),due=x&&!isLearn(x)&&x.due<=now;
    if(c.p!==lastP){h+=`<span class="shp" role="presentation" title="${esc(POSN[c.p])}">${esc(POSZH[c.p])}</span>`;lastP=c.p}
    h+=`<button role="listitem" class="cell st-${st}${due?' due':''}${S.sus[c.s]?' sus':''}" data-act="char" data-id="${esc(c.s)}" aria-label="${esc(c.s)} ${esc(mainR(c,tr))}, ${esc(gloss1(c))}: ${ST_NAME[st]}${due?', due':''}"><span class="zh">${esc(c.s)}</span></button>`}
  return h}
function dialSVG(f){const r=40,C=2*Math.PI*r;return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${r}" fill="none" style="stroke:var(--line)" stroke-width="7"/><circle cx="50" cy="50" r="${r}" fill="none" style="stroke:var(--zhu)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(C*clamp(f,0,1)).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 50 50)"/></svg>`}
function dailyError(){if(!REF)return null;const all=[];REF.errors.forEach(e=>e.items.forEach(it=>all.push({cat:e.cat,zh:e.zh,it})));const d=new Date();const k=(d.getFullYear()*372+d.getMonth()*31+d.getDate())%all.length;return all[k]}
function focusName(f){const[p,g]=f.split('|');if(!g)return POSN[p];const G=Object.values(GROUPS).find(x=>x.p===p&&x.code===g);return G?G.name:POSN[p]}
function customSheet(){const tr=S.set.tr,P=S.p[tr],groups=Object.values(GROUPS);
  const opts=Object.keys(POSN).map(p=>{const gs=groups.filter(g=>g.p===p);return `<optgroup label="${esc(POSN[p])}"><option value="${p}"${S.set.focus===p?' selected':''}>All ${esc(POSN[p].toLowerCase())} (${gs.reduce((a,g)=>a+g.ids.filter(s=>!P[s]).length,0)} new)</option>${gs.length>1?gs.map(g=>`<option value="${p}|${esc(g.code)}"${S.set.focus===p+'|'+g.code?' selected':''}>${esc(g.name)} (${g.ids.filter(s=>!P[s]).length} new)</option>`).join(''):''}</optgroup>`}).join('');
  const ahead=[1,3,7].map(d=>[d,CARDS.filter(c=>{const x=P[c.s];return x&&x.st===2&&x.due>Date.now()&&x.due<dayStart()+(d+1)*DAY&&!S.sus[c.s]}).length]);
  openSheet(`<h2 class="sh">Custom study</h2>
   <section class="blk"><h3>Learn new characters from</h3><p class="hint">New characters from this part of speech or group come first, until it is finished.</p>
     <select id="focussel" class="sel" aria-label="Learn new characters from"><option value="">Book order (all parts of speech)</option>${opts}</select>
     <div class="acts"><button class="btn pri" data-act="setfocus">Use this order</button></div></section>
   <section class="blk"><h3>More today</h3><div class="acts"><button class="btn" data-act="more5">${IC.study} 5 more new characters</button><button class="btn" data-act="more5" data-v="10">10 more</button></div></section>
   <section class="blk"><h3>Review ahead</h3><p class="hint">Review cards before they are due, before a trip or an exam. The scheduler counts the early review fairly.</p><div class="acts">${ahead.map(([d,n])=>`<button class="btn" data-act="ahead" data-v="${d}" ${n?'':'disabled'}>Next ${plural(d,'day')} (${n})</button>`).join('')}</div></section>
   <section class="blk"><h3>Cram without scheduling</h3><p class="hint">Quiz yourself on a set; your review schedule is not changed.</p><div class="acts"><button class="btn" data-act="drill" data-v="mix" data-pool="star" ${Object.keys(S.star).length?'':'disabled'}>Starred (${Object.keys(S.star).length})</button><button class="btn" data-act="drill" data-v="mix" data-pool="today">Studied today</button><button class="btn" data-act="drill" data-v="weak">Weakest 20</button></div></section>`,'custp')}

/* ---------- the study session ---------- */
let SES=null;
const put=(it,pos)=>SES.q.splice(Math.min(pos,SES.q.length),0,it);
function startStudy(first,ahead){rollDay();const tr=S.set.tr,P=S.p[tr],now=Date.now(),learn=[],rev=[];
  for(const c of CARDS){const x=P[c.s];if(!x||S.sus[c.s]||S.bury[c.s])continue;
    if(isLearn(x)&&x.due<=now+12*36e5)learn.push([x.due,c.s]);else if(x.st===2&&(x.due<=now||(ahead&&x.due<dayStart()+(ahead+1)*DAY)))rev.push([R(x,now)??1,c.s])}
  learn.sort((a,b)=>a[0]-b[0]);rev.sort((a,b)=>a[0]-b[0]);
  const revs=rev.slice(0,ahead?999:revLeft(tr)).map(r=>({id:r[1],k:'rev'}));const learns=learn.map(r=>({id:r[1],k:'rev'}));
  const nn=newLeft(tr),news=newOrder(tr).filter(c=>c.s!==first).slice(0,first?Math.max(0,nn-1):nn).map(c=>({id:c.s,k:'intro'}));
  if(first&&!P[first])news.unshift({id:first,k:'intro'});
  const q=[...learns];let ni=0;const gap=news.length?Math.max(2,Math.floor(revs.length/news.length)):0;
  revs.forEach((r,k)=>{q.push(r);if(gap&&k%gap===gap-1&&ni<news.length)q.push(news[ni++])});while(ni<news.length)q.push(news[ni++]);
  if(first&&P[first]){const ix=q.findIndex(i=>i.id===first);if(ix>0)q.unshift(...q.splice(ix,1))}
  if(!q.length){toast(ahead?'Nothing is due in that window.':'Nothing is due right now.');return}
  SES={tr,q,t0:Date.now(),done:0,total:q.length,flip:false,sug:0,wres:'',typed:'',undo:[],ts:Date.now(),g:[0,0,0,0,0],slipped:[],newN:0,ahead:!!ahead};
  prepItem();closeSheet(true);go('study')}
function endStudy(){if(SES){SES.t1=SES.t1||Date.now()}hush()}
function pickDir(it){const d=S.set.dirs,x=S.p[SES.tr][it.id],opts=[];
  if(d.rec)opts.push('rec');if(d.prod&&x&&x.st===2)opts.push('prod');if(d.lis&&canHear(SES.tr)&&x&&x.st===2)opts.push('lis');return opts.length?pick(opts):'rec'}
function prepItem(){const it=SES&&SES.q[0];if(!it)return;SES.ts=Date.now();SES.flip=false;SES.sug=0;SES.wres='';SES.typed='';SES.tres=null;
  if(it.k!=='intro'&&!it.dir)it.dir=pickDir(it);const c=BY[it.id];if(!it.m)it.m=frontMode(c)}
function frontMode(c){if(!c.t.length)return 'both';const f=S.set.front;if(f!=='mix')return f;return Math.random()<.5?'simp':'trad'}
function viewStudy(){if(!SES.q.length){SES.t1=SES.t1||Date.now();setTimeout(()=>go('done','',true),0);return viewDone()}
  const it=SES.q[0],c=BY[it.id],tr=SES.tr,x=S.p[tr][c.s];
  const nNew=SES.q.filter(i=>i.k==='intro').length,nL=SES.q.filter(i=>i.k!=='intro'&&isLearn(S.p[tr][i.id]||{st:1})).length,nR=SES.q.length-nNew-nL;
  const pct=Math.round(100*SES.done/Math.max(1,SES.done+SES.q.length));
  const bar=`<div class="sbar"><a class="ib" href="#/today" aria-label="Leave the session (Esc)">${IC.x}</a><div class="prog" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Session progress"><i style="width:${pct}%"></i></div>
    <p class="qn"><span class="qn-n" title="New">${nNew}</span><span class="qn-l" title="Learning">${nL}</span><span class="qn-r" title="Review">${nR}</span></p>
    <button class="ib" data-act="undo" ${SES.undo.length?'':'disabled'} aria-label="Undo the last grade (Z)" title="Undo (Z)">${IC.undo}</button>
    <button class="ib" data-act="cardmenu" aria-label="More for this card" title="Suspend, bury, star">${IC.more}</button></div>`;
  if(it.k==='intro')return `<div class="study intro">${bar}<p class="stag new">New character</p><div class="sgrid">
    <div class="sfront">${headHTML(c,tr,{anim:'anim'})}</div>
    <div class="sback">${kwHTML(c,tr)}${exHTML(c,tr)}${partsHTML(c)}${noteHTML(c,x)}</div></div>
    <div class="gbar one"><button class="btn pri big" data-act="intro">I have studied it <kbd>Space</kbd></button></div></div>`;
  return `<div class="study">${bar}<p class="stag ${it.dir}">${{rec:'What is the reading and meaning?',prod:'Write the character',lis:'What did you hear?'}[it.dir]}</p>
   ${SES.flip?backHTML(it,c,tr,x):frontHTML(it,c,tr)}</div>`}
function frontHTML(it,c,tr){let f='';
  if(it.dir==='rec')f=`<div class="qface">${sqs(c,it.m,'','')}${S.set.typed?`<form class="typed" data-act="noop" onsubmit="return false"><label for="tin">Type the ${tr==='m'?'pinyin, with tone numbers or marks (hao3)':'Jyutping (hou2)'}</label><div class="tin"><input id="tin" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="${tr==='m'?'e.g. jiao1':'e.g. gaau3'}"><button class="btn" data-act="flip">Check</button></div></form>`:''}</div>`;
  else if(it.dir==='prod')f=`<div class="qface prod"><p class="mean big">${esc(c.g)}</p><div class="read">${rd(c,tr)}${spk(spText(c,tr),tr,'Play')}</div>${c.t.length&&it.m==='trad'?'<p class="hint">Write the traditional form.</p>':''}
    ${S.set.write&&HW()?`<div class="wq" data-quizbox><div class="sq big"><svg class="g" viewBox="0 0 1024 1024" aria-hidden="true">${gridSVG()}</svg><div class="hw" data-hw="${esc(it.m==='trad'&&c.t.length?c.t[0]:c.s)}" data-mode="quiz"></div></div><p class="hint wst" id="wst">Write it stroke by stroke in the grid.</p>
      <div class="acts c"><button class="btn sm ghost" data-act="hint">${IC.bulb} Hint <kbd>H</kbd></button><button class="btn sm ghost" data-act="flip">I can’t write it</button></div></div>`:`<p class="hint">Picture the character, or write it on paper, then reveal it.</p>`}</div>`;
  else f=`<div class="qface lis"><button class="bigspk" data-act="replay" aria-label="Play again (R)">${IC.spk}</button><p class="hint">Recall the character and its meaning. Press R to hear it again.</p></div>`;
  return f+`<div class="gbar one">${it.dir==='prod'&&S.set.write&&HW()?'':`<button class="btn pri big" data-act="flip">Show answer <kbd>Space</kbd></button>`}</div>`}
function backHTML(it,c,tr,x){const sug=SES.sug||0;
  const res=SES.tres?`<p class="tres ${SES.tres.ok?'ok':SES.tres.tone?'half':'no'}">${SES.tres.ok?IC.check+' Correct':SES.tres.tone?'Right syllable, wrong tone':'Not quite'}: you typed <b>${esc(SES.tres.typed||'nothing')}</b>${SES.tres.ok?'':`, the answer is <b>${esc(allR(c,tr).join(' or '))}</b>`}</p>`:SES.wres?`<p class="tres ${sug>=3?'ok':sug===2?'half':'no'}">${esc(SES.wres)}</p>`:'';
  return `<div class="sgrid"><div class="sfront">${headHTML(c,tr,{anim:'anim'})}${res}</div>
   <div class="sback">${kwHTML(c,tr)}${exHTML(c,tr)}${partsHTML(c)}${noteHTML(c,x)}</div></div>
   <div class="gbar" role="group" aria-label="How well did you remember it?">${[[1,'Again','Forgot'],[2,'Hard','With effort'],[3,'Good','Recalled'],[4,'Easy','Instantly']].map(([g,l,d])=>`<button class="gb g${g}${sug===g?' sug':''}" data-act="grade" data-g="${g}"><b>${l}</b><small>${preview(x,g)}</small><kbd>${g}</kbd></button>`).join('')}</div>`}
function studyAfter(){const it=SES&&SES.q[0];if(!it)return;const tin=$('#tin');if(tin&&!SES.flip){tin.focus();tin.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();flip()}})}
  if(!SES.flip&&it.dir==='lis'&&!SES.played){SES.played=true;setTimeout(()=>say(spText(BY[it.id],SES.tr),SES.tr,true),250)}
  if(it.k==='intro'&&S.set.auto&&!SES.played){SES.played=true;setTimeout(()=>say(spText(BY[it.id],SES.tr),SES.tr,true),350)}}
function flip(){if(!SES||SES.flip||ROUTE.v!=='study')return;const it=SES.q[0];if(it.k==='intro')return introNext();const c=BY[it.id];
  const tin=$('#tin');if(tin&&S.set.typed&&it.dir==='rec'){const v=tin.value.trim();const want=allR(c,SES.tr).map(pyNum),got=pyNum(v);
    const ok=!!v&&want.includes(got),tone=!ok&&!!v&&want.some(w=>w.replace(/\d/g,'')===got.replace(/\d/g,''));SES.tres={ok,tone,typed:v};SES.sug=ok?3:tone?2:1}
  if(it.dir==='prod'&&!SES.wres&&!SES.sug){SES.sug=1;SES.wres='You chose to reveal it.'}
  SES.flip=true;render();if(S.set.auto&&it.dir!=='lis')say(spText(c,SES.tr),SES.tr,true)}
function introNext(){const it=SES.q.shift();put({id:it.id,k:'test',isNew:true,dir:'rec'},3);SES.newN++;S.day[SES.tr]=(S.day[SES.tr]||0)+1;
  if(!S.p[SES.tr][it.id])S.p[SES.tr][it.id]={st:1,step:0,due:Date.now(),r:0,l:0};
  SES.undo.push({intro:true,it,q:null});save();SES.played=false;prepItem();render()}
function answer(g){if(!SES||!SES.flip)return;const it=SES.q[0],tr=SES.tr,id=it.id,now=Date.now(),x0=S.p[tr][id];
  const secs=(now-SES.ts)/1000,kind=it.isNew&&x0&&x0.r===0?'new':isLearn(x0)?'learn':'rev',mature=x0&&(x0.S||0)>=21;
  SES.undo.push({it,x0:x0?{...x0}:null,q:SES.q.slice(),done:SES.done,g:SES.g.slice(),day:{...S.day},streak:{...S.streak},log:[tr,g>1,secs,kind,mature],slip:SES.slipped.slice()});
  if(SES.undo.length>30)SES.undo.shift();
  SES.q.shift();const y=sched(x0||{st:1,step:0,r:0,l:0},g,now);
  if(y.back!=null){y.x.due=now+y.back*MIN;put({id,k:'rev',dir:it.dir==='prod'?'prod':'rec',m:it.m},y.back)}
  S.p[tr][id]=y.x;SES.done++;SES.g[g]++;if(g===1&&!SES.slipped.includes(id))SES.slipped.push(id);
  if(kind==='rev')S.day[tr+'r']=(S.day[tr+'r']||0)+1;
  logAns(tr,g>1,secs,kind,mature);bump();save();
  if(y.x.leech&&!(x0&&x0.leech))toast(`${id} keeps slipping. Write a memory hook for it.`,['Open',`char`,id]);
  SES.played=false;prepItem();render()}
function undo(){if(!SES||!SES.undo.length)return;const u=SES.undo.pop(),tr=SES.tr;
  if(u.intro){const i=SES.q.findIndex(q=>q.id===u.it.id&&q.k==='test');if(i>=0)SES.q.splice(i,1);SES.q.unshift(u.it);SES.newN--;S.day[tr]=Math.max(0,(S.day[tr]||1)-1);delete S.p[tr][u.it.id];save();prepItem();render();toast('Undone');return}
  if(u.x0)S.p[tr][u.it.id]=u.x0;else delete S.p[tr][u.it.id];SES.q=u.q;SES.done=u.done;SES.g=u.g;S.day=u.day;S.streak=u.streak;SES.slipped=u.slip;unlog(...u.log);
  save();SES.flip=true;SES.played=true;render();toast('Last grade undone')}
function cardAction(k){if(!SES||!SES.q.length)return;const id=SES.q[0].id;
  if(k==='suspend'){S.sus[id]=1;SES.q=SES.q.filter(i=>i.id!==id);save();toast(`${id} suspended. Find it in Characters to bring it back.`);prepItem();render()}
  else if(k==='bury'){S.bury[id]=today();SES.q=SES.q.filter(i=>i.id!==id);save();toast(`${id} is buried until tomorrow.`);prepItem();render()}
  else if(k==='star'){if(S.star[id])delete S.star[id];else S.star[id]=1;save();toast(S.star[id]?`${id} starred`:`${id} unstarred`)}
  else if(k==='edit'){if(!SES.flip){SES.flip=true;SES.sug=SES.sug||0;render()}setTimeout(()=>{const t=document.querySelector(`[data-note="${CSS.escape(id)}"]`);t&&t.focus()},60)}
  else if(k==='open')charSheet(id)}
function cardMenu(){const id=SES&&SES.q[0]&&SES.q[0].id;if(!id)return;
  openSheet(`<h2 class="sh"><span class="zh">${esc(id)}</span></h2><div class="menu">
    <button data-act="ca" data-v="star">${S.star[id]?IC.starf+' Unstar':IC.star+' Star'}<kbd>F</kbd></button>
    <button data-act="ca" data-v="bury">${IC.clock} Bury until tomorrow<kbd>B</kbd></button>
    <button data-act="ca" data-v="suspend">${IC.ban} Suspend<kbd>S</kbd></button>
    <button data-act="ca" data-v="edit">${IC.write} Edit memory hook<kbd>E</kbd></button>
    <button data-act="ca" data-v="open">${IC.lib} Open the full entry<kbd>D</kbd></button></div>`,'menup')}
function quizDoneStudy(m){if(ROUTE.v!=='study'||!SES||SES.flip)return;SES.sug=m===0?3:m<=2?2:1;SES.wres=m===0?'Written with no mistakes.':`Written with ${plural(m,'mistake')}.`;setTimeout(()=>{if(ROUTE.v==='study'&&SES&&!SES.flip)flip()},700)}
function viewDone(){const s=SES,mins=Math.max(1,Math.round(((s.t1||Date.now())-s.t0)/MIN)),tr=s.tr,ans=s.g[1]+s.g[2]+s.g[3]+s.g[4],acc=ans?Math.round(100*(ans-s.g[1])/ans):0,fc=forecast(tr,2);
  return `<div class="page done"><div class="seal-lg">${SEAL(84)}</div><h1>Session complete</h1><p class="lede">${plural(s.done,'answer')} in ${plural(mins,'minute')}, ${acc}% remembered${s.newN?`, ${plural(s.newN,'new character')} learned`:''}. ${streak()>1?`That makes ${streak()} days in a row.`:'Come back tomorrow to start a streak.'}</p>
   <dl class="mini wide"><div><dt>Again</dt><dd>${s.g[1]}</dd></div><div><dt>Hard</dt><dd>${s.g[2]}</dd></div><div><dt>Good</dt><dd>${s.g[3]}</dd></div><div><dt>Easy</dt><dd>${s.g[4]}</dd></div><div><dt>Due tomorrow</dt><dd>${fc[1]}</dd></div></dl>
   ${s.slipped.length?`<section class="blk"><h3>These slipped today</h3><div class="ccs">${s.slipped.map(i=>chipC(i)).join('')}</div><div class="acts"><button class="btn" data-act="drill" data-v="mix" data-pool="slipped">${IC.practice} Practise these now</button><button class="btn ghost" data-act="drill" data-v="write" data-pool="slipped">${IC.write} Write them</button></div></section>`:''}
   <div class="acts"><a class="btn pri" href="#/today">Back to Today</a><a class="btn ghost" href="#/practice">Practice drills</a><a class="btn ghost" href="#/read">Read the grammar</a></div></div>`}
