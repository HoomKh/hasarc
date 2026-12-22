// Hero "build" sequence, driven by scroll progress p ∈ [0,1]:
//   slogan alone → slogan leaves → 2-D plan draws itself (SVG, see plan.js) → poche fills the cut walls →
//   camera tilts into 3-D: the ground floor rises to meet the drawing and floor-1 walls extrude through it →
//   the other floors land one by one → materials sweep up the building → real render: morning → dusk →
//   night (lit windows, street lamps) → rain (wet mirror street, lightning).
// One renderer, several buildings: load(slug) swaps the model (see MODELS). Each model comes from
// scripts/hero_prep.py (site/media/hero/<slug>/hero.glb + plan.json): storey bands B00…Bnn, entourage S|…, context ctx_….
// Rendering: HDR composer (GTAO ambient occlusion, bloom, ACES output), a cloudy procedural sky whose
// environment map is re-captured with the city around the building, planar mirror reflections for wet
// ground and the sea.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const TL = {
  title: [0.014, 0.06], plan: [0.05, 0.215], poche: [0.195, 0.235], svgOut: [0.245, 0.275],
  tilt: [0.25, 0.37], ground: [0.275, 0.335], extrude: [0.315, 0.37], floors: [0.37, 0.555],
  ctx: [0.3, 0.42], matter: [0.56, 0.655], life: [0.6, 0.66], morning: [0.665, 0.735],
  dusk: [0.77, 0.815], night: [0.815, 0.86], rain: [0.87, 0.93],
};
// where the stage's name changes: with the picture (the light turns ~0.015-0.02 after its segment starts, it eases in)
export const STAGES = [0.05, 0.25, 0.37, 0.56, 0.684, 0.792, 0.888];

// ---------------------------------------------------------------- per-model setup
// mat: layer → [colour, roughness, kind] (kind: metal | stone) — Rhino display colours are not the design,
//      these follow each project's real renders. Layer names as GLTFLoader sanitises them (spaces → _).
// cam: az (camera azimuth, 0 = from +z / the street), polar, distance factor; street views [az, dist, eye height].
export const MODELS = {
  'parastar-tower': {
    mat: { Default: [0xe9e6df, 0.86], gray: [0xd2cfc8, 0.84], blackstone: [0x75726c, 0.4, 'stone'], 0: [0x2a2b2d, 0.32, 'metal'] },
    world: 'city', city: { seed: 7, step: 26, h: [8, 30], tall: 0.1, trees: 0.6 },
    lamp: { z: 26.5, step: 16 }, up: { n: 2, angle: 0.42 },
    cam: { tilt: [-1.0, 0.98, 1.55], rise: [-0.62, 1.12, 1.12], show: [-0.42, 1.22, 1.05],
      street: [[-0.58, 1.12, 2.2], [-0.3, 1.08, 2.6], [-0.06, 1.1, 1.6, 0.44]] },
  },
  'golestan-office': {
    mat: { '10-2': [0xefece6, 0.86], expose: [0xdcd9d2, 0.84], Default: [0x575550, 0.7], flashing: [0x9a9893, 0.45, 'metal'],
      DIVAR_POSHTI: [0xcdc9c2, 0.88], loole_2: [0x6e1e1a, 0.5, 'metal'] },
    hood: 0xb7b3ab,
    fog: 1.4,                                       // (small building, seen from 4.5 radii: the fog began in front of it)
    world: 'city', city: { seed: 3, step: 21, h: [7, 19], tall: 0.03, trees: 0.75 },
    lamp: { z: 14.2, step: 12 }, up: { n: 2, angle: 0.5 },
    cam: { flip: true, tilt: [-0.95, 0.98, 1.7], rise: [-0.7, 1.1, 1.5], show: [-0.48, 1.2, 1.32],
      street: [[-0.62, 1.28, 1.7], [-0.3, 1.2, 1.8], [-0.02, 1.12, 1.6]] },
  },
  'daryakenar-hotel': {
    mat: { Default: [0xeeebe5, 0.86], FLASHING: [0xf4f2ed, 0.8], tras: [0xe8e4dc, 0.82], ee: [0x8d9095, 0.36, 'metal'] },
    ctx: { SAHEL: 0xdccaa6, CHAMN: 0x66763f, ASPHALT: 0x3a3a3c, JADVAL: 0xc9c4ba },
    sea: 'ctx_Layer_01', pool: 'ctx_plot_Layer_01', seaZ: -71.6,
    world: 'sea', ground: 0x9a9175, fog: 2.2,
    lamp: { z: 58, step: 18 }, up: { n: 3, angle: 0.5, i: 380 },
    cam: { tilt: [-0.9, 0.95, 1.7], rise: [-0.62, 1.08, 1.12], show: [-0.42, 1.16, 1.0],
      street: [[-0.55, 1.0, 26], [-0.27, 0.96, 15], [0.1, 0.9, 7]],
      // a phone's tall frame: 140 m of hotel seen square on is a thin strip. From the air along the coast it fills it,
      // and the camera stays up longer (fill, and a street view's middle number: closer than the whole outline, low wings may run out of the frame)
      port: { fill: 1.2, tilt: [-1.05, 0.95, 1.7], rise: [-1.0, 1.0], show: [-1.0, 1.08], street: [[-0.94, 1.25, 78], [-0.8, 1.42, 40], [-0.66, 1.5, 13]] } },
  },
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (p, r) => clamp01((p - r[0]) / (r[1] - r[0]));
const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;
const C = (h) => new THREE.Color(h);
const v3s = (c) => `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;
const sanit = (s) => String(s).replace(/\s/g, '_').replace(/[[\].:/]/g, '');

const BRICK = C(0xb5472d), CLAY = C(0xe9e5dc), INK = C(0x1b1b1b), GHOST = C(0x1a1a1a), PAGE = C(0x0b0b0b);
const GLASS = C(0x56636c), WARM = C(0xffb46e), COOL = C(0xdfe7ff);

// ---------------------------------------------------------------- inverse ACES (three's fit) so a target
// display colour (brick, page ink) comes out exactly after the HDR pipeline's tone mapping
const M_IN_I = new THREE.Matrix3().set(0.59719, 0.35458, 0.04823, 0.07600, 0.90834, 0.01566, 0.02840, 0.13383, 0.83777).invert();
const M_OUT_I = new THREE.Matrix3().set(1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602).invert();
const rrtInv = (y) => { y = Math.min(Math.max(y, 0), 0.995); const A = 1 - 0.983729 * y, B = 0.0245786 - 0.432951 * y, K = -(0.000090537 + 0.238081 * y); return (-B + Math.sqrt(B * B - 4 * A * K)) / (2 * A); };
const _u = new THREE.Vector3();
function untone(col, exposure, out = new THREE.Color()) {
  _u.set(col.r, col.g, col.b).applyMatrix3(M_OUT_I);
  _u.set(rrtInv(_u.x), rrtInv(_u.y), rrtInv(_u.z)).applyMatrix3(M_IN_I).multiplyScalar(0.6 / exposure);
  return out.setRGB(Math.max(0, _u.x), Math.max(0, _u.y), Math.max(0, _u.z));
}

// ---------------------------------------------------------------- lighting states (blended in order)
const STATES = {
  studio: { top: 0, hor: 0, bot: 0, sunCol: 0xfff1e0, sunI: 2.8, sunDir: [0.55, 1.2, 0.75], sunAmt: 0,
    hemiSky: 0xffffff, hemiGnd: 0x1a1a1a, hemiI: 0.55, ground: 0x0e0e0e, fogN: 2.2, fogF: 7, exp: 1.0, env: 0.45,
    cloud: 0, cloudCol: 0xffffff, cloudShade: 0x000000, bloom: 0.15, ao: 1.0, win: 0, sea: 0x0d0d0d },
  morning: { top: 0x3473c9, hor: 0xd5dee6, bot: 0x9c8b78, sunCol: 0xffe3c2, sunI: 5.8, sunDir: [0.78, 0.4, 0.6], sunAmt: 1,
    hemiSky: 0xb3c8e6, hemiGnd: 0x6b5a48, hemiI: 0.34, ground: 0x8c877d, fogN: 2.4, fogF: 16, exp: 0.9, env: 0.72,
    cloud: 0.52, cloudCol: 0xffffff, cloudShade: 0x98a2b4, bloom: 0.1, ao: 0.85, win: 0, sea: 0x1d5e78 },
  dusk: { top: 0x24345c, hor: 0xee8a4e, bot: 0x2e241f, sunCol: 0xff9655, sunI: 2.8, sunDir: [0.85, 0.1, 0.5], sunAmt: 1,
    hemiSky: 0xf0a070, hemiGnd: 0x2a1f1a, hemiI: 0.42, ground: 0x2c2724, fogN: 2.4, fogF: 15, exp: 1.08, env: 0.6,
    cloud: 0.55, cloudCol: 0xffa877, cloudShade: 0x4e4060, bloom: 0.3, ao: 0.9, win: 0.4, sea: 0x14283a },
  night: { top: 0x03050b, hor: 0x1d2538, bot: 0x06070a, sunCol: 0x9fb4ff, sunI: 0.22, sunDir: [0.3, 1, 0.55], sunAmt: 0,
    hemiSky: 0x3a4766, hemiGnd: 0x0a0a0a, hemiI: 0.22, ground: 0x0f1012, fogN: 3, fogF: 16, exp: 1.25, env: 0.4,
    cloud: 0.42, cloudCol: 0x2b2a33, cloudShade: 0x0b0d14, bloom: 0.55, ao: 0.75, win: 1, sea: 0x05080d },
  rain: { top: 0x161a22, hor: 0x353c47, bot: 0x111317, sunCol: 0x8fa0b8, sunI: 0.12, sunDir: [0.2, 1, 0.3], sunAmt: 0,
    hemiSky: 0x4a5566, hemiGnd: 0x0e0f11, hemiI: 0.26, ground: 0x0b0c0e, fogN: 1.8, fogF: 9, exp: 1.2, env: 0.42,
    cloud: 0.97, cloudCol: 0x3a404a, cloudShade: 0x1a1e25, bloom: 0.6, ao: 0.65, win: 1, sea: 0x070a0e },
};
const inkHDR = untone(PAGE, 1.0);
for (const s of Object.values(STATES)) {
  for (const k of ['top', 'hor', 'bot', 'sunCol', 'hemiSky', 'hemiGnd', 'ground', 'cloudCol', 'cloudShade', 'sea']) s[k] = s[k] === 0 ? inkHDR.clone() : C(s[k]);
  s.sunDir = new THREE.Vector3(...s.sunDir).normalize();
}
function mixState(a, b, t) {
  if (t <= 0) return a;
  const o = {};
  for (const k in a) {
    const x = a[k], y = b[k];
    o[k] = x.isColor ? x.clone().lerp(y, t) : x.isVector3 ? x.clone().lerp(y, t).normalize() : lerp(x, y, t);
  }
  return o;
}

// ---------------------------------------------------------------- GLSL helpers
const NOISE = `
  float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
const SKY_FN = `
  uniform vec3 uTop, uHor, uBot, uSun, uSunCol, uCloudCol, uCloudShade; uniform float uSunAmt, uFlash, uCloud, uTime;
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
  vec3 skyCol(vec3 d){
    float h = d.y;
    vec3 c = h > 0.0 ? mix(uHor, uTop, pow(h, 0.5)) : mix(uHor, uBot, pow(max(-h - 0.06, 0.0), 0.35));
    float s = max(dot(d, normalize(uSun)), 0.0);
    c += uSunCol * (pow(s, 1400.0) * 9.0 + pow(s, 12.0) * 0.35 + pow(s, 3.0) * 0.12) * uSunAmt;
    if (h > 0.0 && uCloud > 0.0) {
      vec2 uv = d.xz / (h + 0.09) * 1.7 + vec2(uTime * 0.006, uTime * 0.002);
      float n = fbm(uv) * 0.8 + fbm(uv * 3.1 + 4.0) * 0.2;
      float soft = mix(0.16, 0.4, step(0.9, uCloud));
      float cov = smoothstep(1.0 - uCloud, 1.0 - uCloud + soft, n);
      vec2 toSun = normalize(uSun.xz + 1e-4);
      float lit = clamp(0.62 + (n - fbm(uv + toSun * 0.07) * 0.8 - fbm(uv * 3.1 + 4.0 + toSun * 0.2) * 0.2) * 4.0, 0.0, 1.0);
      vec3 cc = mix(uCloudShade, uCloudCol, lit) * mix(1.0, 0.82, cov) + uSunCol * pow(s, 5.0) * 0.5 * uSunAmt;
      c = mix(c, cc, cov * smoothstep(0.0, 0.05, h) * 0.97);
    }
    c += vec3(0.55, 0.6, 0.75) * uFlash * (0.4 + 0.6 * max(h, 0.0));
    return c;
  }`;
const SKY_VS = `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const SKY_FS = `${SKY_FN} varying vec3 vDir;
  void main(){ gl_FragColor = vec4(skyCol(normalize(vDir)), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// Catmull-Rom through camera keys [az, polar, dist, tx, ty, tz, extra]; a key equal to its neighbour is a hold
function interpKeys(keys, p) {
  if (p <= keys[0].p) return keys[0].v.slice();
  const L = keys.length - 1;
  if (p >= keys[L].p) return keys[L].v.slice();
  let i = 0; while (keys[i + 1].p <= p) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(L, i + 2)];
  const h = k2.p - k1.p, t = (p - k1.p) / h, t2 = t * t, t3 = t2 * t;
  const same = (a, b) => a.v.every((x, j) => Math.abs(x - b.v[j]) < 1e-6);
  return k1.v.map((v1, j) => {
    const v2 = k2.v[j];
    const m1 = (k0 === k1 || same(k0, k1)) ? 0 : (v2 - k0.v[j]) / (k2.p - k0.p) * h;
    const m2 = (k3 === k2 || same(k2, k3)) ? 0 : (k3.v[j] - v1) / (k3.p - k1.p) * h;
    return (2 * t3 - 3 * t2 + 1) * v1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * v2 + (t3 - t2) * m2;
  });
}
// one component, without overshoot (monotone cubic): the eye height, so the camera comes down to the street and stays
// above it (interpolating the angle and the distance took it up to 3 m under the ground between two street views)
function interpMono(keys, p, get) {
  const L = keys.length - 1;
  if (p <= keys[0].p) return get(keys[0]);
  if (p >= keys[L].p) return get(keys[L]);
  let i = 0; while (keys[i + 1].p <= p) i++;
  const sl = (j) => (j < 0 || j >= L ? 0 : (get(keys[j + 1]) - get(keys[j])) / (keys[j + 1].p - keys[j].p));
  const tan = (j) => { const a = sl(j - 1), b = sl(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = keys[i + 1].p - keys[i].p, t = (p - keys[i].p) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * get(keys[i]) + (t3 - 2 * t2 + t) * tan(i) * h + (-2 * t3 + 3 * t2) * get(keys[i + 1]) + (t3 - t2) * tan(i + 1) * h;
}
function poseCamera(cam, v) {
  const [az, polar, dist, tx, ty, tz] = v;
  cam.position.set(tx + dist * Math.sin(polar) * Math.sin(az), ty + dist * Math.cos(polar), tz + dist * Math.sin(polar) * Math.cos(az));
  cam.up.set(0, 1, 0);
  if (polar < 0.05) cam.up.set(-Math.sin(az), 0, -Math.cos(az));
  cam.lookAt(tx, ty, tz);
  cam.updateMatrixWorld(true);
}

export function createHero(canvas, { onProgress, onReady } = {}) {
  const FOV = 32, SHOW = 0.655;                   // the lens (landscape); where the building stands finished
  const WARM_AT = 0.9;                            // loader: download up to 90 %, then the warm-up
  const Q = new URLSearchParams(location.search);
  // a phone / small tablet: a lighter shadow map and a governor that steps in sooner (the render is the same)
  const PHONE = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 820;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  let PR = Math.min(devicePixelRatio, Q.has('lq') ? 1 : 1.5);
  renderer.setPixelRatio(PR);
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x0b0b0b, 1);

  const scene = new THREE.Scene();
  const root = new THREE.Group();                 // everything — flipped about y = 0 for mirror reflections
  scene.add(root);
  scene.fog = new THREE.Fog(0x0b0b0b, 150, 450);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envStudio = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envStudio;
  let envRT = null, envSig = '', envAt = -1;

  const skyU = { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uBot: { value: new THREE.Color() },
    uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uSunAmt: { value: 0 }, uFlash: { value: 0 },
    uCloud: { value: 0 }, uCloudCol: { value: new THREE.Color() }, uCloudShade: { value: new THREE.Color() }, uTime: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24),
    new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false }));
  sky.renderOrder = -1; sky.frustumCulled = false;
  root.add(sky);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 4000);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x1a1a1a, 0.55);
  const sun = new THREE.DirectionalLight(0xfff1e0, 2.8);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(PHONE ? 2048 : 4096); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
  root.add(hemi, sun, sun.target);

  // ---------------------------------------------------------------- post: HDR composer
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.updateGtaoMaterial({ radius: 1.8, distanceExponent: 1.5, thickness: 1.6, scale: 1.1, samples: 12, distanceFallOff: 1.0, screenSpaceRadius: false });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.55, 0.95);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(gtao); composer.addPass(bloom); composer.addPass(new OutputPass());
  const mirrorRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  const RES = new THREE.Vector2(1, 1);

  // shared uniforms for every building material
  const U = {
    uCut: { value: 1e4 }, uPoche: { value: 1.4 }, uGlow: { value: 1 }, uMatH: { value: -50 },
    uClay: { value: INK.clone() }, uNight: { value: 0 }, uWipe: { value: 0 }, uWinI: { value: 0 },
    uFloorH: { value: 3.8 }, uL0: { value: 4 }, uBrick: { value: BRICK.clone() }, uBrickHot: { value: BRICK.clone() },
    uMirror: { value: mirrorRT.texture }, uRes: { value: RES }, uWet: { value: 0 }, uTime: { value: 0 },
  };
  const cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4);   // the section cut (building only)
  const mclip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4); // context: clipped only in the mirror pass

  function buildingMaterial(col, { glass, kind, rough = 0.85 }) {
    const m = new THREE.MeshStandardMaterial({
      color: glass ? GLASS.clone() : col.clone(), roughness: glass ? 0.04 : rough, metalness: glass ? 0.7 : kind === 'metal' ? 0.55 : 0,
      transparent: glass, opacity: glass ? 0.86 : 1, side: THREE.DoubleSide, clippingPlanes: [cut], clipShadows: true,
      envMapIntensity: glass ? 1.35 : kind === 'metal' ? 1.2 : 1,
    });
    m.defines = {};
    if (glass) m.defines.IS_GLASS = '';
    if (kind === 'stone') m.defines.IS_STONE = '';
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vWP; uniform float uCut, uPoche, uGlow, uMatH, uNight, uWipe, uWinI, uFloorH, uL0; uniform vec3 uClay, uBrick, uBrickHot;
          ${NOISE}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float mReal = 1.0 - smoothstep(uMatH - 0.2, uMatH + 0.2, vWP.y);
          float fl = (vWP.y - uL0) / uFloorH;
          float hsh = fract(sin(dot(floor(vWP.xz / 2.3) + floor(fl) * vec2(7.13, 3.71), vec2(12.9898, 78.233))) * 43758.5453);
          float nA = vn(vWP * 1.3), nB = vn(vWP * 6.1);
          #ifdef IS_GLASS
            float lit = step(0.52, hsh) * mReal * uNight * step(-0.98, fl);
            diffuseColor.rgb = mix(uClay * 0.92, diffuseColor.rgb, mReal);
            diffuseColor.a = mix(0.38, mix(diffuseColor.a, 0.97, lit), mReal);
          #else
            vec3 real = diffuseColor.rgb * (1.0 + (nA - 0.5) * 0.045 + (nB - 0.5) * 0.03);
            #ifdef IS_STONE
              real *= 0.8 + 0.4 * vn(vWP * 29.0) * vn(vWP * 7.0 + 3.0);
            #endif
            real *= 0.82 + 0.18 * smoothstep(0.0, 2.4, vWP.y);
            diffuseColor.rgb = mix(uClay, real, mReal);
          #endif`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(0.85, clamp(roughnessFactor * (0.85 + 0.3 * nB), 0.02, 1.0), mReal);`)
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
          metalnessFactor *= mReal;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          #ifdef IS_GLASS
            vec3 wc = mix(${v3s(WARM)}, ${v3s(COOL)}, step(0.84, fract(hsh * 13.7)));
            totalEmissiveRadiance = wc * lit * (0.4 + 0.6 * hsh) * (0.6 + 0.55 * smoothstep(0.15, 0.95, fract(fl))) * uWinI;
          #endif`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
          if (!gl_FrontFacing) { float nc = smoothstep(uCut - uPoche, uCut - 0.04, vWP.y); gl_FragColor.rgb = mix(gl_FragColor.rgb, uBrick, nc); }
          float glow = (1.0 - smoothstep(0.0, 0.3, uCut - vWP.y)) * uGlow;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uBrickHot, glow * 0.85);
          float wipe = (1.0 - smoothstep(0.0, 0.32, abs(vWP.y - uMatH))) * uWipe;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uBrickHot, wipe * 0.9);
          if (any(isnan(gl_FragColor.rgb)) || any(isinf(gl_FragColor.rgb))) gl_FragColor.rgb = vec3(0.0);`);
    };
    return m;
  }

  // flat context (streets, plot, ground): standard material + mirror reflection when wet
  function wetMaterial(params) {
    const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, clippingPlanes: [mclip], ...params });
    m.defines = { IS_WET: '' };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uMirror: U.uMirror, uRes: U.uRes, uWet: U.uWet, uTime: U.uTime });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vWP; uniform sampler2D uMirror; uniform vec2 uRes; uniform float uWet, uTime; ${NOISE}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          diffuseColor.rgb *= 0.9 + 0.2 * vn(vec3(vWP.xz * 0.7, 1.0)) * (0.7 + 0.3 * vn(vec3(vWP.xz * 9.0, 2.0)));`)
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
          if (uWet > 0.001) {
            float pud = smoothstep(0.45, 0.62, vn(vec3(vWP.xz * 0.12, 0.0)) * 0.72 + vn(vec3(vWP.xz * 0.9, 3.0)) * 0.28);
            vec2 rip = vec2(vn(vec3(vWP.xz * 2.6, uTime * 1.9)), vn(vec3(vWP.xz * 2.6 + 7.0, uTime * 1.9))) - 0.5;
            vec2 suv = gl_FragCoord.xy / uRes + rip * mix(0.014, 0.004, pud);
            vec3 refl = texture2D(uMirror, vec2(1.0 - suv.x, suv.y)).rgb;
            if (any(isnan(refl)) || any(isinf(refl))) refl = vec3(0.0);
            float fr = 0.04 + 0.96 * pow(1.0 - clamp(normalize(cameraPosition - vWP).y, 0.0, 1.0), 5.0);
            float k = uWet * mix(0.3, 1.0, pud) * mix(0.3, 1.0, fr);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, refl, clamp(k, 0.0, 0.92));
          }`);
    };
    return m;
  }

  // ---------------------------------------------------------------- model state (rebuilt by load)
  let S = null, loaded = false, loading = null, token = 0;
  const cache = {};
  const lineGeo = (polys, y) => {
    const a = [];
    for (const pl of polys) for (let i = 0; i < pl.length - 1; i++) a.push(pl[i][0], y, pl[i][1], pl[i + 1][0], y, pl[i + 1][1]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); return g;
  };
  const circle = (x, z, r, n = 28) => Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos(i / n * 6.2832), z + r * Math.sin(i / n * 6.2832)]);
  const rect = ([x, z, L, W, a]) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([sx, sz]) => {
    const u = sx * L / 2, v = sz * W / 2; return [x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a)];
  });

  // occupancy raster of flat meshes (streets): blocked(x, z) for placing trees / blocks
  function raster(meshes, cell = 2) {
    const bb = new THREE.Box3(); meshes.forEach((m) => bb.expandByObject(m));
    if (bb.isEmpty()) return () => false;
    const nx = Math.ceil((bb.max.x - bb.min.x) / cell) + 1, nz = Math.ceil((bb.max.z - bb.min.z) / cell) + 1;
    const grid = new Uint8Array(nx * nz);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (const m of meshes) {
      const pos = m.geometry.attributes.position, idx = m.geometry.index;
      const n = idx ? idx.count : pos.count;
      for (let i = 0; i < n; i += 3) {
        const ia = idx ? idx.getX(i) : i, ib = idx ? idx.getX(i + 1) : i + 1, ic = idx ? idx.getX(i + 2) : i + 2;
        a.fromBufferAttribute(pos, ia); b.fromBufferAttribute(pos, ib); c.fromBufferAttribute(pos, ic);
        const x0 = Math.floor((Math.min(a.x, b.x, c.x) - bb.min.x) / cell), x1 = Math.floor((Math.max(a.x, b.x, c.x) - bb.min.x) / cell);
        const z0 = Math.floor((Math.min(a.z, b.z, c.z) - bb.min.z) / cell), z1 = Math.floor((Math.max(a.z, b.z, c.z) - bb.min.z) / cell);
        for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
          const px = bb.min.x + (ix + 0.5) * cell, pz = bb.min.z + (iz + 0.5) * cell;
          const d1 = (px - b.x) * (a.z - b.z) - (a.x - b.x) * (pz - b.z), d2 = (px - c.x) * (b.z - c.z) - (b.x - c.x) * (pz - c.z), d3 = (px - a.x) * (c.z - a.z) - (c.x - a.x) * (pz - a.z);
          if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) grid[ix * nz + iz] = 1;
        }
      }
    }
    return (x, z) => {
      const ix = Math.floor((x - bb.min.x) / cell), iz = Math.floor((z - bb.min.z) / cell);
      return ix >= 0 && iz >= 0 && ix < nx && iz < nz && grid[ix * nz + iz] === 1;
    };
  }

  function makeRain() {
    const n = 9000, seed = new Float32Array(n * 8);
    for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); seed.set([x, y, z, 0, x, y, z, 1], i * 8); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 6), 3));
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 4));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uOrigin: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(80, 70, 80) }, uAmt: { value: 0 } },
      vertexShader: `uniform float uTime; uniform vec3 uOrigin, uBox; attribute vec4 aSeed;
        void main(){ vec3 p = uOrigin + (aSeed.xyz - 0.5) * uBox;
          p.y = mod(aSeed.y * uBox.y - uTime * 17.0, uBox.y);
          if (aSeed.w > 0.5) p += vec3(-0.9, 17.0, 0.4) * 0.05;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float uAmt; void main(){ gl_FragColor = vec4(vec3(0.7, 0.77, 0.86), 0.2 * uAmt); }`,
    });
    const r = new THREE.LineSegments(g, m); r.frustumCulled = false; r.visible = false;
    return r;
  }
  const rain = makeRain(); root.add(rain);

  // ---------------------------------------------------------------- procedural surroundings
  // city blocks with windows (lit at night), rooftop clutter and street trees; never between the building and the camera
  function makeCity(cfg, avoid, opt = {}) {
    let seed = cfg.seed; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const blocks = [], roofs = [], trees = [];
    const st = cfg.step, ext = opt.ext || [-320, 320, -360, 170];
    for (let gx = ext[0]; gx <= ext[1]; gx += st) for (let gz = ext[2]; gz <= ext[3]; gz += st) {
      const x = gx + (rnd() - 0.5) * st * 0.22, z = gz + (rnd() - 0.5) * st * 0.22;
      const w = st * (0.52 + rnd() * 0.3), d = st * (0.52 + rnd() * 0.3);
      if (avoid(x, z, Math.max(w, d) * 0.62)) { rnd(); rnd(); continue; }
      const tall = rnd() < cfg.tall;
      const h = tall ? cfg.h[1] * 1.2 + rnd() * cfg.h[1] : cfg.h[0] + rnd() * (cfg.h[1] - cfg.h[0]);
      blocks.push([x, z, w, d, h, rnd()]);
      const nr = Math.floor(rnd() * 3.2);
      for (let k = 0; k < nr; k++) roofs.push([x + (rnd() - 0.5) * w * 0.6, z + (rnd() - 0.5) * d * 0.6, 1.2 + rnd() * 2.4, 1 + rnd() * 2, h, 0.8 + rnd() * 1.8]);
      if (rnd() < cfg.trees) for (let t = -w / 2 + 2; t < w / 2; t += 6.5 + rnd() * 2) {
        const tx = x + t, tz = z + d / 2 + 2.6;
        if (rnd() < 0.85 && !avoid(tx, tz, 2)) trees.push([tx, tz, 0.75 + rnd() * 0.55, rnd()]);
      }
    }
    const grp = new THREE.Group();
    // blocks
    const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
    const aRnd = new Float32Array(blocks.length);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uNight = U.uNight; s.uniforms.uWinI = U.uWinI;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRnd; varying vec3 vCW; varying vec3 vCN; varying float vR; varying float vTop;')
        .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
          vCW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
          vCN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
          vR = aRnd; vTop = instanceMatrix[3].y + length(instanceMatrix[1].xyz);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCW; varying vec3 vCN; varying float vR; varying float vTop; uniform float uNight, uWinI;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 an = abs(vCN);
          float along = an.x > 0.5 ? vCW.z : vCW.x;
          float fh = mix(3.0, 3.4, vR), sp = mix(2.5, 3.7, fract(vR * 7.31));
          vec2 g2 = vec2(along / sp, (vCW.y - 0.5) / fh), cell = fract(g2), fw = max(fwidth(g2), vec2(1e-4));
          float far = smoothstep(0.18, 0.45, max(fw.x, fw.y));
          float wall = step(an.y, 0.5);
          float wx = smoothstep(0.24 - fw.x, 0.24 + fw.x, cell.x) * (1.0 - smoothstep(0.76 - fw.x, 0.76 + fw.x, cell.x));
          float wy = smoothstep(0.3 - fw.y, 0.3 + fw.y, cell.y) * (1.0 - smoothstep(0.84 - fw.y, 0.84 + fw.y, cell.y));
          float win = mix(wx * wy, 0.28, far) * wall * step(2.6, vCW.y) * step(vCW.y, vTop - 1.2) * step(0.06, vR);
          float wh = fract(sin(dot(floor(g2) + vR * 91.0, vec2(12.9898, 78.233))) * 43758.5453);
          float slab = (1.0 - smoothstep(0.07 - fw.y, 0.07 + fw.y, cell.y)) * wall * (1.0 - far);
          diffuseColor.rgb *= (1.0 - 0.07 * slab) * mix(1.0, 0.8, step(0.5, an.y)) * (0.94 + 0.12 * fract(vR * 31.7) * step(0.5, an.x));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.055, 0.06), win * 0.92);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, 0.07, win);`)
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
          metalnessFactor = mix(metalnessFactor, 0.9, win);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          vec3 wcol = mix(${v3s(WARM)}, ${v3s(COOL)}, step(0.8, fract(wh * 7.7)));
          float on = mix(step(0.72, wh) * (0.3 + 0.7 * fract(wh * 3.1)), 0.16, far);
          totalEmissiveRadiance = wcol * win * on * uNight * 0.7 * uWinI;`);
    };
    const m = new THREE.InstancedMesh(geo, mat, blocks.length);
    const tmp = new THREE.Object3D(), col = new THREE.Color();
    const tones = opt.tones || [0xd8d2c6, 0xcac4b8, 0xe2ddd3, 0xbcb7ad, 0xaea99f, 0xb09a8a, 0xd2c6b0, 0x9f968b];
    blocks.forEach(([x, z, w, d, h, r], i) => {
      tmp.position.set(x, 0, z); tmp.rotation.set(0, 0, 0); tmp.scale.set(w, h, d); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix);
      m.setColorAt(i, col.set(tones[Math.floor(r * tones.length)]));
      aRnd[i] = r;
    });
    geo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(aRnd, 1));
    m.castShadow = m.receiveShadow = true;
    grp.add(m);
    // rooftop clutter (water tanks, plant rooms)
    if (roofs.length) {
      const rg = new THREE.BoxGeometry(1, 1, 1); rg.translate(0, 0.5, 0);
      const rm = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ color: 0x9d9a94, roughness: 0.8 }), roofs.length);
      roofs.forEach(([x, z, w, d, h, hh], i) => { tmp.position.set(x, h, z); tmp.scale.set(w, hh, d); tmp.updateMatrix(); rm.setMatrixAt(i, tmp.matrix); });
      rm.castShadow = true; grp.add(rm);
    }
    if (trees.length) grp.add(makeTrees(trees));
    return grp;
  }

  // broadleaf street trees (plane trees): lumpy canopy + trunk, instanced
  function makeTrees(list) {
    const cg = new THREE.IcosahedronGeometry(1, 2);
    const p = cg.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = 1 + 0.22 * Math.sin(v.x * 4.1 + v.y * 2.3) * Math.cos(v.z * 3.7 - v.y * 1.9) + 0.1 * Math.sin(v.x * 9 + v.z * 7);
      v.multiplyScalar(n); v.y *= 0.82; p.setXYZ(i, v.x, v.y, v.z);
    }
    cg.computeVertexNormals();
    const tg = new THREE.CylinderGeometry(0.12, 0.2, 1, 6); tg.translate(0, 0.5, 0);
    const canopy = new THREE.InstancedMesh(cg, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), list.length);
    const trunk = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.9 }), list.length);
    const tmp = new THREE.Object3D(), col = new THREE.Color();
    const greens = [0x4c5e34, 0x5a6b3b, 0x435530, 0x6a7443];
    list.forEach(([x, z, s, r], i) => {
      const H = 3.2 * s + 1.5;
      tmp.position.set(x, 0, z); tmp.rotation.set(0, r * 6.28, 0); tmp.scale.set(1, H, 1); tmp.updateMatrix(); trunk.setMatrixAt(i, tmp.matrix);
      tmp.position.set(x, H + 1.6 * s, z); tmp.scale.setScalar(2.6 * s); tmp.scale.y = 2.3 * s; tmp.updateMatrix(); canopy.setMatrixAt(i, tmp.matrix);
      canopy.setColorAt(i, col.set(greens[Math.floor(r * 4) % 4]));
    });
    canopy.castShadow = trunk.castShadow = true; canopy.receiveShadow = true;
    const g = new THREE.Group(); g.add(trunk, canopy); return g;
  }

  // palms for the seaside: curved trunk + drooping fronds, instanced
  function makePalms(list) {
    const fronds = [];
    for (let i = 0; i < 11; i++) {
      const f = new THREE.PlaneGeometry(1, 1, 8, 2), p = f.attributes.position;
      const L = 3.6 + (i % 3) * 0.5, up = i < 3;
      for (let k = 0; k < p.count; k++) {
        const u = p.getX(k) + 0.5, w = p.getY(k);
        const width = Math.sin(Math.min(1, u * 1.15) * Math.PI) * 0.62 * (1 - u * 0.4);
        const droop = up ? u * 0.9 - u * u * 0.6 : 0.35 * u - 1.55 * u * u;
        p.setXYZ(k, u * L, droop * L * 0.5 - Math.abs(w) * 0.25 * width, w * width * 2);
      }
      f.rotateY(i / 11 * Math.PI * 2 + (i % 2) * 0.2);
      fronds.push(f);
    }
    const crownG = mergeGeometries(fronds.map((f) => f.toNonIndexed()));
    crownG.computeVertexNormals();
    const tg = new THREE.CylinderGeometry(0.17, 0.26, 1, 7, 8); tg.translate(0, 0.5, 0);
    const tp = tg.attributes.position;
    for (let k = 0; k < tp.count; k++) { const y = tp.getY(k); tp.setX(k, tp.getX(k) + Math.sin(y * 1.4) * 0.06 * 8 * y * y * 0.12); }
    tg.computeVertexNormals();
    const crown = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide }), list.length);
    const trunk = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ color: 0x7a6a56, roughness: 0.95 }), list.length);
    const tmp = new THREE.Object3D(), col = new THREE.Color(), greens = [0x52703a, 0x5f7a40, 0x4a6534, 0x6b8048];
    list.forEach(([x, z, h, r], i) => {
      const lean = (r - 0.5) * 0.18;
      tmp.position.set(x, 0, z); tmp.rotation.set(lean, r * 6.28, 0); tmp.scale.set(1, h, 1); tmp.updateMatrix(); trunk.setMatrixAt(i, tmp.matrix);
      const top = new THREE.Vector3(0, h, 0).applyEuler(new THREE.Euler(lean, r * 6.28, 0));
      tmp.position.set(x + top.x + 0.06 * h * 0.12 * 8, top.y, z + top.z); tmp.rotation.set(0, r * 9.1, 0); tmp.scale.setScalar(0.85 + r * 0.35); tmp.updateMatrix();
      crown.setMatrixAt(i, tmp.matrix); crown.setColorAt(i, col.set(greens[Math.floor(r * 4) % 4]));
    });
    crown.castShadow = trunk.castShadow = true;
    const g = new THREE.Group(); g.add(trunk, crown); return g;
  }

  // the sea: wave normals, mirror reflection (planar), shore gradient + foam, sun glint
  function makeSea(seaZ) {
    const uni = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uDeep: { value: new THREE.Color(0x0d3c55) }, uShallow: { value: new THREE.Color(0x2c9aa8) }, uLight: { value: 1 },
      uSeaZ: { value: seaZ }, uUseMirror: { value: 0 }, uReal: { value: 0 }, uGhost: { value: GHOST.clone() },
    }]);
    Object.assign(uni, { uMirror: U.uMirror, uRes: U.uRes, uTime: U.uTime, uSun: skyU.uSun, uSunCol: skyU.uSunCol, uSunAmt: skyU.uSunAmt, uHor: skyU.uHor, uTop: skyU.uTop });
    const m = new THREE.ShaderMaterial({
      uniforms: uni, fog: true,
      vertexShader: `#include <common>
        #include <fog_pars_vertex>
        varying vec3 vWP;
        void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `#include <common>
        #include <fog_pars_fragment>
        uniform vec3 uDeep, uShallow, uSun, uSunCol, uHor, uTop, uGhost; uniform float uLight, uSeaZ, uUseMirror, uReal, uSunAmt, uTime;
        uniform sampler2D uMirror; uniform vec2 uRes; varying vec3 vWP;
        vec3 waveN(vec2 p){
          vec2 g = vec2(0.0);
          #define WV(dx, dz, f, a, s) { vec2 d = normalize(vec2(dx, dz)); g += d * f * a * cos(dot(d, p) * f + uTime * s); }
          WV(1.0, 0.3, 0.13, 0.32, 0.8) WV(-0.4, 1.0, 0.22, 0.16, 1.2) WV(0.7, -0.6, 0.39, 0.08, 1.6)
          WV(0.2, 0.9, 0.73, 0.04, 2.2) WV(-0.8, -0.3, 1.37, 0.022, 3.0) WV(0.5, 0.5, 2.6, 0.011, 4.1) WV(-0.3, 0.8, 4.9, 0.006, 5.3)
          return normalize(vec3(-g.x, 1.0, -g.y));
        }
        void main(){
          vec3 V = normalize(cameraPosition - vWP);
          float dist = length(cameraPosition - vWP);
          vec3 N = normalize(mix(waveN(vWP.xz), vec3(0.0, 1.0, 0.0), smoothstep(150.0, 900.0, dist) * 0.7));
          float fr = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
          vec3 R = reflect(-V, N);
          vec3 refl = mix(mix(uHor, uTop, pow(max(R.y, 0.0), 0.5)), texture2D(uMirror, vec2(1.0 - gl_FragCoord.x / uRes.x, gl_FragCoord.y / uRes.y) + N.xz * 0.035).rgb, uUseMirror);
          float shore = clamp((uSeaZ - vWP.z) / 90.0, 0.0, 1.0);
          vec3 body = mix(uShallow, uDeep, sqrt(shore)) * uLight;
          vec3 c = mix(body, refl, clamp(fr * 1.15, 0.0, 1.0));
          vec3 H = normalize(V + normalize(uSun));
          c += uSunCol * (pow(max(dot(N, H), 0.0), 600.0) * 5.0 + pow(max(dot(N, H), 0.0), 60.0) * 0.12) * uSunAmt;
          float foam = (1.0 - smoothstep(0.0, 4.0, uSeaZ - vWP.z + sin(vWP.x * 0.21 + uTime * 0.9) * 0.9)) * (0.55 + 0.45 * sin(vWP.x * 0.9 + uTime * 1.3));
          c = mix(c, vec3(0.9, 0.92, 0.93) * (0.25 + 0.75 * uLight), clamp(foam, 0.0, 1.0) * 0.7);
          if (any(isnan(c)) || any(isinf(c))) c = body;
          c = mix(uGhost, c, uReal);
          #ifndef USE_FOG
            float fogNear = 1e5, fogFar = 2e5, vFogDepth = 0.0; vec3 fogColor = uHor;
          #endif
          float sg = max(dot(normalize(vec3(-V.x, 0.0, -V.z)), normalize(uSun)), 0.0);
          vec3 hz = fogColor + uSunCol * (pow(sg, 12.0) * 0.35 + pow(sg, 3.0) * 0.12) * uSunAmt;
          gl_FragColor = vec4(mix(c, hz, smoothstep(fogNear, fogFar, vFogDepth)), 1.0);
        }`,
    });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 4500), m);
    sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.0, seaZ - 2250);
    return sea;
  }

  // ---------------------------------------------------------------- build a model
  // the geometry goes (that is the memory); the materials are NOT disposed: disposing releases their compiled
  // programs, and the next model — or this one again — would compile them all anew mid-page (0.4–0.9 s of frozen
  // frames when a visitor switches buildings). Kept, a new world's identical materials reuse them; the material
  // objects themselves are collected, only the programs (a few kB each, ~50 for all three models) stay.
  function disposeWorld() {
    if (!S) return;
    const geos = new Set();
    S.W.traverse((o) => { if (o.geometry) geos.add(o.geometry); });
    geos.forEach((g) => g.dispose());
    root.remove(S.W);
    S = null;
  }

  // positions come quantised (KHR_mesh_quantization: int16 + the scale in the node, see hero_prep.py): to float
  // here, before the node matrix is baked in (applyMatrix4 on int16 would clamp)
  function plainGeo(g) {
    const a = g.attributes.position;
    if (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute) return g.clone();
    const f = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(f, 3));
    if (g.index) out.setIndex(new THREE.BufferAttribute(g.index.array.slice(), 1));
    return out;
  }
  // draws nothing; used to send the dressing's buffers to the GPU off-screen. A raw shader: its program does
  // not depend on the lights, so the light-less upload scene does not compile a new one
  const UPLOAD = new THREE.RawShaderMaterial({
    vertexShader: 'attribute vec3 position; uniform mat4 modelViewMatrix, projectionMatrix; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'precision mediump float; void main(){ gl_FragColor = vec4(0.0); }',
    colorWrite: false, depthWrite: false,
  });

  function buildWorld(slug, gltf, pl) {
    const M = MODELS[slug] || MODELS['parastar-tower'];
    const W = new THREE.Group();
    const st = { slug, M, W, plan: pl, levels: pl.levels, N: pl.levels.length + 1, bands: [], ctxMats: [], wetMeshes: [], ctxGroup: new THREE.Group(),
      lifeGroup: new THREE.Group(), lamps: [], uplights: [], center: new THREE.Vector3(), H: 30, R: 30, Wd: 30, extras: new THREE.Group() };
    for (let k = 0; k < st.N; k++) { const gr = new THREE.Group(); gr.visible = false; st.bands.push(gr); W.add(gr); }
    W.add(st.ctxGroup, st.lifeGroup, st.extras);
    const matKey = Object.fromEntries(Object.entries(M.mat || {}).map(([k, v]) => [sanit(k), v]));
    const ctxKey = Object.fromEntries(Object.entries(M.ctx || {}).map(([k, v]) => [sanit(k), v]));
    gltf.scene.updateMatrixWorld(true);
    const srcMeshes = []; gltf.scene.traverse((o) => { if (o.isMesh) srcMeshes.push(o); });
    const streets = [];
    // one glTF mesh → the world (also called later for the dressing, see loadDress)
    st.addSrc = (src) => {
      const geo = plainGeo(src.geometry).applyMatrix4(src.matrixWorld);
      if (!geo.attributes.normal) geo.computeVertexNormals();
      const nrm = geo.attributes.normal.array;
      for (let i = 0; i < nrm.length; i += 3) {
        const l = Math.hypot(nrm[i], nrm[i + 1], nrm[i + 2]);
        if (!(l > 1e-6)) { nrm[i] = 0; nrm[i + 1] = 1; nrm[i + 2] = 0; } else if (Math.abs(l - 1) > 1e-3) { nrm[i] /= l; nrm[i + 1] /= l; nrm[i + 2] /= l; }
      }
      const name = src.name || src.parent?.name || '';
      const sm = src.material, real = sm.color ? sm.color.clone() : C(0xffffff);
      const glass = sm.transparent || /glass|shishe|window|mirror|lampu/i.test(name);
      const bm = name.match(/^B(\d\d)\|/);
      let o;
      if (bm) {
        const lay = name.split('|')[1];
        const spec = matKey[lay];
        o = new THREE.Mesh(geo, buildingMaterial(spec && !glass ? C(spec[0]) : real, { glass, kind: spec?.[2], rough: spec?.[1] }));
        st.bands[+bm[1]].add(o);
      } else if (name.startsWith('S|')) {
        o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: real, roughness: 0.7, metalness: sm.metalness || 0, transparent: sm.transparent, opacity: sm.opacity, side: THREE.DoubleSide }));
        st.lifeGroup.add(o);
      } else {
        if (M.sea && name.startsWith(M.sea + '|')) { geo.dispose(); return null; }   // replaced by the procedural sea
        geo.computeBoundingBox();
        const bb = geo.boundingBox, flat = bb.max.y - bb.min.y < 0.6;
        const lay = name.replace(/^ctx_(plot_|site_|hood_)?/, '').split('|')[0];
        const pool = M.pool && name.startsWith(M.pool + '|');
        const day = pool ? C(0x3aa6b4) : ctxKey[lay] !== undefined ? C(ctxKey[lay]) : (name.startsWith('ctx_hood_') && M.hood) ? C(M.hood) : real.clone().lerp(C(0x8d8a84), 0.45);
        const m = flat ? wetMaterial({ color: GHOST.clone(), roughness: pool ? 0.05 : 1 }) : new THREE.MeshStandardMaterial({ color: GHOST.clone(), roughness: 1, side: THREE.DoubleSide, clippingPlanes: [mclip] });
        m.userData = { day, night: day.clone().multiplyScalar(pool ? 0.6 : 0.35), rough: pool ? 0.05 : 1 };
        o = new THREE.Mesh(geo, m); st.ctxMats.push(m);
        if (flat) { st.wetMeshes.push(o); m.userData.wet = true; }
        if (/asphalt/i.test(name)) streets.push(o);
        st.ctxGroup.add(o);
      }
      o.name = name; o.castShadow = o.receiveShadow = true;
      return o;
    };
    srcMeshes.forEach(st.addSrc);
    if (pl.dress) {
      // the dressing arrives after the loader: the programs its materials need are compiled now with the rest,
      // on stand-ins of zero area (entourage opaque / transparent, and the material that uploads it)
      const dot = new THREE.BufferGeometry();
      dot.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
      dot.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
      for (const m of [new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide }),
        new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide, transparent: true, opacity: 0.5 }), UPLOAD]) {
        const o = new THREE.Mesh(dot, m); o.frustumCulled = false; o.castShadow = o.receiveShadow = m !== UPLOAD;
        (m === UPLOAD ? st.extras : st.lifeGroup).add(o);
      }
    }
    // building extents from the storeys above ground (band 0 also carries site paving)
    const box = new THREE.Box3();
    st.bands.slice(1).forEach((b) => box.expandByObject(b));
    const size = box.getSize(new THREE.Vector3());
    box.getCenter(st.center); st.box = box.clone(); st.H = box.max.y; st.R = size.length() * 0.5; st.Wd = Math.hypot(size.x, size.z) * 0.92;
    U.uFloorH.value = pl.floor_h || 3.5; U.uL0.value = pl.levels[0];

    // ground: a big plane under the site
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(7000, 7000), wetMaterial({ color: 0x0e0e0e, roughness: 1, side: THREE.FrontSide }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.3; ground.receiveShadow = true;
    const grid = new THREE.GridHelper(600, 200, 0x262626, 0x161616);
    grid.material.transparent = true; grid.position.y = -0.28;
    W.add(ground, grid);
    st.ground = ground; st.grid = grid; st.wetMeshes.push(ground);
    st.groundTint = M.ground ? C(M.ground) : null;

    // the drawn plan, in 3-D: walls at the cut height, site lines on the ground
    st.wallLines = new THREE.LineSegments(lineGeo(pl.walls, pl.plan_y + 0.02), new THREE.LineBasicMaterial({ color: 0xece8e0, transparent: true, opacity: 0 }));
    const site = [...pl.street, ...pl.hood, ...pl.trees.map(([x, z, r]) => circle(x, z, r)), ...pl.cars.map(rect)];
    st.siteLines = new THREE.LineSegments(lineGeo(site, 0.04), new THREE.LineBasicMaterial({ color: 0x8a8780, transparent: true, opacity: 0 }));
    W.add(st.wallLines, st.siteLines);

    // street lamps along the kerb in front of the building
    const b = pl.bbox;
    if (M.lamp) {
      const poleM = new THREE.MeshStandardMaterial({ color: 0x232323, roughness: 0.5, metalness: 0.6 });
      const headM = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: WARM.clone(), emissiveIntensity: 0 });
      const span = Math.max(30, b[2] - b[0] + 30), x0 = (b[0] + b[2]) / 2 - span / 2;
      for (let x = x0 + M.lamp.step / 2; x < x0 + span; x += M.lamp.step) {
        const z = M.lamp.z;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 6.5, 8), poleM); pole.position.set(x, 3.25, z);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.2), poleM); arm.position.set(x, 6.45, z - 0.5);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.7), headM); head.position.set(x, 6.4, z - 1.0);
        const light = new THREE.PointLight(0xffc27a, 0, 30, 2); light.position.set(x, 6.1, z - 1.0);
        pole.castShadow = true;
        st.extras.add(pole, arm, head, light); st.lamps.push(light);
      }
      st.lampHead = headM;
    }
    // facade wash for the night: warm uplights in front of the street facade
    const fz = b[3] + 4, nU = M.up?.n || 2;
    for (let i = 0; i < nU; i++) {
      const fx = lerp(b[0] - 1, b[2] + 1, nU === 1 ? 0.5 : i / (nU - 1));
      const sl = new THREE.SpotLight(0xffd9a8, 0, Math.max(140, st.H * 3), M.up?.angle || 0.45, 0.9, 1.6);
      sl.position.set(fx, 0.4, fz); sl.target.position.set(lerp(fx, st.center.x, 0.4), st.H * 0.62, st.center.z - 2);
      st.extras.add(sl, sl.target); st.uplights.push(sl);
    }

    // surroundings
    const ctxBox = new THREE.Box3(); st.ctxGroup.children.forEach((o) => ctxBox.expandByObject(o));
    if (ctxBox.isEmpty()) ctxBox.copy(box);
    const onStreet = raster(streets, 2);
    const podium = new THREE.Box3(); st.bands[0].children.forEach((o) => podium.expandByObject(o)); podium.union(box);
    const cx = st.center.x, zFront = Math.max(b[3], st.center.z) + 6;
    if (M.world === 'city') {
      const avoid = (x, z, r) =>
        (x + r > ctxBox.min.x - 8 && x - r < ctxBox.max.x + 8 && z + r > ctxBox.min.z - 8 && z - r < ctxBox.max.z + 8) ||
        (z + r > zFront && Math.abs(x - cx) < 175) || onStreet(x, z);
      st.city = makeCity(M.city, avoid);
    } else if (M.world === 'sea') {
      st.sea = makeSea(M.seaZ); st.extras.add(st.sea);
      // sand along the whole coast + a strip of land, low white villas inland on both sides, palms
      const sand = new THREE.Mesh(new THREE.PlaneGeometry(9000, 110), wetMaterial({ color: GHOST.clone(), roughness: 1, side: THREE.FrontSide }));
      sand.rotation.x = -Math.PI / 2; sand.position.set(0, -0.06, M.seaZ + 55); sand.receiveShadow = true;
      sand.material.userData = { day: C(ctxKey.SAHEL || 0xd9c7a4), night: C(ctxKey.SAHEL || 0xd9c7a4).multiplyScalar(0.3), rough: 1, wet: true };
      st.ctxMats.push(sand.material); st.wetMeshes.push(sand); st.extras.add(sand);
      const plot = raster(st.ctxGroup.children.filter((o) => /^ctx_(plot|site)_|JADVAL/.test(o.name)), 3);
      const avoid = (x, z, r) => z - r < M.seaZ + 70 || (x + r > podium.min.x - 30 && x - r < podium.max.x + 30 && z - r < podium.max.z + 30 && z + r > podium.min.z - 30) ||
        (z + r > zFront && Math.abs(x - cx) < 200) || onStreet(x, z) || plot(x, z) ||
        (Math.atan2(x + r - cx, z + r - st.center.z) > -1.15 && x < cx && z > podium.max.z && Math.hypot(x - cx, z - st.center.z) < 430);   // a phone's view
      st.city = makeCity({ seed: 11, step: 17, h: [3.5, 10], tall: 0, trees: 0.35 }, avoid, { ext: [-520, 520, -60, 420], tones: [0xf1eee8, 0xe8e2d6, 0xf4f1ea, 0xd9cfbd, 0xece6da] });
      let s2 = 5; const rnd = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
      const palms = [];
      const pb = box.clone().expandByScalar(3);
      for (let i = 0; i < 2600 && palms.length < 170; i++) {
        const x = cx + (rnd() - 0.5) * 300, z = M.seaZ + 6 + rnd() * 190;
        const inPod = x > podium.min.x - 2 && x < podium.max.x + 2 && z > podium.min.z - 2 && z < podium.max.z + 2;
        if (inPod || (x > pb.min.x && x < pb.max.x && z > pb.min.z && z < pb.max.z) || onStreet(x, z)) continue;
        const front = z > podium.max.z + 4 && Math.abs(x - cx) < 70;
        if (front && rnd() > 0.25) continue;
        palms.push([x, z, 6 + rnd() * 6, rnd()]);
      }
      st.palms = makePalms(palms); st.extras.add(st.palms);
    }
    if (st.city) { st.city.visible = false; W.add(st.city); }
    for (const m of st.ctxMats) m.userData.rough = m.userData.rough ?? 1;

    const sc = sun.shadow.camera, ext = Math.max(st.R * 1.6, 40);
    sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.near = 1; sc.far = st.R * 9 + 200; sc.updateProjectionMatrix();
    root.add(W);
    return st;
  }

  function buildKeys() {
    if (!S) return;
    const M = S.M.cam, fl = M.flip ? -1 : 1, land = camera.aspect >= 1;
    // a tall screen sees only half as much across: a wider lens there, so the camera need not go twice as far away
    camera.fov = FOV + (land ? 0 : 15 * clamp01((1 - camera.aspect) / 0.54));
    const b = S.plan.bbox, tn = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), tn0 = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const mg = Math.max(4.5, 0.32 * Math.max(b[2] - b[0], b[3] - b[1]));
    const x0 = b[0] - mg, x1 = b[2] + mg, z0 = b[1] - mg, z1 = b[3] + mg * (M.flip ? 1.0 : 1.4);
    const ex = x1 - x0, ez = z1 - z0;
    // portrait (phones): the page's read-outs take a band at the top and the bottom (--frame-t / -b on the pin,
    // px): the drawing fits between them, and every view is centred between them (a lens shift).
    // landscape, mid-size screens: the stage list takes the right side (--frame-r): everything shifts left
    const fT = land ? 0 : frameT, fB = land ? 0 : frameB, fR = land ? Math.min(frameR, 0.3 * w) : 0, hA = Math.max(0.4 * h, h - fT - fB);
    if (fT || fB || fR) camera.setViewOffset(w, h, fR / 2, (fB - fT) / 2, w, h); else camera.clearViewOffset();
    const pcx = (x0 + x1) / 2, pcz = (z0 + z1) / 2 + (land ? 0.07 * ez * fl : 0);   // keep the drawing clear of the stage list
    const az0 = land ? -Math.PI / 2 * fl : 0;          // landscape: street on the right (left when flipped) · portrait: street at the bottom
    const along = land ? ez : ex, across = land ? ex : ez;
    const PLAN_D = Math.max(along / 2 / (tn * (w - fR) / h), across / 2 / (tn * hA / h)) * 1.14 + S.plan.plan_y;
    const cx = S.center.x, cz = S.center.z, H = S.H;
    // a key: [azimuth, polar, distance, target x y z, extra]. extra = how much farther the camera stands than on a desk:
    // the fog is laid out for the desk's distances and moves back by it (frame()). Without it a phone, twice as far away,
    // saw the low buildings through the whole fog: black in the studio light, washed out by day (the user's iPhone, 2026-12-22)
    const k0 = [az0, 0.0005, PLAN_D, pcx, 0, pcz, land ? 0 : Math.max(0, PLAN_D - S.R * 2)];
    S.planKey = k0;
    const tiltD = Math.max(S.R * M.tilt[2], 36);
    const fit = Math.max(H * 0.56 / tn0, S.Wd * 0.5 / (tn0 * Math.min(Math.max(camera.aspect, 1), 1.6)) * 1.05);
    let tilt, rise, show, street;
    if (land) {
      tilt = [M.tilt[0] * fl, M.tilt[1], tiltD, cx, Math.min(5, H * 0.2), cz, 0];
      rise = [M.rise[0] * fl, M.rise[1], fit * M.rise[2], cx, H * 0.48, cz, 0];
      show = [M.show[0] * fl, M.show[1], fit * M.show[2], cx, H * 0.5, cz, 0];
      // eye-level (or drone) views: choose the polar angle that puts the camera camY metres above the ground
      street = M.street.map(([az, f, camY, tyF = 0.5]) => { const d = fit * f, ty = H * tyF; return [az * fl, Math.acos(THREE.MathUtils.clamp((camY - ty) / d, -0.99, 0.99)), d, cx, ty, cz + 2, 0]; });
    } else {
      // portrait: the building as large as the free band takes it. Each view is framed on the box as it is seen from
      // there (not on a formula for its width): target and distance are stepped until its outline fills the band
      const P = { ...M, ...(M.port || {}) };
      const c = [], bx = S.box, X = tn * camera.aspect * 0.87, Y = tn * hA / h * 0.94;
      for (let i = 0; i < 8; i++) c.push([i & 1 ? bx.max.x : bx.min.x, i & 2 ? bx.max.y : 0, i & 4 ? bx.max.z : bx.min.z]);
      const frameOn = (az, polar, camY, ref, k = 1, top = bx.max.y) => {
        for (let i = 0; i < 8; i++) c[i][1] = i & 2 ? top : 0;
        let d = S.R * 4, T = [cx, H * 0.5, cz], po = polar;
        for (let n = 0; n < 24; n++) {
          if (camY !== undefined) po = Math.acos(THREE.MathUtils.clamp((camY - T[1]) / d, -0.99, 0.99));
          const sp = Math.sin(po), cp = Math.cos(po), sa = Math.sin(az), ca = Math.cos(az);
          const f = [sp * sa, cp, sp * ca], r = [ca, 0, -sa], u = [-cp * sa, sp, -cp * ca];     // towards the camera, right, up
          let l = 9, rr = -9, bt = 9, tp = -9;
          for (const q of c) {
            const e = [q[0] - T[0], q[1] - T[1], q[2] - T[2]], dot = (m) => e[0] * m[0] + e[1] * m[1] + e[2] * m[2];
            const z = Math.max(d - dot(f), d * 0.12), px = dot(r) / z, py = dot(u) / z;
            l = Math.min(l, px); rr = Math.max(rr, px); bt = Math.min(bt, py); tp = Math.max(tp, py);
          }
          const mx = (l + rr) / 2 * d, my = (bt + tp) / 2 * d;
          T = [T[0] + r[0] * mx + u[0] * my, T[1] + u[1] * my, T[2] + r[2] * mx + u[2] * my];
          d *= lerp(1, Math.max((rr - l) / 2 / X, (tp - bt) / 2 / Y), 0.8);
        }
        d *= k;
        if (camY !== undefined) po = Math.acos(THREE.MathUtils.clamp((camY - T[1]) / d, -0.99, 0.99));
        return [az, po, d, ...T, d - ref];
      };
      tilt = frameOn(P.tilt[0] * fl, P.tilt[1], undefined, tiltD, 1 / (P.fill || 1), S.levels[1]);   // (only the ground floor stands yet)
      rise = frameOn(P.rise[0] * fl, P.rise[1], undefined, fit * M.rise[2], 1.08 / (P.fill || 1));
      show = frameOn(P.show[0] * fl, P.show[1], undefined, fit * M.show[2], 1.03 / (P.fill || 1));
      street = P.street.map(([az, fill, camY], i) => frameOn(az * fl, 0, camY, fit * M.street[i][1], M.port ? 1 / fill : [1.05, 1.02, 1][i]));
    }
    S.keys = [
      { p: 0, v: k0 }, { p: TL.tilt[0], v: k0 }, { p: TL.tilt[1], v: tilt }, { p: TL.floors[1], v: rise },
      { p: SHOW, v: show }, { p: 0.765, v: street[0] }, { p: 0.865, v: street[1] }, { p: 1.0, v: street[2] },
    ];
  }

  const loader = new GLTFLoader();
  // stamped URLs from data.js (build_site.py: ?v=<hash>, so a browser never mixes an old file with new code)
  const FILES = { glb: 'hero.glb', dress: 'hero.dress.glb', plan: 'plan.json' };
  const heroUrl = (slug, k) => window.HAS?.hero?.[slug]?.[k] || `media/hero/${slug}/${FILES[k]}`;
  function fetchModel(slug) {
    if (cache[slug]) return cache[slug];
    cache[slug] = Promise.all([
      new Promise((res, rej) => loader.load(heroUrl(slug, 'glb'), res, (e) => { if (e.total && onProgress) onProgress(slug, WARM_AT * e.loaded / e.total); }, rej)),
      fetch(heroUrl(slug, 'plan')).then((r) => r.json()),
    ]);
    cache[slug].catch(() => { delete cache[slug]; });
    return cache[slug];
  }
  // the building files of the others, into the browser's cache only (nothing is kept here: phone memory), one after the other
  let fetched = false;
  async function prefetch(slugs) {
    if (fetched) return; fetched = true;
    for (const s of slugs) if (!cache[s]) { try { await (await fetch(heroUrl(s, 'glb'), { priority: 'low' })).arrayBuffer(); } catch (e) { return; } }
  }
  function load(slug) {
    const my = ++token;
    loading = slug;
    const T = [performance.now()], mark = (k) => { T.push(performance.now()); if (Q.has('debug')) console.warn(`[hero] ${k} ${Math.round(T.at(-1) - T.at(-2))} ms`); };
    return fetchModel(slug).then(async ([g, pl]) => {
      if (my !== token) return null;
      mark('fetch+parse');
      disposeWorld();
      S = buildWorld(slug, g, pl);
      sizeKey = ''; resize();
      envSig = ''; envAt = -1; envP = -1; envFace = -1;
      mark('build');
      const hid = []; S.W.traverse((o) => { if (!o.visible) { hid.push(o); o.visible = true; } });
      // compiled for a render target, as every pass draws into one (composer, mirror, environment cube): the
      // programs for the screen differ (tone mapping, output colour space) and would never be used
      // Twice: once as things stand (materials without a clipping plane), once after one clipped mesh has been
      // drawn — compile() does not set up clipping, it keeps the plane count of the last material drawn, and the
      // building and city materials are drawn with their section plane (else they are compiled again on first use).
      // Each material only in the variant it is drawn with: stand-ins (same geometry, material and kind of
      // object) split into the clipped and the plain ones, compiled against the real scene (its lights, fog,
      // environment). On this driver every program costs ~55 ms even "in parallel", so none is wasted.
      const tiny = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
      const plain = new THREE.Scene(), clip = new THREE.Scene();
      scene.traverse((o) => {
        if (!o.material || Array.isArray(o.material)) return;
        const K = o.isInstancedMesh ? null : o.isLineSegments ? THREE.LineSegments : o.isLine ? THREE.Line : o.isPoints ? THREE.Points : o.isMesh ? THREE.Mesh : null;
        const m = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, o.material, 1) : K ? new K(o.geometry, o.material) : null;
        if (!m) return;
        if (o.isInstancedMesh && o.instanceColor) m.instanceColor = o.instanceColor;
        (o.material.clippingPlanes?.length ? clip : plain).add(m);
      });
      renderer.setRenderTarget(tiny);
      try {
        await renderer.compileAsync(plain, camera, scene);
        const first = clip.children[0];
        if (first) {                                 // one clipped draw sets the clipping state compile() keeps
          const solo = new THREE.Scene(); solo.add(first); first.frustumCulled = false;
          const au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
          renderer.render(solo, camera);
          renderer.shadowMap.autoUpdate = au;
          await renderer.compileAsync(clip, camera, scene);
        }
      } catch (e) { /* older drivers: compile on first frame */ }
      renderer.setRenderTarget(null); tiny.dispose();
      hid.forEach((o) => { o.visible = false; });
      mark(`compile (parallel: ${!!renderer.extensions.get('KHR_parallel_shader_compile')}, programs ${renderer.info.programs.length})`);
      if (my !== token) return null;
      await warmUp(slug, my);
      mark('warm-up');
      if (my !== token) return null;
      loaded = true; loading = null;
      onReady && onReady(slug, pl);
      if (pl.dress) loadDress(slug, my);
      return pl;
    });
  }

  // the dressing (entourage, cars, planters: hero.dress.glb) comes after the loader, so the visitor waits for
  // the building only. Added a few meshes a frame (normals are computed per mesh), and each batch is sent to
  // the GPU at once into a 1×1 target — else the first frame that shows it (maybe mid-scroll) pays the upload.
  const dressCache = {};
  function loadDress(slug, my) {
    const st = S;
    dressCache[slug] = dressCache[slug] || new Promise((res, rej) => loader.load(heroUrl(slug, 'dress'), res, undefined, rej));
    dressCache[slug].then((g) => {
      if (my !== token || S !== st) return;
      g.scene.updateMatrixWorld(true);
      const list = []; g.scene.traverse((o) => { if (o.isMesh) list.push(o); });
      const tiny = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }), solo = new THREE.Scene();
      solo.overrideMaterial = UPLOAD;
      const step = () => {
        if (S !== st) { tiny.dispose(); return; }
        const t0 = performance.now(), added = [];
        let nv = 0;
        while (list.length && nv < 60000 && performance.now() - t0 < 8) {
          const src = list.shift(); nv += src.geometry.attributes.position.count;
          const o = st.addSrc(src); if (o) added.push(o);
        }
        if (added.length) {
          const home = added.map((o) => o.parent);
          added.forEach((o) => { o.frustumCulled = false; solo.add(o); });
          const au = renderer.shadowMap.autoUpdate, rt = renderer.getRenderTarget();
          renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(tiny);
          renderer.render(solo, camera);
          renderer.setRenderTarget(rt); renderer.shadowMap.autoUpdate = au;
          added.forEach((o, i) => { o.frustumCulled = true; home[i].add(o); });
        }
        if (list.length) requestAnimationFrame(step);
        else { tiny.dispose(); if (Q.has('debug')) console.warn(`[hero] dressing in, programs ${renderer.info.programs.length}`); }
      };
      requestAnimationFrame(step);
    }).catch(() => { delete dressCache[slug]; });
  }

  let p = 0, w = 1, h = 1, active = true, frameT = 0, frameB = 0, frameR = 0, sizeKey = '', parked = false, redraw = false;
  // → true when something changed (then the page redraws the plan). Called by the page on resize: a phone's
  // toolbars sliding in and out resize the window but not the canvas (100vh), and nothing is re-allocated then.
  function resize() {
    if (parked) return false;                       // (measured again when it wakes)
    const nw = canvas.clientWidth || innerWidth, nh = canvas.clientHeight || innerHeight;
    const cs = getComputedStyle(canvas.parentElement);
    const fv = (k) => parseFloat(cs.getPropertyValue(k)) || 0, ft = fv('--frame-t'), fb = fv('--frame-b'), fr = fv('--frame-r');
    const key = `${nw}x${nh}@${PR}|${ft}|${fb}|${fr}`;
    if (key === sizeKey) return false;
    sizeKey = key; w = nw; h = nh; frameT = ft; frameB = fb; frameR = fr;
    renderer.setPixelRatio(PR);
    renderer.setSize(w, h, false); composer.setPixelRatio(PR); composer.setSize(w, h);
    gtao.setSize(Math.round(w * PR * 0.5), Math.round(h * PR * 0.5));
    mirrorRT.setSize(Math.round(w * PR * 0.5), Math.round(h * PR * 0.5));
    RES.set(w * PR, h * PR);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    buildKeys(); camera.updateProjectionMatrix();
    return true;
  }
  resize();

  // Far below the hero a phone gets the memory back: post-processing buffers (two 4x multisampled half-float ones),
  // shadow map, drawing buffer: ~130 MB of 145. Safari closes a page that holds too much, and it did, in the light
  // study (the user's iPhone, 2026-12-22). Geometry and compiled programs stay, so waking is one frame, drawn before
  // the hero is on screen. -> true when the size changed meanwhile (then the page redraws the plan)
  function park(v) {
    if (v === parked || warming || loading) return false;
    const was = sizeKey;
    if (v) {
      composer.setPixelRatio(1); composer.setSize(4, 4); mirrorRT.setSize(4, 4); renderer.setSize(4, 4, false);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      parked = true; return false;
    }
    parked = false; sizeKey = ''; resize(); redraw = true;
    return sizeKey !== was;
  }

  // plan-camera projection for the SVG drawing (exact while the camera looks straight down)
  const pcam = new THREE.PerspectiveCamera();
  const v3 = new THREE.Vector3();
  function projector() {
    pcam.copy(camera); poseCamera(pcam, S.planKey);
    return (x, y, z) => { v3.set(x, y, z).project(pcam); return [(v3.x + 1) / 2 * w, (1 - v3.y) / 2 * h]; };
  }

  // environment map: the current sky + city seen from the building (glass and metal reflect it).
  // Rendered exactly as PMREMGenerator.fromScene does it — the same six cameras into the same cube-UV layout
  // (the wet street looks up its mirror by screen position, so the layout shows in the rain light) — but one
  // face per frame, then filtered on the next: a whole capture in one frame is six scene renders (~30 ms, a
  // visible hitch every quarter second while scrolling through the day). Two targets, reused (double buffer):
  // faces go into the spare one while the other is on screen. Its own generator, always at 256.
  const envPm = new THREE.PMREMGenerator(renderer);
  envPm._setSize(256);
  const envCam = new THREE.PerspectiveCamera(90, 1, 0.5, 3200), envAt0 = new THREE.Vector3();
  const envBg = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false }));
  const UP = [1, -1, 1, 1, 1, 1], FWD = [1, 1, 1, -1, -1, -1];
  let envFace = -1, envSpare = null, envP = -1;     // envFace: -1 idle, 0…5 next face, 6 filter
  function envTarget() { const t = envPm._allocateTargets(); t.depthBuffer = true; return t; }
  function envStep(all) {
    do {
      const t = envSpare || (envSpare = envTarget());
      if (envFace < 6) {
        const i = envFace, col = i % 3, size = envPm._cubeSize;
        const hide = [...S.bands, S.lifeGroup, rain, S.wallLines, S.siteLines, S.grid];
        const vis = hide.map((o) => o.visible); hide.forEach((o) => { o.visible = false; });
        const sp = sky.position.clone();
        envAt0.set(S.center.x, Math.max(6, S.H * 0.45), S.center.z);
        envCam.position.copy(envAt0); sky.position.copy(envAt0); envBg.position.copy(envAt0);
        if (col === 0) { envCam.up.set(0, UP[i], 0); envAt0.x += FWD[i]; }
        else if (col === 1) { envCam.up.set(0, 0, UP[i]); envAt0.y += FWD[i]; }
        else { envCam.up.set(0, UP[i], 0); envAt0.z += FWD[i]; }
        envCam.lookAt(envAt0); envCam.updateMatrixWorld(true); envBg.updateMatrixWorld(true);
        renderer.getClearColor(envBg.material.color);
        const au = renderer.shadowMap.autoUpdate, ac = renderer.autoClear, rt0 = renderer.getRenderTarget();
        renderer.shadowMap.autoUpdate = false; renderer.autoClear = false;
        t.scissorTest = true; t.viewport.set(col * size, i > 2 ? size : 0, size, size); t.scissor.copy(t.viewport);
        renderer.setRenderTarget(t);
        renderer.clear(true, true, false);         // (fromScene draws into a fresh target; this one is reused)
        renderer.render(envBg, envCam); renderer.render(scene, envCam);
        renderer.setRenderTarget(rt0);
        renderer.shadowMap.autoUpdate = au; renderer.autoClear = ac;
        sky.position.copy(sp); hide.forEach((o, k) => { o.visible = vis[k]; });
        envFace++;
      } else {
        const rt0 = renderer.getRenderTarget();
        envPm._applyPMREM(t);
        t.scissorTest = false; t.viewport.set(0, 0, t.width, t.height); t.scissor.copy(t.viewport);
        renderer.setRenderTarget(rt0);
        envSpare = envRT; envRT = t; envFace = -1;
      }
    } while (all && envFace !== -1);
  }
  // planar reflection about y = 0: a camera mirrored below the ground (a proper rotation, so its image is the
  // reflection flipped left-right — the wet shaders sample it at 1 - u). Everything below the plane is clipped.
  const mcam = new THREE.PerspectiveCamera(), mFwd = new THREE.Vector3(), mUp = new THREE.Vector3();
  function renderMirror() {
    const hide = [rain, S.grid, ...S.wetMeshes, S.sea].filter(Boolean);
    const vis = hide.map((o) => o.visible); hide.forEach((o) => { o.visible = false; });
    mcam.copy(camera); mcam.updateProjectionMatrix();
    mFwd.set(0, 0, -1).applyQuaternion(camera.quaternion).add(camera.position);
    mUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
    mcam.position.set(camera.position.x, -camera.position.y, camera.position.z);
    mcam.up.set(mUp.x, -mUp.y, mUp.z);
    mcam.lookAt(mFwd.x, -mFwd.y, mFwd.z); mcam.updateMatrixWorld(true);
    sky.position.copy(mcam.position);
    const cutC = cut.constant;
    cut.normal.set(0, 1, 0); cut.constant = -0.02; mclip.normal.set(0, 1, 0); mclip.constant = -0.02;
    const au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(mirrorRT); renderer.clear(); renderer.render(scene, mcam); renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = au;
    cut.normal.set(0, -1, 0); cut.constant = cutC; mclip.normal.set(0, -1, 0); mclip.constant = 1e4;
    sky.position.copy(camera.position);
    hide.forEach((o, i) => { o.visible = vis[i]; });
  }

  const clock = new THREE.Clock();
  let info = { level: 0, floor: 0, floors: 0, day: 0 }, needMirror = false;
  const tmpC = new THREE.Color();
  function frame() {
    const time = clock.getElapsedTime();
    const { bands, levels, N, H, plan } = S;
    const v = interpKeys(S.keys, p);
    if (p > SHOW) {                                  // down to the street: the eye's height leads, the angle follows
      const eye = interpMono(S.keys, p, ({ v: k }) => k[4] + k[2] * Math.cos(k[1]));
      v[1] = Math.acos(THREE.MathUtils.clamp((eye - v[4]) / v[2], -0.99, 0.99));
    }
    poseCamera(camera, v);
    sky.position.copy(camera.position);
    U.uTime.value = skyU.uTime.value = time;

    // --- build
    const tGround = easeOut(seg(p, TL.ground)), tEx = ease(seg(p, TL.extrude));
    bands[1].visible = p > TL.poche[0] - 0.01;
    bands[0].visible = p > TL.ground[0];
    bands[0].scale.y = Math.max(0.001, tGround);
    const cutH = p < TL.extrude[1] ? lerp(plan.plan_y, levels[1] + 0.05, tEx) : 1e4;
    cut.constant = cutH; U.uCut.value = cutH;
    U.uPoche.value = p < TL.tilt[0] ? 1.6 : 0.9;
    U.uGlow.value = p < TL.extrude[1] ? 1 : 0;
    U.uClay.value.copy(INK).lerp(CLAY, ease(seg(p, [0.262, 0.33])));
    let level = 0, floor = 0;
    if (p < TL.extrude[0]) { level = levels[0] * tGround; floor = tGround > 0.99 ? 1 : 0; } else if (p < TL.extrude[1]) { level = cutH; floor = 1; }
    const span = TL.floors[1] - TL.floors[0], nDrop = N - 2, dur = Math.min(0.028, span / Math.max(1, nDrop) * 1.6);
    for (let k = 2; k < N; k++) {
      const s = TL.floors[0] + (k - 2) / Math.max(1, nDrop - 1) * (span - dur);
      const t = seg(p, [s, s + dur]);
      bands[k].visible = t > 0;
      bands[k].position.y = (1 - easeOut(t)) * Math.max(6, S.plan.floor_h * 2.9);
      if (t >= 1) { floor = k; level = k < N - 1 ? levels[k] : H; }
    }
    if (p >= TL.extrude[1] && floor < 2) { floor = 1; level = levels[1]; }
    info = { level, floor, floors: N - 1, day: 0 };

    // --- drawing lines, context, life
    const tLines = seg(p, TL.svgOut);
    S.wallLines.material.opacity = tLines * (1 - seg(p, [0.33, 0.37]));
    S.siteLines.material.opacity = 0.75 * tLines * (1 - seg(p, [0.62, 0.68]));
    S.wallLines.visible = S.wallLines.material.opacity > 0.01; S.siteLines.visible = S.siteLines.material.opacity > 0.01;
    const tCtx = easeOut(seg(p, TL.ctx));
    S.ctxGroup.visible = tCtx > 0; S.ctxGroup.scale.y = Math.max(0.001, tCtx);
    const tLife = easeOut(seg(p, TL.life));
    S.lifeGroup.visible = tLife > 0; S.lifeGroup.scale.set(1, Math.max(0.001, tLife), 1);
    const tMat = seg(p, TL.matter);
    U.uMatH.value = lerp(-2, H + 3, ease(tMat)); U.uWipe.value = tMat > 0 && tMat < 1 ? 1 : 0;

    // --- light: studio → morning → dusk → night → rain
    const tM = ease(seg(p, TL.morning)), tD = ease(seg(p, TL.dusk)), tN = ease(seg(p, TL.night)), tR = ease(seg(p, TL.rain));
    let st = mixState(STATES.studio, STATES.morning, tM);
    st = mixState(st, STATES.dusk, tD); st = mixState(st, STATES.night, tN); st = mixState(st, STATES.rain, tR);
    let flash = 0;
    if (tR > 0.6) { const ph = (time % 7.3) / 7.3; flash = Math.exp(-ph * 90) + 0.6 * Math.exp(-Math.max(0, ph - 0.03) * 120) * (ph > 0.03 ? 1 : 0); }
    skyU.uTop.value.copy(st.top); skyU.uHor.value.copy(st.hor); skyU.uBot.value.copy(st.bot);
    skyU.uSun.value.copy(st.sunDir); skyU.uSunCol.value.copy(st.sunCol); skyU.uSunAmt.value = st.sunAmt; skyU.uFlash.value = flash;
    skyU.uCloud.value = st.cloud; skyU.uCloudCol.value.copy(st.cloudCol); skyU.uCloudShade.value.copy(st.cloudShade);
    const fogK = S.R * (S.M.fog || 1) * lerp(1, 0.8, tR);
    scene.fog.color.copy(st.hor); scene.fog.near = fogK * st.fogN + v[6]; scene.fog.far = fogK * st.fogF + v[6];
    sun.color.copy(st.sunCol); sun.intensity = st.sunI;
    sun.position.copy(S.center).addScaledVector(st.sunDir, S.R * 3.2 + 80); sun.target.position.set(S.center.x, 0, S.center.z);
    hemi.color.copy(st.hemiSky); hemi.groundColor.copy(st.hemiGnd); hemi.intensity = st.hemiI + flash * 2.2;
    renderer.toneMappingExposure = st.exp;
    untone(BRICK, st.exp, U.uBrick.value);
    untone(tmpC.copy(BRICK).multiplyScalar(1.28), st.exp, U.uBrickHot.value);
    const tDay = seg(p, TL.matter);
    S.ground.material.color.copy(st.ground);
    if (S.groundTint) S.ground.material.color.lerp(S.groundTint, tM * (1 - 0.5 * tD) * (1 - tN));
    S.grid.material.opacity = 1 - seg(p, [0.64, 0.7]); S.grid.visible = S.grid.material.opacity > 0.01;
    const wetR = lerp(1, 0.16, tR);
    for (const m of S.ctxMats) {
      m.color.copy(GHOST).lerp(m.userData.day, tDay).lerp(m.userData.night, tN);
      if (m.userData.wet) { m.roughness = Math.min(m.userData.rough, wetR); m.metalness = lerp(0, 0.2, tR); }
    }
    S.ground.material.roughness = wetR;
    U.uNight.value = ease(seg(p, [0.79, 0.85]));
    U.uWinI.value = 1.6 * st.win;
    const lampOn = ease(seg(p, [0.8, 0.85]));
    S.lamps.forEach((l) => { l.intensity = 60 * lampOn; });
    S.uplights.forEach((l) => { l.intensity = (S.M.up?.i || 650) * lampOn * (1 - 0.3 * tR); });
    if (S.lampHead) S.lampHead.emissiveIntensity = 7 * lampOn;
    if (S.city) {
      const tCity = easeOut(seg(p, [0.62, 0.7]));
      S.city.visible = tCity > 0; S.city.scale.y = Math.max(0.001, tCity);
    }
    if (S.palms) { const t = easeOut(seg(p, [0.6, 0.68])); S.palms.visible = t > 0; S.palms.scale.set(1, Math.max(0.001, t), 1); }
    if (S.sea) {
      const su = S.sea.material.uniforms;
      su.uReal.value = tDay; su.uLight.value = lerp(1, 0.12, tN) * (1 - 0.3 * tR);
      su.uDeep.value.copy(C(0x0d3c55)).lerp(st.sea, Math.max(tD * 0.6, tN));
      su.uShallow.value.copy(C(0x2c9aa8)).lerp(st.sea, Math.max(tD * 0.5, tN * 0.9));
    }
    // wet streets mirror the scene in the rain; the sea mirrors it whenever it is real
    U.uWet.value = tR;
    needMirror = tR > 0.001 || (S.sea && tDay > 0.5 && p > 0.6);
    if (S.sea) S.sea.material.uniforms.uUseMirror.value = needMirror ? 1 : 0;
    info.day = tM * (1 - tN);
    rain.visible = tR > 0.01;
    if (rain.visible) {
      const ru = rain.material.uniforms; ru.uTime.value = time; ru.uAmt.value = tR;
      ru.uOrigin.value.lerpVectors(camera.position, S.center, Math.min(0.3, 44 / v[2])); ru.uOrigin.value.y = 0;   // (near the camera: far away it is a snowstorm)
    }

    // --- environment: studio room for the drawing / clay stages, then the live sky + city
    if (p < 0.6) { scene.environment = envStudio; scene.environmentIntensity = st.env; }
    else {
      const sig = [tM, tD, tN, tR, tDay].map((x) => x.toFixed(2)).join(',');
      const jump = !envRT || Math.abs(p - envP) > 0.06;                 // first time, or a jump: capture now, whole
      if (jump || (envFace < 0 && sig !== envSig && time - envAt > 0.25)) {
        envFace = 0; envSig = sig; envAt = time; envP = p;
        if (jump) envStep(true);
      }
      if (envFace >= 0) envStep(false);
      scene.environment = envRT.texture; scene.environmentIntensity = st.env * (0.75 + 0.25 * flash);
    }

    // --- post: ambient occlusion (not while the section cut is live: its normal pass ignores clipping) + bloom
    const ao = p > TL.extrude[1] + 0.002 ? seg(p, [TL.extrude[1], TL.extrude[1] + 0.03]) * st.ao : 0;
    gtao.enabled = ao > 0.01 && aoAllowed; gtao.blendIntensity = ao * 0.9;
    bloom.strength = st.bloom; bloom.threshold = lerp(1.2, 0.9, tN);
  }

  // quality governor: drop AO, then resolution, if the frame rate collapses
  let aoAllowed = !Q.has('noao'), slow = 0, lastT = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now(), dt = now - lastT; lastT = now;
    if (warming || parked || !(active || redraw) || !loaded || !S || p < TL.poche[0] - 0.015) return;
    redraw = false;
    frame();
    if (needMirror) renderMirror();
    composer.render();
    if (!Q.has('hq')) {
      slow = dt > (PHONE ? 45 : 55) ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 40) { slow = 0; if (aoAllowed) aoAllowed = false; else if (PR > 1) { PR = 1; resize(); } }
    }
  });

  // warm-up, behind the loader: the first use of every GPU program and buffer — shadow map, AO, bloom, mirror,
  // environment capture, rain, the city — costs 150–770 ms once (compiling + uploading 16 MB of geometry); done
  // here it never lands in the middle of the scroll. A few invisible frames from the stages that use them all
  // (the canvas is transparent until the plan is drawn); the last one is the day light the visitor meets first.
  let warming = false;
  async function warmUp(slug, my) {
    warming = true;
    const at = [0.97, 0.86, 0.34, TL.poche[0] + 0.01, 0.64], aoWas = aoAllowed;
    try {
      for (let i = 0; i < at.length; i++) {
        if (my !== token) return;
        p = at[i]; envP = -1;
        const t0 = performance.now();
        frame();
        const t1 = performance.now();
        gtao.enabled = aoWas;                         // compile AO here even where the stage has it off
        renderMirror();
        const t2 = performance.now();
        composer.render();
        const t3 = performance.now();
        if (Q.has('debug')) renderer.getContext().finish(), console.warn(`[hero] warm ${at[i]}: frame ${Math.round(t1 - t0)} mirror ${Math.round(t2 - t1)} composer ${Math.round(t3 - t2)} ms, programs ${renderer.info.programs.length}`);
        if (onProgress) onProgress(slug, WARM_AT + (1 - WARM_AT) * (i + 1) / at.length);
        await new Promise((r) => requestAnimationFrame(r));
      }
    } finally {
      warming = false;
      info = { level: 0, floor: 0, floors: S ? S.N - 1 : 0, day: 0 };
    }
  }

  if (Q.has('debug')) window.__hero = { scene, camera, root, renderer, composer, get S() { return S; }, THREE };
  return {
    load,
    set progress(v) { p = v; },
    get info() { return info; },
    set active(v) { active = v; },
    get plan() { return S ? S.plan : null; },
    get slug() { return S ? S.slug : null; },
    get loading() { return loading; },
    projector, resize, park, prefetch,
    get parked() { return parked; },
  };
}
