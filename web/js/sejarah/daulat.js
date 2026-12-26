// Perang Sejarah Malaysia - kandungan sejarah kempen "Op Daulat" (2013).
// Fakta diringkaskan daripada dokumen kajian "Malaysia's armed conflicts 1511-2013", bahagian 22.
// Misi ini ialah senario pencerobohan pesisir yang diilhamkan oleh Op Daulat, bukan lakonan semula
// kematian sebenar. Mereka yang gugur hanya disebut dalam nota peringatan.
'use strict';

(function () {
  const S = window.SEJARAH;
  const k = S.kempen.find(x => x.id === 'daulat');
  k.sedia = true;
  k.ringkas = 'Operasi bersama tentera dan polis di pantai timur Sabah. Misi pertama: sapuan subuh dari ladang sawit ke kampung pesisir.';
  k.misi = [
    { id: 'fajar-pesisir', tajuk: 'Fajar di Pesisir', tarikh: 'Mac 2013', tempat: 'Pantai timur Sabah',
      ringkas: 'Selepas serangan udara pada waktu subuh, ikut kenderaan perisai melalui ladang kelapa sawit, bersihkan kampung pesisir dan halang penceroboh yang cuba mendarat dari laut.',
      nota: 'Senario ini diilhamkan oleh Op Daulat 2013. Tempat, watak dan aksi dalam permainan direka, dan tiada orang sebenar dilakonkan. Musuh ialah kumpulan bersenjata yang menceroboh, bukan mana-mana bangsa atau negara.' }
  ];

  S.misi['fajar-pesisir'] = {
    pembukaan: [
      { tarikh: '11 Februari 2013', teks: 'Sekumpulan pengikut bersenjata seorang penuntut takhta Kesultanan Sulu mendarat di Kampung Tanduo, dekat Lahad Datu, Sabah. Pasukan keselamatan Malaysia mengepung kampung itu dan rundingan bermula.' },
      { tarikh: '1 dan 3 Mac 2013', teks: 'Rundingan gagal. Dalam tembak-menembak di Tanduo dan serang hendap dekat Semporna, lapan anggota polis Malaysia terkorban.' },
      { tarikh: '5 Mac 2013', teks: 'Op Daulat bermula. Jet tentera udara menyerang dahulu, kemudian pasukan tentera dan polis mara dengan kenderaan perisai.' },
      { tarikh: 'Nota', teks: 'Misi ini senario rekaan yang diilhamkan oleh Op Daulat. Ia tidak melakonkan semula peristiwa atau kematian sebenar. Mereka yang gugur disebut dalam nota peringatan di akhir misi.' },
      { tarikh: 'Anda ialah', teks: 'Seorang askar dalam operasi bersama tentera dan polis.' }
    ],
    penutup: [
      { tarikh: '11 Mac 2013', teks: 'Kampung Tanduo diisytiharkan selamat. Pertempuran berakhir pada 24 Mac 2013.' },
      { tarikh: '29 Jun 2013', teks: 'Op Daulat digantikan oleh Kawasan Keselamatan Khas Pantai Timur Sabah (ESSCOM), yang mengawal perairan dan pesisir pantai timur Sabah.' },
      { tarikh: 'Wira tanah air', teks: 'Sepuluh anggota pasukan keselamatan Malaysia dan enam orang awam terkorban. Antara yang diingati di tugu peringatan Pasukan Gerakan Am ialah ASP Zulkifli Mamat dan Sarjan Sabaruddin Daud dari 69 Komando.' }
    ],
    dedikasi: 'Didedikasikan kepada anggota polis dan tentera Malaysia yang gugur dalam peristiwa Lahad Datu dan Op Daulat 2013, serta orang awam yang terkorban.',
    labelTumpas: 'Penceroboh ditumpaskan', labelMasa: 'Masa operasi',
    fakta: [
      'Pencerobohan bermula pada 11 Februari 2013 di Kampung Tanduo. Op Daulat bermula pada 5 Mac dengan serangan udara, dan pertempuran tamat pada 24 Mac.',
      'Op Daulat ialah operasi bersama Tentera Darat, Tentera Laut (PASKAL), Tentera Udara (PASKAU dan jet F/A-18D serta Hawk) dan Polis Diraja Malaysia (VAT 69 Komando, Pasukan Gerakan Am dan Polis Marin).',
      'Kira-kira 72 orang terbunuh: 56 penceroboh (68 menurut kerajaan Malaysia), 10 anggota keselamatan Malaysia dan 6 orang awam. Kira-kira 149 orang ditahan.'
    ]
  };

  const sumber = ['2013 Lahad Datu standoff, Wikipedia', 'Peristiwa Lahad Datu jadi iktibar, Sinar Harian (2019)', 'Dokumen kajian "Malaysia\u2019s armed conflicts 1511\u20132013", bahagian 22'];
  [
    {
      id: 'lahad-datu', tajuk: 'Pencerobohan Lahad Datu', kategori: 'Peristiwa',
      teks: [
        'Pada 11 Februari 2013, sekurang-kurangnya 101 pengikut bersenjata mendarat di Kampung Tanduo, dekat Lahad Datu. Mereka menggelar diri mereka Pasukan Keselamatan Diraja Kesultanan Sulu, diketuai Agbimuddin Kiram.',
        'Media Filipina menyebut 235 orang dan Kiram mendakwa 400. Malaysia mengepung kampung itu sementara rundingan berjalan.'
      ],
      sumber
    },
    {
      id: 'tuntutan-sulu', tajuk: 'Tuntutan lama ke atas Sabah', kategori: 'Pertikaian',
      teks: [
        'Jamalul Kiram III, seorang penuntut takhta Kesultanan Sulu, menghantar adiknya untuk menuntut semula pantai timur Sabah berdasarkan tuntutan lama Sulu.',
        'Malaysia berpegang bahawa Sabah ialah wilayahnya. Filipina mempunyai tuntutan yang tidak aktif, tetapi presidennya menggesa kumpulan itu pulang.'
      ],
      sumber
    },
    {
      id: 'detik-hitam', tajuk: 'Detik hitam 1 Mac 2013', kategori: 'Peristiwa',
      teks: [
        'Pada 1 Mac 2013, tembak-menembak berlaku di Kampung Tanduo dan dua anggota polis terkorban. Siapa yang melepaskan tembakan dahulu dipertikaikan.',
        'Pada 3 Mac, enam lagi anggota polis terkorban dalam serang hendap dekat Semporna. Laporan Malaysia menyebut 1 Mac sebagai detik hitam.'
      ],
      sumber
    },
    {
      id: 'op-daulat', tajuk: 'Op Daulat', kategori: 'Peristiwa',
      teks: [
        'Op Daulat bermula pada 5 Mac 2013 dengan serangan udara, kemudian serangan kenderaan perisai dan polis. Kampung Tanduo diisytiharkan selamat pada 11 Mac.',
        'Pertempuran berakhir pada 24 Mac. Pada 29 Jun, operasi ini digantikan oleh ESSCOM.'
      ],
      sumber
    },
    {
      id: 'pasukan-bersama', tajuk: 'Operasi bersama', kategori: 'Pasukan',
      teks: [
        'Op Daulat melibatkan Tentera Darat termasuk Rejimen Askar Melayu Diraja, Polis Diraja Malaysia (VAT 69 Komando, Pasukan Gerakan Am dan Polis Marin), Tentera Laut (PASKAL) dan Tentera Udara (PASKAU).',
        'Jet F/A-18D dan Hawk Tentera Udara Diraja Malaysia membuka operasi dengan serangan udara.'
      ],
      sumber
    },
    {
      id: 'senjata-2013', tajuk: 'Senjata dan kenderaan 2013', kategori: 'Senjata',
      teks: [
        'Pasukan Malaysia menggunakan karbin M4, raifel M16, MP5, Steyr AUG, GPMG dan raifel penembak tepat, serta kenderaan perisai Adnan dan Condor dan bot peronda.',
        'Dalam permainan ini anda membawa M4 dan boleh mengambil GPMG dari kenderaan perisai. Kenderaan dalam permainan dipermudahkan.'
      ],
      sumber
    },
    {
      id: 'ladang-sawit', tajuk: 'Ladang sawit dan kampung pesisir', kategori: 'Tempat',
      teks: [
        'Pantai timur Sabah ialah tanah rata yang dipenuhi ladang kelapa sawit, jalan ladang, kampung atas tiang di tepi air dan hutan bakau.',
        'Di hadapannya terletak Laut Sulu dan Teluk Darvel. Udaranya sangat lembap.'
      ],
      sumber
    },
    {
      id: 'esscom', tajuk: 'ESSCOM', kategori: 'Peristiwa',
      teks: [
        'Kawasan Keselamatan Khas Pantai Timur Sabah (ESSCOM) ditubuhkan untuk mengawal pesisir dan perairan pantai timur Sabah selepas Op Daulat.',
        'Ia mengambil alih tugas Op Daulat pada 29 Jun 2013.'
      ],
      sumber
    },
    {
      id: 'korban-2013', tajuk: 'Korban', kategori: 'Kenangan',
      teks: [
        'Kira-kira 72 orang terbunuh: 56 penceroboh (68 menurut kerajaan Malaysia), 10 anggota keselamatan Malaysia dan 6 orang awam. Kira-kira 149 orang ditahan.',
        'Sinar Harian melaporkan tugu peringatan di ibu pejabat Pasukan Gerakan Am bagi lapan wira tanah air, termasuk ASP Zulkifli Mamat dan Sarjan Sabaruddin Daud dari 69 Komando.'
      ],
      sumber
    },
    {
      id: 'jiran-2013', tajuk: 'Jiran, bukan musuh', kategori: 'Pertikaian',
      teks: [
        'Kapal tentera laut Filipina meronda di sebelah sempadan lautnya, dan Presiden Filipina menggesa kumpulan itu pulang.',
        'Nota permainan: musuh dalam misi ini ialah kumpulan bersenjata yang menceroboh. Ia tidak menggambarkan rakyat Filipina atau orang Suluk sebagai musuh.'
      ],
      sumber
    }
  ].forEach(c => S.catatan.push(Object.assign({ kempen: 'daulat' }, c)));
})();
