// Search box over the whole page: jump to a market, a view, or an action. Also used to pick an asset.
import { $, $$, delta, fill, h, icon, price } from './util.js';
import { A, CLASSES, D, move } from './data.js';
import { S } from './store.js';
import { go, openAsset } from './state.js';

const PAGES = [['World', 'world', 'globe'], ['Markets', 'markets', 'grid'], ['Property', 'property', 'home'], ['Rates and currencies', 'money', 'curve'], ['Portfolio', 'portfolio', 'pie']];
let dlg, onPick = null;
export function openPalette(title = 'Search markets and pages', pick = null) {
  onPick = pick; dlg ||= build(); $('input', dlg).value = ''; $('input', dlg).placeholder = title; list(''); if (!dlg.open) dlg.showModal(); $('input', dlg).focus();
}
export const pickAsset = (title, f) => openPalette(title, f);
function build() {
  const inp = h('input', { type: 'text', id: 'pal-q', autocomplete: 'off', spellcheck: 'false', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'pal-l', 'aria-label': 'Search', oninput: () => list(inp.value) });
  const d = h('dialog.pal', { onclick(e) { if (e.target === d) d.close(); }, onkeydown(e) { const l = $$('[role=option]', d), i = l.findIndex(x => x.getAttribute('aria-selected') === 'true'); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel(l, (i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length); } else if (e.key === 'Enter') { e.preventDefault(); l[i]?.click(); } } }, h('div.pal-h', icon('search'), inp, h('button.icon', { type: 'button', 'aria-label': 'Close', onclick: () => d.close() }, icon('x'))), h('div.pal-l', { id: 'pal-l', role: 'listbox' }));
  document.body.append(d); return d;
}
const sel = (l, i) => { l.forEach((x, k) => x.setAttribute('aria-selected', String(k === i))); l[i]?.scrollIntoView({ block: 'nearest' }); };
function score(a, q) { const n = a.name.toLowerCase(), y = a.sym.toLowerCase(), c = (a.mkt?.city || '').toLowerCase(); return y === q || n === q ? 0 : n.startsWith(q) ? 1 : y.startsWith(q) ? 2 : c.startsWith(q) ? 3 : n.includes(' ' + q) ? 4 : n.includes(q) || y.includes(q) ? 5 : (a.sec || '').toLowerCase().startsWith(q) ? 6 : 99; }
function list(q) {
  q = q.trim().toLowerCase(); const out = [], done = f => () => { dlg.close(); f(); };
  const row = (ic, a, b, c, f) => h('button', { type: 'button', role: 'option', 'aria-selected': 'false', onclick: done(f) }, ic, h('span', a, b && h('small', b)), c);
  if (!onPick) for (const [n, k, ic] of PAGES) if (!q || n.toLowerCase().includes(q)) out.push(row(icon(ic), n, 'Page', null, () => go(k)));
  const l = q ? D.list.map(a => [score(a, q), a]).filter(x => x[0] < 99).sort((x, y) => x[0] - y[0] || (y[1].cap || 0) - (x[1].cap || 0)).slice(0, 14).map(x => x[1]) : S.watch.map(A).filter(Boolean);
  for (const a of l) out.push(row(h('i.dot'), a.name, `${a.sym} · ${a.mkt?.city || CLASSES[a.cls]}`, h('span.pal-v', price(a), delta(a, move(a))), () => onPick ? onPick(a) : openAsset(a)));
  fill($('.pal-l', dlg), out.length ? out : h('p.muted', `Nothing matches “${q}”.`)); sel($$('[role=option]', dlg), 0);
}
