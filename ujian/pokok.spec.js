// Pokok, belukar dan rumput di Bukit Kepong: bilangan, kedudukan, berat lukisan, dan pertukaran antara pokok penuh dengan gambarnya.
'use strict';
const { test, expect } = require('./bantu');

const PERCUBAAN = 'binaan/percubaan';
// bilangan yang sama seperti sebelum pokok baharu
const JUMLAH = { rendah: { getah: 151, hutan: 180, semak: 132, kelapa: 6 }, sederhana: { getah: 231, hutan: 320, semak: 361, kelapa: 6 }, tinggi: { getah: 231, hutan: 320, semak: 361, kelapa: 6 } };

// tunggu sehingga sekurang-kurangnya bil musuh berada dalam medan
const gelombang = (p, bil) => p.keadaan((bil) => {
  const G = window.__uji.G();
  G.pemain.kebal = 1e9; G.adaKedua = true; G.peringkat = 1; G.misi.peringkat[1].mula();
  for (let i = 0; i < 400 && G.musuh.length < bil; i++) { G.rakan.forEach((r) => { r.tembakSeterusnya = 2; }); document.querySelector('#lapisCatatan.aktif button')?.click(); window.__maju(100); }
  return G.musuh.length;
}, bil);

test.describe('pokok dan belukar', () => {
  for (const kualiti of ['rendah', 'sederhana', 'tinggi']) {
    test(`bilangan sama seperti dahulu, dan tiada pokok di tempat yang salah: ${kualiti}`, async ({ p }) => {
      await p.buka({ akar: PERCUBAAN, kualiti });
      await p.mula('darurat');
      const h = await p.keadaan(() => {
        const G = window.__uji.G(), S = G.misi.susun, senarai = G.pokok.senarai, salah = [], bil = {};
        const jarak = (k, x, z) => Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1));
        const garis = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0), 1); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
        const titik = Object.entries(S.perlindungan).flatMap(([n, t]) => t.map((q) => ({ q, ke: S.posisi[S.sasaran[n]] })));
        // set yang juga menembak kubu lain: dari tenggara ke kubu timur (peringkat 2), dan dari timur ke kubu sungai (peringkat 4)
        for (const t of Object.values(S.tenggara)) for (const [n, i] of t) titik.push({ q: S.perlindungan[n][i], ke: S.posisi.timur });
        for (const q of S.perlindungan.timurJauh) titik.push({ q, ke: S.posisi.sungai });
        const rumahJauh = S.kampungJauh.map(([x, z]) => ({ x0: x - 4, x1: x + 4, z0: z - 4, z1: z + 4 }));
        const bangunan = Object.values(S.bina).flatMap((b) => b.kotak).concat(rumahJauh), padat = G.kotak.filter((k) => !k.lalu);
        for (const [jenis, t] of Object.entries(senarai)) {
          bil[jenis] = t.length;
          for (const { x, z } of t) {
            const silap = (sebab) => salah.push([jenis, sebab, +x.toFixed(1), +z.toFixed(1)]);
            if (z > S.jalan.z0 - 0.5 && z < S.jalan.z1 + 0.5) silap('di atas jalan raya');
            if (z < S.sungai.dekat && z > S.sungai.jauh) silap('di dalam sungai');
            if (x > S.halaman.x0 && x < S.halaman.x1 && z > S.halaman.z0 && z < S.halaman.z1) silap('di dalam pagar');
            if (bangunan.some((k) => jarak(k, x, z) < (jenis === 'semak' ? 0.3 : 0.8))) silap('di dalam bangunan');
            if (jenis === 'semak' && padat.some((k) => jarak(k, x, z) < 0.1)) silap('di dalam benda pejal');
            if (titik.some(({ q }) => Math.hypot(q[0] - x, q[1] - z) < 1.5)) silap('di tempat musuh berlindung');
            // tembakan menembusi batang, jadi batang tidak boleh menyembunyikan musuh yang berlindung daripada kubu yang diserangnya
            if (titik.some(({ q, ke }) => garis(x, z, q, [ke.x, ke.z]) < 0.5)) silap('menghalang pandangan ke tempat berlindung');
          }
        }
        return { bil, salah: salah.slice(0, 12), n: salah.length, timur: senarai.getah.filter((t) => t.x > S.halaman.x1 + 4 && t.z < S.jalan.z0).length };
      });
      expect(h.bil).toEqual(JUMLAH[kualiti]);
      expect(h.salah, String(h.n)).toEqual([]);
      // ladang getah berada di timur pagar mengikut peta, dan juga di seberang jalan raya
      expect(h.timur).toBeGreaterThan(JUMLAH[kualiti].getah * 0.35); expect(h.timur).toBeLessThan(JUMLAH[kualiti].getah * 0.6);
    });
  }

  test('pokok penuh dekat dengan pemain sahaja; selebihnya gambar 4 segi tiga dalam satu panggilan', async ({ p, context }) => {
    const q = new (p.constructor)(await context.newPage()), h = [];
    for (const [x, kualiti] of [[p, 'tinggi'], [q, 'sederhana']]) {
      await x.page.bringToFront();
      await x.buka({ akar: PERCUBAAN, kualiti });
      await x.mula('darurat', 'jelajah');
      h.push(await x.keadaan(() => {
        const G = window.__uji.G(), P = G.pokok, segi = (o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, tempat = [];
        for (const [x, z] of [[34, -14], [0, 46], [8, -34]]) {
          Object.assign(G.pemain, { x, z, vx: 0, vz: 0 }); window.__maju(100);
          const n = { x: +G.pemain.x.toFixed(1), z: +G.pemain.z.toFixed(1), jangka: 0, ada: 0 };
          for (const [jenis, t] of Object.entries(P.senarai)) n.jangka += t.filter((e) => Math.hypot(e.x - G.camera.position.x, e.z - G.camera.position.z) < P.jejari.value * (P.lebih[jenis] || 1) - 0.6).length;
          for (const v of P.jenis) n.ada += v.jala[0].count;
          tempat.push(n);
        }
        return { jejari: P.jejari.value, penuh: P.jenis.map((v) => [v.nama, v.jala.reduce((n, o) => n + segi(o), 0)]), jauh: segi(P.jauh), bilJauh: P.jauh.count, semua: Object.values(P.senarai).reduce((n, t) => n + t.length, 0), rumput: [segi(P.rumputJauh), P.rumputJauh.count], tempat };
      }));
    }
    expect(h[0].jejari).toBe(20); expect(h[1].jejari).toBe(12);
    for (const k of h) {
      for (const [nama, segi] of k.penuh) { expect(segi, nama).toBeLessThanOrEqual(6000); expect(segi, nama).toBeGreaterThan(100); }
      expect(k.jauh).toBe(4); expect(k.bilJauh).toBe(k.semua);
      expect(k.rumput[0]).toBe(4); expect(k.rumput[1]).toBeGreaterThan(2000);
      // hanya pokok di dalam jejari (dan jalur pertukarannya) dilukis penuh
      for (const t of k.tempat) { expect(t.ada, JSON.stringify(k.tempat)).toBeGreaterThanOrEqual(t.jangka); expect(t.ada, JSON.stringify(k.tempat)).toBeLessThan(t.jangka * 1.6 + 12); }
      expect(k.tempat[1].jangka).toBeGreaterThan(5);
    }
  });

  // kad grafik lama tidak mempunyai sasaran HDR, jadi ia melukis tanpa bayang sentuhan
  for (const [kualiti, mod, lama] of [['sederhana', 'jelajah'], ['sederhana'], ['tinggi', 'jelajah'], ['tinggi'], ['rendah', 'jelajah'], ['rendah'], ['sederhana', 'jelajah', true]]) {
    test(`gambar pokok sama terang dan sama besar dengan pokok penuh: ${kualiti}, ${mod || 'malam'}${lama ? ', kad grafik lama' : ''}`, async ({ p }) => {
      if (lama) await p.page.addInitScript(() => { const asal = WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension = function (n) { return /color_buffer/.test(n) ? null : asal.call(this, n); }; });
      await p.buka({ akar: PERCUBAAN, kualiti });
      await p.mula('darurat', mod);
      const h = await p.keadaan(() => {
        const G = window.__uji.G(), T = window.THREE, P = G.pokok, r = G.renderer, kosong = r.render, k = r.domElement, c = document.createElement('canvas'); c.width = k.width; c.height = k.height;
        const cg = c.getContext('2d', { willReadFrequently: true }), hasil = [], jejari = P.jejari.value;
        G.pemain.kebal = 1e9; G.sceneModel.visible = false; G.jeda = true;
        const gambar = () => { r.render = window.__lukisAsal; window.__maju(17); r.render = kosong; cg.drawImage(k, 0, 0); return Uint8ClampedArray.from(cg.getImageData(0, 0, k.width, k.height).data); };
        const L = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        // sembunyikan semua pokok dan rumput kecuali yang satu ini; pulangkan fungsi untuk mengembalikannya
        const asingkan = (e) => {
          const titik = P.titik, m = P.jauh.instanceMatrix, asal = m.array.slice(), n = titik.indexOf(e), rumput = [P.rumputJauh, ...P.rumpun.flatMap((v) => v.jala)];
          P.titik = [e]; m.array.fill(0); m.array.set(asal.subarray(n * 16, n * 16 + 16), n * 16); m.needsUpdate = true; rumput.forEach((o) => { o.visible = false; });
          return () => { P.titik = titik; m.array.set(asal); m.needsUpdate = true; rumput.forEach((o) => { o.visible = true; }); };
        };
        for (const jenis of ['getah', 'hutan', 'kelapa', 'semak']) {
          // tiga pokok bagi setiap jenis, dilihat bersendirian dari jarak pertukaran
          // (jika benda lain melindunginya, ambil pokok yang berikutnya)
          const t = P.senarai[jenis], had = { semak: 60, kelapa: G.kualiti === 'sederhana' ? 500 : 250 }[jenis] || 1500;
          for (const f of [0.2, 0.5, 0.8]) for (let cuba = 0; cuba < 12; cuba++) {
            const e = t[(Math.floor(t.length * f) + cuba) % t.length];
            const jarak = jejari * (P.lebih[jenis] || 1), a = 2.2 + e.x, mata = new T.Vector3(e.x + Math.cos(a) * jarak, (e.y || 0) + 1.6, e.z + Math.sin(a) * jarak), sasar = new T.Vector3(e.x, (e.y || 0) + (jenis === 'semak' ? 0.5 : 5), e.z);
            G.kameraUji = () => { G.camera.position.copy(mata); G.camera.lookAt(sasar); G.camera.updateMatrixWorld(true); };
            const asing = asingkan(e);
            const ambil = (n) => { P.jejari.value = n; G.kameraUji(); P.kemas(true); return gambar(); };
            // luas diukur tanpa bayang matahari pokok itu di atas tanah; terang diukur dengan bayangnya
            const bayang = [P.jauh, ...P.jenis.flatMap((v) => v.jala)].filter((o) => o.castShadow), hidup = (y) => bayang.forEach((o) => { o.castShadow = y; });
            ambil(90); const dekat = ambil(90); ambil(1); const jauh = ambil(1); hidup(false); P.jauh.visible = false; for (let i = 0; i < 4; i++) ambil(1); const kosongnya = ambil(1); P.jauh.visible = true; // beberapa bingkai, kerana peta bayang dikemas kini bergilir-gilir
            // Pada waktu malam belukar hampir segelap tanah di belakangnya, jadi luasnya diukur di hadapan latar merah jambu yang terang: semua benda lain disembunyikan.
            const pokoknya = new Set([P.jauh, ...P.jenis.flatMap((v) => v.jala)]), lain = []; G.scene.traverseVisible((o) => { if ((o.isMesh || o.isPoints || o.isSprite || o.isLine) && !pokoknya.has(o)) lain.push(o); });
            lain.forEach((o) => { o.layers.disable(0); }); const latar = G.scene.background; G.scene.background = new T.Color(1, 0, 1);
            ambil(90); const rata = ambil(90); ambil(1); const rataJauh = ambil(1); P.jauh.visible = false; const tiada = ambil(1); P.jauh.visible = true; hidup(true); asing();
            lain.forEach((o) => { o.layers.enable(0); }); G.scene.background = latar;
            // terang: piksel yang diliputi oleh kedua-duanya sahaja; luas: semua piksel yang diliputi
            let ld = 0, lj = 0, nd = 0, nj = 0, n = 0;
            for (let i = 0; i < dekat.length; i += 4) {
              const beza = (g, t, had) => Math.abs(g[i] - t[i]) + Math.abs(g[i + 1] - t[i + 1]) + Math.abs(g[i + 2] - t[i + 2]) > had;
              nd += beza(rata, tiada, 120); nj += beza(rataJauh, tiada, 120);
              const bd = beza(dekat, kosongnya, 6), bj = beza(jauh, kosongnya, 6);
              if (bd && bj) { n++; ld += L(dekat, i); lj += L(jauh, i); }
            }
            if (n < had && cuba < 11) continue;
            hasil.push({ jenis, terang: +(lj / ld).toFixed(3), luas: +(nj / nd).toFixed(3), piksel: n, aras: +(ld / n).toFixed(1) });
            break;
          }
        }
        P.jejari.value = jejari;
        hasil.push(!!(G.pasca && G.pasca.hdr));
        return hasil;
      });
      expect(h.pop()).toBe(kualiti !== 'rendah' && !lama);
      for (const e of h) {
        expect(e.piksel, JSON.stringify(h)).toBeGreaterThanOrEqual({ semak: 60, kelapa: kualiti === 'sederhana' ? 500 : 250 }[e.jenis] || 1500);
        // Sederhana (tahap yang disyorkan) paling ketat. Bagi tahap lain, satu pokok boleh lari 15% kerana arah cahaya, tetapi purata setiap jenis tidak boleh.
        expect(Math.abs(e.terang - 1), JSON.stringify(h)).toBeLessThan(kualiti === 'sederhana' && !lama ? 0.1 : 0.15);
        // paku pakis yang nipis hanya belasan piksel tingginya pada jarak ini, jadi luasnya boleh lari lebih banyak
        expect(e.luas, JSON.stringify(h)).toBeGreaterThan(e.jenis === 'semak' ? 0.5 : 0.8); expect(e.luas, JSON.stringify(h)).toBeLessThan(1.25);
      }
      for (const jenis of new Set(h.map((e) => e.jenis))) { const t = h.filter((e) => e.jenis === jenis); expect(Math.abs(t.reduce((j, e) => j + e.terang, 0) / t.length - 1), jenis + ' ' + JSON.stringify(h)).toBeLessThan(0.08); }
    });
  }

  // Had yang sama seperti ujian dari kubu selatan dalam percubaan.spec.js, dari kubu lain yang dipertahankan pemain.
  for (const [kualiti, segi, panggilan] of [['rendah', 423000, 323], ['sederhana', 1392000, 594], ['tinggi', 2394000, 872]]) {
    test(`pandangan dari kubu timur dan sungai tidak lebih berat daripada dahulu, dan musuh 20 m nampak: ${kualiti}`, async ({ p }) => {
      await p.buka({ akar: PERCUBAAN, kualiti });
      await p.mula('darurat');
      expect(await gelombang(p, 12)).toBe(12);
      const h = await p.keadaan(() => {
        const G = window.__uji.G(), T = window.THREE, r = G.renderer, kosong = r.render, S = G.misi.susun, hasil = {}, C = S.perlindungan;
        G.pemain.kebal = 1e9; G.gelombang.dimunculkan = G.gelombang.jumlah;
        const lukis = () => { r.render = window.__lukisAsal; window.__maju(17); r.render = kosong; };
        const k = r.domElement, c = document.createElement('canvas'); c.width = k.width; c.height = k.height; const cg = c.getContext('2d', { willReadFrequently: true });
        const gambar = () => { lukis(); cg.drawImage(k, 0, 0); return Uint8ClampedArray.from(cg.getImageData(0, 0, k.width, k.height).data); };
        for (const [nama, pos, titik] of [['timur', S.posisi.timur, [...C.timurDekat, ...C.timurJauh]], ['sungai', S.posisi.sungai, [...C.sungaiTimur, C.timurDekat[0], C.timurDekat[2]]], ['sungai ke barat', S.posisi.sungai, [...C.sungaiBarat, ...C.barat]]]) {
          const tuju = titik[0], yaw = Math.atan2(-(tuju[0] - pos.x), -(tuju[1] - pos.z));
          const letak = () => {
            G.musuh.slice(0, 6).forEach((m, i) => { const [x, z] = titik[i % titik.length]; Object.assign(m, { x, z, keadaan: 'skrip', putar: Math.atan2(pos.x - x, pos.z - z), laju: 0 }); });
            Object.assign(G.pemain, { x: pos.x, z: pos.z, vx: 0, vz: 0 }); G.yaw = yaw; G.pitch = -0.02;
          };
          for (let i = 0; i < 10; i++) { letak(); window.__maju(100); }
          letak(); lukis(); r.info.autoReset = false; let segi = 0, panggilan = 0;
          for (let i = 0; i < 2; i++) { letak(); r.info.reset(); lukis(); segi = Math.max(segi, r.info.render.triangles); panggilan = Math.max(panggilan, r.info.render.calls); }
          r.info.autoReset = true;
          hasil[nama] = { segi, panggilan, musuh: G.musuh.length };
          if (nama !== 'timur') continue;
          // seorang musuh berdiri 20 m di timur kubu: beza kecerahannya dengan latar
          // pakaian mereka berbeza-beza, jadi keenam-enamnya diukur
          G.sceneModel.visible = false; hasil.nampak = [];
          for (const m of G.musuh.slice(0, 6)) {
          const sedia = () => { letak(); G.musuh.forEach((x) => x !== m && Object.assign(x, { x: 0, z: -300 })); Object.assign(m, { x: pos.x + 19.6, z: pos.z + 4, putar: Math.atan2(-19.6, -4) }); }; // menghadap pemain, seperti penyerang sebenar
          sedia(); window.__maju(100); sedia(); const a = gambar(); m.o.g.visible = false; sedia(); const d = gambar(); m.o.g.visible = true;
          const q = (y) => { const w = new T.Vector3(m.x, y, m.z).project(G.camera); return [(w.x + 1) / 2 * k.width, (1 - w.y) / 2 * k.height]; }, [x0, y0] = q(1.75), [, y1] = q(0), l = (y1 - y0) * 0.22; let n = 0, beza = 0;
          for (let y = y0 | 0; y < y1; y++) for (let x = (x0 - l) | 0; x < x0 + l; x++) {
            const i = (y * k.width + x) * 4, L = (z) => 0.2126 * z[i] + 0.7152 * z[i + 1] + 0.0722 * z[i + 2];
            if ([0, 1, 2].reduce((t, e) => t + Math.abs(a[i + e] - d[i + e]), 0) > 4) { n++; beza += Math.abs(L(a) - L(d)); }
          }
          hasil.nampak.push({ wajah: m.o.g.userData.wajah, bahagian: n / ((y1 - y0) * 2 * l), beza: +(beza / Math.max(n, 1)).toFixed(1) });
          }
          G.sceneModel.visible = true;
        }
        return hasil;
      });
      for (const nama of ['timur', 'sungai', 'sungai ke barat']) {
        expect(h[nama].musuh, JSON.stringify(h)).toBeGreaterThanOrEqual(6);
        expect(h[nama].segi, nama + ' ' + JSON.stringify(h)).toBeLessThanOrEqual(segi);
        expect(h[nama].panggilan, nama + ' ' + JSON.stringify(h)).toBeLessThanOrEqual(panggilan);
      }
      expect(h.nampak.length).toBe(6);
      for (const e of h.nampak) expect(e.bahagian, JSON.stringify(h)).toBeGreaterThan(0.15); // seorang yang berdiri menghadap pemain memenuhi kira-kira 19 hingga 27% daripada kotak yang mengelilinginya
      for (const e of h.nampak) expect(e.beza, JSON.stringify(h)).toBeGreaterThan(8);
    });
  }
});

test('benda yang jauh dilukis dengan versi ringkas, dan bayang pelita sentiasa ringkas', async ({ p }) => {
  await p.buka({ akar: PERCUBAAN, kualiti: 'sederhana' });
  await p.mula('darurat');
  const h = await p.keadaan(() => {
    const G = window.__uji.G(), r = G.renderer, kosong = r.render, asal = r.renderBufferDirect, hasil = {}, benda = [];
    G.scene.traverse((o) => { if (o.isMesh && o.geometry.userData.julat) benda.push(o); });
    const satu = (o) => o.geometry.userData.julat.ringkas[1] / o.geometry.userData.julat.penuh[1];
    G.jeda = true; G.sceneModel.visible = false;
    let catat = [];
    r.renderBufferDirect = function (kamera, sc, geo, mat, o, g) { if (geo.userData.julat) catat.push([o, kamera === G.camera ? 'utama' : 'bayang', geo.drawRange.count === geo.userData.julat.penuh[1] ? 'penuh' : 'ringkas']); return asal.apply(this, arguments); };
    const o = benda.find((x) => x.name === 'karung0'), pusat = new window.THREE.Vector3(); o.computeBoundingSphere(); pusat.copy(o.boundingSphere.center);
    for (const jarak of [6, 30]) {
      G.kameraUji = () => { G.camera.position.set(pusat.x, 2, pusat.z + jarak); G.camera.lookAt(pusat); G.camera.updateMatrixWorld(true); }; G.kameraUji(); G.camera.position.set(pusat.x, 2, pusat.z + jarak);
      catat = []; r.render = window.__lukisAsal; for (let i = 0; i < 3; i++) window.__maju(16); r.render = kosong;
      hasil[jarak] = [...new Set(catat.filter((c) => c[0] === o && c[1] === 'utama').map((c) => c[2]))];
      hasil['bayang' + jarak] = [...new Set(catat.filter((c) => c[1] === 'bayang').map((c) => c[2]))];
    }
    hasil.jarakKamera = +Math.hypot(G.camera.position.x - pusat.x, G.camera.position.z - pusat.z).toFixed(1);
    hasil.julat = benda.every((x) => x.geometry.drawRange.start === 0 && x.geometry.drawRange.count === x.geometry.userData.julat.penuh[1]); // dikembalikan selepas melukis
    hasil.nisbah = Math.max(...benda.map(satu)); hasil.bil = benda.length;
    return hasil;
  });
  expect(h[6], JSON.stringify(h)).toEqual(['penuh']); expect(h[30], JSON.stringify(h)).toEqual(['ringkas']);
  expect(h.bayang6, JSON.stringify(h)).toEqual(['ringkas']); expect(h.julat).toBe(true);
  expect(h.nisbah).toBeLessThan(0.76); expect(h.bil).toBeGreaterThan(20);
});

test('setiap benda dilukis sekali sahaja dalam satu bingkai, walaupun pelita tangga kelihatan', async ({ p }) => {
  await p.buka({ akar: PERCUBAAN, kualiti: 'rendah' });
  await p.mula('darurat');
  const h = await p.keadaan(() => {
    const G = window.__uji.G(), r = G.renderer, kosong = r.render, asal = r.renderBufferDirect, bil = new Map(), sebab = [];
    G.scene.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.transmission > 0) sebab.push(o.name + ' ' + m.name); });
    G.jeda = true; G.sceneModel.visible = false;
    const q = G.misi.susun.pelita.find((x) => x.jenis === 'tangga');
    G.kameraUji = () => { G.camera.position.set(q.x + 6, 2, q.z + 6); G.camera.lookAt(q.x, 1.5, q.z); G.camera.updateMatrixWorld(true); }; G.kameraUji();
    r.renderBufferDirect = function (kamera, sc, geo, mat, o, g) { if (kamera === G.camera && !g) bil.set(o, (bil.get(o) || 0) + 1); return asal.apply(this, arguments); };
    // satu bingkai yang benar-benar melukis adegan
    for (let i = 0; i < 6 && !bil.size; i++) { r.render = window.__lukisAsal; window.__maju(17); r.render = kosong; }
    r.renderBufferDirect = asal;
    return { sebab, ganda: [...bil].filter(([o, n]) => n > 1).map(([o]) => o.name).slice(0, 8), pelita: [...bil.keys()].some((o) => o.parent && o.parent.name === 'pelita_tangga'), jumlah: bil.size };
  });
  expect(h.pelita, JSON.stringify(h)).toBe(true); expect(h.jumlah).toBeGreaterThan(20);
  expect(h.ganda, JSON.stringify(h)).toEqual([]);
});

test('daun yang nipis tidak bertepi ungu, tetapi pemain yang cedera masih melihat warna yang terpisah', async ({ p }) => {
  await p.buka({ akar: PERCUBAAN, kualiti: 'sederhana' });
  await p.mula('darurat', 'jelajah');
  const h = await p.keadaan(() => {
    const G = window.__uji.G(), r = G.renderer, k = document.createElement('canvas'), x = k.getContext('2d', { willReadFrequently: true });
    G.jeda = true; G.sceneModel.visible = false; G.camera.fov = 35; G.camera.updateProjectionMatrix();
    // pelepah kelapa di hadapan langit yang cerah, dekat tepi gambar
    const e = [...G.pokok.senarai.kelapa].sort((a, b) => a.z - b.z)[0];
    G.camera.position.set(e.x - 3, 1.6, e.z + 12); G.camera.rotation.set(0.5, 0.1, 0, 'YXZ'); G.camera.updateMatrixWorld(); G.pokok.kemas(true);
    const ukur = (cedera) => {
      G.pemain.kesanCedera = cedera; r.render = window.__lukisAsal; for (let i = 0; i < 3; i++) window.__maju(17);
      const d = r.domElement; k.width = d.width; k.height = d.height; x.drawImage(d, 0, 0); r.render = () => {};
      const a = x.getImageData(0, 0, k.width, k.height).data; let ungu = 0, gelap = 0;
      for (let i = 0; i < a.length; i += 4) { if (a[i] + a[i + 1] + a[i + 2] < 330) gelap++; if (Math.min(a[i], a[i + 2]) - a[i + 1] > 14) ungu++; }
      return { ungu, gelap };
    };
    return { biasa: ukur(0), cedera: ukur(0.8) };
  });
  expect(h.biasa.gelap, JSON.stringify(h)).toBeGreaterThan(3000); // pelepah memang kelihatan
  expect(h.biasa.ungu / h.biasa.gelap, JSON.stringify(h)).toBeLessThan(0.002);
  expect(h.cedera.ungu, JSON.stringify(h)).toBeGreaterThan(h.biasa.ungu * 5 + 100);
});
