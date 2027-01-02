// Jalan penyerang di sekeliling bangunan, pagar dan tempat berlindung. Enjin menggerakkan musuh lurus ke tujuannya dan menolaknya keluar dari kotak,
// jadi tanpa ini mereka tersekat di belakang rumah. Jalan dicari sekali bagi setiap tujuan, paling banyak dua jalan setiap bingkai.
'use strict';

const SENTUH = 0.34, BUCU = 0.39; // jejari musuh dalam enjin ialah 0.35
const SEL = 0.5;
const hadkan = (v, a, b) => v < a ? a : (v > b ? b : v);

const potong = (k, ax, az, bx, bz, lebar = SENTUH) => { // adakah garis a ke b melalui kotak yang dibesarkan sebanyak `lebar`?
  let t0 = 0, t1 = 1;
  for (const [a, d, r0, r1] of [[ax, bx - ax, k.x0 - lebar, k.x1 + lebar], [az, bz - az, k.z0 - lebar, k.z1 + lebar]]) {
    if (Math.abs(d) < 1e-6) { if (a <= r0 || a >= r1) return false; continue; }
    const p = (r0 - a) / d, q = (r1 - a) / d;
    t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q));
  }
  return t1 - t0 > 1e-4;
};

// Tempat berlindung yang terlalu rapat dengan kotaknya sendiri tidak boleh dicapai. Undurkan tempat itu, menjauhi pusat kotak, sehingga ada ruang untuk seorang.
export function longgarkan(t, kotak) {
  for (let i = 0; i < 4; i++) {
    const k = kotak.find((k) => !k.lalu && t.x > k.x0 - BUCU && t.x < k.x1 + BUCU && t.z > k.z0 - BUCU && t.z < k.z1 + BUCU);
    if (!k) return;
    const px = (k.x0 + k.x1) / 2, pz = (k.z0 + k.z1) / 2, l = Math.hypot(t.x - px, t.z - pz) || 1, dx = (t.x - px) / l || 1e-6, dz = (t.z - pz) / l || 1e-6;
    const jauh = Math.min(((k.x1 - k.x0) / 2 + BUCU) / Math.abs(dx), ((k.z1 - k.z0) / 2 + BUCU) / Math.abs(dz)) + 0.02;
    t.x = px + dx * jauh; t.z = pz + dz * jauh;
  }
}

// had: { x0, x1, z0, z1 } kawasan misi. kotak: halangan enjin.
export function binaPeta(had, kotak) {
  const halangan = kotak.filter((k) => !k.lalu), x0 = had.x0 - 1, z0 = had.z0 - 1, L = Math.ceil((had.x1 + 1 - x0) / SEL) + 1, P = Math.ceil((had.z1 + 1 - z0) / SEL) + 1;
  const sekat = new Uint8Array(L * P), nilai = new Float32Array(L * P), dari = new Int32Array(L * P), cop = new Uint32Array(L * P);
  let giliran = 0;
  const kx = (i) => x0 + (i % L) * SEL, kz = (i) => z0 + Math.floor(i / L) * SEL;
  for (const k of halangan) {
    const a0 = Math.max(0, Math.ceil((k.x0 - BUCU - x0) / SEL)), a1 = Math.min(L - 1, Math.floor((k.x1 + BUCU - x0) / SEL));
    const b0 = Math.max(0, Math.ceil((k.z0 - BUCU - z0) / SEL)), b1 = Math.min(P - 1, Math.floor((k.z1 + BUCU - z0) / SEL));
    for (let b = b0; b <= b1; b++) sekat.fill(1, b * L + a0, b * L + a1 + 1);
  }
  const terang = (ax, az, bx, bz) => !halangan.some((k) => potong(k, ax, az, bx, bz));
  // sel lapang yang paling dekat dengan titik, dan boleh dicapai lurus daripadanya jika ada
  function sel(x, z) {
    const a = Math.round((x - x0) / SEL), b = Math.round((z - z0) / SEL);
    let baik = -1, had = Infinity;
    for (let j = b - 3; j <= b + 3; j++) for (let i = a - 3; i <= a + 3; i++) {
      if (i < 0 || j < 0 || i >= L || j >= P || sekat[j * L + i]) continue;
      const n = j * L + i, d = Math.hypot(kx(n) - x, kz(n) - z) + (terang(x, z, kx(n), kz(n)) ? 0 : 10);
      if (d < had) { had = d; baik = n; }
    }
    return baik;
  }
  const JIRAN = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
  // A* pada grid, kemudian diluruskan. Pulangkan titik-titik perantaraan ([] jika lurus), atau null jika tiada jalan.
  function cari(ax, az, bx, bz) {
    const mula = sel(ax, az), akhir = sel(bx, bz);
    if (mula < 0 || akhir < 0) return null;
    giliran++;
    const ex = akhir % L, ez = Math.floor(akhir / L), anggar = (i) => { const p = Math.abs(i % L - ex), q = Math.abs(Math.floor(i / L) - ez); return Math.max(p, q) + 0.4142 * Math.min(p, q); };
    const timbun = [[anggar(mula), mula]], tolak = (v) => { let i = timbun.push(v) - 1; while (i) { const o = (i - 1) >> 1; if (timbun[o][0] <= v[0]) break; timbun[i] = timbun[o]; i = o; } timbun[i] = v; };
    const ambil = () => {
      const atas = timbun[0], v = timbun.pop();
      if (timbun.length) { let i = 0; for (;;) { let a = 2 * i + 1; if (a >= timbun.length) break; if (a + 1 < timbun.length && timbun[a + 1][0] < timbun[a][0]) a++; if (timbun[a][0] >= v[0]) break; timbun[i] = timbun[a]; i = a; } timbun[i] = v; }
      return atas;
    };
    nilai[mula] = 0; dari[mula] = -1; cop[mula] = giliran;
    let jumpa = false;
    while (timbun.length) {
      const [f, n] = ambil();
      if (n === akhir) { jumpa = true; break; }
      if (f > nilai[n] + anggar(n) + 1e-3) continue;
      const a = n % L, b = Math.floor(n / L);
      for (const [i, j, c] of JIRAN) {
        const p = a + i, q = b + j, m = q * L + p;
        if (p < 0 || q < 0 || p >= L || q >= P || sekat[m] || (i && j && (sekat[b * L + p] || sekat[q * L + a]))) continue;
        const g = nilai[n] + c;
        if (cop[m] === giliran && g >= nilai[m] - 1e-6) continue;
        cop[m] = giliran; nilai[m] = g; dari[m] = n; tolak([g + anggar(m), m]);
      }
    }
    if (!jumpa) return null;
    const jalan = []; for (let n = akhir; n >= 0; n = dari[n]) jalan.push([kx(n), kz(n)]);
    jalan.reverse(); jalan.push([bx, bz]);
    const lurus = []; let x = ax, z = az;
    for (let i = 0; i < jalan.length - 1; i++) if (!terang(x, z, ...jalan[i + 1])) { lurus.push(jalan[i]); [x, z] = jalan[i]; }
    return lurus;
  }
  return { cari, terang, bilangan: kotak.length, had: (x, z) => [hadkan(x, had.x0, had.x1), hadkan(z, had.z0, had.z1)] };
}

// Laju enjin bagi setiap keadaan (kemaskiniMusuh dalam web/js/permainan.js)
const laju = (m) => m.keadaan === 'undur' ? 4.2 : m.keadaan === 'serbu' ? 2.9 : m.ditembak > 0 ? 3.8 : 2.6;

// Gerakkan setiap musuh ke titik seterusnya pada jalannya. Enjin menambah langkah lurus ke tujuan selepas ini, jadi langkah itu ditolak dahulu.
const JALAN = new WeakMap(); // jalan setiap musuh
export function ikutJalan(G, peta, dt) {
  let dicari = 0;
  for (const m of G.musuh) {
    const t = m.keadaan === 'undur' ? G.misi.undur(m) : m.keadaan === 'mara' ? m.sasaran : m.keadaan === 'serbu' ? G.pemain : null;
    if (!t) continue;
    const dx = t.x - m.x, dz = t.z - m.z, d = Math.hypot(dx, dz);
    if (d < (m.keadaan === 'serbu' ? 1.95 : 0.5)) continue;
    let J = JALAN.get(m);
    // cari semula jika tujuan berubah, halangan berubah, atau dia tidak bergerak selama satu setengah saat (contohnya dihalau dari jalannya)
    if (J && (J.masa += dt) > 1.5) { if (Math.hypot(m.x - J.x, m.z - J.z) < 0.6) J = null; else Object.assign(J, { masa: 0, x: m.x, z: m.z }); }
    if (!J || J.peta !== peta || Math.hypot(t.x - J.tx, t.z - J.tz) > (m.keadaan === 'serbu' ? 1.5 : m.keadaan === 'undur' ? 2.5 : 0.01)) { // pemain bergerak, dan tempat berundur mengikut kedudukan musuh itu sendiri
      const lurus = peta.terang(m.x, m.z, t.x, t.z);
      if (!lurus && ++dicari > 2) { JALAN.delete(m); continue; }
      J = { peta, tx: t.x, tz: t.z, titik: lurus ? [] : peta.cari(m.x, m.z, t.x, t.z) || [], i: 0, masa: 0, x: m.x, z: m.z };
      JALAN.set(m, J);
    }
    while (J.i < J.titik.length && Math.hypot(J.titik[J.i][0] - m.x, J.titik[J.i][1] - m.z) < 0.15) J.i++;
    if (J.i >= J.titik.length) continue;
    const [cx, cz] = J.titik[J.i], l = Math.hypot(cx - m.x, cz - m.z), langkah = Math.min(laju(m) * dt, l), v = laju(m) * dt;
    m.x += (cx - m.x) / l * langkah - dx / d * v; m.z += (cz - m.z) / l * langkah - dz / d * v;
  }
}
