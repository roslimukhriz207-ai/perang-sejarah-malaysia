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

  // ---------- hingar berjubin (untuk tekstur yang bersambung tanpa jahitan) ----------
  function hingarJubin(seed) {
    const R = rawakBenih(seed);
    const P = 256, perm = new Uint8Array(P * 2), nilai = new Float32Array(P);
    for (let i = 0; i < P; i++) { perm[i] = i; nilai[i] = R(); }
    for (let i = P - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    for (let i = 0; i < P; i++) perm[i + P] = perm[i];
    const h = (x, y) => nilai[perm[(perm[x & 255] + y) & 511] & 255];
    // nilai hingar berkala dengan tempoh p
    function n2(x, y, p) {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const x0 = ((xi % p) + p) % p, y0 = ((yi % p) + p) % p, x1 = (x0 + 1) % p, y1 = (y0 + 1) % p;
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const a = h(x0, y0), b = h(x1, y0), c = h(x0, y1), d = h(x1, y1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
    function fbm(x, y, p, oktaf) {
      let jum = 0, amp = 0.5, f = 1, nor = 0;
      for (let o = 0; o < oktaf; o++) { jum += n2(x * f, y * f, p * f) * amp; nor += amp; amp *= 0.5; f *= 2; }
      return jum / nor;
    }
    return { n2, fbm };
  }

  // buat tekstur warna + peta normal daripada fungsi piksel (u,v) -> {r,g,b,a,h}
  function teksturPBR(w, h, fn, kekuatan, alfa) {
    const cw = document.createElement('canvas'); cw.width = w; cw.height = h;
    const gw = cw.getContext('2d'); const iw = gw.createImageData(w, h);
    const tinggi = new Float32Array(w * h);
    const o = { r: 0, g: 0, b: 0, a: 1, h: 0.5 };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      o.a = 1; fn(x / w, y / h, o, x, y);
      const i = (y * w + x) * 4;
      iw.data[i] = o.r * 255; iw.data[i + 1] = o.g * 255; iw.data[i + 2] = o.b * 255; iw.data[i + 3] = (alfa ? o.a : 1) * 255;
      tinggi[y * w + x] = o.h;
    }
    gw.putImageData(iw, 0, 0);
    const tWarna = new T.CanvasTexture(cw); tWarna.encoding = T.sRGBEncoding; tWarna.wrapS = tWarna.wrapT = T.RepeatWrapping; tWarna.anisotropy = 8;
    let tNormal = null;
    if (kekuatan > 0) {
      const cn = document.createElement('canvas'); cn.width = w; cn.height = h;
      const gn = cn.getContext('2d'); const ino = gn.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const xl = tinggi[y * w + ((x - 1 + w) % w)], xr = tinggi[y * w + ((x + 1) % w)];
        const yu = tinggi[((y - 1 + h) % h) * w + x], yd = tinggi[((y + 1) % h) * w + x];
        let nx = (xl - xr) * kekuatan, ny = (yd - yu) * kekuatan, nz = 1;
        const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
        const i = (y * w + x) * 4;
        ino.data[i] = (nx * 0.5 + 0.5) * 255; ino.data[i + 1] = (ny * 0.5 + 0.5) * 255; ino.data[i + 2] = (nz * 0.5 + 0.5) * 255; ino.data[i + 3] = 255;
      }
      gn.putImageData(ino, 0, 0);
      tNormal = new T.CanvasTexture(cn); tNormal.wrapS = tNormal.wrapT = T.RepeatWrapping; tNormal.anisotropy = 8;
    }
    return { warna: tWarna, normal: tNormal };
  }
  const campur = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  let tekstur = null;
  let resolusi = 512;
  function setResolusi(r) { if (!tekstur) resolusi = r; }
  function binaTekstur() {
    if (tekstur) return tekstur;
    const R = rawakBenih(7);
    const N = hingarJubin(11), N2 = hingarJubin(23), N3 = hingarJubin(37);
    const S = resolusi;
    tekstur = {};
    // tanah: rumput kering, tanah merah dan daun luruh
    tekstur.tanah = teksturPBR(S, S, (u, v, o) => {
      const besar = N.fbm(u * 4, v * 4, 4, 4), kecil = N2.fbm(u * 32, v * 32, 32, 3), bilah = N3.n2(u * 160, v * 40, 160);
      const tanahT = sstep(0.42, 0.62, besar + (kecil - 0.5) * 0.3);
      let r = campur(0.20, 0.30, tanahT), g = campur(0.22, 0.20, tanahT), b = campur(0.10, 0.13, tanahT);
      const rumput = (1 - tanahT) * (0.6 + bilah * 0.6);
      r += (kecil - 0.5) * 0.08; g += (kecil - 0.5) * 0.09 + rumput * 0.05; b += (kecil - 0.5) * 0.04;
      const daun = N3.n2(u * 90, v * 90, 90); if (daun > 0.78) { r = 0.28; g = 0.18; b = 0.08; }
      o.r = r; o.g = g; o.b = b; o.h = besar * 0.4 + kecil * 0.4 + bilah * 0.2 * (1 - tanahT) + (daun > 0.78 ? 0.15 : 0);
    }, 4.5);
    // papan dinding: papan menegak dengan ira, celah dan paku
    tekstur.papan = teksturPBR(S / 2, S / 2, (u, v, o) => {
      const lebar = 1 / 8, p = Math.floor(u / lebar), lu = (u % lebar) / lebar;
      const warnaP = [0.42, 0.36, 0.46, 0.39, 0.44, 0.35, 0.41, 0.38][p % 8];
      const ira = Math.sin((lu * 7 + N.n2(u * 8, v * 12, 8) * 2.5 + p * 3.1) * 3.14) * 0.5 + 0.5;
      const lusuh = N2.fbm(u * 8, v * 8, 8, 3);
      const celah = lu < 0.06 || lu > 0.96 ? 1 : 0;
      const paku = (Math.abs(lu - 0.5) < 0.05 && (Math.abs(v * 4 % 1 - 0.1) < 0.012)) ? 1 : 0;
      let k = warnaP * (0.85 + ira * 0.15) * (0.8 + lusuh * 0.35);
      if (celah) k *= 0.25;
      o.r = k * 1.05; o.g = k * 0.78; o.b = k * 0.52;
      if (paku) { o.r = o.g = o.b = 0.12; }
      o.h = celah ? 0.0 : 0.6 + ira * 0.04 + lusuh * 0.08 + paku * 0.3;
    }, 4);
    // zink beralun berkarat
    tekstur.zink = teksturPBR(S / 2, S / 2, (u, v, o) => {
      const alun = Math.sin(u * 3.14159 * 32);
      const karat = sstep(0.55, 0.75, N.fbm(u * 6, v * 6, 6, 4) + (1 - v) * 0.15);
      const coreng = N2.n2(u * 64, v * 4, 64);
      const terang = 0.42 + alun * 0.08 + coreng * 0.05;
      o.r = campur(terang, 0.38, karat); o.g = campur(terang * 1.01, 0.2, karat); o.b = campur(terang * 1.03, 0.1, karat);
      o.h = alun * 0.5 + 0.5 - karat * 0.05;
    }, 1.6);
    // atap nipah
    tekstur.atap = teksturPBR(S / 2, S / 2, (u, v, o) => {
      const helai = N.n2(u * 120, v * 6, 120), lapis = (v * 8) % 1;
      const k = (0.34 + helai * 0.18) * (0.6 + lapis * 0.4) * (0.85 + N2.fbm(u * 6, v * 6, 6, 3) * 0.3);
      o.r = k * 1.1; o.g = k * 0.9; o.b = k * 0.55;
      o.h = helai * 0.6 + lapis * 0.4;
    }, 5);
    // karung guni
    tekstur.karung = teksturPBR(S / 2, S / 2, (u, v, o) => {
      const tenun = ((Math.sin(u * 3.14 * 72) * 0.5 + 0.5) * (Math.sin(v * 3.14 * 72) * 0.5 + 0.5)) * 0.35 + N3.n2(u * 24, v * 24, 24) * 0.4;
      const kotor = N.fbm(u * 4, v * 4, 4, 3);
      const kelim = Math.abs(v - 0.5) < 0.02 ? 1 : 0;
      const k = (0.5 + tenun * 0.12) * (0.75 + kotor * 0.4) * (kelim ? 0.7 : 1);
      o.r = k * 1.0; o.g = k * 0.88; o.b = k * 0.64;
      o.h = tenun * 0.3 + kotor * 0.5 - kelim * 0.3;
    }, 5);
    // kulit kayu (retak menegak)
    tekstur.kulit = teksturPBR(S / 4, S / 2, (u, v, o) => {
      const retak = N.fbm(u * 12, v * 2, 12, 4);
      const alur = sstep(0.35, 0.55, retak);
      const k = 0.13 + alur * 0.12 + N2.n2(u * 40, v * 40, 40) * 0.04;
      o.r = k * 1.0; o.g = k * 0.82; o.b = k * 0.62;
      o.h = alur;
    }, 6);
    tekstur.laterit = teksturPBR(S / 2, S / 2, (u, v, o) => {
      const a = N.fbm(u * 8, v * 8, 8, 4), batu = N2.n2(u * 48, v * 48, 48) > 0.8 ? 1 : 0;
      const k = 0.32 + a * 0.15;
      o.r = k * 1.15 + batu * 0.08; o.g = k * 0.7 + batu * 0.06; o.b = k * 0.45 + batu * 0.05;
      o.h = a * 0.6 + batu * 0.3;
    }, 4);
    // kain pakaian (kelabu cerah, diwarnakan oleh warna bahan)
    tekstur.kain = teksturPBR(S / 2, S / 2, (u, v, o) => {
      const tenun = (Math.sin(u * 3.14 * 96) + Math.sin(v * 3.14 * 96)) * 0.25 + 0.5;
      const kedut = N.fbm(u * 4, v * 6, 4, 4);
      const k = 0.82 + tenun * 0.025 + (kedut - 0.5) * 0.3;
      o.r = o.g = o.b = k; o.h = tenun * 0.08 + kedut * 0.9;
    }, 2.5);
    // kayu senjata (ira halus, bersalut minyak)
    tekstur.kayuSenjata = teksturPBR(S / 2, S / 4, (u, v, o) => {
      const ira = Math.sin((u * 60 + N.n2(u * 8, v * 32, 8) * 5) * 3.14) * 0.5 + 0.5;
      const k = 0.36 + ira * 0.08 + N2.fbm(u * 4, v * 4, 4, 3) * 0.08;
      o.r = k * 1.1; o.g = k * 0.65; o.b = k * 0.38; o.h = ira * 0.5;
    }, 2);
    // daun (kelompok daun beralfa dengan urat)
    tekstur.daun = (function () {
      const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
      g.clearRect(0, 0, S, S);
      const warna = ['#2b4a1f', '#34592a', '#203d19', '#3d6630', '#284522', '#456e32'];
      for (let i = 0; i < 70; i++) {
        const x = S * (0.12 + R() * 0.76), y = S * (0.08 + R() * 0.84), sz = S * (0.06 + R() * 0.07);
        g.save(); g.translate(x, y); g.rotate(R() * 6.28);
        const gr = g.createLinearGradient(-sz * 0.3, 0, sz * 0.3, 0);
        const w = warna[Math.floor(R() * warna.length)];
        gr.addColorStop(0, w); gr.addColorStop(0.5, '#4f7a3a'); gr.addColorStop(1, w);
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, -sz); g.quadraticCurveTo(sz * 0.42, -sz * 0.2, 0, sz); g.quadraticCurveTo(-sz * 0.42, -sz * 0.2, 0, -sz); g.fill();
        g.strokeStyle = 'rgba(200,220,150,0.35)'; g.lineWidth = Math.max(1, S / 512);
        g.beginPath(); g.moveTo(0, -sz * 0.95); g.lineTo(0, sz * 0.95); g.stroke();
        for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(0, k * sz * 0.22); g.lineTo(sz * 0.22 * (k % 2 ? 1 : -1), k * sz * 0.22 - sz * 0.1); g.stroke(); }
        g.restore();
      }
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
    })();
    // rumput (bilah beralfa)
    tekstur.rumput = (function () {
      const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
      g.clearRect(0, 0, 256, 256);
      for (let i = 0; i < 80; i++) {
        const x = 10 + R() * 236, tinggiB = 110 + R() * 140, lentur = (R() - 0.5) * 70, w = 1.6 + R() * 2.2;
        const gr = g.createLinearGradient(0, 256, 0, 256 - tinggiB);
        gr.addColorStop(0, '#34431f'); gr.addColorStop(0.5, ['#4a5e2a', '#5d6b30', '#6b6a34'][i % 3]); gr.addColorStop(1, '#8a8a4a');
        g.fillStyle = gr; g.beginPath(); g.moveTo(x - w, 256); g.quadraticCurveTo(x + lentur * 0.3, 256 - tinggiB * 0.6, x + lentur, 256 - tinggiB); g.quadraticCurveTo(x + lentur * 0.3 + w * 0.3, 256 - tinggiB * 0.6, x + w, 256); g.fill();
      }
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
    })();
    // pelepah kelapa
    tekstur.pelepah = kanvas(256, 64, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.strokeStyle = '#4a5a24'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
      for (let x = 6; x < w - 6; x += 4) {
        const l = 28 * Math.sin((x / w) * 3.1) + 4;
        g.strokeStyle = ['#36521f', '#456628', '#2c461a'][x % 3]; g.lineWidth = 2.2;
        g.beginPath(); g.moveTo(x, h / 2); g.quadraticCurveTo(x + 4, h / 2 - l * 0.6, x + 10, h / 2 - l); g.stroke();
        g.beginPath(); g.moveTo(x, h / 2); g.quadraticCurveTo(x + 4, h / 2 + l * 0.6, x + 10, h / 2 + l); g.stroke();
      }
    }, false);
    tekstur.papanTanda = kanvas(512, 96, (g, w, h) => {
      g.fillStyle = '#e8e2cf'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#1b1b1b'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#1b1b1b'; g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('BALAI POLIS BUKIT KEPONG', w / 2, h / 2 + 2);
      bintik(g, w, h, 200, ['#8a7e66', '#5a5242'], 1, 6, 0.25, R);
    }, false);
    tekstur.cahaya = kanvas(64, 64, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.18)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.04)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }, false);
    tekstur.api = kanvas(64, 128, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h * 0.7, 0, w / 2, h * 0.7, w * 0.5);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(w * 0.5, 0); g.quadraticCurveTo(w, h * 0.6, w * 0.5, h); g.quadraticCurveTo(0, h * 0.6, w * 0.5, 0); g.fill();
    }, false);
    // lidah api untuk zarah titik (segi empat; hujung di bawah kanvas kerana titik diterbalikkan)
    tekstur.lidah = kanvas(64, 64, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h * 0.3, 0, w / 2, h * 0.3, w * 0.42);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.6)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.15)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(w * 0.5, h * 0.98); g.quadraticCurveTo(w * 0.9, h * 0.35, w * 0.5, h * 0.04); g.quadraticCurveTo(w * 0.1, h * 0.35, w * 0.5, h * 0.98); g.fill();
    }, false);
    tekstur.asap = (function () {
      const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const img = g.createImageData(128, 128);
      for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
        const dx = (x - 64) / 64, dy = (y - 64) / 64, r = Math.sqrt(dx * dx + dy * dy);
        const n = N.fbm(x / 32, y / 32, 4, 4);
        const a = Math.max(0, 1 - r) * (0.4 + n * 0.9);
        const i = (y * 128 + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = Math.min(255, a * a * 255);
      }
      g.putImageData(img, 0, 0); return new T.CanvasTexture(c);
    })();
    tekstur.kilat = kanvas(128, 128, (g, w, h) => {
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
    }, false);
    tekstur.kabut = (function () { // hingar berjubin untuk kabus tanah
      const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const img = g.createImageData(256, 256);
      for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
        const n = N2.fbm(x / 64, y / 64, 4, 5); const i = (y * 256 + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = n * 255; img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
    })();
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

  // ---------- bahan PBR ----------
  const semuaPBR = [];
  function bahan(jenis, ulangX, ulangY) {
    const tx = binaTekstur();
    const salin = (t) => { if (!t) return null; const c = t.clone(); c.needsUpdate = true; c.repeat.set(ulangX || 1, ulangY || 1); return c; };
    const pbr = (nama, o) => {
      const t = tx[nama];
      const m = new T.MeshStandardMaterial(Object.assign({ map: salin(t.warna), normalMap: salin(t.normal), roughness: 0.9, metalness: 0 }, o || {}));
      semuaPBR.push(m); return m;
    };
    switch (jenis) {
      case 'papan': return pbr('papan', { roughness: 0.85, normalScale: new T.Vector2(0.6, 0.6) });
      case 'zink': return pbr('zink', { roughness: 0.55, metalness: 0.5, side: T.DoubleSide });
      case 'atap': return pbr('atap', { roughness: 1, side: T.DoubleSide });
      case 'karung': return pbr('karung', { roughness: 1, normalScale: new T.Vector2(1.5, 1.5) });
      case 'kulit': return pbr('kulit', { roughness: 0.95, normalScale: new T.Vector2(1.5, 1.5) });
      case 'laterit': return pbr('laterit', { roughness: 0.95 });
      case 'tanah': return pbr('tanah', { roughness: 0.97, normalScale: new T.Vector2(1.3, 1.3) });
      default: { const m = new T.MeshStandardMaterial({ color: jenis, roughness: 0.85 }); m.color.convertSRGBToLinear(); semuaPBR.push(m); return tandaLinear(m); }
    }
  }
  function setPersekitaran(env, kekuatan) { semuaPBR.forEach(m => { if (env !== undefined) m.envMap = env; m.envMapIntensity = kekuatan; m.needsUpdate = env !== undefined ? true : m.needsUpdate; }); }

  // ---------- angin untuk daun dan rumput ----------
  const uAngin = { value: 0 };
  function pasangAngin(mat, kuat) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uMasa = uAngin;
      sh.vertexShader = 'uniform float uMasa;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
        '#include <begin_vertex>',
        '#ifdef USE_INSTANCING',
        ' vec3 asalI = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);',
        '#else',
        ' vec3 asalI = vec3(0.0);',
        '#endif',
        ' float kuatA = ' + kuat.toFixed(3) + ' * max(position.y, 0.0);',
        ' transformed.x += sin(uMasa*1.7 + asalI.x*0.37 + asalI.z*0.21 + position.y*0.6) * kuatA;',
        ' transformed.z += cos(uMasa*1.3 + asalI.z*0.41 + position.x*0.5) * kuatA * 0.7;'
      ].join('\n'));
    };
  }
  function kemaskini(masa) { uAngin.value = masa; }

  // ---------- langit (kecerunan, awan bergerak, halo bulan) ----------
  function binaLangit(scene) {
    const geo = new T.SphereGeometry(420, 32, 16);
    const mat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { uAtas: { value: new T.Color('#060b16') }, uUfuk: { value: new T.Color('#1a2638') }, uBawah: { value: new T.Color('#05070a') },
        uMasa: { value: 0 }, uAwan: { value: new T.Color('#1c2433') }, uBulanArah: { value: new T.Vector3(-0.42, 0.48, -0.77).normalize() }, uBulanKuat: { value: 1 } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: [
        'uniform vec3 uAtas; uniform vec3 uUfuk; uniform vec3 uBawah; uniform float uMasa; uniform vec3 uAwan; uniform vec3 uBulanArah; uniform float uBulanKuat; varying vec3 vD;',
        'float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }',
        'float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }',
        'float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<4;i++){ s+=n(p)*a; p*=2.03; a*=0.5; } return s; }',
        'void main(){ float y=vD.y;',
        ' vec3 c = y>0.0 ? mix(uUfuk,uAtas,smoothstep(0.0,1.0,pow(clamp(y,0.0,1.0),0.55))) : mix(uUfuk,uBawah,clamp(-y*4.0,0.0,1.0));',
        ' if (y > 0.02) { vec2 p = vD.xz / (y + 0.25) * 3.2 + vec2(uMasa*0.004, uMasa*0.0015); float a = smoothstep(0.48, 0.78, fbm(p)); vec3 aw = uAwan * (1.0 + pow(max(dot(vD, uBulanArah), 0.0), 6.0) * 1.6 * uBulanKuat) + c * 0.25; c = mix(c, aw, a * 0.7 * smoothstep(0.02, 0.25, y)); }',
        ' float b = max(dot(vD, uBulanArah), 0.0); c += vec3(0.55,0.62,0.85) * (pow(b, 60.0)*0.35 + pow(b, 8.0)*0.05) * uBulanKuat;',
        ' gl_FragColor = linearToOutputTexel(vec4(pow(max(c,0.0), vec3(2.2)), 1.0)); }'
      ].join('\n')
    });
    const kubah = new T.Mesh(geo, mat); kubah.renderOrder = -10; scene.add(kubah);
    const R = rawakBenih(3); const n = 1400; const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = R() * 6.283, ph = Math.acos(0.12 + R() * 0.88);
      pos[i * 3] = 400 * Math.sin(ph) * Math.cos(th); pos[i * 3 + 1] = 400 * Math.cos(ph); pos[i * 3 + 2] = 400 * Math.sin(ph) * Math.sin(th);
    }
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(pos, 3));
    const bintang = new T.Points(bg, new T.PointsMaterial({ color: 0xcfd8ff, size: 1.3, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8, depthWrite: false }));
    scene.add(bintang);
    const bulan = new T.Sprite(new T.SpriteMaterial({ map: binaTekstur().cahaya, color: 0xdfe6ff, fog: false, depthWrite: false, transparent: true }));
    bulan.position.set(-140, 160, -260); bulan.scale.set(70, 70, 1); scene.add(bulan);
    const cakera = new T.Mesh(new T.CircleGeometry(7, 32), new T.MeshBasicMaterial({ color: 0xeef2ff, fog: false }));
    cakera.material.color.setRGB(2.4, 2.5, 2.8);
    cakera.position.copy(bulan.position); cakera.lookAt(0, 0, 0); scene.add(cakera);
    return { kubah, mat, bintang, bulan, cakera };
  }

  // ---------- air sungai (ombak berlapis, fresnel, pantulan bulan dan api) ----------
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
        'vec2 ombak(vec2 p, float t){ vec2 g = vec2(0.0);',
        ' g += vec2(cos(p.x*0.31+t*0.7), 0.0)*0.31*0.5; g += vec2(0.13, 0.57)*cos(p.y*0.57-t*1.1+p.x*0.13)*0.5;',
        ' g += vec2(1.7,0.4)*cos(p.x*1.7+p.y*0.4+t*1.9)*0.08; g += vec2(0.3,2.7)*cos(p.y*2.7-t*1.4+p.x*0.3)*0.06;',
        ' g += vec2(4.1,-3.3)*cos(p.x*4.1-p.y*3.3+t*2.6)*0.025; return g; }',
        'void main(){',
        ' vec2 g = ombak(vP.xz, uMasa); vec3 N = normalize(vec3(-g.x, 1.0, -g.y));',
        ' vec3 V = normalize(cameraPosition - vP); float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);',
        ' vec3 c = mix(uWarna, uLangit, 0.15 + fres*0.8);',
        ' vec3 Rf = reflect(-V, N);',
        ' vec3 arahKilau = normalize(vec3(uKilauX - vP.x, 120.0, -220.0 - vP.z));',
        ' float sp = pow(max(dot(Rf, arahKilau), 0.0), 220.0);',
        ' c += uKilau * sp * 3.0;',
        ' vec3 arahApi = normalize(vec3(0.0 - vP.x, 6.0, -21.0 - vP.z));',
        ' c += vec3(1.0,0.42,0.12) * pow(max(dot(Rf, arahApi), 0.0), 40.0) * uApi * 2.5;',
        ' float d = length(vP-cameraPosition);',
        ' float f = 1.0-exp(-uKetumpatan*uKetumpatan*d*d);',
        ' vec3 akhir = mix(c, uKabut, clamp(f,0.0,1.0));',
        ' gl_FragColor = linearToOutputTexel(vec4(pow(max(akhir,0.0), vec3(2.2)),1.0));',
        '}'
      ].join('\n')
    });
    const m = new T.Mesh(geo, mat); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); scene.add(m);
    return { mesh: m, mat };
  }

  // ---------- kelompok daun (kanopi) ----------
  function geoKanopi(seed, bil, jejari, saizMin, saizMax, pipih) {
    const R = rawakBenih(seed);
    const pos = [], nor = [], uv = [], idx = [];
    const v = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(), sudut = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < bil; i++) {
      // titik dalam elipsoid
      let x, y, z; do { x = R() * 2 - 1; y = R() * 2 - 1; z = R() * 2 - 1; } while (x * x + y * y + z * z > 1);
      const c = new T.Vector3(x * jejari, y * jejari * pipih, z * jejari);
      const s = saizMin + R() * (saizMax - saizMin);
      e.set((R() - 0.5) * 1.6, R() * 6.28, (R() - 0.5) * 1.6); q.setFromEuler(e);
      const n0 = c.clone().normalize(); if (n0.lengthSq() < 0.01) n0.set(0, 1, 0);
      const asas = pos.length / 3;
      sudut.forEach(([a, b], k) => {
        v.set(a * s * 0.5, b * s * 0.5, 0).applyQuaternion(q).add(c);
        pos.push(v.x, v.y, v.z);
        const nn = n0.clone().multiplyScalar(0.7).add(new T.Vector3(0, 0.6, 0)).normalize();
        nor.push(nn.x, nn.y, nn.z);
        uv.push((a + 1) / 2, (b + 1) / 2);
      });
      idx.push(asas, asas + 1, asas + 2, asas, asas + 2, asas + 3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }

  let matDaunKongsi = null;
  function matDaun() {
    if (matDaunKongsi) return matDaunKongsi;
    matDaunKongsi = new T.MeshStandardMaterial({ map: binaTekstur().daun, alphaTest: 0.45, side: T.DoubleSide, roughness: 0.75, metalness: 0 });
    pasangAngin(matDaunKongsi, 0.05);
    semuaPBR.push(matDaunKongsi);
    return matDaunKongsi;
  }

  // pokok berinstans: batang bertekstur + kanopi kad daun
  function binaPokok(scene, senarai, jenis, bayang) {
    const n = senarai.length; if (!n) return null;
    const getah = jenis === 'getah';
    const geoBatang = getah ? new T.CylinderGeometry(0.12, 0.2, 7.5, 8, 4) : new T.CylinderGeometry(0.32, 0.75, 17, 9, 5);
    geoBatang.translate(0, getah ? 3.75 : 8.5, 0);
    // bengkokkan batang sedikit
    const pb = geoBatang.attributes.position;
    for (let i = 0; i < pb.count; i++) { const y = pb.getY(i); pb.setX(i, pb.getX(i) + Math.sin(y * 0.35) * (getah ? 0.12 : 0.25)); }
    geoBatang.computeVertexNormals();
    const matBatang = bahan('kulit', 1, getah ? 3 : 4);
    matBatang.color.set(getah ? 0xb0a898 : 0x8a8274).convertSRGBToLinear();
    const batang = new T.InstancedMesh(geoBatang, matBatang, n);
    const kelompok = getah ? 3 : 4;
    const geoK = getah ? geoKanopi(17, 26, 1.7, 1.3, 2.2, 0.55) : geoKanopi(29, 34, 3.6, 2.4, 3.8, 0.5);
    const daun = new T.InstancedMesh(geoK, matDaun(), n * kelompok);
    const R = rawakBenih(getah ? 11 : 23);
    const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), e = new T.Euler(), w = new T.Color();
    let k = 0;
    senarai.forEach((t, i) => {
      e.set((R() - 0.5) * 0.1, R() * 6.28, (R() - 0.5) * 0.1); q.setFromEuler(e);
      s.set(t.s, t.s * (0.85 + R() * 0.3), t.s); p.set(t.x, t.y || 0, t.z);
      m.compose(p, q, s); batang.setMatrixAt(i, m);
      const tinggi = (getah ? 7.0 : 15.5) * s.y + (t.y || 0);
      for (let j = 0; j < kelompok; j++) {
        const r = t.s * (0.8 + R() * 0.5);
        const sebar = getah ? 1.1 : 3.0;
        p.set(t.x + (R() - 0.5) * sebar * 2, tinggi + (R() - 0.4) * sebar, t.z + (R() - 0.5) * sebar * 2);
        s.set(r, r, r); e.set(0, R() * 6.28, 0); q.setFromEuler(e);
        m.compose(p, q, s); daun.setMatrixAt(k, m);
        w.setHSL(0.24 + R() * 0.06, 0.3 + R() * 0.2, 0.32 + R() * 0.2); daun.setColorAt(k, w);
        k++;
      }
    });
    batang.instanceMatrix.needsUpdate = true; daun.instanceMatrix.needsUpdate = true; if (daun.instanceColor) daun.instanceColor.needsUpdate = true;
    if (bayang) { batang.castShadow = true; batang.receiveShadow = true; }
    scene.add(batang); scene.add(daun);
    return { batang, daun };
  }

  // semak dan paku-pakis
  function binaSemak(scene, senarai) {
    const n = senarai.length; if (!n) return;
    const geo = geoKanopi(41, 9, 0.9, 0.9, 1.4, 0.55); geo.translate(0, 0.55, 0);
    const im = new T.InstancedMesh(geo, matDaun(), n);
    const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), e = new T.Euler(), w = new T.Color();
    const R = rawakBenih(91);
    senarai.forEach((t, i) => {
      e.set(0, t.r, 0); q.setFromEuler(e); s.set(t.s, t.s, t.s); p.set(t.x, 0, t.z);
      m.compose(p, q, s); im.setMatrixAt(i, m);
      w.setHSL(0.22 + R() * 0.08, 0.35, 0.28 + R() * 0.18); im.setColorAt(i, w);
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    scene.add(im);
  }

  // rumput berinstans yang bergoyang ditiup angin
  function binaRumput(scene, bil, terima, R) {
    if (!bil) return null;
    const lebar = 0.9, tinggi = 0.55;
    const pos = [], uv = [], nor = [], idx = [];
    for (let k = 0; k < 3; k++) {
      const a = k * Math.PI / 3, cx = Math.cos(a) * lebar / 2, cz = Math.sin(a) * lebar / 2, b = pos.length / 3;
      pos.push(-cx, 0, -cz, cx, 0, cz, cx, tinggi, cz, -cx, tinggi, -cz);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      for (let j = 0; j < 4; j++) nor.push(0, 1, 0);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3, b, b + 2, b + 1, b, b + 3, b + 2);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    const mat = new T.MeshStandardMaterial({ map: binaTekstur().rumput, alphaTest: 0.5, side: T.FrontSide, roughness: 0.9 });
    pasangAngin(mat, 0.12); semuaPBR.push(mat);
    const im = new T.InstancedMesh(g, mat, bil);
    const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), e = new T.Euler(), w = new T.Color();
    let i = 0, cubaan = 0;
    while (i < bil && cubaan < bil * 6) {
      cubaan++;
      const x = (R() - 0.5) * 96, z = -33.5 + R() * 80;
      if (!terima(x, z)) continue;
      e.set(0, R() * 6.28, 0); q.setFromEuler(e); const sk = 0.6 + R() * 0.8; s.set(sk, sk * (0.7 + R() * 0.6), sk); p.set(x, 0, z);
      m.compose(p, q, s); im.setMatrixAt(i, m);
      w.setHSL(0.16 + R() * 0.07, 0.35 + R() * 0.2, 0.35 + R() * 0.25); im.setColorAt(i, w);
      i++;
    }
    im.count = i;
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    scene.add(im);
    return im;
  }

  // kabus rendah di atas tanah (lapisan hingar yang bergerak perlahan)
  function binaKabusTanah(scene, kawasan) {
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uPeta: { value: binaTekstur().kabut }, uMasa: { value: 0 }, uWarna: { value: new T.Color('#8a99b4') }, uKuat: { value: 0.35 } },
      vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: [
        'uniform sampler2D uPeta; uniform float uMasa; uniform vec3 uWarna; uniform float uKuat; varying vec2 vUv; varying vec3 vP;',
        'void main(){ float a = texture2D(uPeta, vP.xz*0.018 + vec2(uMasa*0.006, uMasa*0.002)).r;',
        ' float b = texture2D(uPeta, vP.xz*0.041 - vec2(uMasa*0.004, -uMasa*0.003)).r;',
        ' float k = smoothstep(0.35, 0.85, a*0.6 + b*0.5) * uKuat;',
        ' float tepi = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x) * smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.85, vUv.y);',
        ' float dekat = smoothstep(4.0, 16.0, length(vP.xz - cameraPosition.xz));',
        ' gl_FragColor = linearToOutputTexel(vec4(pow(uWarna, vec3(2.2)), k * tepi * dekat)); }'
      ].join('\n')
    });
    const lapisan = [];
    [0.22].forEach((y, i) => {
      const p = new T.Mesh(new T.PlaneGeometry(kawasan.w, kawasan.d), mat);
      p.rotation.x = -Math.PI / 2; p.position.set(kawasan.x, y, kawasan.z); p.renderOrder = 5; scene.add(p); lapisan.push(p);
    });
    return { mat, lapisan };
  }

  function binaKelapa(scene, x, z, R) {
    const g = new T.Group();
    const segmen = 9; let px = 0, py = 0; const cond = (R() - 0.5) * 0.25;
    const matB = bahan('kulit', 1, 2);
    for (let i = 0; i < segmen; i++) {
      const seg = new T.Mesh(new T.CylinderGeometry(0.16, 0.2, 1.1, 8), matB);
      seg.position.set(px, py + 0.55, 0); seg.rotation.z = -cond * i * 0.4; g.add(seg);
      px += Math.sin(cond * i * 0.4) * 1.1; py += 1.08;
    }
    const matP = new T.MeshStandardMaterial({ map: binaTekstur().pelepah, alphaTest: 0.4, side: T.DoubleSide, roughness: 0.8 });
    pasangAngin(matP, 0.04); semuaPBR.push(matP);
    for (let i = 0; i < 12; i++) {
      const geoP = new T.PlaneGeometry(4.4, 1.2, 6, 1);
      const pp = geoP.attributes.position;
      for (let k = 0; k < pp.count; k++) { const xx = pp.getX(k) + 2.2; pp.setX(k, xx); pp.setZ(k, -Math.pow(xx / 4.4, 2) * 1.2); }
      geoP.computeVertexNormals();
      const p = new T.Mesh(geoP, matP);
      p.position.set(px, py, 0);
      p.rotation.set(-Math.PI / 2 + (R() - 0.5) * 0.3, (i / 12) * 6.283 + R() * 0.3, -0.15 - R() * 0.35, 'YZX');
      g.add(p);
    }
    g.position.set(x, 0, z); g.rotation.y = R() * 6.28; scene.add(g);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }

  // ---------- bangunan ----------
  // rumah papan atas tiang, dengan bumbung. Pulangkan kotak pelanggaran.
  function binaRumah(scene, o) {
    // o: {x,z,w,d,tinggiLantai,tinggiDinding,bumbung:'zink'|'atap', serambi:boolean, tanda:boolean, bayang, cahayaDalam, pintu}
    const g = new T.Group();
    const fl = o.tinggiLantai, dw = o.tinggiDinding;
    const atap = o.bumbung === 'atap';
    const mPapan = bahan('papan', o.w / 2.5, dw / 2.5);
    const mPapanSisi = bahan('papan', o.d / 2.5, dw / 2.5);
    const mTiang = bahan('#3b2b1c');
    const mRangka = bahan('#2c2015');
    const mDaun = bahan('#4a3624');
    const mBatu = bahan('#77736a');
    const tambah = (geo, mat, x, y, z, rx, ry, rz, induk) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0); (induk || g).add(m); return m; };
    // tiang bulat di atas alas batu
    const nx = Math.max(3, Math.round(o.w / 3.5)), nz = Math.max(2, Math.round(o.d / 3));
    for (let ix = 0; ix <= nx; ix++) for (let iz = 0; iz <= nz; iz++) {
      const x = -o.w / 2 + ix * o.w / nx, z = -o.d / 2 + iz * o.d / nz;
      tambah(new T.CylinderGeometry(0.11, 0.13, fl, 8), mTiang, x, fl / 2, z);
      tambah(new T.BoxGeometry(0.36, 0.16, 0.36), mBatu, x, 0.08, z);
    }
    // rasuk lantai keliling dan gelegar
    [[o.w + 0.3, 0.22, 0.16, 0, o.d / 2], [o.w + 0.3, 0.22, 0.16, 0, -o.d / 2], [0.16, 0.22, o.d + 0.3, o.w / 2, 0], [0.16, 0.22, o.d + 0.3, -o.w / 2, 0]]
      .forEach(([a, b, c, x, z]) => tambah(new T.BoxGeometry(a, b, c), mRangka, x, fl - 0.12, z));
    for (let i = 1; i < nx; i++) tambah(new T.BoxGeometry(0.12, 0.16, o.d), mRangka, -o.w / 2 + i * o.w / nx, fl - 0.1, 0);
    // lantai
    tambah(new T.BoxGeometry(o.w + 0.24, 0.1, o.d + 0.24), bahan('papan', o.w / 2, o.d / 2), 0, fl + 0.05, 0);

    // dinding dengan bukaan tingkap (dan pintu) — hadapan +z
    function dinding(panjang, mat, arah, offset, pintu) {
      const seg = new T.Group();
      const n = Math.max(1, Math.floor(panjang / 3));
      const lebarT = 0.9, tinggiT = 0.9, bawahT = 0.9;
      const bukaan = [];
      for (let i = 0; i < n; i++) bukaan.push({ x: -panjang / 2 + panjang / n * (i + 0.5), w: lebarT, b: bawahT, t: tinggiT, jenis: 'tingkap' });
      if (pintu) {
        const lp = 1.0, tp = Math.min(2.05, dw - 0.35);
        const dekat = bukaan.reduce((a, c) => Math.abs(c.x) < Math.abs(a.x) ? c : a, bukaan[0]);
        if (Math.abs(dekat.x) < lp / 2 + lebarT / 2 + 0.25) bukaan.splice(bukaan.indexOf(dekat), 1);
        bukaan.push({ x: 0, w: lp, b: 0, t: tp, jenis: 'pintu' });
      }
      bukaan.sort((a, c) => a.x - c.x);
      const tebal = 0.1;
      let kiri = -panjang / 2;
      const kepingan = (x0, x1, y0, y1) => { if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return; tambah(new T.BoxGeometry(x1 - x0, y1 - y0, tebal), mat, (x0 + x1) / 2, (y0 + y1) / 2, 0, 0, 0, 0, seg); };
      bukaan.forEach(b => {
        const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2;
        kepingan(kiri, x0, 0, dw);
        kepingan(x0, x1, 0, b.b);
        kepingan(x0, x1, b.b + b.t, dw);
        kiri = x1;
        // bingkai (jenang)
        tambah(new T.BoxGeometry(b.w + 0.16, 0.08, 0.16), mRangka, b.x, b.b + b.t + 0.04, 0.02, 0, 0, 0, seg);
        if (b.b > 0) tambah(new T.BoxGeometry(b.w + 0.2, 0.07, 0.2), mRangka, b.x, b.b - 0.035, 0.04, 0, 0, 0, seg);
        [-1, 1].forEach(s => tambah(new T.BoxGeometry(0.07, b.t, 0.15), mRangka, b.x + s * (b.w / 2 + 0.035), b.b + b.t / 2, 0.02, 0, 0, 0, seg));
        // cahaya dari dalam
        const kaca = new T.Mesh(new T.PlaneGeometry(b.w, b.t), new T.MeshBasicMaterial({ color: o.cahayaDalam || 0x1a120a }));
        kaca.position.set(b.x, b.b + b.t / 2, -0.07); kaca.rotation.y = Math.PI; kaca.userData.kaca = true; seg.add(kaca);
        const kaca2 = kaca.clone(); kaca2.rotation.set(0, 0, 0); kaca2.position.z = -0.06; seg.add(kaca2);
        if (b.jenis === 'tingkap') {
          // jeriji kayu dan daun tingkap terbuka
          for (let k = 1; k <= 4; k++) tambah(new T.CylinderGeometry(0.018, 0.018, b.t, 6), mRangka, b.x - b.w / 2 + k * b.w / 5, b.b + b.t / 2, 0.0, 0, 0, 0, seg);
          [-1, 1].forEach(s => {
            const engsel = new T.Group(); engsel.position.set(b.x + s * (b.w / 2 + 0.07), b.b + b.t / 2, 0.08); engsel.rotation.y = s * 1.15; seg.add(engsel);
            tambah(new T.BoxGeometry(b.w / 2, b.t - 0.04, 0.04), mDaun, -s * b.w / 4, 0, 0, 0, 0, 0, engsel);
            tambah(new T.BoxGeometry(b.w / 2 - 0.1, 0.03, 0.05), mRangka, -s * b.w / 4, b.t / 4, 0.01, 0, 0, 0, engsel);
            tambah(new T.BoxGeometry(b.w / 2 - 0.1, 0.03, 0.05), mRangka, -s * b.w / 4, -b.t / 4, 0.01, 0, 0, 0, engsel);
          });
        } else {
          // daun pintu separuh terbuka (ke dalam)
          const engsel = new T.Group(); engsel.position.set(b.x - b.w / 2 + 0.02, b.t / 2, -0.02); engsel.rotation.y = 1.0; seg.add(engsel);
          tambah(new T.BoxGeometry(b.w - 0.04, b.t - 0.03, 0.05), mDaun, (b.w - 0.04) / 2, 0, 0, 0, 0, 0, engsel);
          [0.3, -0.3].forEach(y => tambah(new T.BoxGeometry(b.w - 0.14, 0.05, 0.06), mRangka, (b.w - 0.04) / 2, y * b.t, 0.01, 0, 0, 0, engsel));
          tambah(new T.BoxGeometry(b.w + 0.1, 0.06, 0.25), mRangka, b.x, 0.03, 0.05, 0, 0, 0, seg); // ambang
        }
      });
      kepingan(kiri, panjang / 2, 0, dw);
      // rangka: alang atas, tiang sudut, kayu tengah
      tambah(new T.BoxGeometry(panjang + 0.2, 0.14, 0.16), mRangka, 0, dw - 0.07, 0.01, 0, 0, 0, seg);
      tambah(new T.BoxGeometry(panjang + 0.2, 0.12, 0.15), mRangka, 0, 0.06, 0.01, 0, 0, 0, seg);
      [-1, 1].forEach(s => tambah(new T.BoxGeometry(0.16, dw, 0.17), mRangka, s * panjang / 2, dw / 2, 0.01, 0, 0, 0, seg));
      seg.rotation.y = arah; seg.position.copy(offset); seg.position.y = fl + 0.1;
      g.add(seg);
      return seg;
    }
    const adaPintu = o.pintu !== false;
    dinding(o.w, mPapan, 0, new T.Vector3(0, 0, o.d / 2), adaPintu);
    dinding(o.w, mPapan, Math.PI, new T.Vector3(0, 0, -o.d / 2), false);
    dinding(o.d, mPapanSisi, Math.PI / 2, new T.Vector3(o.w / 2, 0, 0), false);
    dinding(o.d, mPapanSisi, -Math.PI / 2, new T.Vector3(-o.w / 2, 0, 0), false);
    // ruang dalam gelap (supaya tak nampak tembus)
    const dalam = new T.Mesh(new T.BoxGeometry(o.w - 0.2, dw, o.d - 0.2), new T.MeshBasicMaterial({ color: 0x0b0805 }));
    dalam.position.y = fl + 0.1 + dw / 2; dalam.scale.set(0.98, 0.98, 0.98); g.add(dalam);

    // bumbung pelana dengan ketebalan, rabung, papan cantik dan kasau
    const tinggiB = atap ? 2.6 : 1.8;
    const lebih = atap ? 1.1 : 0.8;
    const lebarB = Math.sqrt(Math.pow(o.d / 2 + lebih, 2) + tinggiB * tinggiB);
    const sudut = Math.atan2(tinggiB, o.d / 2 + lebih);
    const tebalB = atap ? 0.22 : 0.05;
    const mB = bahan(o.bumbung, atap ? 3 : (o.w + 2) / 2.2, atap ? 2 : 1);
    const asasB = fl + 0.1 + dw;
    [1, -1].forEach(sisi => {
      const b = new T.Mesh(new T.BoxGeometry(o.w + lebih * 2, lebarB, tebalB), mB);
      b.rotateX(-Math.PI / 2);
      b.rotateX(sisi * sudut);
      b.position.set(0, asasB + tinggiB / 2 + tebalB / 2, sisi * (o.d / 2 + lebih) / 2);
      g.add(b);
      // papan cucur (fascia) di hujung bawah
      const cz = sisi * (o.d / 2 + lebih), cy = asasB - 0.02;
      tambah(new T.BoxGeometry(o.w + lebih * 2 + 0.1, 0.2, 0.05), mRangka, 0, cy, cz);
      // kasau di bawah cucur
      if (!atap) for (let i = 0; i <= Math.round(o.w / 1.2); i++) {
        const k = tambah(new T.BoxGeometry(0.06, 0.08, lebih + 0.2), mRangka, -o.w / 2 + i * o.w / Math.round(o.w / 1.2), cy + 0.02 + Math.tan(sudut) * (lebih + 0.2) / 2 * 0.98, sisi * (o.d / 2 + (lebih + 0.2) / 2 - 0.1));
        k.rotation.x = sisi * sudut;
      }
      // papan pemeleh (bargeboard) di kedua-dua hujung pelana
      [-1, 1].forEach(hx => {
        const p = tambah(new T.BoxGeometry(0.06, 0.26, lebarB + 0.1), mRangka, hx * (o.w / 2 + lebih + 0.03), asasB + tinggiB / 2 + 0.02, sisi * (o.d / 2 + lebih) / 2);
        p.rotation.x = -sisi * (Math.PI / 2 - sudut) + sisi * Math.PI / 2;
      });
    });
    // rabung
    if (atap) tambah(new T.CylinderGeometry(0.16, 0.16, o.w + lebih * 2 + 0.1, 10), bahan('#4a3a22'), 0, asasB + tinggiB + 0.08, 0, 0, 0, Math.PI / 2);
    else { const r = tambah(new T.BoxGeometry(o.w + lebih * 2 + 0.05, 0.2, 0.2), mB, 0, asasB + tinggiB + 0.03, 0); r.rotation.x = Math.PI / 4; }
    // dinding pelana: papan menegak + tebar layar berjejari untuk atap nipah
    const tri = new T.Shape(); tri.moveTo(-o.d / 2, 0); tri.lineTo(o.d / 2, 0); tri.lineTo(0, tinggiB); tri.lineTo(-o.d / 2, 0);
    const geoTri = new T.ShapeGeometry(tri);
    const mTri = mPapanSisi.clone(); mTri.side = T.DoubleSide;
    [1, -1].forEach(sisi => {
      const m = new T.Mesh(geoTri, mTri); m.rotation.y = Math.PI / 2;
      m.position.set(sisi * o.w / 2, asasB, 0); g.add(m);
      const bil = Math.floor(o.d / 0.28);
      for (let i = 1; i < bil; i++) {
        const z = -o.d / 2 + i * o.d / bil, h = tinggiB * (1 - Math.abs(z) / (o.d / 2)) - 0.05;
        if (h > 0.1) tambah(new T.BoxGeometry(0.04, h, 0.05), mRangka, sisi * (o.w / 2 + 0.03), asasB + h / 2, z);
      }
      if (atap) { // jejala bertingkat di puncak tebar layar
        for (let r = 0; r < 3; r++) tambah(new T.BoxGeometry(0.05, 0.06, o.d * (0.5 - r * 0.14)), mRangka, sisi * (o.w / 2 + 0.06), asasB + tinggiB * (0.42 + r * 0.16), 0);
      }
    });
    // serambi depan
    if (o.serambi) {
      const sd = 2.0;
      tambah(new T.BoxGeometry(o.w, 0.12, sd), bahan('papan', o.w / 2, 1), 0, fl + 0.04, o.d / 2 + sd / 2);
      tambah(new T.BoxGeometry(o.w, 0.2, 0.14), mRangka, 0, fl - 0.12, o.d / 2 + sd - 0.07);
      for (let i = 0; i <= 4; i++) {
        const x = -o.w / 2 + i * o.w / 4;
        tambah(new T.CylinderGeometry(0.08, 0.09, fl + dw + 0.4, 8), mTiang, x, (fl + dw + 0.4) / 2, o.d / 2 + sd - 0.1);
        tambah(new T.BoxGeometry(0.3, 0.14, 0.3), mBatu, x, 0.07, o.d / 2 + sd - 0.1);
        tambah(new T.BoxGeometry(0.1, 0.1, 0.5), mRangka, x, fl + dw + 0.25, o.d / 2 + sd - 0.25, 0, 0, 0); // sokongan
      }
      tambah(new T.BoxGeometry(o.w, 0.07, 0.12), mRangka, 0, fl + 0.95, o.d / 2 + sd - 0.1);
      tambah(new T.BoxGeometry(o.w, 0.05, 0.08), mRangka, 0, fl + 0.18, o.d / 2 + sd - 0.1);
      const bilJ = Math.round(o.w / 0.22);
      for (let i = 0; i <= bilJ; i++) {
        const x = -o.w / 2 + 0.1 + i * (o.w - 0.2) / bilJ;
        if (Math.abs(x) > 0.8) { tambah(new T.CylinderGeometry(0.022, 0.022, 0.75, 6), mRangka, x, fl + 0.57, o.d / 2 + sd - 0.1); tambah(new T.SphereGeometry(0.035, 6, 4), mRangka, x, fl + 0.57, o.d / 2 + sd - 0.1); }
      }
      const atapS = new T.Mesh(new T.BoxGeometry(o.w + 0.6, sd + 0.6, tebalB), mB);
      atapS.rotateX(-Math.PI / 2); atapS.rotateX(-0.25); atapS.position.set(0, fl + dw + 0.25, o.d / 2 + sd / 2); g.add(atapS);
      tambah(new T.BoxGeometry(o.w + 0.7, 0.16, 0.05), mRangka, 0, fl + dw + 0.02, o.d / 2 + sd + 0.29);
      // tangga dengan rasuk sisi
      for (let i = 0; i < 4; i++) tambah(new T.BoxGeometry(1.4, 0.07, 0.34), bahan('papan', 1, 0.3), 0, fl - (i + 1) * fl / 5, o.d / 2 + sd + 0.2 + i * 0.3);
      [-1, 1].forEach(s => { const r = tambah(new T.BoxGeometry(0.08, 0.22, 1.6), mRangka, s * 0.74, fl * 0.45, o.d / 2 + sd + 0.65); r.rotation.x = Math.atan2(fl, 1.5) * 0.95; });
    } else if (adaPintu) {
      // pelantar kecil dan tangga kampung di hadapan pintu
      const pd = 1.0;
      tambah(new T.BoxGeometry(1.8, 0.1, pd), bahan('papan', 1, 0.5), 0, fl + 0.02, o.d / 2 + pd / 2);
      [-0.85, 0.85].forEach(x => tambah(new T.CylinderGeometry(0.07, 0.08, fl, 6), mTiang, x, fl / 2, o.d / 2 + pd - 0.06));
      const n = Math.max(3, Math.round(fl / 0.28));
      for (let i = 0; i < n; i++) tambah(new T.BoxGeometry(1.0, 0.06, 0.26), bahan('papan', 0.6, 0.3), 0, fl - (i + 1) * fl / (n + 1), o.d / 2 + pd + 0.15 + i * 0.26);
      [-1, 1].forEach(s => {
        const r = tambah(new T.BoxGeometry(0.07, 0.18, n * 0.27 + 0.3), mRangka, s * 0.53, fl * 0.47, o.d / 2 + pd + n * 0.13); r.rotation.x = Math.atan2(fl, n * 0.26) * 0.95;
        const pg = tambah(new T.BoxGeometry(0.05, 0.05, n * 0.27 + 0.4), mRangka, s * 0.53, fl * 0.47 + 0.85, o.d / 2 + pd + n * 0.13); pg.rotation.x = Math.atan2(fl, n * 0.26) * 0.95;
        tambah(new T.CylinderGeometry(0.025, 0.025, 0.85, 6), mRangka, s * 0.53, 0.42 + 0.05, o.d / 2 + pd + n * 0.26 + 0.1);
      });
      // tempayan air di kaki tangga
      const tp = new T.LatheGeometry([[0, 0], [0.18, 0.02], [0.27, 0.22], [0.25, 0.45], [0.17, 0.56], [0.16, 0.6]].map(p => new T.Vector2(p[0], p[1])), 14);
      tambah(tp, bahan('#6b4a2e'), 1.0, 0, o.d / 2 + pd + n * 0.26 - 0.1);
    }
    // timbunan kayu api di bawah rumah kampung
    if (atap && fl > 1.2) for (let i = 0; i < 9; i++) tambah(new T.CylinderGeometry(0.06, 0.06, 1.1, 6), bahan('#5a4128'), -o.w / 4 + (i % 3) * 0.14, 0.07 + Math.floor(i / 3) * 0.12, -o.d / 4, 0, 0, Math.PI / 2);
    if (o.tanda) {
      const t = new T.Mesh(new T.PlaneGeometry(4.2, 0.8), new T.MeshLambertMaterial({ map: binaTekstur().papanTanda }));
      t.position.set(0, fl + dw + 0.05, o.d / 2 + (o.serambi ? 2.05 : 0.08)); g.add(t);
      tambah(new T.BoxGeometry(4.35, 0.92, 0.04), mRangka, 0, fl + dw + 0.05, o.d / 2 + (o.serambi ? 2.0 : 0.03));
      g.userData.tanda = t;
    }
    // gabungkan kepingan statik ikut bahan untuk prestasi
    g.updateMatrixWorld(true);
    const ikut = new Map(), buang = [];
    g.traverse(m => {
      if (!m.isMesh || m === g.userData.tanda || m.userData.kaca || m.material.isMeshBasicMaterial) return;
      const geoB = m.geometry.clone(); geoB.applyMatrix4(m.matrixWorld);
      if (!ikut.has(m.material)) ikut.set(m.material, []); ikut.get(m.material).push(geoB); buang.push(m);
    });
    buang.forEach(m => m.parent.remove(m));
    ikut.forEach((gs, mat) => { const m = new T.Mesh(gabungGeo(gs), mat); g.add(m); });
    g.traverse(m => { if (m.isMesh) { m.receiveShadow = !!o.bayang; if (o.bayang && !m.material.isMeshBasicMaterial) m.castShadow = true; } });
    g.position.set(o.x, 0, o.z); if (o.putar) g.rotation.y = o.putar;
    scene.add(g);
    const tepiZ = o.d / 2 + (o.serambi ? 2.6 : 0.3);
    const kotak = { x0: o.x - o.w / 2 - 0.3, x1: o.x + o.w / 2 + 0.3, y0: 0, y1: fl + dw + tinggiB, z0: o.z - o.d / 2 - 0.3, z1: o.z + tepiZ };
    // orang tidak boleh masuk ke bawah rumah atau ke serambi, tetapi peluru dan pandangan hanya dihentikan oleh dinding dan lantai yang kelihatan
    kotak.peluru = [{ x0: o.x - o.w / 2 - 0.08, x1: o.x + o.w / 2 + 0.08, y0: fl - 0.22, y1: kotak.y1, z0: o.z - o.d / 2 - 0.08, z1: o.z + o.d / 2 + 0.08 }];
    if (o.serambi) kotak.peluru.push({ x0: o.x - o.w / 2, x1: o.x + o.w / 2, y0: fl - 0.22, y1: fl + 0.1, z0: o.z + o.d / 2, z1: o.z + o.d / 2 + 2 });
    return {
      group: g, kotak,
      tinggiBumbung: fl + dw + tinggiB
    };
  }

  // sampan / perahu kayu dengan badan melengkung, papan duduk dan dayung
  function binaSampan(scene, x, y, z, putar, panjang) {
    const L = panjang || 5, s = new T.Group();
    const segP = 24, segK = 10, pos = [], idx = [], uv = [];
    for (let i = 0; i <= segP; i++) {
      const t = i / segP * 2 - 1;
      const lebar = 0.55 * Math.pow(Math.max(0, 1 - t * t), 0.55), dalam = 0.36 * (1 - Math.pow(Math.abs(t), 4) * 0.6), naik = 0.18 * Math.pow(Math.abs(t), 3);
      for (let j = 0; j <= segK; j++) {
        const a = Math.PI * (j / segK);
        pos.push(Math.cos(a) * lebar, naik - Math.sin(a) * dalam + 0.36, t * L / 2);
        uv.push(j / segK, i / segP * 4);
      }
    }
    for (let i = 0; i < segP; i++) for (let j = 0; j < segK; j++) { const a = i * (segK + 1) + j, b = a + segK + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geoB = new T.BufferGeometry(); geoB.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geoB.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geoB.setIndex(idx); geoB.computeVertexNormals();
    const mBadan = bahan('papan', 1, 2); mBadan.side = T.DoubleSide; mBadan.color.setRGB(0.55, 0.42, 0.32);
    s.add(new T.Mesh(geoB, mBadan));
    const mR = bahan('#2c2015');
    // bibir (gunwale) dan papan duduk
    [-1, 1].forEach(sd => { for (let i = 0; i < segP; i++) {
      const t0 = i / segP * 2 - 1, t1 = (i + 1) / segP * 2 - 1;
      const p0 = new T.Vector3(sd * 0.55 * Math.pow(Math.max(0, 1 - t0 * t0), 0.55), 0.18 * Math.pow(Math.abs(t0), 3) + 0.36, t0 * L / 2);
      const p1 = new T.Vector3(sd * 0.55 * Math.pow(Math.max(0, 1 - t1 * t1), 0.55), 0.18 * Math.pow(Math.abs(t1), 3) + 0.36, t1 * L / 2);
      const m = new T.Mesh(new T.BoxGeometry(0.06, 0.06, p0.distanceTo(p1) + 0.02), mR); m.position.copy(p0).add(p1).multiplyScalar(0.5); m.lookAt(p1.x + (m.position.x - p0.x) * 0, p1.y, p1.z); s.add(m);
    } });
    [-0.35, 0.35].forEach(t => { const d = new T.Mesh(new T.BoxGeometry(0.95, 0.05, 0.22), bahan('papan', 0.5, 0.2)); d.position.set(0, 0.3, t * L / 2); s.add(d); });
    const dayung = new T.Group(); s.add(dayung);
    dayung.add(new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 1.4, 6), mR));
    const bilah = new T.Mesh(new T.BoxGeometry(0.16, 0.45, 0.025), mR); bilah.position.y = -0.85; dayung.add(bilah);
    dayung.position.set(0.15, 0.38, 0.2); dayung.rotation.set(Math.PI / 2 - 0.08, 0, 0.1);
    s.position.set(x, y, z); s.rotation.y = putar || 0;
    if (scene) scene.add(s);
    return s;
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
      const k1 = { x0: x - 0.38, x1: x + 0.38, y0: 0, y1: 1.08, z0: z - 0.38, z1: z + 0.38, rendah: true };
      k1.peluru = [Object.assign({}, k1, { y1: 0.94 })]; // setinggi karung yang kelihatan
      kotak.push(k1);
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
    // bentuk sebenar untuk peluru: a = separuh panjang, b = separuh tebal, sisi = anjakan ke tepi
    const keping = (a, b, y0, y1, sisi) => { const s = sisi || 0; return melintang ? { x0: x - a, x1: x + a, y0, y1, z0: z + s - b, z1: z + s + b } : { x0: x + s - b, x1: x + s + b, y0, y1, z0: z - a, z1: z + a }; };
    if (jenis === 'balak') {
      const m = new T.Mesh(new T.CylinderGeometry(0.32, 0.36, 2.2, 8), bahan('kulit', 1, 1));
      m.rotation.z = Math.PI / 2; if (!melintang) m.rotation.y = Math.PI / 2;
      m.position.y = 0.33; g.add(m);
      kotak = melintang ? { x0: x - 1.1, x1: x + 1.1, y0: 0, y1: 0.7, z0: z - 0.35, z1: z + 0.35 } : { x0: x - 0.35, x1: x + 0.35, y0: 0, y1: 0.7, z0: z - 1.1, z1: z + 1.1 };
      const m2 = m.clone(); m2.position.y = 0.95; m2.scale.set(0.9, 0.8, 0.9); g.add(m2);
      kotak.y1 = 1.25;
      kotak.peluru = [keping(1.1, 0.33, 0, 0.66), keping(0.88, 0.29, 0.66, 1.24)];
    } else if (jenis === 'tong') {
      const mat = new T.MeshStandardMaterial({ color: 0x3d4a3a, roughness: 0.7, metalness: 0.4 });
      for (let i = 0; i < 3; i++) {
        const t = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 0.9, 10), mat);
        t.position.set((i - 1) * 0.62 * (melintang ? 1 : 0), 0.45, (i - 1) * 0.62 * (melintang ? 0 : 1)); g.add(t);
      }
      kotak = melintang ? { x0: x - 0.95, x1: x + 0.95, y0: 0, y1: 0.9, z0: z - 0.32, z1: z + 0.32 } : { x0: x - 0.32, x1: x + 0.32, y0: 0, y1: 0.9, z0: z - 0.95, z1: z + 0.95 };
      kotak.y1 = 1.15;
      kotak.peluru = [keping(0.92, 0.3, 0, 0.9)];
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
      kotak.peluru = [keping(1.2, 0.7, 0.5, 1.3), keping(0.52, 0.06, 0, 1.25, -0.78), keping(0.52, 0.06, 0, 1.25, 0.78)]; // badan dan dua roda; ruang di bawahnya terbuka
    } else { // tunggul / batang pokok besar
      const m = new T.Mesh(new T.CylinderGeometry(0.45, 0.6, 1.3, 9), bahan('kulit', 1, 1)); m.position.y = 0.65; g.add(m);
      kotak = { x0: x - 0.55, x1: x + 0.55, y0: 0, y1: 1.3, z0: z - 0.55, z1: z + 0.55 };
      kotak.peluru = [keping(0.52, 0.22, 0, 1.3), keping(0.22, 0.52, 0, 1.3), keping(0.38, 0.38, 0, 1.3)]; // bulat
    }
    g.position.set(x, 0, z); scene.add(g);
    g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    return kotak;
  }

  // ---------- manusia (bentuk licin, kain bertekstur) ----------
  const WARNA = {
    polis: { baju: 0x8c7a52, seluar: 0x7a6a46, topi: 0x2b2a22, kulit: 0x8a5a3a, kasut: 0x1b1510, tali: 0x3a2c1c },
    tambahan: { baju: 0x5f6a46, seluar: 0x4e573a, topi: 0x4a5136, kulit: 0x7d5034, kasut: 0x1b1510, tali: 0x3a3424 },
    pengganas: { baju: 0x5d6240, seluar: 0x4f533a, topi: 0x44462f, kulit: 0x8a6346, kasut: 0x222018, tali: 0x4a3e28 },
    wanita: { baju: 0x5b3a5e, seluar: 0x3d2c48, topi: 0xd8d2c0, kulit: 0x8a5a3a, kasut: 0x1b1510, tali: 0x5b3a5e },
    budak: { baju: 0xa8a080, seluar: 0x3b4660, topi: 0x111111, kulit: 0x8a5a3a, kasut: 0x1b1510, tali: 0x3b4660 },
    kampung: { baju: 0x7a6248, seluar: 0x2e3a4a, topi: 0x8a7a5a, kulit: 0x7d5034, kasut: 0x1b1510, tali: 0x5a4a3a },
    // zaman Melaka 1511
    portugis: { baju: 0x7a2a22, seluar: 0x34344a, topi: 0x9a9ca2, kulit: 0xb98a6a, kasut: 0x2a1d12, tali: 0x4a3220 },
    portugis2: { baju: 0x8a6a2a, seluar: 0x4a2a2a, topi: 0x9a9ca2, kulit: 0xc29478, kasut: 0x2a1d12, tali: 0x3a2a1a },
    melaka: { baju: 0x2c2a46, seluar: 0x2a2420, topi: 0x8a2a1a, kulit: 0x8a5a3a, kasut: 0x1b1510, tali: 0x8a6a2a },
    melaka2: { baju: 0x5a1e1a, seluar: 0x26221e, topi: 0x2a2a30, kulit: 0x7d5034, kasut: 0x1b1510, tali: 0xa08030 },
    gujerat: { baju: 0xd8cfb8, seluar: 0xc8bea6, topi: 0xe8e2d0, kulit: 0x7a4a30, kasut: 0x3a2a1a, tali: 0x8a3a22 },
    // zaman Perang Perak 1875
    perak: { baju: 0x34442a, seluar: 0x2a2420, topi: 0x5a2a4a, kulit: 0x8a5a3a, kasut: 0x1b1510, tali: 0x7a5a2a },
    perak2: { baju: 0x6a5a3a, seluar: 0x26221e, topi: 0x1f2a4a, kulit: 0x7d5034, kasut: 0x1b1510, tali: 0x5a3a5a },
    british: { baju: 0xd6d0bc, seluar: 0x2a2e3a, topi: 0xe6e2d4, kulit: 0xc49a7a, kasut: 0x1a1410, tali: 0xcfc8b0 },
    british2: { baju: 0x9a8a62, seluar: 0x5e5440, topi: 0xc0b498, kulit: 0xbf9070, kasut: 0x1a1410, tali: 0x8a7a5a },
    // Perang Dunia Kedua 1942
    askarMelayu: { baju: 0x8a7a50, seluar: 0x7e6e48, topi: 0x4a4a38, kulit: 0x8a5a3a, kasut: 0x1b1510, tali: 0x6a6040 },
    jepun: { baju: 0x8a7e4a, seluar: 0x7e7444, topi: 0x5a5a3a, kulit: 0xb88e66, kasut: 0x2a2418, tali: 0x5e5430 },
    jepunSamar: { baju: 0x8c7c52, seluar: 0x7c6c48, topi: 0x4a4a38, kulit: 0xb88e66, kasut: 0x2a2418, tali: 0x6a6040 },
    // Konfrontasi 1963
    ramd1963: { baju: 0x3f4a30, seluar: 0x3a4430, topi: 0x46502f, kulit: 0x8a5a3a, kasut: 0x161410, tali: 0x4a4a30 },
    penceroboh1963: { baju: 0x4c5236, seluar: 0x464a32, topi: 0x3e4230, kulit: 0x8a6346, kasut: 0x2a2418, tali: 0x4a3e28 },
    // Op Daulat 2013
    atm2013: { baju: 0x4a5236, seluar: 0x464e34, topi: 0x3e4430, kulit: 0x8a5a3a, kasut: 0x1a1612, tali: 0x2e3224 },
    pencerobohSulu: { baju: 0x4a4436, seluar: 0x2e3038, topi: 0x2a2a2a, kulit: 0x8a6346, kasut: 0x2a2418, tali: 0x3a3226 }
  };
  const cacheGeo = {};
  function geo(nama, fn) { return cacheGeo[nama] || (cacheGeo[nama] = fn()); }
  const cacheMat = {};
  // cahaya tepi lembut (gaya animasi) untuk watak: tepi badan bersinar sedikit mengikut warna suasana
  const uRim = { value: new T.Color(0.35, 0.42, 0.6) };
  function pasangRim(m, kuat) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uRim = uRim;
      sh.fragmentShader = 'uniform vec3 uRim;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', [
        '#include <lights_fragment_end>',
        '{ vec3 vd = normalize(vViewPosition); float rim = pow(1.0 - saturate(dot(normal, vd)), 2.4);',
        '  reflectedLight.indirectDiffuse += diffuseColor.rgb * uRim * rim * ' + kuat.toFixed(2) + ';',
        '  reflectedLight.indirectDiffuse += diffuseColor.rgb * uRim * 0.18; }'
      ].join('\n'));
    };
    m.customProgramCacheKey = () => 'rim' + kuat.toFixed(2);
  }
  function setRim(r, g2, b) { uRim.value.setRGB(r, g2, b); }
  function matWarna(w, jenis) {
    const kunci = w + ':' + (jenis || '');
    if (!cacheMat[kunci]) {
      let m;
      if (jenis === 'kain') m = new T.MeshStandardMaterial({ color: w, map: binaTekstur().kain.warna, normalMap: binaTekstur().kain.normal, normalScale: new T.Vector2(0.35, 0.35), roughness: 0.82 });
      else if (jenis === 'kulit') m = new T.MeshStandardMaterial({ color: w, roughness: 0.5 });
      else if (jenis === 'logam') m = new T.MeshStandardMaterial({ color: w, roughness: 0.4, metalness: 0.8 });
      else if (jenis === 'mata') m = new T.MeshStandardMaterial({ color: w, roughness: 0.15 });
      else m = new T.MeshStandardMaterial({ color: w, roughness: 0.75 });
      m.color.convertSRGBToLinear(); semuaPBR.push(m);
      if (jenis !== 'logam') pasangRim(m, jenis === 'kulit' ? 1.1 : 0.8);
      cacheMat[kunci] = tandaLinear(m);
    }
    return cacheMat[kunci];
  }
  // ---------- pembantu geometri untuk model manusia ----------
  const _m4 = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _vp = new T.Vector3(), _vs = new T.Vector3();
  // salin & ubah geometri: kedudukan, putaran, skala
  function tr(g, x, y, z, rx, ry, rz, sx, sy, sz) {
    const c = g.clone();
    _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e); _vp.set(x || 0, y || 0, z || 0); _vs.set(sx || 1, sy === undefined ? (sx || 1) : sy, sz === undefined ? (sx || 1) : sz);
    _m4.compose(_vp, _q, _vs); c.applyMatrix4(_m4); return c;
  }
  // gabung banyak geometri kepada satu (atribut position/normal/uv)
  function gabungGeo(senarai) {
    let n = 0; const bits = senarai.map(g => { const a = g.index ? g.toNonIndexed() : g; n += a.attributes.position.count; return a; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let o = 0;
    bits.forEach(a => {
      const c = a.attributes.position.count;
      pos.set(a.attributes.position.array, o * 3);
      if (a.attributes.normal) nor.set(a.attributes.normal.array, o * 3);
      if (a.attributes.uv) uv.set(a.attributes.uv.array, o * 2);
      o += c;
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.computeBoundingSphere(); return g;
  }
  // bahagian badan: senarai [geometri, bahan] digabung ikut bahan dan disimpan dalam cache
  const cacheBahagian = {};
  function bahagian(kunci, fn) {
    if (!cacheBahagian[kunci]) {
      const ikut = new Map();
      fn().forEach(([g, m]) => { if (!g || !m) return; if (!ikut.has(m)) ikut.set(m, []); ikut.get(m).push(g); });
      cacheBahagian[kunci] = []; ikut.forEach((gs, m) => cacheBahagian[kunci].push({ g: gabungGeo(gs), m }));
    }
    const grp = new T.Group();
    cacheBahagian[kunci].forEach(b => grp.add(new T.Mesh(b.g, b.m)));
    return grp;
  }
  const lathe = (titik, seg) => { seg = Math.max(22, seg || 22); const t = titik[0][1] > titik[titik.length - 1][1] ? titik.slice().reverse() : titik; return new T.LatheGeometry(t.map(p => new T.Vector2(p[0], p[1])), seg || 14); };
  const silinder = (r1, r2, p, seg) => new T.CylinderGeometry(r1, r2, p, seg || 12, 1);
  const bola = (r, ws, hs) => new T.SphereGeometry(r, ws || 12, hs || 8);
  const kotak = (x, y, z) => new T.BoxGeometry(x, y, z);
  // anggota tirus yang bermula di y=0 dan menurun
  function anggota(r1, r2, panjang, seg) { const g = new T.CylinderGeometry(r1, r2, panjang, Math.max(16, seg || 16), 1); g.translate(0, -panjang / 2, 0); return g; }
  // kepala: sfera yang dibentuk dengan rahang, dagu dan muka yang lebih rata
  function geoKepala() {
    const s = new T.SphereGeometry(0.115, 30, 24); const p = s.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      x *= 0.9; y *= 1.12;
      if (y < 0) { const k = -y / 0.129; x *= 1 - 0.24 * k * k * k; if (z < 0) z *= 1 - 0.35 * k; else z *= 1 - 0.12 * k * k; }
      if (z > 0.07) z = 0.07 + (z - 0.07) * 0.55;
      if (y > 0.02 && z > 0.06) z -= (y - 0.02) * 0.12;
      p.setXYZ(i, x, y, z);
    }
    s.computeVertexNormals(); return s;
  }
  // penyelesai IK dua tulang ringkas untuk tangan memegang senjata
  const _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3(), _X = new T.Vector3(), _Y = new T.Vector3(), _Z = new T.Vector3(), _mm = new T.Matrix4();
  function capai(bahuG, siku, S, P, L1, L2, kutub) {
    _a.subVectors(P, S); let d = _a.length(); d = Math.min(d, L1 + L2 - 0.002); const dir = _a.normalize().clone();
    const cosA = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))), A = Math.acos(cosA);
    _b.copy(kutub).addScaledVector(dir, -kutub.dot(dir)).normalize();
    const E = S.clone().addScaledVector(dir, L1 * cosA).addScaledVector(_b, L1 * Math.sin(A));
    const u = _c.subVectors(E, S).normalize().clone();
    const F = new T.Vector3().subVectors(P, E).normalize();
    _Y.copy(u).negate();
    _X.crossVectors(u, F); if (_X.lengthSq() < 1e-6) _X.set(1, 0, 0); _X.normalize();
    _Z.crossVectors(_X, _Y).normalize();
    _mm.makeBasis(_X, _Y, _Z); bahuG.quaternion.setFromRotationMatrix(_mm);
    siku.rotation.set(Math.atan2(-F.dot(_Z), -F.dot(_Y)), 0, 0);
  }

  // ---------- manusia ----------
  // jenis: polis (khaki, seluar pendek, songkok), tambahan (hijau hutan, topi hutan), pengganas (seragam hijau, topi lembut, beg),
  // kampung (baju Melayu, kain pelekat, kopiah), wanita (baju kurung, kain, selendang), budak
  function binaOrang(jenis, opsyen) {
    opsyen = opsyen || {};
    const w = WARNA[jenis] || WARNA.polis;
    const skala = opsyen.skala || 1;
    const g = new T.Group();
    const badan = new T.Group(); g.add(badan);
    const mBaju = matWarna(w.baju, 'kain'), mSeluar = matWarna(w.seluar, 'kain'), mKulit = matWarna(w.kulit, 'kulit'),
      mTopi = matWarna(w.topi, 'kain'), mKasut = matWarna(w.kasut), mTali = matWarna(w.tali, 'kain'),
      mRambut = matWarna(0x16110c), mMata = matWarna(0x0d0a08), mBibir = matWarna(0x5a2e26), mLencana = matWarna(0xc9b25a, 'logam'),
      mPutihMata = matWarna(0xf2eee6, 'mata'), mIris = matWarna(0x2e1c10, 'mata'), mKilau = geo('matKilau', () => new T.MeshBasicMaterial({ color: new T.Color(2.5, 2.5, 2.5) })),
      mButang = matWarna(0x3a2e1e), mStoking = matWarna(0x2a2a30, 'kain'), mPutih = matWarna(0xe6e0d0, 'kain'), mSelipar = matWarna(0x2c2620);
    const wanita = jenis === 'wanita', budak = jenis === 'budak', kampung = jenis === 'kampung';
    const portugis = jenis.indexOf('portugis') === 0, melaka = jenis.indexOf('melaka') === 0 || jenis.indexOf('perak') === 0, gujerat = jenis === 'gujerat';
    const british = jenis.indexOf('british') === 0;
    const askar42 = jenis === 'askarMelayu' || jenis === 'jepunSamar', jepun = jenis === 'jepun';
    const moden = jenis === 'ramd1963' || jenis === 'penceroboh1963' || jenis === 'atm2013' || jenis === 'pencerobohSulu';
    const berkain = wanita || kampung; // kain panjang menutup kaki
    const mBesi = matWarna(0x8e9096, 'logam'), mTembaga = matWarna(0xb08a3a, 'logam');
    const lenganPendek = jenis === 'polis' || budak || askar42;
    const seluarPendek = jenis === 'polis' || budak || askar42;
    const misai = !wanita && !budak && ((opsyen.misai !== undefined) ? opsyen.misai : Math.random() < 0.45);
    const janggut = (portugis || gujerat) && Math.random() < 0.6;
    const J = jenis + (misai ? 'M' : '') + (janggut ? 'J' : '');

    const pinggul = new T.Group(); pinggul.position.y = 0.92; badan.add(pinggul);
    // pinggul / seluar atau kain
    pinggul.add(bahagian('pinggul:' + jenis, () => {
      const L = [[lathe([[0.0, 0.03], [0.168, 0.03], [0.172, -0.04], [0.155, -0.13], [0.0, -0.15]], 16), mSeluar]];
      L[0][0].scale(1, 1, 0.68);
      if (berkain) {
        const kain = lathe(wanita ? [[0.17, 0.0], [0.19, -0.2], [0.21, -0.5], [0.24, -0.8], [0.245, -0.86]] : [[0.17, 0.0], [0.195, -0.2], [0.2, -0.5], [0.205, -0.82]], 18);
        kain.scale(1, 1, 0.78); L.push([kain, mSeluar]);
        if (kampung) L.push([tr(silinder(0.176, 0.176, 0.05, 16), 0, -0.02, 0, 0, 0, 0, 1, 1, 0.72), matWarna(0x5a4a3a, 'kain')]); // ikatan kain
      }
      if (melaka) { // kain samping hingga ke lutut
        const samping = lathe([[0.178, 0.02], [0.2, -0.15], [0.22, -0.34], [0.235, -0.42]], 18); samping.scale(1, 1, 0.78); L.push([samping, mTali]);
        L.push([tr(silinder(0.181, 0.181, 0.05, 16), 0, 0.0, 0, 0, 0, 0, 1, 1, 0.72), matWarna(0x3a2a1a, 'kain')]);
      }
      if (gujerat) { const jubah = lathe([[0.18, 0.02], [0.2, -0.2], [0.22, -0.5], [0.23, -0.62]], 18); jubah.scale(1, 1, 0.8); L.push([jubah, mBaju]); L.push([tr(silinder(0.185, 0.185, 0.06, 16), 0, 0.0, 0, 0, 0, 0, 1, 1, 0.72), mTali]); }
      if (portugis) { // seluar kembang pendek di atas stoking
        const kembang = lathe([[0.17, 0.0], [0.2, -0.1], [0.205, -0.2], [0.17, -0.27]], 18); kembang.scale(1, 1, 0.75); L.push([kembang, mBaju]);
      }
      return L;
    }));
    const torsoG = new T.Group(); pinggul.add(torsoG);
    // torso dengan butiran pakaian
    torsoG.add(bahagian('torso:' + jenis, () => {
      const L = [];
      const longgar = berkain ? 1.08 : 1;
      const t = lathe([[0.0, -0.02], [0.168, -0.02], [0.17, 0.08], [0.156, 0.2], [0.172, 0.34], [0.192, 0.45], [0.198, 0.52], [0.17, 0.59], [0.1, 0.635], [0.06, 0.65], [0.0, 0.65]].map(p => [p[0] * longgar, p[1]]), 18);
      t.scale(1, 1, 0.64); L.push([t, mBaju]);
      if (berkain) { // labuh baju Melayu / baju kurung menutup pinggul
        const labuh = lathe(wanita ? [[0.18, 0.05], [0.2, -0.1], [0.23, -0.3]] : [[0.18, 0.05], [0.195, -0.08], [0.21, -0.2]], 18);
        labuh.scale(1, 1, 0.74); L.push([labuh, mBaju]);
      }
      // kolar
      if (!wanita) {
        L.push([tr(new T.TorusGeometry(0.068, 0.014, 6, 16, Math.PI * 1.4), 0, 0.632, 0.005, Math.PI / 2, 0, Math.PI * 0.8, 1, 1, 1), kampung ? mBaju : mBaju]);
      }
      if (jenis === 'polis' || jenis === 'tambahan' || jenis === 'pengganas' || british || askar42 || jepun || moden) {
        // poket dada berpenutup, butang dan tali bahu
        [-1, 1].forEach(s => {
          L.push([tr(kotak(0.085, 0.09, 0.016), s * 0.085, 0.42, 0.122, -0.08, 0, 0), mBaju]);
          L.push([tr(kotak(0.09, 0.03, 0.02), s * 0.085, 0.465, 0.126, -0.08, 0, 0), mBaju]);
          L.push([tr(kotak(0.012, 0.012, 0.01), s * 0.085, 0.462, 0.138), mButang]);
          L.push([tr(kotak(0.05, 0.012, 0.13), s * 0.16, 0.585, 0.0, 0, 0, -s * 0.45), mBaju]);
        });
        for (let i = 0; i < 4; i++) L.push([tr(kotak(0.012, 0.012, 0.01), 0, 0.14 + i * 0.12, 0.112 + (i > 1 ? 0.01 : 0)), mButang]);
        // tali pinggang dengan kantung peluru
        L.push([tr(silinder(0.176, 0.176, 0.055, 16), 0, 0.03, 0, 0, 0, 0, 1, 1, 0.67), mTali]);
        L.push([tr(kotak(0.035, 0.045, 0.012), 0, 0.03, 0.12), mLencana]);
        [-0.11, -0.03, 0.05].forEach((x, i) => L.push([tr(kotak(0.06, 0.07, 0.04), (i % 2 ? -1 : 1) * 0.12 + x * 0.2, 0.03, 0.105, 0, (i % 2 ? 1 : -1) * 0.35, 0), mTali]));
        // tali silang
        L.push([tr(kotak(0.045, 0.66, 0.012), 0, 0.33, 0.118, 0, 0, 0.62), mTali]);
        L.push([tr(kotak(0.045, 0.66, 0.012), 0, 0.33, -0.118, 0, 0, -0.62), mTali]);
      }
      if (jenis === 'polis') { [-1, 1].forEach(s => L.push([tr(kotak(0.012, 0.012, 0.06), s * 0.16, 0.6, 0.02, 0, 0, -s * 0.45), mLencana])); }
      if (jepun) { // beg galas berjaring dengan daun samaran
        L.push([tr(kotak(0.28, 0.3, 0.13), 0, 0.36, -0.18), matWarna(0x6a6038, 'kain')]);
        for (let i = 0; i < 5; i++) L.push([tr(new T.ConeGeometry(0.05, 0.16, 4), -0.1 + i * 0.05, 0.53 + (i % 2) * 0.03, -0.2, 0.4, i, 0.3), matWarna(0x3e5a26)]);
      }
      if (jenis === 'atm2013') { // jaket berperisai dengan kantung
        const v = lathe([[0.0, 0.08], [0.19, 0.08], [0.2, 0.3], [0.205, 0.5], [0.16, 0.58], [0.0, 0.6]], 18); v.scale(1, 1, 0.72); L.push([v, matWarna(0x3a4030, 'kain')]);
        [-0.1, 0, 0.1].forEach(x => L.push([tr(kotak(0.07, 0.1, 0.04), x, 0.3, 0.15), matWarna(0x353a2a, 'kain')]));
      }
      if (jenis === 'pengganas') {
        L.push([tr(kotak(0.3, 0.36, 0.15), 0, 0.33, -0.19), matWarna(0x5c4a2c, 'kain')]); // beg galas
        L.push([tr(kotak(0.26, 0.08, 0.13), 0, 0.53, -0.18, 0, 0, 0), matWarna(0x4a3c24, 'kain')]); // gulungan tikar
        L.push([tr(silinder(0.045, 0.045, 0.14, 10), 0.18, 0.06, -0.06), matWarna(0x3d3f2a, 'kain')]); // botol air
      }
      if (kampung) for (let i = 0; i < 3; i++) L.push([tr(kotak(0.01, 0.01, 0.008), 0, 0.5 + i * 0.045, 0.118), mLencana]);
      if (portugis) { // perisai dada besi, tali pinggang dan kantung serbuk
        const dada = lathe([[0.0, 0.05], [0.175, 0.05], [0.186, 0.2], [0.2, 0.36], [0.205, 0.5], [0.16, 0.6], [0.08, 0.63], [0.0, 0.63]], 20); dada.scale(1, 1, 0.7); L.push([tr(dada, 0, 0, 0.008), mBesi]);
        L.push([tr(kotak(0.01, 0.5, 0.02), 0, 0.33, 0.146, -0.05, 0, 0), mBesi]);
        L.push([tr(silinder(0.184, 0.184, 0.045, 16), 0, 0.04, 0, 0, 0, 0, 1, 1, 0.7), mTali]);
        L.push([tr(kotak(0.045, 0.66, 0.012), 0, 0.33, 0.15, 0, 0, 0.62), mTali]);
        for (let i = 0; i < 4; i++) L.push([tr(silinder(0.016, 0.016, 0.07, 8), -0.1 + i * 0.05, 0.42 - i * 0.07, 0.16, 0, 0, 0.62), matWarna(0x5a3a1e)]);
      }
      if (melaka || gujerat) { // butang baju dan tali keris
        for (let i = 0; i < 3; i++) L.push([tr(kotak(0.012, 0.012, 0.008), 0, 0.48 + i * 0.05, 0.118), mTembaga]);
        L.push([tr(silinder(0.012, 0.012, 0.26, 8), 0.08, 0.02, 0.13, 0.2, 0, -0.9), matWarna(0x3a2414)]); // hulu & sarung keris di pinggang
        L.push([tr(bola(0.024, 8, 6), -0.02, 0.09, 0.14), mTembaga]);
      }
      if (wanita) { // selendang di bahu
        const sel = lathe([[0.075, 0.66], [0.15, 0.62], [0.215, 0.53], [0.22, 0.47]], 18); sel.scale(1, 1, 0.7); L.push([sel, mTopi]);
      }
      return L;
    }));
    const leher = bahagian('leher:' + jenis, () => [[tr(silinder(0.05, 0.058, 0.12, 10), 0, 0.68, 0.0), mKulit]]); torsoG.add(leher);
    const kepalaG = new T.Group(); kepalaG.position.y = 0.795; kepalaG.scale.setScalar(budak ? 1.12 : 1.06); torsoG.add(kepalaG);
    kepalaG.add(bahagian('kepala:' + J, () => {
      const L = [[geoKepala(), mKulit]];
      // hidung bulat dengan batang hidung
      L.push([tr(bola(0.017, 12, 10), 0, -0.02, 0.104, 0, 0, 0, 1.15, 0.85, 0.9), mKulit]);
      L.push([tr(silinder(0.008, 0.012, 0.04, 8), 0, 0.0, 0.096, -0.35, 0, 0), mKulit]);
      [-1, 1].forEach(s => {
        // mata: putih, anak mata, kilauan dan bulu mata atas
        L.push([tr(bola(0.0165, 14, 10), s * 0.037, 0.012, 0.086, 0, 0, 0, 1.25, 0.95, 0.6), mPutihMata]);
        L.push([tr(bola(0.0098, 12, 8), s * 0.036, 0.011, 0.094, 0, 0, 0, 1, 1, 0.55), mIris]);
        L.push([tr(bola(0.0028, 6, 4), s * 0.036 + 0.004, 0.016, 0.0995), mKilau]);
        L.push([tr(new T.TorusGeometry(0.019, 0.0028, 5, 12, Math.PI), s * 0.037, 0.011, 0.091, 0, 0, 0, 1.12, 0.95, 1), mRambut]);
        // kening melengkung tebal
        L.push([tr(new T.TorusGeometry(0.032, 0.0055, 6, 12, 1.5), s * 0.037, 0.012, 0.096, 0, 0, Math.PI / 2 - 0.75 + s * 0.08, 1, 1, 1), mRambut]);
        L.push([tr(bola(0.027, 10, 8), s * 0.102, 0.0, -0.005, 0, 0, 0, 0.45, 1.05, 0.8), mKulit]); // telinga
        L.push([tr(bola(0.024, 10, 8), s * 0.056, -0.03, 0.064, 0, 0, 0, 1, 0.8, 0.55), mKulit]); // pipi
      });
      // mulut senyum nipis
      L.push([tr(new T.TorusGeometry(0.019, 0.0032, 5, 12, 1.5), 0, -0.038, 0.094, 0, 0, Math.PI * 1.5 - 0.75, 1, 0.8, 1), mBibir]);
      if (misai) L.push([tr(new T.TorusGeometry(0.024, 0.006, 6, 12, 1.9), 0, -0.05, 0.096, 0, 0, Math.PI / 2 - 0.95, 1, 0.55, 1), mRambut]);
      if (janggut) { const j = new T.SphereGeometry(0.1, 16, 10, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45); j.scale(0.85, 1.0, 0.95); L.push([tr(j, 0, -0.02, 0.012), matWarna(portugis ? 0x3a2414 : 0x1a1410)]); }
      if (!wanita) {
        const r = new T.SphereGeometry(0.121, 24, 14, 0, 6.283, 0, 1.3); r.scale(0.94, 1.1, 1.05); L.push([tr(r, 0, 0.014, -0.01), mRambut]);
        if (budak) L.push([tr(bola(0.06, 14, 10), 0, 0.085, 0.055, -0.2, 0, 0, 1.45, 0.5, 0.9), mRambut]); // jambul
      }
      // tutup kepala
      if (jenis === 'polis') {
        L.push([tr(silinder(0.11, 0.114, 0.09, 18), 0, 0.105, -0.005, -0.06, 0, 0, 1, 1, 1.08), matWarna(0x15151a, 'kain')]); // songkok
        L.push([tr(kotak(0.03, 0.035, 0.008), 0, 0.105, 0.115, -0.06, 0, 0), mLencana]);
      } else if (jenis === 'tambahan') {
        L.push([tr(silinder(0.215, 0.225, 0.016, 20), 0, 0.075, 0), mTopi]);
        const k = new T.SphereGeometry(0.122, 14, 8, 0, 6.283, 0, 1.45); k.scale(1, 0.85, 1.05); L.push([tr(k, 0, 0.045, 0), mTopi]);
        L.push([tr(silinder(0.123, 0.123, 0.02, 16), 0, 0.085, 0, 0, 0, 0, 1, 1, 1.05), mTali]);
      } else if (jenis === 'pengganas') {
        const k = new T.SphereGeometry(0.128, 14, 8, 0, 6.283, 0, 1.5); k.scale(1, 0.78, 1.06); L.push([tr(k, 0, 0.035, 0), mTopi]);
        L.push([tr(new T.CylinderGeometry(0.1, 0.1, 0.01, 14, 1, false, -1.2, 2.4), 0, 0.03, 0.06), mTopi]);
        L.push([tr(new T.CircleGeometry(0.02, 5), 0, 0.085, 0.118, -0.35, 0, 0), matWarna(0x8a1f14)]);
      } else if (askar42) { // topi besi Brodie: piring lebar
        const k = new T.SphereGeometry(0.13, 18, 8, 0, 6.283, 0, 1.25); k.scale(1, 0.72, 1.05); L.push([tr(k, 0, 0.06, 0), mTopi]);
        L.push([tr(silinder(0.21, 0.22, 0.012, 22), 0, 0.075, 0, 0, 0, 0, 1, 1, 1.05), mTopi]);
      } else if (jepun) { // topi besi berbintang dengan kain pelindung leher
        const k = new T.SphereGeometry(0.135, 18, 10, 0, 6.283, 0, 1.45); k.scale(1, 0.95, 1.06); L.push([tr(k, 0, 0.04, 0), mTopi]);
        L.push([tr(silinder(0.14, 0.145, 0.02, 18), 0, 0.03, 0), mTopi]);
        L.push([tr(new T.CircleGeometry(0.018, 5), 0, 0.1, 0.13, -0.5, 0, 0), matWarna(0xc8a030, 'logam')]);
        L.push([tr(new T.CylinderGeometry(0.15, 0.17, 0.13, 14, 1, true, Math.PI * 0.6, Math.PI * 0.8), 0, -0.04, -0.01), matWarna(0x8a7e4a, 'kain')]);
      } else if (moden) { // topi hutan (1963) / topi keledar (2013) / kain kepala
        if (jenis === 'atm2013') { const k = new T.SphereGeometry(0.14, 18, 10, 0, 6.283, 0, 1.6); k.scale(1, 0.9, 1.08); L.push([tr(k, 0, 0.035, 0), mTopi]); L.push([tr(kotak(0.06, 0.04, 0.03), 0, 0.1, 0.13), matWarna(0x222222)]); }
        else if (jenis === 'pencerobohSulu') { L.push([tr(silinder(0.12, 0.124, 0.06, 16), 0, 0.07, -0.004, -0.1, 0, 0, 1, 1, 1.05), mTopi]); }
        else { L.push([tr(silinder(0.2, 0.21, 0.014, 20), 0, 0.07, 0), mTopi]); const k = new T.SphereGeometry(0.122, 14, 8, 0, 6.283, 0, 1.45); k.scale(1, 0.8, 1.05); L.push([tr(k, 0, 0.045, 0), mTopi]); }
      } else if (british) { // topi gabus putih (Foreign Service helmet) dengan tombol di atas
        const topi = lathe([[0.0, 0.2], [0.07, 0.19], [0.12, 0.15], [0.14, 0.08], [0.15, 0.03], [0.2, -0.01], [0.215, -0.03]], 22); topi.scale(0.92, 1, 1.18); L.push([tr(topi, 0, 0.03, -0.005), mTopi]);
        L.push([tr(silinder(0.146, 0.15, 0.03, 18), 0, 0.075, -0.005, 0, 0, 0, 0.92, 1, 1.18), mTali]);
        L.push([tr(bola(0.02, 8, 6), 0, 0.235, -0.005), mTembaga]);
      } else if (portugis) { // topi besi morion: kubah, birai melengkung dan jambul
        const kubah = new T.SphereGeometry(0.13, 18, 10, 0, 6.283, 0, 1.55); kubah.scale(0.95, 1.1, 1.05); L.push([tr(kubah, 0, 0.04, 0), mTopi]);
        const birai = lathe([[0.12, 0.0], [0.17, 0.0], [0.22, 0.03], [0.25, 0.07]], 22); birai.scale(0.9, 1, 1.35); L.push([tr(birai, 0, 0.035, 0), mTopi]);
        L.push([tr(new T.CylinderGeometry(0.15, 0.15, 0.012, 16, 1, false, 0, Math.PI), 0, 0.17, 0, 0, Math.PI / 2, Math.PI / 2, 1, 1, 0.8), mTopi]); // jambul
        L.push([tr(bola(0.012, 6, 4), 0.12, 0.05, 0.02), mTembaga]); L.push([tr(bola(0.012, 6, 4), -0.12, 0.05, 0.02), mTembaga]);
      } else if (melaka) { // tengkolok / tanjak berlipat
        L.push([tr(silinder(0.118, 0.122, 0.07, 18), 0, 0.075, -0.005, -0.08, 0, 0, 1, 1, 1.06), mTopi]);
        L.push([tr(new T.ConeGeometry(0.09, 0.14, 4), 0.02, 0.17, 0.02, -0.2, 0.6, -0.25, 1, 1, 0.5), mTopi]);
        L.push([tr(new T.TorusGeometry(0.115, 0.008, 4, 20), 0, 0.06, -0.005, Math.PI / 2 - 0.08, 0, 0, 1, 1.06, 1), mTali]);
      } else if (gujerat) { // serban berlilit
        const sb = new T.SphereGeometry(0.15, 16, 10, 0, 6.283, 0, 1.6); sb.scale(1.0, 0.85, 1.05); L.push([tr(sb, 0, 0.04, -0.005), mTopi]);
        for (let i = 0; i < 3; i++) L.push([tr(new T.TorusGeometry(0.125 - i * 0.02, 0.018, 6, 20), 0, 0.05 + i * 0.035, 0, Math.PI / 2 - 0.15 + i * 0.1, 0, 0), mTopi]);
      } else if (kampung) {
        L.push([tr(silinder(0.106, 0.11, 0.06, 16), 0, 0.085, -0.004, -0.08, 0, 0, 1, 1, 1.08), mPutih]); // kopiah
      } else if (wanita) {
        const t = new T.SphereGeometry(0.135, 18, 12, Math.PI / 2 + 0.85, Math.PI * 2 - 1.7, 0, 2.3); t.scale(1, 1.05, 1.05); const t0 = new T.SphereGeometry(0.137, 18, 6, 0, 6.283, 0, 0.75); L.push([tr(t0, 0, 0.014, -0.006, 0, 0, 0, 1, 1.05, 1.05), mTopi]); L.push([tr(t, 0, 0.012, -0.006), mTopi]);
        const ekor = lathe([[0.12, 0.0], [0.135, -0.08], [0.15, -0.16]], 14); ekor.scale(1, 1, 0.9); L.push([tr(ekor, 0, -0.03, -0.02), mTopi]);
      }
      return L;
    }));
    // kaki
    function kaki(sisi) {
      const paha = new T.Group(); paha.position.set(sisi * 0.095, -0.03, 0); pinggul.add(paha);
      paha.add(bahagian('paha:' + jenis, () => {
        if (berkain) return [];
        const L = [];
        if (seluarPendek) { L.push([anggota(0.098, 0.086, 0.25, 12), mSeluar]); L.push([tr(anggota(0.08, 0.066, 0.21, 12), 0, -0.24, 0), mKulit]); }
        else L.push([anggota(0.092, 0.07, 0.46, 12), mSeluar]);
        L.push([tr(bola(0.068, 10, 8), 0, -0.45, 0.005), seluarPendek ? mKulit : mSeluar]); // lutut
        return L;
      }));
      const lutut = new T.Group(); lutut.position.y = -0.45; paha.add(lutut);
      lutut.add(bahagian('betis:' + jenis, () => {
        const L = [];
        if (!berkain) {
          const betis = lathe([[0.0, 0.0], [0.062, 0.0], [0.068, -0.1], [0.06, -0.22], [0.045, -0.36], [0.04, -0.42], [0.0, -0.42]], 12);
          if (jenis === 'polis') { L.push([betis, mKulit]); L.push([tr(lathe([[0.071, -0.07], [0.066, -0.2], [0.05, -0.33], [0.047, -0.4], [0.0, -0.4]], 12), 0, 0, 0), mStoking]); L.push([tr(silinder(0.072, 0.072, 0.03, 12), 0, -0.07, 0), mStoking]); }
          else if (budak) L.push([betis, mKulit]);
          else if (melaka) { L.push([tr(lathe([[0.0, 0.0], [0.064, 0.0], [0.066, -0.12], [0.0, -0.12]], 12), 0, 0, 0), mSeluar]); L.push([betis, mKulit]); }
          else if (portugis || gujerat) L.push([betis, mSeluar]);
          else { L.push([betis, mSeluar]); if (jenis !== 'kampung') for (let i = 0; i < 4; i++) L.push([tr(silinder(0.052, 0.05, 0.035, 12), 0, -0.25 - i * 0.04, 0, 0.12 * (i % 2 ? 1 : -1), 0, 0), mTali]); }
        } else L.push([tr(lathe([[0.0, -0.3], [0.04, -0.3], [0.036, -0.42], [0.0, -0.42]], 10), 0, 0, 0), mKulit]);
        // kasut but / selipar / kaki ayam
        if (melaka) {
          L.push([tr(bola(0.045, 10, 6), 0, -0.445, 0.045, 0, 0, 0, 0.95, 0.45, 2.0), mKulit]); // kaki ayam
        } else if (budak || kampung || wanita) {
          L.push([tr(bola(0.045, 10, 6), 0, -0.44, 0.04, 0, 0, 0, 0.9, 0.45, 1.9), mKulit]);
          L.push([tr(kotak(0.095, 0.015, 0.22), 0, -0.47, 0.045), mSelipar]);
        } else {
          L.push([tr(bola(0.056, 12, 8), 0, -0.435, 0.045, 0, 0, 0, 0.95, 0.62, 1.95), mKasut]);
          L.push([tr(silinder(0.05, 0.055, 0.1, 12), 0, -0.39, 0.0), mKasut]);
          L.push([tr(kotak(0.11, 0.025, 0.25), 0, -0.468, 0.045), matWarna(0x0e0b08)]);
        }
        return L;
      }));
      return { paha, lutut };
    }
    const kakiK = kaki(-1), kakiN = kaki(1);
    // tangan
    function tangan(sisi) {
      const bahuG = new T.Group(); bahuG.position.set(sisi * 0.235, 0.55, 0); torsoG.add(bahuG);
      bahuG.add(bahagian('lengan:' + jenis + sisi, () => {
        const L = [[tr(bola(portugis ? 0.088 : 0.07, 12, 8), 0, portugis ? -0.02 : 0.005, 0, 0, 0, 0, 1, portugis ? 1.3 : 1, 0.9), mBaju]];
        if (lenganPendek) { L.push([anggota(0.068, 0.06, 0.17, 12), mBaju]); L.push([tr(anggota(0.052, 0.046, 0.14, 10), 0, -0.16, 0), mKulit]); }
        else L.push([anggota(berkain ? 0.068 : 0.062, berkain ? 0.058 : 0.05, 0.3, 12), mBaju]);
        L.push([tr(bola(lenganPendek ? 0.047 : 0.052, 10, 8), 0, -0.29, 0), lenganPendek ? mKulit : mBaju]);
        return L;
      }));
      const siku = new T.Group(); siku.position.y = -0.29; bahuG.add(siku);
      siku.add(bahagian('lenganB:' + jenis + sisi, () => {
        const L = [];
        if (lenganPendek || jenis === 'tambahan') L.push([anggota(0.046, 0.034, 0.25, 10), mKulit]);
        else { L.push([anggota(berkain ? 0.056 : 0.05, berkain ? 0.046 : 0.04, 0.22, 10), mBaju]); L.push([tr(anggota(0.036, 0.033, 0.05, 10), 0, -0.21, 0), mKulit]); }
        if (jenis === 'tambahan') L.push([tr(silinder(0.056, 0.056, 0.06, 10), 0, -0.02, 0), mBaju]); // lengan dilipat
        // tapak tangan, jari dan ibu jari
        L.push([tr(bola(0.04, 14, 10), 0, -0.285, 0.0, 0, 0, 0, 0.62, 1.0, 0.95), mKulit]);
        L.push([tr(bola(0.034, 14, 10), sisi * -0.003, -0.335, 0.014, 0.45, 0, 0, 0.62, 1.0, 0.9), mKulit]);
        L.push([tr(anggota(0.012, 0.01, 0.05, 8), sisi * -0.016, -0.27, 0.03, -0.5, 0, sisi * 0.4), mKulit]);
        L.push([tr(bola(0.011, 8, 6), sisi * -0.03, -0.31, 0.05), mKulit]);
        return L;
      }));
      return { bahu: bahuG, siku };
    }
    const tanganK = tangan(-1), tanganN = tangan(1);
    let senjata = null, hujung = null;
    const gaya = opsyen.senjataJenis || 'moden';
    if (opsyen.senjata && gaya === 'tombak') {
      // tombak panjang (pike): dipegang dengan dua tangan, hujung condong ke hadapan
      senjata = bahagian('npcTombak', () => [
        [tr(silinder(0.016, 0.02, 3.4, 8), 0, 0, 1.0, Math.PI / 2, 0, 0), matWarna(0x6a4a2a)],
        [tr(new T.ConeGeometry(0.035, 0.28, 6), 0, 0, 2.8, Math.PI / 2, 0, 0), matWarna(0xb0b4ba, 'logam')]
      ]);
      hujung = new T.Object3D(); hujung.position.set(0, 0, 2.9); senjata.add(hujung);
      senjata.position.set(-0.1, 0.5, 0.15); senjata.rotation.x = -0.25; torsoG.add(senjata);
      capai(tanganK.bahu, tanganK.siku, tanganK.bahu.position.clone(), new T.Vector3(-0.1, 0.47, 0.08), 0.29, 0.3, new T.Vector3(-0.6, -1, -0.2));
      capai(tanganN.bahu, tanganN.siku, tanganN.bahu.position.clone(), new T.Vector3(-0.1, 0.58, 0.45), 0.29, 0.3, new T.Vector3(0.7, -1, 0));
      senjata.userData.pegang = true;
    } else if (opsyen.senjata && gaya === 'busar') {
      // busar: dipegang tangan kiri, anak panah di tangan kanan
      senjata = bahagian('npcBusar', () => {
        const L = [[tr(new T.TorusGeometry(0.55, 0.014, 5, 20, 1.9), 0, 0, 0, 0, Math.PI / 2, Math.PI - 0.95), matWarna(0x4a2e18)]];
        L.push([tr(silinder(0.003, 0.003, 0.92, 4), 0, 0, 0.35, 0, 0, 0), matWarna(0xd8d0b8)]);
        return L;
      });
      hujung = new T.Object3D(); hujung.position.set(0, 0, 0.6); senjata.add(hujung);
      senjata.position.set(-0.05, 0.5, 0.25); torsoG.add(senjata);
      capai(tanganN.bahu, tanganN.siku, tanganN.bahu.position.clone(), new T.Vector3(-0.05, 0.5, 0.52), 0.29, 0.3, new T.Vector3(0.7, -1, 0));
      capai(tanganK.bahu, tanganK.siku, tanganK.bahu.position.clone(), new T.Vector3(-0.08, 0.52, 0.1), 0.29, 0.3, new T.Vector3(-0.6, -1, -0.2));
      senjata.userData.pegang = true;
    } else if (opsyen.senjata && gaya === 'lama') {
      // senapang sumbu (istinggar / arkebus): laras panjang bergelang tembaga
      senjata = bahagian('npcLama', () => {
        const mKayu = matWarna(0x5a3418), mBesi = matWarna(0x2a2a2c, 'logam');
        const L = [
          [tr(kotak(0.05, 0.11, 0.34), 0, -0.04, -0.13, 0.22, 0, 0), mKayu],
          [tr(kotak(0.044, 0.05, 0.7), 0, 0.0, 0.36), mKayu],
          [tr(silinder(0.012, 0.014, 0.86, 8), 0, 0.03, 0.78, Math.PI / 2, 0, 0), mBesi],
          [tr(silinder(0.008, 0.008, 0.09, 6), 0.03, 0.04, 0.03, 0.6, 0, 0), mBesi]
        ];
        for (let i = 0; i < 3; i++) L.push([tr(silinder(0.02, 0.02, 0.02, 8), 0, 0.02, 0.3 + i * 0.22, Math.PI / 2, 0, 0), mTembaga]);
        return L;
      });
      hujung = new T.Object3D(); hujung.position.set(0, 0.03, 1.2); senjata.add(hujung);
      senjata.position.set(-0.13, 0.47, 0.13); torsoG.add(senjata);
      capai(tanganK.bahu, tanganK.siku, tanganK.bahu.position.clone(), new T.Vector3(-0.13, 0.43, 0.2), 0.29, 0.3, new T.Vector3(-0.6, -1, -0.2));
      capai(tanganN.bahu, tanganN.siku, tanganN.bahu.position.clone(), new T.Vector3(-0.115, 0.455, 0.5), 0.29, 0.3, new T.Vector3(0.7, -1, 0));
      senjata.userData.pegang = true;
    } else if (opsyen.senjata) {
      senjata = bahagian('npcSenapang', () => {
        const mKayu = matWarna(0x5a3820), mBesi = matWarna(0x222428, 'logam');
        return [
          [tr(kotak(0.048, 0.1, 0.32), 0, -0.035, -0.12, 0.14, 0, 0), mKayu], // popor (ke belakang)
          [tr(kotak(0.044, 0.05, 0.58), 0, 0.0, 0.3), mKayu],
          [tr(kotak(0.036, 0.03, 0.4), 0, 0.034, 0.32), mKayu],
          [tr(kotak(0.04, 0.05, 0.16), 0, 0.02, 0.04), mBesi],
          [tr(silinder(0.011, 0.012, 0.36, 8), 0, 0.022, 0.72, Math.PI / 2, 0, 0), mBesi],
          [tr(kotak(0.03, 0.06, 0.07), 0, -0.045, 0.05), mBesi],
          [tr(silinder(0.006, 0.006, 0.07, 6), 0.035, 0.03, 0.0, 0, 0, Math.PI / 2), mBesi]
        ];
      });
      hujung = new T.Object3D(); hujung.position.set(0, 0.022, 0.9); senjata.add(hujung);
      senjata.position.set(-0.13, 0.47, 0.13); torsoG.add(senjata);
      // tangan memegang: kanan pada genggaman, kiri menyokong kayu hadapan
      const genggam = new T.Vector3(-0.13, 0.43, 0.2), sokong = new T.Vector3(-0.115, 0.455, 0.5);
      const L1 = 0.29, L2 = 0.3;
      capai(tanganK.bahu, tanganK.siku, tanganK.bahu.position.clone(), genggam, L1, L2, new T.Vector3(-0.6, -1, -0.2));
      capai(tanganN.bahu, tanganN.siku, tanganN.bahu.position.clone(), sokong, L1, L2, new T.Vector3(0.7, -1, 0));
      senjata.userData.pegang = true;
    }
    if (opsyen.pelita) {
      const p = new T.Mesh(geo('pelita3', () => new T.CylinderGeometry(0.04, 0.05, 0.12, 10)), new T.MeshBasicMaterial({ color: new T.Color(3.0, 1.6, 0.6) }));
      p.position.set(0, -0.42, 0.02); tanganN.siku.add(p);
      tanganN.siku.rotation.x = -0.5; tanganN.bahu.rotation.x = -0.2;
    }
    g.scale.setScalar(skala);
    g.traverse(m => { if (m.isMesh) { m.castShadow = !!opsyen.bayang; m.receiveShadow = !!opsyen.bayang; } });
    return { g, badan, pinggul, torsoG, kakiK, kakiN, tanganK, tanganN, senjata, hujung, kepalaG, fasa: Math.random() * 6 };
  }

  // animasi: laju 0..1 (jalan/lari), tunduk 0..1, bidik (bool)
  function animOrang(o, dt, laju, tunduk, bidik) {
    o.fasa += dt * (4 + laju * 7) * (laju > 0.02 ? 1 : 0);
    o.nafas = (o.nafas || 0) + dt;
    const l = Math.min(1, laju * 1.3);
    const ayun = Math.sin(o.fasa) * 0.65 * l;
    o.kakiK.paha.rotation.x = ayun - tunduk * 1.2;
    o.kakiN.paha.rotation.x = -ayun - tunduk * 1.5;
    o.kakiK.lutut.rotation.x = Math.max(0, -Math.sin(o.fasa + 1.3)) * 1.1 * laju + tunduk * 1.9 + 0.05;
    o.kakiN.lutut.rotation.x = Math.max(0, Math.sin(o.fasa + 1.3)) * 1.1 * laju + tunduk * 2.0 + 0.05;
    o.pinggul.position.y = 0.92 - tunduk * 0.42 - 0.01 * l + Math.abs(Math.cos(o.fasa)) * 0.035 * l;
    o.pinggul.rotation.y = Math.sin(o.fasa) * 0.12 * l;
    o.pinggul.rotation.z = Math.cos(o.fasa) * 0.035 * l;
    o.torsoG.rotation.x = tunduk * 0.35 + laju * 0.12 + Math.sin(o.nafas * 1.6) * 0.012;
    o.torsoG.rotation.y = -Math.sin(o.fasa) * 0.16 * l; // bahu berlawanan dengan pinggul
    o.torsoG.rotation.z = -Math.cos(o.fasa) * 0.03 * l;
    if (o.kepalaG) { o.kepalaG.rotation.x = -tunduk * 0.25 - laju * 0.08; o.kepalaG.rotation.y = Math.sin(o.fasa) * 0.12 * l + Math.sin(o.nafas * 0.37) * 0.15 * (1 - l); }
    if (!o.senjata) {
      o.tanganK.bahu.rotation.x = -ayun * 0.85; o.tanganN.bahu.rotation.x = ayun * 0.85;
      o.tanganK.bahu.rotation.z = -0.08; o.tanganN.bahu.rotation.z = 0.08;
      o.tanganK.siku.rotation.x = -0.15 - Math.max(0, -ayun) * 0.6; o.tanganN.siku.rotation.x = -0.15 - Math.max(0, ayun) * 0.6;
    }
  }

  return { linearkan, tandaLinear, rawakBenih, binaTekstur, bahan, binaLangit, binaAir, binaPokok, binaSemak, binaRumput, binaKabusTanah, binaKelapa, binaRumah, binaSampan, binaKubuPasir, binaPerlindungan, binaOrang, animOrang, setRim, kanvas, setResolusi, setPersekitaran, kemaskini, matWarna };
})();
