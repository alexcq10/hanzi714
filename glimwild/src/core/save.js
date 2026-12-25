// Saving. Browser storage when it is allowed, memory when it is not.
const KEY = 'glimwild.city.v1'; let mem = null;
export const LOOK0 = { sk: 'tan', hair: 'bob', hc: 'umber', hl: 1, top: 'coat', tc: 'ember', t2: 'cream', bot: 'trousers', bc: 'slate', sh: 'umber', hat: '', ha: 'gold', acc: ['satchel'], sc: 'gold', pk: 'tan' };
export const fresh = () => ({ v: 1, name: 'Robin', look: { ...LOOK0, acc: ['satchel'] }, coins: 40, time: 8.4, day: 1, pos: null, flags: {}, guide: {}, met: {}, items: {}, wear: {}, q: {}, n: {}, tok: {}, album: [], home: {}, plot: null, hs: {}, songs: { fig1: 1 }, fish: {}, cats: {}, stats: { steps: 0, snaps: 0, earned: 0 }, tip: {}, opts: { music: 0.7, sfx: 0.8, filter: 0, text: 1, pointer: true, clock: 1 } });
export function read() { let s = mem; try { s = localStorage.getItem(KEY) || mem; } catch { /* storage is off */ } if (!s) return null; try { const d = JSON.parse(s), f = fresh(); return { ...f, ...d, look: { ...f.look, ...d.look }, stats: { ...f.stats, ...d.stats }, opts: { ...f.opts, ...d.opts } }; } catch { return null; } }
/** Save. If the browser runs out of room, let go of the oldest pictures first. */
export function write(S) { let s = JSON.stringify(S); mem = s; for (let k = 0; k < 6; k++) { try { localStorage.setItem(KEY, s); return true; } catch { if (!S.album.length || k === 5) return false; s = JSON.stringify({ ...S, album: S.album.slice((k + 1) * 4) }); } } return false; }
export function wipe() { mem = null; try { localStorage.removeItem(KEY); } catch { /* fine */ } }
const OK = 'glimwild.city.opts'; export function readOpts() { try { return JSON.parse(localStorage.getItem(OK) || 'null'); } catch { return null; } } export function writeOpts(o) { try { localStorage.setItem(OK, JSON.stringify(o)); } catch { /* fine */ } }
