// Perang Sejarah Malaysia - misi "Malam di Bukit Kepong" (Darurat, 23 Februari 1950).
// Peta, watak, peringkat dan titik jelajah misi ini. Enjin permainan ada dalam permainan.js.
'use strict';

(window.MISI = window.MISI || {})['bukit-kepong'] = (function () {
  const T = THREE, D = window.Dunia, PI = Math.PI;
  const hadkan = (v, a, b) => v < a ? a : (v > b ? b : v);
  let A = null, G = null;
  let setObjektif, dialog, mulaGelombang, kemaskiniGelombang, gelombangSelesai, seterusnya, bukaCatatan, pergiKe, setHUD, menang, binaRakan, tukarSenjata;

  // ---------------- peta ----------------
  function binaPeta() {
    const scene = G.scene, kualiti = G.kualiti, bayang = kualiti === 'tinggi';
    const R = D.rawakBenih(1950);
    const tx = D.binaTekstur();
    G.kotak = [];
    G.had = { x0: -62, x1: 62, z0: -35.2, z1: 70 };

    // tanah
    const mTanah = D.bahan('tanah', 70, 70);
    const geoTanah = new T.PlaneGeometry(320, 320, 64, 64);
    { // variasi warna besar (rumput hijau di ladang, tanah gelap di bawah pokok)
      const pos = geoTanah.attributes.position, warna = new Float32Array(pos.count * 3), Rv = D.rawakBenih(77);
      const tompok = []; for (let i = 0; i < 40; i++) tompok.push([(Rv() - 0.5) * 320, (Rv() - 0.5) * 320, 10 + Rv() * 30, Rv()]);
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i);
        let h = 0.5; tompok.forEach(t => { const d = Math.hypot(x - t[0], y - t[1]); if (d < t[2]) h += (t[3] - 0.5) * (1 - d / t[2]); });
        h = Math.max(0, Math.min(1, h));
        const r = 0.55 + h * 0.25, gg = 0.62 + h * 0.3, b = 0.45 + h * 0.15;
        warna[i * 3] = r; warna[i * 3 + 1] = gg; warna[i * 3 + 2] = b;
      }
      geoTanah.setAttribute('color', new T.BufferAttribute(warna, 3));
    }
    mTanah.vertexColors = true;
    const tanah = new T.Mesh(geoTanah, mTanah);
    tanah.rotation.x = -PI / 2; tanah.position.set(0, 0, 124); tanah.receiveShadow = bayang; scene.add(tanah);
    // tebing sungai (condong)
    const tebing = new T.Mesh(new T.PlaneGeometry(320, 6), D.bahan('tanah', 60, 1)); tebing.material.color.setRGB(0.35, 0.3, 0.22);
    tebing.rotation.x = -PI / 2 - 0.25; tebing.position.set(0, -0.72, -38.9); scene.add(tebing);
    // tebing seberang
    const seberang = new T.Mesh(new T.PlaneGeometry(320, 120), D.bahan('tanah', 60, 22)); seberang.material.color.setRGB(0.32, 0.36, 0.24);
    seberang.rotation.x = -PI / 2; seberang.position.set(0, -0.1, -130); scene.add(seberang);
    G.air = D.binaAir(scene, -160, 160, -72, -36, -1.05);
    // laluan laterit
    const mLaluan = D.bahan('laterit', 1, 12); mLaluan.transparent = true; mLaluan.opacity = 0.9; mLaluan.depthWrite = false;
    const laluan = new T.Mesh(new T.PlaneGeometry(3, 52), mLaluan);
    laluan.rotation.x = -PI / 2; laluan.position.set(0, 0.02, 12); laluan.receiveShadow = bayang; scene.add(laluan);
    const mHalaman = D.bahan('laterit', 6, 6); mHalaman.transparent = true; mHalaman.opacity = 0.45; mHalaman.depthWrite = false;
    const halaman = new T.Mesh(new T.CircleGeometry(16, 30), mHalaman);
    halaman.rotation.x = -PI / 2; halaman.position.set(0, 0.015, -14); scene.add(halaman);

    // balai polis
    const balai = D.binaRumah(scene, { x: 0, z: -21, w: 14, d: 8, tinggiLantai: 1.1, tinggiDinding: 2.7, bumbung: 'zink', serambi: true, tanda: true, bayang, cahayaDalam: 0xd08a3a });
    G.kotak.push(balai.kotak); G.balai = balai;
    // berek keluarga
    const berek = D.binaRumah(scene, { x: 21, z: -25, w: 11, d: 6, tinggiLantai: 1.0, tinggiDinding: 2.4, bumbung: 'atap', serambi: false, bayang, cahayaDalam: 0xa86a2a });
    G.kotak.push(berek.kotak); G.berek = berek;
    // rumah kampung
    const r1 = D.binaRumah(scene, { x: -25, z: -26, w: 7, d: 6, tinggiLantai: 1.5, tinggiDinding: 2.3, bumbung: 'atap', serambi: false, bayang, cahayaDalam: 0x8a5a26 });
    const r2 = D.binaRumah(scene, { x: -33, z: -11, w: 6, d: 6, tinggiLantai: 1.5, tinggiDinding: 2.3, bumbung: 'atap', serambi: false, bayang });
    G.kotak.push(r1.kotak, r2.kotak);
    // jeti & sampan
    const mPapan = D.bahan('papan', 1, 3);
    const jeti = new T.Mesh(new T.BoxGeometry(2.2, 0.15, 9), mPapan); jeti.position.set(5, -0.2, -40); scene.add(jeti);
    for (let i = 0; i < 4; i++) { const t = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 2), D.bahan('#2b1e12')); t.position.set(i % 2 ? 6 : 4, -0.9, -36.5 - Math.floor(i / 2) * 7); scene.add(t); }
    G.sampan = [];
    function binaSampan(x, z, putar) { return D.binaSampan(scene, x, -1.32, z, putar); }
    binaSampan(7.4, -41, 0.05); binaSampan(2.6, -43, -0.08);

    // kubu pasir
    const P = G.posisi = {
      depan: { x: 0, z: -8.5, label: 'Kubu pasir hadapan' },
      timur: { x: 15, z: -12, label: 'Kubu pasir timur' },
      barat: { x: -15, z: -12, label: 'Kubu pasir barat' },
      sungai: { x: 11, z: -31.5, label: 'Kubu tepi sungai' }
    };
    const k1 = D.binaKubuPasir(scene, 0, -10, 2.6, 0.15, PI - 0.15, bayang);
    const k2 = D.binaKubuPasir(scene, 15, -13.2, 2.4, -0.35, PI * 0.75, bayang);
    const k3 = D.binaKubuPasir(scene, -15, -13.2, 2.4, PI * 0.25, PI + 0.35, bayang);
    const k4 = D.binaKubuPasir(scene, 11, -33, 2.4, -0.4, PI * 0.85, bayang);
    G.kotak.push(...k1, ...k2, ...k3, ...k4);
    // peti peluru & senjata
    function peti(x, z, warna) {
      const m = new T.Mesh(new T.BoxGeometry(0.9, 0.45, 0.5), new T.MeshStandardMaterial({ color: warna || 0x3e4a2e, roughness: 0.8 }));
      m.position.set(x, 0.23, z); m.castShadow = bayang; scene.add(m); return m;
    }
    G.petiSten = peti(1.6, -11.6, 0x4a3a22);
    peti(15.8, -14.4); peti(-15.8, -14.4); peti(10.4, -34.4);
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
    tiangPelita(-5, -12.6, 3.2); tiangPelita(5, -12.6, 3.2); tiangPelita(16, -21, 2.8); tiangPelita(-24, -22, 2.6); tiangPelita(5, -35.6, 2.2);

    // pokok getah (ladang) di selatan
    const getah = [];
    for (let x = -44; x <= 44; x += 4.2) for (let z = 21; z <= 70; z += 4.6) {
      if (Math.abs(x) < 2.5 && z < 40) continue;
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
      semak.push({ x, z, s: 0.7 + R() * 0.9, r: R() * 6.28 });
    }
    D.binaSemak(scene, semak);
    // pokok kelapa di kampung
    [[-28, -32], [-37, -20], [-20, -16], [26, -33], [32, -18], [-12, -31]].forEach(([x, z]) => D.binaKelapa(scene, x, z, R));
    G.kotak.push({ x0: -0.3, x1: 0.3, y0: 0, y1: 6, z0: -0.3, z1: 0.3, lalu: true }); // dummy
    // rumput (bergoyang ditiup angin)
    const nRumput = kualiti === 'tinggi' ? 9000 : kualiti === 'sederhana' ? 3500 : 0;
    if (nRumput) {
      const kotakRumah = G.kotak.slice();
      D.binaRumput(scene, nRumput, (x, z) => {
        if (z < -34 || Math.abs(x) > 62 || z > 70) return false;
        if (Math.abs(x) < 2 && z > -9) return false;
        if (Math.hypot(x, z + 14) < 11) return false;
        for (const k of kotakRumah) if (x > k.x0 - 0.6 && x < k.x1 + 0.6 && z > k.z0 - 0.6 && z < k.z1 + 0.6) return false;
        return true;
      }, D.rawakBenih(99));
    }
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
    G.perlindungan = {
      selatanJauh: setPerlindungan([[-26, 33], [-14, 31], [-5, 34], [7, 32], [17, 33], [28, 31], [-20, 37], [22, 37]], 0, -15),
      selatanTengah: setPerlindungan([[-18, 20], [-8, 18], [4, 19], [13, 17], [22, 20], [-2, 23]], 0, -15),
      selatanDekat: setPerlindungan([[-10, 6], [-3, 4], [6, 5], [12, 7]], 0, -15),
      timurJauh: setPerlindungan([[40, -20], [42, -10], [39, 0], [44, -4]], 15, -14),
      timurDekat: setPerlindungan([[29, -17], [27, -6], [31, -11]], 15, -14),
      barat: setPerlindungan([[-38, -22], [-40, -4], [-36, 2], [-42, -14]], -15, -14),
      sungaiTimur: setPerlindungan([[33, -31], [28, -28], [36, -25], [24, -30.5]], 11, -32),
      sungaiBarat: setPerlindungan([[-14, -30], [-8, -27], [-20, -32]], 11, -32)
    };
    G.titikMuncul = {
      selatan: () => ({ x: (R() - 0.5) * 70, z: 58 + R() * 10 }),
      timur: () => ({ x: 60, z: -28 + R() * 34 }),
      barat: () => ({ x: -60, z: -26 + R() * 30 })
    };
  }

  // lampu & kesan tambahan misi ini
  function binaCahaya() {
    A.binaApi({ id: 'balai', x0: -7, x1: 7, z0: -25, z1: -17, y: 5.2, lampu: { x: 0, y: 6, z: -21, warna: 0xff6a1f, jarak: 38 }, laju: 0.05, bangunan: G.balai.group, warnaKaca: 0xff7a2a });
    A.binaApi({ id: 'berek', x0: 16, x1: 26, z0: -28, z1: -22, y: 4.6, lampu: { x: 21, y: 5, z: -25, warna: 0xff7a2a, jarak: 26 }, laju: 0.045, bangunan: G.berek.group, warnaKaca: 0xff8a3a });
    A.binaKabusSungai(-40);
  }

  // ---------------- peringkat ----------------
  const PERINGKAT = [
    { // 0: bangun
      mula() {
        setObjektif('Pergi ke kubu pasir di hadapan balai', { sasaran: G.posisi.depan });
        dialog('Sarjan Jamil', 'Bangun! Kita diserang! Semua ke posisi! Ke kubu pasir di hadapan balai, cepat!', 5);
        G.gelombang = null;
        G.tembakanJauh = 0.5;
      },
      kemaskini() { if (pergiKe(G.posisi.depan)) seterusnya(); }
    },
    { // 1: gelombang selatan
      mula() {
        dialog('Sarjan Jamil', 'Mereka datang dari ladang getah! Ambil senapang Sten dalam peti itu!', 5);
        setObjektif('Ambil senapang Sten dari peti', { sasaran: { x: G.petiSten.position.x, z: G.petiSten.position.z } });
        mulaGelombang({ jumlah: 12, maks: 6, arah: ['selatan'] });
        G.gelombang.ditahan = !G.adaKedua;
        G.tembakanJauh = 0;
      },
      kemaskini(dt) {
        if (!G.adaKedua) return;
        if (G.gelombang.ditahan) {
          G.gelombang.ditahan = false;
          setObjektif('Pertahankan balai dari arah ladang getah', { kira: true });
          setTimeout(() => G && dialog('Koperal Mohd Yassin', 'Tunduk di belakang karung pasir! Tembak bila mereka muncul!', 4.5), 2500);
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
            mulaGelombang({ jumlah: 11, maks: 6, arah: ['timur', 'timur', 'selatan'] });
            setObjektif('Pertahankan sebelah timur balai', { kira: true });
            setTimeout(() => { if (!G) return; dialog('Koperal Mohd Yassin', 'Polis tambahan, jaga sebelah barat! Jangan tinggalkan posisi!', 4.5); bukaCatatan('polis-tambahan'); }, 3000);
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
        setObjektif('Bantu keluarga keluar dari berek', { sasaran: { x: 18.5, z: -21 } });
        G.gelombang = null; G.tembakanJauh = 0.9;
        G.keluargaKeluar = false;
        // rakan di serambi berpindah dari api
        G.rakan.forEach(r => { if (r.y > 0.5) { r.tuju = { x: 6 + Math.random() * 4, z: -30 - Math.random() * 2 }; r.y = 0; r.o.g.position.y = 0; } });
        G.zon.push({
          x: 18.5, z: -21, r: 2.4, label: 'Bantu keluarga keluar',
          aktif: () => G.peringkat === 3 && !G.keluargaKeluar,
          lakukan: () => {
            G.keluargaKeluar = true; window.Bunyi.klik('ui');
            keluargaLari();
            bukaCatatan('keluarga');
            dialog('Isteri anggota polis', 'Bawa anak-anak ke sampan! Saya boleh menembak. Berikan raifel itu kepada saya!', 5.5);
            setTimeout(() => {
              if (!G) return;
              setObjektif('Pergi ke kubu tepi sungai', { sasaran: G.posisi.sungai });
            }, 2500);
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
        mulaGelombang({ jumlah: 14, maks: 7, arah: ['sungai', 'selatan', 'sungaiBarat', 'timur'] });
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

  function keluargaLari() {
    const titik = [{ x: 6.5, z: -34.5 }, { x: 5.2, z: -35 }, { x: 7.6, z: -35.2 }];
    G.keluarga = [];
    ['wanita', 'budak', 'budak'].forEach((j, i) => {
      const o = D.binaOrang(j, { skala: j === 'budak' ? 0.66 : 1, bayang: G.kualiti === 'tinggi' });
      o.g.position.set(17 + i * 0.6, 0, -21.2); G.scene.add(o.g);
      G.keluarga.push({ o, x: 17 + i * 0.6, z: -21.2, tuju: titik[i], tunduk: 0 });
    });
    // isteri anggota polis mengambil raifel
    const som = binaRakan('wanita', 19, -21.2, 0, 'Isteri anggota polis');
    som.tuju = { x: 12.6, z: -32.2 };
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
    const pos = { 0: { x: 0, z: -14 }, 1: G.posisi.depan, 2: G.posisi.timur, 3: G.posisi.timur, 4: G.posisi.sungai, 5: G.posisi.sungai }[G.peringkat] || G.posisi.depan;
    G.pemain.x = pos.x; G.pemain.z = pos.z - 1.5;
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
  const TITIK_JELAJAH = [
    { id: 'balai', x: -3.2, z: -12.4 },
    { id: 'serangan', x: 0, z: -6.5 },
    { id: 'polis-tambahan', x: -15, z: -10 },
    { id: 'keluarga', x: 18.5, z: -20.5 },
    { id: 'sungai-muar', x: 5, z: -34.8 },
    { id: 'rancangan-briggs', x: -25, z: -21.5 },
    { id: 'darurat', x: 8, z: 24 },
    { id: 'pengganas', x: -10, z: 33 },
    { id: 'lee-enfield', x: 15.8, z: -15.6 },
    { id: 'sten', x: 2.6, z: -11.9 },
    { id: 'bantuan', x: 22, z: -34.5 }
  ];

  // ---------------- rakan & zon ----------------
  function rakan() {
    binaRakan('polis', -2.6, -9.6, 0, 'Sarjan Jamil');
    binaRakan('polis', -4, -15.2, 1.1, 'Konstabel');
    binaRakan('polis', 4.5, -15.2, 1.1, 'Konstabel');
    binaRakan('polis', -15.5, -11.2, 0, 'Koperal Mohd Yassin');
    binaRakan('tambahan', -13.8, -11.8, 0, 'Polis Tambahan');
    binaRakan('tambahan', 16.5, -11.4, 0, 'Polis Tambahan');
  }
  function zon() {
    const SENJATA = A.SENJATA;
    G.zon.push({ x: G.petiSten.position.x, z: G.petiSten.position.z, r: 2.2, label: 'Ambil senapang Sten', aktif: () => !G.adaKedua && !G.jelajah && G.peringkat >= 1, lakukan: () => {
      G.adaKedua = true; G.petiSten.material.color.set(0x2a2016); window.Bunyi.klik('isi');
      tukarSenjata('sten'); bukaCatatan('sten');
      dialog('', 'Tekan Q / TUKAR untuk bertukar antara Lee-Enfield dan Sten.', 4);
    } });
    [[15.8, -14.4], [-15.8, -14.4], [10.4, -34.4], [1.6, -11.6]].forEach(([x, z]) => {
      G.zon.push({ x, z, r: 2.0, label: 'Ambil peluru', aktif: () => !G.jelajah && (G.peluru.raifel.simpanan < SENJATA.raifel.simpanan || (G.adaKedua && G.peluru.sten.simpanan < SENJATA.sten.simpanan)) && (x !== 1.6 || G.adaKedua), lakukan: () => {
        G.peluru.raifel.simpanan = SENJATA.raifel.simpanan; G.peluru.sten.simpanan = SENJATA.sten.simpanan; window.Bunyi.klik('isi');
        dialog('', 'Peluru diisi penuh.', 2);
      } });
    });
    if (!G.jelajah) A.dokumen([
      { id: 'balai', x: -1.6, z: -12.6, label: 'Baca papan notis balai' },
      { id: 'rancangan-briggs', x: -24, z: -21.8, label: 'Kutip surat khabar' },
      { id: 'pengganas', x: 9, z: 14, label: 'Kutip risalah' }
    ]);
  }

  // laluan musuh: senarai set perlindungan ikut tahap
  function laluan(arah) {
    if (arah === 'selatan') return ['selatanJauh', 'selatanTengah', 'selatanDekat'];
    if (arah === 'timur') return ['timurJauh', 'timurDekat'];
    if (arah === 'barat') return ['barat'];
    if (arah === 'sungai') return ['timurJauh', 'sungaiTimur'];
    if (arah === 'sungaiBarat') return ['barat', 'sungaiBarat'];
    return ['selatanJauh'];
  }
  function asalArah(arah) { return arah === 'sungai' ? 'timur' : (arah === 'sungaiBarat' ? 'barat' : arah); }
  function undur(m) { return m.arah === 'timur' || m.arah === 'sungai' ? { x: 70, z: m.z } : (m.arah === 'barat' || m.arah === 'sungaiBarat' ? { x: -70, z: m.z } : { x: m.x, z: 75 }); }

  function kemaskini(dt) {
    if (G.bantuan) G.bantuan.forEach((s, i) => { s.position.x = Math.max(12 + i * 7, s.position.x - dt * 7); s.position.y = -1.0 + Math.sin(G.masa * 1.4 + i) * 0.05; });
  }

  return {
    id: 'bukit-kepong', kempen: 'darurat',
    senjata: ['raifel', 'sten'], musuh: 'pengganas', bunyiMusuh: ['raifel', 'raifel', 'sten'], bunyiRakan: 'raifel',
    pemainMula: { x: 0, z: -13.5, yaw: PI }, jelajahMula: { x: 7, z: -2, yaw: -0.35 },
    catatanMula: ['darurat', 'lee-enfield'], catatanAkhir: 'kenangan', muzik: 'tegang',
    teksJelajah: 'Teroka Bukit Kepong', sasaranMusuh: { x: 0, z: -20 },
    tembakanJauh: { x: 0, z: -10, sasaranZ: -16 },
    suasana: null, bunyiSuasana: { sungai: true, cengkerik: true },
    pasang(api) {
      A = api; G = api.G;
      ({ setObjektif, dialog, mulaGelombang, kemaskiniGelombang, gelombangSelesai, seterusnya, bukaCatatan, pergiKe, setHUD, menang, binaRakan, tukarSenjata } = api);
    },
    binaPeta, binaCahaya, rakan, zon, ulang, laluan, asalArah, undur, kemaskini,
    peringkat: PERINGKAT, jelajah: TITIK_JELAJAH
  };
})();
