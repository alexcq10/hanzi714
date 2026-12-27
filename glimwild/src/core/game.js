// The conductor: scenes, transitions, saves, and the verbs every scene shares.
import { Screen } from './screen.js';
import { Input } from './input.js';
import { Audio } from '../audio/audio.js';
import { fresh, write, readOpts, writeOpts } from './save.js';
import { Field } from '../world/field.js';
import { Dialog } from '../ui/dialog.js';
import { Focus, panel, text, width, wrap, LH } from '../ui/kit.js';
import { icon, hasIcon } from '../ui/icons.js';
import { thing } from '../art/goods.js';
import { P } from '../art/pal.js';
import { ITEMS } from '../data/items.js';
import { CHAPTER, entry, key, count, done, total } from '../data/guide.js';
import { Story } from '../data/story.js';
import { Menu, Shop, Wardrobe, Salon } from '../ui/menus.js';
import { Photo } from '../play/photo.js';
import { Capsule } from '../play/capsule.js';
import { Credits } from '../ui/title.js';
import { clamp, ease } from './util.js';

export class Game {
  constructor(el) {
    this.scr = new Screen(el); this.input = new Input(this.scr); this.audio = new Audio(); this.focus = new Focus(this); this.scenes = []; this.S = fresh(); const o = readOpts(); if (o) Object.assign(this.S.opts, o); this.toasts = []; this.timers = []; this.tr = null; this.story = new Story(this); this.field = null; this.applyOpts(); this.input.onAny = () => this.audio.unlock(); this.input.world = () => !!this.field && this.top === this.field && !this.field.busy;
    addEventListener('resize', () => this.resize()); addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250)); document.addEventListener('visibilitychange', () => { this.audio.pause(document.hidden); if (document.hidden) this.autosave(1); }); addEventListener('pagehide', () => this.autosave(1));
  }
  resize() { this.scr.resize(); this.onLayout?.(); }
  applyOpts() { const o = this.S.opts; this.audio.setVol({ music: o.music, sfx: o.sfx }); this.scr.filter = o.filter; if (this.li !== o.light) { this.li = o.light; this.scr.rich = [2, 2, 1, 0][o.light || 0]; this.pace = { n: 0, t: 0, was: 0, done: 0 }; } writeOpts(o); }
  /** On Auto, ease the lighting off if the picture is struggling, but only if that turns out to help. */
  steady(ms) {
    const p = this.pace, s = this.scr; if (this.S.opts.light || p.done || this.top !== this.field || this.tr || ms > 200) return; if (p.wait > 0) { p.wait--; return; } p.t += ms; if (++p.n < 150) return; const a = p.t / p.n; p.n = p.t = 0;
    if (p.was) { if (a > p.was * 0.88) { s.rich++; p.done = 1; } p.was = 0; return; } if (a < 23) return; if (!s.rich) { p.done = 1; return; } p.was = a; p.wait = 30; s.rich--;
  }
  get top() { return this.scenes[this.scenes.length - 1]; }
  push(s) { this.scenes.push(s); this.audio.muffle(!!s.hush); this.focus.id = null; this.focus.items = []; this.input.end(); this.onScene?.(); return s; }
  pop(s) { const i = s ? this.scenes.indexOf(s) : this.scenes.length - 1; if (i >= 0) this.scenes.splice(i, 1); this.audio.muffle(!!this.top?.hush); this.focus.id = null; this.focus.items = []; this.input.end(); this.onScene?.(); }
  /** Show a scene and wait for whatever it hands back. */
  run(s) { return new Promise(ok => { s.res = v => { this.pop(s); ok(v); }; this.push(s); }); }
  // ── loop ──
  frame(dt) {
    this.input.poll(dt); if (this.tr) { const t = this.tr; t.t += dt; if (!t.mid && t.t >= t.d) { t.mid = 1; t.fn(); t.t = t.d; } if (t.t >= t.d * 2 + 0.05) { this.tr = null; t.ok(); } } for (const q of [...this.timers]) if ((q.t -= dt) <= 0) { this.timers.splice(this.timers.indexOf(q), 1); q.ok(); }
    const top = this.top; if (this.tr) { this.input.hit.clear(); this.input.taps.length = 0; } for (const s of [...this.scenes]) if (s === top) s.update(dt); else s.ambient?.(dt); for (const q of this.toasts) if (!this.held(q)) q.t += dt; this.toasts = this.toasts.filter(q => q.t < q.d); if (this.field && !this.scenes.some(s => s !== this.field && s.opaque)) this.field.hud.tickCards(dt); this.draw(dt); this.input.end();
  }
  draw(dt) {
    const s = this.scr; s.begin(); let i = this.scenes.length - 1; while (i > 0 && !this.scenes[i].opaque) i--; for (; i < this.scenes.length; i++) this.scenes[i]?.draw(s); this.drawToasts(s.ui, s);
    if (this.tr) { const t = this.tr, k = t.t < t.d ? t.t / t.d : 1 - clamp((t.t - t.d) / t.d); if (t.kind === 'iris') { const f = this.field, p = f?.pl; s.fx.iris = (1 - ease.inout(k)) * 1.2; if (k > 0.995) s.fx.iris = 0; s.fx.irisp = [p && f ? p.x - f.cx : s.w / 2, p && f ? p.y - 14 - f.cy : s.h / 2, Math.hypot(s.w, s.h) * 0.62]; if (k > 0.02) s.ui.clearRect(0, 0, s.w, s.h); } else { s.fx.fade = k; if (k > 0.5) s.ui.clearRect(0, 0, s.w, s.h); } }
    s.present(dt);
  }
  /** Close the view, run fn in the dark, open again. */
  fade(fn, kind = 'iris', d = 0.42) { if (this.tr) { const old = this.tr; return new Promise(ok => { const o = old.ok; old.ok = () => { o(); this.fade(fn, kind, d).then(ok); }; }); } return new Promise(ok => { this.tr = { t: 0, d, fn, kind, ok }; }); }
  wait(t) { return new Promise(ok => this.timers.push({ t, ok })); }
  // ── talking ──
  say(who, s, o) { return new Promise(ok => { const d = new Dialog(this, who, s, o); d.res = ok; this.push(d); }); }
  ask(who, s, opts, o = {}) { return this.say(who, s, { ...o, ask: opts }); }
  iconOf(id) { return 'item:' + id; }
  toast(s, ic, d = 2.6, street = 0) { if (this.toasts.some(q => q.s === s)) return; this.toasts.push({ s, ic, t: 0, d, w: !street && this.top !== this.field && this.top?.opaque ? 0 : 1 }); if (this.toasts.length > 3) this.toasts.shift(); }
  /** A tip about the street waits until the book is shut again, and until the name of the place has had its turn. */
  held(q) { return this.field?.hud.glint || this.top?.hush && q.w || q.w && (this.top !== this.field ? this.top?.opaque : q.t === 0 && this.field?.hud.ban && !this.field.hud.off); }
  drawToasts(g, s) { const f = this.field, nar = s.w < 250, fld = this.top === f; let y = 5 + s.in.t + (fld ? nar ? 46 : 0 : 0) + (f?.hud.ban && fld ? Math.round(s.h * (nar ? 0.27 : 0.2)) + 24 - (nar ? 46 : 0) : 0); if (nar && fld && f.hud.gr) y = Math.max(y, f.hud.gr[1] + 5); let lows = 0; for (const q of this.toasts) { if (this.held(q)) continue; const room = Math.min(210, s.w - 40 - s.in.l - s.in.r), L = wrap(q.s, room), it = q.ic?.startsWith('item:'), c = q.ic ? it ? thing(q.ic.slice(5)) : hasIcon(q.ic) ? icon(q.ic) : null : null, iw = c ? c.width + 6 : 0, w = Math.max(...L.map(l => width(l))) + iw + 18, h = Math.max(L.length * LH + 9, c ? c.height + 5 : 0), k = q.t < 0.2 ? ease.out(q.t / 0.2) : q.t > q.d - 0.25 ? clamp((q.d - q.t) / 0.25) : 1, mid = (s.w - w) >> 1, hi = s.w - s.hudR - s.in.r - w - 4, lo = Math.max(f?.hud.cr || 0, h < 26 ? 0 : f?.hud.gx || 0) + 5; let x = mid, Y = Math.round(y - (1 - k) * (h + 6)); if (fld && !nar && !lows) { if (lo <= hi) x = clamp(mid - 20, Math.min(Math.max(lo, (f.hud.gx || 0) + 5), hi), hi); else { lows = 1; y = Math.max(y, 27 + s.in.t); Y = Math.round(y - (1 - k) * (h + 6)); } } if (fld && !nar && lows && x < (f.hud.gx || 0) + 4) f.hud.tuck = 6; if (k > 0.05) { panel(g, x, Y, w, h, 'plain'); if (c) g.drawImage(c, x + 7, Y + (h - c.height >> 1)); L.forEach((l, i) => text(g, l, x + 9 + iw, Y + (h - L.length * LH >> 1) + 2 + i * LH, P.cream[5])); } y += Math.round((h + 3) * k); } }
  // ── the book ──
  clock() { const h = this.S.time, hh = Math.floor(h), mm = Math.floor((h - hh) * 6) * 10; return `${(hh + 11) % 12 + 1}:${String(mm).padStart(2, '0')}${hh < 12 ? 'am' : 'pm'}`; }
  /** Write something in the Guide, once, and be paid for it. */
  note(c, id) { const S = this.S, e = entry(c, id), k = key(c, id); if (!e || S.guide[k]) return false; S.guide[k] = S.day; this.field?.joy.on('note', 1); const C = CHAPTER[c]; S.coins += C.pay; S.stats.earned += C.pay; this.field?.hud.card(c, e, C.pay); this.audio.sfx('stamp'); if (count(S, c) === C.l.length) { S.coins += 60; setTimeout(() => { this.audio.jingle('win'); this.toast(`Chapter finished: ${C.n}  +60`, C.ic, 4); }, 900); } if (done(S) === total) setTimeout(() => this.toast('Every page is full. Show Odette.', 'book', 5), 2200); return true; }
  /** Eat something, right here. */
  eat(id, free) { const S = this.S, d = ITEMS[id]; if (!free && S.items[id] > 0) S.items[id]--; this.audio.sfx('munch'); this.field?.joy.on('eat', 1); if (d.fx === 'pep' && this.field) this.field.pl.pep = Math.max(this.field.pl.pep, 150); if (!this.note('dish', d.dish)) this.toast(d.fx === 'pep' ? 'A spring in your step' : 'Delicious', this.iconOf(id), 1.6); }
  // ── big scenes ──
  menu(tab) { if (this.tr) return; this.audio.sfx('open'); this.push(new Menu(this, tab)); }
  shop(id) { this.audio.sfx('open'); return this.run(new Shop(this, id)); }
  wardrobe() { this.audio.sfx('open'); return this.run(new Wardrobe(this)); }
  salon() { this.audio.sfx('open'); return this.run(new Salon(this)); }
  /** Turn the handle on a capsule machine. */
  capsule(v) { return this.run(new Capsule(this, v)); }
  photo() { if (this.tr) return; this.push(new Photo(this)); }
  credits() { return this.run(new Credits(this)); }
  autosave(q) { if (!this.field || !this.S.flags.started || this.top !== this.field && !q) return; if (this.field.busy && !q) return; write(this.S); }
  start(S) { this.S = S; this.applyOpts(); this.scenes = []; this.timers = []; this.toasts = []; this.field = new Field(this); this.push(this.field); const p = S.pos || { room: '', x: 32 * 16, y: 76 * 16, dir: 'd' }; this.field.enter(p.room, p.x, p.y, p.dir); }
}
