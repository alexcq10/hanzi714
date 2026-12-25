// Terrain and mask lookups for physics, placement and audio, plus their GPU textures.
import * as T from '../../vendor/three.module.min.js';
import { decodePNG } from '../core/png.js';
import { WORLD, HALF, HMIN, HMAX, clamp } from './layout.js';

export const world = { ready: false };
export async function loadWorld(onProgress) {
  const files = { height: 3003433, light: 2301702, mask: 871365, tint: 317228 }, got = {}, total = Object.values(files).reduce((a, b) => a + b); const res = {};
  await Promise.all(Object.keys(files).map(async k => {
    const r = await fetch(new URL(`../../assets/${k}.png`, import.meta.url)); if (!r.ok) throw new Error(`Could not load ${k}.png (${r.status})`);
    let buf; if (r.body?.getReader) { const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got[k] = n += value.length; onProgress?.(Math.min(1, Object.values(got).reduce((a, b) => a + b, 0) / total)); } buf = await new Blob(parts).arrayBuffer(); } else buf = await r.arrayBuffer();
    res[k] = await decodePNG(buf);
  }));
  const { w, data } = res.height, N = w, H = new Float32Array(N * N), k = (HMAX - HMIN) / 65535;
  for (let i = 0; i < N * N; i++) H[i] = ((data[2 * i] << 8) | data[2 * i + 1]) * k + HMIN;
  Object.assign(world, { N, H, light: res.light, mask: res.mask, tint: res.tint });
  const tex = (im, mip, fl) => { const t = new T.DataTexture(im.data, im.w, im.h, T.RGBAFormat, T.UnsignedByteType); t.magFilter = T.LinearFilter; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.generateMipmaps = mip; t.colorSpace = T.NoColorSpace; t.needsUpdate = true; return t; };
  const ht = new T.DataTexture(H, N, N, T.RedFormat, T.FloatType); ht.minFilter = ht.magFilter = T.NearestFilter; ht.needsUpdate = true;
  world.tex = { height: ht, light: tex(res.light, false), mask: tex(res.mask, true), tint: tex(res.tint, true) };
  world.ready = true; return world;
}
export function heightAt(x, z) {
  const { N, H } = world, s = N / WORLD, fx = clamp((x + HALF) * s - 0.5, 0, N - 1.001), fz = clamp((z + HALF) * s - 0.5, 0, N - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, k = j * N + i;
  return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + N] * (1 - a) + H[k + N + 1] * a) * b;
}
export function normalAt(x, z, out, e = 1.25) { const dx = heightAt(x + e, z) - heightAt(x - e, z), dz = heightAt(x, z + e) - heightAt(x, z - e); return out.set(-dx, 2 * e, -dz).normalize(); }
const tap = (im, c, x, z) => { const s = im.w / WORLD, i = clamp(Math.floor((x + HALF) * s), 0, im.w - 1), j = clamp(Math.floor((z + HALF) * s), 0, im.h - 1); return im.data[(j * im.w + i) * 4 + c] / 255; };
export const roadAt = (x, z) => tap(world.mask, 0, x, z);
export const grassAt = (x, z) => tap(world.mask, 1, x, z);
export const treesAt = (x, z) => tap(world.mask, 2, x, z);
export const occlusionAt = (x, z) => tap(world.light, 0, x, z);
export function tintAt(x, z, out) { out[0] = tap(world.tint, 0, x, z); out[1] = tap(world.tint, 1, x, z); out[2] = tap(world.tint, 2, x, z); return out; }
