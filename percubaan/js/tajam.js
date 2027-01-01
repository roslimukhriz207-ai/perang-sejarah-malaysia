// Ketajaman automatik: bilangan titik yang dilukis disesuaikan dengan kelajuan komputer, supaya permainan kekal lancar.
// Tahap kualiti (bayang, rumput, kesan) tidak diubah.
import { namaKad, terbina } from './kad.js';

const HAD = { tinggi: 2, sederhana: 1.25, rendah: 1.25 }; // titik bagi setiap unit skrin, dan tidak melebihi skrin sebenar
const TERENDAH = 400000, MULA_TERBINA = 1100000;          // bilangan titik
const PERLAHAN = 40, SASARAN = 48, LAPANG = 57;           // bingkai sesaat
const TAMBAH = 1.2, REHAT = 120000;                       // 20% lebih banyak titik; tunggu dua minit sebelum mencuba semula
const TUNGGU = 7;                                         // kira-kira 10 saat lancar sebelum menambah titik, kerana menukar saiz juga membuat permainan tersekat seketika

const ingat = {}; // titik terakhir bagi setiap kualiti, supaya main semula bermula dengan ketajaman yang sama
let G = null, titik = 0, saiz = 0, tempoh = [], jumlah = 0, abai = 0, lapang = 0, dahulu = null, semak = null, gagal = null, tetapHingga = 0, rehat = REHAT;

const luas = () => window.innerWidth * window.innerHeight;
const nisbahHad = () => Math.min(window.devicePixelRatio || 1, HAD[G.kualiti]);
const terbanyak = () => luas() * nisbahHad() ** 2;
const nisbah = () => Math.min(nisbahHad(), Math.sqrt(titik / luas()));
function kosongkan(n) { tempoh = []; jumlah = 0; abai = n; }

function sedia(g) {
  G = g;
  const biasa = luas() * G.renderer.getPixelRatio() ** 2, had = terbina(namaKad(G.renderer.getContext())) ? MULA_TERBINA : Infinity;
  titik = Math.min(ingat[G.kualiti] || Math.min(biasa, had), terbanyak());
  if (titik !== biasa) G.renderer.setPixelRatio(nisbah());
  saiz = luas();
  dahulu = semak = gagal = null; lapang = tetapHingga = 0; rehat = REHAT;
  kosongkan(30); // bingkai pertama menyediakan shader dan tekstur
}

function tukar(baharu) {
  titik = ingat[G.kualiti] = baharu;
  const n = nisbah();
  G.renderer.setPixelRatio(n);
  if (G.pasca) G.pasca.comp.setPixelRatio(n);
  window.dispatchEvent(new Event('resize')); // enjin mengemas kini kesan skrin dan saiz zarah
  Tajam.ubah++;
  lapang = 0; kosongkan(5); // beberapa bingkai lama masih dalam barisan kad grafik
}

// Purata tanpa 5% bingkai paling lambat, supaya satu bingkai tersekat tidak mengaburkan gambar.
function purata() {
  const t = tempoh.sort((a, b) => a - b).slice(0, tempoh.length - Math.ceil(tempoh.length * 0.05));
  return t.reduce((a, b) => a + b, 0) / t.length;
}

// Adakah bilangan titik yang lebih sedikit (ms sebingkai: sedikit) benar-benar lebih laju daripada yang lebih banyak (ms: banyak)?
const membantu = (sedikit, banyak, nisbahTitik) => banyak / sedikit >= 1 + 0.25 * (nisbahTitik - 1);

// Dipanggil pada permulaan setiap bingkai, sebelum apa-apa dilukis. Kanvas yang ditukar selepas dilukis akan berkelip kosong.
function bingkai(saat) {
  if (G.jeda || G.kalah || G.kad || G.tamat) return kosongkan(5);
  if (luas() !== saiz) { // tetingkap ditukar saiznya; enjin mengekalkan nisbah, jadi bilangan titik berubah
    saiz = luas(); titik = Math.min(saiz * G.renderer.getPixelRatio() ** 2, terbanyak());
    dahulu = semak = null; lapang = 0; kosongkan(5);
  }
  if (abai > 0) { abai--; return; }
  const ms = saat * 1000;
  tempoh.push(ms); jumlah += ms;
  if (!(jumlah >= 1500 && tempoh.length >= 12) && !(jumlah >= 4000 && tempoh.length >= 3)) return;
  const kini = performance.now(), p = purata(), fps = 1000 / p, lama = dahulu;
  kosongkan(0); dahulu = null;

  // Kurang titik sepatutnya lebih laju. Jika tidak, sebabnya mungkin bukan kad grafik (contohnya pelayar mengehadkan 30 bingkai), jadi pulangkan gambar tajam.
  // Tetapi pemain mungkin baru berpaling ke arah yang lebih berat. Jadi ukur sekali lagi pada gambar tajam sebelum membuat keputusan:
  // jika gambar tajam itu lebih perlahan, titik memang penting dan boleh dikurangkan semula di bawah.
  if (lama && !membantu(p, lama.p, lama.titik / titik)) {
    semak = { titik, p }; gagal = null;
    return tukar(lama.titik);
  }
  const s = semak; semak = null;
  if (s && fps < PERLAHAN && !membantu(s.p, p, titik / s.titik)) { tetapHingga = kini + rehat; rehat *= 2; }
  if (fps < PERLAHAN) {
    lapang = 0;
    const kurang = Math.max(Math.min(TERENDAH, titik), titik * fps / SASARAN);
    if (kini < tetapHingga || kurang > titik * 0.97) return;
    gagal = { titik, hingga: kini + REHAT };
    tukar(kurang); dahulu = { titik: gagal.titik, p };
  } else if (fps > LAPANG) {
    const lebih = Math.min(titik * TAMBAH, terbanyak());
    if (lebih < titik * 1.02 || (gagal && kini < gagal.hingga && lebih > gagal.titik * 0.95)) return;
    if (++lapang >= TUNGGU) tukar(lebih);
  } else lapang = 0;
}

export const Tajam = { ubah: 0, sedia, bingkai };
