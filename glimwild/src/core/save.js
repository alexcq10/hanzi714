// Saving. Browser storage when it is allowed, memory when it is not.
const KEY = 'glimwild.save.v1'; let mem = null;
export const fresh = () => ({ v: 1, name: 'Lumi', look: 'hero', party: [], box: [], items: { paper: 0 }, gold: 60, hp: 6, maxHp: 6, blade: 0, time: 8.2, day: 0, pos: null, home: null, flags: {}, lamps: {}, beacons: {}, temples: {}, dex: {}, quests: {}, motes: {}, chests: {}, cleared: {}, beat: {}, visited: {}, seen: new Array(750).fill(0), arts: {}, stats: {}, opts: { music: 0.7, sfx: 0.8, filter: 0, text: 1, fast: 0, shake: true, pointer: true, timing: 1, easy: false } });
export function read() { let s = mem; try { s = localStorage.getItem(KEY) || mem; } catch { /* storage is off */ } if (!s) return null; try { const d = JSON.parse(s), f = fresh(); return { ...f, ...d, opts: { ...f.opts, ...d.opts } }; } catch { return null; } }
export function write(S) { const s = JSON.stringify(S); mem = s; try { localStorage.setItem(KEY, s); return true; } catch { return false; } }
export function wipe() { mem = null; try { localStorage.removeItem(KEY); } catch { /* fine */ } }
const OK = 'glimwild.opts'; export function readOpts() { try { return JSON.parse(localStorage.getItem(OK) || 'null'); } catch { return null; } } export function writeOpts(o) { try { localStorage.setItem(OK, JSON.stringify(o)); } catch { /* fine */ } }
