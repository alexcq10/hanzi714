import { $, $$, date, fill, h, icon, price, toast, untip } from './util.js';
import { D, emit, load, on } from './data.js';
import { S, edit, open, undoLast } from './store.js';
import { V, go, openAsset } from './state.js';
import { openPalette } from './palette.js';
import { alerts, live, start } from './live.js';
import { world } from './views/world.js';
import { markets } from './views/markets.js';
import { property } from './views/property.js';
import { moneyView } from './views/money.js';
import { portfolio } from './views/portfolio.js';
import { asset } from './views/asset.js';

const VIEWS = { world: ['World', 'globe', world], markets: ['Markets', 'grid', markets], property: ['Property', 'home', property], money: ['Rates', 'curve', moneyView], portfolio: ['Portfolio', 'pie', portfolio] };
const app = $('#app'); let stop = () => {}, here = '';

function route() {
  const k = location.hash.slice(1) || 'world', [key, id] = k.startsWith('asset-') ? ['asset', k.slice(6)] : [VIEWS[k] ? k : 'world'];
  if (k === here) return; here = k; untip(); stop(); app.replaceChildren(); app.dataset.view = key;
  try { stop = key === 'asset' ? asset(app, id) : VIEWS[key][2](app); } catch (e) { console.error(e); stop = () => {}; fill(app, h('section.band.first', h('h1', 'This page did not load'), h('p.lede2', 'Reload to try again. Your saved holdings are not affected.'))); }
  $$('[data-nav]').forEach(a => a.dataset.nav === key ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); scrollTo(0, 0);
}
function tone() { document.documentElement.dataset.tone = S.prefs.tone; }

function status() {
  const el = $('#fresh'), last = D.days.at(-1);
  const n = D.live.size, age = Math.floor((Date.now() / 1000 - D.meta.made) / 86400);
  if (age > 4) { fill(el, h('i.warn'), h('span', 'Closes to ' + date(last), h('small', ` · ${age} days old`))); return; }
  fill(el, h('i' + (live.on ? '.on' : '')), live.on && n ? h('span', 'Crypto live', h('small', ' · closes to ' + date(last))) : h('span', 'Closes to ' + date(last, 'y')));
}
let dlg;
function settings() {
  dlg?.remove(); const own = !!globalThis.claude?.use, made = new Date(D.meta.made * 1000).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const tones = [['teal', 'Teal up, rose down'], ['rose', 'Rose up, teal down'], ['green', 'Green up, red down']], key = h('input', { type: 'password', id: 's-key', autocomplete: 'off', value: S.prefs.key, placeholder: 'Paste a Finnhub key', onchange() { edit('prefs', p => { p.key = key.value.trim(); }); toast(key.value.trim() ? 'Key saved in this browser.' : 'Key removed.'); } });
  dlg = h('dialog.set', { onclick(e) { if (e.target === dlg) dlg.close(); } }, h('div.set-h', h('h2', 'Settings'), h('button.icon', { type: 'button', 'aria-label': 'Close', onclick: () => dlg.close() }, icon('x'))),
    h('fieldset', h('legend', 'Colours'), tones.map(([v, l]) => h('label.opt', h('input', { type: 'radio', name: 'tone', id: 't-' + v, value: v, checked: S.prefs.tone === v, onchange() { edit('prefs', p => { p.tone = v; }); tone(); here = ''; route(); } }), h('span.sw', { 'data-tone': v }, h('i.u'), h('i.d')), l)), h('p.fine', 'Teal and rose stay apart for colour-blind readers. In China, Japan and Korea, red usually means up.')),
    !own && h('fieldset', h('legend', 'Live US stock prices'), h('p.fine', 'Crypto refreshes by itself. Stocks need a free key from ', h('a', { href: 'https://finnhub.io/register', target: '_blank', rel: 'noopener' }, 'finnhub.io'), '. It stays in this browser.'), key),
    h('fieldset', h('legend', 'About the numbers'), h('p.fine', `Prices gathered ${made} from ${D.meta.source}: ${D.meta.count} markets, with two years of daily and ten years of weekly history.`), D.meta.held?.length ? h('p.fine', 'Did not load this time, so an earlier price is shown: ' + D.meta.held.join(', ') + '.') : null, D.meta.missing?.length ? h('p.fine', 'Did not load: ' + D.meta.missing.join(', ') + '.') : null, h('p.fine', 'House prices, rents, mortgage and policy rates carry their own source beside them. Coastlines: Natural Earth. Nothing here is investment advice.'), h('p.fine', `Your holdings, watchlist and alerts are saved in ${S.where}.`)),
    h('p.keys', [['/', 'Search'], ['1–5', 'Pages'], ['Ctrl Z', 'Undo an edit']].map(([k, l]) => h('span', h('kbd', k), l))));
  document.body.append(dlg); dlg.showModal();
}

fill($('#nav'), Object.entries(VIEWS).map(([k, [l, i]]) => h('a', { href: '#' + k, 'data-nav': k }, icon(i), h('span', l))));
$('#find').addEventListener('click', () => openPalette()); $('#set').addEventListener('click', settings);
addEventListener('hashchange', route);
addEventListener('keydown', e => {
  const typing = e.target.closest?.('input:not([type=range]),textarea,select');
  if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); openPalette(); return; }
  if (typing || e.altKey || $('dialog[open]')) return;
  if (e.key === 'z' && (e.metaKey || e.ctrlKey)) { if (undoLast()) { e.preventDefault(); toast('Undone.'); } return; }
  if (e.metaKey || e.ctrlKey) return; const k = Object.keys(VIEWS)[+e.key - 1]; if (k) go(k);
});
// A tab left open learns when a newer set of closes is out.
if (!globalThis.claude?.use) setInterval(async () => { if (document.hidden || !D.meta.made) return; try { const m = await (await fetch('data/meta.json', { cache: 'no-cache' })).json(); if (m.made > D.meta.made) { D.meta.made = m.made; toast('New closing prices are in.', { label: 'Show', run: () => location.reload() }, true); } } catch {} }, 18e5);
on('busy', () => toast('Still loading what you saved. Try again in a moment.'));
on('live', status); on('store', p => { if (p === 'all') tone(); });
on('alert', ({ q, a }) => { edit('alerts', w => { const z = w.find(x => x.id === q.id); if (z) z.hit = true; }); toast(`${a.name} ${q.dir === 'up' ? 'rose to' : 'fell to'} ${price(a, q.at)}.`, { label: 'Open', run: () => openAsset(a) }, true); });

const bar = $('#bar'), hot = globalThis.claude?.hot; // on claude.ai a new version reloads the page; carry over what was being looked at
const kept = new Promise(r => hot?.ready ? hot.ready(r) : r(hot?.data)); hot?.snapshot?.(() => V);
load(p => { bar.style.setProperty('--p', p); }).then(() => Promise.race([kept, new Promise(r => setTimeout(r, 800))])).then(d => {
  if (d) Object.assign(V, d); open(); tone(); $('#boot').remove(); status(); route(); start(); alerts();
}).catch(e => { console.error(e); fill($('#boot'), h('p', 'The market data did not load. Check the connection and reload.')); });

if ('serviceWorker' in navigator && !globalThis.claude?.use) navigator.serviceWorker.register('sw.js').catch(() => {});
export { V, emit };
