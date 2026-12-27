// Watak nyata: model, pakaian yang boleh ditukar, dan gaya badan. Bentuk pulangannya sama seperti Dunia.binaOrang.
import * as THREE from 'three';
import { Aset } from './aset.js';
import { Pantulan } from './pantulan.js';

const V = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
const MPS = 4;                       // laju = 1 dalam permainan bersamaan kira-kira 4 meter sesaat
const JALAN = 1.35, LARI = 3.3;      // kelajuan asal klip, meter sesaat
const TEMPOH = { jalan: 1.0, lari: 0.7, diri: 4, diri_bidik: 4, tunduk_bidik: 4 };
const landai = (x, a, b) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const linear = (teks) => new THREE.Color(teks).convertSRGBToLinear();

// Kedudukan tangan kiri berbanding raifel dalam setiap klip. Sama untuk semua orang, jadi dikira sekali sahaja.
const genggaman = new Map();
function kiraGenggaman(nama, o) {
  if (genggaman.has(nama)) return genggaman.get(nama);
  const h = {}, m = new M4();
  for (const k in o.aksi) {
    berat(o, { [k]: 1 });
    m.copy(o.soket.matrixWorld).invert().multiply(o.lengan[2].matrixWorld);
    h[k] = { p: new V(), q: new Q() };
    m.decompose(h[k].p, h[k].q, new V());
  }
  genggaman.set(nama, h);
  return h;
}

function berat(o, w) {
  for (const k in o.aksi) o.aksi[k].setEffectiveWeight(w[k] || 0);
  o.campur.update(0);
  o.akar.updateWorldMatrix(true, true);
}

const _a = new V(), _b = new V(), _c = new V(), _t = new V(), _u = new V(), _q = new Q(), _q2 = new Q(), _p = new Q(), _m = new M4(), _s = new V();
// Putar satu tulang dalam ruang dunia.
function putar(tulang, q) {
  tulang.parent.getWorldQuaternion(_p);
  tulang.quaternion.premultiply(_p).premultiply(q).premultiply(_p.invert());
  tulang.updateWorldMatrix(false, true);
}
// Campuran dua klip menjauhkan tangan kiri dari kayu. IK dua tulang mengembalikannya.
function pegang(o) {
  let jumlah = 0, bil = 0;
  for (const k in o.berat) {
    const w = o.berat[k], g = o.genggam[k];
    if (w < 0.01) continue;
    jumlah += w; bil++;
    if (bil === 1) { _t.copy(g.p).multiplyScalar(w); _q2.copy(g.q); } else { _t.addScaledVector(g.p, w); _q2.slerp(g.q, w / jumlah); }
  }
  if (bil < 2) return;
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

function kosong(induk, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); induk.add(g); return g; }

function bina(nama, { warnaBaju = '#a8956a', lencana = 'polos', kantung = true, songkok = true, raifel = 'raifel-no4', warnaKulit = null, bayang = false, bidik = true } = {}) {
  const { akar, klip } = Aset.klon(nama);
  const g = new THREE.Group(), badan = new THREE.Group();
  g.add(badan); badan.add(akar);
  const bahan = new Map(); // setiap orang ada bahannya sendiri, supaya warna seorang tidak mengubah yang lain
  akar.traverse((m) => {
    if (!m.isMesh) return;
    if (!bahan.has(m.material)) {
      const b = window.Dunia.tandaLinear(m.material.clone());
      if (b.name === 'baju' || b.name === 'seluar') b.color.copy(linear(warnaBaju));
      if (b.name === 'kulit' && warnaKulit) b.color.copy(linear(warnaKulit));
      if (b.transparent) b.depthWrite = false; // kening dan bulu mata
      bahan.set(m.material, Pantulan.tambah(b));
    }
    m.material = bahan.get(m.material);
    m.castShadow = bayang && !m.material.transparent; m.receiveShadow = bayang;
    m.boundingSphere = new THREE.Sphere(new V(0, 0.9, 0), 1.3); // merangkumi semua gaya
  });
  const tunjuk = { lencana: !!lencana && songkok, songkok, rambut_atas: !songkok, kantung_peluru: kantung };
  for (const k in tunjuk) akar.getObjectByName(k).visible = tunjuk[k];

  const soket = akar.getObjectByName('soket_raifel');
  let senjata = null, hujung = null;
  if (raifel) {
    senjata = Aset.klon(raifel).akar;
    senjata.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = bayang; Pantulan.tambah(m.material); } });
    soket.add(senjata);
    hujung = senjata.getObjectByName('hujung');
  }

  // nod kosong pada ketinggian yang sama seperti watak lama, untuk kod yang membaca bahagian badan
  const pinggul = kosong(badan, 0, 0.92, 0), torsoG = kosong(pinggul, 0, 0, 0), kepalaG = kosong(torsoG, 0, 0.795, 0);
  const kaki = (s) => { const paha = kosong(pinggul, s * 0.095, -0.03, 0); return { paha, lutut: kosong(paha, 0, -0.45, 0) }; };
  const tangan = (s) => { const bahu = kosong(torsoG, s * 0.235, 0.55, 0); return { bahu, siku: kosong(bahu, 0, -0.29, 0) }; };

  const campur = new THREE.AnimationMixer(akar), aksi = {};
  for (const k of klip) aksi[k.name] = campur.clipAction(k).play();
  const o = {
    nyata: true, g, badan, pinggul, torsoG, kepalaG, kakiK: kaki(-1), kakiN: kaki(1), tanganK: tangan(-1), tanganN: tangan(1),
    senjata, hujung, fasa: Math.random(), nafas: Math.random() * 4, campur, aksi, akar, soket,
    lengan: ['upperarm_l', 'lowerarm_l', 'hand_l'].map((n) => akar.getObjectByName(n)), berat: null
  };
  o.genggam = kiraGenggaman(nama, o);
  anim(o, 0, 0, 0, bidik);
  return o;
}

// Argumen sama seperti Dunia.animOrang. laju 0..1, tunduk 0..1, bidik: raifel di bahu.
function anim(o, dt, laju, tunduk, bidik) {
  const v = laju * MPS, gerak = landai(v, 0.15, 1.0), lari = landai(v, 1.6, 2.8), diam = 1 - gerak, t = landai(tunduk, 0.05, 0.5);
  const mahu = { jalan: gerak * (1 - lari), lari: gerak * lari, diri: bidik ? 0 : diam * (1 - t), diri_bidik: bidik ? diam * (1 - t) : 0, tunduk_bidik: diam * t };
  if (!o.berat) o.berat = mahu; else for (const k in mahu) o.berat[k] += (mahu[k] - o.berat[k]) * Math.min(1, dt * 9);
  o.nafas += dt;
  o.fasa += dt * v * ((1 - lari) / (JALAN * TEMPOH.jalan) + lari / (LARI * TEMPOH.lari)); // satu pusingan = dua langkah
  for (const k in o.aksi) o.aksi[k].time = (k === 'jalan' || k === 'lari' ? (o.fasa % 1) : (o.nafas / TEMPOH[k]) % 1) * TEMPOH[k];
  berat(o, o.berat);
  if (o.senjata) pegang(o);
}

export const Orang = { bina, anim };
window.Orang = Orang;
