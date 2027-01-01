// Cahaya pertama, subuh dan kabus sungai di Bukit Kepong, serta tiga perkara kecil: warna bintang, ujian kelajuan dan muat turun kualiti rendah.
'use strict';
const { test, expect } = require('./bantu');

const PERCUBAAN = 'binaan/percubaan';

// gambar(): lukis satu bingkai dari kamera yang ditetapkan; masa permainan tidak bergerak
const sedia = (p) => p.keadaan(() => {
  const G = window.__uji.G(), T = window.THREE, r = G.renderer, kosong = r.render;
  const klik = () => document.querySelector('#lapisCatatan.aktif button')?.click();
  window.__s = {
    G, T,
    maju(ms) { for (let i = 0; i < ms; i += 100) { klik(); G.pemain.kebal = 1e9; window.__maju(Math.min(100, ms - i)); } },
    gambar([x, y, z], yaw, pitch) {
      const jeda = G.jeda, model = G.sceneModel.visible; G.jeda = true; G.sceneModel.visible = false; r.render = window.__lukisAsal;
      G.camera.position.set(x, y, z); G.camera.rotation.set(pitch, yaw, 0, 'YXZ'); G.camera.updateMatrixWorld(); window.__maju(17);
      r.render = kosong; G.jeda = jeda; G.sceneModel.visible = model;
      const k = r.domElement, c = document.createElement('canvas'); c.width = k.width; c.height = k.height; const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(k, 0, 0); return { w: k.width, h: k.height, d: g.getImageData(0, 0, k.width, k.height).data };
    },
    subuh(k) { G.fajar = k; G.gelombang.tumpas = Math.round(k * G.gelombang.jumlah); }, // peringkat 4: bahagian penyerang yang telah ditumpaskan, 0 hingga 1
    terang: (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2],
    purata({ d }) { let t = 0; for (let i = 0; i < d.length; i += 4) t += window.__s.terang(d, i); return t / (d.length / 4); }
  };
});

test.describe('cahaya pertama dan subuh', () => {
  test.describe('langit', () => {
    test.use({ viewport: { width: 240, height: 135 } });
    test('langit semakin cerah mulai kebakaran, dan tidak pernah menjadi lebih gelap hingga misi tamat', async ({ p }) => {
      await p.buka({ akar: PERCUBAAN, kualiti: 'sederhana' });
      await p.mula('darurat');
      await sedia(p);
      const h = await p.keadaan(() => {
        const S = window.__s, { G } = S, { API, ulang } = window.__uji, hasil = { langit: [], ulang: [], ufuk: [] };
        const catat = (ke, nama) => ke.push([nama, +S.purata(S.gambar([20, 12, -30], -Math.PI / 2, 0.75)).toFixed(2), +G.subuh.toFixed(3)]); // ke timur, menjauhi asap
        // ufuk timur dan barat tanpa asap, dan bilangan bintang yang masih kelihatan di atas kepala
        const ufuk = () => {
          const api = [G.nyala, G.asap, G.bara], L = G.langit; api.forEach((o) => { o.visible = false; });
          const arah = (yaw) => +S.purata(S.gambar([0, 30, -40], yaw, 0.35)).toFixed(2), timur = arah(-Math.PI / 2), barat = arah(Math.PI / 2);
          const ada = S.gambar([0, 30, -40], 0, 1.2); L.bintang.visible = false; const tiada = S.gambar([0, 30, -40], 0, 1.2); L.bintang.visible = true; api.forEach((o) => { o.visible = true; });
          let bintang = 0; for (let i = 0; i < ada.d.length; i += 4) if (S.terang(ada.d, i) - S.terang(tiada.d, i) > 12) bintang++;
          hasil.ufuk.push({ timur, barat, bintang });
        };
        G.adaKedua = true; G.peringkat = 1; API.seterusnya(); S.maju(3000); catat(hasil.langit, '2'); ufuk();
        API.seterusnya(); for (let i = 0; i < 8; i++) { S.maju(1500); catat(hasil.langit, '3'); }
        API.seterusnya(); S.maju(100); catat(hasil.langit, '4 mula'); ufuk();
        for (const baki of [90, 80, 65]) { S.subuh(1 - baki / 95); S.maju(300); catat(hasil.langit, '4'); }
        // tewas dan mula semula: masa berundur, tetapi langit tidak kembali kepada malam
        ulang(); S.maju(100); catat(hasil.ulang, '4 ulang');
        for (const baki of [64, 50, 35, 20, 8]) { S.subuh(1 - baki / 95); S.maju(300); catat(hasil.langit, '4'); }
        G.fajar = 1; G.gelombang.tumpas = G.gelombang.jumlah; S.maju(200); catat(hasil.langit, '5 mula'); for (let i = 0; i < 4; i++) { S.maju(1500); catat(hasil.langit, '5'); } ufuk();
        return { ...hasil, peringkat: G.peringkat };
      });
      expect(h.peringkat).toBe(5);
      const nilai = h.langit.map(([, v]) => v), mula4 = h.langit.find(([n]) => n === '4 mula');
      expect(mula4[2], JSON.stringify(h)).toBeGreaterThanOrEqual(0.12);
      expect(mula4[1], JSON.stringify(h)).toBeGreaterThan(nilai[0] * 1.3); // cahaya pertama kelihatan semasa kebakaran
      expect(h.ulang[0][1], JSON.stringify(h)).toBeGreaterThanOrEqual(mula4[1] - 0.6);
      nilai.slice(1).forEach((v, i) => expect(v, `${i} ${JSON.stringify(h)}`).toBeGreaterThanOrEqual(nilai[i] - 0.6));
      expect(nilai.at(-1)).toBeGreaterThan(nilai[0] * 4);
      // fajar terbit di timur, dan bintang hilang sebelum matahari terbit
      const [malam, pertama, terbit] = h.ufuk, teks = JSON.stringify(h.ufuk);
      expect(pertama.timur - pertama.barat, teks).toBeGreaterThan(malam.timur - malam.barat + 4); expect(terbit.timur, teks).toBeGreaterThan(terbit.barat * 1.15);
      expect(malam.bintang, teks).toBeGreaterThan(20); expect(pertama.bintang, teks).toBeGreaterThan(5); expect(terbit.bintang, teks).toBe(0);
    });
  });

  for (const kualiti of ['tinggi', 'sederhana', 'rendah']) test.describe(kualiti, () => {
    test.use({ viewport: { width: 960, height: 540 } });
    test('penyerang kelihatan pada 20 m pada setiap peringkat, juga ketika api menyala dan matahari hampir terbit', async ({ p }) => {
      await p.buka({ akar: PERCUBAAN, kualiti });
      await p.mula('darurat');
      await sedia(p);
      const h = await p.keadaan(() => {
        const S = window.__s, { G, T } = S, D = window.Dunia, { API } = window.__uji, hasil = [];
        // bil penyerang diukur di setiap tempat, dengan latar yang sama
        const ukur = (nama, tempat, bil = 1) => {
          for (const [px, pz, sudut] of tempat) for (let ke = 0, a = null; ke < bil; ke++) {
            const x = px + Math.sin(sudut) * 20, z = pz + Math.cos(sudut) * 20, o = D.binaOrang('pengganas', { senjata: true, senjataJenis: 'moden' });
            o.g.position.set(x, 0, z); o.g.rotation.y = Math.PI + sudut; D.linearkan(o.g); D.animOrang(o, 0.016, 0, 0, true);
            const lain = G.musuh.map((m) => [m.o.g, m.o.g.visible]); lain.forEach(([g]) => { g.visible = false; });
            a = a || S.gambar([px, 1.62, pz], Math.PI + sudut, -0.02);
            const t = [[-0.25, 0], [0.25, 0], [-0.25, 1.7], [0.25, 1.7]].map(([s, y]) => new T.Vector3(x + Math.cos(sudut) * s, y, z - Math.sin(sudut) * s).project(G.camera)), xs = t.map((v) => (v.x + 1) / 2 * a.w), ys = t.map((v) => (1 - v.y) / 2 * a.h);
            G.scene.add(o.g); const b = S.gambar([px, 1.62, pz], Math.PI + sudut, -0.02); G.scene.remove(o.g); lain.forEach(([g, v]) => { g.visible = v; });
            // hanya piksel yang diliputi penyerang itu: berapa jauh kecerahannya berbeza daripada latar di belakangnya
            let n = 0, beza = 0;
            for (let y = Math.min(...ys) | 0; y < Math.max(...ys); y++) for (let q = Math.min(...xs) | 0; q < Math.max(...xs); q++) { const i = (y * a.w + q) * 4, e = Math.abs(S.terang(a.d, i) - S.terang(b.d, i)); if ([0, 1, 2].reduce((j, k) => j + Math.abs(a.d[i + k] - b.d[i + k]), 0) > 6) { n++; beza += e; } }
            hasil.push([nama, +(beza / Math.max(n, 1)).toFixed(1), n]);
          }
        };
        const timur = [13.4, -17.5, Math.PI / 2], sungai = [12.9, -26, Math.PI / 2 + 0.3], barat = [12.9, -28, -Math.PI / 2 - 0.25];
        G.adaKedua = true; G.peringkat = 1; API.seterusnya(); S.maju(2000); ukur('2', [timur]);
        API.seterusnya(); S.maju(2000); ukur('3 mula', [timur]); S.maju(18000); ukur('3 terbakar', [timur, sungai]);
        // pakaian penyerang bergilir-gilir, dan yang paling gelap paling sukar dilihat: ukur satu giliran penuh ketika cahaya paling lemah, dan di setiap tempat sehingga matahari hampir terbit
        ukur('3 giliran', [sungai], 6);
        API.seterusnya(); S.maju(2000); ukur('4 mula', [sungai, barat]); ukur('4 giliran', [sungai], 6);
        for (const baki of [60, 30, 8, 1]) { S.subuh(1 - baki / 95); S.maju(3000); ukur(`4 baki ${baki} sungai`, [sungai], 6); ukur(`4 baki ${baki} barat`, [barat], 6); }
        return hasil;
      });
      for (const [nama, beza, n] of h) { expect(n, `${nama} ${JSON.stringify(h)}`).toBeGreaterThan(60); expect(beza, `${nama} ${JSON.stringify(h)}`).toBeGreaterThanOrEqual(10); }
    });

    test('bintang putih, tanpa warna merah jambu atau ungu', async ({ p }) => {
      await p.buka({ akar: PERCUBAAN, kualiti });
      await p.mula('darurat');
      await p.maju(300);
      await sedia(p);
      const h = await p.keadaan(() => {
        const S = window.__s, { G } = S, pandang = () => S.gambar([0, 12, -30], 0.4, 0.8), ada = pandang(); G.langit.bintang.visible = false; const tiada = pandang(); G.langit.bintang.visible = true;
        const t = [0, 0, 0]; let n = 0;
        for (let i = 0; i < ada.d.length; i += 4) if (S.terang(ada.d, i) - S.terang(tiada.d, i) > 12) { n++; for (const k of [0, 1, 2]) t[k] += ada.d[i + k] - tiada.d[i + k]; }
        return { warna: t.map((v) => v / n), n };
      });
      expect(h.n).toBeGreaterThan(100);
      expect(Math.max(...h.warna) / Math.min(...h.warna), JSON.stringify(h)).toBeLessThan(1.03);
    });

    test('hanya fail yang dipakai oleh kualiti ini dimuat turun', async ({ p }) => {
      const diminta = []; p.page.on('request', (r) => { const m = /aset\/([^/?]+)\.ktx2/.exec(r.url()); if (m) diminta.push(m[1]); });
      await p.buka({ akar: PERCUBAAN, kualiti });
      const dengar = () => p.keadaan(() => { const A = window.Aset, asal = A.asalUji || (A.asalUji = A.tekstur); window.__dipakai = new Set(); A.tekstur = (n) => { window.__dipakai.add(n); return asal(n); }; });
      await dengar();
      await p.mula('darurat');
      const dipakai = await p.keadaan(() => [...window.__dipakai]);
      expect(diminta.length).toBeGreaterThan(10);
      expect(diminta.filter((n) => !dipakai.includes(n)), 'dimuat turun tetapi tidak dipakai').toEqual([]);
      if (kualiti !== 'rendah') return;
      // menukar kualiti selepas itu memuat turun yang selebihnya sahaja
      await p.jeda(); await p.keluar();
      await p.tekan('#pilihKualiti [data-k="sederhana"]'); p.kualiti = 'sederhana';
      await dengar();
      const dahulu = diminta.length;
      await p.mula('darurat');
      const tambahan = diminta.slice(dahulu), dipakai2 = await p.keadaan(() => [...window.__dipakai]);
      expect(tambahan.length).toBeGreaterThan(3);
      expect(new Set(diminta).size, 'tiada fail dimuat turun dua kali').toBe(diminta.length);
      expect(dipakai2.filter((n) => !diminta.includes(n))).toEqual([]);
    });
  });

  test('kabus nipis di atas sungai menebal menjelang subuh, dan tidak sampai ke darat', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN, kualiti: 'sederhana' });
    await p.mula('darurat');
    await sedia(p);
    const h = await p.keadaan(() => {
      const S = window.__s, { G, T } = S, K = G.kabusSungai, kotak = new T.Box3(); K.lapisan.forEach((o) => kotak.expandByObject(o));
      // perbezaan pada permukaan air yang jauh (15 hingga 37 m) dan yang dekat (4 hingga 8 m), dengan dan tanpa kabus
      const beza = () => {
        const pandang = () => S.gambar([2, 1.62, -35], 0, -0.15), ada = pandang(); K.lapisan.forEach((o) => { o.visible = false; }); const tiada = pandang(); K.lapisan.forEach((o) => { o.visible = true; });
        return [[-50, -70], [-39, -43]].map((zz) => {
          const y = zz.map((z) => (1 - new T.Vector3(2, -1.05, z).project(G.camera).y) / 2 * ada.h), h = { n: 0, t: 0 };
          for (let j = y[1] | 0; j < Math.min(y[0], ada.h); j++) for (let i = ada.w * 0.3 | 0; i < ada.w * 0.7; i++) { const k = (j * ada.w + i) * 4; h.n++; h.t += S.terang(ada.d, k) - S.terang(tiada.d, k); }
          return +(h.t / h.n).toFixed(1);
        });
      };
      S.maju(500); const malam = beza(); G.peringkat = 4; G.misi.peringkat[4].mula(); S.subuh(0.87); S.maju(1000); G.api.forEach((a) => { a.v = 0; });
      return { malam, subuh: beza(), z: [kotak.min.z, kotak.max.z], y: [kotak.min.y, kotak.max.y] };
    });
    const teks = JSON.stringify(h);
    expect(h.malam[0], teks).toBeLessThan(6); // pada waktu malam ia hampir tidak kelihatan
    expect(h.subuh[0], teks).toBeGreaterThan(12); expect(h.subuh[0], teks).toBeLessThan(70);
    expect(h.subuh[1], teks).toBeLessThan(h.subuh[0] * 0.6); // nipis di hadapan pemain, tebal di tebing seberang
    expect(h.z[1]).toBeLessThanOrEqual(-35.5); expect(h.y[0]).toBeGreaterThan(-1.05); expect(h.y[1]).toBeLessThan(0.6);
  });

  // pow() bagi nombor negatif tidak tentu, dan sesetengah kad grafik menjadikannya titik hitam atau terang di langit barat
  test('kiraan fajar sentiasa antara 0 dan 1, juga tepat ke arah bertentangan dengan matahari', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan(() => {
      const G = window.__uji.G(), T = window.THREE, r = G.renderer, fungsi = /float timurF\(vec3 d\)[^\n]+/.exec(G.langit.mat.fragmentShader)[0], N = 256;
      const sasaran = new T.WebGLRenderTarget(N, N, { type: T.FloatType }), scene = new T.Scene(), kamera = new T.Camera();
      const mat = new T.ShaderMaterial({ vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 vU;\n' + fungsi + `
        void main() { float s = (vU.x - 0.5) * 0.004, k = 0.05 + vU.y * 40.0; vec2 a = vec2(0.96, 0.28), b = vec2(-0.28, 0.96); gl_FragColor = vec4(timurF(vec3(-a.x * k + b.x * s, 0.0, -a.y * k + b.y * s)), timurF(vec3(a.x * k + b.x * s, 0.0, a.y * k + b.y * s)), 0.0, 1.0); }` });
      scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat));
      r.setRenderTarget(sasaran); window.__lukisAsal.call(r, scene, kamera); const d = new Float32Array(N * N * 4); r.readRenderTargetPixels(sasaran, 0, 0, N, N, d); r.setRenderTarget(null);
      let min = 1, maks = 0; for (let i = 0; i < d.length; i += 4) { min = Math.min(min, d[i], d[i + 1]); maks = Math.max(maks, d[i], d[i + 1]); }
      return { min, maks };
    });
    expect(h.min, JSON.stringify(h)).toBeGreaterThanOrEqual(0); expect(h.min).toBeLessThan(0.01);
    expect(h.maks, JSON.stringify(h)).toBeLessThanOrEqual(1); expect(h.maks).toBeGreaterThan(0.99);
  });

  test('ujian kelajuan bermula dengan pemain berdiri dan memegang raifel, kemudian memulangkan keadaan asal', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    await sedia(p);
    const h = await p.keadaan(async () => {
      const S = window.__s, { G } = S, { API, input } = window.__uji, baca = () => ({ tinggi: +G.pemain.tinggi.toFixed(2), senjata: G.senjata, nampak: ['raifel', 'sten'].filter((n) => G.model[n].visible), tunduk: input.tunduk, tukar: G.tukar > 0, isi: G.isi > 0 });
      G.adaKedua = true; G.peringkat = 1; G.misi.peringkat[1].mula(); API.tukarSenjata('sten'); input.tunduk = true; S.maju(1500); const dahulu = baca();
      G.isi = 1.5; G.isiJumlah = 2; window.Ukur.ujian60(); S.maju(900); const semasa = baca();
      window.Ukur.tutup(); const baki = G.isi; S.maju(600); return { dahulu, semasa, baki, selepas: baca() };
    });
    expect(h.dahulu).toEqual({ tinggi: 1, senjata: 'sten', nampak: ['sten'], tunduk: true, tukar: false, isi: false });
    expect(h.semasa).toEqual({ tinggi: 1.62, senjata: 'raifel', nampak: ['raifel'], tunduk: false, tukar: false, isi: false });
    expect(h.baki).toBeCloseTo(1.5, 1);
    expect(h.selepas).toEqual({ tinggi: 1, senjata: 'sten', nampak: ['sten'], tunduk: true, tukar: false, isi: true });
  });
});
