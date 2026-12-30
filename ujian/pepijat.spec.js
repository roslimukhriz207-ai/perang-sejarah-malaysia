// Pepijat yang pernah berlaku. Setiap ujian memastikan pepijat itu tidak kembali.
'use strict';
const { test, expect } = require('./bantu');

test.describe('peristiwa misi mengikut jam permainan', () => {
  test('peristiwa permainan lama tidak berlaku dalam permainan baharu', async ({ p }) => {
    await p.buka();
    await p.mula('pd2');
    await p.kePeringkat(4); // banglo terbakar 20 saat selepas peringkat ini bermula
    await p.maju(1000);
    await p.keluar();
    await p.mula('pd2');
    await p.maju(21000);
    expect(await p.apiMenyala()).toEqual([]);
  });

  test('keluar ke menu semasa peristiwa menunggu tidak menimbulkan ralat', async ({ p }) => {
    await p.buka();
    await p.mula('darurat');
    await p.kePeringkat(2);
    await p.keadaan(() => { const G = window.__uji.G(); G.pemain.x = G.posisi.timur.x; G.pemain.z = G.posisi.timur.z; });
    await p.maju(500);
    await p.keluar();
    await p.maju(4000);
    expect(p.ralat).toEqual([]);
  });

  test('peristiwa menunggu semasa jeda, dan berlaku selepas disambung', async ({ p }) => {
    await p.buka();
    await p.mula('pd2');
    await p.keadaan(() => { window.__uji.G().pemain.kebal = 999; });
    await p.kePeringkat(4);
    await p.maju(1000);
    await p.jeda();
    await p.maju(30000);
    expect(await p.apiMenyala()).not.toContain('banglo');
    await p.sambung();
    await p.maju(21000);
    expect(await p.apiMenyala()).toContain('banglo');
  });

  test('mengulang peringkat tidak menggandakan peristiwa', async ({ p }) => {
    await p.buka();
    await p.mula('pd2');
    await p.keadaan(() => { window.__uji.G().pemain.kebal = 999; });
    await p.keadaan(() => {
      window.__sebutan = [];
      new MutationObserver(() => window.__sebutan.push(document.getElementById('dialog').textContent)).observe(document.getElementById('dialog'), { childList: true });
    });
    await p.kePeringkat(4);
    await p.maju(5000);
    await p.keadaan(() => { window.__uji.ulang(); window.__uji.G().pemain.kebal = 999; });
    await p.maju(26000);
    expect(await p.keadaan(() => window.__sebutan.filter((t) => t.includes('Banglo terbakar')).length)).toBe(1);
  });

  test('sari kata permainan lama tidak kekal dalam permainan baharu', async ({ p }) => {
    await p.buka();
    await p.mula('darurat');
    await expect(p.page.locator('#dialog')).toHaveClass(/nampak/);
    await p.keluar();
    await p.mula('darurat', 'jelajah');
    await expect(p.page.locator('#dialog')).not.toHaveClass(/nampak/);
  });
});

test.describe('jeda', () => {
  test('kekunci dilepaskan apabila tetingkap hilang fokus', async ({ p }) => {
    await p.buka();
    await p.mula('darurat');
    await p.keadaan(() => { const G = window.__uji.G(); G.pemain.kebal = 999; G.pemain.x = 0; G.pemain.z = 20; });
    const x = () => p.keadaan(() => window.__uji.G().pemain.x);
    await p.keadaan(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD' })));
    await p.maju(500);
    const bergerak = await x();
    expect(Math.abs(bergerak)).toBeGreaterThan(0.5);
    await p.keadaan(() => window.dispatchEvent(new Event('blur'))); // Alt-Tab: pelayar tidak menghantar keyup
    await p.jeda();
    await p.sambung();
    await p.maju(1000); // sedikit gelinciran dibenarkan
    const berhenti = await x();
    await p.maju(1000);
    expect(await x()).toBeCloseTo(berhenti, 2);
  });

  test('masa jeda tidak dikira dalam masa misi', async ({ p }) => {
    await p.buka();
    await p.mula('darurat');
    await p.keadaan(() => { window.__uji.G().pemain.kebal = 999; });
    await p.maju(10000);
    await p.jeda();
    await p.maju(60000);
    await p.sambung();
    await p.keadaan(() => window.__uji.API.menang());
    await p.maju(1600);
    await p.tekan('#naratifLangkau');
    await expect(p.page.locator('#tamatStat b').first()).toHaveText('0:10');
  });

  test('masa membaca catatan dikira dalam mod jelajah', async ({ p }) => {
    await p.buka();
    await p.mula('darurat', 'jelajah');
    await p.keadaan(() => { const G = window.__uji.G(); const t = G.titikJelajah[0]; G.pemain.x = t.x; G.pemain.z = t.z; });
    await p.maju(10000);
    await expect(p.page.locator('#lapisCatatan')).toHaveClass(/aktif/);
    await p.tekan('#lapisCatatan button');
    await p.keadaan(() => window.__uji.API.menang());
    await p.maju(400);
    await expect(p.page.locator('#tamatStat b').first()).toHaveText('0:10');
  });

  test('permainan dijeda apabila tab atau aplikasi disembunyikan', async ({ p }) => {
    await p.buka();
    await p.mula('darurat');
    await sembunyi(p, true);
    await expect(p.page.locator('#lapisJeda')).toHaveClass(/aktif/);
  });

  test('menu jeda tidak dibuka selepas misi selesai', async ({ p }) => {
    await p.buka();
    await p.mula('darurat');
    await p.keadaan(() => window.__uji.API.menang());
    await p.keadaan(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP' })));
    await expect(p.page.locator('#lapisJeda')).not.toHaveClass(/aktif/);
  });
});

test.describe('butang dalam lapisan', () => {
  test('menu jeda muat pada skrin 1280x720 tanpa skrol', async ({ p }) => {
    await p.page.setViewportSize({ width: 1280, height: 720 });
    await p.buka();
    await p.mula('darurat');
    await p.jeda();
    for (const b of await butang(p, '#lapisJeda', BUTANG_JEDA)) {
      expect(b.tinggi, b.id).toBeGreaterThanOrEqual(48); // tinggi minimum .btn
      expect(b.tinggi, b.id).toBeLessThan(60);
    }
    const kotak = await p.keadaan(() => { const k = document.querySelector('#lapisJeda .kotakLapisan'); return { kandungan: k.scrollHeight, ruang: k.clientHeight }; });
    expect(kotak.kandungan).toBeLessThanOrEqual(kotak.ruang);
  });

  test('butang sebaris dalam lapisan kalah sama lebar', async ({ p }) => {
    await p.page.setViewportSize({ width: 1280, height: 720 });
    await p.buka();
    await semakBarisKalah(p);
  });

  test.describe('telefon', () => {
    test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });

    test('semua butang menu jeda nampak tanpa skrol', async ({ p }) => {
      await p.buka();
      await p.mula('darurat');
      await p.jeda();
      const bawahKotak = await p.keadaan(() => document.querySelector('#lapisJeda .kotakLapisan').getBoundingClientRect().bottom);
      for (const b of await butang(p, '#lapisJeda', BUTANG_JEDA)) expect(b.bawah, b.id).toBeLessThan(bawahKotak);
    });

    test('butang sebaris dalam lapisan kalah sama lebar', async ({ p }) => {
      await p.buka();
      await semakBarisKalah(p);
    });
  });
});

test.describe('bunyi', () => {
  test('suasana dan muzik senyap semasa jeda, dan kembali selepas disambung', async ({ p }) => {
    await pasangMeter(p);
    await p.buka({ jamPalsu: false });
    await p.mula('darurat');
    await p.keadaan(() => { const G = window.__uji.G(); G.tembakanJauh = 0; G.pemain.kebal = 999; });
    await expect.poll(() => aras(p), { timeout: 15000 }).toBeGreaterThan(0.002);
    await p.jeda();
    await expect.poll(() => aras(p), { timeout: 15000 }).toBeLessThan(0.0002);
    await p.sambung();
    await expect.poll(() => aras(p), { timeout: 15000 }).toBeGreaterThan(0.002);
  });

  test('permainan baharu berbunyi selepas keluar daripada menu jeda', async ({ p }) => {
    await pasangMeter(p);
    await p.buka({ jamPalsu: false });
    await p.mula('darurat');
    await p.jeda();
    await p.keluar();
    await p.mula('darurat');
    await expect.poll(() => aras(p), { timeout: 15000 }).toBeGreaterThan(0.002);
  });

  test('bunyi digantung apabila tab disembunyikan, dan kembali apabila dibuka', async ({ p }) => {
    await pasangMeter(p);
    await p.buka({ jamPalsu: false });
    await p.bukaMisi('darurat'); // naratif dengan muzik
    const status = () => p.keadaan(() => window.__ctx.state);
    await expect.poll(status).toBe('running');
    await sembunyi(p, true);
    await expect.poll(status).toBe('suspended');
    await sembunyi(p, false);
    await expect.poll(status).toBe('running');
  });
});

test.describe('naratif', () => {
  test('klik pantas tidak menimbulkan ralat dan sampai ke permainan', async ({ p }) => {
    await p.buka();
    await p.bukaMisi('perak');
    await p.maju(400);
    const n = await p.keadaan(() => window.SEJARAH.misi['pasir-salak'].pembukaan.length);
    for (let i = 0; i < n; i++) { await p.maju(100); await p.tekan('#halNaratif'); }
    await p.hentiLukis();
    await p.maju(2000);
    expect(p.ralat).toEqual([]);
    expect(await p.keadaan(() => window.Permainan.aktif())).toBe(true);
  });

  test('klik dua kali tidak memendekkan masa membaca halaman seterusnya', async ({ p }) => {
    await p.buka();
    await p.bukaMisi('perak');
    await p.maju(400);
    await p.tekan('#halNaratif'); await p.maju(600);
    await p.tekan('#halNaratif'); await p.maju(800); // kini halaman 3
    const hal = await p.keadaan(() => window.SEJARAH.misi['pasir-salak'].pembukaan.map((h) => h.teks));
    await expect(p.page.locator('#halNaratif .teks')).toHaveText(hal[2]);
    await p.maju(Math.max(5200, hal[2].length * 70) - 300); // hampir tamat masa membaca halaman 3
    await expect(p.page.locator('#halNaratif')).toHaveClass(/nampak/);
    await expect(p.page.locator('#halNaratif .teks')).toHaveText(hal[2]);
  });
});

const BUTANG_JEDA = ['btnSambung', 'btnJedaCatatan', 'btnJedaUlang', 'btnJedaKeluar'];
// kedudukan dan saiz butang yang dinamakan dalam satu lapisan
function butang(p, lapisan, id) {
  return p.keadaan(([l, senarai]) => senarai.map((i) => {
    const r = document.querySelector(l + ' #' + i).getBoundingClientRect();
    return { id: i, atas: r.top, bawah: r.bottom, lebar: r.width, tinggi: r.height };
  }), [lapisan, id]);
}
// "Cuba lagi" dan "Keluar ke menu" duduk sebelah-menyebelah dan berkongsi lebar yang sama
async function semakBarisKalah(p) {
  await p.keadaan(() => document.getElementById('lapisKalah').classList.add('aktif'));
  const [ulang, keluar] = await butang(p, '#lapisKalah', ['btnKalahUlang', 'btnKalahKeluar']);
  expect(keluar.atas).toBe(ulang.atas);
  expect(keluar.lebar).toBeCloseTo(ulang.lebar, 0);
  expect(ulang.lebar).toBeGreaterThan(180);
  expect(ulang.tinggi).toBeLessThan(60);
}

test.describe('pelita malam', () => {
  const ASAS = 2.2, JULAT = 0.1; // kecerahan asal pada waktu malam, dan had kelipan di sekitarnya

  // Maju beberapa saat pada kadar bingkai tertentu. Hasil: [masa permainan, subuh, kecerahan setiap pelita] bagi setiap bingkai.
  const rakam = (p, saat, kadar = 60) => p.keadaan(async ([saat, kadar]) => {
    window.requestAnimationFrame = (fn) => setTimeout(() => fn(performance.now()), 1000 / kadar);
    const G = window.__uji.G(), hasil = [];
    G.pemain.kebal = 1e9;
    for (let i = 0; i < saat * kadar; i++) {
      window.__maju(1000 / kadar);
      hasil.push([G.masa, G.subuh, G.lampu.map((l) => l.intensity)]);
      if (i % 50 === 0) await null;
    }
    return hasil;
  }, [saat, kadar]);
  // kecerahan satu pelita dibandingkan dengan kecerahan asalnya pada waktu itu: 1 = sama
  const nisbah = (rakaman, i) => rakaman.map(([, subuh, lampu]) => lampu[i] / (ASAS * (1 - subuh)));
  const purata = (a) => a.reduce((j, v) => j + v, 0) / a.length;
  function semakKelip(a) {
    expect(Math.min(...a)).toBeGreaterThan(1 - JULAT);
    expect(Math.max(...a)).toBeLessThan(1 + JULAT);
    expect(Math.abs(purata(a) - 1)).toBeLessThan(0.01);
    expect(Math.max(...a) - Math.min(...a), 'pelita berkelip').toBeGreaterThan(0.05);
  }

  for (const kempen of ['darurat', 'konfrontasi', 'melaka']) {
    test(`pelita berkelip tanpa menjadi malap, ${kempen}`, async ({ p }) => {
      await p.buka();
      await p.mula(kempen);
      const r = await rakam(p, 30);
      for (const i of [0, 1]) semakKelip(nisbah(r, i));
    });
  }

  test('kelipan pelita tidak bergantung pada kadar bingkai', async ({ p }) => {
    await p.buka();
    await p.mula('darurat');
    const perlahan = await rakam(p, 10, 30);
    await p.keluar();
    await p.mula('darurat');
    const laju = await rakam(p, 10, 120);
    // bandingkan kecerahan pada saat yang sama; pada 120 bingkai sesaat, bingkai terdekat paling jauh 5 ms
    // (bingkai pertama diabaikan kerana ia dijadualkan sebelum kadar baharu berkuat kuasa)
    const beza = perlahan.filter(([masa]) => masa > 0.1).map(([masa, , lampu]) => {
      const dekat = laju.reduce((a, b) => (Math.abs(b[0] - masa) < Math.abs(a[0] - masa) ? b : a));
      return Math.max(...lampu.map((v, i) => Math.abs(v - dekat[2][i])));
    });
    expect(Math.max(...beza)).toBeLessThan(0.02);
  });

  test('pelita terus berkelip dan malap beransur-ansur apabila subuh tiba', async ({ p }) => {
    await p.buka();
    await p.mula('darurat');
    await p.kePeringkat(4); // bertahan hingga subuh
    const r = await rakam(p, 80);
    expect(r[r.length - 1][1]).toBeGreaterThan(0.6); // subuh hampir tiba
    for (const i of [0, 1]) semakKelip(nisbah(r, i));
  });

  test('pelita yang dipadamkan kekal padam, yang lain terus menyala', async ({ p }) => {
    await p.buka();
    await p.mula('konfrontasi');
    await p.kePeringkat(1);
    await p.keadaan(() => { const { G, guna } = window.__uji, g = G(); g.pemain.x = g.pelita[0].x; g.pemain.z = g.pelita[0].z; window.__maju(50); guna(); });
    expect(await p.keadaan(() => window.__uji.G().pelita.slice(0, 2).map((q) => !!q.padam))).toEqual([true, false]);
    const r = await rakam(p, 10);
    await p.kePeringkat(4); // mulai peringkat ini suasana dikira semula pada setiap bingkai
    r.push(...await rakam(p, 10));
    expect(Math.max(...r.map(([, , lampu]) => lampu[0]))).toBe(0);
    semakKelip(nisbah(r, 1));
  });
});

function sembunyi(p, ya) {
  return p.keadaan((v) => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: v });
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: v ? 'hidden' : 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
  }, ya);
}
// meter aras bunyi: ukur apa yang benar-benar dihantar ke pembesar suara
function pasangMeter(p) {
  return p.page.addInitScript(() => {
    const sambung = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (ke, ...lain) {
      if (ke === this.context.destination && !window.__meter) {
        window.__ctx = this.context; window.__meter = this.context.createAnalyser(); window.__meter.fftSize = 8192;
        sambung.call(this, window.__meter);
      }
      return sambung.call(this, ke, ...lain);
    };
  });
}
function aras(p) {
  return p.keadaan(() => {
    const d = new Float32Array(window.__meter.fftSize); window.__meter.getFloatTimeDomainData(d);
    return Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length);
  });
}
