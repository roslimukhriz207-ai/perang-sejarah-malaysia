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
    tekstur.kain = teksturPBR(S / 4, S / 4, (u, v, o) => {
      const tenun = (Math.sin(u * 3.14 * 48) + Math.sin(v * 3.14 * 48)) * 0.25 + 0.5;
      const kedut = N.fbm(u * 3, v * 5, 3, 3);
      const k = 0.8 + tenun * 0.08 + (kedut - 0.5) * 0.25;
      o.r = o.g = o.b = k; o.h = tenun * 0.3 + kedut * 0.7;
    }, 3);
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
      case 'papan': return pbr('papan', { roughness: 0.85, normalScale: new T.Vector2(0.8, 0.8) });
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
      s.set(t.s, t.s * (0.85 + R() * 0.3), t.s); p.set(t.x, 0, t.z);
      m.compose(p, q, s); batang.setMatrixAt(i, m);
      const tinggi = (getah ? 7.0 : 15.5) * s.y;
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

  // ---------- manusia (bentuk licin, kain bertekstur) ----------
  const WARNA = {
    polis: { baju: 0x8c7a52, seluar: 0x7a6a46, topi: 0x2b2a22, kulit: 0x8a5a3a, kasut: 0x1b1510, tali: 0x3a2c1c },
    tambahan: { baju: 0x5f6a46, seluar: 0x4e573a, topi: 0x4a5136, kulit: 0x7d5034, kasut: 0x1b1510, tali: 0x3a3424 },
    pengganas: { baju: 0x5d6240, seluar: 0x4f533a, topi: 0x44462f, kulit: 0x8a6346, kasut: 0x222018, tali: 0x4a3e28 },
    wanita: { baju: 0x5b3a5e, seluar: 0x3d2c48, topi: 0xd8d2c0, kulit: 0x8a5a3a, kasut: 0x1b1510, tali: 0x5b3a5e },
    budak: { baju: 0xa8a080, seluar: 0x3b4660, topi: 0x111111, kulit: 0x8a5a3a, kasut: 0x1b1510, tali: 0x3b4660 },
    kampung: { baju: 0x7a6248, seluar: 0x2e3a4a, topi: 0x8a7a5a, kulit: 0x7d5034, kasut: 0x1b1510, tali: 0x5a4a3a }
  };
  const cacheGeo = {};
  function geo(nama, fn) { return cacheGeo[nama] || (cacheGeo[nama] = fn()); }
  const cacheMat = {};
  function matWarna(w, jenis) {
    const kunci = w + ':' + (jenis || '');
    if (!cacheMat[kunci]) {
      let m;
      if (jenis === 'kain') m = new T.MeshStandardMaterial({ color: w, map: binaTekstur().kain.warna, normalMap: binaTekstur().kain.normal, roughness: 0.95 });
      else if (jenis === 'kulit') m = new T.MeshStandardMaterial({ color: w, roughness: 0.6 });
      else if (jenis === 'logam') m = new T.MeshStandardMaterial({ color: w, roughness: 0.4, metalness: 0.8 });
      else m = new T.MeshStandardMaterial({ color: w, roughness: 0.8 });
      m.color.convertSRGBToLinear(); semuaPBR.push(m);
      cacheMat[kunci] = tandaLinear(m);
    }
    return cacheMat[kunci];
  }
  // silinder tirus dengan hujung bulat (seperti kapsul) yang bermula di y=0 dan menurun
  function anggota(r1, r2, panjang) {
    const g = new T.CylinderGeometry(r1, r2, panjang, 10, 1); g.translate(0, -panjang / 2, 0);
    return g;
  }

  function binaOrang(jenis, opsyen) {
    opsyen = opsyen || {};
    const w = WARNA[jenis] || WARNA.polis;
    const skala = opsyen.skala || 1;
    const g = new T.Group();
    const badan = new T.Group(); g.add(badan);
    const mBaju = matWarna(w.baju, 'kain'), mSeluar = matWarna(w.seluar, 'kain'), mKulit = matWarna(w.kulit, 'kulit'),
      mTopi = matWarna(w.topi, 'kain'), mKasut = matWarna(w.kasut), mTali = matWarna(w.tali);
    const wanita = jenis === 'wanita';
    const pinggul = new T.Group(); pinggul.position.y = 0.92; badan.add(pinggul);
    const torsoG = new T.Group(); pinggul.add(torsoG);
    // torso: silinder elips + bahu bulat
    const torso = new T.Mesh(geo('torso2', () => { const c = new T.CylinderGeometry(0.21, 0.17, 0.56, 14, 2); c.translate(0, 0.3, 0); c.scale(1, 1, 0.62); return c; }), mBaju); torsoG.add(torso);
    const bahu = new T.Mesh(geo('bahu2', () => { const s = new T.SphereGeometry(0.21, 14, 8, 0, 6.283, 0, 1.4); s.scale(1, 0.5, 0.62); s.translate(0, 0.58, 0); return s; }), mBaju); torsoG.add(bahu);
    const tali = new T.Mesh(geo('tali2', () => { const c = new T.CylinderGeometry(0.178, 0.178, 0.06, 14); c.scale(1, 1, 0.66); c.translate(0, 0.05, 0); return c; }), mTali); torsoG.add(tali);
    if (jenis === 'polis' || jenis === 'tambahan' || jenis === 'pengganas') {
      const silang = new T.Mesh(geo('silang', () => { const b = new T.BoxGeometry(0.05, 0.62, 0.02); b.rotateZ(0.6); b.translate(0, 0.33, 0.115); return b; }), mTali); torsoG.add(silang);
      const kantung = new T.Mesh(geo('kantung', () => { const b = new T.BoxGeometry(0.09, 0.08, 0.04); b.translate(0.1, 0.06, 0.11); return b; }), mTali); torsoG.add(kantung);
      const kantung2 = kantung.clone(); kantung2.position.x = -0.2; torsoG.add(kantung2);
    }
    if (wanita) { const kain = new T.Mesh(geo('kain2', () => { const c = new T.CylinderGeometry(0.2, 0.32, 0.88, 14, 2); c.translate(0, -0.42, 0); return c; }), mSeluar); pinggul.add(kain); }
    const leher = new T.Mesh(geo('leher2', () => new T.CylinderGeometry(0.055, 0.065, 0.1, 8)), mKulit); leher.position.y = 0.64; torsoG.add(leher);
    const kepalaG = new T.Group(); kepalaG.position.y = 0.77; torsoG.add(kepalaG);
    const kepala = new T.Mesh(geo('kepala2', () => { const s = new T.SphereGeometry(0.115, 16, 12); s.scale(0.92, 1.12, 1.02); return s; }), mKulit); kepalaG.add(kepala);
    const hidung = new T.Mesh(geo('hidung', () => { const s = new T.ConeGeometry(0.018, 0.04, 6); s.rotateX(Math.PI / 2); s.translate(0, -0.01, 0.115); return s; }), mKulit); kepalaG.add(hidung);
    const telinga = new T.Mesh(geo('telinga', () => { const s = new T.SphereGeometry(0.025, 6, 6); s.scale(0.5, 1, 0.8); return s; }), mKulit);
    telinga.position.set(0.105, 0, 0); kepalaG.add(telinga); const t2 = telinga.clone(); t2.position.x = -0.105; kepalaG.add(t2);
    if (!wanita) { const rambut = new T.Mesh(geo('rambut', () => { const s = new T.SphereGeometry(0.118, 14, 8, 0, 6.283, 0, 1.3); s.scale(0.95, 1.05, 1.04); s.translate(0, 0.01, -0.005); return s; }), matWarna(0x15110d)); kepalaG.add(rambut); }
    // topi
    if (jenis === 'polis') {
      const t = new T.Mesh(geo('topiPolis2', () => new T.CylinderGeometry(0.13, 0.118, 0.09, 16)), mTopi); t.position.y = 0.1; kepalaG.add(t);
      const p = new T.Mesh(geo('peak2', () => { const c = new T.CylinderGeometry(0.1, 0.1, 0.012, 12, 1, false, -1.3, 2.6); c.translate(0, 0, 0.05); return c; }), matWarna(0x111111)); p.position.y = 0.06; kepalaG.add(p);
    } else if (jenis === 'tambahan' || jenis === 'kampung') {
      const t = new T.Mesh(geo('topiHutan2a', () => { const c = new T.CylinderGeometry(0.21, 0.22, 0.02, 18); return c; }), mTopi); t.position.y = 0.08; kepalaG.add(t);
      const t2b = new T.Mesh(geo('topiHutan2b', () => new T.SphereGeometry(0.12, 12, 8, 0, 6.283, 0, 1.4)), mTopi); t2b.position.y = 0.04; kepalaG.add(t2b);
    } else if (jenis === 'pengganas') {
      const t = new T.Mesh(geo('topiPeng2', () => { const s = new T.SphereGeometry(0.125, 14, 8, 0, 6.283, 0, 1.5); s.scale(1, 0.8, 1.05); return s; }), mTopi); t.position.y = 0.03; kepalaG.add(t);
      const p = new T.Mesh(geo('peakP2', () => { const c = new T.CylinderGeometry(0.09, 0.09, 0.01, 12, 1, false, -1.2, 2.4); c.translate(0, 0, 0.06); return c; }), mTopi); p.position.y = 0.02; kepalaG.add(p);
      const bintang = new T.Mesh(geo('bintang2', () => new T.CircleGeometry(0.022, 5)), matWarna(0x8a1f14)); bintang.position.set(0, 0.07, 0.12); bintang.rotation.x = -0.3; kepalaG.add(bintang);
      const beg = new T.Mesh(geo('beg2', () => { const b = new T.BoxGeometry(0.3, 0.34, 0.15); return b; }), matWarna(0x5c4a2c)); beg.position.set(0, 0.32, -0.19); torsoG.add(beg);
    } else if (wanita) {
      const t = new T.Mesh(geo('tudung2', () => new T.SphereGeometry(0.14, 14, 10, 0, 6.283, 0, 2.1)), mTopi); t.position.y = 0.01; kepalaG.add(t);
    }
    // kaki
    function kaki(sisi) {
      const paha = new T.Group(); paha.position.set(sisi * 0.1, 0, 0); pinggul.add(paha);
      const atas = new T.Mesh(geo('paha2', () => anggota(0.085, 0.07, 0.46)), mSeluar); paha.add(atas);
      const lutut = new T.Group(); lutut.position.y = -0.46; paha.add(lutut);
      const bawah = new T.Mesh(geo('betis2', () => anggota(0.068, 0.055, 0.42)), jenis === 'polis' ? mKulit : mSeluar); lutut.add(bawah);
      if (jenis === 'polis') { const stoking = new T.Mesh(geo('stoking', () => anggota(0.06, 0.056, 0.2)), matWarna(0x6e6248, 'kain')); stoking.position.y = -0.22; lutut.add(stoking); }
      const kasut = new T.Mesh(geo('kasut2', () => { const b = new T.BoxGeometry(0.11, 0.08, 0.24); b.translate(0, -0.45, 0.04); return b; }), mKasut); lutut.add(kasut);
      if (wanita) { atas.visible = false; }
      return { paha, lutut };
    }
    const kakiK = kaki(-1), kakiN = kaki(1);
    // tangan
    function tangan(sisi) {
      const bahuG = new T.Group(); bahuG.position.set(sisi * 0.25, 0.54, 0); torsoG.add(bahuG);
      const atas = new T.Mesh(geo('lengan2', () => anggota(0.06, 0.052, 0.3)), mBaju); bahuG.add(atas);
      const siku = new T.Group(); siku.position.y = -0.3; bahuG.add(siku);
      const bawah = new T.Mesh(geo('lenganB2', () => anggota(0.047, 0.04, 0.27)), mKulit); siku.add(bawah);
      const tgn = new T.Mesh(geo('tapak', () => { const s = new T.SphereGeometry(0.045, 8, 6); s.scale(0.8, 1.2, 0.5); s.translate(0, -0.3, 0); return s; }), mKulit); siku.add(tgn);
      return { bahu: bahuG, siku };
    }
    const tanganK = tangan(-1), tanganN = tangan(1);
    let senjata = null, hujung = null;
    if (opsyen.senjata) {
      senjata = new T.Group();
      const mKayu = matWarna(0x5a3820), mBesi = matWarna(0x222428, 'logam');
      const popor = new T.Mesh(geo('npcPopor', () => { const b = new T.BoxGeometry(0.05, 0.09, 0.34); b.translate(0, -0.02, 0.2); return b; }), mKayu); senjata.add(popor);
      const kayu = new T.Mesh(geo('npcKayu2', () => new T.BoxGeometry(0.045, 0.055, 0.6)), mKayu); kayu.position.z = -0.25; senjata.add(kayu);
      const laras = new T.Mesh(geo('npcLaras2', () => { const c = new T.CylinderGeometry(0.011, 0.011, 0.45, 8); c.rotateX(Math.PI / 2); return c; }), mBesi); laras.position.set(0, 0.025, -0.62); senjata.add(laras);
      const penerima = new T.Mesh(geo('npcPen', () => new T.BoxGeometry(0.04, 0.05, 0.16)), mBesi); penerima.position.set(0, 0.02, 0.0); senjata.add(penerima);
      hujung = new T.Object3D(); hujung.position.set(0, 0.025, -0.86); senjata.add(hujung);
      senjata.position.set(0.12, 0.38, 0.3); torsoG.add(senjata);
      tanganN.bahu.rotation.set(-1.1, 0, -0.1); tanganN.siku.rotation.x = -0.6;
      tanganK.bahu.rotation.set(-1.3, 0, 0.5); tanganK.siku.rotation.x = -0.3;
    }
    if (opsyen.pelita) {
      const p = new T.Mesh(geo('pelita2', () => new T.BoxGeometry(0.1, 0.16, 0.1)), new T.MeshBasicMaterial({ color: new T.Color(3.0, 1.6, 0.6) }));
      p.position.set(0, -0.62, 0); tanganN.siku.add(p);
    }
    g.scale.setScalar(skala);
    g.traverse(m => { if (m.isMesh) { m.castShadow = !!opsyen.bayang; m.receiveShadow = !!opsyen.bayang; } });
    return { g, badan, pinggul, torsoG, kakiK, kakiN, tanganK, tanganN, senjata, hujung, kepalaG, fasa: Math.random() * 6 };
  }

  // animasi: laju 0..1 (jalan/lari), tunduk 0..1, bidik (bool)
  function animOrang(o, dt, laju, tunduk, bidik) {
    o.fasa += dt * (4 + laju * 7) * (laju > 0.02 ? 1 : 0);
    o.nafas = (o.nafas || 0) + dt;
    const ayun = Math.sin(o.fasa) * 0.7 * Math.min(1, laju * 1.3);
    o.kakiK.paha.rotation.x = ayun - tunduk * 1.2;
    o.kakiN.paha.rotation.x = -ayun - tunduk * 1.5;
    o.kakiK.lutut.rotation.x = Math.max(0, -Math.sin(o.fasa + 1.2)) * 0.9 * laju + tunduk * 1.9;
    o.kakiN.lutut.rotation.x = Math.max(0, Math.sin(o.fasa + 1.2)) * 0.9 * laju + tunduk * 2.0;
    o.pinggul.position.y = 0.92 - tunduk * 0.42 + Math.abs(Math.sin(o.fasa)) * 0.04 * laju;
    o.torsoG.rotation.x = tunduk * 0.35 + laju * 0.15 + Math.sin(o.nafas * 1.6) * 0.012;
    o.torsoG.rotation.z = Math.sin(o.fasa) * 0.04 * laju;
    if (o.kepalaG) o.kepalaG.rotation.x = -tunduk * 0.25 - laju * 0.1;
    if (!o.senjata) {
      o.tanganK.bahu.rotation.x = -ayun * 0.8; o.tanganN.bahu.rotation.x = ayun * 0.8;
    }
  }

  return { linearkan, tandaLinear, rawakBenih, binaTekstur, bahan, binaLangit, binaAir, binaPokok, binaSemak, binaRumput, binaKabusTanah, binaKelapa, binaRumah, binaKubuPasir, binaPerlindungan, binaOrang, animOrang, kanvas, setResolusi, setPersekitaran, kemaskini, matWarna };
})();
