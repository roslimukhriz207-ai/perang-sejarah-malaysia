// Serangan ke atas Bukit Kepong dalam percubaan: 180 penyerang dalam kumpulan, dan hanya peluru pemain yang menumpaskan mereka.
'use strict';
const { test, expect } = require('./bantu');

const PERCUBAAN = 'binaan/percubaan', KUMPULAN = { 1: [20, 20, 20], 2: [17, 17, 16], 4: [24, 23, 23] };

// Pemain di kubu peringkat itu. maju(saat, bunuh): bunuh(musuh yang hidup) memilih siapa yang ditumpaskan oleh pemain pada setiap 0.1 saat.
const sedia = async (p, tetapan) => {
  await p.buka({ akar: PERCUBAAN, ...tetapan });
  await p.mula('darurat');
  await p.keadaan(() => {
    const { G: g, API, bunuh } = window.__uji, S = window.__s = {
      G: g(),
      hidup: () => S.G.musuh.filter((m) => ['mara', 'berlindung', 'serbu'].includes(m.keadaan)),
      teks: () => document.getElementById('objektifTeks').textContent,
      dialog: () => document.getElementById('dialog').textContent,
      ke(n) { S.G.adaKedua = true; S.G.peringkat = n - 1; API.seterusnya(); Object.assign(S.G.pemain, S.G.misi.susun.mula[n], { vx: 0, vz: 0 }); S.maju(0.2); },
      maju(saat, pilih, setiap) {
        for (let i = 0; i < Math.round(saat * 10); i++) {
          document.querySelector('#lapisCatatan.aktif button')?.click(); S.G.pemain.kebal = 1e9;
          if (pilih) pilih(S.hidup()).forEach((m) => bunuh(m, true));
          window.__maju(100); if (setiap && setiap() === false) return false;
        }
        return true;
      },
      // tumpaskan seorang demi seorang sehingga `n` orang telah jatuh pada peringkat ini
      sampai(n) { const W = S.G.gelombang; for (let i = 0; i < 6000 && W.tumpas < n; i++) S.maju(0.1, (h) => h.filter((m) => m.keadaan === 'berlindung').slice(0, 1)); if (W.tumpas !== n) throw new Error(`hanya ${W.tumpas} daripada ${n} ditumpaskan`); }
    };
  });
};

test('180 penyerang pada setiap tahap kesukaran: 60 dari selatan, 50 dari timur, 70 dari sungai dan barat', async ({ p }) => {
  await sedia(p);
  const h = await p.keadaan(() => {
    const { G } = window.__s, hasil = {};
    for (const k of ['mudah', 'biasa', 'sukar']) { G.kesukaran = k; hasil[k] = [1, 2, 4].map((n) => { window.__s.ke(n); return G.gelombang.jumlah; }); }
    return hasil;
  });
  for (const k in h) expect(h[k], k).toEqual([60, 50, 70]);
});

for (const n of [1, 2, 4]) test(`tiada penyerang tumbang selagi pemain tidak menembak: peringkat ${n}`, async ({ p }) => {
  await sedia(p);
  const h = await p.keadaan((n) => {
    const S = window.__s, { G } = S; S.ke(n);
    let paling = 0, tunduk = 0, kongsi = 0;
    const asal = G.misi.rakanMengenai; G.misi.rakanMengenai = (m) => { const dahulu = m.mengintai; asal(m); tunduk += dahulu && !m.mengintai; };
    S.maju(150, null, () => {
      const hidup = S.hidup(); paling = Math.max(paling, hidup.length);
      // dua penyerang tidak pernah menuju ke tempat berlindung yang sama
      if (new Set(hidup.map((m) => m.sasaran)).size !== hidup.length) kongsi++;
    });
    G.misi.rakanMengenai = asal;
    return { tumpas: G.gelombang.tumpas, mati: G.musuh.filter((m) => m.keadaan === 'mati' || m.keadaan === 'hilang').length, paling, tunduk: tunduk > 0, kongsi, peringkat: G.peringkat };
  }, n);
  // anggota polis lain terus menembak; peluru mereka membuat penyerang tunduk sahaja
  expect(h).toEqual({ tumpas: 0, mati: 0, paling: 12, tunduk: true, kongsi: 0, peringkat: n });
});

test('kumpulan demi kumpulan, dengan masa untuk mengisi peluru', async ({ p }) => {
  await sedia(p);
  const h = await p.keadaan((KUMPULAN) => {
    const S = window.__s, { G } = S, hasil = [];
    for (const n of [1, 2, 4]) {
      S.ke(n); let lepas = 0;
      for (const [i, bil] of KUMPULAN[n].slice(0, -1).entries()) {
        lepas += bil; S.sampai(lepas); S.maju(0.2);
        const a = { n, i, dimunculkan: G.gelombang.dimunculkan, teks: S.teks(), dialog: S.dialog().length > 20 };
        let rehat = 0; while (rehat < 40 && !S.hidup().length) { S.maju(0.1); rehat += 0.1; }
        hasil.push({ ...a, rehat, selepas: S.teks() });
      }
      S.sampai(G.gelombang.jumlah); S.maju(0.3); hasil.push({ n, tamat: G.peringkat });
    }
    return { hasil, tumpas: G.stat.tumpas };
  }, KUMPULAN);
  let k = 0;
  for (const n of [1, 2, 4]) {
    const jumlah = KUMPULAN[n].reduce((a, b) => a + b); let lepas = 0;
    for (const bil of KUMPULAN[n].slice(0, -1)) {
      const r = h.hasil[k++], teks = JSON.stringify(r); lepas += bil;
      expect(r.dimunculkan, teks).toBe(lepas); // tiada sesiapa dari kumpulan seterusnya sebelum kumpulan ini habis
      expect(r.teks, teks).toContain('Isi peluru'); expect(r.teks, teks).toContain(`(${lepas}/${jumlah})`); expect(r.dialog, teks).toBe(true);
      expect(r.rehat, teks).toBeGreaterThan(8); expect(r.rehat, teks).toBeLessThan(14);
      expect(r.selepas, teks).not.toContain('Isi peluru'); expect(r.selepas, teks).toContain(`(${lepas}/${jumlah})`);
    }
    expect(h.hasil[k++]).toEqual({ n, tamat: n + 1 });
  }
  expect(h.tumpas).toBe(180);
});

for (const n of [1, 2, 4]) test(`tewas bermula semula dari kumpulan yang terakhir: peringkat ${n}`, async ({ p }) => {
  await sedia(p);
  const h = await p.keadaan(([n, pertama]) => {
    const S = window.__s, { G } = S, { ulang, API } = window.__uji, hasil = {}; S.ke(n);
    const baca = () => ({ tumpas: G.gelombang.tumpas, dimunculkan: G.gelombang.dimunculkan - S.hidup().length, sten: /Sten/.test(S.teks()), teks: S.teks() });
    const tewas = () => { G.pemain.kebal = 0; API.cederakanPemain(1000); const kalah = G.kalah; ulang(); S.maju(0.3); return kalah; };
    S.sampai(5); hasil.kalah = tewas(); hasil.awal = baca();                     // dalam kumpulan pertama: dari mula
    S.sampai(pertama + 7); tewas(); hasil.tengah = baca();                       // dalam kumpulan kedua: dari permulaan kumpulan kedua
    S.sampai(G.gelombang.jumlah - 2); tewas(); hasil.akhir = baca();
    S.sampai(G.gelombang.tumpas + 1); S.sampai(G.gelombang.jumlah); S.maju(0.3); hasil.tamat = G.peringkat;
    return hasil;
  }, [n, KUMPULAN[n][0]]);
  const [a, b, c] = KUMPULAN[n], jumlah = a + b + c;
  expect(h.kalah).toBe(true); expect(h.tamat).toBe(n + 1);
  for (const [k, lepas] of [['awal', 0], ['tengah', a], ['akhir', a + b]]) {
    expect([h[k].tumpas, h[k].dimunculkan], k + JSON.stringify(h)).toEqual([lepas, lepas]);
    expect(h[k].sten, k + ': Sten sudah diambil').toBe(false); expect(h[k].teks, k).toContain(`(${lepas}/${jumlah})`);
  }
});

test('tewas semasa rehat antara dua kumpulan: bermula dari kumpulan seterusnya', async ({ p }) => {
  await sedia(p);
  const h = await p.keadaan(() => {
    const S = window.__s, { G } = S, { ulang } = window.__uji; S.ke(1); S.sampai(20); S.maju(1); ulang(); S.maju(0.3);
    const awal = G.gelombang.tumpas; let t = 0; while (t < 40 && !S.hidup().length) { S.maju(0.1); t += 0.1; }
    return { awal, muncul: t < 20, dimunculkan: G.gelombang.dimunculkan };
  });
  expect(h).toEqual({ awal: 20, muncul: true, dimunculkan: 21 });
});

test('dua belas penyerang tidak lebih berbahaya daripada tujuh', async ({ p }) => {
  await sedia(p);
  const h = await p.keadaan(() => {
    const S = window.__s, { G } = S, hasil = {}; S.ke(1); S.maju(0.2); hasil.sedikit = G.misi.pengubahTepat();
    S.maju(120); const n = S.hidup().length; return { ...hasil, n, ramai: n * G.misi.pengubahTepat() };
  });
  expect(h.sedikit).toBe(1); expect(h.n).toBe(12); expect(h.ramai).toBeCloseTo(7, 5);
});

test('peringkat 4: langit menjadi cerah apabila penyerang ditumpaskan, bukan mengikut jam', async ({ p }) => {
  await sedia(p);
  const h = await p.keadaan(() => {
    const S = window.__s, { G } = S, hasil = { langit: [] }; S.ke(4); S.maju(2); hasil.mula = G.subuh;
    S.maju(150); hasil.menunggu = G.subuh; hasil.peringkat = G.peringkat;
    for (const n of [24, 35, 47, 60, 69]) { S.sampai(n); S.maju(3); hasil.langit.push(+G.subuh.toFixed(3)); }
    S.sampai(70); S.maju(0.3); return { ...hasil, akhir: G.peringkat };
  });
  expect(h.peringkat).toBe(4); expect(h.menunggu).toBeCloseTo(h.mula, 5); expect(h.akhir).toBe(5);
  const jangka = [24, 35, 47, 60, 69].map((n) => h.mula + n / 70 * (0.75 - h.mula));
  h.langit.forEach((v, i) => expect(v, JSON.stringify(h)).toBeCloseTo(jangka[i], 1));
});

test('ujian kelajuan di tengah-tengah kumpulan kedua memulangkan serangan seperti sebelumnya', async ({ p }) => {
  await sedia(p);
  await p.keadaan(() => { const S = window.__s; S.ke(2); S.sampai(20); S.maju(2); S.G.gelombang.selang = 0.1; S.baca = () => [S.G.peringkat, S.G.gelombang.tumpas, S.G.gelombang.dimunculkan, S.G.kumpulan, S.hidup().length, S.teks(), S.G.teksSerangan, S.hidup().every((m) => m.sasaran.diambil === m)]; S.sebelum = JSON.stringify(S.baca()); });
  await p.keadaan(() => { window.Ukur.keputusan = null; window.Ukur.ujian60(); });
  // peringkat 1 diukur dengan dua belas penyerang, bukan enam, dan kebanyakannya sudah ada pada awal ujian
  await p.maju(12000); expect(await p.keadaan(() => window.__s.hidup().length)).toBeGreaterThanOrEqual(8);
  expect(await p.keadaan(() => { let t = 12; for (; t < 55 && window.__s.hidup().length < 12; t += 0.1) window.__maju(100); return [window.__s.hidup().length, t < 55]; })).toEqual([12, true]);
  expect(await p.keadaan(() => window.__s.G.peringkat)).toBe(1);
  // keadaan dibaca pada bingkai ujian itu tamat: sebaik sahaja permainan disambung, penyerang seterusnya (selang 0.1 saat) akan muncul
  const h = await p.keadaan(() => { const S = window.__s; for (let i = 0; i < 40000 && !window.Ukur.keputusan; i++) window.__maju(1); const selepas = S.baca(); return { ada: !!window.Ukur.keputusan, sebelum: JSON.parse(S.sebelum), selepas }; });
  expect(h.ada).toBe(true); expect(h.sebelum.slice(0, 2)).toEqual([2, 20]); expect(h.sebelum[3]).toEqual({ peringkat: 2, ke: 1 }); expect(h.sebelum.at(-1)).toBe(true);
  expect(h.selepas).toEqual(h.sebelum);
});

test('grafik asal: ujian kelajuan masih mengekalkan paling banyak enam musuh, supaya keputusan lama boleh dibandingkan', async ({ p }) => {
  await p.buka({ akar: PERCUBAAN, laluan: '/?asal=1' });
  await p.mula('darurat');
  await p.keadaan(() => { const G = window.__uji.G(); G.adaKedua = true; window.Ukur.ujian60(); });
  await p.maju(30000);
  const h = await p.keadaan(() => { const G = window.__uji.G(); return { dimunculkan: G.gelombang.dimunculkan, maks: G.gelombang.maks }; });
  expect(h.maks).toBe(6); expect(h.dimunculkan).toBe(6);
});

test('berlari terus ke kubu tepi sungai selepas membantu keluarga: arahan peringkat 4 tidak ditimpa', async ({ p }) => {
  await sedia(p);
  const h = await p.keadaan(() => {
    const S = window.__s, { G } = S; S.ke(3);
    G.zon.find((z) => z.label === 'Bantu keluarga keluar').lakukan();
    S.maju(1); Object.assign(G.pemain, { x: G.posisi.sungai.x, z: G.posisi.sungai.z }); S.maju(0.5); const peringkat = G.peringkat; S.maju(4);
    return { peringkat, teks: S.teks() };
  });
  expect(h.peringkat).toBe(4); expect(h.teks).toContain('Bertahan di tebing sungai'); expect(h.teks).toContain('(0/70)');
});

test('misi asal (?asal=1): peluru rakan masih boleh menumpaskan musuh, seperti dahulu', async ({ p }) => {
  await p.buka({ akar: PERCUBAAN, laluan: '/?asal=1' });
  await p.mula('pd2');
  const h = await p.keadaan(() => {
    const { G: g, API } = window.__uji, G = g(), asal = { x: G.rakan[0].x, z: G.rakan[0].z + 12 }; API.binaMusuh(asal, Object.keys(G.titikMuncul)[0]);
    const m = G.musuh.at(-1);
    for (let i = 0; i < 1200 && m.keadaan !== 'mati'; i++) { Object.assign(m, { ...asal, keadaan: 'berlindung', mengintai: true, masa: 0, tembakSeterusnya: 9 }); G.pemain.kebal = 9; document.querySelector('#lapisCatatan.aktif button')?.click(); window.__maju(100); if (m.nyawa <= 0) break; }
    return { nyawa: m.nyawa, kait: typeof G.misi.rakanMengenai, oleh: G.stat.tumpas };
  });
  expect(h).toEqual({ nyawa: 0, kait: 'undefined', oleh: 0 });
});
