// Perang Sejarah Malaysia - misi "Fajar di Pesisir" (Op Daulat, Mac 2013).
// Senario rekaan yang diilhamkan oleh Op Daulat: ladang sawit, kampung atas tiang dan pantai di timur.
// Tiada orang sebenar dilakonkan; mereka yang gugur hanya disebut dalam nota peringatan.
// Salinan web/js/misi/daulat.js dengan serangan berkumpulan (../serangan.js). ?asal=1 menggunakan misi asal.
'use strict';
import { binaSerangan } from '../serangan.js';

if (new URLSearchParams(location.search).get('asal') !== '1') window.MISI['fajar-pesisir'] = (function () {
  const T = THREE, D = window.Dunia, PI = Math.PI;
  const hadkan = (v, a, b) => v < a ? a : (v > b ? b : v);
  let A = null, G = null;
  let setObjektif, dialog, gelombangSelesai, seterusnya, bukaCatatan, pergiKe, setHUD, menang, binaRakan, tukarSenjata;
  const KOMANDER = 'Komander Platun';
  const MUSUH = 'pencerobohSulu';

  // ---------------- pokok kelapa sawit (instanced: dua panggilan lukis untuk seluruh ladang) ----------------
  function binaSawit(scene, senarai) {
    const n = senarai.length; if (!n) return;
    const geoB = new T.CylinderGeometry(0.32, 0.42, 4, 9, 3); geoB.translate(0, 2, 0);
    const pb = geoB.attributes.position; for (let i = 0; i < pb.count; i++) { const r = 1 + Math.sin(pb.getY(i) * 9 + pb.getX(i) * 20) * 0.06; pb.setX(i, pb.getX(i) * r); pb.setZ(i, pb.getZ(i) * r); }
    geoB.computeVertexNormals();
    const matB = D.bahan('kulit', 1, 2); matB.color.set(0x7a6e58).convertSRGBToLinear();
    const batang = new T.InstancedMesh(geoB, matB, n);
    // mahkota: 16 pelepah melengkung digabung jadi satu geometri
    const bahagian = [];
    for (let i = 0; i < 16; i++) {
      const g = new T.PlaneGeometry(3.6, 1.0, 6, 1), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const xx = p.getX(k) + 1.8; p.setX(k, xx); p.setZ(k, -Math.pow(xx / 3.6, 1.8) * 1.6 + 0.3); }
      const tegak = i < 6;
      g.rotateX(-PI / 2); g.rotateZ(tegak ? 0.5 : -0.1 - (i % 3) * 0.12); g.rotateY(i / 16 * PI * 2 + (i % 2) * 0.2);
      g.translate(0, 4.1, 0);
      bahagian.push(g);
    }
    const geoM = gabung(bahagian);
    const matM = new T.MeshLambertMaterial({ map: D.binaTekstur().pelepah, alphaTest: 0.4, side: T.DoubleSide });
    const mahkota = new T.InstancedMesh(geoM, matM, n);
    const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), e = new T.Euler(), w = new T.Color();
    const R = D.rawakBenih(2013);
    senarai.forEach((t, i) => {
      e.set((R() - 0.5) * 0.06, R() * 6.28, (R() - 0.5) * 0.06); q.setFromEuler(e);
      const sk = t.s; s.set(sk, sk * (0.85 + R() * 0.35), sk); p.set(t.x, 0, t.z);
      m.compose(p, q, s); batang.setMatrixAt(i, m); mahkota.setMatrixAt(i, m);
    });
    batang.instanceMatrix.needsUpdate = true; mahkota.instanceMatrix.needsUpdate = true;
    scene.add(batang); scene.add(mahkota);
  }
  function gabung(gs) {
    let jumlah = 0; gs.forEach(g => { jumlah += g.index ? g.index.count : g.attributes.position.count; });
    const pos = [], nor = [], uv = [];
    gs.forEach(g => {
      const gi = g.index ? g.toNonIndexed() : g;
      pos.push(...gi.attributes.position.array); nor.push(...gi.attributes.normal.array); uv.push(...gi.attributes.uv.array);
    });
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    out.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    return out;
  }

  // ---------------- kenderaan ----------------
  function binaKenderaan(scene) { // kenderaan perisai beroda 8 (dipermudahkan)
    const g = new T.Group(), mCat = D.matWarna(0x4a5236), mHitam = D.matWarna(0x161616), mKaca = D.matWarna(0x22303a, 'mata');
    const badan = new T.Mesh(new T.BoxGeometry(2.6, 1.3, 6.6), mCat); badan.position.y = 1.35; g.add(badan);
    const muncung = new T.Mesh(new T.BoxGeometry(2.6, 0.7, 1.2), mCat); muncung.position.set(0, 1.0, 3.6); muncung.rotation.x = 0.5; g.add(muncung);
    const turet = new T.Mesh(new T.BoxGeometry(1.4, 0.6, 1.6), mCat); turet.position.set(0, 2.3, -0.4); g.add(turet);
    const laras = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 2.2, 8), mHitam); laras.rotation.x = PI / 2; laras.position.set(0, 2.35, 1.4); g.add(laras);
    const kaca = new T.Mesh(new T.BoxGeometry(1.8, 0.25, 0.05), mKaca); kaca.position.set(0, 1.85, 3.25); g.add(kaca);
    for (let i = 0; i < 4; i++) [-1, 1].forEach(sd => { const r = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 0.4, 14), mHitam); r.rotation.z = PI / 2; r.position.set(sd * 1.3, 0.55, 2.4 - i * 1.6); g.add(r); });
    g.position.set(-44, 0, 0); g.rotation.y = PI / 2; scene.add(g);
    return g;
  }
  function binaJet(scene) {
    const g = new T.Group(), m = D.matWarna(0x6a7078, 'logam');
    const badan = new T.Mesh(new T.CylinderGeometry(0.5, 0.9, 14, 10), m); badan.rotation.x = PI / 2; g.add(badan);
    const sayap = new T.Mesh(new T.BoxGeometry(10, 0.15, 3.5), m); sayap.position.z = -1; g.add(sayap);
    const ekor = new T.Mesh(new T.BoxGeometry(0.15, 2.4, 2), m); ekor.position.set(0, 1.3, -5.5); g.add(ekor);
    g.visible = false; scene.add(g);
    return g;
  }

  // ---------------- peta ----------------
  function binaPeta() {
    const scene = G.scene, kualiti = G.kualiti, bayang = kualiti === 'tinggi';
    const R = D.rawakBenih(513);
    const tx = D.binaTekstur();
    G.kotak = [];
    G.had = { x0: -60, x1: 40, z0: -30, z1: 30 };

    // tanah ladang
    const mTanah = D.bahan('tanah', 70, 70); mTanah.color.setRGB(0.85, 0.92, 0.75);
    const tanah = new T.Mesh(new T.PlaneGeometry(244, 320), mTanah); tanah.rotation.x = -PI / 2; tanah.position.x = -78; tanah.receiveShadow = bayang; scene.add(tanah);
    // pasir pantai dan laut di timur
    const mPasir = new T.MeshStandardMaterial({ color: 0x000000, roughness: 1 }); mPasir.color.setRGB(0.62, 0.52, 0.36);
    const pasir = new T.Mesh(new T.PlaneGeometry(12, 320), mPasir); pasir.rotation.x = -PI / 2; pasir.position.set(37, 0.02, 0); scene.add(pasir);
    const geoCerun = new T.PlaneGeometry(4, 320); geoCerun.rotateX(-PI / 2); geoCerun.rotateZ(-0.28);
    const cerun = new T.Mesh(geoCerun, mPasir); cerun.position.set(44.9, -0.55, 0); scene.add(cerun);
    G.air = D.binaAir(scene, 44, 420, -300, 300, -1.05);
    // jalan ladang
    const mJalan = D.bahan('laterit', 30, 1); mJalan.transparent = true; mJalan.opacity = 0.9; mJalan.depthWrite = false;
    const jalan = new T.Mesh(new T.PlaneGeometry(150, 4.5), mJalan); jalan.rotation.x = -PI / 2; jalan.position.set(-55, 0.02, 0); scene.add(jalan);

    // ladang kelapa sawit dalam baris
    const sawit = [];
    for (let x = -96; x <= 12; x += 7.5) for (let z = -60; z <= 60; z += 7.5) {
      const zz = z + ((x / 7.5) % 2 ? 3.75 : 0);
      if (Math.abs(zz) < 4.5) continue; // jalan
      if (x > 6 && Math.abs(zz) < 20) continue;
      sawit.push({ x: x + (R() - 0.5) * 0.6, z: zz + (R() - 0.5) * 0.6, s: 0.85 + R() * 0.3 });
    }
    if (kualiti === 'rendah') for (let i = sawit.length - 1; i >= 0; i--) if (sawit[i].x < -70 || Math.abs(sawit[i].z) > 45) sawit.splice(i, 1);
    binaSawit(scene, sawit);
    G.sawit = sawit;
    // pelepah kering di tanah antara baris
    const semak = [];
    for (let i = 0; i < (kualiti === 'rendah' ? 120 : 320); i++) { const x = -80 + R() * 92, z = (R() - 0.5) * 110; if (Math.abs(z) < 3.5) continue; semak.push({ x, z, s: 0.5 + R() * 0.6, r: R() * 6.28 }); }
    D.binaSemak(scene, semak);

    // kampung atas tiang di tepi pantai
    G.rumah = [];
    [[24, -16, 'atap'], [30, -6, 'zink'], [23, 6, 'zink'], [30, 15, 'atap'], [19, -24, 'atap'], [20, 22, 'zink']].forEach(([x, z, b], i) => {
      const r = D.binaRumah(scene, { x, z, w: 7, d: 5.5, tinggiLantai: 1.9, tinggiDinding: 2.3, bumbung: b, serambi: false, bayang, putar: i % 2 ? PI : 0 });
      G.kotak.push(r.kotak); G.rumah.push({ x, z, r });
    });
    // jeti
    const mPapan = D.bahan('papan', 1, 6);
    const jeti = new T.Mesh(new T.BoxGeometry(2.2, 0.15, 24), mPapan); jeti.rotation.y = PI / 2; jeti.position.set(50, -0.15, 0); scene.add(jeti);
    for (let i = 0; i < 6; i++) { const t = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 2.2), D.bahan('#2b1e12')); t.position.set(40 + i * 4, -0.9, i % 2 ? 1 : -1); scene.add(t); }
    // hutan bakau di utara kampung
    const bakau = [];
    for (let i = 0; i < 60; i++) bakau.push({ x: 14 + R() * 28, z: -32 - R() * 30, s: 0.35 + R() * 0.2 });
    for (let i = 0; i < 40; i++) bakau.push({ x: 14 + R() * 28, z: 32 + R() * 30, s: 0.35 + R() * 0.2 });
    D.binaPokok(scene, bakau, 'getah', false);
    [[34, -12], [36, 4], [33, 20], [38, -22], [16, -12], [15, 12]].forEach(([x, z]) => D.binaKelapa(scene, x, z, R));
    const nRumput = kualiti === 'tinggi' ? 6000 : kualiti === 'sederhana' ? 2400 : 0;
    if (nRumput) {
      const kotakRumah = G.kotak.slice();
      D.binaRumput(scene, nRumput, (x, z) => {
        if (x > 30 || x < -70 || Math.abs(z) > 50 || Math.abs(z) < 2.8) return false;
        for (const k of kotakRumah) if (x > k.x0 - 0.5 && x < k.x1 + 0.5 && z > k.z0 - 0.5 && z < k.z1 + 0.5) return false;
        return true;
      }, D.rawakBenih(77));
    }
    if (kualiti !== 'rendah' && D.binaKabusTanah) G.kabusTanah = D.binaKabusTanah(scene, { x: -10, z: 0, w: 140, d: 110 });

    // asap dari kampung selepas serangan udara
    G.kepulan = [];
    [[27, -12], [26, 10], [33, 1]].forEach(([x, z], j) => {
      for (let i = 0; i < 4; i++) {
        const sp = new T.Sprite(new T.SpriteMaterial({ map: tx.asap, color: 0x3a3632, transparent: true, opacity: 0, depthWrite: false }));
        sp.position.set(x + i * 1.5, 4 + i * 7, z + i); sp.scale.set(8 + i * 5, 8 + i * 5, 1); scene.add(sp); G.kepulan.push({ sp, asal: sp.position.clone(), i: i + j });
      }
    });

    // kenderaan, jet dan bot
    G.kenderaan = binaKenderaan(scene);
    G.kotakKenderaan = { x0: -48, x1: -40, y0: 0, y1: 2.6, z0: -1.5, z1: 1.5 };
    // peluru: badan, turet dan empat gandar, diukur dari tengah kenderaan (a hingga b) dan bergerak bersamanya
    G.kotakKenderaan.peluru = [[-3.3, 4, 0.7, 2, 1.3], [-1.2, 0.4, 2, 2.6, 0.7], [-2.9, -1.9, 0, 0.7, 1.5], [-1.3, -0.3, 0, 0.7, 1.5], [0.3, 1.3, 0, 0.7, 1.5], [1.9, 2.9, 0, 0.7, 1.5]].map(([a, b, y0, y1, t]) => ({ a, b, x0: a - 44, x1: b - 44, y0, y1, z0: -t, z1: t }));
    G.kotak.push(G.kotakKenderaan);
    G.jet = [binaJet(scene), binaJet(scene)];
    G.bot = [0, 1].map(i => { const b = D.binaSampan(scene, 140 + i * 12, -1.3, -8 + i * 16, PI / 2, 7); return b; });
    G.posisi = {
      pinggir: { x: 13, z: 0, label: 'Pinggir kampung' },
      pantai: { x: 30, z: 0, label: 'Pantai' }
    };
    G.periksa = [{ x: 24, z: -11.6 }, { x: 23, z: 1.6 }, { x: 30, z: 10.6 }];

    const P = (l, sx, sz, j) => A.setPerlindungan(l, sx, sz, R, j || ['balak', 'tunggul', 'tong']);
    G.perlindungan = {
      ladangUtara: P([[-14, -17], [-6, -18], [2, -17], [9, -16], [-20, -15]], -4, 0, ['tunggul', 'balak']),
      ladangUtaraDekat: P([[-12, -9], [-3, -10], [5, -9]], -4, 0, ['tunggul', 'balak']),
      ladangSelatan: P([[-14, 17], [-6, 18], [2, 17], [9, 16], [-20, 15]], -4, 0, ['tunggul', 'balak']),
      ladangSelatanDekat: P([[-12, 9], [-3, 10], [5, 9]], -4, 0, ['tunggul', 'balak']),
      kampung: P([[27, -10], [33, -2], [27, 4], [33, 10], [26, 16], [28, -20]], 12, 0, ['tong', 'balak']),
      kampungDekat: P([[19, -8], [18, 4], [19, 12]], 12, 0, ['tong', 'balak']),
      pantai: P([[39, -14], [39, -4], [39, 6], [38, 15]], 28, 0, ['balak', 'tong']),
      pantaiDekat: P([[34, -9], [35, 3], [34, 9]], 28, 0, ['balak', 'tong']),
      bakau: P([[20, -27], [27, -28], [33, -27]], 24, -8, ['tunggul', 'balak'])
    };
    G.titikMuncul = {
      utara: () => ({ x: -18 + R() * 30, z: -31 }),
      selatan: () => ({ x: -18 + R() * 30, z: 31 }),
      timur: () => ({ x: 34 + R() * 4, z: -16 + R() * 32 }),
      pantai: () => ({ x: 41, z: -16 + R() * 32 }),
      bakau: () => ({ x: 18 + R() * 16, z: -31 })
    };
    G.pelita = [];
  }

  function binaCahaya() {}

  function setRakan(senarai) { G.rakan.forEach((r, i) => { const t = senarai[i % senarai.length]; r.tuju = { x: t[0], z: t[1] }; }); }

  // ---------------- serangan ----------------
  // Senario rekaan. Bilangannya kekal kecil, seperti dahulu.
  const S = binaSerangan({
    kumpulan: { 1: [12], 2: [12], 3: [10], 4: [8] }, serentak: 6, laluan,
    lebih: [[KOMANDER, 'Ada lagi! Isi peluru!']]
  });

  // ---------------- peringkat ----------------
  const PERINGKAT = [
    { // 0: ikut kenderaan perisai, jet lalu
      mula() {
        dialog(KOMANDER, 'Jet sudah buat serangan pertama. Ikut kenderaan perisai dan sapu ladang ini sampai ke kampung.', 5);
        setObjektif('Ikut kenderaan perisai di jalan ladang', { sasaran: { x: G.kenderaan.position.x - 5, z: 2 } });
        G.gelombang = null; G.tembakanJauh = 0; G.masaPeringkat = 0; G.kenderaanBergerak = true;
      },
      kemaskini(dt) {
        G.masaPeringkat += dt;
        if (G.masaPeringkat > 1 && !G.jetLalu) { G.jetLalu = true; G.jet.forEach((j, i) => { j.visible = true; j.position.set(-160 - i * 30, 70 + i * 6, -10 + i * 14); j.rotation.y = PI / 2; }); }
        if (G.masaPeringkat > 4.5 && !G.serangUdara) {
          G.serangUdara = true;
          [[27, -12], [26, 10], [33, 1]].forEach(([x, z], i) => A.tunda(i * 0.5, () => A.letupan(x, 0, z, 0, false)));
          bukaCatatan('pasukan-bersama');
        }
        G.objektif.sasaran = { x: G.kenderaan.position.x - 5, z: 2 };
        if (G.kenderaan.position.x >= -10) seterusnya();
      }
    },
    { // 1: serang hendap di ladang
      mula() {
        G.kenderaanBergerak = false;
        dialog(KOMANDER, 'Tembakan dari celah pokok sawit! Berlindung dan balas tembakan!', 4.5);
        S.mula(['utara', 'selatan'], [MUSUH]);
        G.gelombang.selang = 1.5;
        G.tembakanJauh = 0.3;
        S.pertahankan('Tumpaskan penceroboh di ladang sawit');
      },
      kemaskini(dt) { S.kemaskini(dt); if (gelombangSelesai()) seterusnya(); }
    },
    { // 2: mara ke kampung
      mula() {
        G.tembakanJauh = 0;
        dialog(KOMANDER, 'Penduduk sudah dipindahkan. Mara ke pinggir kampung, perhatikan setiap rumah.', 5);
        setObjektif('Mara ke pinggir kampung', { sasaran: G.posisi.pinggir });
        setRakan([[9, -3], [9, 3], [11, -6], [11, 6]]);
        S.mula(['timur', 'timur', 'bakau'], [MUSUH]);
        G.gelombang.ditahan = true;
      },
      kemaskini(dt) {
        if (G.gelombang.ditahan) {
          if (!pergiKe(G.posisi.pinggir, 3)) return;
          G.gelombang.ditahan = false;
          S.pertahankan('Bersihkan kampung pesisir');
          bukaCatatan('ladang-sawit');
        }
        S.kemaskini(dt);
        if (gelombangSelesai()) seterusnya();
      }
    },
    { // 3: bot di pantai
      mula() {
        dialog('Askar', 'Bot dari laut! Mereka cuba mendarat di pantai! Ambil GPMG dari kenderaan perisai!', 5);
        G.kenderaanTuju = 6; G.kenderaanBergerak = true;
        G.botMula = true;
        S.mula(['pantai'], [MUSUH]);
        G.gelombang.ditahan = true;
        if (G.adaKedua) setObjektif('Halang penceroboh di pantai', { kira: true, sasaran: G.posisi.pantai });
        else setObjektif('Ambil GPMG dari kenderaan perisai', { sasaran: { x: 4, z: 2.4 } });
      },
      kemaskini(dt) {
        if (!G.adaKedua && !G.objektif.sasaran) G.objektif.sasaran = { x: G.kenderaan.position.x - 2, z: 2.4 };
        if (G.adaKedua && !G.objektif.kira) setObjektif('Halang penceroboh di pantai', { kira: true, sasaran: G.posisi.pantai });
        if (G.objektif.kira && G.objektif.sasaran && pergiKe(G.posisi.pantai, 8)) G.objektif.sasaran = null;
        if (G.gelombang.ditahan && G.botSampai) G.gelombang.ditahan = false;
        if (!G.gelombang.ditahan) S.kemaskini(dt);
        if (gelombangSelesai()) seterusnya();
      }
    },
    { // 4: periksa rumah
      mula() {
        dialog(KOMANDER, 'Periksa tiga rumah terakhir. Ada yang mungkin masih bersembunyi di bakau.', 5);
        G.diperiksa = 0; G.periksa.forEach(p => p.siap = false);
        S.mula(['bakau', 'timur'], [MUSUH]);
        G.gelombang.selang = 4;
        setObjektif('Periksa rumah kampung (0/3)', { sasaran: G.periksa[0] });
        setRakan([[20, -2], [21, 8], [18, -10], [26, 0]]);
      },
      kemaskini(dt) {
        for (const p of G.periksa) if (!p.siap && pergiKe(p, 2.4)) { p.siap = true; G.diperiksa++; window.Bunyi.klik('isi'); dialog('', 'Rumah ' + G.diperiksa + ' selamat.', 2); }
        const lagi = G.periksa.find(p => !p.siap);
        setHUD('objektifTeks', 'Periksa rumah kampung (' + G.diperiksa + '/3)' + (G.gelombang.tumpas < G.gelombang.jumlah ? ' · penceroboh ' + G.gelombang.tumpas + '/' + G.gelombang.jumlah : ''));
        G.objektif.sasaran = lagi || null;
        S.kemaskini(dt);
        if (!lagi && gelombangSelesai()) seterusnya();
      }
    },
    { // 5: penamat
      mula() {
        G.gelombang = null; G.pemain.kebal = 12;
        G.musuh.forEach(m => { if (m.keadaan !== 'mati' && m.keadaan !== 'hilang') { m.keadaan = 'undur'; if (m.sasaran) m.sasaran.diambil = null; } });
        dialog(KOMANDER, 'Kawasan ini selamat. Pasukan polis akan ambil alih. Kerja yang baik, semua.', 6);
        setObjektif('Kampung pesisir selamat');
        bukaCatatan('esscom');
        G.masaAkhir = 8;
      },
      kemaskini(dt) { G.masaAkhir -= dt; if (G.masaAkhir <= 0) menang(); }
    }
  ];

  function ulang() {
    const p = G.peringkat <= 1 ? { x: G.kenderaan.position.x - 5, z: 2 } : (G.peringkat === 2 ? { x: 6, z: 2 } : { x: 18, z: 2 });
    G.pemain.x = p.x; G.pemain.z = p.z; G.yaw = -PI / 2;
    PERINGKAT[G.peringkat].mula();
  }

  const TITIK_JELAJAH = [
    { id: 'lahad-datu', x: -40, z: 3 },
    { id: 'op-daulat', x: -28, z: -3 },
    { id: 'pasukan-bersama', x: -16, z: 3 },
    { id: 'senjata-2013', x: -6, z: -3 },
    { id: 'ladang-sawit', x: -10, z: 12 },
    { id: 'tuntutan-sulu', x: 12, z: -6 },
    { id: 'detik-hitam', x: 20, z: 0 },
    { id: 'korban-2013', x: 26, z: -2 },
    { id: 'jiran-2013', x: 36, z: 0 },
    { id: 'esscom', x: 36, z: 12 }
  ];

  function rakan() {
    binaRakan('atm2013', -46, -2.6, 0, KOMANDER);
    binaRakan('atm2013', -50, 3, 0, 'Askar');
    binaRakan('atm2013', -52, -3, 0, 'Askar');
    binaRakan('atm2013', -49, 6, 0, 'Komando Polis');
  }
  function zon() {
    const SENJATA = A.SENJATA;
    G.zon.push({ get x() { return G.kenderaan.position.x - 2; }, z: 2.4, r: 2.6, label: 'Ambil GPMG', aktif: () => !G.adaKedua && !G.jelajah && G.peringkat >= 3, lakukan: () => {
      G.adaKedua = true; window.Bunyi.klik('isi');
      tukarSenjata('gpmg'); bukaCatatan('senjata-2013');
      dialog('', 'Tekan Q / TUKAR untuk bertukar antara M4 dan GPMG.', 4);
    } });
    G.zon.push({ get x() { return G.kenderaan.position.x - 2; }, z: -2.4, r: 2.6, label: 'Ambil peluru', aktif: () => !G.jelajah && (G.peluru.m4.simpanan < SENJATA.m4.simpanan || (G.adaKedua && G.peluru.gpmg.simpanan < SENJATA.gpmg.simpanan)), lakukan: () => {
      G.peluru.m4.simpanan = SENJATA.m4.simpanan; G.peluru.gpmg.simpanan = SENJATA.gpmg.simpanan; window.Bunyi.klik('isi');
      dialog('', 'Peluru diisi penuh.', 2);
    } });
    if (!G.jelajah) A.dokumen([
      { id: 'lahad-datu', x: -20, z: -3.2, label: 'Baca taklimat operasi' },
      { id: 'detik-hitam', x: 16, z: -3, label: 'Baca laporan polis' },
      { id: 'tuntutan-sulu', x: 21, z: 10.5, label: 'Kutip risalah' }
    ]);
  }

  function laluan(arah) {
    if (arah === 'utara') return ['ladangUtara', 'ladangUtaraDekat'];
    if (arah === 'selatan') return ['ladangSelatan', 'ladangSelatanDekat'];
    if (arah === 'timur') return ['kampung', 'kampungDekat'];
    if (arah === 'pantai') return ['pantai', 'pantaiDekat'];
    if (arah === 'bakau') return ['bakau', 'kampungDekat'];
    return ['ladangUtara'];
  }
  function undur(m) {
    if (m.arah === 'pantai' || m.arah === 'timur') return { x: 46, z: m.z };
    if (m.arah === 'selatan') return { x: m.x, z: 40 };
    return { x: m.x, z: -40 };
  }

  function kemaskini(dt) {
    S.gerak(dt);
    // kenderaan perisai
    const k = G.kenderaan;
    if (G.kenderaanBergerak && !G.jelajah) {
      const sasar = G.kenderaanTuju !== undefined ? G.kenderaanTuju : -10;
      if (k.position.x < sasar) { k.position.x = Math.min(sasar, k.position.x + dt * 2.4); k.position.y = Math.sin(G.masa * 10) * 0.015; }
    }
    Object.assign(G.kotakKenderaan, { x0: k.position.x - 3.6, x1: k.position.x + 3.6, z0: -1.5, z1: 1.5 });
    for (const b of G.kotakKenderaan.peluru) { b.x0 = k.position.x + b.a; b.x1 = k.position.x + b.b; }
    // jet
    if (G.jetLalu) G.jet.forEach(j => { if (j.visible) { j.position.x += dt * 120; if (j.position.x > 260) j.visible = false; } });
    // asap kampung
    if (G.serangUdara || G.jelajah) G.kepulan.forEach(c => {
      c.sp.material.opacity = Math.min(0.55, c.sp.material.opacity + dt * 0.1);
      c.sp.position.y = c.asal.y + Math.sin(G.masa * 0.2 + c.i) * 0.6; c.sp.material.rotation = G.masa * 0.02 * (c.i % 2 ? 1 : -1);
    });
    // bot penceroboh
    if (G.botMula && !G.botSampai) {
      let sampai = true;
      G.bot.forEach(b => { if (b.position.x > 46) { b.position.x -= dt * 9; sampai = false; } b.position.y = -1.3 + Math.sin(G.masa * 3 + b.position.z) * 0.05; });
      if (sampai) { G.botSampai = true; dialog('Askar', 'Mereka sudah mendarat!', 2.5); }
    }
  }

  const misiData = {
    id: 'fajar-pesisir', kempen: 'daulat',
    senjata: ['m4', 'gpmg'], musuh: MUSUH, senjataNPC: 'moden',
    bunyiMusuh: ['moden', 'moden', 'raifel'], bunyiRakan: 'moden',
    pemainMula: { x: -50, z: 1.2, yaw: -PI / 2 }, jelajahMula: { x: -53, z: 3.5, yaw: -PI / 2 },
    catatanMula: ['lahad-datu', 'op-daulat'], catatanAkhir: 'korban-2013', muzik: 'tegang',
    teksJelajah: 'Teroka kawasan operasi', sasaranMusuh: { x: -4, z: 0 }, pusat: { x: -4, z: 0 },
    tembakanJauh: { x: 0, z: 0, sudut0: 0, julat: PI * 2, sasaranZ: 0 },
    warnaLengan: 0x5a6248,
    suasana: {
      malam: { kabut: '#a6a898', atas: '#7a90a8', ufuk: '#e6b88a', hemiL: '#c4ccd6', hemiT: '#4a4630', hemi: 1.0, bulan: '#ffd6a0', bulanI: 1.4, tumpat: 0.008 },
      subuh: { kabut: '#b8b8a8', atas: '#6e94c0', ufuk: '#f0d0a0', hemiL: '#d0dae6', hemiT: '#52503a', hemi: 1.1, bulan: '#fff0d0', bulanI: 1.8, tumpat: 0.006 },
      petang: { kabut: '#c0b8a0', atas: '#5a86b4', ufuk: '#f2c27c', hemiL: '#c8d4e6', hemiT: '#5a4a30', hemi: 1.05, bulan: '#ffdca8', bulanI: 1.6, tumpat: 0.006 }
    },
    siang: true,
    bunyiSuasana: { ombak: true, cengkerik: false },
    pasang(api) {
      A = api; G = api.G; S.pasang(api);
      ({ setObjektif, dialog, gelombangSelesai, seterusnya, bukaCatatan, pergiKe, setHUD, menang, binaRakan, tukarSenjata } = api);
    },
    binaPeta, binaCahaya, rakan, zon, ulang, laluan, kemaskini, undur: (m) => S.dalamHad(undur(m)),
    serangan: S.jumlah, rakanMengenai: S.rakanMengenai, pengubahTepat: S.pengubahTepat,
    peringkat: PERINGKAT, jelajah: TITIK_JELAJAH
  };
  return misiData;
})();
