// Bangunan dan benda nyata di Bukit Kepong. Modelnya dibina dengan alat/model/tukang.py; bahannya dipasang di sini supaya semuanya berkongsi gambar.
import * as THREE from 'three';
import { Aset } from './aset.js';
import { Pantulan } from './pantulan.js';

const D = window.Dunia, perlindunganAsal = D.binaPerlindungan;

// Atribut daripada tukang.py. color: warna dan alfa (cat, karat atau kotoran); uv1: x = cahaya sekeliling, y = nombor rawak setiap keping.
const PEMBUKA = `
varying vec2 vKeping;
varying vec3 vDunia;
uniform float uHangus;
uniform float uBara;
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
kasarB = 0.92;`,
  // atap daun yang sudah lama: kelabu di tempat yang terdedah, perang di celah, dan lumut di sana sini
  atap: `
float helaiB = terangB(diffuseColor.rgb) / 0.0856, tuaB = hingarB(vDunia.xz * 0.9 + vDunia.yy * 1.1) * 0.6 + hingarB(vDunia.xz * 4.0 + vDunia.yy * 3.0) * 0.4;
diffuseColor.rgb = vColor.rgb * mix(vec3(0.150, 0.098, 0.056), vec3(0.120, 0.108, 0.088), tuaB) * (0.18 + 0.86 * helaiB) * (0.8 + 0.4 * vKeping.y);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.040, 0.056, 0.022) * (0.4 + 0.7 * helaiB), smoothstep(0.62, 0.95, tuaB * 0.7 + vColor.a) * 0.55);
kasarB = 0.95;`,
  // kulit kayu; hujung yang dipotong menunjukkan gelang tahunan, dan uv di situ ialah jarak dari pusat batang
  kulit: `
if (vColor.a > 0.5) {
  float jejariB = length(vMapUv), sudutB = atan(vMapUv.y, vMapUv.x), gelang = sin((jejariB + 0.012 * hingarB(vec2(sudutB * 1.6, 3.0))) * 420.0) * 0.5 + 0.5;
  diffuseColor.rgb = vColor.rgb * mix(vec3(0.30, 0.20, 0.13), vec3(0.52, 0.42, 0.34), smoothstep(0.0, 0.8, gelang)) * (0.7 + 0.4 * hingarB(vMapUv * 45.0)) * (0.72 + 0.28 * smoothstep(0.3, 0.05, jejariB)) * (1.0 - 0.35 * smoothstep(0.004, 0.0, abs(fract(sudutB * 1.4 + vKeping.y) - 0.5) * jejariB));
} else diffuseColor.rgb *= vColor.rgb * 0.92;
kasarB = 0.93;`,
  // besi bercat, tanah liat dan kain kanvas: warnanya daripada bucu; alfa = karat
  besi: `
float jalur = hingarB(vMapUv * vec2(31.0, 17.0) + vKeping.y * 23.0) * 0.6 + hingarB(vMapUv * 110.0) * 0.4;
float karat = smoothstep(0.55, 0.88, jalur * 0.62 + vColor.a);
diffuseColor.rgb = mix(vColor.rgb * (0.72 + 0.5 * jalur), vec3(0.125, 0.048, 0.020) * (0.5 + jalur), karat);
kasarB = mix(0.62, 0.94, karat);`
};
// Kayu menjadi perang dahulu, kemudian arang; bahagian atas dinding lebih cepat, dan setiap papan berlainan sedikit. uHangus 0 hingga 1.
const HANGUS = `
if (uHangus > 0.0) {
  float polaB = hingarB(vDunia.xy * vec2(0.55, 0.9) + vDunia.zz * vec2(0.5, 0.2)) * 0.36 + hingarB(vDunia.xy * vec2(1.6, 7.0) + vDunia.zz * vec2(1.5, 0.3)) * 0.18 + vKeping.y * 0.10 - clamp(vDunia.y - 1.5, 0.0, 3.0) * 0.05;
  float majuB = uHangus * 1.5 - polaB - 0.2, arang = smoothstep(0.0, 0.30, majuB);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.34, 0.22, 0.13), smoothstep(-0.30, 0.05, majuB) * min(uHangus * 6.0, 1.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.011, 0.010) * (0.6 + 1.6 * hingarB(vMapUv * vec2(20.0, 44.0))), arang);
  kasarB = mix(kasarB, 0.95, arang); logamB *= 1.0 - arang;
  #ifdef BAKAR
  // bara: garis nipis yang terputus-putus di tempat arang sedang merebak, dan di celah-celah kayu yang sudah menjadi arang
  float celahB = smoothstep(0.66, 0.98, hingarB(vDunia.xy * vec2(6.0, 34.0) + vDunia.zz * 5.0) * 0.55 + hingarB(vDunia.xy * vec2(23.0, 90.0) + vDunia.zz * 21.0) * 0.45) * smoothstep(0.55, 0.9, hingarB(vDunia.xy * 1.1 + vDunia.zz * 0.9 + 7.0));
  // jarak dalam meter dari sempadan arang, supaya garis itu sentiasa kira-kira 3 cm walaupun api merebak perlahan
  float dariB = majuB / max(length(vec2(dFdx(majuB), dFdy(majuB))) / max(length(fwidth(vDunia)), 1e-5), 0.04);
  float garisB = smoothstep(0.0, 0.008, dariB) * smoothstep(0.045, 0.02, dariB) * smoothstep(0.40, 0.70, hingarB(vDunia.xy * vec2(7.0, 15.0) + vDunia.zz * 8.0));
  totalEmissiveRadiance += vec3(1.1, 0.17, 0.012) * uBara * (garisB * 0.9 + arang * celahB * 0.8);
  #endif
}
`;
// Bumbung balai melendut, kemudian kepingan zinknya jatuh ke dalam satu demi satu. Kira-kira separuh tinggal di tempatnya.
const JATUH = `
#if defined(BAKAR) && defined(ZINK)
if (uHangus > 0.0) {
  vec2 dariPusat = duniaB.xz - uPusat, lendut = max(1.0 - dariPusat * dariPusat / vec2(60.0, 22.0), 0.0);
  float turun = uv1.y < 0.5 ? clamp((uHangus - 0.42 - uv1.y * 0.8) * 6.0, 0.0, 1.0) : 0.0;
  duniaB.y -= uHangus * uHangus * lendut.x * lendut.y * (0.45 + 0.35 * sin(duniaB.x * 1.3 + 0.7));
  duniaB.y = mix(duniaB.y, min(duniaB.y, 1.25 + 0.5 * uv1.y), turun * turun);
  duniaB.xz = uPusat + mix(dariPusat, clamp(dariPusat, vec2(-6.6, -3.6), vec2(6.6, 3.6)), turun);
  mvPosition = viewMatrix * duniaB; gl_Position = projectionMatrix * mvPosition;
}
#endif
`;
// Atap daun habis dimakan api dan meninggalkan kasaunya.
const LUBANG = `
#if defined(BAKAR) && defined(ATAP)
if (uHangus > 0.25) {
  float baki = hingarB(vDunia.xz * 1.1 + 4.0) * 0.62 + hingarB(vDunia.xz * 4.3) * 0.38 - (uHangus - 0.25) * 0.72;
  if (baki < 0.0) discard;
  totalEmissiveRadiance += vec3(2.4, 0.5, 0.05) * uBara * smoothstep(0.07, 0.0, baki);
}
#endif
`;
const uBara = { value: 1 }; // kelipan bara; dikira oleh api.js

// pusat: [x, z] bangunan yang boleh terbakar di hadapan pemain; null bagi yang lain
function bahan(jenis, hangus, penuh, asal, pusat) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true });
  if (jenis === 'tanda') m.map = asal.map;
  else {
    const g = { batu: 'papan', besi: 'zink' }[jenis] || jenis, t = (n) => { const x = Aset.tekstur(g + '-' + n); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = penuh ? 8 : 2; return x; };
    m.map = t('warna');
    if (jenis === 'papan' || jenis === 'zink') m.roughnessMap = t('arm');
    if (penuh && jenis !== 'batu' && jenis !== 'besi') m.normalMap = t('normal');
  }
  if (jenis === 'zink') m.side = THREE.DoubleSide;
  m.name = jenis; m.userData.hangus = hangus;
  if (pusat) m.defines = { ...m.defines, BAKAR: 1, [jenis.toUpperCase()]: 1 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uHangus = hangus; sh.uniforms.uBara = uBara;
    if (pusat) sh.uniforms.uPusat = { value: new THREE.Vector2(...pusat) };
    sh.vertexShader = 'attribute vec2 uv1;\nvarying vec2 vKeping;\nvarying vec3 vDunia;\nuniform float uHangus;\nuniform vec2 uPusat;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 duniaB = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nduniaB = instanceMatrix * duniaB;\n#endif\nduniaB = modelMatrix * duniaB;\nvKeping = uv1; vDunia = duniaB.xyz;' + JATUH);
    let f = PEMBUKA + sh.fragmentShader;
    for (const [lama, baharu] of [
      ['#include <color_fragment>', 'float kasarB = 0.8, logamB = 0.0;\n' + (m.roughnessMap ? 'kasarB = texture2D(roughnessMap, vRoughnessMapUv).g;\n' : '') + (WARNA[jenis] || '') + HANGUS + LUBANG],
      ...(jenis === 'kulit' ? [['#include <normal_fragment_maps>', 'vec3 rataB = normal;\n#include <normal_fragment_maps>\nif (vColor.a > 0.5) normal = rataB;']] : []), // hujung yang dipotong licin
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kasarB, 0.05, 1.0);'],
      ['#include <metalnessmap_fragment>', 'float metalnessFactor = logamB;'],
      // cahaya sekeliling terhalang sepenuhnya; lampu terus hanya sedikit, kerana bayangnya dilukis oleh peta bayang
      ['#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vKeping.x;\nreflectedLight.indirectSpecular *= vKeping.x * vKeping.x;\nreflectedLight.directDiffuse *= mix(0.45, 1.0, vKeping.x);']
    ]) f = f.replace(lama, baharu);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'bangunan-' + jenis + penuh + !!pusat;
  return Pantulan.tambah(D.tandaLinear(m));
}

// bilik yang diterangi lampu minyak: cahayanya sudah dibakar. Enjin menukar warnanya apabila bangunan terbakar.
function bahanDalam() {
  const m = D.tandaLinear(new THREE.MeshBasicMaterial({ map: Aset.tekstur('papan-warna'), vertexColors: true }));
  m.name = 'dalam';
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= ' + (G.jelajah ? '3.5' : '14.0') + ';'); }; // gambar kayu itu gelap; pada waktu siang bilik hanya mendapat cahaya dari tingkap
  m.customProgramCacheKey = () => 'bilik' + G.jelajah;
  return m;
}

// Penutup perahu: hanya kedalamannya ditulis, selepas bahagian dalam perahu dan sebelum air, jadi air tidak dilukis di dalam perahu.
const TUTUP = 1, AIR = 2;
const bahanTutup = () => Object.assign(new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }), { name: 'tutup' });

// ---------- peta yang sedang dibina ----------
let G = null, sama = null, barisan = null; // sama: bahan yang dikongsi oleh benda yang tidak terbakar; barisan: benda yang dilukis sekali gus
const penuh = () => G.kualiti !== 'rendah', bayang = () => G.kualiti === 'tinggi';

// Pasang bahan pada setiap jala. Bahan dipilih mengikut nama jala, bukan nama bahan: pemampat menggabungkan bahan yang serupa.
function pasangBahan(model, jenis, hangus, pusat = null) {
  model.traverse((x) => {
    if (!x.isMesh) return;
    if (!jenis.has(x.name)) jenis.set(x.name, x.name === 'dalam' ? bahanDalam() : x.name === 'tutup' ? bahanTutup() : bahan(x.name, hangus, penuh(), x.material, pusat));
    x.material = jenis.get(x.name);
    if (x.name === 'tutup') x.renderOrder = TUTUP;
    if (x.name === 'dalam' || x.name === 'tutup') return;
    x.castShadow = bayang() && x.name !== 'tanda'; x.receiveShadow = bayang();
  });
  return model;
}

const TERBAKAR = new Set(['balai', 'berek']);
// Bangunan yang boleh terbakar: bahannya sendiri, supaya bangunan lain tidak turut hangus. Bentuk pulangannya seperti Dunia.binaRumah.
function rumah(nama, x, z, putar = 0) {
  const hangus = { value: 0 }, group = new THREE.Group();
  group.name = nama;
  group.add(pasangBahan(Aset.klon(nama).akar, new Map(), hangus, TERBAKAR.has(nama) ? [x, z] : null));
  group.position.set(x, 0, z); group.rotation.y = putar;
  group.userData.hangus = hangus;
  G.tempat.add(group);
  return { group, kotak: [] };
}

// Satu benda biasa. induk null: pemanggil meletakkannya sendiri. hangus: benda yang turut terbakar mendapat bahannya sendiri.
function benda(nama, x = 0, y = 0, z = 0, putar = 0, induk = G.tempat, hangus = null) {
  const o = pasangBahan(Aset.klon(nama).akar, hangus ? new Map() : sama, hangus || { value: 0 });
  if (hangus) o.userData.hangus = hangus;
  o.name = nama; o.position.set(x, y, z); o.rotation.y = putar;
  if (induk) induk.add(o);
  return o;
}

// Benda yang banyak dilukis sekali gus, jadi ia dikumpulkan dahulu dan dibina oleh binaBarisan().
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), ATAS = new THREE.Vector3(0, 1, 0);
function letak(nama, x, y, z, putar = 0, skala = 1) {
  if (!barisan.has(nama)) barisan.set(nama, []);
  barisan.get(nama).push(new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromAxisAngle(ATAS, putar), _s.setScalar(skala)));
}
function binaBaris(nama, matriks, induk = G.tempat) {
  const model = pasangBahan(Aset.klon(nama).akar, sama, { value: 0 }), jala = [];
  model.updateMatrixWorld(true);
  model.traverse((x) => {
    if (!x.isMesh) return;
    const im = new THREE.InstancedMesh(x.geometry, x.material, matriks.length);
    im.name = nama + '_' + x.name; im.castShadow = x.castShadow; im.receiveShadow = x.receiveShadow;
    matriks.forEach((m, i) => im.setMatrixAt(i, _m.multiplyMatrices(m, x.matrixWorld)));
    induk.add(im); jala.push(im);
  });
  return jala;
}

// Titik berlindung musuh: kotak pejalnya daripada enjin, jadi permainan tidak berubah. Benda diputar supaya panjangnya sama dengan kotak itu.
const LINDUNG = { balak: 'balak', tong: 'tong', kereta: 'kereta', tunggul: 'tunggul' };
// Kotak pejal itu untuk berjalan sahaja. Peluru berhenti pada bentuk yang kelihatan: [separuh panjang, separuh tebal, bawah, atas].
// Jejari roda dan pagar kereta lembu terbuka, jadi hanya lantainya menghentikan peluru.
const BENTUK = { balak: [[1.1, 0.33, 0, 0.68], [1.01, 0.28, 0.68, 1.2]], tong: [[0.93, 0.29, 0, 0.885], [0.91, 0.11, 0.885, 1.01], [0.76, 0.09, 1.01, 1.11]], tunggul: [[0.43, 0.43, 0, 1.25]], kereta: [[1.18, 0.6, 0.71, 0.86]] };
function kotakPeluru(k, jenis) {
  const x = (k.x0 + k.x1) / 2, z = (k.z0 + k.z1) / 2, melintang = k.x1 - k.x0 >= k.z1 - k.z0;
  return BENTUK[jenis].map(([p, t, y0, y1]) => { const a = melintang ? p : t, b = melintang ? t : p; return { x0: x - a, x1: x + a, y0, y1, z0: z - b, z1: z + b, lalu: true }; });
}
let acakLindung = null;
function perlindungan(x, z, arahX, arahZ, jenis, R) {
  const kotak = perlindunganAsal(new THREE.Scene(), x, z, arahX, arahZ, jenis, R), melintang = Math.abs(arahX) < Math.abs(arahZ);
  letak(LINDUNG[jenis], x, 0, z, (melintang || jenis === 'tunggul' ? 0 : Math.PI / 2) + (acakLindung() < 0.5 ? Math.PI : 0) + (jenis === 'tunggul' ? acakLindung() * 6.28 : 0));
  Object.assign(kotak, { jenis, tembus: true });
  return { kotak, peluru: kotakPeluru(kotak, jenis) };
}

// Peti Sten: terbuka, dan senapangnya hilang apabila pemain mengambilnya. Kedudukannya ialah pusat peti, seperti peti lama.
function petiSten(x, z) {
  const g = new THREE.Group(), [asal] = Object.values(Aset.jauh('sten')), sten = new THREE.Mesh(asal.geometry, Pantulan.tambah(asal.material.clone()));
  D.tandaLinear(sten.material);
  g.name = 'petiSten';
  g.add(benda('peti_sten', 0, -0.23, 0, 0, null), sten);
  sten.rotation.set(0, Math.PI / 2, Math.PI / 2 - 0.12); sten.position.set(0.14, 0.13, 0.02);
  sten.visible = !G.adaKedua;
  g.position.set(x, 0.23, z);
  G.tempat.add(g);
  return Object.assign(g, { ambil() { sten.visible = false; } });
}

// ---------- lampu ----------
// Tiang di sudut halaman: mentol di bawah tudung besi biasa. Lampu di tangga: pelita tangan yang digantung pada tiang.
const GANTUNG = { sudut: ['tiang_lampu', 0.36, 3.335], tangga: ['tiang_pelita', 0.30, 2.13] };
function lampuTiang(x, z, jenis, putar = 0) {
  const [model, luar, y] = GANTUNG[jenis], px = x + Math.cos(putar) * luar, pz = z - Math.sin(putar) * luar;
  letak(model, x, 0, z, putar);
  const nyala = D.tandaLinear(new THREE.MeshBasicMaterial()); nyala.color.setRGB(5.5, 3.0, 1.1);
  let lampu;
  if (jenis === 'sudut') { lampu = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 8), nyala); lampu.position.set(px, y, pz); G.tempat.add(lampu); }
  else {
    const o = Aset.klon('pelita').akar;
    o.traverse((m) => { if (m.isMesh) { if (/glass/.test(m.name)) { m.material = nyala; lampu = m; } else { m.material = Pantulan.tambah(m.material); m.castShadow = m.receiveShadow = false; } } }); // terlalu dekat dengan nyala: bayangnya memenuhi seluruh halaman
    o.position.set(px, y - 0.115, pz); o.rotation.y = 0.5; o.name = 'pelita_tangga';
    G.tempat.add(o);
  }
  return { x: px, y, z: pz, lampu };
}

// Bina peta: semua benda pejal dan bangunan masuk ke G.tempat.
function binaPeta(peta, permainan) {
  G = permainan; sama = new Map(); barisan = new Map(); acakLindung = D.rawakBenih(77);
  G.tempat = new THREE.Group(); G.tempat.name = 'tempat'; G.scene.add(G.tempat);
  peta();
  for (const [nama, m] of barisan) binaBaris(nama, m);
  barisan = null;
  G.air.mesh.renderOrder = AIR;
}

export const Tempat = { rumah, benda, letak, binaBaris, perlindungan, petiSten, lampuTiang, binaPeta, uBara };
window.Tempat = Tempat;
