// The conductor: scenes, transitions, saves, and the verbs every scene shares.
import { Screen } from './screen.js';
import { Input } from './input.js';
import { Audio } from '../audio/audio.js';
import { fresh, read, write, readOpts, writeOpts } from './save.js';
import { Field } from '../world/field.js';
import { Dialog } from '../ui/dialog.js';
import { Focus, panel, text, width, wrap, LH } from '../ui/kit.js';
import { icon, hasIcon } from '../ui/icons.js';
import { P } from '../art/pal.js';
import { GLIMS, ITEMS, MOVES } from '../data/dex.js';
import { gain, makeGlim, nameOf, xpFor } from '../battle/logic.js';
import { Story } from '../data/script.js';
import { Battle, Evolve } from '../battle/scene.js';
import { Menu, LampMenu, ShopMenu, LearnMenu, PickMenu } from '../ui/menus.js';
import { clamp, ease } from './util.js';

export class Game {
  constructor(el) {
    this.scr = new Screen(el); this.input = new Input(this.scr); this.audio = new Audio(); this.focus = new Focus(this); this.scenes = []; this.S = fresh(); const o = readOpts(); if (o) Object.assign(this.S.opts, o); this.toasts = []; this.tr = null; this.story = new Story(this); this.field = null; this.applyOpts(); this.input.onAny = () => this.audio.unlock();
    addEventListener('resize', () => this.resize()); addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250)); document.addEventListener('visibilitychange', () => { this.audio.pause(document.hidden); if (document.hidden) this.autosave(1); }); addEventListener('pagehide', () => this.autosave(1));
  }
  resize() { this.scr.resize(); this.onLayout?.(); }
  applyOpts() { const o = this.S.opts; this.audio.setVol({ music: o.music, sfx: o.sfx }); this.scr.filter = o.filter; writeOpts(o); }
  get top() { return this.scenes[this.scenes.length - 1]; }
  push(s) { this.scenes.push(s); this.focus.id = null; this.focus.items = []; this.input.end(); this.onScene?.(); return s; }
  pop(s) { const i = s ? this.scenes.indexOf(s) : this.scenes.length - 1; if (i >= 0) this.scenes.splice(i, 1); this.focus.id = null; this.focus.items = []; this.onScene?.(); if (this.field && this.top === this.field && this.field.pl) this.field.pl.noA = 0.22; }
  // ── loop ──
  frame(dt) {
    this.input.poll(dt); if (this.tr) { const t = this.tr; t.t += dt; if (!t.mid && t.t >= t.d) { t.mid = 1; t.fn(); t.t = t.d; } if (t.t >= t.d * 2 + 0.05) { this.tr = null; t.ok(); } }
    const top = this.top; if (this.tr) { this.input.hit.clear(); this.input.taps.length = 0; } for (const s of this.scenes) if (s === top) s.update(dt); else s.ambient?.(dt); for (const q of this.toasts) q.t += dt; this.toasts = this.toasts.filter(q => q.t < q.d); this.draw(dt); this.input.end();
  }
  draw(dt) {
    const s = this.scr; s.begin(); let i = this.scenes.length - 1; while (i > 0 && !this.scenes[i].opaque) i--; for (; i < this.scenes.length; i++) this.scenes[i]?.draw(s); this.drawToasts(s.ui, s);
    if (this.tr) { const t = this.tr, k = t.t < t.d ? t.t / t.d : 1 - clamp((t.t - t.d) / t.d); if (t.kind === 'iris') { const f = this.field, p = f?.pl; s.fx.iris = (1 - ease.inout(k)) * 1.2; if (k > 0.995) s.fx.iris = 0; s.fx.irisp = [p && f ? p.x - f.cx : s.w / 2, p && f ? p.y - 8 - f.cy : s.h / 2, Math.hypot(s.w, s.h) * 0.62]; if (k >= 0.98) s.ui.clearRect(0, 0, s.w, s.h); s.layers.ui.a = k; if (k > 0.02) s.ui.clearRect(0, 0, s.w, s.h); } else if (t.kind === 'battle') { s.fx.flash = t.t < t.d && t.t < 0.5 ? Math.max(0, Math.sin(t.t * 25)) * 0.8 : 0; const kk = t.t < t.d ? clamp((t.t - 0.35) / (t.d - 0.35)) : k; bars(s.ui, s, kk, t.t < t.d); } else { s.fx.fade = k; s.ui.globalAlpha = 1; if (k > 0.5) s.ui.clearRect(0, 0, s.w, s.h); } }
    s.present(dt);
  }
  /** Close the view, run fn in the dark, open again. */
  fade(fn, kind = 'iris', d = 0.42) { if (this.tr) { const old = this.tr; return new Promise(ok => { const o = old.ok; old.ok = () => { o(); this.fade(fn, kind, d).then(ok); }; }); } return new Promise(ok => { this.tr = { t: 0, d, fn, kind, ok }; }); }
  // ── talking ──
  say(who, s, o) { return new Promise(ok => { const d = new Dialog(this, who, s, o); d.res = ok; this.push(d); }); }
  ask(who, s, opts, o = {}) { return this.say(who, s, { ...o, ask: opts }); }
  toast(s, ic, d = 2.6) { if (this.toasts.some(q => q.s === s)) return; this.toasts.push({ s, ic, t: 0, d }); if (this.toasts.length > 3) this.toasts.shift(); }
  drawToasts(g, s) { const f = this.field, nar = s.w < 250, menu = this.top !== f; let y = 5 + s.in.t + (nar && !menu ? 46 : 0) + (f?.hud.ban && !menu ? Math.round(s.h * 0.2) + 22 : 0); for (const q of this.toasts) { const room = Math.min(210, (nar ? s.w : s.w - 150 - s.hudR) - 40 - s.in.l - s.in.r), L = wrap(q.s, room), w = Math.max(...L.map(l => width(l))) + (q.ic ? 32 : 18), h = L.length * LH + 9, k = q.t < 0.2 ? ease.out(q.t / 0.2) : q.t > q.d - 0.25 ? clamp((q.d - q.t) / 0.25) : 1, Y = Math.round(y - (1 - k) * (h + 6)), x = ((s.w - w) >> 1) + (nar ? 0 : (s.in.l - s.in.r - s.hudR + 40) >> 1); if (k > 0.05) { panel(g, x, Y, w, h, 'plain'); if (q.ic) { const id = q.ic.startsWith('type:') ? q.ic.slice(5) : q.ic; if (hasIcon(id)) { const c = icon(id); g.drawImage(c, x + 8, Y + (h - c.height >> 1)); } } L.forEach((l, i) => text(g, l, x + (q.ic ? 24 : 9), Y + 6 + i * LH, P.cream[5])); } y += Math.round((h + 3) * k); } }
  // ── the party ──
  lead() { return this.S.party.find(q => q.hp > 0) || null; }
  tier() { const n = Object.keys(this.S.beacons).filter(k => k !== 'spire').length; return n; }
  cycleLead() { const p = this.S.party.filter(q => q.hp > 0); if (p.length < 2) return; const l = this.lead(), i = this.S.party.indexOf(l); this.S.party.splice(i, 1); this.S.party.push(l); const n = this.lead(); this.audio.cry(GLIMS[n.id].cry); this.toast(`${nameOf(n)} steps up.`, 'type:' + (GLIMS[n.id].types.find(t => t !== 'plain') || 'leaf'), 1.2); this.onLead?.(); if (this.field) this.field.burst(this.field.buddy.x, this.field.buddy.y - 6, 'gold'); }
  see(id) { if (!this.S.dex[id]) this.S.dex[id] = 1; }
  own(gl) { const S = this.S; S.dex[gl.id] = 2; if (S.party.length < 4) { S.party.push(gl); return 'party'; } S.box.push(gl); return 'box'; }
  give(id, n = 1, quiet) { const S = this.S; S.items[id] = (S.items[id] || 0) + n; if (!quiet) this.toast(`${ITEMS[id].name}${n > 1 ? ' ×' + n : ''}`, id, 1.8); }
  healAll() { for (const q of this.S.party) { q.hp = q.max; q.st = null; } this.S.hp = this.S.maxHp; }
  /** Learners behind the pace of the story catch up quickly; those far ahead slow down. Keeps any order of temples fair. */
  pull(q) { const d = (this.S.flags.ended ? 44 : [11, 17, 23, 29, 34][this.tier()]) - q.lv; return d > 0 ? Math.min(3, 1 + d * 0.24) : Math.max(0.45, 1 / (1 - d * 0.1)); }
  /** A big moment, worth about n levels to everyone. */
  milestone(n) { for (const q of this.S.party) { const r = gain(q, Math.ceil((xpFor(q.lv + 1) - xpFor(q.lv)) * n * Math.min(1.8, this.pull(q)))); if (r.ups) this.toast(`${nameOf(q)} grew to level ${q.lv}!`, 'star'); this.pend(q, r); } this.audio.sfx('level'); }
  fieldXp(n) { const l = this.lead(); if (!l) return; for (const q of this.S.party) { if (q.hp <= 0) continue; const r = gain(q, Math.ceil((q === l ? n : n * 0.7) * this.pull(q))); if (r.ups) { this.audio.sfx('level'); this.toast(`${nameOf(q)} grew to level ${q.lv}!`, 'star'); } this.pend(q, r); } }
  pend(q, r) { if (r.learn.length) q.pl = [...(q.pl || []), ...r.learn]; if (r.evo) q.pe = r.evo; }
  /** New moves and changes that built up; shown when things are calm. */
  async settle() { for (const q of [...this.S.party]) { if (q.pe && q.hp > 0) { const to = q.pe; q.pe = null; const mv = await new Promise(ok => { const e = new Evolve(this, q, to); e.res = ok; this.push(e); }); this.S.dex[to] = 2; if (mv.length) q.pl = [...(q.pl || []), ...mv]; } while (q.pl?.length) { const m = q.pl.shift(); if (q.moves.includes(m)) continue; if (q.moves.length < 4) { q.moves.push(m); this.audio.sfx('level'); await this.say(q.id, `${nameOf(q)} learned ${MOVES[m].name}!`, { name: nameOf(q) }); } else await new Promise(ok => { const s = new LearnMenu(this, q, m); s.res = ok; this.push(s); }); } } }
  // ── big scenes ──
  battle(o) { return new Promise(ok => { this.fade(() => { const b = new Battle(this, o); b.res = r => { this.fade(() => { this.pop(b); this.field?.music(); }, 'fade', 0.3).then(async () => { if (r !== 'lose') await this.settle(); this.autosave(1); ok(r); }); }; this.push(b); this.battleScene = b; }, 'battle', 0.95).then(() => this.battleScene.start()); }); }
  menu(tab) { if (this.tr) return; this.audio.sfx('open'); this.push(new Menu(this, tab)); }
  lampMenu(f, l) { this.audio.sfx('lantern'); this.push(new LampMenu(this, f, l)); }
  shop(o) { return new Promise(ok => { const s = new ShopMenu(this, o); s.res = ok; this.push(s); }); }
  pick(o) { return new Promise(ok => { const s = new PickMenu(this, o); s.res = ok; this.push(s); }); }
  autosave(q) { if (!this.field || !this.S.flags.started || this.top !== this.field && !q) return; if (this.field.scripted) return; if (write(this.S) && !q) this.saved = 1; }
  start(S) { this.S = S; this.applyOpts(); this.scenes = []; this.field = new Field(this); this.push(this.field); const p = S.pos; this.field.load(p.map, p.x, p.y, p.dir); }
}
/** Black teeth closing over the picture before a fight. */
function bars(g, s, k, closing) { g.clearRect(0, 0, s.w, s.h); g.fillStyle = P.ink[0]; const n = 10, h = Math.ceil(s.h / n); for (let i = 0; i < n; i++) { const w = Math.round((s.w + 20) * clamp(k * 1.35 - (closing ? (i % 2 ? n - i : i) * 0.03 : (i % 2 ? i : n - i) * 0.03))); if (w > 0) g.fillRect(i % 2 ? s.w - w : 0, i * h, w, h); } }
