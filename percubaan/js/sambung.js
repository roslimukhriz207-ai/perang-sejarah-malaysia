// Menyambungkan grafik nyata kepada permainan dari luar. Tiada fail di bawah web/ yang diubah.
// /?asal=1 mematikan semua grafik baharu, supaya gambar sebelum dan selepas boleh dibandingkan.
import { pilihCara } from './enjin.js';
import { Aset, RalatGrafik } from './aset.js';
import { Pemuat } from './pemuat.js';
import { Pantulan } from './pantulan.js';
import { Orang } from './orang.js';
import { Pelakon } from './pelakon.js';
import { Senjata } from './senjata.js';
import { WATAK } from './watak.js';
import { PERLU, perluBagi } from './senarai.js';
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
Object.assign(window.Percubaan, { asal, perlu: PERLU });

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
  if (asal) return mulaAsal(opsyen, cb);
  const fail = perluBagi(opsyen.misi, opsyen.kualiti);
  Aset.buangKecuali(perluBagi(opsyen.misi));
  if (fail.every(Aset.ada)) return mulaAsal(opsyen, cb);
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
    cb.ralat('Misi ini memerlukan WebGL 2, yang tidak disokong oleh pelayar atau kad grafik ini.');
  }).catch((e) => window.reportError(e));
  cuba();
  return true;
};
P.henti = () => { batal(); hentiAsal(); Pelakon.tamat(); Api.tamat(); Aset.lepas(); };

// ---------- orang dan senjata nyata dalam semua misi ----------
const D = window.Dunia;
let G = null, apiMisi = null, senjata = [], nama = null; // permainan semasa, apabila ia memakai watak nyata; nama: rakan yang sedang dibina
function pasangWatak(misi) {
  const { pasang, rakan, kemaskini } = misi, { pemain, letak = {} } = WATAK[misi.id];
  misi.pasang = (api) => {
    G = api.G; apiMisi = api; senjata = [];
    const binaRakan = (jenis, x, z, y, n) => {
      const t = misi.susun && y < 0.5 ? Latar.dalamKubu(x, z) : { x, z };
      nama = n;
      try {
        const r = api.binaRakan(jenis, t.x, t.z, y, n);
        if (/^(lembing|tombak)$/.test(r.o.jenisSenjata)) r.tembakSeterusnya = Infinity; // tiada peluru keluar daripada lembing
        return r;
      } finally { nama = null; }
    };
    return pasang(Object.create(api, { binaRakan: { value: binaRakan } }));
  };
  // enjin membina model senjata sebelum memanggil rakan()
  misi.rakan = () => {
    Pelakon.sedia(G, apiMisi); rakan();
    senjata = Object.entries(pemain.senjata).map(([slot, fail]) => Senjata.ganti(G.model[slot], slot, fail, pemain.tangan));
    for (const [benda, fail] of Object.entries(letak)) Senjata.letak(G[benda], fail);
  };
  misi.kemaskini = (dt) => { kemaskini(dt); for (const s of senjata) s.kemaskini(G); Pelakon.kemaskini(dt); };
}
function pasangPembina() {
  const { animOrang: animAsal, binaOrang: binaAsal } = D;
  D.binaOrang = (jenis, opsyen) => Pelakon.orang(jenis, nama, opsyen) || binaAsal(jenis, opsyen);
  // dalam mod jelajah tiada musuh, jadi semua orang berdiri dengan senjata diturunkan
  D.animOrang = (o, dt, laju, tunduk, bidik) => (o.nyata ? Orang.anim(o, dt, laju, G.jelajah ? 0 : tunduk, bidik && !G.jelajah) : animAsal(o, dt, laju, tunduk, bidik));
}

// ---------- tempat, cahaya dan api dalam misi Bukit Kepong ----------
function pasangNyata() {
  const misi = window.MISI['bukit-kepong'], pasangMisi = misi.pasang;
  const kemaskiniMisi = misi.kemaskini, petaMisi = misi.binaPeta, cahayaMisi = misi.binaCahaya, ulangMisi = misi.ulang;
  const Grafik = window.Grafik, { binaPasca, binaPersekitaran } = Grafik;
  misi.pasang = (api) => {
    G = api.G;
    // enjin memanggil dua fungsi ini di antara pasang() dan binaPeta(); misi lain tetap mendapat yang asal
    Grafik.binaPasca = (...a) => Pasca.bina(binaPasca, ...a);
    Grafik.binaPersekitaran = (r) => Malam.persekitaran(binaPersekitaran, r);
    G.renderer.shadowMap.enabled = G.kualiti !== 'rendah';
    misi.suasana = Malam.suasana(G.kualiti);
    return pasangMisi(api);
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
  misi.ulang = () => { Pelakon.lepasSampan(); ulangMisi(); };
  misi.kemaskini = (dt) => { kemaskiniMisi(dt); Pagar.kemaskini(G); Pokok.kemaskini(G, dt); Malam.kemaskini(); Api.kemaskini(dt); };
}
if (!asal) { pasangPembina(); Object.values(window.MISI).forEach(pasangWatak); pasangNyata(); }

// pembilang F3 berfungsi dalam semua misi, dan juga dengan grafik asal supaya kelajuannya boleh dibandingkan. Ketajaman automatik juga dalam semua misi, tetapi bukan dengan grafik asal.
for (const misi of Object.values(window.MISI)) {
  const { pasang } = misi;
  misi.pasang = (api) => {
    const { G } = api, bacaJam = G.jam.getDelta; // juga dengan ?asal=1
    Malam.padamJauh(); Pelakon.tamat(); Pantulan.kosongkan(); Ukur.sedia(api);
    pilihCara(asal || misi !== window.MISI['bukit-kepong']);
    if (!asal) Tajam.sedia(G);
    let sejuk = !asal;
    // enjin membaca jamnya pada permulaan setiap bingkai, sebelum apa-apa dilukis
    G.jam.getDelta = () => { const saat = bacaJam.call(G.jam); Ukur.mulaBingkai(); if (!asal) Tajam.bingkai(saat); if (sejuk) { sejuk = false; panaskan(G); } return saat; };
    return pasang(api);
  };
}
