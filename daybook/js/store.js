// What the person saves: holdings, watchlist, alerts, preferences.
// On claude.ai it lives in the page's private per-viewer database; anywhere else, in this browser.
import { emit } from './data.js';

const KEY = 'daybook-v1';
// The example makes the first visit useful; it is replaced the moment anything is edited.
const EXAMPLE = [
  { id: 'e1', kind: 'asset', asset: 'aapl', qty: 60, cost: 205 }, { id: 'e2', kind: 'asset', asset: 'nvda', qty: 120, cost: 118 },
  { id: 'e3', kind: 'asset', asset: 'brk-b', qty: 24, cost: 455 }, { id: 'e4', kind: 'asset', asset: 'btc-usd', qty: 0.35, cost: 71000 },
  { id: 'e5', kind: 'asset', asset: 'eth-usd', qty: 3.2, cost: 2650 }, { id: 'e6', kind: 'home', name: 'Chicago two-flat', value: 354355, debt: 246000, rate: 6.1 },
  { id: 'e7', kind: 'asset', asset: 'vnq', qty: 90, cost: 88 }, { id: 'e8', kind: 'asset', asset: 'gold', qty: 4, cost: 2700 }, { id: 'e9', kind: 'cash', name: 'Savings', ccy: 'USD', value: 18500 },
];
export const S = {
  holdings: EXAMPLE, example: true, watch: ['spx', 'nvda', 'btc-usd', 'gold', 'vnq', 'us10y'], alerts: [],
  prefs: { ccy: 'USD', tone: 'teal', key: '' }, where: 'this browser', loading: false,
};
let col = null, queue = Promise.resolve();
const pack = () => ({ holdings: S.example ? null : S.holdings, watch: S.watch, alerts: S.alerts, prefs: { ccy: S.prefs.ccy, tone: S.prefs.tone } });
function apply(d) {
  if (!d) return;
  if (Array.isArray(d.holdings)) { S.holdings = d.holdings.map(x => ({ ...x })); S.example = false; }
  if (Array.isArray(d.watch)) S.watch = [...d.watch];
  if (Array.isArray(d.alerts)) S.alerts = d.alerts.map(x => ({ ...x }));
  Object.assign(S.prefs, d.prefs || {});
}
function local(write) {
  try {
    if (write) localStorage.setItem(KEY, JSON.stringify({ ...pack(), key: S.prefs.key }));
    else { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); apply(d); if (d?.key) S.prefs.key = d.key; }
  } catch { /* storage can be blocked; the page still works for this visit */ }
}
// One write at a time; a burst of edits becomes one save.
let timer, writing = 0, dirty = new Set();
function save(part) {
  local(true);
  if (!col) return;
  dirty.add(part); clearTimeout(timer);
  timer = setTimeout(() => {
    const parts = [...dirty]; dirty.clear(); writing++; const d = pack();
    queue = queue.then(async () => {
      for (const p of parts) await col.doc(p).set({ v: p === 'holdings' ? d.holdings ?? [] : d[p], example: p === 'holdings' ? S.example : false });
    }).catch(() => { S.where = 'this browser (saving to your account failed)'; emit('store', 'where'); }).finally(() => { writing--; });
  }, 500);
}
let undo = [];
export function edit(part, fn, label) {
  if (S.loading) { emit('busy'); return; } // never edit over saved data that has not arrived yet
  const before = { example: S.example, [part]: structuredClone(S[part]) };
  const was = S.example; if (part === 'holdings') S.example = false;
  fn(S[part], was); // adding to the example clears it; editing it keeps the rest
  if (label) undo.push(before);
  save(part); emit('store', part);
}
export function undoLast() {
  const b = undo.pop(); if (!b) return false;
  Object.assign(S, b); const p = Object.keys(b).find(k => k !== 'example'); save(p); emit('store', p); return true;
}
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const watching = id => S.watch.includes(id);
export const toggleWatch = id => edit('watch', w => { const i = w.indexOf(id); i < 0 ? w.push(id) : w.splice(i, 1); });

export async function open() {
  local(false);
  const c = globalThis.claude; if (!c?.use) return;
  S.loading = true;
  const done = () => { if (S.loading) { S.loading = false; emit('store', 'all'); } };
  setTimeout(done, 10000);
  try {
    const [db, user] = await Promise.all([c.use('db'), c.use('user')]);
    const id = await user?.id(); if (!db || !id) return done();
    const mine = db.collection('data/users/' + id), snap = await mine.get();
    if (!S.loading || (snap.metadata?.fromCache && snap.empty)) return done();
    const read = s => { const d = {}; for (const x of s.docs) { const b = x.data(); if (!(x.id === 'holdings' && b.example)) d[x.id] = b.v; } return structuredClone(d); };
    apply(read(snap)); col = mine; S.where = 'your private space on this page'; done();
    // Another tab or device may save too: take its version, unless an edit here is still on its way out.
    mine.onSnapshot?.(s => { if (s.metadata?.fromCache || dirty.size || writing) return; const was = JSON.stringify(pack()); apply(read(s)); if (JSON.stringify(pack()) !== was) { undo = []; emit('store', 'all'); } });
  } catch { done(); /* stays with this browser */ }
}
