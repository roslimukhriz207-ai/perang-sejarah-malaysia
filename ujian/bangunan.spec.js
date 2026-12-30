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
      const { G: g, input } = window.__uji, G = g(), S = G.misi.susun, dekat = G.kotak.filter((k) => k.x1 > -10 && k.x0 < 8 && k.z1 > -25.5 && k.z0 < -14 && !k.rendah);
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
