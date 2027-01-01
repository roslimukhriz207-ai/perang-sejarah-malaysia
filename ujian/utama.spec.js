// Halaman utama (binaan/laman): komputer mendapat enjin baharu, telefon mendapat permainan asal. Juga kemajuan pemain yang dibawa ke enjin baharu.
'use strict';
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const { test, expect } = require('./bantu');

const AKAR = path.join(__dirname, '..'), LAMAN = 'binaan/laman', PERCUBAAN = 'binaan/percubaan';
const TELEFON = { viewport: { width: 740, height: 360 }, isMobile: true, hasTouch: true };
const SKRIP = [...fs.readFileSync(path.join(AKAR, 'web/index.html'), 'utf8').matchAll(/<script src="([^"]+)">/g)].map((m) => '/' + m[1]);

const catat = (p) => { const minta = []; p.page.on('request', (r) => minta.push(new URL(r.url()).pathname)); return minta; };
const enjin = (p) => expect.poll(() => p.keadaan(() => !!document.getElementById('pilihKualiti').querySelector('[aria-pressed="true"]') && window.THREE.REVISION).catch(() => null)).toBeTruthy().then(() => p.keadaan(() => window.THREE.REVISION));
const tiadaWebGL2 = () => { const asal = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (j, ...a) { return j === 'webgl2' ? null : asal.call(this, j, ...a); }; };

test.describe('komputer', () => {
  test('mendapat enjin baharu, dan misi Bukit Kepong menemui semua failnya', async ({ p }) => {
    const minta = catat(p);
    await p.buka({ akar: LAMAN });
    expect(await enjin(p)).toBe('188');
    await p.mula('darurat');
    expect(await p.keadaan(() => window.Percubaan.perlu.filter((n) => !window.Aset.ada(n)).filter((n) => !n.endsWith('-normal')))).toEqual([]);
    expect(minta.filter((f) => SKRIP.includes(f))).toEqual([]);
  });

  test('tidak lagi disebut percubaan', async ({ p }) => {
    await p.buka({ akar: LAMAN }); await enjin(p);
    expect(await p.keadaan(() => [document.title, document.getElementById('skrinUtama').innerText].join(' '))).not.toMatch(/percubaan/i);
    await expect(p.page.locator('#notaRekaan')).toHaveText('Wajah dan dialog semua watak ialah rekaan.');
    // tidak semua seni dibuat sendiri pada enjin baharu
    expect(await p.keadaan(() => document.getElementById('skrinTentang').textContent)).toMatch(/Poly Haven dan komuniti MakeHuman \(lesen CC0\)/);
  });

  test('tanpa WebGL 2 mendapat permainan asal', async ({ p }) => {
    await p.page.addInitScript(tiadaWebGL2);
    const minta = catat(p);
    await p.buka({ akar: LAMAN });
    expect(await enjin(p)).toBe('128');
    expect(minta.filter((f) => f.startsWith('/percubaan/'))).toEqual([]);
  });

  for (const [nama, isi] of [['tidak dapat dimuat turun', null], ['berhenti dengan ralat', 'throw new Error("rosak")']]) test(`mendapat permainan asal jika enjin baharu ${nama}`, async ({ p }) => {
    await p.buka({ akar: LAMAN, ganti: { '/percubaan/permainan.js': isi } });
    expect(await enjin(p)).toBe('128');
    p.ralat.length = 0; // ralat yang dibuat oleh ujian ini sendiri
    await p.mula('darurat');
  });

  test('pelayar yang tidak memahami JavaScript baharu mendapat permainan asal', async ({ p }) => {
    await p.page.addInitScript(() => { window.Function = new Proxy(Function, { construct(t, a) { if (String(a[a.length - 1]).includes('?.')) throw new SyntaxError('uji'); return Reflect.construct(t, a); } }); });
    await p.buka({ akar: LAMAN });
    expect(await enjin(p)).toBe('128');
  });

  test('muat turun yang gagal sekali tidak mengunci pemain pada permainan asal', async ({ p }) => {
    const ganti = { '/percubaan/permainan.js': null };
    await p.buka({ akar: LAMAN, ganti }); expect(await enjin(p)).toBe('128');
    p.ralat.length = 0; delete ganti['/percubaan/permainan.js'];
    await p.page.reload(); expect(await enjin(p)).toBe('188');
  });

  test('alamat ?enjin=lama membuka permainan asal', async ({ p }) => {
    await p.buka({ akar: LAMAN, laluan: '/?enjin=lama' });
    expect(await enjin(p)).toBe('128');
  });

  test('pemain yang tidak dapat memuat turun Bukit Kepong boleh memainkan misi versi lama', async ({ p }) => {
    await p.buka({ akar: LAMAN, ganti: { '/percubaan/aset/polis.glb': null } }); await enjin(p);
    await p.bukaMisi('darurat', 'tempur'); await p.tekan('#naratifLangkau');
    await expect(p.page.locator('#pemuatRalat')).toBeVisible({ timeout: 30000 });
    p.ralat.length = 0; // ralat yang dibuat oleh ujian ini sendiri
    await p.tekan('#btnPemuatLama');
    await expect.poll(() => new URL(p.page.url()).search).toBe('?enjin=lama');
    expect(await enjin(p)).toBe('128');
    await p.mula('darurat');
    expect(await p.keadaan(() => window.__uji.G().misi.id || 'bukit-kepong')).toBe('bukit-kepong');
  });

  // pelayar menyimpan fail lama selama 10 minit selepas laman dikemas kini
  test('alamat fail enjin baharu berubah apabila failnya berubah', () => {
    const versi = [...fs.readFileSync(path.join(AKAR, LAMAN, 'index.html'), 'utf8').matchAll(/VERSI = '(.*?)'/g)].map((m) => m[1]);
    const sidik = crypto.createHash('sha256'); for (const f of ['permainan.js', 'css/percubaan.css']) sidik.update(fs.readFileSync(path.join(AKAR, LAMAN, 'percubaan', f)));
    expect(versi).toEqual(['?v=' + sidik.digest('hex').slice(0, 8)]);
  });

  test('pautan percubaan yang lama membawa pemain ke halaman utama', async ({ p }) => {
    await p.buka({ akar: LAMAN, laluan: '/percubaan/?asal=1' });
    await expect.poll(() => { const u = new URL(p.page.url()); return u.pathname + u.search; }).toBe('/?asal=1');
    expect(await enjin(p)).toBe('188');
  });
});

test.describe('telefon', () => {
  test.use(TELEFON);
  test('menjalankan skrip yang sama seperti permainan asal, mengikut susunan, dan tiada yang lain', async ({ p }) => {
    const minta = catat(p);
    await p.buka({ akar: LAMAN });
    expect(await enjin(p)).toBe('128');
    expect(await p.keadaan(() => [...document.scripts].filter((s) => s.src).map((s) => new URL(s.src).pathname))).toEqual(SKRIP);
    await p.mula('darurat');
    expect(minta.filter((f) => f.startsWith('/percubaan/'))).toEqual([]);
    expect(await p.keadaan(() => [!!window.Percubaan, document.body.classList.contains('komputer')])).toEqual([false, false]);
  });
});

test.describe('telefon dengan pen', () => {
  test.use({ viewport: { width: 740, height: 360 }, userAgent: 'Mozilla/5.0 (Linux; Android 15; SM-S938B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' });
  test('mendapat permainan asal walaupun pelayarnya mengaku mempunyai tetikus', async ({ p }) => {
    await p.buka({ akar: LAMAN });
    expect(await enjin(p)).toBe('128');
  });
});

// Tablet yang menyebut dirinya komputer: iPad ialah 'Macintosh', dan tablet Android yang besar ialah 'Linux'. Pen atau pad sentuh membuatnya mengaku mempunyai tetikus.
test.describe('tablet dengan pen atau pad sentuh', () => {
  const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Safari/605.1.15';
  const chrome = (sistem) => `Mozilla/5.0 (${sistem}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36`;
  for (const [nama, userAgent, kasar, titik, jangka] of [
    ['iPad', MAC, true, 5, '128'], ['iPad dengan pad sentuh sebagai penunjuk utama', MAC, false, 5, '128'], ['tablet Android yang besar', chrome('X11; Linux x86_64'), true, 5, '128'],
    ['komputer Mac', MAC, false, 0, '188'], ['tablet Windows', chrome('Windows NT 10.0; Win64; x64'), true, 10, '188'], ['Chromebook', chrome('X11; CrOS x86_64 14541.0.0'), true, 10, '188']
  ]) test.describe(nama, () => {
    test.use({ userAgent });
    test(jangka === '128' ? 'mendapat permainan asal' : 'mendapat enjin baharu', async ({ p }) => {
      await p.page.addInitScript(([kasar, titik]) => {
        const asal = window.matchMedia.bind(window);
        window.matchMedia = (q) => (q === '(pointer: coarse)' ? { matches: kasar } : q === '(any-pointer: fine)' ? { matches: true } : asal(q));
        Object.defineProperty(navigator, 'maxTouchPoints', { get: () => titik });
      }, [kasar, titik]);
      await p.buka({ akar: LAMAN });
      expect(await enjin(p)).toBe(jangka);
    });
  });
});

// ---------- kemajuan ----------
test.describe('kemajuan pemain', () => {
  const UTAMA = 'perangSejarah.v1', CUBA = 'perangSejarah.percubaan.v1';
  // pelayar ujian tiada kad grafik, jadi kualiti mengikut kad ialah 'rendah' melainkan nama kad diganti
  const kad = (p, nama) => p.page.addInitScript((nama) => {
    const asal = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (n) { return n === 0x9246 ? nama : asal.call(this, n); };
  }, nama);
  const IRIS = 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)';
  const buka = async (p, simpanan, nama = IRIS) => {
    await kad(p, nama); await p.buka({ akar: PERCUBAAN, simpanan: null });
    await p.keadaan((s) => { localStorage.clear(); for (const k in s) localStorage.setItem(k, typeof s[k] === 'string' ? s[k] : JSON.stringify(s[k])); }, simpanan);
    await p.page.reload();
  };
  const baca = (p) => p.keadaan((k) => JSON.parse(localStorage.getItem(k)), UTAMA);
  const kualiti = (p) => p.keadaan(() => document.querySelector('#pilihKualiti [aria-pressed="true"]').dataset.k);
  const LAMA = { catatan: ['sten', 'bantuan'], selesai: ['melaka'], kualiti: 'tinggi', kepekaan: 1.4, suaraMati: true };

  test('daripada permainan asal kekal, tetapi kualiti Tinggi yang lama tidak dibawa', async ({ p }) => {
    await buka(p, { [UTAMA]: LAMA });
    expect(await baca(p)).toMatchObject({ selesai: ['melaka'], kepekaan: 1.4, enjin: 2 });
    expect((await baca(p)).catatan).toEqual(expect.arrayContaining(['sten', 'bantuan']));
    expect(await kualiti(p)).toBe('sederhana');
  });

  test('pemain yang memilih Rendah dahulu kekal pada Rendah', async ({ p }) => {
    await buka(p, { [UTAMA]: { ...LAMA, kualiti: 'rendah' } });
    expect(await kualiti(p)).toBe('rendah');
  });

  test('daripada percubaan digabungkan sekali, bersama kualiti yang dipilih di situ', async ({ p }) => {
    await buka(p, { [UTAMA]: LAMA, [CUBA]: { catatan: ['rekaan', 'sten', 'keluarga'], selesai: ['darurat', 'melaka'], kualiti: 'tinggi', kepekaan: 0.8 } });
    const d = await baca(p);
    expect([d.selesai.slice().sort(), d.catatan.slice().sort(), d.kepekaan]).toEqual([['darurat', 'melaka'], ['bantuan', 'keluarga', 'rekaan', 'sten'], 0.8]);
    expect(await kualiti(p)).toBe('tinggi');
    // kemajuan yang dipadam selepas itu tidak kembali
    await p.tekan('#btnPadamKemajuan'); await p.tekan('#btnPadamKemajuan'); await p.page.reload();
    expect((await baca(p)).selesai).toEqual([]);
  });

  test('komputer yang kuat kekal pada Tinggi', async ({ p }) => {
    await buka(p, { [UTAMA]: LAMA }, 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Laptop GPU Direct3D11 vs_5_0 ps_5_0, D3D11)');
    expect(await kualiti(p)).toBe('tinggi');
  });

  test('tetapan percubaan yang tidak pernah diubah tidak menggantikan pilihan pemain', async ({ p }) => {
    await buka(p, { [UTAMA]: { ...LAMA, kualiti: 'rendah', kelantangan: 0.3, terbalikY: true }, [CUBA]: { catatan: ['rekaan'], selesai: [], kualiti: 'sederhana', kepekaan: 1, kelantangan: 0.8, terbalikY: false, suara: false, suaraMati: true } });
    expect(await baca(p)).toMatchObject({ kepekaan: 1.4, kelantangan: 0.3, terbalikY: true, kualiti: 'rendah' });
  });

  test('kualiti yang dipilih pada enjin baharu kekal, juga bagi pemain baharu', async ({ p }) => {
    await buka(p, {});
    expect(await kualiti(p)).toBe('sederhana');
    await p.tekan('#pilihKualiti [data-k="tinggi"]'); await p.page.reload();
    expect(await kualiti(p)).toBe('tinggi');
  });

  for (const [siapa, asal, cuba] of [['permainan asal', { ...LAMA, suaraMati: undefined, suara: true }, { suara: false, suaraMati: true }], ['percubaan', { ...LAMA, suara: false }, { suara: true }]])
    test(`suara watak yang lama tidak hidup semula daripada ${siapa}`, async ({ p }) => {
      await buka(p, { [UTAMA]: asal, [CUBA]: cuba });
      expect((await p.keadaan(() => document.getElementById('suaraWatak').textContent)).trim()).toBe('Mati');
    });

  test('simpanan yang rosak tidak menghalang permainan', async ({ p }) => {
    for (const simpanan of [{ [UTAMA]: '{rosak', [CUBA]: 'null' }, { [UTAMA]: '[1,2]', [CUBA]: '"teks"' }, { [UTAMA]: { catatan: 'sten', selesai: null, kualiti: 7 }, [CUBA]: { catatan: {}, selesai: 3, kualiti: 'x' } }]) {
      await buka(p, simpanan);
      expect(await kualiti(p)).toBe('sederhana');
      expect(await baca(p)).toMatchObject({ catatan: [], selesai: [] });
    }
  });
});
