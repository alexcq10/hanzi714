// Renderer foundations: shared uniforms, material factory and full-screen passes.
import * as T from '../../vendor/three.module.min.js';
import { HEAD, VERT, LIGHT, FADE } from './glsl.js';
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), V4 = (x = 0, y = 0, z = 0, w = 0) => new T.Vector4(x, y, z, w);
export const G = {
  uTime: { value: 0 }, uRes: { value: 1 }, uCam: { value: V3() }, uWind: { value: V4(0.8, 0.6, 1, 0) }, uPlayer: { value: V4() },
  uHeight: { value: null }, uSky: { value: null }, uSun: { value: V3(0, 1, 0) }, uSunCol: { value: V3(1, 1, 1) }, uAmbUp: { value: V3() }, uAmbHz: { value: V3() }, uAmbDn: { value: V3() },
  uFog: { value: V4(0.0009, 0.012, 0.00005, 0.1) }, uWet: { value: 0 }, uFlash: { value: 0 }, uLightMap: { value: null }, uSh0: { value: null }, uSh1: { value: null },
  uShM: { value: [new T.Matrix4(), new T.Matrix4()] }, uShP: { value: V4() }, uLamp: { value: [V4(), V4(), V4(), V4()] }, uLampC: { value: [V3(), V3(), V3(), V3()] }, uRestore: { value: [0, 0, 0, 0, 0] },
};
export function material({ vs, fs, uniforms = {}, lit = true, fade = false, ...rest }) {
  return new T.RawShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...G, ...uniforms }, vertexShader: HEAD + VERT + vs, fragmentShader: HEAD + (lit ? LIGHT : '') + (fade ? FADE : '') + fs, ...rest });
}
const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new T.Scene(), quad = new T.Mesh(tri); quad.frustumCulled = false; scene.add(quad); scene.matrixWorldAutoUpdate = false;
export function screenMat(fs, uniforms = {}, o = {}) {
  return new T.RawShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: { ...G, ...uniforms }, vertexShader: `in vec3 position; out vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy, 0., 1.); }`, fragmentShader: HEAD + (o.head || '') + `in vec2 vUv; layout(location=0) out vec4 o;\n` + fs, ...(o.mat || {}) });
}
export function blit(r, mat, target, layer = 0) { quad.material = mat; r.setRenderTarget(target, layer); r.render(scene, cam); }
export const rt = (w, h, o = {}) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false, ...o });
export { T, V3, V4 };
