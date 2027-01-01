// Api, asap dan bara bagi balai, berek dan bot polis. Enjin hanya mengira besar api (G.api[i].v, 0 hingga 1) dan bunyinya; di sini ia dilukis.
// Setiap nyala ialah kepingan yang menghadap kamera dan memainkan 64 bingkai simulasi gas panas (alat/model/api.py). Semuanya dikira oleh kad
// grafik daripada masa dan besar api, jadi tiada data dihantar semasa bermain, dan api kekal betul selepas bermula semula dari titik semak.
import * as THREE from 'three';
import { Aset } from './aset.js';
import { Tempat } from './tempat.js';

const D = window.Dunia, BALAI = 0, BEREK = 1, BOT = 2;
const landai = (x, a, b) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
// bilangan asap dan bara mengikut kualiti. Asap yang lebih sedikit dilukis lebih besar, jadi tiangnya tetap sama tinggi dan lebar.
const BANYAK = { tinggi: [1, 1], sederhana: [0.7, 0.7], rendah: [0.5, 0.45] };
const ANGIN = [-0.55, 0.30]; // ke barat daya, menjauhi kubu tepi sungai
const KUAT = [2.6, 2.2]; // lampu balai dan berek pada api penuh

let G = null, U = null, umur = [0, 0, 0], bangunan = [];

// ---------- tempat api ----------
// Setiap nyala: [x, y, z, bangunan, keluar x, keluar z, lebar, tinggi, mula, penuh]. Nyala bermula apabila besar api melepasi "mula".
// keluar: jarak nyala itu melengkung ke luar, supaya api dari tingkap menjilat ke atas di hadapan cucur bumbung, bukan menembusinya.
function tempatNyala(R) {
  const t = [], jauh = (x, z, ax, az, skala) => Math.min(1, Math.hypot(x - ax, z - az) / skala);
  const tingkap = (b, x, y, z, nx, nz, lebar, tinggi, keluar, d) => { for (const k of [0, 1]) t.push([x + nx * 0.12 + nz * (R() - 0.5) * 0.35, y, z + nz * 0.12 + nx * (R() - 0.5) * 0.35, b, nx * keluar, nz * keluar, lebar * (k ? 0.8 : 1), tinggi * (k ? 0.75 : 1) * (0.85 + R() * 0.3), 0.02 + d * 0.17 + k * 0.10, 0.34 + d * 0.20 + k * 0.1]); }
  const atas = (b, x, y, z, nx, nz, lebar, tinggi, mula) => t.push([x, y, z, b, nx, nz, lebar * (0.85 + R() * 0.3), tinggi * (0.8 + R() * 0.45), mula, mula + 0.24]);

  // balai: api bermula di hujung barat, di sebelah tangga, dan merebak ke timur
  const db = (x, z) => jauh(x, z, -7, -19, 15);
  for (const u of [1.6, 4.3, 7.0, 9.7, 12.4]) { tingkap(BALAI, -7 + u, 1.85, -17, 0, 1, 1.9, 4.6, 1.0, db(-7 + u, -17)); tingkap(BALAI, 7 - u, 1.85, -25, 0, -1, 1.9, 4.6, 1.0, db(7 - u, -25)); }
  for (const z of [-18.9, -23.1]) tingkap(BALAI, 7, 1.85, z, 1, 0, 1.9, 4.6, 1.0, db(7, z));
  for (const z of [-23.65, -18.65]) tingkap(BALAI, -7, 1.85, z, -1, 0, 1.9, 4.6, 1.0, db(-7, z));
  for (let i = 0; i < 6; i++) { const x = -6.4 + i * 2.56 + (R() - 0.5) * 0.7; for (const s of [1, -1]) atas(BALAI, x, 3.55, -21 + s * 4.35, 0, s * 0.25, 3.0, 4.6, 0.36 + db(x, -21 + s * 4) * 0.24); }
  for (const z of [-19, -21.4, -23.6]) { atas(BALAI, 7.25, 3.55, z, 0.25, 0, 3.0, 4.6, 0.58); atas(BALAI, -7.2, 3.7, z, -0.25, 0, 3.0, 4.6, 0.38); }
  for (let i = 0; i < 12; i++) { const x = -5.6 + i * 1.02 + (R() - 0.5) * 0.6, s = i % 2 ? 1 : -1; atas(BALAI, x, 4.2, -21 + s * 2.1, 0, 0, 3.6, 7.0, 0.50 + db(x, -21) * 0.22); }
  for (let i = 0; i < 8; i++) { const x = -4.2 + i * 1.2 + (R() - 0.5) * 0.5; atas(BALAI, x, 4.8, -21 + (R() - 0.5) * 0.8, 0, 0, 4.3, 9.0, 0.60 + db(x, -21) * 0.14); }

  // berek: bumbung daun lebih cepat terbakar daripada dinding
  const dr = (x) => jauh(x, 0, -7.5, 0, 16);
  for (let k = 0; k < 6; k++) { const x = -6.17 + k * 2.667; tingkap(BEREK, x, 1.75, -8.2, 0, 1, 1.7, 3.9, 0.85, dr(x)); tingkap(BEREK, x + (k % 2 ? 0.5 : -0.5), 1.15, -11.15, 0, -1, 1.7, 4.4, 1.9, dr(x)); }
  for (let i = 0; i < 7; i++) { const x = -6.9 + i * 2.45 + (R() - 0.5) * 0.6; for (const [z, s] of [[-7.95, 1], [-12.55, -1]]) atas(BEREK, x, 3.15, z, 0, s * 0.2, 2.8, 4.2, 0.26 + dr(x) * 0.26); }
  for (let i = 0; i < 16; i++) { const x = -7.0 + i * 1.02 + (R() - 0.5) * 0.5, s = i % 2 ? 1 : -1; atas(BEREK, x, i % 3 ? 3.6 : 4.3, -10.25 + s * (i % 3 ? 1.1 : 0.1), 0, 0, i % 3 ? 3.2 : 3.9, i % 3 ? 5.8 : 7.6, 0.42 + dr(x) * 0.24); }

  // bot polis di jeti
  const [bx, bz, putar] = G.misi.susun.sungai.bot;
  for (const [d, lebar, tinggi, mula] of [[-2.3, 1.3, 2.4, 0.34], [-1.3, 1.6, 3.6, 0.22], [-0.2, 1.8, 4.4, 0.16], [0.9, 1.7, 3.9, 0.2], [2.0, 1.4, 2.8, 0.28]]) atas(BOT, bx + Math.sin(putar) * d + (R() - 0.5) * 0.3, -0.75, bz + Math.cos(putar) * d, 0, 0, lebar, tinggi, mula);
  return t;
}

// Setiap gumpal asap: [x, y, z, bangunan, saiz lahir, saiz akhir, umur, fasa, laju naik, rawak, mula, tebal]
function tempatAsap(R, banyak) {
  const t = [], tiang = (b, n, titik, besar, umurnya, laju, mula) => {
    const bil = Math.max(3, Math.round(n * banyak)), skala = Math.sqrt(1 / banyak) * 0.35 + 0.65;
    for (let i = 0; i < bil; i++) { const [x, y, z] = titik(i); t.push([x, y, z, b, besar * 0.34 * skala, besar * (0.85 + R() * 0.35) * skala, umurnya * (0.85 + R() * 0.3), (i + R() * 0.6) / bil, laju * (0.85 + R() * 0.3), R(), mula + R() * 0.25, 1]); }
  };
  tiang(BALAI, 44, () => [-5.5 + R() * 11, 5.4 + R() * 1.2, -21 + (R() - 0.5) * 3.4], 10.5, 9, 3.1, 0.12);
  tiang(BEREK, 36, () => [-6.5 + R() * 14, 4.6 + R(), -10.25 + (R() - 0.5) * 2], 9.0, 8.5, 2.9, 0.12);
  tiang(BOT, 34, () => [G.sungai.bot.position.x, 0.3 + R() * 0.4, G.sungai.bot.position.z + (R() - 0.5) * 3], 4.6, 6.5, 2.2, 0.15);
  return t;
}

function tempatBara(R, banyak) {
  const t = [];
  for (const [b, n, x0, x1, y0, y1, z0, z1] of [[BALAI, 90, -6.5, 6.5, 3.5, 6, -24.5, -17.5], [BEREK, 80, -7, 8, 3, 5, -12.3, -8.2], [BOT, 14, -13.3, -12.2, -0.5, 0.4, -43, -39]])
    for (let i = 0; i < n * banyak; i++) t.push([x0 + R() * (x1 - x0), y0 + R() * (y1 - y0), z0 + R() * (z1 - z0), b, R(), R(), R(), R()]);
  return t;
}

// ---------- shader ----------
const BERSAMA = `
uniform float uMasa;
uniform vec3 uApi;
uniform vec3 uUmur;
uniform vec2 uAngin;
uniform float uKabut;
float pilih(vec3 v, float i) { return i < 0.5 ? v.x : i < 1.5 ? v.y : v.z; }
float landai(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
// bingkai ke-n dalam helaian 8 x 8; bingkai pertama di kiri atas
vec2 petak(vec2 q, float n) { return (vec2(mod(n, 8.0), floor(n / 8.0)) + vec2(q.x, 1.0 - q.y)) / 8.0; }
const vec4 LUAR = vec4(2.0, 2.0, 2.0, 1.0);
`;
const NYALA_V = BERSAMA + `
attribute vec4 iA;
attribute vec4 iB;
attribute vec4 iC;
varying vec4 vPetak;
varying vec4 vNilai;
void main() {
  float v = pilih(uApi, iA.w), k = landai(iC.x, iC.y, v), t = position.y;
  vPetak = vec4(0.0); vNilai = vec4(0.0);
  if (k <= 0.0) { gl_Position = LUAR; return; }
  float tiup = 0.75 + 0.25 * sin(uMasa * 1.7 + iC.z * 40.0) * sin(uMasa * 0.63 + iC.z * 17.0);
  float lebar = iB.z * (0.45 + 0.55 * k), tinggi = iB.w * (0.30 + 0.70 * k) * tiup;
  vec3 p = iA.xyz;
  p.xz += iB.xy * landai(0.0, 1.0, t * tinggi / 1.7) + uAngin * (t * t * tinggi * 0.32);
  p.y += t * tinggi;
  vec2 ke = cameraPosition.xz - iA.xz; ke /= max(length(ke), 0.001);
  p.xz += vec2(ke.y, -ke.x) * position.x * lebar;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  // kepingan rata tidak boleh masuk ke dalam dinding di belakangnya: kedalamannya dikira 0.6 m lebih dekat
  vec4 dekat = projectionMatrix * (mv + vec4(0.0, 0.0, min(0.6, -mv.z * 0.4), 0.0));
  gl_Position.z = dekat.z / dekat.w * gl_Position.w;
  float n = mod(uMasa * 26.0 * abs(iC.w) + iC.z * 64.0, 64.0), a = floor(n);
  vec2 q = vec2(iC.w < 0.0 ? 0.5 - position.x : 0.5 + position.x, t);
  vPetak = vec4(petak(q, a), petak(q, mod(a + 1.0, 64.0)));
  float j = -mv.z * uKabut;
  vNilai = vec4(n - a, k, exp(-j * j * 0.6), smoothstep(0.6, 2.4, -mv.z));
}`;
const NYALA_F = `
uniform sampler2D uPeta;
varying vec4 vPetak;
varying vec4 vNilai;
void main() {
  vec2 c = mix(texture2D(uPeta, vPetak.xy).rg, texture2D(uPeta, vPetak.zw).rg, vNilai.x);
  float haba = clamp(c.r * (0.72 + 0.30 * vNilai.y), 0.0, 1.0), tebal = smoothstep(0.02, 0.55, haba) * 0.80;
  // merah tua di hujung, jingga di tengah, kuning di pusat
  vec3 warna = vec3(0.42 + 1.15 * haba, 0.045 + 0.66 * haba * haba, 0.004 + 0.13 * haba * haba * haba * haba);
  gl_FragColor = vec4(warna * tebal + vec3(1.0, 0.25, 0.035) * c.g * c.g * 0.10, tebal) * vNilai.w;
  gl_FragColor.rgb *= vNilai.z;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const ASAP_V = BERSAMA + `
attribute vec4 iA;
attribute vec4 iB;
attribute vec4 iC;
varying vec4 vPetak;
varying vec4 vNilai;
varying float vTebal;
void main() {
  float v = pilih(uApi, iA.w), k = landai(iC.z, iC.z + 0.35, v), a = fract(uMasa / iB.z + iB.w), saat = a * iB.z;
  vPetak = vec4(0.0); vNilai = vec4(0.0); vTebal = 0.0;
  if (k <= 0.0 || saat > pilih(uUmur, iA.w)) { gl_Position = LUAR; return; }
  vec3 p = iA.xyz; // naik laju di atas api, kemudian perlahan dan dibawa angin
  p.y += iC.x * saat * (1.0 - 0.28 * a);
  p.xz += uAngin * (0.5 * saat + 0.16 * saat * saat) + vec2(sin(iC.y * 40.0 + uMasa * 0.3), cos(iC.y * 23.0 + uMasa * 0.23)) * a * 1.3;
  float saiz = mix(iB.x, iB.y, pow(a, 0.75));
  vec4 mv = viewMatrix * vec4(p, 1.0);
  // setiap kepulan dicondongkan berlainan, supaya kepulan yang berturutan tidak kelihatan seperti cap yang sama
  float condong = (fract(iC.y * 7.13) - 0.5) * 1.7, sc = sin(condong), cc = cos(condong);
  mv.xy += vec2(position.x * cc - position.y * sc, position.x * sc + position.y * cc) * saiz;
  gl_Position = projectionMatrix * mv;
  float n = min(a * 63.0, 62.99), f = floor(n);
  vec2 q = vec2(iC.y < 0.5 ? 0.5 - position.x : 0.5 + position.x, position.y + 0.5);
  vPetak = vec4(petak(q, f), petak(q, f + 1.0));
  float j = -mv.z * uKabut;
  // x: campuran bingkai; y: cahaya api dari bawah; z: kabus; w: cahaya langit
  vNilai = vec4(n - f, exp(-saat * iC.x / pilih(vec3(7.5, 7.5, 2.6), iA.w)) * v * pilih(vec3(1.0, 1.0, 0.55), iA.w), exp(-j * j), 1.0);
  vTebal = k * iC.w * smoothstep(0.0, 0.20, a) * (1.0 - smoothstep(0.35, 1.0, a)) * smoothstep(2.0, 7.0, -mv.z);
}`;
const ASAP_F = `
uniform sampler2D uPeta;
uniform vec3 uLangit;
uniform vec3 uKabutWarna;
uniform float uKelip;
varying vec4 vPetak;
varying vec4 vNilai;
varying float vTebal;
void main() {
  vec4 c = mix(texture2D(uPeta, vPetak.xy), texture2D(uPeta, vPetak.zw), vNilai.x);
  float tebal = c.a * vTebal * 0.72;
  vec3 warna = vec3(0.34, 0.105, 0.028) * (c.r * (0.3 + 0.7 * c.r) * vNilai.y * uKelip) + uLangit * (0.25 + 0.75 * c.g);
  gl_FragColor = vec4(mix(uKabutWarna, warna, vNilai.z) * tebal, tebal);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const BARA_V = BERSAMA + `
uniform float uSkala;
attribute vec4 iC;
attribute float iBina;
varying float vKuat;
void main() {
  float v = pilih(uApi, iBina), hidup = 2.2 + 2.6 * iC.x, a = fract(uMasa / hidup + iC.y), saat = a * hidup;
  vKuat = 0.0;
  if (v < 0.25 + 0.5 * iC.z || saat > pilih(uUmur, iBina)) { gl_Position = LUAR; gl_PointSize = 0.0; return; }
  vec3 p = position;
  p.y += saat * (2.2 + 2.4 * iC.w) * (1.0 - 0.35 * a);
  p.xz += uAngin * (saat * 0.9 + 0.2 * saat * saat) + vec2(sin(saat * 3.1 + iC.x * 50.0), cos(saat * 2.6 + iC.z * 50.0)) * 0.45 * a;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float piksel = uSkala * 0.045 / max(-mv.z, 0.5);
  gl_PointSize = clamp(piksel, 1.5, 7.0);
  vKuat = (1.0 - a * a) * (0.55 + 0.45 * sin(uMasa * 19.0 + iC.y * 90.0)) * clamp(piksel / 1.5, 0.35, 1.0);
}`;
const BARA_F = `
varying float vKuat;
void main() {
  float d = length(gl_PointCoord - 0.5);
  gl_FragColor = vec4(vec3(2.2, 0.72, 0.13) * vKuat * smoothstep(0.5, 0.15, d), 0.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// Warna keluar sudah didarab dengan alfa: nyala menambah cahaya, asap pula menutup apa yang di belakangnya.
const bahan = (nama, vertexShader, fragmentShader, uniforms) => Object.assign(new THREE.ShaderMaterial({
  uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor
}), { name: nama });

function kepingan(nama, asas, data, mat, susunan) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = asas.index; g.setAttribute('position', asas.getAttribute('position'));
  ['iA', 'iB', 'iC'].forEach((n, i) => g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(data.flatMap((d) => d.slice(i * 4, i * 4 + 4))), 4)));
  g.instanceCount = data.length;
  const m = new THREE.Mesh(g, mat);
  Object.assign(m, { name: nama, frustumCulled: false, renderOrder: susunan, visible: false });
  return m;
}

// Dipanggil selepas peta dan cahaya misi dibina, sebelum bingkai pertama, supaya panas.js menyediakan shadernya.
function bina(permainan) {
  G = permainan; umur = [0, 0, 0];
  const R = D.rawakBenih(2302), [asapnya, baranya] = BANYAK[G.kualiti];
  const sama = { uMasa: { value: 0 }, uApi: { value: new THREE.Vector3() }, uUmur: { value: new THREE.Vector3() }, uAngin: { value: new THREE.Vector2(...ANGIN) }, uKabut: { value: 0 } };
  U = { ...sama, uLangit: { value: new THREE.Vector3() }, uKabutWarna: { value: new THREE.Vector3() }, uKelip: { value: 1 }, uSkala: { value: 1 } };
  const tegak = new THREE.PlaneGeometry(1, 1, 1, 5); tegak.translate(0, 0.5, 0);
  // rawak: fasa dan laju setiap nyala; laju negatif = gambar dicerminkan
  const nyala = tempatNyala(R).map((t) => [...t, R(), (0.85 + R() * 0.3) * (R() < 0.5 ? -1 : 1)]);
  G.asap = kepingan('asap', new THREE.PlaneGeometry(1, 1), tempatAsap(R, asapnya), bahan('asap', ASAP_V, ASAP_F, { ...sama, uPeta: { value: Aset.tekstur('asap') }, uLangit: U.uLangit, uKabutWarna: U.uKabutWarna, uKelip: U.uKelip }), 3);
  G.nyala = kepingan('nyala', tegak, nyala, bahan('nyala', NYALA_V, NYALA_F, { ...sama, uPeta: { value: Aset.tekstur('nyala') } }), 4);
  const bara = tempatBara(R, baranya), gb = new THREE.BufferGeometry(), ambil = (a, b) => new Float32Array(bara.flatMap((t) => t.slice(a, b)));
  gb.setAttribute('position', new THREE.BufferAttribute(ambil(0, 3), 3)); gb.setAttribute('iBina', new THREE.BufferAttribute(ambil(3, 4), 1)); gb.setAttribute('iC', new THREE.BufferAttribute(ambil(4, 8), 4));
  G.bara = Object.assign(new THREE.Points(gb, bahan('bara', BARA_V, BARA_F, { ...sama, uSkala: U.uSkala })), { name: 'bara', frustumCulled: false, renderOrder: 5, visible: false });
  G.scene.add(G.asap, G.nyala, G.bara);

  const dalam = (g) => { const m = []; g.traverse((x) => { if (x.isMesh && x.name === 'dalam') m.push(x.material); }); return m; };
  bangunan = [[BALAI, G.balai.group], [BEREK, G.berek.group], [BOT, G.sungai.bot]].map(([b, g]) => ({ b, hangus: g.userData.hangus, bilik: dalam(g) }));
}

// Kelipan api tidak teratur: beberapa gelombang yang tidak pernah berulang bersama.
const kelip = (t, i) => 0.84 + 0.10 * Math.sin(t * 5.3 + i * 2.1 + 1.7 * Math.sin(t * 1.9 + i)) + 0.07 * Math.sin(t * 11.7 + i * 5 + 2.3 * Math.sin(t * 3.1)) + 0.05 * Math.sin(t * 23.1 + i * 3);

// Dipanggil selepas enjin mengira besar api, jadi nilai lampu di sini menggantikan nilai enjin.
function kemaskini(dt) {
  if (!U) return;
  const [balai, berek] = ['balai', 'berek'].map((id) => G.api.find((a) => a.id === id)), v = [balai.v, berek.v, berek.v], ada = G.apiMaks > 0;
  G.nyala.visible = G.asap.visible = G.bara.visible = ada;
  umur = umur.map((u, i) => (v[i] > 0 ? u + dt : 0));
  for (const { b, hangus, bilik } of bangunan) {
    hangus.value = landai(v[b], 0.22, 1);
    const q = landai(v[b], 0.02, 0.3), k = kelip(G.masa * 1.1, b + 7);
    for (const m of bilik) m.color.setRGB(1 + q * (3.2 * k - 1), 1 + q * (0.95 * k - 1), 1 + q * (0.16 * k - 1)); // bilik dari cahaya pelita kepada cahaya api
  }
  if (!ada) return;
  const t = G.masa, kabus = G.scene.fog, l = kabus.color;
  U.uMasa.value = t; U.uApi.value.fromArray(v); U.uUmur.value.fromArray(umur);
  U.uKabut.value = kabus.density; U.uKabutWarna.value.set(l.r, l.g, l.b);
  U.uLangit.value.set(l.r, l.g, l.b).multiplyScalar(0.45).addScalar(0.0015);
  U.uKelip.value = kelip(t, 3); U.uSkala.value = G.renderer.domElement.height / 2 / Math.tan(THREE.MathUtils.degToRad(G.camera.fov / 2));
  Tempat.uBara.value = kelip(t * 0.7, 9);
  [balai, berek].forEach((a, i) => {
    const k = kelip(t, i * 4), { x, y, z } = a.lampu, rebak = 1 - a.v; // cahaya bermula di hujung barat dan bergerak ke tengah
    a.lampuApi.intensity = KUAT[i] * k * a.v;
    a.lampuApi.position.set(x - 5 * rebak + 0.5 * Math.sin(t * 3.7 + i), y - 2 * rebak + 0.3 * Math.sin(t * 5.9 + i * 2), z + 0.5 * Math.sin(t * 2.9 + i * 3));
  });
}

export const Api = { bina, kemaskini, tamat() { G = U = null; bangunan = []; } };
