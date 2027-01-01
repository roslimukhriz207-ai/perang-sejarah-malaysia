import { namaKad } from './kad.js';
import { Tajam } from './tajam.js';

// Pembilang bingkai (F3) dan ujian kelajuan 60 saat. Keputusan hanya dipaparkan pada skrin; tiada apa dihantar ke mana-mana.
const NAMA = { rendah: 'Rendah', sederhana: 'Sederhana', tinggi: 'Tinggi' };
const TEMPOH = 60000, PANAS = 500; // milisaat; setengah saat pertama tidak dikira
const TEMPAT = { x: 0, z: -9.2 };  // di belakang karung pasir hadapan dalam susun atur asal (?asal=1)
const SEPARUH = 500, SIMPAN = 20; // purata dikira setiap setengah saat; 20 yang terakhir bersamaan 10 saat
const SENARAI = 15; // bilangan bingkai tersekat yang disenaraikan

const panel = document.createElement('section');
panel.id = 'ukur'; panel.hidden = true;
panel.setAttribute('aria-label', 'Kelajuan grafik');
panel.innerHTML = '<p id="ukurKini"></p><p id="ukurAkhir"></p><p id="ukurNota" role="status"></p>' +
  '<button class="btn" id="btnUkurUji">Ujian kelajuan 60 saat</button>' +
  '<textarea id="ukurHasil" readonly rows="12" aria-label="Keputusan ujian kelajuan" hidden></textarea>' +
  '<button class="btn" id="btnUkurSalin" hidden>Salin</button>';
document.body.appendChild(panel);
const $ = (id) => document.getElementById(id);
const angka = (n) => Math.round(n).toLocaleString('en-US');

let mula = 0, dimuat = null; // permulaan bingkai ini; bilangan shader, tekstur dan geometri dalam kad grafik
let api = null, main = null, raf = 0, akhir = 0, tempoh = [], papar = 0, ujian = null;
let main10 = [], kini10 = [0, 0]; // [milisaat, bingkai] bagi setiap setengah saat bermain

// selepas balai terbakar, api mengubah kelajuan dan keputusannya tidak lagi boleh dibandingkan
const bolehUji = (G) => G.misi === window.MISI['bukit-kepong'] && !G.jelajah && G.peringkat < 3;
function nota(teks) { $('ukurNota').textContent = teks; }
function hasil(teks) { $('ukurHasil').value = teks; $('ukurHasil').hidden = $('btnUkurSalin').hidden = !teks; }

// Apa yang berlaku dalam bingkai ini. Digunakan untuk mencari sebab permainan tersekat.
function keadaanBingkai(G, kini) {
  const { programs, memory } = G.renderer.info, d = [programs.length, memory.textures, memory.geometries, Tajam.ubah], l = dimuat || d;
  dimuat = d;
  return { pemproses: kini - mula, shader: d[0] - l[0], tekstur: d[1] - l[1], geometri: d[2] - l[2], tajam: d[3] - l[3] };
}

// Purata 10 saat terakhir bermain. Jeda, catatan dan skrin tewas tidak dikira, jadi pemain boleh menekan Esc dan membacanya dengan tenang.
function kiraAkhir(G, dt) {
  if (G.jeda || G.kad || G.kalah || G.tamat) { kini10 = [0, 0]; return; }
  kini10[0] += dt; kini10[1]++;
  if (kini10[0] < SEPARUH) return;
  main10.push(kini10); main10 = main10.slice(-SIMPAN); kini10 = [0, 0];
  const laju = (l) => Math.round(1000 * l.reduce((a, x) => a + x[1], 0) / l.reduce((a, x) => a + x[0], 0)), k = G.renderer.domElement;
  $('ukurAkhir').textContent = `${Math.ceil(main10.length / 2)} saat terakhir: purata ${laju(main10)}, paling perlahan ${Math.min(...main10.map((x) => laju([x])))} · saiz lukisan ${k.width} × ${k.height}`;
}

// Enjin mendaftarkan bingkainya dahulu, jadi fungsi ini berjalan selepas bingkai itu siap dilukis.
function bingkai() {
  raf = requestAnimationFrame(bingkai);
  const G = api.G;
  if (!G || G !== main) return tutup(); // pemain keluar atau memulakan permainan lain
  const info = G.renderer.info, kini = performance.now(), dt = kini - akhir, lukisan = info.render.calls, segi = info.render.triangles;
  info.reset(); akhir = kini;
  tempoh.push(dt);
  const keadaan = keadaanBingkai(G, kini);
  if (ujian) langkahUjian(G, kini, dt, lukisan, segi, keadaan);
  kiraAkhir(G, dt);
  if (kini - papar < SEPARUH) return;
  papar = kini;
  const ms = tempoh.reduce((a, b) => a + b, 0) / tempoh.length; tempoh = [];
  $('ukurKini').textContent = `${(1000 / ms).toFixed(0)} bingkai sesaat · ${ms.toFixed(1)} ms · ${angka(lukisan)} lukisan · ${angka(segi)} segi tiga`;
  if (ujian) nota('Ujian berjalan: ' + Math.ceil((TEMPOH + PANAS - (kini - ujian.mula)) / 1000) + ' saat lagi. Jangan tekan apa-apa.');
  else if (document.pointerLockElement) nota('Tekan Esc untuk menggunakan tetikus.');
}

function buka() {
  const G = api && api.G;
  if (!G) return;
  main = G;
  panel.hidden = false;
  $('btnUkurUji').hidden = !bolehUji(G);
  $('ukurKini').textContent = '…'; $('ukurAkhir').textContent = ''; main10 = []; kini10 = [0, 0]; nota(''); hasil('');
  G.renderer.info.autoReset = false; // satu bingkai terdiri daripada beberapa laluan lukisan; kira semuanya
  G.renderer.info.reset();
  tempoh = []; dimuat = null; akhir = papar = performance.now();
  raf = requestAnimationFrame(bingkai);
}
function tutup() {
  if (panel.hidden) return;
  if (ujian) hentikan();
  cancelAnimationFrame(raf);
  panel.hidden = true;
  main.renderer.info.autoReset = true;
  main = null;
}

// ---------- ujian 60 saat ----------
// Semua yang disentuh oleh ujian disimpan, supaya permainan disambung tepat dari tempat ia ditinggalkan.
const MEDAN = ['peringkat', 'adaKedua', 'gelombang', 'kumpulan', 'teksSerangan', 'tembakanJauh', 'jadual', 'yaw', 'pitch', 'masa', 'masaMain', 'musuh', 'senjata', 'senjataSeterusnya', 'tukar', 'isi', 'isiJumlah', 'bidik'];
function tunjukSenjata(G) { for (const n of G.senjataList) G.model[n].visible = n === G.senjata; }
function simpan(G) {
  const nampak = G.musuh.map((m) => m.o.g.visible);
  G.musuh.forEach((m) => { m.o.g.visible = false; if (m.sasaran) m.sasaran.diambil = null; }); // tempat berlindung mereka boleh digunakan semasa ujian
  return { medan: Object.fromEntries(MEDAN.map((k) => [k, G[k]])), nampak, objektif: G.objektif, pemain: { ...G.pemain }, tunduk: api.input.tunduk, bidikTogol: api.input.bidikTogol, stat: { ...G.stat }, peluru: JSON.parse(JSON.stringify(G.peluru)) };
}
function pulihkan(G, s) {
  G.musuh.forEach((m) => { G.scene.remove(m.o.g); if (m.sasaran) m.sasaran.diambil = null; });
  Object.assign(G, s.medan); tunjukSenjata(G);
  Object.assign(api.input, { tunduk: s.tunduk, bidikTogol: s.bidikTogol });
  G.musuh.forEach((m, i) => { m.o.g.visible = s.nampak[i]; if (m.sasaran) m.sasaran.diambil = m; });
  Object.assign(G.pemain, s.pemain, { kebal: Math.max(2, s.pemain.kebal) });
  Object.assign(G.stat, s.stat); Object.assign(G.peluru, s.peluru);
  api.setObjektif(s.objektif.teks, s.objektif);
  senyap(G);
}
// tutup dialog pada bingkai berikutnya dan hentikan suaranya
function senyap(G) { G.dialogTamat = 0; if (window.Suara) window.Suara.henti(); }

function ujian60() {
  const G = api && api.G;
  if (!G || !bolehUji(G) || G.kalah || G.tamat || ujian) return Promise.resolve(null);
  if (G.jeda) $('btnSambung').click();
  if (panel.hidden) buka();
  if (G.kad) { nota('Tutup catatan dahulu, kemudian mulakan ujian.'); return Promise.resolve(null); }
  hasil(''); $('btnUkurUji').hidden = true;
  return new Promise((siap) => {
    ujian = { G, siap, mula: performance.now(), simpan: simpan(G), tempoh: [], lukisan: 0, segi: 0, bingkai: [] };
    Object.assign(G, { musuh: [], jadual: [], peringkat: 1, adaKedua: true });
    // setiap ujian bermula sama: berdiri, raifel di tangan, tidak membidik
    Object.assign(G, { senjata: G.senjataList[0], senjataSeterusnya: null, tukar: 0, isi: 0, bidik: 0 }); tunjukSenjata(G);
    Object.assign(api.input, { tunduk: false, bidik: false, bidikTogol: false }); G.pemain.tinggi = 1.62;
    G.misi.peringkat[1].mula();
    api.setObjektif('Ujian kelajuan sedang berjalan');
    senyap(G);
  });
}

// Bingkai yang jauh lebih lama daripada biasa, yang paling lama didahulukan, kemudian disusun mengikut masa.
function cariTersekat(bingkai, purata) {
  const s = bingkai.filter((b) => b.ms >= Math.max(60, 2.5 * purata));
  return { semua: s.length, senarai: s.sort((a, b) => b.ms - a.ms).slice(0, SENARAI).sort((a, b) => a.saat - b.saat) };
}
function barisTersekat(b) {
  const muat = ['shader', 'tekstur', 'geometri', 'tajam'].filter((k) => b[k]).map((k) => `${k} ${b[k]}`);
  return `${b.saat.toFixed(1)} s: ${b.ms} ms (pemproses ${b.pemproses} ms) · arah ${b.arah}° · ${angka(b.lukisan)} lukisan${muat.length ? ' · ' + muat.join(', ') : ''}`;
}

function langkahUjian(G, kini, dt, lukisan, segi, keadaan) {
  const u = ujian, t = kini - u.mula;
  if (G !== u.G || G.jeda || G.kalah || G.tamat || G.kad) return hentikan();
  // musuh sentiasa ada, sebanyak yang paling ramai dalam misi (dua belas, atau enam dengan ?asal=1), tetapi gelombang tidak pernah tamat. Mereka muncul lebih cepat daripada biasa, supaya seluruh ujian sama berat.
  Object.assign(G.gelombang, { tumpas: 0, dimunculkan: Math.min(G.gelombang.dimunculkan, G.gelombang.maks), selang: Math.min(G.gelombang.selang, 0.3) });
  Object.assign(G.pemain, G.misi.susun ? G.misi.susun.mula[1] : TEMPAT, { vx: 0, vz: 0, kebal: 9, nyawa: 100 });
  G.yaw = Math.PI + t / TEMPOH * 4 * Math.PI; G.pitch = -0.04; // dua pusingan penuh
  if (t < PANAS) return;
  u.tempoh.push(dt); u.lukisan += lukisan; u.segi += segi;
  u.bingkai.push({ ...keadaan, saat: (t - dt) / 1000, ms: Math.round(dt), pemproses: Math.round(keadaan.pemproses), arah: Math.round(G.yaw * 180 / Math.PI) % 360, lukisan });
  if (t < TEMPOH + PANAS) return;

  const n = u.tempoh.length, jumlah = u.tempoh.reduce((a, b) => a + b, 0), lambat = u.tempoh.sort((a, b) => b - a).slice(0, Math.ceil(n / 100)), k = G.renderer.domElement;
  const satu = (x) => Math.round(x * 10) / 10, tersekat = cariTersekat(u.bingkai, jumlah / n), pemproses = u.bingkai.reduce((a, b) => a + b.pemproses, 0) / n;
  Ukur.keputusan = {
    purata: satu(1000 * n / jumlah), terendah1: satu(1000 * lambat.length / lambat.reduce((a, b) => a + b, 0)),
    lebar: k.width, tinggi: k.height, kualiti: G.kualiti, kadGrafik: namaKad(G.renderer.getContext()), lukisan: Math.round(u.lukisan / n), segiTiga: Math.round(u.segi / n),
    tersekat: tersekat.senarai
  };
  const h = Ukur.keputusan;
  tamatkan(h);
  nota('Ujian selesai.');
  hasil(['Ujian kelajuan Bukit Kepong' + (window.Percubaan.asal ? ' (grafik asal)' : ' (percubaan)'), 'Purata: ' + h.purata + ' bingkai sesaat', '1% paling perlahan: ' + h.terendah1 + ' bingkai sesaat', 'Saiz lukisan: ' + h.lebar + ' × ' + h.tinggi,
    'Kualiti: ' + NAMA[h.kualiti], 'Kad grafik: ' + h.kadGrafik, 'Setiap bingkai: ' + angka(h.lukisan) + ' lukisan, ' + angka(h.segiTiga) + ' segi tiga',
    'Kerja pemproses: ' + satu(pemproses) + ' ms sebingkai', 'Tersekat: ' + tersekat.semua + ' kali', ...h.tersekat.map(barisTersekat)].join('\n'));
}
function tamatkan(keputusan) {
  const u = ujian; ujian = null;
  if (api.G === u.G) { pulihkan(u.G, u.simpan); $('btnUkurUji').hidden = !bolehUji(u.G); }
  u.siap(keputusan);
}
function hentikan() { tamatkan(null); nota('Ujian dihentikan sebelum tamat.'); }

async function salin() {
  const h = $('ukurHasil');
  try { await navigator.clipboard.writeText(h.value); } catch (e) { h.select(); document.execCommand('copy'); }
  nota('Keputusan sudah disalin.');
}
$('btnUkurUji').onclick = (e) => { e.currentTarget.blur(); ujian60(); }; // supaya kekunci Space tidak menekannya sekali lagi
$('btnUkurSalin').onclick = salin;
// semasa ujian, hanya F3 dan kekunci jeda berfungsi
for (const jenis of ['keydown', 'mousedown', 'wheel']) window.addEventListener(jenis, (e) => {
  if (ujian && !['F3', 'Escape', 'KeyP'].includes(e.code) && !panel.contains(e.target)) e.stopImmediatePropagation();
}, true);
window.addEventListener('keydown', (e) => {
  if (e.code !== 'F3') return;
  e.preventDefault(); // kotak carian pelayar
  if (!e.repeat) Ukur.togol();
}, true);

export const Ukur = {
  keputusan: null,
  sedia(a) { api = a; }, // dipanggil apabila mana-mana misi bermula
  mulaBingkai() { mula = performance.now(); }, // dipanggil sebelum enjin memulakan setiap bingkai
  togol() { if (panel.hidden) buka(); else tutup(); },
  tutup, ujian60
};
window.Ukur = Ukur;
