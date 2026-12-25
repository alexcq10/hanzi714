// Continuous level-of-detail terrain: a quadtree of instanced patches that morph into each other.
import { T, G, material, screenMat, blit, rt } from './base.js';
import { WORLD, HALF, HMAX } from '../world/layout.js';
import { world } from '../world/data.js';

export class Terrain {
  constructor(r, detail, q) {
    const nrt = rt(2048, 2048, { type: T.UnsignedByteType, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4 });
    blit(r, screenMat(`uniform sampler2D uHeight; float H(ivec2 p){ return texelFetch(uHeight, clamp(p, ivec2(0), ivec2(2047)), 0).r; } void main(){ ivec2 p = ivec2(gl_FragCoord.xy); float s = WORLD/2048.; float a = H(p+ivec2(1,0))-H(p-ivec2(1,0)), b = H(p+ivec2(0,1))-H(p-ivec2(0,1)); vec3 n = normalize(vec3(-a, 2.*s, -b)); float c = (H(p+ivec2(3,0))+H(p-ivec2(3,0))+H(p+ivec2(0,3))+H(p-ivec2(0,3)))*.25-H(p); o = vec4(n.xz*.5+.5, n.y, sat(.5-c*.11)); }`), nrt); r.setRenderTarget(null);
    this.normal = nrt.texture; G.uTerrN = { value: nrt.texture };
    const n = q.patch, g = new T.InstancedBufferGeometry(), pos = [], idx = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) pos.push(i / n, 0, j / n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; if ((i + j) & 1) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); this.max = 420; this.inst = new T.InstancedBufferAttribute(new Float32Array(this.max * 4), 4); this.inst.setUsage(T.DynamicDrawUsage); g.setAttribute('aI', this.inst);
    this.mat = material({ uniforms: { uN: { value: this.normal }, uMask: { value: world.tex.mask }, uTint: { value: world.tex.tint }, uRock: { value: detail.rock }, uEarth: { value: detail.earth }, uTurf: { value: detail.turf }, uSand: { value: detail.sand }, uGrid: { value: n } },
      vs: `in vec3 position; in vec4 aI; uniform float uGrid; out vec3 vP; void main(){ vec2 p = aI.xy+position.xz*aI.z; float d = distance(vec3(p.x, terrainH(p), p.y), uCam), m = smoothstep(.86, .985, d/aI.w); vec2 g = position.xz*uGrid; vec2 f = fract(g*.5)*2.; p -= f*(aI.z/uGrid)*m; vP = vec3(p.x, terrainH(p), p.y); gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }`,
      fs: `in vec3 vP; layout(location=0) out vec4 o; uniform sampler2D uN, uMask, uTint, uRock, uEarth, uTurf, uSand;
      vec3 un(vec4 t){ vec2 q = t.xy*2.-1.; return vec3(q, sqrt(max(.05, 1.-dot(q,q)))); }
      void main(){ vec2 uv = wUV(vP.xz); vec4 nm = texture(uN, uv); vec3 n = normalize(vec3(nm.x*2.-1., nm.z, nm.y*2.-1.)); vec4 mk = texture(uMask, uv); vec3 tint = texture(uTint, uv).rgb; tint *= tint*.62; float ao, hz = horizon(vP, ao); vec3 V = uCam-vP; float dist = length(V); V /= dist; float far = smoothstep(30., 190., dist);
        float mac = vn(vP.xz*.021)*.6+vn(vP.xz*.11)*.4, sl = 1.-n.y; float storm = 1.-smoothstep(300.,470., length(vP.xz-vec2(760.,-470.))), ember = 1.-smoothstep(300.,440., length(vP.xz-vec2(780.,380.))), peak = 1.-smoothstep(260.,420.,length(vP.xz-vec2(40.,-930.)));
        // rock, projected from the two steep sides and the top
        vec3 bw = pow(abs(n), vec3(5.)); bw /= bw.x+bw.y+bw.z; float rs = .115; vec4 rx = texture(uRock, vP.zy*rs), rz = texture(uRock, vP.xy*rs), ry = texture(uRock, vP.xz*rs); vec4 fx = texture(uRock, vP.zy*.021), fz = texture(uRock, vP.xy*.021), fy = texture(uRock, vP.xz*.021);
        vec4 rk = rx*bw.x+rz*bw.z+ry*bw.y, rf = fx*bw.x+fz*bw.z+fy*bw.y; vec3 ax = un(rx), az = un(rz), ay = un(ry), gx = un(fx), gz = un(fz), gy = un(fy); vec3 rd = vec3(0.,ax.y,ax.x)*bw.x+vec3(az.x,az.y,0.)*bw.z+vec3(ay.x,0.,ay.y)*bw.y, rg = vec3(0.,gx.y,gx.x)*bw.x+vec3(gz.x,gz.y,0.)*bw.z+vec3(gy.x,0.,gy.y)*bw.y;
        vec3 rc = mix(vec3(.36,.335,.30), vec3(.52,.49,.43), mac); rc = mix(rc, mix(vec3(.13,.14,.165), vec3(.25,.255,.28), mac), storm); rc = mix(rc, mix(vec3(.40,.24,.145), vec3(.55,.37,.23), mac), ember); rc = mix(rc, vec3(.33,.35,.38), peak*.7);
        float streak = vn(vec2(dot(vP.xz, vec2(.7,.71))*.55, vP.y*.022))*vn(vec2(dot(vP.xz, vec2(-.6,.8))*.21+7., vP.y*.012)); rc *= mix(1., .42, smoothstep(.24,.62,streak)*smoothstep(.25,.6,sl)); rc *= (.55+.75*rk.b*rf.b*1.25)*mix(1., .72+.5*rf.a, .8);
        float strat = vn(vec2(vP.y*.42+vn(vP.xz*.05)*3., 3.)); rc *= .84+.32*strat;
        // ground
        vec4 tu = texture(uTurf, vP.xz*.36), t2 = texture(uTurf, vP.xz*.083), ea = texture(uEarth, vP.xz*.27), sa = texture(uSand, vP.xz*.19); vec3 gc = tint*(.62+.62*mix(tu.b*t2.b*1.9, .86, far))*(.80+.42*mac); gc = mix(gc, gc*vec3(1.22,1.02,.62), smoothstep(.45,.85,vn(vP.xz*.034+9.))*.5);
        vec3 gn = mix(un(tu)*vec3(1.,1.,1.), vec3(0,0,1), far*.7); float bare = smoothstep(.62,.18, mk.g+tu.a*.22)*.75*(1.-far*.4); vec3 ec = mix(vec3(.27,.185,.115), vec3(.36,.28,.19), mac)*(.5+.75*ea.b); ec = mix(ec, vec3(.13,.13,.14)*(.6+.7*ea.b), storm*.8); vec3 col = mix(gc, ec, bare); vec3 dn = mix(gn, un(ea), bare);
        float path = smoothstep(.28,.72, mk.r+(ea.a-.5)*.42); vec3 pc = mix(vec3(.50,.40,.275), vec3(.62,.53,.40), mac)*(.48+.68*ea.b); pc = mix(pc, vec3(.27,.27,.29)*(.5+.7*ea.b), storm*.75); col = mix(col, pc, path); dn = mix(dn, un(ea), path);
        float shore = smoothstep(2.1,.5, vP.y+(sa.a-.5)*1.1+vn(vP.xz*.12)*.9); vec3 sc = vec3(.64,.55,.40)*(.62+.45*sa.b); col = mix(col, sc, shore*(1.-smoothstep(.35,.6,sl))); dn = mix(dn, un(sa), shore);
        float rockA = smoothstep(.17,.36, sl+(rk.a-.5)*.30+(mac-.5)*.12); rockA = max(rockA, peak*smoothstep(.10,.24,sl)); vec3 rn = normalize(n+rd*mix(.95,.4,far)+rg*1.05); vec3 N = normalize(n+vec3(dn.x,0.,dn.y)*.55*(1.-far*.6)); col = mix(col, rc, rockA); N = normalize(mix(N, rn, rockA));
        float moss = smoothstep(.56,.86,N.y)*rockA*(1.-storm*.85)*(1.-peak); col = mix(col, tint*(.55+.6*tu.b), moss*.8);
        float rough = mix(.94, .80, rockA); vec4 lm = texture(uLightMap, uv); float gully = smoothstep(.34,.62,lm.a)*rockA; col *= 1.-gully*.34;
        float snow = smoothstep(338.,420., vP.y+(mac-.5)*70.+n.y*34.-34.+(rk.a-.5)*22.)*smoothstep(.36,.66, N.y*.55+n.y*.45); col = mix(col, vec3(.86,.90,.97)*(.88+.14*sa.b), snow); N = normalize(mix(N, normalize(n+vec3(sa.x-.5,0.,sa.y-.5)*.35), snow)); rough = mix(rough, .52, snow);
        float wet = max(uWet*.85, smoothstep(1.0,.05, vP.y)); wet *= 1.-snow; col *= 1.-.46*wet; rough = mix(rough, mix(.34,.55,rockA), wet); float pud = uWet*path*smoothstep(.42,.30, ea.a+mac*.2); rough = mix(rough, .07, pud); N = normalize(mix(N, vec3(0,1,0), pud*.92));
        col = pow(col, vec3(1.18))*.86; float cv = mix(.72, 1.18, nm.w); col *= mix(1., cv, .8); col *= 1.-.42*far*mk.b*(1.-rockA)*step(vP.y, 300.); float sh = shadowAt(vP, n, gl_FragCoord.xy, hz); float aoo = ao*mix(1.,.55+.6*rk.a,rockA*.7)*mix(1., .74, (1.-bare)*(1.-path)*(1.-rockA)*mk.g*(1.-far));
        vec3 c = shade(col, rough, 0., N, V, vP, sh, aoo, .06); o = vec4(fog(c, vP), 1.); }` });
    this.mesh = new T.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 500; this.geo = g; this.lod = q.lod; this.build();
  }
  build() { // min and max height per node for tight culling
    const { H, N } = world; this.levels = []; let n = 64, s = N / n, mn = new Float32Array(n * n), mx = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let a = 1e9, b = -1e9; for (let y = 0; y <= s; y += 2) for (let x = 0; x <= s; x += 2) { const v = H[Math.min(N - 1, j * s + y) * N + Math.min(N - 1, i * s + x)]; if (v < a) a = v; if (v > b) b = v; } mn[j * n + i] = a; mx[j * n + i] = b; }
    this.levels.unshift({ n, mn, mx }); while (n > 1) { const m = n / 2, a = new Float32Array(m * m), b = new Float32Array(m * m); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const k = 2 * j * n + 2 * i; a[j * m + i] = Math.min(mn[k], mn[k + 1], mn[k + n], mn[k + n + 1]); b[j * m + i] = Math.max(mx[k], mx[k + 1], mx[k + n], mx[k + n + 1]); } mn = a; mx = b; n = m; this.levels.unshift({ n, mn, mx }); }
    this.box = new T.Box3();
  }
  update(cam, fr) {
    let c = 0; const a = this.inst.array, L = this.levels, last = L.length - 1, cp = cam.position, box = this.box;
    const range = l => (WORLD / L[l].n) * this.lod;
    const rec = (l, i, j) => {
      if (c >= this.max) return; const q = L[l], s = WORLD / q.n, x = i * s - HALF, z = j * s - HALF, k = j * q.n + i; box.min.set(x, q.mn[k] - 1, z); box.max.set(x + s, q.mx[k] + 1, z + s); if (q.mx[k] < -14 || !fr.intersectsBox(box)) return;
      if (l < last && box.distanceToPoint(cp) < range(l + 1)) { for (let y = 0; y < 2; y++) for (let w = 0; w < 2; w++) rec(l + 1, i * 2 + w, j * 2 + y); return; }
      a[c * 4] = x; a[c * 4 + 1] = z; a[c * 4 + 2] = s; a[c * 4 + 3] = range(l); c++; };
    rec(0, 0, 0); this.geo.instanceCount = c; this.inst.clearUpdateRanges(); this.inst.addUpdateRange(0, c * 4); this.inst.needsUpdate = true; this.count = c;
  }
}
