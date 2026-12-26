// The whole game is locked to these colours. Ramps run dark to light; index 0 is the outline shade.
export const P = {
  ink:    ['#0b0a16', '#1a1730', '#2e2950', '#4b4673', '#757299', '#a9a8c4', '#dcdcec', '#ffffff'],
  leaf:   ['#0c2430', '#134a3a', '#25783f', '#4ea544', '#8fd04f', '#d8f27c'],
  moss:   ['#1a2424', '#33432a', '#5c6d30', '#93a13f', '#c9cf66', '#eef0a4'],
  pine:   ['#0a1a2c', '#0f3340', '#1a5550', '#2f7d62', '#5cab78', '#a5d9a0'],
  ember:  ['#350c20', '#741a28', '#c0332c', '#ee6a2f', '#ffa840', '#ffe480'],
  gold:   ['#42210f', '#864a18', '#c78024', '#f0b83a', '#ffe470', '#fffbd0'],
  tide:   ['#0c1740', '#17387e', '#2366b8', '#3c9ee2', '#7ed2f6', '#d2f5ff'],
  teal:   ['#082c38', '#0f5a60', '#1c8c84', '#44c2a2', '#98eabf', '#e0ffe6'],
  frost:  ['#25336a', '#4b6cae', '#84abdc', '#bcdcf5', '#e8f7ff', '#ffffff'],
  earth:  ['#221018', '#47222c', '#6f3d30', '#9d6342', '#c99364', '#ecca9c'],
  cream:  ['#452830', '#8c5b4a', '#c8986a', '#ecc792', '#fbe6bc', '#fffbe8'],
  sand:   ['#5e3c2c', '#9a7044', '#cda462', '#ecd08c', '#f8e8b8', '#fffbe0'],
  stone:  ['#1b1b2a', '#393a4e', '#5c5f76', '#878c9f', '#b7bcc8', '#e6e9ee'],
  rose:   ['#3a0e36', '#7c1f57', '#c23a74', '#f06d94', '#ffb0ba', '#ffe4e0'],
  violet: ['#190e38', '#3a1f6e', '#6537a6', '#9a60d6', '#cf9cf2', '#f4daff'],
  shade:  ['#08060f', '#18112c', '#2e2148', '#523a78', '#8767b0', '#c7aee2'],
  skin:   ['#4a2228', '#a25a46', '#df9a72', '#f8c8a0', '#ffe4ca', '#fff4e6'],
  tan:    ['#2e161c', '#6c3a30', '#a8684a', '#d29a70', '#eec49a', '#fbe4c4'],
  brick:  ['#2a1218', '#5a2a2a', '#8c4436', '#b5654a', '#d68f6a', '#eebd94'],
  slate:  ['#121a2e', '#26344e', '#3d5270', '#5c7896', '#8aa6bc', '#c0d4dc'],
  asph:   ['#14141f', '#262838', '#363a4c', '#474b60', '#62677e', '#8a90a4'],
  neon:   ['#3c0a3a', '#8a1466', '#ff3d8a', '#ff7ab8', '#ffc2e0', '#fff0f8'],
  cyan:   ['#062a3a', '#0d6a7a', '#1fc4d0', '#7af4ee', '#cffffa', '#f4ffff'],
  lav:    ['#2a1f52', '#53408c', '#8068c0', '#a894dc', '#cfc2f0', '#f0eafc'],
  umber:  ['#1c0e16', '#42222a', '#744238', '#a0644c', '#c58c6c', '#e6bc98'],
  // close-toned ramps, for ground that sits quietly under everything else
  turf:   ['#1f5a3c', '#2f8646', '#45a64a', '#5dbd4e', '#7bd25a', '#b2ec70'],
  way:    ['#6d4630', '#a9734a', '#c9965f', '#deb07a', '#edc998', '#fae5be'],
  pav:    ['#596079', '#8790a6', '#a7afc2', '#c2c9d8', '#d5dbe6', '#eef1f6'],
  ter:    ['#6e3a30', '#a8604a', '#c87f5e', '#dc9872', '#eab08a', '#f7d1b0'],
  tar:    ['#33374a', '#454a60', '#545b73', '#606882', '#757d98', '#9aa2b8'],
};
export const RAMPS = Object.keys(P);
export const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const RGB = Object.fromEntries(RAMPS.map(k => [k, P[k].map(rgb)]));
export const u32 = c => (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0;
export const U32 = Object.fromEntries(RAMPS.map(k => [k, RGB[k].map(u32)]));

const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export function oklab([r, g, b]) {
  r = lin(r); g = lin(g); b = lin(b);
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.6300 * b);
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
}
/** 32x32x32 nearest-palette table laid out as a 1024x32 strip for the shader. */
export function buildLUT() {
  const cols = [...new Set(RAMPS.flatMap(k => P[k]))].map(rgb), labs = cols.map(oklab), out = new Uint8Array(1024 * 32 * 4);
  for (let b = 0; b < 32; b++) for (let g = 0; g < 32; g++) for (let r = 0; r < 32; r++) {
    const q = oklab([r * 255 / 31, g * 255 / 31, b * 255 / 31]); let best = 0, bd = 9;
    for (let i = 0; i < labs.length; i++) { const L = labs[i], d = (L[0] - q[0]) ** 2 + 1.4 * ((L[1] - q[1]) ** 2 + (L[2] - q[2]) ** 2); if (d < bd) { bd = d; best = i; } }
    const o = ((g * 1024) + b * 32 + r) * 4, c = cols[best]; out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255;
  }
  return out;
}
