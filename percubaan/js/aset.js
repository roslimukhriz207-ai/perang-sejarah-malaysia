// Memuat turun, menyimpan dan menyalin model serta tekstur percubaan.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import senarai from '../aset/senarai.json';

const HAD_SENYAP = 30000; // ms tanpa data baharu sebelum muat turun dianggap gagal
const SERENTAK = 4;

const siap = new Map();   // nama -> Texture atau GLTF
const sedang = new Map(); // nama -> { janji, diterima, isyarat, berubah }

export class RalatAset extends Error {
  constructor(fail, sebab) { super('Gagal memuatkan ' + fail + ': ' + sebab); this.name = 'RalatAset'; this.fail = fail; }
}

function rekod(nama) {
  if (!senarai[nama]) throw new Error('aset.js: tiada dalam senarai.json: ' + nama);
  return senarai[nama];
}

async function muatTurun(nama, kerja) {
  const { fail, bait, sha } = rekod(nama);
  const pemutus = new AbortController(), putus = () => pemutus.abort();
  if (kerja.isyarat.aborted) putus();
  kerja.isyarat.addEventListener('abort', putus);
  let jam = 0;
  const undur = () => { clearTimeout(jam); jam = setTimeout(putus, HAD_SENYAP); };
  try {
    undur();
    const r = await fetch('aset/' + fail + '?v=' + sha.slice(0, 8), { signal: pemutus.signal });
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

let ktx2 = null;
async function pentafsir() {
  if (!ktx2) {
    const lukis = new THREE.WebGLRenderer({ canvas: document.createElement('canvas') });
    ktx2 = new KTX2Loader().setTranscoderPath('basis/').detectSupport(lukis);
    lukis.dispose(); lukis.forceContextLoss();
  }
  // KTX2Loader mengingati kegagalan memuatkan basis/, jadi pentafsir baharu diperlukan untuk cubaan seterusnya
  const ini = ktx2;
  let jam = 0;
  try {
    await Promise.race([ini.init(), new Promise((_, gagal) => { jam = setTimeout(() => gagal(new Error('basis/ tidak menjawab')), HAD_SENYAP); })]);
  } catch (e) { if (ktx2 === ini) ktx2 = null; throw e; } finally { clearTimeout(jam); }
  return ini;
}

async function tafsir(nama, isi) {
  const k = await pentafsir();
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
    for (const t of Object.values(o.material)) if (t && t.isTexture) t.anisotropy = 4;
  });
  return g;
}

function ambil(nama, isyarat, berubah) {
  let kerja = sedang.get(nama);
  if (kerja && !kerja.isyarat.aborted) { kerja.berubah = berubah; return kerja.janji; }
  kerja = { diterima: 0, isyarat, berubah };
  kerja.janji = muatTurun(nama, kerja).then((isi) => tafsir(nama, isi)).then(
    (hasil) => { siap.set(nama, hasil); },
    (e) => { throw new RalatAset(rekod(nama).fail, e.message); }
  ).finally(() => { if (sedang.get(nama) === kerja) sedang.delete(nama); });
  kerja.janji.catch(() => {}); // fail lain mungkin gagal selepas ralat pertama sudah dilaporkan
  sedang.set(nama, kerja);
  return kerja.janji;
}

// Fail yang sudah siap atau masih dimuat turun tidak diminta semula. Gagal pada ralat pertama.
async function muat(nama, { kemajuan = () => {}, isyarat = new AbortController().signal } = {}) {
  const jumlah = nama.reduce((n, x) => n + rekod(x).bait, 0);
  let gagal = false; // selepas gagal, fail yang masih dimuat turun tidak boleh menutup mesej ralat
  const lapor = () => gagal || kemajuan(nama.reduce((n, x) => n + (siap.has(x) ? rekod(x).bait : sedang.has(x) ? sedang.get(x).diterima : 0), 0), jumlah);
  const giliran = nama.filter((x) => !siap.has(x));
  lapor();
  await Promise.all(Array.from({ length: SERENTAK }, async () => {
    while (giliran.length && !gagal) {
      try { await ambil(giliran.shift(), isyarat, lapor); lapor(); } catch (e) { gagal = true; throw e; }
    }
  }));
}

function dapat(nama) {
  if (!siap.has(nama)) throw new Error('aset.js: belum dimuatkan: ' + nama);
  return siap.get(nama);
}

// Buang salinan dalam kad grafik selepas permainan tamat. Data asal kekal, jadi permainan seterusnya menghantarnya semula.
function lepas() {
  for (const a of siap.values()) {
    if (a.isTexture) { a.dispose(); continue; }
    a.scene.traverse((m) => {
      if (!m.isMesh) return;
      m.geometry.dispose();
      for (const t of Object.values(m.material)) if (t && t.isTexture) t.dispose();
    });
  }
}

export const Aset = {
  muat, lepas,
  ada: (nama) => siap.has(nama),
  tekstur: dapat,
  klon: (nama) => { const g = dapat(nama); return { akar: clone(g.scene), klip: g.animations }; }
};
window.Aset = Aset;
