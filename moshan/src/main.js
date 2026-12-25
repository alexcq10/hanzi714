import { UI } from './ui/ui.js';
import { Game } from './game/game.js';
import { loadSettings, loadSave } from './game/state.js';
import { TIPS } from './game/story.js';
const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), load = $('#load'), msg = $('#loadmsg'), tip = $('#loadtip'), line = $('#ridge .r1');
const fail = (t, d) => { load.classList.remove('off'); msg.textContent = t; tip.textContent = d; line.style.strokeDashoffset = 0.8; };
tip.textContent = TIPS[Math.floor(Math.random() * TIPS.length)];
async function boot() {
  const set = loadSettings(); if (Q.get('q')) set.tier = Q.get('q'); const probe = document.createElement('canvas').getContext('webgl2'); if (!probe) return fail('This device cannot open the book', 'Moshan needs WebGL 2. Try a current version of Chrome, Safari, Edge or Firefox.'); if (!probe.getExtension('EXT_color_buffer_float') && !probe.getExtension('EXT_color_buffer_half_float')) return fail('This graphics chip is missing a feature', 'High dynamic range rendering is not available here.'); probe.getExtension('WEBGL_lose_context')?.loseContext();
  const ui = new UI($('#ui')), g = new Game($('#view'), ui, set); window.__game = g; await g.load((k, t) => { line.style.strokeDashoffset = 1 - k; if (t && msg.textContent !== t) msg.textContent = t; });
  g.ground = (x, z) => g.hAt(x, z); document.body.classList.remove('booting'); ui.start(g); let resume = ''; try { resume = sessionStorage.getItem('moshan.resume'); sessionStorage.removeItem('moshan.resume'); } catch { /* blocked */ } if (resume) { const s = loadSave(); if (s) ui.play(s); } load.classList.add('off'); setTimeout(() => load.remove(), 1300);
  const cv = $('#view'); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); g.store(true); fail('The ink dried', 'The graphics chip was reset. Reopening the page.'); setTimeout(() => location.reload(), 1200); });
  // Dynamic resolution. If dropping pixels does not help, the limit is a frame cap (low power mode), so give the pixels back.
  let trial = null, cap = 1 / 50, miss = 0, avg = 1 / 60, slow = 0, fast = 0;
  const adapt = (dt, R) => {
    if (trial) {
      trial.t += dt; if (trial.t > 0.4) { trial.s += dt; trial.n++; }
      if (trial.n > 70) { const now = trial.s / trial.n; if (now > trial.was * 0.94) { if (++miss >= 2) { cap = now * 1.18; R.scale = Math.min(R.q.scale, trial.from + 0.1); R.resize(); miss = 0; } } else miss = 0; trial = null; }
      return;
    }
    avg += (dt - avg) * 0.05; if (dt > cap) { slow += dt; fast = 0; } else { slow = Math.max(0, slow - dt * 0.7); fast += dt; }
    if (slow > 1.4 && R.scale > 0.55) { trial = { t: 0, s: 0, n: 0, was: avg, from: R.scale }; R.scale = Math.max(0.55, R.scale - 0.1); R.resize(); slow = 0; }
    else if (fast > 14 && R.scale < R.q.scale - 0.01) { R.scale = Math.min(R.q.scale, R.scale + 0.05); R.resize(); fast = 0; }
  };
  if (Q.has('manual')) return; let last = performance.now(), n = 0;
  const loop = t => { requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; if (raw > 0.5) return; if (g.paused && g.mode === 'play' && !g.photo) { if (g.R.grade.ink > 0.985 && ++n % 6) { g.input.poll(raw); if (g.input.take('menu') || g.input.take('map')) ui.key('menu'); return; } } else n = 0;
    if (g.paused) { if (g.input.take('menu') || g.input.take('map')) ui.key('menu'); } const dt = Math.min(0.05, raw); g.fps += (1 / Math.max(raw, 0.001) - g.fps) * 0.06; g.frame(dt);
    if (set.autoRes && !g.paused && t > 6000) adapt(raw, g.R); };
  requestAnimationFrame(loop);
}
boot().catch(e => { console.error(e); fail('Something smudged', 'The game could not finish loading. Check the connection and reload the page.'); });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && window.top === window) navigator.serviceWorker.register('sw.js').catch(() => {});
