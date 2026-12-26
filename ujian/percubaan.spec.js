// Salinan percubaan (binaan/percubaan): Bukit Kepong dengan enjin 3D baharu dan grafik nyata.
'use strict';
const fs = require('fs');
const path = require('path');
const { test, expect, Permainan } = require('./bantu');

const AKAR = path.join(__dirname, '..');
const PERCUBAAN = 'binaan/percubaan';

for (const mod of ['tempur', 'jelajah']) {
  test(`percubaan: Bukit Kepong berjalan dalam mod ${mod}`, async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat', mod);
    const h = await p.mainkan();
    expect(h.tamat, JSON.stringify(h)).toBe(true);
  });
}

test.describe('lukisan', () => {
  test.use({ viewport: { width: 480, height: 270 } }); // skrin kecil: pelayan ujian melukis tanpa kad grafik

  test('enjin baharu: warna sama dengan versi sekarang', async ({ p, context }) => {
    const q = new Permainan(await context.newPage());
    await p.buka({ kualiti: 'tinggi', jamPalsu: false });
    await q.buka({ kualiti: 'tinggi', jamPalsu: false, akar: PERCUBAAN, laluan: '/?asal=1' });
    const warna = [];
    for (const x of [p, q]) {
      await x.page.bringToFront();
      await x.mula('darurat', 'tempur', { lukis: true });
      await x.maju(3000);
      warna.push(await x.purataWarna());
      await x.hentiLukis(); // warnanya sudah diukur; jangan melambatkan permainan kedua pada pelayan ujian
    }
    expect(q.ralat).toEqual([]);
    for (let i = 0; i < 3; i++) expect(Math.abs(warna[0][i] - warna[1][i]), JSON.stringify(warna)).toBeLessThanOrEqual(6);
  });
});

// mulakan misi tanpa menunggu fail siap dimuatkan
const mulaTanpaTunggu = async (p) => { await p.bukaMisi('darurat'); await p.tekan('#naratifLangkau'); };
const adaPermainan = (p) => p.keadaan(() => !!(window.__uji && window.__uji.G()));

test('fail gagal dimuatkan: mesej, kemudian cuba lagi tanpa memuat semula fail yang sudah siap', async ({ p }) => {
  await p.buka({ akar: PERCUBAAN });
  const diminta = {};
  p.page.on('request', (r) => { const m = /\/aset\/(.+?)(\?|$)/.exec(r.url()); if (m && m[1] !== 'senarai.json') diminta[m[1]] = (diminta[m[1]] || 0) + 1; });
  let putus = true;
  await p.page.route('**/aset/laterit-normal*', (route) => { if (putus) { putus = false; return route.abort(); } return route.fallback(); });
  await mulaTanpaTunggu(p);
  await expect(p.page.locator('#pemuatRalat')).toHaveText('Fail permainan tidak dapat dimuatkan. Semak sambungan internet anda, kemudian cuba lagi.');
  expect(await adaPermainan(p)).toBe(false);
  p.ralat = p.ralat.filter((r) => !r.includes('net::ERR_FAILED')); // pelayar sendiri melaporkan muat turun yang putus
  await p.page.getByRole('button', { name: 'Cuba lagi' }).click();
  await p.tungguMula();
  await expect(p.page.locator('#pemuat')).toBeHidden();
  const { 'laterit-normal.ktx2': gagal, ...lain } = diminta;
  expect(gagal).toBe(2);
  expect(Object.keys(lain).length).toBeGreaterThanOrEqual(2);
  for (const [f, n] of Object.entries(lain)) expect(n, f).toBe(1);
});

test('fail yang terpotong di tengah jalan dianggap gagal', async ({ p }) => {
  await p.buka({ akar: PERCUBAAN });
  const isi = fs.readFileSync(path.join(AKAR, 'percubaan/aset/laterit-warna.ktx2'));
  await p.page.route('**/aset/laterit-warna*', (route) => route.fulfill({ body: isi.subarray(0, isi.length / 2) }));
  await mulaTanpaTunggu(p);
  await expect(p.page.locator('#pemuatRalat')).toBeVisible();
  expect(await adaPermainan(p)).toBe(false);
});

test('pembuka tekstur gagal dimuatkan: cuba lagi berjaya', async ({ p }) => {
  await p.buka({ akar: PERCUBAAN });
  let putus = true;
  await p.page.route('**/basis/basis_transcoder.wasm', (route) => { if (putus) { putus = false; return route.abort(); } return route.fallback(); });
  await mulaTanpaTunggu(p);
  await expect(p.page.locator('#pemuatRalat')).toBeVisible();
  p.ralat = p.ralat.filter((r) => !r.includes('net::ERR_FAILED'));
  await p.page.getByRole('button', { name: 'Cuba lagi' }).click();
  await p.tungguMula();
});

test('sambungan tergantung 30 saat dianggap gagal', async ({ p }) => {
  await p.buka({ akar: PERCUBAAN });
  await p.page.route('**/aset/laterit-warna*', () => {}); // tidak pernah dijawab
  const diminta = p.page.waitForRequest('**/aset/laterit-warna*');
  await mulaTanpaTunggu(p);
  await diminta;
  await p.maju(29000);
  await expect(p.page.locator('#pemuatRalat')).toBeHidden();
  await p.maju(2000);
  await expect(p.page.locator('#pemuatRalat')).toBeVisible();
});

test('keluar semasa memuat, kemudian mula misi Melaka: Melaka kekal', async ({ p }) => {
  await p.buka({ akar: PERCUBAAN });
  let lepas; const tahan = new Promise((r) => { lepas = r; });
  await p.page.route('**/aset/laterit-warna*', async (route) => { await tahan; return route.fallback().catch(() => {}); });
  await mulaTanpaTunggu(p);
  await expect(p.page.locator('#pemuat')).toBeVisible();
  await p.page.getByRole('button', { name: 'Kembali ke menu' }).click();
  await expect(p.page.locator('#skrinUtama')).toHaveClass(/aktif/);
  await expect(p.page.locator('#pemuat')).toBeHidden();
  await p.mula('melaka');
  lepas();
  await p.page.waitForTimeout(1500);
  expect(await p.keadaan(() => window.__uji.G().misi.id)).toBe('melaka-1511');
});

test('kad grafik tanpa tekstur mampat masih berfungsi', async ({ p }) => {
  await p.page.addInitScript(() => {
    const asal = WebGL2RenderingContext.prototype.getExtension;
    WebGL2RenderingContext.prototype.getExtension = function (n) { return /compressed_texture|texture_compression/.test(n) ? null : asal.call(this, n); };
  });
  await p.buka({ akar: PERCUBAAN });
  await p.mula('darurat');
  expect(await p.keadaan(() => window.Aset.tekstur('laterit-warna').format === window.THREE.RGBAFormat)).toBe(true);
});

test('menu percubaan memberitahu bahawa wajah watak ialah rekaan', async ({ p }) => {
  await p.buka({ akar: PERCUBAAN });
  await expect(p.page.locator('#lencanaPercubaan')).toHaveText('Versi percubaan. Wajah semua watak ialah rekaan.');
});

test('percubaan tidak dipautkan dan tidak diindeks', () => {
  expect(fs.readFileSync(path.join(AKAR, 'web/index.html'), 'utf8')).not.toContain('percubaan');
  expect(fs.readFileSync(path.join(AKAR, PERCUBAAN, 'index.html'), 'utf8')).toContain('<meta name="robots" content="noindex">');
});
