// Small helpers shared by every view.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

// h('div.card', {onclick}, 'text', child) builds elements; text always goes in as text, never as markup.
export function h(tag, props, ...kids) {
  if (props == null || typeof props !== 'object' || props.nodeType || Array.isArray(props)) { kids.unshift(props); props = {}; }
  const [name, ...cls] = tag.split('.');
  const e = document.createElement(name || 'div');
  if (cls.length) e.className = cls.join(' ');
  put(e, props);
  add(e, kids);
  return e;
}
const NS = 'http://www.w3.org/2000/svg';
export function s(tag, props = {}, ...kids) {
  const e = document.createElementNS(NS, tag);
  for (const k in props) {
    if (props[k] == null) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), props[k]); else e.setAttribute(k, props[k]);
  }
  add(e, kids);
  return e;
}
function put(e, props) {
  for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const p in v) e.style.setProperty(p, v[p]);
    else if (k === 'class') e.className += ' ' + v;
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'hidden') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
}
function add(e, kids) { for (const k of kids.flat(9)) if (k != null && k !== false) e.append(k.nodeType ? k : String(k)); }
export const fill = (e, ...kids) => { e.replaceChildren(); add(e, kids); return e; };

const icons = {
  up: 'M6 2.5 10.5 9h-9z', down: 'M6 9.5 1.5 3h9z',
  search: 'M7 2.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9ZM10.4 10.4 14 14', star: 'm8 1.8 1.9 4 4.4.6-3.2 3 .8 4.3L8 11.6l-3.9 2.1.8-4.3-3.2-3 4.4-.6z',
  play: 'M4 2.5v11l9-5.5z', pause: 'M4 2.5h3v11H4zM9.5 2.5h3v11h-3z', x: 'M3.5 3.5l9 9M12.5 3.5l-9 9', plus: 'M8 2.5v11M2.5 8h11', minus: 'M2.5 8h11',
  bell: 'M4 11V7.2a4 4 0 0 1 8 0V11l1.3 1.6H2.7zM6.6 14.2h2.8', back: 'M10 3 5 8l5 5', gear: 'M2.5 4.5h6M12 4.5h1.5M2.5 11.5h2M8 11.5h5.5M8.5 4.5a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 0 0-3.5 0ZM4.5 11.5a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 0 0-3.5 0Z',
  globe: 'M8 1.8a6.2 6.2 0 1 1 0 12.4A6.2 6.2 0 0 1 8 1.8ZM8 1.8c4 3.6 4 8.8 0 12.4M8 1.8c-4 3.6-4 8.8 0 12.4M2 8h12', grid: 'M2 2h7v7H2zM11 2h3v4h-3zM11 8h3v6h-3zM2 11h7v3H2z',
  home: 'M2.5 14V6.2L8 2l5.5 4.2V14h-4v-4h-3v4z', curve: 'M2 13C5 13 5 4 9 4s3 2 5 2M2 2v12h12', pie: 'M8 2a6 6 0 1 0 6 6H8zM10.5 1.8a6 6 0 0 1 3.7 3.7h-3.7z', undo: 'M5.5 3 2.5 6l3 3M2.5 6h6.7a4 4 0 0 1 0 8H6', ruler: 'M1.8 10.6 10.6 1.8l3.6 3.6-8.8 8.8zM5 7.4l1.6 1.6M7.6 4.8l1.6 1.6',
};
const solid = new Set(['up', 'down', 'play', 'pause']);
export const icon = (n, cls = '') => {
  const t = n === 'up' || n === 'down';
  return s('svg', { class: 'ic ' + cls, viewBox: t ? '0 0 12 12' : '0 0 16 16', 'aria-hidden': 'true' },
    s('path', { d: icons[n], ...(solid.has(n) ? { fill: 'currentColor' } : { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }) }));
};

/* numbers */
const nf = new Map();
export const num = (v, d = 2, o = {}) => {
  const k = d + JSON.stringify(o);
  if (!nf.has(k)) nf.set(k, new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d, ...o }));
  return nf.get(k).format(v);
};
export const compact = (v, d = 1) => num(v, 0, { notation: 'compact', maximumFractionDigits: d });
const SYM = { USD: '$', EUR: '€', GBP: '£', JPY: '¥', CNY: 'CN¥', CHF: 'CHF ', CAD: 'C$', AUD: 'A$', INR: '₹', KRW: '₩', BRL: 'R$', MXN: 'MX$', SGD: 'S$', HKD: 'HK$' };
export const cursym = c => SYM[c] ?? c + ' ';
const places = v => { v = Math.abs(v); return v >= 10 ? 2 : v >= 1 ? 3 : v >= 0.01 ? 4 : 6; };
export function price(a, v = a.price) {
  if (v == null) return 'n/a';
  if (a.cls === 'rate') return num(v, 2) + '%';
  if (a.cls === 'index' || a.cls === 'gauge') return num(v, 2);
  if (a.cls === 'fx') return num(v, Math.abs(v) >= 20 ? 2 : 4);
  return '$' + num(v, Math.abs(v) >= 1000 ? (a.cls === 'crypto' && v >= 1e4 ? 0 : 2) : a.cls === 'crypto' || a.cls === 'commodity' ? places(v) : 2);
}
export const money = (v, c = 'USD', d) => {
  const a = Math.abs(v), z = d ?? (a >= 1e6 ? null : c === 'JPY' || c === 'KRW' || a >= 1000 ? 0 : 2);
  return (v < 0 ? '−' : '') + cursym(c) + (z == null ? compact(a, 2) : num(a, z));
};
export const signed = (v, d = 2) => { const t = num(Math.abs(v), d), z = !/[1-9]/.test(t); return (z ? '' : v > 0 ? '+' : '−') + t; };
export const pct = (v, d = 2) => v == null || !isFinite(v) ? 'n/a' : signed(v * 100, Math.abs(v) >= 1 ? 0 : d) + '%';
// Yields move in basis points, everything else in percent.
export const chg = (a, v, d = 2) => v == null || !isFinite(v) ? 'n/a' : a.cls === 'rate' ? signed(v * 100, Math.abs(v) < .1 ? 1 : 0) + ' bp' : pct(v, d);
export const dir = v => v > 1e-9 ? 'up' : v < -1e-9 ? 'down' : 'flat';
export const delta = (a, v, d) => h('span.delta.' + dir(v), v && isFinite(v) && dir(v) !== 'flat' ? icon(dir(v)) : null, chg(a, v, d));

/* dates: day numbers count from 1 Jan 1970 */
const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), WD = 'Sun Mon Tue Wed Thu Fri Sat'.split(' ');
export const ymd = d => { const x = new Date(d * 864e5); return [x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate(), x.getUTCDay()]; };
export const date = (d, o = '') => { const [y, m, n, w] = ymd(d); return (o.includes('w') ? WD[w] + ' ' : '') + n + ' ' + MON[m] + (o.includes('y') ? ' ' + y : ''); };
export const monthYear = d => { const [y, m] = ymd(d); return MON[m] + ' ' + y; };
export const month = d => MON[ymd(d)[1]];

/* colour */
export const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], clamp(t, 0, 1))).toString(16).padStart(2, '0')).join(''); };
export const alpha = (c, a) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; };
// Diverging scale: neutral plum in the middle, gain and loss at the ends.
export const heat = (v, span) => { const t = clamp(Math.abs(v) / span, 0, 1) ** .8; return mix(css('--mid'), css(v >= 0 ? '--up-fill' : '--down-fill'), t); };

// One message at a time, so an Undo button always belongs to the latest edit. Alerts stay beside it.
export function toast(msg, act, keep) {
  const t = $('#toast'), el = h('div.toast' + (keep ? '.keep' : ''), h('span', msg), act && h('button', { onclick() { act.run(); el.remove(); } }, act.label));
  if (!keep) $$('.toast:not(.keep)', t).forEach(x => x.remove());
  t.append(el); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, act ? 7000 : 4000);
}

// One tooltip for the whole page: rows are [colour, value, label].
const tipEl = () => $('#tip');
export function tip(x, y, title, rows = [], note) {
  const t = tipEl();
  fill(t, h('b', title), rows.map(([c, v, l]) => h('div.row', c && h('i', { style: { background: c } }), h('strong', v), l && h('span', l))), note && h('small', note));
  t.hidden = false;
  const w = t.offsetWidth, H = t.offsetHeight;
  t.style.transform = `translate(${clamp(x + 14 + w > innerWidth - 8 ? x - w - 14 : x + 14, 8, Math.max(8, innerWidth - w - 8))}px,${clamp(y - H / 2, 8, innerHeight - H - 8)}px)`;
}
export const untip = () => { tipEl().hidden = true; };

export function seg(name, opts, value, on) {
  const el = h('div.seg', { role: 'group', 'aria-label': name }, opts.map(o => {
    const [v, l] = Array.isArray(o) ? o : [o, o];
    return h('button', { type: 'button', 'data-v': v, 'aria-pressed': String(v === value), onclick() { el.set(v); on(v); } }, l);
  }));
  el.set = v => $$('button', el).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
  return el;
}

// Draw now and again whenever the element's width changes. Returns a stop function.
export function onSize(el, draw) {
  let w = -1;
  const ro = new ResizeObserver(() => { const n = Math.round(el.clientWidth); if (n && n !== w) { w = n; draw(n); } });
  ro.observe(el);
  return () => ro.disconnect();
}
export function canvas2d(c, w, H) {
  const r = Math.min(devicePixelRatio || 1, 2.5);
  if (c.width !== Math.round(w * r) || c.height !== Math.round(H * r)) { c.width = Math.round(w * r); c.height = Math.round(H * r); c.style.width = w + 'px'; c.style.height = H + 'px'; }
  const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, H); return x;
}
export function ticks(lo, hi, n) {
  const raw = (hi - lo) / Math.max(1, n), p = 10 ** Math.floor(Math.log10(raw || 1)), m = raw / p, st = (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p, out = [];
  for (let v = Math.ceil(lo / st) * st; v <= hi + st * 1e-6; v += st) out.push(Math.abs(v) < st * 1e-6 ? 0 : v);
  return Object.assign(out, { step: st });
}
export function spark(vals, w = 88, H = 28, cls = '') {
  const v = vals.filter(x => x != null); if (v.length < 2) return s('svg', { width: w, height: H });
  const lo = Math.min(...v), hi = Math.max(...v), y = q => H - 3 - (q - lo) / (hi - lo || 1) * (H - 6);
  const p = v.map((q, i) => (i ? 'L' : 'M') + (i / (v.length - 1) * (w - 6) + 1).toFixed(1) + ' ' + y(q).toFixed(1)).join('');
  const wide = cls === 'fit' || cls === 'wide'; // these stretch to their container, so no end dot to distort
  return s('svg', { class: 'spark ' + cls, width: w, height: H, viewBox: `0 0 ${wide ? w - 5 : w} ${H}`, preserveAspectRatio: wide ? 'none' : null, 'aria-hidden': 'true' },
    s('path', { d: p, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke' }),
    wide ? null : s('circle', { cx: w - 5, cy: y(v.at(-1)), r: 2.5, fill: 'currentColor' }));
}
export const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
