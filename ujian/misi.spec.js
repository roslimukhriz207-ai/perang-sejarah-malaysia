// Bot memainkan setiap misi dari mula hingga tamat, dalam kedua-dua mod.
'use strict';
const { test, expect, MISI } = require('./bantu');

const simpanan = (p) => p.keadaan(() => JSON.parse(localStorage.getItem('perangSejarah.v1')));

test('setiap kempen yang dibuka ada dalam ujian ini', async ({ p }) => {
  await p.buka();
  const sedia = await p.keadaan(() => window.SEJARAH.kempen.filter((k) => k.sedia).flatMap((k) => k.misi.map((m) => ({ kempen: k.id, id: m.id }))));
  expect(sedia).toEqual(MISI);
});

for (const { kempen, id } of MISI) {
  test(`${id}: pertempuran boleh ditamatkan`, async ({ p }) => {
    await p.buka();
    await p.mula(kempen);
    const h = await p.mainkan();
    expect(h, JSON.stringify(h)).toMatchObject({ tamat: true, peringkat: [0, 1, 2, 3, 4, 5] });
    await p.maju(1600);
    await p.tekan('#naratifLangkau');
    await expect(p.page.locator('#skrinTamat')).toHaveClass(/aktif/);
    expect((await simpanan(p)).selesai).toEqual([id]);
  });

  test(`${id}: pertempuran boleh ditamatkan walaupun tewas pada setiap peringkat`, async ({ p }) => {
    await p.buka();
    await p.mula(kempen);
    const h = await p.mainkan({ matiSetiapPeringkat: true });
    expect(h, JSON.stringify(h)).toMatchObject({ tamat: true });
    expect(h.tewas).toBeGreaterThanOrEqual(3);
  });

  test(`${id}: jelajah membuka semua catatan di peta`, async ({ p }) => {
    await p.buka();
    await p.mula(kempen, 'jelajah');
    const titik = await p.keadaan(() => window.__uji.G().misi.jelajah.map((t) => t.id));
    expect(titik.length).toBeGreaterThanOrEqual(8); // peraturan README
    const h = await p.mainkan();
    expect(h.tamat, JSON.stringify(h)).toBe(true);
    await p.maju(400);
    await expect(p.page.locator('#skrinTamat')).toHaveClass(/aktif/);
    expect((await simpanan(p)).catatan).toEqual(expect.arrayContaining(titik));
  });
}

// Lukisan sebenar: tiada ralat WebGL, dan skrin tidak kosong, hitam atau putih sepenuhnya.
test.describe('lukisan', () => {
  test.use({ viewport: { width: 480, height: 270 } }); // skrin kecil: pelayan ujian melukis tanpa kad grafik
  for (const { kempen, id } of MISI) {
    test(`${id}: dunia 3D dilukis`, async ({ p }) => {
      await p.buka({ kualiti: 'sederhana', jamPalsu: false });
      await p.mula(kempen, 'tempur', { lukis: true });
      const { purata, sisihan } = await p.keadaan(() => new Promise((siap) => requestAnimationFrame(() => {
        const c = document.createElement('canvas'); c.width = 64; c.height = 36;
        const g = c.getContext('2d'); g.drawImage(document.getElementById('kanvasPermainan'), 0, 0, 64, 36);
        const d = g.getImageData(0, 0, 64, 36).data, t = [];
        for (let i = 0; i < d.length; i += 4) t.push((d[i] + d[i + 1] + d[i + 2]) / 3);
        const purata = t.reduce((a, b) => a + b) / t.length;
        siap({ purata, sisihan: Math.sqrt(t.reduce((a, b) => a + (b - purata) ** 2, 0) / t.length) });
      })));
      expect(purata).toBeGreaterThan(5);
      expect(purata).toBeLessThan(230);
      expect(sisihan).toBeGreaterThan(4);
    });
  }
});
