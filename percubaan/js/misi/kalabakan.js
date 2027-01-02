// Perang Sejarah Malaysia - misi "Malam Berapi Kalabakan" (Konfrontasi, 29 Disember 1963).
// Kem 3 RAMD di kawasan pembalakan, bukit di utara, balai polis di timur, Sungai Kalabakan di selatan.
// Salinan web/js/misi/kalabakan.js dengan serangan berkumpulan (../serangan.js). ?asal=1 menggunakan misi asal.
'use strict';
import { binaSerangan } from '../serangan.js';

if (new URLSearchParams(location.search).get('asal') !== '1') window.MISI['kalabakan'] = (function () {
  const T = THREE, D = window.Dunia, PI = Math.PI;
  const hadkan = (v, a, b) => v < a ? a : (v > b ? b : v);
  let A = null, G = null;
  let setObjektif, dialog, gelombangSelesai, seterusnya, bukaCatatan, pergiKe, setHUD, menang, binaRakan, tukarSenjata;
  const SARJAN = 'Sarjan';
  const MUSUH = 'penceroboh1963';

  // ---------------- peta ----------------
  function binaPeta() {
    const scene = G.scene, kualiti = G.kualiti, bayang = kualiti === 'tinggi';
    const R = D.rawakBenih(1963);
    const tx = D.binaTekstur();
    G.kotak = [];
    G.had = { x0: -40, x1: 48, z0: -30, z1: 32 };

    // tanah dengan tompok rumput dan tanah terdedah (kawasan pembalakan)
    const mTanah = D.bahan('tanah', 70, 70);
    const geoTanah = new T.PlaneGeometry(320, 320, 64, 64);
    {
      const pos = geoTanah.attributes.position, warna = new Float32Array(pos.count * 3), Rv = D.rawakBenih(63);
      const tompok = []; for (let i = 0; i < 40; i++) tompok.push([(Rv() - 0.5) * 320, (Rv() - 0.5) * 320, 10 + Rv() * 30, Rv()]);
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i);
        let h = 0.5; tompok.forEach(t => { const d = Math.hypot(x - t[0], y - t[1]); if (d < t[2]) h += (t[3] - 0.5) * (1 - d / t[2]); });
        if (Math.hypot(x - 4, y) < 36) h -= 0.25; // kem: lebih banyak tanah terdedah
        h = hadkan(h, 0, 1);
        warna[i * 3] = 0.6 + h * 0.2; warna[i * 3 + 1] = 0.58 + h * 0.32; warna[i * 3 + 2] = 0.44 + h * 0.14;
      }
      geoTanah.setAttribute('color', new T.BufferAttribute(warna, 3));
    }
    mTanah.vertexColors = true;
    const tanah = new T.Mesh(geoTanah, mTanah); tanah.rotation.x = -PI / 2; tanah.receiveShadow = bayang; scene.add(tanah);
    // bukit di utara (tempat kumpulan pertama menembak)
    const mBukit = D.bahan('tanah', 24, 10); mBukit.color.setRGB(0.3, 0.4, 0.24);
    const bukit = new T.Mesh(new T.SphereGeometry(40, 48, 24, 0, PI * 2, 0, PI / 2), mBukit);
    bukit.scale.set(1.9, 0.42, 0.75); bukit.position.set(0, -1, -66); scene.add(bukit);
    // sungai Kalabakan di selatan
    const tebing = new T.Mesh(new T.PlaneGeometry(320, 5), D.bahan('tanah', 60, 1)); tebing.material.color.setRGB(0.35, 0.3, 0.22);
    tebing.rotation.x = -PI / 2 + 0.25; tebing.position.set(0, -0.6, 41); scene.add(tebing);
    G.air = D.binaAir(scene, -160, 160, 43, 75, -1.05);
    const seberang = new T.Mesh(new T.PlaneGeometry(320, 100), D.bahan('tanah', 60, 20)); seberang.material.color.setRGB(0.3, 0.36, 0.24);
    seberang.rotation.x = -PI / 2; seberang.position.set(0, -0.1, 124); scene.add(seberang);
    // jalan balak dari barat dan ke balai polis
    const mJalan = D.bahan('laterit', 16, 1); mJalan.transparent = true; mJalan.opacity = 0.85; mJalan.depthWrite = false;
    const jalan = new T.Mesh(new T.PlaneGeometry(120, 4), mJalan); jalan.rotation.x = -PI / 2; jalan.position.set(-38, 0.02, 18); scene.add(jalan);
    const jalan2 = new T.Mesh(new T.PlaneGeometry(40, 3), mJalan.clone()); jalan2.rotation.x = -PI / 2; jalan2.position.set(14, 0.02, 18); scene.add(jalan2);
    const jalan3 = new T.Mesh(new T.PlaneGeometry(3, 22), mJalan.clone()); jalan3.rotation.x = -PI / 2; jalan3.position.set(34, 0.02, 8); scene.add(jalan3);
    const mPadang = D.bahan('laterit', 6, 6); mPadang.transparent = true; mPadang.opacity = 0.5; mPadang.depthWrite = false;
    const padang = new T.Mesh(new T.CircleGeometry(12, 30), mPadang); padang.rotation.x = -PI / 2; padang.position.set(0, 0.015, -2); scene.add(padang);

    // berek kem 3 RAMD (menghadap padang kawad di utara)
    const berekA = D.binaRumah(scene, { x: -14, z: 9, w: 11, d: 5, tinggiLantai: 0.9, tinggiDinding: 2.4, bumbung: 'atap', serambi: false, bayang, cahayaDalam: 0xb07a3a, putar: PI });
    const berekB = D.binaRumah(scene, { x: 1, z: 11, w: 11, d: 5, tinggiLantai: 0.9, tinggiDinding: 2.4, bumbung: 'atap', serambi: false, bayang, cahayaDalam: 0xb07a3a, putar: PI });
    const stor = D.binaRumah(scene, { x: 15, z: 9, w: 8, d: 5, tinggiLantai: 0.6, tinggiDinding: 2.4, bumbung: 'zink', serambi: false, bayang, putar: PI });
    const balai = D.binaRumah(scene, { x: 35, z: 1, w: 9, d: 6, tinggiLantai: 1.0, tinggiDinding: 2.6, bumbung: 'zink', serambi: true, bayang, cahayaDalam: 0xd08a3a });
    G.kotak.push(berekA.kotak, berekB.kotak, stor.kotak, balai.kotak);
    G.berekA = berekA; G.berekB = berekB; G.balai = balai;
    // tiang bendera
    const tiang = new T.Mesh(new T.CylinderGeometry(0.05, 0.06, 8, 8), D.bahan('#cfcfcf')); tiang.position.set(0, 4, -2); scene.add(tiang);

    // kubu karung pasir
    G.posisi = {
      utara: { x: 0, z: -12.4, label: 'Kubu utara' },
      barat: { x: -18.6, z: -7, label: 'Kubu barat' },
      balai: { x: 29, z: -6.4, label: 'Kubu balai polis' }
    };
    const k1 = D.binaKubuPasir(scene, 0, -14, 2.8, PI + 0.15, PI * 2 - 0.15, bayang);
    const k2 = D.binaKubuPasir(scene, -20, -8, 2.6, PI * 0.6, PI * 1.6, bayang);
    const k3 = D.binaKubuPasir(scene, 30, -8, 2.6, -PI * 0.75, PI * 0.15, bayang);
    G.kotak.push(...k1, ...k2, ...k3);
    function peti(x, z, warna) { const m = new T.Mesh(new T.BoxGeometry(0.9, 0.42, 0.5), D.bahan(warna || '#3e4a2e')); m.position.set(x, 0.21, z); m.castShadow = bayang; scene.add(m); return m; }
    G.peti = [peti(-2.2, -11.2), peti(-17.6, -5.4), peti(27.4, -5.2)];
    const bren = new T.Mesh(new T.BoxGeometry(0.06, 0.08, 1.15), D.matWarna(0x24262a, 'logam')); bren.position.set(31, 0.95, -7.2); bren.rotation.y = -0.3; scene.add(bren); G.brenModel = bren;

    // pelita: dua yang pertama di kubu utara boleh dipadamkan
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
    tiangPelita(-4.5, -10.2, 3); tiangPelita(4.5, -10.2, 3); tiangPelita(-14, 5.6, 2.6); tiangPelita(15, 5.6, 2.6); tiangPelita(35, 5.2, 2.6);

    // timbunan balak dan lori balak
    const mBalak = D.bahan('#5a4632'), mHujung = D.bahan('#a88a62');
    function timbunan(x, z, putar, n) {
      const g = new T.Group();
      for (let i = 0; i < n; i++) {
        const lapis = i < 4 ? 0 : (i < 7 ? 1 : 2), j = i < 4 ? i : (i < 7 ? i - 4 : i - 7);
        const r = 0.38 + R() * 0.08;
        const b = new T.Mesh(new T.CylinderGeometry(r, r, 7 + R(), 12), [mBalak, mHujung, mHujung]); b.rotation.z = PI / 2;
        b.position.set(0, r + lapis * 0.7, (j - (lapis === 0 ? 1.5 : lapis === 1 ? 1 : 0.5)) * 0.8); g.add(b);
      }
      g.position.set(x, 0, z); g.rotation.y = putar; scene.add(g);
      const c = Math.abs(Math.cos(putar)) > 0.5;
      // peluru: satu kotak bagi setiap lapis balak yang ada
      const peluru = [[1.6, 0, 0.84], [1.2, 0.84, 1.54], [0.8, 1.54, 2.2]].slice(0, n > 7 ? 3 : n > 4 ? 2 : 1).map(([t, y0, y1]) => ({ x0: x - (c ? 3.6 : t), x1: x + (c ? 3.6 : t), y0, y1, z0: z - (c ? t : 3.6), z1: z + (c ? t : 3.6) }));
      G.kotak.push({ x0: x - (c ? 3.8 : 1.8), x1: x + (c ? 3.8 : 1.8), y0: 0, y1: 2.0, z0: z - (c ? 1.8 : 3.8), z1: z + (c ? 1.8 : 3.8), peluru });
    }
    timbunan(-28, 10, 0, 9); timbunan(22, 22, 0.1, 9); timbunan(-30, -12, PI / 2, 7); timbunan(10, 24, 0, 4);
    { // lori balak
      const g = new T.Group(), mCat = D.matWarna(0x3a4a5a), mHitam = D.matWarna(0x151515);
      const kab = new T.Mesh(new T.BoxGeometry(2.2, 1.8, 1.8), mCat); kab.position.set(0, 1.6, 2.4); g.add(kab);
      const muka = new T.Mesh(new T.BoxGeometry(2.0, 1.0, 1.0), mCat); muka.position.set(0, 1.2, 3.7); g.add(muka);
      const lantai = new T.Mesh(new T.BoxGeometry(2.3, 0.3, 5.5), mHitam); lantai.position.set(0, 0.9, -1.4); g.add(lantai);
      [[-1, 3.2], [1, 3.2], [-1, -2.6], [1, -2.6], [-1, -0.6], [1, -0.6]].forEach(([x, z]) => { const r = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.35, 14), mHitam); r.rotation.z = PI / 2; r.position.set(x * 1.05, 0.5, z); g.add(r); });
      for (let i = 0; i < 3; i++) { const b = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 6, 12), [mBalak, mHujung, mHujung]); b.rotation.x = PI / 2; b.position.set(-0.7 + i * 0.7, 1.45, -1.4); g.add(b); }
      g.position.set(-24, 0, 20); g.rotation.y = PI / 2 + 0.1; scene.add(g);
      // peluru: balak dan lantai, kabin, muka lori dan tiga gandar; ruang di bawah dan di atas balak terbuka
      const peluru = [[-28.4, -22.5, 0.75, 1.85], [-22.5, -20.7, 0.7, 2.5], [-20.7, -19.8, 0.7, 1.7], [-27.05, -26.15, 0, 1], [-25.05, -24.15, 0, 1], [-21.25, -20.35, 0, 1]].map(([x0, x1, y0, y1]) => ({ x0, x1, y0, y1, z0: 18.8, z1: 21.2 }));
      G.kotak.push({ x0: -28.5, x1: -20, y0: 0, y1: 2.5, z0: 18.8, z1: 21.2, peluru });
    }
    // pagar dawai keliling kem
    {
      const titik = [], mTiang = D.bahan('#3a2e1e');
      const bucu = [[-24, -18], [24, -18], [24, 16], [-24, 16]];
      for (let s = 0; s < 4; s++) {
        const [ax, az] = bucu[s], [bx, bz] = bucu[(s + 1) % 4], n = Math.round(Math.hypot(bx - ax, bz - az) / 3);
        for (let i = 0; i < n; i++) {
          const x0 = ax + (bx - ax) * i / n, z0 = az + (bz - az) * i / n, x1 = ax + (bx - ax) * (i + 1) / n, z1 = az + (bz - az) * (i + 1) / n;
          if (s === 3 && z0 > 13 && z0 < 21) continue; // pintu masuk barat
          if (s === 1 && z0 > -12 && z0 < 3) continue; // laluan ke balai polis
          const t = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 1.3, 5), mTiang); t.position.set(x0, 0.65, z0); scene.add(t);
          [0.4, 0.8, 1.2].forEach(y => titik.push(x0, y, z0, x1, y, z1));
        }
      }
      const gd = new T.BufferGeometry(); gd.setAttribute('position', new T.Float32BufferAttribute(titik, 3));
      scene.add(new T.LineSegments(gd, new T.LineBasicMaterial({ color: 0x2a2a2a, transparent: true, opacity: 0.7 })));
    }
    // hutan sekeliling (dibersihkan di sekitar kem)
    const hutan = [];
    for (let i = 0; i < 360; i++) {
      const x = (R() - 0.5) * 240, z = -30 + R() * 72;
      if (x > -48 && x < 56 && z > -32 && z < 40) continue;
      hutan.push({ x, z, s: 0.8 + R() * 0.6 });
    }
    for (let i = 0; i < 80; i++) hutan.push({ x: (R() - 0.5) * 240, z: 80 + R() * 60, s: 0.9 + R() * 0.5 });
    // hutan di atas bukit (ikut bentuk bukit)
    for (let i = 0; i < (kualiti === 'rendah' ? 70 : 150); i++) {
      const x = (R() - 0.5) * 140, z = -38 - R() * 52;
      const u = x / 76, v = (z + 66) / 30, dd = 1 - u * u - v * v;
      if (dd <= 0.02) continue;
      hutan.push({ x, z, y: -1 + 16.8 * Math.sqrt(dd) - 0.6, s: 0.7 + R() * 0.5 });
    }
    if (kualiti === 'rendah') hutan.splice(0, 140);
    D.binaPokok(scene, hutan, 'hutan', false);
    const semak = [];
    for (let i = 0; i < (kualiti === 'rendah' ? 120 : 320); i++) {
      const a = R() * PI * 2, r = 26 + R() * 24, x = 4 + Math.cos(a) * r, z = Math.sin(a) * r * 0.9;
      if (z > 38 || (Math.abs(z - 18) < 3 && x < 0)) continue;
      semak.push({ x, z, s: 0.7 + R() * 0.9, r: R() * 6.28 });
    }
    D.binaSemak(scene, semak);
    [[-22, 26], [26, 28], [40, 14], [-34, 28], [8, 30]].forEach(([x, z]) => D.binaKelapa(scene, x, z, R));
    const nRumput = kualiti === 'tinggi' ? 7000 : kualiti === 'sederhana' ? 2600 : 0;
    if (nRumput) {
      const kotakRumah = G.kotak.slice();
      D.binaRumput(scene, nRumput, (x, z) => {
        if (z > 38 || x < -60 || x > 64 || z < -40) return false;
        if (Math.hypot(x, z + 2) < 13) return false;
        if (Math.abs(z - 18) < 2.5) return false;
        for (const k of kotakRumah) if (x > k.x0 - 0.5 && x < k.x1 + 0.5 && z > k.z0 - 0.5 && z < k.z1 + 0.5) return false;
        return true;
      }, D.rawakBenih(31));
    }
    if (kualiti !== 'rendah' && D.binaKabusTanah) G.kabusTanah = D.binaKabusTanah(scene, { x: 4, z: 0, w: 130, d: 100 });

    // titik perlindungan musuh
    const P = (l, sx, sz, j) => A.setPerlindungan(l, sx, sz, R, j || ['balak', 'tunggul', 'tong']);
    G.perlindungan = {
      utaraJauh: P([[-18, -28], [-8, -29], [2, -28.5], [11, -29], [19, -27.5], [-25, -26]], 0, -13),
      utaraDekat: P([[-12, -21], [-3, -22], [7, -21.5], [15, -20], [-19, -19]], 0, -13, ['balak', 'tunggul']),
      timurJauh: P([[45, -14], [46, -4], [45, 6], [44, 12]], 31, -4),
      timurDekat: P([[39, -17], [40, -10], [41, 8]], 31, -4, ['balak', 'tunggul']),
      barat: P([[-36, -16], [-37, -6], [-35, 2], [-34, -22]], -18, -6)
    };
    G.titikMuncul = {
      utara: () => ({ x: (R() - 0.5) * 40, z: -33 }),
      timur: () => ({ x: 50, z: -18 + R() * 28 }),
      barat: () => ({ x: -41, z: -20 + R() * 22 })
    };

    // kereta perisai bantuan (muncul di akhir)
    G.keretaBantuan = [];
    for (let i = 0; i < 2; i++) {
      const g = new T.Group(), mCat = D.matWarna(0x3e4630), mHitam = D.matWarna(0x161616);
      const badan = new T.Mesh(new T.BoxGeometry(2.0, 1.0, 3.6), mCat); badan.position.y = 1.0; g.add(badan);
      const atas = new T.Mesh(new T.BoxGeometry(1.4, 0.6, 1.6), mCat); atas.position.set(0, 1.8, -0.2); g.add(atas);
      const turet = new T.Mesh(new T.CylinderGeometry(0.45, 0.5, 0.4, 12), mCat); turet.position.set(0, 2.3, -0.2); g.add(turet);
      const laras = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 1.0, 8), mHitam); laras.rotation.x = PI / 2; laras.position.set(0, 2.3, 0.6); g.add(laras);
      [[-1, 1.2], [1, 1.2], [-1, -1.2], [1, -1.2]].forEach(([x, z]) => { const r = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.35, 14), mHitam); r.rotation.z = PI / 2; r.position.set(x * 1.05, 0.5, z); g.add(r); });
      [-0.6, 0.6].forEach(x => {
        const s = new T.Sprite(new T.SpriteMaterial({ map: tx.cahaya, color: 0xfff0c0, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 }));
        s.position.set(x, 1.1, 1.85); s.scale.set(1.6, 1.6, 1); g.add(s);
      });
      g.position.set(-90 - i * 9, 0, 18); g.rotation.y = PI / 2; g.visible = false; scene.add(g);
      G.keretaBantuan.push(g);
    }
  }

  function binaCahaya() {
    A.binaApi({ id: 'berekA', x0: -19.5, x1: -8.5, z0: 6.5, z1: 11.5, y: 4.4, yBawah: 0.9, lampu: { x: -14, y: 5, z: 9, warna: 0xff6a1f, jarak: 34 }, laju: 0.05, bangunan: G.berekA.group, warnaKaca: 0xff7a2a });
    A.binaApi({ id: 'berekB', x0: -4.5, x1: 6.5, z0: 8.5, z1: 13.5, y: 4.4, yBawah: 0.9, lampu: { x: 1, y: 5, z: 11, warna: 0xff7a2a, jarak: 30 }, laju: 0.04, bangunan: G.berekB.group, warnaKaca: 0xff8a3a });
    G.lampuKereta = new T.PointLight(0xfff0c0, 0, 26, 1.6); G.scene.add(G.lampuKereta);
  }

  // ---------------- pelita & ketepatan musuh ----------------
  function padamPelita(i) {
    const p = G.pelita[i]; if (!p || p.padam) return;
    p.padam = true; p.sprite.material.opacity = 0; p.lampu.material.color.setRGB(0.08, 0.06, 0.04);
    if (G.lampu[i]) G.lampu[i].intensity = 0;
    window.Bunyi.klik('isi');
    G.pelitaPadam = (G.pelitaPadam || 0) + 1;
  }
  function pengubahTepat() {
    if (G.peringkat < 1 || G.jelajah) return 1;
    const menyala = (G.pelita[0].padam ? 0 : 1) + (G.pelita[1].padam ? 0 : 1);
    return (1 + menyala * 0.35) * S.pengubahTepat();
  }

  // ---------------- bom tangan musuh ----------------
  function kemaskiniBom(dt) {
    if (!G.bomTangan || G.jelajah) return;
    G.masaBom = (G.masaBom === undefined ? 6 : G.masaBom) - dt;
    if (G.masaBom <= 0) {
      G.masaBom = 7 + Math.random() * 6;
      const x = hadkan(G.pemain.x + (Math.random() - 0.5) * 10, -30, 44), z = hadkan(G.pemain.z + (Math.random() - 0.5) * 10, -26, 28);
      G.bom = { x, z, masa: 1.0 };
    }
    if (G.bom) {
      G.bom.masa -= G.dtBom = dt;
      if (G.bom.masa <= 0) {
        const { x, z } = G.bom; G.bom = null;
        A.letupan(x, 0, z, 0, false);
        const d = Math.hypot(G.pemain.x - x, G.pemain.z - z);
        if (d < 3) A.cederakanPemain(26 * (1 - d / 4), x, z);
      }
    }
  }

  // ---------------- serangan ----------------
  // 128 orang melintasi sempadan dan menyerang Kalabakan. Pecahannya mengikut peringkat ialah rekaan kami (nota.js).
  const S = binaSerangan({
    kumpulan: { 1: [18, 18], 2: [18, 18], 3: [17, 17], 4: [22] }, laluan,
    lebih: [[SARJAN, 'Ada lagi di dalam hutan! Isi peluru sekarang!'], ['Askar', 'Mereka datang lagi! Jimat peluru, tembak bila nampak jelas!']]
  });

  // ---------------- peringkat ----------------
  const PERINGKAT = [
    { // 0: giliran kawal
      mula() {
        setObjektif('Ambil giliran kawal di kubu utara', { sasaran: G.posisi.utara });
        dialog(SARJAN, 'Malam ini sunyi sangat. Pergi ambil giliran kawal di kubu utara, hadap ke bukit.', 5);
        G.gelombang = null; G.tembakanJauh = 0;
      },
      kemaskini() { if (pergiKe(G.posisi.utara, 2.8)) seterusnya(); }
    },
    { // 1: tembakan dari bukit, padam pelita
      mula() {
        dialog(SARJAN, 'Tembakan dari bukit! Kita diserang! Padamkan pelita, kita jadi sasaran!', 5);
        bukaCatatan('ramd3');
        S.mula(['utara'], [MUSUH]);
        G.gelombang.selang = 2; G.teksSerangan = 'Balas tembakan dari arah bukit';
        G.tembakanJauh = 0.6;
        const p = G.pelita.find(x => !x.padam);
        if (p) setObjektif('Padamkan dua pelita di kubu utara', { sasaran: { x: p.x, z: p.z } });
        else setObjektif('Balas tembakan dari arah bukit', { kira: true });
      },
      kemaskini(dt) {
        if (G.objektif.sasaran && G.pelita[0].padam && G.pelita[1].padam) {
          setObjektif('Balas tembakan dari arah bukit', { kira: true });
          dialog(SARJAN, 'Bagus! Sekarang mereka tak nampak kita. Balas tembakan!', 3.5);
        } else if (G.objektif.sasaran && !(G.pelita[0].padam && G.pelita[1].padam)) {
          const p = G.pelita[0].padam ? G.pelita[1] : G.pelita[0];
          G.objektif.sasaran = { x: p.x, z: p.z };
        }
        S.kemaskini(dt);
        if (gelombangSelesai()) seterusnya();
      }
    },
    { // 2: balai polis diserang
      mula() {
        dialog('Askar', 'Balai polis pula diserang dari timur! Pergi bantu mereka di kubu balai!', 5);
        bukaCatatan('balai-kalabakan');
        S.mula(['timur'], [MUSUH]);
        G.gelombang.ditahan = true; G.tembakanJauh = 0.3;
        setObjektif('Pergi ke kubu balai polis', { sasaran: G.posisi.balai });
      },
      kemaskini(dt) {
        if (G.gelombang.ditahan) {
          if (!pergiKe(G.posisi.balai, 4)) return;
          G.gelombang.ditahan = false;
          S.pertahankan('Pertahankan balai polis');
          dialog('Polis', 'Terima kasih! Ada Bren di kubu ini, guna kalau perlu!', 4);
        }
        S.kemaskini(dt);
        if (gelombangSelesai()) seterusnya();
      }
    },
    { // 3: berek terbakar, bom tangan
      mula() {
        A.mulaApi('berekA');
        A.tunda(15, () => A.mulaApi('berekB'));
        dialog(SARJAN, 'Berek terbakar! Mereka baling bom tangan! Kembali ke kubu utara!', 5);
        bukaCatatan('malam-berapi');
        G.bomTangan = true; G.masaBom = 8;
        S.mula(['utara', 'timur', 'utara', 'barat'], [MUSUH]);
        G.gelombang.selang = 6; G.tembakanJauh = 0.3;
        S.pertahankan('Pertahankan kem dari kubu utara', { sasaran: G.posisi.utara });
      },
      kemaskini(dt) {
        if (G.objektif.sasaran && pergiKe(G.posisi.utara, 3)) G.objektif.sasaran = null;
        S.kemaskini(dt);
        if (gelombangSelesai()) seterusnya();
      }
    },
    { // 4: bertahan sehingga bantuan tiba
      mula() {
        dialog(SARJAN, 'Bantuan sedang dalam perjalanan. Kita bertahan sampai mereka tiba!', 5);
        S.mula(['utara', 'timur', 'barat', 'utara'], [MUSUH]);
        G.gelombang.selang = 3; G.tembakanJauh = 0.3;
        S.mulaFajar();
        S.pertahankan('Bertahan sehingga bantuan tiba');
      },
      kemaskini(dt) {
        G.subuh = S.fajar(dt) * 0.25; // kira-kira pukul satu pagi: bulan bergerak sedikit sahaja
        if (G.gelombang.tumpas >= 15 && !G.bantuanTiba) {
          G.bantuanTiba = true; G.keretaBantuan.forEach(k => k.visible = true);
          dialog('Askar', 'Lampu kenderaan di jalan balak! Kereta perisai Rejimen Peninjau!', 4.5);
          bukaCatatan('peninjau');
        }
        S.kemaskini(dt);
        if (gelombangSelesai()) seterusnya();
      }
    },
    { // 5: penamat
      mula() {
        G.gelombang = null; G.bomTangan = false; G.pemain.kebal = 12; G.tembakanJauh = 0;
        G.musuh.forEach(m => { if (m.keadaan !== 'mati' && m.keadaan !== 'hilang') { m.keadaan = 'undur'; if (m.sasaran) m.sasaran.diambil = null; } });
        dialog(SARJAN, 'Mereka berundur. Balai polis tidak jatuh. Kita kehilangan kawan-kawan malam ini.', 7);
        setObjektif('Kem Kalabakan bertahan');
        G.masaAkhir = 9;
      },
      kemaskini(dt) {
        G.masaAkhir -= dt;
        if (G.masaAkhir <= 0) menang();
      }
    }
  ];

  function ulang() {
    const pos = G.peringkat === 2 ? G.posisi.balai : G.posisi.utara;
    G.pemain.x = pos.x; G.pemain.z = pos.z + 1.2; G.yaw = G.peringkat === 2 ? -PI / 4 : 0;
    G.bom = null;
    PERINGKAT[G.peringkat].mula();
  }

  const TITIK_JELAJAH = [
    { id: 'konfrontasi', x: 0, z: -6 },
    { id: 'serangan-kalabakan', x: 0, z: -15.5 },
    { id: 'kalabakan', x: -24, z: 16 },
    { id: 'ramd3', x: -14, z: 5 },
    { id: 'zainol', x: 0, z: -2.6 },
    { id: 'balai-kalabakan', x: 28.6, z: 3 },
    { id: 'peninjau', x: -34, z: 18 },
    { id: 'senjata-1963', x: 29.5, z: -5 },
    { id: 'malam-berapi', x: 1, z: 7 },
    { id: 'long-jawai', x: -20, z: -7 },
    { id: 'plaman-mapu', x: 8, z: -22 },
    { id: 'perdamaian', x: 18, z: 14 }
  ];

  function rakan() {
    binaRakan('ramd1963', -2.6, -12.8, 0, SARJAN);
    binaRakan('ramd1963', 2.8, -12.9, 0, 'Askar');
    binaRakan('ramd1963', -19.6, -5.2, 0, 'Askar');
    binaRakan('ramd1963', -18.4, -9.6, 0, 'Askar');
    binaRakan('polis', 31.6, -5.6, 0, 'Polis');
    binaRakan('polis', 28.2, -8.8, 0, 'Pengawal Kampung');
  }
  function zon() {
    const SENJATA = A.SENJATA;
    G.pelita.slice(0, 2).forEach((p, i) => {
      G.zon.push({ x: p.x, z: p.z, r: 2.0, label: 'Padamkan pelita', aktif: () => !p.padam && !G.jelajah && G.peringkat >= 1, lakukan: () => padamPelita(i) });
    });
    G.zon.push({ x: 30.4, z: -6.6, r: 2.2, label: 'Ambil Bren', aktif: () => !G.adaKedua && !G.jelajah && G.peringkat >= 2, lakukan: () => {
      G.adaKedua = true; G.scene.remove(G.brenModel); window.Bunyi.klik('isi');
      tukarSenjata('bren'); bukaCatatan('senjata-1963');
      dialog('', 'Tekan Q / TUKAR untuk bertukar antara SLR dan Bren.', 4);
    } });
    G.peti.forEach(p => {
      G.zon.push({ x: p.position.x, z: p.position.z, r: 2.0, label: 'Ambil peluru', aktif: () => !G.jelajah && (G.peluru.slr.simpanan < SENJATA.slr.simpanan || (G.adaKedua && G.peluru.bren.simpanan < SENJATA.bren.simpanan)), lakukan: () => {
        G.peluru.slr.simpanan = SENJATA.slr.simpanan; G.peluru.bren.simpanan = SENJATA.bren.simpanan; window.Bunyi.klik('isi');
        dialog('', 'Peluru diisi penuh.', 2);
      } });
    });
    if (!G.jelajah) A.dokumen([
      { id: 'long-jawai', x: -12, z: 5.6, label: 'Baca laporan dari Sarawak' },
      { id: 'kalabakan', x: 13, z: 5.8, label: 'Kutip peta kawasan pembalakan' },
      { id: 'plaman-mapu', x: -21.5, z: -4.8, label: 'Baca surat khabar lama' }
    ]);
  }

  function laluan(arah) {
    if (arah === 'utara') return ['utaraJauh', 'utaraDekat'];
    if (arah === 'timur') return ['timurJauh', 'timurDekat'];
    if (arah === 'barat') return ['barat'];
    return ['utaraJauh'];
  }
  function undur(m) { return m.arah === 'timur' ? { x: 60, z: m.z } : (m.arah === 'barat' ? { x: -55, z: m.z } : { x: m.x, z: -40 }); }

  function kemaskini(dt) {
    S.gerak(dt);
    kemaskiniBom(dt);
    if (G.bantuanTiba) {
      G.keretaBantuan.forEach((k, i) => { k.position.x = Math.min(-30 + i * -8, k.position.x + dt * 9); k.position.y = Math.sin(G.masa * 8 + i) * 0.02; });
      const k0 = G.keretaBantuan[0]; G.lampuKereta.position.set(k0.position.x + 3, 1.5, 18); G.lampuKereta.intensity = 2.5;
    }
  }

  const misiData = {
    id: 'kalabakan', kempen: 'konfrontasi',
    senjata: ['slr', 'bren'], musuh: MUSUH, senjataNPC: 'moden',
    bunyiMusuh: ['raifel', 'mesingan', 'raifel'], bunyiRakan: 'raifel',
    pemainMula: { x: 2, z: 2, yaw: 0 }, jelajahMula: { x: -6, z: 4, yaw: 0.3 },
    catatanMula: ['konfrontasi', 'serangan-kalabakan'], catatanAkhir: 'zainol', muzik: 'tegang',
    teksJelajah: 'Teroka kem Kalabakan', sasaranMusuh: { x: 0, z: -10 }, pusat: { x: 4, z: -2 },
    tembakanJauh: { x: 0, z: -12, sudut0: PI * 1.15, julat: PI * 0.7, sasaranZ: -10 },
    warnaLengan: 0x3f4a30,
    suasana: null, bunyiSuasana: { sungai: true, cengkerik: true },
    pengubahTepat,
    pasang(api) {
      A = api; G = api.G; S.pasang(api);
      ({ setObjektif, dialog, gelombangSelesai, seterusnya, bukaCatatan, pergiKe, setHUD, menang, binaRakan, tukarSenjata } = api);
    },
    binaPeta, binaCahaya, rakan, zon, ulang, laluan, kemaskini, undur: (m) => S.dalamHad(undur(m)),
    serangan: S.jumlah, rakanMengenai: S.rakanMengenai,
    peringkat: PERINGKAT, jelajah: TITIK_JELAJAH
  };
  return misiData;
})();
