// Pemeriksaan fail grafik tanpa pelayar: lesen, senarai fail, saiz muat turun.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { test, expect } = require('@playwright/test');

const AKAR = path.join(__dirname, '..');
const ASET = path.join(AKAR, 'percubaan/aset');
const BINAAN = path.join(AKAR, 'binaan/percubaan');
const semuaFail = (d) => fs.readdirSync(d, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.join(f.parentPath, f.name));
const senarai = () => JSON.parse(fs.readFileSync(path.join(ASET, 'senarai.json'), 'utf8'));

test('setiap fail aset ada dalam docs/ASET.md dengan sumber, pencipta dan lesen', () => {
  // baris jadual: | `fail` | Kegunaan | Sumber | Pencipta | Lesen |
  const baris = {};
  for (const b of fs.readFileSync(path.join(AKAR, 'docs/ASET.md'), 'utf8').split('\n')) {
    const s = b.split('|').slice(1, -1).map((x) => x.trim());
    if (s.length === 5 && /^`.+`$/.test(s[0])) baris[s[0].slice(1, -1)] = s;
  }
  const perlu = semuaFail(ASET).map((f) => path.relative(ASET, f)).filter((f) => f !== 'senarai.json')
    .concat(['three', 'n8ao', 'postprocessing', 'meshoptimizer', 'basis_transcoder.wasm', 'basis_transcoder.js']);
  expect(perlu.length).toBeGreaterThan(6);
  for (const f of perlu) {
    expect(Object.keys(baris), 'docs/ASET.md').toContain(f);
    for (const s of baris[f]) expect(s, f).not.toBe('');
  }
});

test('senarai.json sepadan dengan saiz dan SHA-256 setiap fail', () => {
  const s = senarai();
  expect(Object.values(s).map((a) => a.fail).sort()).toEqual(semuaFail(ASET).map((f) => path.relative(ASET, f)).filter((f) => f !== 'senarai.json').sort());
  for (const [nama, a] of Object.entries(s)) {
    const isi = fs.readFileSync(path.join(ASET, a.fail));
    expect(a, nama).toEqual({ fail: a.fail, bait: isi.length, sha: crypto.createHash('sha256').update(isi).digest('hex'), jenis: path.extname(a.fail).slice(1) });
  }
});

// had dalam pelan: 85 MB bagi muat turun pertama setiap misi, termasuk enjin, dan 600 MB bagi seluruh laman
test('muat turun pertama setiap misi tidak melebihi 85 MB', async () => {
  const { perluBagi } = await import('../percubaan/js/senarai.js'), { WATAK } = await import('../percubaan/js/watak.js'), s = senarai();
  const enjin = semuaFail(BINAAN).filter((f) => !f.startsWith(path.join(BINAAN, 'aset') + path.sep)).reduce((n, f) => n + fs.statSync(f).size, 0);
  const misi = Object.keys(WATAK);
  expect(misi).toHaveLength(6);
  const dipakai = new Set();
  for (const m of misi) {
    const perlu = perluBagi(m);
    expect(perlu.filter((n) => !s[n]), m).toEqual([]);
    expect(perlu.reduce((n, f) => n + s[f].bait, enjin) / 1e6, m).toBeLessThanOrEqual(85);
    perlu.forEach((n) => dipakai.add(n));
  }
  // tiada fail yang dihantar ke laman tanpa dipakai oleh mana-mana misi
  expect(Object.keys(s).filter((n) => !dipakai.has(n))).toEqual([]);
  const LAMAN = path.join(AKAR, 'binaan/laman');
  expect(semuaFail(LAMAN).reduce((n, f) => n + fs.statSync(f).size, 0) / 1e6).toBeLessThan(600);
});

// ---------- laman ----------
test('laman: semua fail permainan asal kecuali halaman utama tidak berubah', () => {
  const LAMAN = path.join(AKAR, 'binaan/laman'), WEB = path.join(AKAR, 'web');
  const fail = semuaFail(WEB).map((f) => path.relative(WEB, f)).sort();
  expect(fail.length).toBeGreaterThan(20);
  for (const f of fail) if (f !== 'index.html') expect(fs.readFileSync(path.join(LAMAN, f)).equals(fs.readFileSync(path.join(WEB, f))), f).toBe(true);
  // tiada apa-apa lain di atas selain folder percubaan, dan folder itu mempunyai semua fail enjin baharu
  expect(semuaFail(LAMAN).map((f) => path.relative(LAMAN, f)).filter((f) => !f.startsWith('percubaan' + path.sep)).sort()).toEqual(fail);
  const isi = (d) => semuaFail(d).map((f) => path.relative(d, f)).filter((f) => !/^(fonts|icons)|manifest/.test(f)).sort();
  expect(isi(path.join(LAMAN, 'percubaan'))).toEqual(isi(BINAAN));
  // halaman utama sama dengan yang asal, selain cara skripnya dimuatkan
  const tanpaSkrip = (h) => h.replace(/<script src="js\/[^"]+"><\/script>\n?/g, '').replace(/<script>\n\/\/ Dimasukkan terus[\s\S]*?<\/script>\n/, '');
  expect(tanpaSkrip(fs.readFileSync(path.join(LAMAN, 'index.html'), 'utf8'))).toBe(tanpaSkrip(fs.readFileSync(path.join(WEB, 'index.html'), 'utf8')));
});

// ---------- model ----------
let pembaca;
async function bacaModel(nama) {
  if (!pembaca) {
    const [{ NodeIO }, { ALL_EXTENSIONS }, { MeshoptDecoder }] = await Promise.all([import('@gltf-transform/core'), import('@gltf-transform/extensions'), import('meshoptimizer')]);
    await MeshoptDecoder.ready;
    pembaca = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  }
  return (await pembaca.read(path.join(ASET, nama + '.glb'))).getRoot();
}
const jala = (akar) => akar.listNodes().filter((n) => n.getMesh());
// Setiap bucu jala selepas tulang digerakkan ke kedudukan asal model: { nama, x, y, z, tulang } dalam meter.
function bucu(akar, nod) {
  const kulit = nod.getSkin(), sendi = kulit && kulit.listJoints(), ibm = kulit && kulit.getInverseBindMatrices();
  const kali = (m, v) => [0, 1, 2].map((i) => m[i] * v[0] + m[4 + i] * v[1] + m[8 + i] * v[2] + m[12 + i]);
  const matriks = sendi && sendi.map((s, i) => [s.getWorldMatrix(), ibm.getElement(i, [])]);
  const keluar = [];
  for (const p of nod.getMesh().listPrimitives()) {
    const pos = p.getAttribute('POSITION'), j = p.getAttribute('JOINTS_0'), w = p.getAttribute('WEIGHTS_0');
    for (let i = 0; i < pos.getCount(); i++) {
      const v = pos.getElement(i, []);
      if (!kulit) { const q = kali(nod.getWorldMatrix(), v); keluar.push({ x: q[0], y: q[1], z: q[2], tulang: '' }); continue; }
      const jj = j.getElement(i, []), ww = w.getElement(i, []), jum = ww.reduce((a, b) => a + b, 0), q = [0, 0, 0];
      let k = 0;
      for (let n = 0; n < 4; n++) {
        if (ww[n] > ww[k]) k = n;
        if (!ww[n]) continue;
        const [m, b] = matriks[jj[n]], r = kali(m, kali(b, v));
        for (let c = 0; c < 3; c++) q[c] += r[c] * ww[n] / jum;
      }
      keluar.push({ x: q[0], y: q[1], z: q[2], tulang: sendi[jj[k]].getName() });
    }
  }
  return keluar;
}
// Piksel RGBA satu tekstur KTX2 pada tahap mip tertentu.
let Basis;
async function piksel32(gambar, tahap = 1) {
  if (!Basis) {
    const basis = path.join(AKAR, 'node_modules/three/examples/jsm/libs/basis/basis_transcoder');
    // pakej three ialah modul ES, jadi fail skrip biasa ini tidak boleh dimuatkan dengan require
    Basis = await require('vm').runInThisContext(`(function (require, __filename, __dirname) { ${fs.readFileSync(basis + '.js', 'utf8')}\n; return BASIS; })`)(require, basis + '.js', path.dirname(basis))({ wasmBinary: fs.readFileSync(basis + '.wasm') });
    Basis.initializeBasis();
  }
  const k = new Basis.KTX2File(new Uint8Array(gambar)), RGBA32 = 13;
  expect(k.isValid()).toBe(true); k.startTranscoding();
  const piksel = new Uint8Array(k.getImageTranscodedSizeInBytes(tahap, 0, 0, RGBA32));
  expect(k.transcodeImage(piksel, tahap, 0, 0, RGBA32, 0, -1, -1)).toBeTruthy();
  k.close(); k.delete();
  return piksel;
}
const segiTiga = (akar) => jala(akar).reduce((n, o) => n + o.getMesh().listPrimitives().reduce((m, p) => m + (p.getIndices() || p.getAttribute('POSITION')).getCount() / 3, 0), 0);

// ---------- bangunan ----------
test('balai: ringan, berkongsi gambar kayu dan zink, dan hanya papan tanda yang mempunyai gambar sendiri', async () => {
  // versi ringkas (_jauh) dilukis menggantikan versi penuh, bukan bersamanya
  const akar = await bacaModel('balai'), ringkas = jala(akar).filter((n) => n.getName().endsWith('_jauh')), penuh = jala(akar).filter((n) => !ringkas.includes(n));
  expect(segiTiga(akar)).toBeLessThanOrEqual(40000);
  expect(ringkas.map((n) => n.getName()).sort()).toEqual(['batu_jauh', 'dalam_jauh', 'papan_jauh', 'zink_jauh']);
  expect(penuh.map((n) => n.getName()).sort()).toEqual(['batu', 'dalam', 'papan', 'tanda', 'zink']); // nama ini memilih bahan dalam tempat.js
  for (const n of jala(akar)) for (const p of n.getMesh().listPrimitives()) expect(p.listSemantics().sort(), n.getName()).toEqual(['COLOR_0', 'NORMAL', 'POSITION', 'TEXCOORD_0', 'TEXCOORD_1']);
  expect(akar.listTextures().length).toBe(1);
  // lantai, bumbung dan anjung mengikut ukuran susun atur: 14 x 8 m, anjung dan tangga di hujung barat
  const semua = jala(akar).flatMap((n) => bucu(akar, n)), had = (s) => [Math.min(...semua.map((v) => v[s])), Math.max(...semua.map((v) => v[s]))];
  const [x0, x1] = had('x'), [y0, y1] = had('y'), [z0, z1] = had('z');
  expect(x0).toBeGreaterThan(-10.2); expect(x0).toBeLessThan(-9.8); expect(x1).toBeLessThan(7.9); expect(z0).toBeGreaterThan(-4.9); expect(z1).toBeLessThan(4.9);
  expect(y0).toBeGreaterThanOrEqual(-0.2); expect(y1).toBeGreaterThan(5.2); expect(y1).toBeLessThan(6.3);
});

// ---------- pelakon: enam belas orang Bukit Kepong dalam tujuh fail, dan orang lima kempen lain dalam lapan fail ----------
const PELAKON = {
  polis: ['jamil', 'yassin', 'konstabel_a', 'konstabel_b'], tambahan: ['tambahan_a', 'tambahan_b'], penyerang: ['penyerang_a', 'penyerang_b', 'penyerang_c', 'penyerang_d'],
  wanita: ['isteri', 'ibu'], budak_l: ['budak_l'], budak_p: ['budak_p'], kampung: ['kampung_a', 'kampung_b'],
  rejimen: ['adnan', 'rejimen_a', 'rejimen_b', 'rejimen_c', 'rejimen_d'], jepun: ['jepun_a', 'jepun_b', 'jepun_c', 'jepun_d'], askar: ['askar_a', 'askar_b', 'askar_c', 'askar_d'],
  atm: ['atm_a', 'atm_b', 'atm_c', 'atm_d'], penceroboh: ['penceroboh_a', 'penceroboh_b', 'penceroboh_c', 'penceroboh_d'], pahlawan: ['maharaja', 'gujerat', 'pahlawan_a', 'pahlawan_b', 'pahlawan_c', 'pahlawan_d'],
  british: ['british_a', 'british_b', 'british_c', 'british_d', 'sikh_a', 'sikh_b'], portugis: ['portugis_a', 'portugis_b', 'portugis_c', 'portugis_d']
};
const LIMA = ['rejimen', 'jepun', 'askar', 'atm', 'penceroboh', 'pahlawan', 'british', 'portugis'];
const FAIL_WAJAH = Object.fromEntries(Object.entries(PELAKON).flatMap(([f, w]) => w.map((n) => [n, f])));
const bahagianWajah = async (nama) => {
  const nod = jala(await bacaModel(FAIL_WAJAH[nama])).find((n) => n.getName() === 'kulit_' + nama);
  expect(nod, 'kulit_' + nama).toBeTruthy();
  return nod;
};

test('pelakon: setiap wajah ada, dan tiada dua wajah yang kembar', async () => {
  for (const [fail, wajah] of Object.entries(PELAKON)) {
    const akar = await bacaModel(fail), nama = jala(akar).map((n) => n.getName());
    for (const w of wajah) for (const b of ['kulit_', 'mata_', 'kening_', 'rambut_']) expect(nama, fail).toContain(b + w);
    // semua kepala dalam satu fail berkongsi susunan bucu, jadi bucu yang sama nombor ialah titik yang sama pada wajah
    const muka = Object.fromEntries(wajah.map((w) => [w, bucu(akar, jala(akar).find((n) => n.getName() === 'kulit_' + w))]));
    for (const a of wajah) for (const b of wajah) {
      if (a >= b) continue;
      expect(muka[a].length).toBe(muka[b].length);
      const depan = muka[a].map((v, i) => i).filter((i) => muka[a][i].tulang === 'head' && muka[a][i].z > 0.06);
      expect(depan.length).toBeGreaterThan(500);
      const beza = depan.reduce((n, i) => n + Math.hypot(...['x', 'y', 'z'].map((k) => muka[a][i][k] - muka[b][i][k])), 0) / depan.length;
      expect(beza, a + ' dan ' + b).toBeGreaterThan(0.0025); // meter
    }
  }
});

test('pelakon: penyerang Melayu dan Cina setara', async () => {
  const terang = async (nama) => {
    const m = (await bahagianWajah(nama)).getMesh().listPrimitives()[0].getMaterial(), f = m.getBaseColorFactor(), p = await piksel32(m.getBaseColorTexture().getImage(), 3);
    const linear = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
    let jum = 0;
    for (let i = 0; i < p.length; i += 4) jum += [0.2126, 0.7152, 0.0722].reduce((n, k, c) => n + k * linear(p[i + c] / 255) * f[c], 0);
    return jum / (p.length / 4);
  };
  const purata = async (a, b) => (await terang(a) + await terang(b)) / 2, melayu = await purata('penyerang_a', 'penyerang_b'), cina = await purata('penyerang_c', 'penyerang_d');
  expect(melayu).toBeGreaterThan(0.02);
  expect(Math.abs(melayu - cina)).toBeLessThan(0.05);
});

// Setiap baris ialah satu set pakaian yang lengkap. `tukar`: bahagian yang boleh ditunjuk atau disembunyikan bersama set itu.
const PAKAIAN = {
  polis: { set: [['songkok', 'baju', 'seluar', 'tali_pinggang', 'stoking', 'pembalut', 'but']], tukar: ['lencana', 'kantung_peluru', 'pangkat_3', 'pangkat_2'] },
  tambahan: { set: [['beret', 'baju', 'seluar_panjang', 'tali_pinggang', 'but']], tukar: [] },
  penyerang: { set: [['topi_bintang', 'baju', 'seluar', 'pembalut', 'kasut_kanvas'], ['ikat_kepala', 'baju_kampung', 'seluar_kampung', 'kasut_kanvas']], tukar: ['beg', 'tali_dada'] },
  wanita: { set: [['baju_kurung', 'sarung'], ['kebaya', 'sarung_b']], tukar: ['selendang'] },
  budak_l: { set: [['baju', 'seluar_pendek']], tukar: [] },
  budak_p: { set: [['gaun']], tukar: [] },
  kampung: { set: [['songkok', 'baju_melayu', 'sarung'], ['baju_melayu', 'seluar']], tukar: [] },
  rejimen: { set: [['topi_keluli', 'baju', 'seluar', 'tali_pinggang', 'stoking', 'pembalut', 'but'], ['songkok', 'baju', 'seluar', 'tali_pinggang', 'stoking', 'pembalut', 'but']], tukar: ['kantung_peluru'] },
  jepun: { set: [['topi_jaring', 'baju', 'seluar', 'pembalut', 'but', 'tali_pinggang'], ['serban', 'baju', 'seluar', 'pembalut', 'but', 'tali_pinggang']], tukar: ['kantung_peluru'] },
  askar: { set: [['topi_rimba', 'baju', 'seluar', 'but']], tukar: ['kelengkapan'] },
  atm: { set: [['topi_keluli', 'baju', 'seluar', 'but'], ['topi_polis', 'baju_polis', 'seluar_polis', 'but']], tukar: ['ves', 'tanda_polis'] },
  penceroboh: { set: [['topi_rimba', 'baju', 'seluar', 'kasut_kanvas'], ['ikat_kepala', 'baju', 'seluar', 'kasut_kanvas']], tukar: ['tali_dada', 'beg', 'lilit_lengan', 'penutup_muka'] },
  pahlawan: { set: [['ikat_kepala', 'baju', 'seluar', 'samping'], ['tengkolok', 'baju_besar', 'seluar', 'samping_besar'], ['serban', 'jubah', 'seluar', 'ikat_pinggang']], tukar: ['keris'] },
  british: { set: [['topi_matahari', 'jaket', 'seluar', 'tali_pinggang', 'but'], ['serban', 'jaket', 'seluar', 'tali_pinggang', 'but'], ['topi_jerami', 'jaket', 'seluar', 'but']], tukar: ['kantung_peluru'] },
  portugis: { set: [['topi_besi', 'jaket', 'seluar', 'stoking', 'but'], ['topi_kain', 'jaket', 'seluar', 'stoking', 'but']], tukar: ['baju_besi', 'tali_pedang'] }
};
const PENUTUP = /songkok|beret|topi|serban|tengkolok|penutup_muka/; // menutup rambut di atas kepala
const TOPI = { polis: true, tambahan: true, penyerang: true, kampung: true, ...Object.fromEntries(LIMA.map((k) => [k, true])) }; // rambut di dalam topi ialah bahagian berasingan
const segiNod = (n) => n.getMesh().listPrimitives().reduce((m, p) => m + p.getIndices().getCount() / 3, 0);
const nodNama = (akar) => Object.fromEntries(jala(akar).map((n) => [n.getName(), n]));
const sendiTinggi = (akar) => Object.fromEntries(akar.listSkins()[0].listJoints().map((j) => [j.getName(), j.getWorldTranslation()]));

test('pelakon: semua bahagian pakaian ada, satu rangka sahaja', async () => {
  for (const [fail, wajah] of Object.entries(PELAKON)) {
    const akar = await bacaModel(fail), { set, tukar } = PAKAIAN[fail];
    const perlu = [...new Set([...set.flat(), ...tukar, 'kulit_badan', ...(fail === 'pahlawan' ? ['kulit_penuh'] : []), ...wajah.flatMap((w) => ['kulit_', 'mata_', 'kening_', 'rambut_', ...(TOPI[fail] ? ['rambut_atas_'] : [])].map((b) => b + w))])];
    expect(jala(akar).map((n) => n.getName()).filter((n) => !n.startsWith('jauh_')).sort(), fail).toEqual(perlu.sort());
    expect(akar.listSkins(), fail).toHaveLength(1);
    const tulang = akar.listSkins()[0].listJoints().map((j) => j.getName());
    expect(tulang, fail).toHaveLength(53);
    expect(tulang, fail).toEqual(expect.arrayContaining(['Root', 'pelvis', 'spine_03', 'head', 'hand_l', 'hand_r', 'foot_l', 'index_01_r']));
    // nada kulit setiap orang, supaya leher dan tangan yang dikongsi boleh diwarnakan sama dengan mukanya
    for (const w of wajah) expect(nodNama(akar)['kulit_' + w].getExtras().nada, w).toHaveLength(3);
  }
});

test('pelakon: tiada permukaan badan di bawah pakaian', async () => {
  // ketinggian kulit yang dibenarkan pada kaki, sebagai pecahan tinggi lutut; polis: lutut sahaja, antara seluar dan stoking
  const kaki = { polis: [0.80, 1.09], tambahan: null, penyerang: null, wanita: [0, 0.42], budak_l: [0, 0.98], budak_p: [0, 0.80], kampung: [0, 0.42],
    rejimen: [0.80, 1.09], jepun: null, askar: null, atm: null, penceroboh: null, pahlawan: [0, 1.09], british: null, portugis: null };
  for (const fail of Object.keys(PELAKON)) {
    const akar = await bacaModel(fail), t = sendiTinggi(akar), lutut = t.calf_l[1], leher = t.neck_01[1], siku = Math.abs(t.lowerarm_l[0]), had = kaki[fail];
    expect(nodNama(akar).kulit_badan, fail).toBeTruthy();
    const kolar = { wanita: 0.085, budak_l: 0.04, budak_p: 0.04 }[fail] ?? 0.13;       // bukaan leher, meter di bawah pangkal leher
    for (const n of jala(akar).filter((x) => x.getName().startsWith('kulit_') && x.getName() !== 'kulit_penuh')) { // badan tanpa baju diperiksa di bawah
      const salah = bucu(akar, n).filter(({ x, y, tulang }) => {
        if (/^(head|neck_01)$/.test(tulang) || /^(lowerarm|hand|thumb|index|middle|ring|pinky)_/.test(tulang)) return false;
        if (/^upperarm_/.test(tulang)) return Math.abs(x) < siku - 0.075;             // hanya hujung lengan atas, di dalam kelim
        if (/^(thigh|calf|foot|ball)_/.test(tulang)) return !had || y > lutut * had[1] || y < lutut * had[0];
        return !(/^(spine_03|clavicle_[lr])$/.test(tulang) && y > leher - kolar);
      });
      expect(salah.slice(0, 5), fail + ' ' + n.getName()).toEqual([]);
    }
  }
});

test('pelakon: lelaki tanpa baju hanya menunjukkan dada, lengan dan betis', async () => {
  const akar = await bacaModel('pahlawan'), t = sendiTinggi(akar), lutut = t.calf_l[1], pinggul = t.pelvis[1], b = bucu(akar, nodNama(akar).kulit_penuh);
  expect(b.filter(({ y, tulang }) => /^(thigh|calf|foot|ball)_|^pelvis$/.test(tulang) && y > lutut * 1.09 && y < pinggul).slice(0, 5)).toEqual([]);
  expect(b.some((v) => v.tulang === 'spine_03')).toBe(true);
});

test('pelakon: tinggi orang dewasa, dan lencana di hadapan songkok', async () => {
  for (const [fail, wajah] of Object.entries(PELAKON).filter(([f]) => !f.startsWith('budak'))) {
    const akar = await bacaModel(fail), nod = nodNama(akar), [rendah, tinggi] = fail === 'wanita' ? [1.48, 1.66] : [1.62, 1.82];
    for (const w of wajah) {
      const semua = [...PAKAIAN[fail].set[0], 'kulit_badan', 'kulit_' + w, 'rambut_' + w].flatMap((n) => bucu(akar, nod[n])), y = semua.map((v) => v.y), bawah = y.reduce((a, b) => Math.min(a, b)), atas = y.reduce((a, b) => Math.max(a, b));
      expect(Math.abs(bawah), w).toBeLessThan(0.03); // tapak kaki dalam setiap gaya diperiksa di bawah
      expect(atas - bawah, w).toBeGreaterThanOrEqual(rendah); expect(atas - bawah, w).toBeLessThanOrEqual(tinggi);
    }
  }
  // menghadap +Z
  const polis = await bacaModel('polis');
  expect(Math.min(...bucu(polis, nodNama(polis).lencana).map((v) => v.z))).toBeGreaterThan(0.05);
});

test('pelakon: warna baju neutral supaya boleh ditukar', async () => {
  // beberapa bahagian berkongsi satu gambar, jadi hanya piksel yang dipakai oleh baju itu diperiksa: tengah setiap segi tiga
  for (const [fail, nama] of [['polis', 'baju'], ['polis', 'seluar'], ['tambahan', 'baju'], ['tambahan', 'seluar_panjang'], ['penyerang', 'baju'], ['kampung', 'baju_melayu'],
    ['jepun', 'baju'], ['jepun', 'seluar'], ['penceroboh', 'baju'], ['pahlawan', 'baju'], ['portugis', 'jaket'], ['portugis', 'seluar']]) { // seluar penceroboh berlumpur di bawah lutut
    const p = nodNama(await bacaModel(fail))[nama].getMesh().listPrimitives()[0], piksel = await piksel32(p.getMaterial().getBaseColorTexture().getImage()), L = Math.sqrt(piksel.length / 4), uv = p.getAttribute('TEXCOORD_0'), i = p.getIndices(), n = i.getCount() / 3;
    let berwarna = 0;
    for (let k = 0; k < n; k++) {
      const t = [0, 1, 2].map((e) => uv.getElement(i.getScalar(k * 3 + e), [])), [x, y] = [0, 1].map((e) => Math.min(L - 1, Math.floor((t[0][e] + t[1][e] + t[2][e]) / 3 * L))), w = piksel.slice((y * L + x) * 4, (y * L + x) * 4 + 3);
      if (Math.max(...w) - Math.min(...w) > 6) berwarna++;
    }
    expect(berwarna / n, fail + ' ' + nama).toBeLessThan(nama === 'jaket' ? 0.08 : 0.02); // butang, tali dan jahitan sahaja
  }
});

test('pelakon: kain labuh, gaun dan seluar pendek tertutup dari bawah', async () => {
  const { Ray, Vector3 } = await import('three');
  // setiap bukaan bawah: titik grid 2 cm di dalam kelim, sinar ke atas mesti terkena kain atau lapisan gelap tidak jauh di atas kelim
  for (const [fail, nama, dua] of [['wanita', 'sarung'], ['wanita', 'sarung_b'], ['wanita', 'baju_kurung'], ['budak_p', 'gaun'], ['kampung', 'sarung'], ['budak_l', 'seluar_pendek', true]]) {
    const akar = await bacaModel(fail), nod = nodNama(akar)[nama];
    expect(nod, fail + ' ' + nama).toBeTruthy();
    const b = bucu(akar, nod), v = b.map((q) => new Vector3(q.x, q.y, q.z)), i = nod.getMesh().listPrimitives()[0].getIndices(), segi = [];
    for (let k = 0; k < i.getCount(); k += 3) segi.push([v[i.getScalar(k)], v[i.getScalar(k + 1)], v[i.getScalar(k + 2)]]);
    // titik di dalam bukaan dikelilingi kain pada semua 16 arah, sekurang-kurangnya 1.2 cm jauhnya.
    // Ini mengecualikan lekuk di luar kelim dan celah nipis di antara dua lapisan kain sarung yang bertindih.
    const arah = Array.from({ length: 16 }, (_, a) => new Vector3(Math.sin(a * Math.PI / 8), 0, Math.cos(a * Math.PI / 8))), sentuh = new Vector3();
    const dikelilingi = (x, y, z) => arah.every((d) => { const r = new Ray(new Vector3(x, y, z), d); const jauh = segi.filter(([a, c, e]) => r.intersectTriangle(a, c, e, false, sentuh)).map(([a, c, e]) => r.intersectTriangle(a, c, e, false, sentuh).distanceTo(r.origin)); return jauh.length > 0 && Math.min(...jauh) > 0.012; });
    let lubang = 0, sinar = 0;
    for (const sisi of dua ? [1, -1] : [0]) {
      const ini = v.filter((q) => !sisi || q.x * sisi > 0), kelim = Math.min(...ini.map((q) => q.y)), tepi = ini.filter((q) => q.y < kelim + 0.025);
      // selubung cembung kelim pada lantai
      const p = tepi.map((q) => [q.x, q.z]).sort((a, c) => a[0] - c[0] || a[1] - c[1]), silang = (o, a, c) => (a[0] - o[0]) * (c[1] - o[1]) - (a[1] - o[1]) * (c[0] - o[0]);
      const separuh = (q) => { const h = []; for (const t of q) { while (h.length > 1 && silang(h[h.length - 2], h[h.length - 1], t) <= 0) h.pop(); h.push(t); } return h.slice(0, -1); };
      const hull = [...separuh(p), ...separuh([...p].reverse())], dalam = (x, z) => hull.every((a, k) => { const c = hull[(k + 1) % hull.length]; return silang(a, c, [x, z]) > 0.012 * Math.hypot(c[0] - a[0], c[1] - a[1]); });
      const xs = hull.map((a) => a[0]), zs = hull.map((a) => a[1]), t = new Vector3();
      for (let x = Math.min(...xs); x <= Math.max(...xs); x += 0.02) for (let z = Math.min(...zs); z <= Math.max(...zs); z += 0.02) {
        if (!dalam(x, z) || !dikelilingi(x, kelim + 0.06, z)) continue;
        sinar++;
        const r = new Ray(new Vector3(x, kelim - 0.02, z), new Vector3(0, 1, 0));
        if (!segi.some(([a, c, d]) => r.intersectTriangle(a, c, d, false, t) && t.y < kelim + 0.10)) lubang++;
      }
    }
    expect(sinar, fail + ' ' + nama).toBeGreaterThan(15);
    expect(lubang, fail + ' ' + nama).toBe(0);
  }
});

test('pelakon: had segi tiga dan saiz fail', async () => {
  const MB = { polis: 10, tambahan: 4.5, penyerang: 8, wanita: 5.5, budak_l: 2.5, budak_p: 2.5, kampung: 4, rejimen: 8, jepun: 8, askar: 8, atm: 8, penceroboh: 8, pahlawan: 10, british: 9, portugis: 8 };
  for (const [fail, wajah] of Object.entries(PELAKON)) {
    const nod = nodNama(await bacaModel(fail)), { set, tukar } = PAKAIAN[fail], jumlah = (nama) => nama.reduce((n, x) => n + segiNod(nod[x]), 0);
    for (const w of wajah) for (const s of set) {
      const topi = s.some((x) => PENUTUP.test(x)), berat = tukar.filter((x) => x !== 'pangkat_2');
      const n = jumlah([...s, ...berat, 'kulit_badan', 'kulit_' + w, 'mata_' + w, 'kening_' + w, 'rambut_' + w, ...(TOPI[fail] && !topi ? ['rambut_atas_' + w] : [])]);
      expect(n, w + ' ' + s.join(' ')).toBeLessThanOrEqual(30000);
    }
    expect(fs.statSync(path.join(ASET, fail + '.glb')).size / 1e6, fail).toBeLessThanOrEqual(MB[fail]);
  }
});

// ---------- gerakan ----------
const SENAPANG = { diri: 4, diri_bidik: 4, tunduk_bidik: 4, jalan: 1, lari: 0.7 }, KOSONG = { diri_kosong: 4, lari_kosong: 0.6, cangkung_kosong: 4 }, JATUH = { jatuh_belakang: 1.1, jatuh_depan: 1.1, jatuh_sisi: 1.1 };
const KLIP = {
  polis: { ...SENAPANG, tiarap_bren: 4, rangkak_bren: 1.2 }, tambahan: SENAPANG, penyerang: { ...SENAPANG, ...JATUH }, wanita: { ...SENAPANG, ...KOSONG, lari: 0.6 },
  budak_l: { ...KOSONG, lari_kosong: 0.5 }, budak_p: { ...KOSONG, lari_kosong: 14 / 30 }, kampung: { duduk_pelita: 4, duduk_dayung: 2 },
  rejimen: { ...SENAPANG, tiarap_bren: 4, rangkak_bren: 1.2 }, askar: { ...SENAPANG, tiarap_bren: 4, rangkak_bren: 1.2 }, atm: SENAPANG, jepun: { ...SENAPANG, ...JATUH }, penceroboh: { ...SENAPANG, ...JATUH },
  pahlawan: { ...SENAPANG, duduk_diam: 4 }, british: { ...SENAPANG, ...JATUH, duduk_diam: 4, duduk_dayung: 2 }, portugis: { ...SENAPANG, ...JATUH, duduk_diam: 4, duduk_dayung: 2 }
};
const tamat = (a) => Math.max(...a.listSamplers().map((s) => { const t = s.getInput(); return t.getScalar(t.getCount() - 1); }));
// Letak rangka pada satu saat dalam klip; selepas itu bucu() memberikan jala yang sudah bergerak.
function gaya(akar, nama, saat) {
  const klip = akar.listAnimations().find((a) => a.getName() === nama);
  expect(klip, nama).toBeTruthy();
  for (const c of klip.listChannels()) {
    const s = c.getSampler(), t = s.getInput(), v = s.getOutput(), putar = c.getTargetPath() === 'rotation';
    let i = 0;
    while (i < t.getCount() - 2 && t.getScalar(i + 1) < saat) i++;
    const j = Math.min(i + 1, t.getCount() - 1), a = v.getElement(i, []), b = v.getElement(j, []), beza = t.getScalar(j) - t.getScalar(i);
    const k = beza > 0 ? Math.min(Math.max((saat - t.getScalar(i)) / beza, 0), 1) : 0, tanda = putar && a.reduce((n, x, e) => n + x * b[e], 0) < 0 ? -1 : 1;
    const q = a.map((x, e) => x + (tanda * b[e] - x) * k), panjang = putar ? Math.hypot(...q) : 1;
    const n = c.getTargetNode(), isi = q.map((x) => x / panjang);
    if (putar) n.setRotation(isi); else if (c.getTargetPath() === 'translation') n.setTranslation(isi); else n.setScale(isi);
  }
}
const sendiDunia = (akar) => Object.fromEntries(akar.listSkins()[0].listJoints().map((j) => [j.getName(), j.getWorldMatrix()]));

test('gerakan: klip setiap kumpulan dan panjangnya', async () => {
  for (const [fail, klip] of Object.entries(KLIP)) {
    const akar = await bacaModel(fail), ada = Object.fromEntries(akar.listAnimations().map((a) => [a.getName(), tamat(a)]));
    expect(Object.keys(ada).sort(), fail).toEqual(Object.keys(klip).sort());
    for (const k in klip) expect(Math.abs(ada[k] - klip[k]), fail + ' ' + k).toBeLessThan(0.02);
  }
});

test('gerakan: klip berulang tidak melompat, dan tiada kaki menembusi tanah', async () => {
  for (const fail of Object.keys(KLIP)) for (const k of Object.keys(KLIP[fail]).filter((n) => !n.startsWith('jatuh'))) {
    const akar = await bacaModel(fail), masa = KLIP[fail][k];
    gaya(akar, k, 0); const a = sendiDunia(akar);
    gaya(akar, k, masa); const b = sendiDunia(akar);
    for (const t in a) expect(Math.hypot(a[t][12] - b[t][12], a[t][13] - b[t][13], a[t][14] - b[t][14]), `${fail} ${k} ${t}`).toBeLessThan(0.004);
    const kaki = jala(akar).filter((n) => /^(kulit_badan|but|kasut_kanvas)$/.test(n.getName()));
    for (let i = 0; i < 12; i++) {
      gaya(akar, k, masa * i / 12);
      const y = Math.min(...kaki.flatMap((n) => bucu(akar, n)).map((v) => v.y));
      expect(y, `${fail} ${k} ${i}/12`).toBeGreaterThan(-0.012);
      if (!k.startsWith('lari')) expect(y, `${fail} ${k} ${i}/12`).toBeLessThan(0.03);
    }
  }
});

// Seluar longgar dan topi bertepi lebar ditekan sedikit ke dalam tanah apabila pemakainya rebah: paling dalam dan paling tinggi, dalam meter.
const REBAH = { penyerang: [0.03, 0.03], jepun: [0.03, 0.045], penceroboh: [0.03, 0.045], british: [0.075, 0.045], portugis: [0.07, 0.045] };
test('gerakan: orang yang jatuh berakhir di atas tanah, diam, dengan muka berpaling', async () => {
  for (const fail of Object.keys(KLIP).filter((f) => KLIP[f].jatuh_depan)) for (const k of Object.keys(JATUH)) {
    const akar = await bacaModel(fail);
    // muka: arah +Z pada bentuk asal
    const asal = sendiDunia(akar).head, hadap = (m) => { const r = [0, 1, 2].map((i) => asal[i * 4 + 2]); return [0, 1, 2].map((i) => m[i] * r[0] + m[4 + i] * r[1] + m[8 + i] * r[2]); };
    gaya(akar, k, 1.04); const a = sendiDunia(akar);
    gaya(akar, k, 1.1); const b = sendiDunia(akar);
    for (const t in a) expect(Math.hypot(a[t][12] - b[t][12], a[t][13] - b[t][13], a[t][14] - b[t][14]), `${k} ${t} masih bergerak`).toBeLessThan(0.006);
    expect(hadap(b.head)[1], k + ' muka').toBeLessThan(0.55);
    const semua = jala(akar).filter((n) => !/^(jauh_|beg$|tali_pedang$)/.test(n.getName())).flatMap((n) => bucu(akar, n)), rendah = (syarat) => Math.min(...semua.filter(syarat).map((v) => v.y));
    expect(rendah(() => true), k).toBeGreaterThan(-REBAH[fail][0]);
    // setiap bahagian yang menanggung berat menyentuh tanah
    const sentuh = { jatuh_belakang: ['foot_l', 'foot_r', 'pelvis', 'spine_03', 'head'], jatuh_depan: ['foot_l', 'foot_r', 'calf_l', 'calf_r', 'spine_03', 'head'], jatuh_sisi: ['foot_l', 'calf_l', 'pelvis', 'upperarm_l'] }[k];
    for (const t of sentuh) {
      const y = rendah((v) => v.tulang === t);
      expect(y, `${fail} ${k} ${t}`).toBeLessThan(REBAH[fail][1]);
      expect(y, `${fail} ${k} ${t}`).toBeGreaterThan(-REBAH[fail][0]);
    }
    expect(Math.max(...semua.map((v) => v.y)), k + ' tinggi').toBeLessThan(0.62);
  }
});

test('tangan kiri: orang.js mengukur setiap senjata dari raifel yang dipakai ketika membuat klip', async () => {
  const kod = fs.readFileSync(path.join(AKAR, 'percubaan/js/orang.js'), 'utf8').match(/KIRI_RAIFEL = new V\(([^)]+)\)/)[1].split(',').map(Number);
  const nod = (await bacaModel('raifel-no4')).listNodes().find((n) => n.getName() === 'genggam_kiri').getTranslation();
  nod.forEach((v, i) => expect(v, 'xyz'[i]).toBeCloseTo(kod[i], 3));
});

// ---------- versi jauh ----------
test('versi jauh: satu untuk setiap bahagian, satu gambar, dan ringan', async () => {
  for (const [fail, wajah] of Object.entries(PELAKON)) {
    const akar = await bacaModel(fail), nod = nodNama(akar), { set, tukar } = PAKAIAN[fail];
    const dekat = Object.keys(nod).filter((n) => !n.startsWith('jauh_')), jauh = Object.keys(nod).filter((n) => n.startsWith('jauh_'));
    // kening dilukis terus pada muka versi jauh
    expect(jauh.sort(), fail).toEqual(dekat.filter((n) => !n.startsWith('kening_')).map((n) => 'jauh_' + n).sort());
    const bahan = new Set(jauh.flatMap((n) => nod[n].getMesh().listPrimitives().map((p) => p.getMaterial())));
    expect(bahan.size, fail).toBe(1);
    const [b] = bahan, saiz = b.getBaseColorTexture().getSize();
    expect(Math.max(...saiz), fail).toBeLessThanOrEqual(1024);
    expect(b.getNormalTexture() || b.getOcclusionTexture() || b.getMetallicRoughnessTexture(), fail).toBeNull();
    for (const w of wajah) for (const s of set) {
      const topi = s.some((x) => PENUTUP.test(x)), berat = tukar.filter((x) => x !== 'pangkat_2');
      const n = [...s, ...berat, 'kulit_badan', 'kulit_' + w, 'mata_' + w, 'rambut_' + w, ...(TOPI[fail] && !topi ? ['rambut_atas_' + w] : [])].reduce((q, x) => q + segiNod(nod['jauh_' + x]), 0);
      expect(n, w + ' ' + s.join(' ')).toBeLessThanOrEqual(6000);
    }
    // tempat yang sama seperti versi dekat
    for (const n of jauh) {
      const kotak = (nama) => { const v = bucu(akar, nod[nama]); return ['x', 'y', 'z'].flatMap((k) => [Math.min(...v.map((q) => q[k])), Math.max(...v.map((q) => q[k]))]); };
      const a = kotak(n), d = kotak(n.slice(5));
      for (let i = 0; i < 6; i++) expect(Math.abs(a[i] - d[i]), `${fail} ${n}`).toBeLessThan(n === 'jauh_rambut_british_a' ? 0.035 : 0.02); // hujung rambut itu kad yang hampir kosong, dan dibuang
    }
  }
});

test('versi jauh: raifel satu jala, <= 800 segi tiga', async () => {
  const akar = await bacaModel('raifel-no4'), nod = nodNama(akar);
  expect(nod.raifel_jauh).toBeTruthy();
  expect(segiNod(nod.raifel_jauh)).toBeLessThanOrEqual(800);
  expect(nod.raifel_jauh.getMesh().listPrimitives()).toHaveLength(1);
  const z = bucu(akar, nod.raifel_jauh).map((v) => v.z);
  expect(Math.abs(Math.max(...z) - Math.min(...z) - 1.128)).toBeLessThan(0.02);
});

test('raifel: nod, panjang dan had segi tiga', async () => {
  const akar = await bacaModel('raifel-no4');
  const nod = Object.fromEntries(akar.listNodes().map((n) => [n.getName(), n]));
  const badan = ['kayu', 'besi', 'bolt', 'kelopak', 'picu', 'tali', 'pembidik_plat'], kosong = ['hujung', 'pejera', 'pembidik', 'genggam_kanan', 'genggam_kiri'];
  expect(Object.keys(nod)).toEqual(expect.arrayContaining([...badan, ...kosong]));
  for (const n of badan) expect(nod[n].getMesh(), n).toBeTruthy();
  for (const n of kosong) expect(nod[n].getMesh(), n).toBeFalsy();
  const titik = Object.fromEntries(badan.map((n) => [n, bucu(akar, nod[n])])), semua = Object.values(titik).flat();
  // muncung ke arah -Z, buntut ke arah +Z
  const z = semua.map((v) => v.z), depan = Math.min(...z), belakang = Math.max(...z);
  expect(Math.abs(belakang - depan - 1.128)).toBeLessThanOrEqual(0.010);
  expect(depan).toBeLessThan(-0.6);
  const h = nod.hujung.getWorldTranslation();
  expect(Math.abs(h[2] - depan)).toBeLessThanOrEqual(0.005);
  // asalan pada picu; pemegang bolt di sebelah kanan (+X)
  const tengah = (a, k) => (Math.min(...a.map((v) => v[k])) + Math.max(...a.map((v) => v[k]))) / 2;
  for (const k of ['x', 'y', 'z']) expect(Math.abs(tengah(titik.picu, k)), 'picu ' + k).toBeLessThan(0.012);
  expect(Math.max(...titik.bolt.map((v) => v.x))).toBeGreaterThan(0.03);
  // garis bidik: lubang pembidik dan pejera sama tinggi, pembidik di belakang (No. 4), bukan di tengah laras (No. 1 Mk III)
  const pj = nod.pejera.getWorldTranslation(), pb = nod.pembidik.getWorldTranslation();
  expect(Math.abs(pj[1] - pb[1])).toBeLessThan(0.002);
  expect(pb[2]).toBeGreaterThan(-0.02); expect(pj[2]).toBeLessThan(-0.68);
  expect(badan.reduce((n, x) => n + segiNod(nod[x]), 0)).toBeLessThanOrEqual(15000);
});

const semuaNod = (akar) => Object.fromEntries(akar.listNodes().map((n) => [n.getName(), n]));
const STEN_BREN = {
  sten: { panjang: 0.762, bahagian: ['besi', 'bolt', 'kelopak', 'picu', 'pembidik_plat'] },
  bren: { panjang: 1.156, bahagian: ['kayu', 'besi', 'kelopak', 'picu', 'bipod'] }
};
for (const [nama, s] of Object.entries(STEN_BREN)) {
  test(`${nama}: nod, panjang dan had segi tiga`, async () => {
    const akar = await bacaModel(nama), nod = semuaNod(akar);
    for (const n of s.bahagian) { expect(nod[n], n).toBeTruthy(); expect(nod[n].getMesh(), n).toBeTruthy(); }
    for (const n of ['hujung', 'pejera', 'pembidik', 'genggam_kanan', 'genggam_kiri']) { expect(nod[n], n).toBeTruthy(); expect(nod[n].getMesh(), n).toBeFalsy(); }
    const dekat = jala(akar).filter((n) => n.getName() !== nama + '_jauh');
    expect(dekat.reduce((n, x) => n + segiNod(x), 0)).toBeLessThanOrEqual(9000);
    const titik = Object.fromEntries(dekat.map((n) => [n.getName(), bucu(akar, n)])), semua = Object.values(titik).flat();
    const had = (a, k) => [Math.min(...a.map((v) => v[k])), Math.max(...a.map((v) => v[k]))];
    // muncung ke arah -Z; peluru keluar tepat di hujung laras
    const [depan, belakang] = had(semua, 'z'), h = nod.hujung.getWorldTranslation();
    expect(Math.abs(belakang - depan - s.panjang)).toBeLessThanOrEqual(0.010);
    expect(Math.abs(h[2] - depan)).toBeLessThanOrEqual(0.005);
    for (const k of ['x', 'y', 'z']) { const [a, b] = had(titik.picu, k); expect(Math.abs(a + b) / 2, 'picu ' + k).toBeLessThan(0.012); }
    // garis bidik selari dengan laras
    const pj = nod.pejera.getWorldTranslation(), pb = nod.pembidik.getWorldTranslation();
    expect(Math.abs(pj[0] - pb[0])).toBeLessThan(0.0005); expect(Math.abs(pj[1] - pb[1])).toBeLessThan(0.002);
    expect(pb[2] - pj[2]).toBeGreaterThan(0.25);
    const [kx, ky] = [had(titik.kelopak, 'x'), had(titik.kelopak, 'y')];
    if (nama === 'sten') {
      // kelopak mendatar di sebelah kiri
      expect(kx[0]).toBeLessThan(-0.20); expect(kx[1]).toBeLessThan(0.03); expect(ky[1] - ky[0]).toBeLessThan(0.05);
      expect(Math.abs(pj[0])).toBeLessThan(0.0005);
    } else {
      // kelopak melengkung di atas, jadi garis bidik di sebelah kirinya; kaki penyangga di bawah laras
      expect(ky[1]).toBeGreaterThan(0.25); expect(Math.abs(kx[0] + kx[1])).toBeLessThan(0.01);
      expect(pj[0]).toBeLessThan(-0.015); expect(kx[0]).toBeGreaterThan(pj[0]);
      expect(had(titik.bipod, 'y')[0]).toBeLessThan(-0.18); expect(had(titik.bipod, 'z')[0]).toBeLessThan(-0.45);
    }
  });

  test(`versi jauh: ${nama} satu jala, <= 800 segi tiga`, async () => {
    const akar = await bacaModel(nama), jauh = nodNama(akar)[nama + '_jauh'];
    expect(jauh).toBeTruthy();
    expect(segiNod(jauh)).toBeLessThanOrEqual(800);
    expect(jauh.getMesh().listPrimitives()).toHaveLength(1);
    const z = bucu(akar, jauh).map((v) => v.z);
    expect(Math.abs(Math.max(...z) - Math.min(...z) - s.panjang)).toBeLessThan(0.02);
  });
}

// Senjata lima kempen lain. panjang: meter; bidik: dipegang oleh pemain, jadi garis bidiknya dipakai; bergerak: bahagian yang bergerak ketika menembak atau mengisi
const LIMA_SENJATA = {
  smle: { panjang: 1.56, bidik: true, bergerak: ['bolt', 'kelopak'] }, slr: { panjang: 1.143, bidik: true, bergerak: ['kelopak'] }, m4: { panjang: 0.84, bidik: true, bergerak: ['kelopak'] }, gpmg: { panjang: 1.26, bidik: true, bergerak: ['kelopak'] },
  lantak: { panjang: 1.39, bidik: true, bergerak: ['pelatuk'] }, snider: { panjang: 1.24, bidik: true, bergerak: ['pelatuk', 'bolt'] }, istinggar: { panjang: 1.45, bidik: true, bergerak: ['pelatuk'] }, meriam_tangan: { panjang: 0.8, bidik: true, bergerak: ['pelatuk'] },
  arisaka: { panjang: 1.66 }, lewis: { panjang: 1.28 }, m16: { panjang: 1.0 }, martini: { panjang: 1.25 }, busur_silang: { panjang: 0.85 }, tombak: { panjang: 3.2, tanpaHujung: true }, lembing: { panjang: 2.2, tanpaHujung: true }, busur: { panjang: 0, tanpaHujung: true }
};
for (const [nama, s] of Object.entries(LIMA_SENJATA)) test(`${nama}: nod, panjang, garis bidik dan versi jauh`, async () => {
  const akar = await bacaModel(nama), nod = semuaNod(akar), dekat = jala(akar).filter((n) => n.getName() !== nama + '_jauh'), jauh = nod[nama + '_jauh'];
  for (const n of ['hujung', 'genggam_kanan', 'genggam_kiri', ...(s.bidik ? ['pejera', 'pembidik'] : [])]) { expect(nod[n], n).toBeTruthy(); expect(nod[n].getMesh(), n).toBeFalsy(); }
  for (const n of s.bergerak || []) expect(nod[n].getMesh(), n).toBeTruthy();
  expect(dekat.reduce((n, x) => n + segiNod(x), 0)).toBeLessThanOrEqual(s.bidik ? 15000 : 9000);
  const semua = dekat.flatMap((n) => bucu(akar, n)), had = (a) => [Math.min(...a.map((v) => v.z)), Math.max(...a.map((v) => v.z))], [depan, belakang] = had(semua);
  if (s.panjang) expect(Math.abs(belakang - depan - s.panjang), `panjang ${(belakang - depan).toFixed(3)}`).toBeLessThanOrEqual(0.06);
  // muncung ke arah -Z; peluru keluar di hujung laras (bayonet boleh lebih panjang)
  if (!s.tanpaHujung) expect(nod.hujung.getWorldTranslation()[2]).toBeGreaterThanOrEqual(depan - 0.005);
  if (s.bidik) {
    const pj = nod.pejera.getWorldTranslation(), pb = nod.pembidik.getWorldTranslation();
    expect(Math.abs(pj[0] - pb[0])).toBeLessThan(0.0005); expect(Math.abs(pj[1] - pb[1])).toBeLessThan(0.002); expect(pb[2] - pj[2]).toBeGreaterThan(0.25);
  }
  expect(segiNod(jauh)).toBeLessThanOrEqual(800); expect(jauh.getMesh().listPrimitives()).toHaveLength(1);
  const [d, b] = had(bucu(akar, jauh)); expect(Math.abs(d - depan)).toBeLessThan(0.02); expect(Math.abs(b - belakang)).toBeLessThan(0.02);
});

// Tangan pemain dalam lima kempen lain. Gaya asas ialah senjata pertama; yang lain ialah gaya bernama.
const LIMA_TANGAN = {
  tangan_rejimen: { asas: 'smle', kanan: ['bren', 'tombol'], kiri: ['bren', 'bren_isi'] }, tangan_lama: { asas: 'lantak', kanan: ['snider', 'istinggar', 'meriam_tangan', 'tombol'], kiri: ['snider', 'istinggar', 'meriam_tangan'] },
  tangan_askar: { asas: 'slr', lengan: true, kanan: ['bren'], kiri: ['bren', 'slr_isi', 'bren_isi'] }, tangan_atm: { asas: 'm4', lengan: true, kanan: ['gpmg'], kiri: ['gpmg', 'm4_isi', 'gpmg_isi'] }
};
for (const [fail, s] of Object.entries(LIMA_TANGAN)) test(`${fail}: kedua-dua tangan menyentuh setiap senjatanya dan tidak menghalang bidikan`, async () => {
  const { Triangle, Vector3 } = await import('three'), akar = await bacaModel(fail), nod = semuaNod(akar), t = new Vector3();
  expect(jala(akar).map((n) => n.getName()).sort()).toEqual(['kanan', 'kiri', ...(s.lengan ? ['lengan_kanan', 'lengan_kiri'] : [])]);
  expect(segiTiga(akar)).toBeLessThanOrEqual(36000);
  for (const n of ['kanan', 'kiri']) for (const m of s.lengan ? [n, 'lengan_' + n] : [n]) {
    expect([...nod[m].getMesh().getExtras().targetNames].sort(), m).toEqual([...s[n]].sort());
    expect([...nod[m].getMesh().getWeights(), ...nod[m].getWeights()].filter((x) => x !== 0), m).toEqual([]);
  }
  for (const senjata of [s.asas, ...s.kanan.filter((n) => n !== 'tombol')]) {
    const model = await bacaModel(senjata), bagian = semuaNod(model), segi = [];
    for (const n of jala(model).filter((x) => x.getName() !== senjata + '_jauh')) {
      const b = bucu(model, n).map((v) => new Vector3(v.x, v.y, v.z)), i = n.getMesh().listPrimitives()[0].getIndices();
      for (let k = 0; k < i.getCount(); k += 3) segi.push(new Triangle(b[i.getScalar(k)], b[i.getScalar(k + 1)], b[i.getScalar(k + 2)]));
    }
    const pb = bagian.pembidik.getWorldTranslation(), pj = bagian.pejera.getWorldTranslation();
    for (const sisi of ['kanan', 'kiri']) {
      const m = nod[sisi].getMesh(), p = m.listPrimitives()[0], a = p.getAttribute('POSITION'), g = m.getExtras().targetNames.indexOf(senjata), d = g < 0 ? null : p.listTargets()[g].getAttribute('POSITION'), w = nod[sisi].getWorldMatrix(), titik = [];
      for (let i = 0; i < a.getCount(); i++) { const [x, y, z] = a.getElement(i, []).map((v, k) => v + (d ? d.getElement(i, [])[k] : 0)); titik.push(new Vector3(w[0] * x + w[4] * y + w[8] * z + w[12], w[1] * x + w[5] * y + w[9] * z + w[13], w[2] * x + w[6] * y + w[10] * z + w[14])); }
      const sentuh = titik.filter((_, k) => k % 12 === 0).filter((v) => segi.some((q) => q.closestPointToPoint(v, t).distanceTo(v) < 0.0025)).length;
      expect(sentuh, `${senjata} ${sisi}`).toBeGreaterThan(15);
      // tiada jari antara pembidik belakang dan pejera pada garis bidik
      expect(titik.filter((v) => v.z < pb[2] && v.z > pj[2] && Math.hypot(v.x - pb[0], v.y - pb[1]) < 0.006).length, `${senjata} ${sisi} menghalang bidikan`).toBe(0);
    }
  }
});

test('tangan: gaya menggenggam Sten menyentuh senapang dan tidak menghalang bidikan', async () => {
  const { Triangle, Vector3 } = await import('three');
  const akar = await bacaModel('tangan'), sten = await bacaModel('sten'), nod = semuaNod(akar), nodSten = semuaNod(sten);
  const segi = [];
  for (const nama of ['besi', 'picu']) {
    const b = bucu(sten, nodSten[nama]).map((v) => new Vector3(v.x, v.y, v.z)), i = nodSten[nama].getMesh().listPrimitives()[0].getIndices();
    for (let k = 0; k < i.getCount(); k += 3) segi.push(new Triangle(b[i.getScalar(k)], b[i.getScalar(k + 1)], b[i.getScalar(k + 2)]));
  }
  const plat = nodSten.pembidik.getWorldTranslation(), t = new Vector3();
  for (const nama of ['kanan', 'kiri']) {
    const jala = nod[nama].getMesh(), gaya = jala.getExtras().targetNames.indexOf('sten');
    expect(gaya, nama).toBeGreaterThanOrEqual(0);
    const p = jala.listPrimitives()[0], a = p.getAttribute('POSITION'), d = p.listTargets()[gaya].getAttribute('POSITION'), m = nod[nama].getWorldMatrix(), titik = [];
    for (let i = 0; i < a.getCount(); i++) {
      const [x, y, z] = a.getElement(i, []).map((v, k) => v + d.getElement(i, [])[k]);
      titik.push(new Vector3(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]));
    }
    const sentuh = titik.filter((_, k) => k % 12 === 0).filter((v) => segi.some((s) => s.closestPointToPoint(v, t).distanceTo(v) < 0.0025)).length;
    expect(sentuh, nama).toBeGreaterThan(15);
    // kon penglihatan: mata 10 cm di belakang lubang pembidik yang berjejari 2.4 mm. Tiada bahagian tangan boleh kelihatan di dalamnya.
    expect(titik.filter((v) => v.z < plat[2] && Math.hypot(v.x, v.y - plat[1]) < 0.0024 / 0.10 * (plat[2] + 0.10 - v.z) + 0.001).length, nama + ' menghalang bidikan').toBe(0);
  }
});

test('tangan: hanya gaya yang dinamakan, dan semuanya bermula pada sifar', async () => {
  const nod = semuaNod(await bacaModel('tangan'));
  for (const [nama, gaya] of Object.entries({ kanan: ['tombol', 'sten'], kiri: ['sten', 'kelopak'] })) {
    const jala = nod[nama].getMesh();
    expect(jala.getExtras().targetNames, nama).toEqual(gaya);
    expect([...jala.getWeights(), ...nod[nama].getWeights()].filter((x) => x !== 0), nama).toEqual([]);
  }
});

test('tangan: dua lengan sahaja, dan kedua-duanya menyentuh raifel', async () => {
  const akar = await bacaModel('tangan'), raifel = await bacaModel('raifel-no4');
  expect(jala(akar).map((n) => n.getName()).sort()).toEqual(['kanan', 'kiri']);
  expect(segiTiga(akar)).toBeLessThanOrEqual(30000);
  const { Triangle, Vector3 } = await import('three');
  const segi = [];
  for (const nama of ['kayu', 'besi']) {
    const n = jala(raifel).find((x) => x.getName() === nama), b = bucu(raifel, n).map((v) => new Vector3(v.x, v.y, v.z)), i = n.getMesh().listPrimitives()[0].getIndices();
    for (let k = 0; k < i.getCount(); k += 3) segi.push(new Triangle(b[i.getScalar(k)], b[i.getScalar(k + 1)], b[i.getScalar(k + 2)]));
  }
  const t = new Vector3();
  for (const nama of ['kanan', 'kiri']) {
    const b = bucu(akar, jala(akar).find((n) => n.getName() === nama));
    // hanya lengan bawah dan tangan: tiada bahagian badan lain
    const panjang = Math.hypot(...['x', 'y', 'z'].map((k) => Math.max(...b.map((v) => v[k])) - Math.min(...b.map((v) => v[k]))));
    expect(panjang).toBeLessThan(0.62);
    const sentuh = b.filter((_, k) => k % 12 === 0).map((v) => new Vector3(v.x, v.y, v.z)).filter((v) => segi.some((s) => s.closestPointToPoint(v, t).distanceTo(v) < 0.0025)).length;
    expect(sentuh, nama).toBeGreaterThan(15);
    // jari tidak menghalang garis bidik (0.0945 m di atas picu) apabila dilihat melalui lubang pembidik
    expect(b.filter((v) => v.z < 0.02 && Math.hypot(v.x, v.y - 0.0945) < 0.016), nama + ' menghalang bidikan').toEqual([]);
  }
});

test('karung: tiga bentuk, <= 1500 segi tiga setiap satu, dan versi ringkas <= 200 yang memakai bucu yang sama', async () => {
  const akar = await bacaModel('karung'), semua = jala(akar), nod = semua.filter((n) => !n.getName().endsWith('_jauh'));
  expect(semua.length).toBe(6);
  for (const n of nod) {
    const p = n.getMesh().listPrimitives()[0], r = semua.find((x) => x.getName() === n.getName() + '_jauh').getMesh().listPrimitives()[0];
    expect(r.getIndices().getCount() / 3, n.getName()).toBeLessThanOrEqual(200);
    for (const s of p.listSemantics()) expect(r.getAttribute(s) === p.getAttribute(s), n.getName() + ' ' + s).toBe(true);
    // versi ringkas mesti sama besar: setiap tepi paling banyak 2 cm ke dalam
    const P = p.getAttribute('POSITION'), had = (i) => { const a = [], v = []; for (let k = 0; k < i.getCount(); k++) a.push(P.getElement(i.getScalar(k), []).slice()); for (const k of [0, 1, 2]) v.push(Math.min(...a.map((q) => q[k])), Math.max(...a.map((q) => q[k]))); return v; };
    const a = had(p.getIndices()), b = had(r.getIndices()); a.forEach((v, k) => expect(Math.abs(v - b[k]), n.getName() + ' ' + k).toBeLessThan(0.02));
  }
  expect(nod.map((n) => n.getName()).sort()).toEqual(['karung0', 'karung1', 'karung2']);
  for (const n of nod) {
    const nama = n.getName(), b = bucu(akar, n), saiz = (k) => Math.max(...b.map((v) => v[k])) - Math.min(...b.map((v) => v[k]));
    expect(n.getMesh().listPrimitives().reduce((m, p) => m + p.getIndices().getCount() / 3, 0), nama).toBeLessThanOrEqual(1500);
    // karung yang disusun menyentuh karung sebelah, atas dan bawah: 0.75 x 0.32 x 0.5 m, longgar sedikit
    expect(saiz('x'), nama).toBeGreaterThan(0.68); expect(saiz('x'), nama).toBeLessThan(0.90);
    expect(saiz('y'), nama).toBeGreaterThan(0.30); expect(saiz('y'), nama).toBeLessThan(0.36);
    expect(saiz('z'), nama).toBeGreaterThan(0.44); expect(saiz('z'), nama).toBeLessThan(0.58);
  }
});

test('rumput: tiga rumpun, <= 400 segi tiga setiap satu', async () => {
  const akar = await bacaModel('rumput'), nod = jala(akar);
  expect(nod.map((n) => n.getName()).sort()).toEqual(['rumpun0', 'rumpun1', 'rumpun2']);
  for (const n of nod) {
    const b = bucu(akar, n), nama = n.getName();
    expect(n.getMesh().listPrimitives().reduce((m, p) => m + p.getIndices().getCount() / 3, 0), nama).toBeLessThanOrEqual(400);
    expect(Math.min(...b.map((v) => v.y)), nama).toBeLessThanOrEqual(0); // akar di dalam tanah, tidak terapung
    expect(Math.max(...b.map((v) => v.y)), nama).toBeLessThan(0.6);
  }
});
