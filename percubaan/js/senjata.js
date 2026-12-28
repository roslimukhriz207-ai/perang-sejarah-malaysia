// Raifel, Sten dan tangan nyata pada pandangan pemain, menggantikan model lama di dalam kumpulan yang sama.
import * as THREE from 'three';
import { Aset } from './aset.js';
import { Pantulan } from './pantulan.js';

const V = THREE.Vector3;
const landai = (x, a, b) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const antara = (x, a, b, c, d) => landai(x, a, b) * (1 - landai(x, c, d));

const PINGGUL = new V(0.105, -0.175, -0.27);  // picu berbanding mata ketika tidak membidik
const JARAK_MATA = 0.055;                     // mata di belakang lubang pembidik
const TOLAK_MAKS = 0.025;                     // hentakan paling jauh ke arah mata ketika membidik
const TARIK = 0.092, ANGKAT = 1.15;           // perjalanan bolt (meter) dan putaran pemegangnya (radian)
const UNDUR = new V(0.075, -0.165, -0.38);    // kedudukan raifel ketika bolt ditarik: lebih jauh dari mata
const NAIK_ISI = new V(-0.045, 0.125, -0.13); // enjin menurunkan raifel ketika mengisi; ini mengekalkannya dalam pandangan
const PUTAR_ISI = [0.16, 0.10, 0.34];         // muncung ke atas dan ruang peluru menghala ke pemain, menggantikan putaran enjin (-0.5, 0, 0.6)
const LAMPU = new V(0, 0, -0.6);              // tempat cahaya kilat muncung dalam enjin, di hadapan mata
const LUT = 0.75;                             // mata tidak boleh fokus pada plat pembidik yang sangat dekat

// Lengan kanan datang dari bawah sebelah kanan ketika memegang tombol bolt atau mengisi peluru.
const LENGAN = new V(0.36, -0.28, 0.86).normalize();
const PUSING_TOMBOL = new THREE.Quaternion().setFromUnitVectors(LENGAN, new V(0.62, -0.62, 0.48).normalize());
const PUSING_ATAS = new THREE.Quaternion().setFromUnitVectors(LENGAN, new V(0.66, -0.20, 0.72).normalize());
const TOMBOL = new V(0.041, 0.0365, 0.0265), GARIS_BOLT = 0.070;
const TEMPAT = {
  kantung: { t: new V(0.10, -0.32, 0.06), q: PUSING_ATAS, m: 1 },
  atas: { t: new V(0.010, 0.135, -0.075), q: PUSING_ATAS, m: 1 },
  tekan: { t: new V(0.008, 0.100, -0.075), q: PUSING_ATAS, m: 1 }
};
// [bahagian masa, tempat tangan kanan]
const KITAR_BOLT = [[0, 'hulu'], [0.17, 'tombol'], [0.84, 'tombol'], [1, 'hulu']];
const KITAR_ISI = [[0, 'hulu'], [0.06, 'tombol'], [0.17, 'tombol'], [0.26, 'kantung'], [0.36, 'atas'], [0.40, 'tekan'], [0.43, 'atas'], [0.52, 'kantung'], [0.62, 'atas'], [0.66, 'tekan'], [0.69, 'atas'], [0.78, 'tombol'], [0.94, 'tombol'], [1, 'hulu']];

// Menggantikan model enjin di dalam kumpulan m. Bahagian yang dibaca oleh enjin (kilat, hujung, tanganKiri, kedudukan) dikekalkan.
function pasang(m, nama, pinggul, jarakMata) {
  const ud = m.userData, senjata = Aset.klon(nama).akar, tangan = Aset.klon('tangan').akar;
  const kanan = tangan.getObjectByName('kanan'), kiri = tangan.getObjectByName('kiri');
  m.traverse((o) => { if (o.isMesh) o.visible = false; });
  m.scale.setScalar(1);
  const isian = new THREE.Group(); // berputar di dalam kumpulan enjin, supaya pusingan ketika mengisi boleh dibetulkan
  m.add(isian);
  isian.add(senjata, kanan, ud.tanganKiri); ud.tanganKiri.add(kiri);
  for (const o of [senjata, kanan, kiri]) o.traverse((x) => { if (x.isMesh) { x.frustumCulled = false; x.castShadow = x.receiveShadow = false; Pantulan.tambah(x.material); } });
  ud.hujung = senjata.getObjectByName('hujung');
  ud.hujung.add(ud.kilat);

  const bidik = senjata.getObjectByName('pembidik').position;
  const posBidik = new V(-bidik.x, -bidik.y, -bidik.z - jarakMata);
  ud.posPinggul.copy(pinggul); ud.posBidik.copy(posBidik);

  const plat = senjata.getObjectByName('pembidik_plat');
  plat.material = Pantulan.tambah(window.Dunia.tandaLinear(plat.material.clone()));
  plat.material.transparent = true;

  // Dalam gelap bilah pejera hilang di hadapan hutan. Kilauan keluli yang nipis pada bilahnya membolehkan pemain membidik.
  const kilau = new THREE.Mesh(new THREE.BoxGeometry(0.0017, 0.0095, 0.0003), new THREE.MeshBasicMaterial({ transparent: true }));
  kilau.material.color.setRGB(0.16, 0.18, 0.19); window.Dunia.tandaLinear(kilau.material);
  kilau.position.set(0, -0.0048, 0.0043); kilau.frustumCulled = false; kilau.name = 'kilau_pejera';
  senjata.getObjectByName('pejera').add(kilau);

  // tangan kanan bergerak antara tempat yang bernama. t: titik cengkaman, q: putaran, m: 1 = mencubit, 0 = memegang senjata
  const cengkam = tangan.getObjectByName('cengkam').position.clone(), hulu = { t: cengkam, q: new THREE.Quaternion(), m: 0 }, titik = new V();
  const gaya = kanan.morphTargetDictionary, pegang = nama === 'sten' ? gaya.sten : -1;
  function gerakTangan(kitar, tempat, x) {
    let i = 0;
    while (i < kitar.length - 2 && x > kitar[i + 1][0]) i++;
    const [t0, a] = kitar[i], [t1, b] = kitar[i + 1], dari = tempat[a], ke = tempat[b], k = landai(x, t0, t1);
    kanan.quaternion.slerpQuaternions(dari.q, ke.q, k);
    titik.lerpVectors(dari.t, ke.t, k);
    kanan.position.copy(cengkam).applyQuaternion(kanan.quaternion).negate().add(titik);
    const cubit = dari.m + (ke.m - dari.m) * k;
    kanan.morphTargetInfluences[gaya.tombol] = cubit;
    if (pegang >= 0) kanan.morphTargetInfluences[pegang] = 1 - cubit;
  }
  const lut = (k) => { plat.material.opacity = 1 - (1 - LUT) * landai(k, 0.5, 1); };
  const terang = (k) => { kilau.material.opacity = k; kilau.visible = k > 0.01; };
  return { ud, senjata, kanan, kiri, isian, posBidik, hulu, gerakTangan, lut, terang };
}

// m: kumpulan model raifel daripada enjin
function gantiRaifel(m) {
  const { ud, senjata: raifel, isian, posBidik, hulu, gerakTangan, lut, terang } = pasang(m, 'raifel-no4', PINGGUL, JARAK_MATA);
  const bolt = raifel.getObjectByName('bolt');
  const bolt0 = bolt.position.clone(), paksi = new V(0, 0, 1);
  const tombol = { t: new V(), q: PUSING_TOMBOL, m: 1 };
  const tempat = { ...TEMPAT, hulu, tombol }, e = new THREE.Euler(), q = new THREE.Quaternion();

  // buka: 0 tutup, 1 pemegang diangkat; tarik: 0 hadapan, 1 belakang
  function gerakBolt(buka, tarik) {
    bolt.rotation.z = buka * ANGKAT;
    bolt.position.z = bolt0.z + tarik * TARIK;
    tombol.t.copy(TOMBOL); tombol.t.y -= GARIS_BOLT;
    tombol.t.applyAxisAngle(paksi, buka * ANGKAT); tombol.t.y += GARIS_BOLT; tombol.t.z += tarik * TARIK;
  }

  function kemaskini(G) {
    const dipegang = G.senjata === 'raifel';
    const k = dipegang && G.bolt > 0 ? 1 - G.bolt / 0.7 : 0, isi = dipegang && G.isi > 0 ? 1 - G.isi / G.isiJumlah : 0;
    if (isi) {
      // bolt dibuka, dua klip lima butir ditekan masuk, bolt ditutup
      gerakBolt(antara(isi, 0.06, 0.10, 0.90, 0.94), antara(isi, 0.10, 0.17, 0.82, 0.90));
      gerakTangan(KITAR_ISI, tempat, isi);
    } else {
      gerakBolt(antara(k, 0.17, 0.30, 0.71, 0.84), antara(k, 0.30, 0.47, 0.51, 0.71));
      gerakTangan(KITAR_BOLT, tempat, k);
    }
    const s = Math.sin(isi * Math.PI);
    isian.quaternion.setFromEuler(e.set(-0.5 * s, 0, 0.6 * s)).invert().multiply(q.setFromEuler(e.set(PUTAR_ISI[0] * s, PUTAR_ISI[1] * s, PUTAR_ISI[2] * s)));
    // tangan kiri menampung berat raifel lebih dekat dengan kelopak ketika mengisi
    ud.tanganKiri.position.z = 0.055 * antara(isi, 0, 0.12, 0.86, 1);
    // raifel dijauhkan dari mata ketika bolt ditarik, dan hentakan tidak menembusi kamera
    const undur = antara(k, 0, 0.17, 0.82, 1);
    ud.posBidik.lerpVectors(posBidik, UNDUR, undur); ud.posBidik.z -= Math.max(0, G.sentak * 0.06 - TOLAK_MAKS) * (1 - undur);
    ud.posPinggul.lerpVectors(PINGGUL, UNDUR, undur).addScaledVector(NAIK_ISI, s);
    terang(landai(G.bidik * (1 - undur), 0.5, 1) * (1 - G.subuh)); lut(G.bidik * (1 - undur));
    if (G.senjata === 'raifel') G.lampuModel.position.copy(LAMPU);
  }
  gerakBolt(0, 0); gerakTangan(KITAR_BOLT, tempat, 0);
  return { kemaskini };
}

// ---------- Sten Mk II ----------
const PINGGUL_STEN = new V(0.115, -0.165, -0.25);
const JARAK_MATA_STEN = 0.10;                 // pembidik Sten di hujung belakang badan, jadi mata lebih jauh daripadanya
const GERAK_BOLT = 0.110;                     // bolt terbuka: tertahan di belakang, ke depan ketika menembak
const NAIK_STEN = new V(-0.03, 0.115, -0.09), PUTAR_STEN = [0.12, -0.16, -0.10];
// tangan mencubit pemegang bolt dari atas sebelah kanan ketika bolt di belakang. Dicari dengan mengukur jarak setiap titik tangan ke pemegang dan badan senapang.
const PEMEGANG = new V(0.0323, 0.0956, -0.0421), PUSING_PEMEGANG = new THREE.Quaternion(0.6249, 0.0166, 0.6240, 0.4689).normalize();
const TEPI = new V(0.095, 0.075, 0.035);      // tangan mengelilingi badan senapang di sebelah kanan, bukan menembusinya
// [bahagian masa mengisi, sejauh mana tangan kiri memegang kelopak, alihan kelopak dan tangan]
const TUKAR_KELOPAK = [[0, 0, [0, 0, 0]], [0.12, 1, [0, 0, 0]], [0.24, 1, [-0.13, 0, 0]], [0.36, 1, [-0.20, -0.30, 0.10]], [0.42, 1, [-0.20, -0.30, 0.10]], [0.54, 1, [-0.13, 0, 0]], [0.64, 1, [0, 0, 0]], [0.80, 0, [0, 0, 0]], [1, 0, [0, 0, 0]]];
const KITAR_KOKANG = [[0, 'hulu'], [0.58, 'hulu'], [0.67, 'tepi'], [0.75, 'pemegang'], [0.86, 'pemegang'], [0.93, 'tepi'], [1, 'hulu']];

// m: kumpulan model Sten daripada enjin. Kerosakan, kelajuan dan bilangan peluru kekal dalam enjin.
function gantiSten(m) {
  const { ud, senjata: sten, kiri, isian, posBidik, hulu, gerakTangan, lut, terang } = pasang(m, 'sten', PINGGUL_STEN, JARAK_MATA_STEN);
  const bolt = sten.getObjectByName('bolt'), kelopak = sten.getObjectByName('kelopak'), bolt0 = bolt.position.z, kelopak0 = kelopak.position.clone();
  const pemegang = { t: PEMEGANG.clone(), q: PUSING_PEMEGANG, m: 1 }, tepi = { t: TEPI, q: new THREE.Quaternion().slerp(PUSING_PEMEGANG, 0.5), m: 0.6 }, tempat = { hulu, tepi, pemegang }, gaya = kiri.morphTargetDictionary;
  const e = new THREE.Euler(), q = new THREE.Quaternion(), dari = new V(), ke = new V();

  // tangan kiri: dari sarung laras ke kelopak, mencabutnya, mengambil yang baharu dari kantung, kemudian kembali
  function tukarKelopak(x) {
    let i = 0;
    while (i < TUKAR_KELOPAK.length - 2 && x > TUKAR_KELOPAK[i + 1][0]) i++;
    const [t0, a, p] = TUKAR_KELOPAK[i], [t1, b, r] = TUKAR_KELOPAK[i + 1], k = landai(x, t0, t1), pegang = a + (b - a) * k;
    kiri.morphTargetInfluences[gaya.sten] = 1 - pegang; kiri.morphTargetInfluences[gaya.kelopak] = pegang;
    ud.tanganKiri.position.lerpVectors(dari.fromArray(p), ke.fromArray(r), k);
    kelopak.position.copy(kelopak0).add(ud.tanganKiri.position);
  }

  function kemaskini(G) {
    const dipegang = G.senjata === 'sten', st = G.peluru.sten, selang = window.SENJATA_DEF.sten.selang;
    const isi = dipegang && G.isi > 0 ? 1 - G.isi / G.isiJumlah : 0, kosong = st.kelopak === 0;
    // bolt melantun sekali bagi setiap peluru. Apabila kelopak kosong ia berhenti di depan, dan ditarik semula selepas mengisi.
    const t = dipegang && G.selangTembak > 0 ? 1 - Math.min(G.selangTembak / selang, 1) : 1;
    const depan = kosong ? 1 - landai(isi, 0.76, 0.85) : antara(t, 0, 0.25, 0.30, 0.85);
    bolt.position.z = bolt0 - depan * GERAK_BOLT;
    pemegang.t.z = PEMEGANG.z - depan * GERAK_BOLT;
    gerakTangan(KITAR_KOKANG, tempat, kosong ? isi : 0);
    tukarKelopak(isi);
    const s = Math.sin(isi * Math.PI);
    isian.quaternion.setFromEuler(e.set(-0.5 * s, 0, 0.6 * s)).invert().multiply(q.setFromEuler(e.set(PUTAR_STEN[0] * s, PUTAR_STEN[1] * s, PUTAR_STEN[2] * s)));
    ud.posBidik.copy(posBidik); ud.posBidik.z -= Math.max(0, G.sentak * 0.02 - TOLAK_MAKS);
    ud.posPinggul.copy(PINGGUL_STEN).addScaledVector(NAIK_STEN, s);
    terang(landai(G.bidik, 0.5, 1) * (1 - G.subuh)); lut(G.bidik);
    // lampu enjin tetap pada LAMPU, iaitu terlalu dekat dengan kelopak di sisi Sten
    if (dipegang) ud.hujung.getWorldPosition(G.lampuModel.position);
  }
  gerakTangan(KITAR_KOKANG, tempat, 0); tukarKelopak(0);
  return { kemaskini };
}

export const Senjata = { gantiRaifel, gantiSten };
