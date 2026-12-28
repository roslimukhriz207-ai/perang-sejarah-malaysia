// Malam tanpa bulan di Bukit Kepong: cahaya datang dari dua pelita, bintang dan api sahaja.
// Enjin mengira semula suasana pada setiap bingkai mulai peringkat 4, jadi yang diubah di sini ialah masukannya.
import * as THREE from 'three';
const D = window.Dunia;

const MALAM = { kabut: '#070b12', atas: '#04070e', ufuk: '#0a121e', hemiL: '#26354f', hemiT: '#0c0f08', hemi: 0.85, bulan: '#8fa3c8', bulanI: 0.10, tumpat: 0.016 };
// kualiti rendah dilukis tanpa gred warna, jadi gambarnya lebih gelap; cahaya langitnya dikuatkan
const suasana = (kualiti) => ({ malam: { ...MALAM, hemi: MALAM.hemi * (kualiti === 'rendah' ? 2.4 : 1) } });
const NYALA = [[5, -12.6], [16, -21]]; // pelita yang menyala; yang pertama paling dekat dengan pemain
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

// Tanpa bulan, musuh yang jauh hilang dalam gelap. Cahaya tepi enjin dikuatkan mengikut jarak pada bahan musuh.
// Bahan dalam dunia.js dikongsi mengikut warna, juga oleh watak lama lain dan misi lain, jadi nilainya disifarkan pada permulaan setiap misi.
const uJauh = { value: 0 }, KUAT_JAUH = 3;
function terangJauh(m) {
  if (m.userData.jauh || !m.customProgramCacheKey().startsWith('rim')) return;
  m.userData.jauh = true;
  const asal = m.onBeforeCompile, kunci = m.customProgramCacheKey() + ' jauh';
  m.onBeforeCompile = (sh) => {
    asal(sh);
    if (!sh.fragmentShader.includes('* uRim *')) throw new Error('malam.js: cahaya tepi dalam dunia.js sudah berubah');
    sh.uniforms.uJauh = uJauh;
    sh.fragmentShader = 'uniform float uJauh;\n' + sh.fragmentShader.replaceAll('* uRim *', '* uRim * (1.0 + uJauh * smoothstep(6.0, 20.0, vViewPosition.z)) *');
  };
  m.customProgramCacheKey = () => kunci;
  m.needsUpdate = true;
}

let G = null, lampu = [], pokok = [], bingkai = 0;

// Dipanggil selepas peta misi dibina dan sebelum enjin membina cahaya: susun pelita supaya yang menyala mendapat lampu.
function sediaPelita(permainan) {
  G = permainan; lampu = []; pokok = []; bingkai = 0;
  kuatPantulan();
  if (G.jelajah) return;
  const nyala = NYALA.map(([x, z]) => G.pelita.find((p) => p.x === x && p.z === z)), gelap = new THREE.MeshStandardMaterial({ color: 0x2b2620, roughness: 0.35 });
  const padam = G.pelita.filter((p) => !nyala.includes(p));
  padam.forEach((p) => { p.padam = true; p.lampu.material = gelap; });
  G.pelita = [...nyala, ...padam];
}

// Dipanggil selepas enjin membina cahaya dan langit.
function pasang() {
  if (G.jelajah) return;
  const L = G.langit;
  L.bintang.material.size = 2; L.bintang.material.color.set(0xd2e4d8); // satu piksel sahaja menjadi titik ungu selepas kesan kanta
  L.bulan.visible = false; L.cakera.removeFromParent();
  Object.defineProperty(L.mat.uniforms.uBulanKuat, 'value', { get: () => 0, set() {} });
  // awan tanpa cahaya bulan hampir hitam; kabus tanah juga tidak lagi berkilat
  const awan = L.mat.uniforms.uAwan.value, kabus = G.kabusTanah && G.kabusTanah.mat.uniforms.uKuat;
  awan.copy = function (c) { return THREE.Color.prototype.copy.call(this, c).multiplyScalar(0.35 + 0.65 * G.subuh); };
  if (kabus) { let kuat = kabus.value; Object.defineProperty(kabus, 'value', { get: () => kuat * (0.3 + 0.7 * G.subuh), set(v) { kuat = v; } }); }
  // kilauan pada sungai ialah pantulan bulan, jadi ia hanya muncul semula bersama cahaya subuh
  const kilau = G.air.mat.uniforms.uKilau, warna = kilau.value.clone(), kini = new THREE.Color();
  Object.defineProperty(kilau, 'value', { get: () => kini.copy(warna).multiplyScalar(landai(G.subuh, 0.5, 0.9)) });
  // cahaya langit: dari atas pada waktu malam, kemudian turun ke arah matahari terbit tanpa melompat
  G.bulan.position.set = function () { this.x = 70; this.y = 110 - 70 * landai(G.subuh, 0, 0.6); this.z = 30; return this; };

  // bahan dikongsi oleh semua musuh, jadi seorang contoh sudah cukup
  D.binaOrang('pengganas', { senjata: true, senjataJenis: 'moden' }).g.traverse((o) => { if (o.isMesh) terangJauh(o.material); });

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
    if (o.isInstancedMesh && sfera(o).radius > 25) pokok.push(o);
  });
  pokok = pokok.filter((o) => o.castShadow);
}

const sfera = (o) => { const b = o.isInstancedMesh ? o : o.geometry; b.computeBoundingSphere(); return b.boundingSphere; };

// Enjin hanya menandakan bayang pada kualiti tinggi. Pada sederhana, tandakan benda di sekitar pelita sahaja.
function bayangSederhana(o) {
  o.receiveShadow = true;
  const bola = sfera(o);
  o.updateWorldMatrix(true, false);
  const pusat = bola.center.clone().applyMatrix4(o.matrixWorld);
  o.castShadow = !o.material.transparent && !/^rumpun/.test(o.name) && bola.radius < 12 && pusat.distanceTo(lampu[0].position) < JARAK + bola.radius;
}

function kemaskini() {
  if (G.jelajah) return;
  kuatPantulan();
  // kelipan pelita dalam misi ini lebih lembut daripada kelipan enjin; mulai peringkat 4 enjin menetapkannya semula
  const malam = 2.2 * (1 - G.subuh);
  uJauh.value = KUAT_JAUH * (1 - G.subuh) * (1 - Math.min(1, G.apiMaks)); // api menerangi musuh dengan sendirinya
  lampu.forEach((l, i) => { l.intensity = malam * (0.95 + 0.05 * Math.sin(G.masa * 9 + i * 3) * Math.sin(G.masa * 3.7 + i)); });
  if (!BAYANG[G.kualiti].length) return;
  if (G.kualiti === 'sederhana') for (const { o } of [...G.musuh, ...G.rakan]) if (!o.berbayang) { o.berbayang = true; o.g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); }
  // Bayang pelita dan bayang langit dikemas kini bergilir-gilir. Bingkai pertama membina kedua-duanya.
  const giliran = bingkai++ % 2 === 0, langit = G.bulan.shadow;
  if (bingkai === 1) return;
  lampu.forEach((l) => { l.shadow.autoUpdate = false; l.shadow.needsUpdate = giliran; });
  langit.autoUpdate = false; langit.needsUpdate = !giliran && (G.subuh > 0 || bingkai % 8 === 0);
  pokok.forEach((o) => { o.castShadow = !giliran; });
}

const padamJauh = () => { uJauh.value = 0; };

export const Malam = { suasana, persekitaran, sediaPelita, pasang, kemaskini, padamJauh };
