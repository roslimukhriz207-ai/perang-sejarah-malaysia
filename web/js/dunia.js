// Perang Sejarah Malaysia - pembina dunia: tekstur, bahan, bangunan, pokok, langit, air, manusia.
// Semua seni dijana di sini (tiada aset luar).
'use strict';

window.Dunia = (function () {
  const T = THREE;

  // ---------- rawak berbenih supaya peta sama setiap kali ----------
  function rawakBenih(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // ---------- tekstur kanvas ----------
  function kanvas(w, h, fn, ulang, warna) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); fn(g, w, h);
    const t = new T.CanvasTexture(c);
    if (warna !== false) t.encoding = T.sRGBEncoding;
    if (ulang !== false) { t.wrapS = t.wrapT = T.RepeatWrapping; }
    t.anisotropy = 4;
    return t;
  }
  function bintik(g, w, h, n, warna, rMin, rMax, alpha, R) {
    for (let i = 0; i < n; i++) {
      g.globalAlpha = alpha * (0.4 + R() * 0.6);
      g.fillStyle = warna[Math.floor(R() * warna.length)];
      const r = rMin + R() * (rMax - rMin);
      g.beginPath(); g.ellipse(R() * w, R() * h, r, r * (0.5 + R() * 0.8), R() * 3.14, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;
  }

  let tekstur = null;
  function binaTekstur() {
    if (tekstur) return tekstur;
    const R = rawakBenih(7);
    tekstur = {
      tanah: kanvas(512, 512, (g, w, h) => {
        g.fillStyle = '#3a3a24'; g.fillRect(0, 0, w, h);
        bintik(g, w, h, 2600, ['#4b4630', '#2c2c1b', '#55513a', '#394026', '#5a4a31', '#463a26'], 2, 14, 0.45, R);
        g.strokeStyle = '#5d6238'; g.lineWidth = 1;
        for (let i = 0; i < 2500; i++) { g.globalAlpha = 0.25 + R() * 0.3; const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 4, y - 3 - R() * 6); g.stroke(); }
        g.globalAlpha = 1;
      }),
      laterit: kanvas(256, 256, (g, w, h) => {
        g.fillStyle = '#5a3a26'; g.fillRect(0, 0, w, h);
        bintik(g, w, h, 900, ['#674330', '#4a2f20', '#70503a', '#3f2a1c', '#55503a'], 1, 7, 0.55, R);
      }),
      papan: kanvas(256, 256, (g, w, h) => {
        const lebar = 32;
        for (let x = 0; x < w; x += lebar) {
          const c = ['#6a5034', '#5c452e', '#735738', '#62482f'][Math.floor(R() * 4)];
          g.fillStyle = c; g.fillRect(x, 0, lebar, h);
          g.strokeStyle = 'rgba(30,20,10,0.35)'; g.lineWidth = 1;
          for (let k = 0; k < 7; k++) { g.beginPath(); const xx = x + 3 + R() * (lebar - 6); g.moveTo(xx, 0); for (let y = 0; y <= h; y += 16) g.lineTo(xx + Math.sin(y * 0.05 + k) * 1.5, y); g.stroke(); }
          g.fillStyle = 'rgba(15,10,5,0.8)'; g.fillRect(x, 0, 2, h);
          g.fillStyle = 'rgba(220,200,170,0.06)'; g.fillRect(x + 2, 0, 4, h);
        }
        bintik(g, w, h, 120, ['#2a1d12', '#8c7656'], 1, 5, 0.25, R);
      }),
      zink: kanvas(256, 256, (g, w, h) => {
        for (let x = 0; x < w; x += 8) {
          const gr = g.createLinearGradient(x, 0, x + 8, 0);
          gr.addColorStop(0, '#5d6062'); gr.addColorStop(0.5, '#8a8d8c'); gr.addColorStop(1, '#4b4e50');
          g.fillStyle = gr; g.fillRect(x, 0, 8, h);
        }
        bintik(g, w, h, 160, ['#7a4a26', '#5e3a1f', '#8d5a2e'], 3, 20, 0.35, R);
        g.fillStyle = 'rgba(90,50,25,0.4)';
        for (let i = 0; i < 30; i++) g.fillRect(R() * w, R() * h, 2 + R() * 3, 20 + R() * 60);
      }),
      atap: kanvas(256, 256, (g, w, h) => {
        g.fillStyle = '#5b4a2c'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 2600; i++) {
          g.strokeStyle = ['#7a6438', '#4a3b22', '#8c7444', '#3d301b'][Math.floor(R() * 4)];
          g.globalAlpha = 0.6; g.lineWidth = 1 + R();
          const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 3, y + 10 + R() * 14); g.stroke();
        }
        g.globalAlpha = 1;
        for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(20,15,8,0.35)'; g.fillRect(0, y, w, 3); }
      }),
      karung: kanvas(128, 128, (g, w, h) => {
        g.fillStyle = '#9a8660'; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(60,45,25,0.25)';
        for (let i = 0; i < w; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
        bintik(g, w, h, 60, ['#6b5a3a', '#4f4128', '#b39d74'], 3, 12, 0.35, R);
        g.fillStyle = 'rgba(40,30,15,0.5)'; g.fillRect(0, h / 2 - 2, w, 4);
      }),
      kulit: kanvas(128, 256, (g, w, h) => {
        g.fillStyle = '#5a564b'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 300; i++) { g.fillStyle = ['#3f3c33', '#6e6a5c', '#4b473d'][Math.floor(R() * 3)]; g.globalAlpha = 0.5; g.fillRect(R() * w, R() * h, 1 + R() * 3, 10 + R() * 40); }
        g.globalAlpha = 1;
      }),
      daun: kanvas(256, 256, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        for (let i = 0; i < 90; i++) {
          g.fillStyle = ['#1f3a1a', '#2c4a20', '#18301a', '#355626', '#243f1c'][Math.floor(R() * 5)];
          const x = 30 + R() * (w - 60), y = 20 + R() * (h - 30);
          g.save(); g.translate(x, y); g.rotate(R() * 6.28);
          g.beginPath(); g.ellipse(0, 0, 6 + R() * 10, 18 + R() * 20, 0, 0, 6.283); g.fill();
          g.strokeStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.moveTo(0, -18); g.lineTo(0, 18); g.stroke();
          g.restore();
        }
      }, false),
      pelepah: kanvas(256, 64, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.strokeStyle = '#3d4a1f'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
        for (let x = 6; x < w - 6; x += 5) {
          const l = 26 * Math.sin((x / w) * 3.1) + 4;
          g.strokeStyle = ['#2f4a1c', '#3c5a24', '#27401a'][x % 3]; g.lineWidth = 2;
          g.beginPath(); g.moveTo(x, h / 2); g.lineTo(x + 8, h / 2 - l); g.stroke();
          g.beginPath(); g.moveTo(x, h / 2); g.lineTo(x + 8, h / 2 + l); g.stroke();
        }
      }, false),
      papanTanda: kanvas(512, 96, (g, w, h) => {
        g.fillStyle = '#e8e2cf'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#1b1b1b'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8);
        g.fillStyle = '#1b1b1b'; g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('BALAI POLIS BUKIT KEPONG', w / 2, h / 2 + 2);
        bintik(g, w, h, 200, ['#8a7e66', '#5a5242'], 1, 6, 0.25, R);
      }, false),
      cahaya: kanvas(64, 64, (g, w, h) => {
        const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
      }, false),
      asap: kanvas(64, 64, (g, w, h) => {
        const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
      }, false),
      kilat: kanvas(128, 128, (g, w, h) => {
        g.translate(w / 2, h / 2);
        for (let i = 0; i < 7; i++) {
          g.rotate(6.283 / 7 + R() * 0.3);
          const gr = g.createLinearGradient(0, 0, 0, -60);
          gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(1, 'rgba(255,150,40,0)');
          g.fillStyle = gr; g.beginPath(); g.moveTo(-7, 0); g.lineTo(0, -40 - R() * 22); g.lineTo(7, 0); g.fill();
        }
        const gr2 = g.createRadialGradient(0, 0, 0, 0, 0, 30);
        gr2.addColorStop(0, 'rgba(255,255,235,1)'); gr2.addColorStop(1, 'rgba(255,170,60,0)');
        g.fillStyle = gr2; g.beginPath(); g.arc(0, 0, 30, 0, 6.283); g.fill();
      }, false)
    };
    return tekstur;
  }

  // ---------- warna: three r128 menganggap warna hex sebagai linear; tukar dari sRGB ----------
  const sudahLinear = new WeakSet();
  function linearkan(akar) {
    akar.traverse(o => {
      if (o.isLight && !sudahLinear.has(o)) { sudahLinear.add(o); o.color.convertSRGBToLinear(); if (o.groundColor) o.groundColor.convertSRGBToLinear(); }
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      mats.forEach(m => { if (!m || m.isShaderMaterial || sudahLinear.has(m)) return; sudahLinear.add(m); if (m.color) m.color.convertSRGBToLinear(); if (m.emissive) m.emissive.convertSRGBToLinear(); });
    });
  }
  function tandaLinear(m) { sudahLinear.add(m); return m; }

  // ---------- bahan ----------
  function bahan(jenis, ulangX, ulangY) {
    const tx = binaTekstur();
    const salin = (t) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(ulangX || 1, ulangY || 1); return c; };
    switch (jenis) {
      case 'papan': return new T.MeshStandardMaterial({ map: salin(tx.papan), roughness: 0.9, metalness: 0 });
      case 'zink': return new T.MeshStandardMaterial({ map: salin(tx.zink), roughness: 0.6, metalness: 0.35, side: T.DoubleSide });
      case 'atap': return new T.MeshStandardMaterial({ map: salin(tx.atap), roughness: 1, side: T.DoubleSide });
      case 'karung': return new T.MeshStandardMaterial({ map: salin(tx.karung), roughness: 1 });
      case 'kulit': return new T.MeshLambertMaterial({ map: salin(tx.kulit), color: 0x8a8070 });
      case 'laterit': return new T.MeshLambertMaterial({ map: salin(tx.laterit) });
      default: { const m = new T.MeshLambertMaterial({ color: jenis }); m.color.convertSRGBToLinear(); return tandaLinear(m); }
    }
  }

  // ---------- langit ----------
  function binaLangit(scene) {
    const geo = new T.SphereGeometry(420, 32, 16);
    const mat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { uAtas: { value: new T.Color('#060b16') }, uUfuk: { value: new T.Color('#1a2638') }, uBawah: { value: new T.Color('#05070a') } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 uAtas; uniform vec3 uUfuk; uniform vec3 uBawah; varying vec3 vD; void main(){ float y=vD.y; vec3 c = y>0.0 ? mix(uUfuk,uAtas,pow(clamp(y*1.6,0.0,1.0),0.7)) : mix(uUfuk,uBawah,clamp(-y*4.0,0.0,1.0)); gl_FragColor=vec4(c,1.0); }'
    });
    const kubah = new T.Mesh(geo, mat); kubah.renderOrder = -10; scene.add(kubah);
    // bintang
    const R = rawakBenih(3); const n = 900; const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = R() * 6.283, ph = Math.acos(0.15 + R() * 0.85);
      pos[i * 3] = 400 * Math.sin(ph) * Math.cos(th); pos[i * 3 + 1] = 400 * Math.cos(ph); pos[i * 3 + 2] = 400 * Math.sin(ph) * Math.sin(th);
    }
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(pos, 3));
    const bintang = new T.Points(bg, new T.PointsMaterial({ color: 0xcfd8ff, size: 1.4, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8, depthWrite: false }));
    scene.add(bintang);
    // bulan
    const bulan = new T.Sprite(new T.SpriteMaterial({ map: binaTekstur().cahaya, color: 0xdfe6ff, fog: false, depthWrite: false }));
    bulan.position.set(-140, 160, -260); bulan.scale.set(60, 60, 1); scene.add(bulan);
    const cakera = new T.Mesh(new T.CircleGeometry(7, 24), new T.MeshBasicMaterial({ color: 0xeef2ff, fog: false }));
    cakera.position.copy(bulan.position); cakera.lookAt(0, 0, 0); scene.add(cakera);
    return { kubah, mat, bintang, bulan, cakera };
  }

  // ---------- air sungai ----------
  function binaAir(scene, x0, x1, z0, z1, y) {
    const geo = new T.PlaneGeometry(x1 - x0, z1 - z0, 1, 1); geo.rotateX(-Math.PI / 2);
    const mat = new T.ShaderMaterial({
      uniforms: {
        uMasa: { value: 0 }, uWarna: { value: new T.Color('#0b1418') }, uLangit: { value: new T.Color('#24344a') },
        uKilau: { value: new T.Color('#9fb6e0') }, uKilauX: { value: -60 }, uKabut: { value: new T.Color('#0b1220') }, uKetumpatan: { value: 0.02 },
        uApi: { value: 0 }
      },
      vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: [
        'uniform float uMasa; uniform vec3 uWarna; uniform vec3 uLangit; uniform vec3 uKilau; uniform float uKilauX; uniform vec3 uKabut; uniform float uKetumpatan; uniform float uApi; varying vec3 vP;',
        'void main(){',
        ' float w = sin(vP.x*0.31+uMasa*0.7)*0.5 + sin(vP.z*0.57-uMasa*1.1+vP.x*0.13)*0.5;',
        ' float r = sin((vP.x*1.7+vP.z*0.4)+uMasa*1.9)*sin(vP.z*2.7-uMasa*1.4+vP.x*0.3);',
        ' vec3 c = mix(uWarna, uLangit, 0.25+0.12*w);',
        ' float g = smoothstep(0.55,1.0,r)*exp(-pow((vP.x-uKilauX)/16.0,2.0));',
        ' c += uKilau*g*0.7;',
        ' float ga = smoothstep(0.6,1.0,r)*exp(-pow(vP.x/10.0,2.0))*uApi;',
        ' c += vec3(1.0,0.45,0.12)*ga*0.9;',
        ' float d = length(vP-cameraPosition);',
        ' float f = 1.0-exp(-uKetumpatan*uKetumpatan*d*d);',
        ' gl_FragColor = vec4(mix(c,uKabut,clamp(f,0.0,1.0)),1.0);',
        '}'
      ].join('\n')
    });
    const m = new T.Mesh(geo, mat); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); scene.add(m);
    return { mesh: m, mat };
  }

  // ---------- pokok (berinstans) ----------
  function binaPokok(scene, senarai, jenis, bayang) {
    // senarai: [{x,z,s,cond}] ; jenis: 'getah' | 'hutan'
    const n = senarai.length; if (!n) return null;
    const tx = binaTekstur();
    const geoBatang = jenis === 'getah' ? new T.CylinderGeometry(0.14, 0.2, 7, 6) : new T.CylinderGeometry(0.35, 0.6, 16, 7);
    geoBatang.translate(0, jenis === 'getah' ? 3.5 : 8, 0);
    const matBatang = new T.MeshLambertMaterial({ map: tx.kulit, color: jenis === 'getah' ? 0x8c877a : 0x6e6658 });
    const batang = new T.InstancedMesh(geoBatang, matBatang, n);
    const geoDaun = new T.IcosahedronGeometry(1, 1);
    const pos = geoDaun.attributes.position;
    const R = rawakBenih(jenis === 'getah' ? 11 : 23);
    for (let i = 0; i < pos.count; i++) { const k = 0.8 + R() * 0.4; pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k * 0.7, pos.getZ(i) * k); }
    geoDaun.computeVertexNormals();
    const matDaun = new T.MeshLambertMaterial({ color: jenis === 'getah' ? 0x2a4422 : 0x20381c });
    const kelompok = jenis === 'getah' ? 2 : 3;
    const daun = new T.InstancedMesh(geoDaun, matDaun, n * kelompok);
    const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), e = new T.Euler();
    let k = 0;
    senarai.forEach((t, i) => {
      e.set((R() - 0.5) * 0.12, R() * 6.28, (R() - 0.5) * 0.12); q.setFromEuler(e);
      s.set(t.s, t.s * (0.85 + R() * 0.3), t.s); p.set(t.x, 0, t.z);
      m.compose(p, q, s); batang.setMatrixAt(i, m);
      const tinggi = (jenis === 'getah' ? 6.6 : 15) * s.y;
      for (let j = 0; j < kelompok; j++) {
        const r = (jenis === 'getah' ? 1.6 : 4.2) * t.s * (0.7 + R() * 0.6);
        p.set(t.x + (R() - 0.5) * r, tinggi + (R() - 0.3) * r * 0.6, t.z + (R() - 0.5) * r);
        s.set(r * 1.2, r, r * 1.2); e.set(0, R() * 6.28, 0); q.setFromEuler(e);
        m.compose(p, q, s); daun.setMatrixAt(k++, m);
      }
    });
    batang.instanceMatrix.needsUpdate = true; daun.instanceMatrix.needsUpdate = true;
    if (bayang) { batang.castShadow = true; daun.castShadow = true; }
    daun.receiveShadow = false;
    scene.add(batang); scene.add(daun);
    return { batang, daun };
  }

  function binaSemak(scene, senarai) {
    const n = senarai.length; if (!n) return;
    const geo = new T.PlaneGeometry(2.4, 1.6); geo.translate(0, 0.75, 0);
    const geo2 = geo.clone(); geo2.rotateY(Math.PI / 2);
    const mat = new T.MeshLambertMaterial({ map: binaTekstur().daun, alphaTest: 0.45, side: T.DoubleSide, color: 0xaab8a0 });
    const a = new T.InstancedMesh(geo, mat, n), b = new T.InstancedMesh(geo2, mat, n);
    const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), e = new T.Euler();
    senarai.forEach((t, i) => {
      e.set(0, t.r, 0); q.setFromEuler(e); s.set(t.s, t.s, t.s); p.set(t.x, 0, t.z);
      m.compose(p, q, s); a.setMatrixAt(i, m); b.setMatrixAt(i, m);
    });
    a.instanceMatrix.needsUpdate = true; b.instanceMatrix.needsUpdate = true;
    scene.add(a); scene.add(b);
  }

  function binaKelapa(scene, x, z, R) {
    const g = new T.Group();
    const segmen = 7; let px = 0, py = 0, cond = (R() - 0.5) * 0.25;
    const matB = bahan('kulit', 1, 2);
    for (let i = 0; i < segmen; i++) {
      const seg = new T.Mesh(new T.CylinderGeometry(0.17, 0.21, 1.4, 6), matB);
      seg.position.set(px, py + 0.7, 0); seg.rotation.z = -cond * i * 0.5; g.add(seg);
      px += Math.sin(cond * i * 0.5) * 1.4; py += 1.38;
    }
    const matP = new T.MeshLambertMaterial({ map: binaTekstur().pelepah, alphaTest: 0.4, side: T.DoubleSide });
    for (let i = 0; i < 9; i++) {
      const p = new T.Mesh(new T.PlaneGeometry(4.2, 1.1), matP);
      p.geometry.translate(2.1, 0, 0);
      p.position.set(px, py, 0);
      // Euler YZX: baringkan (X), lenturkan ke bawah (Z), pusingkan keliling batang (Y)
      p.rotation.set(-Math.PI / 2 + (R() - 0.5) * 0.4, (i / 9) * 6.283, -0.3 - R() * 0.45, 'YZX');
      g.add(p);
    }
    g.position.set(x, 0, z); g.rotation.y = R() * 6.28; scene.add(g);
    return g;
  }

  // ---------- bangunan ----------
  // rumah papan atas tiang, dengan bumbung. Pulangkan kotak pelanggaran.
  function binaRumah(scene, o) {
    // o: {x,z,w,d,tinggiLantai,tinggiDinding,bumbung:'zink'|'atap', serambi:boolean, tanda:boolean, bayang}
    const g = new T.Group();
    const fl = o.tinggiLantai, dw = o.tinggiDinding;
    const mPapan = bahan('papan', o.w / 2.5, dw / 2.5);
    const mPapanSisi = bahan('papan', o.d / 2.5, dw / 2.5);
    const mTiang = bahan('#3b2b1c');
    // tiang
    for (let ix = 0; ix <= 3; ix++) for (let iz = 0; iz <= 2; iz++) {
      const t = new T.Mesh(new T.BoxGeometry(0.22, fl, 0.22), mTiang);
      t.position.set(-o.w / 2 + ix * o.w / 3, fl / 2, -o.d / 2 + iz * o.d / 2); g.add(t);
    }
    // lantai
    const lantai = new T.Mesh(new T.BoxGeometry(o.w + 0.2, 0.2, o.d + 0.2), mTiang);
    lantai.position.y = fl; g.add(lantai);
    // dinding dengan bukaan tingkap (hadapan +z)
    function dinding(panjang, mat, arah, offset) {
      const seg = new T.Group();
      const tingkap = Math.max(1, Math.floor(panjang / 3));
      const lebarT = 0.9, tinggiT = 0.9, bawahT = 0.9;
      // bahagian bawah & atas penuh
      const bawah = new T.Mesh(new T.BoxGeometry(panjang, bawahT, 0.12), mat); bawah.position.y = bawahT / 2; seg.add(bawah);
      const atasH = dw - bawahT - tinggiT;
      const atas = new T.Mesh(new T.BoxGeometry(panjang, atasH, 0.12), mat); atas.position.y = bawahT + tinggiT + atasH / 2; seg.add(atas);
      // tiang antara tingkap
      const jarak = panjang / tingkap;
      for (let i = 0; i <= tingkap; i++) {
        const lebarTiang = (i === 0 || i === tingkap) ? (jarak - lebarT) / 2 : (jarak - lebarT);
        const xx = -panjang / 2 + i * jarak + (i === 0 ? lebarTiang / 2 : (i === tingkap ? -lebarTiang / 2 : 0));
        const t = new T.Mesh(new T.BoxGeometry(lebarTiang, tinggiT, 0.12), mat);
        t.position.set(xx, bawahT + tinggiT / 2, 0); seg.add(t);
      }
      // cahaya dari dalam tingkap (diisi kemudian)
      for (let i = 0; i < tingkap; i++) {
        const kaca = new T.Mesh(new T.PlaneGeometry(lebarT, tinggiT), new T.MeshBasicMaterial({ color: o.cahayaDalam || 0x1a120a }));
        kaca.position.set(-panjang / 2 + jarak * (i + 0.5), bawahT + tinggiT / 2, -0.07); seg.add(kaca);
        kaca.rotation.y = Math.PI; kaca.userData.kaca = true;
        const kaca2 = kaca.clone(); kaca2.rotation.set(0, 0, 0); kaca2.position.z = -0.06; seg.add(kaca2);
      }
      seg.rotation.y = arah; seg.position.copy(offset); seg.position.y = fl + 0.1;
      g.add(seg);
      return seg;
    }
    dinding(o.w, mPapan, 0, new T.Vector3(0, 0, o.d / 2));
    dinding(o.w, mPapan, Math.PI, new T.Vector3(0, 0, -o.d / 2));
    dinding(o.d, mPapanSisi, Math.PI / 2, new T.Vector3(o.w / 2, 0, 0));
    dinding(o.d, mPapanSisi, -Math.PI / 2, new T.Vector3(-o.w / 2, 0, 0));
    // lantai dalam gelap (supaya tak nampak tembus)
    const dalam = new T.Mesh(new T.BoxGeometry(o.w - 0.2, dw, o.d - 0.2), new T.MeshBasicMaterial({ color: 0x0b0805 }));
    dalam.position.y = fl + 0.1 + dw / 2; dalam.scale.set(0.98, 0.98, 0.98); g.add(dalam);
    // bumbung pelana
    const tinggiB = o.bumbung === 'atap' ? 2.6 : 1.8;
    const lebih = o.bumbung === 'atap' ? 1.1 : 0.8;
    const lebarB = Math.sqrt(Math.pow(o.d / 2 + lebih, 2) + tinggiB * tinggiB);
    const sudut = Math.atan2(tinggiB, o.d / 2 + lebih);
    const mB = bahan(o.bumbung, o.bumbung === 'atap' ? 3 : (o.w + 2) / 2.2, o.bumbung === 'atap' ? 2 : 1);
    [1, -1].forEach(sisi => {
      const b = new T.Mesh(new T.PlaneGeometry(o.w + lebih * 2, lebarB), mB);
      // baringkan, kemudian condongkan supaya tepi rabung lebih tinggi
      b.rotateX(-Math.PI / 2);
      b.rotateX(sisi * sudut);
      b.position.set(0, fl + 0.1 + dw + tinggiB / 2, sisi * (o.d / 2 + lebih) / 2);
      g.add(b);
      if (o.bayang) b.castShadow = true;
    });
    // tutup pelana (segitiga)
    const tri = new T.Shape(); tri.moveTo(-o.d / 2, 0); tri.lineTo(o.d / 2, 0); tri.lineTo(0, tinggiB); tri.lineTo(-o.d / 2, 0);
    const geoTri = new T.ShapeGeometry(tri);
    [1, -1].forEach(sisi => {
      const m = new T.Mesh(geoTri, mPapanSisi); m.rotation.y = Math.PI / 2;
      m.position.set(sisi * o.w / 2, fl + 0.1 + dw, 0); m.material.side = T.DoubleSide; g.add(m);
    });
    // serambi depan
    if (o.serambi) {
      const sd = 2.0;
      const s = new T.Mesh(new T.BoxGeometry(o.w, 0.16, sd), mTiang); s.position.set(0, fl, o.d / 2 + sd / 2); g.add(s);
      for (let i = 0; i <= 4; i++) {
        const t = new T.Mesh(new T.BoxGeometry(0.16, fl + dw + 0.4, 0.16), mTiang);
        t.position.set(-o.w / 2 + i * o.w / 4, (fl + dw + 0.4) / 2, o.d / 2 + sd - 0.1); g.add(t);
      }
      const pagar = new T.Mesh(new T.BoxGeometry(o.w, 0.08, 0.08), mTiang); pagar.position.set(0, fl + 0.9, o.d / 2 + sd - 0.1); g.add(pagar);
      for (let i = 0; i < 20; i++) {
        const j = new T.Mesh(new T.BoxGeometry(0.05, 0.8, 0.05), mTiang); j.position.set(-o.w / 2 + 0.3 + i * (o.w - 0.6) / 19, fl + 0.5, o.d / 2 + sd - 0.1);
        if (Math.abs(j.position.x) > 0.8) g.add(j);
      }
      const atapS = new T.Mesh(new T.PlaneGeometry(o.w + 0.6, sd + 0.6), mB);
      atapS.rotateX(-Math.PI / 2); atapS.rotateX(-0.25); atapS.position.set(0, fl + dw + 0.25, o.d / 2 + sd / 2); g.add(atapS);
      // tangga
      for (let i = 0; i < 4; i++) {
        const st = new T.Mesh(new T.BoxGeometry(1.4, 0.12, 0.35), mTiang);
        st.position.set(0, fl - (i + 1) * fl / 5, o.d / 2 + sd + 0.2 + i * 0.3); g.add(st);
      }
    }
    if (o.tanda) {
      const t = new T.Mesh(new T.PlaneGeometry(4.2, 0.8), new T.MeshLambertMaterial({ map: binaTekstur().papanTanda }));
      t.position.set(0, fl + dw + 0.05, o.d / 2 + (o.serambi ? 2.05 : 0.08)); g.add(t);
      g.userData.tanda = t;
    }
    g.traverse(m => { if (m.isMesh) { m.receiveShadow = !!o.bayang; if (o.bayang && !m.material.isMeshBasicMaterial) m.castShadow = true; } });
    g.position.set(o.x, 0, o.z); if (o.putar) g.rotation.y = o.putar;
    scene.add(g);
    const tepiZ = o.d / 2 + (o.serambi ? 2.6 : 0.3);
    return {
      group: g,
      // kotak dunia (paksi selari, tanpa putaran)
      kotak: { x0: o.x - o.w / 2 - 0.3, x1: o.x + o.w / 2 + 0.3, y0: 0, y1: fl + dw + tinggiB, z0: o.z - o.d / 2 - 0.3, z1: o.z + tepiZ },
      tinggiBumbung: fl + dw + tinggiB
    };
  }

  // tembok karung pasir berbentuk lengkok. Pulangkan senarai kotak.
  function binaKubuPasir(scene, cx, cz, jejari, sudutMula, sudutAkhir, bayang) {
    const mat = bahan('karung', 1, 1);
    const geo = new T.BoxGeometry(0.75, 0.32, 0.5);
    // bucukkan sedikit supaya nampak seperti karung
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - Math.abs(y) * 0.5)); }
    geo.computeVertexNormals();
    const kotak = [];
    const panjangLengkok = jejari * Math.abs(sudutAkhir - sudutMula);
    const n = Math.max(2, Math.round(panjangLengkok / 0.7));
    const lapis = 3;
    const bil = n * lapis;
    const im = new T.InstancedMesh(geo, mat, bil);
    const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(1, 1, 1), v = new T.Vector3(), e = new T.Euler();
    let k = 0;
    for (let i = 0; i < n; i++) {
      const a = sudutMula + (sudutAkhir - sudutMula) * (i + 0.5) / n;
      const x = cx + Math.cos(a) * jejari, z = cz + Math.sin(a) * jejari;
      for (let l = 0; l < lapis; l++) {
        const off = (l % 2) * 0.35;
        const a2 = a + off / jejari;
        v.set(cx + Math.cos(a2) * jejari, 0.16 + l * 0.31, cz + Math.sin(a2) * jejari);
        e.set((Math.random() - 0.5) * 0.08, -a2 + Math.PI / 2, (Math.random() - 0.5) * 0.06); q.setFromEuler(e);
        m.compose(v, q, s); im.setMatrixAt(k++, m);
      }
      kotak.push({ x0: x - 0.38, x1: x + 0.38, y0: 0, y1: 1.08, z0: z - 0.38, z1: z + 0.38, rendah: true });
    }
    im.instanceMatrix.needsUpdate = true;
    if (bayang) { im.castShadow = true; im.receiveShadow = true; }
    scene.add(im);
    return kotak;
  }

  // objek perlindungan kecil (balak, tong, tunggul, kereta lembu)
  function binaPerlindungan(scene, x, z, arahX, arahZ, jenis, R) {
    const g = new T.Group();
    let kotak;
    const melintang = Math.abs(arahX) < Math.abs(arahZ); // halangan perlu melintang terhadap arah tembakan
    if (jenis === 'balak') {
      const m = new T.Mesh(new T.CylinderGeometry(0.32, 0.36, 2.2, 8), bahan('kulit', 1, 1));
      m.rotation.z = Math.PI / 2; if (!melintang) m.rotation.y = Math.PI / 2;
      m.position.y = 0.33; g.add(m);
      kotak = melintang ? { x0: x - 1.1, x1: x + 1.1, y0: 0, y1: 0.7, z0: z - 0.35, z1: z + 0.35 } : { x0: x - 0.35, x1: x + 0.35, y0: 0, y1: 0.7, z0: z - 1.1, z1: z + 1.1 };
      const m2 = m.clone(); m2.position.y = 0.95; m2.scale.set(0.9, 0.8, 0.9); g.add(m2);
      kotak.y1 = 1.25;
    } else if (jenis === 'tong') {
      const mat = new T.MeshStandardMaterial({ color: 0x3d4a3a, roughness: 0.7, metalness: 0.4 });
      for (let i = 0; i < 3; i++) {
        const t = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 0.9, 10), mat);
        t.position.set((i - 1) * 0.62 * (melintang ? 1 : 0), 0.45, (i - 1) * 0.62 * (melintang ? 0 : 1)); g.add(t);
      }
      kotak = melintang ? { x0: x - 0.95, x1: x + 0.95, y0: 0, y1: 0.9, z0: z - 0.32, z1: z + 0.32 } : { x0: x - 0.32, x1: x + 0.32, y0: 0, y1: 0.9, z0: z - 0.95, z1: z + 0.95 };
      kotak.y1 = 1.15;
    } else if (jenis === 'kereta') { // kereta lembu
      const mk = bahan('papan', 1, 1);
      const badan = new T.Mesh(new T.BoxGeometry(melintang ? 2.4 : 1.4, 0.8, melintang ? 1.4 : 2.4), mk); badan.position.y = 0.9; g.add(badan);
      const mR = bahan('#2f2216');
      [-1, 1].forEach(sisi => {
        const r = new T.Mesh(new T.CylinderGeometry(0.65, 0.65, 0.12, 14), mR);
        r.rotation.z = Math.PI / 2; if (!melintang) r.rotation.set(0, 0, Math.PI / 2);
        if (melintang) { r.rotation.set(Math.PI / 2, 0, 0); r.position.set(0, 0.65, sisi * 0.78); }
        else { r.position.set(sisi * 0.78, 0.65, 0); }
        g.add(r);
      });
      kotak = melintang ? { x0: x - 1.2, x1: x + 1.2, y0: 0, y1: 1.3, z0: z - 0.75, z1: z + 0.75 } : { x0: x - 0.75, x1: x + 0.75, y0: 0, y1: 1.3, z0: z - 1.2, z1: z + 1.2 };
    } else { // tunggul / batang pokok besar
      const m = new T.Mesh(new T.CylinderGeometry(0.45, 0.6, 1.3, 9), bahan('kulit', 1, 1)); m.position.y = 0.65; g.add(m);
      kotak = { x0: x - 0.55, x1: x + 0.55, y0: 0, y1: 1.3, z0: z - 0.55, z1: z + 0.55 };
    }
    g.position.set(x, 0, z); scene.add(g);
    g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    return kotak;
  }

  // ---------- manusia ----------
  const WARNA = {
    polis: { baju: 0x8c7a52, seluar: 0x7a6a46, topi: 0x2b2a22, kulit: 0x8a5a3a, kasut: 0x1b1510 },
    tambahan: { baju: 0x5f6a46, seluar: 0x4e573a, topi: 0x4a5136, kulit: 0x7d5034, kasut: 0x1b1510 },
    pengganas: { baju: 0x5d6240, seluar: 0x4f533a, topi: 0x44462f, kulit: 0x8a6346, kasut: 0x222018 },
    wanita: { baju: 0x5b3a5e, seluar: 0x3d2c48, topi: 0xd8d2c0, kulit: 0x8a5a3a, kasut: 0x1b1510 },
    budak: { baju: 0xa8a080, seluar: 0x3b4660, topi: 0x111111, kulit: 0x8a5a3a, kasut: 0x1b1510 },
    kampung: { baju: 0x7a6248, seluar: 0x2e3a4a, topi: 0x8a7a5a, kulit: 0x7d5034, kasut: 0x1b1510 }
  };
  const cacheGeo = {};
  function geo(nama, fn) { return cacheGeo[nama] || (cacheGeo[nama] = fn()); }
  const cacheMat = {};
  function matWarna(w) {
    if (!cacheMat[w]) { const m = new T.MeshLambertMaterial({ color: w }); m.color.convertSRGBToLinear(); cacheMat[w] = tandaLinear(m); }
    return cacheMat[w];
  }

  function binaOrang(jenis, opsyen) {
    opsyen = opsyen || {};
    const w = WARNA[jenis] || WARNA.polis;
    const skala = opsyen.skala || 1;
    const g = new T.Group();
    const badan = new T.Group(); g.add(badan);
    const mBaju = matWarna(w.baju), mSeluar = matWarna(w.seluar), mKulit = matWarna(w.kulit), mTopi = matWarna(w.topi), mKasut = matWarna(w.kasut);
    const wanita = jenis === 'wanita';
    // pinggul
    const pinggul = new T.Group(); pinggul.position.y = 0.92; badan.add(pinggul);
    const torsoG = new T.Group(); pinggul.add(torsoG);
    const torso = new T.Mesh(geo('torso', () => { const b = new T.BoxGeometry(0.44, 0.56, 0.25); b.translate(0, 0.3, 0); return b; }), mBaju); torsoG.add(torso);
    if (wanita) { const kain = new T.Mesh(geo('kain', () => { const c = new T.CylinderGeometry(0.2, 0.3, 0.85, 8); c.translate(0, -0.42, 0); return c; }), mSeluar); pinggul.add(kain); }
    const leher = new T.Mesh(geo('leher', () => new T.CylinderGeometry(0.06, 0.07, 0.1, 6)), mKulit); leher.position.y = 0.63; torsoG.add(leher);
    const kepala = new T.Mesh(geo('kepala', () => new T.SphereGeometry(0.12, 10, 8)), mKulit); kepala.position.y = 0.76; kepala.scale.set(1, 1.12, 1.05); torsoG.add(kepala);
    // topi
    if (jenis === 'polis') {
      const t = new T.Mesh(geo('topiPolis', () => new T.CylinderGeometry(0.135, 0.125, 0.1, 10)), mTopi); t.position.y = 0.87; torsoG.add(t);
      const p = new T.Mesh(geo('peak', () => new T.BoxGeometry(0.2, 0.015, 0.1)), mTopi); p.position.set(0, 0.83, 0.12); torsoG.add(p);
    } else if (jenis === 'tambahan' || jenis === 'kampung') {
      const t = new T.Mesh(geo('topiHutan', () => new T.CylinderGeometry(0.2, 0.2, 0.03, 12)), mTopi); t.position.y = 0.85; torsoG.add(t);
      const t2 = new T.Mesh(geo('topiHutan2', () => new T.CylinderGeometry(0.12, 0.13, 0.08, 10)), mTopi); t2.position.y = 0.89; torsoG.add(t2);
    } else if (jenis === 'pengganas') {
      const t = new T.Mesh(geo('topiPeng', () => new T.CylinderGeometry(0.13, 0.13, 0.08, 10)), mTopi); t.position.y = 0.86; torsoG.add(t);
      const p = new T.Mesh(geo('peakP', () => new T.BoxGeometry(0.18, 0.015, 0.09)), mTopi); p.position.set(0, 0.83, 0.12); torsoG.add(p);
      const bintang = new T.Mesh(geo('bintang', () => new T.CircleGeometry(0.025, 5)), matWarna(0x8a1f14)); bintang.position.set(0, 0.87, 0.132); torsoG.add(bintang);
      // beg rotan
      const beg = new T.Mesh(geo('beg', () => new T.BoxGeometry(0.32, 0.36, 0.16)), matWarna(0x5c4a2c)); beg.position.set(0, 0.32, -0.2); torsoG.add(beg);
    } else if (wanita) {
      const t = new T.Mesh(geo('tudung', () => new T.SphereGeometry(0.15, 10, 8, 0, 6.283, 0, 2.0)), mTopi); t.position.y = 0.77; torsoG.add(t);
    }
    // kaki
    function kaki(sisi) {
      const paha = new T.Group(); paha.position.set(sisi * 0.11, 0, 0); pinggul.add(paha);
      const atas = new T.Mesh(geo('paha', () => { const b = new T.BoxGeometry(0.16, 0.46, 0.17); b.translate(0, -0.23, 0); return b; }), mSeluar); paha.add(atas);
      const lutut = new T.Group(); lutut.position.y = -0.46; paha.add(lutut);
      const bawah = new T.Mesh(geo('betis', () => { const b = new T.BoxGeometry(0.13, 0.44, 0.14); b.translate(0, -0.22, 0); return b; }), jenis === 'polis' ? mKulit : mSeluar); lutut.add(bawah);
      const kasut = new T.Mesh(geo('kasut', () => { const b = new T.BoxGeometry(0.13, 0.08, 0.25); b.translate(0, -0.46, 0.04); return b; }), mKasut); lutut.add(kasut);
      if (wanita) { atas.visible = false; }
      return { paha, lutut };
    }
    const kakiK = kaki(-1), kakiN = kaki(1);
    // tangan
    function tangan(sisi) {
      const bahu = new T.Group(); bahu.position.set(sisi * 0.28, 0.52, 0); torsoG.add(bahu);
      const atas = new T.Mesh(geo('lengan', () => { const b = new T.BoxGeometry(0.12, 0.32, 0.12); b.translate(0, -0.16, 0); return b; }), mBaju); bahu.add(atas);
      const siku = new T.Group(); siku.position.y = -0.32; bahu.add(siku);
      const bawah = new T.Mesh(geo('lenganB', () => { const b = new T.BoxGeometry(0.1, 0.3, 0.1); b.translate(0, -0.15, 0); return b; }), mKulit); siku.add(bawah);
      return { bahu, siku };
    }
    const tanganK = tangan(-1), tanganN = tangan(1);
    // senjata
    let senjata = null, hujung = null;
    if (opsyen.senjata) {
      senjata = new T.Group();
      const kayu = new T.Mesh(geo('npcKayu', () => new T.BoxGeometry(0.06, 0.08, 0.95)), matWarna(0x4a3020)); senjata.add(kayu);
      const laras = new T.Mesh(geo('npcLaras', () => new T.BoxGeometry(0.025, 0.025, 0.4)), matWarna(0x222222)); laras.position.set(0, 0.03, -0.62); senjata.add(laras);
      hujung = new T.Object3D(); hujung.position.set(0, 0.03, -0.84); senjata.add(hujung);
      senjata.position.set(0.12, 0.38, 0.3); torsoG.add(senjata);
      // pose memegang senjata
      tanganN.bahu.rotation.set(-1.1, 0, -0.1); tanganN.siku.rotation.x = -0.6;
      tanganK.bahu.rotation.set(-1.3, 0, 0.5); tanganK.siku.rotation.x = -0.3;
    }
    if (opsyen.pelita) {
      const p = new T.Mesh(geo('pelita', () => new T.BoxGeometry(0.1, 0.16, 0.1)), new T.MeshBasicMaterial({ color: 0xffb35a }));
      p.position.set(0, -0.62, 0); tanganN.siku.add(p);
    }
    g.scale.setScalar(skala);
    g.traverse(m => { if (m.isMesh) m.castShadow = !!opsyen.bayang; });
    return { g, badan, pinggul, torsoG, kakiK, kakiN, tanganK, tanganN, senjata, hujung, fasa: Math.random() * 6 };
  }

  // animasi: laju 0..1 (jalan/lari), tunduk 0..1, bidik (bool)
  function animOrang(o, dt, laju, tunduk, bidik) {
    o.fasa += dt * (4 + laju * 7) * (laju > 0.02 ? 1 : 0);
    const ayun = Math.sin(o.fasa) * 0.7 * Math.min(1, laju * 1.3);
    o.kakiK.paha.rotation.x = ayun - tunduk * 1.2;
    o.kakiN.paha.rotation.x = -ayun - tunduk * 1.5;
    o.kakiK.lutut.rotation.x = Math.max(0, -Math.sin(o.fasa + 1.2)) * 0.9 * laju + tunduk * 1.9;
    o.kakiN.lutut.rotation.x = Math.max(0, Math.sin(o.fasa + 1.2)) * 0.9 * laju + tunduk * 2.0;
    o.pinggul.position.y = 0.92 - tunduk * 0.42 + Math.abs(Math.sin(o.fasa)) * 0.04 * laju;
    o.torsoG.rotation.x = tunduk * 0.35 + laju * 0.15;
    if (!o.senjata) {
      o.tanganK.bahu.rotation.x = -ayun * 0.8; o.tanganN.bahu.rotation.x = ayun * 0.8;
    }
  }

  return { linearkan, rawakBenih, binaTekstur, bahan, binaLangit, binaAir, binaPokok, binaSemak, binaKelapa, binaRumah, binaKubuPasir, binaPerlindungan, binaOrang, animOrang, kanvas };
})();
