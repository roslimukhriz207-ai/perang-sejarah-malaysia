// Perang Sejarah Malaysia - enjin permainan dan misi "Malam di Bukit Kepong".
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

  const SENJATA = {
    raifel: { nama: 'Lee-Enfield', kelopak: 10, simpanan: 40, selang: 0.95, isi: 2.8, rosak: 100, seraknya: 0.02, seraknyaBidik: 0.0015, sentak: 0.055, fov: 46, auto: false },
    sten: { nama: 'Sten', kelopak: 32, simpanan: 128, selang: 0.115, isi: 2.3, rosak: 40, seraknya: 0.03, seraknyaBidik: 0.009, sentak: 0.014, fov: 58, auto: true }
  };

  // ---------------- input ----------------
  const kekunci = {};
  const input = { gerakX: 0, gerakZ: 0, lihatX: 0, lihatY: 0, tembak: false, bidik: false, bidikTogol: false, tunduk: false, lari: false };
  let sentuh = { joy: null, lihat: null };
  let pengendali = [];

  function dengar(sasaran, jenis, fn, o) { sasaran.addEventListener(jenis, fn, o); pengendali.push([sasaran, jenis, fn, o]); }
  function buangDengar() { pengendali.forEach(([s, j, f, o]) => s.removeEventListener(j, f, o)); pengendali = []; }

  function pasangInput() {
    const kekunciPermainan = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR', 'KeyQ', 'KeyE', 'KeyC', 'KeyH', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Digit1', 'Digit2', 'Tab'];
    dengar(window, 'keydown', (e) => {
      if (!G || G.jeda || G.kad) return;
      if (kekunciPermainan.includes(e.code)) e.preventDefault();
      if (e.repeat && e.code !== 'KeyW' && e.code !== 'KeyA' && e.code !== 'KeyS' && e.code !== 'KeyD') return;
      kekunci[e.code] = true;
      if (e.code === 'KeyR') isiSemula();
      if (e.code === 'KeyQ' || e.code === 'Digit1' || e.code === 'Digit2') tukarSenjata(e.code === 'Digit1' ? 'raifel' : e.code === 'Digit2' ? 'sten' : null);
      if (e.code === 'KeyE') guna();
      if (e.code === 'KeyC') { input.tunduk = !input.tunduk; }
      if (e.code === 'KeyH') { const p = $('panduanKekunci'); if (p) p.classList.toggle('nampak'); }
      if (e.code === 'Escape' || e.code === 'KeyP') { G.cb.jeda(); }
    });
    // tetikus sebenar (bukan sentuhan) menukar ke mod komputer
    dengar(window, 'pointerdown', (e) => {
      if (!G) return;
      if (e.pointerType === 'mouse' && G.sentuhan) { G.sentuhan = false; document.body.classList.remove('modSentuh'); kemaskiniKlikMula(); }
      else if (e.pointerType === 'touch' && !G.sentuhan) { G.sentuhan = true; document.body.classList.add('modSentuh'); }
    }, true);
    dengar(window, 'keyup', (e) => { kekunci[e.code] = false; });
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
      if (document.pointerLockElement !== kan && !G.jeda && !G.tamat && G.mula && !G.kad && !G.kalah) G.cb.jeda();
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
    butang('btnJeda', () => G.cb.jeda());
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
  function sinarDunia(ox, oy, oz, dx, dy, dz, maxT) {
    let terdekat = maxT, kena = null;
    for (const b of G.kotak) {
      const t = sinarKotak(ox, oy, oz, dx, dy, dz, terdekat, b);
      if (t < terdekat) { terdekat = t; kena = b; }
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
    const lengan = new T.MeshStandardMaterial({ color: 0x6f6142, map: salin(tx.kain.warna, 3, 3), normalMap: salin(tx.kain.normal, 3, 3), roughness: 0.95 });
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
    const tk = binaTangan(false); tk.position.set(0.012, -0.06, jenis === 'raifel' ? 0.11 : 0.04); tk.rotation.set(0.85, -0.12, 0); tanganKanan.add(tk);
    const tanganKiri = new T.Group(); g.add(tanganKiri);
    const tki = binaTangan(true); tki.position.set(-0.012, -0.05, jenis === 'raifel' ? -0.3 : -0.2); tki.rotation.set(0.95, 0.28, 0); tanganKiri.add(tki);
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

  // ---------------- bina peta Bukit Kepong ----------------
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
    function binaSampan(x, z, putar) {
      const s = new T.Group();
      const badan = new T.Mesh(new T.CylinderGeometry(0.55, 0.3, 5, 8, 1, true, 0, PI), D.bahan('#3a2818'));
      badan.rotation.set(PI / 2, 0, PI); badan.position.y = 0.3; badan.material.side = T.DoubleSide; s.add(badan);
      s.position.set(x, -1.0, z); s.rotation.y = putar; scene.add(s); return s;
    }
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
    G.bulan.target.position.set(0, 0, -5); scene.add(G.bulan); scene.add(G.bulan.target);
    // lampu pelita (dihadkan untuk prestasi)
    G.lampu = [];
    const nLampu = G.kualiti === 'rendah' ? 2 : 4;
    G.pelita.slice(0, nLampu).forEach(p => {
      const l = new T.PointLight(0xffa64d, 1.4, 14, 2); l.position.set(p.x, p.y, p.z); scene.add(l); G.lampu.push(l);
    });
    // lampu api (untuk kebakaran)
    G.lampuApi = new T.PointLight(0xff6a1f, 0, 38, 1.6); G.lampuApi.position.set(0, 6, -21); scene.add(G.lampuApi);
    G.lampuApi2 = new T.PointLight(0xff7a2a, 0, 26, 1.6); G.lampuApi2.position.set(21, 5, -25); scene.add(G.lampuApi2);
    // kilat tembakan (dikongsi)
    G.lampuKilat = new T.PointLight(0xffc27a, 0, 12, 2); scene.add(G.lampuKilat);
    G.lampuKilatMusuh = new T.PointLight(0xffb060, 0, 10, 2); scene.add(G.lampuKilatMusuh);
    // zarah
    G.zApi = D && binaZarah(G.kualiti === 'rendah' ? 160 : 420, D.binaTekstur().lidah, T.AdditiveBlending, G.kualiti === 'rendah' ? 1.7 : 2.4); scene.add(G.zApi.pts);
    G.zAsap = binaZarah(G.kualiti === 'rendah' ? 80 : 180, D.binaTekstur().asap, T.NormalBlending, 6); scene.add(G.zAsap.pts);
    G.zDebu = binaZarah(140, D.binaTekstur().asap, T.NormalBlending, 0.7); scene.add(G.zDebu.pts);
    G.zPercik = binaZarah(80, D.binaTekstur().cahaya, T.AdditiveBlending, 0.25); scene.add(G.zPercik.pts);
    if (G.pasca) { G.zApi.mat.uniforms.uTerang.value = 2.2; G.zPercik.mat.uniforms.uTerang.value = 4; G.langit.bulan.material.opacity = 0.4; }
    // kabus sungai
    G.kabus = [];
    for (let i = 0; i < 10; i++) {
      const s = new T.Sprite(new T.SpriteMaterial({ map: D.binaTekstur().asap, color: 0x8d9bb3, transparent: true, opacity: 0.12, depthWrite: false }));
      s.position.set(-80 + i * 17, -0.3, -40 - Math.random() * 20); s.scale.set(26, 5, 1); G.scene.add(s); G.kabus.push(s);
    }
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
  function setSuasana(t, mod) {
    let A = WARNA_SUASANA.malam, B = WARNA_SUASANA.subuh;
    if (mod === 'petang') { A = WARNA_SUASANA.petang; B = WARNA_SUASANA.petang; t = 0; }
    const kabutSRGB = campurWarna(A.kabut, B.kabut, t);
    G.kabut.color.copy(kabutSRGB).convertSRGBToLinear(); G.kabut.density = lerp(A.tumpat, B.tumpat, t);
    G.langit.mat.uniforms.uAtas.value.copy(campurWarna(A.atas, B.atas, t));
    G.langit.mat.uniforms.uUfuk.value.copy(campurWarna(A.ufuk, B.ufuk, t));
    if (G.langit.mat.uniforms.uAwan) G.langit.mat.uniforms.uAwan.value.copy(mod === 'petang' ? campurWarna('#e2cfb0', '#e2cfb0', 0) : campurWarna('#242d3e', '#c99a84', t));
    if (G.langit.mat.uniforms.uBulanKuat) G.langit.mat.uniforms.uBulanKuat.value = mod === 'petang' ? 0 : 1 - t;
    G.hemi.color.copy(campurWarna(A.hemiL, B.hemiL, t)).convertSRGBToLinear(); G.hemi.groundColor.copy(campurWarna(A.hemiT, B.hemiT, t)).convertSRGBToLinear(); G.hemi.intensity = lerp(A.hemi, B.hemi, t) * 1.5;
    G.bulan.color.copy(campurWarna(A.bulan, B.bulan, t)).convertSRGBToLinear(); G.bulan.intensity = lerp(A.bulanI, B.bulanI, t) * 1.5;
    const bintang = mod === 'petang' ? 0 : (1 - t);
    G.langit.bintang.material.opacity = 0.8 * bintang; G.langit.bulan.material.opacity = Math.max(0.05, bintang) * (G.pasca ? 0.45 : 1); G.langit.cakera.visible = bintang > 0.15;
    if (mod === 'petang' || t > 0.5) G.bulan.position.set(70, 30 + t * 10, 30); else G.bulan.position.set(-40, 60, -50);
    const air = G.air.mat.uniforms;
    air.uKabut.value.copy(kabutSRGB); air.uKetumpatan.value = G.kabut.density;
    air.uLangit.value.copy(campurWarna('#24344a', mod === 'petang' ? '#7e9ab8' : '#8aa0b8', mod === 'petang' ? 1 : t));
    air.uWarna.value.copy(campurWarna('#0b1418', '#2b3a40', mod === 'petang' ? 0.8 : t));
    air.uKilauX.value = (mod === 'petang' || t > 0.5) ? 40 : -60;
    const malam = mod === 'petang' ? 0 : 1 - t;
    G.lampu.forEach(l => l.intensity = 2.2 * malam);
    G.pelita.forEach(p => { p.sprite.material.opacity = (G.pasca ? 0.28 : 0.7) * malam; });
    G.dedahan = mod === 'petang' ? 1.05 : lerp(1.5, 1.1, t);
    G.renderer.toneMappingExposure = G.dedahan;
    if (G.kabusTanah) { const u = G.kabusTanah.mat.uniforms; u.uWarna.value.copy(campurWarna('#7d8fae', mod === 'petang' ? '#d8c6a4' : '#c9c2b8', mod === 'petang' ? 1 : t)); u.uKuat.value = mod === 'petang' ? 0.06 : lerp(0.14, 0.22, t); }
    if (G.pasca) {
      const gu = G.pasca.gred.uniforms;
      if (mod === 'petang') { gu.uBayang.value.set(0.95, 0.98, 1.06); gu.uSorot.value.set(1.08, 1.0, 0.88); gu.uKetepuan.value = 1.08; }
      else { gu.uBayang.value.set(lerp(0.88, 0.94, t), lerp(0.98, 0.98, t), lerp(1.14, 1.06, t)); gu.uSorot.value.set(lerp(1.08, 1.1, t), 1.0, lerp(0.9, 0.86, t)); gu.uKetepuan.value = lerp(0.9, 1.05, t); }
    }
    if (G.persekitaran) D.setPersekitaran(undefined, mod === 'petang' ? 0.8 : lerp(0.35, 0.7, t));
  }

  // ---------------- watak: musuh & rakan ----------------
  function binaMusuh(asal, arah) {
    const o = D.binaOrang('pengganas', { senjata: true, bayang: G.kualiti === 'tinggi' });
    o.g.position.set(asal.x, 0, asal.z); G.scene.add(o.g);
    const m = {
      o, x: asal.x, z: asal.z, nyawa: 100, keadaan: 'mara', arah,
      tahap: 0, sasaran: null, masa: 0, tembakSeterusnya: 1.5 + Math.random() * 2, tunduk: 0, mengintai: false, laju: 0,
      putar: 0, masaMati: 0, ditembak: 0
    };
    pilihPerlindungan(m);
    G.musuh.push(m);
    return m;
  }
  function setLaluan(arah) {
    if (arah === 'selatan') return ['selatanJauh', 'selatanTengah', 'selatanDekat'];
    if (arah === 'timur') return ['timurJauh', 'timurDekat'];
    if (arah === 'barat') return ['barat'];
    if (arah === 'sungai') return ['timurJauh', 'sungaiTimur'];
    if (arah === 'sungaiBarat') return ['barat', 'sungaiBarat'];
    return ['selatanJauh'];
  }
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
    const o = D.binaOrang(jenis, { senjata: true, bayang: G.kualiti === 'tinggi' });
    o.g.position.set(x, y || 0, z); G.scene.add(o.g);
    const r = { o, x, z, y: y || 0, nama, tembakSeterusnya: 1 + Math.random() * 3, tunduk: 0.6, tuju: null, laju: 0, aktif: true };
    G.rakan.push(r); return r;
  }

  // ---------------- tembakan ----------------
  const _v = new T.Vector3(), _d = new T.Vector3();
  function tembakPemain() {
    const W = SENJATA[G.senjata];
    const st = G.peluru[G.senjata];
    if (st.kelopak <= 0) { window.Bunyi.klik('kosong'); G.selangTembak = 0.3; if (st.simpanan > 0) isiSemula(); return; }
    st.kelopak--; G.stat.tembakan++;
    G.selangTembak = W.selang;
    G.cb.getar && G.cb.getar(G.senjata === 'raifel' ? 18 : 8);
    window.Bunyi.tembakan(G.senjata, 0, 0);
    // kilat
    G.kilatMasa = 0.05; G.model[G.senjata].userData.kilat.visible = true;
    G.model[G.senjata].userData.kilat.material.rotation = Math.random() * 6.28;
    G.lampuKilat.position.copy(G.camera.position); G.lampuKilat.intensity = 3.2;
    { // asap muncung kecil di hadapan pemain
      G.camera.getWorldDirection(_d);
      const mx = G.camera.position.x + _d.x * 1.1, my = G.camera.position.y + _d.y * 1.1 - 0.12, mz = G.camera.position.z + _d.z * 1.1;
      for (let i = 0; i < 2; i++) lepasZarah(G.zDebu, mx, my, mz, _d.x * 0.8 + (Math.random() - 0.5) * 0.4, 0.3 + Math.random() * 0.3, _d.z * 0.8 + (Math.random() - 0.5) * 0.4, 0.9, 0.5, 0.49, 0.47, 1);
    }
    // sentakan
    G.sentak += 1; G.pitch += W.sentak * (G.bidik > 0.5 ? 0.6 : 1); G.yaw += (Math.random() - 0.5) * W.sentak * 0.5;
    if (G.senjata === 'raifel') setTimeout(() => { if (G && st.kelopak > 0) { window.Bunyi.klik('bolt'); G.bolt = 0.7; } }, 300);
    // arah sinar
    const serak = lerp(W.seraknya, W.seraknyaBidik, G.bidik) * (G.laju > 0.5 ? 1.6 : 1) * (input.tunduk ? 0.7 : 1);
    G.camera.getWorldDirection(_d);
    _d.x += (Math.random() - 0.5) * serak * 2; _d.y += (Math.random() - 0.5) * serak * 2; _d.z += (Math.random() - 0.5) * serak * 2; _d.normalize();
    const o = G.camera.position;
    const dunia = sinarDunia(o.x, o.y, o.z, _d.x, _d.y, _d.z, 160);
    let tKena = dunia.t, musuhKena = null;
    const jejari = G.sentuhan ? 0.55 : 0.4;
    for (const m of G.musuh) {
      if (m.keadaan === 'mati' || m.keadaan === 'hilang') continue;
      const tinggi = 1.0 + (1 - m.tunduk) * 0.85;
      const t = sinarSilinder(o.x, o.y, o.z, _d.x, _d.y, _d.z, m.x, m.z, jejari, 0, tinggi);
      if (t < tKena) { tKena = t; musuhKena = m; }
    }
    const hx = o.x + _d.x * tKena, hy = o.y + _d.y * tKena, hz = o.z + _d.z * tKena;
    if (musuhKena) {
      G.stat.kena++;
      musuhKena.nyawa -= W.rosak; musuhKena.ditembak = 0.25;
      window.Bunyi.klik('kena'); tunjukPenanda();
      if (musuhKena.nyawa <= 0) bunuhMusuh(musuhKena, true);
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
    G.gelombang.tumpas++;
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
    const b = panBunyi(m.x, m.z);
    window.Bunyi.tembakan(Math.random() < 0.7 ? 'raifel' : 'sten', b.jarak, b.pan);
    if (nampakPemain && !G.jelajah) {
      let peluang = 0.16 * K.tepat * hadkan(1.25 - dPemain / 60, 0.25, 1.1);
      if (G.laju > 0.6) peluang *= 0.6;
      if (input.tunduk) peluang *= 0.55;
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
      // tembak ke arah balai
      if (Math.random() < 0.25) lukisTracer(_v.x, _v.y, _v.z, (Math.random() - 0.5) * 12, 1 + Math.random() * 3, -16 - Math.random() * 6);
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
    if (!G || G.jeda || !G.adaSten) return;
    const baru = ke || (G.senjata === 'raifel' ? 'sten' : 'raifel');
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
  let dialogMasa = null;
  function dialog(nama, teks, tempoh) {
    const el = $('dialog'); if (!el) return;
    el.innerHTML = '';
    if (nama) { const n = document.createElement('b'); n.textContent = nama + ': '; el.appendChild(n); }
    el.appendChild(document.createTextNode(teks));
    el.classList.add('nampak');
    clearTimeout(dialogMasa); dialogMasa = setTimeout(() => el.classList.remove('nampak'), (tempoh || 4.5) * 1000);
  }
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
      const asalArah = arah === 'sungai' ? 'timur' : (arah === 'sungaiBarat' ? 'barat' : arah);
      binaMusuh(G.titikMuncul[asalArah](), arah);
      W.dimunculkan++; W.selang = 1.2 + Math.random() * 2.2;
    }
  }
  function gelombangSelesai() { const W = G.gelombang; return W && W.jumlah > 0 && W.tumpas >= W.jumlah; }

  function pergiKe(pos, jejari) { return Math.hypot(G.pemain.x - pos.x, G.pemain.z - pos.z) < (jejari || 2.6); }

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
        G.gelombang.ditahan = !G.adaSten;
        G.tembakanJauh = 0;
      },
      kemaskini(dt) {
        if (!G.adaSten) return;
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
        G.apiBalai = 0.01;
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
        G.apiBerek = 0.01;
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

  function seterusnya() {
    G.peringkat++;
    G.titikSemak = G.peringkat;
    G.pemain.nyawa = Math.max(G.pemain.nyawa, 70);
    if (PERINGKAT[G.peringkat]) PERINGKAT[G.peringkat].mula();
  }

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
      const badan = new T.Mesh(new T.BoxGeometry(5, 0.5, 1.1), D.bahan('#3a2818')); badan.position.y = 0.2; s.add(badan);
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

  function kalah() {
    if (G.tamat || G.kalah) return;
    G.kalah = true; input.tembak = false;
    G.cb.kalah();
  }
  function ulangTitikSemak() {
    // bersihkan musuh dan mula semula peringkat semasa
    G.musuh.forEach(m => { G.scene.remove(m.o.g); if (m.sasaran) m.sasaran.diambil = null; });
    G.musuh = [];
    G.kalah = false;
    G.pemain.nyawa = 100; G.pemain.kesanCedera = 0; G.pemain.kebal = 3;
    G.peluru.raifel.simpanan = Math.max(G.peluru.raifel.simpanan, 30); G.peluru.raifel.kelopak = 10;
    G.peluru.sten.simpanan = Math.max(G.peluru.sten.simpanan, 96); G.peluru.sten.kelopak = 32;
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
  function menang() {
    if (G.tamat) return;
    G.tamat = true; input.tembak = false;
    bukaCatatan('kenangan');
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
    const masa = (performance.now() - G.masaMula) / 1000;
    G.cb.tamat({
      masa, tumpas: G.stat.tumpas, tembakan: G.stat.tembakan, kena: G.stat.kena,
      ketepatan: G.stat.tembakan ? Math.round(G.stat.kena / G.stat.tembakan * 100) : 0,
      catatan: G.catatanDibuka.length
    });
  }

  // ---------------- mod jelajah ----------------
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
  function binaJelajah() {
    G.titikJelajah = TITIK_JELAJAH.map(t => {
      const g = new T.Group();
      const tiang = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 6, 12, 1, true), new T.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 0.1, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
      tiang.position.y = 3; g.add(tiang);
      const bola = new T.Sprite(new T.SpriteMaterial({ map: D.binaTekstur().cahaya, color: 0xffd27a, blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
      bola.position.y = 1.4; bola.scale.set(1.2, 1.2, 1); g.add(bola);
      g.position.set(t.x, 0, t.z); G.scene.add(g);
      return Object.assign({ g, dilawat: false }, t);
    });
    setObjektif('Teroka Bukit Kepong: cari titik bercahaya untuk membaca catatan sejarah');
    G.jumlahJelajah = TITIK_JELAJAH.length;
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
    setHUD('objektifTeks', 'Teroka Bukit Kepong: ' + dilawat + '/' + G.jumlahJelajah + ' catatan sejarah');
    // sasaran ke titik terdekat yang belum dilawat
    let dekat = null, dd = 1e9;
    for (const t of G.titikJelajah) if (!t.dilawat) { const d = Math.hypot(G.pemain.x - t.x, G.pemain.z - t.z); if (d < dd) { dd = d; dekat = t; } }
    G.objektif.sasaran = dekat;
    if (!dekat && !G.tamatJelajah) {
      G.tamatJelajah = true;
      setTimeout(() => { if (G && !G.kad) menang(); else if (G) { const t = setInterval(() => { if (!G) return clearInterval(t); if (!G.kad) { clearInterval(t); menang(); } }, 300); } }, 1200);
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
    G.bolt = Math.max(0, G.bolt - dt);
    G.sentak = Math.max(0, G.sentak - dt * 7);
    if (G.kilatMasa > 0) { G.kilatMasa -= dt; if (G.kilatMasa <= 0) { G.model.raifel.userData.kilat.visible = false; G.model.sten.userData.kilat.visible = false; } }
    G.lampuKilat.intensity = Math.max(0, G.lampuKilat.intensity - dt * 50);
    G.lampuKilatMusuh.intensity = Math.max(0, G.lampuKilatMusuh.intensity - dt * 40);
    G.lampuModel.intensity = G.lampuKilat.intensity * 0.9 + (G.apiBalai > 0.3 ? 0.25 : 0);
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
    const sentak = G.sentak * (G.senjata === 'raifel' ? 0.06 : 0.02);
    m.position.set(pos.x + bob, pos.y - turun + bobY, pos.z + sentak);
    m.rotation.set(putarX + G.sentak * (G.senjata === 'raifel' ? 0.12 : 0.035), 0, putarZ);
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
      let tx = m.x, tz = m.z, bergerak = false;
      if (m.keadaan === 'undur') {
        const asal = m.arah === 'timur' || m.arah === 'sungai' ? { x: 70, z: m.z } : (m.arah === 'barat' || m.arah === 'sungaiBarat' ? { x: -70, z: m.z } : { x: m.x, z: 75 });
        tx = asal.x; tz = asal.z; bergerak = true;
        if (Math.hypot(m.x - tx, m.z - tz) < 3) { m.keadaan = 'hilang'; G.scene.remove(o.g); continue; }
      } else if (m.keadaan === 'mara' && m.sasaran) {
        tx = m.sasaran.x; tz = m.sasaran.z; bergerak = true;
        if (Math.hypot(m.x - tx, m.z - tz) < 0.5) { m.keadaan = 'berlindung'; m.masa = 0; m.mengintai = false; m.kitaran = 0; }
      }
      if (bergerak) {
        const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz) || 1;
        const laju = m.keadaan === 'undur' ? 4.2 : (m.ditembak > 0 ? 3.8 : 2.6);
        m.x += dx / d * laju * dt; m.z += dz / d * laju * dt;
        const pos = { x: m.x, z: m.z }; tolak(pos, 0.35); m.x = pos.x; m.z = pos.z;
        m.putar = Math.atan2(dx, dz);
        m.laju = lerp(m.laju, laju / 4.2, dt * 6); m.tunduk = lerp(m.tunduk, 0.15, dt * 5);
        m.tembakSeterusnya -= dt * 0.3;
      } else {
        m.laju = lerp(m.laju, 0, dt * 8);
        // hadap ke pemain / balai
        const sasarX = G.jelajah ? 0 : p.x, sasarZ = G.jelajah ? -20 : p.z;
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
      if (!G.jelajah) for (const m of G.musuh) if (m.keadaan === 'berlindung' || m.keadaan === 'mara') { const d = Math.hypot(m.x - r.x, m.z - r.z); if (d < dd && d < 60) { dd = d; sasaran = m; } }
      if (!r.tuju && sasaran) {
        r.putar = Math.atan2(sasaran.x - r.x, sasaran.z - r.z);
        r.tembakSeterusnya -= dt;
        r.tunduk = lerp(r.tunduk, r.tembakSeterusnya < 0.8 ? 0 : 0.7, dt * 4);
        if (r.tembakSeterusnya <= 0) {
          r.tembakSeterusnya = 1.6 + Math.random() * 2.4;
          if (r.o.hujung) { r.o.hujung.getWorldPosition(_v); kilatMusuh(_v.x, _v.y, _v.z); }
          const b = panBunyi(r.x, r.z); window.Bunyi.tembakan('raifel', b.jarak, b.pan);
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
    // api balai & berek
    const nilaiApi = [];
    if (G.apiBalai > 0) { G.apiBalai = Math.min(1, G.apiBalai + dt * 0.05); nilaiApi.push({ v: G.apiBalai, x0: -7, x1: 7, z0: -25, z1: -17, y: 5.2, lampu: G.lampuApi }); }
    if (G.apiBerek > 0) { G.apiBerek = Math.min(1, G.apiBerek + dt * 0.045); nilaiApi.push({ v: G.apiBerek, x0: 16, x1: 26, z0: -28, z1: -22, y: 4.6, lampu: G.lampuApi2 }); }
    let jumlahApi = 0;
    for (const a of nilaiApi) {
      jumlahApi += a.v;
      const kadar = a.v * (G.kualiti === 'rendah' ? 40 : 90) * dt;
      for (let i = 0; i < kadar; i++) {
        const x = lerp(a.x0, a.x1, Math.random()), z = lerp(a.z0, a.z1, Math.random());
        const y = a.y * (0.4 + Math.random() * 0.6);
        lepasZarah(G.zApi, x, y, z, (Math.random() - 0.5) * 0.6, 1.5 + Math.random() * 2.5, (Math.random() - 0.5) * 0.6, 0.6 + Math.random() * 0.6, 1.0, 0.45 + Math.random() * 0.25, 0.12);
        if (Math.random() < 0.18) lepasZarah(G.zAsap, x, a.y + 1, z, 0.6 + Math.random() * 0.6, 2 + Math.random() * 1.5, (Math.random() - 0.5) * 0.4, 5 + Math.random() * 3, 0.12, 0.11, 0.1, 1);
        if (Math.random() < 0.06) lepasZarah(G.zPercik, x, a.y, z, (Math.random() - 0.5) * 2, 3 + Math.random() * 3, (Math.random() - 0.5) * 2, 1.5, 1, 0.6, 0.2);
      }
      a.lampu.intensity = (2.2 + Math.sin(G.masa * 17 + a.x0) * 0.4 + Math.sin(G.masa * 7.3) * 0.5) * a.v;
    }
    window.Bunyi.setApi(Math.min(1, jumlahApi));
    G.air.mat.uniforms.uApi.value = Math.min(1, jumlahApi);
    // kegelapan bangunan terbakar
    if (G.apiBalai > 0.4 && !G.balaiHangus) { G.balaiHangus = true; G.balai.group.traverse(m => { if (m.isMesh && m.material.color && !m.material.isMeshBasicMaterial) m.material.color.multiplyScalar(0.55); if (m.isMesh && m.material.isMeshBasicMaterial && m.material.color) m.material.color.set(0xff7a2a); }); }
    if (G.apiBerek > 0.4 && !G.berekHangus) { G.berekHangus = true; G.berek.group.traverse(m => { if (m.isMesh && m.material.color && !m.material.isMeshBasicMaterial) m.material.color.multiplyScalar(0.55); if (m.isMesh && m.material.isMeshBasicMaterial && m.material.color) m.material.color.set(0xff8a3a); }); }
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
    // pelita berkelip
    G.lampu.forEach((l, i) => { if (l.intensity > 0.05) l.intensity *= 0.96 + Math.sin(G.masa * 9 + i * 3) * 0.04 + 0.04 * Math.random(); });
    // air & kabus
    G.air.mat.uniforms.uMasa.value = G.masa;
    D.kemaskini(G.masa);
    if (G.langit.mat.uniforms.uMasa) G.langit.mat.uniforms.uMasa.value = G.masa;
    if (G.kabusTanah) G.kabusTanah.mat.uniforms.uMasa.value = G.masa;
    G.kabus.forEach((s, i) => { s.position.x += dt * 0.6; if (s.position.x > 90) s.position.x = -90; s.material.opacity = 0.1 * (1 - G.subuh * 0.5); });
    // tembakan jauh (suasana) sebelum gelombang
    if (G.tembakanJauh > 0 && !G.jelajah) {
      if (Math.random() < G.tembakanJauh * dt * 2.2) {
        const sudut = Math.random() * PI + 0.2; const jarak = 35 + Math.random() * 25;
        const x = Math.cos(sudut) * jarak, z = Math.sin(sudut) * jarak - 10;
        kilatMusuh(x, 1.3, z);
        const b = panBunyi(x, z); window.Bunyi.tembakan('raifel', b.jarak, b.pan);
        if (Math.random() < 0.5) lukisTracer(x, 1.3, z, (Math.random() - 0.5) * 12, 1 + Math.random() * 3, -16);
      }
    }
    // sampan bantuan
    if (G.bantuan) G.bantuan.forEach((s, i) => { s.position.x = Math.max(12 + i * 7, s.position.x - dt * 7); s.position.y = -1.0 + Math.sin(G.masa * 1.4 + i) * 0.05; });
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
    const dt = Math.min(0.05, G.jam.getDelta());
    if (G.jeda || G.kalah || G.kad) { if (!G.jeda && !G.kalah && G.kad) { /* kad terbuka */ } lukis(); return; }
    G.masa += dt;
    kemaskiniPemain(dt);
    kemaskiniSenjata(dt);
    if (G.jelajah) kemaskiniJelajah(dt);
    else if (!G.tamat && PERINGKAT[G.peringkat]) PERINGKAT[G.peringkat].kemaskini(dt);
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

  // ---------------- API awam ----------------
  function mula(opsyen, cb) {
    henti();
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
      pemain: { x: 0, z: -13.5, vx: 0, vz: 0, tinggi: 1.62, nyawa: 100, masaCedera: 10, kesanCedera: 0, kebal: 2 },
      senjata: 'raifel', senjataSeterusnya: null, adaSten: false, isi: 0, isiJumlah: 1, tukar: 0, selangTembak: 0, kilatMasa: 0, tembakDilepas: true,
      peluru: { raifel: { kelopak: 10, simpanan: SENJATA.raifel.simpanan }, sten: { kelopak: 32, simpanan: SENJATA.sten.simpanan } },
      musuh: [], rakan: [], zon: [], peringkat: 0, titikSemak: 0, subuh: 0, apiBalai: 0, apiBerek: 0,
      stat: { tembakan: 0, kena: 0, tumpas: 0 }, catatanDibuka: [], objektif: { teks: '' }, gelombang: null,
      tamat: false, kalah: false, jeda: false, mula: false, kad: false, sentuhan: !!opsyen.sentuhan, masaMula: performance.now()
    };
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
    binaPeta();
    binaCahaya();
    D.linearkan(G.scene);
    if (G.persekitaran) D.setPersekitaran(G.persekitaran, 0.35);
    setSuasana(0, G.jelajah ? 'petang' : null);
    // model senjata
    const cm = new T.HemisphereLight(0x8090b0, 0x302820, G.jelajah ? 1.0 : 0.5); G.sceneModel.add(cm);
    const dm = new T.DirectionalLight(0xbfd0ff, G.jelajah ? 0.6 : 0.3); dm.position.set(-1, 2, 1); G.sceneModel.add(dm);
    G.lampuModel = new T.PointLight(0xffb070, 0, 2, 2); G.lampuModel.position.set(0, 0, -0.6); G.sceneModel.add(G.lampuModel);
    G.model = { raifel: binaModelSenjata('raifel'), sten: binaModelSenjata('sten') };
    G.sceneModel.add(G.model.raifel); G.sceneModel.add(G.model.sten); G.model.sten.visible = false;
    if (G.persekitaran) [G.model.raifel, G.model.sten].forEach(m => m.userData.bahanEnv.forEach(b => { b.envMap = G.persekitaran; b.envMapIntensity = G.jelajah ? 1.0 : 0.6; b.needsUpdate = true; }));
    if (G.jelajah) { G.sceneModel.visible = false; cm.intensity = 1.4; }
    // rakan
    binaRakan('polis', -2.6, -9.6, 0, 'Sarjan Jamil');
    binaRakan('polis', -4, -15.2, 1.1, 'Konstabel');
    binaRakan('polis', 4.5, -15.2, 1.1, 'Konstabel');
    binaRakan('polis', -15.5, -11.2, 0, 'Koperal Mohd Yassin');
    binaRakan('tambahan', -13.8, -11.8, 0, 'Polis Tambahan');
    binaRakan('tambahan', 16.5, -11.4, 0, 'Polis Tambahan');
    // zon: ambil Sten, peti peluru, catatan
    G.zon.push({ x: G.petiSten.position.x, z: G.petiSten.position.z, r: 2.2, label: 'Ambil senapang Sten', aktif: () => !G.adaSten && !G.jelajah && G.peringkat >= 1, lakukan: () => {
      G.adaSten = true; G.petiSten.material.color.set(0x2a2016); window.Bunyi.klik('isi');
      tukarSenjata('sten'); bukaCatatan('sten');
      dialog('', 'Tekan Q / TUKAR untuk bertukar antara Lee-Enfield dan Sten.', 4);
    } });
    [[15.8, -14.4], [-15.8, -14.4], [10.4, -34.4], [1.6, -11.6]].forEach(([x, z]) => {
      G.zon.push({ x, z, r: 2.0, label: 'Ambil peluru', aktif: () => !G.jelajah && (G.peluru.raifel.simpanan < SENJATA.raifel.simpanan || (G.adaSten && G.peluru.sten.simpanan < SENJATA.sten.simpanan)) && (x !== 1.6 || G.adaSten), lakukan: () => {
        G.peluru.raifel.simpanan = SENJATA.raifel.simpanan; G.peluru.sten.simpanan = SENJATA.sten.simpanan; window.Bunyi.klik('isi');
        dialog('', 'Peluru diisi penuh.', 2);
      } });
    });
    // dokumen catatan sejarah yang boleh dikutip dalam mod pertempuran
    if (!G.jelajah) {
      [
        { id: 'balai', x: -1.6, z: -12.6, label: 'Baca papan notis balai' },
        { id: 'rancangan-briggs', x: -24, z: -21.8, label: 'Kutip surat khabar' },
        { id: 'pengganas', x: 9, z: 14, label: 'Kutip risalah' }
      ].forEach(d => {
        const m = new T.Mesh(new T.BoxGeometry(0.4, 0.05, 0.3), new T.MeshBasicMaterial({ color: 0xe8dcc0 }));
        m.position.set(d.x, 0.06, d.z); G.scene.add(m); D.linearkan(m);
        const s = new T.Sprite(new T.SpriteMaterial({ map: D.binaTekstur().cahaya, color: 0xffe2a0, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.6 }));
        s.position.set(d.x, 0.35, d.z); s.scale.set(0.9, 0.9, 1); G.scene.add(s);
        const zon = { x: d.x, z: d.z, r: 1.8, label: d.label, aktif: () => !zon.siap, lakukan: () => {
          zon.siap = true; G.scene.remove(m); G.scene.remove(s); bukaCatatan(d.id);
        } };
        G.zon.push(zon);
      });
    }
    pasangInput();
    dengar(window, 'resize', saizSemula);
    saizSemula();
    if (G.jelajah) { G.pemain.x = 7; G.pemain.z = -2; G.yaw = -0.35; binaJelajah(); }
    else { bukaCatatan('darurat'); bukaCatatan('lee-enfield'); PERINGKAT[0].mula(); }
    G.mula = true;
    window.Bunyi.mulaSuasana();
    if (!G.jelajah) window.Bunyi.mulaMuzik('tegang');
    gelung();
    // laporan untuk ujian
    window.__keadaanPermainan = () => G && ({ peringkat: G.peringkat, musuh: G.musuh.length, nyawa: G.pemain.nyawa, x: G.pemain.x, z: G.pemain.z });
    if (window.__UJI) window.__uji = { G: () => G, input, bunuh: bunuhMusuh, guna, tembakPemain };
    return true;
  }

  function henti() {
    if (!G) return;
    cancelAnimationFrame(G.raf);
    buangDengar();
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
    window.Bunyi.henti();
    G.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    G.renderer.dispose();
    try { G.renderer.forceContextLoss(); } catch (e) {}
    const k = G.renderer.domElement; if (k && k.parentNode) k.parentNode.removeChild(k);
    clearTimeout(dialogMasa);
    G = null;
    document.body.classList.remove('modSentuh'); document.body.classList.remove('pasca');
    for (const k in kekunci) kekunci[k] = false;
    Object.assign(input, { gerakX: 0, gerakZ: 0, lihatX: 0, lihatY: 0, tembak: false, bidik: false, bidikTogol: false, tunduk: false, lari: false });
    sentuh = { joy: null, lihat: null };
    ['btnBidik', 'btnTunduk'].forEach(id => { const b = $(id); if (b) b.classList.remove('hidup'); });
  }

  function jeda(ya) {
    if (!G) return;
    G.jeda = ya; input.tembak = false;
    if (ya) { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} }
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
    mula, henti, jeda, kunciTetikus, setTetapan,
    ulang: () => { if (G) ulangTitikSemak(); },
    aktif: () => !!G,
    sedangJeda: () => !!(G && G.jeda),
    adaSentuhan: () => !!(G && G.sentuhan)
  };
})();
