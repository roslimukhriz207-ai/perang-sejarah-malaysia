// Perang Sejarah Malaysia - pembina dunia zaman awal (1511 dan abad ke-19):
// kapal layar, gajah perang, masjid beratap tumpang, istana, pagar kayu, jambatan, lela dan gerai.
// Semua model dibina dengan kod; tiada aset luar.
'use strict';

(function () {
  const T = THREE, D = window.Dunia, PI = Math.PI;
  const bahan = D.bahan, warna = D.matWarna;

  function tambah(induk, geo, mat, x, y, z, rx, ry, rz) {
    const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    induk.add(m); return m;
  }
  function bahanBasic(r, g, b) { const m = new T.MeshBasicMaterial({ color: new T.Color(r, g, b) }); D.tandaLinear(m); return m; }

  // ---------- kapal layar Portugis (carrack) ----------
  // dilihat dari jauh di laut: badan tinggi, istana depan & belakang, tiga tiang, layar segi empat dengan pangkah
  let teksturLayar = null;
  function layar() {
    if (!teksturLayar) teksturLayar = D.kanvas(128, 128, (g, w, h) => {
      g.fillStyle = '#d9ccad'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(120,100,70,' + (0.06 + i % 2 * 0.05) + ')'; g.fillRect(i * w / 6, 0, 2, h); }
      g.fillStyle = '#8a1f18'; g.fillRect(w * 0.44, h * 0.18, w * 0.12, h * 0.64); g.fillRect(w * 0.22, h * 0.42, w * 0.56, h * 0.12);
    }, false);
    const m = new T.MeshStandardMaterial({ map: teksturLayar, roughness: 1, side: T.DoubleSide }); return m;
  }
  function binaKapal(scene, x, z, putar, skala) {
    const g = new T.Group();
    const mBadan = bahan('papan', 4, 1); mBadan.color.setRGB(0.42, 0.3, 0.2);
    const mGelap = warna(0x2a1c12), mTali = warna(0x3a2c1c);
    // badan: dibina daripada lengkung pada beberapa keratan
    const titik = [];
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const t = i / n, zz = -14 + t * 28;
      const lebar = 4.2 * Math.pow(Math.sin(Math.min(1, t * 1.15) * PI * 0.5 + 0.0) , 0.6) * (t > 0.85 ? 1 - (t - 0.85) * 3.5 : 1);
      titik.push([zz, Math.max(0.6, lebar)]);
    }
    const geo = new T.BufferGeometry(); const pos = [], idx = [];
    const segK = 8;
    titik.forEach(([zz, lb], i) => {
      const naik = Math.pow(Math.abs(i / n - 0.45) * 2, 2) * 2.2;
      for (let j = 0; j <= segK; j++) { const a = PI * j / segK; pos.push(Math.cos(a) * lb, 3.2 + naik - Math.sin(a) * 4.0, zz); }
    });
    for (let i = 0; i < n; i++) for (let j = 0; j < segK; j++) { const a = i * (segK + 1) + j, b = a + segK + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const uv = []; for (let i = 0; i < pos.length / 3; i++) uv.push(pos[i * 3 + 2] / 6, pos[i * 3 + 1] / 3); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    mBadan.side = T.DoubleSide;
    tambah(g, geo, mBadan, 0, 0, 0);
    tambah(g, new T.BoxGeometry(6.4, 0.3, 24), mGelap, 0, 3.0, 0); // geladak
    tambah(g, new T.BoxGeometry(6.0, 3.2, 7), mBadan, 0, 4.4, -10); // istana belakang
    tambah(g, new T.BoxGeometry(5.6, 2.4, 6), mBadan, 0, 4.0, 10.5); // istana depan
    tambah(g, new T.BoxGeometry(6.2, 0.3, 7.2), mGelap, 0, 6.05, -10);
    // lampu buritan
    const mLampu = bahanBasic(4, 2.4, 0.9);
    [-1.6, 1.6].forEach(xx => tambah(g, new T.BoxGeometry(0.4, 0.6, 0.4), mLampu, xx, 6.6, -13.4));
    // tiang & layar
    const mL = layar();
    [[0, -6, 16, 7], [0, 2, 20, 9], [0, 10, 13, 6]].forEach(([xx, zz, tinggi, lebar], i) => {
      tambah(g, new T.CylinderGeometry(0.22, 0.3, tinggi, 8), mTali, xx, 3 + tinggi / 2, zz);
      [0.42, 0.75].forEach((k, j) => {
        const lw = lebar * (j ? 0.75 : 1), lh = tinggi * 0.28;
        const sail = new T.Mesh(new T.PlaneGeometry(lw, lh, 6, 4), mL);
        const p = sail.geometry.attributes.position; for (let q = 0; q < p.count; q++) { const sx = p.getX(q) / (lw / 2); p.setZ(q, (1 - sx * sx) * 0.9); }
        sail.geometry.computeVertexNormals();
        sail.position.set(xx, 3 + tinggi * k, zz + 0.4); g.add(sail);
        tambah(g, new T.CylinderGeometry(0.08, 0.08, lw + 0.6, 6), mTali, xx, 3 + tinggi * k + lh / 2, zz + 0.3, 0, 0, PI / 2);
      });
      if (i === 0) { const lat = new T.Mesh(new T.CircleGeometry(4, 3), mL); lat.position.set(0, 9, -6.6); lat.rotation.set(0, 0, PI / 2); g.add(lat); }
    });
    // tali-temali (garis nipis)
    const mGaris = new T.LineBasicMaterial({ color: 0x1a140c, transparent: true, opacity: 0.6 });
    const titikG = [];
    [[-6, 16], [2, 20], [10, 13]].forEach(([zz, t]) => { titikG.push(0, 3 + t, zz, 3.6, 3.4, zz - 2, 0, 3 + t, zz, -3.6, 3.4, zz - 2, 0, 3 + t, zz, 0, 4, zz + 6); });
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(titikG, 3));
    g.add(new T.LineSegments(gg, mGaris));
    // meriam di sisi
    for (let i = 0; i < 4; i++) [-1, 1].forEach(sd => tambah(g, new T.CylinderGeometry(0.16, 0.2, 1.2, 8), warna(0x1d1d1f, 'logam'), sd * 3.9, 2.2, -6 + i * 4, 0, 0, PI / 2));
    g.position.set(x, -1.6, z); g.rotation.y = putar || 0; g.scale.setScalar(skala || 1);
    if (scene) scene.add(g);
    return g;
  }

  // ---------- gajah perang ----------
  function binaGajah(scene, opsyen) {
    opsyen = opsyen || {};
    const g = new T.Group();
    const mKulit = bahan('kulit', 2, 2); mKulit.color.setRGB(0.42, 0.39, 0.37); mKulit.roughness = 0.95;
    const mGading = warna(0xe8e0cc), mKain = warna(opsyen.warnaKain || 0xb08a2a, 'kain'), mMerah = warna(0x8a1f18, 'kain'), mKayu = warna(0x4a2e18);
    const badan = new T.Group(); badan.position.y = 1.9; g.add(badan);
    const tubuh = new T.Mesh(new T.SphereGeometry(1, 20, 14), mKulit); tubuh.scale.set(1.15, 1.05, 1.7); badan.add(tubuh);
    const kepala = new T.Group(); kepala.position.set(0, 0.55, 1.65); badan.add(kepala);
    const k = new T.Mesh(new T.SphereGeometry(0.72, 16, 12), mKulit); k.scale.set(0.9, 1, 0.95); kepala.add(k);
    [-1, 1].forEach(sd => {
      const telinga = new T.Mesh(new T.SphereGeometry(0.7, 12, 8), mKulit); telinga.scale.set(0.12, 0.9, 0.75); telinga.position.set(sd * 0.72, 0.05, -0.2); telinga.rotation.y = sd * 0.35; kepala.add(telinga);
      const gading = new T.Mesh(new T.ConeGeometry(0.08, 0.9, 8), mGading); gading.position.set(sd * 0.28, -0.5, 0.55); gading.rotation.set(2.0, 0, sd * 0.15); kepala.add(gading);
      const mata = new T.Mesh(new T.SphereGeometry(0.05, 8, 6), warna(0x0d0a08)); mata.position.set(sd * 0.45, 0.15, 0.48); kepala.add(mata);
    });
    // belalai: rantai segmen supaya boleh dilenturkan
    const belalai = []; let induk = kepala;
    for (let i = 0; i < 6; i++) {
      const s = new T.Group(); s.position.set(0, i === 0 ? -0.35 : -0.32, i === 0 ? 0.55 : 0); induk.add(s);
      const r = 0.26 - i * 0.032;
      const m = new T.Mesh(new T.CylinderGeometry(r, r - 0.03, 0.36, 10), mKulit); m.position.y = -0.16; s.add(m);
      belalai.push(s); induk = s;
    }
    // kaki
    const kaki = [];
    [[-0.62, 0.95], [0.62, 0.95], [-0.62, -0.95], [0.62, -0.95]].forEach(([x, z]) => {
      const p = new T.Group(); p.position.set(x, 1.0, z); g.add(p);
      const m = new T.Mesh(new T.CylinderGeometry(0.32, 0.3, 1.9, 12), mKulit); m.position.y = -0.5; p.add(m);
      const tapak = new T.Mesh(new T.CylinderGeometry(0.34, 0.36, 0.14, 12), warna(0x5a5048)); tapak.position.y = -1.4; p.add(tapak);
      kaki.push(p);
    });
    const ekor = new T.Mesh(new T.CylinderGeometry(0.04, 0.02, 1.0, 6), mKulit); ekor.position.set(0, 0.4, -1.75); ekor.rotation.x = 0.3; badan.add(ekor);
    // pelana, kain hiasan dan rengga (howdah)
    const kain = new T.Mesh(new T.BoxGeometry(2.3, 1.1, 2.0), mKain); kain.position.set(0, 0.55, -0.1); badan.add(kain);
    const tepi = new T.Mesh(new T.BoxGeometry(2.35, 0.12, 2.05), mMerah); tepi.position.set(0, 0.02, -0.1); badan.add(tepi);
    const rengga = new T.Group(); rengga.position.set(0, 1.15, -0.2); badan.add(rengga);
    tambah(rengga, new T.BoxGeometry(1.5, 0.5, 1.5), mKayu, 0, 0.25, 0);
    [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]].forEach(([x, z]) => tambah(rengga, new T.CylinderGeometry(0.04, 0.04, 1.2, 6), mKayu, x, 0.9, z));
    tambah(rengga, new T.ConeGeometry(1.15, 0.6, 4), mKain, 0, 1.75, 0, 0, PI / 4, 0);
    // penunggang
    if (opsyen.penunggang !== false) {
      const o = D.binaOrang('melaka', { senjata: true, senjataJenis: 'tombak' }); o.g.position.set(0, 2.15, 1.05); o.g.scale.setScalar(0.95); badan.add(o.g);
      D.animOrang(o, 0, 0, 0.75, true);
    }
    const G = { g, badan, kaki, belalai, kepala, fasa: Math.random() * 6 };
    G.anim = function (dt, laju) {
      G.fasa += dt * (1.6 + laju * 3);
      const a = Math.sin(G.fasa) * 0.35 * Math.min(1, laju);
      kaki[0].rotation.x = a; kaki[3].rotation.x = a; kaki[1].rotation.x = -a; kaki[2].rotation.x = -a;
      badan.position.y = 1.9 + Math.abs(Math.cos(G.fasa)) * 0.08 * laju;
      badan.rotation.z = Math.sin(G.fasa) * 0.03 * laju;
      const naik = opsyen.angkatBelalai ? opsyen.angkatBelalai() : 0;
      belalai.forEach((s, i) => { s.rotation.x = Math.sin(G.fasa * 0.7 + i * 0.5) * 0.12 - naik * (0.35 - i * 0.02); });
      kepala.rotation.x = -naik * 0.2;
    };
    G.anim(0, 0);
    g.traverse(m => { if (m.isMesh) { m.castShadow = !!opsyen.bayang; } });
    if (scene) scene.add(g);
    return G;
  }

  // ---------- masjid beratap tumpang tiga lapis di atas alas batu ----------
  function binaMasjid(scene, x, z, saiz, bayang) {
    const g = new T.Group(); const s = saiz || 12;
    const mBatu = bahan('laterit', s / 3, 1); const mPapan = bahan('papan', s / 3, 1.5); const mAtap = bahan('atap', 4, 2);
    const mKayu = warna(0x3b2a1a), mPutih = warna(0xd8cfb8);
    tambah(g, new T.BoxGeometry(s + 2, 1.1, s + 2), mBatu, 0, 0.55, 0);
    tambah(g, new T.BoxGeometry(3, 0.55, 2), mBatu, 0, 0.28, s / 2 + 2); // tangga
    tambah(g, new T.BoxGeometry(s, 2.6, s), mPapan, 0, 1.1 + 1.3, 0);
    for (let i = 0; i < 5; i++) [-1, 1].forEach(sd => { tambah(g, new T.CylinderGeometry(0.16, 0.16, 2.8, 8), mKayu, -s / 2 + 0.2 + i * (s - 0.4) / 4, 2.5, sd * (s / 2 + 0.05)); });
    // pintu & tingkap gelap
    tambah(g, new T.BoxGeometry(1.6, 2.0, 0.12), warna(0x120c08), 0, 2.1, s / 2 + 0.02);
    [-1, 1].forEach(sd => tambah(g, new T.BoxGeometry(1.0, 0.9, 0.12), warna(0x120c08), sd * s * 0.3, 2.6, s / 2 + 0.02));
    // bumbung tumpang
    let y = 3.7;
    // setiap lapis: piramid beratap; lapis bawah dipotong (frustum) supaya lapis atas duduk di atasnya
    [[s * 0.85, s * 0.42, 2.4], [s * 0.5, s * 0.24, 2.0], [s * 0.3, 0.05, 2.4]].forEach(([r1, r2, t], i) => {
      tambah(g, new T.CylinderGeometry(r2, r1, t, 4, 1, i < 2), mAtap, 0, y + t / 2, 0, 0, PI / 4, 0);
      if (i < 2) tambah(g, new T.BoxGeometry(r2 * 1.25, 0.8, r2 * 1.25), mPapan, 0, y + t + 0.25, 0);
      y += t + (i < 2 ? 0.55 : 0);
    });
    tambah(g, new T.CylinderGeometry(0.06, 0.2, 1.1, 8), mPutih, 0, y + 0.4, 0); // mahkota (buah butun)
    tambah(g, new T.SphereGeometry(0.18, 10, 8), mPutih, 0, y + 1.0, 0);
    g.position.set(x, 0, z);
    g.traverse(m => { if (m.isMesh) { m.castShadow = !!bayang; m.receiveShadow = !!bayang; } });
    if (scene) scene.add(g);
    return { group: g, kotak: { x0: x - s / 2 - 1, x1: x + s / 2 + 1, y0: 0, y1: 8, z0: z - s / 2 - 1, z1: z + s / 2 + 1 } };
  }

  // ---------- pagar kayu runcing (kubu kayu) dari titik A ke B ----------
  // tinggi rendah (~1.25 m) boleh ditembak dari belakangnya; tinggi (> 2 m) menjadi tembok
  function binaPagarKayu(scene, ax, az, bx, bz, tinggi, bayang) {
    const dx = bx - ax, dz = bz - az, panjang = Math.hypot(dx, dz), n = Math.max(2, Math.round(panjang / 0.26));
    const mat = bahan('kulit', 1, 2);
    const geo = new T.CylinderGeometry(0.12, 0.13, tinggi, 7); geo.translate(0, tinggi / 2, 0);
    const hujung = new T.ConeGeometry(0.12, 0.3, 7); hujung.translate(0, tinggi + 0.15, 0);
    const im = new T.InstancedMesh(geo, mat, n), imH = new T.InstancedMesh(hujung, mat, n);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3();
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const h = 0.88 + Math.random() * 0.2;
      e.set((Math.random() - 0.5) * 0.06, Math.random() * 6, (Math.random() - 0.5) * 0.06); q.setFromEuler(e);
      v.set(ax + dx * t, 0, az + dz * t); sc.set(1, h, 1); m4.compose(v, q, sc); im.setMatrixAt(i, m4); imH.setMatrixAt(i, m4);
    }
    im.instanceMatrix.needsUpdate = true; imH.instanceMatrix.needsUpdate = true;
    if (bayang) { im.castShadow = im.receiveShadow = true; }
    scene.add(im); scene.add(imH);
    // palang melintang
    const palang = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, panjang, 6), warna(0x3a2814));
    palang.position.set(ax + dx / 2, tinggi * 0.7, az + dz / 2); palang.rotation.set(0, -Math.atan2(dz, dx), PI / 2); scene.add(palang);
    // kotak pelanggaran mengikut segmen
    const kotak = []; const nk = Math.max(1, Math.round(panjang / 1.5));
    for (let i = 0; i < nk; i++) {
      const t0 = i / nk, t1 = (i + 1) / nk;
      const x0 = ax + dx * t0, x1 = ax + dx * t1, z0 = az + dz * t0, z1 = az + dz * t1;
      kotak.push({ x0: Math.min(x0, x1) - 0.16, x1: Math.max(x0, x1) + 0.16, y0: 0, y1: tinggi + 0.1, z0: Math.min(z0, z1) - 0.16, z1: Math.max(z0, z1) + 0.16, rendah: tinggi < 1.6 });
    }
    return kotak;
  }

  // ---------- jambatan kayu merentasi sungai (paksi x), di z ----------
  function binaJambatan(scene, x0, x1, z, lebar, bayang) {
    const g = new T.Group(); const panjang = x1 - x0;
    const mPapan = bahan('papan', panjang / 1.5, lebar / 2); const mTiang = warna(0x2e2014);
    tambah(g, new T.BoxGeometry(panjang, 0.18, lebar), mPapan, x0 + panjang / 2, 0.02, z);
    const n = Math.max(2, Math.round(panjang / 3));
    for (let i = 0; i <= n; i++) {
      const x = x0 + i * panjang / n;
      [-1, 1].forEach(sd => {
        tambah(g, new T.CylinderGeometry(0.14, 0.16, 2.6, 8), mTiang, x, -1.0, z + sd * (lebar / 2 - 0.1));
        tambah(g, new T.BoxGeometry(0.12, 1.0, 0.12), mTiang, x, 0.55, z + sd * (lebar / 2 - 0.05));
      });
    }
    [-1, 1].forEach(sd => tambah(g, new T.BoxGeometry(panjang, 0.1, 0.1), mTiang, x0 + panjang / 2, 1.0, z + sd * (lebar / 2 - 0.05)));
    [-1, 1].forEach(sd => tambah(g, new T.BoxGeometry(panjang, 0.07, 0.07), mTiang, x0 + panjang / 2, 0.55, z + sd * (lebar / 2 - 0.05)));
    g.traverse(m => { if (m.isMesh) { m.castShadow = !!bayang; m.receiveShadow = !!bayang; } });
    scene.add(g);
    return g;
  }

  // ---------- lela / rentaka: meriam kecil tembaga di atas tiang berputar ----------
  function binaLela(scene, x, z, putar) {
    const g = new T.Group();
    const mTembaga = warna(0xa0782e, 'logam'), mKayu = warna(0x3a2814);
    tambah(g, new T.CylinderGeometry(0.16, 0.2, 1.0, 8), mKayu, 0, 0.5, 0);
    const kepala = new T.Group(); kepala.position.y = 1.05; g.add(kepala);
    tambah(kepala, new T.TorusGeometry(0.12, 0.025, 5, 10, PI), mTembaga, 0, 0, 0, 0, PI / 2, 0);
    tambah(kepala, new T.CylinderGeometry(0.075, 0.1, 1.3, 12), mTembaga, 0, 0.08, 0.2, PI / 2, 0, 0);
    tambah(kepala, new T.CylinderGeometry(0.1, 0.1, 0.06, 12), mTembaga, 0, 0.08, 0.84, PI / 2, 0, 0);
    tambah(kepala, new T.CylinderGeometry(0.11, 0.11, 0.05, 12), mTembaga, 0, 0.08, 0.1, PI / 2, 0, 0);
    tambah(kepala, new T.CylinderGeometry(0.02, 0.02, 0.6, 6), mKayu, 0, 0.08, -0.7, PI / 2, 0, 0); // pemegang ekor
    const muncung = new T.Object3D(); muncung.position.set(0, 0.08, 0.9); kepala.add(muncung);
    g.position.set(x, 0, z); g.rotation.y = putar || 0;
    scene.add(g);
    const kotak = { x0: x - 0.3, x1: x + 0.3, y0: 0, y1: 1.2, z0: z - 0.3, z1: z + 0.3, rendah: true };
    // peluru: tiang, dan laras di atasnya mengikut arah lela
    kotak.peluru = [{ x0: x - 0.18, x1: x + 0.18, y0: 0, y1: 1.05, z0: z - 0.18, z1: z + 0.18 }];
    for (const t of [-0.35, -0.1, 0.15, 0.4, 0.65, 0.8]) {
      const lx = x + Math.sin(putar || 0) * t, lz = z + Math.cos(putar || 0) * t;
      kotak.peluru.push({ x0: lx - 0.11, x1: lx + 0.11, y0: 1.03, y1: 1.23, z0: lz - 0.11, z1: lz + 0.11 });
    }
    return { g, kepala, muncung, kotak };
  }

  // ---------- gerai pasar: tiang, atap nipah, tempayan dan guni ----------
  function binaGerai(scene, x, z, putar, R) {
    const g = new T.Group(); const mKayu = warna(0x3b2a1a), mAtap = bahan('atap', 2, 1);
    [[-1.4, -1], [1.4, -1], [-1.4, 1], [1.4, 1]].forEach(([a, b]) => tambah(g, new T.CylinderGeometry(0.07, 0.08, 2.4, 6), mKayu, a, 1.2, b));
    const atap = tambah(g, new T.ConeGeometry(2.4, 0.9, 4, 1, true), mAtap, 0, 2.75, 0, 0, PI / 4, 0); atap.scale.set(1.25, 1, 0.95);
    tambah(g, new T.BoxGeometry(2.6, 0.08, 1.4), bahan('papan', 1, 1), 0, 0.85, 0);
    const mTanah = warna(0x7a4a2a), mGuni = warna(0x8a7a5a, 'kain');
    for (let i = 0; i < 3; i++) tambah(g, new T.SphereGeometry(0.25, 10, 8), mTanah, -0.8 + i * 0.8, 1.15, 0, 0, 0, 0).scale.set(1, 1.2, 1);
    for (let i = 0; i < 2; i++) tambah(g, new T.SphereGeometry(0.3, 8, 6), mGuni, -1.2 + i * 2.4, 0.3, 1.2).scale.set(1, 1.3, 0.8);
    g.position.set(x, 0, z); g.rotation.y = putar || 0; scene.add(g);
    // peluru dihentikan oleh meja, tempayan dan guni; selebihnya terbuka
    const c = Math.cos(putar || 0), s = Math.sin(putar || 0);
    const keping = (a, b, ha, hb, y0, y1) => { const px = x + a * c + b * s, pz = z - a * s + b * c; return { x0: px - ha, x1: px + ha, y0, y1, z0: pz - hb, z1: pz + hb }; };
    const peluru = [keping(0, 0, 1.3, 0.7, 0.81, 0.89)];
    for (let i = 0; i < 3; i++) peluru.push(keping(-0.8 + i * 0.8, 0, 0.2, 0.2, 0.89, 1.4));
    for (let i = 0; i < 2; i++) peluru.push(keping(-1.2 + i * 2.4, 1.2, 0.26, 0.2, 0, 0.62));
    return { x0: x - 1.6, x1: x + 1.6, y0: 0, y1: 2.6, z0: z - 1.3, z1: z + 1.3, rendah: true, peluru };
  }

  // ---------- ranjau (caltrop) & pancang di pantai ----------
  function binaRanjau(scene, x0, x1, z0, z1, n, R, buluh) {
    const geo = buluh ? new T.CylinderGeometry(0.0, 0.035, 0.7, 5) : new T.ConeGeometry(0.06, 0.32, 4), mat = buluh ? warna(0x8a7a3a) : warna(0x2a2a2a, 'logam');
    const im = new T.InstancedMesh(geo, mat, n * 3);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s = new T.Vector3(1, 1, 1);
    let k = 0;
    for (let i = 0; i < n; i++) {
      const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0);
      for (let j = 0; j < 3; j++) { e.set((R() - 0.5) * (buluh ? 0.6 : 1.6), R() * 6, (R() - 0.5) * (buluh ? 0.6 : 1.6)); q.setFromEuler(e); v.set(x + (buluh ? (R() - 0.5) * 0.4 : 0), buluh ? 0.3 : 0.08, z + (buluh ? (R() - 0.5) * 0.4 : 0)); m4.compose(v, q, s); im.setMatrixAt(k++, m4); }
    }
    im.instanceMatrix.needsUpdate = true; scene.add(im);
    if (buluh) return;
    // pancang condong ke laut
    const mP = warna(0x3a2a1a);
    for (let i = 0; i < n / 3; i++) { const p = new T.Mesh(new T.CylinderGeometry(0.05, 0.1, 1.6, 5), mP); p.position.set(x0 + R() * (x1 - x0), 0.5, z0 + R() * (z1 - z0)); p.rotation.set(-0.6 + R() * 0.2, 0, (R() - 0.5) * 0.3); scene.add(p); }
  }

  // ---------- bendera / panji di tiang ----------
  function binaPanji(scene, x, z, tinggi, warnaPanji) {
    const g = new T.Group();
    tambah(g, new T.CylinderGeometry(0.05, 0.06, tinggi, 6), warna(0x3a2814), 0, tinggi / 2, 0);
    const kain = new T.Mesh(new T.PlaneGeometry(1.6, 0.7, 8, 2), warna(warnaPanji || 0xd8a020, 'kain'));
    kain.material.side = T.DoubleSide; kain.position.set(0.8, tinggi - 0.4, 0); g.add(kain);
    g.position.set(x, 0, z); scene.add(g);
    g.userData.kain = kain;
    return g;
  }

  Object.assign(D, { binaKapal, binaGajah, binaMasjid, binaPagarKayu, binaJambatan, binaLela, binaGerai, binaRanjau, binaPanji });
})();
