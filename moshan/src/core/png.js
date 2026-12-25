// Exact PNG decoder. Canvas read-back can be altered by privacy features, which would
// corrupt terrain heights, so the game decodes its own data maps.
export async function decodePNG(buf) {
  const d = new DataView(buf), u = new Uint8Array(buf); let p = 8, w, h, depth, ct; const parts = [];
  while (p < u.length) { const len = d.getUint32(p), t = String.fromCharCode(u[p + 4], u[p + 5], u[p + 6], u[p + 7]); if (t === 'IHDR') { w = d.getUint32(p + 8); h = d.getUint32(p + 12); depth = u[p + 16]; ct = u[p + 17]; } else if (t === 'IDAT') parts.push(u.subarray(p + 8, p + 8 + len)); else if (t === 'IEND') break; p += 12 + len; }
  const raw = new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const bpp = ({ 0: 1, 2: 3, 4: 2, 6: 4 })[ct] * depth / 8, st = w * bpp, out = new Uint8Array(st * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)], s = y * (st + 1) + 1, o = y * st, q = o - st;
    if (f === 0) out.set(raw.subarray(s, s + st), o);
    else if (f === 1) { for (let x = 0; x < st; x++) out[o + x] = raw[s + x] + (x >= bpp ? out[o + x - bpp] : 0); }
    else if (f === 2) { for (let x = 0; x < st; x++) out[o + x] = raw[s + x] + (y ? out[q + x] : 0); }
    else if (f === 3) { for (let x = 0; x < st; x++) out[o + x] = raw[s + x] + (((x >= bpp ? out[o + x - bpp] : 0) + (y ? out[q + x] : 0)) >> 1); }
    else for (let x = 0; x < st; x++) { const a = x >= bpp ? out[o + x - bpp] : 0, b = y ? out[q + x] : 0, c = x >= bpp && y ? out[q + x - bpp] : 0, r = a + b - c, pa = r > a ? r - a : a - r, pb = r > b ? r - b : b - r, pc = r > c ? r - c : c - r; out[o + x] = raw[s + x] + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
  }
  return { w, h, depth, data: out };
}
