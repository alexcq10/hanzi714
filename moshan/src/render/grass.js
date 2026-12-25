// Meadows: every blade is generated in the vertex shader from its cell and index, then lit per vertex.
import { T, G, material } from './base.js';
import { LIGHT } from './glsl.js';
import { world, grassAt, heightAt } from '../world/data.js';
import { HALF } from '../world/layout.js';

const MAXC = 72;
export class Grass {
  constructor(q) {
    this.q = q; const d = q.grass; this.layers = [
      { cell: 6, r0: 0, r1: 26, n: Math.round(1750 * d), seg: 3, w: 0.027, fade: [17, 25], y: 1 },
      { cell: 14, r0: 14, r1: 74, n: Math.round(1700 * d), seg: 1, w: 0.085, fade: [52, 72], y: 1.02 },
    ]; this.group = new T.Group();
    for (const L of this.layers) {
      const g = new T.InstancedBufferGeometry(), p = [], idx = []; for (let i = 0; i <= L.seg; i++) { const t = i / (L.seg + (L.seg > 1 ? 0.35 : 0.0)) * (L.seg > 1 ? 1 : 0.0); if (L.seg > 1) p.push(-1, t, 0, 1, t, 0); } if (L.seg === 1) p.push(-1, 0, 0, 1, 0, 0, -0.62, 0.55, 0, 0.62, 0.55, 0); p.push(0, 1, 0);
      const rows = L.seg === 1 ? 1 : L.seg; for (let i = 0; i < rows; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const e = rows * 2; idx.push(e, e + 1, e + 2); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setIndex(idx);
      L.cells = Array.from({ length: MAXC }, () => new T.Vector2()); L.geo = g;
      L.mat = material({ side: T.DoubleSide, uniforms: { uCells: { value: L.cells }, uN: { value: L.n }, uCell: { value: L.cell }, uW: { value: L.w }, uFade: { value: new T.Vector4(L.r0, L.r0 + 9, ...L.fade) }, uMask: { value: world.tex.mask }, uTint: { value: world.tex.tint }, uTerrN: G.uTerrN, uTread: G.uTread },
        vs: LIGHT.replace('uniform sampler2D uSky;', 'uniform sampler2D uSky;') + `in vec3 position; uniform vec2 uCells[${MAXC}]; uniform int uN; uniform float uCell, uW; uniform vec4 uFade; uniform sampler2D uMask, uTint, uTerrN; uniform vec4 uTread[6]; out vec3 vC; out vec2 vQ;
        void main(){ int ci = gl_InstanceID/uN, k = gl_InstanceID-ci*uN; vec2 c = uCells[ci]; vec2 s = c*1.37+vec2(float(k)*.7548+.1, float(k)*.5698+.3); vec2 r = h22(s), r2 = h22(s+37.7); vec2 xz = (c+r)*uCell; vec2 uv = wUV(xz); vec4 mk = textureLod(uMask, uv, 0.); float dist = distance(xz, uCam.xz);
          float dens = smoothstep(.10,.62,mk.g), keep = r2.x; float tuft = smoothstep(.52-dens*.85, .74-dens*.75, vn(xz*.46+9.)); float dn0 = dens; dens = mix(dens*tuft*1.6, dens, smoothstep(.4,.8,dens)); float fIn = smoothstep(uFade.x, uFade.y, dist+keep*4.), fOut = 1.-smoothstep(uFade.z, uFade.w, dist+keep*(uFade.w-uFade.z)*.6); float hS = dens*(uFade.x > 0. ? fIn : 1.)*fOut; if(keep > dens*1.25+.02 || hS < .13){ gl_Position = vec4(0,0,-9,1); return; }
          float y0 = terrainH(xz); vec4 tn = textureLod(uTerrN, uv, 0.); vec3 tN = normalize(vec3(tn.x*2.-1., tn.z, tn.y*2.-1.)); vec3 tint = textureLod(uTint, uv, 0.).rgb; tint *= tint*.62;
          float cl = vn(xz*.55), cl2 = vn(xz*.085+3.), tall = mix(.34,1.02, cl2)*mix(.62,1.2,cl); float h = tall*(.62+.6*r2.y)*hS; bool flower = h21(s+5.) < .035*smoothstep(.45,.7,vn(xz*.045+21.)) && uFade.x < 1.; if(flower) h *= 1.18;
          float an = r.x*6.283+cl*3.; vec2 f = vec2(cos(an), sin(an)); vec3 toC = normalize(vec3(uCam.x-xz.x, 0., uCam.z-xz.y)); vec2 side = normalize(mix(vec2(-f.y,f.x), vec2(-toC.z,toC.x), .42)); float t = position.y; if(flower && t > .5) t = mix(.82,1.,(t-.597)/.403);
          vec3 w = windAt(vec3(xz.x,y0,xz.y)); float bend = (.26+.34*r.y)*h; vec2 off = f*bend*t*t + w.xz*h*(.30+.16*sin(uTime*(2.6+r.x*2.)+r.y*20.))*t*t;
          vec2 pd = xz-uPlayer.xz; float pr = length(pd)+.001, push = smoothstep(uPlayer.w,.12,pr)*step(abs(uPlayer.y-y0),1.6); off += pd/pr*push*.62*t*h; float sq = 1.-push*.55; for(int i=0;i<6;i++){ vec2 q = xz-uTread[i].xy; float R = uTread[i].w; float a = length(q); if(R > 0. && a < R){ float m = (1.-a/R)*uTread[i].z; off += q/(a+.01)*m*t*h*1.1; sq *= 1.-m*.6; } }
          float wd = uW*(.7+.7*r2.x)*(1.+dist*.012); if(flower){ wd = t > .99 ? .010 : mix(uW*.26, .030, smoothstep(.84,.94,t)); } else wd *= position.y > .99 ? 0. : 1.-t*.62; vec3 P = vec3(xz.x, y0-.03, xz.y)+vec3(side.x*position.x*wd,0.,side.y*position.x*wd); float hh = h*sq; P.y += hh*t*(1.-.32*dot(off,off)/(h*h+.01)*t); P.xz += off;
          vec3 bn = normalize(vec3(f.x*.7,1.,f.y*.7)+vec3(side.x,0.,side.y)*position.x*.55); vec3 N = normalize(mix(bn, tN, .55)); vec3 V = normalize(uCam-P); float ao, hz = horizon(P, ao); float sh = shadowAt(vec3(xz.x,y0+hh*.55,xz.y), N, r*917., hz);
          vec3 root = tint*.34, tip = tint*mix(vec3(1.06,1.14,1.02), vec3(1.58,1.36,.86), smoothstep(.3,.9,cl2*.65+r2.y*.45)); vec3 al = mix(root, tip, t*t*.75+t*.25)*(.86+.3*r2.y); if(flower && t > .9){ float q = h21(floor(xz*.11)+2.); al = q < .3 ? vec3(.62,.59,.50) : q < .55 ? vec3(.86,.50,.08) : q < .8 ? vec3(.70,.12,.14) : vec3(.36,.24,.62); if(tint.r > tint.g*1.45) al = q < .5 ? vec3(.80,.20,.04) : vec3(.86,.50,.08); }
          float nl = sat(dot(N,uSun)*.72+.28), back = pow(sat(dot(-V,uSun)*.5+.5), 5.)*t; float occ = mix(.50,1.12,t)*ao; vec3 H = normalize(uSun+V); float sp = pow(sat(dot(N,H)), 24.)*.10*t; vec3 col = al*(nl*uSunCol*sh + ambient(N)*occ + lamps(P,N)) + al*vec3(1.3,1.25,.6)*back*uSunCol*sh*.85 + sp*uSunCol*sh + skyLow(reflect(-V,N)*vec3(1,sign(1.),1))*.018*t; col += al*uFlash; col *= 1.-uWet*.18;
          vC = fog(col, P); vQ = vec2(t, position.x*(flower && t > .9 ? 2. : 1.)); gl_Position = projectionMatrix*viewMatrix*vec4(P,1.); }`,
        fs: `in vec3 vC; in vec2 vQ; layout(location=0) out vec4 o; void main(){ float x = abs(vQ.y); o = vec4(vC*(x > 1.02 ? 1. : mix(.80, 1.10, smoothstep(.0,.75,x))), 1.); }` , lit: false });
      L.mesh = new T.Mesh(g, L.mat); L.mesh.frustumCulled = false; L.mesh.renderOrder = 400; this.group.add(L.mesh);
    }
    this.box = new T.Box3(); this.memo = new Map();
  }
  has(cx, cz, s) { const k = s * 1e7 + (cx + 600) * 2000 + cz + 600; let v = this.memo.get(k); if (v === undefined) { v = null; let lo = 1e9, hi = -1e9, any = 0; for (let j = 0; j <= 3; j++) for (let i = 0; i <= 3; i++) { const x = (cx + i / 3) * s, z = (cz + j / 3) * s; if (Math.abs(x) > HALF || Math.abs(z) > HALF) continue; if (grassAt(x, z) > 0.1) any++; const h = heightAt(x, z); if (h < lo) lo = h; if (h > hi) hi = h; } if (any) v = [lo - 0.2, hi + 1.6]; this.memo.set(k, v); if (this.memo.size > 20000) this.memo.clear(); } return v; }
  update(cam, fr) {
    const p = cam.position; for (const L of this.layers) { const s = L.cell, R = L.r1 + s, c0 = Math.floor((p.x - R) / s), c1 = Math.floor((p.x + R) / s), d0 = Math.floor((p.z - R) / s), d1 = Math.floor((p.z + R) / s), list = [];
      for (let j = d0; j <= d1; j++) for (let i = c0; i <= c1; i++) { const x = Math.max(i * s, Math.min(p.x, (i + 1) * s)), z = Math.max(j * s, Math.min(p.z, (j + 1) * s)), d = Math.hypot(x - p.x, z - p.z); if (d > L.r1) continue; const fx = Math.max(Math.abs(i * s - p.x), Math.abs((i + 1) * s - p.x)), fz = Math.max(Math.abs(j * s - p.z), Math.abs((j + 1) * s - p.z)); if (Math.hypot(fx, fz) < L.r0) continue; const h = this.has(i, j, s); if (!h) continue; this.box.min.set(i * s - 0.5, h[0], j * s - 0.5); this.box.max.set((i + 1) * s + 0.5, h[1], (j + 1) * s + 0.5); if (!fr.intersectsBox(this.box)) continue; list.push([d, i, j]); }
      list.sort((a, b) => a[0] - b[0]); const n = Math.min(MAXC, list.length); for (let i = 0; i < n; i++) L.cells[i].set(list[i][1], list[i][2]); L.geo.instanceCount = n * L.n; L.mesh.visible = n > 0; }
  }
}
G.uTread = { value: Array.from({ length: 6 }, () => new T.Vector4(0, 0, 0, 0)) };
