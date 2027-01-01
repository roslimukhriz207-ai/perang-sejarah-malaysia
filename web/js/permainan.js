// Perang Sejarah Malaysia - enjin permainan. Setiap misi (peta, watak, peringkat) ada dalam js/misi/*.js.
'use strict';

window.Permainan = (function () {
  const T = THREE, D = window.Dunia, S = window.SEJARAH;
  const PI = Math.PI;
  const $ = (id) => document.getElementById(id);
  const hadkan = (v, a, b) => v < a ? a : (v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------------- keadaan ----------------
  let G = null; // semua keadaan satu permainan

  const KESUKARAN = {
    mudah: { tepat: 0.55, rosak: 0.6, bilangan: 0.75 },
    biasa: { tepat: 1, rosak: 1, bilangan: 1 },
    sukar: { tepat: 1.45, rosak: 1.25, bilangan: 1.25 }
  };

  // Apa yang pemain nampak ialah apa yang dikenakan: silang pada badan musuh bermakna kena pada jarak pertempuran biasa, juga tanpa membidik (seraknya),
  // dan satu kena daripada mana-mana senjata menumpaskan musuh (rosak 100 = nyawa musuh). Membidik sentiasa lebih tepat.
  const SENJATA = window.SENJATA_DEF = {
    raifel: { nama: 'Lee-Enfield', kelopak: 10, simpanan: 40, selang: 0.95, isi: 2.8, rosak: 100, seraknya: 0.007, seraknyaBidik: 0.0015, sentak: 0.055, fov: 46, auto: false, bolt: true, berat: true },
    sten: { nama: 'Sten', kelopak: 32, simpanan: 128, selang: 0.115, isi: 2.3, rosak: 100, seraknya: 0.012, seraknyaBidik: 0.009, sentak: 0.014, fov: 58, auto: true },
    // zaman Melaka: senapang sumbu (sumbu dinyalakan, sedikit tunda sebelum meletup) dan pemuras (peluru serak)
    istinggar: { nama: 'Istinggar', kelopak: 1, simpanan: 30, selang: 0.5, isi: 2.9, rosak: 120, seraknya: 0.009, seraknyaBidik: 0.003, sentak: 0.09, fov: 48, auto: false, tunda: 0.14, asap: 7, bunyi: 'istinggar', berat: true },
    // zaman Perang Perak: senapang lantak (batu api) dan Snider-Enfield (diisi dari belakang)
    senapang: { nama: 'Senapang lantak', kelopak: 1, simpanan: 30, selang: 0.5, isi: 2.6, rosak: 110, seraknya: 0.009, seraknyaBidik: 0.003, sentak: 0.085, fov: 50, auto: false, asap: 6, bunyi: 'istinggar', berat: true, model: 'lantak' },
    snider: { nama: 'Snider-Enfield', kelopak: 1, simpanan: 40, selang: 0.4, isi: 1.5, rosak: 110, seraknya: 0.007, seraknyaBidik: 0.002, sentak: 0.06, fov: 46, auto: false, asap: 3, bunyi: 'raifel', berat: true, model: 'raifel' },
    // Perang Dunia Kedua, Konfrontasi dan Op Daulat
    bren: { nama: 'Bren', kelopak: 30, simpanan: 150, selang: 0.12, isi: 3.0, rosak: 100, seraknya: 0.012, seraknyaBidik: 0.008, sentak: 0.022, fov: 54, auto: true, bunyi: 'mesingan', model: 'bren' },
    slr: { nama: 'SLR L1A1', kelopak: 20, simpanan: 100, selang: 0.17, isi: 2.4, rosak: 100, seraknya: 0.007, seraknyaBidik: 0.003, sentak: 0.04, fov: 46, auto: false, bunyi: 'raifel', model: 'slr' },
    m4: { nama: 'M4', kelopak: 30, simpanan: 180, selang: 0.085, isi: 2.2, rosak: 100, seraknya: 0.009, seraknyaBidik: 0.003, sentak: 0.014, fov: 42, auto: true, bunyi: 'moden', model: 'm4' },
    gpmg: { nama: 'GPMG', kelopak: 100, simpanan: 200, selang: 0.075, isi: 4.0, rosak: 100, seraknya: 0.012, seraknyaBidik: 0.009, sentak: 0.02, fov: 56, auto: true, bunyi: 'mesingan', model: 'bren' },
    pemuras: { nama: 'Pemuras', kelopak: 1, simpanan: 18, selang: 0.5, isi: 2.3, rosak: 100, pelet: 7, seraknya: 0.075, seraknyaBidik: 0.055, sentak: 0.12, fov: 62, auto: false, asap: 6, bunyi: 'istinggar', berat: true }
  };

  // ---------------- input ----------------
  const kekunci = {};
  const input = { gerakX: 0, gerakZ: 0, lihatX: 0, lihatY: 0, tembak: false, bidik: false, bidikTogol: false, tunduk: false, lari: false };
  let sentuh = { joy: null, lihat: null };
  let pengendali = [];

  function dengar(sasaran, jenis, fn, o) { sasaran.addEventListener(jenis, fn, o); pengendali.push([sasaran, jenis, fn, o]); }
  function buangDengar() { pengendali.forEach(([s, j, f, o]) => s.removeEventListener(j, f, o)); pengendali = []; }

  // lepaskan semua kekunci dan butang. Pelayar tidak menghantar keyup apabila tetingkap hilang fokus.
  function lepaskanKawalan() {
    for (const k in kekunci) kekunci[k] = false;
    Object.assign(input, { gerakX: 0, gerakZ: 0, lihatX: 0, lihatY: 0, tembak: false, bidik: false, lari: false });
  }
  // semua permintaan jeda melalui sini: tiada jeda semasa kad catatan, selepas tewas atau selepas misi selesai
  function mintaJeda() { if (G && G.mula && !G.jeda && !G.kad && !G.kalah && !G.tamat) G.cb.jeda(); }

  function pasangInput() {
    const kekunciPermainan = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR', 'KeyQ', 'KeyE', 'KeyC', 'KeyH', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Digit1', 'Digit2', 'Tab'];
    dengar(window, 'keydown', (e) => {
      if (!G || G.jeda || G.kad) return;
      if (kekunciPermainan.includes(e.code)) e.preventDefault();
      if (e.repeat && e.code !== 'KeyW' && e.code !== 'KeyA' && e.code !== 'KeyS' && e.code !== 'KeyD') return;
      kekunci[e.code] = true;
      if (e.code === 'KeyR') isiSemula();
      if (e.code === 'KeyQ' || e.code === 'Digit1' || e.code === 'Digit2') tukarSenjata(e.code === 'Digit1' ? G.senjataList[0] : e.code === 'Digit2' ? G.senjataList[1] : null);
      if (e.code === 'KeyE') guna();
      if (e.code === 'KeyC') { input.tunduk = !input.tunduk; }
      if (e.code === 'KeyH') { const p = $('panduanKekunci'); if (p) p.classList.toggle('nampak'); }
      if (e.code === 'Escape' || e.code === 'KeyP') mintaJeda();
    });
    // tetikus sebenar (bukan sentuhan) menukar ke mod komputer
    dengar(window, 'pointerdown', (e) => {
      if (!G) return;
      if (e.pointerType === 'mouse' && G.sentuhan) { G.sentuhan = false; document.body.classList.remove('modSentuh'); kemaskiniKlikMula(); }
      else if (e.pointerType === 'touch' && !G.sentuhan) { G.sentuhan = true; document.body.classList.add('modSentuh'); }
    }, true);
    dengar(window, 'keyup', (e) => { kekunci[e.code] = false; });
    dengar(window, 'blur', lepaskanKawalan);
    dengar(document, 'visibilitychange', () => { if (document.hidden) mintaJeda(); });
    const kan = G.renderer.domElement;
    dengar(kan, 'mousedown', (e) => {
      if (G.sentuhan) return;
      if (document.pointerLockElement !== kan) { kunciTetikus(); return; }
      if (e.button === 0) input.tembak = true;
      if (e.button === 2) input.bidik = true;
    });
    dengar(window, 'mouseup', (e) => { if (e.button === 0) input.tembak = false; if (e.button === 2) input.bidik = false; });
    dengar(kan, 'contextmenu', (e) => e.preventDefault());
    dengar(window, 'mousemove', (e) => {
      if (!G || G.sentuhan) return;
      if (document.pointerLockElement === kan) { input.lihatX += e.movementX; input.lihatY += e.movementY; }
    });
    let masaRoda = 0;
    dengar(window, 'wheel', () => { if (!G || G.jeda || performance.now() - masaRoda < 350) return; masaRoda = performance.now(); tukarSenjata(null); }, { passive: true });
    dengar(document, 'pointerlockchange', () => {
      if (!G || G.sentuhan) return;
      if (document.pointerLockElement !== kan) mintaJeda();
      if (document.pointerLockElement !== kan) { input.tembak = false; input.bidik = false; }
      kemaskiniKlikMula();
    });

    // ---- kawalan sentuh ----
    const lapisan = $('sentuh');
    const joyZon = $('joyZon'), joyTombol = $('joyTombol'), joyAsas = $('joyAsas');
    dengar(lapisan, 'touchstart', (e) => {
      G.sentuhan = true; document.body.classList.add('modSentuh');
      for (const t of e.changedTouches) {
        const el = document.elementFromPoint(t.clientX, t.clientY);
        if (el && el.closest('.btn-sentuh')) continue;
        if (t.clientX < window.innerWidth * 0.42 && !sentuh.joy) {
          sentuh.joy = { id: t.identifier, x: t.clientX, y: t.clientY };
          joyAsas.style.left = t.clientX + 'px'; joyAsas.style.top = t.clientY + 'px'; joyAsas.classList.add('aktif');
          joyTombol.style.transform = 'translate(-50%,-50%)';
        } else if (!sentuh.lihat) {
          sentuh.lihat = { id: t.identifier, x: t.clientX, y: t.clientY };
        }
      }
      e.preventDefault();
    }, { passive: false });
    dengar(lapisan, 'touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (sentuh.joy && t.identifier === sentuh.joy.id) {
          let dx = t.clientX - sentuh.joy.x, dy = t.clientY - sentuh.joy.y;
          const r = 55, d = Math.hypot(dx, dy); if (d > r) { dx *= r / d; dy *= r / d; }
          input.gerakX = dx / r; input.gerakZ = dy / r;
          input.lari = d > r * 1.6;
          joyTombol.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
        } else if (sentuh.lihat && t.identifier === sentuh.lihat.id) {
          input.lihatX += (t.clientX - sentuh.lihat.x) * 2.2; input.lihatY += (t.clientY - sentuh.lihat.y) * 2.2;
          sentuh.lihat.x = t.clientX; sentuh.lihat.y = t.clientY;
        }
      }
      e.preventDefault();
    }, { passive: false });
    const tamatSentuh = (e) => {
      for (const t of e.changedTouches) {
        if (sentuh.joy && t.identifier === sentuh.joy.id) { sentuh.joy = null; input.gerakX = input.gerakZ = 0; input.lari = false; joyAsas.classList.remove('aktif'); }
        if (sentuh.lihat && t.identifier === sentuh.lihat.id) sentuh.lihat = null;
      }
    };
    dengar(lapisan, 'touchend', tamatSentuh); dengar(lapisan, 'touchcancel', tamatSentuh);
    // butang
    function butang(id, turun, naik) {
      const b = $(id); if (!b) return;
      dengar(b, 'touchstart', (e) => { e.preventDefault(); e.stopPropagation(); G.sentuhan = true; document.body.classList.add('modSentuh'); b.classList.add('tekan'); turun();
        // benarkan butang tembak juga menggerakkan pandangan
        if (id === 'btnTembak') { const t = e.changedTouches[0]; b._t = { id: t.identifier, x: t.clientX, y: t.clientY }; }
      }, { passive: false });
      dengar(b, 'touchmove', (e) => {
        if (id !== 'btnTembak' || !b._t) return;
        for (const t of e.changedTouches) if (t.identifier === b._t.id) { input.lihatX += (t.clientX - b._t.x) * 2.2; input.lihatY += (t.clientY - b._t.y) * 2.2; b._t.x = t.clientX; b._t.y = t.clientY; }
        e.preventDefault();
      }, { passive: false });
      const lepas = (e) => { e.preventDefault(); b.classList.remove('tekan'); b._t = null; if (naik) naik(); };
      dengar(b, 'touchend', lepas, { passive: false }); dengar(b, 'touchcancel', lepas, { passive: false });
    }
    butang('btnTembak', () => { input.tembak = true; }, () => { input.tembak = false; });
    butang('btnBidik', () => { input.bidikTogol = !input.bidikTogol; $('btnBidik').classList.toggle('hidup', input.bidikTogol); });
    butang('btnIsi', () => isiSemula());
    butang('btnTukar', () => tukarSenjata(null));
    butang('btnTunduk', () => { input.tunduk = !input.tunduk; $('btnTunduk').classList.toggle('hidup', input.tunduk); });
    butang('btnGuna', () => guna());
    butang('btnJeda', mintaJeda);
  }

  // ---------------- geometri dunia: pelanggaran & sinar ----------------
  function sinarKotak(ox, oy, oz, dx, dy, dz, maxT, b) {
    let tmin = 0, tmax = maxT, t1, t2, tt;
    if (Math.abs(dx) < 1e-9) { if (ox < b.x0 || ox > b.x1) return Infinity; }
    else { t1 = (b.x0 - ox) / dx; t2 = (b.x1 - ox) / dx; if (t1 > t2) { tt = t1; t1 = t2; t2 = tt; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return Infinity; }
    if (Math.abs(dy) < 1e-9) { if (oy < b.y0 || oy > b.y1) return Infinity; }
    else { t1 = (b.y0 - oy) / dy; t2 = (b.y1 - oy) / dy; if (t1 > t2) { tt = t1; t1 = t2; t2 = tt; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return Infinity; }
    if (Math.abs(dz) < 1e-9) { if (oz < b.z0 || oz > b.z1) return Infinity; }
    else { t1 = (b.z0 - oz) / dz; t2 = (b.z1 - oz) / dz; if (t1 > t2) { tt = t1; t1 = t2; t2 = tt; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return Infinity; }
    return tmin;
  }
  // kotak.peluru: bentuk yang menghentikan peluru dan pandangan jika ia lebih kecil daripada kotak berjalan (rumah bertiang, karung pasir, tong)
  function sinarDunia(ox, oy, oz, dx, dy, dz, maxT) {
    let terdekat = maxT, kena = null;
    const uji = b => { const t = sinarKotak(ox, oy, oz, dx, dy, dz, terdekat, b); if (t < terdekat) { terdekat = t; kena = b; } };
    for (const b of G.kotak) {
      if (b.tembus) continue;
      if (b.peluru) b.peluru.forEach(uji); else uji(b);
    }
    // tanah
    if (dy < -1e-6) { const tg = -oy / dy; if (tg < terdekat) { terdekat = tg; kena = 'tanah'; } }
    return { t: terdekat, kena };
  }
  function sinarSilinder(ox, oy, oz, dx, dy, dz, cx, cz, r, y0, y1) {
    const px = ox - cx, pz = oz - cz;
    const a = dx * dx + dz * dz; if (a < 1e-9) return Infinity;
    const b = 2 * (px * dx + pz * dz), c = px * px + pz * pz - r * r;
    const disc = b * b - 4 * a * c; if (disc < 0) return Infinity;
    const sq = Math.sqrt(disc);
    let t = (-b - sq) / (2 * a); if (t < 0) t = (-b + sq) / (2 * a); if (t < 0) return Infinity;
    const y = oy + dy * t; if (y < y0 || y > y1) return Infinity;
    return t;
  }
  function nampak(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az; const d = Math.hypot(dx, dy, dz);
    const r = sinarDunia(ax, ay, az, dx / d, dy / d, dz / d, d);
    return r.t >= d - 0.05;
  }
  function tolak(p, r) {
    for (const b of G.kotak) {
      if (b.lalu) continue;
      if (p.x + r < b.x0 || p.x - r > b.x1 || p.z + r < b.z0 || p.z - r > b.z1) continue;
      const cx = hadkan(p.x, b.x0, b.x1), cz = hadkan(p.z, b.z0, b.z1);
      const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 > r * r) continue;
      if (d2 < 1e-8) {
        const l = p.x - b.x0, rr = b.x1 - p.x, t = p.z - b.z0, bb = b.z1 - p.z, m = Math.min(l, rr, t, bb);
        if (m === l) p.x = b.x0 - r; else if (m === rr) p.x = b.x1 + r; else if (m === t) p.z = b.z0 - r; else p.z = b.z1 + r;
      } else { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
    }
    p.x = hadkan(p.x, G.had.x0, G.had.x1); p.z = hadkan(p.z, G.had.z0, G.had.z1);
  }

  // ---------------- zarah (api, asap, debu) ----------------
  function binaZarah(n, tekstur, campuran, saiz) {
    const geo = new T.BufferGeometry();
    const pos = new Float32Array(n * 3), warna = new Float32Array(n * 3), alfa = new Float32Array(n);
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('aWarna', new T.BufferAttribute(warna, 3));
    geo.setAttribute('aAlfa', new T.BufferAttribute(alfa, 1));
    const mat = new T.ShaderMaterial({
      uniforms: { uPeta: { value: tekstur }, uSaiz: { value: saiz }, uSkala: { value: window.innerHeight / 2 }, uTerang: { value: 1 }, uLinear: { value: G.pasca ? 1 : 0 } },
      vertexShader: 'attribute vec3 aWarna; attribute float aAlfa; varying vec3 vW; varying float vA; uniform float uSaiz; uniform float uSkala; uniform float uLinear; void main(){ vW=mix(aWarna, pow(aWarna, vec3(2.2)), uLinear); vA=aAlfa; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize = uSaiz*uSkala/max(0.1,-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'uniform sampler2D uPeta; uniform float uTerang; varying vec3 vW; varying float vA; void main(){ vec4 t=texture2D(uPeta, gl_PointCoord); gl_FragColor=vec4(vW*t.rgb*uTerang, t.a*vA); }',
      transparent: true, depthWrite: false, blending: campuran
    });
    const pts = new T.Points(geo, mat); pts.frustumCulled = false;
    const data = []; for (let i = 0; i < n; i++) data.push({ hidup: 0, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, umur: 0, maks: 1, r: 1, g: 1, b: 1, jenis: 0 });
    const Z = { pts, geo, pos, warna, alfa, data, i: 0, mat };
    (G.semuaZarah = G.semuaZarah || []).push(Z);
    return Z;
  }
  function lepasZarah(Z, x, y, z, vx, vy, vz, maks, r, g, b, jenis) {
    const p = Z.data[Z.i]; Z.i = (Z.i + 1) % Z.data.length;
    p.hidup = 1; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.umur = 0; p.maks = maks; p.r = r; p.g = g; p.b = b; p.jenis = jenis || 0;
  }
  function kemaskiniZarah(Z, dt) {
    const pos = Z.pos, w = Z.warna, al = Z.alfa;
    for (let i = 0; i < Z.data.length; i++) {
      const p = Z.data[i];
      if (!p.hidup) { pos[i * 3 + 1] = -999; al[i] = 0; continue; }
      p.umur += dt; if (p.umur > p.maks) { p.hidup = 0; pos[i * 3 + 1] = -999; al[i] = 0; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const k = p.umur / p.maks;
      let f;
      if (p.jenis === 1) { f = (1 - k) * (k < 0.15 ? k / 0.15 : 1); p.vx *= 0.99; } // asap
      else if (p.jenis === 2) { f = 1 - k; p.vy -= 9 * dt; } // debu jatuh
      else { f = (1 - k) * (1 - k); }
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
      w[i * 3] = p.r; w[i * 3 + 1] = p.g; w[i * 3 + 2] = p.b; al[i] = f;
    }
    Z.geo.attributes.position.needsUpdate = true; Z.geo.attributes.aWarna.needsUpdate = true; Z.geo.attributes.aAlfa.needsUpdate = true;
  }

  // ---------------- model senjata pandangan pertama ----------------
  function binaModelSenjata(jenis) {
    const g = new T.Group();
    const tx = D.binaTekstur();
    const salin = (t, rx, ry) => { const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(rx, ry); return c; };
    const kayu = new T.MeshStandardMaterial({ color: 0x8c7a6c, map: salin(tx.kayuSenjata.warna, 4, 4), normalMap: salin(tx.kayuSenjata.normal, 4, 4), roughness: 0.42, metalness: 0.02 });
    const besi = new T.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.36, metalness: 0.9 });
    const besiHaus = new T.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.3, metalness: 0.95 });
    const lengan = new T.MeshStandardMaterial({ color: (G && G.misi && G.misi.warnaLengan) || 0x6f6142, map: salin(tx.kain.warna, 3, 3), normalMap: salin(tx.kain.normal, 3, 3), roughness: 0.95 });
    const kulit = new T.MeshStandardMaterial({ color: 0x9a6a48, roughness: 0.55 });
    g.userData.bahanEnv = [kayu, besi, besiHaus, lengan, kulit];
    const tambah = (geo, mat, x, y, z, rx, ry, rz) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0); g.add(m); return m; };
    // profil kayu: titik [z, y], tebal di paksi x
    const profil = (titik, tebal, bevel) => {
      const s = new T.Shape(); s.moveTo(titik[0][0], titik[0][1]); for (let i = 1; i < titik.length; i++) s.lineTo(titik[i][0], titik[i][1]);
      const geo = new T.ExtrudeGeometry(s, { depth: tebal - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4 });
      geo.rotateY(-PI / 2); geo.translate((tebal - bevel * 2) / 2, 0, 0); geo.computeVertexNormals();
      return geo;
    };
    const silinder = (r1, r2, p, seg) => new T.CylinderGeometry(r1, r2, p, seg || 14);
    let hujung;
    if (jenis === 'raifel') {
      // popor & kayu hadapan (satu keping)
      tambah(profil([[0.42, -0.135], [0.42, -0.01], [0.14, 0.004], [0.075, -0.004], [0.02, 0.0], [-0.58, 0.012], [-0.6, -0.004], [-0.58, -0.03], [-0.06, -0.034], [-0.02, -0.05], [0.07, -0.05], [0.11, -0.068], [0.42, -0.135]], 0.05, 0.006), kayu, 0, 0, 0);
      // kayu atas laras
      tambah(profil([[-0.08, 0.026], [-0.12, 0.034], [-0.56, 0.032], [-0.58, 0.022], [-0.08, 0.022]], 0.04, 0.004), kayu, 0, 0, 0);
      // plat popor
      tambah(new T.BoxGeometry(0.052, 0.13, 0.008), besi, 0, -0.07, 0.424, -0.05, 0, 0);
      // penerima & ruang bolt
      tambah(new T.BoxGeometry(0.044, 0.046, 0.17), besi, 0, 0.02, -0.02);
      tambah(silinder(0.017, 0.017, 0.15), besiHaus, 0, 0.034, 0.0, PI / 2, 0, 0);
      // pemegang bolt melengkung
      tambah(silinder(0.006, 0.006, 0.075, 8), besiHaus, 0.038, 0.028, 0.045, 0, 0, PI / 2 - 0.35);
      tambah(new T.SphereGeometry(0.0135, 12, 10), besiHaus, 0.074, 0.016, 0.045);
      // laras + cincin + muncung
      tambah(silinder(0.0105, 0.012, 0.3, 16), besi, 0, 0.012, -0.64, PI / 2, 0, 0);
      [-0.2, -0.44].forEach(z => tambah(new T.BoxGeometry(0.056, 0.062, 0.016), besi, 0, 0.002, z));
      tambah(new T.BoxGeometry(0.048, 0.05, 0.05), besi, 0, 0.006, -0.6);
      tambah(silinder(0.013, 0.013, 0.02, 14), besiHaus, 0, 0.012, -0.785, PI / 2, 0, 0);
      // kelopak
      tambah(new T.BoxGeometry(0.03, 0.06, 0.075), besi, 0, -0.06, -0.025, 0.05, 0, 0);
      // pengadang picu
      const pengadang = tambah(new T.TorusGeometry(0.026, 0.0035, 6, 16, PI * 1.1), besi, 0, -0.045, 0.04, 0, PI / 2, PI * 0.95);
      pengadang.scale.set(1, 1, 0.8);
      tambah(new T.BoxGeometry(0.006, 0.024, 0.006), besiHaus, 0, -0.048, 0.035, 0.3, 0, 0);
      // pejera (kekal kedudukan untuk bidikan)
      tambah(new T.BoxGeometry(0.012, 0.022, 0.01), besi, 0, 0.055, -0.74);
      tambah(new T.BoxGeometry(0.03, 0.006, 0.012), besi, 0, 0.042, -0.74);
      tambah(new T.BoxGeometry(0.008, 0.02, 0.01), besi, -0.011, 0.052, 0.05);
      tambah(new T.BoxGeometry(0.008, 0.02, 0.01), besi, 0.011, 0.052, 0.05);
      tambah(new T.BoxGeometry(0.034, 0.006, 0.03), besi, 0, 0.043, 0.05);
      // pemegang tali
      tambah(new T.TorusGeometry(0.012, 0.002, 4, 10), besi, 0, -0.04, -0.4, 0, PI / 2, 0);
      hujung = new T.Object3D(); hujung.position.set(0, 0.012, -0.8); g.add(hujung);
      g.userData.posPinggul = new T.Vector3(0.15, -0.16, -0.34);
      g.userData.posBidik = new T.Vector3(0, -0.0495, -0.25);
    } else if (jenis === 'bren' || jenis === 'slr' || jenis === 'm4') {
      const hitam = new T.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.55, metalness: 0.4 });
      g.userData.bahanEnv.push(hitam);
      if (jenis === 'bren') {
        tambah(new T.BoxGeometry(0.05, 0.075, 0.34), besi, 0, 0, -0.02); // penerima
        tambah(profil([[0.4, -0.11], [0.4, -0.02], [0.18, 0.0], [0.16, -0.035], [0.3, -0.07], [0.4, -0.11]], 0.045, 0.005), kayu, 0, 0.0, 0); // popor
        tambah(new T.BoxGeometry(0.02, 0.05, 0.25), besi, 0, -0.02, 0.15);
        tambah(new T.BoxGeometry(0.03, 0.09, 0.04), kayu, 0, -0.075, 0.09, -0.25, 0, 0); // genggaman
        const kel = tambah(new T.BoxGeometry(0.018, 0.11, 0.065), besiHaus, 0, 0.085, -0.05, -0.32, 0, 0); // kelopak lengkung di atas
        tambah(silinder(0.022, 0.022, 0.18, 14), besi, 0, 0.005, -0.27, PI / 2, 0, 0); // laras bersirip
        for (let i = 0; i < 6; i++) tambah(silinder(0.027, 0.027, 0.008, 14), besiHaus, 0, 0.005, -0.21 - i * 0.022, PI / 2, 0, 0);
        tambah(silinder(0.012, 0.012, 0.28, 10), besi, 0, 0.005, -0.5, PI / 2, 0, 0);
        tambah(silinder(0.022, 0.011, 0.07, 12), besi, 0, 0.005, -0.66, PI / 2, 0, 0); // penyorok kilat kon
        tambah(new T.TorusGeometry(0.035, 0.005, 6, 12, PI), besiHaus, 0, 0.05, -0.2, 0, PI / 2, 0); // pemegang
        [-1, 1].forEach(sd => tambah(silinder(0.005, 0.005, 0.22, 6), besi, sd * 0.03, -0.1, -0.42, 0.35, 0, sd * 0.25)); // kaki penyangga
        // pejera di sebelah kiri (kelopak di atas)
        tambah(new T.BoxGeometry(0.006, 0.02, 0.01), besi, -0.045, 0.06, -0.6); tambah(new T.BoxGeometry(0.02, 0.006, 0.01), besi, -0.045, 0.048, -0.6);
        tambah(new T.BoxGeometry(0.014, 0.022, 0.012), besi, -0.045, 0.056, 0.08);
        hujung = new T.Object3D(); hujung.position.set(0, 0.005, -0.7); g.add(hujung);
        g.userData.posPinggul = new T.Vector3(0.17, -0.2, -0.38);
        g.userData.posBidik = new T.Vector3(0.045, -0.052, -0.24);
        g.userData.tanganZ = [0.1, -0.24];
      } else if (jenis === 'slr') {
        tambah(new T.BoxGeometry(0.046, 0.07, 0.3), besi, 0, 0.0, -0.04);
        tambah(profil([[0.42, -0.12], [0.42, -0.02], [0.14, 0.012], [0.1, -0.03], [0.22, -0.07], [0.42, -0.12]], 0.046, 0.006), kayu, 0, 0, 0);
        tambah(new T.BoxGeometry(0.03, 0.09, 0.04), hitam, 0, -0.07, 0.07, -0.2, 0, 0);
        tambah(new T.BoxGeometry(0.03, 0.12, 0.08), hitam, 0, -0.09, -0.08, 0.1, 0, 0); // kelopak 20 butir
        tambah(new T.BoxGeometry(0.052, 0.055, 0.22), kayu, 0, -0.005, -0.3); // kayu hadapan
        tambah(silinder(0.011, 0.012, 0.3, 12), besi, 0, 0.01, -0.54, PI / 2, 0, 0);
        tambah(silinder(0.016, 0.016, 0.07, 12), besi, 0, 0.01, -0.72, PI / 2, 0, 0); // penyorok kilat
        tambah(new T.BoxGeometry(0.012, 0.04, 0.012), besi, 0, 0.045, -0.66); tambah(new T.BoxGeometry(0.008, 0.012, 0.008), besi, 0, 0.068, -0.66);
        tambah(new T.BoxGeometry(0.02, 0.03, 0.02), besi, 0, 0.05, 0.08); tambah(new T.TorusGeometry(0.03, 0.005, 6, 12, PI), besi, 0, 0.045, -0.12, 0, PI / 2, 0);
        hujung = new T.Object3D(); hujung.position.set(0, 0.01, -0.76); g.add(hujung);
        g.userData.posPinggul = new T.Vector3(0.15, -0.16, -0.34);
        g.userData.posBidik = new T.Vector3(0, -0.055, -0.24);
        g.userData.tanganZ = [0.08, -0.3];
      } else { // M4: rel, optik dengan titik merah, popor boleh laras
        tambah(new T.BoxGeometry(0.044, 0.06, 0.26), hitam, 0, 0, -0.02);
        tambah(new T.BoxGeometry(0.03, 0.012, 0.36), hitam, 0, 0.037, -0.1); // rel atas
        tambah(new T.BoxGeometry(0.056, 0.058, 0.2), hitam, 0, 0.0, -0.25); // penghadang tangan
        tambah(silinder(0.009, 0.01, 0.16, 10), besi, 0, 0.005, -0.42, PI / 2, 0, 0);
        tambah(silinder(0.013, 0.013, 0.05, 10), hitam, 0, 0.005, -0.52, PI / 2, 0, 0);
        tambah(new T.BoxGeometry(0.028, 0.13, 0.065), hitam, 0, -0.085, -0.06, 0.15, 0, 0); // kelopak
        tambah(new T.BoxGeometry(0.028, 0.08, 0.035), hitam, 0, -0.06, 0.08, -0.3, 0, 0); // genggaman
        tambah(silinder(0.014, 0.014, 0.2, 10), hitam, 0, 0.0, 0.2, PI / 2, 0, 0); // tiub popor
        tambah(new T.BoxGeometry(0.04, 0.09, 0.14), hitam, 0, -0.025, 0.3); // popor
        tambah(silinder(0.022, 0.022, 0.12, 16), hitam, 0, 0.068, -0.06, PI / 2, 0, 0); // optik
        tambah(new T.BoxGeometry(0.02, 0.028, 0.04), hitam, 0, 0.048, -0.06);
        const kaca = new T.Mesh(new T.CircleGeometry(0.019, 16), new T.MeshStandardMaterial({ color: 0x223040, roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.35 }));
        kaca.position.set(0, 0.068, 0.001); g.add(kaca);
        const titik = new T.Mesh(new T.CircleGeometry(0.0016, 8), new T.MeshBasicMaterial({ color: new T.Color(6, 0.2, 0.1) })); titik.position.set(0, 0.068, -0.115); g.add(titik);
        hujung = new T.Object3D(); hujung.position.set(0, 0.005, -0.55); g.add(hujung);
        g.userData.posPinggul = new T.Vector3(0.14, -0.15, -0.3);
        g.userData.posBidik = new T.Vector3(0, -0.051, -0.18);
        g.userData.tanganZ = [0.07, -0.26];
      }
    } else if (jenis === 'istinggar' || jenis === 'pemuras' || jenis === 'lantak') {
      const tembaga = new T.MeshStandardMaterial({ color: 0xb08a3a, roughness: 0.32, metalness: 0.95 });
      g.userData.bahanEnv.push(tembaga);
      const pendek = jenis === 'pemuras';  // 'lantak' guna badan istinggar
      if (!pendek) {
        // popor melengkung ramping gaya Melayu dan kayu hadapan panjang
        tambah(profil([[0.4, -0.11], [0.4, -0.04], [0.16, -0.005], [0.06, -0.012], [0.0, 0.004], [-0.82, 0.016], [-0.84, 0.0], [-0.82, -0.018], [-0.04, -0.03], [0.04, -0.05], [0.14, -0.06], [0.4, -0.11]], 0.046, 0.006), kayu, 0, 0, 0);
        tambah(silinder(0.0135, 0.0155, 0.98, 8), besi, 0, 0.022, -0.5, PI / 2, 0, 0); // laras persegi lapan
        [-0.18, -0.45, -0.72].forEach(z => tambah(silinder(0.02, 0.02, 0.022, 10), tembaga, 0, 0.018, z, PI / 2, 0, 0));
        tambah(silinder(0.018, 0.018, 0.04, 8), tembaga, 0, 0.022, -0.98, PI / 2, 0, 0); // muncung
        tambah(new T.BoxGeometry(0.006, 0.012, 0.008), tembaga, 0, 0.042, -0.96); // pejera hadapan
        tambah(new T.BoxGeometry(0.02, 0.012, 0.01), besi, 0, 0.04, 0.0);
      } else {
        // pemuras: popor pendek dan laras tembaga yang mengembang di muncung
        tambah(profil([[0.32, -0.1], [0.32, -0.035], [0.12, -0.005], [0.0, 0.006], [-0.3, 0.014], [-0.32, -0.004], [-0.3, -0.02], [-0.02, -0.03], [0.06, -0.05], [0.32, -0.1]], 0.05, 0.006), kayu, 0, 0, 0);
        const laras = new T.LatheGeometry([[0.017, 0], [0.018, 0.2], [0.022, 0.32], [0.034, 0.4], [0.045, 0.44], [0.044, 0.45], [0.034, 0.45]].map(p => new T.Vector2(p[0], p[1])), 16);
        laras.rotateX(-PI / 2); const ml = tambah(laras, tembaga, 0, 0.022, -0.02);
        tambah(silinder(0.022, 0.022, 0.02, 12), tembaga, 0, 0.022, -0.16, PI / 2, 0, 0);
      }
      // kunci sumbu: plat, kuali ubat bedil dan lengan ular (serpentine) memegang sumbu yang membara
      tambah(new T.BoxGeometry(0.008, 0.03, 0.11), besi, 0.026, 0.0, 0.02);
      tambah(new T.BoxGeometry(0.02, 0.008, 0.025), tembaga, 0.026, 0.02, -0.03);
      const ular = tambah(new T.TorusGeometry(0.03, 0.004, 5, 12, PI * 1.1), besiHaus, 0.03, 0.034, 0.0, 0, PI / 2, 0.4);
      const sumbu = new T.Mesh(new T.SphereGeometry(0.006, 8, 6), new T.MeshBasicMaterial({ color: new T.Color(5, 1.6, 0.4) }));
      sumbu.position.set(0.03, 0.06, -0.015); g.add(sumbu); g.userData.sumbu = sumbu;
      if (jenis === 'lantak') { // senapang batu api: tiada sumbu, ada kepala pemetik dan plat batu api
        sumbu.visible = false; ular.visible = false; g.userData.sumbu = null;
        tambah(new T.BoxGeometry(0.008, 0.04, 0.014), besiHaus, 0.03, 0.03, 0.03, -0.5, 0, 0);
        tambah(new T.BoxGeometry(0.01, 0.012, 0.02), besi, 0.03, 0.05, 0.02);
        tambah(new T.BoxGeometry(0.006, 0.035, 0.012), besiHaus, 0.028, 0.03, -0.035, 0.25, 0, 0);
      }
      const tali = (jenis === 'lantak') ? null : tambah(silinder(0.0035, 0.0035, 0.09, 5), new T.MeshStandardMaterial({ color: 0x5a4a30, roughness: 1 }), 0.03, 0.07, 0.02, 0.9, 0, 0);
      const cahayaSumbu = new T.Sprite(new T.SpriteMaterial({ map: tx.cahaya, color: 0xff8a3a, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6 }));
      cahayaSumbu.scale.set(0.06, 0.06, 1); if (jenis !== 'lantak') sumbu.add(cahayaSumbu);
      tambah(new T.TorusGeometry(0.022, 0.003, 6, 14, PI * 1.1), besi, 0, -0.035, 0.03, 0, PI / 2, PI * 0.95); // pengadang picu
      hujung = new T.Object3D(); hujung.position.set(0, 0.022, pendek ? -0.5 : -1.01); g.add(hujung);
      g.userData.posPinggul = new T.Vector3(0.15, -0.15, pendek ? -0.3 : -0.36);
      g.userData.posBidik = new T.Vector3(0, pendek ? -0.0335 : -0.036, pendek ? -0.2 : -0.24);
      g.userData.tanganZ = pendek ? [0.06, -0.2] : [0.08, -0.36];
    } else {
      tambah(silinder(0.026, 0.026, 0.34, 18), besi, 0, 0, -0.12, PI / 2, 0, 0); // badan
      tambah(new T.BoxGeometry(0.01, 0.022, 0.07), new T.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.9 }), 0.026, 0.004, -0.1); // liang lenting
      tambah(silinder(0.02, 0.02, 0.2, 16), besi, 0, 0, -0.38, PI / 2, 0, 0); // selubung laras
      for (let i = 0; i < 6; i++) tambah(silinder(0.0045, 0.0045, 0.008, 8), new T.MeshStandardMaterial({ color: 0x050505 }), 0, 0.0195, -0.31 - i * 0.025, 0, 0, 0);
      tambah(silinder(0.008, 0.008, 0.04, 10), besiHaus, 0, 0, -0.5, PI / 2, 0, 0);
      tambah(silinder(0.028, 0.028, 0.03, 18), besiHaus, 0, 0, 0.06, PI / 2, 0, 0); // penutup hujung
      tambah(new T.BoxGeometry(0.15, 0.03, 0.045), besi, -0.095, 0, -0.18); // kelopak di sisi kiri
      tambah(new T.BoxGeometry(0.04, 0.05, 0.05), besi, -0.035, 0, -0.18); // rumah kelopak
      tambah(silinder(0.006, 0.006, 0.3, 8), besi, 0, 0.012, 0.21, PI / 2, 0, 0); // popor rangka
      tambah(silinder(0.006, 0.006, 0.095, 8), besi, 0, -0.03, 0.36);
      tambah(silinder(0.006, 0.006, 0.23, 8), besi, 0, -0.06, 0.23, PI / 2 + 0.28, 0, 0);
      tambah(new T.BoxGeometry(0.014, 0.1, 0.04), besi, 0, -0.03, 0.365); // plat popor
      tambah(new T.BoxGeometry(0.03, 0.085, 0.04), besi, 0, -0.065, -0.02, -0.2, 0, 0); // genggaman
      tambah(new T.BoxGeometry(0.008, 0.006, 0.03), besiHaus, 0.035, 0.0, -0.05); // pemegang
      tambah(new T.BoxGeometry(0.008, 0.02, 0.008), besi, 0, 0.034, -0.45);
      tambah(new T.BoxGeometry(0.02, 0.016, 0.01), besi, 0, 0.034, 0.0);
      hujung = new T.Object3D(); hujung.position.set(0, 0, -0.52); g.add(hujung);
      g.userData.posPinggul = new T.Vector3(0.14, -0.15, -0.3);
      g.userData.posBidik = new T.Vector3(0, -0.033, -0.22);
    }
    // tangan: lengan baju, tapak tangan dan jari
    const binaTangan = (kiri) => {
      const t = new T.Group();
      const baju = new T.Mesh(silinder(0.045, 0.052, 0.34, 12), lengan); baju.rotation.x = PI / 2; baju.position.set(0, -0.012, 0.2); t.add(baju);
      const lipat = new T.Mesh(silinder(0.048, 0.048, 0.03, 12), lengan); lipat.rotation.x = PI / 2; lipat.position.set(0, -0.012, 0.035); t.add(lipat);
      const pergelangan = new T.Mesh(silinder(0.026, 0.03, 0.06, 10), kulit); pergelangan.rotation.x = PI / 2; pergelangan.position.set(0, -0.008, 0.0); t.add(pergelangan);
      const tapak = new T.Mesh(new T.SphereGeometry(0.036, 12, 10), kulit); tapak.scale.set(0.8, 0.55, 1.15); tapak.position.set(0, -0.004, -0.045); t.add(tapak);
      for (let i = 0; i < 4; i++) {
        const jari = new T.Mesh(silinder(0.0085, 0.008, 0.045, 8), kulit);
        jari.position.set((kiri ? 1 : -1) * (0.022 - i * 0.004), 0.012 - i * 0.002, -0.07 + i * 0.016);
        jari.rotation.set(0, 0, (kiri ? -1 : 1) * 1.2); t.add(jari);
      }
      const ibu = new T.Mesh(silinder(0.009, 0.008, 0.045, 8), kulit); ibu.position.set((kiri ? -1 : 1) * 0.026, 0.006, -0.06); ibu.rotation.set(-1.0, 0, (kiri ? 1 : -1) * 0.4); t.add(ibu);
      return t;
    };
    const tanganKanan = new T.Group(); g.add(tanganKanan);
    const tz = g.userData.tanganZ || (jenis === 'raifel' ? [0.11, -0.3] : [0.04, -0.2]);
    const tk = binaTangan(false); tk.position.set(0.012, -0.06, tz[0]); tk.rotation.set(0.85, -0.12, 0); tanganKanan.add(tk);
    const tanganKiri = new T.Group(); g.add(tanganKiri);
    const tki = binaTangan(true); tki.position.set(-0.012, -0.05, tz[1]); tki.rotation.set(0.95, 0.28, 0); tanganKiri.add(tki);
    // kilat muncung (dua lapis: teras panas + lidah api)
    const kilat = new T.Sprite(new T.SpriteMaterial({ map: tx.kilat, color: 0xffd9a0, blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
    kilat.scale.set(0.22, 0.22, 1); kilat.visible = false; hujung.add(kilat);
    const kilat2 = new T.Sprite(new T.SpriteMaterial({ map: tx.cahaya, color: 0xffb060, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
    kilat2.scale.set(0.5, 0.5, 1); kilat.add(kilat2); kilat2.scale.set(2.2, 2.2, 1);
    g.userData.kilat = kilat; g.userData.hujung = hujung; g.userData.tanganKiri = tanganKiri;
    g.traverse(m => { if (m.isMesh) { m.frustumCulled = false; m.castShadow = false; } });
    g.scale.setScalar(0.75);
    D.linearkan(g);
    return g;
  }

  // ---------------- jadual peristiwa ----------------
  // Lakukan fn selepas beberapa saat masa permainan. Gunakan ini, bukan setTimeout: peristiwa menunggu
  // semasa jeda, dan hilang bersama permainannya apabila pemain keluar.
  function tunda(saat, fn) { G.jadual.push({ bila: G.masa + saat, peringkat: G.peringkat, fn }); }
  function jalankanJadual() {
    const sampai = G.jadual.filter(t => t.bila <= G.masa);
    if (!sampai.length) return;
    G.jadual = G.jadual.filter(t => t.bila > G.masa);
    sampai.forEach(t => t.fn());
  }

  // ---------------- pembantu misi ----------------
  // titik perlindungan musuh: senarai [x,z] menghadap sasaran; jenis objek dipilih rawak daripada senarai
  function setPerlindungan(senaraiTitik, sasaranX, sasaranZ, R, jenisSenarai) {
    const jenisL = jenisSenarai || ['balak', 'tong', 'tunggul', 'balak', 'kereta'];
    return senaraiTitik.map(([x, z]) => {
      const dx = sasaranX - x, dz = sasaranZ - z, d = Math.hypot(dx, dz);
      const ox = x + dx / d * 0.95, oz = z + dz / d * 0.95;
      const jenis = jenisL[Math.floor(R() * jenisL.length)];
      if (jenis !== 'tiada') { const kb = D.binaPerlindungan(G.scene, ox, oz, dx / d, dz / d, jenis, R); if (kb) G.kotak.push(kb); }
      return { x, z, diambil: null };
    });
  }
  // kebakaran bangunan: didaftar dahulu, dinyalakan dengan mulaApi(id)
  function binaApi(o) {
    const l = new T.PointLight(o.lampu.warna || 0xff6a1f, 0, o.lampu.jarak || 30, 1.6); l.position.set(o.lampu.x, o.lampu.y, o.lampu.z); G.scene.add(l);
    G.api.push(Object.assign({ v: 0, laju: 0.05, lampuApi: l, hangus: false }, o));
  }
  function mulaApi(id) { const a = G.api.find(x => x.id === id); if (a && a.v <= 0) a.v = 0.01; }
  // kabus di atas sungai (z = garis tebing)
  function binaKabusSungai(z) {
    G.kabus = [];
    for (let i = 0; i < 10; i++) {
      const s = new T.Sprite(new T.SpriteMaterial({ map: D.binaTekstur().asap, color: 0x8d9bb3, transparent: true, opacity: 0.12, depthWrite: false }));
      s.position.set(-80 + i * 17, -0.3, z - Math.random() * 20); s.scale.set(26, 5, 1); G.scene.add(s); G.kabus.push(s);
    }
  }
  // dokumen yang boleh dikutip untuk membuka catatan sejarah
  function dokumen(senarai) {
    senarai.forEach(d => {
      const m = new T.Mesh(new T.BoxGeometry(0.4, 0.05, 0.3), new T.MeshBasicMaterial({ color: 0xe8dcc0 }));
      m.position.set(d.x, (d.y || 0) + 0.06, d.z); G.scene.add(m); D.linearkan(m);
      const sp = new T.Sprite(new T.SpriteMaterial({ map: D.binaTekstur().cahaya, color: 0xffe2a0, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.6 }));
      sp.position.set(d.x, (d.y || 0) + 0.35, d.z); sp.scale.set(0.9, 0.9, 1); G.scene.add(sp);
      const zon = { x: d.x, z: d.z, r: 1.8, label: d.label, aktif: () => !zon.siap, lakukan: () => {
        zon.siap = true; G.scene.remove(m); G.scene.remove(sp); bukaCatatan(d.id);
      } };
      G.zon.push(zon);
    });
  }
  // kecederaan kepada pemain daripada sumber selain tembakan musuh (letupan, tikaman)
  function cederakanPemain(rosak, x, z) {
    if (G.jelajah || G.pemain.kebal > 0 || G.tamat) return;
    const K = KESUKARAN[G.kesukaran];
    G.pemain.nyawa -= rosak * K.rosak; G.pemain.masaCedera = 0; G.pemain.kesanCedera = Math.min(1, G.pemain.kesanCedera + 0.6);
    window.Bunyi.sakit(); G.cb.getar && G.cb.getar(70); G.kejutan = 0.45;
    if (x !== undefined) arahCedera(x, z);
    if (G.pemain.nyawa <= 0) kalah();
  }
  // hujan: garis-garis titisan di sekeliling kamera, kekuatan G.hujan (0..1)
  function kemaskiniHujan(dt) {
    if (!G.hujan && !G.mHujan) return;
    if (!G.mHujan) {
      const n = G.kualiti === 'rendah' ? 600 : 1800;
      const pos = new Float32Array(n * 6);
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      const mat = new T.LineBasicMaterial({ color: 0xaab4c4, transparent: true, opacity: 0, depthWrite: false });
      if (G.pasca) mat.color.setRGB(0.5, 0.55, 0.62);
      G.mHujan = new T.LineSegments(geo, mat); G.mHujan.frustumCulled = false; G.scene.add(G.mHujan);
      G.titisan = []; for (let i = 0; i < n; i++) G.titisan.push({ x: (Math.random() - 0.5) * 40, y: Math.random() * 14, z: (Math.random() - 0.5) * 40, v: 14 + Math.random() * 6 });
    }
    const mat = G.mHujan.material; mat.opacity = lerp(mat.opacity, (G.hujan || 0) * 0.45, Math.min(1, dt * 0.8));
    if (mat.opacity < 0.01) { G.mHujan.visible = false; return; }
    G.mHujan.visible = true;
    const a = G.mHujan.geometry.attributes.position.array, cx = G.camera.position.x, cz = G.camera.position.z;
    G.titisan.forEach((t, i) => {
      t.y -= t.v * dt; if (t.y < 0) { t.y = 12 + Math.random() * 3; t.x = (Math.random() - 0.5) * 40; t.z = (Math.random() - 0.5) * 40; }
      const x = cx + t.x, z = cz + t.z;
      a[i * 6] = x; a[i * 6 + 1] = t.y; a[i * 6 + 2] = z; a[i * 6 + 3] = x + 0.05; a[i * 6 + 4] = t.y + 0.55; a[i * 6 + 5] = z + 0.02;
    });
    G.mHujan.geometry.attributes.position.needsUpdate = true;
    window.Bunyi.setHujan && window.Bunyi.setHujan(mat.opacity / 0.45);
  }
  // letupan (meriam, lela, bom): api, asap, debu; menumpaskan musuh dalam jejari
  function letupan(x, y, z, jejari, olehPemain) {
    for (let i = 0; i < 40; i++) lepasZarah(G.zApi, x + (Math.random() - 0.5) * 2, y + Math.random() * 1.5, z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 6, 2 + Math.random() * 5, (Math.random() - 0.5) * 6, 0.4 + Math.random() * 0.4, 1, 0.6, 0.2);
    for (let i = 0; i < 14; i++) lepasZarah(G.zAsap, x + (Math.random() - 0.5) * 3, y + 0.5 + Math.random(), z + (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 1.5, 1 + Math.random() * 2, (Math.random() - 0.5) * 1.5, 4 + Math.random() * 3, 0.2, 0.19, 0.17, 1);
    for (let i = 0; i < 24; i++) lepasZarah(G.zDebu, x, y + 0.3, z, (Math.random() - 0.5) * 9, 3 + Math.random() * 6, (Math.random() - 0.5) * 9, 1.2, 0.4, 0.35, 0.28, 2);
    G.lampuKilatMusuh.position.set(x, y + 2, z); G.lampuKilatMusuh.intensity = 9;
    const b = panBunyi(x, z); window.Bunyi.tembakan('meriam', b.jarak, b.pan);
    let n = 0;
    if (jejari) for (const m of G.musuh) if ((m.keadaan === 'mara' || m.keadaan === 'berlindung') && Math.hypot(m.x - x, m.z - z) < jejari) { bunuhMusuh(m, !!olehPemain); n++; }
    const dp = Math.hypot(G.pemain.x - x, G.pemain.z - z); if (dp < 30) G.kejutan = Math.max(G.kejutan, 0.5 * (1 - dp / 30));
    return n;
  }

  // ---------------- pencahayaan & suasana ----------------
  function binaCahaya() {
    const scene = G.scene;
    G.kabut = new T.FogExp2(0x0b1220, 0.016); scene.fog = G.kabut;
    G.langit = D.binaLangit(scene);
    G.hemi = new T.HemisphereLight(0x2a3d5e, 0x0c0f08, 0.55); scene.add(G.hemi);
    G.bulan = new T.DirectionalLight(0x9db4e6, 0.5);
    G.bulan.position.set(-40, 60, -50);
    if (G.kualiti === 'tinggi') {
      G.bulan.castShadow = true; const sc = G.bulan.shadow.camera;
      sc.left = -55; sc.right = 55; sc.top = 55; sc.bottom = -55; sc.near = 10; sc.far = 200;
      G.bulan.shadow.mapSize.set(2048, 2048); G.bulan.shadow.bias = -0.0006;
    }
    G.bulan.target.position.set((G.misi.pusat || { x: 0 }).x, 0, (G.misi.pusat || { z: -5 }).z); scene.add(G.bulan); scene.add(G.bulan.target);
    // lampu pelita (dihadkan untuk prestasi)
    G.lampu = [];
    const nLampu = G.kualiti === 'rendah' ? 2 : 4;
    G.pelita.slice(0, nLampu).forEach(p => {
      const l = new T.PointLight(0xffa64d, 1.4, 14, 2); l.position.set(p.x, p.y, p.z); scene.add(l); G.lampu.push(l);
    });
    // kilat tembakan (dikongsi)
    G.lampuKilat = new T.PointLight(0xffc27a, 0, 12, 2); scene.add(G.lampuKilat);
    G.lampuKilatMusuh = new T.PointLight(0xffb060, 0, 10, 2); scene.add(G.lampuKilatMusuh);
    // zarah
    G.zApi = D && binaZarah(G.kualiti === 'rendah' ? 160 : 420, D.binaTekstur().lidah, T.AdditiveBlending, G.kualiti === 'rendah' ? 1.7 : 2.4); scene.add(G.zApi.pts);
    G.zAsap = binaZarah(G.kualiti === 'rendah' ? 80 : 180, D.binaTekstur().asap, T.NormalBlending, 6); scene.add(G.zAsap.pts);
    G.zDebu = binaZarah(140, D.binaTekstur().asap, T.NormalBlending, 0.7); scene.add(G.zDebu.pts);
    G.zPercik = binaZarah(80, D.binaTekstur().cahaya, T.AdditiveBlending, 0.25); scene.add(G.zPercik.pts);
    if (G.pasca) { G.zApi.mat.uniforms.uTerang.value = 2.2; G.zPercik.mat.uniforms.uTerang.value = 4; G.langit.bulan.material.opacity = 0.4; }
    G.kabus = [];
    // garisan peluru (tracer)
    G.tracer = [];
    for (let i = 0; i < 8; i++) {
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3));
      const l = new T.Line(geo, new T.LineBasicMaterial({ color: 0xffd28a, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false }));
      l.visible = false; l.frustumCulled = false; G.scene.add(l); G.tracer.push({ l, umur: 0, ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0 });
    }
    // kilat musuh (sprite)
    G.kilatMusuh = [];
    for (let i = 0; i < 6; i++) {
      const s = new T.Sprite(new T.SpriteMaterial({ map: D.binaTekstur().kilat, color: 0xffcf90, blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
      s.visible = false; s.scale.set(0.7, 0.7, 1); G.scene.add(s); G.kilatMusuh.push({ s, umur: 0 });
    }
  }

  // set suasana: 0 = malam, 1 = subuh ; mod jelajah guna 'petang'
  const WARNA_SUASANA = {
    malam: { kabut: '#0b1220', atas: '#050a15', ufuk: '#16233a', hemiL: '#2a3d5e', hemiT: '#0c0f08', hemi: 0.55, bulan: '#9db4e6', bulanI: 0.5, tumpat: 0.016 },
    subuh: { kabut: '#5c6676', atas: '#3a5680', ufuk: '#d39a6e', hemiL: '#9ab2d4', hemiT: '#3b3a2a', hemi: 0.9, bulan: '#ffc690', bulanI: 1.05, tumpat: 0.013 },
    petang: { kabut: '#b8a68a', atas: '#4f79a8', ufuk: '#f2c27c', hemiL: '#bcd0e8', hemiT: '#5a4a30', hemi: 1.0, bulan: '#ffd59a', bulanI: 1.6, tumpat: 0.012 }
  };
  const _c1 = new T.Color(), _c2 = new T.Color();
  function campurWarna(a, b, t) { _c1.set(a); _c2.set(b); return _c1.lerp(_c2, t).clone(); }
  // Pelita berkelip di sekitar kecerahan asalnya. Kecerahan dikira daripada masa permainan, bukan daripada bingkai
  // sebelumnya, jadi pelita tidak menjadi malap sendiri dan kelipannya sama pada setiap kadar bingkai.
  function kelipPelita() {
    G.lampu.forEach((l, i) => { l.intensity = G.pelita[i].padam ? 0 : G.lampuAsas * (1 + 0.08 * Math.sin(G.masa * 9 + i * 3) * Math.sin(G.masa * 3.7 + i)); });
  }
  function setSuasana(t, mod) {
    const WS = Object.assign({}, WARNA_SUASANA, G.misi.suasana || {});
    let A = WS.malam, B = WS.subuh;
    if (mod === 'petang') { A = WS.petang; B = WS.petang; t = 0; }
    const kabutSRGB = campurWarna(A.kabut, B.kabut, t);
    G.kabut.color.copy(kabutSRGB).convertSRGBToLinear(); G.kabut.density = lerp(A.tumpat, B.tumpat, t);
    G.langit.mat.uniforms.uAtas.value.copy(campurWarna(A.atas, B.atas, t));
    G.langit.mat.uniforms.uUfuk.value.copy(campurWarna(A.ufuk, B.ufuk, t));
    const siang = !!G.misi.siang && mod !== 'petang'; // misi waktu siang: tiada bintang, bulan atau pelita
    if (G.langit.mat.uniforms.uAwan) G.langit.mat.uniforms.uAwan.value.copy(mod === 'petang' ? campurWarna('#e2cfb0', '#e2cfb0', 0) : (siang ? campurWarna(A.ufuk, B.ufuk, t) : campurWarna('#242d3e', '#c99a84', t)));
    if (G.langit.mat.uniforms.uBulanKuat) G.langit.mat.uniforms.uBulanKuat.value = (mod === 'petang' || siang) ? 0 : 1 - t;
    G.hemi.color.copy(campurWarna(A.hemiL, B.hemiL, t)).convertSRGBToLinear(); G.hemi.groundColor.copy(campurWarna(A.hemiT, B.hemiT, t)).convertSRGBToLinear(); G.hemi.intensity = lerp(A.hemi, B.hemi, t) * 1.5;
    G.bulan.color.copy(campurWarna(A.bulan, B.bulan, t)).convertSRGBToLinear(); G.bulan.intensity = lerp(A.bulanI, B.bulanI, t) * 1.5;
    const bintang = (mod === 'petang' || siang) ? 0 : (1 - t);
    G.langit.bintang.material.opacity = 0.8 * bintang; G.langit.bulan.material.opacity = Math.max(0.05, bintang) * (G.pasca ? 0.45 : 1); G.langit.cakera.visible = bintang > 0.15;
    if (mod === 'petang' || siang || t > 0.5) G.bulan.position.set(70, siang ? 60 : 30 + t * 10, 30); else G.bulan.position.set(-40, 60, -50);
    const air = G.air ? G.air.mat.uniforms : null;
    if (air) {
    air.uKabut.value.copy(kabutSRGB); air.uKetumpatan.value = G.kabut.density;
    air.uLangit.value.copy(siang ? campurWarna(A.atas, B.atas, t) : campurWarna('#24344a', mod === 'petang' ? '#7e9ab8' : '#8aa0b8', mod === 'petang' ? 1 : t));
    air.uWarna.value.copy(siang ? campurWarna('#3a4a3c', '#2a3430', t) : campurWarna('#0b1418', '#2b3a40', mod === 'petang' ? 0.8 : t));
    air.uKilauX.value = (mod === 'petang' || siang || t > 0.5) ? 40 : -60;
    }
    const malam = (mod === 'petang' || siang) ? 0 : 1 - t;
    G.lampuAsas = 2.2 * malam; kelipPelita();
    G.pelita.forEach(p => { p.sprite.material.opacity = p.padam ? 0 : (G.pasca ? 0.28 : 0.7) * malam; });
    G.dedahan = mod === 'petang' ? 1.05 : (siang ? lerp(1.1, 1.2, t) : lerp(1.5, 1.1, t));
    G.rimAsas = mod === 'petang' ? [0.85, 0.7, 0.5] : (siang ? [0.6, 0.62, 0.66] : [lerp(0.3, 0.8, t), lerp(0.38, 0.6, t), lerp(0.62, 0.5, t)]);
    if (D.setRim) D.setRim(G.rimAsas[0], G.rimAsas[1], G.rimAsas[2]);
    G.renderer.toneMappingExposure = G.dedahan;
    if (G.kabusTanah) { const u = G.kabusTanah.mat.uniforms; u.uWarna.value.copy(siang ? campurWarna(A.kabut, B.kabut, t) : campurWarna('#7d8fae', mod === 'petang' ? '#d8c6a4' : '#c9c2b8', mod === 'petang' ? 1 : t)); u.uKuat.value = mod === 'petang' ? 0.06 : (siang ? 0.1 : lerp(0.14, 0.22, t)); }
    if (G.pasca) {
      const gu = G.pasca.gred.uniforms;
      if (mod === 'petang') { gu.uBayang.value.set(0.95, 0.98, 1.06); gu.uSorot.value.set(1.08, 1.0, 0.88); gu.uKetepuan.value = 1.08; }
      else if (siang) { gu.uBayang.value.set(0.97, 1.0, 1.04); gu.uSorot.value.set(1.03, 1.0, 0.95); gu.uKetepuan.value = lerp(0.95, 0.8, t); }
      else { gu.uBayang.value.set(lerp(0.88, 0.94, t), lerp(0.98, 0.98, t), lerp(1.14, 1.06, t)); gu.uSorot.value.set(lerp(1.08, 1.1, t), 1.0, lerp(0.9, 0.86, t)); gu.uKetepuan.value = lerp(0.9, 1.05, t); }
    }
    if (G.persekitaran) D.setPersekitaran(undefined, mod === 'petang' ? 0.8 : lerp(0.35, 0.7, t));
  }

  // ---------------- watak: musuh & rakan ----------------
  function binaMusuh(asal, arah, jenis) {
    const [jenisOrang, gaya] = (jenis || G.misi.musuh || 'pengganas').split(':');
    const o = D.binaOrang(jenisOrang, { senjata: true, senjataJenis: gaya || G.misi.senjataNPC || 'moden', bayang: G.kualiti === 'tinggi' });
    o.g.position.set(asal.x, 0, asal.z); G.scene.add(o.g);
    const m = {
      o, x: asal.x, z: asal.z, nyawa: 100, keadaan: 'mara', arah,
      tahap: 0, sasaran: null, masa: 0, tembakSeterusnya: 1.5 + Math.random() * 2, tunduk: 0, mengintai: false, laju: 0,
      putar: 0, masaMati: 0, ditembak: 0, tombak: gaya === 'tombak', tikam: 1
    };
    if (m.tombak) m.keadaan = 'serbu'; else pilihPerlindungan(m);
    G.musuh.push(m);
    return m;
  }
  function setLaluan(arah) { return G.misi.laluan(arah); }
  function pilihPerlindungan(m) {
    const laluan = setLaluan(m.arah);
    const tahap = Math.min(m.tahap, laluan.length - 1);
    const set = G.perlindungan[laluan[tahap]];
    if (m.sasaran) m.sasaran.diambil = null;
    // pilih titik kosong terdekat
    let terbaik = null, dTerbaik = 1e9;
    for (const p of set) {
      if (p.diambil) continue;
      const d = Math.hypot(p.x - m.x, p.z - m.z) + Math.random() * 6;
      if (d < dTerbaik) { dTerbaik = d; terbaik = p; }
    }
    if (!terbaik) terbaik = set[Math.floor(Math.random() * set.length)];
    else terbaik.diambil = m;
    m.sasaran = terbaik; m.keadaan = 'mara';
  }

  function binaRakan(jenis, x, z, y, nama) {
    const [jenisOrang, gaya] = jenis.split(':');
    const o = D.binaOrang(jenisOrang, { senjata: true, senjataJenis: gaya || G.misi.senjataNPC || 'moden', bayang: G.kualiti === 'tinggi' });
    o.g.position.set(x, y || 0, z); G.scene.add(o.g);
    const r = { o, x, z, y: y || 0, nama, tembakSeterusnya: 1 + Math.random() * 3, tunduk: 0.6, tuju: null, laju: 0, aktif: true, busar: gaya === 'busar', bunyi: gaya === 'busar' ? 'panah' : null };
    G.rakan.push(r); return r;
  }

  // ---------------- tembakan ----------------
  const _v = new T.Vector3(), _d = new T.Vector3();
  function tembakPemain() {
    const W = SENJATA[G.senjata];
    const st = G.peluru[G.senjata];
    if (st.kelopak <= 0) { window.Bunyi.klik('kosong'); G.selangTembak = 0.3; if (st.simpanan > 0) isiSemula(); return; }
    st.kelopak--; G.stat.tembakan++;
    G.selangTembak = W.selang + (W.tunda || 0);
    if (W.tunda) { G.tundaTembak = W.tunda; window.Bunyi.klik('sumbu'); return; }
    lepasTembakan();
  }
  function lepasTembakan() {
    const W = SENJATA[G.senjata], st = G.peluru[G.senjata];
    G.cb.getar && G.cb.getar(W.berat ? 18 : 8);
    window.Bunyi.tembakan(W.bunyi || G.senjata, 0, 0);
    // kilat
    G.kilatMasa = 0.05; G.model[G.senjata].userData.kilat.visible = true;
    G.model[G.senjata].userData.kilat.material.rotation = Math.random() * 6.28;
    G.lampuKilat.position.copy(G.camera.position); G.lampuKilat.intensity = 3.2;
    { // asap muncung kecil di hadapan pemain
      G.camera.getWorldDirection(_d);
      const mx = G.camera.position.x + _d.x * 1.1, my = G.camera.position.y + _d.y * 1.1 - 0.12, mz = G.camera.position.z + _d.z * 1.1;
      for (let i = 0; i < 2; i++) lepasZarah(G.zDebu, mx, my, mz, _d.x * 0.8 + (Math.random() - 0.5) * 0.4, 0.3 + Math.random() * 0.3, _d.z * 0.8 + (Math.random() - 0.5) * 0.4, 0.9, 0.5, 0.49, 0.47, 1);
      // serbuk hitam: kepulan asap putih yang tebal
      for (let i = 0; i < (W.asap || 0); i++) lepasZarah(G.zAsap, mx + _d.x * (0.4 + i * 0.25), my + 0.05, mz + _d.z * (0.4 + i * 0.25), _d.x * (1.2 + Math.random()) + (Math.random() - 0.5) * 0.6, 0.25 + Math.random() * 0.35, _d.z * (1.2 + Math.random()) + (Math.random() - 0.5) * 0.6, 2.5 + Math.random() * 2, 0.62, 0.6, 0.56, 1);
    }
    // sentakan
    G.sentak += 1; G.pitch += W.sentak * (G.bidik > 0.5 ? 0.6 : 1); G.yaw += (Math.random() - 0.5) * W.sentak * 0.5;
    if (W.bolt) tunda(0.3, () => { if (st.kelopak > 0) { window.Bunyi.klik('bolt'); G.bolt = 0.7; } });
    for (let p = 0; p < (W.pelet || 1); p++) sinarPeluru(W, p);
  }
  function sinarPeluru(W, ke) {
    // arah sinar
    const serak = lerp(W.seraknya, W.seraknyaBidik, G.bidik) * (G.laju > 0.5 ? 1.6 : 1) * (input.tunduk ? 0.7 : 1);
    G.camera.getWorldDirection(_d);
    _d.x += (Math.random() - 0.5) * serak * 2; _d.y += (Math.random() - 0.5) * serak * 2; _d.z += (Math.random() - 0.5) * serak * 2; _d.normalize();
    const o = G.camera.position;
    const dunia = sinarDunia(o.x, o.y, o.z, _d.x, _d.y, _d.z, 160);
    let tKena = dunia.t, musuhKena = null;
    const jejari = G.sentuhan ? 0.55 : 0.4, TINGGI = [1.95, 1.52]; // puncak kepala ketika berdiri dan ketika mencangkung
    for (const m of G.musuh) {
      if (m.keadaan === 'mati' || m.keadaan === 'hilang') continue;
      const [tegak, cangkung] = m.o.tinggi || TINGGI, tinggi = lerp(tegak, cangkung, m.tunduk);
      const t = sinarSilinder(o.x, o.y, o.z, _d.x, _d.y, _d.z, m.x, m.z, jejari, 0, tinggi);
      if (t < tKena) { tKena = t; musuhKena = m; }
    }
    const hx = o.x + _d.x * tKena, hy = o.y + _d.y * tKena, hz = o.z + _d.z * tKena;
    if (musuhKena) {
      if (!ke) G.stat.kena++;
      musuhKena.nyawa -= W.rosak; musuhKena.ditembak = 0.25;
      if (!ke) { window.Bunyi.klik('kena'); tunjukPenanda(); }
      if (musuhKena.nyawa <= 0 && musuhKena.keadaan !== 'mati') bunuhMusuh(musuhKena, true);
      else { musuhKena.keadaan = 'mara'; musuhKena.mengintai = false; }
      for (let i = 0; i < 5; i++) lepasZarah(G.zDebu, hx, hy, hz, (Math.random() - 0.5) * 1.5, Math.random() * 1.5, (Math.random() - 0.5) * 1.5, 0.5, 0.35, 0.32, 0.26, 1);
    } else if (tKena < 160) {
      for (let i = 0; i < 6; i++) lepasZarah(G.zDebu, hx, hy, hz, (Math.random() - 0.5) * 2, 1 + Math.random() * 2, (Math.random() - 0.5) * 2, 0.6, 0.42, 0.38, 0.3, 2);
      lepasZarah(G.zAsap, hx, hy + 0.2, hz, 0, 0.4, 0, 1.2, 0.25, 0.24, 0.22, 1);
      if (dunia.kena && dunia.kena !== 'tanah') for (let i = 0; i < 3; i++) lepasZarah(G.zPercik, hx, hy, hz, (Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4, 0.25, 1, 0.75, 0.4);
      // peluru berdesing berhampiran musuh membuatkan mereka tunduk
      for (const m of G.musuh) if (m.keadaan !== 'mati' && Math.hypot(m.x - hx, m.z - hz) < 3) { m.mengintai = false; m.masa = 0; }
    }
  }
  function tunjukPenanda() { const p = $('penanda'); if (!p) return; p.classList.remove('nampak'); void p.offsetWidth; p.classList.add('nampak'); }

  function bunuhMusuh(m, olehPemain) {
    m.keadaan = 'mati'; m.masaMati = 0; m.nyawa = 0;
    if (m.sasaran) { m.sasaran.diambil = null; m.sasaran = null; }
    if (G.gelombang) G.gelombang.tumpas++; // penyerang yang berundur pada peringkat akhir tidak tergolong dalam mana-mana gelombang
    if (olehPemain) G.stat.tumpas++;
    kemaskiniObjektif();
  }

  function kilatMusuh(x, y, z) {
    const k = G.kilatMusuh.find(k => k.umur <= 0) || G.kilatMusuh[0];
    k.s.position.set(x, y, z); k.s.visible = true; k.umur = 0.06; k.s.material.rotation = Math.random() * 6;
    const d = Math.hypot(x - G.camera.position.x, z - G.camera.position.z);
    if (d < 40) { G.lampuKilatMusuh.position.set(x, y, z); G.lampuKilatMusuh.intensity = 2.5; }
  }
  function lukisTracer(ax, ay, az, bx, by, bz) {
    const t = G.tracer.find(t => t.umur <= 0); if (!t) return;
    t.ax = ax; t.ay = ay; t.az = az; t.bx = bx; t.by = by; t.bz = bz; t.umur = 0.12; t.l.visible = true;
  }

  function panBunyi(x, z) {
    const dx = x - G.camera.position.x, dz = z - G.camera.position.z;
    const kanan = Math.cos(G.yaw) * dx - Math.sin(G.yaw) * dz;
    const d = Math.hypot(dx, dz) || 1;
    return { jarak: d, pan: hadkan(kanan / d, -1, 1) };
  }

  function musuhTembak(m) {
    const K = KESUKARAN[G.kesukaran];
    const tangan = m.o.hujung; tangan.getWorldPosition(_v);
    const p = G.pemain;
    const mataY = input.tunduk ? 1.0 : 1.62;
    const dPemain = Math.hypot(p.x - m.x, p.z - m.z);
    const nampakPemain = dPemain < 75 && nampak(_v.x, _v.y, _v.z, p.x, mataY - 0.15, p.z);
    kilatMusuh(_v.x, _v.y, _v.z);
    if (G.misi.asapNPC) for (let i = 0; i < 2; i++) lepasZarah(G.zAsap, _v.x, _v.y, _v.z, (Math.random() - 0.5) * 0.5, 0.3 + Math.random() * 0.3, (Math.random() - 0.5) * 0.5, 3 + Math.random() * 2, 0.6, 0.58, 0.55, 1);
    const b = panBunyi(m.x, m.z);
    { const bm = G.misi.bunyiMusuh || ['raifel']; window.Bunyi.tembakan(bm[Math.floor(Math.random() * bm.length)], b.jarak, b.pan); }
    if (nampakPemain && !G.jelajah) {
      let peluang = 0.16 * K.tepat * hadkan(1.25 - dPemain / 60, 0.25, 1.1);
      if (G.laju > 0.6) peluang *= 0.6;
      if (input.tunduk) peluang *= 0.55;
      if (G.misi.pengubahTepat) peluang *= G.misi.pengubahTepat();
      if (G.pemain.kebal > 0) peluang = 0;
      if (Math.random() < peluang) {
        const rosak = (10 + Math.random() * 9) * K.rosak;
        G.pemain.nyawa -= rosak; G.pemain.masaCedera = 0;
        G.pemain.kesanCedera = Math.min(1, G.pemain.kesanCedera + 0.55);
        window.Bunyi.sakit(); G.cb.getar && G.cb.getar(60);
        G.kejutan = 0.35;
        arahCedera(m.x, m.z);
        if (G.pemain.nyawa <= 0) kalah();
      } else {
        // peluru tersasar berhampiran pemain
        const sx = p.x + (Math.random() - 0.5) * 3, sz = p.z + (Math.random() - 0.5) * 3, sy = Math.random() * 1.6;
        if (Math.random() < 0.35) lukisTracer(_v.x, _v.y, _v.z, sx, sy + 0.3, sz);
        if (Math.random() < 0.5) {
          for (let i = 0; i < 4; i++) lepasZarah(G.zDebu, sx, 0.05, sz, (Math.random() - 0.5) * 1.5, 1 + Math.random() * 2, (Math.random() - 0.5) * 1.5, 0.6, 0.4, 0.36, 0.28, 2);
          window.Bunyi.hentaman(b.pan);
        } else window.Bunyi.desing(b.pan);
      }
    } else {
      // tembak ke arah kubu yang dipertahankan
      const st = G.misi.sasaranMusuh || { x: 0, z: -20 };
      if (Math.random() < 0.25) lukisTracer(_v.x, _v.y, _v.z, st.x + (Math.random() - 0.5) * 12, 1 + Math.random() * 3, st.z + 4 - Math.random() * 6);
    }
  }
  function arahCedera(x, z) {
    const el = $('arahCedera'); if (!el) return;
    const dx = x - G.pemain.x, dz = z - G.pemain.z;
    const sudut = Math.atan2(dx, dz) - G.yaw;
    el.style.transform = 'translate(-50%,-50%) rotate(' + (-sudut * 180 / PI + 180) + 'deg)';
    el.classList.remove('nampak'); void el.offsetWidth; el.classList.add('nampak');
  }

  // ---------------- tindakan pemain ----------------
  function isiSemula() {
    if (!G || G.jeda || G.isi > 0 || G.tukar > 0) return;
    const W = SENJATA[G.senjata], st = G.peluru[G.senjata];
    if (st.kelopak >= W.kelopak || st.simpanan <= 0) return;
    G.isi = W.isi; G.isiJumlah = W.isi; window.Bunyi.klik('isi');
  }
  function tukarSenjata(ke) {
    if (!G || G.jeda || !G.adaKedua || G.senjataList.length < 2) return;
    const baru = ke || (G.senjata === G.senjataList[0] ? G.senjataList[1] : G.senjataList[0]);
    if (baru === G.senjata) return;
    G.senjataSeterusnya = baru; G.tukar = 0.5; G.isi = 0;
    window.Bunyi.klik('ui');
  }
  function guna() {
    if (!G || G.jeda) return;
    const z = G.zonAktif; if (z) z.lakukan();
  }

  // ---------------- HUD ----------------
  let hudCache = {};
  function setHUD(id, nilai, prop) {
    const kunci = id + (prop || '');
    if (hudCache[kunci] === nilai) return; hudCache[kunci] = nilai;
    const el = $(id); if (!el) return;
    if (prop === 'html') el.innerHTML = nilai; else if (prop === 'hidden') el.hidden = nilai; else el.textContent = nilai;
  }
  function kemaskiniObjektif() {
    if (!G) return;
    let teks = G.objektif.teks || '';
    if (G.objektif.kira) teks += ' (' + Math.min(G.gelombang.tumpas, G.gelombang.jumlah) + '/' + G.gelombang.jumlah + ')';
    setHUD('objektifTeks', teks);
  }
  function setObjektif(teks, opsyen) {
    G.objektif = Object.assign({ teks, kira: false, sasaran: null }, opsyen || {});
    const el = $('objektif'); if (el) { el.classList.remove('baru'); void el.offsetWidth; el.classList.add('baru'); }
    kemaskiniObjektif();
  }
  function dialog(nama, teks, tempoh) {
    const el = $('dialog'); if (!el) return;
    el.innerHTML = '';
    if (nama) { const n = document.createElement('b'); n.textContent = nama + ': '; el.appendChild(n); }
    el.appendChild(document.createTextNode(teks));
    el.classList.add('nampak');
    G.dialogTamat = G.masa + (tempoh || 4.5);
    if (window.Suara && !G.tamat) window.Suara.cakap(nama, teks);
  }
  function tutupDialog() { const el = $('dialog'); if (el) el.classList.remove('nampak'); G.dialogTamat = Infinity; }
  function bukaCatatan(id) {
    if (!G.catatanDibuka.includes(id)) G.catatanDibuka.push(id);
    G.cb.bukaCatatan(id);
  }

  // ---------------- misi: peringkat ----------------
  function mulaGelombang(def) {
    const K = KESUKARAN[G.kesukaran];
    G.gelombang = { jumlah: Math.round(def.jumlah * K.bilangan), maks: def.maks, arah: def.arah, dimunculkan: 0, tumpas: 0, selang: 0, def };
  }
  function kemaskiniGelombang(dt) {
    const W = G.gelombang; if (!W || !W.jumlah) return;
    const hidup = G.musuh.filter(m => m.keadaan !== 'mati' && m.keadaan !== 'hilang' && m.keadaan !== 'undur').length;
    W.selang -= dt;
    if (W.dimunculkan < W.jumlah && hidup < W.maks && W.selang <= 0) {
      const arah = W.arah[W.dimunculkan % W.arah.length];
      const asalArah = G.misi.asalArah ? G.misi.asalArah(arah) : arah;
      const jenis = W.def.jenis ? W.def.jenis[W.dimunculkan % W.def.jenis.length] : null;
      binaMusuh(G.titikMuncul[asalArah](), arah, jenis);
      W.dimunculkan++; W.selang = 1.2 + Math.random() * 2.2;
    }
  }
  function gelombangSelesai() { const W = G.gelombang; return W && W.jumlah > 0 && W.tumpas >= W.jumlah; }

  function pergiKe(pos, jejari) { return Math.hypot(G.pemain.x - pos.x, G.pemain.z - pos.z) < (jejari || 2.6); }

  function seterusnya() {
    G.peringkat++;
    G.titikSemak = G.peringkat;
    G.pemain.nyawa = Math.max(G.pemain.nyawa, 70);
    if (G.misi.peringkat[G.peringkat]) G.misi.peringkat[G.peringkat].mula();
  }

  function kalah() {
    if (G.tamat || G.kalah) return;
    G.kalah = true; input.tembak = false;
    G.cb.kalah();
  }
  function ulangTitikSemak() {
    // bersihkan musuh dan mula semula peringkat semasa
    G.musuh.forEach(m => { G.scene.remove(m.o.g); if (m.sasaran) m.sasaran.diambil = null; });
    G.musuh = [];
    G.jadual = G.jadual.filter(t => t.peringkat !== G.peringkat); // peringkat ini akan menjadualkannya semula
    G.kalah = false;
    G.pemain.nyawa = 100; G.pemain.kesanCedera = 0; G.pemain.kebal = 3;
    G.senjataList.forEach(k => { const W = SENJATA[k], st = G.peluru[k]; st.simpanan = Math.max(st.simpanan, Math.round(W.simpanan * 0.75)); st.kelopak = W.kelopak; });
    G.misi.ulang();
  }
  function menang() {
    if (G.tamat) return;
    G.tamat = true; input.tembak = false;
    if (G.misi.catatanAkhir) bukaCatatan(G.misi.catatanAkhir);
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
    G.cb.tamat({
      masa: G.masaMain, tumpas: G.stat.tumpas, tembakan: G.stat.tembakan, kena: G.stat.kena,
      ketepatan: G.stat.tembakan ? Math.round(G.stat.kena / G.stat.tembakan * 100) : 0,
      catatan: G.catatanDibuka.length
    });
  }

  // ---------------- mod jelajah ----------------
  function binaJelajah() {
    G.titikJelajah = G.misi.jelajah.map(t => {
      const g = new T.Group();
      const tiang = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 6, 12, 1, true), new T.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 0.1, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
      tiang.position.y = 3; g.add(tiang);
      const bola = new T.Sprite(new T.SpriteMaterial({ map: D.binaTekstur().cahaya, color: 0xffd27a, blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
      bola.position.y = 1.4; bola.scale.set(1.2, 1.2, 1); g.add(bola);
      g.position.set(t.x, 0, t.z); G.scene.add(g);
      return Object.assign({ g, dilawat: false }, t);
    });
    setObjektif(G.misi.teksJelajah + ': cari titik bercahaya untuk membaca catatan sejarah');
    G.jumlahJelajah = G.misi.jelajah.length;
  }
  function kemaskiniJelajah(dt) {
    let dilawat = 0;
    for (const t of G.titikJelajah) {
      t.g.children[1].position.y = 1.4 + Math.sin(G.masa * 2 + t.x) * 0.15;
      if (t.dilawat) { dilawat++; continue; }
      if (Math.hypot(G.pemain.x - t.x, G.pemain.z - t.z) < 2.2) {
        t.dilawat = true; dilawat++;
        t.g.children[0].material.opacity = 0.06; t.g.children[1].material.color.set(0x7a8a9a);
        bukaCatatan(t.id);
        G.kad = true; input.tembak = false;
        try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
        G.cb.bacaCatatan(t.id, () => { if (G) { G.kad = false; } });
        break;
      }
    }
    setHUD('objektifTeks', G.misi.teksJelajah + ': ' + dilawat + '/' + G.jumlahJelajah + ' catatan sejarah');
    // sasaran ke titik terdekat yang belum dilawat
    let dekat = null, dd = 1e9;
    for (const t of G.titikJelajah) if (!t.dilawat) { const d = Math.hypot(G.pemain.x - t.x, G.pemain.z - t.z); if (d < dd) { dd = d; dekat = t; } }
    G.objektif.sasaran = dekat;
    if (!dekat && !G.tamatJelajah) {
      G.tamatJelajah = true;
      tunda(1.2, menang); // jam permainan berhenti semasa kad terbuka, jadi ini menunggu kad ditutup
    }
  }

  // ---------------- gelung utama ----------------
  const _arahDepan = new T.Vector3(), _arahKanan = new T.Vector3(), _proj = new T.Vector3();
  function kemaskiniPemain(dt) {
    const p = G.pemain;
    // pandangan
    const kepekaan = 0.0022 * (G.opsyen.kepekaan || 1) * lerp(1, 0.55, G.bidik);
    G.yaw -= input.lihatX * kepekaan; G.pitch -= input.lihatY * kepekaan * (G.opsyen.terbalikY ? -1 : 1);
    input.lihatX = 0; input.lihatY = 0;
    G.pitch = hadkan(G.pitch, -1.35, 1.35);
    // gerakan
    let mx = input.gerakX, mz = input.gerakZ;
    if (kekunci.KeyW || kekunci.ArrowUp) mz -= 1; if (kekunci.KeyS || kekunci.ArrowDown) mz += 1;
    if (kekunci.KeyA || kekunci.ArrowLeft) mx -= 1; if (kekunci.KeyD || kekunci.ArrowRight) mx += 1;
    const len = Math.hypot(mx, mz); if (len > 1) { mx /= len; mz /= len; }
    const lari = (kekunci.ShiftLeft || input.lari) && mz < -0.3 && !input.tunduk && G.bidik < 0.3;
    const laju = (input.tunduk ? 1.7 : (lari ? 5.6 : 3.3)) * (G.bidik > 0.5 ? 0.6 : 1);
    const sinY = Math.sin(G.yaw), cosY = Math.cos(G.yaw);
    const vx = (mx * cosY + mz * sinY) * laju, vz = (-mx * sinY + mz * cosY) * laju;
    p.vx = lerp(p.vx, vx, Math.min(1, dt * 10)); p.vz = lerp(p.vz, vz, Math.min(1, dt * 10));
    p.x += p.vx * dt; p.z += p.vz * dt;
    tolak(p, 0.38);
    G.laju = Math.hypot(p.vx, p.vz) / 5.6;
    G.lari = lari;
    // tinggi mata
    p.tinggi = lerp(p.tinggi, input.tunduk ? 1.0 : 1.62, Math.min(1, dt * 9));
    G.langkah += Math.hypot(p.vx, p.vz) * dt * (lari ? 1.6 : 2.1);
    const bob = Math.sin(G.langkah) * 0.035 * Math.min(1, G.laju * 2) * (1 - G.bidik * 0.8);
    // kejutan bila cedera
    G.kejutan = Math.max(0, G.kejutan - dt);
    const goyang = G.kejutan * 0.06;
    G.camera.position.set(p.x, p.tinggi + bob, p.z);
    G.camera.rotation.set(G.pitch + (Math.random() - 0.5) * goyang, G.yaw + (Math.random() - 0.5) * goyang, Math.sin(G.langkah * 0.5) * 0.004 * G.laju, 'YXZ');
    // bidik
    const mahuBidik = (input.bidik || input.bidikTogol) && G.isi <= 0 && G.tukar <= 0 && !lari;
    G.bidik = lerp(G.bidik, mahuBidik ? 1 : 0, Math.min(1, dt * 12));
    const fov = lerp(72, SENJATA[G.senjata].fov, G.bidik);
    if (Math.abs(G.camera.fov - fov) > 0.05) { G.camera.fov = fov; G.camera.updateProjectionMatrix(); }
    // nyawa pulih
    p.masaCedera += dt; p.kebal = Math.max(0, p.kebal - dt);
    if (p.masaCedera > 4 && p.nyawa < 100) p.nyawa = Math.min(100, p.nyawa + dt * 22);
    p.kesanCedera = Math.max(0, p.kesanCedera - dt * 0.6);
    const merah = Math.max(p.kesanCedera, (1 - p.nyawa / 100) * 0.85);
    const lapis = $('cedera'); if (lapis) lapis.style.opacity = merah.toFixed(2);
    // tembak
    G.selangTembak -= dt;
    if (input.tembak && G.selangTembak <= 0 && G.isi <= 0 && G.tukar <= 0 && !G.jelajah && !lari) {
      if (!SENJATA[G.senjata].auto) { if (!G.tembakDilepas) return; G.tembakDilepas = false; }
      tembakPemain();
    }
    if (!input.tembak) G.tembakDilepas = true;
  }

  function kemaskiniSenjata(dt) {
    // isi semula & tukar
    if (G.isi > 0) {
      G.isi -= dt;
      if (G.isi <= 0) {
        const W = SENJATA[G.senjata], st = G.peluru[G.senjata];
        const perlu = W.kelopak - st.kelopak, ambil = Math.min(perlu, st.simpanan);
        st.kelopak += ambil; st.simpanan -= ambil;
      }
    }
    if (G.tukar > 0) {
      G.tukar -= dt;
      if (G.tukar <= 0.25 && G.senjataSeterusnya) {
        G.model[G.senjata].visible = false; G.senjata = G.senjataSeterusnya; G.senjataSeterusnya = null; G.model[G.senjata].visible = true;
      }
    }
    if (G.tundaTembak > 0) { G.tundaTembak -= dt; if (G.tundaTembak <= 0) lepasTembakan(); }
    G.bolt = Math.max(0, G.bolt - dt);
    G.sentak = Math.max(0, G.sentak - dt * 7);
    if (G.kilatMasa > 0) { G.kilatMasa -= dt; if (G.kilatMasa <= 0) G.senjataList.forEach(k => { G.model[k].userData.kilat.visible = false; }); }
    G.lampuKilat.intensity = Math.max(0, G.lampuKilat.intensity - dt * 50);
    G.lampuKilatMusuh.intensity = Math.max(0, G.lampuKilatMusuh.intensity - dt * 40);
    G.lampuModel.intensity = G.lampuKilat.intensity * 0.9 + (G.apiMaks > 0.3 ? 0.25 : 0);
    // pose model
    const m = G.model[G.senjata], ud = m.userData;
    const pos = _v.copy(ud.posPinggul).lerp(ud.posBidik, G.bidik);
    const bob = Math.sin(G.langkah) * 0.012 * Math.min(1, G.laju * 2) * (1 - G.bidik * 0.85);
    const bobY = Math.abs(Math.cos(G.langkah)) * 0.01 * Math.min(1, G.laju * 2) * (1 - G.bidik * 0.85);
    let turun = 0, putarX = 0, putarZ = 0;
    if (G.isi > 0) { const k = 1 - G.isi / G.isiJumlah; const s = Math.sin(k * PI); turun = s * 0.12; putarX = -s * 0.5; putarZ = s * 0.6; }
    if (G.tukar > 0) { const k = G.tukar / 0.5; const s = Math.sin(k * PI); turun = s * 0.35; putarX = -s * 0.8; }
    if (G.lari) { putarZ += 0.5; putarX -= 0.25; turun += 0.04; }
    if (G.bolt > 0) { const s = Math.sin((1 - G.bolt / 0.7) * PI); putarZ += s * 0.25; ud.tanganKiri.position.z = 0; }
    const berat = SENJATA[G.senjata].berat;
    const sentak = G.sentak * (berat ? 0.06 : 0.02);
    m.position.set(pos.x + bob, pos.y - turun + bobY, pos.z + sentak);
    m.rotation.set(putarX + G.sentak * (berat ? 0.12 : 0.035), 0, putarZ);
    if (ud.sumbu) { ud.sumbu.material.color.setRGB(5 + Math.sin(G.masa * 13) * 1.5, 1.6, 0.4); }
    G.modelGoyang = G.modelGoyang || { x: 0, y: 0 };
    // HUD peluru
    const W = SENJATA[G.senjata], st = G.peluru[G.senjata];
    setHUD('senjataNama', W.nama);
    setHUD('peluruKelopak', String(st.kelopak));
    setHUD('peluruSimpanan', '/ ' + st.simpanan);
    setHUD('isiPetunjuk', G.isi > 0 ? 'Mengisi peluru...' : (st.kelopak === 0 && st.simpanan > 0 ? 'Tekan R / ISI untuk isi peluru' : (st.kelopak === 0 && st.simpanan === 0 ? 'Peluru habis: cari peti peluru' : '')));
    const pusat = $('pusat'); if (pusat) pusat.style.opacity = G.bidik > 0.6 ? 0 : (G.lari ? 0.2 : 0.85);
  }

  function kemaskiniMusuh(dt) {
    const p = G.pemain;
    for (const m of G.musuh) {
      const o = m.o;
      m.ditembak = Math.max(0, m.ditembak - dt);
      if (m.keadaan === 'mati') {
        m.masaMati += dt;
        const k = Math.min(1, m.masaMati / 0.55);
        o.badan.rotation.x = -k * k * (PI / 2) * 0.96;
        o.badan.position.y = Math.sin(k * PI) * 0.15;
        o.badan.position.z = k * 0.4;
        if (m.masaMati > 9) { m.keadaan = 'hilang'; G.scene.remove(o.g); }
        continue;
      }
      if (m.keadaan === 'hilang') continue;
      if (m.keadaan === 'skrip') { o.g.position.set(m.x, 0, m.z); o.g.rotation.y = m.putar; D.animOrang(o, dt, m.laju || 0, 0, true); continue; }
      let tx = m.x, tz = m.z, bergerak = false;
      if (m.keadaan === 'undur') {
        const asal = G.misi.undur(m);
        tx = asal.x; tz = asal.z; bergerak = true;
        if (Math.hypot(m.x - tx, m.z - tz) < 3) { m.keadaan = 'hilang'; G.scene.remove(o.g); continue; }
      } else if (m.keadaan === 'serbu') {
        // pembawa tombak: mara terus ke arah pemain dan menikam apabila dekat
        const dp = Math.hypot(p.x - m.x, p.z - m.z);
        m.tikam -= dt;
        if (dp > 1.9) { tx = p.x; tz = p.z; bergerak = true; }
        else {
          m.putar = Math.atan2(p.x - m.x, p.z - m.z);
          if (m.tikam <= 0 && !G.jelajah) {
            m.tikam = 1.5 + Math.random() * 0.6; m.lunge = 0.35;
            const K = KESUKARAN[G.kesukaran];
            if (G.pemain.kebal <= 0) {
              G.pemain.nyawa -= 16 * K.rosak; G.pemain.masaCedera = 0; G.pemain.kesanCedera = Math.min(1, G.pemain.kesanCedera + 0.6);
              window.Bunyi.sakit(); G.cb.getar && G.cb.getar(60); G.kejutan = 0.4; arahCedera(m.x, m.z);
              if (G.pemain.nyawa <= 0) kalah();
            }
          }
        }
        m.lunge = Math.max(0, (m.lunge || 0) - dt);
        o.torsoG.position.z = Math.sin((m.lunge / 0.35) * PI) * 0.25;
      } else if (m.keadaan === 'mara' && m.sasaran) {
        tx = m.sasaran.x; tz = m.sasaran.z; bergerak = true;
        if (Math.hypot(m.x - tx, m.z - tz) < 0.5) { m.keadaan = 'berlindung'; m.masa = 0; m.mengintai = false; m.kitaran = 0; }
      }
      if (bergerak) {
        const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz) || 1;
        const laju = m.keadaan === 'undur' ? 4.2 : (m.keadaan === 'serbu' ? 2.9 : (m.ditembak > 0 ? 3.8 : 2.6));
        m.x += dx / d * laju * dt; m.z += dz / d * laju * dt;
        const pos = { x: m.x, z: m.z }; tolak(pos, 0.35); m.x = pos.x; m.z = pos.z;
        m.putar = Math.atan2(dx, dz);
        m.laju = lerp(m.laju, laju / 4.2, dt * 6); m.tunduk = lerp(m.tunduk, m.keadaan === 'serbu' ? 0 : 0.15, dt * 5);
        m.tembakSeterusnya -= dt * 0.3;
      } else if (m.keadaan === 'serbu') {
        m.laju = lerp(m.laju, 0, dt * 8); m.tunduk = lerp(m.tunduk, 0, dt * 6);
      } else {
        m.laju = lerp(m.laju, 0, dt * 8);
        // hadap ke pemain / balai
        const sm = G.misi.sasaranMusuh || { x: 0, z: -20 };
        const sasarX = G.jelajah ? sm.x : p.x, sasarZ = G.jelajah ? sm.z : p.z;
        m.putar = Math.atan2(sasarX - m.x, sasarZ - m.z);
        m.masa += dt;
        if (m.mengintai) {
          m.tunduk = lerp(m.tunduk, 0, dt * 6);
          m.tembakSeterusnya -= dt;
          if (m.tembakSeterusnya <= 0) {
            musuhTembak(m);
            m.tembakSeterusnya = 0.5 + Math.random() * 1.1;
            m.tembakDalamKitaran = (m.tembakDalamKitaran || 0) + 1;
          }
          if (m.masa > 2.5 + Math.random() * 1.5 || m.tembakDalamKitaran > 3) { m.mengintai = false; m.masa = 0; m.tembakDalamKitaran = 0; m.kitaran++; }
        } else {
          m.tunduk = lerp(m.tunduk, 1, dt * 6);
          if (m.masa > 1.5 + Math.random() * 2) {
            m.masa = 0;
            const laluan = setLaluan(m.arah);
            if (m.kitaran >= 2 && m.tahap < laluan.length - 1 && Math.random() < 0.55) { m.tahap++; pilihPerlindungan(m); }
            else { m.mengintai = true; m.tembakSeterusnya = 0.4 + Math.random() * 0.8; }
          }
        }
      }
      o.g.position.set(m.x, 0, m.z);
      o.g.rotation.y = m.putar;
      D.animOrang(o, dt, m.laju, m.tunduk * 0.9, true);
    }
  }

  function kemaskiniRakan(dt) {
    for (const r of G.rakan) {
      const o = r.o;
      let laju = 0;
      if (r.tuju) {
        const dx = r.tuju.x - r.x, dz = r.tuju.z - r.z, d = Math.hypot(dx, dz);
        if (d < 0.4) r.tuju = null;
        else { r.x += dx / d * 3.5 * dt; r.z += dz / d * 3.5 * dt; r.putar = Math.atan2(dx, dz); laju = 0.9; }
      }
      // sasaran musuh terdekat
      let sasaran = null, dd = 1e9;
      if (!G.jelajah) for (const m of G.musuh) if (m.keadaan === 'berlindung' || m.keadaan === 'mara' || m.keadaan === 'serbu') { const d = Math.hypot(m.x - r.x, m.z - r.z); if (d < dd && d < 60) { dd = d; sasaran = m; } }
      if (!r.tuju && sasaran) {
        r.putar = Math.atan2(sasaran.x - r.x, sasaran.z - r.z);
        r.tembakSeterusnya -= dt;
        r.tunduk = lerp(r.tunduk, r.tembakSeterusnya < 0.8 ? 0 : 0.7, dt * 4);
        if (r.tembakSeterusnya <= 0) {
          r.tembakSeterusnya = 1.6 + Math.random() * 2.4;
          if (r.o.hujung && !r.busar) { r.o.hujung.getWorldPosition(_v); kilatMusuh(_v.x, _v.y, _v.z); if (G.misi.asapNPC) lepasZarah(G.zAsap, _v.x, _v.y, _v.z, 0, 0.4, 0, 3, 0.6, 0.58, 0.55, 1); }
          const b = panBunyi(r.x, r.z); window.Bunyi.tembakan(r.bunyi || G.misi.bunyiRakan || 'raifel', b.jarak, b.pan);
          // peluang kecil rakan menumpaskan musuh (pemain tetap watak utama)
          if (Math.random() < 0.09 && sasaran.mengintai) { sasaran.nyawa = 0; bunuhMusuh(sasaran, false); }
        }
      } else if (!r.tuju) { r.tunduk = lerp(r.tunduk, G.jelajah ? 0 : 0.5, dt * 3); }
      o.g.position.set(r.x, r.y, r.z); o.g.rotation.y = r.putar || 0;
      D.animOrang(o, dt, laju, r.tunduk, true);
    }
    if (G.keluarga) for (const k of G.keluarga) {
      let laju = 0;
      if (k.tuju) { const dx = k.tuju.x - k.x, dz = k.tuju.z - k.z, d = Math.hypot(dx, dz); if (d < 0.3) { k.tuju = null; } else { k.x += dx / d * 3.6 * dt; k.z += dz / d * 3.6 * dt; k.o.g.rotation.y = Math.atan2(dx, dz); laju = 1; } }
      else { k.tunduk = lerp(k.tunduk, 1, dt * 3); k.o.g.rotation.y = 0; }
      k.o.g.position.set(k.x, 0, k.z); D.animOrang(k.o, dt, laju, k.tunduk, false);
    }
  }

  function kemaskiniKesan(dt) {
    // kebakaran bangunan (didaftar oleh misi)
    let jumlahApi = 0;
    for (const a of G.api) {
      if (a.v <= 0) continue;
      a.v = Math.min(1, a.v + dt * a.laju);
      jumlahApi += a.v;
      const kadar = a.v * (G.kualiti === 'rendah' ? 40 : 90) * dt;
      for (let i = 0; i < kadar; i++) {
        const x = lerp(a.x0, a.x1, Math.random()), z = lerp(a.z0, a.z1, Math.random());
        const y = (a.yBawah || 0) + a.y * (0.4 + Math.random() * 0.6);
        lepasZarah(G.zApi, x, y, z, (Math.random() - 0.5) * 0.6, 1.5 + Math.random() * 2.5, (Math.random() - 0.5) * 0.6, 0.6 + Math.random() * 0.6, 1.0, 0.45 + Math.random() * 0.25, 0.12);
        if (Math.random() < 0.18) lepasZarah(G.zAsap, x, (a.yBawah || 0) + a.y + 1, z, 0.6 + Math.random() * 0.6, 2 + Math.random() * 1.5, (Math.random() - 0.5) * 0.4, 5 + Math.random() * 3, 0.12, 0.11, 0.1, 1);
        if (Math.random() < 0.06) lepasZarah(G.zPercik, x, (a.yBawah || 0) + a.y, z, (Math.random() - 0.5) * 2, 3 + Math.random() * 3, (Math.random() - 0.5) * 2, 1.5, 1, 0.6, 0.2);
      }
      a.lampuApi.intensity = (2.2 + Math.sin(G.masa * 17 + a.x0) * 0.4 + Math.sin(G.masa * 7.3) * 0.5) * a.v;
      // kegelapan bangunan terbakar
      if (a.v > 0.4 && !a.hangus && a.bangunan) { a.hangus = true; a.bangunan.traverse(m => { if (m.isMesh && m.material.color && !m.material.isMeshBasicMaterial) m.material.color.multiplyScalar(0.55); if (m.isMesh && m.material.isMeshBasicMaterial && m.material.color) m.material.color.set(a.warnaKaca || 0xff7a2a); }); }
    }
    G.apiMaks = G.api.reduce((mx, a) => Math.max(mx, a.v), 0);
    window.Bunyi.setApi(Math.min(1, jumlahApi));
    if (G.air) G.air.mat.uniforms.uApi.value = Math.min(1, jumlahApi);
    if (D.setRim && G.rimAsas) { const a = Math.min(1, jumlahApi); D.setRim(lerp(G.rimAsas[0], 1.1, a), lerp(G.rimAsas[1], 0.5, a), lerp(G.rimAsas[2], 0.2, a)); }
    kemaskiniZarah(G.zApi, dt); kemaskiniZarah(G.zAsap, dt); kemaskiniZarah(G.zDebu, dt); kemaskiniZarah(G.zPercik, dt);
    // tracer
    for (const t of G.tracer) {
      if (t.umur <= 0) continue;
      t.umur -= dt;
      const k = 1 - t.umur / 0.12, k2 = Math.min(1, k + 0.35);
      const a = t.l.geometry.attributes.position.array;
      a[0] = lerp(t.ax, t.bx, k); a[1] = lerp(t.ay, t.by, k); a[2] = lerp(t.az, t.bz, k);
      a[3] = lerp(t.ax, t.bx, k2); a[4] = lerp(t.ay, t.by, k2); a[5] = lerp(t.az, t.bz, k2);
      t.l.geometry.attributes.position.needsUpdate = true;
      if (t.umur <= 0) t.l.visible = false;
    }
    for (const k of G.kilatMusuh) { if (k.umur > 0) { k.umur -= dt; if (k.umur <= 0) k.s.visible = false; } }
    kelipPelita();
    // air & kabus
    if (G.air) G.air.mat.uniforms.uMasa.value = G.masa;
    D.kemaskini(G.masa);
    if (G.langit.mat.uniforms.uMasa) G.langit.mat.uniforms.uMasa.value = G.masa;
    if (G.kabusTanah) G.kabusTanah.mat.uniforms.uMasa.value = G.masa;
    G.kabus.forEach((s, i) => { s.position.x += dt * 0.6; if (s.position.x > 90) s.position.x = -90; s.material.opacity = 0.1 * (1 - G.subuh * 0.5); });
    // tembakan jauh (suasana) sebelum gelombang
    if (G.tembakanJauh > 0 && !G.jelajah) {
      if (Math.random() < G.tembakanJauh * dt * 2.2) {
        const tj = G.misi.tembakanJauh || { x: 0, z: -10, sasaranZ: -16 };
        const sudut = (tj.sudut0 || 0.2) + Math.random() * (tj.julat || PI); const jarak = 35 + Math.random() * 25;
        const x = tj.x + Math.cos(sudut) * jarak, z = tj.z + Math.sin(sudut) * jarak;
        kilatMusuh(x, 1.3, z);
        const bm = G.misi.bunyiMusuh || ['raifel'];
        const b = panBunyi(x, z); window.Bunyi.tembakan(bm[Math.floor(Math.random() * bm.length)], b.jarak, b.pan);
        if (Math.random() < 0.5) lukisTracer(x, 1.3, z, tj.x + (Math.random() - 0.5) * 12, 1 + Math.random() * 3, tj.sasaranZ);
      }
    }
    if (G.misi.kemaskini) G.misi.kemaskini(dt);
    kemaskiniHujan(dt);
    if (G.peringkat >= 4 || G.subuh > 0) setSuasana(G.subuh, G.jelajah ? 'petang' : null);
  }

  // anak panah objektif & zon interaksi
  function kemaskiniPanduan() {
    const sasaran = G.objektif && G.objektif.sasaran;
    const el = $('penandaObjektif');
    if (el) {
      if (!sasaran) el.hidden = true;
      else {
        _proj.set(sasaran.x, 1.4, sasaran.z).project(G.camera);
        const belakang = _proj.z > 1;
        let x = _proj.x, y = _proj.y;
        if (belakang) { x = -x; y = -y; }
        const di_luar = belakang || Math.abs(x) > 0.9 || Math.abs(y) > 0.85;
        if (di_luar) { const s = Math.max(Math.abs(x) / 0.9, Math.abs(y) / 0.85); x /= s; y /= s; }
        el.hidden = false;
        el.style.left = ((x + 1) / 2 * 100) + '%'; el.style.top = ((1 - y) / 2 * 100) + '%';
        const d = Math.round(Math.hypot(G.pemain.x - sasaran.x, G.pemain.z - sasaran.z));
        setHUD('penandaJarak', d + ' m');
      }
    }
    // zon interaksi
    let zon = null;
    for (const z of G.zon) if (z.aktif() && Math.hypot(G.pemain.x - z.x, G.pemain.z - z.z) < z.r) { zon = z; break; }
    G.zonAktif = zon;
    setHUD('petunjuk', zon ? (G.sentuhan ? '' : '[E] ') + zon.label : '');
    setHUD('petunjuk', !zon, 'hidden');
    const b = $('btnGuna'); if (b) b.hidden = !zon;
  }

  function gelung() {
    if (!G) return;
    G.raf = requestAnimationFrame(gelung);
    const sebenar = G.jam.getDelta(), dt = Math.min(0.05, sebenar);
    if (!G.jeda && !G.kalah) G.masaMain += Math.min(1, sebenar);
    if (G.jeda || G.kalah || G.kad) { if (!G.jeda && !G.kalah && G.kad) { /* kad terbuka */ } lukis(); return; }
    G.masa += dt;
    jalankanJadual();
    if (G.masa >= G.dialogTamat) tutupDialog();
    kemaskiniPemain(dt);
    kemaskiniSenjata(dt);
    if (G.jelajah) kemaskiniJelajah(dt);
    else if (!G.tamat && G.misi.peringkat[G.peringkat]) G.misi.peringkat[G.peringkat].kemaskini(dt);
    kemaskiniMusuh(dt);
    kemaskiniRakan(dt);
    kemaskiniKesan(dt);
    kemaskiniPanduan();
    // nilai nyawa (bar)
    const bar = $('nyawaIsi'); if (bar) bar.style.width = Math.max(0, G.pemain.nyawa) + '%';
    lukis();
  }

  function lukis() {
    const r = G.renderer;
    G.kameraModel.fov = lerp(62, 50, G.bidik); G.kameraModel.updateProjectionMatrix();
    if (G.pasca) {
      const gu = G.pasca.gred.uniforms;
      gu.uMasa.value = G.masa; gu.uDedahan.value = G.dedahan || 1.2;
      gu.uCedera.value = Math.min(0.6, (G.pemain.kesanCedera || 0) * 0.5);
      gu.uAberasi.value = 0.0006 + (G.pemain.kesanCedera || 0) * 0.006;
      gu.uVignet.value = 0.38 + G.bidik * 0.25;
      G.pasca.comp.render();
      return;
    }
    r.clear();
    r.render(G.scene, G.camera);
    r.clearDepth();
    r.render(G.sceneModel, G.kameraModel);
  }

  function saizSemula() {
    if (!G) return;
    const w = window.innerWidth, h = window.innerHeight;
    G.renderer.setSize(w, h, false);
    G.camera.aspect = w / h; G.camera.updateProjectionMatrix();
    G.kameraModel.aspect = w / h; G.kameraModel.updateProjectionMatrix();
    if (G.pasca) G.pasca.saiz(w, h);
    const skala = h * G.renderer.getPixelRatio() / 2;
    (G.semuaZarah || []).forEach(Z => Z.mat.uniforms.uSkala.value = skala);
  }

  // ---------------- API untuk fail misi ----------------
  const API = {
    get G() { return G; }, SENJATA, KESUKARAN, input,
    setObjektif, dialog, bukaCatatan, setHUD, mulaGelombang, kemaskiniGelombang, gelombangSelesai, pergiKe, seterusnya, menang,
    binaRakan, binaMusuh, bunuhMusuh, tukarSenjata, tunda, setPerlindungan, cederakanPemain, binaApi, mulaApi, binaKabusSungai, dokumen, letupan,
    lepasZarah, kilatMusuh, lukisTracer, panBunyi, nampak, setSuasana
  };

  // ---------------- API awam ----------------
  function mula(opsyen, cb) {
    henti();
    const misi = window.MISI && window.MISI[opsyen.misi || 'bukit-kepong'];
    if (!misi) { cb.ralat && cb.ralat('Misi ini belum tersedia.'); return false; }
    const kualiti = opsyen.kualiti || 'sederhana';
    const kanvas = document.createElement('canvas'); kanvas.id = 'kanvasPermainan';
    $('pentas').appendChild(kanvas);
    let renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas: kanvas, antialias: kualiti !== 'rendah', powerPreference: 'high-performance' });
    } catch (e) { cb.ralat && cb.ralat('WebGL tidak disokong oleh pelayar ini.'); return false; }
    const nisbah = kualiti === 'tinggi' ? Math.min(window.devicePixelRatio || 1, 2) : (kualiti === 'sederhana' ? Math.min(window.devicePixelRatio || 1, 1.25) : 0.8);
    renderer.setPixelRatio(nisbah);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = kualiti === 'tinggi'; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.autoClear = false;
    D.setResolusi(kualiti === 'tinggi' ? 1024 : 512);

    G = {
      opsyen, cb, kualiti, renderer, jelajah: opsyen.mod === 'jelajah', kesukaran: opsyen.kesukaran || 'biasa',
      scene: new T.Scene(), camera: new T.PerspectiveCamera(72, 1, 0.08, 600),
      sceneModel: new T.Scene(), kameraModel: new T.PerspectiveCamera(62, 1, 0.01, 5),
      jam: new T.Clock(), masa: 0, yaw: PI, pitch: -0.02, bidik: 0, laju: 0, langkah: 0, sentak: 0, kejutan: 0, bolt: 0,
      misi, senjataList: misi.senjata.slice(),
      pemain: { x: misi.pemainMula.x, z: misi.pemainMula.z, vx: 0, vz: 0, tinggi: 1.62, nyawa: 100, masaCedera: 10, kesanCedera: 0, kebal: 2 },
      senjata: misi.senjata[0], senjataSeterusnya: null, adaKedua: !!misi.adaKeduaMula, isi: 0, isiJumlah: 1, tukar: 0, selangTembak: 0, kilatMasa: 0, tembakDilepas: true,
      peluru: {}, api: [], apiMaks: 0,
      musuh: [], rakan: [], zon: [], peringkat: 0, titikSemak: 0, subuh: 0,
      stat: { tembakan: 0, kena: 0, tumpas: 0 }, catatanDibuka: [], objektif: { teks: '' }, gelombang: null,
      tamat: false, kalah: false, jeda: false, mula: false, kad: false, sentuhan: !!opsyen.sentuhan,
      jadual: [], dialogTamat: Infinity,
      masaMain: 0 // masa sebenar bermain, termasuk membaca catatan, tidak termasuk jeda dan skrin tewas
    };
    G.yaw = misi.pemainMula.yaw !== undefined ? misi.pemainMula.yaw : PI;
    G.senjataList.forEach(k => { G.peluru[k] = { kelopak: SENJATA[k].kelopak, simpanan: SENJATA[k].simpanan }; });
    misi.pasang(API);
    hudCache = {};
    if (G.sentuhan) document.body.classList.add('modSentuh');
    G.scene.background = null;
    // grafik sinematik (sederhana & tinggi): HDR + cahaya kembang + gred warna + FXAA
    if (kualiti !== 'rendah' && window.Grafik) {
      try {
        G.pasca = window.Grafik.binaPasca(renderer, G.scene, G.camera, G.sceneModel, G.kameraModel, kualiti);
        if (G.pasca) { renderer.toneMapping = T.NoToneMapping; document.body.classList.add('pasca'); }
      } catch (e) { console.warn('Pasca-pemprosesan gagal:', e); G.pasca = null; }
      try { G.persekitaran = window.Grafik.binaPersekitaran(renderer); } catch (e) { G.persekitaran = null; }
    }
    misi.binaPeta();
    binaCahaya();
    if (misi.binaCahaya) misi.binaCahaya();
    D.linearkan(G.scene);
    if (G.persekitaran) D.setPersekitaran(G.persekitaran, 0.35);
    setSuasana(0, G.jelajah ? 'petang' : null);
    // model senjata
    const cm = new T.HemisphereLight(0x8090b0, 0x302820, G.jelajah ? 1.0 : 0.5); G.sceneModel.add(cm);
    const dm = new T.DirectionalLight(0xbfd0ff, G.jelajah ? 0.6 : 0.3); dm.position.set(-1, 2, 1); G.sceneModel.add(dm);
    G.lampuModel = new T.PointLight(0xffb070, 0, 2, 2); G.lampuModel.position.set(0, 0, -0.6); G.sceneModel.add(G.lampuModel);
    G.model = {};
    G.senjataList.forEach((k, i) => { G.model[k] = binaModelSenjata(SENJATA[k].model || k); G.sceneModel.add(G.model[k]); G.model[k].visible = i === 0; });
    if (G.persekitaran) Object.values(G.model).forEach(m => m.userData.bahanEnv.forEach(b => { b.envMap = G.persekitaran; b.envMapIntensity = G.jelajah ? 1.0 : 0.6; b.needsUpdate = true; }));
    if (G.jelajah) { G.sceneModel.visible = false; cm.intensity = 1.4; }
    misi.rakan();
    misi.zon();
    pasangInput();
    dengar(window, 'resize', saizSemula);
    saizSemula();
    if (G.jelajah) { G.pemain.x = misi.jelajahMula.x; G.pemain.z = misi.jelajahMula.z; G.yaw = misi.jelajahMula.yaw; binaJelajah(); }
    else { (misi.catatanMula || []).forEach(bukaCatatan); misi.peringkat[0].mula(); }
    G.mula = true;
    window.Bunyi.mulaSuasana(misi.bunyiSuasana);
    if (!G.jelajah) window.Bunyi.mulaMuzik(misi.muzik || 'tegang');
    gelung();
    // laporan untuk ujian
    window.__keadaanPermainan = () => G && ({ peringkat: G.peringkat, musuh: G.musuh.length, nyawa: G.pemain.nyawa, x: G.pemain.x, z: G.pemain.z });
    if (window.__UJI) window.__uji = { G: () => G, input, bunuh: bunuhMusuh, guna, tembakPemain, ulang: ulangTitikSemak, API };
    return true;
  }

  function henti() {
    if (!G) return;
    cancelAnimationFrame(G.raf);
    buangDengar();
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
    window.Bunyi.henti();
    if (window.Suara) window.Suara.henti();
    G.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    G.renderer.dispose();
    try { G.renderer.forceContextLoss(); } catch (e) {}
    const k = G.renderer.domElement; if (k && k.parentNode) k.parentNode.removeChild(k);
    tutupDialog();
    G = null;
    document.body.classList.remove('modSentuh'); document.body.classList.remove('pasca');
    lepaskanKawalan(); input.bidikTogol = input.tunduk = false;
    sentuh = { joy: null, lihat: null };
    ['btnBidik', 'btnTunduk'].forEach(id => { const b = $(id); if (b) b.classList.remove('hidup'); });
  }

  function jeda(ya) {
    if (!G) return;
    G.jeda = ya; lepaskanKawalan(); window.Bunyi.jeda(ya);
    if (ya) { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} if (window.Suara) window.Suara.henti(); }
    else { G.jam.getDelta(); }
    kemaskiniKlikMula();
  }
  function kemaskiniKlikMula() {
    const t = $('klikMula'); if (!t || !G) return;
    t.hidden = G.sentuhan || G.jeda || G.tamat || !!G.kad || G.kalah || document.pointerLockElement === G.renderer.domElement;
  }
  function kunciTetikus() {
    if (!G || G.sentuhan) return;
    const kan = G.renderer.domElement;
    const biasa = () => { try { const p = kan.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
    // pergerakan tetikus mentah (tanpa pecutan sistem) jika pelayar menyokong
    try {
      const p = kan.requestPointerLock({ unadjustedMovement: true });
      if (p && p.catch) p.catch(biasa);
    } catch (e) { biasa(); }
  }
  function setTetapan(t) { if (G) Object.assign(G.opsyen, t); }

  return {
    mula, henti, jeda, mintaJeda, kunciTetikus, setTetapan,
    ulang: () => { if (G) ulangTitikSemak(); },
    aktif: () => !!G,
    sedangJeda: () => !!(G && G.jeda),
    adaSentuhan: () => !!(G && G.sentuhan)
  };
})();
