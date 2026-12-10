'use strict';
/* Hanzi 714 — Characters (the library) */

let LIB={q:'',st:'all',pos:'all',grp:'all',reg:'all',str:'all',sort:'book',grid:true,extra:'all'};
function libList(){const tr=S.set.tr,P=S.p[tr],now=Date.now(),q=LIB.q.trim().toLowerCase(),qn=norm(q),zq=[...LIB.q].filter(ch=>/[㐀-鿿]/.test(ch));
  let L=CARDS.filter(c=>{const x=P[c.s],st=stOf(x);
    if(LIB.pos!=='all'&&c.p!==LIB.pos)return false;if(LIB.grp!=='all'&&c.sc!==LIB.grp)return false;if(LIB.reg!=='all'&&c.rg!==LIB.reg)return false;
    if(LIB.str!=='all'){const[a,b]=LIB.str.split('-').map(Number);if(c.st<a||c.st>(b||99))return false}
    const f=LIB.st;if(f==='due'&&!(x&&x.st===2&&x.due<=now))return false;if(f==='star'&&!S.star[c.s])return false;if(f==='sus'&&!S.sus[c.s])return false;if(f==='leech'&&!(x&&x.leech))return false;
    if(['n','l','k','s'].includes(f)&&st!==f)return false;
    const e=LIB.extra;if(e==='trad'&&!c.t.length)return false;if(e==='multi'&&c.t.length<2)return false;if(e==='poly'&&!c.py.includes(' / '))return false;if(e==='hook'&&!S.notes[c.s])return false;if(e==='pic'&&!c.pic)return false;
    if(zq.length)return zq.some(ch=>c.s===ch||c.t.includes(ch)||c.k.some(k=>k.s.includes(ch)||k.t.includes(ch))||c.x.includes(ch));
    if(q){const pyn=norm(c.py),jpn=norm(c.jp);return pyn.split('/').some(p=>p.startsWith(qn))||jpn.split('/').some(p=>p.startsWith(qn))||c.g.toLowerCase().includes(q)||c.k.some(k=>k.e.toLowerCase().includes(q))||String(c.n)===q}
    return true});
  const so=LIB.sort;
  if(so==='freq')L.sort((a,b)=>(a.rk||999)-(b.rk||999));else if(so==='strokes')L.sort((a,b)=>a.st-b.st||a.n-b.n);
  else if(so==='recall')L.sort((a,b)=>(R(P[a.s],now)??2)-(R(P[b.s],now)??2));else if(so==='due')L.sort((a,b)=>((P[a.s]||{}).due||9e15)-((P[b.s]||{}).due||9e15));
  else if(so==='lapses')L.sort((a,b)=>((P[b.s]||{}).l||0)-((P[a.s]||{}).l||0)||a.n-b.n);else if(so==='pinyin')L.sort((a,b)=>bare(a.py).localeCompare(bare(b.py))||mTone(a.py)-mTone(b.py));
  return L}
function libItem(c,tr,P,now){const x=P[c.s],st=stOf(x),r=R(x,now);
  if(LIB.grid)return `<button class="tile st-${st}" data-act="char" data-id="${esc(c.s)}"><span class="tch"><b class="zh ${toneCls(c,tr)}">${esc(c.s)}</b>${c.t.length&&S.set.showTrad?`<b class="zt tt">${esc(c.t.join(''))}</b>`:''}</span><span class="tpy">${rd(c,tr)}</span><span class="tg">${esc(gloss1(c))}</span>${S.star[c.s]?`<i class="tst">${IC.starf}</i>`:''}${r!=null?`<i class="tr" style="--r:${Math.round(r*100)}%" title="Recall chance ${Math.round(r*100)}%"></i>`:''}</button>`;
  return `<button class="row st-${st}" data-act="char" data-id="${esc(c.s)}"><span class="rn">${c.n}</span><b class="zh rc">${esc(c.s)}</b><span class="zt rt">${c.t.length?esc(c.t.join(' ')):''}</span><span class="rp">${rd(c,tr)}</span><span class="rg">${esc(c.g)}</span><span class="rpos">${esc(POSN[c.p])}</span><span class="rst">${x?ST_NAME[st]+(r!=null?` ${Math.round(r*100)}%`:''):''}</span></button>`}
function libResults(){const tr=S.set.tr,P=S.p[tr],now=Date.now(),L=libList();
  if(!L.length)return `<p class="empty">No character matches. ${LIB.q?`Try pinyin without tones (“shi”), an English word, or a character. `:''}<button class="lnkb" data-act="libclear">Clear the search and filters</button></p>`;
  let h='';const grouped=LIB.sort==='book'&&!LIB.q;let lastG='';
  if(grouped){for(const c of L){const g=c.p+'|'+c.gr;if(g!==lastG){if(lastG)h+='</div>';h+=`<h3 class="lgh"><span class="lgp">${esc(POSN[c.p])}</span>${esc(c.gr)} <a class="lnk" href="${hashFor('read','pos-'+c.p)}">Grammar</a></h3><div class="${LIB.grid?'tiles':'rows'}">`;lastG=g}h+=libItem(c,tr,P,now)}h+='</div>'}
  else h=`<div class="${LIB.grid?'tiles':'rows'}">${L.map(c=>libItem(c,tr,P,now)).join('')}</div>`;
  return `<p class="rcount" aria-live="polite">${plural(L.length,'character')}</p>${h}`}
function viewLib(){const groups=LIB.pos==='all'?[]:Object.values(GROUPS).filter(g=>g.p===LIB.pos);
  const sel=(id,lbl,cur,opts)=>`<label class="fsel"><span>${lbl}</span><select data-lib="${id}" aria-label="${lbl}">${opts.map(([v,l])=>`<option value="${esc(v)}"${String(cur)===String(v)?' selected':''}>${esc(l)}</option>`).join('')}</select></label>`;
  const chips=[['all','All'],['n','Not started'],['l','Learning'],['k','Young'],['s','Mature'],['due','Due'],['star','Starred'],['leech','Slipping'],['sus','Suspended']];
  return `<div class="page lib"><header class="ph"><h1>Characters</h1><p class="lede">${CARDS.length} characters in eleven parts of speech, each with its traditional form, readings, key words, an example and its stroke order.</p></header>
   <div class="lbar"><div class="lsearch">${IC.search}<input id="libq" type="search" value="${esc(LIB.q)}" placeholder="Search by character, pinyin (hao), Jyutping, meaning or number" aria-label="Search characters" autocomplete="off" spellcheck="false"></div>
    <div class="vt" role="group" aria-label="Layout"><button class="ib" data-act="libgrid" data-v="1" aria-pressed="${LIB.grid}" aria-label="Tiles">${IC.lib}</button><button class="ib" data-act="libgrid" data-v="0" aria-pressed="${!LIB.grid}" aria-label="List">${IC.menu}</button></div></div>
   <div class="chips" role="group" aria-label="Status">${chips.map(([k,l])=>`<button class="chip" data-act="libst" data-v="${k}" aria-pressed="${LIB.st===k}">${l}</button>`).join('')}</div>
   <div class="fsels">${sel('pos','Part of speech',LIB.pos,[['all','All'],...Object.entries(POSN)])}
    ${groups.length>1?sel('grp','Group',LIB.grp,[['all','All groups'],...groups.map(g=>[g.code,g.name])]):''}
    ${sel('reg','Register',LIB.reg,[['all','Any'],['lit','Literary'],['fml','Formal'],['coll','Colloquial']])}
    ${sel('str','Strokes',LIB.str,[['all','Any'],['1-5','1 to 5'],['6-9','6 to 9'],['10-13','10 to 13'],['14-99','14 or more']])}
    ${sel('extra','Show only',LIB.extra,[['all','Everything'],['trad','Different traditional form'],['multi','Several traditional forms'],['poly','Several readings'],['hook','With a memory hook'],['pic','With a picture']])}
    ${sel('sort','Sort',LIB.sort,[['book','Book order'],['freq','Frequency'],['pinyin','Pinyin'],['strokes','Strokes'],['recall','Weakest first'],['due','Next due'],['lapses','Most lapses']])}
    ${LIB.pos!=='all'?`<button class="btn sm ghost" data-act="focusgrp">${IC.study} Learn these next</button>`:''}</div>
   <div id="libres">${libResults()}</div></div>`}
function libRefresh(){const r=$('#libres');if(r)r.innerHTML=libResults()}
function libAfter(){}
