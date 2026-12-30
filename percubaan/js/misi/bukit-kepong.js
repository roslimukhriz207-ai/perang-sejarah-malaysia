// Misi "Malam di Bukit Kepong" bagi percubaan. Salinan web/js/misi/bukit-kepong.js dengan susun atur baharu mengikut peta serangan
// (docs/rujukan/bukit-kepong.md, peta C). Peringkat, bilangan musuh dan dialognya sama; hanya tempatnya berbeza.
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
    // x, z: pusat; w, d: ukuran lantai; kotak: bahagian yang pejal
    bina: {
      balai: { x: 0, z: -21, w: 14, d: 8, kotak: [kotak(-7.3, 7.3, -25.3, -17, 5.6), kotak(-9.6, -7.3, -22.4, -19.9, 5)] }, // badan balai, kemudian anjung dan tangga di hujung barat
      berek: { x: 0.5, z: -10.25, w: 16, d: 4.1, kotak: [kotak(-7.8, 8.8, -12.6, -7.9, 5)] },
      dapur: { x: 3, z: -4.7, w: 11, d: 2.4, kotak: [kotak(-2.5, 8.5, -5.9, -3.5, 3)] },
      pejabat: { x: -27, z: -20, w: 6, d: 6, kotak: [kotak(-30.3, -23.7, -23.3, -16.7, 6)] }, // pejabat ketua kampung
      rumah: { x: -33, z: -11, w: 6, d: 6, kotak: [kotak(-36.3, -29.7, -14.3, -7.7, 6)] },
      jeti: { x: -15, z: -40, w: 2.2, d: 9, kotak: [] }
    },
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
      keluarga: { x: 3, z: -14.3, label: 'Tangga berek' }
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
      isteri: { x: 4.4, z: -14 }, ibu: { x: 2.4, z: -14 }, budak_l: { x: 3, z: -13.9 }, budak_p: { x: 3.6, z: -14 }
    },
    // orang berlari dalam garis lurus dari satu titik ke titik seterusnya
    laluanKeluarga: [{ x: 8.8, z: -14.8 }, { x: 8.8, z: -33.6 }],
    tujuanKeluarga: { ibu: { x: 9.5, z: -35 }, budak_l: { x: 8.4, z: -35 }, budak_p: { x: 10.6, z: -35 } },
    laluanIsteri: [{ x: 8.8, z: -14.8 }, { x: 8.8, z: -22 }, { x: 14, z: -24.7 }],
    laluanAnjung: [{ x: -10.3, z: -21.1 }, { x: -13.9, z: -25.9 }], // konstabel di anjung meninggalkan api dan mengisi kubu barat laut
    // Kawat berduri: [x, z, x, z]. Ia menahan pemain sahaja, bukan peluru dan bukan penyerang.
    pagar: [[-19, -34.6, 7.5, -34.6], [11.5, -34.6, 17, -34.6], [17, -34.6, 17, -1.5], [-13.5, -1.5, 17, -1.5], [-19, -1.5, -15.5, -1.5], [-19, -17.5, -19, -1.5], [-19, -24, -19, -21.5], [-19, -34.6, -19, -32]],
    pagarPutus: [[-19, -32, -19, -24]], // dipotong oleh penyerang; terbaring mulai peringkat 4
    // nyala: pelita yang mendapat lampu sebenar; yang pertama paling dekat dengan pemain pada permulaan
    pelita: [{ x: -17.9, z: -2.6, t: 3.2, nyala: true }, { x: -10, z: -19.2, t: 2.2, nyala: true }, { x: 15.9, z: -33.5, t: 3.2 }, { x: 15.9, z: -2.6, t: 3.2 }, { x: -17.9, z: -33.5, t: 3.2 }],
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
  let setObjektif, dialog, mulaGelombang, kemaskiniGelombang, gelombangSelesai, seterusnya, bukaCatatan, pergiKe, setHUD, menang, binaRakan, tukarSenjata;

  // ---------------- peta ----------------
  function binaPeta() {
    const scene = G.scene, kualiti = G.kualiti, bayang = kualiti === 'tinggi';
    const R = D.rawakBenih(1950);
    const tx = D.binaTekstur();
    G.kotak = [];
    G.had = { x0: -62, x1: 62, z0: -35.2, z1: 70 };

    // tanah: bahannya, jalan raya dan denai datang daripada latar.js
    const tanah = new T.Mesh(new T.PlaneGeometry(320, 320), D.bahan('tanah', 70, 70));
    tanah.name = 'tanah'; tanah.rotation.x = -PI / 2; tanah.position.set(0, 0, 124); tanah.receiveShadow = bayang; scene.add(tanah);
    // tebing sungai (condong)
    const tebing = new T.Mesh(new T.PlaneGeometry(320, 6), D.bahan('tanah', 60, 1)); tebing.material.color.setRGB(0.35, 0.3, 0.22);
    tebing.rotation.x = -PI / 2 - 0.25; tebing.position.set(0, -0.72, -38.9); scene.add(tebing);
    // tebing seberang
    const seberang = new T.Mesh(new T.PlaneGeometry(320, 120), D.bahan('tanah', 60, 22)); seberang.material.color.setRGB(0.32, 0.36, 0.24);
    seberang.rotation.x = -PI / 2; seberang.position.set(0, -0.1, -130); scene.add(seberang);
    G.air = D.binaAir(scene, -160, 160, -72, -36, -1.05);
    // bangunan
    const B = SUSUN.bina, rumah = (nama, o) => {
      const { x, z, w, d, kotak } = B[nama];
      G.kotak.push(...kotak);
      return D.binaRumah(scene, { x, z, w, d, serambi: false, bayang, ...o });
    };
    G.balai = rumah('balai', { tinggiLantai: 1.1, tinggiDinding: 2.7, bumbung: 'zink', tanda: true, cahayaDalam: 0xd08a3a });
    G.berek = rumah('berek', { tinggiLantai: 1.0, tinggiDinding: 2.4, bumbung: 'atap', cahayaDalam: 0xa86a2a });
    rumah('dapur', { tinggiLantai: 0.12, tinggiDinding: 2.0, bumbung: 'atap' });
    rumah('pejabat', { tinggiLantai: 1.5, tinggiDinding: 2.3, bumbung: 'atap', cahayaDalam: 0x8a5a26 });
    rumah('rumah', { tinggiLantai: 1.5, tinggiDinding: 2.3, bumbung: 'atap' });
    // jeti & sampan
    const J = B.jeti, jeti = new T.Mesh(new T.BoxGeometry(J.w, 0.15, J.d), D.bahan('papan', 1, 3)); jeti.position.set(J.x, -0.2, J.z); scene.add(jeti);
    for (let i = 0; i < 4; i++) { const t = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 2), D.bahan('#2b1e12')); t.position.set(J.x + (i % 2 ? 1 : -1), -0.9, -36.5 - Math.floor(i / 2) * 7); scene.add(t); }
    for (const [x, z, putar] of [[-12.6, -41, 0.05], [-17.4, -43, -0.08], [9.6, -38.2, 0.12]]) D.binaSampan(scene, x, -1.32, z, putar);

    // kubu pasir
    G.posisi = SUSUN.posisi;
    for (const [x, z, jejari, mula, akhir] of Object.values(SUSUN.kubu)) G.kotak.push(...D.binaKubuPasir(scene, x, z, jejari, mula, akhir, bayang));
    // peti peluru & senjata
    function peti(x, z, warna) {
      const m = new T.Mesh(new T.BoxGeometry(0.9, 0.45, 0.5), new T.MeshStandardMaterial({ color: warna || 0x3e4a2e, roughness: 0.8 }));
      m.position.set(x, 0.23, z); m.castShadow = bayang; scene.add(m); return m;
    }
    const { sten, ...peluru } = SUSUN.peti;
    G.petiSten = peti(sten.x, sten.z, 0x4a3a22);
    for (const { x, z } of Object.values(peluru)) peti(x, z);
    // tiang pelita
    G.pelita = [];
    function tiangPelita(x, z, tinggi) {
      const t = new T.Mesh(new T.BoxGeometry(0.12, tinggi, 0.12), D.bahan('#2a1e12')); t.position.set(x, tinggi / 2, z); scene.add(t);
      const ml = new T.MeshBasicMaterial({ color: 0xffc070 }); ml.color.setRGB(5.5, 3.0, 1.1); D.tandaLinear && D.tandaLinear(ml);
      const l = new T.Mesh(new T.BoxGeometry(0.16, 0.24, 0.16), ml); l.position.set(x, tinggi + 0.1, z); scene.add(l);
      const tudung = new T.Mesh(new T.ConeGeometry(0.2, 0.12, 8), D.bahan('#1d1d1d')); tudung.position.set(x, tinggi + 0.28, z); scene.add(tudung);
      const s = new T.Sprite(new T.SpriteMaterial({ map: tx.cahaya, color: 0xffa040, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.7 }));
      s.position.set(x, tinggi + 0.1, z); s.scale.set(2.2, 2.2, 1); scene.add(s);
      G.pelita.push({ x, y: tinggi + 0.1, z, sprite: s, lampu: l });
    }
    for (const { x, z, t, nyala } of SUSUN.pelita) { tiangPelita(x, z, t); G.pelita.at(-1).nyala = !!nyala; }

    // pokok getah (ladang) di selatan
    const getah = [];
    for (let x = -44; x <= 44; x += 4.2) for (let z = 21; z <= 70; z += 4.6) {
      getah.push({ x: x + (R() - 0.5) * 0.8, z: z + (R() - 0.5) * 0.8, s: 0.85 + R() * 0.3 });
    }
    const hutan = [];
    for (let i = 0; i < 320; i++) {
      let x, z;
      const zon = R();
      if (zon < 0.35) { x = 46 + R() * 50; z = -34 + R() * 110; }
      else if (zon < 0.7) { x = -46 - R() * 50; z = -34 + R() * 110; if (x > -52 && z < 0) x -= 10; }
      else if (zon < 0.85) { x = (R() - 0.5) * 200; z = 72 + R() * 60; }
      else { x = (R() - 0.5) * 260; z = -80 - R() * 60; }
      hutan.push({ x, z, s: 0.8 + R() * 0.6 });
    }
    if (kualiti === 'rendah') { getah.splice(0, Math.floor(getah.length * 0.35)); hutan.splice(0, 140); }
    D.binaPokok(scene, getah, 'getah', bayang);
    D.binaPokok(scene, hutan, 'hutan', false);
    // semak
    const semak = [];
    const nSemak = kualiti === 'rendah' ? 140 : 380;
    for (let i = 0; i < nSemak; i++) {
      let x, z; const zon = R();
      if (zon < 0.3) { x = (R() - 0.5) * 100; z = 18 + R() * 50; }
      else if (zon < 0.55) { x = 38 + R() * 30; z = -34 + R() * 90; }
      else if (zon < 0.8) { x = -38 - R() * 30; z = -34 + R() * 90; }
      else { x = (R() - 0.5) * 120; z = -34.5 + R() * 1.2; }
      if (x > SUSUN.halaman.x0 - 1 && x < SUSUN.halaman.x1 + 1 && z < 0) continue; // halaman di dalam pagar dibersihkan
      semak.push({ x, z, s: 0.7 + R() * 0.9, r: R() * 6.28 });
    }
    D.binaSemak(scene, semak);
    // pokok kelapa di kampung
    [[-26, -29], [-37, -18], [-23, -10], [21, -33.5], [34, -19], [-32, -31]].forEach(([x, z]) => D.binaKelapa(scene, x, z, R));
    // kabus rendah di atas tanah
    if (kualiti !== 'rendah' && D.binaKabusTanah) G.kabusTanah = D.binaKabusTanah(scene, { x: 0, z: 0, w: 140, d: 110 });

    // titik perlindungan musuh
    function setPerlindungan(senaraiTitik, sasaranX, sasaranZ) {
      return senaraiTitik.map(([x, z]) => {
        const dx = sasaranX - x, dz = sasaranZ - z, d = Math.hypot(dx, dz);
        const ox = x + dx / d * 0.95, oz = z + dz / d * 0.95;
        const jenis = ['balak', 'tong', 'tunggul', 'balak', 'kereta'][Math.floor(R() * 5)];
        const kb = D.binaPerlindungan(scene, ox, oz, dx / d, dz / d, jenis, R);
        G.kotak.push(kb);
        return { x, z, diambil: null };
      });
    }
    G.perlindungan = {};
    for (const [nama, titik] of Object.entries(SUSUN.perlindungan)) { const s = SUSUN.posisi[SUSUN.sasaran[nama]]; G.perlindungan[nama] = setPerlindungan(titik, s.x, s.z); }
    for (const [nama, titik] of Object.entries(SUSUN.tenggara)) G.perlindungan[nama] = titik.map(([set, i]) => G.perlindungan[set][i]);
    G.titikMuncul = {
      selatan: () => ({ x: (R() - 0.5) * 70, z: 58 + R() * 10 }),
      timur: () => ({ x: 60, z: -28 + R() * 34 }),
      barat: () => ({ x: -60, z: -26 + R() * 30 })
    };
  }

  // lampu & kesan tambahan misi ini
  function binaCahaya() {
    A.binaApi({ id: 'balai', x0: -7, x1: 7, z0: -25, z1: -17, y: 5.2, lampu: { x: 0, y: 6, z: -21, warna: 0xff6a1f, jarak: 38 }, laju: 0.05, bangunan: G.balai.group, warnaKaca: 0xff7a2a });
    A.binaApi({ id: 'berek', x0: -7, x1: 8, z0: -12, z1: -8.5, y: 4.6, lampu: { x: 0.5, y: 5, z: -10.25, warna: 0xff7a2a, jarak: 26 }, laju: 0.045, bangunan: G.berek.group, warnaKaca: 0xff8a3a });
    A.binaKabusSungai(-40);
  }

  // ---------------- peringkat ----------------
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
        dialog('Sarjan Jamil', 'Mereka datang dari arah jalan raya! Ambil senapang Sten dalam peti itu!', 5);
        setObjektif('Ambil senapang Sten dari peti', { sasaran: { x: G.petiSten.position.x, z: G.petiSten.position.z } });
        mulaGelombang({ jumlah: 12, maks: 6, arah: ['selatan'] });
        G.gelombang.ditahan = !G.adaKedua;
        G.tembakanJauh = 0;
      },
      kemaskini(dt) {
        if (!G.adaKedua) return;
        if (G.gelombang.ditahan) {
          G.gelombang.ditahan = false;
          setObjektif('Pertahankan balai dari arah jalan raya', { kira: true });
          A.tunda(2.5, () => dialog('Koperal Mohd Yassin', 'Tunduk di belakang karung pasir! Tembak bila mereka muncul!', 4.5));
        }
        kemaskiniGelombang(dt);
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
            mulaGelombang({ jumlah: 11, maks: 6, arah: ['timur', 'timur', 'tenggara'] });
            setObjektif('Pertahankan sebelah timur balai', { kira: true });
            A.tunda(3, () => { dialog('Koperal Mohd Yassin', 'Polis tambahan, jaga sebelah barat! Jangan tinggalkan posisi!', 4.5); bukaCatatan('polis-tambahan'); });
          }
          return;
        }
        kemaskiniGelombang(dt);
        if (gelombangSelesai()) seterusnya();
      }
    },
    { // 3: balai terbakar - selamatkan keluarga
      mula() {
        A.mulaApi('balai');
        dialog('Sarjan Jamil', 'Mereka membakar balai! Bawa keluarga keluar dari berek ke tepi sungai!', 5.5);
        setObjektif('Bantu keluarga keluar dari berek', { sasaran: G.posisi.keluarga });
        G.gelombang = null; G.tembakanJauh = 0.9;
        G.keluargaKeluar = false;
        // rakan di anjung berpindah dari api
        G.rakan.forEach(r => { if (r.y > 0.5) lari(r, SUSUN.laluanAnjung); });
        G.zon.push({
          x: G.posisi.keluarga.x, z: G.posisi.keluarga.z, r: 2.4, label: 'Bantu keluarga keluar',
          aktif: () => G.peringkat === 3 && !G.keluargaKeluar,
          lakukan: () => {
            G.keluargaKeluar = true; window.Bunyi.klik('ui');
            keluargaLari();
            bukaCatatan('keluarga');
            dialog('Isteri anggota polis', 'Bawa anak-anak ke sampan! Saya boleh menembak. Berikan raifel itu kepada saya!', 5.5);
            A.tunda(2.5, () => setObjektif('Pergi ke kubu tepi sungai', { sasaran: G.posisi.sungai }));
          }
        });
      },
      kemaskini() {
        if (G.keluargaKeluar && pergiKe(G.posisi.sungai, 3)) seterusnya();
      }
    },
    { // 4: bertahan hingga subuh
      mula() {
        A.mulaApi('berek');
        dialog('Sarjan Jamil', 'Bertahan! Subuh hampir tiba. Jangan biarkan mereka sampai ke sungai!', 5);
        mulaGelombang({ jumlah: 14, maks: 7, arah: ['sungai', 'sungaiBarat', 'timur', 'sungaiBarat'] });
        G.masaBertahan = 95; G.tembakanJauh = 0;
        setObjektif('Bertahan di tebing sungai sehingga subuh', { kira: false });
      },
      kemaskini(dt) {
        G.masaBertahan -= dt;
        G.subuh = hadkan(1 - G.masaBertahan / 95, 0, 1) * 0.75;
        const m = Math.max(0, Math.ceil(G.masaBertahan));
        setHUD('objektifTeks', 'Bertahan di tebing sungai sehingga subuh: ' + Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'));
        // musuh terus datang selagi masa belum tamat
        if (G.gelombang.dimunculkan >= G.gelombang.jumlah && G.masaBertahan > 15) { G.gelombang.jumlah += 3; }
        kemaskiniGelombang(dt);
        if (G.masaBertahan <= 0) seterusnya();
      }
    },
    { // 5: bantuan tiba
      mula() {
        G.gelombang = null;
        G.musuh.forEach(m => { if (m.keadaan !== 'mati' && m.keadaan !== 'hilang') { m.keadaan = 'undur'; if (m.sasaran) m.sasaran.diambil = null; } });
        dialog('Koperal Mohd Yassin', 'Lihat! Sampan di sungai! Orang kampung datang membantu! Mereka berundur!', 6);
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

  // Enjin menggerakkan orang terus ke satu tujuan. Berikan titik seterusnya sebelum dia sampai, supaya dia tidak berhenti di tengah jalan.
  function lari(r, titik) { r.laluan = titik.slice(); r.tuju = r.laluan.shift(); }
  function teruskan(r) {
    if (r.y > 0) { r.y = hadkan(1.1 * (r.x + 10.2) / 1.2, 0, 1.1); r.o.g.position.y = r.y; } // menuruni tangga anjung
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
      s.add(D.binaSampan(null, 0, -0.22, 0, PI / 2, 5.5));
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
      G.adaKedua = true; G.petiSten.material.color.set(0x2a2016); window.Bunyi.klik('isi');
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
  function undur(m) { return m.arah === 'timur' || m.arah === 'sungai' ? { x: 70, z: m.z } : (m.arah === 'sungaiBarat' ? { x: -70, z: m.z } : { x: m.x, z: 75 }); }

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
    tahanPagar();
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
      ({ setObjektif, dialog, mulaGelombang, kemaskiniGelombang, gelombangSelesai, seterusnya, bukaCatatan, pergiKe, setHUD, menang, binaRakan, tukarSenjata } = api);
    },
    binaPeta, binaCahaya, rakan, zon, ulang, laluan, asalArah, undur, kemaskini,
    peringkat: PERINGKAT, jelajah: TITIK_JELAJAH
  };
})();
