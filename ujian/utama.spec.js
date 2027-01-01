// Halaman utama (binaan/laman): komputer mendapat enjin baharu, telefon mendapat permainan asal. Juga kemajuan pemain yang dibawa ke enjin baharu.
'use strict';
const fs = require('fs'), path = require('path');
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

// ---------- kemajuan ----------
test.describe('kemajuan pemain', () => {
  const UTAMA = 'perangSejarah.v1', CUBA = 'perangSejarah.percubaan.v1';
  // pelayar ujian tiada kad grafik, jadi kualiti mengikut kad ialah 'rendah' melainkan nama kad diganti
  const kad = (p, nama) => p.page.addInitScript((nama) => {
    const asal = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (n) { return n === 0x9246 ? nama : asal.call(this, n); };
  }, nama);
  const IRIS = 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)';
  const buka = async (p, simpanan) => {
    await kad(p, IRIS); await p.buka({ akar: PERCUBAAN, simpanan: null });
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
    await buka(p, { [UTAMA]: '{rosak', [CUBA]: 'null' });
    expect(await kualiti(p)).toBe('sederhana');
  });
});
