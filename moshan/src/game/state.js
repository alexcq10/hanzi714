// Saved progress and settings. Storage may be unavailable, so every access is guarded.
const KEY = 'moshan.save.v1', SET = 'moshan.settings.v1';
export const fresh = () => ({ v: 1, quest: 0, step: 0, hp: 100, vit: 0, qi: 0, brush: 0, points: 0, glyphs: [], restored: {}, beacons: [], jades: [], chests: [], camps: [], met: {}, scrolls: [], seen: [], tod: 7.1, pos: null, time: 0, foes: 0, done: false, hints: {} });
const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export const loadSave = () => { const s = read(KEY); return s && s.v === 1 ? { ...fresh(), ...s } : null; };
export const writeSave = s => write(KEY, s);
export const clearSave = () => { try { localStorage.removeItem(KEY); } catch { /* storage blocked */ } };
export function detectTier() { const ua = navigator.userAgent, mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 6; if (/iPhone|iPad|Macintosh/.test(ua)) return 'high'; if (mem >= 8 && cores >= 8) return 'high'; if (mem >= 6) return 'balanced'; return 'battery'; }
export const defaults = () => ({ tier: detectTier(), autoRes: true, fps: false, sens: 1, invert: false, assist: true, haptics: true, master: 0.8, music: 0.7, sfx: 0.9, lefty: false, text: 1, shake: 1 });
export const loadSettings = () => ({ ...defaults(), ...(read(SET) || {}) });
export const writeSettings = s => write(SET, s);
