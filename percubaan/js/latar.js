// Tanah, rumput dan karung pasir nyata untuk Bukit Kepong.
import * as THREE from 'three';
import { Aset } from './aset.js';
import { Pantulan } from './pantulan.js';

const D = window.Dunia, kubuAsal = D.binaKubuPasir, rumputAsal = D.binaRumput;
const landai = (x, a, b) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

// ---------- karung pasir ----------
const LAPIS = 3; // sama seperti Dunia.binaKubuPasir: tiga lapis bagi setiap lajur
// lapisan bawah paling kotor kerana percikan tanah merah
const WARNA_LAPIS = [[0.70, 0.56, 0.46], [0.88, 0.79, 0.70], [0.98, 0.93, 0.86]];

function bahanKarung(m) {
  if (m.userData.siap) return m;
  m.userData.siap = true;
  // aoMap: merah = bayang, hijau dan biru = arah kedut, kelim dan jahitan (alat/model/karung.py)
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>',
      THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy = mapN.xy * normalScale * 0.8 + (texture2D(aoMap, vAoMapUv).gb * 2.0 - 1.0) * 1.25;'));
  };
  m.customProgramCacheKey = () => 'karung-nyata';
  return m;
}

let kubu = []; // [x, z, jejari, sudut mula, sudut akhir] setiap kubu dalam peta semasa
// Argumen dan nilai pulangan sama seperti Dunia.binaKubuPasir: kotak perlanggaran datang daripada fungsi asal.
function kubuPasir(scene, cx, cz, jejari, sudutMula, sudutAkhir, bayang) {
  kubu.push([cx, cz, jejari, sudutMula, sudutAkhir]);
  const lama = new THREE.Scene(), kotak = kubuAsal(lama, cx, cz, jejari, sudutMula, sudutAkhir, false), im = lama.children[0];
  const R = D.rawakBenih(Math.round(1000 + cx * 31 + cz * 17)), model = Aset.klon('karung').akar, senarai = [[], [], []];
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), m = new THREE.Matrix4(), pusing = new THREE.Quaternion(), atas = new THREE.Vector3(0, 1, 0), w = new THREE.Color();
  let sebelum = -1;
  for (let i = 0; i < im.count; i++) {
    im.getMatrixAt(i, m); m.decompose(p, q, s);
    if (i % LAPIS === 1) { // enjin menganjak lapisan tengah separuh karung, jadi hujungnya terapung; rapatkan sedikit demi sedikit
      const undur = 0.24 * Math.floor(i / LAPIS) / (im.count / LAPIS - 1) / jejari;
      p.set(p.x - cx, p.y, p.z - cz).applyAxisAngle(atas, undur); p.x += cx; p.z += cz; q.premultiply(pusing.setFromAxisAngle(atas, undur));
    }
    q.multiply(pusing.setFromAxisAngle(atas, (R() - 0.5) * 2 * 0.052 + (R() < 0.5 ? Math.PI : 0)));
    s.set(1 + (R() - 0.5) * 0.08, 1 + (R() - 0.5) * 0.05, 1 + (R() - 0.5) * 0.08);
    let jenis = Math.floor(R() * 3); if (jenis === sebelum) jenis = (jenis + 1) % 3; // karung yang bersebelahan tidak kembar
    sebelum = jenis;
    const terang = 0.86 + R() * 0.24, [r, g, b] = WARNA_LAPIS[i % LAPIS];
    senarai[jenis].push([m.clone().compose(p, q, s), w.clone().setRGB(r * terang, g * terang, b * terang * (0.94 + R() * 0.1))]);
  }
  senarai.forEach((isi, jenis) => {
    if (!isi.length) return;
    const asal = model.getObjectByName('karung' + jenis), baharu = new THREE.InstancedMesh(asal.geometry, Pantulan.tambah(bahanKarung(asal.material)), isi.length);
    baharu.name = asal.name;
    isi.forEach(([mt, warna], i) => { baharu.setMatrixAt(i, mt); baharu.setColorAt(i, warna); });
    baharu.castShadow = baharu.receiveShadow = !!bayang;
    scene.add(baharu);
  });
  im.dispose(); im.geometry.dispose();
  return kotak;
}

// ---------- gambar adunan tanah ----------
// Merah = laterit, hijau = daun luruh, biru = lembap, alfa = variasi terang. Selebihnya rumput.
const N = 1024, X0 = -60, Z0 = -36, LUAS = 120;
let susun = null; // misi.susun: jalan raya, tempat yang selalu dipijak, denai dan bangunan dalam misi semasa

function hingar(benih) {
  const R = D.rawakBenih(benih), S = 256, a = new Float32Array(S * S);
  for (let i = 0; i < a.length; i++) a[i] = R();
  return (x, z) => {
    const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const b0 = (j & 255) * S, b1 = ((j + 1) & 255) * S, k0 = i & 255, k1 = (i + 1) & 255;
    return (a[b0 + k0] * (1 - u) + a[b0 + k1] * u) * (1 - v) + (a[b1 + k0] * (1 - u) + a[b1 + k1] * u) * v;
  };
}
const jarakGaris = (x, z, [ax, az, bx, bz]) => {
  const dx = bx - ax, dz = bz - az, t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0), 1);
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};

// Daun luruh bertimbun di bawah pokok, jadi kedudukannya diambil daripada batang yang sudah dibina.
function petaDaun(scene) {
  const S = 256, a = new Float32Array(S * S), sel = LUAS / S, m = new THREE.Matrix4();
  scene.traverse((o) => {
    const g = o.isInstancedMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters;
    if (!g || (g.height !== 7.5 && g.height !== 17)) return;
    const jejari = g.height === 17 ? 5.5 : 2.9;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      const x = (m.elements[12] - X0) / sel, z = (m.elements[14] - Z0) / sel, r = jejari / sel;
      for (let v = Math.max(0, Math.floor(z - r)); v < Math.min(S, z + r); v++) for (let u = Math.max(0, Math.floor(x - r)); u < Math.min(S, x + r); u++) {
        a[v * S + u] = Math.max(a[v * S + u], 1 - Math.hypot(u + 0.5 - x, v + 0.5 - z) / r);
      }
    }
  });
  return (x, z) => a[Math.floor((z - Z0) / sel) * S + Math.floor((x - X0) / sel)];
}

function gambarAdunan(scene) {
  const data = new Uint8Array(N * N * 4), h1 = hingar(5), h2 = hingar(6), h3 = hingar(7), daun = petaDaun(scene), teduh = Object.values(susun.bina).flatMap((b) => b.kotak);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = X0 + (i + 0.5) / N * LUAS, z = Z0 + (j + 0.5) / N * LUAS, k = (j * N + i) * 4;
    const kasar = h1(x * 0.9, z * 0.9) * 0.6 + h2(x * 2.7, z * 2.7) * 0.4 - 0.5;
    // jalan raya: tepinya tidak lurus, dan dua lorong roda lebih haus daripada tengahnya
    const tepiJalan = Math.max(susun.jalan.z0 - z, z - susun.jalan.z1, 0), tengah = Math.abs(z - (susun.jalan.z0 + susun.jalan.z1) / 2);
    const jalan = (1 - landai(tepiJalan + kasar * 0.9, -0.15, 0.75)) * (1 - 0.35 * (1 - landai(tengah + kasar * 0.5, 0.15, 0.6)));
    let laterit = jalan;
    for (const [px, pz, r] of susun.pijak) laterit = Math.max(laterit, (1 - landai(Math.hypot(x - px, z - pz) + kasar * 1.8, r * 0.55, r * 1.15)) * 0.92);
    for (const g of susun.denai) laterit = Math.max(laterit, (1 - landai(jarakGaris(x, z, g) + kasar * 0.7, 0.15, 0.75)) * 0.7);
    // tiada rumput di bawah lantai bangunan
    for (const k of teduh) laterit = Math.max(laterit, (1 - landai(Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1)) + kasar * 0.8, -0.1, 0.6)) * 0.8);
    // tompok kecil yang gondol di antara rumput
    laterit = Math.max(laterit, landai(h1(x * 0.21 + 40, z * 0.21) + kasar * 0.25, 0.80, 0.95) * 0.6);
    const d = daun(x, z), luruh = d > 0 ? landai(d + kasar * 0.8, 0.12, 0.55) * (1 - laterit) : 0;
    const lembap = landai(h3(x * 0.16, z * 0.16) + kasar * 0.22, 0.70, 0.86) * (0.35 + 0.65 * laterit);
    // Tepi gambar berulang hingga ke hujung dunia, jadi semuanya hilang di tepi kecuali jalan raya, yang diteruskan.
    const tepi = landai(Math.min(x - X0, X0 + LUAS - x, z - Z0, Z0 + LUAS - z), 0.4, 4);
    data[k] = Math.max(laterit * tepi, jalan) * 255; data[k + 1] = luruh * tepi * 255; data[k + 2] = lembap * tepi * 255;
    data[k + 3] = 128 + (h2(x * 0.11, z * 0.11) * 0.7 + h3(x * 0.5, z * 0.5) * 0.3 - 0.5) * 255 * tepi;
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// ---------- bahan tanah ----------
const TANAH = ['rumput', 'laterit', 'daun'];
const PEMBUKA = `
varying vec2 vTanah;
varying vec4 vTebing; // xyz: arah permukaan, w: tinggi. Tanah biasa rata pada tinggi 0.
uniform sampler2D tAdun, tWarna0, tWarna1, tWarna2, tArm0, tArm1, tArm2;
#ifdef TANAH_PENUH
uniform sampler2D tNormal0, tNormal1, tNormal2;
#endif
float terangT(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
`;
// Arah permukaan dikira terus dalam ruang dunia: u ke +X dan v ke +Z. Di tebing sungai, rumput bertukar menjadi lumpur yang basah.
const WARNA = `
vec2 u0 = vTanah / 2.0, u1 = vTanah / 1.9 + 0.37, u2 = vTanah / 1.5 + 0.61;
vec4 adun = texture2D(tAdun, (vTanah - vec2(${X0}.0, ${Z0}.0)) / ${LUAS}.0);
float lumpur = smoothstep(-0.06, -0.42, vTebing.w);
adun = mix(adun, vec4(1.0, 0.0, 0.25 + 0.75 * smoothstep(-0.55, -1.0, vTebing.w), 0.25), lumpur);
vec3 c0 = texture2D(tWarna0, u0).rgb, c1 = texture2D(tWarna1, u1).rgb, c2 = texture2D(tWarna2, u2).rgb;
vec3 a0 = texture2D(tArm0, u0).rgb, a1 = texture2D(tArm1, u1).rgb, a2 = texture2D(tArm2, u2).rgb;
vec3 tinggiT = clamp(vec3(terangT(c0) / 0.11, terangT(c1) / 0.14, terangT(c2) / 0.2), 0.0, 1.0);
#ifdef TANAH_PENUH
// sampel kedua pada skala lain supaya corak tidak kelihatan berulang
mat2 pusing = mat2(0.8, 0.6, -0.6, 0.8);
c0 *= clamp(terangT(texture2D(tWarna0, pusing * u0 * 0.27).rgb) / 0.052, 0.55, 1.6);
c1 *= mix(1.0, clamp(terangT(texture2D(tWarna1, pusing * u1 * 0.23).rgb) / 0.064, 0.6, 1.5), 0.7);
#endif
c0 *= vec3(0.86, 1.30, 0.95) * mix(vec3(1.25, 1.02, 0.95), vec3(0.72, 0.92, 0.80), adun.a);
c1 *= vec3(1.0, 1.22, 0.78) * mix(1.18, 0.86, adun.a);
// bahagian yang tinggi (batu, helai rumput) menembusi lapisan di sebelahnya
vec3 berat = vec3(max(1.0 - adun.r - adun.g, 0.0), adun.r, adun.g);
vec3 aras = berat + tinggiT * 0.6 * step(0.004, berat);
berat = max(aras - (max(aras.x, max(aras.y, aras.z)) - 0.38), 0.0) * step(0.004, berat);
berat /= berat.x + berat.y + berat.z;
float basah = adun.b * (1.0 - 0.5 * tinggiT.y * berat.y);
diffuseColor.rgb = (c0 * berat.x + c1 * berat.y + c2 * berat.z) * mix(1.0, 0.55, basah) * mix(1.0, 0.62, lumpur);
vec3 armT = a0 * berat.x + a1 * berat.y + a2 * berat.z;
`;
const NORMAL = `
#ifdef TANAH_PENUH
vec2 nT = (texture2D(tNormal0, u0).xy * berat.x + texture2D(tNormal1, u1).xy * berat.y + texture2D(tNormal2, u2).xy * berat.z) * 2.0 - 1.0;
nT *= mix(1.3, 0.5, basah);
normal = normalize((viewMatrix * vec4(normalize(vTebing.xyz) + vec3(nT.x, 0.0, -nT.y), 0.0)).xyz);
#endif
`;
const BAYANG = `
float bayangT = mix(1.0, armT.r, 0.9);
reflectedLight.indirectDiffuse *= bayangT;
reflectedLight.indirectSpecular *= bayangT * mix(0.5, 1.0, basah);
`;

function bahanTanah(scene, penuh) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), adun = gambarAdunan(scene), seragam = { tAdun: { value: adun } };
  TANAH.forEach((nama, i) => [['tWarna', 'warna'], ['tArm', 'arm'], ...(penuh ? [['tNormal', 'normal']] : [])].forEach(([u, jenis]) => {
    const t = Aset.tekstur(nama + '-' + jenis);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = penuh ? 8 : 2;
    seragam[u + i] = { value: t };
  }));
  if (penuh) m.defines.TANAH_PENUH = '';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, seragam);
    sh.vertexShader = 'varying vec2 vTanah;\nvarying vec4 vTebing;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 duniaT = modelMatrix * vec4(transformed, 1.0);\nvTanah = duniaT.xz; vTebing = vec4(mat3(modelMatrix) * objectNormal, duniaT.y);');
    let f = PEMBUKA + sh.fragmentShader;
    for (const [asal, baharu] of [['#include <map_fragment>', WARNA], ['#include <normal_fragment_maps>', NORMAL],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mix(armT.g, 0.22, basah * 0.85), 0.05, 1.0);'], ['#include <aomap_fragment>', BAYANG]]) f = f.replace(asal, baharu);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'tanah-nyata' + penuh;
  m.userData.adun = adun;
  return Pantulan.tambah(D.tandaLinear(m));
}

function tanah(scene, G) {
  const o = scene.getObjectByName('tanah');
  o.material = bahanTanah(scene, G.kualiti !== 'rendah');
  if (susun.sungai) tebing(scene, o.material);
  return o;
}

// ---------- tebing sungai ----------
// Satah tanah berakhir pada garis lurus. Jalur ini menyambungnya dengan pinggir yang tidak rata dan cerun lumpur hingga ke bawah air, di kedua-dua belah sungai.
// Setiap baris: jarak dari pinggir rumput dan tinggi. Di tempat mendarat (susun.sungai.darat) pinggirnya dekat, supaya jeti dan perahu tidak tertimbus.
const CERUN = [[0, -0.07], [0.22, -0.40], [0.62, -0.82], [1.1, -1.12], [2.3, -1.7]];
function tebing(scene, bahan) {
  const { darat, dekat, jauh } = susun.sungai, n1 = hingar(21), n2 = hingar(22), titik = [], segi = [], xs = [];
  for (let x = -160; x < -64; x += 6) xs.push(x); for (let x = -64; x < 64; x += 0.5) xs.push(x); for (let x = 64; x <= 160; x += 6) xs.push(x);
  for (const [z0, arah, y0, lebar] of [[dekat, -1, 0, 1.5], [jauh, 1, -0.1, 3]]) {
    const mula = titik.length / 3, baris = CERUN.length + 2;
    xs.forEach((x) => {
      const landaiDarat = arah > 0 ? 1 : Math.min(1, ...darat.map(([d, r]) => landai(Math.abs(x - d), r, r + 2.5)));
      const c = 0.12 + landaiDarat * lebar * (n1(x * 0.17 + 9, z0) * 0.75 + n2(x * 0.7, z0) * 0.25), kasar = (n2(x * 1.3, z0 + 3) - 0.5) * 0.16;
      const letak = (d, y) => titik.push(x, y, z0 + arah * d);
      letak(0, y0); letak(c * 0.6, y0 + 0.004);
      for (const [d, y] of CERUN) letak(c + d * (0.8 + n2(x * 0.9, z0 + 7) * 0.5), Math.min(y0, y + (d ? kasar : 0)));
    });
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < baris - 1; j++) {
      const a = mula + i * baris + j, b = a + baris;
      segi.push(...(arah < 0 ? [a, b, b + 1, a, b + 1, a + 1] : [a, b + 1, b, a, a + 1, b + 1]));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3)); g.setIndex(segi); g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(titik.length / 3 * 2), 2));
  const o = new THREE.Mesh(g, bahan);
  o.name = 'tebing'; o.receiveShadow = true;
  scene.add(o);
}

// ---------- rumput ----------
const BILANGAN = { tinggi: 6000, sederhana: 2500, rendah: 600 };
const SEL = 32; // meter: rumput dibahagikan supaya kawasan di luar pandangan tidak dilukis

// Tiada rumput di atas jalan raya, di dalam bangunan atau di tanah yang gondol. Jalan raya dan kubu dikosongkan 1.2 m.
function bolehRumput(G) {
  const kotak = G.kotak.filter((k) => !k.lalu).map((k) => ({ k, jarak: k.rendah && k.y1 === 1.08 ? 1.2 : 0.6 }));
  const { data } = G.adunTanah.image;
  return (x, z) => {
    if (z < -36 || Math.abs(x) > 62 || z > 70) return false;
    if (z > susun.jalan.z0 - 1.2 && z < susun.jalan.z1 + 1.2) return false;
    for (const { k, jarak } of kotak) if (x > k.x0 - jarak && x < k.x1 + jarak && z > k.z0 - jarak && z < k.z1 + jarak) return false;
    if (x < X0 || x >= X0 + LUAS || z >= Z0 + LUAS) return true;
    return data[(Math.floor((z - Z0) / LUAS * N) * N + Math.floor((x - X0) / LUAS * N)) * 4] < 90; // bukan di atas tanah gondol
  };
}

// Argumen sama seperti Dunia.binaRumput. Pulangkan senarai InstancedMesh.
function rumput(scene, bil, terima, R) {
  if (!bil) return null;
  const model = Aset.klon('rumput').akar, bahan = model.getObjectByName('rumpun0').material;
  // angin enjin: ambil pengubah shadernya daripada satu rumpun lama yang tidak dilukis
  const contoh = rumputAsal({ add() {} }, 1, () => true, () => 0.5), angin = contoh.material.onBeforeCompile;
  contoh.dispose(); contoh.geometry.dispose();
  bahan.onBeforeCompile = (sh) => {
    angin(sh);
    // kedua-dua belah bilah menerima cahaya yang sama
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
  };
  bahan.customProgramCacheKey = () => 'rumput-nyata';
  Pantulan.tambah(bahan);
  const kumpulan = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler(), tompok = hingar(12);
  let n = 0;
  for (let cubaan = 0; n < bil && cubaan < bil * 40; cubaan++) {
    // lebih separuh ditanam di sekitar balai, tempat pemain berada
    const dekat = R() < 0.6, x = dekat ? (R() - 0.5) * 52 : (R() - 0.5) * 96, z = dekat ? -35.9 + R() * 51.9 : -33.5 + R() * 80;
    if (tompok(x * 0.35, z * 0.35) < R() * 0.75 || !terima(x, z)) continue;
    const jenis = Math.floor(R() * 3), kunci = jenis + ':' + Math.floor(x / SEL) + ':' + Math.floor(z / SEL), sk = 0.8 + R() * 0.7;
    m.compose(p.set(x, 0, z), q.setFromEuler(e.set((R() - 0.5) * 0.2, R() * 6.283, (R() - 0.5) * 0.2)), s.set(sk, sk * (0.75 + R() * 0.5), sk));
    if (!kumpulan.has(kunci)) kumpulan.set(kunci, { jenis, isi: [] });
    const terang = 0.75 + R() * 0.5;
    kumpulan.get(kunci).isi.push([m.clone(), new THREE.Color(terang * (0.9 + R() * 0.35), terang, terang * (0.8 + R() * 0.3))]);
    n++;
  }
  return [...kumpulan.values()].map(({ jenis, isi }) => {
    const im = new THREE.InstancedMesh(model.getObjectByName('rumpun' + jenis).geometry, bahan, isi.length);
    im.name = 'rumpun' + jenis; im.receiveShadow = true;
    isi.forEach(([mt, w], i) => { im.setMatrixAt(i, mt); im.setColorAt(i, w); });
    scene.add(im);
    return im;
  });
}

// Bina peta misi dengan karung baharu, kemudian ganti tanah dan tanam rumput.
function binaPeta(peta, G) {
  kubu = []; susun = G.misi.susun;
  const { binaKubuPasir, binaRumput } = D;
  D.binaKubuPasir = kubuPasir; D.binaRumput = () => null;
  try { peta(); } finally { Object.assign(D, { binaKubuPasir, binaRumput }); }
  G.adunTanah = tanah(G.scene, G).material.userData.adun;
  rumput(G.scene, BILANGAN[G.kualiti], bolehRumput(G), D.rawakBenih(99));
}

// Orang yang berlutut memerlukan 0.8 m dari tembok, supaya lutut dan kakinya tidak menembusi karung.
function dalamKubu(x, z) {
  for (const [cx, cz, jejari] of kubu) {
    const d = Math.hypot(x - cx, z - cz), k = (jejari - 0.8) / d;
    if (d < jejari + 0.4 && k < 1) return { x: cx + (x - cx) * k, z: cz + (z - cz) * k };
  }
  return { x, z };
}

// Misi menggerakkan orang terus ke tujuannya, walaupun ada tembok di tengah jalan. Orang yang berlari menyusur tepi tembok pada kelajuan yang sama,
// dan orang yang menuju ke dalam kubu masuk melalui bukaannya. r: {x, z, tuju, o} seperti rakan dan keluarga dalam enjin.
const LUANG = 0.75;
function elakKubu(r) {
  if (!r.tuju && !r.selepas) return;
  const { x, z } = r;
  for (const k of kubu) {
    const [cx, cz, jejari, mula, akhir] = k;
    const jauh = (q) => Math.hypot(q.x - cx, q.z - cz), d = jauh(r);
    if (r.tuju && !r.selepas && !r.masuk && d > jejari && jauh(r.tuju) < jejari + 0.4) {
      const a = (mula + akhir) / 2 + Math.PI; // tengah bukaan
      r.selepas = dalamKubu(r.tuju.x, r.tuju.z); r.tuju = { x: cx + Math.cos(a) * (jejari + 0.4), z: cz + Math.sin(a) * (jejari + 0.4) };
    }
    let sudut = Math.atan2(r.z - cz, r.x - cx); if (sudut < mula) sudut += Math.PI * 2;
    const tepi = 0.5 / jejari;
    if (!r.masuk && d > jejari - 0.3 && d < jejari + LUANG && (sudut < akhir + tepi || sudut > mula + Math.PI * 2 - tepi)) {
      const R = jejari + LUANG, susur = r.tembok === k, langkah = susur ? Math.hypot(x - r.lx, z - r.lz) : 0;
      let a = susur ? Math.atan2(r.lz - cz, r.lx - cx) : Math.atan2(r.z - cz, r.x - cx);
      const beza = r.tuju ? Math.atan2(Math.sin(Math.atan2(r.tuju.z - cz, r.tuju.x - cx) - a), Math.cos(Math.atan2(r.tuju.z - cz, r.tuju.x - cx) - a)) : 0;
      if (!susur || Math.abs(beza) < 2) r.arah = Math.sign(beza); // hampir bertentangan: jangan berpatah balik
      a += r.arah * Math.min(langkah / R, Math.abs(beza));
      r.tembok = k; r.x = cx + Math.cos(a) * R; r.z = cz + Math.sin(a) * R;
    } else if (r.tembok === k && d > jejari + LUANG + 0.3) r.tembok = null;
  }
  if (r.selepas && (!r.tuju || Math.hypot(r.tuju.x - r.x, r.tuju.z - r.z) < 0.6)) { r.tuju = r.selepas; r.selepas = null; r.masuk = true; }
  const dx = r.x - (r.lx ?? x), dz = r.z - (r.lz ?? z), g = r.o.g;
  r.lx = r.x; r.lz = r.z;
  if ((r.x === x && r.z === z) || !(dx || dz)) return;
  g.position.x = r.x; g.position.z = r.z;
  g.rotation.y = Math.atan2(dx, dz); if ('putar' in r) r.putar = g.rotation.y; // menghadap arah larian yang sebenar
}

export const Latar = { kubuPasir, tanah, rumput, binaPeta, dalamKubu, elakKubu };
window.Latar = Latar;
