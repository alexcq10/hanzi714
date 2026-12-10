'use strict';
/* Hanzi 714 — Trip to China: the China Survival Guide as a trainer. Phrasebook with spoken (tone-changed) pinyin,
   phrase review on the same FSRS scheduler as the characters, quizzes, dialogues and role-play with Claude,
   show-this cards (with your own addresses and allergies), the travel guide, a dated prep timeline, packing,
   a price and number trainer, and an SOS screen. Everything here is Mandarin. */

IC.trip=I('<path d="M21 15.5l-8-4.6V5.3a1.5 1.5 0 0 0-3 0v5.6l-8 4.6v2l8-2.5v4.1l-2.4 1.7v1.4l3.9-1.1 3.9 1.1v-1.4L13 19.1V15l8 2.5z"/>');
IC.sos=I('<path d="M12 3.5l9 16H3z"/><path d="M12 10v4.5M12 17.2v.01"/>');
IC.card=I('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h10M7 14h6"/>');
IC.chat=I('<path d="M4 5.5h16v10H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>');
IC.yuan=I('<path d="M7 4l5 7 5-7M12 11v9M8 12.5h8M8 16h8"/>');
IC.list=I('<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="M4 6l1.2 1.2L7.4 5M4 11.5l1.2 1.2L7.4 10.5M4 17l1.2 1.2L7.4 16"/>');

let TD=null,TDL=null,TS=null,TQ=null;
const TJ={q:'',n:40,focus:false,talk:{},rp:{},ask:null,mode:{}};

/* ---------- state ---------- */
function tjS(){const t=S.trip||(S.trip={});t.p=t.p&&typeof t.p==='object'?t.p:{};t.star=t.star||{};t.mine=Array.isArray(t.mine)?t.mine:[];
  t.chk=t.chk||{};t.read=t.read||{};t.info=t.info||{};t.addrs=Array.isArray(t.addrs)?t.addrs:[];t.al=Array.isArray(t.al)?t.al:[];
  t.dl=t.dl||{};t.log=t.log||{};t.dirs=t.dirs||{rec:true,prod:true,lis:true};if(t.np==null)t.np=10;t.qo=t.qo||{sec:'all',n:10};
  if(!t.day||t.day.d!==today())t.day={d:today(),n:0,r:0};return t}
function tjLog(ok){const t=tjS(),L=t.log[today()]||(t.log[today()]=[0,0]);L[0]++;if(ok)L[1]++;const ks=Object.keys(t.log);if(ks.length>120)delete t.log[ks[0]]}

/* ---------- data ---------- */
const tjPlain=s=>s?s.map(t=>t[0]==='*'?t.slice(1):t).join(''):'';
function tjLoad(){if(TD)return Promise.resolve(TD);if(TDL)return TDL;
  TDL=fetch('trip.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(d=>{
    d.sec={};d.sections.forEach(s=>{d.sec[s.k]=s;s.ids=s.rows.filter(r=>typeof r==='string')});d.gd={};d.guide.forEach(g=>d.gd[g.k]=g);d.dg={};d.dialogs.forEach(x=>d.dg[x.k]=x);
    for(const[id,it]of Object.entries(d.items)){it.id=id;it.py=tjPlain(it.s);it._q=(it.e+' '+(it.n||'')).toLowerCase();it._p=norm(it.py)}
    TD=d;return d}).catch(e=>{TDL=null;throw e});return TDL}
function tjItem(id){if(!id)return null;if(id.startsWith('my:')){const m=tjS().mine.find(x=>'my:'+x.z===id);return m?{id,z:m.z,py:m.py||'',e:m.e||'',n:m.n||'',k:'mine',mine:true}:null}return TD&&TD.items[id]||null}
const TJPRI=['basics','talk','numbers','taxi','directions','eat','pay','needs','hotel','metro','train','shop','health','sos','diet','phone','sights','time','air','social','problems','words','signs'];

/* ---------- pinyin, text and sound ---------- */
function tjPy(it){if(!it)return '';if(!it.s)return esc(it.py||'');
  return it.s.map(t=>{const ch=t[0]==='*',x=ch?t.slice(1):t;if(!/[a-zà-ɏ]/i.test(x))return esc(x);return `<span class="${S.set.tone?'m'+mTone(x.toLowerCase()):''}${ch?' sdch':''}">${esc(x)}</span>`}).join('')}
function tjDict(it){return it&&it.d?`<p class="tjd"><span>dictionary</span> ${esc(it.d)}</p>`:''}
const tjRich=t=>esc(t).replace(CJK,m=>/[\u3400-\u9fff]/.test(m)?`<span class="zr" data-act="tj-zh" lang="zh-Hans">${m}</span>`:m);
const tjSayTxt=z=>String(z).replace(/……|…|_+/g,'，').replace(/\//g,'，');
function tjSay(z,slow,quiet){const r=S.set.rate;if(slow)S.set.rate=Math.max(.5,(r||.85)*.68);try{say(tjSayTxt(z),'m',quiet)}finally{S.set.rate=r}}
const tjSpk=(z,label,slow)=>`<button class="spk${slow?' slow':''}" data-act="tj-say" data-t="${esc(z)}"${slow?' data-slow="1"':''} aria-label="${esc(label||(slow?'Play slowly':'Play'))}" title="${esc(label||(slow?'Play slowly':'Play'))}">${slow?'<span class="tjslow">½</span>':''}${IC.spk}</button>`;
function tjSt(id){return stOf(tjS().p[id])}
const TJST={n:'new',l:'learning',k:'learned',s:'well learned'};

/* ---------- dates, countdown, holidays ---------- */
const tjDate=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||'');return m?new Date(+m[1],+m[2]-1,+m[3]):null};
const tjMid=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
function tjDays(){const d=tjDate(tjS().dep);return d?Math.round((d-tjMid())/DAY):null}
const tjFmt=d=>d.toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'});
const TJHOL=[['2027-01-01','2027-01-03','New Year’s Day'],['2027-02-05','2027-02-13','Spring Festival (Chinese New Year)'],['2027-04-03','2027-04-05','Qingming'],
  ['2027-05-01','2027-05-05','Labour Day'],['2027-06-09','2027-06-09','Dragon Boat Festival'],['2027-09-15','2027-09-15','Mid-Autumn Festival'],['2027-10-01','2027-10-07','National Day']];
function tjHolidays(){const t=tjS(),a=tjDate(t.dep);if(!a)return[];const b=tjDate(t.ret)||a;return TJHOL.filter(([x,y])=>tjDate(x)<=b&&tjDate(y)>=a)}
/* the prep timeline: [days before departure, task, where to read about it] */
const TJPREP=[[60,'Check how you can enter: 30-day visa-free, 240-hour transit, or a visa','g-before'],[60,'Check your passport: six months’ validity and blank pages','g-before'],
  [45,'Apply for a visa if you need one (US passports are not on the 30-day visa-free list)','g-before'],[30,'Buy travel insurance that covers medical treatment','g-before'],
  [21,'Install Alipay and WeChat, verify with your passport and link a card','g-money'],[21,'Buy a travel eSIM (and a VPN if you use one) and test it','g-before'],
  [15,'Train tickets go on sale 15 days ahead: book on 12306 or Trip.com','g-around'],[14,'Install Amap, Didi, 12306, a translator with offline Chinese, and Pleco','prep'],
  [10,'Tell your bank you are travelling; carry two cards on different networks','g-money'],[7,'Book big sights: the Forbidden City releases tickets about a week ahead','g-around'],
  [7,'Get a plug adapter (A, C, I) and a 3C-marked power bank if you will fly inside China','g-before'],[5,'Save your hotel addresses in Chinese as cards in this app','card'],
  [3,'File the arrival card online: free, official channels only','g-before'],[2,'Get some yuan cash in small notes, or plan an airport ATM','g-money'],
  [1,'Download offline maps and the translator’s Chinese pack','g-connect'],[1,'Pack prescriptions in original packaging, with the prescription','g-before'],
  [0,'Passport, onward ticket, phone charged. Have a wonderful trip!','g-arrive']];
const tjHref=k=>k==='card'?'#/trip/card':k==='prep'?'#/trip/prep':'#/trip/guide/'+k;

/* ---------- readiness ---------- */
function tjReady(){const t=tjS(),now=Date.now();const top=TD?TD.top:[];const topL=top.filter(id=>t.p[id]&&t.p[id].st===2).length;
  const prepD=TJPREP.filter((x,i)=>t.chk['prep'+i]).length;const packAll=TD?TD.pack.reduce((a,g)=>a+g.items.length,0):24,packD=Object.keys(t.chk).filter(k=>k.startsWith('pk')&&t.chk[k]).length;
  const gAll=TD?TD.guide.filter(g=>g.k.startsWith('g-')).length:10,gD=Object.keys(t.read).filter(k=>k.startsWith('g-')).length;const dAll=TD?TD.dialogs.length:9,dD=Object.keys(t.dl).length;
  const parts=[['Top 20 phrases learned',topL,top.length||20,.3,'#/trip/phr/top'],['Prep tasks done',prepD,TJPREP.length,.25,'#/trip/prep'],['Guide chapters read',gD,gAll,.15,'#/trip/guide'],
    ['Dialogues practised',dD,dAll,.15,'#/trip/talk'],['Packing list ticked',packD,packAll,.15,'#/trip/prep']];
  return{score:parts.reduce((a,[,d,n,w])=>a+w*Math.min(1,d/Math.max(1,n)),0),parts}}
function tjLearned(ids){const P=tjS().p;return ids.filter(id=>P[id]&&P[id].st===2).length}
function tjDueIds(){const P=tjS().p,now=Date.now();return Object.keys(P).filter(id=>isDue(P[id],now)&&tjItem(id))}
function tjDueCount(){const P=S.trip&&S.trip.p;if(!P)return 0;const now=Date.now();return Object.values(P).filter(x=>isDue(x,now)).length}

/* ---------- phrase review (flashcards on FSRS) ---------- */
function tjNewIds(n,ids){const t=tjS(),P=t.p,out=[],seen=new Set();const push=id=>{if(out.length<n&&!seen.has(id)&&!P[id]&&tjItem(id)){seen.add(id);out.push(id)}};
  if(ids)ids.forEach(push);else{Object.keys(t.star).forEach(push);t.mine.forEach(m=>push('my:'+m.z));TD.top.forEach(push);for(const k of TJPRI)TD.sec[k].ids.forEach(push)}return out}
function tjDir(id,isNew){const t=tjS(),d=[];if(t.dirs.rec)d.push('rec');if(t.dirs.prod)d.push('prod');if(t.dirs.lis&&canHear('m')&&!(tjItem(id)||{}).mine)d.push('lis');
  if(isNew||!d.length)return 'rec';return pick(d)}
function tjStart(o){if(!TD){tjLoad().then(()=>tjStart(o)).catch(()=>toast('The trip data could not load.'));return}
  o=o||{};const t=tjS(),now=Date.now();let due=[],nw=[];
  if(o.ids){due=o.ids.filter(id=>t.p[id]&&isDue(t.p[id],now));nw=tjNewIds(o.n||15,o.ids)}
  else{due=tjDueIds();nw=tjNewIds(Math.max(0,t.np-t.day.n))}
  due=shuffle(due).slice(0,200);const q=due.map(id=>({id,dir:tjDir(id)}));
  nw.forEach((id,k)=>{const at=Math.min(q.length,Math.round((k+1)*q.length/(nw.length+1))+k);q.splice(at,0,{id,dir:'rec',nw:true})});
  if(!q.length){toast(o.ids?'Everything here is learned and nothing is due. Try a quiz instead.':'Nothing due. Learn more from the phrasebook, or run a quiz.');return}
  TS={q,i:0,flip:false,t0:Date.now(),n:0,ok:0,nw:nw.length,title:o.title||'Phrase review'};go('trip','play')}
function tjFlip(){if(!TS||TS.flip)return;TS.flip=true;const c=TS.q[TS.i],it=tjItem(c.id);render();if(it&&c.dir!=='lis')tjSay(it.z,false,true)}
function tjGrade(g){const c=TS&&TS.q[TS.i];if(!c||!TS.flip)return;const t=tjS(),now=Date.now(),was=t.p[c.id];
  const r=sched(was||{st:1,step:0,due:now},g,now);t.p[c.id]=r.x;if(!was)t.day.n++;else t.day.r++;tjLog(g>1);TS.n++;if(g>1)TS.ok++;
  if(r.back!=null)TS.q.splice(Math.min(TS.q.length,TS.i+1+r.back),0,{id:c.id,dir:tjDir(c.id)});
  TS.i++;TS.flip=false;save();if(TS.i>=TS.q.length){TS.t1=Date.now();go('trip','done')}else render()}

/* ---------- quizzes ---------- */
const TQN={mean:['What does it mean?','义','See the Chinese, choose the meaning'],say:['How do you say it?','说','See the English, choose the Chinese'],
  listen:['Listening','听','Hear a phrase, choose the meaning'],sign:['Read the signs','标','Signs you will see, by sight'],dialog:['What would you say?','对','Your line in a real conversation'],
  hear:['Hear the price','钱','Listen and type the amount'],read:['Read the price','数','Read Chinese numbers, type the amount'],mix:['Mixed','杂','A bit of everything']};
function tjPool(sec){const t=tjS();if(sec==='learned')return Object.keys(t.p).filter(id=>tjItem(id)&&t.p[id].st===2);if(sec==='top')return TD.top.slice();if(sec==='mine')return Object.keys(t.star).concat(t.mine.map(m=>'my:'+m.z)).filter(tjItem);
  if(sec&&sec!=='all'&&TD.sec[sec])return TD.sec[sec].ids.slice();return TD.order.slice()}
function tjDistract(it,n,field){const same=(TD.sec[it.k]||{ids:[]}).ids.map(tjItem).filter(x=>x&&x.id!==it.id),all=TD.order.map(tjItem);const out=[],seen=new Set([it[field]]);
  for(const x of shuffle(same).concat(shuffle(all.slice()))){if(out.length>=n)break;if(!x||seen.has(x[field])||x.id===it.id)continue;if(field==='e'&&x.e.replace(/\W/g,'').toLowerCase()===it.e.replace(/\W/g,'').toLowerCase())continue;seen.add(x[field]);out.push(x)}return out}
function tjMC(it,kind){const field=kind==='say'?'z':'e';const ds=tjDistract(it,3,field);if(ds.length<3)return null;const L=shuffle([it,...ds]);
  const opt=x=>kind==='say'?{h:`<span class="zh">${esc(x.z)}</span>`}:{h:esc(x.e)};
  const prompt=kind==='say'?`<p class="qmean">${esc(it.e)}</p>`:kind==='listen'?`<button class="bigspk" data-act="tj-qsay" aria-label="Play again (R)">${IC.spk}</button>`:
    `${kind==='sign'?'<p class="qp">What does this sign say?</p>':''}<p class="tjqz zh">${esc(it.z)}</p>`;
  return{kind,id:it.id,h:prompt,opts:L.map(opt),k:L.indexOf(it),say:it.z,wide:kind==='say',listen:kind==='listen',ex:tjAns(it)}}
function tjAns(it){return `<div class="tjans"><p class="zh tjaz" data-act="tj-say" data-t="${esc(it.z)}">${esc(it.z)}</p><p class="sdp tjpy">${tjPy(it)}</p>${tjDict(it)}<p class="tje">${tjRich(it.e)}</p>${it.n?`<p class="tjn">${tjRich(it.n)}</p>`:''}</div>`}
function tjDialogQ(){const out=[];const you=[];TD.dialogs.forEach(d=>d.lines.forEach((l,i)=>{if(l.w==='you')you.push({d,l,i})}));
  for(const{d,l,i}of shuffle(you.slice())){const prev=i>0&&d.lines[i-1].w==='them'?d.lines[i-1]:null;const ds=shuffle(you.filter(y=>y.l.z!==l.z)).slice(0,3).map(y=>y.l);
    const L=shuffle([l,...ds]);out.push({kind:'dialog',h:`<p class="qp">${esc(d.t)} · ${esc(d.who)}</p>${prev?`<div class="tjctx"><p class="zh" data-act="tj-say" data-t="${esc(prev.z)}">${esc(prev.z)}</p><p class="mute">${esc(prev.e)}</p></div>`:'<p class="mute">You start the conversation.</p>'}<p class="qmean">You want to say: ${esc(l.e)}</p>`,
      opts:L.map(x=>({h:`<span class="zh">${esc(x.z)}</span>`})),k:L.indexOf(l),say:l.z,wide:true,ex:tjAns({z:l.z,s:l.s,d:l.d,e:l.e})})}return out}
function tjPriceQ(kind){const n=tjRandPrice();const p=tjPrice(n);return{kind,h:kind==='hear'?`<p class="qp">Type the amount in yuan</p><button class="bigspk" data-act="tj-qsay" aria-label="Play again (R)">${IC.spk}</button>`:
  `<p class="qp">Type the amount in yuan</p><p class="tjqz zh">${esc(p.z)}</p>`,typed:true,num:n,say:p.z,listen:kind==='hear',ex:`<div class="tjans"><p class="tjbig">¥${n.toLocaleString()}</p><p class="zh tjaz" data-act="tj-say" data-t="${esc(p.z)}">${esc(p.z)}</p><p class="sdp tjpy">${p.h}</p></div>`}}
function tjQuiz(kind,o){if(!TD){tjLoad().then(()=>tjQuiz(kind,o)).catch(()=>toast('The trip data could not load.'));return}
  o=o||{};const t=tjS(),n=o.n||t.qo.n||10;let qs=[];
  if(kind==='hear'||kind==='read')for(let k=0;k<n;k++)qs.push(tjPriceQ(kind));
  else if(kind==='dialog')qs=tjDialogQ().slice(0,n);
  else{const sec=kind==='sign'?'signs':(o.sec||t.qo.sec);let pool=tjPool(sec).map(tjItem).filter(Boolean);if(kind!=='sign'&&!o.sec&&sec==='all')pool=pool.filter(it=>it.k!=='signs'||Math.random()<.3);
    const kinds=kind==='mix'?['mean','say','listen'].filter(k=>k!=='listen'||canHear('m')):[kind];
    for(const it of shuffle(pool)){if(qs.length>=n)break;const q=tjMC(it,pick(kinds));if(q)qs.push(q)}
    if(kind==='mix'&&!o.sec){const extra=[...tjDialogQ().slice(0,2),tjPriceQ('read'),...(canHear('m')?[tjPriceQ('hear')]:[])];qs=shuffle(qs.slice(0,Math.max(0,n-extra.length)).concat(extra))}}
  if(qs.length<2){toast('Not enough phrases here for a quiz. Choose a bigger set, such as All phrases.');return}
  if(kind==='listen'&&!canHear('m'))toast('No Mandarin voice is available, so listening questions may be silent.');
  TQ={kind,qs,i:0,ans:null,ok:0,wrong:[],t0:Date.now(),typed:'',sec:o.sec||''};go('trip','quiz')}
function tjPick(k){const q=TQ&&TQ.qs[TQ.i];if(!q||TQ.ans!=null||!q.opts)return;TQ.ans=k;const ok=k===q.k;tjQDone(q,ok)}
function tjTyped(){const q=TQ&&TQ.qs[TQ.i];if(!q||TQ.ans!=null)return;const v=(($('#tjin')||{}).value||'').replace(/[^\d]/g,'');TQ.typed=v;if(!v){toast('Type the amount first.');return}TQ.ans=9;tjQDone(q,+v===q.num)}
function tjQDone(q,ok){q.ok=ok;if(ok)TQ.ok++;else TQ.wrong.push(q);tjLog(ok);
  if(!ok&&q.id){const t=tjS(),x=t.p[q.id];if(x&&!isLearn(x)){t.p[q.id]={...x,due:Date.now()}}}save();render();if(q.say&&!q.listen)setTimeout(()=>tjSay(q.say,false,true),160)}
function tjQNext(){if(!TQ||TQ.ans==null)return;TQ.i++;TQ.ans=null;TQ.typed='';if(TQ.i>=TQ.qs.length){TQ.t1=Date.now();go('trip','qdone')}else render()}

/* ---------- numbers and prices ---------- */
const ND='零一二三四五六七八九',NP=['líng','yī','èr','sān','sì','wǔ','liù','qī','bā','jiǔ'];
function tjGroup(n,lead){const ds=[Math.floor(n/1000),Math.floor(n/100)%10,Math.floor(n/10)%10,n%10],U=[['千','qiān'],['百','bǎi'],['十','shí'],null];const out=[];let started=false,zero=false;
  ds.forEach((d,i)=>{if(d===0){if(started)zero=true;return}if(zero){out.push([['零','líng']]);zero=false}
    if(i===2&&d===1&&!started&&lead){out.push([U[2]]);started=true;return}
    const dg=d===2&&i<2?['两','liǎng']:[ND[d],NP[d]];out.push(U[i]?[dg,U[i]]:[dg]);started=true});return out}
/* a whole number as Chinese with spoken pinyin: feet of digit + unit, 一 and third-tone changes applied */
function tjNum(n,unit){let feet=[];if(n===0)feet=[[['零','líng']]];else if(n===2&&unit)feet=[[['两','liǎng']]];else{const w=Math.floor(n/10000),r=n%10000;
    if(w){feet=feet.concat(w===2?[[['两','liǎng']]]:tjGroup(w,true));feet[feet.length-1].push(['万','wàn']);if(r){if(r<1000)feet.push([['零','líng']]);feet=feet.concat(tjGroup(r,false))}}else feet=tjGroup(r,true)}
  if(unit)feet.push([unit]);
  const syl=[];feet.forEach((f,fi)=>f.forEach(([c,p],k)=>syl.push({c,p,d:p,f:fi,k})));const tone=p=>mTone(p);
  syl.forEach((s,i)=>{const nx=syl[i+1];if(s.c==='一'&&nx&&(nx.c==='百'||nx.c==='千'||nx.c==='万'||(n===1&&nx.c==='块')))s.p=tone(nx.d)===4?'yí':'yì'});
  for(let i=0;i<syl.length-1;i++){const a=syl[i],b=syl[i+1];if(a.f===b.f&&tone(a.p)===3&&tone(b.p)===3)a.p=markSyl(bare(a.p)+'2')}
  for(let i=0;i<syl.length-1;i++){const a=syl[i],b=syl[i+1];if(a.f!==b.f&&tone(a.p)===3&&tone(b.d)===3)a.p=markSyl(bare(a.p)+'2')}
  const z=syl.map(s=>s.c).join('');let h='',plain='';syl.forEach((s,i)=>{const pv=syl[i-1],sep=i&&(s.c==='块'||/[百千万零]/.test(pv.c))?' ':i&&/^[aoeāáǎàōóǒòēéěè]/.test(s.p)?"'":'';const ch=s.p!==s.d;h+=sep+`<span class="${S.set.tone?'m'+tone(s.p):''}${ch?' sdch':''}">${esc(s.p)}</span>`;plain+=sep+s.p});
  return{z,h,plain}}
const tjPrice=n=>tjNum(n,['块','kuài']);
function tjRandPrice(){const r=Math.random();if(r<.35)return 1+Math.floor(Math.random()*99);if(r<.75){const v=100+Math.floor(Math.random()*900);return Math.random()<.5?Math.round(v/10)*10:v}
  if(r<.95){const v=1000+Math.floor(Math.random()*9000);return Math.random()<.6?Math.round(v/100)*100:v}return Math.round((10000+Math.random()*40000)/500)*500}
function tjConv(n){const t=tjS(),r=parseFloat(t.rate);if(!r||!(r>0))return '';const v=n/r;return `≈ ${v.toLocaleString(undefined,{maximumFractionDigits:v<10?2:0})} ${esc((t.home||'USD').toUpperCase())}`}

/* ---------- views ---------- */
function viewTrip(){if(!TD){tjLoad().then(()=>{if(ROUTE.v==='trip')render()}).catch(()=>{if(ROUTE.v==='trip')app().innerHTML='<div class="page"><h1>Trip to China</h1><p class="lede">The trip data could not load. Reload the page to try again.</p></div>'});
    return `<div class="boot">${SEAL(64)}<p>Packing the phrasebook…</p></div>`}
  tjS();const a=ROUTE.a||'',[p0,p1]=[a.split('/')[0],a.split('/').slice(1).join('/')];
  switch(p0){case 'phr':return p1==='top'?tjViewTop():p1?tjViewSec(p1):tjViewBook();case 'mine':return tjViewMine();case 'play':return TS?tjViewPlay():tjViewHub();case 'done':return TS?tjViewDone():tjViewHub();
    case 'quiz':return TQ?tjViewQuiz():tjViewHub();case 'qdone':return TQ?tjViewQDone():tjViewHub();case 'practice':return tjViewPractice();
    case 'card':return p1?tjViewFull(p1):tjViewCards();case 'guide':return p1?tjViewChapter(p1):tjViewGuide();case 'prep':return tjViewPrep();
    case 'talk':return p1?tjViewTalk(p1):tjViewTalks();case 'money':return tjViewMoney();case 'sos':return tjViewSOS();default:return tjViewHub()}}
const tjBack=(href,label)=>`<a class="tjback" href="${href}">${IC.back}<span>${esc(label)}</span></a>`;
function tjHead(kick,title,lede,back){return `<header class="ph">${back||''}<p class="kick zh">${kick}</p><h1>${title}</h1>${lede?`<p class="lede">${lede}</p>`:''}</header>`}
const tjTile=(href,g,t,d,act)=>act?`<button class="dtile" data-act="${act}">${g}<span><b>${t}</b><small>${d}</small></span></button>`:`<a class="dtile" href="${href}">${g}<span><b>${t}</b><small>${d}</small></span></a>`;
const tjG=c=>`<span class="dg zh" aria-hidden="true">${c}</span>`;

function tjViewHub(){const t=tjS(),days=tjDays(),R=tjReady(),due=tjDueIds().length,newL=Math.max(0,t.np-t.day.n),hol=tjHolidays();
  const learned=tjLearned(TD.order),dep=tjDate(t.dep),ret=tjDate(t.ret);
  const nextG=TD.guide.find(g=>g.k.startsWith('g-')&&!t.read[g.k]),nextD=TD.dialogs.find(d=>!t.dl[d.k]);
  const prepOpen=TJPREP.map((x,i)=>({x,i})).filter(({i})=>!t.chk['prep'+i]);const prepNow=days==null?prepOpen.slice(0,2):prepOpen.filter(({x})=>days-x[0]<=7).slice(0,3);
  const cd=days==null?`<div class="tjcd none"><p class="tjcdl">When do you leave?</p><p class="hint">Set your dates for a countdown, a dated prep timeline and a check against Chinese public holidays.</p>
      <div class="tjdates"><label><span>Leave</span><input type="date" data-tjset="dep" value="${esc(t.dep||'')}"></label><label><span>Return</span><input type="date" data-tjset="ret" value="${esc(t.ret||'')}"></label></div></div>`:
    `<div class="tjcd"><p class="tjcdn">${days>0?days:days===0?'Today':'In China'}</p><p class="tjcdl">${days>1?'days to go':days===1?'day to go':days===0?'you fly':ret&&tjMid()<=ret?'enjoy the trip':'welcome home'}</p>
      <p class="mute">${esc(tjFmt(dep))}${ret?` to ${esc(tjFmt(ret))}`:''} · <a href="#/trip/prep">change</a></p>${hol.length?`<p class="tjwarn">${IC.flag} Your dates overlap ${esc(hol.map(h=>h[2]).join(', '))}: trains, flights and sights are packed. Book early.</p>`:''}</div>`;
  return `<div class="page tjh">${tjHead('中国之行 · 准备','Trip to China','The China Survival Guide, built into your trainer: every phrase with the pinyin as it is really spoken, show-this cards, dialogues, the travel guide and a prep plan for the weeks before you fly.')}
   <div class="tjtop">${cd}
    <div class="tjready"><div class="dial">${dialSVG(R.score)}<div class="dtx"><b>${Math.round(R.score*100)}%</b><span>ready</span></div></div>
     <ul class="tjparts">${R.parts.map(([l,d,n,,h])=>`<li><a href="${h}"><span>${esc(l)}</span><b>${Math.min(d,n)}<small> / ${n}</small></b></a><i style="--w:${Math.round(100*Math.min(1,d/Math.max(1,n)))}%"></i></li>`).join('')}</ul></div>
    <div class="tjtoday"><h2>Today</h2>
     <button class="tjgo pri" data-act="tj-review">${tjG('练')}<span><b>Phrase review</b><small>${due?plural(due,'phrase')+' due':'Nothing due'}${newL?`, up to ${newL} new`:''} · ${learned} of ${TD.order.length} learned</small></span></button>
     ${prepNow.length?`<div class="tjnext"><p class="tjsub">Prep to do</p>${prepNow.map(({x,i})=>`<button class="tjchk" data-act="tj-chk" data-k="prep${i}" aria-pressed="false"><i></i><span>${esc(x[1])}</span></button>`).join('')}<a class="lnkb" href="#/trip/prep">The whole timeline</a></div>`:''}
     <p class="tjsugg">${nextG?`Read next: <a href="#/trip/guide/${nextG.k}">${esc(nextG.t)}</a>. `:''}${nextD?`Practise: <a href="#/trip/talk/${nextD.k}">${esc(nextD.t)}</a>.`:''}</p></div></div>
   <section class="dsec"><h2>Learn and practise</h2><div class="dtiles">
    ${tjTile('#/trip/phr',tjG('句'),'Phrasebook',`${TD.order.length} phrases in ${TD.sections.length} situations, searchable, with audio`)}
    ${tjTile('#/trip/phr/top',tjG('廿'),'Top 20 essentials',`${tjLearned(TD.top)} of 20 learned. If you learn nothing else, learn these`)}
    ${tjTile('#/trip/practice',tjG('测'),'Quizzes','Meaning, saying it, listening, signs, conversations and prices')}
    ${tjTile('#/trip/talk',tjG('谈'),'Dialogues',`${TD.dialogs.length} real situations to read, practise${AI?' and role-play with Claude':''}`)}
    ${tjTile('#/trip/money',tjG('钱'),'Prices and numbers','Hear, read and say prices; convert to your currency')}
    ${tjTile('#/trip/mine',tjG('星'),'My phrases',`${Object.keys(t.star).length} starred${t.mine.length?`, ${t.mine.length} of your own`:''}${AI?'. Ask Claude how to say anything':''}`)}</div></section>
   <section class="dsec"><h2>On the trip</h2><div class="dtiles">
    ${tjTile('#/trip/card',tjG('看'),'Show-this cards','Full-screen messages for taxis, allergies and emergencies, plus your own addresses')}
    ${tjTile('#/trip/sos',`<span class="dg sos" aria-hidden="true">${IC.sos}</span>`,'SOS','Emergency numbers to tap, key phrases, a lost passport')}
    ${tjTile('#/trip/guide',tjG('南'),'Travel guide',`${TD.guide.filter(g=>g.k.startsWith('g-')).length} chapters: entry, money, transport, food, etiquette, safety`)}
    ${tjTile('#/trip/prep',tjG('备'),'Prep and packing',`${TJPREP.filter((x,i)=>t.chk['prep'+i]).length} of ${TJPREP.length} tasks done; packing list and apps`)}</div></section>
   <section class="dsec"><h2>Settings</h2><div class="popts tjset"><label class="fsel"><span>New phrases a day</span><select data-tjnum="np">${[5,10,15,20,30].map(n=>`<option${t.np===n?' selected':''}>${n}</option>`).join('')}</select></label>
     <div class="seg sm" role="group" aria-label="Card directions">${[['rec','Chinese → English'],['prod','English → Chinese'],['lis','Listening']].map(([k,l])=>`<button data-act="tj-dir" data-v="${k}" aria-pressed="${!!t.dirs[k]}">${l}</button>`).join('')}</div>
     <button class="btn sm ghost" data-act="tj-reset">${IC.undo} Reset trip progress</button></div></section></div>`}

/* phrase rows */
function tjRow(id,o){const it=tjItem(id);if(!it)return '';o=o||{};const st=tjSt(id),t=tjS();
  return `<div class="tjrow st-${st}" data-act="tj-open" data-id="${esc(id)}" role="button" tabindex="0" aria-label="${esc(it.z)}: ${esc(it.e)}">
   <div class="tjrz zh" lang="zh-Hans">${esc(it.z)}</div>
   <div class="tjrr"><p class="sdp tjpy">${tjPy(it)}</p>${tjDict(it)}<p class="tje">${tjRich(it.e)}</p>${it.n?`<p class="tjn">${tjRich(it.n)}</p>`:''}</div>
   <div class="tjra">${tjSpk(it.z)}<button class="ib tjstar" data-act="tj-star" data-id="${esc(id)}" aria-pressed="${!!t.star[id]}" aria-label="${t.star[id]?'Unstar':'Star'}">${t.star[id]?IC.starf:IC.star}</button><i class="tjdot" title="${TJST[st]}"></i></div></div>`}
function tjRows(rows){let h='';for(const r of rows)h+=typeof r==='string'?tjRow(r):`<h3 class="tjsubh">${esc(r.h)}</h3>`;return `<div class="tjrows">${h}</div>`}
function tjProg(ids){const L=tjLearned(ids),P=tjS().p,started=ids.filter(id=>P[id]).length;return `<span class="tjbar" title="${L} learned, ${started-L} learning"><i style="width:${Math.round(100*L/Math.max(1,ids.length))}%"></i><i class="l" style="width:${Math.round(100*(started-L)/Math.max(1,ids.length))}%"></i></span>`}
function tjSearch(q){q=q.trim();if(!q)return[];const ql=q.toLowerCase(),qn=norm(ql),cj=/[\u3400-\u9fff]/.test(q);const out=[];
  for(const id of TD.order){const it=TD.items[id];let sc=0;if(cj){if(it.z.includes(q))sc=it.z===q?10:5}
    else{if(it._q.includes(ql))sc=new RegExp('\\b'+ql.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).test(it._q)?6:3;if(qn.length>1&&it._p.includes(qn))sc=Math.max(sc,it._p.startsWith(qn)?7:4)}
    if(sc)out.push([sc,id])}
  return out.sort((a,b)=>b[0]-a[0]).map(x=>x[1])}
function tjViewBook(){const q=TJ.q;const res=q?tjSearch(q):null;
  return `<div class="page tjbook">${tjHead('常用语','Phrasebook','Tap a phrase for the full entry, or the speaker to hear it. Syllables in red change tone in speech; the dictionary form follows in grey.',tjBack('#/trip','Trip'))}
   <div class="tjsearch">${IC.search}<input id="tjq" type="search" placeholder="Search English, pinyin (xiexie) or Chinese" value="${esc(q)}" autocomplete="off" aria-label="Search phrases"></div>
   ${res?`<p class="hint">${res.length?plural(res.length,'phrase'):'Nothing found. Try another word, or pinyin without tones.'}</p>${tjRows(res.slice(0,TJ.n))}${res.length>TJ.n?`<button class="btn ghost" data-act="tj-more">Show more</button>`:''}`:
   `<div class="tjsecs">${[['top','Top 20 essentials','最重要的二十句',TD.top]].concat(TD.sections.map(s=>[s.k,s.en,s.zh,s.ids])).map(([k,en,zh,ids])=>`<a class="tjsec" href="#/trip/phr/${k}"><span class="zh">${esc(zh)}</span><b>${esc(en)}</b><small>${ids.length} · ${tjLearned(ids)} learned</small>${tjProg(ids)}</a>`).join('')}</div>`}</div>`}
function tjViewTop(){return `<div class="page tjsecv">${tjHead('最重要的二十句','Top 20 essentials','These twenty lines get you through most days. Learn them first.',tjBack('#/trip/phr','Phrasebook'))}
   <div class="acts"><button class="btn pri" data-act="tj-studyset" data-v="top">${IC.study} Learn these</button><button class="btn" data-act="tj-quizset" data-v="top">${IC.practice} Quiz</button>${tjProg(TD.top)}</div>${tjRows(TD.top)}</div>`}
function tjViewSec(k){const s=TD.sec[k];if(!s)return tjViewBook();const i=TD.sections.indexOf(s),prev=TD.sections[i-1],next=TD.sections[i+1];
  const also=[...s.g.map(g=>TD.gd[g]?`<a href="#/trip/guide/${g}">${esc(TD.gd[g].t)}</a>`:''),...s.c.map(n=>`<a href="#/trip/card/${n}">Card ${n}: ${esc(TD.cards[n-1].t)}</a>`)].filter(Boolean);
  return `<div class="page tjsecv">${tjBack('#/trip/phr','Phrasebook')}<header class="ph"><p class="kick">Phrases ${i+1} of ${TD.sections.length} · ${plural(s.ids.length,'entry','entries')}</p><h1>${esc(s.en)}</h1>
   <p class="tjzt"><span class="zh">${esc(s.zh)}</span> <span class="sdp mute">${esc(s.py)}</span></p><p class="lede">${tjRich(s.intro)}</p>${also.length?`<p class="tjalso">See also ${also.join(' · ')}</p>`:''}</header>
   <div class="acts"><button class="btn pri" data-act="tj-studyset" data-v="${k}">${IC.study} Learn this section</button><button class="btn" data-act="tj-quizset" data-v="${k}">${IC.practice} Quiz</button>${tjProg(s.ids)}<small class="mute">${tjLearned(s.ids)} of ${s.ids.length} learned</small></div>
   ${tjRows(s.rows)}<nav class="tjnav">${prev?`<a href="#/trip/phr/${prev.k}">${IC.back} ${esc(prev.en)}</a>`:'<span></span>'}${next?`<a href="#/trip/phr/${next.k}">${esc(next.en)} ${IC.next}</a>`:''}</nav></div>`}
function tjViewMine(){const t=tjS(),stars=Object.keys(t.star).filter(tjItem);
  return `<div class="page tjsecv">${tjHead('我的','My phrases','Star any phrase to collect it here. Starred phrases come first when you learn new ones.',tjBack('#/trip','Trip'))}
   ${AI?tjAskBox():''}
   ${t.mine.length?`<section class="dsec"><h2>Your own phrases</h2><div class="tjrows">${t.mine.map((m,i)=>`<div class="tjrow mine st-${tjSt('my:'+m.z)}" data-act="tj-open" data-id="${esc('my:'+m.z)}" role="button" tabindex="0"><div class="tjrz zh">${esc(m.z)}</div><div class="tjrr"><p class="sdp tjpy">${esc(m.py||'')}</p><p class="tje">${esc(m.e||'')}</p>${m.n?`<p class="tjn">${esc(m.n)}</p>`:''}<p class="tjsrc">From Claude</p></div><div class="tjra">${tjSpk(m.z)}<button class="ib" data-act="tj-delmine" data-v="${i}" aria-label="Delete">${IC.x}</button><i class="tjdot"></i></div></div>`).join('')}</div></section>`:''}
   <section class="dsec"><h2>Starred</h2>${stars.length?`<div class="acts"><button class="btn pri" data-act="tj-studyset" data-v="mine">${IC.study} Learn these</button><button class="btn" data-act="tj-quizset" data-v="mine">${IC.practice} Quiz</button></div>${tjRows(stars)}`:'<p class="mute">Nothing starred yet. Tap the star beside any phrase in the phrasebook.</p>'}</section></div>`}
function tjAskBox(){const a=TJ.ask;return `<section class="blk tjask"><h3>${IC.spark} How do I say…?</h3><p class="hint">Anything the phrasebook does not cover. Claude gives the Chinese, the spoken pinyin and a usage tip; save it to learn it with the rest.</p>
   <form class="typed" onsubmit="return false"><div class="tin"><input id="tjask" placeholder="e.g. Can you recommend a dish without meat?" value="${esc(a&&a.q||'')}" ${a&&a.busy?'disabled':''} aria-label="What do you want to say?"><button class="btn" data-act="tj-ask" ${a&&a.busy?'disabled':''}>${a&&a.busy?'Asking…':'Ask Claude'}</button></div></form>
   ${a&&a.res?`<div class="tjres">${a.res.z?`<p class="zh tjaz" data-act="tj-say" data-t="${esc(a.res.z)}">${esc(a.res.z)}</p><p class="sdp tjpy">${esc(a.res.py)}</p><p class="tje">${esc(a.res.e)}</p>${a.res.n?`<p class="tjn">${esc(a.res.n)}</p>`:''}
     <div class="acts">${tjSpk(a.res.z)}${tjSpk(a.res.z,'',true)}<button class="btn sm" data-act="tj-savemine">${IC.star} Save to my phrases</button></div>`:`<div class="aiout">${aiFmt(a.res.raw||'')}</div>`}</div>`:''}</section>`}

/* the phrase sheet */
function tjOpen(id){const it=tjItem(id);if(!it)return;const t=tjS(),x=t.p[id];const chars=uniq([...it.z].filter(ch=>BY[ch]));
  openSheet(`<div class="tjsheet"><p class="kick">${esc(it.k==='mine'?'My phrase':it.k==='top'?'Top 20':(TD.sec[it.k]||{}).en||'')}</p><p class="zh tjbigz">${esc(it.z)}</p>
   <p class="sdp tjpy big">${tjPy(it)}</p>${tjDict(it)}<p class="tje big">${tjRich(it.e)}</p>${it.n?`<p class="tjn">${tjRich(it.n)}</p>`:''}
   <div class="acts c">${tjSpk(it.z,'Play')}${tjSpk(it.z,'Play slowly',true)}<button class="btn sm ghost" data-act="tj-star" data-id="${esc(id)}" aria-pressed="${!!t.star[id]}">${t.star[id]?IC.starf+' Starred':IC.star+' Star'}</button>
    <a class="btn sm ghost" href="#/trip/card/${encodeURIComponent('p:'+id)}">${IC.card} Show full screen</a>${x&&!isDue(x,Date.now())?`<button class="btn sm ghost" data-act="tj-soon" data-id="${esc(id)}">${IC.clock} Review today</button>`:''}</div>
   <p class="stline">${x?`${TJST[stOf(x)]}${x.st===2?` · next review ${fmt(Math.max(1,(x.due-dayStart())/DAY))}`:''}`:'Not learned yet: it will come up in your phrase review.'}</p>
   ${chars.length?`<section class="blk"><h3>Characters from your 714</h3><div class="ccs">${chars.map(c=>chipC(c)).join('')}</div></section>`:''}</div>`,'tjp')}

/* phrase review */
function tjViewPlay(){const c=TS.q[TS.i],it=tjItem(c.id);if(!it){TS.i++;return TS.i<TS.q.length?tjViewPlay():tjViewDone()}
  const n=TS.q.length,x=tjS().p[c.id];
  const bar=`<div class="sbar"><a class="ib" href="#/trip" aria-label="Leave (Esc)">${IC.x}</a><div class="prog" role="progressbar" aria-valuenow="${TS.i}" aria-valuemax="${n}"><i style="width:${Math.round(100*TS.i/n)}%"></i></div><p class="qn"><span>${TS.i+1} of ${n}</span><span class="okn">${TS.ok} right</span></p></div>`;
  const tag=c.nw?'<p class="stag new">New phrase</p>':`<p class="stag">${c.dir==='prod'?'Say it in Chinese':c.dir==='lis'?'What did you hear?':'What does it mean?'}</p>`;
  let front='';if(c.dir==='prod')front=`<p class="qmean">${esc(it.e)}</p><p class="hint">Say it aloud, then check.</p>`;
  else if(c.dir==='lis')front=`<button class="bigspk" data-act="tj-say" data-t="${esc(it.z)}" aria-label="Play again (R)">${IC.spk}</button>`;
  else front=`<p class="tjqz zh">${esc(it.z)}</p>${c.nw?'':'<p class="hint">Recall the meaning and the sound, then check.</p>'}`;
  const back=TS.flip||c.nw?`${c.dir==='rec'?'':`<p class="tjqz zh">${esc(it.z)}</p>`}<p class="sdp tjpy big">${tjPy(it)}</p>${tjDict(it)}<p class="tje big">${tjRich(it.e)}</p>${it.n?`<p class="tjn">${tjRich(it.n)}</p>`:''}<div class="acts c">${tjSpk(it.z)}${tjSpk(it.z,'',true)}</div>`:'';
  if(c.nw&&!TS.flip)TS.flip=true;
  const grades=TS.flip?`<div class="gbar" role="group" aria-label="How well did you know it?">${[[1,'Again','Forgot'],[2,'Hard','With effort'],[3,'Good','Recalled'],[4,'Easy','Instantly']].map(([g,l,d])=>`<button class="gb g${g}" data-act="tj-grade" data-g="${g}"><b>${l}</b><small>${preview(x,g)}</small><kbd>${g}</kbd></button>`).join('')}</div>`:
    `<div class="gbar one"><button class="btn pri big" data-act="tj-flip">Show answer <kbd>Space</kbd></button></div>`;
  return `<div class="study drill tjplay">${bar}${tag}<div class="qbox">${front}${back}</div>${grades}</div>`}
function tjViewDone(){const secs=Math.round(((TS.t1||Date.now())-TS.t0)/1000),t=tjS();
  return `<div class="page done"><div class="seal-lg">${SEAL(84)}</div><h1>${esc(TS.title)}: ${TS.n} answered</h1><p class="lede">${TS.n?Math.round(100*TS.ok/TS.n)+'% remembered':''}${TS.nw?`, ${plural(TS.nw,'new phrase')}`:''} in ${secs<90?plural(secs,'second'):plural(Math.round(secs/60),'minute')}. ${tjDueIds().length?`${plural(tjDueIds().length,'phrase')} still due.`:'Nothing else is due today.'}</p>
   <div class="acts"><button class="btn pri" data-act="tj-review">${IC.study} Keep going</button><a class="btn" href="#/trip/practice">${IC.practice} Quizzes</a><a class="btn ghost" href="#/trip">Trip</a></div></div>`}

/* quizzes */
function tjViewPractice(){const t=tjS();
  return `<div class="page">${tjHead('测验','Quizzes','Short quizzes on the phrasebook. Phrases you miss come back in your phrase review.',tjBack('#/trip','Trip'))}
   <div class="popts"><label class="fsel"><span>Phrases from</span><select data-tjq="sec">${[['all','All phrases'],['learned','Phrases I have learned'],['top','Top 20 essentials'],['mine','My starred phrases'],...TD.sections.map(s=>[s.k,s.en])].map(([v,l])=>`<option value="${v}"${t.qo.sec===v?' selected':''}>${esc(l)}</option>`).join('')}</select></label>
    <div class="seg sm" role="group" aria-label="Questions">${[10,20,30].map(n=>`<button data-act="tj-qn" data-v="${n}" aria-pressed="${t.qo.n===n}">${n}</button>`).join('')}</div></div>
   <div class="dtiles">${Object.entries(TQN).map(([k,[n,g,d]])=>`<button class="dtile" data-act="tj-quiz" data-v="${k}">${tjG(g)}<span><b>${esc(n)}</b><small>${esc(d)}</small></span></button>`).join('')}</div></div>`}
function tjViewQuiz(){const q=TQ.qs[TQ.i],n=TQ.qs.length,a=TQ.ans;
  const bar=`<div class="sbar"><a class="ib" href="#/trip/practice" aria-label="Leave (Esc)">${IC.x}</a><div class="prog" role="progressbar" aria-valuenow="${TQ.i}" aria-valuemax="${n}"><i style="width:${Math.round(100*TQ.i/n)}%"></i></div><p class="qn"><span>${TQ.i+1} of ${n}</span><span class="okn">${TQ.ok} right</span></p></div>`;
  let body;if(q.typed)body=`<div class="qbox">${q.h}<form class="typed" onsubmit="return false"><div class="tin"><span class="tjyen">¥</span><input id="tjin" inputmode="numeric" autocomplete="off" value="${esc(TQ.typed)}" ${a!=null?'disabled':''} aria-label="Amount in yuan"><button class="btn" data-act="tj-typed" ${a!=null?'disabled':''}>Check</button></div></form>${a!=null?tjFb(q):''}</div>`;
  else body=`<div class="qbox">${q.h}<div class="opts${q.wide?' wide':''}" role="group" aria-label="Answers">${q.opts.map((o,k)=>{const cls=a==null?'':k===q.k?' right':k===a?' wrong':' dim';return `<button class="opt${cls}" data-act="tj-pick" data-k="${k}" ${a!=null?'aria-disabled="true"':''}><kbd>${k+1}</kbd><span class="oh">${o.h}</span>${a!=null&&k===q.k?'<svg class="circ" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><path d="M50 4C18 4 4 16 4 31s18 26 46 26 46-10 46-26S78 3 44 6"/></svg>':''}</button>`}).join('')}</div>${a!=null?tjFb(q):''}</div>`;
  return `<div class="study drill tjquiz">${bar}<p class="stag">${esc(TQN[q.kind]?TQN[q.kind][0]:'Quiz')}</p>${body}${a!=null?`<div class="gbar one"><button class="btn pri big" data-act="tj-qnext">${TQ.i+1<n?'Next':'Finish'} <kbd>Enter</kbd></button></div>`:''}</div>`}
function tjFb(q){return `<div class="dfb ${q.ok?'ok':'no'}" role="status"><p class="fbh">${q.ok?IC.check+' Right':'Not this time'}${q.typed&&!q.ok?`: you typed ¥${esc(TQ.typed)}`:''}${q.say?tjSpk(q.say):''}</p>${q.ex||''}</div>`}
function tjViewQDone(){const n=TQ.qs.length,pct=Math.round(100*TQ.ok/n),secs=Math.round(((TQ.t1||Date.now())-TQ.t0)/1000);
  return `<div class="page done"><div class="seal-lg">${SEAL(84)}</div><h1>${esc(TQN[TQ.kind][0])}: ${TQ.ok} of ${n}</h1><p class="lede">${pct}% right in ${secs<90?plural(secs,'second'):plural(Math.round(secs/60),'minute')}. ${pct>=90?'Excellent.':pct>=70?'Solid work.':'Run it again to fix what slipped.'}</p>
   ${TQ.wrong.length?`<section class="blk"><h3>To revisit</h3>${TQ.wrong.map(q=>`<div class="wqi">${q.ex}</div>`).join('')}</section>`:''}
   <div class="acts"><button class="btn pri" data-act="tj-quiz" data-v="${TQ.kind}" data-sec="${esc(TQ.sec)}">${IC.practice} Again</button><a class="btn" href="#/trip/practice">All quizzes</a><a class="btn ghost" href="#/trip">Trip</a></div></div>`}

/* show-this cards */
const TJAL=['花生','坚果','芝麻','海鲜','贝类','虾','鸡蛋','牛奶','小麦','麸质','大豆','青霉素'];
const TJALE={'青霉素':'penicillin','虾':'shrimp'};
function tjAlItem(z){const it=TD.items[z];return it?{z,py:it.py,e:TJALE[z]||it.e}:z==='青霉素'?{z,py:'qīngméisù',e:'penicillin'}:{z,py:'',e:z}}
function tjViewCards(){const t=tjS();
  return `<div class="page tjcards">${tjHead('请看','Show-this cards','When it matters, show instead of speaking. Each card opens full screen; turn the brightness up. The speaker button reads the card aloud for the other person.',tjBack('#/trip','Trip'))}
   <div class="tjcgrid">${TD.cards.map(c=>`<a class="tjctile" href="#/trip/card/${c.n}"><span class="tjcn">${c.n}</span><b>${esc(c.t)}</b><span class="zh">${esc(c.z)}</span><small>Show to ${esc(c.for)}</small></a>`).join('')}</div>
   <section class="dsec"><h2>Your addresses</h2><p class="hint">Copy each address in Chinese characters from your booking, Amap or a hotel card. Each becomes a full-screen “Please take me to…” card.</p>
    ${t.addrs.length?`<div class="tjaddrs">${t.addrs.map((a,i)=>`<div class="tjaddr"><a href="#/trip/card/a${i}"><b>${esc(a.n||'Address '+(i+1))}</b><span class="zh">${esc(a.z)}</span></a><button class="ib" data-act="tj-deladdr" data-v="${i}" aria-label="Delete ${esc(a.n||'address')}">${IC.x}</button></div>`).join('')}</div>`:''}
    <form class="tjform" onsubmit="return false"><label><span>Name, for you</span><input id="tjan" placeholder="Hotel in Beijing"></label><label><span>Address in Chinese</span><textarea id="tjaz" rows="2" class="zh" lang="zh-Hans" placeholder="北京市东城区…"></textarea></label><button class="btn" data-act="tj-addaddr">Add address card</button></form></section>
   <section class="dsec"><h2>Your allergy card</h2><p class="hint">Tick everything you must avoid. The card says you are allergic and cannot eat even a little.</p>
    <div class="tjals">${TJAL.map(z=>{const a=tjAlItem(z);return `<button class="chip${t.al.includes(z)?' on':''}" data-act="tj-al" data-v="${z}" aria-pressed="${t.al.includes(z)}"><span class="zh">${z}</span> ${esc(a.e)}</button>`}).join('')}</div>
    <div class="acts"><a class="btn${t.al.length?'':' dis'}" href="#/trip/card/allergy" ${t.al.length?'':'aria-disabled="true"'}>${IC.card} Open my allergy card</a></div></section></div>`}
function tjCardData(k){const t=tjS();
  if(/^\d+$/.test(k)){const c=TD.cards[+k-1];return c&&{z:c.z,w:c.w,s:c.s,d:c.d,e:c.e,blank:c.blank,title:`Card ${c.n} · ${c.t}`,foot:`Show to ${c.for}`,n:c.n}}
  if(/^a\d+$/.test(k)){const a=t.addrs[+k.slice(1)];if(!a)return null;const c=TD.cards[0];return{z:c.z,w:c.w,s:c.s,e:c.e,addr:a.z,title:a.n||'Your address',foot:'Show to taxi and Didi drivers'}}
  if(k==='allergy'){if(!t.al.length)return null;const L=t.al.map(tjAlItem);const z=`我对${L.map(a=>a.z).join('、')}严重过敏，一点儿都不能吃。`;
    return{z,w:['我对'].concat(L.map((a,i)=>a.z+(i<L.length-1?'、':''))).concat(['严重','过敏，','一点儿','都','不能','吃。']),py:`Wǒ duì ${L.map(a=>a.py).join(', ')} yánzhòng guòmǐn, yìdiǎnr dōu bù néng chī.`,
      e:`I am severely allergic to ${L.map(a=>a.e).join(', ')} and cannot eat even a little.`,title:'Your allergy card',foot:'Show to restaurants and food stalls'}}
  if(k.startsWith('p:')){const it=tjItem(k.slice(2));return it&&{z:it.z,s:it.s,py:it.py,d:it.d,e:it.e,title:'Phrase',foot:''}}return null}
function tjViewFull(k){const c=tjCardData(k);if(!c)return tjViewCards();const t=tjS();const words=c.w||[c.z];
  return `<div class="tjfull"><div class="tjfbar"><a class="ib" href="#/trip/card" aria-label="Close (Esc)">${IC.x}</a><p><b>${esc(c.title)}</b></p><span class="tjplease zh">请看</span></div>
   <div class="tjfmsg" id="tjfit"><p class="zh tjfz" lang="zh-Hans">${words.map(w=>`<span>${esc(w)}</span>`).join('')}</p>${c.addr?`<p class="zh tjfaddr" lang="zh-Hans">${esc(c.addr)}</p>`:''}${c.blank&&!c.addr?`<div class="tjblank">${t.addrs.length?`<p class="hint">Or show one of your addresses:</p><div class="acts c">${t.addrs.map((a,i)=>`<a class="btn sm" href="#/trip/card/a${i}">${esc(a.n||'Address '+(i+1))}</a>`).join('')}</div>`:'<i></i><i></i><p class="hint">Show the address in Chinese next to this card, or add it under Your addresses.</p>'}</div>`:''}</div>
   <div class="tjffoot"><div><p class="sdp tjpy">${c.s?tjPy(c):esc(c.py||'')}</p><p class="tje">${esc(c.e)}</p>${c.foot?`<p class="mute">${esc(c.foot)}</p>`:''}</div>
    <div class="acts">${tjSpk(c.z+(c.addr?'，'+c.addr:''),'Read it aloud')}${tjSpk(c.z+(c.addr?'，'+c.addr:''),'Read it slowly',true)}</div></div></div>`}
function tjFit(){const box=$('#tjfit');if(!box)return;const p=box.querySelector('.tjfz'),ad=box.querySelector('.tjfaddr');if(!p)return;
  const H=box.clientHeight,Wd=box.clientWidth;let lo=18,hi=Math.min(150,Wd/2.2),best=lo;
  for(let k=0;k<14;k++){const m=(lo+hi)/2;p.style.fontSize=m+'px';if(ad)ad.style.fontSize=Math.max(18,m*.8)+'px';if(box.scrollHeight<=H+2&&p.scrollWidth<=Wd+2){best=m;lo=m}else hi=m}
  p.style.fontSize=best+'px';if(ad)ad.style.fontSize=Math.max(18,best*.8)+'px'}

/* guide */
function tjViewGuide(){const t=tjS(),G=TD.guide.filter(g=>g.k.startsWith('g-'));
  return `<div class="page">${tjHead('旅行指南','Travel guide','What to know and set up, from entry rules to table manners. Facts checked in December 2026; rules change, so confirm them before you travel.',tjBack('#/trip','Trip'))}
   <ol class="tjtoc">${G.map((g,i)=>`<li class="${t.read[g.k]?'rd':''}"><a href="#/trip/guide/${g.k}"><span class="tjtn">${i+1}</span><span><b>${esc(g.t)}</b><small>${g.dek.replace(/<[^>]+>/g,'')}</small></span><span class="zh">${esc(g.zh)}</span>${t.read[g.k]?`<i class="tjok" title="Read">${IC.check}</i>`:''}</a></li>`).join('')}</ol>
   <p><a href="#/trip/guide/l-sources">Sources</a> · <a href="#/trip/prep">Packing list and apps</a> · <a href="#/trip/sos">Emergency numbers</a></p></div>`}
function tjViewChapter(k){const g=TD.gd[k];if(!g)return tjViewGuide();const t=tjS();if(k.startsWith('g-')&&!t.read[k]){t.read[k]=today();save()}
  const G=TD.guide.filter(x=>x.k.startsWith('g-')),i=G.indexOf(g),prev=G[i-1],next=G[i+1];
  return `<div class="page tjch">${tjBack('#/trip/guide','Travel guide')}<header class="ph"><p class="kick">${i>=0?`Guide ${i+1} of ${G.length}`:'Guide'}</p><h1>${esc(g.t)}</h1><p class="tjzt"><span class="zh">${esc(g.zh)}</span> <span class="sdp mute">${esc(g.py)}</span></p><p class="lede">${g.dek}</p>
   ${g.subs.length>2?`<p class="tjalso">In this chapter: ${g.subs.map(([id,tt])=>`<a href="#${id}" data-act="jump" data-v="${id}">${esc(tt)}</a>`).join(' · ')}</p>`:''}
   ${g.phr.length?`<p class="tjalso">Phrases: ${g.phr.map(x=>TD.sec[x]?`<a href="#/trip/phr/${x}">${esc(TD.sec[x].en)}</a>`:'').join(' · ')}</p>`:''}</header>
   <article class="tjg">${g.html}</article><nav class="tjnav">${prev?`<a href="#/trip/guide/${prev.k}">${IC.back} ${esc(prev.t)}</a>`:'<span></span>'}${next?`<a href="#/trip/guide/${next.k}">${esc(next.t)} ${IC.next}</a>`:''}</nav></div>`}

/* prep */
function tjViewPrep(){const t=tjS(),days=tjDays(),dep=tjDate(t.dep),hol=tjHolidays();
  const row=(x,i)=>{const done=!!t.chk['prep'+i];let when='',cls='';if(dep){const d=new Date(dep.getTime()-x[0]*DAY);const diff=Math.round((d-tjMid())/DAY);when=x[0]===0?'Departure day':tjFmt(d);if(!done){if(diff<0)cls='late';else if(diff<=3)cls='soon'}}else when=x[0]===0?'Departure day':x[0]>=42?`${Math.floor(x[0]/7)}+ weeks before`:x[0]>=14?`${Math.floor(x[0]/7)} weeks before`:plural(x[0],'day')+' before';
    return `<li class="${done?'done':''} ${cls}"><button class="tjchk" data-act="tj-chk" data-k="prep${i}" aria-pressed="${done}"><i></i><span>${esc(x[1])}</span></button><span class="tjwhen">${esc(when)}${cls==='late'?' · overdue':cls==='soon'?' · soon':''}</span><a class="tjrd" href="${tjHref(x[2])}" aria-label="Read about it">${IC.read}</a></li>`};
  const packAll=TD.pack.reduce((a,g)=>a+g.items.length,0),packD=Object.keys(t.chk).filter(k=>k.startsWith('pk')&&t.chk[k]).length;
  return `<div class="page tjprep">${tjHead('准备','Prep and packing','A dated plan for the weeks before you fly, the packing list and the apps to set up at home. Ticks are saved.',tjBack('#/trip','Trip'))}
   <section class="dsec"><h2>Your trip</h2><div class="tjdates"><label><span>Leave</span><input type="date" data-tjset="dep" value="${esc(t.dep||'')}"></label><label><span>Return</span><input type="date" data-tjset="ret" value="${esc(t.ret||'')}"></label>
    <label><span>Home currency</span><input data-tjset="home" value="${esc(t.home||'USD')}" maxlength="4" class="tjcur"></label><label><span>Yuan per 1 ${esc((t.home||'USD').toUpperCase())}</span><input data-tjset="rate" inputmode="decimal" value="${esc(t.rate||'')}" placeholder="today’s rate" class="tjcur"></label></div>
    ${days!=null?`<p class="tjcdline"><b>${days>0?plural(days,'day'):days===0?'Today':'Trip under way'}</b>${days>0?' to go':''}.</p>`:''}${hol.map(h=>`<p class="tjwarn">${IC.flag} ${esc(h[2])}: ${esc(tjFmt(tjDate(h[0])))}${h[0]!==h[1]?` to ${esc(tjFmt(tjDate(h[1])))}`:''}. Public holiday: book trains, hotels and sights early.</p>`).join('')}</section>
   <section class="dsec"><h2>Timeline <small class="mute">${TJPREP.filter((x,i)=>t.chk['prep'+i]).length} of ${TJPREP.length} done</small></h2><ul class="tjtl">${TJPREP.map(row).join('')}</ul></section>
   <section class="dsec"><h2>Packing <small class="mute">${packD} of ${packAll}</small></h2><div class="tjpack">${TD.pack.map((g,gi)=>`<div><h3>${esc(g.h)}</h3>${g.items.map((it,ii)=>{const k='pk'+gi+'.'+ii;return `<button class="tjchk" data-act="tj-chk" data-k="${k}" aria-pressed="${!!t.chk[k]}"><i></i><span>${esc(it)}</span></button>`}).join('')}</div>`).join('')}</div></section>
   <section class="dsec"><h2>Apps to set up at home</h2><div class="ttw"><table class="ttab tjapps"><thead><tr><th></th><th>App</th><th>What it is for</th><th>Notes</th></tr></thead><tbody>${TD.apps.map((r,i)=>{const k='app'+i;return `<tr class="${t.chk[k]?'done':''}"><td><button class="tjchk sq" data-act="tj-chk" data-k="${k}" aria-pressed="${!!t.chk[k]}" aria-label="Installed"><i></i></button></td>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`}).join('')}</tbody></table></div>
    <p class="hint">Your eSIM or VPN must be working for Google, WhatsApp and Instagram. Chinese apps work best with the VPN off.</p></section>
   <div class="acts"><button class="btn ghost" data-act="tj-clearchk">${IC.undo} Clear all ticks</button></div></div>`}

/* dialogues */
function tjViewTalks(){const t=tjS();return `<div class="page">${tjHead('对话','Dialogues',`Real situations, line by line. Read them with audio, then practise your side from the English${AI?', then role-play the scene with Claude':''}.`,tjBack('#/trip','Trip'))}
   <div class="dtiles">${TD.dialogs.map(d=>`<a class="dtile${t.dl[d.k]?' tjdone':''}" href="#/trip/talk/${d.k}">${tjG(esc(d.zh[0]))}<span><b>${esc(d.t)}</b><small><span class="zh">${esc(d.zh)}</span> · with a ${esc(d.who.toLowerCase())} · ${d.lines.length} lines${t.dl[d.k]?' · practised':''}</small></span></a>`).join('')}</div>
   <div class="acts"><button class="btn" data-act="tj-quiz" data-v="dialog">${IC.practice} Quiz: what would you say?</button></div></div>`}
function tjViewTalk(k){const d=TD.dg[k];if(!d)return tjViewTalks();const m=TJ.mode[k]||'read',rev=TJ.talk[k]||(TJ.talk[k]={});const t=tjS();
  const line=(l,i)=>{const you=l.w==='you',hide=m==='practise'&&you&&!rev[i];
    return `<div class="tjl ${you?'you':'them'}"><p class="tjwho">${you?'You':esc(d.who)}</p>${hide?`<p class="tje">${esc(l.e)}</p><button class="btn sm" data-act="tj-reveal" data-k="${k}" data-v="${i}">Say it aloud, then reveal</button>`:
      `<p class="zh tjlz" data-act="tj-say" data-t="${esc(l.z)}">${esc(l.z)}</p><p class="sdp tjpy">${tjPy(l)}</p>${l.d?`<p class="tjd"><span>dictionary</span> ${esc(l.d)}</p>`:''}<p class="tje">${esc(l.e)}</p><div class="tjla">${tjSpk(l.z)}${tjSpk(l.z,'',true)}</div>`}</div>`};
  const rp=TJ.rp[k];
  return `<div class="page tjtalk">${tjBack('#/trip/talk','Dialogues')}<header class="ph"><p class="kick">With a ${esc(d.who.toLowerCase())}</p><h1>${esc(d.t)}</h1><p class="tjzt"><span class="zh">${esc(d.zh)}</span> <span class="sdp mute">${esc(d.py)}</span></p>
   <p class="tjalso">Phrases: <a href="#/trip/phr/${d.rel}">${esc((TD.sec[d.rel]||{}).en||'')}</a>${t.dl[k]?' · practised '+plural(t.dl[k],'time'):''}</p></header>
   <div class="acts"><div class="seg" role="group" aria-label="Mode">${[['read','Read'],['practise','Practise your lines']].map(([v,l])=>`<button data-act="tj-tmode" data-k="${k}" data-v="${v}" aria-pressed="${m===v}">${l}</button>`).join('')}</div><button class="btn" data-act="tj-playall" data-k="${k}">${IC.play} Play the whole dialogue</button></div>
   <div class="tjconv">${d.lines.map(line).join('')}</div>
   ${m==='practise'?`<div class="acts"><button class="btn pri" data-act="tj-talkdone" data-k="${k}">${IC.check} I practised this</button><button class="btn ghost" data-act="tj-tmode" data-k="${k}" data-v="practise">Start again</button></div>`:''}
   ${AI?`<section class="dsec tjrp"><h2>${IC.spark} Role-play with Claude</h2><p class="hint">Claude plays the ${esc(d.who.toLowerCase())} in simple Mandarin and changes the script each time. Reply in Chinese, pinyin or English; Claude suggests better Chinese as you go.</p>
    ${rp&&rp.log.length?`<div class="tjconv rp">${rp.log.map(x=>x.w==='you'?`<div class="tjl you"><p class="tjwho">You</p><p class="tjrpu">${tjRich(x.t)}</p></div>`:
      `<div class="tjl them"><p class="tjwho">${esc(d.who)}</p>${x.z?`<p class="zh tjlz" data-act="tj-say" data-t="${esc(x.z)}">${esc(x.z)}</p><p class="sdp tjpy">${esc(x.py||'')}</p><p class="tje">${esc(x.e||'')}</p>${x.tip?`<p class="tjtip">${IC.bulb} ${tjRich(x.tip)}</p>`:''}<div class="tjla">${tjSpk(x.z)}</div>`:`<div class="aiout">${aiFmt(x.raw||'')}</div>`}</div>`).join('')}${rp.busy?'<p class="mute">Claude is replying…</p>':''}</div>`:''}
    ${rp&&rp.log.length?`<form class="typed" onsubmit="return false"><div class="tin"><input id="tjrpin" placeholder="Your reply" autocomplete="off" ${rp.busy?'disabled':''} aria-label="Your reply"><button class="btn" data-act="tj-rpsend" data-k="${k}" ${rp.busy||rp.end?'disabled':''}>Send</button></div></form><div class="acts"><button class="btn sm ghost" data-act="tj-rpstart" data-k="${k}">Start a new scene</button></div>`:
      `<div class="acts"><button class="btn" data-act="tj-rpstart" data-k="${k}" ${rp&&rp.busy?'disabled':''}>${rp&&rp.busy?'Starting…':'Start the role-play'}</button></div>`}</section>`:''}</div>`}
const TJSCENE={taxi:'a visitor gets into your taxi in a Chinese city and wants to go to their hotel; agree the route and payment',restaurant:'a visitor comes into your busy local restaurant; seat them, help them order and handle the bill',
  hotel:'a visitor checks in at your hotel front desk; ask for the passport, explain breakfast, the deposit and check-out',train:'a visitor at a big high-speed railway station needs help finding the gate and getting through',
  pharmacy:'a visitor comes into your pharmacy feeling unwell; ask about symptoms and allergies and recommend something',market:'a visitor wants to buy a souvenir at your market stall; you start high and bargain',
  directions:'a visitor on the street asks you how to get to the nearest metro station',chat:'you meet a friendly visitor at a tourist sight and make small talk',police:'a visitor comes to your police station to report a lost passport'};
async function tjRole(k,text){const d=TD.dg[k];if(!AI||!d)return;const rp=TJ.rp[k]||(TJ.rp[k]={log:[]});if(rp.busy)return;
  if(text!=null){rp.log.push({w:'you',t:text})}else{rp.log=[];rp.end=false}rp.busy=true;render();
  const conv=rp.log.map(x=>x.w==='you'?`Visitor: ${x.t}`:`${d.who}: ${x.z||x.raw}`).join('\n');
  const p=`You are role-playing in a Mandarin practice app for a beginner traveller preparing for a first trip to China. Scene: ${TJSCENE[k]}. You play the ${d.who.toLowerCase()}; the learner plays the foreign visitor. Speak short, natural, simple spoken Mandarin (one or two short sentences, everyday HSK 1–3 words), as a real ${d.who.toLowerCase()} in China would.
${conv?'Conversation so far:\n'+conv+'\n':'Start the scene with your first line.\n'}Reply with your next line only, in exactly this format:
中文: <your line in simplified Chinese>
Pinyin: <pinyin as actually spoken, with tone changes applied, e.g. 你好 ní hǎo, 不是 bú shì>
English: <English translation>
Tip: <if the visitor's last message had a mistake, was in English or could be more natural, one short suggestion giving the better Chinese with pinyin; otherwise leave empty>
When the scene has reached a natural end, close it politely and write (end) at the end of the English line.`;
  try{const r=await AI(p,{modelTier:'default'});const txt=r.text||'';const g=re=>{const m=txt.match(re);return m?m[1].trim():''};
    const z=g(/中文\s*[:：]\s*(.+)/),py=g(/Pinyin\s*[:：]\s*(.+)/i),e=g(/English\s*[:：]\s*(.+)/i),tip=g(/Tip\s*[:：]\s*(.*)/i);
    const end=/\(end\)/i.test(e);rp.log.push(z?{w:'them',z,py,e:e.replace(/\(end\)/i,'').trim(),tip:/^(none|n\/a|-|—)?$/i.test(tip)?'':tip}:{w:'them',raw:txt});rp.end=end;
    if(z)setTimeout(()=>tjSay(z,false,true),120)}
  catch(e){rp.log.push({w:'them',raw:e&&e.code==='rate_limited'?'Too many requests just now. Try again in a minute.':e&&e.code==='not_granted'?'Claude is turned off for this page.':'Claude could not answer just now.'})}
  rp.busy=false;if(ROUTE.v==='trip'&&ROUTE.a==='talk/'+k){render();const i=$('#tjrpin');i&&i.focus()}}
let tjPlayT=[];
function tjPlayAll(k){const d=TD.dg[k];if(!d)return;tjPlayT.forEach(clearTimeout);tjPlayT=[];hush();let at=0;
  d.lines.forEach((l,i)=>{tjPlayT.push(setTimeout(()=>{tjSay(l.z,false,true);const el=$$('.tjconv:not(.rp) .tjl')[i];if(el){$$('.tjl.on').forEach(x=>x.classList.remove('on'));el.classList.add('on');el.scrollIntoView({block:'center',behavior:'smooth'})}},at));
    at+=900+[...l.z].length*330/((S.set.rate||.85)/.85)});tjPlayT.push(setTimeout(()=>$$('.tjl.on').forEach(x=>x.classList.remove('on')),at))}
async function tjAsk(){if(!AI)return;const q=(($('#tjask')||{}).value||'').trim();if(!q){toast('Type what you want to say first.');return}
  TJ.ask={q,busy:true};render();
  const p=`A beginner traveller preparing for a first trip to China wants to say this in Mandarin: «${q.slice(0,300)}».
Give the most natural short way to say it to a local, in exactly this format:
Chinese: <simplified Chinese>
Pinyin: <pinyin as actually spoken, with tone changes applied>
English: <a close back-translation>
Note: <one short usage tip, a politer version, or a likely reply to expect>`;
  try{const r=await AI(p,{modelTier:'default'});const txt=r.text||'';const g=re=>{const m=txt.match(re);return m?m[1].trim():''};const z=g(/Chinese\s*[:：]\s*(.+)/i);
    TJ.ask={q,res:z?{z,py:g(/Pinyin\s*[:：]\s*(.+)/i),e:g(/English\s*[:：]\s*(.+)/i),n:g(/Note\s*[:：]\s*(.+)/i)}:{raw:txt}}}
  catch(e){TJ.ask={q,res:{raw:e&&e.code==='rate_limited'?'Too many requests just now. Try again in a minute.':'Claude could not answer just now.'}}}
  if(ROUTE.v==='trip')render()}

/* prices */
function tjViewMoney(){const t=tjS(),v=TJ.num!=null?TJ.num:128,p=tjPrice(v);
  return `<div class="page tjmoney">${tjHead('钱','Prices and numbers','Prices are said in 块 kuài (yuan). Type any amount to see and hear it, then drill until prices come to you without thinking.',tjBack('#/trip','Trip'))}
   <section class="tjnumtool"><label class="tjamt"><span>¥</span><input id="tjnum" inputmode="numeric" value="${v}" aria-label="Amount in yuan"></label>
    <div class="tjnumout"><p class="zh tjaz" data-act="tj-say" data-t="${esc(p.z)}">${esc(p.z)}</p><p class="sdp tjpy big">${p.h}</p><p class="mute">${tjConv(v)||`Set your currency and rate in <a href="#/trip/prep">Prep</a> to convert.`}</p><div class="acts">${tjSpk(p.z)}${tjSpk(p.z,'',true)}</div></div></section>
   <section class="dsec"><h2>Drills</h2><div class="dtiles">${['hear','read'].map(k=>`<button class="dtile" data-act="tj-quiz" data-v="${k}">${tjG(TQN[k][1])}<span><b>${TQN[k][0]}</b><small>${TQN[k][2]}</small></span></button>`).join('')}
    <button class="dtile" data-act="tj-sayprice">${tjG('读')}<span><b>Say the price</b><small>See an amount, say it aloud, then check</small></span></button></div>
    ${TJ.sp!=null?(()=>{const q=tjPrice(TJ.sp);return `<div class="tjsayp"><p class="tjbig">¥${TJ.sp.toLocaleString()}</p>${TJ.spr?`<p class="zh tjaz" data-act="tj-say" data-t="${esc(q.z)}">${esc(q.z)}</p><p class="sdp tjpy big">${q.h}</p><div class="acts c">${tjSpk(q.z)}<button class="btn pri" data-act="tj-sayprice">Next amount</button></div>`:`<button class="btn pri" data-act="tj-sayreveal">Say it aloud, then check</button>`}</div>`})():''}</section>
   <section class="dsec tjnotes"><h2>Good to know</h2><ul>
    <li><b>Ten-thousands.</b> Chinese counts in 万 wàn (10,000): 30,000 is 三万 sānwàn, “three ten-thousands”.</li>
    <li><b>两 or 二.</b> Before 百, 千, 万 and measure words, 2 is usually 两 liǎng: 两百 (200), 两块 (¥2). In 二十 (20) and at the end of a number it stays 二 èr.</li>
    <li><b>Zero.</b> A gap inside a number is said 零 líng: 105 is 一百零五.</li>
    <li><b>Dropped endings.</b> In prices people often drop the last unit: 一百五 means 150, and 三块五 means ¥3.50.</li>
    <li><b>Hand signs.</b> One hand counts to ten: 6 thumb and little finger out; 7 fingertips pinched together; 8 thumb and index finger in an L; 9 a hooked index finger; 10 crossed index fingers or a fist.</li></ul></section></div>`}

/* SOS */
function tjViewSOS(){const t=tjS(),I0=t.info;const nums=[['110','Police','报警','Any emergency if unsure'],['120','Ambulance','救护车',''],['119','Fire','火警',''],['122','Traffic accident','交通事故',''],['12345','City hotline','市民热线','Non-emergency; English in big cities'],['12367','Immigration','移民局','Visas and registration']];
  const ph=['救命！','快叫救护车！','快报警！','我的护照丢了。','最近的医院在哪儿？','我不舒服。','有会说英语的医生吗？','我要联系我的大使馆。'].filter(z=>TD.items[z]);
  const f=(k,l,ph,tel)=>`<label><span>${esc(l)}</span><input data-tjinfo="${k}" value="${esc(I0[k]||'')}" placeholder="${esc(ph)}" ${tel?'inputmode="tel"':''}>${tel&&I0[k]?`<a class="btn sm" href="tel:${esc(String(I0[k]).replace(/[^\d+]/g,''))}">Call</a>`:''}</label>`;
  return `<div class="page tjsos">${tjHead('紧急','SOS','Calls to 110, 119 and 120 are free. On a phone, tap a number to call it.',tjBack('#/trip','Trip'))}
   <div class="tjnums">${nums.map(([n,l,z,d])=>`<a class="tjnum${n.length===3&&n!=='122'?' hot':''}" href="tel:${n}"><b>${n}</b><span>${esc(l)}</span><span class="zh">${esc(z)}</span>${d?`<small>${esc(d)}</small>`:''}</a>`).join('')}</div>
   <section class="dsec"><h2>Say or show</h2>${tjRows(ph)}<div class="acts">${[8,9,10,11].map(n=>`<a class="btn sm" href="#/trip/card/${n}">${IC.card} Card ${n}: ${esc(TD.cards[n-1].t)}</a>`).join('')}</div></section>
   <section class="dsec"><h2>If you lose your passport</h2><ol class="tjsteps"><li>Report it at the nearest police station (<span class="zr" data-act="tj-zh">派出所</span> pàichūsuǒ) and get a written loss report.</li><li>Contact your embassy or consulate for an emergency travel document or a new passport.</li><li>Take the report and the new document to the local exit-entry administration office for a new visa or exit permit before you leave.</li></ol>
    <p><a href="#/trip/talk/police">Practise the dialogue</a> · <a href="#/trip/guide/g-health">Health and safety</a></p></section>
   <section class="dsec"><h2>Your numbers</h2><p class="hint">Saved in this app${cloud?' and your Claude account':''}. Fill them in before you fly.</p><div class="tjform">${f('embassy','Your embassy or consulate','+86 …',true)}${f('hotel','Your hotel’s phone','+86 …',true)}${f('insurer','Insurer’s 24-hour line','+1 …',true)}${f('friend','A Chinese-speaking friend','Name and number',true)}${f('notes','Notes: blood type, medicines, policy number','')}</div></section></div>`}

/* Today page card and the after-render hook */
function tripTodayCard(){const t=S.trip||{},due=tjDueCount(),days=t.dep?tjDays():null;const it=TD?TD.items[TD.top[(new Date().getDate())%TD.top.length]]:null;
  if(!TD)tjLoad().then(()=>{if(ROUTE.v==='today'){const s=window.scrollY;render();window.scrollTo(0,s)}}).catch(()=>{});
  const R=TD?tjReady():null;
  return `<section class="tjtc" aria-label="Trip to China"><h2><a href="#/trip">${IC.trip} Trip to China</a></h2>${days!=null&&days>=0?`<p class="tjcdm"><b>${days||'Today'}</b> ${days===0?'you fly':days===1?'day to go':'days to go'}</p>`:days!=null?'<p class="tjcdm"><b>Bon voyage</b></p>':'<p class="hint"><a href="#/trip/prep">Set your travel dates</a> for a countdown and a prep plan.</p>'}
   <p class="mute">${due?plural(due,'phrase')+' due':'No phrases due'}${R?` · ${Math.round(R.score*100)}% ready`:''}</p>
   ${it?`<p class="tjpod"><span class="zh" data-act="tj-say" data-t="${esc(it.z)}">${esc(it.z)}</span> <span class="sdp">${tjPy(it)}</span> <span class="mute">${esc(it.e)}</span></p>`:''}
   <div class="acts"><button class="btn sm" data-act="tj-review">${IC.study} Review phrases</button><a class="btn sm ghost" href="#/trip">Open</a><a class="btn sm ghost" href="#/trip/sos">SOS</a></div></section>`}
function tripAfter(){const a=ROUTE.a||'';if(a.startsWith('card/')){tjFit();return}
  if(a==='play'){const c=TS&&TS.q[TS.i];if(c&&!c.played&&(c.nw||(c.dir==='lis'&&!TS.flip))){c.played=true;const it=tjItem(c.id);if(it)setTimeout(()=>tjSay(it.z,false,true),260)}return}
  if(a==='quiz'){const q=TQ&&TQ.qs[TQ.i];if(!q)return;const i=$('#tjin');if(i&&TQ.ans==null){i.focus();i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();tjTyped()}})}
    if(q.listen&&TQ.ans==null&&!q.played){q.played=true;setTimeout(()=>tjSay(q.say,false,true),240)}return}
  if(a==='phr'||a===''){const i=$('#tjq');if(i&&TJ.focus){i.focus();i.setSelectionRange(i.value.length,i.value.length);TJ.focus=false}}
  if(a==='money'){const i=$('#tjnum');if(i&&TJ.nfocus){i.focus();i.setSelectionRange(i.value.length,i.value.length);TJ.nfocus=false}}}
window.addEventListener('resize',()=>{if(ROUTE.v==='trip'&&(ROUTE.a||'').startsWith('card/'))tjFit()});

/* palette search */
function tripPal(q){if(!TD||!q.trim()||q.trim().length<2&&!/[\u3400-\u9fff]/.test(q))return[];return tjSearch(q).slice(0,5).map(id=>({k:'trip',id}))}

/* ---------- events ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="tj-"]');if(!b)return;const a=b.dataset.act;if(b.getAttribute('aria-disabled')==='true'&&a!=='tj-say')return;const t=tjS();
  switch(a){
  case 'tj-say':e.stopPropagation();return tjSay(b.dataset.t,!!b.dataset.slow);
  case 'tj-zh':e.stopPropagation();b.classList.add('said');setTimeout(()=>b.classList.remove('said'),600);return tjSay(b.textContent.trim());
  case 'tj-open':return tjOpen(b.dataset.id);
  case 'tj-star':{e.stopPropagation();const id=b.dataset.id;if(t.star[id])delete t.star[id];else t.star[id]=1;save();if(SHEET==='tjp'){tjOpen(id);if(ROUTE.v==='trip')rerenderKeep();return}return rerenderKeep()}
  case 'tj-soon':{const x=t.p[b.dataset.id];if(x){t.p[b.dataset.id]={...x,due:Date.now()};save();toast('Added to today’s phrase review');closeSheet()}return}
  case 'tj-review':return tjStart();
  case 'tj-studyset':{const v=b.dataset.v;const ids=v==='top'?TD.top:v==='mine'?tjPool('mine'):TD.sec[v].ids;return tjStart({ids,n:15,title:v==='top'?'Top 20':v==='mine'?'My phrases':TD.sec[v].en})}
  case 'tj-quizset':return tjQuiz('mix',{sec:b.dataset.v});
  case 'tj-flip':return tjFlip();case 'tj-grade':return tjGrade(+b.dataset.g);
  case 'tj-quiz':return tjQuiz(b.dataset.v,b.dataset.sec?{sec:b.dataset.sec}:null);case 'tj-qn':t.qo.n=+b.dataset.v;save();return render();
  case 'tj-pick':return tjPick(+b.dataset.k);case 'tj-typed':return tjTyped();case 'tj-qnext':return tjQNext();
  case 'tj-qsay':{const q=TQ&&TQ.qs[TQ.i];if(q)tjSay(q.say);return}
  case 'tj-more':TJ.n+=60;return rerenderKeep();
  case 'tj-dir':{const k=b.dataset.v;t.dirs[k]=!t.dirs[k];if(!t.dirs.rec&&!t.dirs.prod&&!t.dirs.lis)t.dirs.rec=true;save();return rerenderKeep()}
  case 'tj-reset':{if(!b.dataset.sure){b.dataset.sure='1';b.innerHTML=`${IC.undo} Tap again to erase phrase progress`;b.classList.add('danger');return}t.p={};t.day={d:today(),n:0,r:0};t.log={};save();toast('Phrase progress erased');return render()}
  case 'tj-chk':{const k=b.dataset.k;if(t.chk[k])delete t.chk[k];else t.chk[k]=1;save();return rerenderKeep()}
  case 'tj-clearchk':{if(!b.dataset.sure){b.dataset.sure='1';b.innerHTML=`${IC.undo} Tap again to clear every tick`;b.classList.add('danger');return}t.chk={};save();return render()}
  case 'tj-al':{const z=b.dataset.v;t.al=t.al.includes(z)?t.al.filter(x=>x!==z):t.al.concat(z);save();return rerenderKeep()}
  case 'tj-addaddr':{const n=(($('#tjan')||{}).value||'').trim(),z=(($('#tjaz')||{}).value||'').trim();if(!z){toast('Paste the address in Chinese first.');return}if(!/[\u3400-\u9fff]/.test(z)){toast('The address needs Chinese characters, so a driver can read it.');return}
    t.addrs.push({n:n.slice(0,60),z:z.slice(0,200)});save();toast('Address card added');return rerenderKeep()}
  case 'tj-deladdr':{t.addrs.splice(+b.dataset.v,1);save();return rerenderKeep()}
  case 'tj-tmode':{const k=b.dataset.k;TJ.mode[k]=b.dataset.v;TJ.talk[k]={};return render()}
  case 'tj-reveal':{const k=b.dataset.k,i=+b.dataset.v;(TJ.talk[k]||(TJ.talk[k]={}))[i]=1;rerenderKeep();const l=TD.dg[k].lines[i];return tjSay(l.z,false,true)}
  case 'tj-talkdone':{const k=b.dataset.k;t.dl[k]=(t.dl[k]||0)+1;save();toast('Marked as practised');TJ.mode[k]='read';return render()}
  case 'tj-playall':return tjPlayAll(b.dataset.k);
  case 'tj-rpstart':return tjRole(b.dataset.k,null);
  case 'tj-rpsend':{const v=(($('#tjrpin')||{}).value||'').trim();if(!v){toast('Type your reply first.');return}return tjRole(b.dataset.k,v.slice(0,300))}
  case 'tj-ask':return tjAsk();
  case 'tj-savemine':{const r=TJ.ask&&TJ.ask.res;if(!r||!r.z)return;if(!t.mine.some(m=>m.z===r.z)){t.mine.unshift({z:r.z,py:r.py,e:r.e,n:r.n});t.mine=t.mine.slice(0,200)}save();toast('Saved to my phrases. It will come up in your review.');return rerenderKeep()}
  case 'tj-delmine':{const m=t.mine[+b.dataset.v];if(m){t.mine.splice(+b.dataset.v,1);delete t.p['my:'+m.z]}save();return rerenderKeep()}
  case 'tj-sayprice':TJ.sp=tjRandPrice();TJ.spr=false;return rerenderKeep();
  case 'tj-sayreveal':{TJ.spr=true;rerenderKeep();return tjSay(tjPrice(TJ.sp).z,false,true)}
  }});
document.addEventListener('change',e=>{const x=e.target;if(!x.dataset)return;const t=tjS();
  if(x.dataset.tjset){const k=x.dataset.tjset;t[k]=x.value.trim();if(k==='home')t.home=t.home.toUpperCase().slice(0,4);save();setTimeout(()=>{if(ROUTE.v==='trip')rerenderKeep()},0);return}
  if(x.dataset.tjnum){t[x.dataset.tjnum]=+x.value;save();return}if(x.dataset.tjq){t.qo[x.dataset.tjq]=x.value;save();return}
  if(x.dataset.tjinfo){t.info[x.dataset.tjinfo]=x.value.slice(0,120);save();setTimeout(()=>{if(ROUTE.v==='trip'&&!(document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.tjinfo))rerenderKeep()},0)}});
let tjT=0;
document.addEventListener('input',e=>{const x=e.target;if(x.id==='tjq'){TJ.q=x.value;TJ.n=40;clearTimeout(tjT);tjT=setTimeout(()=>{TJ.focus=true;render()},170);return}
  if(x.id==='tjnum'){const v=parseInt(x.value.replace(/[^\d]/g,''),10);if(!isNaN(v)&&v<=99999999){TJ.num=v;clearTimeout(tjT);tjT=setTimeout(()=>{TJ.nfocus=true;rerenderKeep()},250)}}});
document.addEventListener('keydown',e=>{if(ROUTE.v!=='trip')return;const k=e.key,tag=(e.target.tagName||'').toLowerCase(),typing=tag==='input'||tag==='textarea'||tag==='select';if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.target.closest&&e.target.closest('.tjrow')&&(k==='Enter'||k===' ')&&!e.target.closest('button')){e.preventDefault();tjOpen(e.target.closest('.tjrow').dataset.id);return}
  if(typing){if(k==='Enter'&&e.target.id==='tjrpin'){e.preventDefault();const b=$('[data-act=tj-rpsend]');b&&b.click()}else if(k==='Enter'&&e.target.id==='tjask'){e.preventDefault();tjAsk()}return}
  const a=ROUTE.a||'';
  if(k==='Escape'&&$('#sheet').hidden){if(a==='play'||a==='done')return go('trip');if(a==='quiz'||a==='qdone')return go('trip','practice');if(a.startsWith('card/'))return go('trip','card')}
  if(a==='play'&&TS){const c=TS.q[TS.i];if(k===' '||k==='Enter'){if(e.target.closest&&e.target.closest('button'))return;e.preventDefault();if(!TS.flip)tjFlip();else tjGrade(3);return}
    if(TS.flip&&/^[1-4]$/.test(k)){tjGrade(+k);return}if(k.toLowerCase()==='r'&&c){const it=tjItem(c.id);it&&tjSay(it.z)}return}
  if(a==='quiz'&&TQ){const q=TQ.qs[TQ.i];if(TQ.ans==null&&/^[1-4]$/.test(k)&&q&&q.opts){tjPick(+k-1);return}if(TQ.ans!=null&&k==='Enter'){e.preventDefault();tjQNext();return}if(k.toLowerCase()==='r'&&q)tjSay(q.say)}});
