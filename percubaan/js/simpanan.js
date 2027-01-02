// Kemajuan pemain apabila enjin baharu dibuka kali pertama. Dijalankan sebelum menu.js membaca simpanan.
// - Kemajuan daripada permainan asal kekal, dan kemajuan daripada salinan percubaan ditambah sekali. Tetapan percubaan hanya didahulukan jika pemain
//   pernah mengubahnya di situ, kerana percubaan menyimpan semua tetapan, juga yang tidak disentuh.
// - Permainan asal menyimpan 'tinggi' untuk semua komputer, yang terlalu berat bagi enjin baharu pada kebanyakan komputer riba. Jadi kualiti diambil
//   daripada pilihan dalam percubaan, atau yang lebih rendah antara pilihan lama dan cadangan kad grafik (kad.js).
const KUNCI = 'perangSejarah.v1', KUNCI_PERCUBAAN = 'perangSejarah.percubaan.v1', TAHAP = ['rendah', 'sederhana', 'tinggi'];

function baca(kunci) {
  try {
    const d = JSON.parse(localStorage.getItem(kunci));
    if (!d || typeof d !== 'object' || Array.isArray(d)) return {};
    if (!d.suaraMati) delete d.suara; // disimpan sebelum suara watak dimatikan (lihat menu.js); jangan hidupkannya semula
    return d;
  } catch (e) { return {}; }
}

const ASAL = { kepekaan: 1, kelantangan: 0.8, terbalikY: false }; // nilai permulaan dalam menu.js
const asal = baca(KUNCI);
if (asal.enjin !== 2) {
  const cuba = baca(KUNCI_PERCUBAAN), kad = window.Percubaan.kualitiPermulaan(), sah = (k) => TAHAP.includes(k);
  const senarai = (x) => (Array.isArray(x) ? x : []), gabung = (n) => [...new Set([...senarai(asal[n]), ...senarai(cuba[n])])];
  const data = { ...cuba, ...asal, catatan: gabung('catatan'), selesai: gabung('selesai'), enjin: 2 };
  for (const t in ASAL) if (t in cuba && cuba[t] !== ASAL[t]) data[t] = cuba[t];
  if (sah(cuba.kualiti) && cuba.kualiti !== kad) data.kualiti = cuba.kualiti;
  else data.kualiti = sah(asal.kualiti) ? TAHAP[Math.min(TAHAP.indexOf(asal.kualiti), TAHAP.indexOf(kad))] : kad;
  try { localStorage.setItem(KUNCI, JSON.stringify(data)); } catch (e) { /* pelayar tanpa simpanan */ }
}
