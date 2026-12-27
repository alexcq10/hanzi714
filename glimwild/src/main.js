import { Game } from './core/game.js';
import { Title } from './ui/title.js';
import { world } from './world/field.js';
import { icon } from './ui/icons.js';
import { write } from './core/save.js';

const $ = id => document.getElementById(id), root = document.documentElement;
const url = id => { const c = icon(id); return c.src || (c.src = `url(${c.toDataURL()})`); };
function boot() {
  const g = new Game($('view')); window.glimwild = g; world(); g.title = () => { g.scenes = []; g.push(new Title(g)); }; g.saveNow = () => write(g.S);
  // ── thumbs ──
  const I = g.input, stick = $('stick'), nub = $('nub'), zone = $('left'); let sid = null, sx = 0, sy = 0; const portrait = () => root.dataset.shape === 'tall';
  const base = (x, y) => { sx = x; sy = y; const r = zone.getBoundingClientRect(); stick.style.left = x - r.left + 'px'; stick.style.top = y - r.top + 'px'; };
  zone.addEventListener('pointerdown', e => { if (sid !== null) return; e.preventDefault(); I.set('touch'); I.onAny(); sid = e.pointerId; try { zone.setPointerCapture(sid); } catch { /* synthetic */ } if (portrait()) { const r = stick.getBoundingClientRect(); sx = r.left + r.width / 2; sy = r.top + r.height / 2; } else base(e.clientX, e.clientY); stick.classList.add('on'); move(e); });
  const move = e => { if (e.pointerId !== sid) return; const m = 40; let dx = e.clientX - sx, dy = e.clientY - sy; const d = Math.hypot(dx, dy); if (d > m) { if (!portrait() && d > m * 1.5) { const k = (d - m * 1.5) / d; base(sx + dx * k, sy + dy * k); } dx *= m / d; dy *= m / d; } nub.style.transform = `translate(${dx}px,${dy}px)`; const k = d < 7 ? 0 : 1 / m; I.stick.x = dx * k; I.stick.y = dy * k; };
  const drop = e => { if (e.pointerId !== sid) return; sid = null; I.stick.x = I.stick.y = 0; nub.style.transform = ''; stick.classList.remove('on'); }; zone.addEventListener('pointermove', move); zone.addEventListener('pointerup', drop); zone.addEventListener('pointercancel', drop);
  for (const b of document.querySelectorAll('[data-k]')) { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); I.set('touch'); I.press(k); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch { /* synthetic */ } navigator.vibrate?.(8); }); const up = () => { I.release(k); b.classList.remove('on'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', e => e.preventDefault()); }
  document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('touchmove', e => e.preventDefault(), { passive: false }); document.addEventListener('dblclick', e => e.preventDefault());
  // ── layout ──
  const mode = () => { const t = g.top; return t && t === g.field ? 'field' : t?.pad ? 'play' : 'ui'; };
  const probe = $('safe'); function layout() { const w = innerWidth, h = innerHeight, touch = I.device === 'touch', tall = h > w * 1.05; root.dataset.shape = tall ? 'tall' : 'wide'; root.dataset.device = touch ? 'touch' : 'desk'; root.dataset.mode = mode(); g.scr.resize(); const c = getComputedStyle(probe), r = $('view').getBoundingClientRect(), u = r.width / g.scr.w || 1, n = s => Math.round((parseFloat(c[s]) || 0) / u); g.scr.in = { l: n('paddingLeft'), t: n('paddingTop'), r: n('paddingRight'), b: tall && touch ? 0 : n('paddingBottom') }; g.scr.hudR = touch && !tall ? Math.round(214 / u) : 0; }
  g.onLayout = layout; g.input.onDevice = layout; g.onScene = () => { root.dataset.mode = mode(); if (sid !== null && root.dataset.mode === 'ui' && !portrait()) { sid = null; I.stick.x = I.stick.y = 0; nub.style.transform = ''; stick.classList.remove('on'); } }; g.title(); layout(); for (const b of document.querySelectorAll('[data-i]')) b.style.setProperty('--i', url(b.dataset.i));
  // ── the loop ──
  let last = performance.now(), last0 = last, k = 0; const act = $('act'), loop = now => {
    requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); g.steady(now - last0); last0 = now; last = now; if (g.paused) return; try { g.frame(dt); } catch (e) { console.error(e); if (++g.errs > 40) g.paused = true; }
    if (++k % 8 === 0) { if (I.device === 'touch') { const t = g.top, u = g.field?.pl && t === g.field ? g.field.usable?.() : null, s = u ? u.label || 'Look' : t?.act || ''; if (act.dataset.s !== s) { act.dataset.s = s; act.classList.toggle('use', !!s); act.classList.toggle('long', s.length > 6); } } const it = g.S.items; root.dataset.cam = it.camera ? 1 : 0; root.dataset.bike = it.bike ? 1 : 0; }
  }; g.errs = 0; $('boot').classList.add('gone'); setTimeout(() => $('boot').remove(), 700); requestAnimationFrame(loop); g.ready = true;
}
const fail = e => { console.error(e); const b = $('boot'); if (b) b.querySelector('p').textContent = 'Something went wrong while starting. Try reloading the page.'; };
requestAnimationFrame(() => setTimeout(() => { try { boot(); } catch (e) { fail(e); } }, 30));
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && window.top === window && document.querySelector('link[rel=manifest]')) navigator.serviceWorker.register('sw.js').catch(() => { /* playing online only */ });
