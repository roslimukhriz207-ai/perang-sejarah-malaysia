// Serangan dalam semua misi percubaan: penyerang datang kumpulan demi kumpulan, bilangannya sama pada setiap tahap kesukaran,
// dan hanya peluru pemain yang menumpaskan mereka. Bilangan setiap misi diterangkan kepada pemain dalam nota.js.
'use strict';

import { binaPeta, ikutJalan, longgarkan } from './jalan.js';

const hadkan = (v, a, b) => v < a ? a : (v > b ? b : v);
const jumlahkan = (kumpulan, n = kumpulan.length) => kumpulan.slice(0, n).reduce((a, b) => a + b, 0);
const hidup = (m) => m.keadaan === 'mara' || m.keadaan === 'berlindung';

// kumpulan: { peringkat: [bilangan setiap kumpulan] }. serentak: paling ramai yang hidup pada satu masa. rehat: saat antara dua kumpulan.
// lebih: dialog bagi kumpulan kedua, ketiga, ... sebagai [nama, teks]. laluan(arah): set perlindungan dari jauh ke dekat, sama seperti misi.
export function binaSerangan({ kumpulan: KUMPULAN, serentak = 12, rehat = 10, lebih, laluan }) {
  let A = null, G = null, peta = null;

  // Satu gelombang enjin bagi setiap peringkat, dilepaskan kumpulan demi kumpulan. G.kumpulan kekal selepas pemain tewas, jadi dia bermula semula dari kumpulan yang terakhir.
  function mula(arah, jenis) {
    const kumpulan = KUMPULAN[G.peringkat];
    if (!G.kumpulan || G.kumpulan.peringkat !== G.peringkat) G.kumpulan = { peringkat: G.peringkat, ke: 0 };
    const lepas = jumlahkan(kumpulan, G.kumpulan.ke);
    A.mulaGelombang({ jumlah: 1, maks: serentak, arah, jenis });
    Object.assign(G.gelombang, { jumlah: jumlahkan(kumpulan), dimunculkan: lepas, tumpas: lepas, kumpulan, rehat: 0 });
  }
  function pertahankan(teks, opsyen) { G.teksSerangan = teks; A.setObjektif(teks, { kira: true, ...opsyen }); }
  function kemaskini(dt) {
    const W = G.gelombang, K = G.kumpulan;
    if (!W.kumpulan) { A.kemaskiniGelombang(dt); return; }
    if (K.ke < W.kumpulan.length - 1 && W.tumpas >= jumlahkan(W.kumpulan, K.ke + 1)) {
      const [nama, teks] = lebih[K.ke % lebih.length];
      A.dialog(nama, teks, 5); K.ke++; W.rehat = rehat; W.jauh = G.tembakanJauh;
      G.tembakanJauh = 0.5; G.pemain.nyawa = Math.max(G.pemain.nyawa, 70);
      A.setObjektif('Isi peluru. Kumpulan seterusnya sedang datang', { kira: true });
    }
    if (W.rehat > 0 && (W.rehat -= dt) <= 0) { G.tembakanJauh = W.jauh || 0; A.setObjektif(G.teksSerangan, { kira: true }); }
    // penyerang seterusnya hanya datang dari arah yang masih ada tempat berlindung di barisan jauh
    const giliran = W.def.arah.map((_, i, s) => s[(W.dimunculkan + i) % s.length]), arah = giliran.find((a) => G.perlindungan[laluan(a)[0]].some((t) => !t.diambil));
    if (W.rehat > 0 || !arah || W.dimunculkan >= jumlahkan(W.kumpulan, K.ke + 1)) W.selang = Math.max(W.selang, dt + 0.01);
    else W.arah = [arah];
    A.kemaskiniGelombang(dt);
  }

  // Bahagian penyerang yang sudah ditumpaskan, 0 hingga 1. Perlahan-lahan, supaya langit tidak melompat.
  function mulaFajar() { G.fajar = G.gelombang.tumpas / G.gelombang.jumlah; }
  function fajar(dt) {
    const W = G.gelombang;
    return G.fajar = Math.max(G.fajar, Math.min(G.fajar + dt * 0.02, W.jumlah ? W.tumpas / W.jumlah : 0));
  }

  // Apabila satu set penuh, enjin menghantar penyerang ke tempat yang sudah diambil. Beri dia tempat kosong yang paling dekat: di barisannya, di hadapan, atau di belakang.
  function agihTempat() {
    for (const m of G.musuh) {
      if (!hidup(m) || !m.sasaran || !m.sasaran.diambil || m.sasaran.diambil === m) continue;
      const jarak = (t) => Math.hypot(t.x - m.x, t.z - m.z);
      const kosong = laluan(m.arah).flatMap((n, tahap) => G.perlindungan[n].filter((t) => !t.diambil).map((t) => ({ t, tahap })));
      if (!kosong.length) continue;
      const { t, tahap } = kosong.reduce((a, b) => (jarak(b.t) < jarak(a.t) ? b : a));
      t.diambil = m; Object.assign(m, { sasaran: t, tahap, keadaan: 'mara' });
    }
  }
  return {
    pasang(api) { A = api; G = api.G; peta = null; },
    jumlah: Object.fromEntries(Object.entries(KUMPULAN).map(([n, k]) => [n, jumlahkan(k)])), kumpulan: KUMPULAN,
    mula, pertahankan, kemaskini, mulaFajar, fajar, hidup,
    gerak(dt) {
      if (!G.tempatLonggar) { G.tempatLonggar = true; Object.values(G.perlindungan).flat().forEach((t) => longgarkan(t, G.kotak)); }
      if (!peta || peta.bilangan !== G.kotak.length) peta = binaPeta(G.had, G.kotak);
      agihTempat(); ikutJalan(G, peta, dt);
    },
    // Peluru rakan tidak menumpaskan sesiapa: penyerang itu tunduk, dan pemain yang mesti menembaknya. Dipanggil oleh enjin (lihat alat/bina.mjs).
    rakanMengenai(m) { Object.assign(m, { mengintai: false, masa: 0, tembakDalamKitaran: 0 }); },
    // Dua belas penyerang bersama-sama tidak lebih berbahaya daripada tujuh, iaitu paling ramai sebelum ini.
    pengubahTepat() { return Math.min(1, 7 / Math.max(1, G.musuh.filter(hidup).length)); },
    // Tempat berundur di dalam had peta. Di luar had, mereka berlari setempat di tepi peta dan tidak pernah hilang.
    dalamHad({ x, z }) { const h = G.had; return { x: hadkan(x, h.x0 + 1, h.x1 - 1), z: hadkan(z, h.z0 + 1, h.z1 - 1) }; }
  };
}
