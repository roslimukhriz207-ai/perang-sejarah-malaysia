// Perang Sejarah Malaysia - kandungan sejarah (kempen, catatan sejarah, naratif).
// Fakta diambil daripada dokumen kajian "Malaysia's armed conflicts 1511-2013".
// Sumber yang tidak sependapat ditandakan dengan jelas.
'use strict';

window.SEJARAH = {
  // Kempen disusun ikut garis masa. Hanya yang "sedia: true" boleh dimainkan sekarang.
  kempen: [
    {
      id: 'melaka', zaman: '1511', tajuk: 'Kejatuhan Melaka',
      ringkas: 'Armada Portugis menyerang Melaka. Pertempuran di jambatan sungai, gajah perang dan lela Melaka.',
      warna: '#8a5a2b', sedia: false
    },
    {
      id: 'perak', zaman: '1875–1876', tajuk: 'Perang Perak',
      ringkas: 'Kubu Pasir Salak, serang hendap di sungai dan laluan Bukit Gantang.',
      warna: '#5f6b3a', sedia: false
    },
    {
      id: 'pd2', zaman: '1941–1945', tajuk: 'Perang Dunia Kedua',
      ringkas: 'Kampar dan Slim River: pertahanan di pinggir hutan menentang kereta kebal.',
      warna: '#4e5547', sedia: false
    },
    {
      id: 'darurat', zaman: '1948–1960', tajuk: 'Darurat',
      ringkas: 'Perang hutan selama 12 tahun. Misi pertama: malam terakhir di Balai Polis Bukit Kepong.',
      warna: '#a33a22', sedia: true,
      misi: [
        { id: 'bukit-kepong', tajuk: 'Malam di Bukit Kepong', tarikh: '23 Februari 1950', tempat: 'Sungai Muar, Johor',
          ringkas: 'Sebuah balai polis kayu di tebing Sungai Muar dikepung dalam gelap. Pertahankan balai bersama rakan anggota polis, selamatkan keluarga di berek dan bertahan sehingga subuh.',
          nota: 'Anggota polis dalam misi ini dinamakan dengan nama sebenar. Dialog dan sebahagian aksi direka untuk permainan.' }
      ]
    },
    {
      id: 'konfrontasi', zaman: '1963–1966', tajuk: 'Konfrontasi',
      ringkas: 'Serangan malam di kem Kalabakan, Sabah, dan rondaan di sempadan Borneo.',
      warna: '#2f5d50', sedia: false
    },
    {
      id: 'daulat', zaman: '2013', tajuk: 'Op Daulat',
      ringkas: 'Lahad Datu: ladang kelapa sawit, pesisir bakau dan operasi bersama moden.',
      warna: '#3b4f63', sedia: false
    }
  ],

  // Naratif, fakta dan dedikasi setiap misi. Kempen lain menambah entri melalui js/sejarah/*.js.
  misi: {},

  // Naratif pembukaan Bukit Kepong (setiap halaman dipaparkan satu demi satu).
  pembukaan: [
    { tarikh: 'Tanah Melayu, 1948', teks: 'Pada Jun 1948, kerajaan mengisytiharkan Darurat. Pengganas komunis menyerang ladang getah, balai polis dan kampung di seluruh negeri.' },
    { tarikh: 'Sungai Muar, Johor', teks: 'Di tebing selatan Sungai Muar berdiri sebuah balai polis kayu yang kecil: Balai Polis Bukit Kepong. Ia dijaga oleh 25 anggota polis, dibantu polis tambahan, bersama isteri dan anak-anak mereka.' },
    { tarikh: 'Dinihari, 23 Februari 1950', teks: 'Kira-kira 180 pengganas komunis mengepung balai dalam gelap. Pertempuran ini akan berlarutan kira-kira lima jam.' },
    { tarikh: 'Nota', teks: 'Nama anggota polis dalam permainan ini ialah nama sebenar daripada rekod. Dialog dan sebahagian aksi direka untuk permainan, sebagai penghormatan kepada anggota polis dan keluarga yang terkorban.' },
    { tarikh: 'Anda ialah', teks: 'Seorang konstabel di Balai Polis Bukit Kepong, di bawah pimpinan Sarjan Jamil Mohd Shah, ketua balai.' }
  ],

  // Penutup selepas misi tamat.
  penutup: [
    { tarikh: '23 Februari 1950, pagi', teks: 'Penduduk Kampung Durian Chondong tiba dengan sampan kira-kira jam 10 pagi. Pengganas berundur ke dalam hutan.' },
    { tarikh: 'Yang terkorban', teks: 'Dalam peristiwa sebenar, 14 anggota polis, 5 polis tambahan serta beberapa orang awam dan ahli keluarga terkorban. Hanya tiga anggota polis dan seorang pengawal kampung terselamat.' },
    { tarikh: 'Diingati', teks: 'Bukit Kepong menjadi lambang keberanian Polis DiRaja Malaysia. Keluarga dan pasukan polis masih mengadakan majlis memperingati mereka hingga hari ini.' }
  ],

  dedikasi: 'Didedikasikan kepada Sarjan Jamil Mohd Shah dan anggota Balai Polis Bukit Kepong, polis tambahan, isteri dan anak-anak mereka yang terkorban mempertahankan balai pada 23 Februari 1950.',

  // Senarai Kehormatan. Sumber: senarai anggota polis terkorban (Wikipedia, berdasarkan rekod PDRM),
  // artikel Bukit Kepong incident (Wikipedia), Sinar Harian dan Utusan Malaysia. Ejaan ikut senarai polis.
  kehormatan: {
    polis: [
      ['Sarjan', '3493', 'Jamil bin Mohd Shah', 'Ketua Balai Polis Bukit Kepong, berumur 28 tahun'],
      ['Koperal', '7068', 'Mohd Yassin bin Haji Abdul Wahab', ''],
      ['Lans Koperal', '7168', 'Jidin bin Omar', ''],
      ['Konstabel', '3933', 'Hamzah bin Ahmad', ''],
      ['Konstabel', '5674', 'Abu bin Mohd Ali', ''],
      ['Konstabel', '7493', 'Mohamad @ Ahmad bin Jaafar', 'Utusan Malaysia mengeja Ahmad Muhammad Jaafar'],
      ['Konstabel', '7862', 'Abdul Kadir bin Jusoh', 'satu sumber mengeja Abu Kadir'],
      ['Konstabel', '8600', 'Jaafar bin Hassan', ''],
      ['Konstabel', '9136', 'Hassan bin Othman', 'satu sumber mengeja Osman'],
      ['Konstabel Polis Khas (EPC)', '3475', 'Mohd Tap bin Lazim', ''],
      ['Konstabel Polis Khas (EPC)', '3795', 'Jaafar bin Arshad', ''],
      ['Konstabel Polis Marin', '60', 'Ibrahim bin Adam', ''],
      ['Konstabel Polis Marin', '68', 'Awang bin Ali', ''],
      ['Konstabel Polis Marin', '181', 'Basiron bin Adam', '']
    ],
    tambahan: [
      ['Polis Tambahan', '1912', 'Mahmood bin Saat', ''],
      ['Polis Tambahan', '1925', 'Ali Akob bin Othman', 'satu sumber mengeja Akop'],
      ['Polis Tambahan', '2098', 'Redzuan bin Alias', ''],
      ['Polis Tambahan', '2127', 'Othman bin Yahya', ''],
      ['Polis Tambahan', '2130', 'Samad bin Yatim', '']
    ],
    keluarga: [
      ['Fatimah binti Yaaba', 'isteri Konstabel Polis Marin Abu Bakar Daud'],
      ['Saadiah', 'isteri Konstabel Abu Mohd Ali'],
      ['Dua orang anak Konstabel Abu Mohd Ali', 'nama mereka tidak ditemui dalam sumber yang dibaca'],
      ['Embong Lazim dan Koh Ah Cheng', 'disenaraikan dalam satu sumber tanpa pangkat; peranan dan nasib belum disahkan']
    ],
    terselamat: [
      ['Konstabel Polis Marin 37 Abu Bakar bin Daud', 'cedera; satu akhbar menyebutnya terkorban, belum disahkan'],
      ['Konstabel 7645 Yusoff bin Rono', 'cedera; kemudian bersara sebagai sarjan'],
      ['Konstabel 10533 Othman bin Yusoff', 'cedera'],
      ['Konstabel Polis Khas 3472 Ahmad bin Khalid', 'cedera'],
      ['Jamilah binti Abu Bakar', 'anak berusia enam tahun, terselamat dengan berpura-pura mati']
    ],
    nota: 'Sumber tidak sependapat tentang jumlah dan ejaan nama. Senarai ini mengikut senarai anggota polis yang terkorban (Wikipedia, berdasarkan rekod polis), dengan perbezaan ejaan ditanda. Istilah Melayu bagi pangkat EPC (Extra Police Constable) belum disahkan. Sumber: Bukit Kepong incident dan List of Malaysian police officers killed in the line of duty (Wikipedia); Peristiwa Bukit Kepong (Sinar Harian); Anak wira Bukit Kepong cerita kekejaman komunis (Utusan Malaysia).'
  },

  // Catatan Sejarah: dibuka ketika bermain (kutip dokumen, capai peringkat, atau jelajah).
  catatan: [
    {
      kempen: 'darurat', id: 'darurat', tajuk: 'Darurat 1948–1960', kategori: 'Peristiwa',
      teks: [
        'Darurat (juga disebut Darurat Malaya Pertama) ialah perang hutan selama 12 tahun antara tentera gerila Parti Komunis Malaya dan kerajaan, dibantu pasukan Komanwel.',
        'Ia bermula selepas tiga pengurus ladang dibunuh di Ladang Elphil berhampiran Sungai Siput, Perak, pada Jun 1948 (tarikh rasmi 16 Jun).',
        'Kira-kira 11,000 orang terkorban sepanjang Darurat. Rejimen Askar Melayu berkembang daripada tiga kepada tujuh batalion dalam tempoh ini.'
      ],
      sumber: ['Bab Ketiga: Angkatan Tentera Malaysia', 'Malayan Emergency, Wikipedia', 'Malayan Emergency, National Army Museum']
    },
    {
      kempen: 'darurat', id: 'balai', tajuk: 'Balai Polis Bukit Kepong', kategori: 'Tempat',
      teks: [
        'Sebuah balai polis kayu di tebing selatan Sungai Muar, Johor, jauh di pedalaman dan hanya mudah dihubungi melalui sungai.',
        'Pada malam serangan, balai dijaga oleh 25 anggota polis di bawah Sarjan Jamil Mohd Shah, ketua balai berumur 28 tahun, bersama polis tambahan dan keluarga mereka yang tinggal di berek.',
        'Semasa pertempuran, pengganas membakar balai dan berek.'
      ],
      sumber: ['Peristiwa Bukit Kepong, Sinar Harian', 'Bukit Kepong incident, Wikipedia']
    },
    {
      kempen: 'darurat', id: 'serangan', tajuk: 'Serangan dinihari', kategori: 'Peristiwa',
      teks: [
        'Kira-kira 180 pengganas komunis menyerang balai. Pertempuran berlarutan kira-kira lima jam.',
        'Sumber tidak sependapat tentang masa serangan bermula: Sinar Harian menyebut kira-kira 2.30 pagi, manakala sumber berbahasa Inggeris menyebut kira-kira 4.15 pagi.',
        'Sinar Harian menyebut 25 orang terkorban, termasuk anggota polis, ahli keluarga dan orang awam. Sumber lain menyenaraikan mangsa secara berbeza.'
      ],
      sumber: ['Peristiwa Bukit Kepong, Sinar Harian', 'Bukit Kepong incident, Wikipedia']
    },
    {
      kempen: 'darurat', id: 'sungai-muar', tajuk: 'Sungai Muar', kategori: 'Tempat',
      teks: [
        'Sungai Muar ialah jalan utama ke Bukit Kepong pada tahun 1950. Bekalan, berita dan bantuan datang dengan sampan dan perahu.',
        'Pada pagi serangan, penduduk Kampung Durian Chondong tiba dengan sampan kira-kira jam 10 pagi untuk membantu.'
      ],
      sumber: ['Bukit Kepong incident, Wikipedia']
    },
    {
      kempen: 'darurat', id: 'polis-tambahan', tajuk: 'Polis Tambahan', kategori: 'Pasukan',
      teks: [
        'Polis Tambahan membantu polis biasa menjaga balai, ladang dan kampung semasa Darurat.',
        'Dalam peristiwa Bukit Kepong, lima polis tambahan terkorban.',
        'Semasa Darurat, kerajaan turut melatih 250,000 Pengawal Kampung (Home Guard) dan 37,000 Konstabel Khas.'
      ],
      sumber: ['Malayan Emergency, Wikipedia', 'Bukit Kepong incident, Wikipedia']
    },
    {
      kempen: 'darurat', id: 'lee-enfield', tajuk: 'Raifel Lee-Enfield', kategori: 'Senjata',
      teks: [
        'Raifel bolt-action buatan British yang digunakan polis dan tentera di Tanah Melayu. Ia menembak satu das setiap kali bolt ditarik dan diisi dengan klip peluru.',
        'Versi pendek, Lee-Enfield No. 5 "jungle carbine", digunakan dalam rondaan hutan semasa Darurat.',
        'Dalam permainan: kuat dan tepat, tetapi perlahan.'
      ],
      sumber: ['Malayan Emergency, Wikipedia (senjata ialah pengetahuan umum)']
    },
    {
      kempen: 'darurat', id: 'sten', tajuk: 'Senapang Sten', kategori: 'Senjata',
      teks: [
        'Senapang mesin ringan British yang murah dan ringkas, dengan kelopak peluru di sisi kiri.',
        'Digunakan oleh pasukan keselamatan semasa Darurat. Pengganas juga memiliki Sten daripada simpanan senjata zaman perang.',
        'Dalam permainan: menembak laju dari jarak dekat, kurang tepat dari jauh.'
      ],
      sumber: ['Malayan Emergency, Wikipedia (senjata ialah pengetahuan umum)']
    },
    {
      kempen: 'darurat', id: 'keluarga', tajuk: 'Keluarga di berek', kategori: 'Manusia',
      teks: [
        'Isteri dan anak-anak anggota polis tinggal di berek bersebelahan balai.',
        'Semasa pertempuran, dua orang isteri anggota polis mengambil raifel dan turut menembak mempertahankan balai. Sumber yang dibaca tidak menamakan mereka.',
        'Fatimah binti Yaaba dan Saadiah, isteri anggota polis, terkorban bersama anak-anak di berek yang dibakar.',
        'Mariam (Marian) Ibrahim menarik suaminya, Konstabel Mohamad @ Ahmad Jaafar yang cedera, ke tepi sungai. Beliau meninggal dunia dalam bot ke Hospital Muar (Utusan Malaysia).',
        'Jamilah Abu Bakar, ketika itu berusia enam tahun, terselamat dengan berpura-pura mati (Sinar Harian).'
      ],
      sumber: ['Peristiwa Bukit Kepong, Sinar Harian', 'Anak wira Bukit Kepong cerita kekejaman komunis, Utusan Malaysia', 'Bukit Kepong incident, Wikipedia']
    },
    {
      kempen: 'darurat', id: 'bantuan', tajuk: 'Bantuan dari kampung', kategori: 'Peristiwa',
      teks: [
        'Pasukan bantuan dari Kampung Tui, diketuai ketua kampung Ali Mustafa dan dikawal 13 polis tambahan, diserang hendap kira-kira setengah kilometer dari balai. Dua lagi polis tambahan terkorban.',
        'Penduduk Kampung Durian Chondong datang dengan sampan kira-kira jam 10 pagi, selepas pengganas berundur.'
      ],
      sumber: ['Bukit Kepong incident, Wikipedia']
    },
    {
      kempen: 'darurat', id: 'pengganas', tajuk: 'Parti Komunis Malaya dan tenteranya', kategori: 'Pasukan',
      teks: [
        'Parti Komunis Malaya, yang memimpin MPAJA semasa Perang Dunia Kedua, bangkit menentang kerajaan pada tahun 1948. Sumber Malaysia menyebut pejuangnya sebagai pengganas komunis.',
        'Tenteranya dipimpin Chin Peng. Pada kemuncaknya pada tahun 1951 ia mempunyai lebih 7,000 anggota sepenuh masa. Kebanyakan senjatanya disembunyikan sejak zaman perang.',
        'Serangan di Bukit Kepong diketuai Muhammad (Mat) Indera, yang dihukum mati pada tahun 1953.'
      ],
      sumber: ['Malayan Emergency, Wikipedia', 'Bukit Kepong incident, Wikipedia']
    },
    {
      kempen: 'darurat', id: 'rancangan-briggs', tajuk: 'Rancangan Briggs', kategori: 'Peristiwa',
      teks: [
        'Pada tahun 1950, tahun yang sama dengan serangan Bukit Kepong, Leftenan Jeneral Sir Harold Briggs memulakan Rancangan Briggs.',
        'Penduduk di pinggir hutan dipindahkan ke Kampung Baru yang dipagar dawai berduri dan dikawal, supaya pengganas tidak mendapat makanan dan bantuan.'
      ],
      sumber: ['Malayan Emergency, Wikipedia']
    },
    {
      kempen: 'darurat', id: 'kenangan', tajuk: 'Mengingati Bukit Kepong', kategori: 'Kenangan',
      teks: [
        'Bukit Kepong menjadi peristiwa paling terkenal dalam sejarah Polis DiRaja Malaysia semasa Darurat.',
        'Keluarga mangsa dan pasukan polis masih mengadakan majlis memperingati mereka yang terkorban.',
        'Muzium Polis DiRaja Malaysia di Kuala Lumpur mempunyai galeri tentang Darurat dan Cawangan Khas.'
      ],
      sumber: ['Peristiwa Bukit Kepong, Sinar Harian', 'Royal Malaysian Police Museum, Wikipedia']
    }
  ],

  // Istilah yang dipaparkan dalam permainan.
  pangkat: { konstabel: 'Konstabel', koperal: 'Koperal', sarjan: 'Sarjan' }
};

// Misi Bukit Kepong: rujuk teks di atas.
window.SEJARAH.misi['bukit-kepong'] = {
  pembukaan: window.SEJARAH.pembukaan,
  penutup: window.SEJARAH.penutup,
  dedikasi: window.SEJARAH.dedikasi,
  kehormatan: true,
  labelTumpas: 'Pengganas ditumpaskan', labelMasa: 'Masa bertahan',
  fakta: [
    'Kira-kira 180 pengganas komunis menyerang Balai Polis Bukit Kepong, yang dijaga 25 anggota polis bersama polis tambahan dan keluarga. Pertempuran berlarutan kira-kira lima jam dan balai dibakar.',
    'Dua orang isteri anggota polis turut mengambil raifel. Pasukan bantuan dari Kampung Tui diserang hendap, dan penduduk Kampung Durian Chondong tiba dengan sampan kira-kira jam 10 pagi.',
    'Sumber tidak sependapat: Sinar Harian menyebut serangan bermula kira-kira 2.30 pagi dan 25 orang terkorban; sumber berbahasa Inggeris menyebut kira-kira 4.15 pagi dan menyenaraikan 14 anggota polis, 5 polis tambahan serta orang awam dan ahli keluarga.'
  ]
};
