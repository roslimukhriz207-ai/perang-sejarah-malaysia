// Memampatkan model dan tekstur ke percubaan/aset/, kemudian menulis senarai.json.
// Jalankan selepas ambil.py: node alat/model/mampat.mjs [nama ...]   (tanpa nama = semua)
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRTextureBasisu } from '@gltf-transform/extensions';
import { listTextureSlots, quantize, reorder, simplifyPrimitive } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const jalan = promisify(execFile);
const AKAR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SUMBER = path.join(AKAR, 'binaan/sumber');
const MODEL = path.join(AKAR, 'binaan/model');       // hasil skrip Blender, <nama>.glb
const KELUAR = path.join(AKAR, 'percubaan/aset');
const KTX = path.join(SUMBER, 'ktx/usr');
const env = { ...process.env, PATH: path.join(KTX, 'bin') + ':' + process.env.PATH, LD_LIBRARY_PATH: path.join(KTX, 'lib') };

// [fail Poly Haven, jenis, lebar]. ETC1S untuk warna, UASTC untuk normal dan arm (AO, kasar, logam).
const TEKSTUR = {
  'laterit-warna': ['red_laterite_soil_stones_diff', 'warna', 2048],
  'laterit-normal': ['red_laterite_soil_stones_nor_gl', 'normal', 1024],
  'laterit-arm': ['red_laterite_soil_stones_arm', 'data', 1024],
  'rumput-warna': ['sparse_grass_diff', 'warna', 2048],
  'rumput-normal': ['sparse_grass_nor_gl', 'normal', 1024],
  'rumput-arm': ['sparse_grass_arm', 'data', 1024],
  'daun-warna': ['brown_mud_leaves_01_diff', 'warna', 2048],
  'daun-normal': ['brown_mud_leaves_01_nor_gl', 'normal', 1024],
  'daun-arm': ['brown_mud_leaves_01_arm', 'data', 1024],
  // kayu dan zink dikongsi oleh semua bangunan
  'papan-warna': ['weathered_plank_siding_diff', 'warna', 1024],
  'papan-normal': ['weathered_plank_siding_nor_gl', 'normal', 1024],
  'papan-arm': ['weathered_plank_siding_arm', 'data', 1024],
  'zink-warna': ['corrugated_iron_02_diff', 'warna', 1024],
  'zink-normal': ['corrugated_iron_02_nor_gl', 'normal', 1024],
  'zink-arm': ['corrugated_iron_02_arm', 'data', 1024],
  'atap-warna': ['thatch_roof_angled_diff', 'warna', 1024],
  'atap-normal': ['thatch_roof_angled_nor_gl', 'normal', 1024],
  'kulit-warna': ['bark_brown_02_diff', 'warna', 1024],
  'kulit-normal': ['bark_brown_02_nor_gl', 'normal', 1024],
  // pokok
  'kulit_getah-warna': ['bark_platanus_diff', 'warna', 1024],
  'kulit_getah-normal': ['bark_platanus_nor_gl', 'normal', 1024],
  'kulit_kelapa-warna': ['palm_tree_bark_diff', 'warna', 512],
  'kulit_kelapa-normal': ['palm_tree_bark_nor_gl', 'normal', 512]
};
// Gambar yang dilukis oleh daunan.py, pokok.py dan api.py dalam binaan/model. Warnanya mempunyai alfa. Nyala dan asap ialah ukuran (haba, cahaya, tebal), bukan warna.
const LUKISAN = { 'ranting-warna': 'warna', 'ranting-normal': 'normal', 'jauh-warna': 'warna', 'jauh-normal': 'normal', nyala: 'data', asap: 'data' };

// Model yang dipegang pemain dilihat dari sangat dekat, jadi warnanya juga UASTC supaya tidak berpetak-petak.
const DEKAT = new Set(['raifel-no4', 'sten', 'tangan', 'smle', 'slr', 'm4', 'gpmg', 'lantak', 'snider', 'istinggar', 'meriam_tangan', 'tangan_lama', 'tangan_rejimen', 'tangan_askar', 'tangan_atm']);
// Normal pakaian orang dimampatkan lebih kuat (ralat purata 1.2 darjah, tidak kelihatan). Muka dan tangan kekal pada mutu terbaik.
const ORANG = new Set(['polis', 'tambahan', 'penyerang', 'wanita', 'budak_l', 'budak_p', 'kampung', 'rejimen', 'jepun', 'askar', 'atm', 'penceroboh', 'pahlawan', 'british', 'portugis']);

async function ktx(masuk, keluar, jenis, lebar, alfa = false, dekat = false, rdo = 1) {
  const warna = jenis === 'warna', saluran = alfa ? 'R8G8B8A8' : 'R8G8B8';
  await jalan('ktx', ['create', '--format', saluran + (warna ? '_SRGB' : '_UNORM'), '--assign-tf', warna ? 'srgb' : 'linear',
    ...(lebar ? ['--width', String(lebar), '--height', String(lebar)] : []), '--generate-mipmap',
    ...(warna && !dekat ? ['--encode', 'basis-lz', '--clevel', '2', '--qlevel', '160'] : ['--encode', 'uastc', '--uastc-quality', '2', '--uastc-rdo', '--uastc-rdo-l', String(rdo), '--zstd', '18']),
    ...(jenis === 'normal' ? ['--normalize'] : []),
    masuk, keluar], { env });
}

const lukisan = (nama) => ktx(path.join(MODEL, nama + '.png'), path.join(KELUAR, nama + '.ktx2'), LUKISAN[nama], 0, LUKISAN[nama] !== 'normal');
const tekstur = (nama) => ktx(path.join(SUMBER, 'polyhaven', TEKSTUR[nama][0] + '.jpg'), path.join(KELUAR, nama + '.ktx2'), TEKSTUR[nama][1], TEKSTUR[nama][2]);

// Benda yang mempunyai versi ringkas untuk dilihat dari jauh, dan jarak paling jauh bentuknya boleh lari (meter). Lihat percubaan/js/ringkas.js.
const RINGKAS = { karung: 0.012, ...Object.fromEntries(['kereta', 'balak', 'tong', 'tunggul', 'balai', 'berek', 'rumah', 'pejabat', 'dapur', 'rumah_jauh', 'jeti'].map((n) => [n, 0.02])) };

// Nod <nama>_jauh: senarai segi tiga yang lebih pendek, memakai bucu jala asal.
function ringkaskan(akar, ralat) {
  for (const n of akar.getRoot().listNodes().filter((n) => n.getMesh())) {
    const p = n.getMesh().listPrimitives()[0], sudut = p.getIndices().getArray(), P = p.getAttribute('POSITION').getArray(), U = p.getAttribute('TEXCOORD_0')?.getArray(), sama = new Map();
    // bucu yang berbeza normalnya sahaja dicantum, jika tidak setiap tepi dianggap sempadan
    const wakil = Array.from({ length: P.length / 3 }, (_, i) => { const k = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]].map((v) => v.toFixed(5)).join() + (U ? '|' + U[i * 2] + ',' + U[i * 2 + 1] : ''); if (!sama.has(k)) sama.set(k, i); return sama.get(k); });
    const lembut = n.getName().startsWith('karung'), asal = Uint32Array.from(sudut, (v) => (lembut ? wakil[v] : v));
    const [i] = MeshoptSimplifier.simplify(asal, new Float32Array(P), 3, 0, ralat, ['ErrorAbsolute', 'Prune', ...(lembut ? ['Permissive'] : [])]);
    if (i.length > sudut.length * 0.75) continue; // tidak berbaloi
    const baharu = akar.createPrimitive().setMaterial(p.getMaterial()).setIndices(akar.createAccessor().setType('SCALAR').setArray(sudut.constructor.from(i)).setBuffer(akar.getRoot().listBuffers()[0]));
    for (const s of p.listSemantics()) baharu.setAttribute(s, p.getAttribute(s));
    const nod = akar.createNode(n.getName() + '_jauh').setMesh(akar.createMesh(n.getName() + '_jauh').addPrimitive(baharu));
    akar.getRoot().listScenes()[0].addChild(nod);
    console.log('  ringkas', n.getName(), sudut.length / 3, '->', i.length / 3);
  }
}

// Orang lima kempen lain memakai pakaian yang lebih berlapis, jadi kainnya dipermudah supaya seorang yang lengkap tidak melebihi 30,000 segi tiga.
// [bahagian segi tiga yang dikekalkan, jarak paling jauh permukaannya boleh lari (meter)]
const PERMUDAH = { rejimen: [0.95, 0.001], askar: [0.95, 0.001], atm: [0.84, 0.002], jepun: [0.84, 0.002], penceroboh: [0.78, 0.002], pahlawan: [0.74, 0.002], british: [0.66, 0.003], portugis: [0.66, 0.003] };
function permudahkan(akar, nisbah, ralat) {
  const siap = new Set(); // dua pakaian yang sama bentuk berkongsi senarai segi tiga
  for (const n of akar.getRoot().listNodes().filter((n) => n.getMesh() && !/^(jauh_|kulit_|mata_|kening_|rambut_)/.test(n.getName()))) for (const p of n.getMesh().listPrimitives()) {
    const sudut = p.getIndices().getArray();
    if (sudut.length < 3 * 800 || siap.has(p.getIndices())) continue;
    siap.add(p.getIndices());
    const [i] = MeshoptSimplifier.simplify(Uint32Array.from(sudut), new Float32Array(p.getAttribute('POSITION').getArray()), 3, Math.floor(sudut.length * nisbah / 3) * 3, ralat, ['ErrorAbsolute']);
    p.getIndices().setArray(sudut.constructor.from(i));
    console.log('  permudah', n.getName(), sudut.length / 3, '->', i.length / 3);
  }
}

// Jala dan animasi dimampatkan dengan meshopt. Tekstur dimampatkan mengikut kegunaannya, sama seperti tekstur tanah.
async function model(nama) {
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'mampat-')), keluar = path.join(KELUAR, nama + '.glb');
  try {
    await jalan(path.join(AKAR, 'node_modules/.bin/gltf-transform'), ['optimize', path.join(MODEL, nama + '.glb'), path.join(tmp, 'a.glb'),
      '--compress', 'false', '--texture-compress', 'false', ...['flatten', 'join', 'instance', 'palette', 'simplify', 'prune'].flatMap((x) => ['--' + x, 'false'])], { env });
    await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
    const akar = await io.read(path.join(tmp, 'a.glb'));
    akar.createExtension(KHRTextureBasisu).setRequired(true);
    // versi jauh: jala yang sama dengan bilangan segi tiga yang ditetapkan oleh jauh.py
    for (const n of akar.getRoot().listNodes().filter((n) => n.getExtras().segi)) {
      const { segi, ...lain } = n.getExtras(), p = n.getMesh().listPrimitives()[0], ada = p.getIndices().getCount() / 3;
      if (ada > segi) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: segi / ada, error: 1 });
      n.setExtras(lain);
    }
    if (PERMUDAH[nama]) permudahkan(akar, ...PERMUDAH[nama]);
    const gambar = [...akar.getRoot().listTextures().entries()];
    const satu = async ([i, t]) => {
      const slot = listTextureSlots(t), jenis = slot.includes('normalTexture') ? 'normal' : slot.includes('baseColorTexture') ? 'warna' : 'data';
      const alfa = jenis === 'warna' && akar.getRoot().listMaterials().some((m) => m.getBaseColorTexture() === t && m.getAlphaMode() !== 'OPAQUE');
      const png = path.join(tmp, i + (t.getMimeType() === 'image/jpeg' ? '.jpg' : '.png')), k = path.join(tmp, i + '.ktx2');
      await writeFile(png, t.getImage());
      const kain = ORANG.has(nama) && jenis === 'normal' && !akar.getRoot().listMaterials().some((m) => m.getNormalTexture() === t && m.getName().startsWith('kulit'));
      await ktx(png, k, jenis, 0, alfa, DEKAT.has(nama), kain ? 3 : 1);
      t.setImage(new Uint8Array(await readFile(k))).setMimeType('image/ktx2').setURI('');
    };
    await Promise.all([0, 1].map(async () => { while (gambar.length) await satu(gambar.shift()); }));
    // POSITION tidak dikuantumkan: jika ya, setiap jala mendapat salinan rangka sendiri dan permainan mengira tulang berkali-kali
    await akar.transform(reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ pattern: /^(NORMAL|TANGENT|TEXCOORD|JOINTS|WEIGHTS)(_\d+)?$/, quantizeNormal: 10, quantizeTexcoord: 14 }));
    if (RINGKAS[nama]) ringkaskan(akar, RINGKAS[nama]);
    akar.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
    await io.write(keluar, akar);
  } finally { await rm(tmp, { recursive: true, force: true }); }
}

await mkdir(KELUAR, { recursive: true });
const semuaModel = existsSync(MODEL) ? (await readdir(MODEL)).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4)) : [];
const pilih = process.argv.slice(2);
const kerja = [...Object.keys(TEKSTUR), ...Object.keys(LUKISAN).filter((n) => existsSync(path.join(MODEL, n + '.png'))), ...semuaModel].filter((n) => !pilih.length || pilih.includes(n));
for (const n of pilih) if (!kerja.includes(n)) throw new Error('mampat.mjs: tidak dikenali: ' + n);
// ktx sendiri memakai semua teras, jadi dua kerja serentak sudah memadai
let i = 0;
await Promise.all(Array.from({ length: Math.min(2, os.cpus().length) }, async () => {
  while (i < kerja.length) { const n = kerja[i++]; await (TEKSTUR[n] ? tekstur(n) : LUKISAN[n] ? lukisan(n) : model(n)); console.log('siap', n); }
}));

const senarai = {};
for (const fail of (await readdir(KELUAR)).sort()) {
  if (fail === 'senarai.json') continue;
  const isi = await readFile(path.join(KELUAR, fail)), jenis = path.extname(fail).slice(1);
  senarai[path.basename(fail, '.' + jenis)] = { fail, bait: isi.length, sha: createHash('sha256').update(isi).digest('hex'), jenis };
}
await writeFile(path.join(KELUAR, 'senarai.json'), JSON.stringify(senarai, null, 1) + '\n');
for (const a of Object.values(senarai)) console.log((a.bait / 1e6).toFixed(2) + ' MB', a.fail);
