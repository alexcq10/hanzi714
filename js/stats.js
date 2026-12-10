'use strict';
/* Hanzi 714 — progress */

function dayKeys(n){const out=[];for(let k=n-1;k>=0;k--)out.push(dayOff(-k));return out}
function dayLog(d,tr){const a=(S.log[d]||{})[tr];return a?a.concat(Array(10).fill(0)).slice(0,10):[0,0,0,0,0,0,0,0,0,0]}
function barsSVG(vals,labels,tips,o={}){const n=vals.length,W=o.w||640,H=o.h||150,pad=22,RM=30,max=Math.max(1,...vals),bw=(W-RM-4)/n,g=2;
  const ticks=[0,Math.round(max/2),max];
  return `<svg class="chart" viewBox="0 0 ${W} ${H+pad}" role="img" aria-label="${esc(o.label||'')}">
   ${ticks.map(t=>{const y=H-H*t/max+.5;return `<line x1="0" x2="${W-RM}" y1="${y}" y2="${y}" class="gl"/><text x="${W-RM+6}" y="${y+4}" class="ax">${t}</text>`}).join('')}
   ${vals.map((v,k)=>{const h=v?Math.max(2,H*v/max):0,x=4+k*bw+g/2,w=Math.max(1,bw-g);return `<g class="bh" data-tip="${esc(tips[k])}" tabindex="-1"><rect x="${x}" y="0" width="${w}" height="${H}" class="hit"/>${h?`<path class="bar ${o.cls||''}" d="M${x} ${H}V${H-h+Math.min(4,h/2,w/2)}q0 -${Math.min(4,h/2,w/2)} ${Math.min(4,h/2,w/2)} -${Math.min(4,h/2,w/2)}h${w-2*Math.min(4,h/2,w/2)}q${Math.min(4,h/2,w/2)} 0 ${Math.min(4,h/2,w/2)} ${Math.min(4,h/2,w/2)}V${H}z"/>`:''}</g>`}).join('')}
   <line x1="0" x2="${W-RM}" y1="${H+.5}" y2="${H+.5}" class="bl"/>
   ${labels.map((l,k)=>l?`<text x="${4+k*bw+bw/2}" y="${H+16}" class="ax" text-anchor="middle">${esc(l)}</text>`:'').join('')}</svg>`}
function heatSVG(tr){const days=182,keys=dayKeys(days),first=new Date(dayStart()-(days-1)*DAY),off=(first.getDay()+6)%7;const vals=keys.map(k=>dayLog(k,tr)[0]+0);const max=Math.max(1,...vals);
  const lvl=v=>v===0?0:v<max*.25?1:v<max*.5?2:v<max*.75?3:4;const cs=12,g=3,cols=Math.ceil((days+off)/7);let h='';
  keys.forEach((k,i)=>{const p=i+off,x=Math.floor(p/7)*(cs+g),y=(p%7)*(cs+g);const d=new Date(dayStart()-(days-1-i)*DAY);const a=dayLog(k,tr);
    h+=`<rect x="${x}" y="${y+14}" width="${cs}" height="${cs}" rx="2" class="hm l${lvl(vals[i])}" data-tip="${esc(d.toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'}))}: ${a[0]?`${plural(a[0],'answer')}, ${Math.round(100*a[1]/a[0])}% right, ${Math.round(a[2]/60)} min`:'no study'}"/>`;
    if(d.getDate()<=7&&p%7===0)h+=`<text x="${x}" y="9" class="ax">${esc(d.toLocaleDateString(undefined,{month:'short'}))}</text>`});
  return `<svg class="heat" viewBox="0 0 ${cols*(cs+g)} ${7*(cs+g)+14}" role="img" aria-label="Study activity over the last 26 weeks">${h}</svg>
   <p class="hlg" aria-hidden="true">Less ${[0,1,2,3,4].map(l=>`<i class="hm l${l}"></i>`).join('')} More</p>`}
function viewStats(){const tr=S.set.tr,P=S.p[tr],cn=counts(tr),now=Date.now(),r7=retention(tr,7),r30=retention(tr,30);
  let tot=0,secs=0,drills=0;for(const d of Object.values(S.log)){const a=d[tr];if(a){tot+=a[0];secs+=a[2];drills+=a[8]||0}}
  const k30=dayKeys(30),v30=k30.map(k=>dayLog(k,tr)[0]),fc=forecast(tr,30);
  const lab30=k30.map((k,i)=>i%5===4?new Date(dayStart()-(29-i)*DAY).toLocaleDateString(undefined,{day:'numeric',month:'short'}):'');
  const tip30=k30.map((k,i)=>{const a=dayLog(k,tr),d=new Date(dayStart()-(29-i)*DAY).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'});return a[0]?`${d}: ${plural(a[0],'answer')} (${a[3]} new, ${a[4]} reviews, ${a[8]} drill), ${Math.round(100*a[1]/a[0])}% right`:`${d}: no study`});
  const labF=fc.map((n,i)=>i%5===0?(i===0?'Today':'+'+i+'d'):''),tipF=fc.map((n,i)=>`${i===0?'Today':i===1?'Tomorrow':new Date(dayStart()+i*DAY).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'})}: ${plural(n,'card')} due`);
  const pos=Object.keys(POSN).map(p=>{const L=CARDS.filter(c=>c.p===p);const z={n:0,l:0,k:0,s:0};L.forEach(c=>z[stOf(P[c.s])]++);return[p,L.length,z]});
  const hard=CARDS.filter(c=>P[c.s]&&P[c.s].r>1).sort((a,b)=>((P[b.s].l||0)-(P[a.s].l||0))||((P[b.s].D||0)-(P[a.s].D||0))).slice(0,16);
  const strong=CARDS.filter(c=>P[c.s]&&P[c.s].st===2).sort((a,b)=>(P[b.s].S||0)-(P[a.s].S||0)).slice(0,1)[0];
  const pct=v=>v==null?'—':Math.round(v*100)+'%';
  return `<div class="page stats"><header class="ph"><h1>Progress</h1><p class="lede">${cn.seen?`You have started ${cn.seen} of ${CARDS.length} characters in ${TR[tr].name}; ${cn.st} are mature, meaning you are likely to remember them three weeks from now.${r30!=null?` Over the last 30 days you recalled ${pct(r30)} of your reviews, against a target of ${Math.round((S.set.ret||.9)*100)}%.`:''}`:'Your progress appears here once you start studying.'}</p></header>
   <dl class="mini wide"><div><dt>Started</dt><dd>${cn.seen}<small> / ${CARDS.length}</small></dd></div><div><dt>Mature</dt><dd>${cn.st}</dd></div><div><dt>Recall, 7 days</dt><dd>${pct(r7)}</dd></div><div><dt>Recall, 30 days</dt><dd>${pct(r30)}</dd></div><div><dt>Time studied</dt><dd>${secs>=3600?(secs/3600).toFixed(1)+'<small> h</small>':Math.round(secs/60)+'<small> min</small>'}</dd></div><div><dt>Streak</dt><dd>${streak()}<small> best ${S.streak.best||0}</small></dd></div></dl>
   <section class="cbox"><h2>Activity</h2><p class="hint">Every answer in study and practice, by day, over the last 26 weeks.</p>${heatSVG(tr)}</section>
   <div class="two"><section class="cbox"><h2>Answers per day</h2><p class="hint">Last 30 days, ${plural(v30.reduce((a,b)=>a+b,0),'answer')} in all.</p>${barsSVG(v30,lab30,tip30,{label:'Answers per day over the last 30 days'})}
     <details class="tbl"><summary>Show the numbers</summary><table class="gt"><thead><tr><th>Day</th><th>New</th><th>Reviews</th><th>Drill</th><th>Right</th><th>Minutes</th></tr></thead><tbody>${k30.slice().reverse().filter(k=>dayLog(k,tr)[0]).map(k=>{const a=dayLog(k,tr);return `<tr><td>${esc(k)}</td><td>${a[3]}</td><td>${a[4]}</td><td>${a[8]}</td><td>${Math.round(100*a[1]/a[0])}%</td><td>${Math.round(a[2]/60)}</td></tr>`}).join('')||'<tr><td colspan="6">No study yet.</td></tr>'}</tbody></table></details></section>
    <section class="cbox"><h2>Reviews coming due</h2><p class="hint">Next 30 days, ${plural(fc.reduce((a,b)=>a+b,0),'card')}.</p>${barsSVG(fc,labF,tipF,{label:'Cards due over the next 30 days',cls:'ink'})}</section></div>
   <section class="cbox"><h2>By part of speech</h2><ul class="legend"><li><i class="lg s"></i>Mature</li><li><i class="lg k"></i>Young</li><li><i class="lg l"></i>Learning</li><li><i class="lg n"></i>Not started</li></ul>
    <div class="posbars">${pos.map(([p,n,z])=>`<a class="pb" href="${hashFor('read','pos-'+p)}"><span class="pbn">${esc(POSN[p])} <span class="zh">${esc(POSZH[p])}</span></span><span class="pbb" role="img" aria-label="${esc(POSN[p])}: ${z.s} mature, ${z.k} young, ${z.l} learning, ${z.n} not started">${['s','k','l','n'].map(k=>z[k]?`<i class="seg-${k}" style="flex:${z[k]}" data-tip="${esc(POSN[p])}: ${z[k]} ${ST_NAME[k]}"></i>`:'').join('')}</span><span class="pbv">${z.s+z.k+z.l}<small>/${n}</small></span></a>`).join('')}</div></section>
   <div class="two"><section class="cbox"><h2>Hardest for you</h2><p class="hint">Most lapses, then highest difficulty. Open one to write a memory hook.</p>${hard.length?`<div class="ccs">${hard.map(c=>chipC(c.s,P[c.s].l?plural(P[c.s].l,'lapse'):'')).join('')}</div><div class="acts"><button class="btn sm ghost" data-act="drill" data-v="weak">${IC.practice} Practise weak spots</button></div>`:'<p class="mute">Nothing yet.</p>'}</section>
    <section class="cbox"><h2>Memory model</h2><p class="hint">Scheduling uses FSRS-4.5, which models each character’s stability (how long until recall drops to ${Math.round((S.set.ret||.9)*100)}%) and difficulty.</p>
     <dl class="mini"><div><dt>Total answers</dt><dd>${tot}</dd></div><div><dt>Drill answers</dt><dd>${drills}</dd></div><div><dt>Suspended</dt><dd>${Object.keys(S.sus).length}</dd></div><div><dt>Longest memory</dt><dd>${strong?`<span class="zh">${esc(strong.s)}</span> <small>${fmt(P[strong.s].S)}</small>`:'—'}</dd></div></dl></section></div></div>`}
function statsAfter(){}
