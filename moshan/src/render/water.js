// Lakes, rivers and sea: refraction, screen-space reflection, foam, caustics and glitter.
import { T, G, material } from './base.js';
export class Water {
  constructor(detail) {
    const g = new T.BufferGeometry(), pos = [], idx = [], R = [0, 3, 8, 18, 40, 90, 200, 450, 1000, 2400, 7000], S = 40; R.forEach((r, i) => { for (let k = 0; k < S; k++) { const a = k / S * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); if (i) { const p = (i - 1) * S + k, q = (i - 1) * S + (k + 1) % S, u = p + S, v = q + S; idx.push(p, v, u, p, q, v); } } });
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx);
    this.U = { uScene: { value: null }, uDepth: { value: null }, uPV: { value: new T.Matrix4() }, uIPV: { value: new T.Matrix4() }, uSize: { value: new T.Vector2() }, uRain: { value: 0 }, uRip: { value: [0, 1, 2, 3, 4, 5].map(() => new T.Vector4(0, 0, -99, 0)) }, uPano: { value: null }, uSSR: { value: 14 } };
    this.mat = material({ uniforms: this.U, depthTest: false, depthWrite: false, side: T.DoubleSide,
      vs: `in vec3 position; out vec3 vQ; void main(){ vQ = vec3(position.x+uCam.x, 0., position.z+uCam.z); gl_Position = projectionMatrix*viewMatrix*vec4(vQ,1.); }`,
      fs: `in vec3 vQ; layout(location=0) out vec4 o; uniform sampler2D uScene, uDepth, uPano; uniform mat4 uPV, uIPV; uniform vec2 uSize; uniform float uRain; uniform vec4 uRip[6]; uniform int uSSR; uniform sampler2D uHeight;
      vec3 wpos(vec2 uv, float d){ vec4 h = uIPV*vec4(vec3(uv,d)*2.-1.,1.); return h.xyz/h.w; }
      vec2 grad(vec2 p, float t){ float e = .08; float a = vn(p+vec2(0,t)), b = vn(p+vec2(e,t)), c = vn(p+vec2(0,t+e)); return vec2(b-a, c-a)/e; }
      float caus(vec2 p, float t){ vec2 q = p; float c = 0.; for(int i=0;i<3;i++){ q += .55*vec2(sin(q.y*1.7+t), cos(q.x*1.6-t*.8)); c += abs(sin(q.x+q.y+t)); q = q*1.35+1.7; } return pow(1.-c/3., 3.)*2.6; }
      float bT(ivec2 q){ return texelFetch(uHeight, clamp(q, ivec2(0), ivec2(2047)), 0).r; }
      float bed(vec2 xz){ vec2 p = (xz+HALFW)*(2048./WORLD)-.5, i = floor(p), f = p-i; ivec2 q = ivec2(i); return mix(mix(bT(q), bT(q+ivec2(1,0)), f.x), mix(bT(q+ivec2(0,1)), bT(q+ivec2(1,1)), f.x), f.y); }
      void main(){ vec2 uv = gl_FragCoord.xy/uSize; float dz = texture(uDepth, uv).r; if(dz < gl_FragCoord.z) discard; vec4 rw = uIPV*vec4(uv*2.-1., .5, 1.); vec3 rd0 = normalize(rw.xyz/rw.w-uCam); vec3 vP = uCam+rd0*min(9000., max(0., -uCam.y/(abs(rd0.y) < 1e-5 ? -1e-5 : rd0.y))); vP.y = 0.; vec3 V = uCam-vP; float dist = length(V); V /= dist; float under = step(uCam.y, 0.);
        float sea = smoothstep(960.,1150.,length(vP.xz)); vec2 dir = normalize(uWind.xy); float t = uTime; vec2 p = vP.xz; float lod = 1./(1.+dist*.012), l2 = 1./(1.+dist*.05);
        vec2 g = grad(p*.10+dir*t*.10, t*.11)*.10*(.7+1.6*sea) + grad(p*.34-dir.yx*t*.22, t*.25)*.075*lod + grad(p*1.15+dir*t*.5, t*.6)*.055*l2 + grad(p*3.6, t*1.4)*.022*l2*l2; g *= .55+.55*uWind.z;
        for(int i=0;i<6;i++){ float a = uTime-uRip[i].z; if(a < 2.4){ vec2 d = p-uRip[i].xy; float r = length(d)+.001, w = r-a*1.9; g += d/r*sin(w*7.)*exp(-w*w*2.6)*exp(-a*1.7)*uRip[i].w; } }
        if(uRain > .01 && dist < 60.){ vec2 q = p*2.2, i0 = floor(q); for(int y=0;y<=1;y++) for(int x=0;x<=1;x++){ vec2 c = i0+vec2(x,y); float ph = fract(uTime*1.25+h21(c)); vec2 o2 = h22(c+floor(uTime*1.25+h21(c))*7.); vec2 d = q-(c+o2-.5); float r = length(d)+.001, w = r-ph*.8; g += d/r*sin(w*26.)*exp(-w*w*70.)*(1.-ph)*.9*uRain*l2; } }
        vec3 N = normalize(vec3(-g.x,1.,-g.y)); if(under > .5) N.y = -N.y;
        vec2 ru = uv + g*vec2(.45,.6)*min(1., 6./dist)*.5; float rz = texture(uDepth, ru).r; if(rz < gl_FragCoord.z) { ru = uv; rz = dz; } vec3 bp = wpos(ru, rz); float thick = min(length(bp-vP), 60.), dep = max(0., -bp.y); if(rz > .99999){ thick = 60.; dep = 20.; }
        float shallow = max(0., -bed(p)); vec3 rf = texture(uScene, ru).rgb; vec3 lightIn = uSunCol*max(.12,uSun.y)+uAmbUp; float ao2, hz = horizon(vP, ao2);
        rf += rf*caus(bp.xz*1.1, t*1.1)*smoothstep(.05,.6,dep)*exp(-dep*.55)*uSunCol*.55*hz*exp(-dist*.02); vec3 ab = exp(-thick*vec3(.42,.13,.105)*mix(1.,.8,sea)); vec3 scat = mix(vec3(.018,.085,.078), vec3(.010,.050,.072), sea)*lightIn*.62; vec3 body = rf*ab + scat*(1.-exp(-thick*.19));
        vec3 R = reflect(-V, N); R.y = max(abs(R.y), .055); R = normalize(R); vec3 sky = skyLow(R); vec4 pn = textureLod(uPano, skyUV(R), 1.); sky = sky*pn.a+pn.rgb; vec3 refl = sky;
        if(uSSR > 0 && under < .5){ float st = .35+dist*.035; vec3 q = vP+R*st*(.4+ign(gl_FragCoord.xy)); for(int i=0;i<uSSR;i++){ vec4 c = uPV*vec4(q,1.); if(c.w <= 0.) break; vec3 s = c.xyz/c.w*.5+.5; if(s.x<0.||s.x>1.||s.y<0.||s.y>1.) break; float d = texture(uDepth, s.xy).r; if(d < s.z){ vec3 w = wpos(s.xy,d); if(length(w-q) < st*3.2 && w.y > -.2){ vec2 e = smoothstep(vec2(0), vec2(.08), s.xy)*smoothstep(vec2(1), vec2(.86), s.xy); refl = mix(sky, texture(uScene, s.xy).rgb, e.x*e.y); } break; } q += R*st; st *= 1.34; } }
        float F = .02+.98*pow(1.-max(dot(N,V),0.),5.); F = under > .5 ? .1 : F*.94; vec3 c = mix(body, refl, F);
        vec3 H = normalize(uSun+V); float nh = max(dot(N,H),0.); float gl = pow(nh, 420.)*9.+pow(nh, 90.)*.38; float sp = step(.55, vn(p*5.+t*1.3)); c += uSunCol*gl*hz*(.45+.85*sp)*(.25+.75*F*4.);
        float fo = vn(p*1.6+dir*t*.35)*.6+vn(p*4.6-t*.3)*.4; float wave = sin(shallow*7.5-t*1.35+vn(p*.25)*5.)*.5+.5; float fm = smoothstep(.62,.06, shallow)*smoothstep(.30,.72, fo+wave*.42*smoothstep(.9,.1,shallow)); fm = max(fm, smoothstep(.34,0.,thick)*smoothstep(.34,.6,fo)); fm = max(fm, sea*smoothstep(.80,.93, vn(p*.16+dir*t*.35)*.55+fo*.5)*.55*smoothstep(500.,60.,dist)); c = mix(c, lightIn*.44*vec3(.95,1.,1.), sat(fm)*.72);
        c = mix(rf, c, smoothstep(0.,.10,thick)); o = vec4(fog(c, vP), 1.); }` });
    this.mesh = new T.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 0; this.rip = 0;
  }
  ripple(x, z, s = 0.3) { this.U.uRip.value[this.rip].set(x, z, G.uTime.value, s); this.rip = (this.rip + 1) % 6; }
}
