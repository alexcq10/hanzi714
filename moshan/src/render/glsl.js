// Shared GLSL: every material in the world is lit by the same few functions.
import { WORLD, HALF, REGIONS } from '../world/layout.js';
const f = n => Number(n).toFixed(4);

export const HEAD = `
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp sampler2DShadow;
#define PI 3.14159265
#define sat(x) clamp(x, 0.0, 1.0)
const float WORLD = ${f(WORLD)}; const float HALFW = ${f(HALF)};
uniform float uTime, uRes; uniform vec3 uCam; uniform vec4 uWind; uniform vec4 uPlayer;
float h11(float p){ p = fract(p*.1031); p *= p+33.33; p *= p+p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q += dot(q, q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
vec3 h33(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm2(vec2 p){ float a = .5, t = 0.; for(int i=0;i<4;i++){ t += a*vn(p); p = mat2(1.6,1.2,-1.2,1.6)*p+7.3; a *= .5; } return t; }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }
`;

export const VERT = `
uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform mat3 normalMatrix;
uniform sampler2D uHeight;
float hTex(ivec2 p){ return texelFetch(uHeight, clamp(p, ivec2(0), ivec2(2047)), 0).r; }
float terrainH(vec2 xz){ vec2 p = (xz+HALFW)*(2048./WORLD)-.5, i = floor(p), f = p-i; ivec2 q = ivec2(i); return mix(mix(hTex(q), hTex(q+ivec2(1,0)), f.x), mix(hTex(q+ivec2(0,1)), hTex(q+ivec2(1,1)), f.x), f.y); }
// Travelling gusts, shared by grass, foliage, cloth and particles.
vec3 windAt(vec3 p){ float g = vn(p.xz*.018 - uWind.xy*uTime*.55), s = vn(p.xz*.09 - uWind.xy*uTime*1.5); float k = uWind.z*(.35+1.5*g*g+.35*s); return vec3(uWind.x, 0., uWind.y)*k; }
`;

export const SKYFN = `
uniform sampler2D uSky;   // low resolution sky, no clouds: used for fog and ambient
vec2 skyUV(vec3 d){ return vec2(atan(d.z, d.x)/(2.*PI)+.5, sqrt(sat(asin(clamp(d.y,-1.,1.))/(PI*.5)))); }
vec3 skyLow(vec3 d){ return textureLod(uSky, skyUV(d), 0.).rgb; }
`;

export const LIGHT = SKYFN + `
uniform vec3 uSun, uSunCol, uAmbUp, uAmbHz, uAmbDn; uniform vec4 uFog; uniform float uWet, uFlash;
uniform sampler2D uLightMap; uniform sampler2DShadow uSh0, uSh1; uniform mat4 uShM[2]; uniform vec4 uShP;
uniform vec4 uLamp[4]; uniform vec3 uLampC[4];
vec2 wUV(vec2 xz){ return (xz+HALFW)/WORLD; }
float tapSh(sampler2DShadow s, vec3 c, float r, vec2 px){
  float a = ign(px)*6.2831, t = 0.; vec2 d = vec2(cos(a), sin(a))*r, e = vec2(-d.y, d.x);
  t += texture(s, vec3(c.xy+d, c.z)); t += texture(s, vec3(c.xy-d, c.z)); t += texture(s, vec3(c.xy+e*.55, c.z)); t += texture(s, vec3(c.xy-e*.55, c.z)); return t*.25; }
// Terrain casts its own soft shadow at any distance through baked east and west horizon angles.
float horizon(vec3 p, out float ao){ vec4 m = texture(uLightMap, wUV(p.xz)); ao = m.r; float el = asin(clamp(uSun.y,-1.,1.))/(PI*.5), hz = uSun.x > 0. ? m.g : m.b; vec2 q = abs(p.xz); float inside = step(max(q.x,q.y), HALFW); ao = mix(1., ao, inside); return mix(1., smoothstep(-.022, .022, el-hz*.96), inside); }
float shadowAt(vec3 p, vec3 n, vec2 px, float hz){
  float nl = sat(dot(n, uSun)); vec3 q = p + n*(.03+.10*(1.-nl)); vec3 c = (uShM[0]*vec4(q,1.)).xyz; vec3 a = abs(c-.5); float s;
  if(max(a.x,a.y) < .485){ s = tapSh(uSh0, vec3(c.xy, c.z-uShP.x), uShP.y, px); }
  else { q = p + n*(.12+.4*(1.-nl)); c = (uShM[1]*vec4(q,1.)).xyz; a = abs(c-.5); float m = max(a.x,a.y); s = m < .495 ? mix(tapSh(uSh1, vec3(c.xy, c.z-uShP.z), uShP.w, px), 1., smoothstep(.42,.495,m)) : 1.; }
  return s*hz; }
vec3 ambient(vec3 n){ float u = n.y*.5+.5; return mix(mix(uAmbDn, uAmbHz, sat(u*2.)), uAmbUp, sat(u*2.-1.)); }
vec3 lamps(vec3 p, vec3 n){ vec3 c = vec3(0); for(int i=0;i<4;i++){ vec3 d = uLamp[i].xyz-p; float r = uLamp[i].w, q = dot(d,d); if(r > 0. && q < r*r){ float a = 1.-q/(r*r); c += uLampC[i]*a*a/(1.+q*.09)*(.35+.65*sat(dot(n, normalize(d)))); } } return c; }
float ggx(float nh, float r){ float a = r*r; a *= a; float d = nh*nh*(a-1.)+1.; return a/(PI*d*d+1e-5); }
// Metallic-roughness surface with sky ambient, one sun, lamps, rim occlusion and rain gloss.
vec3 shade(vec3 alb, float rough, float metal, vec3 n, vec3 v, vec3 p, float sh, float ao, float wrap){
  vec3 h = normalize(uSun+v); float nl = dot(n,uSun), nv = max(dot(n,v),.02), nh = sat(dot(n,h)), vh = sat(dot(v,h)); float d = sat((nl+wrap)/(1.+wrap));
  vec3 f0 = mix(vec3(.04), alb, metal), F = f0+(1.-f0)*pow(1.-vh,5.); float k = rough*rough*.5+.03, G = 1./((sat(nl)*(1.-k)+k)*(nv*(1.-k)+k)*4.);
  vec3 c = alb*(1.-metal)*(d*uSunCol*sh + ambient(n)*ao + lamps(p,n)) + F*ggx(nh,rough)*G*sat(nl)*uSunCol*sh;
  vec3 r = reflect(-v,n); r.y = abs(r.y); vec3 Fa = f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.); c += Fa*mix(skyLow(r), ambient(r), rough)*ao*(1.-rough*.65);
  return c + alb*uFlash*vec3(.55,.68,1.)*(.4+.6*sat(n.y)); }
// Aerial perspective: height-aware density, coloured by the sky behind it so distance melts into the horizon.
float fogT(vec3 p){ vec3 d = p-uCam; float L = length(d), k = uFog.y, y = d.y*k; float s = abs(y) > .001 ? (1.-exp(-y))/y : 1.; return exp(-uFog.x*L*exp(-max(uCam.y,0.)*k)*s - uFog.z*L); }
vec3 fog(vec3 c, vec3 p){ float t = fogT(p); vec3 d = normalize(p-uCam); vec3 s = skyLow(normalize(vec3(d.x, max(d.y,.015)+.02, d.z))); float g = pow(sat(dot(d,uSun)), 9.); s += uSunCol*g*uFog.w; return mix(s, c, t); }
`;

// Region restoration: places whose character is still missing are drawn in ink wash.
export const FADE = `
const vec3 REG[5] = vec3[5](${['lake', 'bamboo', 'maple', 'pillar', 'storm'].map(id => { const r = REGIONS.find(q => q.id === id); return `vec3(${f(r.x)},${f(r.z)},${f(r.r)})`; }).join(',')});
uniform float uRestore[5]; // radius already restored, in metres
float faded(vec3 p, out float edge){ float f0 = 0.; edge = 0.; for(int i=0;i<5;i++){ float d = length(p.xz-REG[i].xy), w = (vn(p.xz*.035)-.5)*46.; float m = (1.-smoothstep(REG[i].z*.80, REG[i].z*1.02, d+w))*smoothstep(uRestore[i]-7., uRestore[i]+7., d+w*.55); f0 = max(f0, m); if(uRestore[i] > 1. && uRestore[i] < REG[i].z*1.15) edge = max(edge, exp(-pow((d+w*.55-uRestore[i])/9., 2.))); } return f0; }
`;
export const REGION_ORDER = ['lake', 'bamboo', 'maple', 'pillar', 'storm'];
