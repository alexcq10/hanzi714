// Tiling detail textures, synthesised on the GPU at start-up. Channels: normal.xy, tone, height.
import { T, screenMat, blit, rt } from './base.js';
const NOISE = `
uniform int uKind; uniform float uTexel;
float ph(vec2 p, float per){ return h21(mod(p, per)+.5); }
float pn(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(ph(i,per), ph(i+vec2(1,0),per), f.x), mix(ph(i+vec2(0,1),per), ph(i+vec2(1,1),per), f.x), f.y); }
float pf(vec2 u, float per, int oct){ float a = .5, t = 0., n = 0.; for(int i=0;i<oct;i++){ t += a*pn(u*per+float(i)*3., per); n += a; per *= 2.; a *= .5; } return t/n; }
vec3 vor(vec2 u, float per){ vec2 p = u*per, i = floor(p), f = fract(p); float a = 9., b = 9., id = 0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g = vec2(x,y), q = mod(i+g, per); vec2 o = h22(q+1.7); float d = length(g+o-f); if(d < a){ b = a; a = d; id = h21(q+9.1); } else b = min(b, d); } return vec3(a, b-a, id); }
vec2 surf(vec2 u){ // height, tone
  if(uKind == 0){ // weathered karst: strata, cracks, pitting
    vec2 w = u + .06*vec2(pf(u+.3, 4., 4), pf(u+.7, 4., 4)); float a = 1.-abs(pf(w, 4., 5)*2.-1.), b2 = 1.-abs(pf(w+.37, 9., 5)*2.-1.), s = pf(w, 3., 6); a = pow(a, 5.); b2 = pow(b2, 4.);
    float st = pf(vec2(u.x*1., u.y)+.05*vec2(0., s), 3., 3), led = fract(st*5.+s*1.6); led = smoothstep(0.,.16,led)*smoothstep(1.,.55,led); vec3 c = vor(w+.05*pf(u,7.,3), 4.); float crack = mix(1., smoothstep(0., .035, c.y), smoothstep(.5,.75,pf(u+.11,3.,2)));
    float h = s*.62+led*.17+(1.-a)*.12+(1.-b2)*.08+.16*pf(u, 40., 4); h *= .72+.28*crack; return vec2(h, .50+.32*s+.10*led-.16*a-.10*b2+.18*(pf(u,30.,3)-.5)-.14*(1.-crack)); }
  if(uKind == 1){ // packed earth and pebbles
    float b = pf(u, 6., 6); vec3 c = vor(u+.02*pf(u,6.,3), 22.), d = vor(u, 47.); float peb = smoothstep(.42, .12, c.x)*step(.45, c.z), p2 = smoothstep(.4, .1, d.x)*step(.6, d.z); return vec2(b*.45+peb*.4+p2*.16, .62+.3*b+peb*(.25*c.z-.02)-.1*(1.-smoothstep(0.,.1,c.y))*step(.45,c.z)); }
  if(uKind == 2){ // meadow litter: overlapping blades
    float h = 0., t = 0.; for(int k=0;k<5;k++){ float per = 20.+float(k)*7.; vec2 p = u*per, i = floor(p); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 q = i+vec2(x,y), r = h22(mod(q,per)+float(k)*17.); float an = r.x*6.28; vec2 d = p-(q+r), e = vec2(cos(an),sin(an)); float al = dot(d,e), ac = abs(dot(d, vec2(-e.y,e.x))); float bl = smoothstep(.16,.02,ac)*smoothstep(.95,.2,abs(al)); float z = bl*(.35+.65*r.y); if(z > h){ h = z; t = r.y; } } } return vec2(h*.8+.2*pf(u,8.,4), .45+.4*h*t+.25*pf(u,5.,4)); }
  // sand and snow: wind ripples
  float w = pf(u, 3., 4); return vec2(.5+.22*sin((u.y+w*.22)*6.2831*14.)*pf(u+.4,3.,3)+.35*pf(u,16.,4), .8+.2*pf(u,24.,3)); }`;
export function makeDetail(r, size = 1024) {
  const src = rt(size, size), mat = screenMat(`void main(){ o = vec4(surf(vUv), 0., 1.); }`, { uKind: { value: 0 }, uTexel: { value: 1 / size } }, { head: NOISE });
  const pack = screenMat(`uniform sampler2D uSrc; uniform float uAmp; void main(){ ivec2 p = ivec2(gl_FragCoord.xy); int n = textureSize(uSrc,0).x;
    #define S(a,b) texelFetch(uSrc, ivec2((p.x+a+n)%n, (p.y+b+n)%n), 0).r
    vec2 g = vec2(S(1,0)-S(-1,0), S(0,1)-S(0,-1))*uAmp; vec2 c = texelFetch(uSrc,p,0).rg; vec3 m = normalize(vec3(-g, 1.)); o = vec4(m.xy*.5+.5, c.g, sat(c.r)); }`, { uSrc: { value: src.texture }, uAmp: { value: 1 } });
  const out = {}; [['rock', 0, 16], ['earth', 1, 9], ['turf', 2, 5], ['sand', 3, 5]].forEach(([k, i, amp]) => {
    mat.uniforms.uKind.value = i; blit(r, mat, src); pack.uniforms.uAmp.value = amp * size / 1024;
    const t = rt(size, size, { type: T.UnsignedByteType, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: Math.min(8, r.capabilities.getMaxAnisotropy()) }); blit(r, pack, t); out[k] = t.texture; });
  src.dispose(); mat.dispose(); pack.dispose(); r.setRenderTarget(null); return out;
}
// Tiling 3D noise for clouds and mist: r = billowy base, g = fine erosion.
export function makeVolume(r, n = 64) {
  const t = new T.WebGL3DRenderTarget(n, n, n, { format: T.RGBAFormat, type: T.UnsignedByteType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }); t.texture.wrapS = t.texture.wrapT = t.texture.wrapR = T.RepeatWrapping;
  const m = screenMat(`uniform float uZ;
    float hs(vec3 p, float per){ p = mod(p, per); return h33(p+.37).x; }
    float n3(vec3 p, float per){ vec3 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(mix(hs(i,per),hs(i+vec3(1,0,0),per),f.x), mix(hs(i+vec3(0,1,0),per),hs(i+vec3(1,1,0),per),f.x),f.y), mix(mix(hs(i+vec3(0,0,1),per),hs(i+vec3(1,0,1),per),f.x), mix(hs(i+vec3(0,1,1),per),hs(i+vec3(1,1,1),per),f.x),f.y), f.z); }
    float wor(vec3 p, float per){ vec3 i = floor(p), f = fract(p); float d = 9.; for(int z=-1;z<=1;z++) for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec3 g = vec3(x,y,z); vec3 q = g+h33(mod(i+g,per)+.71)-f; d = min(d, dot(q,q)); } return 1.-sat(sqrt(d)); }
    void main(){ vec3 p = vec3(vUv, uZ); float w = wor(p*4.,4.)*.625+wor(p*8.,8.)*.25+wor(p*16.,16.)*.125; float g = n3(p*4.,4.)*.5+n3(p*8.,8.)*.3+n3(p*16.,16.)*.2; float e = wor(p*8.,8.)*.55+wor(p*16.,16.)*.3+wor(p*24.,24.)*.15; o = vec4(sat(mix(w, 1., g*.9)*1.25-.42), e, g, 1.); }`, { uZ: { value: 0 } });
  for (let i = 0; i < n; i++) { m.uniforms.uZ.value = (i + 0.5) / n; blit(r, m, t, i); } r.setRenderTarget(null); m.dispose(); return t.texture;
}
