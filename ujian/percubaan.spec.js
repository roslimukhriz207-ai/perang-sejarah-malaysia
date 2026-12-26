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
    }
    expect(q.ralat).toEqual([]);
    for (let i = 0; i < 3; i++) expect(Math.abs(warna[0][i] - warna[1][i]), JSON.stringify(warna)).toBeLessThanOrEqual(6);
  });
});

test('percubaan tidak dipautkan dan tidak diindeks', () => {
  expect(fs.readFileSync(path.join(AKAR, 'web/index.html'), 'utf8')).not.toContain('percubaan');
  expect(fs.readFileSync(path.join(AKAR, PERCUBAAN, 'index.html'), 'utf8')).toContain('<meta name="robots" content="noindex">');
});
