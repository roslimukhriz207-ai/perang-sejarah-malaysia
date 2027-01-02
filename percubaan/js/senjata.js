// Senjata dan tangan nyata pada pandangan pemain, menggantikan model lama di dalam kumpulan yang sama.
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
// Satu fail tangan boleh melayani dua senjata: cengkaman asas untuk yang pertama, dan gaya yang bernama sama dengan senjatanya untuk yang lain.
function pasang(m, nama, failTangan, pinggul, jarakMata) {
  const ud = m.userData, senjata = Aset.klon(nama).akar, tangan = Aset.klon(failTangan).akar;
  // lengan baju ialah jala berasingan yang mengikut tangannya
  const jala = (sisi) => [sisi, 'lengan_' + sisi].map((n) => tangan.getObjectByName(n)).filter(Boolean);
  const jalaKanan = jala('kanan'), jalaKiri = jala('kiri'), kanan = new THREE.Group(), [kiri] = jalaKiri;
  kanan.add(...jalaKanan);
  m.traverse((o) => { if (o.isMesh) o.visible = false; });
  m.scale.setScalar(1);
  const isian = new THREE.Group(); // berputar di dalam kumpulan enjin, supaya pusingan ketika mengisi boleh dibetulkan
  m.add(isian);
  isian.add(senjata, kanan, ud.tanganKiri); ud.tanganKiri.add(...jalaKiri); ud.tanganKiri.position.set(0, 0, 0);
  for (const o of [senjata, kanan, ...jalaKiri]) o.traverse((x) => { if (x.isMesh) { x.frustumCulled = false; x.castShadow = x.receiveShadow = false; Pantulan.tambah(x.material); } });
  ud.hujung = senjata.getObjectByName('hujung');
  ud.hujung.add(ud.kilat);

  const bidik = senjata.getObjectByName('pembidik').position;
  const posBidik = new V(-bidik.x, -bidik.y, -bidik.z - jarakMata);
  ud.posPinggul.copy(pinggul); ud.posBidik.copy(posBidik);

  const plat = senjata.getObjectByName('pembidik_plat'); // pembidik terbuka yang jauh dari mata tiada plat
  if (plat) { plat.material = Pantulan.tambah(window.Dunia.tandaLinear(plat.material.clone())); plat.material.transparent = true; }

  // Dalam gelap bilah pejera hilang di hadapan hutan. Kilauan keluli yang nipis pada bilahnya membolehkan pemain membidik.
  const kilau = new THREE.Mesh(new THREE.BoxGeometry(0.0017, 0.0095, 0.0003), new THREE.MeshBasicMaterial({ transparent: true }));
  kilau.material.color.setRGB(0.16, 0.18, 0.19); window.Dunia.tandaLinear(kilau.material);
  kilau.position.set(0, -0.0048, 0.0043); kilau.frustumCulled = false; kilau.name = 'kilau_pejera';
  senjata.getObjectByName('pejera').add(kilau);

  // tangan kanan bergerak antara tempat yang bernama. t: titik cengkaman, q: putaran, m: 1 = mencubit, 0 = memegang senjata
  const titikCengkam = tangan.getObjectByName('cengkam'), cengkam = titikCengkam ? titikCengkam.position.clone() : new V(), hulu = { t: cengkam, q: new THREE.Quaternion(), m: 0 }, titik = new V();
  const pengaruh = (jala, gaya, k) => { for (const x of jala) { const i = x.morphTargetDictionary && x.morphTargetDictionary[gaya]; if (i !== undefined) x.morphTargetInfluences[i] = k; } };
  const gayaKiri = (isi) => { pengaruh(jalaKiri, nama, 1 - isi); pengaruh(jalaKiri, nama === 'sten' ? 'kelopak' : nama + '_isi', isi); }; // isi: 1 = memegang kelopak peluru
  gayaKiri(0);
  function gerakTangan(kitar, tempat, x) {
    let i = 0;
    while (i < kitar.length - 2 && x > kitar[i + 1][0]) i++;
    const [t0, a] = kitar[i], [t1, b] = kitar[i + 1], dari = tempat[a], ke = tempat[b], k = landai(x, t0, t1);
    kanan.quaternion.slerpQuaternions(dari.q, ke.q, k);
    titik.lerpVectors(dari.t, ke.t, k);
    kanan.position.copy(cengkam).applyQuaternion(kanan.quaternion).negate().add(titik);
    const cubit = dari.m + (ke.m - dari.m) * k;
    pengaruh(jalaKanan, 'tombol', cubit); pengaruh(jalaKanan, nama, 1 - cubit);
  }
  const lut = (k) => { if (plat) plat.material.opacity = 1 - (1 - LUT) * landai(k, 0.5, 1); };
  const terang = (k) => { kilau.material.opacity = k; kilau.visible = k > 0.01; };
  // enjin memutar kumpulan senjata ketika mengisi; gantikan putarannya dengan putaran senjata ini
  const e = new THREE.Euler(), q = new THREE.Quaternion();
  const putarIsi = (s, [x, y, z]) => isian.quaternion.setFromEuler(e.set(-0.5 * s, 0, 0.6 * s)).invert().multiply(q.setFromEuler(e.set(x * s, y * s, z * s)));
  return { ud, senjata, isian, posBidik, hulu, gerakTangan, gayaKiri, putarIsi, lut, terang };
}

// ---------- raifel bolt: Lee-Enfield No. 4 dan SMLE, yang bolt dan kelopaknya sama ----------
// m: kumpulan model daripada enjin; slot: nama senjata itu dalam enjin
function raifelBolt(m, slot, nama, tangan, mata) {
  const { ud, senjata: raifel, posBidik, hulu, gerakTangan, putarIsi, lut, terang } = pasang(m, nama, tangan, PINGGUL, mata);
  const bolt = raifel.getObjectByName('bolt');
  const bolt0 = bolt.position.clone(), paksi = new V(0, 0, 1);
  const tombol = { t: new V(), q: PUSING_TOMBOL, m: 1 };
  const tempat = { ...TEMPAT, hulu, tombol };

  // buka: 0 tutup, 1 pemegang diangkat; tarik: 0 hadapan, 1 belakang
  function gerakBolt(buka, tarik) {
    bolt.rotation.z = buka * ANGKAT;
    bolt.position.z = bolt0.z + tarik * TARIK;
    tombol.t.copy(TOMBOL); tombol.t.y -= GARIS_BOLT;
    tombol.t.applyAxisAngle(paksi, buka * ANGKAT); tombol.t.y += GARIS_BOLT; tombol.t.z += tarik * TARIK;
  }

  function kemaskini(G) {
    const dipegang = G.senjata === slot;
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
    putarIsi(s, PUTAR_ISI);
    // tangan kiri menampung berat raifel lebih dekat dengan kelopak ketika mengisi
    ud.tanganKiri.position.z = 0.055 * antara(isi, 0, 0.12, 0.86, 1);
    // raifel dijauhkan dari mata ketika bolt ditarik, dan hentakan tidak menembusi kamera
    const undur = antara(k, 0, 0.17, 0.82, 1);
    ud.posBidik.lerpVectors(posBidik, UNDUR, undur); ud.posBidik.z -= Math.max(0, G.sentak * 0.06 - TOLAK_MAKS) * (1 - undur);
    ud.posPinggul.lerpVectors(PINGGUL, UNDUR, undur).addScaledVector(NAIK_ISI, s);
    terang(landai(G.bidik * (1 - undur), 0.5, 1) * (1 - G.subuh)); lut(G.bidik * (1 - undur));
    if (dipegang) G.lampuModel.position.copy(LAMPU);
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

// Kerosakan, kelajuan dan bilangan peluru semua senjata kekal dalam enjin.
function sten(m, slot, nama, tangan) {
  const { ud, senjata: sten, posBidik, hulu, gerakTangan, gayaKiri, putarIsi, lut, terang } = pasang(m, nama, tangan, PINGGUL_STEN, JARAK_MATA_STEN);
  const bolt = sten.getObjectByName('bolt'), kelopak = sten.getObjectByName('kelopak'), bolt0 = bolt.position.z, kelopak0 = kelopak.position.clone();
  const pemegang = { t: PEMEGANG.clone(), q: PUSING_PEMEGANG, m: 1 }, tepi = { t: TEPI, q: new THREE.Quaternion().slerp(PUSING_PEMEGANG, 0.5), m: 0.6 }, tempat = { hulu, tepi, pemegang };
  const dari = new V(), ke = new V();

  // tangan kiri: dari sarung laras ke kelopak, mencabutnya, mengambil yang baharu dari kantung, kemudian kembali
  function tukarKelopak(x) {
    let i = 0;
    while (i < TUKAR_KELOPAK.length - 2 && x > TUKAR_KELOPAK[i + 1][0]) i++;
    const [t0, a, p] = TUKAR_KELOPAK[i], [t1, b, r] = TUKAR_KELOPAK[i + 1], k = landai(x, t0, t1), pegang = a + (b - a) * k;
    gayaKiri(pegang);
    ud.tanganKiri.position.lerpVectors(dari.fromArray(p), ke.fromArray(r), k);
    kelopak.position.copy(kelopak0).add(ud.tanganKiri.position);
  }

  function kemaskini(G) {
    const dipegang = G.senjata === slot, st = G.peluru[slot], selang = window.SENJATA_DEF[slot].selang;
    const isi = dipegang && G.isi > 0 ? 1 - G.isi / G.isiJumlah : 0, kosong = st.kelopak === 0;
    // bolt melantun sekali bagi setiap peluru. Apabila kelopak kosong ia berhenti di depan, dan ditarik semula selepas mengisi.
    const t = dipegang && G.selangTembak > 0 ? 1 - Math.min(G.selangTembak / selang, 1) : 1;
    const depan = kosong ? 1 - landai(isi, 0.76, 0.85) : antara(t, 0, 0.25, 0.30, 0.85);
    bolt.position.z = bolt0 - depan * GERAK_BOLT;
    pemegang.t.z = PEMEGANG.z - depan * GERAK_BOLT;
    gerakTangan(KITAR_KOKANG, tempat, kosong ? isi : 0);
    tukarKelopak(isi);
    const s = Math.sin(isi * Math.PI);
    putarIsi(s, PUTAR_STEN);
    ud.posBidik.copy(posBidik); ud.posBidik.z -= Math.max(0, G.sentak * 0.02 - TOLAK_MAKS);
    ud.posPinggul.copy(PINGGUL_STEN).addScaledVector(NAIK_STEN, s);
    terang(landai(G.bidik, 0.5, 1) * (1 - G.subuh)); lut(G.bidik);
    // lampu enjin tetap pada LAMPU, iaitu terlalu dekat dengan kelopak di sisi Sten
    if (dipegang) ud.hujung.getWorldPosition(G.lampuModel.position);
  }
  gerakTangan(KITAR_KOKANG, tempat, 0); tukarKelopak(0);
  return { kemaskini };
}

// ---------- senjata dengan kelopak atau kotak peluru: SLR, M4, Bren dan GPMG ----------
// Tangan kiri melepaskan pelindung laras, mencabut kelopak, membawanya ke bawah pandangan, dan kembali dengan kelopak baharu. Tangan kanan kekal di hulu.
// pinggul: picu berbanding mata; mata: jarak mata di belakang pembidik; naik dan putar: gaya ketika mengisi; laluan: alihan kelopak, keluar kemudian ke kantung
const KELOPAK = {
  slr: { pinggul: new V(0.115, -0.185, -0.30), mata: 0.085, naik: new V(-0.035, 0.145, -0.08), putar: [0.20, -0.06, -0.16], laluan: [[0, -0.13, 0.03], [-0.10, -0.40, 0.14]] },
  m4: { pinggul: new V(0.110, -0.195, -0.27), mata: 0.085, naik: new V(-0.035, 0.150, -0.08), putar: [0.20, -0.06, -0.16], laluan: [[0, -0.12, 0.01], [-0.10, -0.40, 0.14]] },
  bren: { pinggul: new V(0.120, -0.200, -0.30), mata: 0.090, naik: new V(-0.010, 0.015, -0.06), putar: [0.05, -0.12, 0.16], laluan: [[-0.01, 0.10, 0.04], [-0.15, 0.00, 0.16], [-0.22, -0.34, 0.24]] },
  gpmg: { pinggul: new V(0.120, -0.200, -0.28), mata: 0.090, naik: new V(-0.030, 0.140, -0.10), putar: [0.10, -0.10, -0.14], laluan: [[-0.13, -0.02, 0.02], [-0.18, -0.38, 0.14]] }
};
function kelopakTangan(m, slot, nama, tangan) {
  const { pinggul, mata, naik, putar, laluan } = KELOPAK[nama], nol = [0, 0, 0];
  const { ud, senjata, posBidik, gerakTangan, gayaKiri, putarIsi, lut, terang } = pasang(m, nama, tangan, pinggul, mata);
  const kelopak = senjata.getObjectByName('kelopak'), kelopak0 = kelopak.position.clone(), dari = new V(), ke = new V(), n = laluan.length;
  // [bahagian masa, sejauh mana tangan kiri memegang kelopak, alihan kelopak dan tangan]
  const kitar = [[0, 0, nol], [0.13, 1, nol], ...laluan.map((p, i) => [0.13 + 0.25 * (i + 1) / n, 1, p]), ...laluan.slice().reverse().map((p, i) => [0.45 + 0.23 * i / n, 1, p]), [0.68, 1, nol], [0.84, 0, nol], [1, 0, nol]];
  function tukar(x) {
    let i = 0;
    while (i < kitar.length - 2 && x > kitar[i + 1][0]) i++;
    const [t0, a, p] = kitar[i], [t1, b, r] = kitar[i + 1], k = landai(x, t0, t1);
    gayaKiri(a + (b - a) * k);
    ud.tanganKiri.position.lerpVectors(dari.fromArray(p), ke.fromArray(r), k);
    kelopak.position.copy(kelopak0).add(ud.tanganKiri.position);
  }
  function kemaskini(G) {
    const dipegang = G.senjata === slot, isi = dipegang && G.isi > 0 ? 1 - G.isi / G.isiJumlah : 0, s = Math.sin(isi * Math.PI);
    tukar(isi); putarIsi(s, putar);
    ud.posBidik.copy(posBidik); ud.posBidik.z -= Math.max(0, G.sentak * 0.02 - TOLAK_MAKS);
    ud.posPinggul.copy(pinggul).addScaledVector(naik, s);
    terang(landai(G.bidik, 0.5, 1) * (1 - G.subuh)); lut(G.bidik);
    if (dipegang) ud.hujung.getWorldPosition(G.lampuModel.position);
  }
  gerakTangan([[0, 'hulu'], [1, 'hulu']], { hulu: { t: new V(), q: new THREE.Quaternion(), m: 0 } }, 0); tukar(0);
  return { kemaskini };
}

// ---------- senjata satu peluru: senapang lantak, Snider, istinggar dan meriam tangan ----------
// Yang diisi dari muncung turun keluar dari pandangan: tangan kanan mengambil peluru dan ubat bedil, tangan kiri menahan laras, kemudian pelatuk dikokang.
// Snider diisi dari belakang di hadapan pemain: blok dibuka ke kanan, peluru dimasukkan, blok ditutup.
// mata: mata di belakang pembidik; kokang: putaran pelatuk ketika sedia menembak; jatuh: putarannya selepas menembak
const SATU = {
  lantak: { mata: 0.20, jatuh: 0.75 }, istinggar: { mata: 0.17, jatuh: 0.55, sumbu: true }, meriam_tangan: { mata: 0.24, jatuh: 0.55, sumbu: true }, snider: { mata: 0.25, jatuh: 0.60, blok: true }
};
const TURUN_ISI = new V(-0.02, -0.46, -0.06), PUTAR_MUNCUNG = [0.75, 0.10, 0.05], PUTAR_BLOK = [0.18, 0.12, 0.30], BUKA_BLOK = -1.9;
const KITAR_MUNCUNG = [[0, 'hulu'], [0.16, 'kantung'], [0.70, 'kantung'], [0.80, 'pelatuk'], [0.90, 'pelatuk'], [1, 'hulu']];
const KITAR_BLOK = [[0, 'hulu'], [0.10, 'blok'], [0.22, 'buka'], [0.38, 'kantung'], [0.54, 'ruang'], [0.60, 'ruang'], [0.68, 'buka'], [0.78, 'blok'], [0.84, 'pelatuk'], [0.91, 'pelatuk'], [1, 'hulu']];
function satuPeluru(m, slot, nama, tangan) {
  const { mata, jatuh, blok, sumbu } = SATU[nama];
  const { ud, senjata, posBidik, hulu, gerakTangan, putarIsi, terang } = pasang(m, nama, tangan, PINGGUL, mata);
  const pelatuk = senjata.getObjectByName('pelatuk'), bolt = blok && senjata.getObjectByName('bolt'), atas = (t) => ({ t, q: PUSING_ATAS, m: 1 });
  const tempat = { hulu, kantung: TEMPAT.kantung, pelatuk: atas(pelatuk.position.clone().add(new V(0.004, 0.030, 0.012))), blok: atas(new V(0.004, 0.100, -0.060)), buka: atas(new V(0.045, 0.090, -0.060)), ruang: atas(new V(0.004, 0.096, -0.062)) };
  let bara = null;
  if (sumbu) { // bara di hujung sumbu, pada titik tertinggi pemegangnya
    const a = pelatuk.geometry.attributes.position, v = new V(), tinggi = new V(0, -1, 0);
    for (let i = 0; i < a.count; i++) if (v.fromBufferAttribute(a, i).y > tinggi.y) tinggi.copy(v);
    bara = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 8, 6), new THREE.MeshBasicMaterial());
    bara.position.copy(tinggi); bara.frustumCulled = false; bara.name = 'bara'; window.Dunia.tandaLinear(bara.material); pelatuk.add(bara);
  }
  function kemaskini(G) {
    const dipegang = G.senjata === slot, isi = dipegang && G.isi > 0 ? 1 - G.isi / G.isiJumlah : 0, s = Math.sin(isi * Math.PI);
    gerakTangan(blok ? KITAR_BLOK : KITAR_MUNCUNG, tempat, isi);
    const kosong = G.peluru[slot].kelopak === 0, jalan = dipegang && G.tundaTembak > 0 ? 1 - G.tundaTembak / window.SENJATA_DEF[slot].tunda : 1;
    pelatuk.rotation.x = -jatuh * (kosong ? landai(jalan, 0.2, 0.9) * (1 - landai(isi, blok ? 0.84 : 0.80, 0.90)) : 0);
    if (bolt) bolt.rotation.z = BUKA_BLOK * antara(isi, 0.10, 0.22, 0.68, 0.78);
    if (bara) { const k = 1.1 + 0.25 * Math.sin(G.masa * 13) + 0.15 * Math.sin(G.masa * 5.3); bara.material.color.setRGB(k, k * 0.24, k * 0.05); }
    const jauh = blok ? 0 : antara(isi, 0.14, 0.34, 0.62, 0.78); // keluar dari pandangan
    putarIsi(s, blok ? PUTAR_BLOK : PUTAR_MUNCUNG);
    ud.tanganKiri.position.z = blok ? 0.05 * antara(isi, 0, 0.12, 0.86, 1) : -0.16 * jauh;
    ud.posBidik.copy(posBidik); ud.posBidik.z -= Math.max(0, G.sentak * 0.06 - TOLAK_MAKS);
    ud.posPinggul.copy(PINGGUL).addScaledVector(NAIK_ISI, s).addScaledVector(TURUN_ISI, jauh);
    terang(landai(G.bidik, 0.5, 1) * (1 - G.subuh));
    if (dipegang) G.lampuModel.position.copy(LAMPU);
  }
  gerakTangan(KITAR_MUNCUNG, tempat, 0);
  return { kemaskini };
}

// slot: nama dalam SENJATA_DEF; nama: fail senjata; tangan: fail tangan
function ganti(m, slot, nama, tangan) {
  if (nama === 'raifel-no4') return raifelBolt(m, slot, nama, tangan, JARAK_MATA);
  if (nama === 'smle') return raifelBolt(m, slot, nama, tangan, 0.25);
  if (nama === 'sten') return sten(m, slot, nama, tangan);
  return (KELOPAK[nama] ? kelopakTangan : satuPeluru)(m, slot, nama, tangan);
}

// Senjata yang terletak di dalam peta dan diambil oleh pemain: kotak enjin digantikan dengan model sebenar di tempat yang sama.
function letak(kotak, nama) {
  const s = Aset.klon(nama).akar, { geometry, material } = kotak;
  const baring = new THREE.Group(); baring.add(s);
  const p = geometry.parameters, menegak = !p.depth; // silinder enjin terletak di sepanjang paksi Y
  if (menegak) baring.rotation.x = Math.PI / 2;
  s.position.z = 0.2; s.rotation.z = Math.PI / 2; // berbaring di sisi, dengan titik tengahnya di tempat kotak itu
  s.traverse((x) => { if (x.isMesh) { Pantulan.tambah(x.material); x.castShadow = x.receiveShadow = kotak.castShadow; } });
  kotak.add(baring);
  kotak.material = material.clone(); kotak.material.visible = false;
}

export const Senjata = { ganti, letak };
