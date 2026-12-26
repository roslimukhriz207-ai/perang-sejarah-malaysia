// Menyambungkan grafik nyata kepada permainan dari luar. Tiada fail di bawah web/ yang diubah.
// /?asal=1 mematikan semua grafik baharu, supaya gambar sebelum dan selepas boleh dibandingkan.
import { Aset } from './aset.js';
import { Pemuat } from './pemuat.js';

const asal = new URLSearchParams(location.search).get('asal') === '1';
const perlu = ['laterit-warna', 'laterit-normal', 'laterit-arm'];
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
P.henti = () => { batal(); hentiAsal(); };
