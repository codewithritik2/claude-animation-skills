// Loads a studio character GLB, gives it film materials, and exposes pose / face / gaze / secondary-motion controls.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const TL = new THREE.TextureLoader();
const tex = async (u, srgb = true) => { const t = await TL.loadAsync(u); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
function canvasTex(w, h, draw, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t; }
let _n = 7; const R = () => { _n = (_n * 16807) % 2147483647; return _n / 2147483647; };
const ribs = () => canvasTex(64, 64, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#222'); q.addColorStop(.3, '#fff'); q.addColorStop(.62, '#fff'); q.addColorStop(.95, '#222'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, y, w, 2); } });
const twill = () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 90 + R() * 90 | 0, x = R() * w, y = R() * h; g.strokeStyle = `rgba(${v},${v},${v},.45)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); R() < .5 ? g.lineTo(x + 7, y + 2) : g.lineTo(x + 2, y + 7); g.stroke(); } });
const strands = () => canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#999'; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { const v = R() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(R() * w, 0, .6 + R() * 2.2, h); } });
const pores = () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const v = 90 + R() * 76 | 0; g.fillStyle = `rgba(${v},${v},${v},.6)`; g.beginPath(); g.arc(R() * w, R() * h, .5 + R() * 1.1, 0, 7); g.fill(); } }, [26, 26]);
// wrapped diffuse with a red shift in the terminator: a cheap stand-in for light scattering under skin
function skinShader(m, amt = .32) {
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
    void RE_Skin(const in IncidentLight L, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 cN, const in PhysicalMaterial M, inout ReflectedLight r){
      RE_Direct_Physical(L, P, N, V, cN, M, r); float d = dot(N, L.direction); vec3 w = vec3(.42,.16,.08) * ${amt.toFixed(2)} * 1.6; vec3 wrap = clamp((vec3(d)+w)/((1.+w)*(1.+w)),0.,1.) - clamp(d,0.,1.)/((1.+w)*(1.+w)); r.directDiffuse += max(wrap, 0.) * L.color * BRDF_Lambert(M.diffuseColor) * 1.3; }
    #undef RE_Direct
    #define RE_Direct RE_Skin`); }; return m;
}
// two shifted anisotropic lobes along the strand (bind tangent baked as _STRAND), plus a tinted transmission glow
function hairShader(m, tipCol = [.36, .27, .21]) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute vec3 _strand; varying vec3 vStrand;').replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\n vec3 sT = _strand;\n #ifdef USE_SKINNING\n sT = (skinMatrix * vec4(sT, 0.)).xyz;\n #endif\n vStrand = normalMatrix * sT;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vStrand;').replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
    vec3 gT; float gS;
    void RE_Hair(const in IncidentLight L, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 cN, const in PhysicalMaterial M, inout ReflectedLight r){
      float nl = dot(N, L.direction), d = clamp(nl*.65+.35, 0., 1.); r.directDiffuse += d * d * L.color * BRDF_Lambert(M.diffuseColor); vec3 H = normalize(L.direction + V);
      float a = dot(normalize(gT + N * (gS*.5 - .08)), H), b = dot(normalize(gT + N * (gS*.5 + .18)), H); float s1 = pow(sqrt(max(0., 1.-a*a)), 110.), s2 = pow(sqrt(max(0., 1.-b*b)), 26.); float k = smoothstep(-.15, .5, nl);
      r.directSpecular += k * L.color * (vec3(.040,.040,.042)*s1*(.6+gS) + M.diffuseColor*.55*s2*(.6+gS)); float tr = pow(clamp(dot(V, -L.direction), 0., 1.), 4.); r.directDiffuse += L.color * tr * vec3(${tipCol}) * .07; }
    #undef RE_Direct
    #define RE_Direct RE_Hair`).replace('#include <lights_fragment_begin>', `gT = normalize(vStrand); gS = texture2D(map, vMapUv).r - .5;\n#include <lights_fragment_begin>`); }; return m;
}
const P = o => new THREE.MeshPhysicalMaterial(o), C = h => new THREE.Color(h);
export async function materialsFor(dir, pal) {
  const [face, body, iris, logo] = await Promise.all(['face.jpg', 'body.jpg', 'iris.jpg', 'logo.png'].map(f => tex(`${dir}/${f}`).catch(() => null)));
  const po = pores(), tw = twill(), rb = ribs(), st = strands(); const skin = map => skinShader(P({ map, color: 0xead0c6, roughness: .53, bumpMap: po, bumpScale: .3, sheen: .05, sheenRoughness: .5, sheenColor: C(0xff9f80), specularIntensity: .55, clearcoat: .06, clearcoatRoughness: .35 }));
  const cloth = (c, b, bs, o = {}) => P({ color: c, roughness: .88, bumpMap: b, bumpScale: bs, sheen: .25, sheenRoughness: .6, sheenColor: C(c).multiplyScalar(.5).addScalar(.02), ...o }); const H = pal.hair;
  return { face: skin(face), body: skin(body), eye_l: P({ map: iris, roughness: .12, clearcoat: 1, clearcoatRoughness: .02, specularIntensity: .6 }), lashes: P({ color: 0x0a0605, roughness: .7 }), teeth: P({ color: 0xf1ebe0, roughness: .25, clearcoat: .5 }), tongue: new THREE.MeshBasicMaterial({ color: 0x5c2024 }),
    mouth: new THREE.MeshBasicMaterial({ color: 0x140506 }), hair: hairShader(P({ color: H, map: st, roughness: .5, vertexColors: true, side: THREE.DoubleSide, specularIntensity: .35, envMapIntensity: .4 })), scalp: P({ color: C(H).multiplyScalar(.4), roughness: .9 }), hair_tie: cloth(0x57525c, tw, 1), tank: cloth(0xcfc5c9, rb, 1.6, { side: THREE.DoubleSide }), tank_hem: cloth(0xd2c8cc, null, 0), logo: P({ map: logo, transparent: true, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2 }),
    pants: cloth(0x2b282e, tw, 1.2, { side: THREE.DoubleSide }), pockets: cloth(0x2b282e, tw, 1.2, { side: THREE.DoubleSide }), waistband: cloth(0x2b282e, tw, 1.2, { side: THREE.DoubleSide }), belt_loops: cloth(0x29262c, tw, 1), seams: P({ color: 0x17151a, roughness: .9 }), belt: P({ color: 0x141215, roughness: .42, clearcoat: .2 }), buckle: P({ color: 0x9a9aa2, metalness: 1, roughness: .28 }), silver: P({ color: 0xd9d9de, metalness: 1, roughness: .16 }), wristband: P({ color: 0x131215, roughness: .5 }),
    shoe: P({ color: 0xc9bfc3, roughness: .55 }), shoe_panel: P({ color: 0xbcb1b6, roughness: .5 }), shoe_sole: P({ color: 0xcfc6c9, roughness: .6 }), shoe_lace: cloth(0xf4f0f0, tw, .5), ...(pal.over || {}) };
}
import { Rig } from './rig.js';
export class Character {
  static async load(dir, file, pal = { hair: 0x0e0c0d }) { const g = await new GLTFLoader().loadAsync(`${dir}/${file}`); const M = await materialsFor(dir, pal); M.eye_r = M.eye_l; return new Character(g, M); }
  constructor(g, M) { this.root = new THREE.Group(); this.root.add(g.scene); this.info = g.scene.userData; this.bones = {}; this.parts = {}; this.morphed = [];
    g.scene.traverse(o => { if (o.isBone) { this.bones[o.name] = o; o.userData.p0 = o.position.clone(); } if (o.isMesh) { this.parts[o.name] = o; if (M[o.name]) o.material = M[o.name]; o.castShadow = !['lashes', 'logo', 'mouth'].includes(o.name); o.receiveShadow = true; o.frustumCulled = false; if (o.morphTargetDictionary) this.morphed.push(o); } }); this.M = M; this.rig = new Rig(this); }
  face(w) { for (const m of this.morphed) { m.morphTargetInfluences.fill(0); for (const k in w) { const i = m.morphTargetDictionary[k]; if (i !== undefined) m.morphTargetInfluences[i] = w[k]; } } }
  pose(p) { for (const k in this.bones) { const b = this.bones[k], r = p[k]; b.rotation.set(...(r || [0, 0, 0])); } }
}
