'use strict';
/* Hanzi 714 — tone sandhi: six rules, lessons, a pitch lab, the twenty melodies, ten drills, rule tests and spaced review */

IC.tones=I('<path d="M3 15.5c2.2 0 2.6-7 5-7s2.3 9 5 9 2.6-11 5-11 1.6 3 3 3"/>');
let SDB=null,SDLOADING=null,SDX=null;
const SDL={q:'',r:'all',n:60,open:''};
const SDR={
  '1':{t:'Third + third',zh:'上声 + 上声',g:'三',f:'3 + 3 → 2 + 3',s:'When two third tones meet, the first becomes a second tone.',ex:'你好'},
  '2':{t:'The half-third tone',zh:'半上',g:'半',f:'3 before 1, 2, 4 or 0 → low 3',s:'Before any other tone, a third tone is said low and level, without its rise.',ex:'好吃'},
  '3':{t:'Chains of third tones',zh:'连续上声',g:'连',f:'3 + 3 + 3 → group, then rule 1',s:'Group the syllables into words, then apply rule 1 inside each group.',ex:'展览馆'},
  '4':{t:'Third + neutral',zh:'上声 + 轻声',g:'轻',f:'3 + 0 → low 3, or 2 in some words',s:'Usually a low half-third; doubled verbs and a few words rise instead.',ex:'想想'},
  '5':{t:'一 yī',zh:'“一”的变调',g:'一',f:'yī → yí · yì · yi',s:'yí before a fourth tone, yì before the others, yī when it is a number.',ex:'一定'},
  '6':{t:'不 bù',zh:'“不”的变调',g:'不',f:'bù → bú · bu',s:'bú before a fourth tone; a light bu in A-not-A questions and potential forms.',ex:'不是'},
  'x':{t:'Other changes',zh:'其他音变',g:'变',f:'AA儿 · ABB · 七 八 · fast speech',s:'Colloquial and optional changes worth recognising.',ex:'慢慢儿'}};
const SDRULES=['1','2','3','4','5','6'];
const SDM={
  spoken:['Spoken pinyin','说','Read the dictionary pinyin, choose what is actually said'],
  mark:['Mark the changes','标','Tap every syllable whose tone changes'],
  rule:['Which rule?','规','Name the rule behind the change'],
  type:['Type it','拼','Type the spoken pinyin yourself'],
  yibu:['一 and 不','一','Quick-fire: which tone do 一 and 不 take?'],
  melody:['Melody','曲','Pick the pitch contour you would hear'],
  pairs:['Tone pairs','双','Name the spoken tones of two-syllable words'],
  same:['Same or different?','同','Do two words share a spoken melody?'],
  shadow:['Shadowing','跟','Listen, repeat aloud, and judge yourself'],
  mix:['Mixed','杂','A bit of everything, weighted to your weak rules']};
const SDLESSON={
  '1':{p:['This is the rule learners meet first and the one that matters most for being understood. The change is complete: the first syllable sounds exactly like a second tone, so 买马 <i>mǎi mǎ</i> “buy a horse” is said just like 埋马 <i>mái mǎ</i> “bury a horse”.',
      'It works inside words (水果), across words in a phrase (很好) and in names (小李). It does not cross a pause: after a comma or a breath a third tone starts fresh, so in 你好，请坐 the 好 keeps its third tone.',
      'To get it right, compare a word that is 2 + 3 to begin with, such as 河水 <i>héshuǐ</i>, with 洗澡 <i>xǐzǎo</i>: the two should have the same melody.'],
    w:['The changed syllable is a full, clear rise, not a weak third tone.','Standard pinyin never writes the change: type <i>ni hao</i>, not <i>ní hǎo</i>, to find 你好.']},
  '2':{p:['Textbooks draw the third tone as a dip (214), but the full dip is heard only at the end of a phrase, on a stressed syllable, or when a word is said on its own. Inside a phrase almost every third tone is a <b>half-third</b>: low and level, pitch 21, with no rise.',
      'Saying the full dip before another syllable is the most common learner accent. It makes the syllable too long and puts a rise where a Chinese listener expects a low note. Drop the third tone to the bottom of your voice and move straight on.',
      'The pinyin does not change, so in drills the right answer for these words is “no change”. What listeners hear is the contrast: low then high in 老师, low then a fall from high in 考试.'],
    w:['Think of the third tone as a low tone; the rise is an ending for the end of a phrase.','After a half-third, a neutral syllable is pitched fairly high (我们, 喜欢).']},
  '3':{p:['When three or more third tones meet, which ones change depends on how the words fit together. Group the syllables into words first, then apply rule 1 inside each group, starting with the tightest. The last third tone of a group keeps its third tone.',
      '<b>[two] + one</b> (展览馆 = [展览]馆): both of the first two rise, 2 + 2 + 3. <b>one + [two]</b> (纸老虎 = 纸[老虎]): the word changes first, so careful speech gives 3 + 2 + 3; fast speech usually rises on the first syllable too.',
      'Everyday phrases of a pronoun, an adverb and a verb or adjective, like 我很好 and 你也有, are said as one unit: 2 + 2 + 3. Longer chains split into groups of two or three syllables, and both careful and fluent versions are correct.'],
    w:['When in doubt, rise: a second tone in place of a third in a chain sounds natural; a full dip in the middle always sounds wrong.']},
  '4':{p:['A third tone before a neutral tone is normally a low half-third, and the neutral syllable after it is pitched fairly high: 我们, 喜欢, 起来.',
      'When the neutral syllable was itself a third tone, the word decides. Kinship terms made by doubling (姐姐, 奶奶) and nouns in 子 (椅子, 饺子) stay low. Doubled verbs meaning “do it a little” (想想, 走走, 等等) and a handful of words (哪里, 小姐, 打扫) rise instead.',
      'The pair 姐姐 and 小姐 shows the difference: both end in a neutral 姐, but 姐姐 starts low and 小姐 starts with a rise.'],
    w:['Unsure which group a word belongs to? The half-third is the safer guess.']},
  '5':{p:['一 keeps its own first tone, <i>yī</i>, when it is a number in its own right: counting, dates, years, ordinals (第一, 一月, 一号, 十一) and the end of a word (统一, 唯一).',
      'When it means “one of something”, it changes with the next syllable’s own tone: <i>yí</i> before a fourth tone (一定, 一个, because 个 is a fourth tone underneath), <i>yì</i> before a first, second or third tone (一天, 一年, 一起).',
      'Inside a doubled verb (看一看, 想一想) it is short and light: neutral <i>yi</i>. In phone, room and bus numbers it is read <i>yāo</i>.'],
    w:['第一个 is <i>dì-yī ge</i>: 第 makes it an ordinal, so it stays yī even before 个.','一年级 (first year) keeps yī; 一年 (one year) changes to yì.']},
  '6':{p:['不 is a fourth tone, <i>bù</i>, and stays that way before first, second and third tones and at the end of a phrase.',
      'Before another fourth tone it rises to <i>bú</i>, just as 一 does: 不是, 不要, 不对. What counts is the next syllable’s own tone, so 不客气 is <i>bú kèqi</i> because 客 is a fourth tone.',
      'In the middle of an A-not-A question (是不是, 好不好) and in potential complements (听不懂, 来不及) it is short and neutral: <i>bu</i>.'],
    w:['不一定 is <i>bù yídìng</i>: each character follows its own rule, looking at the next syllable’s own tone.']},
  'x':{p:['These changes are less regular. Northern colloquial speech gives a doubled adjective with 儿 a first tone on its second syllable (慢慢儿 <i>mànmānr</i>). ABB adjectives often say the doubled part with first tones (绿油油 <i>lǜyōuyōu</i>).',
      'Some older northerners treat 七 and 八 like 一 before a fourth tone, and fast speech flattens a middle second tone (西红柿 <i>xīhōngshì</i>). Recognise these; you do not need to produce them.'],w:[]}};
const MEL=[['飞机','飛機','fei1 ji1'],['中国','中國','Zhong1 guo2'],['身体','身體','shen1 ti3'],['工作','工作','gong1 zuo4'],['桌子','桌子','zhuo1 zi5'],
  ['明天','明天','ming2 tian1'],['银行','銀行','yin2 hang2'],['词典','詞典','ci2 dian3'],['学校','學校','xue2 xiao4'],['朋友','朋友','peng2 you5'],
  ['北京','北京','Bei3 jing1'],['美国','美國','Mei3 guo2'],['水果','水果','shui3 guo3'],['考试','考試','kao3 shi4'],['椅子','椅子','yi3 zi5'],
  ['面包','麵包','mian4 bao1'],['问题','問題','wen4 ti2'],['汉语','漢語','Han4 yu3'],['再见','再見','zai4 jian4'],['爸爸','爸爸','ba4 ba5']];

/* ---------- data ---------- */
function sdLoad(){if(SDB)return Promise.resolve(SDB);if(SDLOADING)return SDLOADING;
  SDLOADING=fetch('sandhi.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(d=>{
    for(const it of d.items){it.id=it.u.map(x=>x[0]).join('');it.sy=it.u.map((x,k)=>k).filter(k=>it.u[k][2]);it.dt=it.sy.map(k=>+it.u[k][2].slice(-1));it.st=it.sy.map(k=>+it.u[k][3].slice(-1));
      it.at=it.a?it.sy.map(k=>+it.a[k].slice(-1)):null;it.ch=sdChanged(it,it.st);it.ac=it.at?sdChanged(it,it.at):null}
    SDB=d;SDB.by={};for(const it of d.items)SDB.by[it.id]=it;return SDB}).catch(e=>{SDLOADING=null;throw e});return SDLOADING}
function sdChanged(it,tones){const out=[];it.sy.forEach((k,j)=>{if(tones[j]!==it.dt[j]&&!(it.u[k][0]==='个'&&tones[j]===5))out.push(j)});return out}
function sdState(){const s=S.sd||(S.sd={});s.bx=s.bx||{};s.rl=s.rl||{};s.rec=s.rec||{};s.st=s.st||{};s.tot=s.tot||[0,0];s.o=s.o||{rule:'all',mode:'mix',n:15};if(!s.day||s.day.d!==today())s.day={d:today(),n:0,ok:0};return s}
const sdPool=(rule)=>SDB.items.filter(it=>rule==='all'?!it.r.includes('0')&&!it.r.includes('x'):rule==='plain'?true:it.r.includes(rule));

/* ---------- pinyin ---------- */
const sdRich=h=>String(h).replace(/[\u3400-\u9fff]+/g,m=>`<span class="zr" data-act="sd-saytxt" data-t="${m}" lang="zh-Hans">${m}</span>`);
function sdSylTxt(n){if(!n)return '';const cap=/^[A-ZÜ]/.test(n);let p=markSyl(n.toLowerCase());if(cap)p=p.charAt(0).toUpperCase()+p.slice(1);return p}
const PUNC={'，':', ','。':'.','？':'?','！':'!','、':', ','；':'; ','：':': ','—':' — ','…':'…'};
function sdNum(it,tones){return it.sy.map((k,j)=>it.u[k][3].replace(/\d$/,'')+tones[j])}
/* tones: array of tones per syllable; hi: syllable indexes to mark; opt.col: colour by tone */
function sdPy(it,tones,hi,opt){opt=opt||{};let out='',j=0;const col=opt.col!==false&&S.set.tone;
  it.u.forEach((u,k)=>{if(!u[2]){out+=esc(PUNC[u[0]]||u[0]);return}
    const t=tones[j],base=u[3].replace(/\d$/,'');const txt=sdSylTxt(base+t);
    const sep=out===''||/[ \-]$/.test(out)?'':u[4]===1?'':u[4]===2?'-':' ';
    const h=hi&&hi.includes(j);out+=sep+`<span class="${col?'m'+(t>4?5:t):''}${h?' sdch':''}">${esc(txt)}</span>`;j++});
  return out.replace(/ +/g,' ')}
const sdPlain=(it,tones)=>sdPy(it,tones,null,{col:false}).replace(/<[^>]+>/g,'').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
const sdSimp=it=>it.u.map(x=>x[0]).join('');
const sdTrad=it=>it.u.map(x=>x[1]).join('');
function sdZh(it,hi,big){const tr=S.sd&&S.sd.main==='t';const a=tr?sdTrad(it):sdSimp(it),b=tr?sdSimp(it):sdTrad(it);
  let main=a;if(hi!=null){const k=it.sy[hi];main=it.u.map((x,i)=>i===k?`<em>${esc(tr?x[1]:x[0])}</em>`:esc(tr?x[1]:x[0])).join('')}else main=esc(a);
  return `<p class="sdzh ${big?'big':''} ${tr?'zt':'zh'}">${main}</p><p class="sdzt ${tr?'zh':'zt'}" aria-label="${tr?'Simplified':'Traditional'}">${esc(b)}</p>`}
function sdLines(it,showSpoken,tones){return `<div class="sdlines"><p><span class="sdlbl">Dictionary</span><span class="sdp">${sdPy(it,it.dt)}</span></p>${showSpoken?`<p><span class="sdlbl sp">Spoken</span><span class="sdp">${sdPy(it,tones||it.st,sdChanged(it,tones||it.st))}</span></p>`:''}</div>`}

/* ---------- pitch contours ---------- */
function sdPitch(tones,cite){return tones.map((t,k)=>{const last=k===tones.length-1,prev=k?tones[k-1]:0;
  if(t===1)return[5,5];if(t===2)return[3,5];if(t===4)return[5,1];if(t===3)return cite||last?[2,1,4]:[2,1];
  return prev===1?[2,2]:prev===2?[3,3]:prev===3?[4,4]:prev===4?[1.5,1.5]:[3,3]})}
function sdSvg(tones,opt){opt=opt||{};const P=sdPitch(tones,opt.cite);const W=opt.w||Math.max(120,P.reduce((a,p,k)=>a+(tones[k]===5?26:46),0)+16),H=opt.h||64;
  const ws=P.map((p,k)=>tones[k]===5?26:46),tot=ws.reduce((a,b)=>a+b,0),sc=(W-16)/tot,y=v=>H-8-(v-1)*(H-16)/4;let x=8,paths='';
  P.forEach((p,k)=>{const w=ws[k]*sc,pad=Math.min(6,w*.14),pts=p.map((v,i)=>`${(x+pad+(w-2*pad)*i/(p.length-1)).toFixed(1)},${y(v).toFixed(1)}`);paths+=`<polyline points="${pts.join(' ')}"/>`;x+=w});
  const grid=[1,2,3,4,5].map(v=>`<line x1="4" x2="${W-4}" y1="${y(v)}" y2="${y(v)}"/>`).join('');
  return `<svg class="sdsvg ${opt.cls||''}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(opt.label||'Pitch contour')}"><g class="gr">${grid}</g><g class="ln">${paths}</g></svg>`}
function sdBoth(it,tones){tones=tones||it.st;return `<div class="sdboth"><figure><figcaption>Each tone on its own</figcaption>${sdSvg(it.dt,{cite:true,cls:'dict',label:'Dictionary tones, each said alone'})}</figure><figure><figcaption>As spoken</figcaption>${sdSvg(tones,{cls:'sdsaid anim',label:'Tones as spoken'})}</figure></div>`}

/* ---------- explanations ---------- */
function sdWhy(it,tones){tones=tones||it.st;const L=[];const syl=it.sy.map(k=>it.u[k]);const ch=sdChanged(it,tones);
  it.sy.forEach((k,j)=>{const u=it.u[k],c=u[0][0],d=it.dt[j],s=tones[j],nx=syl[j+1],nt=j+1<it.dt.length?it.dt[j+1]:0;
    const nxs=nx?`${nx[0]} <i>${esc(sdSylTxt(nx[2]))}</i>`:'';
    if(c==='一'){const pr=j?syl[j-1][0]:'';
      if(s===1)L.push(`一 stays <i>yī</i>: ${!nx?'it ends the word':pr==='第'?'第 makes it an ordinal':'it is a number here (a date, a year, a count or part of a larger number)'}.`);
      else if(s===2)L.push(`一 becomes <i>yí</i> before ${nxs}, a fourth tone${nt===5?' underneath':''}.`);
      else if(s===4)L.push(`一 becomes <i>yì</i> before ${nxs}, a ${['','first','second','third'][nt]||'non-fourth'} tone.`);
      else L.push(`一 is light (<i>yi</i>) inside the doubled verb.`);return}
    if(c==='不'){if(s===4)L.push(`不 stays <i>bù</i>${nx?` before ${nxs}, which is not a fourth tone`:' at the end of the phrase'}.`);
      else if(s===2)L.push(`不 becomes <i>bú</i> before ${nxs}, a fourth tone.`);
      else L.push(`不 is light (<i>bu</i>) ${syl[j-1]&&nx&&syl[j-1][0]===nx[0]?'in the middle of an A-not-A question':'in a potential form or a set word'}.`);return}
    if(d===3&&s===2){if(nt===5)L.push(`${u[0]} rises before the neutral ${nx[0]}: ${u[0]===nx[0]?'doubled verbs take a second tone':'this word takes a second tone'} (rule 4).`);
      else{const run=it.r.includes('3');L.push(`${u[0]} <i>${esc(sdSylTxt(u[2]))}</i> is followed by another third tone (${nxs}${j+1<tones.length&&tones[j+1]===2?', itself changed':''}), so it rises to <i>${esc(sdSylTxt(u[3].replace(/\d$/,'2')))}</i>${run?' (a chain: rule 3)':''}.`)}return}
    if(d===3&&s===3&&nx&&nt===3&&!ch.includes(j))L.push(`${u[0]} keeps its third tone before ${nxs}: ${it.a?'careful speech keeps the group boundary here (fluent speech may rise)':'there is a pause or group boundary between them'}.`)});
  if(ch.length&&!L.length)L.push(`A colloquial change${it.x?` (${esc(it.x)})`:''}, outside the six rules: see Other changes.`);
  if(!ch.length&&!L.length){const t3=it.sy.filter((k,j)=>it.dt[j]===3).map(k=>it.u[k][0]);
    L.push(t3.length?`Nothing changes. ${t3.join(', ')} ${t3.length>1?'are third tones':'is a third tone'} before ${t3.length>1?'other tones':'another tone'}, so ${t3.length>1?'they are':'it is'} said low, as a half-third (rule 2)${it.r.includes('4')?'; doubled kinship terms and nouns in 子 keep the low tone (rule 4)':''}.`:'Nothing changes here.')}
  return L}

/* ---------- progress ---------- */
const SDBOX=[0,1,3,7,16,35];
function sdRecord(it,ok,mode){const s=sdState();s.tot[1]++;if(ok)s.tot[0]++;s.day.n++;if(ok)s.day.ok++;
  for(const r of it.r){if(r==='0')continue;const a=s.rl[r]||(s.rl[r]=[0,0]);a[1]++;if(ok)a[0]++;s.rec[r]=((s.rec[r]||'')+(ok?'1':'0')).slice(-30)}
  if(!it.r.includes('0')){const b=s.bx[it.id]||[0,0];const nb=ok?Math.min(5,b[0]+1):0;s.bx[it.id]=[nb,Date.now()+(ok?SDBOX[nb]*DAY:0)]}
  logAns('m',ok,0,'drill');save()}
function sdAcc(r){const s=sdState(),x=s.rec[r]||'';if(!x.length)return null;return Math.round(100*[...x].filter(c=>c==='1').length/x.length)}
function sdMastery(r){const s=sdState(),L=SDB?sdPool(r):[];if(!L.length)return 0;let m=0;for(const it of L){const b=s.bx[it.id];if(b&&b[0]>=3)m++}return m/L.length}
function sdDue(){const s=sdState(),now=Date.now();return Object.entries(s.bx).filter(([id,b])=>b[1]<=now&&SDB&&SDB.by[id]).map(([id])=>id)}

/* ---------- questions ---------- */
const sdTone=(it,tones)=>tones.join('');
function sdVariants(it){const D=it.dt,Sx=it.st,n=D.length,out=new Map(),add=t=>{const k=t.join('');if(k!==Sx.join('')&&!(it.at&&k===it.at.join('')))out.set(k,t.slice())};
  const base=Sx.map((t,j)=>it.u[it.sy[j]][0]==='个'?t:D[j]);add(base);
  for(let j=0;j<n;j++){const c=it.u[it.sy[j]][0][0];
    if(c==='一'){for(const t of[1,2,4,5])if(t!==Sx[j]){const v=Sx.slice();v[j]=t;add(v)}continue}
    if(c==='不'){for(const t of[4,2,5])if(t!==Sx[j]){const v=Sx.slice();v[j]=t;add(v)}continue}
    if(D[j]===3){const v=Sx.slice();v[j]=Sx[j]===2?3:2;add(v)}}
  for(let j=0;j<n-1;j++)if(D[j]===3&&D[j+1]===3&&Sx[j]===2){const v=Sx.slice();v[j]=3;v[j+1]=2;add(v)}
  return shuffle([...out.values()])}
function sdOptsSpoken(it){const vs=sdVariants(it).slice(0,3);if(!vs.length)return null;const L=shuffle([it.st,...vs]);return{opts:L.map(t=>({h:`<span class="sdp">${sdPy(it,t)}</span>`,t})),k:L.indexOf(it.st)}}
const SDRULEOPTS=[['1','Rule 1: third + third'],['3','Rule 3: a chain of thirds'],['4','Rule 4: third + neutral'],['5','Rule 5: 一'],['6','Rule 6: 不'],['2','No change: half-third (rule 2)']];
function sdRuleOf(it){const r=it.r.filter(x=>x!=='2');if(!it.ch.length)return r.length?null:'2';if(r.length!==1)return null;return r[0]}
function sdYibuIdx(it){for(let j=0;j<it.sy.length;j++){const c=it.u[it.sy[j]][0];if(c==='一'||c==='不')return j}return-1}
function sdPair(it){return it.sy.length===2}
function sdAble(it,m){const n=it.sy.length;switch(m){
  case 'spoken':return n<=14&&sdVariants(it).length>0;case 'mark':return n<=12;case 'rule':return SDRULES.includes(sdRuleOf(it))&&!(it.r.includes('4')&&!it.ch.length);
  case 'type':return n<=6;case 'yibu':return sdYibuIdx(it)>=0;case 'melody':return n>=2&&n<=4&&sdVariants(it).length>0;
  case 'pairs':return n===2;case 'same':return n===2;case 'shadow':return true}return false}
function sdMake(it,m){const q={m,it};
  if(m==='spoken'){const o=sdOptsSpoken(it);if(!o)return null;q.opts=o.opts;q.k=o.k}
  else if(m==='rule'){const r=sdRuleOf(it);const L=SDRULEOPTS.filter(([k])=>k!=='3'||it.sy.length>=3||r==='3');q.opts=L.map(([k,l])=>({h:esc(l),r:k}));q.k=q.opts.findIndex(o=>o.r===r)}
  else if(m==='yibu'){const j=sdYibuIdx(it),c=it.u[it.sy[j]][0];const base=c==='一'?'yi':'bu';const T=c==='一'?[1,2,4,5]:[4,2,5];q.j=j;q.opts=T.map(t=>({h:`<span class="sdp big">${esc(sdSylTxt(base+t))}</span>`,t}));q.k=T.indexOf(it.st[j]);if(q.k<0)return null}
  else if(m==='melody'){const vs=sdVariants(it).filter(v=>sdPitch(v).join()!==sdPitch(it.st).join()).slice(0,2);if(!vs.length)return null;const L=shuffle([it.st,...vs]);q.opts=L.map(t=>({h:sdSvg(t,{w:180,h:70}),t}));q.k=L.indexOf(it.st)}
  else if(m==='pairs'){const lab=t=>t.map(x=>x===5?'0':x).join(' + ');const right=lab(it.st);const pool=uniq([lab(it.dt),...['1 + 1','2 + 3','3 + 3','3 + 2','2 + 2','3 + 1','3 + 4','4 + 4','2 + 4','4 + 3','3 + 0','2 + 0'].filter(x=>x[0]===right[0]||x[0]==='2'||x[0]==='3')]).filter(x=>x!==right);
    const L=shuffle([right,...shuffle(pool).slice(0,3)]);q.opts=L.map(x=>({h:`<span class="sdtn">${esc(x)}</span>`,x}));q.k=L.indexOf(right)}
  else if(m==='same'){const want=Math.random()<.5,P=SDB.items.filter(x=>x!==it&&sdPair(x)),key=sdTone(it,it.st);
    let cand=P.filter(x=>(sdTone(x,x.st)===key)===want);if(want){const twist=cand.filter(x=>sdTone(x,x.dt)!==sdTone(it,it.dt));if(twist.length)cand=twist}
    else{const near=cand.filter(x=>sdTone(x,x.dt)===sdTone(it,it.dt)||x.st.filter((t,k)=>t===it.st[k]).length===1);if(near.length)cand=near}
    if(!cand.length)return null;q.b=cand[Math.floor(Math.random()*cand.length)];q.opts=[{h:'Same melody',v:true},{h:'Different',v:false}];q.k=want?0:1}
  else if(m==='mark'){q.sel=[]}
  return q}
function sdBuild(pool,mode,n,opts){opts=opts||{};const qs=[],used=new Set();const modes=mode==='mix'?['spoken','mark','rule','type','yibu','melody','pairs']:[mode];
  const s=sdState();const w=it=>{const b=s.bx[it.id];const box=b?b[0]:-1;return(box<0?1.4:1/(1+box))*(it.s==='g'?1.3:1)*(it.r.includes('0')?.35:1)*(!it.ch.length&&!opts.flat?.4:1)*(it.k==='s'?1.2:1)};
  let L=pool.slice();for(let tries=0;qs.length<n&&tries<n*20;tries++){
    if(!L.length)break;let tot=0;for(const it of L)tot+=w(it);let x=Math.random()*tot,it=L[0];for(const c of L){x-=w(c);if(x<=0){it=c;break}}
    const ms=shuffle(modes.filter(m=>sdAble(it,m)));if(!ms.length){L=L.filter(c=>c!==it);continue}
    if(used.has(it.id)&&L.length>n)continue;const q=sdMake(it,ms[0]);if(!q)continue;used.add(it.id);qs.push(q)}
  return qs}
function sdStart(o){if(!SDB){sdLoad().then(()=>sdStart(o)).catch(()=>toast('The tone data could not load.'));return}
  const s=sdState();o=o||{};const rule=o.rule||s.o.rule,mode=o.mode||s.o.mode,n=o.n||s.o.n;let pool,qs;
  if(o.review){const ids=sdDue();if(!ids.length){toast('Nothing is due for review. Practise a rule instead.');return}pool=shuffle(ids.map(id=>SDB.by[id])).slice(0,n);qs=[];
    for(const it of pool){const ms=shuffle(['spoken','mark','type','rule'].filter(m=>sdAble(it,m)));const q=ms.length&&sdMake(it,ms[0]);if(q)qs.push(q)}}
  else if(o.test){pool=sdPool(o.test);qs=sdBuild(pool,'mix',20,{flat:o.test==='2'||o.test==='4'})}
  else if(o.daily){const wt=SDRULES.map(r=>({r,w:1.2-(sdAcc(r)==null?.5:sdAcc(r)/100)}));qs=[];for(let k=0;k<n;k++){let t=wt.reduce((a,b)=>a+b.w,0),x=Math.random()*t,rr='1';for(const c of wt){x-=c.w;if(x<=0){rr=c.r;break}}
      const q=sdBuild(sdPool(rr),'mix',1);if(q[0]&&!qs.some(z=>z.it===q[0].it))qs.push(q[0])}}
  else{pool=mode==='same'||mode==='pairs'||mode==='melody'?sdPool(rule==='all'?'plain':rule).concat(rule==='all'?[]:sdPool('0')):sdPool(rule);
    if(mode==='pairs'||mode==='same')pool=pool.filter(sdPair);qs=sdBuild(pool,mode,n,{flat:rule==='2'||mode==='pairs'||mode==='same'})}
  if(!qs||!qs.length){toast('No questions fit those settings. Try another rule or drill.');return}
  if(!o.review&&!o.test&&!o.daily&&!o.keep){s.o={rule,mode,n};save()}
  SDX={qs,i:0,ans:null,ok:0,wrong:[],t0:Date.now(),kind:o.review?'Review':o.test?`Rule test: ${SDR[o.test].t}`:o.daily?'Daily mix':`${SDM[mode][0]}${rule!=='all'?' · '+SDR[rule].t:''}`,test:o.test||'',typed:'',mixed:!!(o.review||o.test||o.daily||mode==='mix')};
  go('tones','play')}

/* ---------- answering ---------- */
function sdAnswer(ok,extra){const q=SDX.qs[SDX.i];if(SDX.ans!=null)return;SDX.ans=extra==null?(ok?1:0):extra;q.ok=ok;if(ok)SDX.ok++;else SDX.wrong.push(q.it.id);
  sdRecord(q.it,ok,q.m);if(q.b)sdRecord(q.b,ok,q.m);render();if(S.set.auto&&S.set.sound)setTimeout(()=>sdSay(q.it,true),120)}
function sdPick(k){const q=SDX&&SDX.qs[SDX.i];if(!q||SDX.ans!=null||!q.opts||!q.opts[k])return;q.pick=k;let ok=k===q.k;
  if(q.m==='spoken'&&!ok&&q.it.at&&q.opts[k].t.join('')===q.it.at.join(''))ok=true;sdAnswer(ok)}
function sdMarkCheck(){const q=SDX.qs[SDX.i];if(!q||SDX.ans!=null)return;const sel=q.sel.slice().sort((a,b)=>a-b).join(),okset=[q.it.ch,q.it.ac].filter(Boolean).map(x=>x.join());
  const opt=q.it.sy.map((k,j)=>j).filter(j=>q.it.u[q.it.sy[j]][0]==='个').join();const norm=s=>s.split(',').filter(x=>x!==''&&!opt.split(',').includes(x)).join();
  sdAnswer(okset.map(norm).includes(norm(sel)))}
function sdTypeCheck(){const q=SDX.qs[SDX.i];if(!q||SDX.ans!=null)return;const v=(($('#sdin')||{}).value||'').trim();SDX.typed=v;if(!v){toast('Type the spoken pinyin first.');return}
  const nz=s=>{s=String(s).toLowerCase().replace(/u:|v/g,'ü');const p=pyNum(s);return p.replace(/(\d)r$/,'r$1').replace(/[05]$/,'')};
  const toks=v.replace(/[,.?!，。？！]/g,' ').split(/[\s'’\-]+/).filter(Boolean).flatMap(t=>/\d/.test(t)?(t.match(/[^\d]+\d?/g)||[t]):[t]).map(nz);
  const want=[q.it.st,q.it.at].filter(Boolean).map(t=>sdNum(q.it,t).map(nz));
  let ok=want.some(w=>w.length===toks.length&&w.every((x,k)=>x===toks[k]));
  if(!ok){const flat=s=>s.toLowerCase().replace(/[^a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/g,'');const vv=flat(v);ok=[q.it.st,q.it.at].filter(Boolean).some(t=>flat(sdPlain(q.it,t))===vv)}
  sdAnswer(ok)}
function sdNext(){if(!SDX)return;const q=SDX.qs[SDX.i];if(SDX.ans==null&&q.m!=='shadow')return;SDX.i++;SDX.ans=null;SDX.typed='';
  if(SDX.i>=SDX.qs.length){SDX.t1=Date.now();const s=sdState();if(SDX.test){const pct=SDX.ok/SDX.qs.length;if(pct>=.9){s.st[SDX.test]=today();save()}}go('tones','done',true);return}
  render();window.scrollTo(0,0)}
function sdSay(it,quiet){say(sdSimp(it).replace(/[，。？！、]/g,'，'),'m',quiet)}

/* ---------- views ---------- */
function viewTones(){if(!SDB){sdLoad().then(()=>{if(ROUTE.v==='tones')render()}).catch(()=>{if(ROUTE.v==='tones')app().innerHTML='<div class="page"><h1>Tone sandhi</h1><p class="lede">The tone data could not load. Reload the page to try again.</p></div>'});
    return `<div class="boot">${SEAL(64)}<p>Tuning the tones…</p></div>`}
  sdState();const a=ROUTE.a||'';
  if(a==='play')return SDX?sdViewPlay():sdViewHub();if(a==='done')return SDX?sdViewDone():sdViewHub();
  if(a.startsWith('learn/'))return sdViewLearn(a.slice(6));if(a==='lab')return sdViewLab();if(a==='melodies')return sdViewMel();return sdViewHub()}
function sdSeal(r,on){return `<span class="sdseal ${on?'on':''}" title="${on?'Rule test passed':'Rule test not yet passed'}"><i class="zh">${esc(SDR[r].g)}</i></span>`}
function sdViewHub(){const s=sdState(),due=sdDue().length,tot=s.tot,acc=tot[1]?Math.round(100*tot[0]/tot[1]):null;
  const ex=r=>{const it=SDB.by[SDR[r].ex];return it?`<span class="sdex"><span class="zh">${esc(sdSimp(it))}</span> <span class="sdp">${sdPy(it,it.dt)}</span> <span class="ar">→</span> <span class="sdp">${sdPy(it,it.st,it.ch)}</span></span>`:''};
  return `<div class="page sdh"><header class="ph"><p class="kick zh">变调 · 變調</p><h1>Tone sandhi</h1><p class="lede">Dictionaries write every syllable with its own tone; speakers change some of them. Learn the six rules, hear the melodies, then drill until the changes are automatic. Everything here is Mandarin.</p></header>
   <div class="sdtop"><button class="sdgo pri" data-act="sd-daily"><span class="zh" aria-hidden="true">练</span><span><b>Daily mix</b><small>15 questions, weighted to your weakest rules</small></span></button>
    <button class="sdgo" data-act="sd-review" ${due?'':'aria-disabled="true"'}><span class="zh" aria-hidden="true">复</span><span><b>Review${due?` · ${due} due`:''}</b><small>${due?'Items you missed or are still learning':'Nothing due. Missed items come back here.'}</small></span></button>
    <div class="sdstat"><p><b>${s.day.n}</b><small>answered today</small></p><p><b>${acc==null?'–':acc+'%'}</b><small>right overall</small></p><p><b>${Object.values(s.bx).filter(b=>b[0]>=3).length}</b><small>items mastered</small></p></div></div>
   <section class="dsec"><h2>The six rules</h2><div class="sdrules">${SDRULES.concat(['x']).map(r=>{const m=r==='x'?null:sdMastery(r),ac=r==='x'?null:sdAcc(r);
     return `<article class="sdrule"><header><span class="sdn">${r==='x'?'+':r}</span><div><h3>${esc(SDR[r].t)}</h3><p class="zh mute">${esc(SDR[r].zh)}</p></div>${r!=='x'?sdSeal(r,s.st[r]):''}</header>
      <p class="sdf">${esc(SDR[r].f)}</p>${ex(r)}<p class="sds">${esc(SDR[r].s)}</p>
      ${r!=='x'?`<div class="sdbar" title="Mastered ${Math.round(m*100)}%"><i style="width:${Math.round(m*100)}%"></i></div><p class="sdmeta">${Math.round(m*100)}% mastered${ac!=null?` · ${ac}% right lately`:''}</p>`:''}
      <div class="acts"><a class="btn sm" href="${hashFor('tones','learn/'+r)}">Learn</a><button class="btn sm" data-act="sd-start" data-r="${r}" data-m="mix">Practise</button>${r!=='x'?`<button class="btn sm ghost" data-act="sd-test" data-r="${r}">Rule test</button>`:''}</div></article>`}).join('')}</div></section>
   <section class="dsec"><h2>Drills</h2><div class="popts sdopts"><label class="fsel"><span>Rule</span><select data-sdopt="rule">${[['all','All six rules'],...SDRULES.map(r=>[r,`${r}. ${SDR[r].t}`]),['x','Other changes']].map(([v,l])=>`<option value="${v}"${s.o.rule===v?' selected':''}>${esc(l)}</option>`).join('')}</select></label>
     <div class="seg sm" role="group" aria-label="Questions">${[10,15,30].map(n=>`<button data-act="sd-n" data-v="${n}" aria-pressed="${s.o.n===n}">${n}</button>`).join('')}</div>
     <div class="seg sm" role="group" aria-label="Main script">${[['s','简'],['t','繁']].map(([k,l])=>`<button data-act="sd-script" data-v="${k}" aria-pressed="${(s.main||'s')===k}" title="${k==='s'?'Simplified first':'Traditional first'}"><span class="zh">${l}</span></button>`).join('')}</div></div>
    <div class="dtiles">${Object.entries(SDM).map(([k,[t,g,d]])=>`<button class="dtile" data-act="sd-start" data-m="${k}"><span class="dg zh" aria-hidden="true">${esc(g)}</span><span><b>${esc(t)}</b><small>${esc(d)}</small></span></button>`).join('')}</div></section>
   <section class="dsec"><h2>Tools</h2><div class="dtiles sdtools"><a class="dtile" href="${hashFor('tones','lab')}"><span class="dg zh" aria-hidden="true">音</span><span><b>Pitch lab</b><small>Search ${SDB.items.filter(i=>!i.r.includes('0')).length} words and sentences; see and hear each melody</small></span></a>
    <a class="dtile" href="${hashFor('tones','melodies')}"><span class="dg zh" aria-hidden="true">律</span><span><b>The twenty melodies</b><small>Every two-syllable tone pattern, with its contour</small></span></a>
    <button class="dtile" data-act="sd-reset"><span class="dg zh" aria-hidden="true">零</span><span><b>Reset tone progress</b><small>Clears boxes, accuracy and seals for this section only</small></span></button></div></section></div>`}
function sdExRow(it){return `<div class="sdrow" data-act="sd-item" data-id="${esc(it.id)}" role="button" tabindex="0"><div class="sdrz"><span class="zh">${esc(sdSimp(it))}</span><span class="zt mute">${esc(sdTrad(it))}</span></div>
  <div class="sdrp"><span class="sdp d">${sdPy(it,it.dt)}</span><span class="sdp">${sdPy(it,it.st,it.ch)}</span></div><div class="sdre">${esc(it.e)}</div>${it.sy.length<=5?sdSvg(it.st,{w:110,h:40,cls:'mini'}):''}<button class="spk" data-act="sd-say" data-id="${esc(it.id)}" aria-label="Play">${IC.spk}</button></div>`}
function sdViewLearn(r){if(!SDR[r])return sdViewHub();const L=SDLESSON[r],P=sdPool(r),s=sdState();
  const cur=P.filter(it=>it.s==='g');const groups=[];
  if(r==='5'){for(const[t,l]of[[1,'yī: a number'],[2,'yí: before a fourth tone'],[4,'yì: before a first, second or third tone'],[5,'yi: inside a doubled verb']])groups.push([l,P.filter(it=>{const j=sdYibuIdx(it);return j>=0&&it.u[it.sy[j]][0]==='一'&&it.st[j]===t&&it.k!=='s'}).sort((a,b)=>(b.s==='g')-(a.s==='g')).slice(0,10)])}
  else if(r==='6'){for(const[t,l]of[[4,'bù: before a first, second or third tone'],[2,'bú: before a fourth tone'],[5,'bu: A-not-A and potential forms']])groups.push([l,P.filter(it=>{const j=sdYibuIdx(it);return j>=0&&it.u[it.sy[j]][0]==='不'&&it.st[j]===t&&it.k!=='s'}).sort((a,b)=>(b.s==='g')-(a.s==='g')).slice(0,10)])}
  else if(r==='4'){groups.push(['Stays low',P.filter(it=>!it.ch.length&&it.k!=='s').slice(0,12)]);groups.push(['Rises to a second tone',P.filter(it=>it.ch.length&&it.k!=='s').slice(0,14)])}
  else if(r==='2'){groups.push(['Words',cur.filter(it=>it.k!=='s').slice(0,24)])}
  else groups.push(['Words and phrases',cur.filter(it=>it.k!=='s').concat(P.filter(it=>it.s!=='g'&&it.k!=='s').slice(0,12)).slice(0,28)]);
  const sents=P.filter(it=>it.k==='s').slice(0,10);
  return `<div class="page sdl"><a class="back" href="#/tones">${IC.back||'←'} Tone sandhi</a><header class="ph"><p class="kick">${r==='x'?'Beyond the six rules':'Rule '+r} · <span class="zh">${esc(SDR[r].zh)}</span></p><h1>${esc(SDR[r].t)}</h1><p class="lede"><b>${esc(SDR[r].s)}</b></p></header>
   <div class="sdlesson">${L.p.map(p=>`<p>${sdRich(p)}</p>`).join('')}${L.w.length?`<ul class="sdwatch">${L.w.map(w=>`<li>${sdRich(w)}</li>`).join('')}</ul>`:''}</div>
   ${SDB.by[SDR[r].ex]?`<section class="blk"><h3>See the melody</h3><div class="sdfeat">${sdZh(SDB.by[SDR[r].ex],null,true)}${sdLines(SDB.by[SDR[r].ex],true)}${sdBoth(SDB.by[SDR[r].ex])}<button class="btn sm" data-act="sd-say" data-id="${esc(SDR[r].ex)}">${IC.spk} Play</button></div></section>`:''}
   ${groups.filter(g=>g[1].length).map(([h,L])=>`<section class="blk"><h3>${esc(h)}</h3><div class="sdlist">${L.map(sdExRow).join('')}</div></section>`).join('')}
   ${sents.length?`<section class="blk"><h3>In sentences</h3><div class="sdlist">${sents.map(sdExRow).join('')}</div></section>`:''}
   <section class="blk"><h3>Practise ${r==='x'?'these':'rule '+r}</h3><div class="acts">${(r==='5'||r==='6'?['yibu','spoken','mark','type','rule']:r==='x'?['spoken','mark']:['spoken','mark','type','rule','melody']).map(m=>`<button class="btn" data-act="sd-start" data-r="${r}" data-m="${m}">${esc(SDM[m][0])}</button>`).join('')}${r!=='x'?`<button class="btn pri" data-act="sd-test" data-r="${r}">${sdSeal(r,s.st[r])} Rule test</button>`:''}</div>
    ${r!=='x'?`<p class="hint">Score 18 of 20 or better on the rule test to earn its seal.</p>`:''}</section></div>`}
function sdViewLab(){const q=SDL.q.trim().toLowerCase();let L=SDB.items.filter(it=>!it.r.includes('0'));
  if(SDL.r!=='all')L=L.filter(it=>it.r.includes(SDL.r));
  if(q){const qn=q.replace(/\s+/g,'');L=L.filter(it=>it.id.includes(q)||sdTrad(it).includes(q)||it.e.toLowerCase().includes(q)||sdPlain(it,it.dt).toLowerCase().replace(/\s+/g,'').includes(qn)||sdNum(it,it.dt).join('').toLowerCase().includes(qn))}
  L.sort((a,b)=>(b.s==='g')-(a.s==='g')||a.sy.length-b.sy.length);
  return `<div class="page sdlab"><a class="back" href="#/tones">${IC.back||'←'} Tone sandhi</a><header class="ph"><h1>Pitch lab</h1><p class="lede">Every word and sentence in the tone bank, with its dictionary and spoken pinyin. Open one to see both melodies drawn and to hear it.</p></header>
   <div class="sdfil"><input id="sdq" type="search" placeholder="Search characters, pinyin or English" value="${esc(SDL.q)}" autocomplete="off" aria-label="Search">
    <div class="chips">${[['all','All'],...SDRULES.map(r=>[r,'Rule '+r]),['x','Other']].map(([v,l])=>`<button class="chip" data-act="sd-labr" data-v="${v}" aria-pressed="${SDL.r===v}">${esc(l)}</button>`).join('')}</div></div>
   <p class="hint">${plural(L.length,'item')}</p><div class="sdlist" id="sdlist">${L.slice(0,SDL.n).map(sdExRow).join('')}</div>
   ${L.length>SDL.n?`<div class="acts c"><button class="btn" data-act="sd-more">Show more</button></div>`:''}</div>`}
function sdViewMel(){const rows=[1,2,3,4],cols=[1,2,3,4,5];const cell=(a,b)=>{const e=MEL[(a-1)*5+(b-1)];const d=[a,b],sp=a===3&&b===3?[2,3]:d;
    const it={u:[[e[0][0],e[1][0],e[2].split(' ')[0],e[2].split(' ')[0].replace(/\d$/,'')+sp[0],0],[e[0][1],e[1][1],e[2].split(' ')[1],e[2].split(' ')[1].replace(/\d$/,'')+sp[1],1]],sy:[0,1],dt:d,st:sp};
    return `<button class="sdcell" data-act="sd-saytxt" data-t="${esc(e[0])}"><span class="sdpat">${a} + ${b===5?'0':b}${a===3&&b===3?' <em>said 2 + 3</em>':''}</span>${sdSvg(sp,{w:120,h:46,cls:'mini'})}<span class="zh">${esc(e[0])}</span><span class="zt mute">${esc(e[1])}</span><span class="sdp">${sdPy(it,sp,a===3&&b===3?[0]:null)}</span></button>`};
  return `<div class="page sdmel"><a class="back" href="#/tones">${IC.back||'←'} Tone sandhi</a><header class="ph"><h1>The twenty melodies</h1><p class="lede">Most words have two syllables, and every two-syllable word follows one of these twenty patterns. Learn one word for each until its melody is automatic. Rows are the first syllable’s tone; columns the second’s. Tap a cell to hear it.</p></header>
   <div class="sdgrid" role="grid"><div class="sdgh"></div>${cols.map(b=>`<div class="sdgh">${b===5?'Neutral':['1st','2nd','3rd','4th'][b-1]}</div>`).join('')}
   ${rows.map(a=>`<div class="sdgh row">${['1st','2nd','3rd','4th'][a-1]}</div>${cols.map(b=>cell(a,b)).join('')}`).join('')}</div>
   <p class="hint">The 3 + 3 cell is said exactly like 2 + 3 next to it: rule 1 in action.</p>
   <div class="acts"><button class="btn pri" data-act="sd-start" data-m="pairs" data-r="all">Tone pairs drill</button><button class="btn" data-act="sd-start" data-m="same" data-r="all">Same or different?</button><button class="btn" data-act="sd-start" data-m="melody" data-r="all">Melody drill</button></div></div>`}
function sdItemSheet(id){const it=SDB&&SDB.by[id];if(!it)return;const why=sdWhy(it);const b=sdState().bx[id];
  openSheet(`<div class="sdsheet">${sdZh(it,null,true)}<p class="sde">${esc(it.e)}</p>${sdLines(it,true)}${it.at?`<p class="hint">Fluent speech: <span class="sdp">${sdPy(it,it.at,it.ac)}</span></p>`:''}
   ${it.sy.length<=8?sdBoth(it):''}<ul class="sdwhy">${why.map(w=>`<li>${sdRich(w)}</li>`).join('')}</ul>
   <p class="hint">Rules: ${it.r.filter(r=>r!=='0').map(r=>`<a href="${hashFor('tones','learn/'+r)}">${r==='x'?'other changes':'rule '+r}</a>`).join(', ')||'none'}${b?` · review box ${b[0]} of 5`:''}</p>
   <div class="acts"><button class="btn" data-act="sd-say" data-id="${esc(id)}">${IC.spk} Play</button><button class="btn ghost" data-act="sd-queue" data-id="${esc(id)}">${IC.clock} Add to review</button></div></div>`,'sdp');
  setTimeout(()=>sdAnim(),30)}
function sdAnim(){for(const s of document.querySelectorAll('.sdsvg.anim polyline')){const L=s.getTotalLength?s.getTotalLength():60;s.style.strokeDasharray=L;s.style.strokeDashoffset=L;s.getBoundingClientRect();s.style.transition='stroke-dashoffset .7s ease';s.style.strokeDashoffset=0}}
function sdQ(q){const it=q.it,a=SDX.ans;let body='';const rl=it.r.filter(r=>r!=='0').map(r=>r==='x'?'other changes':'rule '+r).join(', ')||'no sandhi';const head=`<p class="stag">${esc(SDM[q.m][0])} · ${rl}</p>`;
  const optsHTML=(wide)=>`<div class="opts${wide?' wide':''} sdo" role="group" aria-label="Answers">${q.opts.map((o,k)=>{const cls=a==null?'':k===q.k?' right':k===q.pick?' wrong':' dim';return `<button class="opt${cls}" data-act="sd-pick" data-k="${k}" ${a!=null?'aria-disabled="true"':''}><kbd>${k+1}</kbd><span class="oh">${o.h}</span></button>`}).join('')}</div>`;
  if(q.m==='spoken')body=`${sdZh(it)}<div class="sdlines"><p><span class="sdlbl">Dictionary</span><span class="sdp">${sdPy(it,it.dt)}</span></p></div><p class="qp">How is it actually said?</p>${optsHTML(true)}`;
  else if(q.m==='mark')body=`${sdZh(it)}<p class="qp">Tap each syllable whose tone changes in speech${it.at?' (careful speech)':''}.</p><div class="sdtiles" role="group" aria-label="Syllables">${it.sy.map((k,j)=>{const on=q.sel.includes(j),res=a==null?'':it.ch.includes(j)?(on?' good':' miss'):(on?' bad':'');
      return `<button class="sdtile${on?' on':''}${res}" data-act="sd-tog" data-j="${j}" aria-pressed="${on}" ${a!=null?'aria-disabled="true"':''}><span class="zh">${esc(it.u[k][0])}</span><span class="sdp">${esc(sdSylTxt(it.u[k][2]))}</span>${a!=null&&it.ch.includes(j)?`<span class="sdp to">${esc(sdSylTxt(it.u[k][3]))}</span>`:''}</button>`}).join('')}</div>
      ${a==null?`<div class="acts c"><button class="btn pri" data-act="sd-check">Check <kbd>Enter</kbd></button><button class="btn ghost" data-act="sd-none">Nothing changes</button></div>`:''}`;
  else if(q.m==='rule')body=`${sdZh(it)}${sdLines(it,true)}<p class="qp">${it.ch.length?'Which rule makes the marked change?':'Why does nothing change here?'}</p>${optsHTML(true)}`;
  else if(q.m==='type')body=`${sdZh(it)}<div class="sdlines"><p><span class="sdlbl">Dictionary</span><span class="sdp">${sdPy(it,it.dt)}</span></p></div><p class="qp">Type the spoken pinyin. Tone numbers (ni2 hao3) or marks both work.</p>
      <form class="typed" onsubmit="return false"><div class="tin"><input id="sdin" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" value="${esc(SDX.typed)}" ${a!=null?'disabled':''} aria-label="Spoken pinyin"><button class="btn" data-act="sd-typecheck" ${a!=null?'disabled':''}>Check</button></div></form>`;
  else if(q.m==='yibu'){const c=it.u[it.sy[q.j]][0];body=`${sdZh(it,q.j,true)}<div class="sdlines"><p><span class="sdlbl">Dictionary</span><span class="sdp">${sdPy(it,it.dt,[q.j])}</span></p></div><p class="qp">How is <b class="zh">${c}</b> said here?</p><div class="opts tones sdo">${q.opts.map((o,k)=>{const cls=a==null?'':k===q.k?' right':k===q.pick?' wrong':' dim';return `<button class="opt${cls}" data-act="sd-pick" data-k="${k}" ${a!=null?'aria-disabled="true"':''}><kbd>${k+1}</kbd><span class="oh">${o.h}</span></button>`}).join('')}</div>`}
  else if(q.m==='melody')body=`${sdZh(it)}<div class="sdlines"><p><span class="sdlbl">Dictionary</span><span class="sdp">${sdPy(it,it.dt)}</span></p></div><p class="qp">Which melody would you hear? (5 is the top of the voice, 1 the bottom.)</p>${optsHTML(true)}`;
  else if(q.m==='pairs')body=`${sdZh(it)}<div class="sdlines"><p><span class="sdlbl">Dictionary</span><span class="sdp">${sdPy(it,it.dt)}</span></p></div><p class="qp">Which tones are actually spoken? (0 is the neutral tone.)</p><div class="opts tones sdo">${q.opts.map((o,k)=>{const cls=a==null?'':k===q.k?' right':k===q.pick?' wrong':' dim';return `<button class="opt${cls}" data-act="sd-pick" data-k="${k}" ${a!=null?'aria-disabled="true"':''}><kbd>${k+1}</kbd><span class="oh">${o.h}</span></button>`}).join('')}</div>`;
  else if(q.m==='same'){const b=q.b;body=`<div class="sdsame"><div>${sdZh(it)}<p class="sdp">${sdPy(it,it.dt)}</p></div><div>${sdZh(b)}<p class="sdp">${sdPy(b,b.dt)}</p></div></div><p class="qp">Spoken aloud, do these two words have the same melody?</p>${optsHTML(false)}`}
  else if(q.m==='shadow')body=`${sdZh(it,null,true)}${sdLines(it,true)}<p class="sde">${esc(it.e)}</p>${it.sy.length<=8?sdBoth(it):''}<p class="qp">Play it, say it aloud with the same melody, then judge yourself.</p>
      <div class="acts c"><button class="btn" data-act="sd-say" data-id="${esc(it.id)}">${IC.spk} Play</button>${a==null?`<button class="btn pri" data-act="sd-self" data-v="1">I matched it</button><button class="btn ghost" data-act="sd-self" data-v="0">Not yet</button>`:''}</div>`;
  let fb='';if(a!=null&&q.m!=='shadow'){const why=sdWhy(it);
    fb=`<div class="dfb ${q.ok?'ok':'no'}" role="status"><p class="fbh">${q.ok?IC.check+' Right':'Not this time'}<button class="spk" data-act="sd-say" data-id="${esc(it.id)}" aria-label="Play">${IC.spk}</button></p>
     ${q.m!=='rule'?sdLines(it,true):''}${it.at?`<p class="hint">Fluent speech: <span class="sdp">${sdPy(it,it.at,it.ac)}</span></p>`:''}
     ${q.b?`<div class="sdlines"><p><span class="sdlbl">${esc(sdSimp(q.b))}</span><span class="sdp">${sdPy(q.b,q.b.st,q.b.ch)}</span></p></div><p class="hint">${sdTone(it,it.st)===sdTone(q.b,q.b.st)?'Both are spoken':'Spoken'}: ${it.st.map(x=>x===5?0:x).join(' + ')} and ${q.b.st.map(x=>x===5?0:x).join(' + ')}.</p>`:''}
     <ul class="sdwhy">${why.map(w=>`<li>${sdRich(w)}</li>`).join('')}</ul><p class="sde">${esc(it.e)}</p>${q.m==='melody'||q.m==='pairs'?'':it.sy.length<=6?sdBoth(it):''}</div>`}
  return head+`<div class="qbox sdq">${body}${fb}</div>`}
function sdViewPlay(){const n=SDX.qs.length,q=SDX.qs[SDX.i];
  const bar=`<div class="sbar"><a class="ib" href="#/tones" aria-label="Leave (Esc)">${IC.x}</a><div class="prog" role="progressbar" aria-label="Progress" aria-valuenow="${SDX.i}" aria-valuemax="${n}"><i style="width:${Math.round(100*SDX.i/n)}%"></i></div><p class="qn"><span>${SDX.i+1} of ${n}</span><span class="okn">${SDX.ok} right</span></p></div>`;
  return `<div class="study drill sdplay">${bar}${SDX.mixed?`<p class="stag sdk">${esc(SDX.kind)}</p>`:''}${sdQ(q)}${SDX.ans!=null?`<div class="gbar one"><button class="btn pri big" data-act="sd-next">${SDX.i+1<n?'Next':'Finish'} <kbd>Enter</kbd></button></div>`:''}</div>`}
function sdViewDone(){const n=SDX.qs.length,pct=n?Math.round(100*SDX.ok/n):0,s=sdState(),secs=Math.round(((SDX.t1||Date.now())-SDX.t0)/1000);
  const miss=uniq(SDX.wrong).map(id=>SDB.by[id]).filter(Boolean);const byR={};for(const q of SDX.qs)for(const r of q.it.r){if(r==='0')continue;const x=byR[r]||(byR[r]=[0,0]);x[1]++;if(q.ok)x[0]++}
  const passed=SDX.test&&pct>=90;
  return `<div class="page done sddone"><div class="seal-lg">${SDX.test?sdSeal(SDX.test,passed):SEAL(84)}</div><h1>${esc(SDX.kind)}: ${SDX.ok} of ${n}</h1>
   <p class="lede">${pct}% right in ${secs<90?plural(secs,'second'):plural(Math.round(secs/60),'minute')}. ${SDX.test?(passed?`Rule ${SDX.test} is sealed.`:'You need 18 of 20 for the seal. Review the misses and try again.'):pct>=90?'Excellent.':pct>=70?'Solid work.':'Run it again to fix what slipped.'}</p>
   <section class="blk"><h3>By rule</h3><div class="sdbyr">${Object.entries(byR).map(([r,[o,t]])=>`<p><span>${r==='x'?'Other changes':`${r}. ${esc(SDR[r].t)}`}</span><b>${o} / ${t}</b></p>`).join('')}</div></section>
   ${miss.length?`<section class="blk"><h3>To revisit</h3><p class="hint">These are in your review queue now.</p><div class="sdlist">${miss.map(sdExRow).join('')}</div></section>`:''}
   <div class="acts"><button class="btn pri" data-act="sd-again">Run it again</button><a class="btn" href="#/tones">Back to tone sandhi</a></div></div>`}
function tonesAfter(){if(ROUTE.a==='play'&&SDX){const q=SDX.qs[SDX.i];const i=$('#sdin');if(i&&SDX.ans==null){i.focus();i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();sdTypeCheck()}})}
    if(q&&q.m==='shadow'&&!q.played){q.played=true;setTimeout(()=>sdSay(q.it,true),250)}if(SDX.ans!=null)sdAnim()}
  if(ROUTE.a==='lab'){const i=$('#sdq');if(i&&SDL.focus){i.focus();i.setSelectionRange(i.value.length,i.value.length);SDL.focus=false}}
  if(ROUTE.a&&ROUTE.a.startsWith('learn/'))sdAnim()}

/* ---------- events ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="sd-"]');if(!b)return;const a=b.dataset.act;
  if(b.getAttribute('aria-disabled')==='true'&&a!=='sd-say')return;
  switch(a){
  case 'sd-daily':return sdStart({daily:true,n:15});
  case 'sd-review':return sdStart({review:true,n:20});
  case 'sd-start':return sdStart({rule:b.dataset.r||sdState().o.rule,mode:b.dataset.m,keep:!!b.dataset.r});
  case 'sd-test':return sdStart({test:b.dataset.r});
  case 'sd-again':{const k=SDX;if(!k)return go('tones');SDX={...k,qs:k.test?sdBuild(sdPool(k.test),'mix',20):k.qs.map(q=>sdMake(q.it,q.m)||q),i:0,ans:null,ok:0,wrong:[],t0:Date.now(),t1:0,typed:''};SDX.qs.forEach(q=>{delete q.pick;delete q.ok;if(q.sel)q.sel=[]});return go('tones','play')}
  case 'sd-n':{const s=sdState();s.o.n=+b.dataset.v;save();return render()}
  case 'sd-script':{const s=sdState();s.main=b.dataset.v;save();return render()}
  case 'sd-pick':return sdPick(+b.dataset.k);
  case 'sd-tog':{const q=SDX&&SDX.qs[SDX.i];if(!q||SDX.ans!=null)return;const j=+b.dataset.j;q.sel=q.sel.includes(j)?q.sel.filter(x=>x!==j):q.sel.concat(j);return render()}
  case 'sd-check':return sdMarkCheck();
  case 'sd-none':{const q=SDX&&SDX.qs[SDX.i];if(q){q.sel=[];sdMarkCheck()}return}
  case 'sd-typecheck':return sdTypeCheck();
  case 'sd-self':return sdAnswer(b.dataset.v==='1');
  case 'sd-next':return sdNext();
  case 'sd-say':{e.stopPropagation();const it=SDB&&SDB.by[b.dataset.id];if(it)sdSay(it);return}
  case 'sd-saytxt':return say(b.dataset.t,'m');
  case 'sd-item':return sdItemSheet(b.dataset.id);
  case 'sd-queue':{const s=sdState();const x=s.bx[b.dataset.id];s.bx[b.dataset.id]=[x?x[0]:0,Date.now()];save();closeSheet();return toast('Added to your tone review')}
  case 'sd-labr':SDL.r=b.dataset.v;SDL.n=60;return render();
  case 'sd-more':SDL.n+=80;return render();
  case 'sd-reset':{if(!b.dataset.sure){b.dataset.sure='1';b.querySelector('b').textContent='Tap again to erase tone progress';return}S.sd={o:sdState().o,main:S.sd.main};save();toast('Tone progress erased');return render()}
  }});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.sdopt){const s=sdState();s.o[t.dataset.sdopt]=t.value;save()}});
let sdT=0;document.addEventListener('input',e=>{if(e.target.id==='sdq'){SDL.q=e.target.value;SDL.n=60;clearTimeout(sdT);sdT=setTimeout(()=>{SDL.focus=true;render()},160)}});
document.addEventListener('keydown',e=>{if(ROUTE.v!=='tones')return;const k=e.key,tag=(e.target.tagName||'').toLowerCase();if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.target.closest&&e.target.closest('.sdrow')&&(k==='Enter'||k===' ')){e.preventDefault();sdItemSheet(e.target.closest('.sdrow').dataset.id);return}
  if(ROUTE.a!=='play'||!SDX)return;if(k==='Escape'&&$('#sheet').hidden){go('tones');return}if(tag==='input')return;
  const q=SDX.qs[SDX.i];if(!q)return;
  if(SDX.ans==null){if(/^[1-9]$/.test(k)){if(q.opts){e.preventDefault();sdPick(+k-1)}else if(q.m==='mark'&&+k<=q.it.sy.length){const j=+k-1;q.sel=q.sel.includes(j)?q.sel.filter(x=>x!==j):q.sel.concat(j);render()}return}
    if(k==='Enter'&&q.m==='mark'){e.preventDefault();sdMarkCheck();return}if(k.toLowerCase()==='r'){sdSay(q.it);return}}
  else if(k==='Enter'){e.preventDefault();sdNext()}else if(k.toLowerCase()==='r')sdSay(q.it)});
