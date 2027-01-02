// Skrin memuat: kemajuan, ralat, cuba lagi, kembali ke menu, versi lama. Juga nota dalam menu bahawa wajah dan dialog ialah rekaan.
const mb = (b) => Math.round(b / 1e6);

const skrin = document.createElement('section');
skrin.id = 'pemuat'; skrin.hidden = true;
skrin.setAttribute('aria-label', 'Memuatkan permainan');
skrin.innerHTML = '<div><h2>Bukit Kepong</h2>' +
  '<div id="pemuatKemajuan"><p id="pemuatTeks"></p><progress id="pemuatBar" max="1" value="0" aria-labelledby="pemuatTeks"></progress></div>' +
  '<p id="pemuatRalat" role="alert" hidden></p>' +
  '<div class="barisBtn"><button class="btn utama" id="btnPemuatCuba" hidden>Cuba lagi</button><button class="btn" id="btnPemuatKeluar">Kembali ke menu</button></div>' +
  '<p id="pemuatLama">Sambungan atau komputer anda perlahan? <button id="btnPemuatLama">Main versi lama</button>, yang lebih ringan dan tidak memerlukan muat turun ini.</p></div>';
document.body.appendChild(skrin);

const nota = document.createElement('p');
nota.id = 'notaRekaan';
nota.textContent = 'Wajah dan dialog semua watak ialah rekaan.';
document.getElementById('skrinUtama').appendChild(nota);

const $ = (id) => document.getElementById(id);
function ragam(ralat) {
  skrin.hidden = false;
  $('pemuatKemajuan').hidden = ralat;
  $('pemuatRalat').hidden = $('btnPemuatCuba').hidden = !ralat;
}

export const Pemuat = {
  kemajuan(diterima, jumlah) {
    ragam(false);
    $('pemuatTeks').textContent = 'Memuatkan Bukit Kepong… ' + mb(diterima) + ' MB daripada ' + mb(jumlah) + ' MB';
    $('pemuatBar').value = jumlah ? diterima / jumlah : 0;
  },
  ralat(cubaLagi) {
    ragam(true);
    $('pemuatRalat').textContent = 'Fail permainan tidak dapat dimuatkan. Semak sambungan internet anda, kemudian cuba lagi.';
    $('btnPemuatCuba').onclick = cubaLagi;
    $('btnPemuatCuba').focus();
  },
  tutup() { skrin.hidden = true; }
};
// menu.js tidak mendedahkan keluarKeMenu, jadi butang keluar pada menu jeda digunakan
$('btnPemuatKeluar').onclick = () => $('btnJedaKeluar').click();
// halaman utama membuka permainan asal (pilih.js)
$('btnPemuatLama').onclick = () => { location.search = '?enjin=lama'; };
