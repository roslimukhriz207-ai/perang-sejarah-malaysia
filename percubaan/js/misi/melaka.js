// Perang Sejarah Malaysia - misi "Pertahanan Jambatan Melaka" (Kejatuhan Melaka, 25 Julai 1511).
// Peta kuala Sungai Melaka: pantai Upeh di barat, jambatan kayu, Hilir dengan masjid dan istana di timur.
// Salinan web/js/misi/melaka.js dengan serangan berkumpulan (../serangan.js). ?asal=1 menggunakan misi asal.
'use strict';
import { binaSerangan } from '../serangan.js';

if (new URLSearchParams(location.search).get('asal') !== '1') window.MISI['melaka-1511'] = (function () {
  const T = THREE, D = window.Dunia, PI = Math.PI;
  const hadkan = (v, a, b) => v < a ? a : (v > b ? b : v);
  let A = null, G = null;
  let setObjektif, dialog, gelombangSelesai, seterusnya, bukaCatatan, pergiKe, setHUD, menang, binaRakan, tukarSenjata;
  const JZ = 18; // kedudukan jambatan (z)
  const HULUBALANG = 'Hulubalang';

  // ---------------- peta ----------------
  function binaPeta() {
    const scene = G.scene, kualiti = G.kualiti, bayang = kualiti === 'tinggi';
    const R = D.rawakBenih(1511);
    G.kotak = [];
    G.had = { x0: -58, x1: 58, z0: -39, z1: 58 };

    // tanah di kedua-dua tebing (sungai di tengah, x -5..5)
    function tanah(x0, x1, z0, z1, warna, ulang) {
      const m = D.bahan('tanah', ulang, ulang * (z1 - z0) / (x1 - x0)); m.color.setRGB(warna[0], warna[1], warna[2]);
      const p = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), m);
      p.rotation.x = -PI / 2; p.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); p.receiveShadow = bayang; scene.add(p); return p;
    }
    tanah(-200, -5, -22, 220, [0.95, 1.0, 0.85], 50);
    tanah(5, 200, -22, 220, [0.95, 1.0, 0.85], 50);
    // pantai berpasir
    // pantai berpasir: warna pasir dengan peta normal tanah sahaja
    [tanah(-200, -5, -38.6, -22, [1, 1, 1], 40), tanah(5, 200, -38.6, -22, [1, 1, 1], 40)].forEach(p => { p.material.map = null; p.material.color.setRGB(0.62, 0.5, 0.33); p.material.roughness = 1; p.material.needsUpdate = true; p.position.y = 0.005; });
    // tebing pantai condong ke laut
    const mTebing = D.bahan('tanah', 60, 1); mTebing.color.setRGB(1.2, 1.0, 0.75);
    const tebing = new T.Mesh(new T.PlaneGeometry(400, 4), mTebing); tebing.rotation.x = -PI / 2 - 0.3; tebing.position.set(0, -0.6, -40.4); scene.add(tebing);
    // laut dan sungai (berkongsi bahan air)
    G.air = D.binaAir(scene, -260, 260, -260, -38.8, -1.05);
    const sungai = new T.Mesh(new T.PlaneGeometry(10.4, 260), G.air.mat); sungai.rotation.x = -PI / 2; sungai.position.set(0, -1.05, 90); scene.add(sungai);
    const mDinding = D.bahan('tanah', 40, 1); mDinding.color.setRGB(0.55, 0.45, 0.32);
    [-5, 5].forEach(x => { const d = new T.Mesh(new T.PlaneGeometry(260, 1.2), mDinding); d.rotation.y = x < 0 ? PI / 2 : -PI / 2; d.position.set(x, -0.55, 90); scene.add(d); });
    // jalan laterit
    const mJalan = D.bahan('laterit', 1, 14); mJalan.transparent = true; mJalan.opacity = 0.85; mJalan.depthWrite = false;
    const jalan1 = new T.Mesh(new T.PlaneGeometry(3.2, 46), mJalan); jalan1.rotation.x = -PI / 2; jalan1.position.set(-9.5, 0.02, -2); scene.add(jalan1);
    const mJalan2 = D.bahan('laterit', 14, 1); mJalan2.transparent = true; mJalan2.opacity = 0.85; mJalan2.depthWrite = false;
    const jalan2 = new T.Mesh(new T.PlaneGeometry(46, 3.4), mJalan2); jalan2.rotation.x = -PI / 2; jalan2.position.set(29, 0.02, JZ); scene.add(jalan2);

    // kubu kayu di pantai Upeh (pagar rendah untuk menembak) dan pagar tinggi di sisi
    G.kotak.push(...D.binaPagarKayu(scene, -44, -26.3, -9.6, -26.3, 0.95, bayang));
    G.kotak.push(...D.binaPagarKayu(scene, -44, -26.3, -44, -12, 2.6, bayang));
    D.binaRanjau(scene, -46, -6, -37, -28.5, kualiti === 'rendah' ? 30 : 70, R);
    // lela di atas pagar
    G.lela = [D.binaLela(scene, -15, -25.6, PI), D.binaLela(scene, -30, -25.6, PI)];
    G.lela.forEach(l => G.kotak.push(l.kotak));

    // rumah Upeh dan Hilir
    G.rumah = [];
    [[-30, -8, 7, 6], [-44, 4, 7, 6, 0.1], [-26, 12, 6, 6, -0.08], [-36, 22, 8, 6], [-48, 30, 6, 5], [-22, 38, 7, 6, 0.05], [-38, 44, 7, 6],
     [16, -14, 7, 6], [30, -12, 6, 6, 0.12], [40, 4, 7, 6, -0.1], [16, 36, 7, 6], [26, 46, 6, 5]].forEach(([x, z, w, d, putar], i) => {
      const r = D.binaRumah(scene, { x, z, w, d, tinggiLantai: 1.6, tinggiDinding: 2.3, bumbung: 'atap', serambi: false, bayang, putar: putar || 0, cahayaDalam: i % 3 === 0 ? 0x9a6020 : undefined });
      G.kotak.push(r.kotak); G.rumah.push(r);
    });
    // gerai pasar di Upeh
    [[-20, 2, 0.2], [-22, 10, 0], [-18, 28, -0.15], [-24, 24, 0.1]].forEach(([x, z, p]) => G.kotak.push(D.binaGerai(scene, x, z, p, R)));
    // masjid di Hilir
    G.masjid = D.binaMasjid(scene, 24, 2, 12, bayang); G.kotak.push(G.masjid.kotak);
    // bukit istana: teres batu laterit, tangga dan istana di atasnya
    const mBatu = D.bahan('laterit', 8, 2);
    const teres = new T.Mesh(new T.BoxGeometry(26, 3.2, 26), mBatu); teres.position.set(43, 1.6, 40); teres.receiveShadow = bayang; scene.add(teres);
    const teres2 = new T.Mesh(new T.BoxGeometry(30, 1.4, 30), mBatu); teres2.position.set(43, 0.7, 40); scene.add(teres2);
    for (let i = 0; i < 6; i++) { const t = new T.Mesh(new T.BoxGeometry(4, 0.55, 0.8), mBatu); t.position.set(36, 0.27 + i * 0.53, 25.4 + i * 0.6); scene.add(t); }
    G.kotak.push({ x0: 28, x1: 58, y0: 0, y1: 3.2, z0: 25, z1: 55 });
    const istana = D.binaRumah(scene, { x: 43, z: 41, w: 18, d: 10, tinggiLantai: 2.2, tinggiDinding: 3.2, bumbung: 'atap', serambi: true, bayang, cahayaDalam: 0xc08030 });
    istana.group.position.y = 3.2; G.istana = istana;
    [[33, 30], [53, 30], [33, 52], [53, 52]].forEach(([x, z]) => { const p = D.binaPanji(scene, x, z, 7, 0xd8a020); p.position.y = 3.2; });
    // jambatan
    D.binaJambatan(scene, -6.4, 6.4, JZ, 4.2, bayang);
    // dinding halimunan di tebing sungai dan tepi jambatan (peluru boleh lalu)
    [-5.3, 5.3].forEach(x => {
      G.kotak.push({ x0: x - 0.2, x1: x + 0.2, y0: 0, y1: 3, z0: -40, z1: JZ - 2.1, tembus: true });
      G.kotak.push({ x0: x - 0.2, x1: x + 0.2, y0: 0, y1: 3, z0: JZ + 2.1, z1: 140, tembus: true });
    });
    G.kotak.push({ x0: -5.4, x1: 5.4, y0: 0, y1: 3, z0: JZ - 2.35, z1: JZ - 2.05, tembus: true });
    G.kotak.push({ x0: -5.4, x1: 5.4, y0: 0, y1: 3, z0: JZ + 2.05, z1: JZ + 2.35, tembus: true });
    // perahu tertambat di sungai
    [[-2.6, 34, 0.04], [2.4, 40, -0.05], [-2.2, 52, 0.02], [2.6, 60, 0.03], [-2.4, -20, 0.1]].forEach(([x, z, p]) => D.binaSampan(scene, x, -1.32, z, p, 6));
    // kapal Portugis di laut
    G.kapal = [[-70, -150, 0.35], [5, -178, -0.2], [82, -142, 0.65], [-150, -195, 0.1], [160, -205, -0.4], [-30, -230, 0.2]].map(([x, z, p]) => D.binaKapal(scene, x, z, p, 1));
    // pokok kelapa di pantai dan kampung, hutan di pinggir kota
    [[-50, -20], [-40, -18], [-6.5, -14], [-12, -16], [8, -20], [18, -24], [30, -20], [-52, 12], [-30, 2], [12, 8], [46, -6], [-14, 40], [10, 50], [-50, 50]].forEach(([x, z]) => D.binaKelapa(scene, x, z, R));
    const hutan = [];
    for (let i = 0; i < (kualiti === 'rendah' ? 120 : 240); i++) {
      const zon = R(); let x, z;
      if (zon < 0.4) { x = (R() - 0.5) * 240; z = 62 + R() * 90; }
      else if (zon < 0.7) { x = -62 - R() * 60; z = -20 + R() * 120; }
      else { x = 62 + R() * 60; z = -20 + R() * 120; }
      if (Math.abs(x) < 7) continue;
      hutan.push({ x, z, s: 0.75 + R() * 0.5 });
    }
    D.binaPokok(scene, hutan, 'hutan', false);
    const semak = [];
    for (let i = 0; i < (kualiti === 'rendah' ? 80 : 220); i++) {
      let x = (R() - 0.5) * 116, z = -20 + R() * 76;
      if (Math.abs(x) < 7 || (x > 26 && z > 24)) continue;
      semak.push({ x, z, s: 0.6 + R() * 0.7, r: R() * 6.28 });
    }
    D.binaSemak(scene, semak);
    if (kualiti !== 'rendah' && D.binaKabusTanah) G.kabusTanah = D.binaKabusTanah(scene, { x: 0, z: 10, w: 140, d: 100 });
    const nRumput = kualiti === 'tinggi' ? 6000 : kualiti === 'sederhana' ? 2400 : 0;
    if (nRumput) {
      const kotakRumah = G.kotak.filter(k => !k.tembus);
      D.binaRumput(scene, nRumput, (x, z) => {
        if (z < -21 || Math.abs(x) < 6.5 || Math.abs(x) > 58 || z > 58) return false;
        if (Math.abs(x + 9.5) < 2 || (Math.abs(z - JZ) < 2 && x > 0)) return false;
        for (const k of kotakRumah) if (x > k.x0 - 0.6 && x < k.x1 + 0.6 && z > k.z0 - 0.6 && z < k.z1 + 0.6) return false;
        return true;
      }, D.rawakBenih(15));
    }

    // obor (pelita) - yang penting dahulu kerana hanya beberapa diberi lampu sebenar
    G.pelita = [];
    const tx = D.binaTekstur();
    function obor(x, z, tinggi) {
      const t = new T.Mesh(new T.CylinderGeometry(0.05, 0.07, tinggi, 6), D.bahan('#2a1e12')); t.position.set(x, tinggi / 2, z); scene.add(t);
      const bakul = new T.Mesh(new T.CylinderGeometry(0.14, 0.08, 0.22, 8), D.bahan('#1d1610')); bakul.position.set(x, tinggi + 0.05, z); scene.add(bakul);
      const ml = new T.MeshBasicMaterial({ color: 0xffa040 }); ml.color.setRGB(6, 2.6, 0.7); D.tandaLinear(ml);
      const l = new T.Mesh(new T.ConeGeometry(0.11, 0.38, 7), ml); l.position.set(x, tinggi + 0.33, z); scene.add(l);
      const s = new T.Sprite(new T.SpriteMaterial({ map: tx.cahaya, color: 0xff9a3a, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.75 }));
      s.position.set(x, tinggi + 0.3, z); s.scale.set(2.4, 2.4, 1); scene.add(s);
      G.pelita.push({ x, y: tinggi + 0.3, z, sprite: s, lampu: l });
    }
    obor(-22, -25.4, 2.2); obor(-8.5, JZ - 2.4, 2.4); obor(-37, -25.4, 2.2); obor(8.5, JZ + 2.4, 2.4);
    obor(-9.5, -4, 2.4); obor(18, 9.5, 2.4); obor(-8.5, JZ + 2.4, 2.4); obor(36, 27, 2.6);

    // posisi penting
    G.posisi = {
      kubu: { x: -20, z: -24.4, label: 'Kubu kayu di pantai' },
      jambatan: { x: -8.6, z: JZ, label: 'Hujung barat jambatan' },
      lela1: { x: -15, z: -24.6 }, lela2: { x: -30, z: -24.6 }
    };
    // peti ubat bedil & peluru, para senjata
    function peti(x, z, warna) {
      const m = new T.Mesh(new T.BoxGeometry(0.9, 0.5, 0.55), D.bahan(warna || '#4a3420')); m.position.set(x, 0.25, z); m.castShadow = bayang; scene.add(m);
      const tali = new T.Mesh(new T.BoxGeometry(0.92, 0.06, 0.57), D.bahan('#8a6a2a')); tali.position.set(x, 0.38, z); scene.add(tali);
      return m;
    }
    G.peti = [peti(-21.4, -23.4), peti(-36, -23.4), peti(-7.6, 14.2)];
    G.paraPemuras = peti(-11.6, 21.2, '#5a2a1a');
    const pm = new T.Mesh(new T.CylinderGeometry(0.03, 0.05, 0.6, 10), D.matWarna(0xb08a3a, 'logam')); pm.position.set(-11.6, 0.6, 21.2); pm.rotation.z = PI / 2; scene.add(pm); G.pemurasModel = pm;

    // titik perlindungan musuh
    const P = (l, sx, sz, j) => A.setPerlindungan(l, sx, sz, R, j || ['balak', 'tunggul', 'balak']);
    G.perlindungan = {
      pantaiJauh: P([[-38, -35], [-30, -35.5], [-22, -35], [-14, -35.5], [-34, -32.2], [-18, -32.4], [-26, -32.6], [-10, -32.2]], -20, -24),
      pantaiDekat: P([[-36, -29.6], [-28, -29.9], [-20, -29.6], [-12, -29.9]], -20, -24, ['balak', 'tunggul']),
      hilirJauh: P([[32, 21], [30, 13], [34, 16], [26, 24], [22, 14]], -9, JZ),
      hilirDekat: P([[11.5, 21.5], [11.5, 14.5], [14, 24.5], [10, 11.5]], -9, JZ, ['balak', 'tunggul']),
      upehSelatan: P([[-13, -10], [-18, -4], [-8.5, -6], [-24, -14]], -9, JZ),
      upehDekat: P([[-13, 8], [-16, 4.5], [-8.5, 4]], -9, JZ, ['balak', 'tunggul'])
    };
    G.titikMuncul = {
      pantai: () => ({ x: -40 + R() * 34, z: -38.6 }),
      upeh: () => ({ x: -8.9 + R() * 2.6, z: -36 }), // melalui ruang di antara hujung pagar dengan sungai
      hilir: () => ({ x: 55, z: 10 + R() * 12 })
    };
  }

  // lampu & api: masjid dan istana boleh terbakar
  function binaCahaya() {
    A.binaApi({ id: 'masjid', x0: 19, x1: 29, z0: -3, z1: 7, y: 6, yBawah: 1.2, lampu: { x: 24, y: 6, z: 2, warna: 0xff6a1f, jarak: 34 }, laju: 0.045, bangunan: G.masjid.group, warnaKaca: 0xff7a2a });
    A.binaApi({ id: 'istana', x0: 35, x1: 51, z0: 37, z1: 45, y: 6.5, yBawah: 3.2, lampu: { x: 43, y: 10, z: 40, warna: 0xff7a2a, jarak: 46 }, laju: 0.04, bangunan: G.istana.group, warnaKaca: 0xff8a3a });
    A.binaKabusSungai(-42);
  }

  // ---------------- perahu pendaratan & gajah ----------------
  function binaPerahu() {
    G.perahu = [-32, -20, -9].map((x, i) => {
      const s = new T.Group();
      s.add(D.binaSampan(null, 0, 0, 0, 0, 7.5));
      for (let k = 0; k < 4; k++) {
        const o = D.binaOrang(k % 2 ? 'portugis2' : 'portugis', { senjata: k === 3, senjataJenis: 'lama', bayang: false, perahu: [i, k] });
        o.g.position.set(k % 2 ? 0.25 : -0.25, 0.15, -2 + k * 1.3); o.pinggul.position.y = 0.55; s.add(o.g);
        if (k < 3) { o.tanganK.bahu.rotation.x = -1.0; o.tanganN.bahu.rotation.x = -1.0; }
      }
      const l = new T.Sprite(new T.SpriteMaterial({ map: D.binaTekstur().cahaya, color: 0xffb050, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
      l.scale.set(1.6, 1.6, 1); l.position.set(0, 1.2, 3.2); s.add(l);
      s.position.set(x + i * 2, -1.15, -95 - i * 7); G.scene.add(s); D.linearkan(s);
      return { s, x: x + i * 2, z: -95 - i * 7, rosak: false, sampai: false, tenggelam: 0 };
    });
  }
  function binaGajahSerbu() {
    (G.gajah || []).forEach(g => G.scene.remove(g.o.g));
    G.gajah = [[50, JZ, 0], [56, JZ - 3, 1.2], [56, JZ + 3, 2.1]].map(([x, z, tunda]) => {
      const o = D.binaGajah(G.scene, { bayang: G.kualiti === 'tinggi' });
      o.g.position.set(x, 0, z); o.g.rotation.y = -PI / 2; D.linearkan(o.g);
      return { o, x, z, tunda, arah: -1, laju: 0 };
    });
  }

  // ---------------- serangan ----------------
  // Kira-kira 120 orang daripada pasukan pendaratan. Pecahannya ialah rekaan kami (nota.js).
  const S = binaSerangan({
    kumpulan: { 2: [18, 17], 3: [20, 20], 4: [23, 22] }, laluan,
    lebih: [[HULUBALANG, 'Perahu mereka datang lagi! Isi ubat bedil!'], ['Penembak Gujerat', 'Ada satu pasukan lagi! Tunggu sehingga mereka dekat!']]
  });

  // ---------------- peringkat ----------------
  function bantuSemula() {
    // susun semula rakan di jambatan
    const kedudukan = [[-8.4, JZ - 3.2], [-8.4, JZ + 3.2], [-11.5, JZ + 1.2], [-12, JZ - 2.6], [-7.2, JZ + 5.8], [-7.2, JZ - 6]];
    G.rakan.forEach((r, i) => { const k = kedudukan[i % kedudukan.length]; r.x = k[0]; r.z = k[1]; r.tuju = null; });
  }
  const PERINGKAT = [
    { // 0: bangun dan ke kubu kayu
      mula() {
        setObjektif('Pergi ke kubu kayu di pantai', { sasaran: G.posisi.kubu });
        dialog(HULUBALANG, 'Bangun! Kapal Feringgi menurunkan perahu! Semua ke pagar kubu di pantai!', 5);
        G.gelombang = null; G.tembakanJauh = 0.35;
      },
      kemaskini() { if (pergiKe(G.posisi.kubu, 3)) seterusnya(); }
    },
    { // 1: tembak lela ke arah perahu
      mula() {
        if (!G.perahu) binaPerahu();
        G.lelaKena = G.lelaKena || 0;
        dialog(HULUBALANG, 'Itu perahu mereka! Tembak lela! Halakan muncungnya ke laut!', 5);
        setObjektif('Tembak lela ke arah perahu Portugis (' + G.lelaKena + '/2)', { sasaran: G.posisi.lela1 });
        G.tembakanJauh = 0.2;
      },
      kemaskini() {
        const tinggal = G.perahu.filter(p => !p.rosak && !p.sampai);
        if (G.lelaKena >= 2 || !tinggal.length) seterusnya();
        else {
          // tunjuk lela yang lebih dekat
          const d1 = Math.hypot(G.pemain.x - G.posisi.lela1.x, G.pemain.z - G.posisi.lela1.z), d2 = Math.hypot(G.pemain.x - G.posisi.lela2.x, G.pemain.z - G.posisi.lela2.z);
          G.objektif.sasaran = d1 < d2 ? G.posisi.lela1 : G.posisi.lela2;
        }
      }
    },
    { // 2: pertahanan pantai
      mula() {
        dialog(HULUBALANG, 'Mereka mendarat! Tembak sebelum mereka sampai ke pagar!', 5);
        S.mula(['pantai'], ['portugis', 'portugis2', 'portugis', 'portugis:tombak', 'portugis2', 'portugis']);
        S.pertahankan('Pertahankan kubu kayu di pantai Upeh');
        G.tembakanJauh = 0;
        A.tunda(9, () => { if (G.peringkat !== 2) return; dialog('Penembak Gujerat', 'Lihat barisan tombak itu! Tembak mereka sebelum mereka sampai ke pagar!', 4.5); bukaCatatan('senjata-portugis'); });
      },
      kemaskini(dt) { S.kemaskini(dt); if (gelombangSelesai()) seterusnya(); }
    },
    { // 3: ke jambatan, ambil pemuras dan pertahankan jambatan
      mula() {
        bukaCatatan('pelabuhan-melaka');
        dialog(HULUBALANG, 'Pasukan kedua Feringgi mendarat di Hilir, dekat istana dan masjid! Ke jambatan! Jangan biarkan mereka menyeberang!', 6);
        setObjektif('Pergi ke hujung barat jambatan', { sasaran: G.posisi.jambatan });
        G.gelombang = null; G.menunggu = true; G.tembakanJauh = 0.6;
        G.misiData.tembakanJauh = { x: -9, z: JZ, sudut0: -0.9, julat: 1.8, sasaranZ: JZ };
      },
      kemaskini(dt) {
        if (G.menunggu) {
          if (pergiKe(G.posisi.jambatan, 3)) {
            G.menunggu = false; G.tembakanJauh = 0;
            bantuSemula(); bukaCatatan('jambatan-melaka');
            S.mula(['hilir', 'hilir', 'upeh'], ['portugis', 'portugis2', 'portugis:tombak']);
            G.gelombang.ditahan = !G.adaKedua;
            if (G.adaKedua) S.pertahankan('Pertahankan jambatan Sungai Melaka');
            else { setObjektif('Ambil pemuras di peti senjata', { sasaran: { x: -11.6, z: 21.2 } }); dialog(HULUBALANG, 'Ambil pemuras di peti itu! Peluru seraknya baik untuk jarak dekat!', 4.5); }
          }
          return;
        }
        if (G.gelombang.ditahan) {
          if (!G.adaKedua) return;
          G.gelombang.ditahan = false;
          S.pertahankan('Pertahankan jambatan Sungai Melaka');
        }
        S.kemaskini(dt);
        if (gelombangSelesai()) seterusnya();
      }
    },
    { // 4: serbuan gajah, istana terbakar, bertahan hingga pagi
      mula() {
        dialog(HULUBALANG, 'Dengar! Gajah perang Baginda menyerbu dari istana!', 4.5);
        binaGajahSerbu();
        G.masaGajah = 0; G.gajahPatah = false;
        S.mula(['hilir', 'upeh', 'hilir', 'upeh'], ['portugis', 'portugis:tombak', 'portugis2', 'portugis2']); G.tembakanJauh = 0;
        G.gelombang.selang = 6;
        S.mulaFajar();
        S.pertahankan('Pertahankan jambatan sehingga pagi');
      },
      kemaskini(dt) {
        G.masaGajah += dt;
        if (!G.gajahPatah && G.masaGajah > 9) {
          G.gajahPatah = true;
          G.gajah.forEach(g => { g.arah = 1; });
          dialog(HULUBALANG, 'Barisan tombak mereka mematahkan serbuan! Baginda tercedera! Pertahankan jambatan, biar Baginda berundur ke bukit!', 6.5);
          bukaCatatan('gajah-perang'); bukaCatatan('sultan-mahmud');
          A.tunda(7, () => { A.mulaApi('masjid'); A.mulaApi('istana'); dialog('Penembak Gujerat', 'Mereka membakar istana dan masjid!', 4); });
        }
        G.subuh = S.fajar(dt) * 0.85; // langit menjadi cerah apabila penyerang ditumpaskan
        S.kemaskini(dt);
        if (gelombangSelesai()) seterusnya();
      }
    },
    { // 5: Portugis berundur ke kapal
      mula() {
        G.gelombang = null;
        G.musuh.forEach(m => { if (m.keadaan !== 'mati' && m.keadaan !== 'hilang') { m.keadaan = 'undur'; if (m.sasaran) m.sasaran.diambil = null; } });
        dialog(HULUBALANG, 'Lihat! Feringgi berundur ke perahu mereka! Jambatan masih milik kita!', 6);
        setObjektif('Portugis berundur ke kapal');
        bukaCatatan('kapal-portugis');
        G.masaAkhir = 9;
      },
      kemaskini(dt) {
        G.subuh = Math.min(1, G.subuh + dt * 0.03);
        G.masaAkhir -= dt;
        if (G.masaAkhir <= 0) menang();
      }
    }
  ];

  function ulang() {
    const pos = G.peringkat <= 2 ? G.posisi.kubu : G.posisi.jambatan;
    G.pemain.x = pos.x; G.pemain.z = pos.z + (G.peringkat <= 2 ? 1.2 : 0); G.yaw = G.peringkat <= 2 ? 0 : -PI / 2;
    if (G.peringkat >= 3) bantuSemula();
    PERINGKAT[G.peringkat].mula();
    if (G.peringkat === 3) { // jangan suruh pemain berjalan semula
      G.pemain.x = G.posisi.jambatan.x; G.pemain.z = G.posisi.jambatan.z;
    }
  }

  // ---------------- jelajah ----------------
  const TITIK_JELAJAH = [
    { id: 'melaka-1511', x: -20, z: -22 },
    { id: 'pelabuhan-melaka', x: -10, z: -30 },
    { id: 'kapal-portugis', x: -30, z: -33 },
    { id: 'istinggar-lela', x: -15, z: -24 },
    { id: 'senjata-portugis', x: -40, z: -30 },
    { id: 'tentera-upahan', x: -20, z: 5 },
    { id: 'jambatan-melaka', x: -8.5, z: JZ - 2 },
    { id: 'albuquerque', x: 2, z: JZ },
    { id: 'gajah-perang', x: 30, z: 14 },
    { id: 'sultan-mahmud', x: 36, z: 23 },
    { id: 'a-famosa', x: 28, z: 30 },
    { id: 'hang-tuah', x: 18, z: 11 },
    { id: 'tarikh-kejatuhan', x: 10, z: 22 }
  ];

  // ---------------- rakan & zon ----------------
  function rakan() {
    binaRakan('melaka2:lama', -23.6, -24.7, 0, HULUBALANG);
    binaRakan('melaka:lama', -17.4, -24.8, 0, 'Penembak istinggar');
    binaRakan('melaka:busar', -11, -24.4, 0, 'Pemanah');
    binaRakan('melaka:lama', -33, -24.8, 0, 'Penembak istinggar');
    binaRakan('gujerat:lama', -38.5, -24.7, 0, 'Penembak Gujerat');
    binaRakan('melaka2:busar', -27, -24.4, 0, 'Pemanah');
    if (G.jelajah) {
      G.gajahDiam = D.binaGajah(G.scene, { bayang: G.kualiti === 'tinggi', penunggang: false });
      G.gajahDiam.g.position.set(32, 0, 11); G.gajahDiam.g.rotation.y = -2.2; D.linearkan(G.gajahDiam.g);
    }
  }
  function zon() {
    const SENJATA = A.SENJATA;
    // lela
    G.lela.forEach((l, i) => {
      G.zon.push({ x: i ? G.posisi.lela2.x : G.posisi.lela1.x, z: -24.6, r: 2.2, label: 'Tembak lela', aktif: () => G.peringkat === 1 && !G.jelajah && !(l.sejuk > 0), lakukan: () => tembakLela(l) });
    });
    G.zon.push({ x: -11.6, z: 21.2, r: 2.2, label: 'Ambil pemuras', aktif: () => !G.adaKedua && !G.jelajah && G.peringkat >= 3, lakukan: () => {
      G.adaKedua = true; G.scene.remove(G.pemurasModel); window.Bunyi.klik('isi');
      tukarSenjata('pemuras'); bukaCatatan('istinggar-lela');
      dialog('', 'Tekan Q / TUKAR untuk bertukar antara istinggar dan pemuras.', 4);
    } });
    G.peti.forEach(p => {
      G.zon.push({ x: p.position.x, z: p.position.z, r: 2.0, label: 'Ambil ubat bedil dan peluru', aktif: () => !G.jelajah && (G.peluru.istinggar.simpanan < SENJATA.istinggar.simpanan || (G.adaKedua && G.peluru.pemuras.simpanan < SENJATA.pemuras.simpanan)), lakukan: () => {
        G.peluru.istinggar.simpanan = SENJATA.istinggar.simpanan; G.peluru.pemuras.simpanan = SENJATA.pemuras.simpanan; window.Bunyi.klik('isi');
        dialog('', 'Ubat bedil dan peluru diisi penuh.', 2);
      } });
    });
    if (!G.jelajah) A.dokumen([
      { id: 'tentera-upahan', x: -24.5, z: -21.5, label: 'Kutip catatan saudagar Gujerat' },
      { id: 'albuquerque', x: -12.5, z: 0, label: 'Kutip surat rampasan Portugis' },
      { id: 'tarikh-kejatuhan', x: -10.8, z: 15.6, label: 'Baca catatan juru tulis istana' }
    ]);
  }
  function tembakLela(l) {
    l.sejuk = 2.5;
    window.Bunyi.klik('sumbu');
    A.tunda(0.14, () => {
      l.muncung.getWorldPosition(_v);
      A.lepasZarah(G.zApi, _v.x, _v.y, _v.z, 0, 0.5, -3, 0.25, 1, 0.7, 0.3);
      for (let i = 0; i < 8; i++) A.lepasZarah(G.zAsap, _v.x, _v.y, _v.z - i * 0.4, (Math.random() - 0.5) * 0.8, 0.4 + Math.random() * 0.4, -1.5 - Math.random(), 4 + Math.random() * 2, 0.62, 0.6, 0.56, 1);
      const b = A.panBunyi(_v.x, _v.z); window.Bunyi.tembakan('meriam', 0, b.pan);
      G.kejutan = 0.3; l.sentak = 0.4;
      // perahu terdekat yang belum rosak
      let sasaran = null, dd = 1e9;
      for (const p of G.perahu) if (!p.rosak && !p.sampai) { const d = Math.abs(p.x - l.g.position.x) + Math.abs(p.z + 60) * 0.2; if (d < dd) { dd = d; sasaran = p; } }
      if (!sasaran) return;
      A.tunda(0.45, () => {
        sasaran.rosak = true;
        A.letupan(sasaran.x, -0.6, sasaran.z, 0, true);
        for (let i = 0; i < 30; i++) A.lepasZarah(G.zDebu, sasaran.x + (Math.random() - 0.5) * 3, -0.8, sasaran.z + (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 3, 4 + Math.random() * 5, (Math.random() - 0.5) * 3, 1.4, 0.75, 0.82, 0.88, 2);
        G.lelaKena++;
        setObjektif('Tembak lela ke arah perahu Portugis (' + G.lelaKena + '/2)', { sasaran: G.objektif.sasaran });
        if (G.lelaKena === 1) dialog(HULUBALANG, 'Kena! Isi semula, ada perahu lain!', 3.5);
      });
    });
  }
  const _v = new T.Vector3();

  function laluan(arah) {
    if (arah === 'pantai') return ['pantaiJauh', 'pantaiDekat'];
    if (arah === 'hilir') return ['hilirJauh', 'hilirDekat'];
    if (arah === 'upeh') return ['upehSelatan', 'upehDekat'];
    return ['pantaiJauh'];
  }
  function undur(m) { return m.arah === 'hilir' ? { x: 58, z: m.z } : { x: m.x, z: -39 }; }

  // Gajah menghalau penyerang dari laluannya: mereka lari ke tepi dan kembali ke tempat berlindung yang jauh. Gajah tidak menumpaskan sesiapa.
  function halau(m, g, dt) {
    const tepi = m.z < g.z ? -1 : 1;
    m.z += tepi * 5.5 * dt; m.x -= 2 * dt; m.ditembak = Math.max(m.ditembak, 1.5); // berlari
    if (m.dihalau || m.keadaan === 'serbu') { m.dihalau = true; return; }
    m.dihalau = true; m.mengintai = false;
    const jauh = G.perlindungan[laluan(m.arah)[0]].filter(t => !t.diambil || t.diambil === m);
    if (!jauh.length) return;
    if (m.sasaran) m.sasaran.diambil = null;
    const t = jauh.reduce((a, b) => Math.abs(b.z - g.z) > Math.abs(a.z - g.z) ? b : a);
    t.diambil = m; Object.assign(m, { sasaran: t, tahap: 0, keadaan: 'mara' });
  }

  function kemaskini(dt) {
    S.gerak(dt);
    // perahu pendaratan
    if (G.perahu) G.perahu.forEach((p, i) => {
      if (p.rosak) { p.tenggelam = Math.min(1, p.tenggelam + dt * 0.25); p.s.position.y = -1.15 - p.tenggelam * 1.2; p.s.rotation.z = p.tenggelam * 0.5; return; }
      if (!p.sampai && G.peringkat >= 1) { p.z += dt * 3.2; if (p.z >= -41) { p.z = -41; p.sampai = true; } }
      p.s.position.set(p.x, -1.15 + Math.sin(G.masa * 1.3 + i) * 0.06, p.z); p.s.rotation.x = Math.sin(G.masa * 1.1 + i) * 0.03;
    });
    if (G.lela) G.lela.forEach(l => { if (l.sejuk > 0) l.sejuk -= dt; if (l.sentak > 0) { l.sentak = Math.max(0, l.sentak - dt); l.kepala.position.z = -l.sentak * 0.4; } });
    // gajah perang
    if (G.gajah) G.gajah.forEach(g => {
      if (G.masaGajah < g.tunda) { g.o.anim(dt, 0); return; }
      g.laju = Math.min(1, g.laju + dt * 0.6);
      g.x += g.arah * dt * 6.5 * g.laju;
      if (g.arah < 0 && g.x < 15) g.x = 15;
      if (g.arah > 0 && g.x > 70) { g.o.g.visible = false; return; }
      g.o.g.position.set(g.x, 0, g.z);
      g.o.g.rotation.y += ((g.arah < 0 ? -PI / 2 : PI / 2) - g.o.g.rotation.y) * Math.min(1, dt * 2);
      g.o.anim(dt, g.laju);
      if (g.arah < 0) for (const m of G.musuh) if ((S.hidup(m) || m.keadaan === 'serbu') && Math.hypot(m.x - g.x, m.z - g.z) < 3.4) halau(m, g, dt);
    });
    if (G.gajahDiam) G.gajahDiam.anim(dt, 0);
    // tembakan meriam dari kapal: percikan air di laut
    if (!G.jelajah && G.peringkat <= 2) {
      G.masaMeriam = (G.masaMeriam || 3) - dt;
      if (G.masaMeriam <= 0) {
        G.masaMeriam = 3 + Math.random() * 5;
        const x = -60 + Math.random() * 100, z = -46 - Math.random() * 30;
        for (let i = 0; i < 26; i++) A.lepasZarah(G.zDebu, x + (Math.random() - 0.5) * 2, -0.9, z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 5 + Math.random() * 6, (Math.random() - 0.5) * 2, 1.6, 0.78, 0.84, 0.9, 2);
        const k = G.kapal[Math.floor(Math.random() * 3)];
        A.kilatMusuh(k.position.x, 2, k.position.z + 6);
        const b = A.panBunyi(k.position.x, k.position.z); window.Bunyi.tembakan('meriam', Math.min(90, b.jarak * 0.5), b.pan);
      }
    }
  }

  const misiData = {
    id: 'melaka-1511', kempen: 'melaka',
    senjata: ['istinggar', 'pemuras'], musuh: 'portugis', senjataNPC: 'lama', asapNPC: true,
    bunyiMusuh: ['istinggar'], bunyiRakan: 'istinggar',
    pemainMula: { x: -20, z: -13, yaw: 0 }, jelajahMula: { x: -14, z: -10, yaw: 0.4 },
    catatanMula: ['melaka-1511'], catatanAkhir: 'a-famosa', muzik: 'gendang',
    teksJelajah: 'Teroka Kuala Melaka', sasaranMusuh: { x: -12, z: -10 }, pusat: { x: 0, z: 0 },
    tembakanJauh: { x: -20, z: -24, sudut0: PI + 0.35, julat: PI - 0.7, sasaranZ: -24 },
    warnaLengan: 0x2c2a46,
    suasana: {
      malam: { kabut: '#0d1018', atas: '#060914', ufuk: '#2a1e26', hemiL: '#3a3c5e', hemiT: '#120c08', hemi: 0.55, bulan: '#a8b4d8', bulanI: 0.45, tumpat: 0.013 },
      subuh: { kabut: '#8a7058', atas: '#4a6a98', ufuk: '#f0a860', hemiL: '#c8b8a0', hemiT: '#4a3a24', hemi: 1.0, bulan: '#ffd08a', bulanI: 1.3, tumpat: 0.0095 },
      petang: { kabut: '#c4a888', atas: '#5a86b4', ufuk: '#f4c27a', hemiL: '#c8d4e6', hemiT: '#5a4a30', hemi: 1.05, bulan: '#ffdca8', bulanI: 1.7, tumpat: 0.0085 }
    },
    bunyiSuasana: { ombak: true, cengkerik: true },
    pasang(api) {
      A = api; G = api.G; S.pasang(api); G.misiData = misiData;
      misiData.tembakanJauh = { x: -20, z: -24, sudut0: PI + 0.35, julat: PI - 0.7, sasaranZ: -24 };
      ({ setObjektif, dialog, gelombangSelesai, seterusnya, bukaCatatan, pergiKe, setHUD, menang, binaRakan, tukarSenjata } = api);
    },
    binaPeta, binaCahaya, rakan, zon, ulang, laluan, kemaskini, undur: (m) => S.dalamHad(undur(m)),
    serangan: S.jumlah, rakanMengenai: S.rakanMengenai, pengubahTepat: S.pengubahTepat,
    peringkat: PERINGKAT, jelajah: TITIK_JELAJAH
  };
  return misiData;
})();
