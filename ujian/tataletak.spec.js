// Susun atur Bukit Kepong dalam percubaan, mengikut peta serangan (docs/rujukan/bukit-kepong.md, peta C).
// Nombornya dibaca daripada misi.susun, dan kotak pejalnya daripada permainan yang sedang berjalan.
'use strict';
const fs = require('fs');
const path = require('path');
const { test, expect } = require('./bantu');

const PERCUBAAN = 'binaan/percubaan', AKAR = path.join(__dirname, '..');
const sumber = (f) => fs.readFileSync(path.join(AKAR, f), 'utf8');
const ASAL = sumber('web/js/misi/bukit-kepong.js'), BAHARU = sumber('percubaan/js/misi/bukit-kepong.js');

async function mula(p, mod) {
  await p.buka({ akar: PERCUBAAN });
  await p.mula('darurat', mod);
  await p.keadaan(() => {
    const S = window.MISI['bukit-kepong'].susun, G = window.__uji.G();
    const jarakKotak = (x, z, k) => Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1));
    const milik = new Set(Object.values(G.perlindungan).flat().map((t) => t.kotak)), pelindung = (k) => milik.has(k); // kotak di hadapan setiap titik perlindungan musuh
    const pejal = G.kotak.filter((k) => !k.lalu), tetap = pejal.filter((k) => !pelindung(k));
    const dekat = (x, z, senarai = pejal) => Math.min(...senarai.map((k) => jarakKotak(x, z, k)));
    const sisi = (a, b, c, d, e, f) => Math.sign((c - a) * (f - b) - (d - b) * (e - a));
    const silang = ([a, b], [c, d], [e, f, g, h]) => sisi(a, b, c, d, e, f) !== sisi(a, b, c, d, g, h) && sisi(e, f, g, h, a, b) !== sisi(e, f, g, h, c, d);
    window.__L = { S, G, pejal, tetap, dekat, silang };
  });
}

test.describe('susun atur mengikut peta', () => {
  test('setiap tempat orang berdiri tidak berada di dalam kotak pejal', async ({ p }) => {
    await mula(p);
    const h = await p.keadaan(() => {
      const { S, G, tetap, dekat } = window.__L, salah = [];
      const semak = (nama, x, z, had, senarai) => { const d = dekat(x, z, senarai); if (d < had) salah.push([nama, x, z, +d.toFixed(2)]); };
      for (const [n, { x, z }] of Object.entries({ ...S.posisi, ...Object.fromEntries(Object.entries(S.mula).map(([k, v]) => ['mula ' + k, v])) })) semak(n, x, z, 0.35);
      for (const [n, { x, z, y }] of Object.entries(S.orang)) if (!y) semak(n, x, z, 0.3);
      for (const r of G.rakan) if (!r.y) semak(r.nama, r.x, r.z, 0.4);
      for (const [n, senarai] of Object.entries(S.perlindungan)) for (const [x, z] of senarai) semak(n, x, z, 1.3, tetap);
      return { salah, rakan: G.rakan.length };
    });
    expect(h).toEqual({ salah: [], rakan: 6 });
  });

  test('setiap penyerang nampak kubu yang diserangnya', async ({ p }) => {
    await mula(p);
    const salah = await p.keadaan(() => {
      const { S, tetap } = window.__L, salah = [];
      // mata penyerang 1.45 m, dada pemain yang berdiri 1.5 m: sama seperti enjin
      const garis = ([ax, az], [bx, bz]) => tetap.find((k) => {
        for (let t = 0.03; t < 0.97; t += 0.002) { const x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1 && 1.45 + 0.05 * t < k.y1) return true; }
        return false;
      });
      const semak = (nama, senarai, ke) => senarai.forEach((q) => { const { x, z } = S.posisi[ke]; if (garis(q, [x, z])) salah.push([nama, q, ke]); });
      for (const n of ['selatanJauh', 'selatanTengah', 'selatanDekat', 'timurJauh', 'timurDekat', 'sungaiTimur', 'sungaiBarat']) semak(n, S.perlindungan[n], S.sasaran[n]);
      for (const [n, titik] of Object.entries(S.tenggara)) semak(n, titik.map(([set, i]) => S.perlindungan[set][i]), 'timur');
      for (const n of ['timurJauh', 'timurDekat']) semak(n + ', peringkat 4', S.perlindungan[n], 'sungai');
      return salah;
    });
    expect(salah).toEqual([]);
  });

  test('tiada penyerang merentas kawat yang belum dipotong', async ({ p }) => {
    await mula(p);
    const h = await p.keadaan(() => {
      const { S, G, silang } = window.__L, misi = G.misi, salah = []; let laluan = 0;
      for (const arah of ['selatan', 'tenggara', 'timur', 'sungai', 'sungaiBarat']) {
        const set = misi.laluan(arah).map((n) => G.perlindungan[n].map((t) => [t.x, t.z])), asal = Array.from({ length: 40 }, () => G.titikMuncul[misi.asalArah(arah)]()).map((t) => [t.x, t.z]);
        const undur = set.map((s) => s.map(([x, z]) => { const u = misi.undur({ arah, x, z }); return [[x, z], [u.x, u.z]]; })).flat();
        const langkah = [asal, ...set].slice(0, -1).flatMap((a, i) => a.flatMap((q) => set[i].map((r) => [q, r])));
        for (const [a, b] of [...langkah, ...undur]) { laluan++; for (const s of S.pagar) if (silang(a, b, s)) salah.push([arah, a, b, s]); }
      }
      return { salah, cukup: laluan > 400 };
    });
    expect(h).toEqual({ salah: [], cukup: true });
  });

  test('mesej bantu keluarga muncul hanya apabila pemain memandang berek, dan penandanya di tangga berek', async ({ p }) => {
    await mula(p); await p.kePeringkat(3); await p.maju(200);
    const h = await p.keadaan(() => {
      const { S, G, dekat } = window.__L, { guna } = window.__uji, { berek, balai } = S.bina, t = S.posisi.keluarga, kotak = balai.kotak[0], h = { kosong: [], salah: [], bil: 0 };
      // tiga tangga: di tengah barisan, dan sepertiga panjangnya ke kiri dan ke kanan (alat/model/bangunan.py)
      h.tangga = Math.min(...[-1, 0, 1].map((k) => Math.hypot(t.x - (berek.x + k * berek.w / 3), t.z - (berek.z - berek.d / 2 - 0.73)))); // jarak penanda dari kaki tangga
      h.penanda = [G.objektif.sasaran.x === t.x, G.objektif.sasaran.z === t.z];
      const teks = () => { const e = document.getElementById('petunjuk'); return e.hidden ? '' : e.textContent; };
      const pandang = (x, z, tx, tz) => { Object.assign(G.pemain, { x, z, vx: 0, vz: 0, kebal: 99, nyawa: 100 }); G.yaw = Math.atan2(x - tx, z - tz); window.__maju(17); return teks(); };
      const api = []; for (let i = 0; i <= 6; i++) api.push([kotak.x0 + (kotak.x1 - kotak.x0) * i / 6, kotak.z1], [kotak.x0, kotak.z0 + (kotak.z1 - kotak.z0) * i / 6], [kotak.x1, kotak.z0 + (kotak.z1 - kotak.z0) * i / 6]);
      for (let x = t.x - 2; x <= t.x + 2; x += 0.5) for (let z = -15; z <= -13; z += 0.5) {
        const d = Math.hypot(x - t.x, z - t.z); if (d > 2.2 || dekat(x, z) < 0.35) continue;
        h.bil++;
        for (const [ax, az] of api) { const m = pandang(x, z, ax, az); if (m) h.salah.push([x, z, ax, az, m]); guna(); if (G.keluargaKeluar) { h.salah.push('E berfungsi'); G.keluargaKeluar = false; } }
        if (d > 1.4 && z < -13.2) { const m = pandang(x, z, t.x, t.z); if (m !== '[E] Bantu keluarga keluar') h.kosong.push([x, z, m]); }
      }
      pandang(t.x, t.z - 1.8, t.x, t.z); guna(); h.keluar = G.keluargaKeluar;
      // mereka muncul di kaki tangga, di hadapan pemain, bukan di dalam pandangannya
      h.hadapan = [...G.keluarga, G.rakan.at(-1)].map((k) => Math.hypot(k.x - t.x, k.z - t.z) < 1.9 && Math.hypot(k.x - t.x, k.z - t.z + 1.8) > 1);
      return h;
    });
    expect(h.tangga).toBeLessThan(0.3); expect(h.penanda).toEqual([true, true]); expect(h.bil).toBeGreaterThan(12);
    expect(h.salah.slice(0, 5)).toEqual([]); expect(h.kosong).toEqual([]);
    expect(h.keluar).toBe(true); expect(h.hadapan).toEqual([true, true, true, true]);
  });

  test('laluan keluarga dan isteri tidak melalui dinding, kubu atau kawat', async ({ p }) => {
    await mula(p);
    const h = await p.keadaan(() => {
      const { S, G, dekat, silang } = window.__L, { API, maju } = { API: window.__uji.API, maju: window.__maju }, salah = [], pagar = [...S.pagar, ...S.pagarPutus];
      G.pemain.kebal = 1e9; G.peringkat = 2; API.seterusnya(); Object.assign(G.pemain, S.posisi.keluarga); G.yaw = Math.PI; maju(50); window.__uji.guna(); maju(20);
      const anjung = G.rakan.find((r) => r.nama === 'Konstabel' && r.laluan), lari = [...G.keluarga, G.rakan.at(-1), anjung], henti = lari.map(() => 0), dahulu = lari.map((r) => [r.x, r.z]);
      let saat = 0;
      for (; saat < 25 && lari.some((r) => r.tuju || r.selepas || r.laluan.length); saat += 0.05) {
        maju(50);
        lari.forEach((r, i) => {
          const kini = [r.x, r.z], d = dekat(r.x, r.z);
          if (d < 0.25 && !(r === anjung && saat < 1.5)) salah.push([i, saat.toFixed(1), r.x.toFixed(1), r.z.toFixed(1), d.toFixed(2)]);
          for (const s of pagar) if (silang(dahulu[i], kini, s)) salah.push([i, 'kawat', ...kini]);
          if ((r.tuju || r.selepas) && Math.hypot(kini[0] - dahulu[i][0], kini[1] - dahulu[i][1]) < 0.02) henti[i]++;
          dahulu[i] = kini;
        });
      }
      const [cx, cz] = S.kubu.sungai, [bx, bz] = S.kubu.baratlaut, w = lari[3];
      return { salah, sampai: saat < 25, dalamKubu: [Math.hypot(w.x - cx, w.z - cz) < 1.7, Math.hypot(anjung.x - bx, anjung.z - bz) < 1.7], tinggi: anjung.o.g.position.y,
        keluarga: G.keluarga.map((k) => Math.hypot(k.x - 9.5, k.z + 35) < 1.6), henti: Math.max(...henti) < 25 };
    });
    expect(h).toEqual({ salah: [], sampai: true, dalamKubu: [true, true], tinggi: 0, keluarga: [true, true, true], henti: true });
  });

  for (const mod of ['tempur', 'jelajah']) test(`pemain boleh sampai ke setiap nota, zon dan kubu (${mod})`, async ({ p }) => {
    await mula(p, mod);
    const h = await p.keadaan(() => {
      const { S, G, pejal, silang } = window.__L, g = 0.25, r = 0.38, pagar = [...S.pagar, ...S.pagarPutus];
      const kunci = (x, z) => Math.round(x / g) * 1000 + Math.round(z / g), ada = new Set(), baris = [[Math.round(G.pemain.x / g) * g, Math.round(G.pemain.z / g) * g]];
      ada.add(kunci(...baris[0]));
      const sesak = (x, z) => pejal.some((k) => Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1)) < r) || pagar.some(([a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - d)) < 0.34);
      while (baris.length) {
        const [x, z] = baris.pop();
        for (const [a, b] of [[g, 0], [-g, 0], [0, g], [0, -g]]) {
          const u = x + a, v = z + b, n = kunci(u, v);
          if (ada.has(n) || u < G.had.x0 || u > G.had.x1 || v < G.had.z0 || v > G.had.z1 || sesak(u, v) || pagar.some((s) => silang([x, z], [u, v], s))) continue;
          ada.add(n); baris.push([u, v]);
        }
      }
      const sampai = ({ x, z }, had) => { for (let a = -had; a <= had; a += g) for (let b = -had; b <= had; b += g) if (Math.hypot(a, b) <= had && ada.has(kunci(x + a, z + b))) return true; return false; };
      const titik = [...Object.entries(S.posisi), ...Object.entries(S.dokumen), ...Object.entries(S.jelajah), ...Object.entries(S.peti), ...G.zon.map((z) => [z.label, z])];
      return { gagal: titik.filter(([, t]) => !sampai(t, 1)).map(([n]) => n), bilangan: titik.length > 20, luas: ada.size > 60000 };
    });
    expect(h).toEqual({ gagal: [], bilangan: true, luas: true });
  });

  // [dari, arah melihat, sampai: di sebelah lain kawat atau tidak]
  const CUBA = [
    ['pagar timur', { x: 15.4, z: -12 }, -Math.PI / 2, false], ['pagar selatan', { x: 4, z: -2.6 }, Math.PI, false], ['pagar utara', { x: -4, z: -33.3 }, 0, false],
    ['kawat barat sebelum dipotong', { x: -17.6, z: -28 }, Math.PI / 2, false], ['bukaan barat', { x: -17.6, z: -19.5 }, Math.PI / 2, true],
    ['bukaan sungai', { x: 9.5, z: -33.6 }, 0, true], ['potongan selatan', { x: -14.5, z: -2.6 }, Math.PI, true], ['serong ke pagar timur', { x: 15.4, z: -12 }, -Math.PI / 2 + 0.9, false]
  ];
  test('pemain tidak boleh melepasi kawat kecuali melalui bukaan, sama ada berjalan atau berlari', async ({ p }) => {
    await mula(p);
    const h = await p.keadaan((cuba) => {
      const { G, S } = window.__L, input = window.__uji.input, hasil = {}, luar = (q) => q.x < -19 || q.x > 17 || q.z > -1.5 || q.z < -34.6;
      G.pemain.kebal = 1e9;
      const jalan = (dari, yaw, lari) => {
        Object.assign(G.pemain, dari, { vx: 0, vz: 0 }); G.yaw = yaw; G.pitch = 0; input.gerakZ = -1; input.lari = lari;
        for (let i = 0; i < 40; i++) window.__maju(50);
        input.gerakZ = 0; input.lari = false; window.__maju(300);
        const c = G.camera.position; if (Math.hypot(c.x - G.pemain.x, c.z - G.pemain.z) > 1e-6) hasil.kamera = 'terpisah';
        return luar(G.pemain);
      };
      for (const [nama, dari, yaw] of cuba) hasil[nama] = [jalan(dari, yaw, false), jalan(dari, yaw, true)];
      G.peringkat = 4; G.misi.peringkat[4].mula(); G.gelombang.dimunculkan = G.gelombang.jumlah = 0;
      hasil['kawat barat selepas dipotong'] = [jalan({ x: -17.6, z: -28 }, Math.PI / 2, false), jalan({ x: -17.6, z: -28 }, Math.PI / 2, true)];
      return hasil;
    }, CUBA);
    expect(h).toEqual({ ...Object.fromEntries(CUBA.map(([n, , , boleh]) => [n, [boleh, boleh]])), 'kawat barat selepas dipotong': [true, true] });
  });
});

test.describe('misi yang sama di tempat yang baharu', () => {
  // dialog(nama, teks), dan senarai lebih: [[nama, teks], ...] yang disebut antara dua kumpulan (percubaan/js/serangan.js)
  const dialog = (teks) => [...teks.matchAll(/(?:dialog\(|\[)'([^']*)', '([^']*[.!?])'/g)].map((m) => m[1] + ': ' + m[2]);
  test('dialog sama seperti permainan sekarang, kecuali arahan yang menyebut tempat dan kata-kata antara dua kumpulan penyerang', () => {
    const a = dialog(ASAL), b = dialog(BAHARU);
    expect(b.length).toBe(a.length + 2); expect(a.length).toBeGreaterThan(10);
    expect(b.filter((t) => !a.includes(t))).toEqual([
      'Sarjan Jamil: Lebih ramai lagi sedang datang! Isi peluru, cepat!',
      'Koperal Mohd Yassin: Ada satu kumpulan lagi! Jimat peluru, tembak bila mereka jelas kelihatan!',
      'Sarjan Jamil: Bangun! Kita diserang! Semua ke posisi! Ke kubu pasir selatan, cepat!',
      'Sarjan Jamil: Mereka datang dari arah jalan raya! Ambil senapang Sten dalam peti itu!',
      'Koperal Mohd Yassin: Lihat! Sampan di sungai! Orang kampung datang membantu!' // semua penyerang telah ditumpaskan, jadi tiada sesiapa yang berundur
    ]);
  });
  test('nota sejarah menyebut tempat berek dan sumber susun atur', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    const teks = await p.keadaan(() => Object.fromEntries(window.SEJARAH.catatan.map((c) => [c.id, c.teks.join(' ')])));
    expect(teks.keluarga).toContain('di berek di belakang balai'); expect(teks.keluarga).not.toContain('bersebelahan');
    expect(teks.rekaan).toMatch(/Susun atur .* mengikut lakaran .* dilukis kemudian/);
  });
  // bilangan penyerang pada setiap peringkat diuji dalam serangan.spec.js
  test('grafik asal (?asal=1) masih menggunakan susun atur asal', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN, laluan: '/?asal=1' });
    await p.mula('darurat');
    expect(await p.keadaan(() => [!!window.MISI['bukit-kepong'].susun, Object.keys(window.__uji.G().posisi)])).toEqual([false, ['depan', 'timur', 'barat', 'sungai']]);
  });
  // misi tempur dimainkan hingga tamat dalam percubaan.spec.js ('misi percubaan boleh ditamatkan')
  test('jelajah membuka semua catatan di peta baharu', async ({ p }) => {
    await p.buka({ akar: PERCUBAAN });
    await p.mula('darurat', 'jelajah');
    const titik = await p.keadaan(() => window.__uji.G().misi.jelajah.map((t) => t.id));
    expect(titik.length).toBe(11);
    for (let i = 0; i < titik.length; i++) {
      await p.keadaan((k) => { const G = window.__uji.G(), t = G.misi.jelajah[k]; Object.assign(G.pemain, { x: t.x, z: t.z }); }, i);
      await p.maju(300);
      await p.keadaan(() => { const kad = document.querySelector('#lapisCatatan.aktif button'); if (kad) kad.click(); });
      await p.maju(200);
    }
    expect(await p.keadaan(() => window.__uji.G().catatanDibuka)).toEqual(expect.arrayContaining(titik));
  });
});

// Musuh berjalan lurus ke tempat berlindung yang seterusnya, dan ditolak keluar oleh kotak. Tanpa mengelak, mereka berlari setempat di belakang karung sendiri.
test('setiap musuh sampai ke setiap tempat berlindung, dan dapat berundur', async ({ p }) => {
  await p.buka({ akar: PERCUBAAN });
  await p.mula('darurat');
  const h = await p.keadaan(() => {
    const G = window.__uji.G(), C = G.perlindungan, hasil = [], semua = [];
    G.pemain.kebal = 1e9; G.adaKedua = true; G.peringkat = 1; G.misi.peringkat[1].mula();
    for (let i = 0; i < 400 && G.musuh.length < 1; i++) { G.rakan.forEach((r) => { r.tembakSeterusnya = 2; }); document.querySelector('#lapisCatatan.aktif button')?.click(); window.__maju(100); }
    G.gelombang.dimunculkan = G.gelombang.jumlah;
    const contoh = G.musuh[0], tambah = (nama, x, z, lagi) => semua.push(Object.assign({}, contoh, { nama, x, z, tahap: 99, ditembak: 0, nyawa: 1e9 }, lagi));
    const maju = (set) => set.slice(1).forEach((n, i) => { for (const a of C[set[i]]) for (const b of C[n]) if (a !== b) tambah(`${set[i]} ${a.x},${a.z} -> ${n} ${b.x},${b.z}`, a.x, a.z, { keadaan: 'mara', sasaran: { x: b.x, z: b.z } }); });
    // laluan setiap arah, sama seperti laluan() dalam misi
    maju(['selatanJauh', 'selatanTengah', 'selatanDekat']); maju(['selatanJauh', 'selatanDekat']); maju(['selatanTengah', 'selatanJauh']); // juga terus ke hadapan atau ke belakang apabila satu barisan penuh
    maju(['tenggaraJauh', 'tenggaraDekat']); maju(['timurJauh', 'timurDekat']); maju(['timurJauh', 'sungaiTimur']); maju(['barat', 'sungaiBarat']);
    for (const [arah, sets] of Object.entries({ selatan: ['selatanJauh', 'selatanTengah', 'selatanDekat'], timur: ['timurJauh', 'timurDekat'], sungai: ['timurJauh', 'sungaiTimur'], sungaiBarat: ['barat', 'sungaiBarat'] })) {
      for (const n of sets) for (const a of C[n]) tambah(`undur ${arah} ${a.x},${a.z}`, a.x, a.z, { keadaan: 'undur', arah });
    }
    // dari tempat muncul ke set pertama: beberapa titik di setiap sisi
    for (const [asal, set] of [['selatan', 'selatanJauh'], ['timur', 'timurJauh'], ['barat', 'barat']]) for (let i = 0; i < 6; i++) for (const b of C[set]) { const t = G.titikMuncul[asal](); tambah(`muncul ${asal} ${t.x.toFixed(1)},${t.z.toFixed(1)} -> ${b.x},${b.z}`, t.x, t.z, { keadaan: 'mara', sasaran: { x: b.x, z: b.z } }); }
    for (const m of semua) { const t = m.keadaan === 'undur' ? G.misi.undur(m) : m.sasaran; m.masaHad = Math.hypot(t.x - m.x, t.z - m.z) / (m.keadaan === 'undur' ? 4.2 : 2.6) + 4; }
    G.musuh.splice(0, G.musuh.length, ...semua);
    let masa = 0; const tamat = new Set();
    for (; masa < 45; masa += 0.05) {
      G.rakan.forEach((r) => { r.tembakSeterusnya = 9; }); window.__maju(50);
      for (const m of semua) if (!tamat.has(m)) { if (m.keadaan !== 'mara' && m.keadaan !== 'undur') tamat.add(m); else if (masa > m.masaHad) { tamat.add(m); hasil.push(m.nama + ` | berhenti di ${m.x.toFixed(1)},${m.z.toFixed(1)}`); } else if (m.keadaan === 'undur') m.nyawa = 1e9; }
      for (const m of semua) if (m.keadaan === 'berlindung' || m.keadaan === 'hilang') m.keadaan = 'skrip';
      if (tamat.size === semua.length) break;
    }
    return { bil: semua.length, tamat: tamat.size, tersekat: hasil };
  });
  expect(h.bil).toBeGreaterThan(150); expect(h.tamat).toBe(h.bil);
  expect(h.tersekat, h.tersekat.length + ' tersekat').toEqual([]);
});
