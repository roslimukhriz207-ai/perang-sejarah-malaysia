// Lima misi lain mesti kelihatan sama pada enjin baharu: cahaya kembang (bloom) di sekeliling bulan, matahari dan lampu, dan terang setiap bahagian gambar.
'use strict';
const { test, expect, Permainan } = require('./bantu');

const PERCUBAAN = 'binaan/percubaan', JARAK = [0, 12, 16, 24, 40, 70, 120];

// Sebuah petak 20 x 20 dengan kecerahan `terang` dalam gelap, melalui Grafik.binaPasca yang sebenar. Nilai dibaca sebelum gred warna.
const ukur = (p, kualiti) => p.keadaan(([kualiti, JARAK]) => {
  const T = window.THREE, hasil = {};
  for (const [nama, warna] of Object.entries({ putih: [1, 1, 1], lampu: [2, 1.2, 0.6], bulan: [3, 3.4, 4], 'matahari': [6, 5, 3], 'malap biru': [0.5, 0.9, 1.6] })) {
    const r = new T.WebGLRenderer({ canvas: document.createElement('canvas') }); r.setPixelRatio(1); r.setSize(innerWidth, innerHeight); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.NoToneMapping;
    const W = innerWidth, H = innerHeight, s = new T.Scene(), m = new T.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 0, 10), c = new T.Color(); c.r = warna[0]; c.g = warna[1]; c.b = warna[2];
    const q = new T.Mesh(new T.PlaneGeometry(20, 20), new T.MeshBasicMaterial({ color: c })); q.position.z = -1; s.add(q);
    const P = window.Grafik.binaPasca(r, s, m, null, null, kualiti); P.gred.enabled = P.fxaa.enabled = false; P.comp.renderToScreen = false; P.comp.render();
    const d = new Uint16Array(W * 4); r.readRenderTargetPixels(P.comp.readBuffer, 0, H / 2, W, 1, d);
    const nombor = (x) => { const e = (x >> 10) & 31, a = x & 1023; return e ? 2 ** (e - 15) * (1 + a / 1024) : 2 ** -14 * a / 1024; }; // half-float
    hasil[nama] = JARAK.map((x) => [0, 1, 2].map((k) => +nombor(d[(W / 2 + x) * 4 + k]).toFixed(4)));
    r.dispose();
  }
  return hasil;
}, [kualiti, JARAK]);

for (const kualiti of ['sederhana', 'tinggi']) test(`cahaya kembang sama kuat dan sama luas seperti pada enjin lama: ${kualiti}`, async ({ p, browser }) => {
  await p.buka({ akar: PERCUBAAN });
  const c = await browser.newContext({ viewport: p.page.viewportSize(), baseURL: 'http://uji.local' }), q = new Permainan(await c.newPage());
  await q.buka({ akar: 'web' });
  const baharu = await ukur(p, kualiti), lama = await ukur(q, kualiti); await c.close();
  for (const nama in lama) lama[nama].forEach((warna, i) => warna.forEach((v, k) => {
    // gambar dalam enjin lama disimpan dalam 8 bit, jadi setiap langkahnya dibundarkan
    expect(Math.abs(baharu[nama][i][k] - v), `${nama}, ${JARAK[i]} piksel: lama ${lama[nama][i]}, baharu ${baharu[nama][i]}`).toBeLessThan(0.006 + v * 0.03);
  }));
  expect(lama.matahari[1][0]).toBeGreaterThan(0.1); // benar-benar ada cahaya kembang
});

// Bukit Kepong dibuat dengan cahaya enjin baharu dan sudah diluluskan pemilik, jadi lima misi lain tidak boleh mengubahnya, walaupun dimainkan dahulu.
test.describe('cahaya setiap misi', () => {
test.use({ viewport: { width: 160, height: 90 } }); // hanya teks shader dan jenis gambar yang diperiksa
// teks enjin baharu yang diganti bagi misi lama (CARA_LAMA dalam percubaan/js/enjin.js)
const BAHARU = ['irradiance += getIBLIrradiance( geometryNormal );', 'vec3 radiance = getIndirectLightRadiance( reflect(', 'material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering )',
  'irradiance * diffuseBRDF * ( 1.0 - F )', 'irradiance * specularBRDF * material.multiScatteringCompensation', 'radiance * ( singleScattering + multiScattering )'];
test('Bukit Kepong kekal dengan cahaya enjin baharu, sebelum dan selepas misi lain', async ({ p }) => {
  // had 8 bit membezakan kedua-dua kesan cahaya kembang: 1016 = half-float (tiada had), 1009 = 8 bit
  const cara = () => p.keadaan((BAHARU) => {
    const G = window.__uji.G(), gl = G.renderer.getContext(), teks = G.renderer.info.programs.map((x) => gl.getShaderSource(x.fragmentShader));
    return { kembang: G.pasca.bloom.renderTargetBright.texture.type, cahaya: BAHARU.map((b) => teks.some((t) => t.includes(b))), tekstur: teks.some((t) => t.includes('#define DECODE_VIDEO_TEXTURE\n')) };
  }, BAHARU);
  const lama = { kembang: 1009, cahaya: BAHARU.map(() => false), tekstur: true }, baharu = { kembang: 1016, cahaya: BAHARU.map(() => true), tekstur: false };
  await p.buka({ akar: PERCUBAAN, kualiti: 'sederhana' });
  for (const [misi, jangka] of [['melaka', lama], ['darurat', baharu], ['melaka', lama]]) {
    await p.mula(misi, 'tempur', { lukis: true }); await p.maju(34);
    expect(await cara(), misi).toEqual(jangka);
    await p.keluar();
  }
});
});

// ---------- seluruh gambar ----------
// Kedua-dua enjin melukis saat yang sama. Nombor rawaknya tetap, tetapi three.js baharu memakai lebih banyak daripadanya, jadi benda kecil seperti zarah tidak
// berada di tempat yang sama. Gambar dibahagi kepada petak 20 x 20 piksel, dan purata (linear) setiap warna dalam setiap petak dibandingkan.
const gambar = async (p, akar, misi, mod) => {
  await p.page.addInitScript(() => { let a = 12345; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  await p.buka({ akar, kualiti: 'sederhana' });
  await p.mula(misi, mod); await p.maju(500);
  return p.keadaan(() => {
    const G = window.__uji.G(), T = window.THREE, r = G.renderer, L = 320, TG = 180, S = 20, rt = new T.WebGLRenderTarget(L, TG, { type: T.FloatType }), d = new Float32Array(L * TG * 4), petak = Array(L / S * TG / S * 3).fill(0);
    r.render = window.__lukisAsal; r.autoClear = false; r.setRenderTarget(rt); r.clear(); r.render(G.scene, G.camera); if (G.sceneModel.visible) { r.clearDepth(); r.render(G.sceneModel, G.kameraModel); }
    r.readRenderTargetPixels(rt, 0, 0, L, TG, d);
    for (let y = 0; y < TG; y++) for (let x = 0; x < L; x++) for (let k = 0; k < 3; k++) petak[(Math.floor(y / S) * L / S + Math.floor(x / S)) * 3 + k] += Math.min(1, d[(y * L + x) * 4 + k]) / (S * S);
    return petak.map((v) => +v.toFixed(5));
  });
};
test.describe('seluruh gambar', () => {
  test.use({ viewport: { width: 320, height: 180 } });
  for (const [misi, mod] of [['melaka', 'tempur'], ['perak', 'jelajah'], ['pd2', 'jelajah'], ['konfrontasi', 'tempur'], ['daulat', 'jelajah']]) test(`terang setiap bahagian gambar sama seperti pada enjin lama: ${misi}, ${mod}`, async ({ p, browser }) => {
    const c = await browser.newContext({ viewport: { width: 320, height: 180 }, baseURL: 'http://uji.local' }), q = new Permainan(await c.newPage());
    const [baharu, lama] = await Promise.all([gambar(p, PERCUBAAN, misi, mod), gambar(q, 'web', misi, mod)]); await c.close();
    const beza = lama.map((v, i) => ({ i, lama: v, baharu: baharu[i], beza: Math.abs(baharu[i] - v) / (v + 0.02) })).sort((a, b) => b.beza - a.beza), purata = (a) => a.reduce((n, v) => n + v, 0) / a.length;
    expect(Math.abs(purata(baharu) / purata(lama) - 1)).toBeLessThan(0.03);
    expect(beza[0].beza, JSON.stringify(beza[0])).toBeLessThan(0.15);
    // bahagian gelap diperiksa dengan lebih ketat: di situlah bezanya paling besar sebelum dibaiki
    for (const b of beza) expect(Math.abs(b.baharu - b.lama) / (b.lama + 0.005), JSON.stringify(b)).toBeLessThan(0.2);
  });
});
