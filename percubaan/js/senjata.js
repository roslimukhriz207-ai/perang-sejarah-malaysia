// Raifel dan tangan nyata pada pandangan pemain, menggantikan model Lee-Enfield lama di dalam kumpulan yang sama.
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

// m: kumpulan model raifel daripada enjin. Bahagian yang dibaca oleh enjin (kilat, hujung, tanganKiri, kedudukan) dikekalkan.
function gantiRaifel(m) {
  const ud = m.userData, raifel = Aset.klon('raifel-no4').akar, tangan = Aset.klon('tangan').akar;
  const kanan = tangan.getObjectByName('kanan'), kiri = tangan.getObjectByName('kiri'), bolt = raifel.getObjectByName('bolt');
  m.traverse((o) => { if (o.isMesh) o.visible = false; });
  m.scale.setScalar(1);
  const isian = new THREE.Group(); // berputar di dalam kumpulan enjin, supaya pusingan ketika mengisi boleh dibetulkan
  m.add(isian);
  isian.add(raifel, kanan, ud.tanganKiri); ud.tanganKiri.add(kiri);
  for (const o of [raifel, kanan, kiri]) o.traverse((x) => { if (x.isMesh) { x.frustumCulled = false; x.castShadow = x.receiveShadow = false; Pantulan.tambah(x.material); } });
  ud.hujung = raifel.getObjectByName('hujung');
  ud.hujung.add(ud.kilat);

  const bidik = raifel.getObjectByName('pembidik').position;
  const posBidik = new V(-bidik.x, -bidik.y, -bidik.z - JARAK_MATA);
  ud.posPinggul.copy(PINGGUL); ud.posBidik.copy(posBidik);

  const plat = raifel.getObjectByName('pembidik_plat');
  plat.material = Pantulan.tambah(window.Dunia.tandaLinear(plat.material.clone()));
  plat.material.transparent = true;

  // Dalam gelap bilah pejera hilang di hadapan hutan. Kilauan keluli yang nipis pada bilahnya membolehkan pemain membidik.
  const kilau = new THREE.Mesh(new THREE.BoxGeometry(0.0017, 0.0095, 0.0003), new THREE.MeshBasicMaterial({ transparent: true }));
  kilau.material.color.setRGB(0.16, 0.18, 0.19); window.Dunia.tandaLinear(kilau.material);
  kilau.position.set(0, -0.0048, 0.0043); kilau.frustumCulled = false; kilau.name = 'kilau_pejera';
  raifel.getObjectByName('pejera').add(kilau);

  const bolt0 = bolt.position.clone(), paksi = new V(0, 0, 1), cengkam = tangan.getObjectByName('cengkam').position.clone();
  const hulu = { t: cengkam, q: new THREE.Quaternion(), m: 0 }, tombol = { t: new V(), q: PUSING_TOMBOL, m: 1 };
  const tempat = { ...TEMPAT, hulu, tombol }, titik = new V(), e = new THREE.Euler(), q = new THREE.Quaternion();

  // buka: 0 tutup, 1 pemegang diangkat; tarik: 0 hadapan, 1 belakang
  function gerakBolt(buka, tarik) {
    bolt.rotation.z = buka * ANGKAT;
    bolt.position.z = bolt0.z + tarik * TARIK;
    tombol.t.copy(TOMBOL); tombol.t.y -= GARIS_BOLT;
    tombol.t.applyAxisAngle(paksi, buka * ANGKAT); tombol.t.y += GARIS_BOLT; tombol.t.z += tarik * TARIK;
  }
  function gerakTangan(kitar, x) {
    let i = 0;
    while (i < kitar.length - 2 && x > kitar[i + 1][0]) i++;
    const [t0, a] = kitar[i], [t1, b] = kitar[i + 1], dari = tempat[a], ke = tempat[b], k = landai(x, t0, t1);
    kanan.quaternion.slerpQuaternions(dari.q, ke.q, k);
    titik.lerpVectors(dari.t, ke.t, k);
    kanan.position.copy(cengkam).applyQuaternion(kanan.quaternion).negate().add(titik);
    kanan.morphTargetInfluences[0] = dari.m + (ke.m - dari.m) * k;
  }

  function kemaskini(G) {
    const dipegang = G.senjata === 'raifel';
    const k = dipegang && G.bolt > 0 ? 1 - G.bolt / 0.7 : 0, isi = dipegang && G.isi > 0 ? 1 - G.isi / G.isiJumlah : 0;
    if (isi) {
      // bolt dibuka, dua klip lima butir ditekan masuk, bolt ditutup
      gerakBolt(antara(isi, 0.06, 0.10, 0.90, 0.94), antara(isi, 0.10, 0.17, 0.82, 0.90));
      gerakTangan(KITAR_ISI, isi);
    } else {
      gerakBolt(antara(k, 0.17, 0.30, 0.71, 0.84), antara(k, 0.30, 0.47, 0.51, 0.71));
      gerakTangan(KITAR_BOLT, k);
    }
    const s = Math.sin(isi * Math.PI);
    isian.quaternion.setFromEuler(e.set(-0.5 * s, 0, 0.6 * s)).invert().multiply(q.setFromEuler(e.set(PUTAR_ISI[0] * s, PUTAR_ISI[1] * s, PUTAR_ISI[2] * s)));
    // tangan kiri menampung berat raifel lebih dekat dengan kelopak ketika mengisi
    ud.tanganKiri.position.z = 0.055 * antara(isi, 0, 0.12, 0.86, 1);
    // raifel dijauhkan dari mata ketika bolt ditarik, dan hentakan tidak menembusi kamera
    const undur = antara(k, 0, 0.17, 0.82, 1);
    ud.posBidik.lerpVectors(posBidik, UNDUR, undur); ud.posBidik.z -= Math.max(0, G.sentak * 0.06 - TOLAK_MAKS) * (1 - undur);
    ud.posPinggul.lerpVectors(PINGGUL, UNDUR, undur).addScaledVector(NAIK_ISI, s);
    kilau.material.opacity = landai(G.bidik * (1 - undur), 0.5, 1) * (1 - G.subuh); kilau.visible = kilau.material.opacity > 0.01;
    plat.material.opacity = 1 - (1 - LUT) * landai(G.bidik * (1 - undur), 0.5, 1);
  }
  gerakBolt(0, 0); gerakTangan(KITAR_BOLT, 0);
  return { kemaskini };
}

export const Senjata = { gantiRaifel };
