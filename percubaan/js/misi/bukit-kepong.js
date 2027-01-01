// Misi "Malam di Bukit Kepong" bagi percubaan. Salinan web/js/misi/bukit-kepong.js dengan susun atur baharu mengikut peta serangan
// (docs/rujukan/bukit-kepong.md, peta C). Peringkatnya sama; tempat, bilangan musuh dan beberapa dialog berbeza.
// ?asal=1 menggunakan misi asal, supaya gambar sebelum dan selepas boleh dibandingkan.
'use strict';

if (new URLSearchParams(location.search).get('asal') !== '1') window.MISI['bukit-kepong'] = (function () {
  const T = THREE, D = window.Dunia, PI = Math.PI;
  const hadkan = (v, a, b) => v < a ? a : (v > b ? b : v);
  let A = null, G = null;

  // ---------------- susun atur ----------------
  // Semua kedudukan dalam misi ini, dalam meter: x ke timur, -z ke utara (sungai). Ujian ujian/tataletak.spec.js membaca nombor yang sama.
  const kotak = (x0, x1, z0, z1, y1) => ({ x0, x1, y0: 0, y1, z0, z1 });
  const SUSUN = {
    // x, z: pusat; w, d: ukuran lantai; kotak: bahagian yang pejal; bawah: tinggi lantai di atas tiang. Peluru lalu di bawahnya, orang tidak.
    bina: {
      balai: { x: 0, z: -21, w: 14, d: 8, bawah: 0.85, kotak: [kotak(-7.3, 7.3, -25.3, -17, 5.6), kotak(-9.6, -7.3, -22.4, -19.9, 5)] }, // badan balai, kemudian anjung dan tangga di hujung barat
      berek: { x: 0.5, z: -10.25, w: 16, d: 4.1, bawah: 0.85, kotak: [kotak(-7.8, 8.8, -12.6, -7.9, 5)] },
      dapur: { x: 3, z: -4.7, w: 11, d: 2.4, kotak: [kotak(-2.5, 8.5, -5.9, -3.5, 3)] },
      pejabat: { x: -27, z: -20, w: 6, d: 6, bawah: 1.3, kotak: [kotak(-30.3, -23.7, -23.3, -16.7, 6)] }, // pejabat ketua kampung
      rumah: { x: -33, z: -11, w: 6, d: 6, bawah: 1.3, kotak: [kotak(-36.3, -29.7, -14.3, -7.7, 6)] },
      jeti: { x: -15, z: -40, w: 2.2, d: 9, kotak: [] }
    },
    kampungJauh: [[-66, -27, 0.4], [-67, -15, 1.2], [-65, -2, 0.1]], // rumah di luar jangkauan pemain: [x, z, putar]
    // dekat, jauh: hujung satah tanah di setiap belah sungai; darat: tempat mendarat [x, separuh lebar]
    sungai: { dekat: -36, jauh: -73, darat: [[-14.3, 3.4], [9.6, 1.4]], bot: [-12.75, -41, 0.02], sampan: [[-18.2, -41.6, -0.08], [-17.1, -46.2, 0.5], [9.6, -39.4, 0.12]] },
    // Dua pasukan Bren di bawah bahagian sungai balai. keluar: merangkak ke timur apabila balai terbakar; lari: ke kubu tenggara
    krewBren: [
      { x: 0.3, z: -23.6, wajah: 'konstabel_a', arah: -8, lambat: 0.6, keluar: [{ x: 1.4, z: -22.95 }, { x: 8.1, z: -22.9 }], lari: [{ x: 9.8, z: -22 }, { x: 10.5, z: -20 }, { x: 10.5, z: -10 }, { x: 10.7, z: -8.6 }, { x: 12.3, z: -5.7 }] },
      { x: 2.8, z: -23.6, wajah: 'konstabel_b', arah: 9, lambat: 0.3, keluar: [{ x: 3.8, z: -22.95 }, { x: 8.1, z: -22.9 }], lari: [{ x: 9.8, z: -22 }, { x: 10.5, z: -20 }, { x: 10.5, z: -10 }, { x: 10.7, z: -8.6 }, { x: 13.9, z: -7.6 }] }
    ],
    // pusat, jejari, sudut mula dan akhir tembok (x = cos, z = sin)
    kubu: {
      selatan: [-12, -7.5, 2.6, 0.15, PI - 0.15],
      tenggara: [12.6, -7, 2.2, -0.5, PI * 0.6],
      timur: [12.6, -17.5, 2.4, -1.25, 1.25],
      sungai: [12.6, -25.2, 2.4, -2.3, 0.7],
      barat: [-13, -16.6, 2.2, PI - 1.2, PI + 1.0],
      baratlaut: [-13, -25.4, 2.2, PI - 0.7, PI + 1.4]
    },
    posisi: {
      selatan: { x: -12, z: -6, label: 'Kubu pasir selatan' },
      timur: { x: 13.4, z: -17.5, label: 'Kubu pasir timur' },
      sungai: { x: 12.9, z: -26, label: 'Kubu tepi sungai' },
      keluarga: { x: 5.83, z: -13.1, label: 'Tangga berek' } // kaki tangga timur: paling dekat dengan kubu tempat pemain bermula
    },
    // tempat pemain bermula, dan bermula semula pada setiap peringkat
    mula: { 0: { x: 0, z: -14.8 }, 1: { x: -12, z: -7.6 }, 2: { x: 12.2, z: -17.5 }, 3: { x: 12.2, z: -17.5 }, 4: { x: 12.4, z: -25.4 }, 5: { x: 12.4, z: -25.4 } },
    perlindungan: {
      selatanJauh: [[-26, 33], [-14, 31], [-5, 34], [7, 32], [17, 33], [28, 31], [-20, 37], [22, 37]],
      selatanTengah: [[-24, 20], [-14, 18], [-4, 19], [6, 17], [15, 20], [-9, 23]],
      selatanDekat: [[-20, 8], [-13, 7], [-5, 7.5], [3, 9]],
      timurJauh: [[40, -20], [42, -10], [39, 0], [44, -4]],
      timurDekat: [[29, -21], [28, -10], [31, -15]],
      barat: [[-40, -26], [-42, -14], [-41, -30], [-44, -18]],
      sungaiTimur: [[33, -31], [27, -28], [36, -25], [24, -31.5]],
      sungaiBarat: [[-15.5, -31.5], [-9, -30.5], [-3.5, -31.8]]
    },
    // kubu yang ditembak dari setiap set perlindungan
    sasaran: { selatanJauh: 'selatan', selatanTengah: 'selatan', selatanDekat: 'selatan', timurJauh: 'timur', timurDekat: 'timur', barat: 'sungai', sungaiTimur: 'sungai', sungaiBarat: 'sungai' },
    // Peringkat 2: berek menutup pandangan dari kubu timur ke barat daya, jadi musuh dari selatan hanya mengambil tempat yang kelihatan dari situ. [set asal, nombor titik]
    tenggara: { tenggaraJauh: [['selatanJauh', 4], ['selatanJauh', 5], ['selatanJauh', 7]], tenggaraDekat: [['selatanTengah', 3], ['selatanTengah', 4]] },
    orang: {
      jamil: { x: -13.9, z: -8.5 }, konstabel_a: { x: -8.6, z: -21.1, y: 1.1 }, konstabel_b: { x: -10.1, z: -8.2 },
      yassin: { x: -13.7, z: -17.4 }, tambahan_a: { x: -13.5, z: -15.7 }, tambahan_b: { x: 13.4, z: -6.4 },
      isteri: { x: 7.1, z: -13.3 }, ibu: { x: 4.9, z: -13.3 }, budak_l: { x: 5.6, z: -13.4 }, budak_p: { x: 6.35, z: -13.3 } // di kaki tangga berek
    },
    // orang berlari dalam garis lurus dari satu titik ke titik seterusnya
    laluanKeluarga: [{ x: 9.4, z: -14.8 }, { x: 9.4, z: -33.6 }],
    tujuanKeluarga: { ibu: { x: 9.5, z: -35 }, budak_l: { x: 8.4, z: -35 }, budak_p: { x: 10.6, z: -35 } },
    laluanIsteri: [{ x: 9.4, z: -14.8 }, { x: 9.4, z: -22 }, { x: 14, z: -24.7 }],
    laluanAnjung: [{ x: -10.3, z: -21.1 }, { x: -13.9, z: -25.9 }], // konstabel di anjung meninggalkan api dan mengisi kubu barat laut
    // Kawat berduri: [x, z, x, z]. Ia menahan pemain sahaja, bukan peluru dan bukan penyerang.
    pagar: [[-19, -34.6, 7.5, -34.6], [11.5, -34.6, 17, -34.6], [17, -34.6, 17, -1.5], [-13.5, -1.5, 17, -1.5], [-19, -1.5, -15.5, -1.5], [-19, -17.5, -19, -1.5], [-19, -24, -19, -21.5], [-19, -34.6, -19, -32]],
    pagarPutus: [[-19, -32, -19, -24]], // dipotong oleh penyerang; terbaring mulai peringkat 4
    // nyala: lampu yang mendapat cahaya sebenar; yang pertama paling dekat dengan pemain pada permulaan. Lampu sudut menghadap ke halaman.
    pelita: [
      { x: -17.9, z: -2.6, jenis: 'sudut', putar: PI / 4, nyala: true }, { x: -10, z: -19.2, jenis: 'tangga', putar: PI / 2, nyala: true },
      { x: 15.9, z: -33.5, jenis: 'sudut', putar: PI * 1.25 }, { x: 15.9, z: -2.6, jenis: 'sudut', putar: PI * 0.75 }, { x: -17.9, z: -33.5, jenis: 'sudut', putar: -PI / 4 }
    ],
    peti: { sten: { x: -13.4, z: -9.9 }, timur: { x: 11.9, z: -15.9 }, barat: { x: -11.9, z: -18.3 }, sungai: { x: 12.7, z: -23.3 } },
    dokumen: { balai: { x: -10.6, z: -18.6 }, 'rancangan-briggs': { x: -22.6, z: -19 }, pengganas: { x: 9, z: 14 } },
    jelajah: {
      balai: { x: -10.6, z: -18.6 }, serangan: { x: -10, z: -3 }, 'polis-tambahan': { x: -15.4, z: -15 }, keluarga: { x: 0, z: -13.9 }, 'sungai-muar': { x: 9.5, z: -34 },
      'rancangan-briggs': { x: -22.6, z: -20.5 }, darurat: { x: 8, z: 24 }, pengganas: { x: -10, z: 33 }, 'lee-enfield': { x: 11, z: -19 }, sten: { x: -12.4, z: -9.2 }, bantuan: { x: 14, z: -33.6 }
    },
    // permukaan tanah: jalan raya dari hujung ke hujung, tempat yang selalu dipijak [x, z, jejari] dan denai [x, z, x, z]
    jalan: { z0: 1, z1: 5 },
    pijak: [[-12, -7.2, 3.0], [12.2, -7, 2.6], [12.2, -17.5, 2.8], [12.2, -25, 2.8], [-12.6, -16.6, 2.6], [-12.6, -25.4, 2.6], [-11, -21.1, 2.4], [3, -14.4, 2.2], [9.5, -34, 2.2], [-26, -16, 2.0], [-15, -34.8, 2.0]],
    denai: [[-14.5, 1, -14, -8], [-11, -20, -12, -9], [-10, -21, -34, -19.5], [-22, -19.5, -23, 1], [-10, -15, 9, -14.8], [9, -14.8, 9.2, -34.8], [-11, -22, -15, -34.8]],
    halaman: { x0: -19, x1: 17, z0: -34.6, z1: -1.5 }
  };
  let setObjektif, dialog, mulaGelombang, kemaskiniGelombang, gelombangSelesai, seterusnya, bukaCatatan, pergiKe, menang, binaRakan, tukarSenjata;

  // bukit berhutan di belakang balai, di seberang sungai: tinggi tanah pada (x, z)
  const bukit = (x, z) => 19 * Math.exp(-(((x + 30) / 62) ** 2)) * Math.min(1, Math.max(0, (SUSUN.sungai.jauh - 6 - z) / 62)) ** 1.5;

  // ---------------- peta ----------------
  function binaPeta() {
    const scene = G.scene, kualiti = G.kualiti, bayang = kualiti === 'tinggi';
    const R = D.rawakBenih(1950);
    const tx = D.binaTekstur(), tempat = window.Tempat;
    G.kotak = [];
    G.had = { x0: -62, x1: 62, z0: -35.2, z1: 70 };

    // tanah: bahannya, jalan raya dan denai datang daripada latar.js
    const tanah = new T.Mesh(new T.PlaneGeometry(320, 320), D.bahan('tanah', 70, 70));
    tanah.name = 'tanah'; tanah.rotation.x = -PI / 2; tanah.position.set(0, 0, 124); tanah.receiveShadow = bayang; scene.add(tanah);
    // tanah di seberang sungai; bahannya dan tebing di kedua-dua belah datang daripada latar.js
    const seberang = new T.Mesh(new T.PlaneGeometry(320, 120, 40, 20), D.bahan('tanah', 60, 22)), ps = seberang.geometry.attributes.position; seberang.material.color.setRGB(0.20, 0.30, 0.13);
    for (let i = 0; i < ps.count; i++) ps.setZ(i, bukit(ps.getX(i), SUSUN.sungai.jauh - 60 - ps.getY(i)));
    seberang.geometry.computeVertexNormals(); seberang.name = 'seberang';
    seberang.rotation.x = -PI / 2; seberang.position.set(0, -0.1, SUSUN.sungai.jauh - 60); scene.add(seberang);
    G.air = D.binaAir(scene, -160, 160, -72, -36, -1.05);
    // bangunan
    const B = SUSUN.bina, rumah = (nama, putar) => {
      const { x, z, w, d, kotak, bawah } = B[nama];
      // kotak berjalan 30 cm lebih besar daripada dindingnya; peluru pula berhenti pada dinding itu sendiri
      kotak.forEach((k, i) => G.kotak.push(...(bawah ? [Object.assign(k, { tembus: true }), { ...k, ...(i ? {} : { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }), y0: bawah, tembus: false, lalu: true }] : [k])));
      return tempat.rumah(nama, x, z, putar);
    };
    G.balai = rumah('balai');
    G.berek = rumah('berek');
    G.dapur = rumah('dapur');
    rumah('pejabat', PI / 2); // tangganya menghadap ke timur, ke arah balai
    rumah('rumah');
    for (const [x, z, putar] of SUSUN.kampungJauh) tempat.benda('rumah_jauh', x, 0, z, putar);
    // jeti & sampan
    const [bx, bz, bputar] = SUSUN.sungai.bot;
    G.sungai = { jeti: tempat.benda('jeti', B.jeti.x, 0, B.jeti.z), bot: tempat.benda('bot', bx, -1.05, bz, bputar, G.tempat, { value: 0 }), sampan: SUSUN.sungai.sampan.map(([x, z, putar]) => tempat.benda('sampan', x, -1.32, z, putar)) };

    // kubu pasir
    G.posisi = SUSUN.posisi;
    for (const [x, z, jejari, mula, akhir] of Object.values(SUSUN.kubu)) G.kotak.push(...D.binaKubuPasir(G.tempat, x, z, jejari, mula, akhir, bayang));
    G.pagar = window.Pagar.bina(G, SUSUN);
    // peti peluru & senjata
    const { sten, ...peluru } = SUSUN.peti;
    G.petiSten = tempat.petiSten(sten.x, sten.z);
    Object.values(peluru).forEach(({ x, z }, i) => tempat.letak('peti', x, 0, z, [0.12, -0.2, 0.08][i]));
    // lampu di sudut halaman dan di tangga
    G.pelita = SUSUN.pelita.map(({ x, z, jenis, putar, nyala }) => {
      const l = tempat.lampuTiang(x, z, jenis, putar);
      const s = new T.Sprite(new T.SpriteMaterial({ map: tx.cahaya, color: 0xffa040, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.7 }));
      s.position.set(l.x, l.y, l.z); s.scale.set(2.2, 2.2, 1); scene.add(s);
      return { ...l, sprite: s, nyala: !!nyala };
    });

    // kabus rendah di atas tanah
    if (kualiti !== 'rendah' && D.binaKabusTanah) G.kabusTanah = D.binaKabusTanah(scene, { x: 0, z: 0, w: 140, d: 110 });

    // titik perlindungan musuh
    const TEBAL = { balak: 0.35, tong: 0.32, tunggul: 0.5, kereta: 0.75 }; // separuh tebal kotak setiap jenis
    function setPerlindungan(senaraiTitik, sasaranX, sasaranZ) {
      return senaraiTitik.map(([x, z]) => {
        const dx = sasaranX - x, dz = sasaranZ - z, d = Math.hypot(dx, dz);
        const jenis = ['balak', 'tong', 'tunggul', 'balak', 'kereta'][Math.floor(R() * 5)];
        // cukup jauh ke hadapan supaya orang di belakangnya tidak berdiri di dalam kotaknya, walaupun ia menghadap serong
        const depan = Math.max(0.95, (TEBAL[jenis] + 0.41) / Math.max(Math.abs(dx), Math.abs(dz)) * d), ox = x + dx / d * depan, oz = z + dz / d * depan;
        const { kotak: kb, peluru } = tempat.perlindungan(ox, oz, dx / d, dz / d, jenis, R);
        G.kotak.push(kb, ...peluru);
        return { x, z, diambil: null, kotak: kb };
      });
    }
    G.perlindungan = {};
    for (const [nama, titik] of Object.entries(SUSUN.perlindungan)) { const s = SUSUN.posisi[SUSUN.sasaran[nama]]; G.perlindungan[nama] = setPerlindungan(titik, s.x, s.z); }
    for (const [nama, titik] of Object.entries(SUSUN.tenggara)) G.perlindungan[nama] = titik.map(([set, i]) => G.perlindungan[set][i]);

    // pokok dan belukar: tidak di atas jalan, di dalam bangunan, atau di tempat musuh berlindung dan menembak
    const P = D.rawakBenih(1951), titik = Object.entries(SUSUN.perlindungan).flatMap(([n, t]) => t.map((q) => [q, SUSUN.posisi[SUSUN.sasaran[n]]]));
    // set yang juga menembak kubu lain: dari tenggara ke kubu timur (peringkat 2), dan dari timur ke kubu sungai (peringkat 4)
    for (const t of Object.values(SUSUN.tenggara)) for (const [n, i] of t) titik.push([SUSUN.perlindungan[n][i], SUSUN.posisi.timur]);
    for (const q of SUSUN.perlindungan.timurJauh) titik.push([q, SUSUN.posisi.sungai]);
    const binaan = Object.values(B).flatMap((b) => b.kotak).concat(SUSUN.kampungJauh.map(([x, z]) => ({ x0: x - 4, x1: x + 4, z0: z - 4, z1: z + 4 })));
    const padat = G.kotak.filter((k) => !k.lalu); // tempat berlindung, kubu dan pagar
    const jarakKotak = (k, x, z) => Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1));
    const jarakGaris = (x, z, [ax, az], b) => { const dx = b.x - ax, dz = b.z - az, t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0), 1); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
    const lapang = (x, z, ruang) => {
      const h = SUSUN.halaman, s = SUSUN.sungai;
      if (z > SUSUN.jalan.z0 - 1.5 && z < SUSUN.jalan.z1 + 1.5) return false;
      if (x > h.x0 - 1 && x < h.x1 + 1 && z < 0) return false; // halaman di dalam pagar dibersihkan
      if (z < s.dekat + 0.5 && z > s.jauh - 4) return false;
      if (binaan.some((k) => jarakKotak(k, x, z) < ruang)) return false;
      if (padat.some((k) => jarakKotak(k, x, z) < 0.35)) return false;
      return !titik.some(([q, ke]) => Math.hypot(q[0] - x, q[1] - z) < 1.7 || jarakGaris(x, z, q, ke) < 0.65);
    };
    // cuba() memberi tempat rawak; pokok ditanam sehingga cukup bilangannya
    const tanam = (n, ruang, cuba, asal = []) => { for (let i = 0; asal.length < n && i < n * 60; i++) { const t = cuba(); if (lapang(t.x, t.z, ruang)) asal.push(t); } return asal; };
    const rendah = kualiti === 'rendah', barisan = [];
    // ladang getah: di timur pagar mengikut peta, dan di seberang jalan raya
    const grid = (x0, x1, dx, z0, z1, dz) => { const t = []; for (let x = x0; x <= x1; x += dx) for (let z = z0; z <= z1; z += dz) { const e = { x: x + (P() - 0.5) * 0.8, z: z + (P() - 0.5) * 0.8, s: 0.88 + P() * 0.24 }; if (lapang(e.x, e.z, 1.2)) t.push(e); } return t; };
    const timur = grid(22.8, 62.5, 3.9, -34, -2, 3.5), selatan = grid(-52, 52, 5.8, 18.5, 70, 5.4);
    const ambil = (t, n) => t.filter((_, i) => Math.floor((i + 1) * n / t.length) > Math.floor(i * n / t.length)); // n pokok yang tersebar rata
    const nGetah = rendah ? 151 : 231, nTimur = Math.min(timur.length, Math.max(Math.round(nGetah * 0.45), nGetah - selatan.length));
    barisan.push(...ambil(timur, nTimur), ...ambil(selatan, nGetah - nTimur));
    // hutan mengelilingi kampung, di seberang sungai dan di atas bukit di belakangnya
    let ke = 0; const rata = (benih) => (++ke * 0.61803 + benih) % 1; // tersebar rata, tanpa lompang yang mendedahkan bukit
    const hutan = tanam(rendah ? 180 : 320, 1.6, () => {
      const zon = P(), s = 0.8 + P() * 0.5; let x, z;
      if (zon < 0.19) { x = 64 + P() * 34; z = -34 + P() * 110; }
      else if (zon < 0.24) { x = 50 + P() * 16; z = 10 + P() * 60; }
      else if (zon < 0.45) { x = -50 - P() * 46; z = -34 + P() * 110; }
      else if (zon < 0.53) { x = (P() - 0.5) * 200; z = 72 + P() * 50; }
      else if (zon < 0.80) { x = -30 + (rata(0.2) - 0.5) * 130; z = SUSUN.sungai.jauh - 8 - P() * 50; } // bukit
      else { x = (rata(0.7) - 0.5) * 230; z = SUSUN.sungai.jauh - 5 - P() * 22; } // tebing seberang
      return { x, z, s, y: z < SUSUN.sungai.jauh ? bukit(x, z) - 0.1 : 0 };
    });
    const semak = tanam(rendah ? 132 : 361, 0.6, () => {
      const zon = P(); let x, z;
      if (zon < 0.3) { x = (P() - 0.5) * 100; z = 14 + P() * 54; }
      else if (zon < 0.52) { x = 19 + P() * 44; z = -34 + P() * 44; }
      else if (zon < 0.74) { x = -21 - P() * 44; z = -34 + P() * 50; }
      else if (zon < 0.84) { x = (P() - 0.5) * 120; z = -34.9 + P() * 0.9; }
      else { x = (rata(0.4) - 0.5) * 150; z = SUSUN.sungai.jauh - 4.2 - P() ** 2 * 30; }
      const seberang = z < SUSUN.sungai.jauh;
      return { x, z, s: seberang ? 2 + P() * 1.6 : 0.75 + P() * 0.75, y: seberang ? bukit(x, z) - 0.15 : 0 };
    });
    // pokok kelapa di kampung dan di tebing
    const kelapa = [[-23.6, -31.4], [-38.5, -17.6], [-22.6, -8.6], [20.6, -33.2], [-21.5, -33.4], [-31, -28.4]].map(([x, z]) => ({ x, z, s: 0.92 + P() * 0.2 }));
    window.Pokok.bina(G, { getah: barisan, hutan, semak, kelapa });

    G.titikMuncul = {
      selatan: () => ({ x: (R() - 0.5) * 70, z: 58 + R() * 10 }),
      timur: () => ({ x: 60, z: -28 + R() * 34 }),
      barat: () => ({ x: -60, z: -26 + R() * 30 })
    };
  }

  // lampu & kesan tambahan misi ini
  function binaCahaya() {
    // Enjin mengira besar api, bunyi dan cahayanya. Titik-titik api enjin dihantar jauh ke bawah tanah (yBawah), kerana api.js melukis api yang nyata.
    A.binaApi({ id: 'balai', x0: -7, x1: 7, z0: -25, z1: -17, y: 5.2, yBawah: -1000, lampu: { x: 0, y: 6.4, z: -21, warna: 0xff8636, jarak: 38 }, laju: 0.05 });
    A.binaApi({ id: 'berek', x0: -7, x1: 8, z0: -12, z1: -8.5, y: 4.6, yBawah: -1000, lampu: { x: 0.5, y: 5.6, z: -10.25, warna: 0xff8636, jarak: 30 }, laju: 0.045 });
  }

  // ---------------- serangan ----------------
  // Sumber menyebut kira-kira 180 orang menyerang balai. Pecahan mengikut arah dan kumpulan ialah rekaan kami (nota.js). Bilangannya sama pada setiap tahap kesukaran.
  const SERANGAN = { 1: [20, 20, 20], 2: [17, 17, 16], 4: [24, 23, 23] };
  const SERENTAK = 12, REHAT = 10; // paling ramai yang hidup pada satu masa; saat antara dua kumpulan
  const LEBIH = [
    () => dialog('Sarjan Jamil', 'Lebih ramai lagi sedang datang! Isi peluru, cepat!', 5),
    () => dialog('Koperal Mohd Yassin', 'Ada satu kumpulan lagi! Jimat peluru, tembak bila mereka jelas kelihatan!', 5)
  ];
  const jumlahkan = (kumpulan, n) => kumpulan.slice(0, n).reduce((a, b) => a + b, 0);
  const hidup = (m) => m.keadaan === 'mara' || m.keadaan === 'berlindung';

  // Satu gelombang enjin bagi setiap peringkat, dilepaskan kumpulan demi kumpulan. G.kumpulan kekal selepas pemain tewas, jadi dia bermula semula dari kumpulan yang terakhir.
  function mulaSerangan(arah) {
    const kumpulan = SERANGAN[G.peringkat];
    if (!G.kumpulan || G.kumpulan.peringkat !== G.peringkat) G.kumpulan = { peringkat: G.peringkat, ke: 0 };
    const lepas = jumlahkan(kumpulan, G.kumpulan.ke);
    mulaGelombang({ jumlah: 1, maks: SERENTAK, arah });
    Object.assign(G.gelombang, { jumlah: jumlahkan(kumpulan), dimunculkan: lepas, tumpas: lepas, kumpulan, rehat: 0 });
  }
  function pertahankan(teks) { G.teksSerangan = teks; setObjektif(teks, { kira: true }); }
  function kemaskiniSerangan(dt) {
    const W = G.gelombang, K = G.kumpulan;
    if (!W.kumpulan) { kemaskiniGelombang(dt); return; }
    if (K.ke < W.kumpulan.length - 1 && W.tumpas >= jumlahkan(W.kumpulan, K.ke + 1)) {
      LEBIH[K.ke % LEBIH.length](); K.ke++; W.rehat = REHAT;
      G.tembakanJauh = 0.5; G.pemain.nyawa = Math.max(G.pemain.nyawa, 70);
      setObjektif('Isi peluru. Kumpulan seterusnya sedang datang', { kira: true });
    }
    if (W.rehat > 0 && (W.rehat -= dt) <= 0) { G.tembakanJauh = 0; setObjektif(G.teksSerangan, { kira: true }); }
    // penyerang seterusnya hanya datang dari arah yang masih ada tempat berlindung di barisan jauh
    const giliran = W.def.arah.map((_, i, s) => s[(W.dimunculkan + i) % s.length]), arah = giliran.find((a) => G.perlindungan[laluan(a)[0]].some((t) => !t.diambil));
    if (W.rehat > 0 || !arah || W.dimunculkan >= jumlahkan(W.kumpulan, K.ke + 1)) W.selang = Math.max(W.selang, dt + 0.01);
    else W.arah = [arah];
    kemaskiniGelombang(dt);
  }

  // Apabila satu set penuh, enjin menghantar penyerang ke tempat yang sudah diambil. Beri dia tempat kosong yang paling dekat: di barisannya, di hadapan, atau di belakang.
  function agihTempat() {
    for (const m of G.musuh) {
      if (!hidup(m) || !m.sasaran || !m.sasaran.diambil || m.sasaran.diambil === m) continue;
      const jarak = (t) => Math.hypot(t.x - m.x, t.z - m.z);
      const kosong = laluan(m.arah).flatMap((n, tahap) => G.perlindungan[n].filter((t) => !t.diambil).map((t) => ({ t, tahap })));
      if (!kosong.length) continue;
      const { t, tahap } = kosong.reduce((a, b) => (jarak(b.t) < jarak(a.t) ? b : a));
      t.diambil = m; Object.assign(m, { sasaran: t, tahap, keadaan: 'mara' });
    }
  }
  // Peluru rakan tidak menumpaskan sesiapa: penyerang itu tunduk, dan pemain yang mesti menembaknya. Dipanggil oleh enjin (lihat alat/bina.mjs).
  function rakanMengenai(m) { Object.assign(m, { mengintai: false, masa: 0, tembakDalamKitaran: 0 }); }
  // Dua belas penyerang bersama-sama tidak lebih berbahaya daripada tujuh, iaitu paling ramai sebelum ini.
  function pengubahTepat() { return Math.min(1, 7 / Math.max(1, G.musuh.filter(hidup).length)); }

  // ---------------- peringkat ----------------
  const CAHAYA_PERTAMA = 0.12; // nilai G.subuh apabila balai terbakar: cahaya pertama, sebelum matahari terbit
  const PERINGKAT = [
    { // 0: bangun
      mula() {
        setObjektif('Pergi ke kubu pasir selatan', { sasaran: G.posisi.selatan });
        dialog('Sarjan Jamil', 'Bangun! Kita diserang! Semua ke posisi! Ke kubu pasir selatan, cepat!', 5);
        G.gelombang = null;
        G.tembakanJauh = 0.5;
      },
      kemaskini() { if (pergiKe(G.posisi.selatan)) seterusnya(); }
    },
    { // 1: gelombang selatan
      mula() {
        mulaSerangan(['selatan']);
        G.gelombang.ditahan = !G.adaKedua;
        G.tembakanJauh = 0;
        if (G.adaKedua) { pertahankan('Pertahankan balai dari arah jalan raya'); return; } // bermula semula selepas mengambil Sten
        dialog('Sarjan Jamil', 'Mereka datang dari arah jalan raya! Ambil senapang Sten dalam peti itu!', 5);
        setObjektif('Ambil senapang Sten dari peti', { sasaran: { x: G.petiSten.position.x, z: G.petiSten.position.z } });
      },
      kemaskini(dt) {
        if (!G.adaKedua) return;
        if (G.gelombang.ditahan) {
          G.gelombang.ditahan = false;
          pertahankan('Pertahankan balai dari arah jalan raya');
          A.tunda(2.5, () => dialog('Koperal Mohd Yassin', 'Tunduk di belakang karung pasir! Tembak bila mereka muncul!', 4.5));
        }
        kemaskiniSerangan(dt);
        if (gelombangSelesai()) seterusnya();
      }
    },
    { // 2: gelombang timur
      mula() {
        bukaCatatan('serangan');
        dialog('Sarjan Jamil', 'Mereka berkumpul semula di sebelah timur! Ke kubu pasir timur!', 5);
        setObjektif('Pergi ke kubu pasir timur', { sasaran: G.posisi.timur });
        G.gelombang = null; G.menunggu = true;
        G.tembakanJauh = 0.7;
      },
      kemaskini(dt) {
        if (G.menunggu) {
          if (pergiKe(G.posisi.timur)) {
            G.menunggu = false; G.tembakanJauh = 0;
            mulaSerangan(['timur', 'timur', 'tenggara']);
            pertahankan('Pertahankan sebelah timur balai');
            A.tunda(3, () => { dialog('Koperal Mohd Yassin', 'Polis tambahan, jaga sebelah barat! Jangan tinggalkan posisi!', 4.5); bukaCatatan('polis-tambahan'); });
          }
          return;
        }
        kemaskiniSerangan(dt);
        if (gelombangSelesai()) seterusnya();
      }
    },
    { // 3: balai terbakar - selamatkan keluarga
      mula() {
        A.tunda(3.5, () => A.mulaApi('balai')); // pasukan Bren di bawah balai dan konstabel di anjung keluar dahulu
        dialog('Sarjan Jamil', 'Mereka membakar balai! Bawa keluarga keluar dari berek ke tepi sungai!', 5.5);
        setObjektif('Bantu keluarga keluar dari berek', { sasaran: G.posisi.keluarga });
        G.gelombang = null; G.tembakanJauh = 0.9;
        G.keluargaKeluar = false;
        // rakan di anjung berpindah dari api
        G.rakan.forEach(r => { if (r.y > 0.5) lari(r, SUSUN.laluanAnjung); });
        G.zon.push({
          x: G.posisi.keluarga.x, z: G.posisi.keluarga.z, r: 2.4, label: 'Bantu keluarga keluar',
          aktif: () => G.peringkat === 3 && !G.keluargaKeluar && memandangBerek(),
          lakukan: () => {
            G.keluargaKeluar = true; window.Bunyi.klik('ui');
            keluargaLari();
            bukaCatatan('keluarga');
            dialog('Isteri anggota polis', 'Bawa anak-anak ke sampan! Saya boleh menembak. Berikan raifel itu kepada saya!', 5.5);
            A.tunda(2.5, () => { if (G.peringkat === 3) setObjektif('Pergi ke kubu tepi sungai', { sasaran: G.posisi.sungai }); }); // pemain yang berlari mungkin sudah tiba di kubu
          }
        });
      },
      kemaskini(dt) {
        G.subuh = Math.max(G.subuh, Math.min(CAHAYA_PERTAMA, G.subuh + dt * 0.012)); // langit timur mula cerah
        if (G.keluargaKeluar && pergiKe(G.posisi.sungai, 3)) seterusnya();
      }
    },
    { // 4: bertahan hingga subuh
      mula() {
        A.mulaApi('berek');
        dialog('Sarjan Jamil', 'Bertahan! Subuh hampir tiba. Jangan biarkan mereka sampai ke sungai!', 5);
        mulaSerangan(['sungai', 'sungaiBarat', 'timur', 'sungaiBarat']);
        G.tembakanJauh = 0;
        G.subuhMula = Math.min(CAHAYA_PERTAMA, G.subuh); // bersambung dari langit peringkat 3
        G.fajar = G.gelombang.tumpas / G.gelombang.jumlah; // 0 hingga 1: langit menjadi cerah apabila penyerang ditumpaskan
        pertahankan('Bertahan di tebing sungai sehingga subuh');
      },
      kemaskini(dt) {
        const W = G.gelombang;
        G.fajar = Math.max(G.fajar, Math.min(G.fajar + dt * 0.02, W.jumlah ? W.tumpas / W.jumlah : 0)); // perlahan-lahan, supaya langit tidak melompat
        G.subuh = G.subuhMula + G.fajar * (0.75 - G.subuhMula);
        kemaskiniSerangan(dt);
        if (gelombangSelesai()) seterusnya();
      }
    },
    { // 5: bantuan tiba
      mula() {
        G.gelombang = null;
        G.musuh.forEach(m => { if (m.keadaan !== 'mati' && m.keadaan !== 'hilang') { m.keadaan = 'undur'; if (m.sasaran) m.sasaran.diambil = null; } });
        dialog('Koperal Mohd Yassin', 'Lihat! Sampan di sungai! Orang kampung datang membantu!', 6);
        setObjektif('Bantuan tiba dari Kampung Durian Chondong');
        bukaCatatan('bantuan'); bukaCatatan('sungai-muar');
        G.masaAkhir = 9;
        binaSampanBantuan();
      },
      kemaskini(dt) {
        G.subuh = Math.min(1, G.subuh + dt * 0.03);
        G.masaAkhir -= dt;
        if (G.masaAkhir <= 0) menang();
      }
    }
  ];

  // Balai yang terbakar berada di belakang pemain yang memandang berek. Mesej itu tidak boleh muncul di hadapan api, seolah-olah keluarga berada di dalamnya.
  // Arah diukur ke satu titik di dalam berek, di belakang tangga, supaya arahnya jelas walaupun pemain berdiri di kaki tangga.
  function memandangBerek() {
    const t = G.posisi.keluarga, dx = t.x - G.pemain.x, dz = t.z + 1.6 - G.pemain.z;
    return (-Math.sin(G.yaw) * dx - Math.cos(G.yaw) * dz) / Math.hypot(dx, dz) > Math.cos(PI / 4);
  }

  // Enjin menggerakkan orang terus ke satu tujuan. Berikan titik seterusnya sebelum dia sampai, supaya dia tidak berhenti di tengah jalan.
  function lari(r, titik) { r.laluan = titik.slice(); r.tuju = r.laluan.shift(); }
  function teruskan(r) {
    if (r.y > 0) { r.y = hadkan(1.1 * (r.x + 10) / 1.05, 0, 1.1); r.o.g.position.y = r.y; } // menuruni tangga anjung
    if (r.laluan && r.laluan.length && (!r.tuju || Math.hypot(r.tuju.x - r.x, r.tuju.z - r.z) < 0.5)) r.tuju = r.laluan.shift();
  }
  function keluargaLari() {
    const { orang, laluanKeluarga, tujuanKeluarga, laluanIsteri } = SUSUN;
    G.keluarga = [['wanita', 'ibu'], ['budak', 'budak_l'], ['budak', 'budak_p']].map(([jenis, siapa]) => {
      const o = D.binaOrang(jenis, { skala: jenis === 'budak' ? 0.66 : 1, bayang: G.kualiti === 'tinggi' }), { x, z } = orang[siapa], k = { o, x, z, tuju: null, tunduk: 0 };
      o.g.position.set(x, 0, z); G.scene.add(o.g);
      lari(k, [...laluanKeluarga, tujuanKeluarga[siapa]]);
      return k;
    });
    // isteri anggota polis mengambil raifel
    lari(binaRakan('wanita', orang.isteri.x, orang.isteri.z, 0, 'Isteri anggota polis'), laluanIsteri);
  }
  function binaSampanBantuan() {
    G.bantuan = [];
    for (let i = 0; i < 3; i++) {
      const s = new T.Group();
      const badan = window.Tempat.benda('sampan', 0, -0.22, 0, PI / 2, null); badan.scale.z = 1.1; s.add(badan); // 5.5 m
      for (let k = 0; k < 2; k++) {
        const o = D.binaOrang('kampung', { pelita: k === 0, bayang: false });
        o.g.position.set(-1 + k * 1.8, 0.2, 0); o.pinggul.position.y = 0.6; s.add(o.g);
      }
      const l = new T.Sprite(new T.SpriteMaterial({ map: D.binaTekstur().cahaya, color: 0xffb050, blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
      l.scale.set(2.5, 2.5, 1); l.position.set(-1, 1.1, 0); s.add(l);
      s.position.set(90 + i * 9, -1.0, -46 - i * 3); G.scene.add(s); D.linearkan(s);
      G.bantuan.push(s);
    }
  }

  function ulang() {
    Object.assign(G.pemain, SUSUN.mula[G.peringkat]);
    const keluargaSelamat = !!G.keluargaKeluar;
    if (G.peringkat === 3) G.zon = G.zon.filter(z => z.label !== 'Bantu keluarga keluar');
    PERINGKAT[G.peringkat].mula();
    if (G.peringkat === 3 && keluargaSelamat) {
      G.keluargaKeluar = true;
      G.zon = G.zon.filter(z => z.label !== 'Bantu keluarga keluar');
      setObjektif('Pergi ke kubu tepi sungai', { sasaran: G.posisi.sungai });
    }
  }

  // ---------------- jelajah ----------------
  const TITIK_JELAJAH = Object.entries(SUSUN.jelajah).map(([id, titik]) => ({ id, ...titik }));

  // ---------------- rakan & zon ----------------
  function rakan() {
    const O = SUSUN.orang, letak = (jenis, siapa, nama) => binaRakan(jenis, O[siapa].x, O[siapa].z, O[siapa].y || 0, nama);
    letak('polis', 'jamil', 'Sarjan Jamil');
    letak('polis', 'konstabel_a', 'Konstabel');
    letak('polis', 'konstabel_b', 'Konstabel');
    letak('polis', 'yassin', 'Koperal Mohd Yassin');
    letak('tambahan', 'tambahan_a', 'Polis Tambahan');
    letak('tambahan', 'tambahan_b', 'Polis Tambahan');
  }
  function zon() {
    const SENJATA = A.SENJATA;
    G.zon.push({ x: G.petiSten.position.x, z: G.petiSten.position.z, r: 2.2, label: 'Ambil senapang Sten', aktif: () => !G.adaKedua && !G.jelajah && G.peringkat >= 1, lakukan: () => {
      G.adaKedua = true; G.petiSten.ambil(); window.Bunyi.klik('isi');
      tukarSenjata('sten'); bukaCatatan('sten');
      dialog('', 'Tekan Q / TUKAR untuk bertukar antara Lee-Enfield dan Sten.', 4);
    } });
    Object.entries(SUSUN.peti).forEach(([nama, { x, z }]) => {
      G.zon.push({ x, z, r: 2.0, label: 'Ambil peluru', aktif: () => !G.jelajah && (G.peluru.raifel.simpanan < SENJATA.raifel.simpanan || (G.adaKedua && G.peluru.sten.simpanan < SENJATA.sten.simpanan)) && (nama !== 'sten' || G.adaKedua), lakukan: () => {
        G.peluru.raifel.simpanan = SENJATA.raifel.simpanan; G.peluru.sten.simpanan = SENJATA.sten.simpanan; window.Bunyi.klik('isi');
        dialog('', 'Peluru diisi penuh.', 2);
      } });
    });
    const label = { balai: 'Baca papan notis balai', 'rancangan-briggs': 'Kutip surat khabar', pengganas: 'Kutip risalah' };
    if (!G.jelajah) A.dokumen(Object.entries(SUSUN.dokumen).map(([id, titik]) => ({ id, ...titik, label: label[id] })));
  }

  // laluan musuh: senarai set perlindungan ikut tahap
  function laluan(arah) {
    if (arah === 'selatan') return ['selatanJauh', 'selatanTengah', 'selatanDekat'];
    if (arah === 'tenggara') return ['tenggaraJauh', 'tenggaraDekat'];
    if (arah === 'timur') return ['timurJauh', 'timurDekat'];
    if (arah === 'sungai') return ['timurJauh', 'sungaiTimur'];
    if (arah === 'sungaiBarat') return ['barat', 'sungaiBarat'];
    return ['selatanJauh'];
  }
  function asalArah(arah) { return { sungai: 'timur', sungaiBarat: 'barat', tenggara: 'selatan' }[arah] || arah; }
  // tujuan mesti di dalam had peta (G.had), jika tidak mereka berlari setempat di tepi peta dan tidak pernah hilang
  function undur(m) { return m.arah === 'timur' || m.arah === 'sungai' ? { x: 61, z: m.z } : (m.arah === 'sungaiBarat' ? { x: -61, z: m.z } : { x: m.x, z: 69 }); }

  // Enjin menggerakkan musuh lurus ke tujuannya dan menolaknya keluar dari kotak, jadi mereka tersekat di belakang tempat berlindung sendiri.
  // Di sini musuh yang laluannya dihalang oleh kotak yang dekat berjalan ke bucu yang memberi jalan paling pendek mengelilinginya.
  const SENTUH = 0.34, BUCU = 0.39; // jejari musuh dalam enjin ialah 0.35
  const potong = (k, ax, az, bx, bz) => { // adakah garis a ke b melalui kotak yang dibesarkan sebanyak SENTUH?
    let t0 = 0, t1 = 1;
    for (const [a, d, r0, r1] of [[ax, bx - ax, k.x0 - SENTUH, k.x1 + SENTUH], [az, bz - az, k.z0 - SENTUH, k.z1 + SENTUH]]) {
      if (Math.abs(d) < 1e-6) { if (a <= r0 || a >= r1) return false; continue; }
      const p = (r0 - a) / d, q = (r1 - a) / d;
      t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q));
    }
    return t1 - t0 > 1e-4;
  };
  function keliling(k, x, z, t) { // bucu pertama pada jalan paling pendek dari (x, z) ke t, atau null
    const c = [[k.x0 - BUCU, k.z0 - BUCU], [k.x1 + BUCU, k.z0 - BUCU], [k.x1 + BUCU, k.z1 + BUCU], [k.x0 - BUCU, k.z1 + BUCU]], j = (a, b, p, q) => Math.hypot(a - p, b - q);
    let baik = null, had = Infinity;
    for (let i = 0; i < 4; i++) {
      const [cx, cz] = c[i], mula = j(x, z, cx, cz);
      if (mula < 0.05 || potong(k, x, z, cx, cz)) continue;
      let baki = potong(k, cx, cz, t.x, t.z) ? Infinity : j(cx, cz, t.x, t.z);
      for (const n of [(i + 1) % 4, (i + 3) % 4]) baki = Math.min(baki, j(cx, cz, ...c[n]) + j(...c[n], t.x, t.z) + (potong(k, ...c[n], t.x, t.z) ? 50 : 0));
      if (mula + baki < had) { had = mula + baki; baik = c[i]; }
    }
    return baik;
  }
  function elakKotak(dt) {
    for (const m of G.musuh) {
      const t = m.keadaan === 'undur' ? undur(m) : m.keadaan === 'mara' ? m.sasaran : null;
      if (!t) continue;
      const dx = t.x - m.x, dz = t.z - m.z, d = Math.hypot(dx, dz);
      if (d < 0.5) continue;
      let dekat = null, had = 1.2; // kotak terdekat yang menghalang
      for (const k of G.kotak) {
        if (k.lalu) continue;
        const j = Math.hypot(m.x - hadkan(m.x, k.x0, k.x1), m.z - hadkan(m.z, k.z0, k.z1));
        if (j < had && potong(k, m.x, m.z, t.x, t.z)) { had = j; dekat = k; }
      }
      const c = dekat && keliling(dekat, m.x, m.z, t);
      if (!c) continue;
      const l = Math.hypot(c[0] - m.x, c[1] - m.z), laju = m.keadaan === 'undur' ? 4.2 : m.ditembak > 0 ? 3.8 : 2.6; // sama seperti enjin
      m.x += ((c[0] - m.x) / l - dx / d) * laju * dt; m.z += ((c[1] - m.z) / l - dz / d) * laju * dt; // enjin menambah langkah lurus selepas ini
    }
  }

  // Pagar menahan pemain sahaja. Satu langkah paling jauh 0.28 m, jadi jarak ini tidak boleh dilangkau.
  const JARAK_PAGAR = 0.34;
  function tahanPagar() {
    const p = G.pemain, { x, z } = p;
    for (const [x0, z0, x1, z1] of G.peringkat >= 4 ? SUSUN.pagar : [...SUSUN.pagar, ...SUSUN.pagarPutus]) {
      const dx = p.x - hadkan(p.x, x0, x1), dz = p.z - hadkan(p.z, z0, z1), d = Math.hypot(dx, dz);
      if (d < JARAK_PAGAR && d > 0) { p.x += dx / d * (JARAK_PAGAR - d); p.z += dz / d * (JARAK_PAGAR - d); }
    }
    G.camera.position.x += p.x - x; G.camera.position.z += p.z - z;
  }

  function kemaskini(dt) {
    tahanPagar(); agihTempat(); elakKotak(dt);
    G.rakan.forEach(teruskan); if (G.keluarga) G.keluarga.forEach(teruskan);
    if (G.bantuan) G.bantuan.forEach((s, i) => { s.position.x = Math.max(12 + i * 7, s.position.x - dt * 7); s.position.y = -1.0 + Math.sin(G.masa * 1.4 + i) * 0.05; });
  }

  return {
    id: 'bukit-kepong', kempen: 'darurat', susun: SUSUN,
    senjata: ['raifel', 'sten'], musuh: 'pengganas', bunyiMusuh: ['raifel', 'raifel', 'sten'], bunyiRakan: 'raifel',
    pemainMula: { ...SUSUN.mula[0], yaw: PI / 2 + 0.25 }, jelajahMula: { x: -16.5, z: -12, yaw: -0.72 }, // pemain menghadap ke barat, ke arah tangga balai dan kubu selatan
    catatanMula: ['darurat', 'lee-enfield'], catatanAkhir: 'kenangan', muzik: 'tegang',
    teksJelajah: 'Teroka Bukit Kepong', sasaranMusuh: { x: 0, z: -20 },
    tembakanJauh: { x: 0, z: -4, sasaranZ: -16 },
    suasana: null, bunyiSuasana: { sungai: true, cengkerik: true },
    pasang(api) {
      A = api; G = api.G;
      ({ setObjektif, dialog, mulaGelombang, kemaskiniGelombang, gelombangSelesai, seterusnya, bukaCatatan, pergiKe, menang, binaRakan, tukarSenjata } = api);
    },
    binaPeta, binaCahaya, rakan, zon, ulang, laluan, asalArah, undur, kemaskini, rakanMengenai, pengubahTepat,
    peringkat: PERINGKAT, jelajah: TITIK_JELAJAH
  };
})();
