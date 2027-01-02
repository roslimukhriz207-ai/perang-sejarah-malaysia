// Versi komputer (binaan/percubaan): Bukit Kepong dengan enjin 3D baharu dan grafik nyata.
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

test('percubaan: tewas sekali pada setiap peringkat, kemudian misi masih boleh ditamatkan', async ({ p }) => {
  await p.buka({ akar: PERCUBAAN });
  await p.mula('darurat');
  const h = await p.mainkan({ matiSetiapPeringkat: true });
  expect(h.tamat, JSON.stringify(h)).toBe(true);
  expect(h.tewas).toBeGreaterThanOrEqual(5);
});

test.describe('lukisan', () => {
  test.use({ viewport: { width: 480, height: 270 } }); // skrin kecil: pelayan ujian melukis tanpa kad grafik

  test('enjin baharu: warna sama dengan versi sekarang', async ({ p, context }) => {
    const q = new Permainan(await context.newPage());
    await p.buka({ kualiti: 'tinggi' });
    await q.buka({ kualiti: 'tinggi', akar: PERCUBAAN, laluan: '/?asal=1' });
    const warna = [];
    for (const x of [p, q]) {
      await x.page.bringToFront();
      await x.mula('darurat');
      await x.maju(3000); // enjin memalapkan pelita pada setiap bingkai, jadi kedua-duanya mesti melalui bilangan bingkai yang sama
      warna.push(await x.warnaSebingkai());
    }
    expect(q.ralat).toEqual([]);
    for (let i = 0; i < 3; i++) expect(Math.abs(warna[0][i] - warna[1][i]), JSON.stringify(warna)).toBeLessThanOrEqual(6);
  });
});

// mulakan misi tanpa menunggu fail siap dimuatkan
const mulaTanpaTunggu = async (p) => { await p.bukaMisi('darurat'); await p.tekan('#naratifLangkau'); };
const adaPermainan = (p) => p.keadaan(() => !!(window.__uji && window.__uji.G()));

test('fail gagal dimuatkan: mesej, kemudian cuba lagi tanpa memuat semula fail yang sudah siap', async ({ p }) => {
  await p.buka({ akar: PERCUBAAN, kualiti: 'sederhana' }); // kualiti rendah tidak memuat turun fail relief
  const diminta = {};
  p.page.on('request', (r) => { const m = /\/aset\/(.+?)(\?|$)/.exec(r.url()); if (m && m[1] !== 'senarai.json') diminta[m[1]] = (diminta[m[1]] || 0) + 1; });
  let putus = true;
  await p.page.route('**/aset/laterit-normal*', (route) => { if (putus) { putus = false; return route.abort(); } return route.fallback(); });
  await mulaTanpaTunggu(p);
  // fail ini bukan yang pertama dalam senarai, jadi fail sebelumnya dimuat turun dan dibuka dahulu
  await expect(p.page.locator('#pemuatRalat')).toHaveText('Fail permainan tidak dapat dimuatkan. Semak sambungan internet anda, kemudian cuba lagi.', { timeout: 30000 });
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
  await expect(p.page.locator('#pemuatRalat')).toBeVisible({ timeout: 30000 }); // empat belas fail lain dibuka dahulu
  expect(await adaPermainan(p)).toBe(false);
});

test('pembuka tekstur gagal dimuatkan: cuba lagi berjaya', async ({ p }) => {
  await p.buka({ akar: PERCUBAAN });
  let putus = true;
  await p.page.route('**/basis/basis_transcoder.wasm', (route) => { if (putus) { putus = false; return route.abort(); } return route.fallback(); });
  await mulaTanpaTunggu(p);
  await expect(p.page.locator('#pemuatRalat')).toBeVisible({ timeout: 30000 });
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

// kira permintaan bagi setiap fail dalam aset/, dan yang sudah diterima sepenuhnya
function kiraAset(p) {
  const kira = { diminta: {}, siap: 0 }, nama = (r) => (/\/aset\/(.+?)(\?|$)/.exec(r.url()) || [])[1];
  p.page.on('request', (r) => { const n = nama(r); if (n) kira.diminta[n] = (kira.diminta[n] || 0) + 1; });
  p.page.on('requestfinished', (r) => { if (nama(r)) kira.siap++; });
  return kira;
}

test('pembuka tekstur gagal dimuatkan: model yang sudah diterima tidak dimuat turun semula', async ({ p }) => {
  await p.buka({ akar: PERCUBAAN });
  const kira = kiraAset(p);
  let putus = true;
  await p.page.route('**/basis/basis_transcoder.wasm', async (route) => {
    if (!putus) return route.fallback();
    putus = false;
    await expect.poll(() => kira.siap).toBeGreaterThanOrEqual(4);
    return route.abort();
  });
  await mulaTanpaTunggu(p);
  await expect(p.page.locator('#pemuatRalat')).toBeVisible({ timeout: 20000 });
  p.ralat = p.ralat.filter((r) => !r.includes('net::ERR_FAILED'));
  await p.page.getByRole('button', { name: 'Cuba lagi' }).click();
  await p.tungguMula();
  for (const [f, n] of Object.entries(kira.diminta)) expect(n, f).toBe(1);
});

test('pembuka tekstur perlahan tetapi masih bergerak: tiada mesej ralat', async ({ p }) => {
  await p.page.addInitScript(() => {
    const asal = window.fetch;
    window.fetch = async (alamat, ...lain) => {
      const r = await asal.call(window, alamat, ...lain);
      if (!/basis_transcoder\.wasm/.test(alamat.url || alamat)) return r;
      // enam bahagian, satu setiap 10 saat
      const isi = new Uint8Array(await r.arrayBuffer()), saiz = Math.ceil(isi.length / 6);
      let n = 0;
      window.__bahagian = () => n;
      return new Response(new ReadableStream({
        async pull(c) {
          await new Promise((ok) => setTimeout(ok, 10000));
          c.enqueue(isi.slice(n * saiz, ++n * saiz));
          if (n === 6) c.close();
        }
      }), { headers: { 'Content-Type': 'application/wasm' } });
    };
  });
  await p.buka({ akar: PERCUBAAN });
  const kira = kiraAset(p);
  await mulaTanpaTunggu(p);
  await expect.poll(() => kira.siap).toBeGreaterThanOrEqual(4);
  await expect.poll(() => p.keadaan(() => !!window.__bahagian)).toBe(true);
  for (let i = 1; i <= 6; i++) {
    await p.maju(10000);
    await expect(p.page.locator('#pemuatRalat')).toBeHidden();
    await expect.poll(() => p.keadaan(() => window.__bahagian())).toBe(i);
  }
  await p.tungguMula();
});

test('tiada WebGL 2: mesej tentang kad grafik, bukan internet, dan tiada muat turun', async ({ p }) => {
  await p.page.addInitScript(() => {
    const asal = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (jenis, ...lain) { return /webgl/.test(jenis) ? null : asal.call(this, jenis, ...lain); };
  });
  await p.buka({ akar: PERCUBAAN });
  const kira = kiraAset(p);
  await mulaTanpaTunggu(p);
  await expect(p.page.locator('#notisMenu, #notis').filter({ hasText: 'WebGL 2' })).toBeVisible();
  await expect(p.page.locator('#skrinUtama')).toHaveClass(/aktif/);
  await expect(p.page.locator('#pemuat')).toBeHidden();
  expect(kira.diminta).toEqual({});
  p.ralat = p.ralat.filter((r) => !r.includes('WebGL')); // three.js sendiri melaporkannya
});

test('pemain menukar tab semasa memuat: permainan bermula dalam keadaan jeda', async ({ p }) => {
  await p.buka({ akar: PERCUBAAN });
  let lepas; const tahan = new Promise((r) => { lepas = r; });
  await p.page.route('**/aset/laterit-warna*', async (route) => { await tahan; return route.fallback(); });
  await mulaTanpaTunggu(p);
  await expect(p.page.locator('#pemuat')).toBeVisible();
  const tab = (sorok) => p.keadaan((s) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => s }); document.dispatchEvent(new Event('visibilitychange')); }, sorok);
  await tab(true);
  lepas();
  await p.tungguMula();
  expect(await p.keadaan(() => window.__uji.G().jeda)).toBe(true);
  await tab(false);
  await expect(p.page.locator('#btnJedaKeluar')).toBeVisible();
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

// ---------- konstabel ----------
const konstabel = () => window.__uji.G().rakan.filter((r) => r.nama === 'Konstabel').map((r) => r.o);

test('versi jauh disimpan berasingan, tidak dilukis bersama versi dekat', async ({ p }) => {
  await p.buka({ akar: PERCUBAAN });
  await p.mula('darurat');
  const h = await p.keadaan(async () => {
    const { Aset } = window, nama = ['raifel-no4', 'budak_l'], hasil = {};
    await Aset.muat(nama);
    for (const n of nama) {
      const dekat = [], jauh = Aset.jauh(n);
      Aset.klon(n).akar.traverse((o) => { if (o.isMesh) dekat.push(o.name); });
      hasil[n] = { dekat, jauh: Object.fromEntries(Object.entries(jauh).map(([k, m]) => [k, [m.isMesh, m.geometry.index.count / 3]])) };
    }
    return hasil;
  });
  for (const n in h) expect(h[n].dekat.filter((x) => /jauh/.test(x)), n).toEqual([]);
  expect(h['raifel-no4'].dekat).toContain('kayu');
  expect(Object.keys(h['raifel-no4'].jauh)).toEqual(['raifel']);
  expect(Object.keys(h.budak_l.jauh).sort()).toEqual(['baju', 'kulit_badan', 'kulit_budak_l', 'mata_budak_l', 'rambut_budak_l', 'seluar_pendek']);
  for (const [ada, segi] of Object.values(h.budak_l.jauh)) { expect(ada).toBe(true); expect(segi).toBeGreaterThan(50); }
});

test.describe('konstabel nyata', () => {
  test.use({ viewport: { width: 480, height: 270 } });

  for (const kualiti of ['tinggi', 'sederhana', 'rendah']) {
    test(`semua rakan berwajah nyata: ${kualiti}`, async ({ p }) => {
      await p.buka({ akar: PERCUBAAN, kualiti });
      await p.mula('darurat');
      expect(await p.keadaan(() => window.__uji.G().rakan.map((r) => [r.nama, r.o.nyata, r.o.wajah]))).toEqual([['Sarjan Jamil', true, 'jamil'], ['Konstabel', true, 'konstabel_a'], ['Konstabel', true, 'konstabel_b'], ['Koperal Mohd Yassin', true, 'yassin'], ['Polis Tambahan', true, 'tambahan_a'], ['Polis Tambahan', true, 'tambahan_b']]);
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
      window.Orang.tunjuk(o, true); // tangan hanya dilaraskan pada versi dekat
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

  test('tangan kiri pada penyokong setiap senapang', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    // jarak buku lali tangan kiri dari titik genggam senapang mestilah sama bagi ketiga-tiga senapang, dalam setiap gaya
    const h = await p.keadaan(() => {
      const T = window.THREE, hasil = {};
      for (const senjata of ['raifel-no4', 'sten', 'bren']) {
        const o = window.Orang.bina('penyerang', { ...window.Pelakon.set('pengganas'), senjata }); window.__uji.G().scene.add(o.g);
        for (const [l, t] of [[0, 0], [0, 1], [0.35, 0], [0.9, 0]]) {
          for (let i = 0; i < 20; i++) window.Orang.anim(o, 0.1, l, t, true);
          o.g.updateWorldMatrix(true, true);
          const v = o.soket.worldToLocal(o.g.getObjectByName('hand_l').getWorldPosition(new T.Vector3())).sub(o.g.getObjectByName('genggam_kiri').position);
          (hasil[l + '/' + t] = hasil[l + '/' + t] || []).push([v.x, v.y]);
        }
        window.__uji.G().scene.remove(o.g);
      }
      return hasil;
    });
    for (const [gaya, [raifel, ...lain]] of Object.entries(h)) for (const v of lain) expect(Math.hypot(v[0] - raifel[0], v[1] - raifel[1]), gaya).toBeLessThan(0.008);
  });

  test('warna baju, lencana, kantung dan raifel boleh ditukar', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const diminta = [];
    p.page.on('request', (r) => diminta.push(r.url()));
    const h = await p.keadaan((asal) => {
      const T = window.THREE, o = window.Orang.bina('polis', { wajah: 'konstabel_a', pakaian: window.Pelakon.set('polis', 'Konstabel').pakaian, warnaBaju: '#3a5f3a', lencana: false, kantung: false, topi: false, senjata: null });
      const nampak = (n) => { const m = o.g.getObjectByName(n); return !!m && m.visible; };
      const w = o.g.getObjectByName('baju').material.color, harap = new T.Color('#3a5f3a').convertSRGBToLinear();
      const lain = eval(asal)()[0].g.getObjectByName('baju').material.color;
      return { beza: Math.max(Math.abs(w.r - harap.r), Math.abs(w.g - harap.g), Math.abs(w.b - harap.b)), lain: lain.g > lain.r, lencana: nampak('lencana'), kantung: nampak('kantung_peluru'), songkok: nampak('songkok'), rambut: nampak('rambut_konstabel_a') && nampak('rambut_atas_konstabel_a'), kayu: nampak('kayu') };
    }, konstabel.toString());
    expect(h).toEqual({ beza: expect.closeTo(0, 3), lain: false, lencana: false, kantung: false, songkok: false, rambut: true, kayu: false });
    expect(diminta).toEqual([]);
  });

  test('kedua-dua konstabel tidak kembar', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan((cari) => eval(cari)().map((o) => ({ songkok: !!o.g.getObjectByName('songkok'), rambutAtas: !!o.g.getObjectByName('rambut_atas_' + o.wajah), kulit: !!o.g.getObjectByName('kulit_' + o.wajah), wajah: o.wajah })), konstabel.toString());
    expect(h).toEqual([{ songkok: true, rambutAtas: false, kulit: true, wajah: 'konstabel_a' }, { songkok: false, rambutAtas: true, kulit: true, wajah: 'konstabel_b' }]);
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

// ---------- semua orang dalam misi ----------
test.describe('pelakon dalam misi', () => {
  test.use({ viewport: { width: 640, height: 360 } });

  // Mulakan gelombang selatan dan tunggu sehingga ada `bil` orang musuh. Rakan tidak menembak semasa menunggu:
  // dalam enjin setiap tembakan rakan ada peluang kecil menumpaskan musuh, jadi ujian akan gagal secara rawak.
  const gelombang = (p, bil, peringkat = 1) => p.keadaan(([bil, n]) => {
    const { G: g } = window.__uji, G = g();
    G.pemain.kebal = 1e9; G.adaKedua = true; G.peringkat = n; G.misi.peringkat[n].mula();
    for (let i = 0; i < 900 && G.musuh.length < bil; i++) { G.rakan.forEach((r) => { r.tembakSeterusnya = 2; }); document.querySelector('#lapisCatatan.aktif button')?.click(); window.__maju(100); }
    return G.musuh.length;
  }, [bil, peringkat]);
  // Letak musuh di tempat yang sama seperti ukuran sebelum watak nyata: 6, 13 dan 20 m di hadapan kubu. Musuh ketujuh hingga kedua belas berdiri di belakang mereka.
  const barisan = () => {
    const G = window.__uji.G();
    G.gelombang.dimunculkan = G.gelombang.jumlah;
    G.musuh.slice(0, 12).forEach((m, i) => Object.assign(m, { x: -21 + (i % 6) * 3.6 + (i > 5 ? 1.6 : 0), z: 8.5 + (i % 3) * 7 + (i > 5 ? 2.5 : 0), keadaan: 'skrip', putar: Math.PI, laju: 0 }));
    Object.assign(G.pemain, { x: -12, z: -6.1, vx: 0, vz: 0 }); G.yaw = Math.PI; G.pitch = -0.02;
  };

  test('setiap orang dalam misi berwajah nyata', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    expect(await gelombang(p, 5)).toBe(5);
    const h = await p.keadaan(async () => {
      const { G: g, API, guna } = window.__uji, G = g(), h = { musuh: G.musuh.map((m) => [!!m.o.nyata, m.o.kumpulan]), rakan: G.rakan.map((r) => !!r.o.nyata) };
      const maju = (n, siap = () => false) => { for (let i = 0; i < n && !siap(); i++) { document.querySelector('#lapisCatatan.aktif button')?.click(); G.pemain.kebal = 9; window.__maju(100); } };
      G.peringkat = 2; API.seterusnya(); Object.assign(G.pemain, G.misi.susun.posisi.keluarga); G.yaw = Math.PI; maju(10); guna(); maju(5);
      h.keluarga = G.keluarga.map((k) => [!!k.o.nyata, k.o.wajah, !!k.o.senjata]);
      const isteri = G.rakan.at(-1); h.isteri = [isteri.nama, !!isteri.o.nyata, isteri.o.wajah, !!isteri.o.senjata];
      G.peringkat = 4; API.seterusnya(); maju(5);
      h.sampan = G.bantuan.map((s) => s.children.filter((c) => c.userData.wajah).map((c) => c.userData.wajah));
      return h;
    });
    expect(h.musuh).toEqual(Array(5).fill([true, 'penyerang']));
    expect(h.rakan).toEqual(Array(6).fill(true));
    expect(h.keluarga).toEqual([[true, 'ibu', false], [true, 'budak_l', false], [true, 'budak_p', false]]);
    expect(h.isteri).toEqual(['Isteri anggota polis', true, 'isteri', true]);
    expect(h.sampan).toEqual([['kampung_a', 'kampung_b'], ['kampung_b', 'kampung_a'], ['kampung_a', 'kampung_b']]);
  });

  test('tiada wajah yang sama di hadapan pemain pada permulaan', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const wajah = await p.keadaan(() => { const G = window.__uji.G(); return G.rakan.filter((r) => Math.hypot(r.x - G.pemain.x, r.z - G.pemain.z) < 16).map((r) => r.o.wajah); });
    expect(wajah.length).toBe(6);
    expect(new Set(wajah).size).toBe(wajah.length);
  });

  test('lutut dan kaki rakan tidak menembusi karung pasir, ke arah mana pun mereka menghadap', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat'); await p.maju(1500);
    const h = await p.keadaan(() => {
      const T = window.THREE, kubu = Object.values(window.__uji.G().misi.susun.kubu), hasil = {};
      window.__uji.G().rakan.forEach((r, i) => {
        const k = kubu.find(([x, z, j]) => r.y < 0.5 && Math.hypot(r.x - x, r.z - z) < j + 0.4); if (!k) return;
        let jauh = 0;
        for (let a = -8; a <= 8; a++) {
          r.o.g.rotation.y = a / 8 * 1.3; r.o.g.updateWorldMatrix(true, true);
          for (const n of ['calf_l', 'calf_r', 'ball_l', 'ball_r']) { const v = r.o.g.getObjectByName(n).getWorldPosition(new T.Vector3()); jauh = Math.max(jauh, Math.hypot(v.x - k[0], v.z - k[1])); }
        }
        hasil[i + ' ' + r.nama] = +(k[2] - jauh).toFixed(3);
      });
      return hasil;
    });
    expect(Object.keys(h)).toHaveLength(5);
    for (const [nama, ruang] of Object.entries(h)) expect(ruang, nama).toBeGreaterThan(0.28); // separuh tebal karung, dan tebal lutut
  });

  test('baju isteri anggota polis tidak menyerupai warna kulitnya dalam cahaya api', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const nisbah = await p.keadaan(() => {
      const G = window.__uji.G(), h = []; G.peringkat = 2; window.__uji.API.seterusnya(); Object.assign(G.pemain, G.misi.susun.posisi.keluarga); G.yaw = Math.PI; window.__maju(100); window.__uji.guna(); window.__maju(100);
      G.rakan.at(-1).o.g.traverse((m) => { if (m.isMesh && m.material.name === 'kebaya') h.push(m.material.color.r / m.material.color.b); });
      return h;
    });
    expect(nisbah.length).toBeGreaterThan(0);
    for (const n of nisbah) expect(n).toBeLessThan(0.8); // kulit lebih merah daripada biru; kain mesti sebaliknya, supaya cahaya api yang jingga tidak menyamakan kedua-duanya
  });

  test('keluarga dan rakan berlari mengelilingi karung pasir di tepi sungai, bukan menembusinya atau satu sama lain', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat'); await p.kePeringkat(3);
    await p.keadaan(() => { const G = window.__uji.G(); Object.assign(G.pemain, G.misi.susun.posisi.keluarga, { kebal: 99 }); G.yaw = Math.PI; });
    await p.maju(600);
    const h = await p.keadaan(() => {
      const G = window.__uji.G(), kubu = Object.values(G.misi.susun.kubu), hasil = {};
      document.querySelector('#lapisCatatan.aktif button')?.click(); window.__maju(200); window.__uji.guna();
      const lari = [...G.keluarga, ...G.rakan].filter((r) => r.tuju).map((r) => ({ r, tuju: { ...((r.laluan || []).at(-1) || r.selepas || r.tuju) } })); // selepas: tujuan sebenar, semasa dia mengelilingi tembok ke bukaan kubu
      for (let t = 0; t < 14000; t += 50) {
        G.pemain.kebal = 9; document.querySelector('#lapisCatatan.aktif button')?.click(); window.__maju(50);
        for (const { r } of lari) {
          const g = r.o.g, k = hasil[r.o.wajah] ??= { ruang: 9 };
          for (const [cx, cz, j, a0, a1] of kubu) {
            const d = Math.hypot(g.position.x - cx, g.position.z - cz); let a = Math.atan2(g.position.z - cz, g.position.x - cx); while (a < a0) a += 2 * Math.PI; while (a >= a0 + 2 * Math.PI) a -= 2 * Math.PI;
            if (a <= a1) k.ruang = Math.min(k.ruang, +Math.abs(d - j).toFixed(2));
          }
          if (r.tuju) { const v = Math.hypot(g.position.x - (k.x ?? g.position.x), g.position.z - (k.z ?? g.position.z)) / 0.05; k.perlahan = k.x === undefined || v > 1.8 ? 0 : (k.perlahan || 0) + 50; k.lambat = Math.max(k.lambat || 0, k.perlahan); }
          k.x = g.position.x; k.z = g.position.z;
          for (const { r: q } of lari) if (q !== r) k.antara = Math.min(k.antara ?? 9, +Math.hypot(g.position.x - q.o.g.position.x, g.position.z - q.o.g.position.z).toFixed(2));
        }
      }
      for (const { r, tuju } of lari) Object.assign(hasil[r.o.wajah], { sampai: !r.tuju, jarak: +Math.hypot(r.x - tuju.x, r.z - tuju.z).toFixed(2) });
      return hasil;
    });
    expect(Object.keys(h)).toEqual(expect.arrayContaining(['ibu', 'budak_l', 'budak_p', 'isteri']));
    for (const [nama, k] of Object.entries(h)) {
      expect(k.ruang, nama + ' ' + JSON.stringify(h)).toBeGreaterThan(0.45); // separuh tebal karung, dan separuh lebar bahu
      expect(k.antara, nama + ' ' + JSON.stringify(h)).toBeGreaterThan(0.5);
      expect(k.lambat, nama + ' ' + JSON.stringify(h)).toBeLessThanOrEqual(400); // milisaat berlari hampir setempat
      expect(k.sampai, nama).toBe(true);
      expect(k.jarak, nama).toBeLessThan(1.2); // tempat yang terlalu dekat dengan tembok digeser sedikit
    }
  });

  test('musuh campuran dalam setiap gelombang, dan wajah tidak terikat pada pakaian atau senjata', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan(() => {
      const { G: g, API, bunuh } = window.__uji, G = g(), semua = [];
      for (const n of [1, 2, 4]) {
        G.adaKedua = true; G.pemain.kebal = 1e9; G.peringkat = n - 1; API.seterusnya();
        const kenal = new Set(G.musuh), ini = [];
        for (let i = 0; i < 900 && G.peringkat === n; i++) {
          document.querySelector('#lapisCatatan.aktif button')?.click(); G.pemain.kebal = 1e9;
          const s = G.objektif.sasaran; if (s) Object.assign(G.pemain, { x: s.x, z: s.z });
          window.__maju(100);
          for (const m of G.musuh) if (!kenal.has(m)) { kenal.add(m); ini.push({ wajah: m.o.wajah, kampung: !!m.o.g.getObjectByName('baju_kampung'), senjata: m.o.jenisSenjata }); }
          G.musuh.forEach((m, k) => { if (['mara', 'berlindung'].includes(m.keadaan) && (i * 7 + k * 13) % 23 === 0) bunuh(m, true); });
        }
        semua.push(ini);
      }
      return semua;
    });
    for (const g of h) {
      expect(g.length).toBeGreaterThanOrEqual(10);
      const melayu = g.filter((m) => /_[ab]$/.test(m.wajah)).length / g.length;
      expect(Math.max(melayu, 1 - melayu)).toBeLessThanOrEqual(0.6);
    }
    const semua = h.flat(), bahagi = (f) => semua.filter(f).length / semua.length;
    expect(bahagi((m) => m.kampung)).toBeGreaterThan(0.2); expect(bahagi((m) => m.kampung)).toBeLessThan(0.45);
    expect(bahagi((m) => m.senjata === 'sten')).toBeGreaterThan(0.2); expect(bahagi((m) => m.senjata === 'sten')).toBeLessThan(0.45);
    expect(bahagi((m) => m.senjata === 'bren')).toBeGreaterThan(0.04); expect(bahagi((m) => m.senjata === 'bren')).toBeLessThan(0.2);
    for (const w of ['a', 'b', 'c', 'd']) {
      const m = semua.filter((x) => x.wajah === 'penyerang_' + w);
      expect(new Set(m.map((x) => x.kampung)).size, w).toBe(2);
      expect(new Set(m.map((x) => x.senjata)).size, w).toBeGreaterThanOrEqual(2);
    }
  });

  test('penutup kepala penyerang tidak bergantung pada kaumnya', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan(() => Array.from({ length: 16 }, (_, i) => window.Pelakon.set('pengganas', null, i)).map((r) => ({ melayu: /[ab]$/.test(r.wajah), kepala: r.pakaian.find((x) => /^(topi_bintang|ikat_kepala)$/.test(x)) || (r.pakaian.includes('baju_kampung') ? 'kampung' : 'tiada') })));
    for (const jenis of ['topi_bintang', 'ikat_kepala', 'tiada']) expect(new Set(h.filter((x) => x.kepala === jenis).map((x) => x.melayu)).size, jenis + ' ' + JSON.stringify(h)).toBe(2);
    expect(h.filter((x) => x.kepala === 'kampung')).toEqual([]);
  });

  test('empat puluh musuh ditumpaskan dalam 20 saat', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan(() => {
      const { G: g, API, bunuh } = window.__uji, G = g(), r = G.renderer, kira = () => ({ shader: r.info.programs.length, gambar: r.info.memory.textures - window.Pelakon.semua().length });
      const lukis = () => { const k = r.render; r.render = window.__lukisAsal; window.__maju(17); r.render = k; };
      Object.assign(G.pemain, { x: -12, z: -6.1 }); G.yaw = Math.PI; G.adaKedua = true; G.peringkat = 1; G.misi.peringkat[1].mula(); window.__maju(100);
      G.musuh.forEach((m) => G.scene.remove(m.o.g)); G.musuh = []; // hanya kira empat puluh yang berikut
      API.mulaGelombang({ jumlah: 40, maks: 12, arah: ['selatan', 'timur'] });
      lukis(); const awal = kira(), jumpa = new Set(); let serentak = 0;
      for (let i = 0; i < 200; i++) {
        G.pemain.kebal = 9; G.gelombang.selang = 0; G.gelombang.ditahan = false;
        window.__maju(100);
        for (const m of G.musuh) jumpa.add(m);
        const hidup = G.musuh.filter((m) => ['mara', 'berlindung'].includes(m.keadaan));
        if (i % 5 === 4 && hidup.length) bunuh(hidup[0], true);
        // tiada orang digunakan oleh dua musuh pada masa yang sama
        const guna = G.musuh.filter((m) => m.keadaan !== 'hilang').map((m) => m.o); serentak = Math.max(serentak, guna.length);
        if (new Set(guna).size !== guna.length) throw new Error('seorang dikongsi oleh dua musuh');
        if (i % 40 === 39) lukis();
      }
      // tulang seseorang dihantar ke kad grafik apabila dia dilukis, jadi lukis semua orang sekali sebelum mengira
      const semua = window.Pelakon.semua().map((o) => o.g), luar = semua.filter((g) => !g.parent); G.scene.add(...luar);
      semua.forEach((g) => g.traverse((m) => { m.frustumCulled = false; })); lukis(); G.scene.remove(...luar);
      return { jumpa: jumpa.size, tumpas: G.stat.tumpas, serentak, awal, akhir: kira() };
    });
    expect(h.jumpa).toBe(40); expect(h.tumpas).toBe(40);
    expect(h.serentak).toBeGreaterThan(24); // lebih daripada yang disediakan, jadi orang tambahan dibina
    expect(h.akhir).toEqual(h.awal);        // orang tambahan hanya menambah tulangnya sendiri, tiada gambar atau shader baharu
  });

  test('ulang titik semak semasa seseorang sedang jatuh', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    await gelombang(p, 4);
    const h = await p.keadaan(() => {
      const { G: g, bunuh, ulang } = window.__uji, G = g(), T = window.THREE, kepala = (o) => o.g.getObjectByName('head').getWorldPosition(new T.Vector3()).y;
      const dalam = () => G.scene.children.filter((c) => /^penyerang/.test(c.userData.wajah || '')).length;
      const orang = () => G.scene.children.filter((c) => c.userData.wajah).length, sebelum = orang() - dalam();
      G.musuh.slice(0, 3).forEach((m) => bunuh(m, true)); window.__maju(300);
      const jatuh = G.musuh.slice(0, 3).map((m) => m.o); ulang();
      const h = { selepas: dalam(), sebelum, rakan: orang() };
      G.adaKedua = true;
      for (let i = 0; i < 400 && G.musuh.length < 6; i++) { G.rakan.forEach((r) => { r.tembakSeterusnya = 2; }); window.__maju(100); } // rakan tidak menembak, seperti dalam gelombang()
      // semua orang yang jatuh tadi digunakan semula dan berdiri tegak; tunduk paling rendah masih melebihi 0.8 m
      for (const o of jatuh) if (!G.musuh.some((m) => m.o === o)) h.belum = true;
      return { ...h, dalam: dalam(), musuh: G.musuh.length, rendah: Math.min(...G.musuh.map((m) => kepala(m.o))), badan: Math.max(...G.musuh.map((m) => Math.abs(m.o.badan.rotation.x) + Math.abs(m.o.badan.position.z))) };
    });
    expect(h.selepas).toBe(0); expect(h.sebelum).toBe(8); expect(h.rakan).toBe(8); // enam rakan dan dua orang di senapang Bren di bawah lantai
    expect(h.musuh).toBe(6); expect(h.dalam).toBe(6);
    expect(h.rendah).toBeGreaterThan(0.8); expect(h.badan).toBe(0);
  });

  test('ulang titik semak semasa sampan bantuan tiba: tiada sampan atau penduduk kampung yang berganda', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat'); await p.kePeringkat(5); await p.maju(3000);
    const h = await p.keadaan(() => {
      const G = window.__uji.G(), kira = () => { let pelita = 0; G.scene.traverse((o) => { if (o.name === 'kaca_pelita') pelita++; }); return { pelita, orang: window.Pelakon.semua().length, sampan: G.bantuan.filter((s) => s.parent === G.scene).length }; };
      const awal = kira(); window.__uji.ulang(); window.__maju(500); const kedua = kira(), x = G.bantuan[0].position.x;
      window.__uji.ulang(); window.__maju(500); const ketiga = kira(); window.__maju(1000);
      return { awal, kedua, ketiga, bergerak: G.bantuan[0].position.x < x };
    });
    expect(h.awal).toEqual({ pelita: 3, orang: h.awal.orang, sampan: 3 });
    expect(h.kedua).toEqual(h.awal); expect(h.ketiga).toEqual(h.awal); expect(h.bergerak).toBe(true);
  });

  test('orang yang ditumpaskan jatuh ke tanah, tidak semuanya dengan cara yang sama, kemudian hilang', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    await gelombang(p, 6);
    const h = await p.keadaan(() => {
      const { G: g, bunuh } = window.__uji, G = g(), T = window.THREE, ukur = () => G.musuh.slice(0, 6).map((m) => m.o.g.getObjectByName('head').getWorldPosition(new T.Vector3()).y);
      const rawak = Math.random; let n = 0; Math.random = () => ((n++ % 6) + 0.5) / 6; // setiap arah dipilih
      G.gelombang.dimunculkan = G.gelombang.jumlah = 99;
      const awal = ukur(); G.musuh.slice(0, 6).forEach((m) => bunuh(m, true));
      window.__maju(100); const mula = ukur(); window.__maju(1200); const akhir = ukur();
      Math.random = rawak;
      const klip = G.musuh.slice(0, 6).map((m) => m.o.jatuh.klip), pusing = G.musuh.slice(0, 6).map((m) => Math.abs(m.o.akar.rotation.x));
      const diam = ukur(); window.__maju(2000); const kemudian = ukur();
      window.__maju(6500); return { awal, mula, akhir, klip, pusing, beza: Math.max(...diam.map((y, i) => Math.abs(y - kemudian[i]))), tinggal: G.musuh.filter((m) => m.o.g.parent && m.keadaan === 'mati').length };
    });
    h.awal.forEach((y, i) => { expect(y - h.mula[i]).toBeLessThan(0.5); expect(h.akhir[i]).toBeLessThan(0.45); }); // tidak terus rebah pada bingkai pertama
    expect(new Set(h.klip).size).toBeGreaterThanOrEqual(2);
    expect(h.pusing).toEqual(Array(6).fill(0)); // enjin memutar nod kosong sahaja
    expect(h.beza).toBeLessThan(0.001); expect(h.tinggal).toBe(0);
  });

  test('penyerang yang ditumpaskan di belakang perlindungan tidak jatuh ke dalamnya', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    await gelombang(p, 6);
    const h = await p.keadaan(() => {
      const G = window.__uji.G(), T = window.THREE, v = new T.Vector3(), rawak = Math.random, orang = G.musuh.slice(0, 6), hasil = [];
      G.gelombang.dimunculkan = G.gelombang.jumlah = 99;
      const kereta = (b) => Math.max(b.x1 - b.x0, b.z1 - b.z0) > 2.3; // lantai kereta lembu 0.5 m dari tanah, jadi kaki boleh berada di bawahnya
      const titik = Object.values(G.perlindungan).flat().map(({ x, z, kotak }) => { const k = kotak; return { x, z, putar: Math.atan2((k.x0 + k.x1) / 2 - x, (k.z0 + k.z1) / 2 - z) }; });
      const semua = titik.flatMap((t) => [0.1, 0.5, 0.9].map((r) => ({ ...t, r })));
      for (let i = 0; i < semua.length; i += 6) {
        const ini = semua.slice(i, i + 6); G.pemain.kebal = 1e9;
        ini.forEach((t, k) => { Object.assign(orang[k], { x: t.x, z: t.z, putar: t.putar, laju: 0, keadaan: 'skrip' }); window.Orang.mula(orang[k].o, true); });
        window.__maju(50);
        ini.forEach((t, k) => { Object.assign(orang[k], { keadaan: 'mati', masaMati: 0 }); Math.random = () => ini[k].r; window.Orang.jatuh(orang[k].o, 0, G.kotak); Math.random = rawak; });
        for (let j = 0; j < 15; j++) window.__maju(100);
        ini.forEach((t, k) => {
          const o = orang[k].o; let teras = 0, anggota = 0;
          for (const n of ['head', 'spine_03', 'pelvis', 'hand_l', 'hand_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r']) { o.g.getObjectByName(n).getWorldPosition(v); if (G.kotak.some((b) => b.y0 < 0.4 && v.x > b.x0 && v.x < b.x1 && v.z > b.z0 && v.z < b.z1 && v.y < b.y1 && !(kereta(b) && v.y < 0.45))) /^(head|spine|pelvis)/.test(n) ? teras++ : anggota++; }
          hasil.push({ teras, anggota, klip: o.jatuh.klip });
        });
      }
      return { titik: titik.length, hasil };
    });
    expect(h.titik).toBeGreaterThan(20);
    expect(h.hasil.filter((x) => x.teras > 0).length, JSON.stringify(h)).toBe(0);   // kepala dan badan
    expect(h.hasil.filter((x) => x.anggota > 1).length, JSON.stringify(h)).toBe(0); // paling banyak satu tangan atau kaki menyentuh
    expect(new Set(h.hasil.map((x) => x.klip)).size).toBeGreaterThanOrEqual(2);
  });

  test('versi jauh dan dekat berada di tempat yang sama', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    await gelombang(p, 3);
    const h = await p.keadaan(() => {
      const G = window.__uji.G(), T = window.THREE, hasil = [];
      const titik = (jala) => { const v = []; for (const m of jala) { m.updateWorldMatrix(true, false); const n = m.geometry.attributes.position.count; for (let i = 0; i < n; i += 3) v.push(m.getVertexPosition(i, new T.Vector3()).applyMatrix4(m.matrixWorld)); } return v; };
      const semua = (akar, kulit) => { const h = []; for (const a of akar) a.traverse((m) => { if (m.isMesh && m.visible && m.material.colorWrite && !!m.isSkinnedMesh === kulit) h.push(m); }); return h; };
      for (const m of G.musuh.slice(0, 3)) for (const tunduk of [0, 1]) {
        const o = m.o; for (let i = 0; i < 20; i++) window.Orang.anim(o, 0.1, 0, tunduk, true);
        const ukur = (hampir) => {
          window.Orang.tunjuk(o, hampir); o.g.updateWorldMatrix(true, true);
          const bahagian = hampir ? o.dekat : o.jauh, badan = titik(semua(bahagian, true)), senapang = titik(semua(bahagian, false)), muncung = o.hujung.getWorldPosition(new T.Vector3());
          return { atas: badan.reduce((a, v) => (v.y > a.y ? v : a)), hujung: senapang.reduce((a, v) => (v.distanceTo(muncung) < a.distanceTo(muncung) ? v : a)).distanceTo(muncung), jala: bahagian.filter((x) => x.visible).length };
        };
        const a = ukur(true), b = ukur(false);
        hasil.push({ kepala: a.atas.distanceTo(b.atas), dekat: a.hujung, jauh: b.hujung, jala: b.jala, tinggi: a.atas.y, tunduk });
      }
      return hasil;
    });
    for (const x of h) {
      expect(x.kepala, JSON.stringify(x)).toBeLessThan(0.05); expect(x.dekat).toBeLessThan(0.05); expect(x.jauh).toBeLessThan(0.05);
      expect(x.jala).toBe(2); // badan dan senapang sahaja
      expect(x.tinggi).toBeLessThan(x.tunduk ? 1.35 : 1.85); // kawasan tembakan enjin: 1.85 m ketika berdiri
    }
  });

  test('membidik dari jauh menunjukkan versi dekat', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN, kualiti: 'sederhana' });
    await p.mula('darurat');
    await gelombang(p, 6);
    const h = await p.keadaan((baris) => {
      const { G: g, input } = window.__uji, G = g(), letak = eval(baris), m = G.musuh[0], hasil = {};
      const pada = (jarak, bidik) => { input.bidik = bidik; for (let i = 0; i < 40; i++) { letak(); Object.assign(m, { x: -12, z: -6.1 + jarak }); window.__maju(50); } return m.o.hampir; };
      hasil.jauh = pada(16, false); hasil.bidik = pada(16, true); hasil.lepas = pada(16, false);
      hasil.hampir = pada(11, false); hasil.keluar = pada(12.8, false); hasil.jauh2 = pada(14, false); hasil.masuk = pada(12.8, false);
      return hasil;
    }, `(${barisan.toString()})`);
    // 12.8 m: kekal seperti sebelumnya, supaya gambar tidak bertukar-tukar di sempadan
    expect(h).toEqual({ jauh: false, bidik: true, lepas: false, hampir: true, keluar: true, jauh2: false, masuk: false });
  });

  // Berat lukisan sebelum watak nyata, 640 x 360. Angka daripada pelan, diukur dengan enam musuh; sekarang dua belas musuh tidak boleh lebih berat daripada itu.
  for (const [kualiti, segi, panggilan] of [['rendah', 423000, 323], ['sederhana', 1392000, 594], ['tinggi', 2394000, 872]]) {
    test(`pertempuran tidak lebih berat daripada dahulu, dan musuh tidak lebih sukar dilihat: ${kualiti}`, async ({ p }) => {
      await p.buka({ akar: PERCUBAAN, kualiti });
      await p.mula('darurat');
      expect(await gelombang(p, 12)).toBe(12);
      const h = await p.keadaan((baris) => {
        const G = window.__uji.G(), T = window.THREE, r = G.renderer, kosong = r.render, letak = eval(baris), beban = [];
        const lukis = () => { r.render = window.__lukisAsal; window.__maju(17); r.render = kosong; };
        for (let i = 0; i < 20; i++) { letak(); window.__maju(100); }
        letak(); lukis(); r.info.autoReset = false;
        for (let i = 0; i < 2; i++) { letak(); r.info.reset(); lukis(); beban.push([r.info.render.triangles, r.info.render.calls]); }
        // kejelasan: purata kecerahan seorang musuh berbanding latar di belakangnya
        const k = r.domElement, c = document.createElement('canvas'), jelas = {}; c.width = k.width; c.height = k.height;
        const cg = c.getContext('2d', { willReadFrequently: true }), gambar = () => { lukis(); cg.drawImage(k, 0, 0); return Uint8ClampedArray.from(cg.getImageData(0, 0, k.width, k.height).data); };
        G.sceneModel.visible = false;
        // Pada 35 m, satu tempat sahaja bergantung pada rumput atau batang pokok di hadapannya, jadi sembilan tempat diukur dan nilai tengahnya diambil.
        for (const [jarak, tempat] of [[20, [-11.5]], [35, [-24, -20, -16, -11.5, -8, -4, 0, 4, 8]]]) jelas[jarak] = tempat.map((tx, i) => {
          const m = G.musuh[i % 6], sedia = () => { letak(); G.musuh.forEach((x) => x !== m && Object.assign(x, { x: 0, z: -300 })); Object.assign(m, { x: tx, z: -6.1 + Math.sqrt(jarak ** 2 - (tx + 12) ** 2) }); };
          sedia(); window.__maju(17); sedia(); const a = gambar(), v = m.o.g.position.clone(); m.o.g.visible = false; sedia(); const d = gambar(); m.o.g.visible = true;
          const q = (y) => { const w = new T.Vector3(v.x, y, v.z).project(G.camera); return [(w.x + 1) / 2 * k.width, (1 - w.y) / 2 * k.height]; }, [x0, y0] = q(1.75), [, y1] = q(0), l = (y1 - y0) * 0.22; let n = 0, beza = 0;
          for (let y = y0 | 0; y < y1; y++) for (let x = (x0 - l) | 0; x < x0 + l; x++) {
            const i = (y * k.width + x) * 4, L = (z) => 0.2126 * z[i] + 0.7152 * z[i + 1] + 0.0722 * z[i + 2];
            if ([0, 1, 2].reduce((t, e) => t + Math.abs(a[i + e] - d[i + e]), 0) > 4) { n++; beza += L(a) - L(d); }
          }
          return beza / Math.max(n, 1);
        }).sort((a, b) => a - b)[tempat.length >> 1];
        return { segi: Math.max(...beban.map((b) => b[0])), panggilan: Math.max(...beban.map((b) => b[1])), jelas };
      }, `(${barisan.toString()})`);
      expect(h.segi, JSON.stringify(h)).toBeLessThanOrEqual(segi);
      expect(h.panggilan, JSON.stringify(h)).toBeLessThanOrEqual(panggilan);
      const dahulu = { rendah: [29.8, 38.0], sederhana: [12.0, 10.6], tinggi: [11.6, 10.6] }[kualiti]; // 20 m: watak lama; 35 m: diukur dengan cara yang sama sebelum susun atur baharu
      expect(h.jelas[20], JSON.stringify(h)).toBeGreaterThanOrEqual(dahulu[0] * 0.9);
      expect(h.jelas[35], JSON.stringify(h)).toBeGreaterThanOrEqual(dahulu[1] * 0.9);
    });
  }

  test('orang kampung duduk di atas papan sampan, dengan pelita dan dayung di tangan', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan(() => {
      const { G: g, API } = window.__uji, G = g(), T = window.THREE;
      G.pemain.kebal = 1e9; G.peringkat = 4; API.seterusnya();
      for (let i = 0; i < 12; i++) { document.querySelector('#lapisCatatan.aktif button')?.click(); window.__maju(100); }
      return G.bantuan.map((s) => {
        s.updateWorldMatrix(true, true);
        const dalam = (o) => s.worldToLocal(o.getWorldPosition(new T.Vector3())).toArray(), cahaya = s.children.find((c) => c.isSprite);
        return s.children.filter((c) => c.userData.wajah).map((c) => ({ pinggul: dalam(c.getObjectByName('pelvis')), kepala: dalam(c.getObjectByName('head')), lutut: dalam(c.getObjectByName('calf_l')), tangan: dalam(c.getObjectByName('hand_r')), pelita: c.getObjectByName('kaca_pelita') && dalam(c.getObjectByName('kaca_pelita')), dayung: !!c.getObjectByName('dayung'), cahaya: dalam(cahaya) }));
      });
    });
    const jarak = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
    for (const [depan, belakang] of h) {
      // papan duduk: x = -0.96 dan +0.96, permukaannya 0.105 m; pinggul sedikit di atasnya, muka ke arah -x
      for (const [o, x] of [[depan, -0.9625], [belakang, 0.9625]]) {
        expect(Math.abs(o.pinggul[0] - x)).toBeLessThan(0.10); expect(o.pinggul[1]).toBeGreaterThan(0.12); expect(o.pinggul[1]).toBeLessThan(0.28);
        expect(o.kepala[1] - o.pinggul[1]).toBeGreaterThan(0.4); expect(o.lutut[0]).toBeLessThan(o.pinggul[0] - 0.2);
      }
      expect(depan.dayung).toBe(false); expect(jarak(depan.pelita, depan.tangan)).toBeLessThan(0.30); expect(jarak(depan.pelita, depan.cahaya)).toBeLessThan(0.12);
      expect(belakang.pelita).toBeFalsy(); expect(belakang.dayung).toBe(true);
    }
  });

  // pakaian setiap orang dalam misi lain diuji dalam watak.spec.js
  test('misi lain mendapat orangnya sendiri selepas Bukit Kepong dimainkan', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat'); await p.jeda(); await p.keluar();
    await p.mula('konfrontasi');
    const h = await p.keadaan(() => window.__uji.G().rakan.map((r) => [r.o.nyata, r.o.kumpulan]));
    expect(h.every(([nyata]) => nyata)).toBe(true);
    expect(new Set(h.map(([, k]) => k))).toEqual(new Set(['askar', 'polis', 'penceroboh'])); // penceroboh: dua Pengawal Kampung berbaju biasa
  });
});

// ---------- ingatan gambar ----------
for (const kempen of ['darurat', 'konfrontasi', 'pd2', 'perak', 'daulat', 'melaka']) test(`ingatan gambar model tidak melebihi 300 MB: ${kempen}`, async ({ p }) => {
  await p.buka({ akar: PERCUBAAN, kualiti: 'tinggi' });
  await p.mula(kempen);
  const h = await p.keadaan(() => {
    const G = window.__uji.G(), gambar = new Map();
    // pada komputer biasa gambar mampat memakai 1 bait setiap titik (BC7), dan gambar biasa 4 bait; tahap yang lebih kecil menambah satu pertiga
    const kira = (t) => { if (!t || !t.isTexture || gambar.has(t.source.uuid)) return; const i = t.image || {}, titik = (i.width || 0) * (i.height || 0) * (i.depth || 1); gambar.set(t.source.uuid, { nama: t.name, mb: titik * (t.isCompressedTexture ? 1 : 4) * 4 / 3 / 1e6 }); };
    const lawat = (akar) => akar.traverse((o) => { for (const m of [].concat(o.material || [])) { for (const v of Object.values(m)) kira(v); for (const u of Object.values(m.uniforms || {})) kira(u && u.value); } if (o.skeleton) kira(o.skeleton.boneTexture); });
    lawat(G.scene); lawat(G.sceneModel); window.Pelakon.semua().forEach((o) => lawat(o.g));
    const senarai = [...gambar.values()].sort((a, b) => b.mb - a.mb);
    return { jumlah: senarai.reduce((n, x) => n + x.mb, 0), bilangan: senarai.length, besar: senarai.slice(0, 12).map((x) => x.nama + ' ' + x.mb.toFixed(1)) };
  });
  expect(h.bilangan).toBeGreaterThan(kempen === 'darurat' ? 60 : 25);
  expect(h.jumlah, JSON.stringify(h)).toBeLessThanOrEqual(300);
});

// ---------- label dan teks ----------
test.describe('label dan teks sejarah', () => {
  const REKAAN = [
    'Wajah semua watak dalam misi ini ialah rekaan. Tiada wajah yang ditiru daripada gambar sebenar. Nama Sarjan Jamil dan Koperal Mohd Yassin digunakan sebagai penghormatan. Semua dialog juga rekaan.',
    'Dalam misi ini pemain membawa keluarga ke tepi sungai. Dalam peristiwa sebenar, wanita dan kanak-kanak terkorban dalam kebakaran.',
    'Dalam misi ini pemain mesti menembak kesemua 180 penyerang. Kebanyakan sumber menyebut kira-kira 180 orang menyerang balai; kira-kira 40 daripada mereka terbunuh, dan yang lain berundur selepas pertempuran selama kira-kira lima jam. Jadi lebih ramai yang tumbang dalam misi ini daripada dalam peristiwa sebenar. Cara mereka dibahagikan mengikut arah dan kumpulan ialah rekaan kami.',
    'Susun atur balai, berek, kubu, pagar dan jalan raya mengikut lakaran serangan yang dilukis kemudian; jarak dan ukurannya ialah anggaran kami. Masa api bermula, cara ia merebak, rupa balai semasa terbakar, cuaca, warna air dan kabus di sungai juga rekaan kami.',
    'Perkara berikut belum disahkan oleh sumber: warna dinding dan bumbung balai, rupa pagar kawat dan tempat pagar itu dipotong, berek, lampu halaman, jenis pelita, jeti dan bot polis, pokok getah di sebelah selatan, tempat dua Bren diletakkan, bahan kubu, warna baju, lencana dan tanda pangkat polis, kantung peluru, siapa yang sempat beruniform penuh, jenis raifel dan senapang Sten, senjata yang dipakai oleh isteri anggota polis, serta pakaian polis marin, polis tambahan, keluarga, penduduk kampung dan penyerang.'
  ];
  const TIBA = 'Penduduk Kampung Durian Chondong datang dengan sampan selepas pengganas berundur. Sumber tidak sependapat: ada yang menyebut mereka tiba di Bukit Kepong kira-kira jam 10 pagi, dan ada yang menyebut mereka tiba di Lenga pada waktu itu untuk membawa berita.';
  const baca = async (p, id) => { await p.tekan(`.itemCatatan[data-id="${id}"]`); return p.keadaan(() => [...document.querySelectorAll('#kertasCatatan p')].map((e) => e.textContent)); };

  // senarai bagi penyemak luar mengatakan nota itu menyebut setiap perkara di dalamnya
  test('nota Apa yang direka menyebut setiap perkara yang belum pasti dalam helaian rujukan', async ({ p }) => {
    const helaian = fs.readFileSync(path.join(AKAR, 'docs/rujukan/bukit-kepong.md'), 'utf8').split('## Still unknown or weak')[1].split('\n## ')[0];
    const baris = helaian.split('\n').filter((b) => b.startsWith('| ')).slice(1).map((b) => b.split('|').map((s) => s.trim()));
    expect(baris.length).toBeGreaterThan(20);
    await p.buka({ akar: PERCUBAAN });
    const nota = await p.keadaan(() => window.SEJARAH.catatan.find((c) => c.id === 'rekaan').teks.join(' '));
    for (const [, perkara, , kata] of baris) for (const k of kata.split(';')) { expect(k.trim(), perkara).not.toBe(''); expect(nota, perkara).toContain(k.trim()); }
  });

  test('nota Apa yang direka terbuka dari mula, dan kekal terbuka selepas kemajuan dipadam', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN }); // kemajuan tersimpan tanpa nota itu, seperti pemain lama
    const terbuka = () => p.keadaan(() => [...document.querySelectorAll('.itemCatatan:not(.terkunci) b')].map((e) => e.textContent));
    await p.tekan('#btnKeCatatan');
    expect(await terbuka()).toEqual(['Apa yang direka']);
    expect((await baca(p, 'rekaan')).slice(0, REKAAN.length)).toEqual(REKAAN);
    await p.tekan('#btnPadamKemajuan'); await p.tekan('#btnPadamKemajuan'); await p.tekan('#btnKeCatatan'); // butang itu meminta pengesahan
    expect(await terbuka()).toEqual(['Apa yang direka']);
  });

  test('cerita pembukaan menunjukkan apa yang direka', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.bukaMisi('darurat');
    const halaman = [];
    for (let i = 0; i < 12 && await p.keadaan(() => document.body.classList.contains('naratif')); i++) {
      await p.maju(1000);
      halaman.push(await p.keadaan(() => [document.querySelector('#halNaratif .tarikh').textContent, document.querySelector('#halNaratif .teks').textContent]));
      await p.tekan('#skrinNaratif');
    }
    expect(halaman.filter(([t]) => t === 'Apa yang direka').map(([, teks]) => teks)).toEqual(REKAAN);
    expect(halaman.map(([t]) => t)).toEqual(['Tanah Melayu, 1948', 'Sungai Muar, Johor', 'Dinihari, 23 Februari 1950', 'Apa yang direka', 'Apa yang direka', 'Apa yang direka', 'Apa yang direka', 'Apa yang direka', 'Anda ialah']);
  });

  test('catatan keluarga, bantuan dan Sten, dan fakta selepas misi, dibetulkan', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    const s = await p.keadaan(() => { const S = window.SEJARAH, c = (id) => S.catatan.find((x) => x.id === id), m = S.misi['bukit-kepong']; return { keluarga: c('keluarga'), bantuan: c('bantuan'), sten: c('sten'), fakta: m.fakta, penutup: m.penutup.map((h) => h.teks) }; });
    expect(s.keluarga.teks).toContain('Jamilah Abu Bakar, ketika itu masih kecil, terselamat dengan berpura-pura mati. Sinar Harian menyebut umurnya enam tahun, manakala Malay Mail menyebut empat tahun.');
    expect(s.sten.teks).toContain('Menurut JJ Raj, ketua polis daerah ketika itu, beliau menghantar dua Bren dan dua Sten ke balai ini sehari sebelum serangan (Sinar Harian).');
    expect(s.bantuan.teks).toContain(TIBA);
    expect(s.fakta.join(' ')).toContain(TIBA); expect(s.penutup.join(' ')).toContain(TIBA);
    // tiada teks lama yang tertinggal, termasuk dalam senarai kehormatan
    const semua = JSON.stringify(s) + await p.keadaan(() => JSON.stringify(window.SEJARAH.kehormatan));
    expect(semua).toContain('masih kecil; terselamat dengan berpura-pura mati. Umurnya enam tahun menurut Sinar Harian, empat tahun menurut Malay Mail');
    expect(semua).not.toContain('anak berusia enam tahun');
    expect(semua).not.toContain('ketika itu berusia enam tahun'); expect(semua).not.toContain('tiba dengan sampan kira-kira jam 10 pagi');
  });

  test('teks permainan sekarang tidak berubah', async ({ p }) => {
    await p.buka();
    const s = await p.keadaan(() => JSON.stringify(window.SEJARAH));
    expect(s).not.toContain('Apa yang direka'); expect(s).toContain('Jamilah Abu Bakar, ketika itu berusia enam tahun, terselamat dengan berpura-pura mati (Sinar Harian).');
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

  // tukar kepada senjata kedua, dan tunggu sehingga siap dipegang
  const pegangSten = async (p) => { await p.keadaan(() => { const g = window.__uji.G(); g.adaKedua = true; window.__uji.API.tukarSenjata('sten'); }); await p.maju(1000); expect(await p.keadaan(() => window.__uji.G().senjata)).toBe('sten'); };

  test('Sten: pejera dan pembidik di tengah skrin, peluru keluar dari muncung', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    await pegangSten(p);
    await p.keadaan(() => { window.__uji.input.bidik = true; });
    await p.maju(2000);
    const h = await p.keadaan(() => {
      const g = window.__uji.G(), T = window.THREE, m = g.model.sten, ud = m.userData;
      g.sceneModel.updateMatrixWorld(true); g.kameraModel.updateMatrixWorld(true);
      const titik = ['pejera', 'pembidik'].map((n) => m.getObjectByName(n).getWorldPosition(new T.Vector3()).project(g.kameraModel).toArray());
      window.__uji.tembakPemain(); m.updateMatrixWorld(true);
      return { titik, sama: ud.hujung === m.getObjectByName('hujung'), kilat: ud.kilat.visible, jarak: ud.kilat.getWorldPosition(new T.Vector3()).distanceTo(m.getObjectByName('hujung').getWorldPosition(new T.Vector3())) };
    });
    // dalam dua titik pada skrin 480 x 270
    for (const [x, y, z] of h.titik) { expect(Math.abs(x) * 240).toBeLessThan(2); expect(Math.abs(y) * 135).toBeLessThan(2); expect(Math.abs(z)).toBeLessThan(1); }
    expect(h.sama).toBe(true); expect(h.kilat).toBe(true); expect(h.jarak).toBeLessThan(0.001);
  });

  test('Sten: tangan kiri menukar kelopak ketika mengisi, kemudian kembali', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    await pegangSten(p);
    await p.keadaan(() => window.__uji.tembakPemain());
    await p.maju(500);
    await p.page.keyboard.press('KeyR');
    const h = await p.keadaan(() => {
      const g = window.__uji.G(), T = window.THREE, m = g.model.sten, kiri = m.getObjectByName('kiri'), besi = m.getObjectByName('besi'), kelopak = m.getObjectByName('kelopak'), rekod = [];
      let anak = false; kiri.traverseAncestors((x) => { if (x === m.userData.tanganKiri) anak = true; });
      const tempat = (o) => { m.updateMatrixWorld(true); return besi.worldToLocal(o.getWorldPosition(new T.Vector3())); };
      const asal = [tempat(kiri), tempat(kelopak)], isi = g.isi;
      for (let i = 0; i < 160; i++) { window.__maju(17); rekod.push([tempat(kiri).distanceTo(asal[0]), tempat(kelopak).distanceTo(asal[1])]); }
      const jauh = [0, 1].map((k) => Math.max(...rekod.map((r) => r[k])));
      return { anak, isi, jauh, akhir: rekod[rekod.length - 1], peluru: g.peluru.sten.kelopak };
    });
    expect(h.isi).toBeGreaterThan(0); expect(h.anak).toBe(true);
    expect(h.jauh[0]).toBeGreaterThan(0.05); expect(h.jauh[1]).toBeGreaterThan(0.10);
    expect(h.akhir[0]).toBeCloseTo(0, 4); expect(h.akhir[1]).toBeCloseTo(0, 4);
    expect(h.peluru).toBe(32);
  });

  test('Sten: tangan kanan memegang pemegang bolt ketika mengokang, dan tidak menembusi badan senapang', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    await pegangSten(p);
    await p.keadaan(() => { window.__uji.G().peluru.sten.kelopak = 0; });
    await p.maju(300);
    await p.page.keyboard.press('KeyR');
    const h = await p.keadaan(() => {
      const g = window.__uji.G(), T = window.THREE, m = g.model.sten, kanan = m.getObjectByName('kanan'), besi = m.getObjectByName('besi'), bolt = m.getObjectByName('bolt'), v = new T.Vector3();
      const jala = []; kanan.traverse((o) => { if (o.isMesh) jala.push(o); });
      const paksi = bolt.position.y; let dalam = 0, sentuh = 0, undur = 0;
      for (let i = 0; i < 150 && g.isi > 0; i++) {
        window.__maju(17); m.updateMatrixWorld(true);
        const x = 1 - g.isi / g.isiJumlah, pemegang = bolt.position.z - 0.03; let dekat = 0;
        for (const o of jala) for (let k = 0; k < o.geometry.attributes.position.count; k += 3) {
          besi.worldToLocal(o.localToWorld(o.getVertexPosition(k, v)));
          // tiub badan: jejari 19 mm, dari penutup belakang hingga sarung kelopak
          if (v.z < 0.034 && v.z > -0.19 && Math.hypot(v.x, v.y - paksi) < 0.0165) dalam++;
          // pemegang bolt: batang 27 darjah ke atas di sebelah kanan
          const s = Math.min(Math.max(v.x * 0.891 + (v.y - paksi) * 0.454, 0.029), 0.0468);
          if (Math.hypot(v.x - s * 0.891, v.y - paksi - s * 0.454, v.z - pemegang) < 0.0095) dekat++;
        }
        if (x > 0.77 && x < 0.84) { sentuh = undur++ ? Math.min(sentuh, dekat) : dekat; }
      }
      return { dalam, sentuh, undur };
    });
    expect(h.undur).toBeGreaterThan(5);
    expect(h.dalam).toBe(0);
    expect(h.sentuh).toBeGreaterThanOrEqual(4);
  });

  test('Sten: cahaya tembakan datang dari muncung, dan cahaya raifel tidak berubah', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const lampu = () => { const g = window.__uji.G(), T = window.THREE; g.sceneModel.updateMatrixWorld(true); return { tempat: g.lampuModel.position.toArray(), jarak: g.lampuModel.getWorldPosition(new T.Vector3()).distanceTo(g.model[g.senjata].userData.hujung.getWorldPosition(new T.Vector3())) }; };
    await p.maju(500);
    const raifel = await p.keadaan(lampu);
    await pegangSten(p);
    expect((await p.keadaan(lampu)).jarak).toBeLessThan(0.05);
    await p.keadaan(() => window.__uji.API.tukarSenjata('raifel'));
    await p.maju(1000);
    expect((await p.keadaan(lampu)).tempat).toEqual(raifel.tempat);
  });

  test('Sten: kelajuan, peluru dan kerosakan sama seperti versi sekarang', async ({ p, browser }) => {
    const konteks = await browser.newContext({ viewport: { width: 480, height: 270 }, baseURL: 'http://localhost/' }), lama = new Permainan(await konteks.newPage());
    const ukur = async (q, laluan) => {
      await q.buka({ akar: PERCUBAAN, laluan });
      await q.mula('darurat');
      await pegangSten(q);
      return q.keadaan(() => {
        const g = window.__uji.G(), mula = { ...g.peluru.sten }; let ms = 0;
        window.__uji.input.tembak = true;
        while (g.peluru.sten.kelopak > 0 && ms < 10000) { window.__maju(5); ms += 5; }
        window.__uji.input.tembak = false;
        return { mula, ms, tembakan: g.stat.tembakan, takrif: window.SENJATA_DEF.sten };
      });
    };
    const baharu = await ukur(p, '/'), asal = await ukur(lama, '/?asal=1');
    expect(baharu.mula.kelopak).toBe(32); expect(baharu.ms).toBeGreaterThan(3000); expect(baharu.ms).toBeLessThan(5000);
    expect(baharu).toEqual(asal);
    await konteks.close();
  });

  test('Sten lama disorok, dan Sten baharu masih ada selepas main semula', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    for (let i = 0; i < 2; i++) {
      await p.mula('darurat');
      const h = await p.keadaan(() => { const m = window.__uji.G().model.sten, h = {}; m.traverse((o) => { if (!o.isMesh) return; let n = true; for (let x = o; x !== m; x = x.parent) n = n && x.visible; if (n) h[o.name] = true; }); return Object.keys(h).sort(); });
      expect(h).toEqual(['besi', 'bolt', 'kanan', 'kelopak', 'kiri', 'pembidik_plat', 'picu']);
      await p.jeda(); await p.keluar();
    }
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

  test('kotak perlanggaran kubu sama seperti asal', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan(() => {
      const T = window.THREE, D = window.Dunia, kubu = Object.values(window.__uji.G().misi.susun.kubu);
      const bilangan = (s) => { let n = 0; s.traverse((o) => { if (o.isInstancedMesh) n += o.count; }); return n; };
      const banding = kubu.map((k) => { const a = new T.Scene(), b = new T.Scene(); return { asal: D.binaKubuPasir(a, ...k, true), baharu: window.Latar.kubuPasir(b, ...k, true), nAsal: bilangan(a), nBaharu: bilangan(b) }; });
      // kotak yang benar-benar dipakai oleh permainan
      const G = window.__uji.G(), nama = new Set(); let kotakLama = 0;
      G.scene.traverse((o) => { if (o.isInstancedMesh) { nama.add(o.name); if (o.geometry.type === 'BoxGeometry') kotakLama++; } });
      return { banding, permainan: G.kotak.filter((k) => k.rendah), nama: [...nama], kotakLama };
    });
    const semua = []; expect(h.banding).toHaveLength(6);
    for (const { asal, baharu, nAsal, nBaharu } of h.banding) {
      expect(baharu.length).toBe(asal.length); expect(nBaharu).toBe(nAsal);
      asal.forEach((k, i) => { for (const s of ['x0', 'x1', 'y0', 'y1', 'z0', 'z1']) expect(Math.abs(k[s] - baharu[i][s]), s).toBeLessThan(0.001); expect(baharu[i].rendah).toBe(k.rendah); });
      semua.push(...asal);
    }
    expect(h.permainan).toEqual(semua);
    expect(h.nama).toEqual(expect.arrayContaining(['karung0', 'karung1', 'karung2'])); expect(h.kotakLama).toBe(0);
  });

  test('halaman balai ialah rumput, jalan raya dan denai ialah laterit', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan(() => {
      const G = window.__uji.G(), rata = []; let tanah = null;
      // tiada satah lama (laluan, halaman) yang masih dilukis di atas tanah
      G.scene.traverse((o) => { if (!o.isMesh || !/^(Plane|Circle)Geometry$/.test(o.geometry.type)) return; if (o.name === 'tanah') tanah = o; else if (o.visible && Math.abs(o.rotation.x + Math.PI / 2) < 0.01 && o.position.y >= 0 && o.position.y < 0.05 && o.receiveShadow) rata.push(o.geometry.type); });
      const { data, width, height } = tanah.material.userData.adun.image;
      const baca = (x, z) => { const i = (Math.floor((z + 36) / 120 * height) * width + Math.floor((x + 60) / 120 * width)) * 4; return [...data.slice(i, i + 3)].map((v) => v / 255); };
      // saluran: merah = laterit, hijau = daun luruh, biru = lembap; selebihnya rumput
      return { rata, saiz: [width, height], halaman: [[4, -29], [-6, -29], [15, -11], [-16, -29]].map(([x, z]) => baca(x, z)), jalan: [-59.9, -40, -8, 8, 40, 59.8].map((x) => Math.max(baca(x, 2)[0], baca(x, 4)[0])), denai: baca(-20, -20.2)[0],
        bawahGetah: Array.from({ length: 20 }, (_, i) => baca(-40 + i * 4.2 + 1, 46)[1]), tepi: baca(-59.9, -20)[0] };
    });
    expect(h.saiz).toEqual([1024, 1024]);
    expect(h.rata).toEqual([]);
    for (const [laterit, daun] of h.halaman) { expect(laterit, JSON.stringify(h)).toBeLessThan(0.25); expect(daun, JSON.stringify(h)).toBeLessThan(0.25); }
    for (const laterit of h.jalan) expect(laterit, JSON.stringify(h)).toBeGreaterThan(0.7); // jalan raya sampai ke tepi gambar, dan diteruskan di luarnya
    expect(h.denai, JSON.stringify(h)).toBeGreaterThan(0.5);
    expect(Math.max(...h.bawahGetah)).toBeGreaterThan(0.5);
    expect(h.tepi).toBeLessThan(0.05); // selain jalan raya, di luar gambar adunan hanya ada rumput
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
        const S = G.misi.susun, { x0, x1, z0, z1 } = S.halaman;
        return { n: titik.length, laluan: titik.filter(([, z]) => z > S.jalan.z0 - 1.2 && z < S.jalan.z1 + 1.2).length, kubu: titik.filter(([x, z]) => kubu.some((k) => jarak(k, x, z) < 1.19)).length,
          bangunan: titik.filter(([x, z]) => Object.values(S.bina).some((b) => b.kotak.some((k) => jarak(k, x, z) === 0))).length, halaman: titik.filter(([x, z]) => x > x0 && x < x1 && z > z0 && z < z1).length };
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
        Object.assign(g.pemain, g.misi.susun ? { x: -12, z: -6.1 } : { x: 0, z: -8.6 }); g.yaw = Math.PI; g.pitch = -0.02; // di kubu selatan masing-masing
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
          // dari kubu selatan ke jalan raya dan ke pokok getah, dan dari kubu timur dan kubu sungai yang jauh dari pelita
          return [[-12, -6.1, 0], [-12, -6.1, 0.6], [13.4, -17.5, Math.PI / 2], [12.9, -26, Math.PI / 2 + 0.3]].map(([px, pz, sudut]) => {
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

  test.describe('bayang pelita di tanah', () => {
    test.use({ viewport: { width: 960, height: 540 } });
    for (const kualiti of ['tinggi', 'sederhana']) {
      test(`bayang peti bermula tepat di tepi peti, ${kualiti}`, async ({ p }) => {
        await p.buka({ akar: PERCUBAAN, kualiti });
        await p.mula('darurat');
        await p.maju(500);
        const h = await p.keadaan(() => {
          const G = window.__uji.G(), T = window.THREE, k = document.getElementById('kanvasPermainan'), c = document.createElement('canvas'); c.width = k.width; c.height = k.height;
          G.petiSten.position.set(-14.5, 0.23, -3.6); // 3.4 m dari pelita pertama, seperti dalam susun atur asal
          Object.assign(G.pemain, { x: -12.6, z: -2.3 }); G.yaw = Math.PI / 4; G.pitch = -0.6; G.sceneModel.visible = false; G.renderer.render = window.__lukisAsal;
          for (let i = 0; i < 3; i++) window.__maju(17);
          const g = c.getContext('2d'); g.drawImage(k, 0, 0);
          // purata kecerahan tanah di sekeliling satu titik dunia
          const cerah = (x, z) => { const v = new T.Vector3(x, 0, z).project(G.camera), d = g.getImageData(Math.round((v.x + 1) / 2 * k.width) - 2, Math.round((1 - v.y) / 2 * k.height) - 1, 5, 3).data; let t = 0; for (let i = 0; i < d.length; i += 4) t += d[i] + d[i + 1] + d[i + 2]; return t / (d.length / 4); };
          return { tepi: cerah(-13.99, -3.7), bayang: cerah(-13.85, -3.75), terang: cerah(-13.2, -3.3) }; // sisi peti di x = -14.05; pelita di sebelah kirinya
        });
        expect(h.terang, JSON.stringify(h)).toBeGreaterThan(h.bayang * 1.4);
        expect(h.tepi, JSON.stringify(h)).toBeLessThan(h.bayang * 1.2);
      });
    }
  });

  test.describe('membidik dalam gelap', () => {
    test.use({ viewport: { width: 1280, height: 720 } });
    for (const kualiti of ['tinggi', 'rendah']) {
      test(`bilah pejera kelihatan ketika membidik ke arah hutan, ${kualiti}`, async ({ p }) => {
        await p.buka({ akar: PERCUBAAN, kualiti });
        await p.mula('darurat');
        await p.keadaan(() => { const G = window.__uji.G(); Object.assign(G.pemain, { x: -12, z: -6.1, kebal: 99 }); G.yaw = Math.PI; G.pitch = -0.02; window.__uji.input.bidik = true; });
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

  test.describe('kabus dan bayang sentuhan', () => {
    test.use({ viewport: { width: 240, height: 135 } });
    for (const kualiti of ['tinggi', 'sederhana']) {
      // Pandang ke hadapan, pusing ke arah balai, kemudian pandang semula ke hadapan. Jika lukisan lama tidak dibersihkan, kabus bertimbun atau balai kekal pada skrin.
      test(`kabus dan gambar lama tidak bertimbun apabila AO hidup, ${kualiti}`, async ({ p }) => {
        await p.buka({ akar: PERCUBAAN, kualiti });
        await p.mula('darurat');
        const h = await p.keadaan(() => {
          const G = window.__uji.G(), k = document.getElementById('kanvasPermainan'), c = document.createElement('canvas'), hadapan = G.camera.rotation.y; c.width = 64; c.height = 36;
          const g = c.getContext('2d'), gambar = {};
          G.jeda = true; G.renderer.render = window.__lukisAsal;
          for (let i = 1; i <= 20; i++) {
            G.camera.rotation.y = hadapan + (i > 5 && i <= 10 ? Math.PI : 0); G.camera.updateMatrixWorld();
            window.__maju(17);
            if (i === 2) G.renderer.shadowMap.autoUpdate = false; // bayang tidak berubah semasa jeda, dan melukisnya semula mengambil sepertiga masa ujian
            if (![5, 10, 20].includes(i)) continue;
            g.drawImage(k, 0, 0, 64, 36);
            gambar[i] = [...g.getImageData(0, 0, 64, 36).data];
          }
          const beza = (a, b) => Math.max(...a.map((v, n) => Math.abs(v - b[n])));
          return {
            kembali: beza(gambar[5], gambar[20]), pusing: beza(gambar[5], gambar[10]), terang: Math.max(...gambar[5].filter((v, n) => n % 4 < 3)),
            ao: G.pasca.comp.passes.filter((x) => x.configuration && x.configuration.aoRadius).map((x) => [x.configuration.aoRadius, x.configuration.intensity, x.configuration.halfRes, x.configuration.transparencyAware])
          };
        });
        expect(h.ao).toEqual([[1.2, 3, kualiti === 'sederhana', false]]);
        expect(h.terang).toBeGreaterThan(30); // gambar tidak hitam
        expect(h.pusing).toBeGreaterThan(30); // kamera benar-benar berpusing
        expect(h.kembali).toBeLessThanOrEqual(3);
      });
    }
  });

  test('Jelajah: raifel konstabel diturunkan sejak bingkai pertama', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat', 'jelajah');
    const gaya = () => p.keadaan(() => window.__uji.G().rakan.filter((r) => r.o.nyata).map((r) => Object.keys(r.o.berat).filter((k) => r.o.berat[k] > 0.01).join()));
    expect(await gaya()).toEqual(Array(6).fill('diri'));
    await p.maju(100);
    expect(await gaya()).toEqual(Array(6).fill('diri'));
  });

  test('Jelajah kekal siang', async ({ p, context }) => {
    const q = new Permainan(await context.newPage()), cerah = [], cahaya = [];
    await p.buka({ akar: PERCUBAAN, kualiti: 'tinggi' });
    await q.buka({ akar: PERCUBAAN, kualiti: 'tinggi', laluan: '/?asal=1' });
    for (const x of [p, q]) {
      await x.page.bringToFront();
      await x.mula('darurat', 'jelajah');
      await x.keadaan(() => { const G = window.__uji.G(); Object.assign(G.pemain, { x: -30, z: 3 }); G.yaw = -Math.PI / 2; }); // pandangan terbuka dalam kedua-dua susun atur: ke timur di sepanjang jalan, bukan di bawah teduhan pokok
      await x.maju(1000);
      cahaya.push(await x.keadaan(() => { const G = window.__uji.G(); return { dedahan: G.renderer.toneMappingExposure, lampu: G.scene.children.filter((o) => o.isHemisphereLight || o.isDirectionalLight).map((l) => [l.type, l.intensity, l.color.getHexString()]) }; }));
      const [r, g, b] = await x.warnaSebingkai();
      cerah.push(0.2126 * r + 0.7152 * g + 0.0722 * b);
    }
    expect(q.ralat).toEqual([]);
    expect(cahaya[0].lampu.length).toBeGreaterThanOrEqual(2); expect(cahaya[0]).toEqual(cahaya[1]); // matahari, langit dan dedahan sama dengan permainan asal
    expect(Math.abs(cerah[0] / cerah[1] - 1), JSON.stringify(cerah)).toBeLessThanOrEqual(0.1);
  });

  // Kekuatan cahaya kembang dan kilauan tanah yang basah dipilih untuk malam. Di bawah matahari, kedua-duanya menutup gambar dengan warna putih.
  for (const kualiti of ['sederhana', 'tinggi']) test(`Jelajah: matahari tidak menyilaukan balai dan tanah di halaman, ${kualiti}`, async ({ p }) => {
    await p.buka({ akar: PERCUBAAN, kualiti });
    await p.mula('darurat', 'jelajah');
    await p.maju(1000);
    const h = await p.keadaan(() => {
      const G = window.__uji.G(), T = window.THREE, k = document.getElementById('kanvasPermainan'), c = document.createElement('canvas'), W = c.width = 320, H = c.height = 180;
      const g = c.getContext('2d', { willReadFrequently: true }), kembang = G.pasca.comp.passes.find((x) => x.strength !== undefined), kuat = kembang.strength;
      G.jeda = true; G.renderer.render = window.__lukisAsal; G.sceneModel.visible = false; G.titikJelajah.forEach((t) => { t.g.visible = false; });
      const gambar = (dari, ke) => { G.camera.position.set(...dari); G.camera.lookAt(...ke); G.camera.updateMatrixWorld(); window.__maju(17); window.__maju(17); g.drawImage(k, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; };
      const purata = (d) => { let n = 0; for (let i = 0; i < d.length; i += 4) n += (d[i] + d[i + 1] + d[i + 2]) / 3; return n / (W * H); };
      // dari timur: dinding balai yang putih menghadap matahari
      const timur = [[16, 1.62, -15.9], [0, 1.8, -10.5]], dengan = purata(gambar(...timur)); kembang.strength = 0; const tanpa = purata(gambar(...timur)); kembang.strength = kuat;
      // dari barat, menghadap matahari: tanah yang dipijak di sebelah dan di bawah berek, di luar bayang-bayang pada kedua-dua kualiti
      const d = gambar([-18, 1.62, -12], [-1, 1.4, -14]), tanah = [0, 0, 0];
      const titik = [[-12, -8], [-11, -8], [-4, -9], [-3, -9]];
      for (const [x, z] of titik) { const v = new T.Vector3(x, 0, z).project(G.camera), i = (Math.floor((1 - v.y) / 2 * H) * W + Math.floor((v.x + 1) / 2 * W)) * 4; for (let j = 0; j < 3; j++) tanah[j] += d[i + j] / titik.length; }
      return { silau: dengan - tanpa, tanah: tanah.map(Math.round) };
    });
    expect(h.silau, JSON.stringify(h)).toBeLessThan(6); // daripada 255, purata seluruh gambar
    expect(h.tanah[0] / h.tanah[2], JSON.stringify(h)).toBeGreaterThan(2); // merah, bukan putih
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
      // tunggu dari Node: waitForFunction memakai pemasa pelayar, yang dibekukan oleh jam palsu
      await expect.poll(() => p.keadaan(() => window.__uji.G().renderer.domElement.width)).toBe(width);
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
        return { tiang: G.misi.susun.pelita.filter((l) => l.nyala).map(({ x, z }) => ({ x, z })), nyala: nyala.map(ringkas), malap: Math.min(...nyala.map((l) => l.intensity)), padam: G.pelita.filter((q) => q.padam).length, bayang: nyala.filter((l) => l.castShadow).map((l) => l.shadow.mapSize.x), hidup: G.renderer.shadowMap.enabled, penghalang,
          env: [G.scene, G.sceneModel].map((s) => !!s.environment) };
      });
      expect(h.tiang).toEqual([{ x: -17.9, z: -2.6 }, { x: -10, z: -19.2 }]);
      expect(h.nyala.length).toBe(2);
      h.nyala.forEach((l, i) => expect(Math.hypot(l.x - h.tiang[i].x, l.z - h.tiang[i].z), JSON.stringify(h.nyala)).toBeLessThan(0.5)); // lampu tergantung pada pendakap tiangnya
      expect(h.malap).toBeGreaterThan(1.5); // pelita tidak menjadi malap sendiri selepas beberapa saat
      expect(h.padam).toBe(3);
      expect(h.bayang).toEqual(bayang); expect(h.hidup).toBe(bayang.length > 0);
      if (bayang.length) expect(h.penghalang).toBeGreaterThan(20);
      expect(h.env).toEqual([true, true]);
    });
  }

  test('cahaya tepi malam pada musuh tidak terbawa ke misi lain', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    // kekuatan cahaya tepi tambahan pada bahan musuh, seperti yang akan diterima oleh kad grafik
    const jauh = () => p.keadaan(() => {
      const nilai = [];
      window.Dunia.binaOrang('pengganas', { senjata: true, senjataJenis: 'moden' }).g.traverse((o) => {
        if (!o.isMesh || !o.material.userData.jauh) return;
        const { vertexShader, fragmentShader } = window.THREE.ShaderLib.standard, sh = { uniforms: {}, vertexShader, fragmentShader };
        o.material.onBeforeCompile(sh);
        nilai.push(sh.uniforms.uJauh.value);
      });
      return Math.max(0, ...nilai); // 0: misi lain memakai watak lama, yang tiada cahaya tambahan langsung
    });
    await p.mula('darurat'); await p.maju(500);
    expect(await jauh()).toBeGreaterThan(1);
    await p.jeda(); await p.keluar();
    await p.mula('konfrontasi'); await p.maju(500);
    expect(await jauh()).toBe(0);
  });

  test('misi lain tidak terjejas', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN, kualiti: 'tinggi' });
    await p.mula('darurat');
    await p.jeda(); await p.keluar();
    await p.mula('melaka');
    const h = await p.keadaan(() => { const G = window.__uji.G(); return { ao: G.pasca.comp.passes.some((x) => x.configuration), env: !!G.scene.environment, bulan: G.langit.bulan.visible }; });
    expect(h).toEqual({ ao: false, env: false, bulan: true });
  });
});

test.describe('ketajaman automatik', () => {
  // seperti komputer riba pemilik: skrin 2864 x 1468 titik, dan 21 ms bagi setiap sejuta titik
  test.use({ viewport: { width: 1432, height: 734 }, deviceScaleFactor: 2 });
  // Kad grafik tiruan. Lukisan sebenar dimatikan; masa sebingkai dikira daripada bilangan titik yang akan dilukis.
  const kadTiruan = (p, msSejuta, paling = 1000 / 90) => p.keadaan(([msSejuta, paling]) => {
    const r = window.__uji.G().renderer, asal = r.setPixelRatio;
    Object.assign(window, { __ubah: 0, __bingkai: 0, __kosong: 0, __belumLukis: false });
    r.setPixelRatio = function (n) { window.__ubah++; window.__belumLukis = true; return asal.call(this, n); };
    r.render = () => { window.__belumLukis = false; };
    window.requestAnimationFrame = (fn) => setTimeout(() => {
      window.__bingkai++; fn(performance.now());
      if (window.__belumLukis) { window.__kosong++; window.__belumLukis = false; } // kanvas dikosongkan tetapi tidak dilukis semula
    }, Math.max(paling, r.domElement.width * r.domElement.height / 1e6 * msSejuta * (window.__berat || 1))); // __berat: pandangan yang lebih berat atau ringan
  }, [msSejuta, paling]);
  const lebar = (p) => p.keadaan(() => window.__uji.G().renderer.domElement.width);
  const laju = async (p, saat) => { const n = () => p.keadaan(() => window.__bingkai), a = await n(); await p.maju(saat * 1000); return (await n() - a) / saat; };
  const mula = async (p, kualiti, laluan = '/') => { await p.buka({ akar: PERCUBAAN, kualiti, laluan }); await p.mula('darurat'); await p.keadaan(() => { window.__uji.G().pemain.kebal = 1e9; }); };

  test('komputer riba: Sederhana menjadi lancar, kemudian kekal pada satu ketajaman', async ({ p }) => {
    await mula(p, 'sederhana');
    expect(await lebar(p)).toBe(1790);
    await kadTiruan(p, 21.4);
    await p.maju(4000);
    const h = await p.keadaan(() => {
      const G = window.__uji.G(), P = G.pasca, k = G.renderer.domElement, ao = P.comp.passes.find((x) => x.configuration && x.configuration.aoRadius);
      return { kanvas: [k.width, k.height], komposer: [P.comp.renderTarget1.width, P.comp.renderTarget1.height], ao: [ao.beautyRenderTarget.width, ao.beautyRenderTarget.height], gred: P.gred.uniforms.uResolusi.value.toArray(), nisbah: G.camera.aspect };
    });
    expect(h.kanvas[0]).toBeGreaterThan(1145); // lebih tajam daripada Rendah
    expect(h.nisbah).toBeCloseTo(1432 / 734, 5);
    for (const n of ['komposer', 'ao', 'gred']) for (const i of [0, 1]) expect(Math.abs(h[n][i] - h.kanvas[i]), JSON.stringify(h)).toBeLessThanOrEqual(1);
    const ubah = await p.keadaan(() => window.__ubah), fps = await laju(p, 56);
    expect(fps).toBeGreaterThanOrEqual(40); expect(fps).toBeLessThanOrEqual(58);
    expect(ubah).toBeLessThanOrEqual(2);
    expect(await p.keadaan(() => [window.__ubah, window.__kosong])).toEqual([ubah, 0]);
  });

  test('kad yang laju kekal tajam, dan kad yang sangat perlahan tidak menjadi terlalu kabur', async ({ p }) => {
    await mula(p, 'tinggi');
    await kadTiruan(p, 1, 1000 / 60); await p.maju(20000);
    expect([await lebar(p), await p.keadaan(() => window.__ubah)]).toEqual([2864, 0]);
    await kadTiruan(p, 300); await p.maju(30000);
    const k = await p.keadaan(() => { const c = window.__uji.G().renderer.domElement; return c.width * c.height; });
    expect(k).toBeGreaterThan(390000); expect(k).toBeLessThan(410000);
  });

  test('Rendah menjadi lebih tajam jika komputer masih ada kelajuan', async ({ p }) => {
    await mula(p, 'rendah');
    expect(await lebar(p)).toBe(1145);
    await kadTiruan(p, 17); await p.maju(8000);
    expect(await lebar(p)).toBe(1145); // tunggu sekurang-kurangnya 10 saat, kerana setiap perubahan saiz membuat permainan tersekat seketika
    await p.maju(52000);
    expect(await lebar(p)).toBeGreaterThan(1300); expect(await lebar(p)).toBeLessThanOrEqual(1790);
    const ubah = await p.keadaan(() => window.__ubah);
    expect(await laju(p, 30)).toBeGreaterThanOrEqual(40);
    expect(await p.keadaan(() => window.__ubah)).toBe(ubah); // tidak berulang-alik
  });

  test('memandang ke arah yang lebih berat semasa ketajaman diubah tidak mengunci permainan pada kelajuan yang perlahan', async ({ p }) => {
    await mula(p, 'sederhana');
    await kadTiruan(p, 16.5); // 37 bingkai sesaat, seperti bacaan pemilik di tebing sungai: sedikit sahaja di bawah had, jadi pengurangannya juga kecil
    // sebaik sahaja titik dikurangkan kali pertama, pemain berpaling ke arah yang 25% lebih berat, jadi pengurangan itu kelihatan seperti tidak membantu
    await p.keadaan(() => { const r = window.__uji.G().renderer, f = r.setPixelRatio; r.setPixelRatio = function (n) { window.__berat = 1.25; return f.call(this, n); }; });
    await p.maju(12000);
    const ubah = await p.keadaan(() => window.__ubah);
    expect(await laju(p, 30)).toBeGreaterThanOrEqual(40);
    expect(ubah).toBeLessThanOrEqual(5); expect(await p.keadaan(() => window.__ubah)).toBe(ubah); // selepas itu ketajaman tidak berulang-alik
  });

  test('had 30 bingkai oleh pelayar tidak mengaburkan gambar', async ({ p }) => {
    await mula(p, 'sederhana');
    await kadTiruan(p, 5, 1000 / 30); await p.maju(30000);
    expect(await lebar(p)).toBe(1790);
    expect(await p.keadaan(() => window.__ubah)).toBeLessThanOrEqual(2);
  });

  test('bingkai yang tersekat sekali-sekala tidak mengaburkan gambar', async ({ p }) => {
    await mula(p, 'sederhana');
    // 44 bingkai sesaat, tetapi satu bingkai tersekat 300 ms pada setiap saat: purata biasa hanya kira-kira 34
    await p.keadaan(() => {
      const r = window.__uji.G().renderer, asal = r.setPixelRatio; let sekat = 1000;
      window.__ubah = 0;
      r.setPixelRatio = function (n) { window.__ubah++; return asal.call(this, n); };
      window.requestAnimationFrame = (fn) => { sekat -= 1000 / 44; const lama = sekat <= 0 ? 300 : 1000 / 44; if (sekat <= 0) sekat = 1000; return setTimeout(() => fn(performance.now()), lama); };
    });
    await p.maju(20000);
    expect([await lebar(p), await p.keadaan(() => window.__ubah)]).toEqual([1790, 0]);
  });

  test('jeda panjang tidak dikira sebagai perlahan, dan main semula mengekalkan ketajaman', async ({ p }) => {
    await mula(p, 'sederhana');
    await kadTiruan(p, 21.4); await p.maju(6000);
    const dahulu = await lebar(p);
    await p.jeda(); await p.maju(5000); await p.sambung(); await p.maju(5000);
    expect(await lebar(p)).toBe(dahulu);
    await p.jeda(); await p.keluar(); await p.mula('darurat');
    expect(await lebar(p)).toBe(dahulu);
  });

  test('membesarkan tetingkap semasa bermain tidak menjadikan gambar terlalu kabur', async ({ p }) => {
    await p.page.setViewportSize({ width: 700, height: 400 });
    await mula(p, 'sederhana');
    await kadTiruan(p, 21.4); await p.maju(4000);
    await p.page.setViewportSize({ width: 1432, height: 734 });
    await expect.poll(() => lebar(p)).toBeGreaterThan(1000);
    await p.maju(4000);
    expect(await lebar(p)).toBeGreaterThan(1300);
    expect(await laju(p, 10)).toBeGreaterThanOrEqual(40);
  });

  test('grafik asal (?asal=1) tidak diubah', async ({ p }) => {
    await mula(p, 'sederhana', '/?asal=1');
    await kadTiruan(p, 21.4); await p.maju(10000);
    expect([await lebar(p), await p.keadaan(() => window.__ubah)]).toEqual([1790, 0]);
  });
});

test.describe('semua grafik disediakan sebelum permainan bermula', () => {
  test.use({ viewport: { width: 160, height: 90 } });
  // shader dan tekstur yang baru disediakan semasa bermain membuat permainan tersekat 100 hingga 300 ms pada komputer riba pemilik
  const bilangan = (p) => p.keadaan(() => { const { programs, memory } = window.__uji.G().renderer.info; return { shader: programs.length, tekstur: memory.textures }; });

  for (const kualiti of ['rendah', 'sederhana', 'tinggi']) test(`melihat sekeliling dan bertemu musuh tidak menyediakan apa-apa lagi (${kualiti})`, async ({ p }) => {
    await p.buka({ akar: PERCUBAAN, kualiti });
    await p.mula('darurat');
    const awal = await bilangan(p);
    await p.keadaan(() => { const G = window.__uji.G(); G.pemain.kebal = 1e9; G.peringkat = 1; G.adaKedua = true; G.misi.peringkat[1].mula(); });
    await p.maju(2500);
    expect(await p.keadaan(() => window.__uji.G().musuh.length)).toBeGreaterThan(0);
    for (let i = 0; i < 8; i++) await p.keadaan((i) => { const G = window.__uji.G(), r = G.renderer, kosong = r.render; G.yaw = i * Math.PI / 4; r.render = window.__lukisAsal; window.__maju(17); r.render = kosong; }, i);
    expect(await bilangan(p)).toEqual(awal);
  });

  // compile() dalam ujian di bawah tidak menyentuh peta bayang, jadi bayang disemak dengan melukis bingkai sebenar
  test('bayang orang yang dekat dan jauh sudah disediakan', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN, kualiti: 'sederhana' });
    await p.mula('darurat');
    const h = await p.keadaan(() => {
      const { G } = window.__uji, g = G(), r = g.renderer, awal = r.info.programs.length, kosong = r.render, jauh = new Set();
      g.pemain.kebal = 1e9;
      for (const z of [-14.8, 8, 24, -14.8]) {
        Object.assign(g.pemain, { x: 0, z });
        r.render = window.__lukisAsal;
        for (let i = 0; i < 16; i++) window.__maju(17); // bayang langit hanya dikemas kini setiap lapan bingkai
        r.render = kosong;
        g.rakan.forEach((k) => jauh.add(k.o.hampir));
      }
      return { baharu: r.info.programs.slice(awal).map((x) => x.type), keduaDua: jauh.size };
    });
    expect(h).toEqual({ baharu: [], keduaDua: 2 });
  });

  test('tiada shader baharu sepanjang misi, termasuk kebakaran', async ({ p }) => {
    test.setTimeout(120000);
    await p.buka({ akar: PERCUBAAN, kualiti: 'sederhana' });
    await p.mula('darurat');
    const h = await p.keadaan(async () => {
      const { G, bunuh, guna } = window.__uji, r = G().renderer, awal = r.info.programs.length, lewat = [];
      // compile() menyediakan shader bagi semua objek tanpa melukisnya
      const semak = (g) => {
        const sasaran = r.getRenderTarget(), sorok = [];
        r.setRenderTarget(g.pasca.comp.readBuffer);
        g.scene.traverse((o) => { if (!o.visible && !o.isLight) { sorok.push(o); o.visible = true; } });
        r.compile(g.scene, g.camera);
        sorok.forEach((o) => { o.visible = false; });
        r.setRenderTarget(sasaran);
        if (r.info.programs.length > awal + lewat.length) lewat.push(`peringkat ${g.peringkat}, ${g.masa.toFixed(1)} s`);
      };
      for (let i = 0; i < 6000; i++) {
        const g = G();
        if (!g || g.tamat) return { tamat: true, lewat };
        const kad = document.querySelector('#lapisCatatan.aktif button'); if (kad) kad.click();
        g.pemain.kebal = 9;
        const s = g.objektif.sasaran; if (s) { g.pemain.x = s.x; g.pemain.z = s.z; }
        if (g.zonAktif) guna(); else if (s) g.yaw += 0.6; // pandang sekeliling: sesetengah mesej muncul hanya apabila pemain memandang ke arahnya
        g.musuh.forEach((m) => { if (['mara', 'berlindung', 'serbu'].includes(m.keadaan) && Math.random() < 0.05) bunuh(m, true); });
        window.__maju(100);
        if (i % 10 === 0) semak(g);
        if (i % 50 === 0) await null;
      }
      return { tamat: false, lewat };
    });
    expect(h).toEqual({ tamat: true, lewat: [] });
  });

  test('penyediaan tidak meninggalkan apa-apa dalam permainan', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN, kualiti: 'sederhana' });
    // rekod keadaan setiap objek sejurus sebelum bingkai pertama, kemudian bandingkan selepas permainan bermula
    await p.keadaan(() => {
      const misi = window.MISI['bukit-kepong'], mula = misi.peringkat[0].mula, potret = (G) => {
        const d = [], bahagian = new Set();
        // versi dekat atau jauh seseorang dipilih oleh permainan sendiri pada bingkai pertama; ia mesti sepadan dengan apa yang direkodkan pada orang itu
        for (const o of window.Pelakon.semua()) {
          for (const m of [...o.dekat, ...o.jauh]) bahagian.add(m);
          d.push([o.g.uuid, !!o.g.parent, o.g.visible, o.dekat.every((m) => m.visible === o.hampir), o.jauh.every((m) => m.visible === !o.hampir)].join());
          if (!o.g.parent) o.g.traverse((m) => d.push([m.uuid, m.frustumCulled].join()));
        }
        G.scene.traverse((o) => d.push([o.uuid, bahagian.has(o) ? 'orang' : o.visible, o.frustumCulled].join()));
        G.sceneModel.traverse((o) => d.push([o.uuid, o.frustumCulled].join())); // sebahagian raifel disorokkan oleh permainan sendiri pada bingkai pertama
        return d.join('\n');
      };
      window.__potret = potret;
      misi.peringkat[0].mula = function (...a) { const h = mula.apply(this, a); window.__sebelum = potret(window.__G()); return h; };
      const pasang = misi.pasang; misi.pasang = (api) => { window.__G = () => api.G; return pasang(api); };
    });
    await p.mula('darurat');
    const h = await p.keadaan(() => { const G = window.__uji.G(); return { sama: window.__potret(G) === window.__sebelum, musuh: G.musuh.length, tracer: G.tracer.filter((t) => t.l.visible).length, senjata: G.senjataList.filter((k) => G.model[k].visible).length }; });
    expect(h).toEqual({ sama: true, musuh: 0, tracer: 0, senjata: 1 });
  });
});

test.describe('kualiti permulaan', () => {
  const kad = (p, nama) => p.page.addInitScript((nama) => {
    const asal = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (n) { return n === 0x9246 ? nama : asal.call(this, n); }; // UNMASKED_RENDERER_WEBGL
  }, nama);
  const dipilih = (p) => p.keadaan(() => document.querySelector('#pilihKualiti [aria-pressed="true"]').dataset.k);
  const tanpaSimpanan = (p) => p.page.addInitScript(() => localStorage.removeItem('perangSejarah.v1'));
  const IRIS = 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)';

  test('dipilih mengikut kad grafik', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    const h = await p.keadaan(() => Object.fromEntries([
      'ANGLE (NVIDIA, NVIDIA GeForce GTX 1660 (0x00002184) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Laptop GPU Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (AMD, AMD Radeon RX 6600 (0x000073FF) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (Intel, Intel(R) Arc(TM) A750 Graphics (0x000056A1) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (NVIDIA, NVIDIA GeForce MX250 (0x00001D13) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)', 'Apple GPU', '',
      'ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (Intel, Intel(R) HD Graphics 4000 (0x00000166) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', 'ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'llvmpipe (LLVM 15.0.7, 256 bits)'
    ].map((n) => [n, window.Percubaan.kualitiBagi(n)])));
    expect(Object.values(h), JSON.stringify(h, null, 1)).toEqual([...Array(4).fill('tinggi'), ...Array(6).fill('sederhana'), ...Array(5).fill('rendah')]);
  });

  test('komputer riba dengan grafik terbina bermula pada Sederhana', async ({ p }) => {
    await kad(p, IRIS); await p.buka({ akar: PERCUBAAN, kualiti: 'tinggi', }); await tanpaSimpanan(p); await p.page.reload();
    expect(await dipilih(p)).toBe('sederhana');
  });

  test('pilihan pemain yang disimpan sentiasa digunakan', async ({ p }) => {
    await kad(p, IRIS); await p.buka({ akar: PERCUBAAN, kualiti: 'tinggi' });
    expect(await dipilih(p)).toBe('tinggi');
  });

  test.describe('skrin tajam', () => {
    test.use({ viewport: { width: 1432, height: 734 }, deviceScaleFactor: 2 });
    test('grafik terbina bermula dekat dengan ketajaman akhirnya', async ({ p }) => {
      await kad(p, IRIS); await p.buka({ akar: PERCUBAAN, kualiti: 'sederhana' }); await p.mula('darurat');
      const [w, h] = await p.keadaan(() => { const c = window.__uji.G().renderer.domElement; return [c.width, c.height]; });
      expect(w * h).toBeGreaterThan(1050000); expect(w * h).toBeLessThan(1150000);
    });
  });
});

test.describe('pembilang dan ujian kelajuan', () => {
  test.use({ viewport: { width: 480, height: 270 } });
  // tekan F3 dan pulangkan sama ada pelayar dihalang daripada membuka kotak cariannya
  const f3 = (p) => p.keadaan(() => { const e = new KeyboardEvent('keydown', { code: 'F3', key: 'F3', bubbles: true, cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; });
  const panel = (p) => p.page.locator('#ukur');

  test('F3 membuka dan menutup pembilang', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    expect(await f3(p)).toBe(true);
    await expect(panel(p)).toBeHidden(); // tiada permainan, tiada apa untuk dikira
    await p.mula('darurat', 'tempur', { lukis: true });
    await expect(panel(p)).toBeHidden();
    expect(await f3(p)).toBe(true);
    await p.maju(1000);
    await expect(panel(p)).toBeVisible();
    const teks = await panel(p).innerText(), nombor = (re) => Number((re.exec(teks) || [])[1]?.replaceAll(',', ''));
    expect(nombor(/([\d.]+) bingkai sesaat/), teks).toBeGreaterThan(50); // jam palsu: tepat 60
    expect(nombor(/([\d.]+) ms/), teks).toBeCloseTo(16.7, 0);
    expect(nombor(/([\d,]+) lukisan/), teks).toBeGreaterThan(50); // keseluruhan bingkai, bukan laluan terakhir sahaja
    expect(nombor(/([\d,]+) segi tiga/), teks).toBeGreaterThan(50000);
    expect(await f3(p)).toBe(true);
    await expect(panel(p)).toBeHidden();
    expect(await p.keadaan(() => window.__uji.G().renderer.info.autoReset)).toBe(true);
  });

  test('pembilang menyimpan purata 10 saat terakhir bermain, dan jeda tidak mengubahnya', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    await p.keadaan(() => { window.__uji.G().pemain.kebal = 1e9; window.__ms = 20; window.requestAnimationFrame = (fn) => setTimeout(() => fn(performance.now()), window.__ms); });
    await p.maju(100); await f3(p);
    const baris = () => p.keadaan(() => document.getElementById('ukurAkhir').textContent), kelajuan = (ms) => p.keadaan((n) => { window.__ms = n; }, ms);
    await p.maju(600); expect(await baris()).toMatch(/^1 saat terakhir/); // belum cukup 10 saat: nyatakan tempoh sebenar
    await p.maju(14400);
    expect(await baris()).toBe('10 saat terakhir: purata 50, paling perlahan 50 · saiz lukisan 384 × 216');
    await kelajuan(40); await p.maju(3000); // tiga saat pada 25 bingkai sesaat: (7 × 50 + 3 × 25) / 10
    const [, purata, paling] = /purata (\d+), paling perlahan (\d+)/.exec(await baris()).map(Number);
    expect(purata).toBeGreaterThanOrEqual(41); expect(purata).toBeLessThanOrEqual(44); expect(paling).toBe(25);
    // pemain menekan Esc untuk membaca atau mengambil gambar: bingkai yang perlahan semasa jeda tidak dikira
    await p.jeda(); await kelajuan(20); await p.maju(100); const dijeda = await baris();
    await kelajuan(200); await p.maju(6000); expect(await baris()).toBe(dijeda);
    await kelajuan(20); await p.sambung(); await p.maju(11000);
    expect(await baris()).toBe('10 saat terakhir: purata 50, paling perlahan 50 · saiz lukisan 384 × 216');
    await f3(p); await f3(p); expect(await baris()).toBe(''); // dibuka semula: mula mengira dari awal
  });

  test('ujian kelajuan 60 saat memberi keputusan yang boleh disalin', async ({ p }) => {
    test.setTimeout(150000);
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    // 3600 bingkai tanpa kad grafik terlalu lama, jadi lukisan diganti dengan kiraan yang diketahui: 2 panggilan render setiap bingkai
    await p.keadaan(() => { const r = window.__uji.G().renderer; r.render = () => { r.info.render.calls += 3; r.info.render.triangles += 700; }; });
    const potret = () => p.keadaan(() => { const G = window.__uji.G(); return { x: G.pemain.x, z: G.pemain.z, nyawa: G.pemain.nyawa, yaw: G.yaw, pitch: G.pitch, peringkat: G.peringkat, titikSemak: G.titikSemak, musuhSama: G.musuh === window.__musuh && G.gelombang === window.__gelombang, senjata: G.senjata, isi: G.isi, objektif: G.objektif.teks, adaKedua: G.adaKedua, peluru: JSON.stringify(G.peluru), kad: !!G.kad, jeda: G.jeda, gelombang: !!G.gelombang }; });
    // ujian dimulakan di tengah-tengah pertempuran
    await p.keadaan(() => { const G = window.__uji.G(); G.peringkat = G.titikSemak = 1; G.adaKedua = true; G.misi.peringkat[1].mula(); G.pemain.kebal = 99; });
    await p.maju(4000);
    await p.keadaan(() => { const G = window.__uji.G(); Object.assign(G.pemain, { x: 2, z: -14.8, nyawa: 55, masaCedera: 0 }); G.yaw = 1; G.pitch = 0.1; G.peluru.raifel.kelopak = 4; window.__musuh = G.musuh; window.__gelombang = G.gelombang; });
    await p.maju(100);
    expect(await p.keadaan(() => window.__musuh.length)).toBeGreaterThan(0);
    const dahulu = await potret();
    const luar = []; p.page.on('request', (r) => luar.push(r.url()));
    await f3(p);
    await panel(p).getByRole('button', { name: 'Ujian kelajuan 60 saat' }).click();
    await p.maju(1000);
    // pemain berdiri di kubu selatan, bukan di dalam dinding atau karung pasir
    const ruang = await p.keadaan(() => { const G = window.__uji.G(), { x, z } = G.pemain, s = G.misi.susun.posisi.selatan; return { kotak: Math.min(...G.kotak.map((k) => Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1)))), kubu: Math.hypot(x - s.x, z - s.z) }; });
    expect(ruang.kotak).toBeGreaterThanOrEqual(0.38); expect(ruang.kubu).toBeLessThan(2.5);
    const arah = [], tengah = [];
    for (let i = 0; i < 12; i++) {
      await p.keadaan(() => { window.__uji.API.cederakanPemain(1000); for (const code of ['KeyR', 'Digit2', 'KeyW']) document.body.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); });
      await p.maju(5000);
      const h = await p.keadaan(() => { const G = window.__uji.G(); return { yaw: G.yaw, x: G.pemain.x, z: G.pemain.z, kalah: G.kalah, peringkat: G.peringkat, musuh: G.musuh.length }; });
      if (i < 11) { arah.push(h.yaw); tengah.push(h); }
    }
    expect(tengah.every((h) => h.peringkat === 1 && !h.kalah && Math.hypot(h.x + 12, h.z + 7) < 1.6), JSON.stringify(tengah)).toBe(true);
    expect(Math.max(...tengah.map((h) => h.musuh))).toBeGreaterThan(2);
    expect(Math.abs(arah[10] - arah[0])).toBeCloseTo(4 * Math.PI * 50 / 60, 0); // dua pusingan penuh dalam 60 saat
    const k = await p.keadaan(() => window.Ukur.keputusan);
    expect(Object.keys(k).sort()).toEqual(['kadGrafik', 'kualiti', 'lebar', 'lukisan', 'purata', 'segiTiga', 'terendah1', 'tersekat', 'tinggi']);
    for (const [n, v] of Object.entries(k)) expect(v, n).toBeTruthy();
    expect(k.purata).toBeCloseTo(60, 0); expect(k.terendah1).toBeLessThanOrEqual(k.purata + 0.1);
    expect([k.lukisan, k.segiTiga]).toEqual([6, 1400]);
    expect(k.kualiti).toBe('rendah'); expect([k.lebar, k.tinggi]).toEqual([480, 270]); // 60 bingkai sesaat, jadi ketajaman naik daripada 0.8 kepada had skrin
    expect(k.tersekat).toEqual([]);
    const teks = await panel(p).getByRole('textbox').inputValue();
    for (const v of ['bingkai sesaat', '480 × 270', 'Rendah', k.kadGrafik]) expect(teks).toContain(v);
    await p.keadaan(() => { window.__salin = null; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__salin = t; } } }); });
    await panel(p).getByRole('button', { name: 'Salin' }).click();
    expect(await p.keadaan(() => window.__salin)).toBe(teks);
    expect(luar).toEqual([]); // tiada apa dihantar ke mana-mana
    expect(await potret()).toEqual(dahulu);
    expect(await p.keadaan(() => window.__musuh.filter((m) => m.keadaan !== 'hilang').every((m) => m.o.g.visible && m.o.g.parent))).toBe(true);
    // selepas balai terbakar keputusannya tidak boleh dibandingkan lagi
    await p.keadaan(() => { window.__uji.G().peringkat = 3; }); await f3(p); await f3(p);
    await expect(panel(p).getByRole('button', { name: 'Ujian kelajuan 60 saat' })).toBeHidden();
  });

  test('ujian kelajuan menyenaraikan setiap kali permainan tersekat', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    await p.keadaan(() => {
      const mula = performance.now(), sekat = [[10000, 150], [30000, 220]]; // dua bingkai yang lambat
      let bila = -1, lama = 0;
      window.requestAnimationFrame = (fn) => { // semua fungsi dalam bingkai yang sama mendapat masa yang sama
        const kini = performance.now();
        if (kini !== bila) { bila = kini; lama = sekat.length && kini - mula > sekat[0][0] ? sekat.shift()[1] : 1000 / 60; }
        return setTimeout(() => fn(performance.now()), lama);
      };
      window.Ukur.ujian60();
    });
    await p.maju(62000);
    const k = await p.keadaan(() => window.Ukur.keputusan), teks = await panel(p).getByRole('textbox').inputValue();
    expect(k.tersekat.map((x) => x.ms), teks).toEqual([150, 220]);
    expect(k.tersekat[0].saat).toBeCloseTo(10, 0); expect(k.tersekat[1].saat).toBeCloseTo(30, 0);
    for (const x of k.tersekat) expect(Object.keys(x).sort()).toEqual(['arah', 'geometri', 'lukisan', 'ms', 'pemproses', 'saat', 'shader', 'tajam', 'tekstur']);
    expect(teks).toContain('Tersekat: 2 kali'); expect(teks).toMatch(/10\.\d s: 150 ms/); expect(teks).toMatch(/30\.\d s: 220 ms/);
    expect(teks).toContain('Kerja pemproses:');
  });

  test('ujian kelajuan dihentikan jika pemain menjeda atau keluar', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    await f3(p);
    const mula = () => panel(p).getByRole('button', { name: 'Ujian kelajuan 60 saat' }).click();
    await mula(); await p.maju(5000);
    await p.jeda(); await p.maju(200);
    await expect(panel(p)).toContainText('Ujian dihentikan');
    expect(await p.keadaan(() => window.__uji.G().peringkat)).toBe(0);
    await mula(); // butang itu menyambung permainan yang dijeda
    await p.maju(2000);
    expect(await p.keadaan(() => [window.__uji.G().jeda, window.__uji.G().peringkat, document.getElementById('lapisJeda').classList.contains('aktif')])).toEqual([false, 1, false]);
    await p.jeda(); await p.keluar(); await p.maju(500);
    await expect(panel(p)).toBeHidden();
    await p.mula('darurat'); await p.maju(2000); // permainan baharu tidak mewarisi ujian lama
    expect(await p.keadaan(() => window.__uji.G().peringkat)).toBe(0);
  });

  test('tiada ujian kelajuan dalam mod Jelajah', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat', 'jelajah');
    await f3(p); await p.maju(500);
    await expect(panel(p)).toBeVisible();
    await expect(panel(p).getByRole('button', { name: 'Ujian kelajuan 60 saat' })).toBeHidden();
  });
});
