// Perang Sejarah Malaysia - misi "Pertahanan Bukit Chandu" (Perang Dunia Kedua, 14 Februari 1942).
// Puncak bukit dengan parit karung pasir dan banglo; cerun turun ke gudang Alexandra, terusan minyak dan pelabuhan.
// Salinan web/js/misi/pd2.js dengan serangan berkumpulan (../serangan.js). ?asal=1 menggunakan misi asal.
'use strict';
import { binaSerangan } from '../serangan.js';

if (new URLSearchParams(location.search).get('asal') !== '1') window.MISI['bukit-chandu'] = (function () {
  const T = THREE, D = window.Dunia, PI = Math.PI;
  const hadkan = (v, a, b) => v < a ? a : (v > b ? b : v);
  let A = null, G = null;
  let setObjektif, dialog, gelombangSelesai, seterusnya, bukaCatatan, pergiKe, setHUD, menang, binaRakan, tukarSenjata;
  const ADNAN = 'Leftenan Adnan';
  const BAWAH = -14; // aras tanah di kaki bukit

  // ---------------- peta ----------------
  function binaPeta() {
    const scene = G.scene, kualiti = G.kualiti, bayang = kualiti === 'tinggi';
    const R = D.rawakBenih(1942);
    G.kotak = [];
    G.had = { x0: -31, x1: 31, z0: -31, z1: 31 };
    // puncak (bulat), cerun dan tanah rendah
    const mPuncak = D.bahan('tanah', 30, 30); mPuncak.color.setRGB(0.9, 0.95, 0.8);
    const puncak = new T.Mesh(new T.CircleGeometry(36, 48), mPuncak); puncak.rotation.x = -PI / 2; puncak.receiveShadow = bayang; scene.add(puncak);
    const mCerun = D.bahan('tanah', 40, 4); mCerun.color.setRGB(0.8, 0.85, 0.65); mCerun.side = T.DoubleSide;
    const cerun = new T.Mesh(new T.CylinderGeometry(36, 70, -BAWAH, 48, 4, true), mCerun); cerun.position.y = BAWAH / 2; scene.add(cerun);
    const mRendah = D.bahan('tanah', 60, 60); mRendah.color.setRGB(0.75, 0.8, 0.62);
    const rendah = new T.Mesh(new T.RingGeometry(69.5, 420, 48), mRendah); rendah.rotation.x = -PI / 2; rendah.position.y = BAWAH; scene.add(rendah);
    // laut (pelabuhan Singapura) di selatan
    G.air = D.binaAir(scene, -500, 500, -600, -150, BAWAH - 0.6);
    // jalan di puncak dari barat
    const mJalan = D.bahan('laterit', 12, 1); mJalan.transparent = true; mJalan.opacity = 0.85; mJalan.depthWrite = false;
    const jalan = new T.Mesh(new T.PlaneGeometry(36, 3), mJalan); jalan.rotation.x = -PI / 2; jalan.position.set(-18, 0.02, 2); scene.add(jalan);
    // banglo di puncak bukit
    const banglo = D.binaRumah(scene, { x: 6, z: 12, w: 12, d: 8, tinggiLantai: 1.4, tinggiDinding: 2.8, bumbung: 'zink', serambi: true, bayang, cahayaDalam: 0xb07a3a });
    banglo.group.traverse(m => { if (m.isMesh && m.material.color && !m.material.isMeshBasicMaterial && m.material.map) m.material.color.setRGB(1.25, 1.22, 1.15); });
    G.kotak.push(banglo.kotak); G.banglo = banglo;
    // parit karung pasir
    const k1 = D.binaKubuPasir(scene, 0, -9, 4.2, 0.2, PI - 0.2, bayang);
    const k2 = D.binaKubuPasir(scene, -13, 1, 3.6, PI * 0.55, PI * 1.45, bayang);
    const k3 = D.binaKubuPasir(scene, 13, -2, 3.6, -PI * 0.45, PI * 0.45, bayang);
    const k4 = D.binaKubuPasir(scene, 4, -5.5, 1.6, 0, PI * 2 - 0.6, bayang); // lubang mesingan
    G.kotak.push(...k1, ...k2, ...k3, ...k4);
    // pagar dawai berduri di pinggir (tiang dan garis)
    const mDawai = new T.LineBasicMaterial({ color: 0x2a2a2a, transparent: true, opacity: 0.7 });
    const titik = [];
    for (let i = 0; i < 40; i++) {
      const a0 = i / 40 * PI * 2, a1 = (i + 1) / 40 * PI * 2, r = 26;
      if (Math.abs(Math.sin(a0) * r - 2) < 2 && Math.cos(a0) < 0) continue; // jalan
      const x0 = Math.cos(a0) * r, z0 = Math.sin(a0) * r, x1 = Math.cos(a1) * r, z1 = Math.sin(a1) * r;
      const t = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 1.2, 5), D.bahan('#3a2e1e')); t.position.set(x0, 0.6, z0); scene.add(t);
      [0.35, 0.75, 1.1].forEach(y => titik.push(x0, y, z0, x1, y, z1));
    }
    const gd = new T.BufferGeometry(); gd.setAttribute('position', new T.Float32BufferAttribute(titik, 3)); scene.add(new T.LineSegments(gd, mDawai));
    // gudang Alexandra di bawah bukit (utara-timur) dan bandar di kejauhan
    const mGudang = D.bahan('zink', 6, 1); const mDinding = D.bahan('#8a8070');
    for (let i = 0; i < 7; i++) {
      const x = 40 + i * 22, z = 70 + (i % 3) * 18;
      const g = new T.Mesh(new T.BoxGeometry(18, 7, 12), mDinding); g.position.set(x, BAWAH + 3.5, z); scene.add(g);
      const b = new T.Mesh(new T.CylinderGeometry(6.3, 6.3, 18, 3, 1, true), mGudang); b.rotation.set(0, 0, PI / 2); b.position.set(x, BAWAH + 8, z); b.scale.set(1, 1, 1.15); scene.add(b);
    }
    for (let i = 0; i < 30; i++) {
      const x = -260 + R() * 520, z = 190 + R() * 160, h = 6 + R() * 18;
      const b = new T.Mesh(new T.BoxGeometry(10 + R() * 14, h, 10 + R() * 14), D.bahan(R() < 0.5 ? '#6a645a' : '#7a6e60')); b.position.set(x, BAWAH + h / 2, z); scene.add(b);
    }
    // tangki minyak di kejauhan
    for (let i = 0; i < 5; i++) { const t = new T.Mesh(new T.CylinderGeometry(7, 7, 9, 20), D.bahan('#6e6a62')); t.position.set(-100 + i * 15, BAWAH + 4.5, 98 + (i % 2) * 14); scene.add(t); }
    // pokok di puncak dan cerun
    const hutan = [];
    for (let i = 0; i < (kualiti === 'rendah' ? 40 : 90); i++) {
      const a = R() * PI * 2, r = 29 + R() * 6.5, z = Math.sin(a) * r;
      if (Math.abs(z - 2) < 3.5 && Math.cos(a) < 0) continue; // jalan
      if (z < -8 && R() < 0.8) continue; // cerun selatan terbuka: nampak pelabuhan
      if (z > 12 && Math.abs(Math.cos(a) * r) < 14 && R() < 0.7) continue; // nampak terusan di utara
      hutan.push({ x: Math.cos(a) * r, z, s: 0.5 + R() * 0.4 });
    }
    D.binaPokok(scene, hutan, 'hutan', false);
    const hutanBawah = [];
    for (let i = 0; i < (kualiti === 'rendah' ? 30 : 70); i++) { const a = R() * PI * 2, r = 74 + R() * 60; if (Math.sin(a) * r < -60) continue; hutanBawah.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, s: 0.7 + R() * 0.5 }); }
    const nSebelum = scene.children.length;
    D.binaPokok(scene, hutanBawah, 'hutan', false);
    for (let i = nSebelum; i < scene.children.length; i++) scene.children[i].position.y += BAWAH;
    [[-20, 14], [-8, 20], [18, 18], [20, -14], [-22, -12], [10, -22]].forEach(([x, z]) => D.binaKelapa(scene, x, z, R));
    const semak = [];
    for (let i = 0; i < (kualiti === 'rendah' ? 60 : 160); i++) { const a = R() * PI * 2, r = 16 + R() * 18; semak.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, s: 0.6 + R() * 0.7, r: R() * 6.28 }); }
    D.binaSemak(scene, semak);
    const nRumput = kualiti === 'tinggi' ? 5000 : kualiti === 'sederhana' ? 2000 : 0;
    if (nRumput) {
      const kotakRumah = G.kotak.slice();
      D.binaRumput(scene, nRumput, (x, z) => {
        const r = Math.hypot(x, z); if (r > 34) return false;
        if (z > 0.5 && z < 3.5 && x < -2) return false;
        for (const k of kotakRumah) if (x > k.x0 - 0.5 && x < k.x1 + 0.5 && z > k.z0 - 0.5 && z < k.z1 + 0.5) return false;
        return true;
      }, D.rawakBenih(42));
    }
    if (kualiti !== 'rendah' && D.binaKabusTanah) G.kabusTanah = D.binaKabusTanah(scene, { x: 0, z: 0, w: 120, d: 120 });
    // kepulan asap hitam besar dari tangki minyak dan bandar
    G.kepulan = [];
    const tx = D.binaTekstur();
    [[-95, 105, 1], [-70, 118, 1.2], [45, 150, 1.4], [-20, 170, 1], [110, 140, 1.1], [0, 66, 0.7], [25, 64, 0.6]].forEach(([x, z, s]) => {
      for (let i = 0; i < 4; i++) {
        const sp = new T.Sprite(new T.SpriteMaterial({ map: tx.asap, color: 0x1a1612, transparent: true, opacity: 0.75, depthWrite: false }));
        sp.position.set(x + i * 6 * s, BAWAH + 20 + i * 22 * s, z + i * 3); sp.scale.set(40 * s + i * 14, 40 * s + i * 14, 1); scene.add(sp); G.kepulan.push({ sp, asal: sp.position.clone(), i });
      }
    });
    G.pelita = [];

    G.posisi = {
      depan: { x: 0, z: -7.2, label: 'Parit hadapan' },
      barat: { x: -11.2, z: 1, label: 'Parit barat' },
      bren: { x: 4, z: -5.5, label: 'Lubang mesingan' }
    };
    function peti(x, z) { const m = new T.Mesh(new T.BoxGeometry(0.8, 0.4, 0.45), D.bahan('#3e4a2e')); m.position.set(x, 0.2, z); m.castShadow = bayang; scene.add(m); return m; }
    G.peti = [peti(-2, -6), peti(-10, 3.5), peti(11, 0.5)];
    const bren = new T.Mesh(new T.BoxGeometry(0.06, 0.08, 1.1), D.matWarna(0x2a2c2e, 'logam')); bren.position.set(4, 0.5, -5.5); bren.rotation.y = 0.4; scene.add(bren); G.brenModel = bren;

    const P = (l, sx, sz, j) => A.setPerlindungan(l, sx, sz, R, j || ['balak', 'tunggul', 'tong']);
    G.perlindungan = {
      selatanJauh: P([[-14, -27], [-5, -28], [6, -27.5], [15, -26], [-20, -23], [21, -22]], 0, -9),
      selatanDekat: P([[-8, -18], [0, -19], [9, -18], [-14, -15], [15, -15]], 0, -9, ['balak', 'tunggul']),
      baratJauh: P([[-28, -6], [-28, 8], [-26, -14], [-26, 14]], -13, 1),
      baratDekat: P([[-21, -2], [-21, 6], [-19, -8], [-19, 10]], -13, 1, ['balak', 'tunggul']),
      timur: P([[27, -6], [26, 6], [24, -14]], 13, -2),
      tepiJalan: P([[-22.5, -0.6], [-24.5, -1.2], [-26.5, -0.8], [-28.5, -1.4], [-30, -2.4], [-23.5, 4.6], [-25.5, 5.2], [-27.2, 4.8], [-29.4, 5.4], [-30.3, 3.6], [-24, -4.6], [-26, -4.2], [-24.4, 8.2], [-26.4, 8.6]], -13, 1, ['tiada'])
    };
    G.titikMuncul = {
      selatan: () => { const a = -PI / 2 + (R() - 0.5) * 1.6; return { x: Math.cos(a) * 30.5, z: Math.sin(a) * 30.5 }; },
      barat: () => { const a = PI + (R() - 0.5) * 1.2; return { x: Math.cos(a) * 30.5, z: Math.sin(a) * 30.5 }; },
      timur: () => { const a = (R() - 0.5) * 1.0; return { x: Math.cos(a) * 30.5, z: Math.sin(a) * 30.5 }; }
    };
  }

  function binaCahaya() {
    // terusan minyak terbakar di kaki bukit utara
    A.binaApi({ id: 'terusan', x0: -30, x1: 40, z0: 60, z1: 64, y: 8, yBawah: BAWAH, lampu: { x: 0, y: BAWAH + 6, z: 58, warna: 0xff5a1a, jarak: 90 }, laju: 0.08 });
    A.binaApi({ id: 'banglo', x0: 0.5, x1: 11.5, z0: 9, z1: 15, y: 5, yBawah: 1.4, lampu: { x: 6, y: 5, z: 12, warna: 0xff6a1f, jarak: 26 }, laju: 0.045, bangunan: G.banglo.group, warnaKaca: 0xff7a2a });
  }

  // ---------------- barisan menyamar ----------------
  function binaBarisan() {
    G.barisan = [];
    for (let i = 0; i < S.jumlah[1]; i++) {
      const baris = Math.floor(i / 4), lajur = i % 4;
      const m = A.binaMusuh({ x: -33 - baris * 1.8, z: 0.4 + lajur * 1.1 }, 'barat', 'jepunSamar');
      if (m.sasaran) { m.sasaran.diambil = null; m.sasaran = null; }
      m.keadaan = 'skrip'; m.putar = PI / 2; m.laju = 0.5; m.x = -33 - baris * 1.8; m.z = 0.4 + lajur * 1.1;
      G.barisan.push(m);
    }
  }
  function cetusBarisan() {
    if (G.barisanTerbongkar) return;
    G.barisanTerbongkar = true;
    const set = G.perlindungan.baratDekat.concat(G.perlindungan.baratJauh, G.perlindungan.tepiJalan);
    G.barisan.forEach(m => {
      if (m.keadaan !== 'skrip') return;
      let p = null, dp = 1e9;
      for (const s of set) { if (s.diambil) continue; const d = Math.hypot(s.x - m.x, s.z - m.z); if (d < dp) { dp = d; p = s; } }
      if (!p) p = set[Math.floor(Math.random() * set.length)]; else p.diambil = m;
      m.sasaran = p; m.arah = 'jalan'; m.tahap = 0; m.keadaan = 'mara'; m.masa = 0; m.tembakSeterusnya = 0.8 + Math.random() * 1.5;
    });
    dialog(ADNAN, 'Itu musuh yang menyamar! Tembak!', 3.5);
    S.pertahankan('Tumpaskan barisan musuh yang menyamar');
    bukaCatatan('penyamaran');
  }

  // ---------------- tembakan mortar ----------------
  function kemaskiniMortar(dt) {
    if (!G.mortar || G.jelajah) return;
    G.masaMortar = (G.masaMortar === undefined ? 4 : G.masaMortar) - dt;
    if (G.masaMortar <= 0) {
      G.masaMortar = 4.5 + Math.random() * 4;
      const dekat = Math.random() < 0.45;
      const x = dekat ? hadkan(G.pemain.x + (Math.random() - 0.5) * 9, -24, 24) : -20 + Math.random() * 40;
      const z = dekat ? hadkan(G.pemain.z + (Math.random() - 0.5) * 9, -22, 22) : -20 + Math.random() * 36;
      G.peluruMortar = { x, z, masa: 1.4 };
      window.Bunyi.desing(A.panBunyi(x, z).pan);
    }
    if (G.peluruMortar) {
      G.peluruMortar.masa -= dt;
      if (G.peluruMortar.masa <= 0) {
        const { x, z } = G.peluruMortar; G.peluruMortar = null;
        A.letupan(x, 0, z, 0, false);
        const d = Math.hypot(G.pemain.x - x, G.pemain.z - z);
        if (d < 3.5) A.cederakanPemain(30 * (1 - d / 4.5), x, z);
      }
    }
  }

  // ---------------- serangan ----------------
  // 22 orang dalam barisan yang menyamar mengikut kisah pertempuran itu; yang lain ialah rekaan kami (nota.js).
  const S = binaSerangan({
    kumpulan: { 1: [22], 2: [20, 20], 3: [20, 20], 4: [25, 25] }, laluan,
    lebih: [[ADNAN, 'Lebih ramai lagi sedang mendaki! Isi peluru, cepat!'], ['Askar Melayu', 'Mereka berkumpul semula di kaki bukit! Jimat peluru!']]
  });

  // ---------------- peringkat ----------------
  const PERINGKAT = [
    { // 0: ke parit hadapan
      mula() {
        setObjektif('Pergi ke parit di hadapan', { sasaran: G.posisi.depan });
        dialog(ADNAN, 'Musuh akan datang dari arah Pasir Panjang. Semua ke parit! Kita pertahankan bukit ini!', 5);
        G.gelombang = null; G.tembakanJauh = 0.4;
      },
      kemaskini() { if (pergiKe(G.posisi.depan, 3)) seterusnya(); }
    },
    { // 1: barisan yang menyamar mendaki jalan
      mula() {
        if (!G.barisan) binaBarisan();
        G.barisanTerbongkar = false; G.masaBarisan = 0;
        S.mula(['barat']); Object.assign(G.gelombang, { maks: 0, dimunculkan: G.barisan.length }); // semuanya sudah berada dalam barisan
        G.teksSerangan = 'Tumpaskan barisan musuh yang menyamar';
        dialog(ADNAN, 'Ada barisan askar mendaki jalan dari barat. Jangan tembak dulu! Perhatikan mereka.', 5);
        setObjektif('Perhatikan barisan askar yang mendaki jalan dari barat', { sasaran: G.posisi.barat });
        G.tembakanJauh = 0;
      },
      kemaskini(dt) {
        G.masaBarisan += dt;
        if (!G.barisanTerbongkar) {
          G.barisan.forEach(m => { if (m.keadaan === 'skrip') { m.x = Math.min(m.x + dt * 1.6, -18 - (Math.floor(G.barisan.indexOf(m) / 4)) * 1.8); m.laju = m.x < -18.5 - Math.floor(G.barisan.indexOf(m) / 4) * 1.8 ? 0.45 : 0; } });
          if (G.masaBarisan > 7 && !G.amaranBarisan) { G.amaranBarisan = true; dialog(ADNAN, 'Lihat cara mereka berkawad: barisan empat! Askar British dan India berkawad barisan tiga.', 5); }
          if (G.masaBarisan > 12 || G.barisan.some(m => m.ditembak > 0 || m.keadaan === 'mati')) cetusBarisan();
          return;
        }
        if (gelombangSelesai()) seterusnya();
      }
    },
    { // 2: serangan utama dari selatan, ambil Bren
      mula() {
        dialog(ADNAN, 'Serangan utama dari cerun selatan! Ambil Bren di lubang mesingan!', 5);
        S.mula(['selatan'], ['jepun']); G.tembakanJauh = 0;
        G.gelombang.ditahan = !G.adaKedua;
        if (G.adaKedua) S.pertahankan('Pertahankan cerun selatan');
        else setObjektif('Ambil mesingan Bren di lubang mesingan', { sasaran: G.posisi.bren });
      },
      kemaskini(dt) {
        if (G.gelombang.ditahan) {
          if (!G.adaKedua) return;
          G.gelombang.ditahan = false;
          S.pertahankan('Pertahankan cerun selatan');
          A.tunda(2.5, () => dialog('Askar Melayu', 'Mereka datang beramai-ramai! Tembak dari belakang karung pasir!', 4));
        }
        S.kemaskini(dt);
        if (gelombangSelesai()) seterusnya();
      }
    },
    { // 3: mortar, terusan minyak terbakar
      mula() {
        A.mulaApi('terusan');
        dialog('Askar Melayu', 'Leftenan! Terusan minyak di bawah bukit terbakar! Kita terputus daripada pasukan lain!', 6);
        A.tunda(6.5, () => dialog(ADNAN, 'Kalau begitu, kita bertahan di sini. Ke parit barat!', 4.5));
        G.mortar = true; G.masaMortar = 5;
        bukaCatatan('terusan-minyak');
        S.mula(['barat', 'selatan', 'barat'], ['jepun']); G.tembakanJauh = 0;
        G.gelombang.selang = 9;
        S.pertahankan('Pertahankan parit barat', { sasaran: G.posisi.barat });
      },
      kemaskini(dt) {
        if (G.objektif.sasaran && pergiKe(G.posisi.barat, 3)) G.objektif.sasaran = null;
        S.kemaskini(dt);
        if (gelombangSelesai()) seterusnya();
      }
    },
    { // 4: pertahanan terakhir
      mula() {
        dialog(ADNAN, 'Peluru semakin berkurang. Jangan berundur! Biar putih tulang, jangan putih mata!', 6);
        S.mula(['selatan', 'barat', 'timur', 'selatan'], ['jepun']); G.tembakanJauh = 0;
        G.gelombang.selang = 3;
        S.mulaFajar();
        A.tunda(20, () => { A.mulaApi('banglo'); dialog('Askar Melayu', 'Banglo terbakar! Terus menembak!', 3.5); bukaCatatan('rejimen-askar-melayu'); });
        S.pertahankan('Pertahanan terakhir Bukit Chandu');
      },
      kemaskini(dt) {
        G.subuh = S.fajar(dt); // asap minyak semakin tebal
        S.kemaskini(dt);
        if (gelombangSelesai()) seterusnya();
      }
    },
    { // 5: penamat
      mula() {
        G.gelombang = null; G.mortar = false; G.pemain.kebal = 12;
        G.musuh.forEach(m => { if (m.keadaan !== 'mati' && m.keadaan !== 'hilang') { m.keadaan = 'undur'; if (m.sasaran) m.sasaran.diambil = null; } });
        dialog(ADNAN, 'Kompeni C sudah memberikan segalanya. Mereka akan ingat bahawa kita tidak berundur.', 7);
        setObjektif('Kompeni C bertahan hingga ke akhirnya');
        bukaCatatan('adnan-saidi');
        G.masaAkhir = 9;
      },
      kemaskini(dt) {
        G.masaAkhir -= dt;
        if (G.masaAkhir <= 0) menang();
      }
    }
  ];

  function ulang() {
    const pos = G.peringkat <= 2 ? G.posisi.depan : G.posisi.barat;
    G.pemain.x = pos.x + (G.peringkat <= 2 ? 0 : 1.2); G.pemain.z = pos.z + (G.peringkat <= 2 ? 1.2 : 0); G.yaw = G.peringkat <= 2 ? 0 : PI / 2;
    G.peluruMortar = null;
    if (G.peringkat === 1) { (G.barisan || []).forEach(m => { G.scene.remove(m.o.g); }); G.barisan = null; G.amaranBarisan = false; }
    PERINGKAT[G.peringkat].mula();
  }

  const TITIK_JELAJAH = [
    { id: 'serangan-jepun', x: 0, z: -4 },
    { id: 'bukit-chandu', x: -2.2, z: 12 },
    { id: 'adnan-saidi', x: -3, z: -7.5 },
    { id: 'rejimen-askar-melayu', x: -10, z: 4 },
    { id: 'penyamaran', x: -22, z: 2 },
    { id: 'terusan-minyak', x: -5, z: 24 },
    { id: 'senjata-1942', x: 4, z: -3.6 },
    { id: 'tentera-jepun', x: 0, z: -22 },
    { id: 'kota-bharu', x: 18, z: -16 },
    { id: 'force-z', x: -18, z: -18 },
    { id: 'kampar', x: 22, z: 6 },
    { id: 'slim-river', x: -16, z: 16 }
  ];

  function rakan() {
    binaRakan('askarMelayu', -2.4, -7.4, 0, ADNAN);
    binaRakan('askarMelayu', 2.6, -7.6, 0, 'Askar Melayu');
    binaRakan('askarMelayu', -12, -1.8, 0, 'Askar Melayu');
    binaRakan('askarMelayu', -12, 3.8, 0, 'Askar Melayu');
    binaRakan('askarMelayu', 12, -4.4, 0, 'Askar Melayu');
    binaRakan('askarMelayu', 12.4, 0.6, 0, 'Askar Melayu');
  }
  function zon() {
    const SENJATA = A.SENJATA;
    G.zon.push({ x: G.posisi.bren.x, z: G.posisi.bren.z, r: 2.2, label: 'Ambil mesingan Bren', aktif: () => !G.adaKedua && !G.jelajah && G.peringkat >= 2, lakukan: () => {
      G.adaKedua = true; G.scene.remove(G.brenModel); window.Bunyi.klik('isi');
      tukarSenjata('bren'); bukaCatatan('senjata-1942');
      dialog('', 'Tekan Q / TUKAR untuk bertukar antara Lee-Enfield dan Bren.', 4);
    } });
    G.peti.forEach(p => {
      G.zon.push({ x: p.position.x, z: p.position.z, r: 2.0, label: 'Ambil peluru', aktif: () => !G.jelajah && (G.peluru.raifel.simpanan < SENJATA.raifel.simpanan || (G.adaKedua && G.peluru.bren.simpanan < SENJATA.bren.simpanan)), lakukan: () => {
        G.peluru.raifel.simpanan = SENJATA.raifel.simpanan; G.peluru.bren.simpanan = SENJATA.bren.simpanan; window.Bunyi.klik('isi');
        dialog('', 'Peluru diisi penuh.', 2);
      } });
    });
    if (!G.jelajah) A.dokumen([
      { id: 'kampar', x: -4.5, z: -5.2, label: 'Baca laporan dari Kampar' },
      { id: 'slim-river', x: -9.6, z: 6.2, label: 'Kutip surat khabar lama' },
      { id: 'tentera-jepun', x: 9.4, z: -3.6, label: 'Kutip risalah musuh' }
    ]);
  }

  function laluan(arah) {
    if (arah === 'selatan') return ['selatanJauh', 'selatanDekat'];
    if (arah === 'barat') return ['baratJauh', 'baratDekat'];
    if (arah === 'timur') return ['timur'];
    if (arah === 'jalan') return ['tepiJalan', 'baratDekat', 'baratJauh']; // barisan yang menyamar: longkang di kiri dan kanan jalan
    return ['selatanJauh'];
  }
  function undur(m) { const a = Math.atan2(m.z, m.x); return { x: Math.cos(a) * 31, z: Math.sin(a) * 31 }; }

  function kemaskini(dt) {
    S.gerak(dt);
    kemaskiniMortar(dt);
    if (G.kepulan) G.kepulan.forEach(k => { k.sp.position.y = k.asal.y + Math.sin(G.masa * 0.1 + k.i) * 2; k.sp.material.rotation = G.masa * 0.01 * (k.i % 2 ? 1 : -1); });
  }

  const misiData = {
    id: 'bukit-chandu', kempen: 'pd2',
    senjata: ['raifel', 'bren'], musuh: 'jepun', senjataNPC: 'moden',
    bunyiMusuh: ['raifel', 'raifel', 'mesingan'], bunyiRakan: 'raifel',
    pemainMula: { x: 4, z: 6, yaw: 0 }, jelajahMula: { x: -14, z: 2, yaw: -PI / 2 },
    catatanMula: ['serangan-jepun', 'bukit-chandu'], catatanAkhir: 'adnan-saidi', muzik: 'tegang',
    teksJelajah: 'Teroka Bukit Chandu', sasaranMusuh: { x: 0, z: -6 }, pusat: { x: 0, z: 0 },
    warnaLengan: 0x8a7a50,
    suasana: {
      malam: { kabut: '#8a8272', atas: '#6a7480', ufuk: '#c49a6a', hemiL: '#b4b0a0', hemiT: '#3a3424', hemi: 0.95, bulan: '#ffd8a8', bulanI: 1.1, tumpat: 0.009 },
      subuh: { kabut: '#5e4a3a', atas: '#3e3a3a', ufuk: '#a0643a', hemiL: '#8a7a68', hemiT: '#2a2218', hemi: 0.8, bulan: '#ffb070', bulanI: 0.8, tumpat: 0.012 },
      petang: { kabut: '#c0a888', atas: '#5a86b4', ufuk: '#f2c27c', hemiL: '#c8d4e6', hemiT: '#5a4a30', hemi: 1.05, bulan: '#ffdca8', bulanI: 1.6, tumpat: 0.006 }
    },
    siang: true,
    bunyiSuasana: { cengkerik: false },
    pasang(api) {
      A = api; G = api.G; S.pasang(api); G.misiData = misiData;
      misiData.tembakanJauh = { x: 0, z: 0, sudut0: PI * 1.05, julat: PI * 0.9, sasaranZ: -6 };
      ({ setObjektif, dialog, gelombangSelesai, seterusnya, bukaCatatan, pergiKe, setHUD, menang, binaRakan, tukarSenjata } = api);
    },
    binaPeta, binaCahaya, rakan, zon, ulang, laluan, kemaskini, undur: (m) => S.dalamHad(undur(m)),
    serangan: S.jumlah, rakanMengenai: S.rakanMengenai, pengubahTepat: S.pengubahTepat,
    peringkat: PERINGKAT, jelajah: TITIK_JELAJAH
  };
  return misiData;
})();
