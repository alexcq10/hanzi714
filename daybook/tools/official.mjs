#!/usr/bin/env node
// Refreshes the official figures:  node daybook/tools/official.mjs [folder to write] [folder with the last set]
//   curve.json     US Treasury par yields, every working day since the start of last year
//   property.json  Zillow home values and rents by metro, Freddie Mac mortgage rates since 1971
// Each source stands alone: one that is down, or answers with something odd, leaves its saved figures in place.
// Case-Shiller, Knight Frank and the central bank rates are not fetched; edit property.json and rates.json by hand.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const home = fileURLToPath(new URL('../data', import.meta.url)), out = process.argv[2] || home, saved = process.argv[3] || home;
const read = f => existsSync(join(saved, f)) ? JSON.parse(readFileSync(join(saved, f), 'utf8')) : null;
const wait = ms => new Promise(r => setTimeout(r, ms)), need = (ok, why) => { if (!ok) throw new Error(why); };
const MONTHS = 'January February March April May June July August September October November December'.split(' ');
const long = t => { const d = new Date(t * 864e5); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; }, today = Math.floor(Date.now() / 864e5);
const us = s => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s); need(m, 'unreadable date ' + s); return Date.UTC(+m[3], m[1] - 1, +m[2]) / 864e5; };

// Reads a CSV, quoted fields included, and refuses a web page sent in its place.
async function csv(url, tries = 3) {
  for (let k = 0; ; k++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; market-data-refresh)' }, signal: AbortSignal.timeout(45000) }); need(r.ok, 'HTTP ' + r.status);
      const t = await r.text(); need(t.includes(',') && !/^\s*</.test(t), 'not a CSV');
      return t.trim().split(/\r?\n/).map(l => [...l.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(m => (m[1]?.replaceAll('""', '"') ?? m[2]).trim()));
    } catch (e) { if (k >= tries) throw e; await wait(2000 * 2 ** k); }
  }
}

async function treasury(old) {
  const year = new Date().getUTCFullYear(), base = 'https://home.treasury.gov/resource-center/data-chart-center/interest-rates/';
  const get = y => csv(`${base}daily-treasury-rates.csv/${y}/all?type=daily_treasury_yield_curve&field_tdr_date_value=${y}&page&_format=csv`);
  // In the first days of January the new year's file has no rows yet, so two finished years are kept until it does.
  const files = await Promise.all([year - 2, year - 1, year].map(y => get(y).catch(e => { if (y === year - 1) throw e; return []; }))), full = files[2].length > 1 ? files.slice(1) : files.slice(0, 2);
  const head = full[1][0].slice(1), yr = head.map(t => { const m = /^([\d.]+) (Mo|Yr)/.exec(t); need(m, 'unknown maturity ' + t); return m[2] === 'Yr' ? +m[1] : m[1] / 12; }), days = new Map();
  for (const [h, ...rows] of full) { if (!h) continue; const at = head.map(t => h.indexOf(t)); for (const r of rows) days.set(us(r[0]), at.map(k => k > 0 && r[k] !== '' && isFinite(r[k]) ? Math.round(r[k] * 100) : null)); }
  const t = [...days.keys()].sort((a, b) => a - b), all = head.map((_, k) => t.map(d => days.get(d)[k])), keep = all.map((v, k) => k).filter(k => all[k].at(-1) != null), y = keep.map(k => all[k]), terms = keep.map(k => yr[k]);
  for (const want of [.25, 1, 2, 5, 10, 30]) need(terms.includes(want), `no ${want}-year yield`); // the page names these; any other maturity may come and go
  need(t.length > 200, `only ${t.length} days`); need(t.at(-1) > today - 12, 'last published ' + long(t.at(-1))); need(y.every(v => v.every(q => q == null || (q > -200 && q < 2500))), 'a yield is out of range');
  need(!old || t.at(-1) >= old.days.at(-1), 'older than what is saved');
  return { source: 'US Treasury daily par yield curve', url: base + 'TextView?type=daily_treasury_yield_curve', yr: terms.map(v => +v.toFixed(4)), days: t, y };
}

async function mortgage(old) {
  const [h, ...all] = await csv('https://www.freddiemac.com/pmms/docs/PMMS_history.csv'), a = h.indexOf('pmms30'), b = h.indexOf('pmms15'); need(a > 0 && b > 0, 'the columns have changed');
  const R = all.map(r => ({ t: us(r[0]), y30: +r[a], y15: +r[b] })).filter(r => r.y30 > 0).sort((p, q) => p.t - q.t), n = R.at(-1), w = R.at(-2), y = R.findLast(r => r.t <= n.t - 363);
  need(R.length > 2800, `only ${R.length} weeks`); need(n.t > today - 15, 'last published ' + long(n.t)); need([n, w, y].every(r => r.y30 > 1 && r.y30 < 25 && r.y15 > .5 && r.y15 < 25), 'a rate is out of range'); need(Math.abs(n.y30 - w.y30) < 1.5, 'the rate jumped');
  for (const r of R) { const d = new Date(r.t * 864e5); r.m = d.getUTCFullYear() * 12 + d.getUTCMonth(); }
  const top = R.reduce((a, b) => b.y30 > a.y30 ? b : a), by = new Map(R.map(r => [r.m, r.y30])), from = Math.min(...by.keys()), to = Math.max(...by.keys()), hist = Array.from({ length: to - from + 1 }, (_, k) => by.get(from + k) ?? null);
  need(!old?.t || n.t >= old.t, 'older than what is saved');
  return { date: long(n.t), t: n.t, source: 'Freddie Mac Primary Mortgage Market Survey', url: 'https://www.freddiemac.com/pmms', y30: n.y30, y30prev: w.y30, y30year: y.y30, y15: n.y15, y15prev: w.y15, y15year: y.y15, peak: [top.y30, top.m], below: Math.round(R.filter(r => r.y30 < n.y30).length / R.length * 100), from, hist };
}

const SHORT = { 'Urban Honolulu': 'Honolulu', 'Boise City': 'Boise', Winston: 'Winston-Salem' };
async function zillow(old) {
  // The plain series, not the seasonally adjusted one, because it is what Zillow quotes in its monthly report.
  const root = 'https://files.zillowstatic.com/research/public_csvs/', [V, R] = await Promise.all([csv(root + 'zhvi/Metro_zhvi_uc_sfrcondo_tier_0.33_0.67_month.csv'), csv(root + 'zori/Metro_zori_uc_sfrcondomfr_sm_month.csv')]);
  const H = V[0], end = H.at(-1), n = H.length - 1, m = R[0].indexOf(end), first = H.findIndex(x => /^\d{4}-\d\d-\d\d$/.test(x)); need(H[0] === 'RegionID' && H[1] === 'SizeRank' && H[2] === 'RegionName' && first > 0, 'the columns have changed'); need(m > 0, 'home values and rents end in different months');
  const [y, mo] = end.split('-').map(Number), stamp = y * 12 + mo - 1; need(Date.UTC(y, mo - 1, 1) / 864e5 > today - 110, 'last month is ' + end); need(!old?.end || stamp >= old.end, 'older than what is saved');
  const rent = new Map(R.slice(1).map(r => [r[0], r])), one = r => {
    const q = rent.get(r[0]), v = +r[n], w = +r[n - 12], z = +q?.[m], z0 = +q?.[m - 12]; if (!(v > 0 && w > 0 && z > 0 && z0 > 0)) return null;
    const h = []; for (let k = n; k >= first; k -= 3) h.unshift(r[k] ? Math.round(r[k] / 1000) : null); // every third month, in thousands
    return { value: Math.round(v), yoy: +((v / w - 1) * 100).toFixed(1), rent: Math.round(z), rentYoy: +((z / z0 - 1) * 100).toFixed(1), h };
  };
  const metros = []; for (const r of V.slice(1).sort((a, b) => a[1] - b[1])) { if (r[3] !== 'msa') continue; const [name, st] = r[2].split(', '), nm = SHORT[name] || name, o = one(r); if (o && !metros.some(x => x.name === nm)) metros.push({ name: nm, st, ...o }); if (metros.length === 100) break; }
  const nation = one(V.find(r => r[3] === 'country') || []); need(nation && metros.length === 100, `only ${metros.length} metros`);
  for (const a of [nation, ...metros]) { need(a.value > 3e4 && a.value < 5e6 && a.rent > 200 && a.rent < 2e4 && Math.abs(a.yoy) < 40, `${a.name || 'US'} is out of range`); const b = a.name ? old?.metros.find(x => x.name === a.name) : old?.us; need(!b || Math.abs(a.value / b.value - 1) < .15, `${a.name || 'US'} jumped`); }
  return { period: `${MONTHS[mo - 1]} ${y}`, end: stamp, source: 'Zillow home values and rents', url: 'https://www.zillow.com/research/data/', us: nation, metros };
}

const P = read('property.json'), changed = [], failed = [], tell = (f, v) => { mkdirSync(out, { recursive: true }); writeFileSync(join(out, f), JSON.stringify(v)); };
await Promise.all([['Treasury yields', treasury, read('curve.json'), v => tell('curve.json', v), v => long(v.days.at(-1))], ['Mortgage rates', mortgage, P.mortgage, v => { P.mortgage = v; }, v => v.date], ['Home values', zillow, P.zillow, v => { P.zillow = v; }, v => v.period]].map(async ([name, get, old, put, when]) => {
  try { const v = await get(old); put(v); changed.push(name); console.log(`${name}: to ${when(v)}`); } catch (e) { failed.push(name); console.log(`${process.env.GITHUB_ACTIONS ? '::warning::' : ''}${name} did not refresh (${e.message}); the saved figures stay.`); }
}));
if (changed.some(n => n !== 'Treasury yields')) tell('property.json', P);
