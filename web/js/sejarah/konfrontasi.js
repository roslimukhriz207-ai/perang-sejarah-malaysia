// Perang Sejarah Malaysia - kandungan sejarah kempen "Konfrontasi" (1963-1966).
// Fakta diringkaskan daripada dokumen kajian "Malaysia's armed conflicts 1511-2013", bahagian 17,
// termasuk artikel Melayu "Pertempuran Kalabakan 1963". Perkara yang dipertikaikan ditanda dengan jelas.
'use strict';

(function () {
  const S = window.SEJARAH;
  const k = S.kempen.find(x => x.id === 'konfrontasi');
  k.sedia = true;
  k.ringkas = 'Perang yang tidak diisytiharkan di sempadan Borneo. Misi pertama: serangan malam ke atas kem Askar Melayu di Kalabakan, Sabah.';
  k.misi = [
    { id: 'kalabakan', tajuk: 'Malam Berapi Kalabakan', tarikh: '29 Disember 1963', tempat: 'Kalabakan, Sabah',
      ringkas: 'Kem Batalion Ketiga Rejimen Askar Melayu di kawasan pembalakan Kalabakan diserang dari bukit pada waktu malam. Padamkan pelita, bantu balai polis yang turut diserang, dan bertahan sehingga bantuan tiba.',
      nota: 'Kapten Zainol Abidin Yaacob ialah tokoh sebenar dan tidak dilakonkan dalam permainan. Watak lain, dialog dan sebahagian aksi direka. Musuh dipanggil penceroboh; ini sejarah zamannya, bukan gambaran tentang mana-mana bangsa.' }
  ];

  S.misi['kalabakan'] = {
    pembukaan: [
      { tarikh: '16 September 1963', teks: 'Malaysia ditubuhkan, menyatukan Tanah Melayu, Singapura, Sabah dan Sarawak. Presiden Sukarno menentangnya dengan slogan \u201cGanyang Malaysia\u201d, dan pertempuran tercetus di sepanjang sempadan Borneo.' },
      { tarikh: 'Disember 1963', teks: 'Sekumpulan penceroboh bersenjata menyusup ke Sabah melalui Serudung dan Silimpopon dalam empat pasukan. Pada 21 Disember mereka merompak sebuah kedai.' },
      { tarikh: '29 Disember 1963', teks: 'Di Kalabakan, sebuah kawasan pembalakan dekat Tawau, Batalion Ketiga Rejimen Askar Melayu (3 RAMD) berkhemah di bawah pimpinan Kapten Zainol Abidin Yaacob. Balai polis berdekatan dikawal 15 anggota.' },
      { tarikh: 'Nota', teks: 'Kapten Zainol Abidin Yaacob ialah tokoh sebenar dan tidak dilakonkan dalam permainan. Watak lain dan dialog direka. Bilangan penyerang dipertikaikan: sumber Inggeris menyebut 45 hingga 50 orang, kajian Melayu menyebut kira-kira 128.' },
      { tarikh: 'Anda ialah', teks: 'Seorang askar 3 RAMD yang baru masuk giliran kawal malam.' }
    ],
    penutup: [
      { tarikh: 'Malam 29 Disember', teks: 'Pertempuran berlangsung kira-kira empat jam. Balai polis Kalabakan tidak jatuh. Bantuan pertama tiba daripada Skuadron A, Rejimen Kedua Peninjau, di bawah Leftenan M.B.T. Chong.' },
      { tarikh: 'Yang terkorban', teks: 'Batalion Ketiga Rejimen Askar Melayu kehilangan seorang pegawai dan tujuh askar, dan 18 orang cedera. Kapten Zainol Abidin Yaacob antara yang terkorban.' },
      { tarikh: 'Selepas itu', teks: 'Penduduk membina kubu dan tempat mendarat helikopter di bawah perintah berkurung dan pas keselamatan. Hingga kini, penduduk tempatan menyebut peristiwa itu Malam Berapi Kalabakan.' },
      { tarikh: '11 Ogos 1966', teks: 'Konfrontasi tamat dengan perjanjian damai selepas perubahan kerajaan di Indonesia. Hari ini Malaysia dan Indonesia ialah jiran dan rakan yang rapat.' }
    ],
    dedikasi: 'Didedikasikan kepada Kapten Zainol Abidin Yaacob dan anggota Batalion Ketiga Rejimen Askar Melayu yang terkorban di Kalabakan pada 29 Disember 1963, serta anggota polis dan Pengawal Kampung yang mempertahankan balai.',
    labelTumpas: 'Penceroboh ditumpaskan', labelMasa: 'Masa bertahan',
    fakta: [
      'Konfrontasi ialah perang yang tidak diisytiharkan dari Januari 1963 hingga Ogos 1966, kebanyakannya di sepanjang sempadan Borneo sejauh 1,500 km.',
      'Di Kalabakan, kumpulan pertama menembak kem 3 RAMD dari sebuah bukit, dan kumpulan kedua menyerang balai polis kira-kira sepuluh minit kemudian. Masa serangan yang tidak selari melemahkan serangan itu.',
      '3 RAMD kehilangan seorang pegawai dan tujuh askar terkorban, dan 18 cedera. Bilangan penyerang dipertikaikan: 45 hingga 50 orang atau kira-kira 128.'
    ]
  };

  const sumber = ['Pertempuran Kalabakan 1963 (Jurnal Sejarah, Universiti Malaya)', 'Raid on Kalabakan, Wikipedia', 'Indonesia\u2013Malaysia confrontation, Wikipedia', 'Dokumen kajian "Malaysia\u2019s armed conflicts 1511\u20132013", bahagian 17'];
  [
    {
      id: 'konfrontasi', tajuk: 'Konfrontasi 1963\u20131966', kategori: 'Peristiwa',
      teks: [
        'Indonesia di bawah Presiden Sukarno menentang penubuhan Malaysia, yang dilihatnya sebagai projek penjajah British. Slogannya ialah \u201cGanyang Malaysia\u201d.',
        'Pertempuran berlaku kebanyakannya di sempadan Borneo, dengan beberapa pendaratan di Johor pada 1964. Malaysia dibantu oleh pasukan British, Gurkha, Australia dan New Zealand.'
      ],
      sumber
    },
    {
      id: 'kalabakan', tajuk: 'Kalabakan', kategori: 'Tempat',
      teks: [
        'Kalabakan terletak di kawasan pembalakan dekat Tawau, di pantai timur Sabah, tidak jauh dari sempadan Kalimantan.',
        'Pada 1963 kawasan ini dikelilingi hutan, kem pembalakan dan sungai yang menjadi jalan utama.'
      ],
      sumber
    },
    {
      id: 'serangan-kalabakan', tajuk: 'Serangan malam 29 Disember 1963', kategori: 'Peristiwa',
      teks: [
        'Kira-kira pukul 8 malam, sekumpulan penyerang menembak kedudukan 3 RAMD dari sebuah bukit, iaitu Platun 1 Kompeni A dan dua seksyen Platun 10 Kompeni C. Kumpulan kedua menyerang balai polis kira-kira sepuluh minit kemudian.',
        'Kajian Melayu menyebut kira-kira 128 orang marin KKO dan pengakap Pramuka datang dalam empat pasukan. Sumber Inggeris menyebut 45 hingga 50 orang. Angka ini dipertikaikan.'
      ],
      sumber
    },
    {
      id: 'ramd3', tajuk: 'Batalion Ketiga Rejimen Askar Melayu', kategori: 'Pasukan',
      teks: [
        'Batalion Ketiga Rejimen Askar Melayu Diraja (3 RAMD) dihantar ke Sabah untuk mengawal kawasan dekat sempadan selepas Malaysia ditubuhkan.',
        'Askar memakai seragam hijau hutan, topi hutan dan kelengkapan web corak 1958.'
      ],
      sumber
    },
    {
      id: 'zainol', tajuk: 'Kapten Zainol Abidin Yaacob', kategori: 'Tokoh',
      teks: [
        'Kapten Zainol Abidin Yaacob ialah pegawai 3 RAMD di Kalabakan. Beliau terkorban dalam serangan malam 29 Disember 1963 bersama tujuh askar.',
        'Permainan ini tidak melakonkan beliau sebagai watak, sebagai tanda hormat.'
      ],
      sumber
    },
    {
      id: 'balai-kalabakan', tajuk: 'Balai polis yang bertahan', kategori: 'Tempat',
      teks: [
        'Balai polis Kalabakan dikawal 15 anggota polis ketika diserang. Kemudian 19 lagi anggota polis dan Pengawal Kampung datang membantu.',
        'Balai itu tidak jatuh sepanjang malam.'
      ],
      sumber
    },
    {
      id: 'peninjau', tajuk: 'Bantuan Rejimen Peninjau', kategori: 'Pasukan',
      teks: [
        'Bantuan pertama ke Kalabakan ialah Skuadron A, Rejimen Kedua Peninjau, di bawah Leftenan M.B.T. Chong.',
        'Rejimen Peninjau menggunakan kereta perisai ringan untuk meronda jalan. (Jenis kenderaan dalam permainan ini tidak semestinya tepat.)'
      ],
      sumber
    },
    {
      id: 'senjata-1963', tajuk: 'SLR dan GPMG', kategori: 'Senjata',
      teks: [
        'Askar Komanwel dan Malaysia ketika Konfrontasi menggunakan raifel separa automatik L1A1 SLR, senapang Sterling, mesingan Bren dan GPMG, serta mortar.',
        'Dalam permainan ini, anda membawa SLR dan boleh mengambil sepucuk GPMG di kubu balai polis. Senjata tidak semestinya tepat dengan rekod.'
      ],
      sumber
    },
    {
      id: 'malam-berapi', tajuk: 'Malam Berapi Kalabakan', kategori: 'Kenangan',
      teks: [
        'Penduduk tempatan menyebut peristiwa itu Malam Berapi Kalabakan.',
        'Selepas serangan, penduduk membina kubu pertahanan dan tempat mendarat helikopter. Perintah berkurung dan pas keselamatan dikuatkuasakan.'
      ],
      sumber
    },
    {
      id: 'long-jawai', tajuk: 'Long Jawai, 28 September 1963', kategori: 'Peristiwa',
      teks: [
        'Kira-kira 150 askar Indonesia menyerang sebuah pos di Long Jawai, Sarawak, yang dikawal 6 askar Gurkha, 2 anggota polis dan 21 Pengakap Sempadan. Sepuluh pengakap yang ditawan dibunuh.',
        'Pada 1 Oktober, askar Gurkha menyerang hendap perahu panjang penyerang yang berundur.'
      ],
      sumber
    },
    {
      id: 'plaman-mapu', tajuk: 'Plaman Mapu, 27 April 1965', kategori: 'Peristiwa',
      teks: [
        'Antara 350 hingga 400 askar tetap Indonesia menyerang pangkalan di puncak bukit Plaman Mapu, Sarawak, yang dikawal kira-kira 36 askar payung terjun British.',
        'Pangkalan itu bertahan dalam hujan dan gelap sehingga serangan berundur.'
      ],
      sumber
    },
    {
      id: 'perdamaian', tajuk: 'Berakhirnya Konfrontasi', kategori: 'Peristiwa',
      teks: [
        'Konfrontasi berakhir selepas percubaan rampasan kuasa 1965 di Indonesia dan naiknya Suharto. Perjanjian damai ditandatangani pada 11 Ogos 1966.',
        'Nota permainan: Malaysia dan Indonesia ialah jiran yang rapat hari ini. Misi ini menceritakan sejarah zamannya dan tidak menggambarkan rakyat Indonesia sebagai musuh.'
      ],
      sumber
    }
  ].forEach(c => S.catatan.push(Object.assign({ kempen: 'konfrontasi' }, c)));
})();
