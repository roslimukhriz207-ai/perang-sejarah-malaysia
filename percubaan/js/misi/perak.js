// Perang Sejarah Malaysia - misi "Benteng Pasir Salak" (Perang Perak, November 1875).
// Kubu tanah Dato' Maharaja Lela di tebing Sungai Perak: pagar kayu, parit beranjau buluh, lantaka, sawah di timur.
// Salinan web/js/misi/perak.js dengan serangan berkumpulan (../serangan.js). ?asal=1 menggunakan misi asal.
'use strict';
import { binaSerangan } from '../serangan.js';

if (new URLSearchParams(location.search).get('asal') !== '1') window.MISI['pasir-salak'] = (function () {
  const T = THREE, D = window.Dunia, PI = Math.PI;
  const hadkan = (v, a, b) => v < a ? a : (v > b ? b : v);
  let A = null, G = null;
  let setObjektif, dialog, gelombangSelesai, seterusnya, bukaCatatan, pergiKe, setHUD, menang, binaRakan, tukarSenjata;
  const DML = 'Dato\u2019 Maharaja Lela';
  const _v = new T.Vector3();

  // ---------------- peta ----------------
  function binaPeta() {
    const scene = G.scene, kualiti = G.kualiti, bayang = kualiti === 'tinggi';
    const R = D.rawakBenih(1875);
    G.kotak = [];
    G.had = { x0: -25.5, x1: 62, z0: -46, z1: 46 };

    function satah(x0, x1, z0, z1, warna, ulang, y, jenis) {
      const m = D.bahan(jenis || 'tanah', ulang, ulang * (z1 - z0) / (x1 - x0)); if (warna) m.color.setRGB(warna[0], warna[1], warna[2]);
      const p = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), m);
      p.rotation.x = -PI / 2; p.position.set((x0 + x1) / 2, y || 0, (z0 + z1) / 2); p.receiveShadow = bayang; scene.add(p); return p;
    }
    satah(-26, 220, -220, 220, [0.95, 1.0, 0.85], 60);
    // Sungai Perak di barat
    G.air = D.binaAir(scene, -300, -25.8, -300, 300, -1.05);
    const mTebing = D.bahan('tanah', 1, 60); mTebing.color.setRGB(0.55, 0.45, 0.32);
    // tebing seberang sungai dengan hutan
    satah(-420, -150, -300, 300, [0.85, 0.95, 0.75], 40, 0.2);
    const seberang = []; const Rs = D.rawakBenih(88);
    for (let i = 0; i < (kualiti === 'rendah' ? 50 : 110); i++) seberang.push({ x: -158 - Rs() * 60, z: (Rs() - 0.5) * 360, s: 0.8 + Rs() * 0.5 });
    D.binaPokok(scene, seberang, 'hutan', false);
    const dinding = new T.Mesh(new T.PlaneGeometry(600, 1.2), mTebing); dinding.rotation.y = PI / 2; dinding.position.set(-25.9, -0.55, 0); scene.add(dinding);
    // sawah padi di timur: tanah hijau, batas dan rumput tinggi
    satah(22, 70, -34, 34, [0.8, 1.15, 0.55], 18, 0.01);
    const mBatas = D.bahan('tanah', 8, 1); mBatas.color.setRGB(0.7, 0.62, 0.45);
    for (let x = 22; x <= 70; x += 8) { const b = new T.Mesh(new T.BoxGeometry(0.6, 0.22, 68), mBatas); b.position.set(x, 0.1, 0); scene.add(b); }
    for (let z = -34; z <= 34; z += 11.3) { const b = new T.Mesh(new T.BoxGeometry(48, 0.22, 0.6), mBatas); b.position.set(46, 0.1, z); scene.add(b); }
    // laluan laterit ke kubu
    const mJalan = D.bahan('laterit', 12, 1); mJalan.transparent = true; mJalan.opacity = 0.85; mJalan.depthWrite = false;
    const jalan = new T.Mesh(new T.PlaneGeometry(40, 2.8), mJalan); jalan.rotation.x = -PI / 2; jalan.position.set(36, 0.025, 0); scene.add(jalan);

    // kubu: benteng tanah, pagar kayu rendah, pintu di timur dan barat
    const X0 = -14, X1 = 14, Z0 = -10, Z1 = 10, PINTU = 1.4;
    const pagar = (ax, az, bx, bz) => G.kotak.push(...D.binaPagarKayu(scene, ax, az, bx, bz, 0.95, bayang));
    pagar(X0, Z0, X1, Z0); pagar(X0, Z1, X1, Z1);
    pagar(X0, Z0, X0, -PINTU); pagar(X0, PINTU, X0, Z1);
    pagar(X1, Z0, X1, -PINTU); pagar(X1, PINTU, X1, Z1);
    // benteng tanah di luar pagar
    const mTanahB = D.bahan('tanah', 10, 1); mTanahB.color.setRGB(0.62, 0.48, 0.32);
    // keratan benteng: trapezium landai, ditarik sepanjang sisi
    const bentuk = new T.Shape(); bentuk.moveTo(-1.1, 0); bentuk.lineTo(-0.35, 0.55); bentuk.lineTo(0.35, 0.55); bentuk.lineTo(1.1, 0); bentuk.lineTo(-1.1, 0);
    [[0, Z0 - 1.0, 30, 0], [0, Z1 + 1.0, 30, 0], [X0 - 1.0, -5.7, 8.6, 1], [X0 - 1.0, 5.7, 8.6, 1], [X1 + 1.0, -5.7, 8.6, 1], [X1 + 1.0, 5.7, 8.6, 1]].forEach(([x, z, panjang, tegak]) => {
      const g = new T.ExtrudeGeometry(bentuk, { depth: panjang, bevelEnabled: false }); g.translate(0, 0, -panjang / 2);
      const b = new T.Mesh(g, mTanahB); b.position.set(x, 0, z); if (!tegak) b.rotation.y = PI / 2; b.receiveShadow = bayang; scene.add(b);
    });
    // parit beranjau buluh di sekeliling kubu
    const mParit = D.bahan('#1c140c');
    [[0, Z0 - 3.2, 34, 2.2], [0, Z1 + 3.2, 34, 2.2], [X0 - 3.2, 0, 2.2, 20], [X1 + 3.2, -6.5, 2.2, 7], [X1 + 3.2, 6.5, 2.2, 7]].forEach(([x, z, w, d]) => {
      const p = new T.Mesh(new T.PlaneGeometry(w, d), mParit); p.rotation.x = -PI / 2; p.position.set(x, 0.012, z); scene.add(p);
      D.binaRanjau(scene, x - w / 2, x + w / 2, z - d / 2, z + d / 2, Math.round(w * d * (kualiti === 'rendah' ? 0.5 : 1.1)), R, true);
    });
    // lantaka di pagar barat
    G.lela = [D.binaLela(scene, X0 + 0.4, -5, -PI / 2), D.binaLela(scene, X0 + 0.4, 5, -PI / 2)];
    G.lela.forEach(l => G.kotak.push(l.kotak));
    // rumah Dato' Maharaja Lela dan balai di dalam kubu
    G.rumahDML = D.binaRumah(scene, { x: 4, z: 4.5, w: 8, d: 5.5, tinggiLantai: 1.7, tinggiDinding: 2.4, bumbung: 'atap', serambi: false, bayang, cahayaDalam: 0xa86a2a });
    G.kotak.push(G.rumahDML.kotak);
    const balai = D.binaRumah(scene, { x: -5, z: 5, w: 5, d: 4, tinggiLantai: 1.2, tinggiDinding: 2.2, bumbung: 'atap', serambi: false, bayang });
    G.kotak.push(balai.kotak); G.balaiKubu = balai;
    D.binaPanji(scene, 0, -6, 6, 0xd8b020);
    // kampung di luar kubu
    [[-16, 26, 7, 6], [16, 30, 6, 5, 0.1], [2, 36, 7, 6, -0.05], [-18, -24, 7, 6], [6, -28, 6, 6, 0.1], [20, -22, 6, 5]].forEach(([x, z, w, d, p]) => {
      const r = D.binaRumah(scene, { x, z, w, d, tinggiLantai: 1.6, tinggiDinding: 2.3, bumbung: 'atap', serambi: false, bayang, putar: p || 0 });
      G.kotak.push(r.kotak);
    });
    // perahu tertambat
    [[-28, 6, 0.05], [-29, -8, -0.03], [-28.5, 30, 0.02]].forEach(([x, z, p]) => D.binaSampan(scene, x, -1.32, z, p, 6));
    // pokok: kelapa di kampung, dusun dan hutan bukit di kejauhan
    [[-22, 14], [-20, -14], [-10, 20], [10, 18], [-6, -20], [12, -18], [20, 12], [20, -12], [-24, 34], [28, 36], [-12, -34]].forEach(([x, z]) => D.binaKelapa(scene, x, z, R));
    const hutan = [];
    for (let i = 0; i < (kualiti === 'rendah' ? 110 : 220); i++) {
      const zon = R(); let x, z;
      if (zon < 0.45) { x = 72 + R() * 80; z = (R() - 0.5) * 200; }
      else if (zon < 0.7) { x = -20 + R() * 90; z = 48 + R() * 60; }
      else { x = -20 + R() * 90; z = -48 - R() * 60; }
      hutan.push({ x, z, s: 0.7 + R() * 0.6 });
    }
    // bukit di kejauhan (Bukit Gantang dan banjaran)
    const mBukit = D.bahan('#26331f');
    [[180, 60, 60, 30], [200, -80, 80, 38], [150, -10, 50, 22], [160, 150, 70, 34]].forEach(([x, z, r, h]) => { const b = new T.Mesh(new T.ConeGeometry(r, h, 10), mBukit); b.position.set(x, h / 2 - 2, z); scene.add(b); });
    D.binaPokok(scene, hutan, 'hutan', false);
    const semak = [];
    for (let i = 0; i < (kualiti === 'rendah' ? 70 : 180); i++) { const x = -24 + R() * 44, z = (R() - 0.5) * 90; if (Math.abs(x) < 19 && Math.abs(z) < 15) continue; semak.push({ x, z, s: 0.6 + R() * 0.7, r: R() * 6.28 }); }
    D.binaSemak(scene, semak);
    if (kualiti !== 'rendah' && D.binaKabusTanah) G.kabusTanah = D.binaKabusTanah(scene, { x: 10, z: 0, w: 140, d: 110 });
    const nPadi = kualiti === 'tinggi' ? 7000 : kualiti === 'sederhana' ? 2800 : 0;
    if (nPadi) D.binaRumput(scene, nPadi, (x, z) => x > 22.5 && x < 69 && Math.abs(z) < 33.5 && Math.abs(z) > 1.6, D.rawakBenih(19));
    const nRumput = kualiti === 'tinggi' ? 2500 : kualiti === 'sederhana' ? 1000 : 0;
    if (nRumput) D.binaRumput(scene, nRumput, (x, z) => x < 20 && x > -24 && !(Math.abs(x) < 19 && Math.abs(z) < 15) && Math.abs(z) < 44, D.rawakBenih(21));

    // pelita
    G.pelita = [];
    const tx = D.binaTekstur();
    function obor(x, z, tinggi) {
      const t = new T.Mesh(new T.CylinderGeometry(0.05, 0.07, tinggi, 6), D.bahan('#2a1e12')); t.position.set(x, tinggi / 2, z); scene.add(t);
      const ml = new T.MeshBasicMaterial({ color: 0xffa040 }); ml.color.setRGB(6, 2.6, 0.7); D.tandaLinear(ml);
      const l = new T.Mesh(new T.ConeGeometry(0.1, 0.34, 7), ml); l.position.set(x, tinggi + 0.25, z); scene.add(l);
      const s = new T.Sprite(new T.SpriteMaterial({ map: tx.cahaya, color: 0xff9a3a, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6 }));
      s.position.set(x, tinggi + 0.25, z); s.scale.set(2.2, 2.2, 1); scene.add(s);
      G.pelita.push({ x, y: tinggi + 0.25, z, sprite: s, lampu: l });
    }
    obor(-12.5, -2.2, 2.2); obor(12.5, 2.2, 2.2); obor(-1, 8.6, 2.2); obor(1, -8.6, 2.2);

    G.posisi = {
      barat: { x: -12.3, z: 0, label: 'Benteng barat' },
      timur: { x: 12.3, z: 0, label: 'Benteng timur' },
      lela1: { x: -12.8, z: -5 }, lela2: { x: -12.8, z: 5 }
    };
    function peti(x, z, warna) {
      const m = new T.Mesh(new T.BoxGeometry(0.9, 0.5, 0.55), D.bahan(warna || '#4a3420')); m.position.set(x, 0.25, z); m.castShadow = bayang; scene.add(m); return m;
    }
    G.peti = [peti(-11.5, -7.5), peti(11.5, 7.5), peti(-11.5, 7.5)];
    G.petiSnider = peti(6.5, -6.8, '#2e3a2a');
    const sn = new T.Mesh(new T.BoxGeometry(0.06, 0.06, 1.2), D.matWarna(0x5a3a20)); sn.position.set(6.5, 0.56, -6.8); sn.rotation.y = 0.3; scene.add(sn); G.sniderModel = sn;

    const P = (l, sx, sz, j) => A.setPerlindungan(l, sx, sz, R, j || ['balak', 'tunggul', 'balak', 'kereta']);
    G.perlindungan = {
      sungaiJauh: P([[-23.5, -22], [-24, -12], [-23.5, 12], [-24, 22], [-21, -30], [-21, 30]], -14, 0),
      sungaiDekat: P([[-19.6, -7], [-19.8, 3], [-19.6, 9], [-20, -12.5]], -14, 0, ['balak', 'tunggul']),
      timurJauh: P([[42, -14], [44, -4], [42, 8], [46, 16], [38, 2.5]], 14, 0),
      timurDekat: P([[24.5, -8], [24.5, 5], [22.5, -2.5], [26, 11]], 14, 0, ['balak', 'tunggul']),
      utara: P([[-4, 24], [7, 23], [0, 30]], 0, 10, ['balak', 'tunggul'])
    };
    G.titikMuncul = {
      sungai: () => { const s = R() < 0.5 ? -1 : 1; return { x: -25, z: s * (16 + R() * 14) }; },
      timur: () => ({ x: 61, z: -22 + R() * 44 }),
      utara: () => ({ x: -10 + R() * 30, z: 45 })
    };
  }

  function binaCahaya() {
    A.binaApi({ id: 'balai', x0: -7.5, x1: -2.5, z0: 3, z1: 7, y: 4, yBawah: 1, lampu: { x: -5, y: 4, z: 5, warna: 0xff6a1f, jarak: 24 }, laju: 0.05, bangunan: G.balaiKubu.group, warnaKaca: 0xff7a2a });
  }

  // ---------------- perahu British ----------------
  function binaPerahu() {
    G.perahu = [[-36, 95], [-34, -105], [-37, 130]].map(([x, z], i) => {
      const s = new T.Group();
      s.add(D.binaSampan(null, 0, 0, 0, 0, 8));
      for (let k = 0; k < 4; k++) {
        const o = D.binaOrang(k % 2 ? 'british2' : 'british', { senjata: k === 3, bayang: false, perahu: [i, k] });
        o.g.position.set(k % 2 ? 0.25 : -0.25, 0.15, -2.2 + k * 1.4); o.pinggul.position.y = 0.55; s.add(o.g);
        if (k < 3) { o.tanganK.bahu.rotation.x = -1.0; o.tanganN.bahu.rotation.x = -1.0; }
      }
      s.rotation.y = z > 0 ? PI : 0;
      s.position.set(x, -1.15, z); G.scene.add(s); D.linearkan(s);
      return { s, x, z, arah: z > 0 ? -1 : 1, rosak: false, sampai: false, tenggelam: 0 };
    });
  }
  function tembakLela(l) {
    l.sejuk = 2.5;
    window.Bunyi.klik('sumbu');
    A.tunda(0.14, () => {
      l.muncung.getWorldPosition(_v);
      A.lepasZarah(G.zApi, _v.x, _v.y, _v.z, -3, 0.5, 0, 0.25, 1, 0.7, 0.3);
      for (let i = 0; i < 8; i++) A.lepasZarah(G.zAsap, _v.x - i * 0.4, _v.y, _v.z, -1.5 - Math.random(), 0.4 + Math.random() * 0.4, (Math.random() - 0.5) * 0.8, 4 + Math.random() * 2, 0.62, 0.6, 0.56, 1);
      const b = A.panBunyi(_v.x, _v.z); window.Bunyi.tembakan('meriam', 0, b.pan);
      G.kejutan = 0.3; l.sentak = 0.4;
      let sasaran = null, dd = 1e9;
      for (const p of G.perahu) if (!p.rosak && !p.sampai) { const d = Math.abs(p.z - l.g.position.z); if (d < dd) { dd = d; sasaran = p; } }
      if (!sasaran) return;
      A.tunda(0.45, () => {
        sasaran.rosak = true;
        A.letupan(sasaran.x, -0.6, sasaran.z, 0, true);
        for (let i = 0; i < 30; i++) A.lepasZarah(G.zDebu, sasaran.x + (Math.random() - 0.5) * 3, -0.8, sasaran.z + (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 3, 4 + Math.random() * 5, (Math.random() - 0.5) * 3, 1.4, 0.62, 0.6, 0.5, 2);
        G.lelaKena++;
        setObjektif('Tembak lantaka ke arah perahu British (' + G.lelaKena + '/2)', { sasaran: G.objektif.sasaran });
        if (G.lelaKena === 1) dialog(DML, 'Kena! Isi lantaka itu semula!', 3.5);
      });
    });
  }

  // tembakan meriam gunung & roket ke dalam kubu
  function kemaskiniBedilan(dt) {
    if (!G.bedil || G.jelajah) return;
    G.masaBedil = (G.masaBedil === undefined ? 4 : G.masaBedil) - dt;
    if (G.masaBedil <= 0) {
      G.masaBedil = 5 + Math.random() * 4;
      // kadang-kadang dekat pemain supaya pemain perlu bergerak
      const dekat = Math.random() < 0.45;
      const x = dekat ? hadkan(G.pemain.x + (Math.random() - 0.5) * 9, -12.5, 12.5) : -12 + Math.random() * 24;
      const z = dekat ? hadkan(G.pemain.z + (Math.random() - 0.5) * 9, -8.5, 8.5) : -8 + Math.random() * 16;
      G.peluruBedil = { x, z, masa: 1.3 };
      window.Bunyi.desing(A.panBunyi(x, z).pan);
    }
    if (G.peluruBedil) {
      G.peluruBedil.masa -= dt;
      if (G.peluruBedil.masa <= 0) {
        const { x, z } = G.peluruBedil; G.peluruBedil = null;
        A.letupan(x, 0, z, 0, false);
        const d = Math.hypot(G.pemain.x - x, G.pemain.z - z);
        if (d < 3.5) A.cederakanPemain(32 * (1 - d / 4.5), x, z);
      }
    }
  }

  // ---------------- serangan ----------------
  // Kira-kira 110 orang dalam pasukan pertama yang menyerang Pasir Salak. Pecahannya ialah rekaan kami (nota.js).
  const S = binaSerangan({
    kumpulan: { 2: [15, 15], 3: [18, 18], 4: [20, 20] }, laluan,
    lebih: [[DML, 'Mereka berkumpul semula! Isi ubat bedil, cepat!'], ['Pahlawan Perak', 'Satu pasukan lagi sedang datang! Jangan membazir peluru!']]
  });

  // ---------------- peringkat ----------------
  const PERINGKAT = [
    { // 0: ke benteng barat
      mula() {
        setObjektif('Pergi ke benteng barat menghadap sungai', { sasaran: G.posisi.barat });
        dialog(DML, 'Askar Inggeris datang dengan perahu di sungai! Semua ke benteng! Jangan biarkan mereka mendarat!', 5);
        G.gelombang = null; G.tembakanJauh = 0.3;
      },
      kemaskini() { if (pergiKe(G.posisi.barat, 3)) seterusnya(); }
    },
    { // 1: lantaka ke arah perahu
      mula() {
        if (!G.perahu) binaPerahu();
        G.lelaKena = G.lelaKena || 0;
        dialog(DML, 'Itu perahu mereka! Tembak lantaka! Halakan ke sungai!', 5);
        setObjektif('Tembak lantaka ke arah perahu British (' + G.lelaKena + '/2)', { sasaran: G.posisi.lela1 });
        G.tembakanJauh = 0.15;
      },
      kemaskini() {
        const tinggal = G.perahu.filter(p => !p.rosak && !p.sampai);
        if (G.lelaKena >= 2 || !tinggal.length) seterusnya();
        else {
          const d1 = Math.hypot(G.pemain.x - G.posisi.lela1.x, G.pemain.z - G.posisi.lela1.z), d2 = Math.hypot(G.pemain.x - G.posisi.lela2.x, G.pemain.z - G.posisi.lela2.z);
          G.objektif.sasaran = d1 < d2 ? G.posisi.lela1 : G.posisi.lela2;
        }
      }
    },
    { // 2: mempertahankan tebing sungai
      mula() {
        dialog(DML, 'Mereka mendarat di tebing! Tembak dari belakang pagar!', 5);
        S.mula(['sungai'], ['british', 'british2']);
        S.pertahankan('Pertahankan benteng barat');
        G.tembakanJauh = 0;
        A.tunda(9, () => { if (G.peringkat !== 2) return; dialog('Pahlawan Perak', 'Mereka tersangkut di parit! Ranjau buluh menahan mereka!', 4); bukaCatatan('kubu-pasir-salak'); });
      },
      kemaskini(dt) { S.kemaskini(dt); if (gelombangSelesai()) seterusnya(); }
    },
    { // 3: tembakan meriam, rampas Snider, ke benteng timur
      mula() {
        bukaCatatan('tentera-british-1875');
        dialog(DML, 'Mereka membedil kubu dengan meriam dan roket! Ada senapang Snider rampasan dalam peti itu. Ambil, kemudian ke benteng timur!', 6.5);
        G.bedil = true; G.masaBedil = 3;
        G.gelombang = null; G.menunggu = true; G.tembakanJauh = 0.5;
        G.misiData.tembakanJauh = { x: 14, z: 0, sudut0: -1.2, julat: 2.4, sasaranZ: 0 };
        if (G.adaKedua) setObjektif('Pergi ke benteng timur', { sasaran: G.posisi.timur });
        else setObjektif('Ambil senapang Snider dari peti rampasan', { sasaran: { x: 6.5, z: -6.8 } });
      },
      kemaskini(dt) {
        if (G.menunggu) {
          if (G.adaKedua && G.objektif.sasaran && G.objektif.sasaran.x === 6.5) setObjektif('Pergi ke benteng timur', { sasaran: G.posisi.timur });
          if (G.adaKedua && pergiKe(G.posisi.timur, 3)) {
            G.menunggu = false; G.tembakanJauh = 0;
            S.mula(['timur', 'timur', 'utara'], ['british', 'british2', 'british']);
            S.pertahankan('Pertahankan benteng timur dari arah sawah');
            A.tunda(3, () => dialog('Pahlawan Perak', 'Mereka merentas sawah! Tembak bila mereka sampai ke batas!', 4));
          }
          return;
        }
        S.kemaskini(dt);
        if (gelombangSelesai()) seterusnya();
      }
    },
    { // 4: hujan monsun, bertahan
      mula() {
        dialog(DML, 'Mereka cuba sekali lagi dari semua arah! Bertahan! Hujan akan memadamkan ubat bedil mereka!', 6);
        S.mula(['timur', 'sungai', 'utara', 'timur'], ['british', 'british2']); G.tembakanJauh = 0;
        G.gelombang.selang = 4;
        S.mulaFajar(); G.hujanSasaran = 1;
        A.tunda(14, () => { A.mulaApi('balai'); dialog('Pahlawan Perak', 'Roket mereka membakar balai!', 3.5); bukaCatatan('senjata-1875'); });
        S.pertahankan('Bertahan sehingga serangan pertama berundur');
      },
      kemaskini(dt) {
        G.subuh = S.fajar(dt) * 0.9; // langit semakin gelap dengan hujan
        S.kemaskini(dt);
        if (gelombangSelesai()) seterusnya();
      }
    },
    { // 5: British berundur
      mula() {
        G.gelombang = null; G.bedil = false;
        G.musuh.forEach(m => { if (m.keadaan !== 'mati' && m.keadaan !== 'hilang') { m.keadaan = 'undur'; if (m.sasaran) m.sasaran.diambil = null; } });
        dialog(DML, 'Mereka berundur! Kubu Pasir Salak masih berdiri!', 6);
        setObjektif('Serangan pertama British berundur');
        bukaCatatan('maharaja-lela');
        G.masaAkhir = 9;
      },
      kemaskini(dt) {
        G.masaAkhir -= dt;
        if (G.masaAkhir <= 0) menang();
      }
    }
  ];

  function ulang() {
    const pos = G.peringkat <= 2 ? G.posisi.barat : G.posisi.timur;
    G.pemain.x = pos.x + (G.peringkat <= 2 ? 1.2 : -1.2); G.pemain.z = pos.z; G.yaw = G.peringkat <= 2 ? PI / 2 : -PI / 2;
    G.peluruBedil = null;
    PERINGKAT[G.peringkat].mula();
    if (G.peringkat === 3 && G.adaKedua) { G.pemain.x = G.posisi.timur.x - 1; }
  }

  const TITIK_JELAJAH = [
    { id: 'perang-perak', x: 0, z: 0 },
    { id: 'kubu-pasir-salak', x: -10, z: -9 },
    { id: 'maharaja-lela', x: 4, z: 0.6 },
    { id: 'perjanjian-pangkor', x: -5, z: 2.2 },
    { id: 'birch', x: -24, z: 4 },
    { id: 'sungai-perak', x: -23, z: -14 },
    { id: 'senjata-1875', x: -12.6, z: 3 },
    { id: 'tentera-british-1875', x: 30, z: 2.6 },
    { id: 'bandar-tua', x: -10, z: 22 },
    { id: 'kota-lama-kanan', x: 10, z: -22 },
    { id: 'tokoh-perak', x: 8, z: 7 }
  ];

  function rakan() {
    binaRakan('perak2:lama', -12.2, -2.4, 0, DML);
    binaRakan('perak:lama', -12.6, 2.4, 0, 'Pahlawan Perak');
    binaRakan('perak:lama', -12.6, -8, 0, 'Pahlawan Perak');
    binaRakan('perak2:lama', -12.6, 8, 0, 'Pahlawan Perak');
    binaRakan('perak:lama', 12.6, -4, 0, 'Pahlawan Perak');
    binaRakan('perak2:lama', 12.6, 4.5, 0, 'Pahlawan Perak');
    binaRakan('perak:lama', -3, 8.8, 0, 'Pahlawan Perak');
  }
  function zon() {
    const SENJATA = A.SENJATA;
    G.lela.forEach((l, i) => {
      const p = i ? G.posisi.lela2 : G.posisi.lela1;
      G.zon.push({ x: p.x, z: p.z, r: 2.2, label: 'Tembak lantaka', aktif: () => G.peringkat === 1 && !G.jelajah && !(l.sejuk > 0), lakukan: () => tembakLela(l) });
    });
    G.zon.push({ x: 6.5, z: -6.8, r: 2.2, label: 'Ambil senapang Snider', aktif: () => !G.adaKedua && !G.jelajah && G.peringkat >= 3, lakukan: () => {
      G.adaKedua = true; G.scene.remove(G.sniderModel); window.Bunyi.klik('isi');
      tukarSenjata('snider'); bukaCatatan('senjata-1875');
      dialog('', 'Tekan Q / TUKAR untuk bertukar antara senapang lantak dan Snider.', 4);
    } });
    G.peti.forEach(p => {
      G.zon.push({ x: p.position.x, z: p.position.z, r: 2.0, label: 'Ambil ubat bedil dan peluru', aktif: () => !G.jelajah && (G.peluru.senapang.simpanan < SENJATA.senapang.simpanan || (G.adaKedua && G.peluru.snider.simpanan < SENJATA.snider.simpanan)), lakukan: () => {
        G.peluru.senapang.simpanan = SENJATA.senapang.simpanan; G.peluru.snider.simpanan = SENJATA.snider.simpanan; window.Bunyi.klik('isi');
        dialog('', 'Ubat bedil dan peluru diisi penuh.', 2);
      } });
    });
    if (!G.jelajah) A.dokumen([
      { id: 'perjanjian-pangkor', x: 1.5, z: 1.4, label: 'Baca salinan Perjanjian Pangkor' },
      { id: 'bandar-tua', x: -9.5, z: -8.8, label: 'Dengar berita dari Bandar Tua' },
      { id: 'tokoh-perak', x: 9.8, z: 8.6, label: 'Baca surat pembesar Perak' }
    ]);
  }

  function laluan(arah) {
    if (arah === 'sungai') return ['sungaiJauh', 'sungaiDekat'];
    if (arah === 'timur') return ['timurJauh', 'timurDekat'];
    if (arah === 'utara') return ['utara'];
    return ['timurJauh'];
  }
  function undur(m) { return m.arah === 'sungai' ? { x: -25, z: m.z } : (m.arah === 'utara' ? { x: m.x, z: 46 } : { x: 62, z: m.z }); }

  function kemaskini(dt) {
    S.gerak(dt);
    if (G.perahu) G.perahu.forEach((p, i) => {
      if (p.rosak) { p.tenggelam = Math.min(1, p.tenggelam + dt * 0.25); p.s.position.y = -1.15 - p.tenggelam * 1.2; p.s.rotation.z = p.tenggelam * 0.5; return; }
      if (!p.sampai && G.peringkat >= 1) { p.z += p.arah * dt * 4.5; if (Math.abs(p.z) <= 18) { p.z = p.arah > 0 ? -18 : 18; p.sampai = true; } }
      p.s.position.set(p.x, -1.15 + Math.sin(G.masa * 1.3 + i) * 0.05, p.z);
    });
    if (G.lela) G.lela.forEach(l => { if (l.sejuk > 0) l.sejuk -= dt; if (l.sentak > 0) { l.sentak = Math.max(0, l.sentak - dt); l.kepala.position.z = -l.sentak * 0.4; } });
    kemaskiniBedilan(dt);
    if (G.hujanSasaran !== undefined) G.hujan = Math.min(G.hujanSasaran, (G.hujan || 0) + dt * 0.05);
  }

  const misiData = {
    id: 'pasir-salak', kempen: 'perak',
    senjata: ['senapang', 'snider'], musuh: 'british', senjataNPC: 'moden', asapNPC: true,
    bunyiMusuh: ['raifel'], bunyiRakan: 'istinggar',
    pemainMula: { x: 2, z: -1, yaw: -PI / 2 }, jelajahMula: { x: 28, z: 0, yaw: -PI / 2 },
    catatanMula: ['perang-perak'], catatanAkhir: 'birch', muzik: 'gendang',
    teksJelajah: 'Teroka Pasir Salak', sasaranMusuh: { x: 0, z: 0 }, pusat: { x: 0, z: 0 },
    warnaLengan: 0x34442a,
    suasana: {
      malam: { kabut: '#7d8486', atas: '#5c6a78', ufuk: '#b4aa98', hemiL: '#a8b0b8', hemiT: '#3a3a2a', hemi: 0.9, bulan: '#d8d4c4', bulanI: 0.9, tumpat: 0.011 },
      subuh: { kabut: '#4c5458', atas: '#2e3640', ufuk: '#6e7278', hemiL: '#7c8690', hemiT: '#2a2a22', hemi: 0.75, bulan: '#a8aab0', bulanI: 0.5, tumpat: 0.017 },
      petang: { kabut: '#c0a888', atas: '#5a86b4', ufuk: '#f2c27c', hemiL: '#c8d4e6', hemiT: '#5a4a30', hemi: 1.05, bulan: '#ffdca8', bulanI: 1.6, tumpat: 0.0085 }
    },
    siang: true,
    bunyiSuasana: { sungai: true, cengkerik: false },
    pasang(api) {
      A = api; G = api.G; S.pasang(api); G.misiData = misiData;
      misiData.tembakanJauh = { x: -14, z: 0, sudut0: PI * 0.6, julat: PI * 0.8, sasaranZ: 0 };
      ({ setObjektif, dialog, gelombangSelesai, seterusnya, bukaCatatan, pergiKe, setHUD, menang, binaRakan, tukarSenjata } = api);
    },
    binaPeta, binaCahaya, rakan, zon, ulang, laluan, kemaskini, undur: (m) => S.dalamHad(undur(m)),
    serangan: S.jumlah, rakanMengenai: S.rakanMengenai, pengubahTepat: S.pengubahTepat,
    peringkat: PERINGKAT, jelajah: TITIK_JELAJAH
  };
  return misiData;
})();
