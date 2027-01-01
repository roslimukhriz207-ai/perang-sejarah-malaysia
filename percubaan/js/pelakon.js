// Semua orang dalam misi Bukit Kepong: siapa memakai apa, siapa muncul bila, dan versi mana yang dilukis.
// Pakaian, warna baju, lencana dan senjata hanya senarai di bawah. Tukar di sini jika sumber yang lebih baik ditemui.
import * as THREE from 'three';
import { Orang } from './orang.js';
import { Malam } from './malam.js';
import { Latar } from './latar.js';
import { Krew } from './krew.js';

const POLIS = ['songkok', 'lencana', 'baju', 'seluar', 'tali_pinggang', 'kantung_peluru', 'stoking', 'pembalut', 'but'];
const TAMBAHAN = ['beret', 'baju', 'seluar_panjang', 'tali_pinggang', 'but'];
const LARAS = ['baju', 'seluar', 'pembalut', 'kasut_kanvas'], KAMPUNG = ['baju_kampung', 'seluar_kampung', 'kasut_kanvas'];
const WATAK = { // wajah -> [kumpulan, rupa]
  jamil: ['polis', { pakaian: [...POLIS, 'pangkat_3'] }],
  yassin: ['polis', { pakaian: [...POLIS, 'pangkat_2'] }],
  konstabel_a: ['polis', { pakaian: POLIS }],
  konstabel_b: ['polis', { pakaian: POLIS, topi: false }], // dikejutkan oleh serangan, tidak sempat memakai songkok
  tambahan_a: ['tambahan', { pakaian: TAMBAHAN }],
  tambahan_b: ['tambahan', { pakaian: TAMBAHAN }],
  isteri: ['wanita', { pakaian: ['kebaya', 'sarung_b'], warnaBaju: '#4a6f7c' }], // biru: kain berwarna krim kelihatan seperti kulit dalam cahaya api
  ibu: ['wanita', { pakaian: ['baju_kurung', 'sarung', 'selendang'], senjata: null }],
  budak_l: ['budak_l', { pakaian: ['baju', 'seluar_pendek'], senjata: null }],
  budak_p: ['budak_p', { pakaian: ['gaun'], senjata: null }],
  kampung_a: ['kampung', { pakaian: ['songkok', 'baju_melayu', 'sarung'], senjata: null }],
  kampung_b: ['kampung', { pakaian: ['baju_melayu', 'seluar'], senjata: null }]
};
// nama yang diberikan oleh misi -> wajah, mengikut turutan orang itu dibina
const NAMA = { 'Sarjan Jamil': ['jamil'], 'Koperal Mohd Yassin': ['yassin'], Konstabel: ['konstabel_a', 'konstabel_b'], 'Polis Tambahan': ['tambahan_a', 'tambahan_b'], 'Isteri anggota polis': ['isteri'] };
const JENIS = { wanita: ['ibu'], budak: ['budak_l', 'budak_p'] };

// Dua puluh empat penyerang disediakan pada permulaan: paling ramai dua belas hidup dan dua belas di tanah. Rupa mereka berulang selepas enam belas orang.
// Wajah berselang Melayu dan Cina. Setiap penyerang ketiga berpakaian kampung, setiap yang ketiga membawa Sten dan seorang dalam lapan membawa Bren,
// tetapi kiraannya berasingan, jadi tiada wajah atau kaum yang terikat pada satu jenis pakaian, penutup kepala atau senjata.
const GILIR = 'acbd';
const BERBAJU_KAMPUNG = [2, 5, 8, 11, 14], TANPA_TOPI = [3, 10, 13], BERSTEN = [1, 4, 7, 11, 14], BERBREN = [6, 13], RUPA = 16, BILANGAN = 24;
function rupaPenyerang(n) {
  const i = n % RUPA;
  const pakaian = BERBAJU_KAMPUNG.includes(i) ? [...KAMPUNG, 'ikat_kepala'] : [...LARAS, ...(TANPA_TOPI.includes(i) ? [] : ['topi_bintang']), i % 8 < 4 ? 'tali_dada' : 'beg'];
  return { wajah: 'penyerang_' + GILIR[i % 4], pakaian, senjata: BERSTEN.includes(i) ? 'sten' : BERBREN.includes(i) ? 'bren' : 'raifel-no4' };
}

// Dua orang di dalam setiap sampan: di haluan memegang pelita, di buritan mendayung. Baju Melayu mereka berlainan warna.
const SAMPAN = [['kampung_a', 'kampung_b'], ['kampung_b', 'kampung_a'], ['kampung_a', 'kampung_b']];
const BAJU_MELAYU = [null, null, '#8a7f6a', '#6d7a68', '#7b6a5e', '#a39c8c'];
const LANTAI = -0.42, PAPAN = [0.0225, -0.1025]; // meter: dari tempat letak misi ke lantai sampan, dan ke hadapan sehingga pinggul di atas papan duduk

let G = null, semua = [], musuh = [], simpanan = {}, bilang = {}, giliran = 0;

// Rupa seseorang mengikut jenis dan nama yang digunakan oleh misi. `ke`: orang yang ke berapa.
function set(jenis, nama, ke = 0) {
  if (jenis === 'pengganas') return rupaPenyerang(ke);
  const senarai = NAMA[nama] || JENIS[jenis];
  if (!senarai) return null;
  const wajah = senarai[ke % senarai.length];
  return { wajah, ...WATAK[wajah][1] };
}
function cipta(kumpulan, rupa) {
  const o = Orang.bina(kumpulan, { ...rupa, bayang: G.kualiti !== 'rendah', bidik: !G.jelajah, tepi: kumpulan === 'penyerang' ? Malam.terangJauh : null });
  semua.push(o);
  return o;
}
const cari = (wajah, tambahan) => cipta(WATAK[wajah][0], { wajah, ...WATAK[wajah][1], ...tambahan });

function ciptaMusuh() { const o = cipta('penyerang', rupaPenyerang(musuh.length)); musuh.push(o); return o; }
// Penyerang seterusnya. Orang yang sudah dikeluarkan daripada adegan digunakan semula; jika tiada yang bebas, seorang lagi dibina.
const cina = (o) => /[cd]$/.test(o.wajah);
function ambilMusuh() {
  const w = 'penyerang_' + GILIR[giliran++ % 4], sama = (o) => cina(o) === cina({ wajah: w }), bebas = musuh.filter((o) => !o.g.parent);
  let o = bebas.find((x) => x.wajah === w) || bebas.find(sama);
  while (!o) o = [ciptaMusuh()].find(sama);
  musuh.push(...musuh.splice(musuh.indexOf(o), 1)); // yang baru digunakan pergi ke belakang barisan
  Orang.mula(o, true);
  return o;
}

// ---------- pelita dan dayung ----------
function pelita() {
  const g = new THREE.Group(), besi = window.Dunia.bahan('#3a3a38'), silinder = (a, b, t, y, m) => { const j = new THREE.Mesh(new THREE.CylinderGeometry(a, b, t, 12), m); j.position.y = y; g.add(j); };
  g.name = 'pelita';
  const kaca = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.6, 0.6) });
  window.Dunia.tandaLinear(kaca);
  silinder(0.052, 0.058, 0.055, -0.245, besi); silinder(0.036, 0.042, 0.095, -0.170, kaca); silinder(0.022, 0.046, 0.045, -0.100, besi);
  g.children[1].name = 'kaca_pelita';
  const tangkai = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.0025, 5, 18, Math.PI), besi); tangkai.scale.y = 1.9; tangkai.position.y = -0.098; g.add(tangkai);
  return g;
}
function dayung() {
  const g = new THREE.Group(), kayu = window.Dunia.bahan('#4a3826');
  g.name = 'dayung';
  const batang = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 1.30, 8), kayu); batang.rotation.x = Math.PI / 2; batang.position.z = 0.15; g.add(batang);
  const bilah = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), kayu); bilah.scale.set(0.075, 0.011, 0.24); bilah.position.z = 0.88; g.add(bilah);
  return g;
}
function ciptaSampan(k) {
  const tempat = k % 2, wajah = SAMPAN[(k >> 1) % SAMPAN.length][tempat], o = cari(wajah, { tetap: tempat ? 'duduk_dayung' : 'duduk_pelita', warnaBaju: BAJU_MELAYU[k % BAJU_MELAYU.length] });
  o.akar.position.set(0, LANTAI, PAPAN[tempat]);
  o.g.rotation.y = -Math.PI / 2; // sampan bergerak ke arah -x
  o.soket.add(tempat ? dayung() : pelita());
  return o;
}
// Cahaya pelita yang dilukis oleh misi mengikut pelita di tangan.
function letakCahaya(sampan) {
  const kaca = sampan.getObjectByName('kaca_pelita'), cahaya = sampan.children.find((c) => c.isSprite);
  if (kaca && cahaya) sampan.worldToLocal(kaca.getWorldPosition(cahaya.position));
}

// ---------- dipanggil oleh misi ----------
// Bina semua orang yang muncul kemudian. Dalam mod jelajah tiada pertempuran, jadi hanya anggota polis dibina, apabila misi memintanya.
function sedia(permainan, api) {
  tamat(); G = permainan;
  Krew.sedia(G, api, (wajah) => cari(wajah, { senjata: 'bren', meniarap: true, topi: true }));
  if (G.jelajah) return;
  while (musuh.length < BILANGAN) ciptaMusuh();
  simpanan = { 'Isteri anggota polis': [cari('isteri')], wanita: [cari('ibu')], budak: [cari('budak_l'), cari('budak_p')], kampung: [0, 1, 2, 3, 4, 5].map(ciptaSampan) };
}
function tamat() { Krew.tamat(); G = null; semua = []; musuh = []; simpanan = {}; bilang = {}; giliran = 0; Orang.kosongkan(); }

// Pengganti Dunia.binaOrang. Pulangkan null di luar misi ini, atau bagi watak yang tidak dikenali.
function orang(jenis, nama) {
  if (!G) return null;
  if (jenis === 'pengganas') return ambilMusuh();
  const kunci = nama || jenis, ke = bilang[kunci] = (bilang[kunci] ?? -1) + 1;
  if (simpanan[kunci]?.[ke]) return simpanan[kunci][ke];
  if (jenis === 'kampung') return ciptaSampan(ke);
  const rupa = set(jenis, nama, ke);
  return rupa && cari(rupa.wajah);
}

// Peringkat akhir diulang: misi membina tiga sampan sekali lagi, jadi keluarkan yang lama dan gunakan semula orang di dalamnya.
function lepasSampan() {
  if (!G || !G.bantuan) return;
  for (const s of G.bantuan) { G.scene.remove(s); for (const o of semua) if (o.g.parent === s) s.remove(o.g); }
  G.bantuan = null; delete bilang.kampung;
}

// Orang yang berlari ke arah yang sama tidak bertindih: yang di belakang menunggu sedikit.
const RENGGANG = 0.65;
// baki jarak ke penghujung laluan; laluan: titik yang belum dituju, daripada misi
const baki = (r) => [r.tuju, ...(r.laluan || [])].filter(Boolean).reduce(([j, x, z], t) => [j + Math.hypot(t.x - x, t.z - z), t.x, t.z], [r.selepas ? 9 : 0, r.x, r.z])[0];
function renggangkan(lari) {
  for (const r of lari) if (r.tuju) for (const q of lari) {
    const dx = r.x - q.x, dz = r.z - q.z, d = Math.hypot(dx, dz);
    if (q === r || d >= RENGGANG || !d || baki(q) > baki(r)) continue;
    r.x += dx / d * (RENGGANG - d); r.z += dz / d * (RENGGANG - d); r.o.g.position.x = r.x; r.o.g.position.z = r.z;
  }
}

// Dipanggil selepas enjin menggerakkan semua orang dan sebelum bingkai dilukis.
function kemaskini(dt) {
  if (!G) return;
  for (const m of G.musuh) if (m.keadaan === 'mati') Orang.jatuh(m.o, dt, G.kotak);
  const lari = [...G.rakan, ...(G.keluarga || [])];
  renggangkan(lari); lari.forEach(Latar.elakKubu);
  Krew.kemaskini(dt);
  for (const o of semua) {
    if (!o.g.parent) continue;
    if (o.tetap && o.kumpulan === 'kampung') Orang.anim(o, dt, 0, 0, false); // enjin tidak menggerakkan orang di dalam sampan
    Orang.jarak(o, G.camera, G.kualiti);
  }
  if (G.bantuan) G.bantuan.forEach(letakCahaya);
}

export const Pelakon = { sedia, tamat, set, orang, musuh: ambilMusuh, lepasSampan, kemaskini, semua: () => semua };
window.Pelakon = Pelakon;
