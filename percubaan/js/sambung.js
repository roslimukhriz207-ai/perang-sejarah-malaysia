// Menyambungkan grafik nyata kepada permainan dari luar. Tiada fail di bawah web/ yang diubah.
// /?asal=1 mematikan semua grafik baharu, supaya gambar sebelum dan selepas boleh dibandingkan.
import { pilihCara } from './enjin.js';
import { Aset, RalatGrafik } from './aset.js';
import { Pemuat } from './pemuat.js';
import { Pantulan } from './pantulan.js';
import { Orang } from './orang.js';
import { Pelakon } from './pelakon.js';
import { Senjata } from './senjata.js';
import { Latar } from './latar.js';
import { Tempat } from './tempat.js';
import { Pagar } from './pagar.js';
import { Pokok } from './pokok.js';
import { Api } from './api.js';
import { Ringkas } from './ringkas.js';
import { Malam } from './malam.js';
import { Pasca } from './pasca.js';
import { Ukur } from './ukur.js';
import { Tajam } from './tajam.js';
import { panaskan } from './panas.js';

const asal = new URLSearchParams(location.search).get('asal') === '1';
const perlu = ['polis', 'tambahan', 'penyerang', 'wanita', 'budak_l', 'budak_p', 'kampung', 'raifel-no4', 'sten', 'bren', 'tangan', 'karung', 'rumput',
  'balai', 'berek', 'dapur', 'pejabat', 'rumah', 'rumah_jauh', 'jeti', 'sampan', 'bot', 'balak', 'tong', 'tunggul', 'kereta', 'peti', 'peti_sten', 'tiang_pagar', 'tiang_lampu', 'tiang_pelita', 'pelita',
  'nyala', 'asap', 'atap-warna', 'atap-normal', 'kulit-warna', 'kulit-normal', 'pokok', ...['ranting', 'jauh', 'kulit_getah', 'kulit_kelapa'].flatMap((n) => [n + '-warna', n + '-normal']), ...['laterit', 'rumput', 'daun', 'papan', 'zink'].flatMap((n) => [n + '-warna', n + '-normal', n + '-arm'])];
// kualiti rendah dilukis tanpa tekstur timbul pada tanah dan bangunan
const PENUH = ['laterit', 'rumput', 'daun', 'papan', 'zink', 'atap', 'kulit'].map((n) => n + '-normal');
const perluBagi = (kualiti) => (kualiti === 'rendah' ? perlu.filter((n) => !PENUH.includes(n)) : perlu);
Object.assign(window.Percubaan, { asal, perlu });

const P = window.Permainan, mulaAsal = P.mula, hentiAsal = P.henti;
let muatan = null; // AbortController bagi muat turun semasa

function batal() {
  if (!muatan) return;
  muatan.abort(); muatan = null;
  Pemuat.tutup();
}

// menu.js sudah menunjukkan panduan kekunci semasa memuat, jadi kira semula 15 saatnya dari saat permainan bermula
function ulangPanduan() {
  const pk = document.getElementById('panduanKekunci');
  if (!pk || !pk._t) return;
  clearTimeout(pk._t);
  pk.classList.add('nampak');
  pk._t = setTimeout(() => pk.classList.remove('nampak'), 15000);
}

P.mula = (opsyen, cb) => {
  batal();
  const fail = perluBagi(opsyen.kualiti);
  if (asal || opsyen.misi !== 'bukit-kepong' || fail.every(Aset.ada)) return mulaAsal(opsyen, cb);
  const ini = muatan = new AbortController();
  const cuba = () => Aset.muat(fail, { kemajuan: (d, j) => { if (muatan === ini) Pemuat.kemajuan(d, j); }, isyarat: ini.signal }).then(() => {
    if (muatan !== ini) return;
    muatan = null;
    Pemuat.tutup();
    if (!mulaAsal(opsyen, cb)) return;
    if (!opsyen.sentuhan) ulangPanduan();
    if (document.hidden) P.mintaJeda(); // pemain menukar tab semasa memuat; enjin hanya menjeda apabila tab ditukar kemudian
  }, (e) => {
    if (muatan !== ini) return;
    if (!(e instanceof RalatGrafik)) return Pemuat.ralat(cuba);
    batal();
    cb.ralat('Versi percubaan ini memerlukan WebGL 2, yang tidak disokong oleh pelayar atau kad grafik ini.');
  }).catch((e) => window.reportError(e));
  cuba();
  return true;
};
P.henti = () => { batal(); hentiAsal(); Pelakon.tamat(); Api.tamat(); Aset.lepas(); };

// ---------- grafik nyata dalam misi Bukit Kepong ----------
function pasangNyata() {
  const D = window.Dunia, misi = window.MISI['bukit-kepong'], pasangMisi = misi.pasang, animAsal = D.animOrang, binaAsal = D.binaOrang;
  const kemaskiniMisi = misi.kemaskini, rakanMisi = misi.rakan, petaMisi = misi.binaPeta, cahayaMisi = misi.binaCahaya, ulangMisi = misi.ulang;
  const Grafik = window.Grafik, { binaPasca, binaPersekitaran } = Grafik;
  let G = null, apiMisi = null, senjata = [], nama = null; // nama: rakan yang sedang dibina
  misi.pasang = (api) => {
    G = api.G; apiMisi = api;
    Pantulan.kosongkan();
    // enjin memanggil dua fungsi ini di antara pasang() dan binaPeta(); misi lain tetap mendapat yang asal
    Grafik.binaPasca = (...a) => Pasca.bina(binaPasca, ...a);
    Grafik.binaPersekitaran = (r) => Malam.persekitaran(binaPersekitaran, r);
    G.renderer.shadowMap.enabled = G.kualiti !== 'rendah';
    misi.suasana = Malam.suasana(G.kualiti);
    const binaRakan = (jenis, x, z, y, n) => {
      const t = y < 0.5 ? Latar.dalamKubu(x, z) : { x, z };
      nama = n;
      try { return api.binaRakan(jenis, t.x, t.z, y, n); } finally { nama = null; }
    };
    pasangMisi(Object.create(api, { binaRakan: { value: binaRakan } }));
  };
  misi.binaPeta = () => {
    Object.assign(Grafik, { binaPasca, binaPersekitaran });
    // kualiti rendah tiada peta pantulan dalam enjin, dan tanpanya logam raifel menjadi hitam
    G.persekitaran = G.persekitaran || Malam.persekitaran(binaPersekitaran, G.renderer);
    G.scene.environment = G.sceneModel.environment = G.persekitaran;
    Tempat.binaPeta(() => Latar.binaPeta(petaMisi, G), G);
    Ringkas.pasang(G.scene);
    Malam.sediaPelita(G);
  };
  misi.binaCahaya = () => { cahayaMisi(); Api.bina(G); Malam.pasang(); };
  // enjin membina model senjata sebelum memanggil rakan()
  misi.rakan = () => { Pelakon.sedia(G, apiMisi); rakanMisi(); senjata = [Senjata.gantiRaifel(G.model.raifel), Senjata.gantiSten(G.model.sten)]; };
  misi.ulang = () => { Pelakon.lepasSampan(); ulangMisi(); };
  misi.kemaskini = (dt) => { kemaskiniMisi(dt); for (const s of senjata) s.kemaskini(G); Pelakon.kemaskini(dt); Pagar.kemaskini(G); Pokok.kemaskini(G, dt); Malam.kemaskini(); Api.kemaskini(dt); };
  D.binaOrang = (jenis, opsyen) => Pelakon.orang(jenis, nama) || binaAsal(jenis, opsyen);
  // dalam mod jelajah tiada musuh, jadi anggota polis berdiri dengan raifel diturunkan
  D.animOrang = (o, dt, laju, tunduk, bidik) => (o.nyata ? Orang.anim(o, dt, laju, G.jelajah ? 0 : tunduk, bidik && !G.jelajah) : animAsal(o, dt, laju, tunduk, bidik));
}
if (!asal) pasangNyata();

// pembilang F3 berfungsi dalam semua misi, dan juga dengan grafik asal supaya kelajuannya boleh dibandingkan. Ketajaman automatik juga dalam semua misi, tetapi bukan dengan grafik asal.
for (const misi of Object.values(window.MISI)) {
  const { pasang } = misi;
  misi.pasang = (api) => {
    const { G } = api, bacaJam = G.jam.getDelta;
    Malam.padamJauh(); Pelakon.tamat(); Ukur.sedia(api);
    pilihCara(asal || misi !== window.MISI['bukit-kepong']);
    if (!asal) Tajam.sedia(G);
    let sejuk = !asal;
    // enjin membaca jamnya pada permulaan setiap bingkai, sebelum apa-apa dilukis
    G.jam.getDelta = () => { const saat = bacaJam.call(G.jam); Ukur.mulaBingkai(); if (!asal) Tajam.bingkai(saat); if (sejuk) { sejuk = false; panaskan(G); } return saat; };
    return pasang(api);
  };
}
