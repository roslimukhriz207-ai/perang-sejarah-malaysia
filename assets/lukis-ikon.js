// Ikon asli Perang Sejarah Malaysia: siluet tugu askar menaikkan bendera di atas rakan yang gugur.
const { createCanvas } = require('@napi-rs/canvas');
const fs = require('fs');
const OUT = process.argv[2] || './';

function latar(g, S) {
  const gr = g.createLinearGradient(0, 0, 0, S);
  gr.addColorStop(0, '#0f1626'); gr.addColorStop(0.45, '#2a2340'); gr.addColorStop(0.72, '#8a3a24'); gr.addColorStop(1, '#3a160c');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  // matahari terbit / cahaya di belakang tugu
  const cx = S * 0.52, cy = S * 0.5;
  const sg = g.createRadialGradient(cx, cy, 0, cx, cy, S * 0.48);
  sg.addColorStop(0, 'rgba(255,214,140,0.95)'); sg.addColorStop(0.28, 'rgba(255,170,90,0.75)'); sg.addColorStop(0.55, 'rgba(220,90,40,0.25)'); sg.addColorStop(1, 'rgba(120,40,20,0)');
  g.fillStyle = sg; g.fillRect(0, 0, S, S);
  g.fillStyle = 'rgba(255,230,180,0.9)'; g.beginPath(); g.arc(cx, cy, S * 0.2, 0, Math.PI * 2); g.fill();
}

// Melukis tugu dalam ruang 1000 unit
function tugu(g, warna, tepi) {
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  const garis = (pts, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke(); };
  const bulat = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  const elips = (x, y, rx, ry, a) => { g.beginPath(); g.ellipse(x, y, rx, ry, a || 0, 0, Math.PI * 2); g.fill(); };
  g.strokeStyle = warna; g.fillStyle = warna;
  // tapak (plinth) dan timbunan batu
  g.beginPath(); g.moveTo(150, 770); g.lineTo(850, 770); g.lineTo(900, 880); g.lineTo(100, 880); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(230, 772); g.bezierCurveTo(260, 740, 360, 730, 450, 712); g.bezierCurveTo(540, 690, 660, 670, 760, 690); g.bezierCurveTo(810, 705, 820, 740, 800, 772); g.closePath(); g.fill();
  // askar yang gugur (berbaring) dengan garis cahaya supaya terpisah dari batu
  const gugur = (pts, w, kepala) => {
    if (tepi) { g.strokeStyle = tepi; g.fillStyle = tepi; garis(pts, w + 10); bulat(kepala[0], kepala[1], kepala[2] + 5); g.strokeStyle = warna; g.fillStyle = warna; }
    garis(pts, w); bulat(kepala[0], kepala[1], kepala[2]);
  };
  gugur([[260, 742], [430, 728], [600, 742], [700, 752]], 50, [232, 735, 34]);
  gugur([[440, 690], [560, 676], [700, 668]], 46, [738, 660, 31]);
  // askar kiri memegang senapang
  const askar = (k, kepala, bahu, pinggul, kakiA, kakiB, tA, tB, tanganA, tanganB) => {
    garis([pinggul, kakiA], 46); garis([pinggul, kakiB], 46);
    garis([bahu, pinggul], 80);
    garis([bahu, tA, tanganA], 34); garis([bahu, tB, tanganB], 34);
    bulat(kepala[0], kepala[1], 33);
    elips(kepala[0], kepala[1] - 22, 62, 13, k); // topi hutan: bibir
    elips(kepala[0], kepala[1] - 36, 34, 22, k); // mahkota topi
  };
  askar(0.05, [325, 345], [328, 410], [322, 525], [292, 668], [356, 660], [300, 470], [372, 455], [345, 470], [410, 420]);
  garis([[262, 505], [440, 385]], 18); // senapang
  // askar kanan menghala senapang ke kanan
  askar(-0.04, [672, 322], [670, 390], [680, 500], [645, 625], [722, 630], [700, 440], [720, 430], [760, 440], [800, 438]);
  garis([[640, 445], [860, 432]], 18); garis([[650, 445], [612, 480]], 20);
  // askar tengah menjulang bendera, sebelah tangan diangkat
  askar(0.0, [505, 300], [505, 370], [508, 482], [470, 612], [548, 600], [452, 330], [585, 300], [438, 300], [600, 210]);
  bulat(604, 200, 22); // penumbuk
  // tiang bendera
  garis([[455, 640], [392, 70]], 14);
  g.restore();
}

function bendera(g) {
  // bendera berkibar ala Jalur Gemilang (dipermudah supaya jelas pada saiz kecil)
  const x0 = 392, y0 = 74, L = 250, H = 150, n = 8;
  const ombak = (x) => Math.sin((x0 - x) / L * Math.PI * 1.6) * 16;
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? '#f4efe6' : '#cc1f24';
    g.beginPath();
    for (let k = 0; k <= 20; k++) { const x = x0 - L * k / 20; g.lineTo(x, y0 + i * H / n + ombak(x)); }
    for (let k = 20; k >= 0; k--) { const x = x0 - L * k / 20; g.lineTo(x, y0 + (i + 1) * H / n + ombak(x) + 0.5); }
    g.closePath(); g.fill();
  }
  // kanton biru dengan bulan sabit dan bintang
  const kL = L * 0.5, kH = H * 0.57;
  g.fillStyle = '#16307a'; g.beginPath();
  for (let k = 0; k <= 10; k++) { const x = x0 - kL * k / 10; g.lineTo(x, y0 + ombak(x)); }
  for (let k = 10; k >= 0; k--) { const x = x0 - kL * k / 10; g.lineTo(x, y0 + kH + ombak(x)); }
  g.closePath(); g.fill();
  const cx = x0 - kL * 0.42, cy = y0 + kH / 2 + ombak(x0 - kL * 0.42);
  g.fillStyle = '#ffcc1e'; g.beginPath(); g.arc(cx, cy, 30, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#16307a'; g.beginPath(); g.arc(cx + 10, cy, 26, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffcc1e'; g.beginPath();
  for (let i = 0; i < 28; i++) { const a = -Math.PI / 2 + i * Math.PI / 14, r = i % 2 ? 9 : 22; g.lineTo(cx + 34 + Math.cos(a) * r, cy + Math.sin(a) * r); }
  g.closePath(); g.fill();
}

function lukisTugu(g, S, skala, offX, offY) {
  g.save(); g.translate(offX, offY); g.scale(skala * S / 1000, skala * S / 1000);
  g.save(); g.translate(6, 5); tugu(g, 'rgba(255,170,90,0.85)'); g.restore(); // cahaya tepi
  tugu(g, '#120d0a', 'rgba(255,170,90,0.7)');
  bendera(g);
  g.restore();
}

function ikon(S, skala, latarAda) {
  const c = createCanvas(S, S), g = c.getContext('2d');
  if (latarAda) latar(g, S);
  const w = S * skala; lukisTugu(g, S, skala, (S - w) / 2 + S * 0.01 * skala, (S - w) / 2 + S * 0.02 * skala);
  return c;
}
fs.writeFileSync(OUT + 'ikon-1024.png', ikon(1024, 0.92, true).toBuffer('image/png'));        // ikon penuh
fs.writeFileSync(OUT + 'ikon-maskable-1024.png', ikon(1024, 0.74, true).toBuffer('image/png')); // zon selamat
fs.writeFileSync(OUT + 'ikon-depan-1024.png', ikon(1024, 0.84, true).toBuffer('image/png'));   // lapisan Android (dipotong bulat)
{ const c = createCanvas(1024, 1024), g = c.getContext('2d'); latar(g, 1024); fs.writeFileSync(OUT + 'ikon-latar-1024.png', c.toBuffer('image/png')); }
// skrin pembuka: ikon di tengah latar gelap
{ const S = 2732, c = createCanvas(S, S), g = c.getContext('2d'); g.fillStyle = '#0a0d0a'; g.fillRect(0, 0, S, S);
  const ik = ikon(900, 0.92, true); g.drawImage(ik, (S - 900) / 2, (S - 900) / 2); fs.writeFileSync(OUT + 'splash-2732.png', c.toBuffer('image/png')); }
console.log('siap');
