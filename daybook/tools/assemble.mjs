// Turns raw series into the files the page reads:
//   data/assets.json   one record per line: metadata, latest price, aligned daily closes (1y)
//   data/meta.json     calendars, timestamps, source
//   data/ohlc-N.json   full bars, split into shards that load only when a chart opens
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

export const SHARDS = 10;
const sig = (v, n = 6) => v == null || !isFinite(v) ? null : +(+v).toPrecision(Math.abs(v) >= 1e5 ? 8 : n);
const dow = d => (d + 4) % 7; // day number 0 is a Thursday

export function assemble(raw, universe, out, meta) {
  mkdirSync(out, { recursive: true });
  const have = universe.filter(a => raw[a.id]?.d?.t?.length > 30);
  const anchor = raw.spx || raw[have[0].id];
  const last = Math.max(...have.filter(a => a.cls !== 'crypto').map(a => raw[a.id].d.t.at(-1)));
  const first = Math.min(last - 366, anchor.d.t.at(-1) - 366);
  const days = []; for (let d = first; d <= last; d++) if (dow(d) > 0 && dow(d) < 6) days.push(d);

  const shards = Array.from({ length: SHARDS }, () => ({}));
  const records = have.map((a, i) => {
    const r = raw[a.id], at = new Map(r.d.t.map((t, k) => [t, r.d.c[k]]));
    const d = days.map(t => sig(at.get(t) ?? null));
    const c = r.d.c, price = r.price ?? c.at(-1), prev = r.prev ?? c.at(-2);
    const { y, sh, ...pub } = a;
    const cap = r.cap ?? (sh ? sh * 1e9 * (r.split || 1) * price : undefined);
    const yr = r.d.t.map((t, q) => q).filter(q => r.d.t[q] > r.d.t.at(-1) - 366);
    // Coins trade at weekends, so their week, month and year are counted in calendar days rather than trading days.
    const T = r.d.t.at(-1), on = t => sig(at.get(t) ?? null), ref = r.ref ?? (a.cls === 'crypto' ? { '1w': on(T - 7), '1m': on(T - 30), '1y': on(T - 365) } : undefined);
    shards[i % SHARDS][a.id] = Object.fromEntries(['d', 'w', 'i'].filter(x => r[x]?.t?.length).map(x =>
      [x, Object.fromEntries(Object.entries(r[x]).map(([f, v]) => [f, f === 't' ? v : v.map(n => f === 'v' ? sig((n || 0) / 1000, 3) : sig(n, Math.abs(n) >= 1e4 ? 7 : 5))]))]));
    return {
      ...pub, shard: i % SHARDS, price: sig(price, 7), prev: sig(prev, 7), at: r.at ?? null, ref,
      ...(cap ? { cap: sig(cap, 4), ...(r.cap && !r.capEst ? {} : { capEst: 1 }) } : {}),
      hi: sig(Math.max(...yr.map(q => r.d.h?.[q] ?? c[q]))), lo: sig(Math.min(...yr.map(q => r.d.l?.[q] ?? c[q]))),
      d,
    };
  });
  writeFileSync(join(out, 'assets.json'), '[\n' + records.map(r => JSON.stringify(r)).join(',\n') + '\n]\n');
  writeFileSync(join(out, 'meta.json'), JSON.stringify({ ...meta, shards: SHARDS, count: records.length, missing: universe.filter(a => !have.includes(a)).map(a => a.name), days }) + '\n');
  shards.forEach((s, i) => writeFileSync(join(out, `ohlc-${i}.json`), '{\n' + Object.entries(s).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n'));
  return records;
}
