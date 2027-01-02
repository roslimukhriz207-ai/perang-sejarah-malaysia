// Malam tanpa bulan di Bukit Kepong: cahaya datang dari dua pelita, bintang dan api sahaja.
// Enjin mengira semula suasana pada setiap bingkai mulai peringkat 4, jadi yang diubah di sini ialah masukannya.
import * as THREE from 'three';
import { Sungai } from './sungai.js';
const D = window.Dunia;

const MALAM = { kabut: '#070b12', atas: '#04070e', ufuk: '#0a121e', hemiL: '#26354f', hemiT: '#0c0f08', hemi: 0.85, bulan: '#8fa3c8', bulanI: 0.10, tumpat: 0.016 };
// kualiti rendah dilukis tanpa gred warna, jadi gambarnya lebih gelap; cahaya langitnya dikuatkan
const suasana = (kualiti) => ({ malam: { ...MALAM, hemi: MALAM.hemi * (kualiti === 'rendah' ? 2.4 : 1) } });
const JARAK = 18, KUAT = 7;
const BAYANG = { tinggi: [1024, 1024], sederhana: [512], rendah: [] };
const landai = (x, a, b) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

// Gambar pantulan enjin, tanpa titik terang bulan. Titik itu terletak pada muka +Y dan -Z; bahagian itu diganti dengan pantulan cerminnya.
function persekitaran(asal, renderer) {
  const t = asal(renderer);
  for (const [muka, x, tinggi] of [[2, 0, 0.5], [5, 0.5, 1]]) {
    const c = t.image[muka], n = c.width, g = c.getContext('2d');
    g.save(); g.translate(n, 0); g.scale(-1, 1);
    g.drawImage(c, (0.5 - x) * n, 0, n / 2, n * tinggi, (0.5 - x) * n, 0, n / 2, n * tinggi);
    g.restore();
  }
  t.needsUpdate = true;
  return t;
}

// Bahan yang tidak didaftarkan dalam dunia.js mengambil pantulan terus daripada adegan; samakan kekuatannya dengan yang lain.
function kuatPantulan() {
  G.scene.environmentIntensity = G.jelajah ? 0.8 : 0.35 + 0.35 * G.subuh;
  G.sceneModel.environmentIntensity = G.jelajah ? 1 : 0.6;
}

// Tanpa bulan, musuh yang jauh hilang dalam gelap. Tepi badan mereka diterangkan sedikit mengikut jarak, dengan warna suasana enjin.
const uJauh = { value: 0 }, uTepi = { value: new THREE.Color() }, KUAT_JAUH = { tinggi: 2.6, sederhana: 2.6, rendah: 1.7 };
const rimAsal = D.setRim;
D.setRim = (r, g, b) => { rimAsal(r, g, b); const k = (0.2126 * r + 0.7152 * g + 0.0722 * b) * 0.65; uTepi.value.setRGB(r * 0.35 + k, g * 0.35 + k, b * 0.35 + k); }; // kurang biru, supaya warna kain tidak berubah
function terangJauh(m) {
  if (m.userData.jauh) return;
  m.userData.jauh = true;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uJauh, uTepi });
    sh.fragmentShader = 'uniform float uJauh;\nuniform vec3 uTepi;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float tepi = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.4);
        reflectedLight.indirectDiffuse += diffuseColor.rgb * uTepi * (tepi * 0.3 + 0.32) * uJauh * smoothstep(6.0, 20.0, vViewPosition.z); }`);
  };
  m.customProgramCacheKey = () => 'tepi-jauh';
  m.needsUpdate = true;
}

let G = null, lampu = [], pokok = [], bingkai = 0;

// Dipanggil selepas peta misi dibina dan sebelum enjin membina cahaya: susun pelita supaya yang menyala mendapat lampu.
function sediaPelita(permainan) {
  G = permainan; lampu = []; pokok = []; bingkai = 0;
  kuatPantulan();
  if (G.jelajah) return;
  const nyala = G.pelita.filter((p) => p.nyala), gelap = new THREE.MeshStandardMaterial({ color: 0x2b2620, roughness: 0.35 });
  const padam = G.pelita.filter((p) => !nyala.includes(p));
  padam.forEach((p) => { p.padam = true; p.lampu.material = gelap; });
  G.pelita = [...nyala, ...padam];
}

// Fajar terbit di timur sahaja: jalur cahaya rendah yang sejuk pada mulanya, kemudian jingga di tempat matahari akan terbit. Langit barat kekal kebiruan.
// Warnanya dalam ruang yang sama dengan langit enjin, yang dipangkatkan 2.2 pada akhir shader.
const { uFajar, uTimur } = Sungai, SEJUK = new THREE.Color().setRGB(0.36, 0.40, 0.48), JINGGA = new THREE.Color().setRGB(0.46, 0.27, 0.12);
function langitFajar(m) {
  Object.assign(m.uniforms, { uFajar, uTimur });
  m.fragmentShader = Sungai.FAJAR + m.fragmentShader
    .replace('void main(){ float y=vD.y;', 'void main(){ float y=vD.y; float timur = timurF(vD); vec3 uUfukA = ufukF(uUfuk, uAtas, timur);')
    .replace('mix(uUfuk,uAtas,', 'mix(uUfukA,uAtas,').replace('mix(uUfuk,uBawah,', 'mix(uUfukA,uBawah,')
    .replace(' gl_FragColor', ' c += cahayaF(timur, y);\n gl_FragColor');
  m.needsUpdate = true;
}
function fajar() {
  const t = G.jelajah ? 0 : G.subuh;
  uTimur.value = landai(t, 0, 0.3);
  uFajar.value.copy(SEJUK).lerp(JINGGA, landai(t, 0.15, 0.55)).multiplyScalar(landai(t, 0, 0.14) * (1 - 0.35 * landai(t, 0.7, 1)));
}

// Dipanggil selepas enjin membina cahaya dan langit.
function pasang() {
  fajar(); Sungai.pasang(G);
  if (G.jelajah) { // kekuatan asal dipilih untuk pelita dan api pada waktu malam; di bawah matahari ia menutup dinding putih balai dengan silau
    if (G.pasca && G.pasca.hdr) G.pasca.bloom.strength = 0.12;
    return;
  }
  const L = G.langit;
  L.bintang.material.size = 2; // satu piksel sahaja menjadi titik ungu selepas kesan kanta
  L.bintang.material.color.set(G.pasca ? 0xaabef0 : 0xc3cbe4); // gred warna menghangatkan gambar; warna ini menjadi putih selepasnya
  Object.defineProperty(L.bintang.material, 'opacity', { get: () => 0.8 * (1 - landai(G.subuh, 0.06, 0.5)), set() {} }); // bintang hilang sebelum matahari terbit
  L.bulan.visible = false; L.cakera.removeFromParent();
  langitFajar(L.mat);
  Object.defineProperty(L.mat.uniforms.uBulanKuat, 'value', { get: () => 0, set() {} });
  // awan tanpa cahaya bulan hampir hitam; kabus tanah juga tidak lagi berkilat
  const awan = L.mat.uniforms.uAwan.value, kabus = G.kabusTanah && G.kabusTanah.mat.uniforms.uKuat;
  awan.copy = function (c) { return THREE.Color.prototype.copy.call(this, c).multiplyScalar(0.35 + 0.65 * G.subuh); };
  if (kabus) { const w = G.kabusTanah.mat.uniforms.uWarna.value; w.copy = function (c) { return THREE.Color.prototype.copy.call(this, c).multiplyScalar(0.72); }; w.copy(w); } // putih penuh kelihatan seperti pasir di bawah pokok
  if (kabus) { let kuat = kabus.value; Object.defineProperty(kabus, 'value', { get: () => kuat * (0.3 + 0.7 * G.subuh), set(v) { kuat = v; } }); }
  // tanpa bulan, sungai memantulkan langit yang hampir hitam; warna enjin dibuat untuk malam berbulan
  const langitAir = G.air.mat.uniforms.uLangit.value;
  langitAir.copy = function (c) { return THREE.Color.prototype.copy.call(this, c).multiplyScalar(0.45 + 0.55 * landai(G.subuh, 0, 0.4)); };
  langitAir.copy(langitAir);
  // kilauan pada sungai ialah pantulan bulan, jadi ia hanya muncul semula bersama cahaya subuh
  const kilau = G.air.mat.uniforms.uKilau, warna = kilau.value.clone(), kini = new THREE.Color();
  Object.defineProperty(kilau, 'value', { get: () => kini.copy(warna).multiplyScalar(landai(G.subuh, 0.5, 0.9)) });
  // cahaya langit: dari atas pada waktu malam, kemudian turun ke arah matahari terbit tanpa melompat
  G.bulan.position.set = function () { this.x = 70; this.y = 110 - 70 * landai(G.subuh, 0, 0.6); this.z = 30; return this; };

  const saiz = BAYANG[G.kualiti];
  lampu = G.lampu.filter((l, i) => { l.visible = !G.pelita[i].padam; return l.visible; });
  lampu.forEach((l, i) => {
    l.color.set(0xffa64d).convertSRGBToLinear().multiplyScalar(KUAT); D.tandaLinear(l);
    l.decay = 2; l.distance = JARAK;
    if (!saiz[i]) return;
    l.castShadow = true; l.shadow.mapSize.set(saiz[i], saiz[i]); l.shadow.camera.near = 0.3; l.shadow.camera.far = JARAK;
    l.shadow.radius = 3; // tanpa bias: three.js melukis sisi belakang objek ke dalam peta bayang, dan bias memisahkan bayang daripada kakinya
  });
  if (!saiz.length) return;
  // Pokok jauh dari pelita, tetapi setiap jenis ialah satu InstancedMesh besar yang akan dilukis pada setiap muka bayang.
  G.scene.traverse((o) => {
    if (!o.isMesh || !o.material.isMeshStandardMaterial) return;
    if (G.kualiti === 'sederhana') bayangSederhana(o);
    if (o.userData.pokok || (o.isInstancedMesh && sfera(o).radius > 25)) pokok.push(o);
  });
  pokok = pokok.filter((o) => o.castShadow);
}

const sfera = (o) => { const b = o.isInstancedMesh ? o : o.geometry; b.computeBoundingSphere(); return b.boundingSphere; };

// Enjin hanya menandakan bayang pada kualiti tinggi. Pada sederhana, tandakan benda di sekitar pelita sahaja.
function bayangSederhana(o) {
  o.receiveShadow = true;
  if (o.userData.pokok) return;
  const bola = sfera(o);
  o.updateWorldMatrix(true, false);
  const pusat = bola.center.clone().applyMatrix4(o.matrixWorld);
  o.castShadow = !o.material.transparent && bola.radius < 12 && pusat.distanceTo(lampu[0].position) < JARAK + bola.radius;
}

function kemaskini() {
  Sungai.kemaskini(G);
  if (G.jelajah) return;
  kuatPantulan(); fajar();
  // kelipan pelita dalam misi ini lebih lembut daripada kelipan enjin; mulai peringkat 4 enjin menetapkannya semula
  const malam = 2.2 * (1 - G.subuh);
  // Api menerangi musuh juga, tetapi tidak cukup bagi pakaian yang gelap, dan semakin kurang apabila hari semakin cerah.
  // Sejurus sebelum matahari terbit, baju kelabu hampir sama cerah dengan sungai di belakangnya, jadi terang ini hanya padam apabila hari sudah siang.
  uJauh.value = KUAT_JAUH[G.kualiti] * (1 - G.subuh ** 3) * (1 - 0.5 * Math.min(1, G.apiMaks) * Math.max(0, 1 - G.subuh / 0.6));
  lampu.forEach((l, i) => { l.intensity = malam * (0.95 + 0.05 * Math.sin(G.masa * 9 + i * 3) * Math.sin(G.masa * 3.7 + i)); });
  if (!BAYANG[G.kualiti].length) return;
  // Bayang pelita dan bayang langit dikemas kini bergilir-gilir. Bingkai pertama membina kedua-duanya.
  const giliran = bingkai++ % 2 === 0, langit = G.bulan.shadow;
  if (bingkai === 1) return;
  lampu.forEach((l) => { l.shadow.autoUpdate = false; l.shadow.needsUpdate = giliran; });
  langit.autoUpdate = false; langit.needsUpdate = !giliran && (G.subuh > 0 || bingkai % 8 === 0);
  pokok.forEach((o) => { o.castShadow = !giliran; });
}

const padamJauh = () => { uJauh.value = 0; };

export const Malam = { suasana, persekitaran, sediaPelita, pasang, kemaskini, terangJauh, padamJauh };
