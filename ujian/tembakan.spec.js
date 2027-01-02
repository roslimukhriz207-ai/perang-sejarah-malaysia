// Tembakan dalam permainan utama dan percubaan: apa yang pemain nampak ialah apa yang dikenakan. Silang pada badan penyerang bermakna kena, dan setiap kena menumpaskan.
const { test, expect, MISI } = require('./bantu');
const PERCUBAAN = 'binaan/percubaan';

// Dipasang dalam pelayar: semua benda pejal yang kelihatan, dan sinar yang berhenti pada benda itu (bukan pada kotak permainan).
const pasangMata = () => {
  const G = window.__uji.G(), T = window.THREE, sinar = new T.Raycaster(), pejal = [];
  G.scene.updateMatrixWorld(true);
  G.scene.traverse((m) => {
    if (!m.isMesh || m.isSkinnedMesh || !m.visible || [].concat(m.material).some((x) => x.transparent || x.alphaTest > 0 || x.colorWrite === false)) return;
    for (let q = m; q; q = q.parent) if (q.userData.wajah) return; // orang dan senapangnya
    if (!/^rumput/.test(m.name)) pejal.push(m);
  });
  window.__terhalang = (dari, arah, jauh) => { sinar.set(dari, arah); sinar.near = 0.05; sinar.far = jauh; return sinar.intersectObjects(pejal, false).length > 0; };
};

test.describe('tembakan', () => {
  for (const [senjata, had] of [['raifel', { diam: [[15, 95], [25, 95], [35, 95], [45, 90]], jalan: [[15, 95], [25, 90], [35, 75]] }], ['sten', { diam: [[15, 95], [25, 95], [35, 85]], jalan: [[15, 90], [25, 70]] }]]) {
    test(`silang pada dada bermakna kena, dan satu kena menumpaskan: ${senjata}`, async ({ p }) => {
      await p.buka({ akar: PERCUBAAN, kualiti: 'rendah' });
      await p.mula('darurat');
      const h = await p.keadaan(([senjata, had]) => {
        const { G: g, API, tembakPemain } = window.__uji, G = g(), hasil = {};
        API.binaMusuh({ x: 0, z: -20 }, 'selatan');
        const m = G.musuh.at(-1); G.musuh.splice(0, G.musuh.length, m); G.kotak.length = 0; G.gelombang = { tumpas: 0, jumlah: 1e9 }; G.senjata = senjata; G.bidik = 0;
        for (const gerak in had) for (const [jauh] of had[gerak]) {
          let mati = 0; G.laju = gerak === 'jalan' ? 1 : 0;
          for (let i = 0; i < 400; i++) {
            Object.assign(m, { x: 0, z: -jauh, keadaan: 'mara', nyawa: 100, tunduk: 0.15 });
            G.camera.position.set(0, 1.62, 0); G.camera.rotation.set(Math.atan2(1.15 - 1.62, jauh), 0, 0, 'YXZ'); G.camera.updateMatrixWorld();
            G.peluru[senjata].kelopak = 5; tembakPemain(); mati += m.keadaan === 'mati';
          }
          hasil[gerak + ' ' + jauh] = mati / 4;
        }
        return hasil;
      }, [senjata, had]);
      for (const gerak in had) for (const [jauh, paras] of had[gerak]) expect(h[gerak + ' ' + jauh], `${gerak}, ${jauh} m: peratus yang tumpas`).toBeGreaterThanOrEqual(paras);
    });
  }

  for (const peringkat of [2, 4]) test(`penyerang yang kelihatan jatuh apabila ditembak: peringkat ${peringkat}`, async ({ p }) => {
    await p.buka({ akar: PERCUBAAN, kualiti: 'sederhana' });
    await p.mula('darurat');
    await p.kePeringkat(peringkat);
    await p.keadaan(pasangMata);
    const h = await p.keadaan(async () => {
      const { G: g, tembakPemain } = window.__uji, G = g(), T = window.THREE, v = new T.Vector3(), d = new T.Vector3(), terlepas = [], kepala = []; let tembakan = 0;
      const pandang = () => { G.camera.position.set(G.pemain.x, 1.62, G.pemain.z); d.subVectors(v, G.camera.position); G.camera.rotation.set(Math.asin(d.y / d.length()), Math.atan2(-d.x, -d.z), 0, 'YXZ'); G.camera.updateMatrixWorld(); return d.length(); };
      if (G.gelombang) G.gelombang.ditahan = false;
      G.senjata = 'raifel';
      for (let i = 0; i < 340 && tembakan < 40; i++) {
        Object.assign(G.pemain, G.misi.susun.mula[G.peringkat], { vx: 0, vz: 0, kebal: 9, nyawa: 100 });
        window.__maju(250);
        if (i % 20 === 0) await null;
        // bahagian badan bergilir: dada, kepala, pinggul
        const nama = ['spine_03', 'head', 'pelvis'][i % 3];
        for (const m of G.musuh) {
          if (m.keadaan !== 'mara' && m.keadaan !== 'berlindung') continue;
          m.o.akar.getObjectByName(nama).getWorldPosition(v);
          const jauh = pandang(); d.normalize();
          // kelihatan dengan jelas: titik itu dan 12 cm di sekelilingnya, bukan tepi badan yang mengintai di atas karung pasir
          const sisi = (x, y) => { const q = d.clone().multiplyScalar(jauh); q.x += -d.z * x; q.z += d.x * x; q.y += y; return window.__terhalang(G.camera.position, q.normalize(), jauh - 0.15); };
          if (jauh > 48 || sisi(0, 0) || sisi(0.12, 0) || sisi(-0.12, 0) || sisi(0, -0.12)) continue;
          const keadaan = m.keadaan + ' tunduk ' + m.tunduk.toFixed(1);
          G.peluru.raifel.kelopak = 5; G.bidik = 1; G.laju = 0; tembakPemain(); G.bidik = 0; tembakan++;
          if (m.keadaan !== 'mati') terlepas.push([nama, keadaan, jauh.toFixed(0) + ' m', 'x ' + m.x.toFixed(1), 'z ' + m.z.toFixed(1)].join(', '));
          else { window.__maju(1300); m.o.akar.getObjectByName('head').getWorldPosition(v); kepala.push(v.y); }
          break;
        }
      }
      return { tembakan, terlepas, kepala: Math.max(...kepala) };
    });
    expect(h.tembakan).toBeGreaterThan(24);
    expect(h.terlepas.length, h.tembakan + ' tembakan\n' + h.terlepas.join('\n')).toBeLessThanOrEqual(Math.floor(h.tembakan * 0.04));
    expect(h.kepala, 'kepala paling tinggi 1.3 saat selepas ditembak').toBeLessThan(0.7);
  });

  test('peluru hanya dihentikan oleh apa yang kelihatan: tempat berlindung dan ruang di bawah bangunan', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN, kualiti: 'sederhana' });
    await p.mula('darurat');
    await p.keadaan(pasangMata);
    const h = await p.keadaan(() => {
      const G = window.__uji.G(), T = window.THREE, o = new T.Vector3(), d = new T.Vector3(), hasil = {};
      const potong = (b, jauh) => { let a = 0, z = jauh; for (const k of ['x', 'y', 'z']) { const s = d[k] || 1e-9, q = [(b[k + '0'] - o[k]) / s, (b[k + '1'] - o[k]) / s].sort((a, b) => a - b); a = Math.max(a, q[0]); z = Math.min(z, q[1]); } return a < z; };
      const periksa = (nama, k, tinggi) => {
        const r = hasil[nama] = hasil[nama] || { halimunan: 0, tembus: 0, jumlah: 0 };
        for (const s of [[1, 0], [0, 1]]) {
          const lebar = s[0] ? k.z1 - k.z0 : k.x1 - k.x0, tebal = (s[0] ? k.x1 - k.x0 : k.z1 - k.z0) / 2 + 0.3;
          for (let y = 0.05; y < tinggi; y += 0.1) for (let q = -0.475; q < 0.5; q += 0.05) {
            o.set((k.x0 + k.x1) / 2 - s[0] * tebal + s[1] * q * lebar, y, (k.z0 + k.z1) / 2 - s[1] * tebal + s[0] * q * lebar); d.set(s[0], 0, s[1]);
            const nampak = window.__terhalang(o, d, tebal * 2), peluru = G.kotak.some((b) => !b.tembus && potong(b, tebal * 2));
            r.jumlah++; r.halimunan += peluru && !nampak; r.tembus += nampak && !peluru;
          }
        }
      };
      for (const k of new Set(Object.values(G.perlindungan).flat().map((t) => t.kotak))) periksa(k.jenis, k, k.y1);
      // karung pasir: peluru berhenti setinggi karung yang kelihatan (0.9 m), dan pemain yang tunduk masih terlindung (0.85 m ke muncung musuh 10 m jauhnya)
      hasil.karung = { halimunan: 0, jumlah: 0 };
      for (const k of G.kotak) if (k.rendah && !k.tembus) for (const b of k.peluru || [k]) { hasil.karung.jumlah++; hasil.karung.halimunan += b.y1 > 0.96 || b.y1 < 0.93; }
      for (const n of ['balai', 'berek', 'pejabat', 'rumah']) {
        const k = G.misi.susun.bina[n].kotak[0], r = hasil['tepi ' + n] = { halimunan: 0, jumlah: 0 };
        periksa('bawah ' + n, k, 0.75);
        // menyusuri setiap dinding, 15 cm di dalam muka kotak berjalan: di situ tiada apa-apa yang kelihatan kecuali daun tingkap
        for (const [x, z, dx, dz, jauh] of [[k.x0 - 1, k.z0 + 0.15, 1, 0, k.x1 - k.x0 + 2], [k.x0 - 1, k.z1 - 0.15, 1, 0, k.x1 - k.x0 + 2], [k.x0 + 0.15, k.z0 - 1, 0, 1, k.z1 - k.z0 + 2], [k.x1 - 0.15, k.z0 - 1, 0, 1, k.z1 - k.z0 + 2]]) for (let y = 0.95; y < 2.9; y += 0.1) {
          o.set(x, y, z); d.set(dx, 0, dz); r.jumlah++;
          r.halimunan += !window.__terhalang(o, d, jauh) && G.kotak.some((b) => !b.tembus && potong(b, jauh));
        }
      }
      return hasil;
    });
    expect(h.karung.jumlah).toBeGreaterThan(30);
    expect(Object.keys(h).sort()).toEqual(['balak', 'bawah balai', 'bawah berek', 'bawah pejabat', 'bawah rumah', 'karung', 'kereta', 'tepi balai', 'tepi berek', 'tepi pejabat', 'tepi rumah', 'tong', 'tunggul']);
    for (const n in h) expect(h[n].halimunan / h[n].jumlah, `${n}: peluru dihentikan oleh udara`).toBeLessThan(0.06);
    for (const n of ['balak', 'tong', 'tunggul']) expect(h[n].tembus / h[n].jumlah, `${n}: peluru menembusi benda`).toBeLessThan(0.1);
  });
});

// Permainan utama: watak dan benda dibina oleh dunia.js, jadi orang dikenal melalui senarai permainan.
const pasangMataUtama = () => {
  const G = window.__uji.G(), T = window.THREE, sinar = new T.Raycaster(), pejal = [], orang = new Set();
  for (const k of ['musuh', 'rakan', 'keluarga', 'orang']) for (const q of [].concat(G[k] || [])) if (q && q.o) orang.add(q.o.g);
  G.scene.updateMatrixWorld(true);
  (function jalan(o) {
    if (orang.has(o) || !o.visible) return;
    if (o.isMesh && ![].concat(o.material).some((x) => x.transparent || x.alphaTest > 0 || x.colorWrite === false)) pejal.push(o);
    o.children.forEach(jalan);
  })(G.scene);
  window.__terhalang = (dari, arah, jauh) => { sinar.set(dari, arah); sinar.near = 0.05; sinar.far = jauh; return sinar.intersectObjects(pejal, false).length > 0; };
};
const BIASA = { pinggul: [[15, 95], [25, 95], [35, 85]], jalan: [[15, 90], [25, 70]], bidik: [[25, 97], [35, 97]] };
const HAD_SENJATA = { pemuras: { pinggul: [[6, 95], [12, 90]], jalan: [[8, 85]], bidik: [[12, 95]] } }; // peluru serak untuk jarak dekat

// Kayu pagar, letak musuh dan serakan peluru dirawak oleh permainan. Benih tetap memberi ujian ini hasil yang sama setiap kali.
const bukaUtama = async (p) => {
  await p.page.addInitScript(() => { let b = 20270101; Math.random = () => (b = (b * 16807) % 2147483647) / 2147483647; });
  await p.buka();
};

test.describe('tembakan dalam permainan utama', () => {
  for (const { kempen } of MISI) {
    test(`silang pada dada bermakna kena, dan satu kena menumpaskan: ${kempen}`, async ({ p }) => {
      await bukaUtama(p);
      await p.mula(kempen);
      const { h, semua } = await p.keadaan(([BIASA, HAD, kempen]) => {
        const { G: g, API, tembakPemain } = window.__uji, G = g(), hasil = [];
        G.musuh.splice(0); API.binaMusuh({ x: 0, z: -20 }, 'selatan', kempen === 'melaka' ? 'portugis:tombak' : undefined);
        const m = G.musuh[0], nyawa = m.nyawa; G.kotak.length = 0; G.gelombang = { tumpas: 0, jumlah: 1e9 };
        for (const senjata of G.senjataList) {
          const had = HAD[senjata] || BIASA, W = window.SENJATA_DEF[senjata]; G.senjata = senjata; W.tunda = 0; // sumbu: peluru keluar serta-merta
          for (const cara in had) for (const [jauh, paras] of had[cara]) {
            let mati = 0; G.laju = cara === 'jalan' ? 1 : 0; G.bidik = cara === 'bidik' ? 1 : 0;
            for (let i = 0; i < 300; i++) {
              Object.assign(m, { x: 0, z: -jauh, keadaan: 'mara', nyawa, tunduk: 0.15 });
              G.camera.position.set(0, 1.62, 0); G.camera.rotation.set(Math.atan2(1.15 - 1.62, jauh), 0, 0, 'YXZ'); G.camera.updateMatrixWorld();
              G.peluru[senjata].kelopak = 5; tembakPemain(); mati += m.keadaan === 'mati';
            }
            hasil.push({ senjata, cara, jauh, tumpas: Math.round(mati / 3), paras });
          }
        }
        return { h: hasil, semua: G.senjataList };
      }, [BIASA, HAD_SENJATA, kempen]);
      expect(semua).toHaveLength(2);
      expect(h.filter((x) => x.tumpas < x.paras).map((x) => `${x.senjata}, ${x.cara}, ${x.jauh} m: ${x.tumpas}% tumpas, sepatutnya ${x.paras}%`)).toEqual([]);
    });

    test(`peluru hanya dihentikan oleh benda yang kelihatan: ${kempen}`, async ({ p }) => {
      await bukaUtama(p);
      await p.mula(kempen);
      await p.maju(500);
      await p.keadaan(pasangMataUtama);
      const h = await p.keadaan(() => {
        const G = window.__uji.G(), T = window.THREE, o = new T.Vector3(), d = new T.Vector3(), hasil = {};
        const potong = (b, jauh) => { let a = 0, z = jauh; for (const k of ['x', 'y', 'z']) { const s = d[k] || 1e-9, q = [(b[k + '0'] - o[k]) / s, (b[k + '1'] - o[k]) / s].sort((a, b) => a - b); a = Math.max(a, q[0]); z = Math.min(z, q[1]); } return a < z; };
        for (const k of G.kotak) {
          if (k.tembus) continue;
          const nama = `kotak ${Math.min(k.x1 - k.x0, k.z1 - k.z0).toFixed(1)} x ${Math.max(k.x1 - k.x0, k.z1 - k.z0).toFixed(1)}, tinggi ${k.y1.toFixed(2)}`, r = hasil[nama] = hasil[nama] || { bil: 0, rendah: k.y1 < 1.5, halimunan: 0, tembus: 0, jumlah: 0 };
          if (++r.bil > 3) continue;
          for (const s of [[1, 0], [0, 1]]) {
            const lebar = s[0] ? k.z1 - k.z0 : k.x1 - k.x0, tebal = (s[0] ? k.x1 - k.x0 : k.z1 - k.z0) / 2 + 0.2;
            for (let y = 0.1; y < Math.min(k.y1, 2.4); y += 0.1) for (let q = -0.475; q < 0.5; q += 0.05) {
              o.set((k.x0 + k.x1) / 2 - s[0] * tebal + s[1] * q * lebar, y, (k.z0 + k.z1) / 2 - s[1] * tebal + s[0] * q * lebar); d.set(s[0], 0, s[1]);
              const nampak = window.__terhalang(o, d, tebal * 2), peluru = (k.peluru || [k]).some((b) => potong(b, tebal * 2));
              r.jumlah++; r.halimunan += peluru && !nampak;
              // benda di sebelahnya (pagar di tepi lela) ada kotak sendiri
              r.tembus += nampak && !peluru && !G.kotak.some((b) => !b.tembus && (b.peluru || [b]).some((c) => potong(c, tebal * 2)));
            }
          }
        }
        return hasil;
      });
      const peratus = (n, apa) => `${n}: ${Math.round(h[n][apa] / h[n].jumlah * 100)}%`;
      expect(Object.keys(h).length).toBeGreaterThan(4);
      expect(Object.keys(h).filter((n) => h[n].halimunan / h[n].jumlah > 0.15).map((n) => peratus(n, 'halimunan')), 'peluru dihentikan oleh udara').toEqual([]);
      expect(Object.keys(h).filter((n) => h[n].rendah && h[n].tembus / h[n].jumlah > 0.12).map((n) => peratus(n, 'tembus')), 'peluru menembusi tempat berlindung').toEqual([]);
    });

    test(`penyerang yang kelihatan jatuh apabila ditembak: ${kempen}`, async ({ p }) => {
      await bukaUtama(p);
      await p.mula(kempen);
      const jumlahPeringkat = await p.keadaan(() => window.__uji.G().misi.peringkat.length), semua = { tembakan: 0, terlepas: [], kepala: 0 };
      for (let n = 1; n < jumlahPeringkat - 1; n++) {
        await p.kePeringkat(n);
        await p.maju(500);
        await p.keadaan(pasangMataUtama);
        const h = await p.keadaan(async (n) => {
          const { G: g, tembakPemain, guna } = window.__uji, G = g(), T = window.THREE, v = new T.Vector3(), d = new T.Vector3(), terlepas = []; let tembakan = 0, kepala = 0;
          for (let i = 0; i < 260 && tembakan < 14 && G.peringkat === n; i++) {
            const s = G.objektif.sasaran; if (s) { G.pemain.x = s.x; G.pemain.z = s.z; } // pemain berada di tempat yang diminta oleh misi
            Object.assign(G.pemain, { vx: 0, vz: 0, kebal: 9, nyawa: 100 });
            if (G.zonAktif) guna(); else if (s) G.yaw += 0.6; // pandang sekeliling: sesetengah mesej muncul hanya apabila pemain memandang ke arahnya
            if (G.gelombang) Object.assign(G.gelombang, { jumlah: 1e9, ditahan: false });
            if (G.masaBertahan) G.masaBertahan = 60;
            window.__maju(250);
            if (i % 20 === 0) await null;
            G.scene.updateMatrixWorld(true);
            const [nama, bahagian, naik] = [['dada', 'torsoG', 0.25], ['kepala', 'kepalaG', 0.08], ['pinggul', 'pinggul', 0]][i % 3];
            for (const m of G.musuh) {
              if (!['mara', 'berlindung', 'serbu'].includes(m.keadaan)) continue;
              m.o[bahagian].getWorldPosition(v); v.y += naik;
              G.camera.position.set(G.pemain.x, 1.62, G.pemain.z); d.subVectors(v, G.camera.position);
              const jauh = d.length(); d.normalize();
              // kelihatan dengan jelas: titik itu dan 12 cm di sekelilingnya
              const sisi = (x, y) => { const q = d.clone().multiplyScalar(jauh); q.x += -d.z * x; q.z += d.x * x; q.y += y; return window.__terhalang(G.camera.position, q.normalize(), jauh - 0.15); };
              if (jauh > 48 || jauh < 2 || sisi(0, 0) || sisi(0.12, 0) || sisi(-0.12, 0) || sisi(0, -0.12)) continue;
              G.camera.rotation.set(Math.asin(d.y), Math.atan2(-d.x, -d.z), 0, 'YXZ'); G.camera.updateMatrixWorld();
              const keadaan = m.keadaan + ' tunduk ' + m.tunduk.toFixed(1), W = window.SENJATA_DEF[G.senjataList[0]];
              G.senjata = G.senjataList[0]; W.tunda = 0; G.peluru[G.senjata].kelopak = 5; G.bidik = 1; G.laju = 0; tembakPemain(); G.bidik = 0; tembakan++;
              if (m.keadaan !== 'mati') terlepas.push([`peringkat ${n}`, nama, keadaan, jauh.toFixed(0) + ' m', 'x ' + m.x.toFixed(1), 'z ' + m.z.toFixed(1)].join(', '));
              else { window.__maju(1300); m.o.kepalaG.getWorldPosition(v); kepala = Math.max(kepala, v.y); }
              break;
            }
          }
          return { tembakan, terlepas, kepala };
        }, n);
        semua.tembakan += h.tembakan; semua.terlepas.push(...h.terlepas); semua.kepala = Math.max(semua.kepala, h.kepala);
      }
      expect(semua.tembakan).toBeGreaterThan(24);
      expect(semua.terlepas.length, semua.tembakan + ' tembakan\n' + semua.terlepas.join('\n')).toBeLessThanOrEqual(Math.floor(semua.tembakan * 0.05));
      expect(semua.kepala, 'kepala paling tinggi 1.3 saat selepas ditembak').toBeLessThan(0.7);
    });
  }
  test('penyerang yang sedang berundur pada peringkat akhir jatuh apabila ditembak, tanpa ralat', async ({ p }) => {
    await bukaUtama(p);
    await p.mula('darurat');
    await p.kePeringkat(4);
    await p.maju(6000);
    await p.kePeringkat(5);
    const h = await p.keadaan(() => {
      const { G: g, tembakPemain } = window.__uji, G = g(), m = G.musuh.find((x) => x.keadaan === 'undur'), tumpas = G.stat.tumpas;
      Object.assign(m, { x: 0, z: 0 }); G.kotak.length = 0;
      G.camera.position.set(0, 1.62, 15); G.camera.rotation.set(Math.atan2(1.15 - 1.62, 15), 0, 0, 'YXZ'); G.camera.updateMatrixWorld();
      G.bidik = 1; G.peluru[G.senjata].kelopak = 5; tembakPemain();
      return { keadaan: m.keadaan, tumpas: G.stat.tumpas - tumpas, gelombang: G.gelombang };
    });
    expect(h).toEqual({ keadaan: 'mati', tumpas: 1, gelombang: null });
  });
});

test.describe('suara watak', () => {
  // pelayar ujian tiada suara, jadi pasang satu suara Melayu palsu dan catat setiap ayat yang disebut
  const pasangSuara = () => {
    window.__sebut = [];
    Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [{ name: 'Ujian', lang: 'ms-MY' }], speak: (u) => window.__sebut.push(u.text), cancel() {}, addEventListener() {} } });
    window.SpeechSynthesisUtterance = function (teks) { this.text = teks; };
  };
  const buka = async (p, akar, simpanan) => { await p.page.addInitScript(pasangSuara); await p.buka({ akar, simpanan }); };
  const LAMA = { kualiti: 'rendah', catatan: [], selesai: [], suara: true }, butang = async (p) => [await p.teksTogol('suaraWatak'), await p.teksTogol('suaraWatakJ')];
  const MATI = ['Suara : mati', 'Suara watak : mati'], HIDUP = ['Suara : hidup', 'Suara watak : hidup']; // dalam Tetapan dan dalam menu jeda

  for (const [permainan, akar] of [['permainan utama', 'web'], ['percubaan', PERCUBAAN]]) {
    for (const [siapa, simpanan] of [['pemain baharu', null], ['pemain lama yang menyimpan suara hidup', LAMA]]) test(`dimatikan, dan kata-kata watak masih tertulis: ${siapa}, ${permainan}`, async ({ p }) => {
      await buka(p, akar, simpanan);
      await p.mula('darurat');
      await p.kePeringkat(1); await p.maju(1500);
      const h = await p.keadaan(() => ({ sebut: window.__sebut, teks: document.getElementById('dialog').textContent }));
      expect(h.sebut).toEqual([]); expect(h.teks.length).toBeGreaterThan(10); expect(await butang(p)).toEqual(MATI);
    });

    test(`pemain yang mahu suara boleh menghidupkannya, dan pilihan itu diingat: ${permainan}`, async ({ p }) => {
      await buka(p, akar, LAMA);
      expect(await butang(p)).toEqual(MATI);
      await p.tekan('#suaraWatak');
      expect(await butang(p)).toEqual(HIDUP); expect(await p.keadaan(() => window.__sebut.length)).toBe(1);
      await p.page.reload();
      expect(await butang(p)).toEqual(HIDUP);
    });
  }
});
