// Pokok, belukar dan rumput. Yang dekat dengan pemain dilukis penuh; selebihnya ialah gambar rata yang diambil dari lapan arah
// (alat/model/pokok.py), empat segi tiga setiap satu, semuanya dalam satu panggilan. Pertukarannya beransur-ansur dalam jalur 1.5 m.
import * as THREE from 'three';
import { Aset } from './aset.js';
import { Pantulan } from './pantulan.js';
import petak from './petak-pokok.json';

const D = window.Dunia;
const JEJARI = { tinggi: 20, sederhana: 12, rendah: 12 }, JEJARI_RUMPUT = { tinggi: 14, sederhana: 9, rendah: 7 }; // meter dari mata pemain
const JALUR = 1.5, GERAK = 0.4;
// Pokok yang tinggi kelihatan berbeza dari bawah, jadi ia kekal penuh lebih jauh daripada pokok getah. Kelapa hanya enam batang, di sebelah rumah.
const LEBIH = { kelapa: 3, hutan: 1.6 };
const NAMA = Object.keys(petak), NOMBOR = Object.fromEntries(NAMA.map((n, i) => [n, i]));
// jenis dalam senarai misi -> model yang dipilih bergilir-gilir
const RAGAM = { getah: ['getah0', 'getah1'], hutan: ['hutan0', 'hutan1'], kelapa: ['kelapa0'], semak: ['belukar0', 'paku0', 'paku0'] };

const uJejari = { value: 12 }, uMata = { value: new THREE.Vector3() }, uCahaya = { value: new THREE.Vector2(0, 1) }, uMasa = { value: 0 };
// Bayang sentuhan (pasca.js) menggelapkan celah tajuk pokok penuh, tetapi gambar yang rata tiada celah. Nilai ini menyamakan kecerahannya; diukur oleh ujian/pokok.spec.js.
const TEDUH = { ada: { getah: 0.61, hutan: 0.57, belukar: 0.72, lain: 0.84 }, tiada: { getah: 0.9, hutan: 0.92, kelapa: 0.95, belukar: 0.94, lain: 1 } }; // dengan dan tanpa bayang sentuhan
const teduh = (nama, bayang) => { const t = TEDUH[bayang ? 'ada' : 'tiada']; return nama.startsWith('rumpun') ? 1 : t[nama.slice(0, -1)] || t.lain; };
const vek4 = (f) => ({ value: NAMA.map((n) => new THREE.Vector4(...f(petak[n]))) });
const uPetak = vek4((p) => p.petak), uBentuk = vek4((p) => [p.lebar, p.tinggi, p.arah, p.lajur]), uLain = vek4((p) => [...p.pinggang, 1, 1]); // tinggi dan lebar pinggang, pekali jejari, teduh
const seragam = { uJejari, uMata, uCahaya, uMasa, uPetak, uBentuk, uLain };

// ---------- shader ----------
const ANGIN = 'float ayun = sin(uMasa * 1.1 + instanceMatrix[3][0] * 0.37 + instanceMatrix[3][2] * 0.21) + 0.4 * sin(uMasa * 2.3 + instanceMatrix[3][0]);\n';
const BINTIK = 'float bintik = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));\n';
// Apabila gambar daun dikecilkan di kejauhan, celah antara daun menjadi separuh lut sinar. Ujian alfa biasa menutup semuanya dan tajuk kelihatan
// seperti gumpalan cat. Ambang yang berubah bagi setiap petak kecil mengekalkan nisbah celahnya, dan petak itu melekat pada daun, bukan pada skrin.
const ALFA = (saiz, uv) => `
{ vec2 px = ${uv} * ${saiz}, dx = dFdx(px), dy = dFdy(px); float aras = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy))) - 0.4);
  vec2 sel = floor(px / exp2(floor(aras + 0.5))); float acak = fract(sin(dot(sel, vec2(12.9898, 78.233))) * 43758.5453), jauhA = smoothstep(0.2, 1.6, aras);
  diffuseColor.a += 0.5 - mix(0.5, 0.09 + 0.64 * acak, jauhA); diffuseColor.rgb *= 1.0 + (acak - 0.5) * 0.45 * jauhA; }
`;

// Daun tidak berkilat di tepi seperti plastik, dan cahaya matahari dari belakang menembusinya.
const DAUN = (sh) => sh.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 = 0.12;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ float tembus = pow(saturate(-dot(directionalLights[0].direction, normalize(vViewPosition))), 3.0) * step(diffuseColor.r, diffuseColor.g);
  reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(1.0, 1.05, 0.45) * tembus * 0.28; }
#endif`);

// Pudar bagi pokok penuh: 0 di dalam jejari, 1 di luar jalur. skala: jejari rumput berbanding jejari pokok.
const pudarPenuh = (sh, skala, angin) => {
  Object.assign(sh.uniforms, { uJejari, uMata }, angin ? { uMasa } : {}); // rumput sudah mempunyai uMasa enjin
  sh.vertexShader = (angin ? 'uniform float uMasa;\n' : '') + 'uniform float uJejari;\nuniform vec3 uMata;\nvarying float vPudar;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vPudar = smoothstep(0.0, ${JALUR.toFixed(1)}, distance(uMata.xz, instanceMatrix[3].xz) - uJejari * ${skala.toFixed(4)});
    ${angin ? ANGIN + 'transformed.x += ayun * 0.0008 * position.y * position.y;\ntransformed.y += sin(uMasa * 2.9 + position.x * 3.1 + position.z * 2.3 + instanceMatrix[3][0]) * 0.012 * float(' + angin + ');' : ''}`);
  sh.fragmentShader = 'varying float vPudar;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n' + BINTIK + 'if (bintik < vPudar) discard;');
};

const PEMBUKA_JAUH = `
uniform float uJejari, uMasa;
uniform vec3 uMata;
uniform vec2 uCahaya;
uniform vec4 uPetak[${NAMA.length}], uBentuk[${NAMA.length}], uLain[${NAMA.length}];
attribute float aJenis;
varying vec4 vPetak;
varying vec4 vHala; // xy: paksi x pokok dalam dunia, z: campuran dua gambar, w: pudar
varying float vTeduh;
`;
// Gambar sentiasa menghadap mata pemain (atau cahaya, bagi bayang), berputar pada batangnya sahaja.
const TITIK_JAUH = (bayang) => `
int jenis = int(aJenis + 0.5);
vec4 P = uPetak[jenis], B = uBentuk[jenis], L = uLain[jenis];
vec2 skalaI = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz)), sumbu = instanceMatrix[0].xz / skalaI.x;
vec2 jurang = uMata.xz - instanceMatrix[3].xz, ke = ${bayang ? 'uCahaya' : 'jurang / max(length(jurang), 0.001)'};
vec2 kt = vec2(dot(ke, sumbu), dot(ke, vec2(-sumbu.y, sumbu.x)));
float langkah = B.z > 2.5 ? 6.2831853 / B.z : 1.5707963, f = mod(atan(kt.x, kt.y) / langkah + B.z * 4.0, B.z), f0 = floor(f), f1 = mod(f0 + 1.0, B.z);
float baris = position.y, tinggiP = baris < 0.5 ? 0.0 : baris < 1.5 ? L.x : 1.0, lebarP = baris < 0.5 ? L.y : 1.0;
vec2 dalamPetak = vec2(0.5 + position.x * lebarP, 1.0 - tinggiP);
vPetak = vec4(P.xy + (vec2(mod(f0, B.w), floor(f0 / B.w)) + dalamPetak) * P.zw, P.xy + (vec2(mod(f1, B.w), floor(f1 / B.w)) + dalamPetak) * P.zw);
vTeduh = L.w;
vHala = vec4(sumbu, smoothstep(0.36, 0.64, f - f0), smoothstep(0.0, ${JALUR.toFixed(1)}, length(jurang) - uJejari * L.z));
vec3 transformed = vec3(kt.y, 0.0, -kt.x) * position.x * lebarP * B.x + vec3(0.0, tinggiP * B.y, 0.0);
${ANGIN}
transformed.x += ayun * 0.0008 * transformed.y * transformed.y;
if (vHala.w <= 0.0) transformed = vec3(0.0);
`;
const WARNA_JAUH = `
vec4 w0 = texture2D(map, vPetak.xy), w1 = texture2D(map, vPetak.zw);
float a0 = w0.a * (1.0 - vHala.z), a1 = w1.a * vHala.z;
diffuseColor.rgb *= (w0.rgb * a0 + w1.rgb * a1) / max(a0 + a1, 0.001);
diffuseColor.a = a0 + a1;
` + ALFA('vec2(4096.0, 2048.0)', 'vPetak.xy');

function bahanJauh() {
  const m = new THREE.MeshStandardMaterial({ map: Aset.tekstur('jauh-warna'), roughness: 0.85, metalness: 0, alphaTest: 0.5 }), tNormalJauh = { value: Aset.tekstur('jauh-normal') };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, seragam, { tNormalJauh });
    sh.vertexShader = PEMBUKA_JAUH + sh.vertexShader.replace('#include <begin_vertex>', TITIK_JAUH(false));
    sh.fragmentShader = 'varying float vTeduh;\nuniform sampler2D tNormalJauh;\nvarying vec4 vPetak;\nvarying vec4 vHala;\n' + sh.fragmentShader
      .replace('void main() {', 'void main() {\n' + BINTIK + 'if (bintik >= vHala.w) discard;')
      .replace('#include <map_fragment>', WARNA_JAUH)
      .replace('#include <normal_fragment_maps>', `vec3 nP = mix(texture2D(tNormalJauh, vPetak.xy).xyz, texture2D(tNormalJauh, vPetak.zw).xyz, vHala.z) * 2.0 - 1.0;
        normal = normalize((viewMatrix * vec4(nP.x * vHala.x - nP.z * vHala.y, nP.y, nP.x * vHala.y + nP.z * vHala.x, 0.0)).xyz);`);
    sh.fragmentShader = DAUN(sh.fragmentShader).replace('#include <opaque_fragment>', 'if (diffuseColor.g > diffuseColor.r) outgoingLight *= vTeduh;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'pokok-jauh';
  return Pantulan.tambah(D.tandaLinear(m));
}
function bayangJauh() {
  const m = new THREE.MeshDepthMaterial({ map: Aset.tekstur('jauh-warna'), alphaTest: 0.5, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, seragam);
    sh.vertexShader = PEMBUKA_JAUH + sh.vertexShader.replace('#include <begin_vertex>', TITIK_JAUH(true));
    sh.fragmentShader = 'varying vec4 vPetak;\nvarying vec4 vHala;\n' + sh.fragmentShader.replace('#include <map_fragment>', WARNA_JAUH);
  };
  m.customProgramCacheKey = () => 'pokok-jauh-bayang';
  return m;
}

const skalaJenis = (nama) => LEBIH[nama.slice(0, -1)] || 1;
function bahanPenuh(jenis, skala) {
  const daun = jenis === 'daun', nama = daun ? 'ranting' : jenis === 'kelapa' ? 'kulit_kelapa' : 'kulit_getah', t = Aset.tekstur(nama + '-warna'), n = Aset.tekstur(nama + '-normal');
  for (const x of [t, n]) { x.anisotropy = 4; if (!daun) x.wrapS = x.wrapT = THREE.RepeatWrapping; }
  const m = new THREE.MeshStandardMaterial({ map: t, normalMap: n, vertexColors: true, roughness: daun ? 0.7 : 0.92, metalness: 0, ...(daun ? { alphaTest: 0.5, side: THREE.DoubleSide } : {}) });
  m.onBeforeCompile = (sh) => {
    pudarPenuh(sh, skala, daun ? '1.0' : '0.0');
    if (!daun) return;
    // normal daun menghala keluar dari tajuk, jadi kedua-dua belah daun menerima cahaya yang sama
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment + ALFA('1024.0', 'vMapUv'))
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
    sh.fragmentShader = DAUN(sh.fragmentShader);
  };
  m.customProgramCacheKey = () => 'pokok-' + jenis + skala;
  return Pantulan.tambah(D.tandaLinear(m));
}

// ---------- pembinaan ----------
const geoJauh = (n) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0, -0.5, 2, 0, 0.5, 2, 0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2));
  g.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4]);
  g.setAttribute('aJenis', new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
  return g;
};
function berinstans(geo, bahan, n, nama) {
  const o = new THREE.InstancedMesh(geo, bahan, n);
  o.name = nama; o.frustumCulled = false; o.userData.pokok = true; o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  return o;
}
function jauh(titik, bahan, nama) {
  const o = berinstans(geoJauh(titik.length), bahan, titik.length, nama);
  titik.forEach((e, i) => { o.setMatrixAt(i, e.matriks); o.setColorAt(i, e.warna); o.geometry.attributes.aJenis.setX(i, NOMBOR[e.model]); });
  return o;
}

// senarai: {jenis: [{x, z, s, y}]} daripada misi. Rumput ditambah kemudian oleh latar.js, selepas gambar tanah siap.
function bina(G, senarai) {
  const R = D.rawakBenih(77), titik = [], q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  for (const [jenis, t] of Object.entries(senarai)) for (const k of t) {
    const model = RAGAM[jenis][Math.floor(R() * RAGAM[jenis].length)], terang = 0.82 + R() * 0.36, sk = k.s || 1;
    k.matriks = new THREE.Matrix4().compose(p.set(k.x, k.y || 0, k.z), q.setFromEuler(e.set(0, R() * 6.283, 0)), s.set(sk, sk * (0.9 + R() * 0.2), sk));
    k.warna = new THREE.Color(terang * (0.92 + R() * 0.2), terang, terang * (0.88 + R() * 0.2)); k.model = model;
    titik.push(k);
  }
  G.pokok = { senarai, titik, lebih: LEBIH };
}

// rumpun: [{x, z, model, matriks, warna}]; geoRumput: jala rumpun penuh; bahanRumput: bahannya, yang sudah ditiup angin
function siapkan(G, rumpun, geoRumput, bahanRumput) {
  const P = G.pokok, model = Aset.klon('pokok').akar, bayang = G.kualiti === 'tinggi', akar = new THREE.Group(), bahan = {}, k = JEJARI_RUMPUT[G.kualiti] / JEJARI[G.kualiti];
  akar.name = 'pokok'; uJejari.value = JEJARI[G.kualiti];
  NAMA.forEach((n, i) => { uLain.value[i].z = n.startsWith('rumpun') ? k : skalaJenis(n); uLain.value[i].w = teduh(n, G.pasca && G.pasca.hdr); });
  uMasa.value = 0;
  P.jenis = NAMA.filter((n) => !n.startsWith('rumpun')).map((nama) => {
    const n = P.titik.filter((e) => e.model === nama).length, jala = [], skala = skalaJenis(nama);
    model.traverse((o) => {
      if (!o.isMesh || !o.name.startsWith(nama + '_')) return;
      const jenis = o.name.slice(nama.length + 1), im = berinstans(o.geometry, bahan[jenis + skala] || (bahan[jenis + skala] = bahanPenuh(jenis, skala)), Math.max(n, 1), 'pokok-' + o.name);
      im.castShadow = bayang; im.receiveShadow = true; jala.push(im); akar.add(im);
    });
    return { nama, jala, skala };
  });
  const asalRumput = bahanRumput.onBeforeCompile, kunci = bahanRumput.customProgramCacheKey();
  bahanRumput.onBeforeCompile = (sh, r) => { asalRumput(sh, r); pudarPenuh(sh, k, null); };
  bahanRumput.customProgramCacheKey = () => kunci + '-pudar' + k;
  P.rumpun = Object.entries(geoRumput).map(([nama, geo]) => {
    const im = berinstans(geo, bahanRumput, Math.max(rumpun.filter((e) => e.model === nama).length, 1), 'rumputDekat' + nama.slice(-1));
    im.receiveShadow = true; akar.add(im);
    return { nama, jala: [im], skala: k };
  });
  P.titikRumput = rumpun;
  const b = bahanJauh();
  P.jauh = jauh(P.titik, b, 'pokokJauh'); P.rumputJauh = jauh(rumpun, b, 'rumpun');
  P.jauh.castShadow = bayang; P.jauh.customDepthMaterial = bayangJauh();
  P.jauh.receiveShadow = P.rumputJauh.receiveShadow = true;
  akar.add(P.jauh, P.rumputJauh);
  P.akar = akar; P.jejari = uJejari; P.kemas = (paksa) => kemas(G, paksa);
  // satu contoh sahaja sehingga kemas() pertama, supaya panas.js menyediakan shadernya tanpa melukis seluruh hutan
  for (const v of [...P.jenis, ...P.rumpun]) for (const im of v.jala) { im.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, -50, 0)); im.count = 1; }
  G.scene.add(akar);
}

// Susun semula pokok penuh apabila pemain bergerak. Kerja ini kecil: beberapa ribu jarak, dan hanya pada bingkai yang memerlukannya.
const lama = new THREE.Vector3();
function kemas(G, paksa) {
  const P = G.pokok, { x, z } = G.camera.position;
  uMata.value.copy(G.camera.position);
  if (!paksa && P.sedia && Math.hypot(x - lama.x, z - lama.z) < GERAK) return;
  lama.copy(G.camera.position); P.sedia = true;
  for (const [senarai, jenis] of [[P.titik, P.jenis], [P.titikRumput, P.rumpun]]) {
    const bil = {}, jala = {}, had = {};
    for (const v of jenis) { bil[v.nama] = 0; jala[v.nama] = v.jala; had[v.nama] = (uJejari.value * v.skala + JALUR + GERAK) ** 2; }
    for (const e of senarai) {
      if ((e.x - x) ** 2 + (e.z - z) ** 2 > had[e.model]) continue;
      const i = bil[e.model]++;
      for (const im of jala[e.model]) { im.setMatrixAt(i, e.matriks); im.setColorAt(i, e.warna); }
    }
    for (const v of jenis) for (const im of v.jala) {
      const n = bil[v.nama]; im.count = n;
      if (!n) continue;
      for (const a of [im.instanceMatrix, im.instanceColor]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
    }
  }
}

function kemaskini(G, dt) {
  uMasa.value += dt;
  const c = G.bulan.position, t = G.bulan.target.position, l = Math.hypot(c.x - t.x, c.z - t.z) || 1;
  uCahaya.value.set((c.x - t.x) / l, (c.z - t.z) / l);
  kemas(G);
}

export const Pokok = { bina, siapkan, kemaskini };
window.Pokok = Pokok;
