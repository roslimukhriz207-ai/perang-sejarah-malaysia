// Watak nyata: model, pakaian yang boleh ditukar, gaya badan, dan versi ringan untuk jarak jauh. Bentuk pulangannya sama seperti Dunia.binaOrang.
import * as THREE from 'three';
import { Aset } from './aset.js';
import { Pantulan } from './pantulan.js';

const V = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
const MPS = 4, MPS_KELUARGA = 3.6;   // laju = 1 dalam permainan bersamaan kira-kira 4 meter sesaat; keluarga berlari 3.6
const JATUH = ['jatuh_belakang', 'jatuh_depan', 'jatuh_sisi'];
const HAD_DEKAT = { tinggi: 18, sederhana: 12, rendah: 8 }, LEBIH = 1.5; // meter; versi dekat kekal sedikit lebih jauh daripada tempat ia bermula
const FOV = Math.tan(72 * Math.PI / 360);     // kanta permainan ketika tidak membidik
const PENUTUP = /^(songkok|beret|topi_\w+|serban|tengkolok|penutup_muka)$/, TOPI = /^(songkok|beret|topi_\w+|serban|tengkolok|ikat_kepala|lencana)$/; // PENUTUP menutup rambut di atas kepala
const BERBAJU = /^(baju|jubah|jaket)/; // tanpa salah satu daripadanya, dada dan lengan kelihatan
const KIRI_RAIFEL = new V(0, 0.037, -0.33); // tangan kiri pada raifel yang digunakan ketika membuat klip (diuji dalam aset.spec.js)
const landai = (x, a, b) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const linear = (teks) => new THREE.Color(teks).convertSRGBToLinear();

// Kedudukan tangan kiri berbanding senapang dalam setiap klip. Sama untuk semua orang dalam satu kumpulan, jadi dikira sekali sahaja.
// Klip dibuat dengan raifel; `beza` ialah jarak dari penyokong raifel ke penyokong senapang ini.
const genggaman = new Map();
function kiraGenggaman(kunci, o, beza) {
  if (genggaman.has(kunci)) return genggaman.get(kunci);
  const h = {}, m = new M4();
  for (const k in o.aksi) {
    berat(o, { [k]: 1 });
    o.akar.updateWorldMatrix(true, true);
    m.copy(o.soket.matrixWorld).invert().multiply(o.lengan[2].matrixWorld);
    h[k] = { p: new V(), q: new Q() };
    m.decompose(h[k].p, h[k].q, new V());
    if (!/_bren$/.test(k)) h[k].p.add(beza); // klip meniarap sudah dibuat untuk Bren
  }
  genggaman.set(kunci, h);
  return h;
}

function berat(o, w) {
  for (const k in o.aksi) o.aksi[k].setEffectiveWeight(w[k] || 0);
  o.campur.update(0);
}

const _a = new V(), _b = new V(), _c = new V(), _t = new V(), _u = new V(), _q = new Q(), _q2 = new Q(), _p = new Q(), _m = new M4(), _s = new V();
// Putar satu tulang dalam ruang dunia.
function putar(tulang, q) {
  tulang.parent.getWorldQuaternion(_p);
  tulang.quaternion.premultiply(_p).premultiply(q).premultiply(_p.invert());
  tulang.updateWorldMatrix(false, true);
}
// Campuran dua klip, atau senapang selain raifel, menjauhkan tangan kiri dari penyokongnya. IK dua tulang mengembalikannya.
function pegang(o) {
  let jumlah = 0, bil = 0;
  for (const k in o.berat) {
    const w = o.berat[k], g = o.genggam[k];
    if (w < 0.01) continue;
    jumlah += w; bil++;
    if (bil === 1) { _t.copy(g.p).multiplyScalar(w); _q2.copy(g.q); } else { _t.addScaledVector(g.p, w); _q2.slerp(g.q, w / jumlah); }
  }
  if (bil < 2 && o.jenisSenjata === 'raifel-no4') return;
  _m.compose(_t.divideScalar(jumlah), _q2, _s.set(1, 1, 1)).premultiply(o.soket.matrixWorld).decompose(_t, _q2, _s);
  const [atas, bawah, tangan] = o.lengan;
  _a.setFromMatrixPosition(atas.matrixWorld); _b.setFromMatrixPosition(bawah.matrixWorld); _c.setFromMatrixPosition(tangan.matrixWorld);
  const l1 = _a.distanceTo(_b), l2 = _b.distanceTo(_c), jangkau = (l1 + l2) * 0.985;
  // sasaran di luar jangkauan: tangan menggelongsor sepanjang kayu ke titik terdekat yang sampai
  _u.subVectors(_t, _a);
  if (_u.length() > jangkau) {
    const kayu = _s.setFromMatrixColumn(o.soket.matrixWorld, 2).normalize(), b = _u.dot(kayu), akar = Math.sqrt(Math.max(b * b - _u.lengthSq() + jangkau * jangkau, 0));
    _t.addScaledVector(kayu, b < 0 ? -b - akar : akar - b);
  }
  const d = Math.min(_a.distanceTo(_t), jangkau);
  const sudut = (x) => Math.acos(Math.min(Math.max((l1 * l1 + l2 * l2 - x * x) / (2 * l1 * l2), -1), 1)); // sudut siku bagi jarak bahu ke tangan
  const paksi = _u.subVectors(_a, _b).cross(_c.clone().sub(_b)).normalize();
  if (paksi.lengthSq() > 0.5) putar(bawah, _q.setFromAxisAngle(paksi, sudut(d) - sudut(_a.distanceTo(_c))));
  _c.setFromMatrixPosition(tangan.matrixWorld);
  putar(atas, _q.setFromUnitVectors(_c.sub(_a).normalize(), _u.subVectors(_t, _a).normalize()));
  bawah.getWorldQuaternion(_p);
  tangan.quaternion.copy(_p.invert().multiply(_q2));
  tangan.updateWorldMatrix(false, true);
}

// ---------- bahan dan versi jauh yang dikongsi ----------
// Orang yang berpakaian dan berwarna sama berkongsi bahan dan geometri. Warna seorang tidak mengubah orang lain, kerana warna lain mendapat salinannya sendiri.
const bahanSama = new Map(), jauhSama = new Map();
function kongsi(kunci, asal, warna) {
  if (!bahanSama.has(kunci)) {
    const b = window.Dunia.tandaLinear(asal.clone());
    if (warna) b.color.copy(warna);
    b.aoMapIntensity = 0.7; // lipatan kain yang dalam menjadi gelap, tetapi tidak hitam pekat
    if (b.transparent) b.depthWrite = false; // kening dan bulu mata
    bahanSama.set(kunci, Pantulan.tambah(b));
  }
  return bahanSama.get(kunci);
}

// Gabungkan bahagian jauh yang dipakai menjadi satu jala. Warna setiap bahagian disimpan pada bucunya, jadi satu bahan cukup untuk seluruh badan.
function gabung(kunci, bahagian) {
  if (jauhSama.has(kunci)) return jauhSama.get(kunci);
  const n = bahagian.reduce((t, [m]) => t + m.geometry.attributes.position.count, 0), segi = [], geo = new THREE.BufferGeometry();
  const isi = { position: [3, Float32Array], normal: [3, Float32Array], uv: [2, Float32Array], skinIndex: [4, Uint16Array], skinWeight: [4, Float32Array], color: [3, Float32Array] };
  for (const k in isi) geo.setAttribute(k, new THREE.BufferAttribute(new isi[k][1](n * isi[k][0]), isi[k][0]));
  let mula = 0;
  for (const [m, warna] of bahagian) {
    const a = m.geometry.attributes, bil = a.position.count;
    for (const k in isi) for (let i = 0; i < bil; i++) for (let c = 0; c < isi[k][0]; c++) geo.attributes[k].setComponent(mula + i, c, k === 'color' ? warna.getComponent(c) : a[k].getComponent(i, c));
    for (let i = 0; i < m.geometry.index.count; i++) segi.push(mula + m.geometry.index.getX(i));
    mula += bil;
  }
  geo.setIndex(segi);
  jauhSama.set(kunci, geo);
  return geo;
}

// Bayang versi dekat dilukis oleh versi jauh, yang enam kali lebih ringan. Bahan ini tidak menulis apa-apa pada gambar.
const bahanBayang = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, fog: false, side: THREE.DoubleSide, shadowSide: THREE.BackSide });
window.Dunia.tandaLinear(bahanBayang);

// Permainan baharu membina semuanya semula.
function kosongkan() {
  jauhSama.forEach((g) => g.dispose());
  jauhSama.clear(); bahanSama.clear(); rebah.clear();
}

function kosong(induk, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); induk.add(g); return g; }

// kumpulan: nama fail; wajah: orang dalam fail itu; pakaian: bahagian yang dipakai; senjata: nama fail senapang atau null;
// warna: warna lain bagi bahan kain tertentu, { baju: '#…' }; tetap: satu klip yang diulang sepanjang masa (orang di dalam perahu atau di atas gajah); meniarap: orang ini juga boleh meniarap dan merangkak dengan Bren; tepi: cahaya tepi malam bagi musuh
function bina(kumpulan, { wajah, pakaian, senjata = 'raifel-no4', warnaBaju = null, warna: warnaKain = {}, lencana = true, kantung = true, topi = true, tetap = null, meniarap = false, tepi = null, bayang = false, bidik = true } = {}) {
  const { akar, klip } = Aset.klon(kumpulan), asalJauh = Aset.jauh(kumpulan);
  const g = new THREE.Group(), badan = new THREE.Group(); // enjin menggerakkan `badan`, yang kosong; badan sebenar mengikut klipnya sendiri
  g.add(badan, akar); g.userData.wajah = wajah;
  const pakai = pakaian.filter((n) => (topi || !TOPI.test(n)) && (lencana || n !== 'lencana') && (kantung || n !== 'kantung_peluru'));
  const kulitBadan = asalJauh.kulit_penuh && !pakai.some((n) => BERBAJU.test(n)) ? 'kulit_penuh' : 'kulit_badan';
  pakai.push(kulitBadan, ...['kulit_', 'mata_', 'kening_', 'rambut_'].map((b) => b + wajah));
  if (asalJauh['rambut_atas_' + wajah] && !pakai.some((n) => PENUTUP.test(n))) pakai.push('rambut_atas_' + wajah);

  const semua = {}, { nada } = akar.getObjectByName('kulit_' + wajah).userData;
  akar.traverse((m) => { if (m.isMesh) semua[m.name] = m; });
  for (const n in semua) if (!pakai.includes(n)) semua[n].removeFromParent();
  const seragam = { kampung: ['baju_melayu'], wanita: ['kebaya'] }[kumpulan] || ['baju', 'seluar'], warna = {}, kulitJala = pakai.map((n) => {
    if (!semua[n]) throw new Error('orang.js: ' + kumpulan + ' tiada ' + n);
    return semua[n];
  });
  const { skeleton, bindMatrix, parent } = kulitJala[0]; // semua bahagian berkongsi satu rangka, jadi tulang dihantar ke kad grafik sekali sahaja
  for (const m of kulitJala) {
    const ganti = m.name === kulitBadan ? new THREE.Color(...nada) : warnaKain[m.material.name] ? linear(warnaKain[m.material.name]) : warnaBaju && seragam.includes(m.material.name) ? linear(warnaBaju) : m.material.color;
    warna[m.name] = ganti;
    m.material = kongsi([kumpulan, m.material.name, ganti.getHexString(), ganti.r.toFixed(3)].join(), m.material, ganti);
    m.skeleton = skeleton;
  }
  const bahagianJauh = pakai.filter((n) => asalJauh[n]), bahanJauh = kongsi(kumpulan + ',jauh', asalJauh.kulit_badan.material);
  bahanJauh.vertexColors = true; bahanJauh.shadowSide = THREE.BackSide;
  const jauh = new THREE.SkinnedMesh(gabung([kumpulan, ...bahagianJauh.map((n) => n + warna[n].getHexString())].join(), bahagianJauh.map((n) => [asalJauh[n], new V(warna[n].r, warna[n].g, warna[n].b)])), bahanJauh);
  jauh.name = 'jauh'; jauh.castShadow = bayang;
  const badanBayang = bayang ? new THREE.SkinnedMesh(jauh.geometry, bahanBayang) : null, bola = new THREE.Sphere(new V(0, 0.9, 0), 2.1); // merangkumi semua gaya, termasuk selepas jatuh
  for (const m of [jauh, badanBayang]) if (m) { parent.add(m); m.bind(skeleton, bindMatrix); }
  for (const m of [...kulitJala, jauh]) m.receiveShadow = bayang;

  const soket = akar.getObjectByName('soket_raifel') || null, dekat = [...kulitJala], versiJauh = [jauh];
  if (badanBayang) dekat.push(badanBayang);
  for (const m of [...dekat, jauh]) m.boundingSphere = bola;
  let senapang = null, hujung = null;
  if (senjata) {
    senapang = Aset.klon(senjata).akar;
    const [q] = Object.values(Aset.jauh(senjata)), senapangJauh = new THREE.Mesh(q.geometry, kongsi([senjata, 'jauh', !!tepi].join(), q.material));
    soket.add(senapang, senapangJauh);
    for (const a of [senapang, senapangJauh]) a.traverse((m) => { if (m.isMesh) { m.receiveShadow = bayang; Pantulan.tambah(m.material); } });
    if (tepi) tepi(senapangJauh.material);
    dekat.push(senapang); versiJauh.push(senapangJauh);
    if (bayang) { const b = new THREE.Mesh(q.geometry, bahanBayang); soket.add(b); dekat.push(b); b.castShadow = senapangJauh.castShadow = true; }
    hujung = senapang.getObjectByName('hujung');
  }
  if (badanBayang) badanBayang.castShadow = true;
  if (tepi) for (const m of [...kulitJala, jauh]) tepi(m.material);

  // nod kosong pada ketinggian yang sama seperti watak lama, untuk kod yang membaca bahagian badan
  const pinggul = kosong(badan, 0, 0.92, 0), torsoG = kosong(pinggul, 0, 0, 0), kepalaG = kosong(torsoG, 0, 0.795, 0);
  const kaki = (s) => { const paha = kosong(pinggul, s * 0.095, -0.03, 0); return { paha, lutut: kosong(paha, 0, -0.45, 0) }; };
  const tangan = (s) => { const bahu = kosong(torsoG, s * 0.235, 0.55, 0); return { bahu, siku: kosong(bahu, 0, -0.29, 0) }; };

  const campur = new THREE.AnimationMixer(akar), aksi = {}, tempoh = {}, { laju_jalan: jalan, laju_lari: lari } = akar.getObjectByName('rangka').userData;
  for (const k of klip) if (tetap ? k.name === tetap : !senapang === /_kosong$/.test(k.name) && (meniarap || !/_bren$/.test(k.name))) { aksi[k.name] = campur.clipAction(k).play(); tempoh[k.name] = k.duration; }
  const o = {
    nyata: true, tinggi: [1.85, 1.24], /* puncak kepala ketika berdiri dan ketika mencangkung, untuk tembakan */ kumpulan, wajah, g, badan, pinggul, torsoG, kepalaG, kakiK: kaki(-1), kakiN: kaki(1), tanganK: tangan(-1), tanganN: tangan(1),
    senjata: senapang, jenisSenjata: senjata, hujung, senyap: senjata === 'busur_silang', fasa: 0, nafas: 0, campur, aksi, tempoh, kelajuan: { jalan, lari }, tetap, akar, soket, dekat, jauh: versiJauh, hampir: null,
    lengan: ['upperarm_l', 'lowerarm_l', 'hand_l'].map((n) => akar.getObjectByName(n)), berat: null, jatuh: null
  };
  if (senapang) {
    const beza = senapang.getObjectByName('genggam_kiri').position.clone().sub(KIRI_RAIFEL);
    o.genggam = kiraGenggaman(kumpulan + ' ' + senjata, o, beza);
  }
  mula(o, bidik);
  return o;
}

// Kembalikan seseorang kepada keadaan asal, supaya orang yang sudah jatuh boleh muncul semula sebagai orang baharu.
function mula(o, bidik) {
  o.badan.rotation.set(0, 0, 0); o.badan.position.set(0, 0, 0);
  o.g.visible = true;
  o.berat = o.jatuh = null; o.fasa = Math.random(); o.nafas = Math.random() * 4;
  tunjuk(o, true);
  anim(o, 0, 0, 0, bidik);
}

// Tunjukkan versi dekat atau versi jauh. Kedua-duanya mengikut rangka yang sama.
function tunjuk(o, hampir) {
  if (o.hampir === hampir) return;
  o.hampir = hampir;
  for (const m of o.dekat) m.visible = hampir;
  for (const m of o.jauh) m.visible = !hampir;
}
function jarak(o, kamera, kualiti) {
  const zum = FOV / Math.tan(kamera.fov * Math.PI / 360);
  tunjuk(o, o.g.getWorldPosition(_a).distanceTo(kamera.position) / zum < HAD_DEKAT[kualiti] + (o.hampir ? LEBIH : 0));
}

// Argumen sama seperti Dunia.animOrang. laju 0..1, tunduk 0..1, bidik: senapang di bahu.
function anim(o, dt, laju, tunduk, bidik) {
  const v = laju * (o.senjata ? MPS : MPS_KELUARGA), gerak = landai(v, 0.15, 1.0), lari = landai(v, 1.6, 2.8), diam = 1 - gerak, t = landai(tunduk, 0.05, 0.5);
  const biasa = o.senjata ? { jalan: gerak * (1 - lari), lari: gerak * lari, diri: bidik ? 0 : diam * (1 - t), diri_bidik: bidik ? diam * (1 - t) : 0, tunduk_bidik: diam * t }
    : { lari_kosong: gerak, diri_kosong: diam * (1 - t), cangkung_kosong: diam * t };
  // klip tetap menggantikan semua yang lain; orang yang bangun daripada meniarap kembali kepada klip biasa
  const mahu = {};
  for (const k in o.aksi) if (!JATUH.includes(k)) mahu[k] = o.tetap ? +(k === o.tetap) : biasa[k] || 0;
  if (!o.berat) o.berat = mahu; else for (const k in mahu) o.berat[k] += (mahu[k] - o.berat[k]) * Math.min(1, dt * 9);
  o.nafas += dt;
  // satu pusingan = dua langkah. Kaki bergerak pada kelajuan badan, jadi tapak kaki tidak menggelongsor.
  const langkah = (klip, asal) => dt * v / (asal * o.tempoh[klip]);
  if (o.tempoh.jalan) o.fasa += langkah('jalan', o.kelajuan.jalan) * (1 - lari) + langkah('lari', o.kelajuan.lari) * lari;
  else if (o.tempoh.lari_kosong) o.fasa += langkah('lari_kosong', o.kelajuan.lari);
  for (const k in o.aksi) o.aksi[k].time = (/^(jalan|lari)/.test(k) ? o.fasa % 1 : (o.nafas / o.tempoh[k]) % 1) * o.tempoh[k];
  berat(o, o.berat);
  if (o.senjata && o.hampir) { o.akar.updateWorldMatrix(true, true); pegang(o); }
}

// Tempat setiap bahagian badan terhenti selepas jatuh, berbanding tempat orang itu berdiri. Rangka satu kumpulan sama, jadi dikira sekali sahaja.
const TUBUH = ['head', 'spine_03', 'pelvis', 'hand_l', 'hand_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r'], rebah = new Map();
function tempatRebah(o, klip) {
  if (!rebah.has(klip)) {
    o.aksi[klip].time = o.tempoh[klip]; berat(o, { [klip]: 1 }); o.g.updateMatrixWorld(true);
    rebah.set(klip, TUBUH.map((n) => o.g.worldToLocal(o.akar.getObjectByName(n).getWorldPosition(new V()))));
  }
  return rebah.get(klip);
}
// Pilih cara jatuh secara rawak antara yang tidak merebahkan badan ke dalam kotak: balak, tong, tunggul, kereta lembu atau dinding.
const TEBAL = 0.1; // meter dari tulang ke permukaan badan
function pilihJatuh(o, kotak) {
  const mula = Math.floor(Math.random() * JATUH.length), giliran = JATUH.map((_, i) => JATUH[(mula + i) % JATUH.length]);
  o.g.updateWorldMatrix(true, false);
  const kena = (klip) => tempatRebah(o, klip).filter((p) => { _a.copy(p); o.g.localToWorld(_a); return kotak.some((b) => b.y0 < 0.4 && _a.y < b.y1 && _a.x > b.x0 - TEBAL && _a.x < b.x1 + TEBAL && _a.z > b.z0 - TEBAL && _a.z < b.z1 + TEBAL); }).length;
  return giliran.map((klip) => [klip, kena(klip)]).reduce((a, b) => (b[1] < a[1] ? b : a))[0];
}

// Enjin hanya memutar badan yang ditumpaskan. Mainkan klip jatuh dari gaya semasa, kemudian biarkan orang itu di tanah.
function jatuh(o, dt, kotak = []) {
  if (!o.jatuh) o.jatuh = { klip: pilihJatuh(o, kotak), masa: 0, asal: { ...o.berat } };
  const j = o.jatuh, habis = o.tempoh[j.klip];
  if (j.masa >= habis) return;
  j.masa = Math.min(j.masa + dt, habis);
  const k = landai(j.masa, 0, 0.18), w = { [j.klip]: k };
  for (const n in j.asal) w[n] = j.asal[n] * (1 - k);
  o.aksi[j.klip].time = j.masa;
  berat(o, w);
}

export const Orang = { bina, mula, anim, jatuh, jarak, tunjuk, kosongkan };
window.Orang = Orang;
