// Serangan dalam lima kempen lain: bilangan penyerang yang diluluskan, dalam kumpulan, dan hanya peluru pemain yang menumpaskan mereka.
// Peraturannya sama seperti Bukit Kepong (serangan.spec.js); di sini setiap misi diuji dengan senjata dan peringkatnya sendiri.
'use strict';
const { test, expect } = require('./bantu');

const PERCUBAAN = 'binaan/percubaan';
// peringkat: bilangan dalam setiap kumpulan
const KEMPEN = {
  konfrontasi: { id: 'kalabakan', jumlah: 128, kumpulan: { 1: [18, 18], 2: [18, 18], 3: [17, 17], 4: [22] } },
  pd2: { id: 'bukit-chandu', jumlah: 152, kumpulan: { 1: [22], 2: [20, 20], 3: [20, 20], 4: [25, 25] } },
  perak: { id: 'pasir-salak', jumlah: 106, kumpulan: { 2: [15, 15], 3: [18, 18], 4: [20, 20] } },
  daulat: { id: 'fajar-pesisir', jumlah: 42, kumpulan: { 1: [12], 2: [12], 3: [10], 4: [8] } },
  melaka: { id: 'melaka-1511', jumlah: 120, kumpulan: { 2: [18, 17], 3: [20, 20], 4: [23, 22] } }
};
const campur = (a) => a.reduce((x, y) => x + y, 0);

const sedia = async (p, kempen, tetapan) => {
  await p.buka({ akar: PERCUBAAN, ...tetapan });
  await p.mula(kempen);
  await p.keadaan(() => {
    const { G: g, API, bunuh, guna } = window.__uji, S = window.__s = {
      G: g(),
      hidup: () => S.G.musuh.filter((m) => ['skrip', 'mara', 'berlindung', 'serbu'].includes(m.keadaan)),
      teks: () => document.getElementById('objektifTeks').textContent,
      ke(n) { S.G.adaKedua = true; S.G.peringkat = n - 1; API.seterusnya(); S.maju(0.2); S.mulakan(); },
      // berjalan ke tempat yang diminta sehingga serangan peringkat ini bermula
      mulakan() {
        for (let i = 0; i < 900; i++) {
          const W = S.G.gelombang, t = S.G.objektif && S.G.objektif.sasaran;
          if (W && W.kumpulan && !W.ditahan && !t) return;
          if (t) { Object.assign(S.G.pemain, { x: t.x, z: t.z, vx: 0, vz: 0 }); guna && S.G.zon.filter((z) => z.aktif() && Math.hypot(z.x - t.x, z.z - t.z) < 2).forEach((z) => z.lakukan()); }
          S.maju(0.2, null, null, true);
          if (S.G.gelombang && S.G.gelombang.kumpulan && !S.G.gelombang.ditahan && S.G.gelombang.dimunculkan > 0) return;
        }
        throw new Error('serangan tidak bermula pada peringkat ' + S.G.peringkat);
      },
      maju(saat, pilih, setiap) {
        for (let i = 0; i < Math.round(saat * 10); i++) {
          document.querySelector('#lapisCatatan.aktif button')?.click(); S.G.pemain.kebal = 1e9;
          if (pilih) pilih(S.hidup()).forEach((m) => bunuh(m, true));
          window.__maju(100); if (setiap && setiap() === false) return false;
        }
        return true;
      },
      sampai(n) { const W = S.G.gelombang; for (let i = 0; i < 9000 && W.tumpas < n; i++) S.maju(0.1, (h) => h.filter((m) => m.keadaan === 'berlindung' || m.keadaan === 'serbu').slice(0, 1)); if (W.tumpas !== n) throw new Error(`hanya ${W.tumpas} daripada ${n} ditumpaskan`); }
    };
  });
};

for (const [kempen, { id, jumlah, kumpulan }] of Object.entries(KEMPEN)) test.describe(id, () => {
  const peringkat = Object.keys(kumpulan).map(Number);

  test(`${jumlah} penyerang semuanya, pada setiap tahap kesukaran`, async ({ p }) => {
    await sedia(p, kempen);
    const h = await p.keadaan(([peringkat]) => {
      const { G } = window.__s, hasil = { tulis: G.misi.serangan };
      for (const k of ['mudah', 'biasa', 'sukar']) { G.kesukaran = k; hasil[k] = peringkat.map((n) => { window.__s.ke(n); return [G.gelombang.jumlah, G.gelombang.kumpulan]; }); }
      return hasil;
    }, [peringkat]);
    expect(campur(Object.values(h.tulis))).toBe(jumlah);
    for (const k of ['mudah', 'biasa', 'sukar']) expect(h[k], k).toEqual(peringkat.map((n) => [campur(kumpulan[n]), kumpulan[n]]));
  });

  test('setiap tempat berlindung boleh dicapai dari setiap arah kedatangan', async ({ p }) => {
    await sedia(p, kempen);
    const h = await p.keadaan(() => {
      const S = window.__s, { G } = S, { API } = window.__uji, gagal = []; S.ke(4);
      for (const arah of Object.keys(G.titikMuncul)) {
        G.musuh.forEach((m) => G.scene.remove(m.o.g)); G.musuh.length = 0; G.gelombang.dimunculkan = G.gelombang.jumlah; // tiada penyerang lain
        const semua = G.misi.laluan(arah).flatMap((n) => G.perlindungan[n]), jenis = Object.keys(G.misi.musuh)[0]; semua.forEach((t) => { t.diambil = null; });
        const sampai = new Set(), orang = semua.map((t) => { API.binaMusuh(G.titikMuncul[arah](), arah, jenis); const m = G.musuh.at(-1); if (m.sasaran) m.sasaran.diambil = null; return m; });
        orang.forEach((m, i) => { semua[i].diambil = m; Object.assign(m, { sasaran: semua[i], tahap: 0, keadaan: 'mara' }); });
        for (let i = 0; i < 90 && sampai.size < orang.length; i++) S.maju(0.5, null, () => orang.forEach((m, j) => { if (m.keadaan === 'berlindung') sampai.add(j); }));
        orang.forEach((m, j) => { if (!sampai.has(j)) gagal.push([arah, semua[j].x, semua[j].z, 'berhenti di', +m.x.toFixed(1), +m.z.toFixed(1)].join(' ')); });
      }
      return gagal;
    });
    expect(h).toEqual([]);
  });

  test('tiada penyerang tumbang selagi pemain tidak menembak', async ({ p }) => {
    test.setTimeout(420000);
    await sedia(p, kempen);
    for (const n of peringkat) {
      const h = await p.keadaan((n) => {
        const S = window.__s, { G } = S; G.musuh.forEach((m) => { if (m.sasaran) m.sasaran.diambil = null; }); G.musuh.length = 0; S.ke(n); // tanpa penyerang peringkat lepas
        let paling = 0, kongsi = 0;
        S.maju(110, null, () => { const hidup = S.hidup(), berlindung = hidup.filter((m) => m.sasaran); paling = Math.max(paling, hidup.length); if (new Set(berlindung.map((m) => m.sasaran)).size !== berlindung.length) kongsi++; });
        return { tumpas: G.gelombang && G.gelombang.tumpas, mati: G.musuh.filter((m) => m.keadaan === 'mati' || m.keadaan === 'hilang').length, paling, kongsi, peringkat: G.peringkat };
      }, n);
      const { paling, ...lain } = h;
      expect(lain, 'peringkat ' + n).toEqual({ tumpas: 0, mati: 0, kongsi: 0, peringkat: n });
      // barisan yang menyamar datang serentak; yang lain paling ramai dua belas orang pada satu masa
      if (kempen === 'pd2' && n === 1) expect(paling).toBe(22); else { expect(paling, 'peringkat ' + n).toBeGreaterThanOrEqual(6); expect(paling, 'peringkat ' + n).toBeLessThanOrEqual(12); }
    }
  });

  test('tewas bermula semula dari penyerang pertama kumpulan yang terakhir', async ({ p }) => {
    await sedia(p, kempen);
    for (const n of peringkat) {
      const dua = kumpulan[n].length > 1;
      const h = await p.keadaan(([n, pertama, dua]) => {
        const S = window.__s, { G } = S, { ulang, API } = window.__uji, hasil = {};
        if (G.jeda) document.getElementById('btnSambung').click(); // pelayar melepaskan tetikus selepas pemain tewas pada peringkat lepas
        S.ke(n);
        const baca = () => [G.gelombang.tumpas, G.gelombang.dimunculkan - S.hidup().length];
        const tewas = () => { G.pemain.kebal = 0; API.cederakanPemain(1000); const kalah = G.kalah; ulang(); S.maju(0.3); S.mulakan(); return kalah; };
        S.sampai(4); hasil.kalah = tewas(); hasil.awal = baca();
        if (dua) { S.sampai(pertama + 3); tewas(); hasil.tengah = baca(); }
        S.sampai(G.gelombang.jumlah); S.selesai = G.gelombang; return hasil;
      }, [n, kumpulan[n][0], dua]);
      expect(h, 'peringkat ' + n).toEqual({ kalah: true, awal: [0, 0], ...(dua ? { tengah: [kumpulan[n][0], kumpulan[n][0]] } : {}) });
    }
  });
});

test('Bukit Chandu: barisan yang menyamar terdiri daripada 22 orang dalam barisan empat', async ({ p }) => {
  await sedia(p, 'pd2');
  const h = await p.keadaan(() => {
    const S = window.__s, { G } = S; G.peringkat = 0; window.__uji.API.seterusnya(); S.maju(0.2);
    const B = G.barisan; return { n: B.length, skrip: B.every((m) => m.keadaan === 'skrip'), lebar: new Set(B.map((m) => +m.z.toFixed(1))).size };
  });
  expect(h).toEqual({ n: 22, skrip: true, lebar: 4 });
});

test('Melaka: gajah menghalau penyerang tetapi tidak menumpaskan mereka', async ({ p }) => {
  await sedia(p, 'melaka');
  const h = await p.keadaan(() => {
    const S = window.__s, { G } = S; S.ke(4); G.tumpasAwal = G.gelombang.tumpas; let dihalau = 0;
    const g = G.gajah[0], m = () => S.hidup()[0];
    for (let i = 0; i < 200 && !m(); i++) S.maju(0.1);
    const orang = m(); G.masaGajah = Math.max(G.masaGajah, g.tunda + 0.1); G.gajahPatah = false; g.arah = -1;
    S.maju(2, null, () => { if (G.musuh.includes(orang)) Object.assign(orang, { x: g.x - 1, z: g.z }); if (orang.keadaan === 'undur' || orang.dihalau) dihalau++; });
    return { tumpas: G.gelombang.tumpas - G.tumpasAwal, mati: orang.keadaan === 'mati', dihalau: dihalau > 0 };
  });
  expect(h).toEqual({ tumpas: 0, mati: false, dihalau: true });
});

// Dahulu langit mengikut jam. Sekarang pemain yang menentukan: fajar hanya tiba apabila penyerang ditumpaskan.
for (const kempen of ['konfrontasi', 'pd2', 'perak', 'melaka']) test(`${KEMPEN[kempen].id}: langit peringkat terakhir mengikut bilangan penyerang, bukan jam`, async ({ p }) => {
  await sedia(p, kempen);
  const h = await p.keadaan(() => {
    const S = window.__s, { G } = S; S.ke(4); S.maju(1); const mula = G.subuh; S.maju(130);
    const menunggu = G.subuh, peringkat = G.peringkat; S.sampai(Math.round(G.gelombang.jumlah / 2)); S.maju(25);
    return { mula, menunggu, peringkat, separuh: G.subuh };
  });
  expect(h.peringkat).toBe(4); expect(h.menunggu).toBeCloseTo(h.mula, 3); expect(h.separuh).toBeGreaterThan(h.mula + 0.05);
});
