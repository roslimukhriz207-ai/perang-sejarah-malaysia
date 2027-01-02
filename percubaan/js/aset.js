// Memuat turun, menyimpan dan menyalin model serta tekstur percubaan.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { Ringkas } from './ringkas.js';
import senarai from '../aset/senarai.json';

// Folder skrip ini. Halaman utama berada di atas folder ini, jadi alamat fail tidak boleh mengikut halaman.
const FOLDER = new URL('.', document.currentScript ? document.currentScript.src : document.baseURI).href;
const HAD_SENYAP = 30000; // ms tanpa data baharu sebelum muat turun dianggap gagal
const SERENTAK = 4;

const siap = new Map();   // nama -> Texture atau GLTF
const mentah = new Map(); // nama -> bait yang sudah diterima tetapi masih menunggu pembuka tekstur
const sedang = new Map(); // nama -> { janji, diterima, isyarat, berubah }

export class RalatAset extends Error {
  constructor(fail, sebab) { super('Gagal memuatkan ' + fail + ': ' + sebab); this.name = 'RalatAset'; this.fail = fail; }
}

// Kad grafik atau pelayar tidak dapat menjalankan enjin 3D. Mencuba lagi tidak membantu.
export class RalatGrafik extends Error {
  constructor(sebab) { super(sebab); this.name = 'RalatGrafik'; }
}

function rekod(nama) {
  if (!senarai[nama]) throw new Error('aset.js: tiada dalam senarai.json: ' + nama);
  return senarai[nama];
}

async function muatTurun(alamat, bait, kerja) {
  const pemutus = new AbortController(), putus = () => pemutus.abort();
  if (kerja.isyarat.aborted) putus();
  kerja.isyarat.addEventListener('abort', putus);
  let jam = 0;
  const undur = () => { clearTimeout(jam); jam = setTimeout(putus, HAD_SENYAP); };
  try {
    undur();
    const r = await fetch(alamat, { signal: pemutus.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const isi = new Uint8Array(bait), aliran = r.body.getReader();
    for (;;) {
      const { done, value } = await aliran.read();
      if (done) break;
      if (kerja.diterima + value.length > bait) { putus(); throw new Error('fail terlalu besar'); }
      isi.set(value, kerja.diterima);
      kerja.diterima += value.length;
      undur(); kerja.berubah();
    }
    if (kerja.diterima !== bait) throw new Error('fail tidak lengkap');
    return isi.buffer;
  } finally {
    clearTimeout(jam);
    kerja.isyarat.removeEventListener('abort', putus);
  }
}

// Pembuka tekstur mampat. Failnya dimuat turun seperti fail lain, kemudian diberikan kepada KTX2Loader sebagai Blob.
const pembuka = new Map(); // alamat -> alamat Blob
let penafsir = null;       // { janji, siap, isyarat }

function sediaPenafsir(isyarat) {
  if (penafsir && (penafsir.siap || !penafsir.isyarat.aborted)) return penafsir.janji;
  const ini = penafsir = { isyarat, siap: false };
  let lukis;
  try { lukis = new THREE.WebGLRenderer({ canvas: document.createElement('canvas') }); } catch (e) { penafsir = null; throw new RalatGrafik(e.message); }
  const urus = new THREE.LoadingManager().setURLModifier((alamat) => pembuka.get(alamat) || alamat);
  const ktx2 = new KTX2Loader(urus).setTranscoderPath(FOLDER + 'basis/').detectSupport(lukis);
  lukis.dispose(); lukis.forceContextLoss();
  ini.janji = Promise.all(Object.entries(SAIZ_BASIS).map(async ([fail, bait]) => {
    const alamat = FOLDER + 'basis/' + fail;
    if (pembuka.has(alamat)) return;
    try {
      pembuka.set(alamat, URL.createObjectURL(new Blob([await muatTurun(alamat, bait, { diterima: 0, isyarat, berubah() {} })])));
    } catch (e) { throw new RalatAset(fail, e.message); }
  })).then(() => ktx2.init()).then(() => { ini.siap = true; return ktx2; });
  ini.janji.catch(() => { if (penafsir === ini) penafsir = null; });
  return ini.janji;
}

async function tafsir(k, nama, isi) {
  if (rekod(nama).jenis === 'ktx2') {
    const t = await new Promise((ok, gagal) => k.parse(isi, ok, gagal));
    t.name = nama;
    return t;
  }
  const g = await new GLTFLoader().setKTX2Loader(k).setMeshoptDecoder(MeshoptDecoder).parseAsync(isi, '');
  // warna dalam glTF sudah linear, jadi Dunia.linearkan tidak boleh menukarnya sekali lagi
  g.scene.traverse((o) => {
    if (!o.material) return;
    window.Dunia.tandaLinear(o.material);
    if (o.material.transmission) o.material.transmission = 0; // satu bahan kaca sahaja memaksa three.js melukis seluruh adegan dua kali
    for (const t of Object.values(o.material)) if (t && t.isTexture) t.anisotropy = 4;
  });
  // versi jauh (jauh_<bahagian> atau <senjata>_jauh) dikeluarkan daripada model, supaya klon hanya melukis versi dekat
  g.jauh = {};
  const jauh = [];
  g.scene.traverse((o) => { if (o.isMesh && /^jauh_|_jauh$/.test(o.name)) jauh.push(o); });
  for (const o of jauh) {
    const nama = o.name.replace(/^jauh_|_jauh$/, ''), asal = g.scene.getObjectByName(nama);
    o.removeFromParent();
    if (!asal || !asal.isMesh || !Ringkas.sambung(asal, o)) g.jauh[nama] = o; // versi ringkas yang berkongsi bucu disambung ke jala asalnya
  }
  return g;
}

function ambil(nama, isyarat, berubah) {
  let kerja = sedang.get(nama);
  if (kerja && !kerja.isyarat.aborted) { kerja.berubah = berubah; return kerja.janji; }
  const { fail, bait, sha } = rekod(nama);
  kerja = { diterima: 0, isyarat, berubah };
  kerja.janji = (async () => {
    if (!mentah.has(nama)) mentah.set(nama, await muatTurun(FOLDER + 'aset/' + fail + '?v=' + sha.slice(0, 8), bait, kerja));
    const k = await sediaPenafsir(isyarat), isi = mentah.get(nama);
    mentah.delete(nama); // pentafsiran mengosongkan bait ini, jadi ia tidak boleh dicuba dua kali
    siap.set(nama, await tafsir(k, nama, isi));
  })().catch((e) => { throw e instanceof RalatAset || e instanceof RalatGrafik ? e : new RalatAset(fail, e.message); })
    .finally(() => { if (sedang.get(nama) === kerja) sedang.delete(nama); });
  kerja.janji.catch(() => {}); // fail lain mungkin gagal selepas ralat pertama sudah dilaporkan
  sedang.set(nama, kerja);
  return kerja.janji;
}

// Fail yang sudah diterima atau masih dimuat turun tidak diminta semula. Gagal pada ralat pertama.
async function muat(nama, { kemajuan = () => {}, isyarat = new AbortController().signal } = {}) {
  const jumlah = nama.reduce((n, x) => n + rekod(x).bait, 0);
  let gagal = false; // selepas gagal, fail yang masih dimuat turun tidak boleh menutup mesej ralat
  const lapor = () => gagal || kemajuan(nama.reduce((n, x) => n + (siap.has(x) || mentah.has(x) ? rekod(x).bait : sedang.has(x) ? sedang.get(x).diterima : 0), 0), jumlah);
  const giliran = nama.filter((x) => !siap.has(x));
  const berhenti = (e) => { gagal = true; throw e; };
  const penafsirSiap = giliran.length && sediaPenafsir(isyarat).catch(berhenti); // dahulu, supaya komputer tanpa WebGL 2 tidak memuat turun apa-apa
  lapor();
  await Promise.all([penafsirSiap, ...Array.from({ length: SERENTAK }, async () => {
    while (giliran.length && !gagal) {
      await ambil(giliran.shift(), isyarat, lapor).catch(berhenti);
      lapor();
    }
  })]);
}

function dapat(nama) {
  if (!siap.has(nama)) throw new Error('aset.js: belum dimuatkan: ' + nama);
  return siap.get(nama);
}

// Buang salinan dalam kad grafik selepas permainan tamat. Data asal kekal, jadi permainan seterusnya menghantarnya semula.
function lepas() {
  for (const a of siap.values()) {
    if (a.isTexture) { a.dispose(); continue; }
    const buang = (m) => {
      if (!m.isMesh) return;
      m.geometry.dispose();
      for (const t of Object.values(m.material)) if (t && t.isTexture) t.dispose();
    };
    a.scene.traverse(buang);
    Object.values(a.jauh).forEach(buang);
  }
}

// Lupakan fail yang tidak digunakan oleh misi seterusnya, supaya ingatan tidak bertambah dengan setiap misi. Pelayar masih menyimpan failnya.
const buangKecuali = (nama) => { for (const n of [...siap.keys()]) if (!nama.includes(n)) siap.delete(n); };

export const Aset = {
  muat, lepas, buangKecuali,
  ada: (nama) => siap.has(nama),
  tekstur: dapat,
  jauh: (nama) => dapat(nama).jauh, // {bahagian: jala}, dikongsi: jangan ubah
  klon: (nama) => { const g = dapat(nama); return { akar: clone(g.scene), klip: g.animations }; }
};
window.Aset = Aset;
