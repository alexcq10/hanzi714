'use strict';
/* Hanzi 714 — settings, backup and export */

let CONFIRM='';
function viewSettings(){const s=S.set,tr=s.tr;
  const seg=(k,opts,lbl)=>`<div class="seg sm" role="group" aria-label="${esc(lbl)}">${opts.map(([v,l])=>`<button data-act="set" data-k="${k}" data-v="${v}" aria-pressed="${String(s[k])===String(v)}">${l}</button>`).join('')}</div>`;
  const tg=(k,l,d)=>`<div class="srow"><div><b>${l}</b>${d?`<small>${d}</small>`:''}</div><button class="sw" role="switch" data-act="toggle" data-k="${k}" aria-checked="${!!s[k]}" aria-label="${esc(l)}"><i></i></button></div>`;
  const row=(l,d,ctl)=>`<div class="srow"><div><b>${l}</b>${d?`<small>${d}</small>`:''}</div>${ctl}</div>`;
  const vo=HAS_TTS?(VOX.m||VOX.c?`Device voices: Mandarin ${VOX.m?esc(VOX.m.name):'none'}, Cantonese ${VOX.c?esc(VOX.c.name):'none'}.`:'No Chinese voice is installed on this device.'):'This browser has no speech engine.';
  return `<div class="page set"><header class="ph"><h1>Settings</h1><p class="lede">Changes save at once${cloud?' and sync to your Claude account':''}.</p></header>
  <section class="sgrp"><h2>Study</h2>
   ${row('New characters per day','Each new character costs about a minute today and adds reviews in the weeks after.',seg('np',[[0,'0'],[5,'5'],[10,'10'],[15,'15'],[20,'20'],[30,'30']],'New per day'))}
   ${row('Most reviews per day','A cap for heavy days; the rest wait until tomorrow.',seg('maxrev',[[100,'100'],[200,'200'],[400,'400'],[9999,'No limit']],'Reviews per day'))}
   ${row('Target recall','Higher means more reviews and a safer memory. 90% suits most learners; 95% before an exam.',seg('ret',[[.85,'85%'],[.9,'90%'],[.93,'93%'],[.95,'95%'],[.97,'97%']],'Target recall'))}
   ${row('Order of new characters','Book order follows parts of speech and groups; frequency puts the commonest first.',seg('order',[['book','Book'],['freq','Frequency']],'New order'))}
   ${row('Card directions','Which questions reviews may ask. New characters always start with recognition.',`<div class="seg sm" role="group" aria-label="Directions">${[['rec','Recognize'],['prod','Produce'],['lis','Listen']].map(([k,l])=>`<button data-act="dir" data-k="${k}" aria-pressed="${!!s.dirs[k]}">${l}</button>`).join('')}</div>`)}
   ${tg('typed','Type the reading before revealing','Recognition cards ask for pinyin or Jyutping with the tone, and suggest a grade.')}
   ${tg('write','Write characters by hand','Production cards use the writing pad; turn off to recall without writing.')}
   ${row('Script on the front','Which form recognition cards show when the traditional form differs.',seg('front',[['mix','Mixed'],['simp','Simplified'],['trad','Traditional'],['both','Both']],'Script'))}</section>
  <section class="sgrp"><h2>Sound</h2>
   ${tg('sound','Sound','Readings, words and examples read aloud.')}
   ${tg('auto','Play automatically','Speak the character when the answer is shown.')}
   ${row('Speaking rate','',seg('rate',[[.6,'Slow'],[.75,'Steady'],[.85,'Natural'],[1,'Fast']],'Rate'))}
   ${CTTS?row('Voice','Claude’s voice works where the device has no Chinese voice.',seg('voice',[['auto','Device first'],['claude','Claude']],'Voice')):''}
   <p class="hint">${vo} <button class="lnkb" data-act="say" data-t="你好，我们开始学习吧。" data-tr="m">Test Mandarin</button> <button class="lnkb" data-act="say" data-t="你好，我哋開始學習啦。" data-tr="c">Test Cantonese</button></p></section>
  <section class="sgrp"><h2>Display</h2>
   ${row('Appearance','',seg('theme',[['auto','System'],['light','Light'],['dark','Dark']],'Appearance'))}
   ${row('Character size','',seg('zsize',[[.88,'Small'],[1,'Medium'],[1.14,'Large']],'Character size'))}
   ${row('Practice grid','The guide lines behind every character.',seg('grid',[['tian','田 Tian'],['mi','米 Mi'],['jiu','九宫 Nine'],['none','None']],'Grid'))}
   ${tg('tone','Tone colours','Colour each reading by its tone.')}
   ${tg('showTrad','Traditional forms in words and examples','Show traditional key words and examples under the simplified ones.')}
   ${tg('pics','Pictures','Small drawings for pictographic characters.')}</section>
  ${DESK||INSTALL?`<section class="sgrp"><h2>Desktop app</h2>
   ${INSTALL?row('Install as an app','A window and icon of its own, with a menu and a due count on the Dock.',`<button class="btn" data-act="install">${IC.install} Install</button>`):''}
   ${DESK&&DESK.tray?tg('tray','Due count in the menu bar','Shows how many cards are due; click it to start studying.'):''}
   ${DESK&&DESK.notification?tg('remind','Remind me to study','A notification once a day when cards are due and the app is open.'):''}</section>`:''}
  <section class="sgrp"><h2>Your data</h2>
   ${row('Back up','Everything: progress in both languages, settings, hooks, stars.',`<div class="acts"><button class="btn" data-act="backup">${IC.dl} Download backup</button><button class="btn ghost" data-act="copyb">Copy</button></div>`)}
   ${row('Restore','From a backup file or pasted text. This replaces the progress here.',`<div class="acts"><label class="btn ghost">${IC.ul} Choose file<input type="file" accept=".json,application/json" id="rfile" hidden></label><button class="btn ghost" data-act="restore">Paste</button></div>`)}
   ${CONFIRM==='restore'?`<div class="confirm"><textarea id="rtext" rows="4" placeholder="Paste the backup text here" aria-label="Backup text"></textarea><div class="acts"><button class="btn pri" data-act="restore-go">Restore</button><button class="btn ghost" data-act="cancel">Cancel</button></div></div>`:''}
   ${row('Export the list','A tab-separated file of all 714 entries with your memory hooks, for Anki or a spreadsheet.',`<button class="btn ghost" data-act="export">${IC.dl} Export</button>`)}
   ${row(`Erase ${TR[tr].name} progress`,'Your settings, hooks and the other language are kept.',CONFIRM==='reset'?`<div class="acts"><button class="btn danger" data-act="reset-yes">Erase ${TR[tr].name} progress</button><button class="btn ghost" data-act="cancel">Keep it</button></div>`:`<button class="btn ghost" data-act="reset">Erase…</button>`)}</section>
  <section class="sgrp about"><h2>About</h2><p>Hanzi 714 accompanies <i>714 Chinese Characters by Part of Speech</i>. Characters are set in AR PL UKai, a Kai brush typeface; stroke data comes from Make Me a Hanzi, radicals from Unihan, and frequency ranks from Jun Da’s corpus. Reviews are scheduled with FSRS-4.5. The card table uses three.js and cannon-es.</p>
   <p><button class="lnkb" data-act="keys">Keyboard shortcuts</button></p></section></div>`}
async function saveFile(name,text,type){const dl=await use('downloads');
  if(dl){try{await dl.save({filename:name,data:new Blob([text],{type})});toast('Saved '+name);return}catch(e){if(e&&e.code==='cancelled')return}}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);toast('Download started: '+name)}catch(e){toast('Downloads are blocked here. Use Copy instead.')}}
function exportTSV(){const tr=S.set.tr,P=S.p[tr];const rows=[['no','simplified','traditional','pinyin','jyutping','meaning','part_of_speech','group','register','radical','strokes','key_words','example','example_pinyin','example_english','memory_hook','status','stability_days','tags'].join('\t')];
  for(const c of CARDS){const x=P[c.s];rows.push([c.n,c.s,c.t.join(' '),c.py,c.jp,c.g,POSN[c.p],c.gr,REGN[c.rg]||'',c.rad,c.st,c.k.map(k=>`${k.s} ${k.p} ${k.e}`).join('; '),c.x,c.xp,c.xe,(S.notes[c.s]||'').replace(/\s+/g,' '),ST_NAME[stOf(x)],x&&x.S?x.S.toFixed(1):'',['hanzi714',c.p,c.sc].filter(Boolean).join(' ')].map(v=>String(v).replace(/[\t\n]/g,' ')).join('\t'))}
  saveFile('hanzi714.tsv',rows.join('\n'),'text/tab-separated-values')}
function restoreFrom(text){try{const o=migrate(fix(JSON.parse(text)));if(!o.p||(!Object.keys(o.p.m).length&&!Object.keys(o.p.c).length&&!o.u))throw 0;S=o;S.u=Date.now();rollDay();save();CONFIRM='';render();toast('Backup restored')}catch(e){toast('That is not a Hanzi 714 backup.')}}
