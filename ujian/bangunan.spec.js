// Bangunan nyata di Bukit Kepong dalam percubaan. Ukuran dan rupanya mengikut docs/rujukan/bukit-kepong.md.
'use strict';
const { test, expect } = require('./bantu');

const PERCUBAAN = 'binaan/percubaan';
// Pancarkan sinar ke dalam bangunan sahaja: jarak dari asal ke permukaan pertama, atau null
const SINAR = (o, asal, arah, jauh) => {
  const T = window.THREE, r = new T.Raycaster(new T.Vector3(...asal), new T.Vector3(...arah).normalize(), 0, jauh);
  o.updateMatrixWorld(true); const h = r.intersectObject(o, true).filter((x) => x.object.visible)[0];
  return h ? h.distance : null;
};

test.describe('balai polis', () => {
  test('bentuknya mengikut lembaran rujukan: lantai 1.1 m, anjung di hujung barat, tiada tiang nipis di hadapan', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan((sinar) => {
      const f = eval(sinar), G = window.__uji.G(), b = G.balai.group, k = G.rakan.find((r) => r.nama === 'Konstabel'), jala = [];
      b.traverse((o) => { if (o.isMesh) jala.push(o); });
      const turun = (x, z) => { const d = f(b, [x, 2.9, z], [0, -1, 0], 4); return d === null ? null : +(2.9 - d).toFixed(3); };
      const depan = []; // beranda lama: z -17 hingga -14.4, sepanjang bahagian selatan
      for (const y of [0.6, 1.4, 2.2]) for (const z of [-16.3, -15.5, -14.7]) depan.push(f(b, [-9, y, z], [1, 0, 0], 18));
      return { anjung: turun(k.x, k.z), konstabel: k.y, tangga: turun(-9.8, -21.1), depan: depan.filter((d) => d !== null),
        tingkapDalam: f(b, [0, 2.4, -12], [0, 0, -1], 20), segi: jala.reduce((n, o) => n + o.geometry.index.count / 3, 0), jala: jala.length };
    }, `(${SINAR.toString()})`);
    expect(h.anjung).toBeCloseTo(1.1, 1); expect(h.konstabel).toBe(1.1);
    expect(h.tangga).toBeGreaterThan(0.1); expect(h.tangga).toBeLessThan(0.5);
    expect(h.depan).toEqual([]);
    expect(h.tingkapDalam).toBeGreaterThan(5.5); // melalui tingkap selatan: bilik sebenar di dalam, bukan satah hitam di belakang tingkap
    expect(h.segi).toBeGreaterThan(5000); expect(h.segi).toBeLessThanOrEqual(40000); expect(h.jala).toBeLessThanOrEqual(12);
  });

  test('pejal di tempat yang kelihatan sahaja: badan balai dan anjung, tanpa dinding halimunan di bekas beranda', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan(() => {
      const { G: g, input } = window.__uji, G = g(), S = G.misi.susun, dekat = G.kotak.filter((k) => k.x1 > -10 && k.x0 < 8 && k.z1 > -25.5 && k.z0 < -14 && !k.rendah && !k.lalu);
      const jalan = (dari, yaw) => { Object.assign(G.pemain, dari, { kebal: 1e9 }); G.yaw = yaw; input.gerakZ = -1; for (let i = 0; i < 60; i++) window.__maju(50); input.gerakZ = 0; return [G.pemain.x, G.pemain.z]; };
      return { sama: JSON.stringify(dekat) === JSON.stringify(S.bina.balai.kotak), jumlah: dekat.length, sepanjang: jalan({ x: -6, z: -16 }, -Math.PI / 2), keDinding: jalan({ x: -3, z: -14.6 }, 0), keTangga: jalan({ x: -12, z: -21.1 }, -Math.PI / 2) };
    });
    expect(h.jumlah).toBe(2); expect(h.sama).toBe(true);
    expect(h.sepanjang[0]).toBeGreaterThan(0);          // berjalan di bekas beranda
    expect(h.keDinding[1]).toBeCloseTo(-16.62, 1);      // berhenti di dinding: -17 + 0.38
    expect(h.keTangga[0]).toBeCloseTo(-9.98, 1);        // berhenti di kaki tangga
  });

  test.describe('papan tanda', () => {
    test.use({ viewport: { width: 1280, height: 720 } });
    for (const kualiti of ['sederhana', 'rendah']) test(`boleh dibaca dari 8 m dalam cahaya pelita, ${kualiti}`, async ({ p }) => {
      await p.buka({ akar: PERCUBAAN, kualiti });
      await p.mula('darurat');
      await p.maju(3000);
      const h = await p.keadaan(() => {
        const G = window.__uji.G(), T = window.THREE, k = document.getElementById('kanvasPermainan'), tanda = G.balai.group.getObjectByName('tanda'), W = 256, H = 64;
        tanda.geometry.computeBoundingBox(); const b = tanda.geometry.boundingBox, titik = (u, v) => tanda.localToWorld(new T.Vector3(b.max.x, b.min.y + (b.max.y - b.min.y) * v, b.min.z + (b.max.z - b.min.z) * u)).project(G.camera);
        G.jeda = true; G.renderer.render = window.__lukisAsal; G.sceneModel.visible = false; G.rakan.forEach((r) => { r.o.g.visible = false; });
        const pusat = tanda.localToWorld(b.getCenter(new T.Vector3()));
        G.camera.position.set(pusat.x - 8, 1.62, pusat.z); G.camera.lookAt(pusat); G.camera.updateMatrixWorld();
        const c = document.createElement('canvas'); c.width = k.width; c.height = k.height; const g = c.getContext('2d', { willReadFrequently: true });
        // kecerahan papan pada petak W x H, dibaca melalui unjuran kamera
        const baca = () => {
          window.__maju(17); g.drawImage(k, 0, 0); const d = g.getImageData(0, 0, k.width, k.height).data, keluar = [];
          for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const v = titik((i + 0.5) / W, (j + 0.5) / H), n = (Math.round((1 - v.y) / 2 * k.height) * k.width + Math.round((v.x + 1) / 2 * k.width)) * 4; keluar.push(0.2126 * d[n] + 0.7152 * d[n + 1] + 0.0722 * d[n + 2]); }
          return keluar;
        };
        for (let i = 0; i < 3; i++) window.__maju(17);
        const sebenar = baca(), asal = tanda.material; tanda.material = new T.MeshBasicMaterial({ map: asal.map }); const rata = baca(); tanda.material = asal;
        const pusing = (a) => { const m = a.reduce((x, y) => x + y, 0) / a.length; return a.map((x) => x - m); }, kali = (a, b) => a.reduce((n, x, i) => n + x * b[i], 0), a = pusing(sebenar), r = pusing(rata);
        const isih = [...sebenar].sort((x, y) => x - y);
        return { sama: kali(a, r) / Math.sqrt(kali(a, a) * kali(r, r)), gelap: isih[Math.floor(isih.length * 0.1)], terang: isih[Math.floor(isih.length * 0.95)] };
      });
      expect(h.sama, JSON.stringify(h)).toBeGreaterThanOrEqual(0.8);
      expect(h.terang - h.gelap, JSON.stringify(h)).toBeGreaterThan(25); // kontras yang mata boleh lihat pada waktu malam
    });
  });

  test('setiap bahan bangunan mempunyai nilai hangus, dan balai tidak menghanguskan berek', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan(() => {
      const G = window.__uji.G(), balai = new Set(), berek = new Set(); G.balai.group.traverse((o) => { if (o.isMesh) balai.add(o.material); }); G.berek.group.traverse((o) => { if (o.isMesh) berek.add(o.material); });
      return { hangus: [...balai].filter((m) => !m.isMeshBasicMaterial).map((m) => m.userData.hangus && m.userData.hangus.value), kongsi: [...balai].filter((m) => berek.has(m)).length };
    });
    expect(h.hangus.length).toBeGreaterThan(1); expect(h.hangus.every((v) => v === 0)).toBe(true); expect(h.kongsi).toBe(0);
  });
});

test.describe('berek, kampung, sungai dan pertahanan', () => {
  test('setiap kotak pejal sepadan dengan benda yang kelihatan, dalam jarak 0.4 m', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan(() => {
      const G = window.__uji.G(), T = window.THREE, r = new T.Raycaster(), benda = G.tempat, salah = [], q = new T.Vector3(), d = new T.Vector3(); let karung = 0;
      G.scene.updateMatrixWorld(true);
      benda.traverse((o) => { if (o.isInstancedMesh) o.computeBoundingSphere(); });
      const kena = (x, z, y, dx, dz, jauh) => { r.set(q.set(x, y, z), d.set(dx, 0, dz)); r.far = jauh; const k = r.intersectObject(benda, true)[0]; return k ? k.distance : null; };
      G.kotak.forEach((k, i) => {
        const cx = (k.x0 + k.x1) / 2, cz = (k.z0 + k.z1) / 2, w = k.x1 - k.x0, l = k.z1 - k.z0;
        // Tembok karung melengkung dan dibina daripada kotak kecil yang bertindih, jadi sisi setiap kotak berada di dalam tembok. Dari atas, mesti ada karung setinggi kotak itu.
        if (k.rendah && (k.y1 === 1.08 || k.lalu)) { // kotak berjalan dan kotak peluru
          r.set(q.set(cx, 3, cz), d.set(0, -1, 0)); r.far = 3;
          const j = r.intersectObject(benda, true)[0], y = j ? 3 - j.distance : 0;
          karung++; if (y < 0.75 || y > 1.35 || !/^karung/.test(j.object.name)) salah.push([i, 'karung', +y.toFixed(2), +cx.toFixed(2), +cz.toFixed(2)]);
          return;
        }
        // Benda lain: dari setiap sisi, sekurang-kurangnya satu sinar mengenai benda dalam 0.4 m dari muka kotak.
        for (const [nama, dx, dz, muka, lebar] of [['barat', 1, 0, k.x0, l], ['timur', -1, 0, k.x1, l], ['utara', 0, 1, k.z0, w], ['selatan', 0, -1, k.z1, w]]) {
          let dekat = Infinity;
          for (const y of [0.3, 0.7, 0.95, 1.25, 2.0, 0.21, 0.43, 0.66, 0.87]) if (y < k.y1) for (const s of [-0.42, -0.3, -0.15, 0, 0.15, 0.3, 0.42]) {
            const x = dx ? muka - dx * 1.5 : cx + s * lebar, z = dx ? cz + s * lebar : muka - dz * 1.5;
            if (dekat <= 0.4) continue;
            const j = kena(x, z, y, dx, dz, 1.95);
            if (j !== null) dekat = Math.min(dekat, Math.abs(j - 1.5));
          }
          if (dekat > 0.4) salah.push([i, nama, dekat, k.x0, k.x1, k.z0, k.z1].map((v) => (typeof v === 'number' ? +v.toFixed(2) : v)));
        }
      });
      return { salah, bil: G.kotak.length, karung };
    });
    expect(h.bil - h.karung).toBeGreaterThan(40); expect(h.karung).toBeGreaterThan(30);
    expect(h.salah).toEqual([]);
  });

  test('berek: barisan rendah enam bilik dengan tiga tangga menghadap balai; dapur di atas tanah', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan((sinar) => {
      const f = eval(sinar), G = window.__uji.G(), b = G.berek.group, turun = (o, x, z, y = 2.4) => { const d = f(o, [x, y, z], [0, -1, 0], y + 0.5); return d === null ? null : +(y - d).toFixed(2); };
      const tangga = []; let dalam = false; // sepanjang bahagian utara, 0.2 m di luar lantai: anak tangga atau kosong
      for (let x = -7.4; x <= 8.4; x += 0.1) { const y = turun(b, x, -12.45, 0.95), ada = y !== null && y > 0.15; if (ada && !dalam) tangga.push(+x.toFixed(1)); dalam = ada; }
      const pintu = []; let buka = false; // pada ketinggian 1.9 m, bukaan ke dalam bilik di sepanjang serambi
      for (let x = -7.4; x <= 8.4; x += 0.1) { const d = f(b, [x, 1.6, -12.0], [0, 0, 1], 9), ada = d !== null && d > 1.4; if (ada && !buka) pintu.push(+x.toFixed(1)); buka = ada; }
      return { tangga, pintu, lantai: turun(b, 3, -11.8), dapur: turun(G.dapur.group, 3, -4.7, 1.9), bumbung: f(b, [0, 9, -9.5], [0, -1, 0], 9) };
    }, `(${SINAR.toString()})`);
    expect(h.tangga.length, JSON.stringify(h)).toBe(3);
    expect(h.pintu.length, JSON.stringify(h)).toBeGreaterThanOrEqual(6);
    expect(h.lantai).toBeCloseTo(1.0, 1); expect(h.dapur).toBeLessThan(0.25); expect(h.bumbung).not.toBeNull();
  });

  const pagar = (p) => p.keadaan(() => {
    const G = window.__uji.G(), T = window.THREE, S = G.misi.susun, kotak = (o) => new T.Box3().setFromObject(o), P = G.pagar, tegak = [];
    G.scene.updateMatrixWorld(true);
    const m = new T.Matrix4(), v = new T.Vector3();
    for (let i = 0; i < P.tiang.count; i++) { P.tiang.getMatrixAt(i, m); tegak.push(v.setFromMatrixPosition(m).toArray()); }
    const jauh = []; // setiap 0.5 m di sepanjang pagar: jarak ke tiang terdekat
    for (const [x0, z0, x1, z1] of S.pagar) { const L = Math.hypot(x1 - x0, z1 - z0); for (let t = 0; t <= L; t += 0.5) { const x = x0 + (x1 - x0) * t / L, z = z0 + (z1 - z0) * t / L; jauh.push(Math.min(...tegak.map((q) => Math.hypot(q[0] - x, q[2] - z)))); } }
    return { jauh: Math.max(...jauh), berdiri: P.berdiri.visible, rebah: P.rebah.visible, tinggi: kotak(P.berdiri).max.y, rendah: kotak(P.rebah).max.y, z: [kotak(P.rebah).min.z, kotak(P.rebah).max.z], x: [kotak(P.rebah).min.x, kotak(P.rebah).max.x], helai: P.helai };
  });
  test('kawat berduri: tiang setiap 2.5 m dan lima helai; bahagian barat rebah mulai peringkat 4 dan berdiri semula apabila bermula semula', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const mula = await pagar(p);
    expect(mula.jauh).toBeLessThanOrEqual(1.3); expect(mula.helai).toBe(5);
    expect([mula.berdiri, mula.rebah]).toEqual([true, false]);
    expect(mula.tinggi).toBeGreaterThan(1.3); expect(mula.rendah).toBeLessThan(0.7);
    expect(mula.z[0]).toBeGreaterThan(-33.5); expect(mula.z[1]).toBeLessThan(-22.5); expect(mula.x[0]).toBeGreaterThan(-21); expect(mula.x[1]).toBeLessThan(-16.5);
    const pada = async (n) => { await p.keadaan((n) => { const { G: g, API } = window.__uji, G = g(); G.pemain.kebal = 1e9; G.peringkat = n - 1; API.seterusnya(); }, n); await p.maju(300); const q = await pagar(p); return [q.berdiri, q.rebah]; };
    expect(await pada(3)).toEqual([true, false]);
    expect(await pada(4)).toEqual([false, true]);
    expect(await pada(2)).toEqual([true, false]);
  });

  test('peluru menembusi kawat berduri', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan(() => {
      const { G: g, input } = window.__uji, G = g();
      G.pemain.kebal = 1e9; G.adaKedua = true; G.peringkat = 1; G.misi.peringkat[1].mula();
      for (let i = 0; i < 400 && !G.musuh.length; i++) { document.querySelector('#lapisCatatan.aktif button')?.click(); G.rakan.forEach((r) => { r.tembakSeterusnya = 2; }); window.__maju(100); }
      const m = G.musuh[0], dahulu = m.nyawa, letak = () => { Object.assign(m, { x: 22, z: -20.5, keadaan: 'skrip', laju: 0 }); Object.assign(G.pemain, { x: 15.6, z: -20.5, vx: 0, vz: 0 }); G.yaw = -Math.PI / 2; G.pitch = -0.06; };
      G.gelombang.dimunculkan = G.gelombang.jumlah; G.rakan.forEach((r) => { r.tembakSeterusnya = 99; });
      for (let i = 0; i < 40 && m.nyawa === dahulu && m.keadaan !== 'mati'; i++) { letak(); input.tembak = i % 2 === 0; window.__maju(60); }
      input.tembak = false;
      return { dahulu, kini: m.nyawa, kawat: G.misi.susun.pagar.some(([x0, z0, x1, z1]) => x0 === 17 && x1 === 17 && z0 < -20.5 && z1 > -20.5) };
    });
    expect(h.kawat).toBe(true); expect(h.kini).toBeLessThan(h.dahulu);
  });

  test('dua pasukan Bren di bawah balai menembak tanpa mencederakan sesiapa, dan keluar apabila balai terbakar', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan(() => {
      const { G: g, API } = window.__uji, G = g(), kedudukan = () => G.krewBren.map((k) => [k.x, k.z, +k.o.g.visible, k.o.jenisSenjata]);
      G.pemain.kebal = 1e9; G.adaKedua = true; G.peringkat = 1; G.misi.peringkat[1].mula();
      const klik = () => document.querySelector('#lapisCatatan.aktif button')?.click(), awal = kedudukan();
      const kepala = G.krewBren.map((k) => { k.o.g.updateWorldMatrix(true, true); return k.o.g.getObjectByName('head').getWorldPosition(new window.THREE.Vector3()).toArray(); }), hujung = G.krewBren.map((k) => k.o.hujung.getWorldPosition(new window.THREE.Vector3()).toArray());
      for (let i = 0; i < 300 && G.musuh.length < 2; i++) { klik(); window.__maju(100); }
      // hanya krew Bren yang menembak: pemain dan rakan diam
      const sebelum = G.krewBren.map((k) => k.tembakan), nyawa = [];
      for (let i = 0; i < 200; i++) { klik(); G.rakan.forEach((r) => { r.tembakSeterusnya = 9; }); window.__maju(100); G.musuh.forEach((m) => { m.awal ??= m.nyawa; if (m.nyawa < m.awal || m.keadaan === 'mati') nyawa.push(m.nyawa); }); }
      const tembak = G.krewBren.map((k, i) => k.tembakan - sebelum[i]), bilRakan = G.rakan.length;
      G.peringkat = 2; API.seterusnya(); let bawah = 99; // peringkat 3: balai terbakar
      for (let i = 0; i < 250; i++) { klik(); window.__maju(100); if (G.krewBren.every((k) => Math.abs(k.x) > 7.3 || k.z < -25.3)) { bawah = i / 10; break; } }
      return { awal, kepala, hujung, tembak, nyawa, bilRakan, bawah, akhir: kedudukan(), api: G.apiMaks };
    });
    expect(h.awal.map((k) => k[0]).sort()).toEqual([0.3, 2.8]); expect(h.awal.every((k) => k[1] > -25 && k[1] < -22.5 && k[2] === 1 && k[3] === 'bren')).toBe(true);
    for (const [x, y, z] of h.kepala) { expect(y).toBeGreaterThan(0.2); expect(y).toBeLessThan(0.75); expect(z).toBeGreaterThan(-24.9); expect(Math.abs(x)).toBeLessThan(4); } // meniarap di bawah lantai
    for (const [, y, z] of h.hujung) { expect(y).toBeGreaterThan(0.22); expect(y).toBeLessThan(0.62); expect(z).toBeLessThan(-24.95); } // laras keluar melalui lubang
    expect(Math.min(...h.tembak)).toBeGreaterThan(5); expect(h.nyawa).toEqual([]);
    expect(h.bawah).toBeLessThan(15);
  });

  test('jeti, sampan dan bot polis di sungai: kelihatan, tetapi di luar jangkauan pemain', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    const h = await p.keadaan(() => {
      const G = window.__uji.G(), T = window.THREE, k = (o) => { const b = new T.Box3().setFromObject(o); return { x: [b.min.x, b.max.x], y: [b.min.y, b.max.y], z: [b.min.z, b.max.z] }; };
      return { bot: k(G.sungai.bot), jeti: k(G.sungai.jeti), sampan: G.sungai.sampan.map(k), had: G.had.z0, air: G.air.mesh ? G.air.mesh.position.y : -1.05 };
    });
    expect(h.sampan.length).toBe(3);
    for (const o of [h.bot, ...h.sampan]) { expect(o.z[1]).toBeLessThan(h.had - 0.5); expect(o.y[0]).toBeLessThan(-1.05); expect(o.y[1]).toBeGreaterThan(-0.95); }
    expect(h.bot.x[1] - h.bot.x[0] > 5 || h.bot.z[1] - h.bot.z[0] > 5).toBe(true);
    expect(h.jeti.z[1]).toBeGreaterThan(-36.6); expect(h.jeti.z[0]).toBeLessThan(-43);
  });

  test('nota "Apa yang direka" menyebut pagar, berek dan bot polis', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    const teks = await p.keadaan(() => window.SEJARAH.catatan.find((c) => c.id === 'rekaan').teks.join(' '));
    for (const w of ['rupa pagar kawat', 'berek', 'bot polis']) expect(teks).toContain(w);
  });
});
