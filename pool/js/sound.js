// Every sound is synthesised from the strength of the actual contact.
let ctx, out, noise, on = true;
export const setSound = v => { on = v; };
export function unlock() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = 0.8; out.connect(comp).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  } catch { ctx = null; }
}
const env = (g, vol, len, t) => { const a = ctx.createGain(); a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(0.0001, t + len); a.connect(g); return a; };
function tone(f, vol, len, t, bend = 1) { const o = ctx.createOscillator(); o.frequency.setValueAtTime(f, t); if (bend !== 1) o.frequency.exponentialRampToValueAtTime(f * bend, t + len); o.connect(env(out, vol, len, t)); o.start(t); o.stop(t + len); }
function hiss(type, f, q, vol, len, t) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(env(out, vol, len, t)); s.start(t, Math.random() * 0.8, len); }
let lastBall = 0, voices = 0;
export function play(kind, v = 1) {
  if (!ctx || !on || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  if (kind === 'ball') {
    if (t - lastBall > 0.012) voices = 0; if (voices++ > 5) return; lastBall = t;
    const g = Math.min(0.75, 0.05 + v * 0.13), k = 0.96 + Math.random() * 0.08;
    tone(2350 * k, g * 0.55, 0.035, t); tone(4900 * k, g * 0.35, 0.018, t); hiss('bandpass', 3600, 1.2, g, 0.012, t);
  } else if (kind === 'rail') { const g = Math.min(0.6, v * 0.12); tone(120, g, 0.11, t, 0.6); hiss('lowpass', 420, 0.7, g * 1.4, 0.07, t); }
  else if (kind === 'cue') { const g = Math.min(0.7, 0.12 + v * 0.07); hiss('bandpass', 1500, 1.4, g, 0.022, t); tone(720, g * 0.5, 0.04, t, 0.7); }
  else if (kind === 'pocket') { tone(95, 0.5, 0.16, t, 0.6); hiss('lowpass', 500, 0.8, 0.5, 0.12, t); for (let i = 0; i < 3; i++) hiss('bandpass', 700 - i * 120, 2, 0.16 / (i + 1), 0.06, t + 0.13 + i * 0.09); hiss('lowpass', 210, 1, 0.3, 0.7, t + 0.2); }
}
