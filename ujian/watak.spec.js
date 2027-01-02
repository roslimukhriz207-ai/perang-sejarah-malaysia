// Orang dan senjata dalam lima kempen lain: siapa memakai apa mengikut helaian yang diluluskan (docs/rujukan/lima-kempen.md),
// tiada watak lama yang tinggal, dan senjata pemain membidik tepat serta diisi dengan tangan.
'use strict';
const { test, expect } = require('./bantu');

const PERCUBAAN = 'binaan/percubaan';
// rakan: nama -> [kumpulan, pakaian yang mesti dipakai, senjata yang dibenarkan]. musuh: pakaian yang tidak boleh muncul, dan berapa jenis senjata
const HELAIAN = {
  konfrontasi: {
    rakan: { Sarjan: ['askar', ['topi_rimba', 'kelengkapan', 'but'], ['slr']], Askar: ['askar', ['topi_rimba', 'kelengkapan', 'but'], ['slr', 'bren']], Polis: ['polis', ['songkok', 'stoking', 'pembalut'], ['raifel-no4']], 'Pengawal Kampung': ['penceroboh', ['lilit_lengan'], ['raifel-no4']] },
    musuh: { kumpulan: ['penceroboh'], senjata: ['bren', 'raifel-no4', 'sten'], tiada: ['lilit_lengan', 'penutup_muka'] }, pemain: { slr: 'slr', bren: 'bren' }
  },
  pd2: {
    rakan: { 'Leftenan Adnan': ['rejimen', ['topi_keluli', 'stoking', 'pembalut', 'but'], ['smle']], 'Askar Melayu': ['rejimen', ['stoking', 'pembalut', 'but', 'tali_pinggang'], ['smle', 'lewis']] },
    musuh: { kumpulan: ['jepun'], senjata: ['arisaka'], tiada: [] }, pemain: { raifel: 'smle', bren: 'bren' }
  },
  perak: {
    rakan: { 'Dato\u2019 Maharaja Lela': ['pahlawan', ['tengkolok', 'samping_besar', 'keris'], ['lantak']], 'Pahlawan Perak': ['pahlawan', ['ikat_kepala', 'samping', 'keris'], ['lantak', 'lembing']] },
    musuh: { kumpulan: ['british'], senjata: ['martini'], tiada: ['topi_jerami'] }, pemain: { senapang: 'lantak', snider: 'snider' }
  },
  daulat: {
    rakan: { 'Komander Platun': ['atm', ['topi_keluli', 'ves', 'baju'], ['m4']], Askar: ['atm', ['topi_keluli', 'ves', 'baju'], ['m4']], 'Komando Polis': ['atm', ['baju_polis', 'tanda_polis'], ['m4']] },
    musuh: { kumpulan: ['penceroboh'], senjata: ['m16', 'slr'], tiada: ['lilit_lengan'] }, pemain: { m4: 'm4', gpmg: 'gpmg' }
  },
  melaka: {
    rakan: { Hulubalang: ['pahlawan', ['tengkolok', 'keris'], ['lembing']], 'Penembak istinggar': ['pahlawan', ['ikat_kepala', 'samping'], ['istinggar']], Pemanah: ['pahlawan', ['ikat_kepala', 'samping'], ['busur']], 'Penembak Gujerat': ['pahlawan', ['serban', 'jubah'], ['istinggar']] },
    musuh: { kumpulan: ['portugis'], senjata: ['busur_silang', 'istinggar', 'tombak'], tiada: [] }, pemain: { istinggar: 'istinggar', pemuras: 'meriam_tangan' }
  }
};
const sedia = (p, tetapan) => p.buka({ akar: PERCUBAAN, ...tetapan }).then(() => p.keadaan(() => {
  // setiap watak yang dibina dengan model lama direkodkan
  const D = window.Dunia, asal = D.binaOrang; window.__lama = [];
  D.binaOrang = (jenis, ...a) => { const o = asal(jenis, ...a); if (!o.nyata) window.__lama.push(jenis); return o; };
}));
const rupa = (o) => { const ada = []; o.akar.traverse((m) => { if (m.isMesh) ada.push(m.name); }); return { nyata: o.nyata, kumpulan: o.kumpulan, wajah: o.wajah, senjata: o.jenisSenjata, ada }; };

for (const [kempen, { rakan, musuh, pemain }] of Object.entries(HELAIAN)) test.describe(kempen, () => {
  test('semua orang memakai pakaian dan membawa senjata daripada helaian, dan tiada watak lama', async ({ p }) => {
    await sedia(p); await p.mula(kempen);
    const h = await p.keadaan((rupa) => {
      const baca = eval(rupa), { G: g, API } = window.__uji, G = g(), musuh = [], kenal = new Set();
      const rakan = G.rakan.map((r) => ({ nama: r.nama, ...baca(r.o) }));
      for (const n of [1, 2, 3, 4]) { // setiap penyerang yang dilihat ditumpaskan, supaya yang seterusnya muncul
        G.adaKedua = true; G.peringkat = n - 1; API.seterusnya();
        for (let i = 0; i < 120 && musuh.length < n * 14; i++) {
          document.querySelector('#lapisCatatan.aktif button')?.click(); G.pemain.kebal = 1e9;
          const t = G.objektif && G.objektif.sasaran; if (t && i % 5 === 0) Object.assign(G.pemain, { x: t.x, z: t.z, vx: 0, vz: 0 });
          window.__maju(200);
          for (const m of [...G.musuh]) if (!kenal.has(m)) { kenal.add(m); musuh.push({ ...baca(m.o), tombak: m.tombak }); window.__uji.bunuh(m, true); }
        }
      }
      return { rakan, musuh, lama: window.__lama, tinggi: [...G.rakan, ...G.musuh].every((x) => x.o.nyata) };
    }, `(${rupa})`);
    expect(h.lama).toEqual([]); expect(h.tinggi).toBe(true);
    expect([...new Set(h.rakan.map((r) => r.nama))].sort()).toEqual(Object.keys(rakan).sort());
    for (const r of h.rakan) {
      const [kumpulan, pakaian, senjata] = rakan[r.nama];
      expect(r.kumpulan, r.nama).toBe(kumpulan); expect(r.ada, r.nama).toEqual(expect.arrayContaining(pakaian)); expect(senjata, r.nama).toContain(r.senjata);
    }
    expect(h.musuh.length).toBeGreaterThan(20);
    expect([...new Set(h.musuh.map((m) => m.kumpulan))].sort()).toEqual(musuh.kumpulan); expect([...new Set(h.musuh.map((m) => m.senjata))].sort()).toEqual(musuh.senjata);
    for (const m of h.musuh) { for (const n of musuh.tiada) expect(m.ada, m.wajah).not.toContain(n); expect(m.tombak, m.wajah).toBe(m.senjata === 'tombak'); }
    // sekurang-kurangnya tiga wajah, dan tiada penyerang yang berwajah sama dengan rakan pemain
    const wajah = new Set(h.musuh.map((m) => m.wajah)); expect(wajah.size).toBeGreaterThanOrEqual(3);
    expect(h.rakan.filter((r) => wajah.has(r.wajah)).map((r) => r.wajah)).toEqual([]);
  });

  test('?asal=1 masih menunjukkan watak dan senjata lama', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN, laluan: '/?asal=1' }); await p.mula(kempen);
    expect(await p.keadaan(() => { const G = window.__uji.G(); return [G.rakan.length > 0, G.rakan.some((r) => r.o.nyata), Object.values(G.model).some((m) => m.getObjectByName('kanan'))]; })).toEqual([true, false, false]);
  });

  for (const [slot, fail] of Object.entries(pemain)) {
    const pegang = async (p) => {
      await sedia(p); await p.mula(kempen);
      await p.keadaan((n) => { const G = window.__uji.G(); G.adaKedua = true; if (G.senjata !== n) window.__uji.API.tukarSenjata(n); }, slot);
      await p.maju(1000); expect(await p.keadaan(() => window.__uji.G().senjata)).toBe(slot);
    };
    test(`${fail}: pejera dan pembidik di tengah skrin, dan peluru keluar dari muncung`, async ({ p }) => {
      await pegang(p);
      await p.keadaan(() => { window.__uji.input.bidik = true; }); await p.maju(2000);
      const h = await p.keadaan((n) => {
        const g = window.__uji.G(), T = window.THREE, m = g.model[n], ud = m.userData; g.sceneModel.updateMatrixWorld(true); g.kameraModel.updateMatrixWorld(true);
        const titik = ['pejera', 'pembidik'].map((k) => m.getObjectByName(k).getWorldPosition(new T.Vector3()).project(g.kameraModel).toArray()), nampak = [];
        m.traverseVisible((o) => { if (o.isMesh) nampak.push(o.name); });
        window.__uji.tembakPemain(); window.__maju(150); m.updateMatrixWorld(true);
        return { titik, nampak, sama: ud.hujung === m.getObjectByName('hujung'), jarak: ud.kilat.getWorldPosition(new T.Vector3()).distanceTo(m.getObjectByName('hujung').getWorldPosition(new T.Vector3())) };
      }, slot);
      for (const [x, y, z] of h.titik) { expect(Math.abs(x) * 240).toBeLessThan(2); expect(Math.abs(y) * 135).toBeLessThan(2); expect(Math.abs(z)).toBeLessThan(1); } // dalam dua titik pada skrin 480 x 270
      expect(h.sama).toBe(true); expect(h.jarak).toBeLessThan(0.001);
      expect(h.nampak).toEqual(expect.arrayContaining(['kanan', 'kiri', 'besi'])); expect(h.nampak.filter((n) => !n)).toEqual([]); // bahagian model lama tidak bernama
    });

    test(`${fail}: tangan bergerak ketika mengisi dan kembali tepat ke tempatnya`, async ({ p }) => {
      await pegang(p);
      await p.keadaan(() => window.__uji.tembakPemain()); await p.maju(1200);
      if (await p.keadaan(() => window.__uji.G().isi) <= 0) await p.page.keyboard.press('KeyR');
      const h = await p.keadaan((n) => {
        const g = window.__uji.G(), T = window.THREE, m = g.model[n], besi = m.getObjectByName('besi'), v = new T.Vector3(), rekod = [], sampel = (o) => { m.updateMatrixWorld(true); return [0, 900, 2500, 5000].map((i) => besi.worldToLocal(o.localToWorld(o.getVertexPosition(i, v))).clone()); };
        const tangan = ['kanan', 'kiri'].map((k) => m.getObjectByName(k)), mula = g.isi; let beza = [0, 0];
        for (let i = 0; i < 400 && g.isi > 0; i++) { rekod.push(tangan.map(sampel)); window.__maju(17); }
        window.__maju(300); const akhir = tangan.map(sampel);
        for (const r of rekod) beza = beza.map((b, k) => Math.max(b, r[k][1].distanceTo(akhir[k][1])));
        window.__maju(300); const diam = tangan.map(sampel);
        return { mula, beza, diam: Math.max(...diam.flatMap((a, k) => a.map((q, i) => q.distanceTo(akhir[k][i])))), peluru: g.peluru[n].kelopak, penuh: window.SENJATA_DEF[n].kelopak };
      }, slot);
      expect(h.mula).toBeGreaterThan(0); expect(Math.max(...h.beza)).toBeGreaterThan(0.10); expect(h.diam).toBeLessThan(0.0005); expect(h.peluru).toBe(h.penuh);
    });
  }
});

test('busur silang menembak dengan bunyi panah, tanpa kilat atau asap', async ({ p }) => {
  await sedia(p); await p.mula('melaka'); await p.kePeringkat(2);
  const h = await p.keadaan(() => {
    const G = window.__uji.G(), bunyi = [], asal = window.Bunyi.tembakan; window.Bunyi.tembakan = (n, ...a) => { bunyi.push(n); return asal(n, ...a); };
    for (let i = 0; i < 300 && !G.musuh.some((m) => m.o.jenisSenjata === 'busur_silang'); i++) window.__maju(200);
    G.rakan.forEach((r) => { r.tembakSeterusnya = Infinity; });
    const tembak = (jenis) => {
      const m = G.musuh.find((x) => x.o.jenisSenjata === jenis); bunyi.length = 0; G.lampuKilatMusuh.intensity = 0;
      const lain = G.musuh.filter((x) => x !== m); G.musuh = [m];
      let kilat = 0; Object.assign(m, { keadaan: 'berlindung', mengintai: true, masa: 0, tembakSeterusnya: 0 });
      for (let i = 0; i < 20 && !bunyi.length; i++) { window.__maju(17); kilat = Math.max(kilat, G.lampuKilatMusuh.intensity); }
      G.musuh = [m, ...lain]; return [bunyi[0], kilat > 0];
    };
    return [tembak('busur_silang'), tembak('istinggar')];
  });
  expect(h).toEqual([['panah', false], ['istinggar', true]]);
});

test('misi yang bertukar ganti tidak meninggalkan orang, senjata atau tetapan misi sebelumnya', async ({ p }) => {
  await sedia(p); await p.keadaan(() => { window.__grafik = { ...window.Grafik }; });
  const kumpulan = { konfrontasi: ['askar', 'penceroboh', 'polis'], darurat: ['budak_l', 'budak_p', 'kampung', 'penyerang', 'polis', 'tambahan', 'wanita'], melaka: ['pahlawan', 'portugis'], pd2: ['jepun', 'rejimen'] };
  for (const kempen of ['konfrontasi', 'darurat', 'melaka', 'pd2']) {
    await p.mula(kempen); await p.maju(500);
    expect(await p.keadaan(() => [...new Set(window.Pelakon.semua().map((o) => o.kumpulan))].sort()), kempen).toEqual(kumpulan[kempen]);
    await p.tekan('#btnJedaKeluar');
    expect(await p.keadaan(() => [window.Pelakon.semua().length, window.Grafik.binaPasca === window.__grafik.binaPasca, window.Grafik.binaPersekitaran === window.__grafik.binaPersekitaran]), kempen).toEqual([0, true, true]);
  }
  expect(await p.keadaan(() => window.__lama)).toEqual([]);
});

test('setiap misi memuat turun hanya fail miliknya', async ({ p }) => {
  await sedia(p); await p.mula('pd2');
  const ada = (n) => p.keadaan((n) => n.map((x) => window.Aset.ada(x)), n);
  expect(await ada(['rejimen', 'jepun', 'smle', 'tangan_rejimen'])).toEqual([true, true, true, true]);
  expect(await ada(['polis', 'penyerang', 'pahlawan', 'portugis', 'raifel-no4', 'tangan'])).toEqual([false, false, false, false, false, false]);
});
