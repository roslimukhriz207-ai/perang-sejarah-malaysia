// Kemajuan pemain apabila enjin baharu dibuka kali pertama. Dijalankan sebelum menu.js membaca simpanan.
// - Kemajuan daripada permainan asal kekal, dan kemajuan daripada salinan percubaan ditambah sekali. Tetapan percubaan didahulukan.
// - Permainan asal menyimpan 'tinggi' untuk semua komputer, yang terlalu berat bagi enjin baharu pada kebanyakan komputer riba. Jadi kualiti diambil
//   daripada percubaan, atau yang lebih rendah antara pilihan lama dan cadangan kad grafik (kad.js).
const KUNCI = 'perangSejarah.v1', KUNCI_PERCUBAAN = 'perangSejarah.percubaan.v1', TAHAP = ['rendah', 'sederhana', 'tinggi'];

function baca(kunci) {
  try {
    const d = JSON.parse(localStorage.getItem(kunci));
    if (!d || typeof d !== 'object') return {};
    if (!d.suaraMati) delete d.suara; // disimpan sebelum suara watak dimatikan (lihat menu.js); jangan hidupkannya semula
    return d;
  } catch (e) { return {}; }
}

const asal = baca(KUNCI);
if (asal.enjin !== 2) {
  const cuba = baca(KUNCI_PERCUBAAN), senarai = (x) => (Array.isArray(x) ? x : []), gabung = (n) => [...new Set([...senarai(asal[n]), ...senarai(cuba[n])])];
  const data = { ...asal, ...cuba, catatan: gabung('catatan'), selesai: gabung('selesai'), enjin: 2 };
  if (!TAHAP.includes(cuba.kualiti)) {
    if (TAHAP.includes(asal.kualiti)) data.kualiti = TAHAP[Math.min(TAHAP.indexOf(asal.kualiti), TAHAP.indexOf(window.Percubaan.kualitiPermulaan()))];
    else delete data.kualiti; // pemain baharu: menu.js memilihnya
  }
  try { localStorage.setItem(KUNCI, JSON.stringify(data)); } catch (e) { /* pelayar tanpa simpanan */ }
}
