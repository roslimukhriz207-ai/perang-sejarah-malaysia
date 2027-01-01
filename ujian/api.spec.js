// Api, asap dan bangunan hangus di Bukit Kepong: nyala menjalar dari tingkap ke bumbung, dinding menjadi arang, dan tiada sesiapa di dalam atau di tepi api.
'use strict';
const { test, expect } = require('./bantu');

const PERCUBAAN = 'binaan/percubaan';

// letak pemain di (x, z) dan pandang ke (tx, tz); v = besar api [balai, berek]
const sedia = (p) => p.keadaan(() => {
  const G = window.__uji.G(), T = window.THREE, r = G.renderer, kosong = r.render;
  const klik = () => document.querySelector('#lapisCatatan.aktif button')?.click();
  const U = window.__api = {
    G, T,
    pandang(x, z, tx, tz, pitch = 0) { Object.assign(G.pemain, { x, z, vx: 0, vz: 0 }); G.yaw = Math.atan2(-(tx - x), -(tz - z)); G.pitch = pitch; },
    api(balai, berek) { G.api.forEach((a) => { const v = { balai, berek }[a.id]; if (v !== undefined) { a.v = v; a.laju = 0; } }); },
    maju(ms) { for (let i = 0; i < ms; i += 100) { klik(); window.__maju(Math.min(100, ms - i)); } },
    lukis() { r.render = window.__lukisAsal; window.__maju(17); r.render = kosong; }, // 17 ms: satu bingkai ialah 16.7 ms, jadi 16 ms kadang-kadang tidak melukis apa-apa
    gambar() {
      U.lukis(); const k = r.domElement, c = document.createElement('canvas'); c.width = k.width; c.height = k.height; const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(k, 0, 0); return { w: k.width, h: k.height, d: g.getImageData(0, 0, k.width, k.height).data };
    },
    baris(x, y, z) { const v = new T.Vector3(x, y, z).project(G.camera); return (1 - v.y) / 2; }, // 0 = atas gambar, 1 = bawah
    terang: (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2],
    nyala: (d, i) => d[i] > 170 && d[i] - d[i + 2] > 70 // piksel api: terang dan jingga
  };
  G.pemain.kebal = 1e9; G.sceneModel.visible = false;
});

test.describe('api di Bukit Kepong', () => {
  for (const [kualiti, segi, panggilan] of [['rendah', 423000, 323], ['sederhana', 1392000, 594], ['tinggi', 2394000, 872]]) {
    test(`kedua-dua api pada saiz penuh tidak melebihi had lukisan, tidak menyilaukan, dan tidak menyediakan apa-apa semasa bermain: ${kualiti}`, async ({ p }) => {
      await p.buka({ akar: PERCUBAAN, kualiti });
      await p.mula('darurat', 'tempur', { lukis: true });
      await p.maju(50); // bingkai pertama menyediakan semua shader
      await p.hentiLukis();
      await sedia(p);
      const h = await p.keadaan(() => {
        const U = window.__api, { G } = U, r = G.renderer, S = G.misi.susun.posisi, hasil = {};
        G.adaKedua = true; U.pandang(12.4, -25.4, 30, -28); U.lukis();
        const program = () => r.info.programs.length, dahulu = program();
        G.peringkat = 4; G.misi.peringkat[4].mula(); // serentak: peringkat tanpa gelombangnya menghentikan enjin
        for (let i = 0; i < 900 && G.musuh.length < 12; i++) U.maju(100); const musuh = G.musuh.length;
        U.api(1, 1); U.maju(1500);
        for (const [nama, pos, t] of [['selatan', S.selatan, [0, -20]], ['timur', S.timur, [0, -18]], ['sungai', S.sungai, [0, -19]]]) {
          U.pandang(pos.x, pos.z, ...t); U.maju(100); U.pandang(pos.x, pos.z, ...t);
          r.info.autoReset = false; r.info.reset(); const { w, h, d } = U.gambar(), { triangles, calls } = r.info.render; r.info.autoReset = true;
          const jumlah = [0, 0, 0]; let putih = 0, api = 0;
          for (let i = 0; i < d.length; i += 4) { for (const k of [0, 1, 2]) jumlah[k] += d[i + k]; putih += d[i] > 250 && d[i + 1] > 250 && d[i + 2] > 235; api += U.nyala(d, i); }
          hasil[nama] = { segi: triangles, panggilan: calls, purata: jumlah.map((v) => v / (w * h)), putih: putih / (w * h), api: api / (w * h) };
        }
        return { hasil, musuh, program: r.info.programs.slice(dahulu).map((x) => x.name + ' ' + x.cacheKey.slice(0, 60)) };
      });
      expect(h.musuh).toBe(12);
      for (const [nama, x] of Object.entries(h.hasil)) {
        expect(x.segi, nama).toBeLessThanOrEqual(segi); expect(x.panggilan, nama).toBeLessThanOrEqual(panggilan);
        expect(Math.max(...x.purata), nama + ' ' + JSON.stringify(x)).toBeLessThan(235);
        expect(x.putih, nama + ' ' + JSON.stringify(x)).toBeLessThan(0.06); expect(x.api, nama + ' ' + JSON.stringify(x)).toBeGreaterThan(0.01);
      }
      expect(h.program, 'shader baharu semasa bermain').toEqual([]);
    });
  }

  test('api bermula di tingkap, menjalar ke atas bumbung, dan bergerak', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN, kualiti: 'sederhana' });
    await p.mula('darurat');
    await sedia(p);
    const h = await p.keadaan(() => {
      const U = window.__api, { G } = U; G.peringkat = 3; G.misi.peringkat[3].mula(); G.tembakanJauh = 0; U.maju(6000);
      const ukur = (v) => {
        U.api(v, 0); U.maju(1000); U.pandang(-1, -34, -0.5, -21, 0.12);
        const a = U.gambar(), bumbung = U.baris(0, 5.9, -21) * a.h, cucur = U.baris(0, 3.45, -25.7) * a.h; let atas = 0, tengah = 0, bawah = 0;
        for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) if (U.nyala(a.d, (y * a.w + x) * 4)) { if (y < bumbung) atas++; else if (y < cucur) tengah++; else bawah++; }
        U.maju(1000); U.pandang(-1, -34, -0.5, -21, 0.12); const b = U.gambar(); let beza = 0;
        for (let i = 0; i < a.d.length; i += 4) beza += (U.nyala(a.d, i) || U.nyala(b.d, i)) && Math.abs(U.terang(a.d, i) - U.terang(b.d, i)) > 25;
        return { atas, tengah, bawah, beza, jumlah: a.w * a.h };
      };
      return { tiada: ukur(0), awal: ukur(0.3), penuh: ukur(1) };
    });
    expect(h.tiada.atas + h.tiada.tengah, JSON.stringify(h)).toBe(0); // di bawah cucur, lampu halaman juga jingga
    expect(h.awal.bawah - h.tiada.bawah, JSON.stringify(h)).toBeGreaterThan(h.awal.jumlah * 0.004); expect(h.awal.atas, JSON.stringify(h)).toBeLessThan(h.awal.bawah / 20); // di tingkap sahaja
    expect(h.penuh.atas, JSON.stringify(h)).toBeGreaterThan(h.penuh.jumlah * 0.01); expect(h.penuh.tengah, JSON.stringify(h)).toBeGreaterThan(h.awal.tengah * 2);
    expect(h.penuh.beza, JSON.stringify(h)).toBeGreaterThan((h.penuh.atas + h.penuh.tengah + h.penuh.bawah) * 0.25); // berubah dalam masa sesaat
  });

  test('tiada sesiapa dalam lingkungan 1.5 m dari bangunan atau bot yang terbakar, mulai 4 saat selepas api menyala', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    await sedia(p);
    const h = await p.keadaan(() => {
      const U = window.__api, { G, T } = U, S = G.misi.susun, dekat = [], mula = {}, bot = new T.Box3().setFromObject(G.sungai.bot);
      const jarak = (k, x, z) => Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1));
      const kotakBot = [{ x0: bot.min.x, x1: bot.max.x, z0: bot.min.z, z1: bot.max.z }];
      const orang = () => [...G.rakan.map((r) => [r.nama, r.o]), ...(G.keluarga || []).map((k, i) => ['keluarga ' + i, k.o]), ...G.krewBren.map((k, i) => ['bren ' + i, k.o]), ...G.musuh.filter((m) => m.keadaan !== 'hilang').map((m) => ['musuh ' + m.keadaan, m.o])]
        .filter(([, o]) => o.g.visible && o.g.parent).map(([n, o]) => [n, o.g.getWorldPosition(new T.Vector3())]);
      const semak = () => {
        for (const a of G.api) if (a.v > 0) { mula[a.id] ??= G.masa; if (a.id === 'berek') mula.bot ??= G.masa; }
        for (const [n, t] of Object.entries(mula)) if (G.masa - t >= 4) for (const [siapa, q] of orang()) for (const k of n === 'bot' ? kotakBot : S.bina[n].kotak) { const d = jarak(k, q.x, q.z); if (d < 1.5) dekat.push([n, siapa, +d.toFixed(2), +(G.masa - t).toFixed(1)].join(' ')); }
      };
      const jalan = (saat) => { for (let i = 0; i < saat * 10; i++) { G.pemain.kebal = 1e9; U.maju(100); semak(); } };
      G.adaKedua = true; G.peringkat = 3; U.pandang(12.2, -17.5, 0, -21); G.misi.peringkat[3].mula();
      jalan(9); const sebelum = { ...mula };
      U.pandang(S.posisi.keluarga.x, S.posisi.keluarga.z, S.posisi.keluarga.x, -10); U.maju(100); window.__uji.guna();
      const keluar = G.keluargaKeluar; jalan(12);
      U.pandang(12.4, -25.4, 30, -28); G.peringkat = 4; G.misi.peringkat[4].mula(); jalan(40);
      G.peringkat = 5; G.misi.peringkat[5].mula(); for (let i = 0; i < 80; i++) { G.masaAkhir = 9; U.maju(100); semak(); }
      return { dekat: [...new Set(dekat)].slice(0, 20), sebelum, keluar, mula, bil: orang().length, keluarga: G.keluarga.length };
    });
    expect(h.keluar).toBe(true); expect(h.keluarga).toBe(3); expect(h.bil).toBeGreaterThan(8);
    expect(h.sebelum.balai).toBeGreaterThan(0); expect(h.mula.berek).toBeGreaterThan(h.sebelum.balai);
    expect(h.dekat).toEqual([]);
  });

  test('api kekal selepas bermula semula dari titik semak, dan permainan baharu bermula tanpa api', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat');
    await sedia(p);
    const baca = () => { const { G } = window.__api; return { v: G.api.map((a) => a.v), hangus: [G.balai, G.berek].map((b) => b.group.userData.hangus.value), nampak: !!G.nyala.visible, bil: G.scene.children.length, kekal: G.scene.getObjectsByProperty('name', 'nyala').length }; };
    const h = await p.keadaan((teks) => {
      const baca = eval(teks), U = window.__api, { G } = U, { API } = window.__uji, hasil = {};
      G.adaKedua = true; G.peringkat = 2; API.seterusnya(); hasil.mula = baca(); U.maju(30000); hasil.terbakar = baca();
      G.pemain.kebal = 0; API.cederakanPemain(1000); hasil.kalah = G.kalah; document.getElementById('btnKalahUlang').click(); U.maju(300); hasil.semula = baca(); G.pemain.kebal = 1e9; U.maju(6000); hasil.kemudian = baca();
      return hasil;
    }, `(${baca})`);
    expect(h.mula).toMatchObject({ hangus: [0, 0], nampak: false }); expect(h.terbakar.v).toEqual([1, 0]); expect(h.terbakar.hangus).toEqual([1, 0]); expect(h.terbakar.nampak).toBe(true);
    expect(h.kalah).toBe(true); expect(h.semula.v).toEqual([1, 0]); expect(h.semula.hangus).toEqual([1, 0]); expect(h.kemudian).toMatchObject({ v: [1, 0], hangus: [1, 0], nampak: true, kekal: 1 });
    await p.jeda(); await p.keluar(); await p.mula('darurat'); await sedia(p);
    expect(await p.keadaan(baca)).toMatchObject({ v: [0, 0], hangus: [0, 0], nampak: false, kekal: 1 });
    await p.jeda(); await p.keluar(); await p.mula('darurat', 'jelajah'); await sedia(p); await p.maju(2000);
    expect(await p.keadaan(baca)).toMatchObject({ v: [0, 0], hangus: [0, 0], nampak: false });
  });

  test('bangunan dan bot menjadi arang, dan kepingan bumbung balai jatuh', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN, kualiti: 'sederhana' });
    await p.mula('darurat');
    await sedia(p);
    const h = await p.keadaan(() => {
      const U = window.__api, { G, T } = U, hasil = {};
      G.peringkat = 4; G.misi.peringkat[4].mula(); G.gelombang.dimunculkan = G.gelombang.jumlah = 0; G.fajar = 0.91; U.maju(7000);
      const kotak = { balai: [[-6.5, 1.3, -25.05], [6.5, 1.9, -25.05], [-1, -34, 0, -21, 0.05]], berek: [[-5, 1.2, -8.1], [5, 1.8, -8.1], [-12, 0.4, 0, -9, 0]], bot: [[-13.5, -0.9, -43.5], [-12.1, -0.5, -38.5], [-8, -35, -12.75, -41, -0.15]] };
      const warna = () => Object.fromEntries(Object.entries(kotak).map(([n, [a, b, [x, z, tx, tz, pitch]]]) => {
        U.pandang(x, z, tx, tz, pitch); G.fajar = 0.91; U.maju(100); U.pandang(x, z, tx, tz, pitch); G.fajar = 0.91;
        const api = ['nyala', 'asap', 'bara'].flatMap((n) => G.scene.getObjectsByProperty('name', n)); // dinding diukur tanpa nyala di hadapannya
        api.forEach((o) => { o.material.visible = false; }); const { w, h, d } = U.gambar(); api.forEach((o) => { o.material.visible = true; });
        const s = [a, b].map((q) => { const v = new T.Vector3(...q).project(G.camera); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; }), x0 = Math.max(0, Math.min(s[0][0], s[1][0])) | 0, x1 = Math.min(w, Math.max(s[0][0], s[1][0])), y0 = Math.max(0, Math.min(s[0][1], s[1][1])) | 0, y1 = Math.min(h, Math.max(s[0][1], s[1][1]));
        let t = 0, k = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { t += U.terang(d, (y * w + x) * 4); k++; }
        return [n, t / k];
      }));
      // bahagian lereng bumbung balai yang tembus: papan ungu terang di belakang balai kelihatan melaluinya
      const papan = new T.Mesh(new T.PlaneGeometry(60, 40), new T.MeshBasicMaterial({ color: 0xff00ff, side: T.DoubleSide, fog: false })); papan.position.set(0, 15, -16.2); papan.visible = false; G.scene.add(papan);
      const lubang = () => {
        const api = ['nyala', 'asap', 'bara'].flatMap((n) => G.scene.getObjectsByProperty('name', n));
        U.pandang(-1, -34, 0, -21, 0.05); G.fajar = 0.91; papan.visible = true; api.forEach((o) => { o.material.visible = false; }); const ada = U.gambar(); papan.visible = false; api.forEach((o) => { o.material.visible = true; });
        const s = [[-2.8, 4.1, -24.5], [2.8, 4.9, -22.6]].map((q) => { const v = new T.Vector3(...q).project(G.camera); return [(v.x + 1) / 2 * ada.w, (1 - v.y) / 2 * ada.h]; }); let n = 0, tembus = 0;
        for (let y = s[1][1] | 0; y < s[0][1]; y++) for (let x = s[1][0] | 0; x < s[0][0]; x++) { const [r, g, b] = ada.d.subarray((y * ada.w + x) * 4); n++; tembus += r - g > 70 && b - g > 70; }
        return tembus / n;
      };
      U.api(0, 0); U.maju(200); hasil.dahulu = warna(); hasil.lubangDahulu = lubang(); U.api(1, 1); U.maju(4000); hasil.kemudian = warna(); hasil.lubang = lubang(); return hasil;
    });
    expect(h.lubangDahulu, JSON.stringify(h)).toBeLessThan(0.05); expect(h.lubang, JSON.stringify(h)).toBeGreaterThan(0.2); expect(h.lubang, JSON.stringify(h)).toBeLessThan(0.9);
    for (const n of ['balai', 'berek', 'bot']) expect(h.kemudian[n], n + ' ' + JSON.stringify(h)).toBeLessThan(h.dahulu[n] * 0.7);
  });

  test('dinding yang sedang terbakar menunjukkan garis bara yang nipis, bukan tompok bercahaya', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN, kualiti: 'sederhana' });
    await p.mula('darurat');
    await sedia(p);
    const h = await p.keadaan(() => {
      const U = window.__api, { G, T } = U, api = ['nyala', 'asap', 'bara'].flatMap((n) => G.scene.getObjectsByProperty('name', n));
      G.peringkat = 3; G.misi.peringkat[3].mula(); U.maju(4000);
      return [0.4, 0.45, 0.5, 0.55, 0.6, 0.7].map((v) => {
        U.api(v, 0); U.maju(200); U.pandang(-1, -34, 0, -21, 0.05);
        api.forEach((o) => { o.material.visible = false; }); const { w, h, d } = U.gambar(); api.forEach((o) => { o.material.visible = true; });
        // jalur dinding di bawah tingkap balai
        const s = [[-6.5, 1.25, -25.05], [6.5, 1.8, -25.05]].map((q) => { const t = new T.Vector3(...q).project(G.camera); return [(t.x + 1) / 2 * w, (1 - t.y) / 2 * h]; }), x0 = Math.min(s[0][0], s[1][0]), x1 = Math.max(s[0][0], s[1][0]);
        let n = 0, oren = 0; for (let y = s[1][1] | 0; y < s[0][1]; y++) for (let x = x0 | 0; x < x1; x++) { const i = (y * w + x) * 4; n++; oren += d[i] - d[i + 2] > 110; }
        return [v, +(oren / n).toFixed(3)];
      });
    });
    for (const [v, oren] of h) expect(oren, `api ${v} ${JSON.stringify(h)}`).toBeLessThan(0.05);
  });

  test('pada api penuh, setiap kepingan zink sudah jatuh ke lantai atau masih di bumbung, bukan tergantung di udara', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN, kualiti: 'sederhana' });
    await p.mula('darurat');
    await sedia(p);
    const h = await p.keadaan(() => {
      const U = window.__api, { G, T } = U, zink = []; G.balai.group.traverse((o) => { if (o.isMesh && o.name === 'zink') zink.push(o); });
      G.peringkat = 3; G.misi.peringkat[3].mula(); U.maju(4000); U.api(1, 0); U.maju(500);
      G.scene.traverseVisible((o) => { if ((o.isMesh || o.isPoints || o.isSprite || o.isLine) && !zink.includes(o)) o.layers.disable(0); });
      G.scene.background = new T.Color(1, 0, 1); G.scene.fog.density = 0;
      // kamera rata pada tinggi 2.5 m, 12 m di selatan balai: jalur sempit di sekitar ufuk ialah ruang antara lantai dan cucur bumbung
      G.jeda = true; G.camera.position.set(0, 2.5, -5); G.camera.lookAt(0, 2.5, -21); G.camera.updateMatrixWorld(true);
      const ada = U.gambar(); zink.forEach((o) => { o.visible = false; }); const tiada = U.gambar(), { w, h, d } = ada, t = tiada.d, f = h / 2 / Math.tan(T.MathUtils.degToRad(G.camera.fov / 2));
      const ukur = (a, b) => { let n = 0; for (let y = Math.ceil(h / 2 - f * b); y < h / 2 - f * a; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; n += Math.abs(d[i] - t[i]) + Math.abs(d[i + 1] - t[i + 1]) + Math.abs(d[i + 2] - t[i + 2]) > 120; } return n; };
      return { zink: zink.length, gantung: ukur(-0.035, 0.03), bumbung: ukur(0.06, 0.25), lantai: ukur(-0.16, -0.06) };
    });
    expect(h.zink).toBeGreaterThan(0); expect(h.bumbung, JSON.stringify(h)).toBeGreaterThan(500); expect(h.lantai, JSON.stringify(h)).toBeGreaterThan(50);
    expect(h.gantung, JSON.stringify(h)).toBe(0);
  });
});
