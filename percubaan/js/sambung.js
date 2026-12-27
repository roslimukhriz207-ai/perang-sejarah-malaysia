// Menyambungkan grafik nyata kepada permainan dari luar. Tiada fail di bawah web/ yang diubah.
// /?asal=1 mematikan semua grafik baharu, supaya gambar sebelum dan selepas boleh dibandingkan.
import { Aset } from './aset.js';
import { Pemuat } from './pemuat.js';
import { Pantulan } from './pantulan.js';
import { Orang } from './orang.js';
import { Senjata } from './senjata.js';
import { Latar } from './latar.js';

const asal = new URLSearchParams(location.search).get('asal') === '1';
const perlu = ['konstabel', 'raifel-no4', 'tangan', 'karung', 'rumput', ...['laterit', 'rumput', 'daun'].flatMap((n) => [n + '-warna', n + '-normal', n + '-arm'])];
window.Percubaan = { asal, perlu };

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
  if (asal || opsyen.misi !== 'bukit-kepong' || perlu.every(Aset.ada)) return mulaAsal(opsyen, cb);
  const ini = muatan = new AbortController();
  const cuba = () => Aset.muat(perlu, { kemajuan: (d, j) => { if (muatan === ini) Pemuat.kemajuan(d, j); }, isyarat: ini.signal }).then(() => {
    if (muatan !== ini) return;
    muatan = null;
    Pemuat.tutup();
    if (mulaAsal(opsyen, cb) && !opsyen.sentuhan) ulangPanduan();
  }, () => { if (muatan === ini) Pemuat.ralat(cuba); }).catch((e) => window.reportError(e));
  cuba();
  return true;
};
P.henti = () => { batal(); hentiAsal(); Aset.lepas(); };

// ---------- grafik nyata dalam misi Bukit Kepong ----------
// Hanya dua konstabel tanpa nama berwajah nyata. Yang kedua berdiri di kubu hadapan, dekat dengan pemain.
const KONSTABEL = [
  { rupa: {} },
  { x: 1.6, z: -9.0, y: 0, rupa: { songkok: false, warnaKulit: '#dcc8ba' } }
];

function pasangNyata() {
  const D = window.Dunia, misi = window.MISI['bukit-kepong'], pasangMisi = misi.pasang, animAsal = D.animOrang;
  const kemaskiniMisi = misi.kemaskini, rakanMisi = misi.rakan, petaMisi = misi.binaPeta;
  let G = null, raifel = null;
  misi.pasang = (api) => {
    let n = 0;
    G = api.G;
    Pantulan.kosongkan();
    const binaRakan = (jenis, x, z, y, nama) => {
      const k = nama === 'Konstabel' && KONSTABEL[n++];
      if (!k) return api.binaRakan(jenis, x, z, y, nama);
      const binaAsal = D.binaOrang;
      D.binaOrang = (_, opsyen) => Orang.bina('konstabel', { ...k.rupa, bayang: opsyen.bayang });
      try { return api.binaRakan(jenis, k.x ?? x, k.z ?? z, k.y ?? y, nama); } finally { D.binaOrang = binaAsal; }
    };
    pasangMisi(Object.create(api, { binaRakan: { value: binaRakan } }));
  };
  misi.binaPeta = () => Latar.binaPeta(petaMisi, G);
  // enjin membina model senjata sebelum memanggil rakan()
  misi.rakan = () => { rakanMisi(); raifel = Senjata.gantiRaifel(G.model.raifel); };
  misi.kemaskini = (dt) => { kemaskiniMisi(dt); raifel.kemaskini(G); };
  // dalam mod jelajah tiada musuh, jadi raifel diturunkan
  D.animOrang = (o, dt, laju, tunduk, bidik) => (o.nyata ? Orang.anim(o, dt, laju, tunduk, bidik && !G.jelajah) : animAsal(o, dt, laju, tunduk, bidik));
}
if (!asal) pasangNyata();
