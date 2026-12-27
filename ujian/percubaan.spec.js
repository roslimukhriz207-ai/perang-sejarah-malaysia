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

// ---------- konstabel ----------
const konstabel = () => window.__uji.G().rakan.filter((r) => r.nama === 'Konstabel').map((r) => r.o);

test.describe('konstabel nyata', () => {
  test.use({ viewport: { width: 480, height: 270 } });

  for (const kualiti of ['tinggi', 'sederhana', 'rendah']) {
    test(`konstabel nyata muncul: ${kualiti}`, async ({ p }) => {
      await p.buka({ akar: PERCUBAAN, kualiti });
      await p.mula('darurat');
      expect(await p.keadaan(() => window.__uji.G().rakan.filter((r) => r.o.nyata).map((r) => r.nama))).toEqual(['Konstabel', 'Konstabel']);
      expect(await p.keadaan(() => window.__uji.G().rakan.map((r) => r.nama))).toEqual(['Sarjan Jamil', 'Konstabel', 'Konstabel', 'Koperal Mohd Yassin', 'Polis Tambahan', 'Polis Tambahan']);
    });
  }

  // Ukur badan dan muncung selepas dua saat dalam satu gaya. putar: arah badan.
  const ukur = (p, tunduk, putar = 0) => p.keadaan(([tunduk, putar, cari]) => {
    const o = eval(cari)()[0], T = window.THREE;
    o.g.position.set(3, 0, 4); o.g.rotation.y = putar;
    for (let i = 0; i < 20; i++) window.Dunia.animOrang(o, 0.1, 0, tunduk, true);
    o.g.updateWorldMatrix(true, true);
    const tempat = (n) => { const v = (typeof n === 'string' ? o.g.getObjectByName(n) : n).getWorldPosition(new T.Vector3()); return { x: v.x - 3, y: v.y, z: v.z - 4 }; };
    return { dada: tempat('spine_03'), kepala: tempat('head'), muncung: tempat(o.hujung) };
  }, [tunduk, putar, konstabel.toString()]);

  test('konstabel menghadap sasaran dan muncung di hadapan', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const a = await ukur(p, 0);
    expect(a.muncung.z - a.dada.z).toBeGreaterThanOrEqual(0.5);
    expect(Math.abs(a.muncung.x)).toBeLessThan(0.25);
    expect(a.muncung.y).toBeGreaterThan(1.2); expect(a.muncung.y).toBeLessThan(1.6);
    const b = await ukur(p, 0, Math.PI / 2); // berpusing ke +x
    expect(b.muncung.x - b.dada.x).toBeGreaterThanOrEqual(0.5);
  });

  test('tunduk 1 berada di belakang kubu', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const a = await ukur(p, 0), b = await ukur(p, 1);
    expect(a.kepala.y - b.kepala.y).toBeGreaterThanOrEqual(0.35);
  });

  test('tangan kiri kekal pada raifel dalam semua gaya dan campurannya', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    // jarak tangan dari paksi raifel (x ke kanan, y ke atas), dibandingkan dengan gaya membidik; tangan boleh menggelongsor sepanjang kayu
    const jarak = await p.keadaan((cari) => {
      const T = window.THREE, o = eval(cari)()[0], soket = o.g.getObjectByName('soket_raifel'), tangan = o.g.getObjectByName('hand_l');
      const ukur = (laju, tunduk, bidik = true) => {
        for (let i = 0; i < 20; i++) window.Dunia.animOrang(o, 0.1, laju, tunduk, bidik);
        o.g.updateWorldMatrix(true, true);
        return soket.worldToLocal(tangan.getWorldPosition(new T.Vector3()));
      };
      const asas = ukur(0, 0), h = {};
      for (const bidik of [true, false]) for (const [l, t] of [[0, 0], [0, 0.25], [0, 1], [0.1, 0], [0.15, 0], [0.2, 0.3], [0.5, 0], [0.9, 0]]) { const v = ukur(l, t, bidik); h[(bidik ? 'bidik ' : 'santai ') + l + '/' + t] = Math.hypot(v.x - asas.x, v.y - asas.y); }
      return h;
    }, konstabel.toString());
    expect(Object.entries(jarak).filter(([, d]) => d >= 0.006)).toEqual([]);
  });

  test('warna baju, lencana, kantung dan raifel boleh ditukar', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const diminta = [];
    p.page.on('request', (r) => diminta.push(r.url()));
    const h = await p.keadaan((asal) => {
      const T = window.THREE, o = window.Orang.bina('konstabel', { warnaBaju: '#3a5f3a', lencana: null, kantung: false, songkok: false, raifel: null });
      const nampak = (n) => { const m = o.g.getObjectByName(n); return !!m && m.visible; };
      const w = o.g.getObjectByName('baju').material.color, harap = new T.Color('#3a5f3a').convertSRGBToLinear();
      const lain = eval(asal)()[0].g.getObjectByName('baju').material.color;
      return { beza: Math.max(Math.abs(w.r - harap.r), Math.abs(w.g - harap.g), Math.abs(w.b - harap.b)), lain: lain.g > lain.r, lencana: nampak('lencana'), kantung: nampak('kantung_peluru'), songkok: nampak('songkok'), rambut: nampak('rambut') && nampak('rambut_atas'), kayu: nampak('kayu') };
    }, konstabel.toString());
    expect(h).toEqual({ beza: expect.closeTo(0, 3), lain: false, lencana: false, kantung: false, songkok: false, rambut: true, kayu: false });
    expect(diminta).toEqual([]);
  });

  test('kedua-dua konstabel tidak kembar', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan((cari) => eval(cari)().map((o) => ({ songkok: o.g.getObjectByName('songkok').visible, rambutAtas: o.g.getObjectByName('rambut_atas').visible, kulit: o.g.getObjectByName('kulit').material.color.g })), konstabel.toString());
    expect(h.map((x) => x.songkok)).toEqual([true, false]);
    expect(h.map((x) => x.rambutAtas)).toEqual([false, true]);
    expect(h[1].kulit).toBeLessThan(h[0].kulit);
  });

  // Lukis seorang konstabel sahaja di hadapan warna magenta, kemudian ukur pikselnya.
  const lukisanBadan = (p) => p.keadaan((cari) => {
    const T = window.THREE, G = window.__uji.G(), o = eval(cari)()[0], r = G.renderer;
    const lama = G.scene.background, nampak = new Map();
    G.scene.children.forEach((c) => { nampak.set(c, c.visible); if (c !== o.g && !c.isLight) c.visible = false; });
    G.scene.background = new T.Color(1, 0, 1); const kabus = G.scene.fog; G.scene.fog = null;
    const lampu = new T.HemisphereLight(0xffffff, 0xffffff, 1); G.scene.add(lampu);
    const v = o.g.position, k = new T.PerspectiveCamera(40, 16 / 9, 0.1, 20); k.position.set(v.x, v.y + 1.2, v.z + 3); k.lookAt(v.x, v.y + 0.9, v.z);
    r.setRenderTarget(null); r.clear(); r.render(G.scene, k);
    const c = document.createElement('canvas'); c.width = 160; c.height = 90;
    const g = c.getContext('2d'); g.drawImage(r.domElement, 0, 0, 160, 90);
    const d = g.getImageData(0, 0, 160, 90).data; let n = 0, terang = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 1] > 12 || d[i] < 150) { n++; terang += (d[i] + d[i + 1] + d[i + 2]) / 3; }
    G.scene.remove(lampu); G.scene.background = lama; G.scene.fog = kabus; nampak.forEach((x, c2) => { c2.visible = x; });
    return { baju: !!o.g.getObjectByName('baju'), n, terang: terang / Math.max(n, 1) };
  }, konstabel.toString());

  test('main dua kali dan ulang titik semak: konstabel masih dilukis', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat', 'tempur', { lukis: true });
    await p.maju(200);
    const pertama = await lukisanBadan(p);
    expect(pertama.baju).toBe(true);
    expect(pertama.n).toBeGreaterThan(300); expect(pertama.terang).toBeGreaterThan(25);
    await p.jeda(); await p.keluar();
    await p.mula('darurat', 'tempur', { lukis: true });
    await p.keadaan(() => window.__uji.ulang());
    await p.maju(200);
    const kedua = await lukisanBadan(p);
    expect(kedua.baju).toBe(true);
    expect(kedua.n).toBeGreaterThan(300); expect(Math.abs(kedua.terang - pertama.terang)).toBeLessThan(12);
  });
});

test.describe('raifel dan tangan pemain', () => {
  test.use({ viewport: { width: 480, height: 270 } });

  test('bidikan tepat: pejera dan pembidik di tengah skrin', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    await p.keadaan(() => { window.__uji.input.bidik = true; });
    await p.maju(2000);
    const h = await p.keadaan(() => {
      const g = window.__uji.G(), T = window.THREE;
      g.sceneModel.updateMatrixWorld(true); g.kameraModel.updateMatrixWorld(true);
      return ['pejera', 'pembidik'].map((n) => { const v = g.model.raifel.getObjectByName(n).getWorldPosition(new T.Vector3()).project(g.kameraModel); return [v.x, v.y, v.z]; });
    });
    for (const [x, y, z] of h) { expect(Math.abs(x)).toBeLessThan(0.01); expect(Math.abs(y)).toBeLessThan(0.01); expect(Math.abs(z)).toBeLessThan(1); }
    // plat pembidik menjadi lut ketika membidik, dan pejal semula selepas itu
    const lut = () => p.keadaan(() => window.__uji.G().model.raifel.getObjectByName('pembidik_plat').material.opacity);
    expect(await lut()).toBeLessThan(0.9);
    await p.keadaan(() => { window.__uji.input.bidik = false; });
    await p.maju(2000);
    expect(await lut()).toBeGreaterThan(0.99);
  });

  test('peluru keluar dari muncung dan bolt ditarik selepas menembak', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    await p.maju(300);
    const tembak = await p.keadaan(() => {
      const g = window.__uji.G(), T = window.THREE, m = g.model.raifel, ud = m.userData;
      window.__uji.tembakPemain();
      m.updateMatrixWorld(true);
      const v = m.worldToLocal(ud.kilat.getWorldPosition(new T.Vector3())), h = m.worldToLocal(m.getObjectByName('hujung').getWorldPosition(new T.Vector3()));
      return { sama: ud.hujung === m.getObjectByName('hujung'), kilat: ud.kilat.visible, jarak: v.distanceTo(h), z: h.z, y: h.y };
    });
    expect(tembak.sama).toBe(true); expect(tembak.kilat).toBe(true);
    expect(tembak.jarak).toBeLessThan(0.001);
    expect(tembak.z).toBeCloseTo(-0.772, 2); expect(tembak.y).toBeCloseTo(0.070, 2);
    // bolt dan tangan kanan bergerak bersama, kemudian kembali ke tempat asal
    await p.maju(1500);
    const kitar = await p.keadaan(() => {
      const g = window.__uji.G(), T = window.THREE, m = g.model.raifel, bolt = m.getObjectByName('bolt'), kanan = m.getObjectByName('kanan'), rekod = [];
      const z0 = bolt.position.z;
      const tempat = () => { m.updateMatrixWorld(true); return m.worldToLocal(kanan.getWorldPosition(new T.Vector3())); };
      const asal = tempat();
      // bahagian separuh atas skrin yang dilindungi oleh tangan kanan, ketika membidik (paling dekat dengan mata)
      window.__uji.input.bidik = true; for (let i = 0; i < 60; i++) window.__maju(17);
      window.__uji.tembakPemain();
      const tutup = () => {
        const petak = new Set(), a = kanan.geometry.attributes.position, b = kanan.geometry.morphAttributes.position[0], w = kanan.morphTargetInfluences[0], v = new T.Vector3(), q = new T.Vector3();
        g.sceneModel.updateMatrixWorld(true);
        for (let i = 0; i < a.count; i++) {
          v.fromBufferAttribute(a, i); q.fromBufferAttribute(b, i); if (!kanan.geometry.morphTargetsRelative) q.sub(v);
          v.addScaledVector(q, w).applyMatrix4(kanan.matrixWorld); if (v.z > -0.01) continue;
          v.project(g.kameraModel); if (Math.abs(v.x) < 1 && v.y > 0 && v.y < 1) petak.add(Math.floor((v.x + 1) * 10) + ',' + Math.floor(v.y * 5));
        }
        return petak.size / 100;
      };
      let pandangan = 0;
      for (let i = 0; i < 90; i++) { window.__maju(17); rekod.push([bolt.position.z - z0, tempat().distanceTo(asal)]); pandangan = Math.max(pandangan, tutup()); }
      return { tarik: Math.max(...rekod.map((r) => r[0])), tangan: Math.max(...rekod.map((r) => r[1])), akhir: rekod[rekod.length - 1], pandangan };
    });
    expect(kitar.tarik).toBeGreaterThan(0.07); expect(kitar.tarik).toBeLessThan(0.11);
    expect(kitar.tangan).toBeGreaterThan(0.05);
    expect(kitar.pandangan).toBeLessThan(0.3); // tangan tidak menutup pandangan
    expect(kitar.akhir[0]).toBeCloseTo(0, 4); expect(kitar.akhir[1]).toBeCloseTo(0, 4);
  });

  test('isi semula menggerakkan tangan kiri, kemudian mengembalikannya', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    await p.maju(300);
    await p.keadaan(() => window.__uji.tembakPemain());
    await p.maju(1500);
    await p.page.keyboard.press('KeyR');
    const h = await p.keadaan(() => {
      const g = window.__uji.G(), T = window.THREE, m = g.model.raifel, kiri = m.getObjectByName('kiri'), rekod = [];
      let anak = false; kiri.traverseAncestors((x) => { if (x === m.userData.tanganKiri) anak = true; });
      const kayu = m.getObjectByName('kayu'), tempat = () => { m.updateMatrixWorld(true); return kayu.worldToLocal(kiri.getWorldPosition(new T.Vector3())); };
      const asal = tempat(), isi = g.isi;
      for (let i = 0; i < 200; i++) { window.__maju(17); rekod.push(tempat().distanceTo(asal)); }
      return { anak, isi, jauh: Math.max(...rekod), akhir: rekod[rekod.length - 1], peluru: g.peluru.raifel.kelopak };
    });
    expect(h.isi).toBeGreaterThan(0); expect(h.anak).toBe(true);
    expect(h.jauh).toBeGreaterThan(0.03); expect(h.akhir).toBeCloseTo(0, 4);
    expect(h.peluru).toBe(10);
  });

  const bahagianSten = (p) => p.keadaan(() => { const h = []; window.__uji.G().model.sten.traverse((o) => { if (o.isMesh) h.push([o.geometry.type, o.visible, ...o.position.toArray().map((v) => +v.toFixed(4))].join()); }); return h; });
  test('Sten tidak berubah', async ({ p, browser }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const konteks = await browser.newContext({ viewport: { width: 480, height: 270 }, baseURL: 'http://localhost/' }), lama = new Permainan(await konteks.newPage());
    await lama.buka({ akar: PERCUBAAN, laluan: '/?asal=1' });
    await lama.mula('darurat');
    const sten = await bahagianSten(p);
    expect(sten.length).toBeGreaterThan(20);
    expect(sten).toEqual(await bahagianSten(lama));
    await konteks.close();
  });

  test('raifel lama disorok, dan raifel baharu masih ada selepas main semula', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    for (let i = 0; i < 2; i++) {
      await p.mula('darurat');
      const h = await p.keadaan(() => { const m = window.__uji.G().model.raifel, h = {}; m.traverse((o) => { if (!o.isMesh) return; let n = true; for (let x = o; x !== m; x = x.parent) n = n && x.visible; if (n) h[o.name] = true; }); return Object.keys(h).sort(); });
      expect(h).toEqual(['besi', 'bolt', 'kanan', 'kayu', 'kelopak', 'kiri', 'pembidik_plat', 'picu', 'tali']);
      await p.jeda(); await p.keluar();
    }
  });
});

test.describe('tanah, karung dan rumput', () => {
  test.use({ viewport: { width: 480, height: 270 } });
  const PI = Math.PI;
  const KUBU = [[0, -10, 2.6, 0.15, PI - 0.15], [15, -13.2, 2.4, -0.35, PI * 0.75], [-15, -13.2, 2.4, PI * 0.25, PI + 0.35], [11, -33, 2.4, -0.4, PI * 0.85]];

  test('kotak perlanggaran kubu sama seperti asal', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan((kubu) => {
      const T = window.THREE, D = window.Dunia;
      const bilangan = (s) => { let n = 0; s.traverse((o) => { if (o.isInstancedMesh) n += o.count; }); return n; };
      const banding = kubu.map((k) => { const a = new T.Scene(), b = new T.Scene(); return { asal: D.binaKubuPasir(a, ...k, true), baharu: window.Latar.kubuPasir(b, ...k, true), nAsal: bilangan(a), nBaharu: bilangan(b) }; });
      // kotak yang benar-benar dipakai oleh permainan
      const G = window.__uji.G(), nama = new Set(); let kotakLama = 0;
      G.scene.traverse((o) => { if (o.isInstancedMesh) { nama.add(o.name); if (o.geometry.type === 'BoxGeometry') kotakLama++; } });
      return { banding, permainan: G.kotak.filter((k) => k.rendah && k.y1 === 1.08), nama: [...nama], kotakLama };
    }, KUBU);
    const semua = [];
    for (const { asal, baharu, nAsal, nBaharu } of h.banding) {
      expect(baharu.length).toBe(asal.length); expect(nBaharu).toBe(nAsal);
      asal.forEach((k, i) => { for (const s of ['x0', 'x1', 'y0', 'y1', 'z0', 'z1']) expect(Math.abs(k[s] - baharu[i][s]), s).toBeLessThan(0.001); expect(baharu[i].rendah).toBe(k.rendah); });
      semua.push(...asal);
    }
    expect(h.permainan).toEqual(semua);
    expect(h.nama).toEqual(expect.arrayContaining(['karung0', 'karung1', 'karung2'])); expect(h.kotakLama).toBe(0);
  });

  test('tanah di hadapan balai ialah rumput, laluan ialah laterit', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan(() => {
      const G = window.__uji.G(), ukur = {}; let tanah = null;
      G.scene.traverse((o) => { const g = o.isMesh && o.geometry.parameters; if (!g) return; if (g.width === 320 && g.height === 320) tanah = o; if (g.width === 3 && g.height === 52) ukur.laluan = o.visible; if (o.geometry.type === 'CircleGeometry' && g.radius === 16) ukur.halaman = o.visible; });
      const { data, width, height } = tanah.material.userData.adun.image;
      const baca = (x, z) => { const i = (Math.floor((z + 36) / 120 * height) * width + Math.floor((x + 60) / 120 * width)) * 4; return [...data.slice(i, i + 3)].map((v) => v / 255); };
      // saluran: merah = laterit, hijau = daun luruh, biru = lembap; selebihnya rumput
      return { ...ukur, saiz: [width, height], hadapan: baca(5, -4), laluanLaterit: baca(0, 5), bawahGetah: Array.from({ length: 20 }, (_, i) => baca(-40 + i * 4.2 + 1, 46)[1]), tepi: baca(-59.9, 0) };
    });
    expect(h.saiz).toEqual([1024, 1024]);
    expect(h.laluan).toBe(false); expect(h.halaman).toBe(false);
    expect(h.hadapan[0]).toBeLessThan(0.25); expect(h.hadapan[1]).toBeLessThan(0.25);
    expect(h.laluanLaterit[0]).toBeGreaterThan(0.7);
    expect(Math.max(...h.bawahGetah)).toBeGreaterThan(0.5);
    expect(h.tepi[0]).toBeLessThan(0.05); // di luar gambar adunan hanya rumput
  });

  for (const [kualiti, bil] of [['tinggi', 6000], ['sederhana', 2500], ['rendah', 600]]) {
    test(`rumput: bilangan dan kedudukan, ${kualiti}`, async ({ p }) => {
      await p.buka({ akar: PERCUBAAN, kualiti });
      await p.mula('darurat');
      const h = await p.keadaan(() => {
        const G = window.__uji.G(), T = window.THREE, m = new T.Matrix4(), titik = [];
        G.scene.traverse((o) => { if (o.isInstancedMesh && /^rumpun/.test(o.name)) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); titik.push([m.elements[12] + o.position.x, m.elements[14] + o.position.z]); } });
        const kubu = G.kotak.filter((k) => k.rendah && k.y1 === 1.08);
        const jarak = (k, x, z) => Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1));
        return { n: titik.length, laluan: titik.filter(([x, z]) => Math.abs(x) < 1.5 + 1.2 && z > -14 && z < 38).length, kubu: titik.filter(([x, z]) => kubu.some((k) => jarak(k, x, z) < 1.19)).length,
          bangunan: titik.filter(([x, z]) => Math.abs(x) < 7 && z > -25 && z < -17).length, halaman: titik.filter(([x, z]) => Math.hypot(x, z + 14) < 11).length };
      });
      expect(h.n).toBe(bil);
      expect(h.laluan).toBe(0); expect(h.kubu).toBe(0); expect(h.bangunan).toBe(0);
      expect(h.halaman).toBeGreaterThan(bil / 100);
    });
  }

  test('had lukisan', async ({ p, context }) => {
    const q = new Permainan(await context.newPage()), h = [];
    await p.buka({ akar: PERCUBAAN, kualiti: 'tinggi' });
    await q.buka({ akar: PERCUBAAN, kualiti: 'tinggi', laluan: '/?asal=1' });
    for (const x of [p, q]) {
      await x.page.bringToFront();
      await x.mula('darurat');
      h.push(await x.keadaan(() => {
        const g = window.__uji.G(), r = g.renderer; r.render = window.__lukisAsal; // hidupkan semula lukisan untuk satu bingkai
        Object.assign(g.pemain, { x: 0, z: -8.6 }); g.yaw = Math.PI; g.pitch = -0.02;
        r.info.autoReset = false; r.info.reset(); window.__maju(17);
        return { segi: r.info.render.triangles, panggilan: r.info.render.calls };
      }));
    }
    expect(q.ralat).toEqual([]);
    expect(h[0].segi, JSON.stringify(h)).toBeGreaterThan(100000);
    expect(h[0].segi, JSON.stringify(h)).toBeLessThanOrEqual(2000000);
    expect(h[0].panggilan, JSON.stringify(h)).toBeLessThanOrEqual(h[1].panggilan + 150);
  });
});

test.describe('malam tanpa bulan', () => {
  test.use({ viewport: { width: 480, height: 270 } });

  test('tiada bulan pada setiap peringkat 0 hingga 5, juga selepas main semula', async ({ p }) => {
    test.setTimeout(120000);
    await p.buka({ akar: PERCUBAAN });
    const semak = () => p.keadaan(() => {
      const G = window.__uji.G(), L = G.langit, ada = (o) => { let x = o; while (x.parent) x = x.parent; return x === G.scene; };
      // cakera bulan: tidak kelihatan atau tiada dalam adegan
      return { peringkat: G.peringkat, subuh: G.subuh, bulan: L.bulan.visible, cakera: ada(L.cakera), kuat: L.mat.uniforms.uBulanKuat.value, kilau: Math.max(...G.air.mat.uniforms.uKilau.value.toArray()), arahX: G.bulan.position.x };
    });
    for (let pusingan = 0; pusingan < 2; pusingan++) {
      if (pusingan) { await p.jeda(); await p.keluar(); }
      await p.mula('darurat');
      for (let i = 0; i <= 5; i++) {
        if (i) await p.kePeringkat(i);
        await p.maju(1000);
        const h = await semak();
        expect(h, JSON.stringify(h)).toMatchObject({ peringkat: i, bulan: false, cakera: false, kuat: 0 });
        expect(h.arahX, 'cahaya langit tidak datang dari arah bulan').toBeGreaterThan(0);
        if (h.subuh < 0.5) expect(h.kilau, 'kilauan bulan pada air').toBe(0);
      }
    }
  });

  for (const kualiti of ['tinggi', 'sederhana', 'rendah']) {
    test.describe(kualiti, () => {
      test.use({ viewport: { width: 960, height: 540 } });
      test('musuh masih kelihatan pada 20 m pada waktu malam', async ({ p }) => {
        await p.buka({ akar: PERCUBAAN, kualiti });
        await p.mula('darurat');
        await p.maju(5000); // pelita dan suasana sudah tetap
        const h = await p.keadaan(() => {
          const G = window.__uji.G(), T = window.THREE, D = window.Dunia, r = G.renderer, k = document.getElementById('kanvasPermainan');
          const c = document.createElement('canvas'); c.width = k.width; c.height = k.height;
          const g = c.getContext('2d', { willReadFrequently: true });
          G.jeda = true; r.render = window.__lukisAsal; // masa berhenti, jadi hanya musuh yang berubah antara dua gambar
          G.sceneModel.visible = false; G.musuh.forEach((m) => { m.o.g.visible = false; });
          const gambar = () => { window.__maju(17); g.drawImage(k, 0, 0); };
          const purata = ([x, y, w, t]) => { const d = g.getImageData(x, y, w, t).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; return s / (d.length / 4); };
          // di laluan, di hadapan pokok getah, dan di tepi jauh dari pelita
          return [[0, -8.6, 0], [0, -8.6, 0.6], [-15, -10, 0], [-15, -10, -0.7]].map(([px, pz, sudut]) => {
            const x = px + Math.sin(sudut) * 20, z = pz + Math.cos(sudut) * 20;
            G.camera.position.set(px, 1.62, pz); G.camera.rotation.set(-0.02, Math.PI + sudut, 0, 'YXZ'); G.camera.updateMatrixWorld();
            const o = D.binaOrang('pengganas', { senjata: true, senjataJenis: 'moden' }); o.g.position.set(x, 0, z); o.g.rotation.y = Math.PI + sudut;
            D.linearkan(o.g); D.animOrang(o, 0.016, 0, 0, true);
            const titik = [[-0.25, 0], [0.25, 0], [-0.25, 1.7], [0.25, 1.7]].map(([s, y]) => new T.Vector3(x + Math.cos(sudut) * s, y, z - Math.sin(sudut) * s).project(G.camera));
            const xs = titik.map((v) => (v.x + 1) / 2 * k.width), ys = titik.map((v) => (1 - v.y) / 2 * k.height);
            const kotak = [Math.round(Math.min(...xs)), Math.round(Math.min(...ys)), Math.round(Math.max(...xs) - Math.min(...xs)), Math.round(Math.max(...ys) - Math.min(...ys))];
            gambar(); const tanpa = purata(kotak);
            G.scene.add(o.g); gambar(); const dengan = purata(kotak); G.scene.remove(o.g);
            return { tanpa, dengan, kotak };
          });
        });
        for (const { tanpa, dengan } of h) expect(Math.abs(dengan - tanpa), JSON.stringify(h)).toBeGreaterThanOrEqual(6);
      });
    });
  }

  test.describe('membidik dalam gelap', () => {
    test.use({ viewport: { width: 1280, height: 720 } });
    for (const kualiti of ['tinggi', 'rendah']) {
      test(`bilah pejera kelihatan ketika membidik ke arah hutan, ${kualiti}`, async ({ p }) => {
        await p.buka({ akar: PERCUBAAN, kualiti });
        await p.mula('darurat');
        await p.keadaan(() => { const G = window.__uji.G(); Object.assign(G.pemain, { x: 0, z: -8.6, kebal: 99 }); G.yaw = Math.PI; G.pitch = -0.02; window.__uji.input.bidik = true; });
        await p.maju(2000);
        const h = await p.keadaan(() => {
          const G = window.__uji.G(), T = window.THREE, k = document.getElementById('kanvasPermainan'), c = document.createElement('canvas'); c.width = k.width; c.height = k.height;
          const g = c.getContext('2d'); G.renderer.render = window.__lukisAsal; window.__maju(17); g.drawImage(k, 0, 0);
          const v = G.model.raifel.getObjectByName('pejera').localToWorld(new T.Vector3(0, -0.003, 0)).project(G.kameraModel);
          const x = Math.round((v.x + 1) / 2 * k.width), y = Math.round((1 - v.y) / 2 * k.height), tinggi = Math.round(k.height / 180);
          const cerah = (x0, w) => { const d = g.getImageData(x0, y - 1, w, tinggi).data; const j = []; for (let i = 0; i < w; i++) { let t = 0; for (let q = 0; q < tinggi; q++) { const n = (q * w + i) * 4; t += (0.2126 * d[n] + 0.7152 * d[n + 1] + 0.0722 * d[n + 2]) / tinggi; } j.push(t); } return j; };
          const purata = (a) => a.reduce((m, n) => m + n, 0) / a.length;
          return { bilah: Math.max(...cerah(x - 1, 3)), kiri: purata(cerah(x - 9, 5)), kanan: purata(cerah(x + 5, 5)) };
        });
        expect(h.bilah - Math.max(h.kiri, h.kanan), JSON.stringify(h)).toBeGreaterThanOrEqual(20);
      });
    }
  });

  for (const kualiti of ['tinggi', 'sederhana']) {
    test(`kabus tidak bertimbun apabila AO hidup, ${kualiti}`, async ({ p }) => {
      await p.buka({ akar: PERCUBAAN, kualiti });
      await p.mula('darurat');
      const h = await p.keadaan(() => {
        const G = window.__uji.G(), k = document.getElementById('kanvasPermainan'), c = document.createElement('canvas'); c.width = 64; c.height = 36;
        const g = c.getContext('2d'), warna = [];
        G.jeda = true; G.renderer.render = window.__lukisAsal;
        for (let i = 1; i <= 60; i++) {
          window.__maju(17);
          if (i !== 5 && i !== 60) continue;
          g.drawImage(k, 0, 0, 64, 36);
          const d = g.getImageData(0, 0, 64, 36).data, t = [0, 0, 0]; for (let j = 0; j < d.length; j++) if (j % 4 < 3) t[j % 4] += d[j] / (64 * 36);
          warna.push(t);
        }
        return { warna, ao: G.pasca.comp.passes.filter((x) => x.configuration && x.configuration.aoRadius).map((x) => [x.configuration.aoRadius, x.configuration.intensity, x.configuration.halfRes, x.configuration.transparencyAware]) };
      });
      expect(h.ao).toEqual([[1.2, 3, kualiti === 'sederhana', false]]);
      expect(Math.max(...h.warna[0])).toBeGreaterThan(3); // gambar tidak hitam
      for (let i = 0; i < 3; i++) expect(Math.abs(h.warna[0][i] - h.warna[1][i]), JSON.stringify(h)).toBeLessThanOrEqual(3);
    });
  }

  test('Jelajah kekal siang', async ({ p, context }) => {
    const q = new Permainan(await context.newPage()), cerah = [];
    await p.buka({ akar: PERCUBAAN, kualiti: 'tinggi' });
    await q.buka({ akar: PERCUBAAN, kualiti: 'tinggi', laluan: '/?asal=1' });
    for (const x of [p, q]) {
      await x.page.bringToFront();
      await x.mula('darurat', 'jelajah');
      await x.maju(1000);
      cerah.push(await x.keadaan(() => {
        const G = window.__uji.G(), k = document.getElementById('kanvasPermainan'), c = document.createElement('canvas'); c.width = 64; c.height = 36;
        const g = c.getContext('2d'); G.renderer.render = window.__lukisAsal; window.__maju(17); g.drawImage(k, 0, 0, 64, 36);
        const d = g.getImageData(0, 0, 64, 36).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / (64 * 36);
        return s;
      }));
    }
    expect(q.ralat).toEqual([]);
    expect(Math.abs(cerah[0] / cerah[1] - 1), JSON.stringify(cerah)).toBeLessThanOrEqual(0.1);
  });

  test('saiz tetingkap berubah semasa bermain', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN, kualiti: 'tinggi' });
    await p.mula('darurat');
    const saiz = () => p.keadaan(() => {
      const G = window.__uji.G(), P = G.pasca, ao = P.comp.passes.find((x) => x.configuration && x.configuration.aoRadius), a = (t) => [t.width, t.height];
      const r = G.renderer.render; G.renderer.render = window.__lukisAsal; window.__maju(17); G.renderer.render = r;
      return { komposer: a(P.comp.renderTarget1), ao: ao && a(ao.beautyRenderTarget), gred: P.gred.uniforms.uResolusi.value.toArray(), nisbah: G.camera.aspect };
    });
    for (const [width, height] of [[960, 540], [2560, 1080]]) {
      await p.page.setViewportSize({ width, height });
      await p.page.waitForFunction((w) => window.__uji.G().renderer.domElement.width === w, width);
      expect(await saiz()).toEqual({ komposer: [width, height], ao: [width, height], gred: [width, height], nisbah: width / height });
    }
  });

  for (const [kualiti, bayang] of [['tinggi', [1024, 1024]], ['sederhana', [512]], ['rendah', []]]) {
    test(`pelita: dua sahaja menyala, tidak malap, dan berbayang, ${kualiti}`, async ({ p }) => {
      await p.buka({ akar: PERCUBAAN, kualiti });
      await p.mula('darurat');
      await p.maju(20000);
      const h = await p.keadaan(() => {
        const G = window.__uji.G(), ringkas = (l) => ({ x: l.position.x, z: l.position.z });
        const nyala = G.lampu.filter((l) => l.visible && l.intensity > 0);
        let penghalang = 0; G.scene.traverse((o) => { if (o.isMesh && o.castShadow) penghalang++; });
        return { nyala: nyala.map(ringkas), malap: Math.min(...nyala.map((l) => l.intensity)), padam: G.pelita.filter((q) => q.padam).length, bayang: nyala.filter((l) => l.castShadow).map((l) => l.shadow.mapSize.x), hidup: G.renderer.shadowMap.enabled, penghalang,
          env: [G.scene, G.sceneModel].map((s) => !!s.environment) };
      });
      expect(h.nyala).toEqual([{ x: 5, z: -12.6 }, { x: 16, z: -21 }]);
      expect(h.malap).toBeGreaterThan(1.5); // enjin asal memalapkan pelita sehingga padam dalam beberapa saat
      expect(h.padam).toBe(3);
      expect(h.bayang).toEqual(bayang); expect(h.hidup).toBe(bayang.length > 0);
      if (bayang.length) expect(h.penghalang).toBeGreaterThan(20);
      expect(h.env).toEqual([true, true]);
    });
  }

  test('misi lain tidak terjejas', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN, kualiti: 'tinggi' });
    await p.mula('darurat');
    await p.jeda(); await p.keluar();
    await p.mula('melaka');
    const h = await p.keadaan(() => { const G = window.__uji.G(); return { ao: G.pasca.comp.passes.some((x) => x.configuration), env: !!G.scene.environment, bulan: G.langit.bulan.visible }; });
    expect(h).toEqual({ ao: false, env: false, bulan: true });
  });
});
