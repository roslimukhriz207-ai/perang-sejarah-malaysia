// Teks sejarah yang berbeza dalam percubaan: apa yang direka, dan apa yang tidak dipersetujui oleh sumber.
// Teks asal dalam web/js/sejarah.js tidak diubah. Setiap pembetulan mesti menemui teks asalnya, supaya ia tidak hilang tanpa disedari jika teks asal berubah.
const S = window.SEJARAH, misi = S.misi['bukit-kepong'];
const cari = (id) => S.catatan.find((c) => c.id === id);
function tukar(senarai, mula, baharu) {
  const i = senarai.findIndex((t) => t.startsWith(mula));
  if (i < 0) throw new Error('nota.js: tiada teks yang bermula dengan ' + mula);
  senarai[i] = baharu;
}

const DIREKA = {
  kempen: 'darurat', id: 'rekaan', tajuk: 'Apa yang direka', kategori: 'Nota',
  teks: [
    'Wajah semua watak dalam misi ini ialah rekaan. Tiada wajah yang ditiru daripada gambar sebenar. Nama Sarjan Jamil dan Koperal Mohd Yassin digunakan sebagai penghormatan. Semua dialog juga rekaan.',
    'Dalam misi ini pemain membawa keluarga ke tepi sungai. Dalam peristiwa sebenar, wanita dan kanak-kanak terkorban dalam kebakaran.',
    'Dalam misi ini pemain mesti menembak kesemua 180 penyerang. Kebanyakan sumber menyebut kira-kira 180 orang menyerang balai; kira-kira 40 daripada mereka terbunuh, dan yang lain berundur selepas pertempuran selama kira-kira lima jam. Jadi lebih ramai yang tumbang dalam misi ini daripada dalam peristiwa sebenar. Cara mereka dibahagikan mengikut arah dan kumpulan ialah rekaan kami.',
    'Susun atur balai, berek, kubu, pagar dan jalan raya mengikut lakaran serangan yang dilukis kemudian; jarak dan ukurannya ialah anggaran kami. Masa api bermula, cara ia merebak, rupa balai semasa terbakar, cuaca, warna air dan kabus di sungai juga rekaan kami.',
    'Perkara berikut belum disahkan oleh sumber: warna dinding dan bumbung balai, rupa pagar kawat dan tempat pagar itu dipotong, berek, lampu halaman, jenis pelita, jeti dan bot polis, pokok getah di sebelah selatan, tempat dua Bren diletakkan, bahan kubu, warna baju, lencana dan tanda pangkat polis, kantung peluru, siapa yang sempat beruniform penuh, jenis raifel dan senapang Sten, senjata yang dipakai oleh isteri anggota polis, serta pakaian polis marin, polis tambahan, keluarga, penduduk kampung dan penyerang.'
  ],
  sumber: ['Nota pembangun permainan', 'Bukit Kepong incident, Wikipedia', 'Peristiwa Bukit Kepong, Wikipedia Bahasa Melayu']
};
S.catatan.unshift(DIREKA);

const TIBA = 'Penduduk Kampung Durian Chondong datang dengan sampan selepas pengganas berundur. Sumber tidak sependapat: ada yang menyebut mereka tiba di Bukit Kepong kira-kira jam 10 pagi, dan ada yang menyebut mereka tiba di Lenga pada waktu itu untuk membawa berita.';
const bantuan = cari('bantuan'), keluarga = cari('keluarga'), sten = cari('sten');
tukar(bantuan.teks, 'Penduduk Kampung Durian Chondong', TIBA);
bantuan.sumber.push('Peristiwa Bukit Kepong, Wikipedia Bahasa Melayu');
tukar(keluarga.teks, 'Jamilah Abu Bakar', 'Jamilah Abu Bakar, ketika itu masih kecil, terselamat dengan berpura-pura mati. Sinar Harian menyebut umurnya enam tahun, manakala Malay Mail menyebut empat tahun.');
tukar(keluarga.teks, 'Isteri dan anak-anak', 'Isteri dan anak-anak anggota polis tinggal di berek di belakang balai.');
keluarga.sumber.push('Last survivor of Bukit Kepong incident bemoans fading memory of sacrifice, Malay Mail');
sten.teks.splice(2, 0, 'Menurut JJ Raj, ketua polis daerah ketika itu, beliau menghantar dua Bren dan dua Sten ke balai ini sehari sebelum serangan (Sinar Harian).');
sten.sumber.push('Itulah tabik terakhir Sarjan Jamil, Sinar Harian');

// Senarai kehormatan selepas misi menyebut umur yang sama, jadi perbezaan sumber dinyatakan di situ juga.
const jamilah = S.kehormatan.terselamat.find(([n]) => n === 'Jamilah binti Abu Bakar');
if (!jamilah || !jamilah[1].startsWith('anak berusia enam tahun')) throw new Error('nota.js: catatan Jamilah dalam senarai kehormatan sudah berubah');
jamilah[1] = 'anak anggota polis yang masih kecil; terselamat dengan berpura-pura mati. Umurnya enam tahun menurut Sinar Harian, empat tahun menurut Malay Mail';

// Fakta selepas misi, dan halaman cerita sebelum dan selepas misi.
tukar(misi.fakta, 'Dua orang isteri anggota polis', 'Dua orang isteri anggota polis turut mengambil raifel. Pasukan bantuan dari Kampung Tui diserang hendap. ' + TIBA);
const halaman = (senarai, tarikh) => { const i = senarai.findIndex((h) => h.tarikh === tarikh); if (i < 0) throw new Error('nota.js: tiada halaman ' + tarikh); return i; };
misi.pembukaan.splice(halaman(misi.pembukaan, 'Nota'), 1, ...DIREKA.teks.map((teks) => ({ tarikh: DIREKA.tajuk, teks })));
misi.penutup[halaman(misi.penutup, '23 Februari 1950, pagi')].teks = 'Dalam peristiwa sebenar, pengganas yang masih hidup berundur ke dalam hutan. ' + TIBA;

// Halaman Tentang dalam web/index.html menyatakan semua seni dicipta khas. Itu tidak lagi benar bagi misi ini (lihat docs/ASET.md).
const KHAS = 'Semua seni, watak dan bunyi dalam permainan ini dicipta khas.', kredit = [...document.querySelectorAll('#skrinTentang p')].find((p) => p.textContent.includes(KHAS));
// halaman lama yang disimpan pelayar mungkin mempunyai ayat lain; itu bukan sebab untuk menghentikan permainan (ujian memeriksa teksnya)
if (kredit) kredit.textContent = kredit.textContent.replace(KHAS, 'Sebahagian bahan grafik misi Malam di Bukit Kepong, seperti tekstur tanah, kayu dan kain serta bentuk asas badan, kulit dan rambut, datang daripada Poly Haven dan komuniti MakeHuman (lesen CC0). Seni lain, watak dan bunyi dicipta khas.');

// Nota ini sentiasa terbuka, juga bagi pemain yang sudah ada kemajuan tersimpan. Dipanggil oleh menu.js (lihat alat/bina.mjs).
window.Percubaan.sediaCatatan = (data) => { if (!data.catatan.includes(DIREKA.id)) data.catatan.unshift(DIREKA.id); };
