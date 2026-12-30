// Bangunan nyata di Bukit Kepong. Modelnya dibina oleh alat/model/tukang.py; bahannya dipasang di sini supaya semua bangunan berkongsi gambar.
import * as THREE from 'three';
import { Aset } from './aset.js';
import { Pantulan } from './pantulan.js';

const D = window.Dunia, rumahAsal = D.binaRumah;

// Atribut daripada tukang.py. color: warna dan alfa (cat, karat atau kotoran); uv1: x = cahaya sekeliling, y = nombor rawak setiap keping.
const PEMBUKA = `
varying vec2 vKeping;
varying vec3 vDunia;
uniform float uHangus;
float acak(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float hingarB(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(acak(i), acak(i + vec2(1.0, 0.0)), f.x), mix(acak(i + vec2(0.0, 1.0)), acak(i + vec2(1.0, 1.0)), f.x), f.y);
}
float terangB(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
`;
// tumpuan: warna akhir ditulis ke diffuseColor.rgb, dan kasarB ditukar jika perlu
const WARNA = {
  // cat lama di atas kayu: nipis dan mengelupas di tempat gambar kayunya gelap (celah papan, buku kayu) dan di tempat rawak
  papan: `
float terangKayu = terangB(diffuseColor.rgb) / 0.047, bintik = hingarB(vMapUv * vec2(9.0, 38.0) + vKeping.y * 17.0) * 0.6 + hingarB(vMapUv * vec2(3.0, 5.0)) * 0.4;
vec3 kayuB = diffuseColor.rgb * (vColor.a < 0.5 ? vColor.rgb : vec3(1.0)) * (1.25 + 0.5 * vKeping.y);
float lekat = smoothstep(0.16, 0.42, bintik + clamp(terangKayu - 0.55, -0.4, 0.5) * 0.45) * vColor.a;
vec3 catB = vColor.rgb * clamp(0.62 + 0.38 * terangKayu, 0.45, 1.12) * (0.88 + 0.2 * hingarB(vMapUv * vec2(1.3, 9.0) + 3.0));
diffuseColor.rgb = mix(kayuB, catB, lekat);
// celah di antara papan: gambar kayu mengaburkannya dari jauh, jadi ia dilukis semula. Setiap papan juga berbeza sedikit warnanya.
float barisB = (vMapUv.y - 0.0371) * 14.0, tepiB = abs(fract(barisB + 0.5) - 0.5), lebarB = max(fwidth(barisB), 0.001);
diffuseColor.rgb *= 1.0 - 0.62 * (1.0 - smoothstep(0.035, 0.035 + lebarB * 1.2 + 0.03, tepiB)) / (1.0 + lebarB * 3.0);
diffuseColor.rgb *= 0.86 + 0.24 * acak(vec2(floor(barisB), floor(vMapUv.x * 0.45 + acak(vec2(floor(barisB), 3.0)))));
kasarB = mix(kasarB, 0.72, lekat);`,
  zink: `
float jalur = hingarB(vec2(vMapUv.x * 26.0 + vKeping.y * 9.0, vMapUv.y * 2.2)) * 0.6 + hingarB(vMapUv * vec2(7.0, 5.0) + vKeping.y * 31.0) * 0.4;
float karat = smoothstep(0.62, 0.95, jalur * 0.62 + vColor.a);
diffuseColor.rgb = mix(diffuseColor.rgb * vColor.rgb * 2.1, vec3(0.16, 0.062, 0.026) * (0.6 + 0.9 * jalur), karat * 0.85);
kasarB = mix(kasarB * 0.95, 0.95, karat); logamB = 0.55 * (1.0 - karat);`,
  // tiang batu berkapur, dengan percikan tanah merah di kakinya
  batu: `
float bintik = hingarB(vDunia.xy * 7.0 + vDunia.zz * 5.0) * 0.5 + hingarB(vDunia.zy * 23.0 + vDunia.xx * 11.0) * 0.3 + hingarB(vDunia.xz * 60.0 + vDunia.yy * 40.0) * 0.2;
float percik = (1.0 - smoothstep(0.02, 0.42, vDunia.y + bintik * 0.16)) * 0.75;
diffuseColor.rgb = mix(vColor.rgb * (0.55 + 0.6 * bintik), vec3(0.20, 0.085, 0.042) * (0.7 + 0.5 * bintik), percik);
kasarB = 0.92;`
};
// Bangunan yang terbakar menjadi arang dari bucu yang terdedah dahulu. uHangus 0 hingga 1.
const HANGUS = `
if (uHangus > 0.0) {
  float arang = smoothstep(0.0, 0.35, uHangus * 1.35 - hingarB(vDunia.xy * 1.7 + vDunia.zz * 1.3) * 0.6 - 0.05);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.011, 0.010) * (0.6 + 1.6 * hingarB(vMapUv * vec2(20.0, 44.0))), arang);
  kasarB = mix(kasarB, 0.95, arang); logamB *= 1.0 - arang;
}
`;

function bahan(jenis, hangus, penuh, asal) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true });
  if (jenis === 'tanda') m.map = asal.map;
  else {
    const g = jenis === 'batu' ? 'papan' : jenis, t = (n) => { const x = Aset.tekstur(g + '-' + n); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = penuh ? 8 : 2; return x; };
    m.map = t('warna');
    if (jenis !== 'batu') { m.roughnessMap = t('arm'); if (penuh) m.normalMap = t('normal'); }
  }
  if (jenis === 'zink') m.side = THREE.DoubleSide;
  m.name = jenis; m.userData.hangus = hangus;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uHangus = hangus;
    sh.vertexShader = 'attribute vec2 uv1;\nvarying vec2 vKeping;\nvarying vec3 vDunia;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvKeping = uv1; vDunia = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    let f = PEMBUKA + sh.fragmentShader;
    for (const [lama, baharu] of [
      ['#include <color_fragment>', 'float kasarB = 0.8, logamB = 0.0;\n' + (m.roughnessMap ? 'kasarB = texture2D(roughnessMap, vRoughnessMapUv).g;\n' : '') + (WARNA[jenis] || '') + HANGUS],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kasarB, 0.05, 1.0);'],
      ['#include <metalnessmap_fragment>', 'float metalnessFactor = logamB;'],
      // cahaya sekeliling terhalang sepenuhnya; lampu terus hanya sedikit, kerana bayangnya dilukis oleh peta bayang
      ['#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vKeping.x;\nreflectedLight.indirectSpecular *= vKeping.x * vKeping.x;\nreflectedLight.directDiffuse *= mix(0.45, 1.0, vKeping.x);']
    ]) f = f.replace(lama, baharu);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'bangunan-' + jenis + penuh;
  return Pantulan.tambah(D.tandaLinear(m));
}

// Argumen dan nilai pulangan seperti Dunia.binaRumah, ditambah o.model: nama fail aset. Kotak pejalnya datang daripada misi.susun.
function rumah(scene, o) {
  const model = Aset.klon(o.model).akar, hangus = { value: 0 }, group = new THREE.Group(), jenis = new Map();
  group.name = o.model;
  model.traverse((x) => {
    if (!x.isMesh) return;
    const nama = x.name; // bukan nama bahan: pemampat menggabungkan bahan yang serupa
    if (nama === 'dalam') {
      // bilik yang diterangi lampu minyak: cahayanya sudah dibakar. Enjin menukar warnanya apabila bangunan terbakar.
      const m = x.material = D.tandaLinear(new THREE.MeshBasicMaterial({ map: Aset.tekstur('papan-warna'), vertexColors: true }));
      m.name = nama;
      m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 14.0;'); }; // gambar kayu itu gelap
      m.customProgramCacheKey = () => 'bilik';
      return;
    }
    if (!jenis.has(nama)) jenis.set(nama, bahan(nama, hangus, o.penuh, x.material));
    x.material = jenis.get(nama);
    x.castShadow = !!o.bayang && nama !== 'tanda'; x.receiveShadow = !!o.bayang;
  });
  group.add(model);
  group.position.set(o.x, 0, o.z);
  group.userData.hangus = hangus;
  scene.add(group);
  return { group, kotak: [] };
}

// Bina peta dengan bangunan nyata. Bangunan tanpa model masih dibina oleh enjin.
function binaPeta(peta, G) {
  D.binaRumah = (scene, o) => (o.model ? rumah(scene, { ...o, penuh: G.kualiti !== 'rendah' }) : rumahAsal(scene, o));
  try { peta(); } finally { D.binaRumah = rumahAsal; }
}

export const Tempat = { rumah, binaPeta };
window.Tempat = Tempat;
