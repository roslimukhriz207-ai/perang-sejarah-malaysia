// Semua orang dalam setiap misi: siapa muncul bila, dan versi mana yang dilukis. Pakaian, warna dan senjata mereka disenaraikan dalam watak.js.
import * as THREE from 'three';
import { Orang } from './orang.js';
import { Malam } from './malam.js';
import { Latar } from './latar.js';
import { Krew } from './krew.js';
import { WATAK } from './watak.js';

// Dua orang di dalam setiap sampan: di haluan memegang pelita, di buritan mendayung. Baju Melayu mereka berlainan warna.
const SAMPAN = [['kampung_a', 'kampung_b'], ['kampung_b', 'kampung_a'], ['kampung_a', 'kampung_b']];
const BAJU_MELAYU = [null, null, '#8a7f6a', '#6d7a68', '#7b6a5e', '#a39c8c'];
const LANTAI = -0.42, PAPAN = [0.0225, -0.1025]; // meter: dari tempat letak misi ke lantai sampan, dan ke hadapan sehingga pinggul di atas papan duduk

let G = null, kata = null, semua = [], barisan = new Map(), simpanan = {}, bilang = {}, perahu = [];
// kata: senarai misi ini dalam watak.js; barisan: senarai musuh -> orang yang disediakan; simpanan: orang yang muncul kemudian

// Rupa seseorang mengikut jenis dan nama yang digunakan oleh misi. `ke`: orang yang ke berapa.
function set(jenis, nama, ke = 0) {
  const k = kata || WATAK['bukit-kepong'], musuh = k.musuh[jenis];
  if (musuh) return { kumpulan: musuh.kumpulan, ...musuh.rupa(ke) };
  const senarai = k.rakan[nama] || (k.jenis || {})[jenis];
  return senarai ? { ...senarai[ke % senarai.length] } : null;
}
function cipta({ kumpulan, ...rupa }) {
  const o = Orang.bina(kumpulan, { ...rupa, bayang: G.kualiti !== 'rendah', bidik: !G.jelajah });
  semua.push(o);
  return o;
}
const wajahIni = (wajah) => [...Object.values(kata.rakan), ...Object.values(kata.jenis || {})].flat().find((o) => o.wajah === wajah);

// Penyerang seterusnya. Orang yang sudah dikeluarkan daripada adegan digunakan semula; jika tiada yang bebas, seorang lagi dibina.
function ciptaMusuh(senarai) {
  const b = barisan.get(senarai), o = cipta({ kumpulan: senarai.kumpulan, ...senarai.rupa(b.length), tepi: senarai.tepi ? Malam.terangJauh : null });
  b.push(o);
  return o;
}
function ambilMusuh(jenis) {
  const senarai = kata.musuh[jenis], b = barisan.get(senarai), { wajah: w } = senarai.rupa(b.giliran++), setara = senarai.setara || (() => true);
  const sama = (o) => setara(o.wajah) === setara(w), bebas = b.filter((o) => !o.g.parent);
  let o = bebas.find((x) => x.wajah === w) || bebas.find(sama);
  while (!o) o = [ciptaMusuh(senarai)].find(sama);
  b.push(...b.splice(b.indexOf(o), 1)); // yang baru digunakan pergi ke belakang barisan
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
  const tempat = k % 2, wajah = SAMPAN[(k >> 1) % SAMPAN.length][tempat], o = cipta({ ...wajahIni(wajah), tetap: tempat ? 'duduk_dayung' : 'duduk_pelita', warnaBaju: BAJU_MELAYU[k % BAJU_MELAYU.length] });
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

// Anak perahu dalam misi lain: pendayung dan seorang yang duduk. Kedudukan perahu itu sendiri datang daripada misi.
function ciptaPerahu(b, k) {
  const o = cipta(kata.perahu.rupa(b, k));
  o.akar.position.set(0, -0.23, 0);
  if (o.tetap === 'duduk_dayung') o.soket.add(dayung());
  return o;
}

// ---------- dipanggil oleh misi ----------
// Bina semua orang yang muncul kemudian. Dalam mod jelajah tiada pertempuran, jadi hanya rakan dibina, apabila misi memintanya.
function sedia(permainan, api) {
  tamat(); G = permainan; kata = WATAK[G.misi.id];
  const kepong = G.misi.id === 'bukit-kepong';
  if (kepong) Krew.sedia(G, api, (wajah) => cipta({ ...wajahIni(wajah), senjata: 'bren', meniarap: true, topi: true }));
  for (const senarai of new Set(Object.values(kata.musuh))) barisan.set(senarai, Object.assign([], { giliran: 0 }));
  if (G.jelajah) return;
  for (const [senarai, b] of barisan) while (b.length < senarai.bilangan) ciptaMusuh(senarai);
  if (kepong) simpanan = { 'Isteri anggota polis': [cipta(set('polis', 'Isteri anggota polis'))], kampung: [0, 1, 2, 3, 4, 5].map(ciptaSampan) };
  for (const [jenis, senarai] of Object.entries(kata.jenis || {})) if (jenis !== 'kampung') simpanan[jenis] = senarai.map((r) => cipta({ ...r }));
  if (kata.perahu) for (let b = 0; b < kata.perahu.bilangan; b++) perahu.push(...Array.from({ length: kata.perahu.orang }, (_, k) => ciptaPerahu(b, k)));
}
function tamat() { Krew.tamat(); G = kata = null; semua = []; barisan = new Map(); simpanan = {}; bilang = {}; perahu = []; Orang.kosongkan(); }

const dalamAdegan = (o) => { while (o.parent) o = o.parent; return !!o.isScene; }; // gajah yang dibuang masih memegang penunggangnya

// Pengganti Dunia.binaOrang. Pulangkan null bagi watak yang tidak dikenali.
function orang(jenis, nama, opsyen = {}) {
  if (!G) return null;
  if (opsyen.perahu) return perahu[opsyen.perahu[0] * kata.perahu.orang + opsyen.perahu[1]] || null;
  const musuh = [jenis + ':' + opsyen.senjataJenis, jenis].find((k) => kata.musuh[k]);
  if (musuh && !nama) return ambilMusuh(musuh);
  const kunci = nama || jenis, ke = bilang[kunci] = (bilang[kunci] ?? -1) + 1, sedia = simpanan[kunci];
  if (sedia) { const o = sedia[ke] || sedia.find((x) => !dalamAdegan(x.g)); if (o) return o; }
  if (jenis === 'kampung' && !nama) return ciptaSampan(ke);
  const rupa = set(jenis, nama, ke);
  return rupa && cipta(rupa);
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
  renggangkan(lari); if (G.misi.susun) lari.forEach(Latar.elakKubu);
  Krew.kemaskini(dt);
  for (const o of semua) {
    if (!o.g.parent) continue;
    if (/^duduk/.test(o.tetap)) Orang.anim(o, dt, 0, 0, false); // enjin tidak menggerakkan orang di dalam perahu atau di atas gajah
    Orang.jarak(o, G.camera, G.kualiti);
  }
  if (G.bantuan) G.bantuan.forEach(letakCahaya);
}

export const Pelakon = { sedia, tamat, set, orang, lepasSampan, kemaskini, semua: () => semua };
window.Pelakon = Pelakon;
