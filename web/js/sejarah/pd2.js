// Perang Sejarah Malaysia - kandungan sejarah kempen "Perang Dunia Kedua" (1941-1945).
// Fakta diringkaskan daripada dokumen kajian "Malaysia's armed conflicts 1511-2013", bahagian 13,
// dan bahagian sumber dan istilah Melayu. Perkara yang dipertikaikan ditanda dengan jelas.
'use strict';

(function () {
  const S = window.SEJARAH;
  const k = S.kempen.find(x => x.id === 'pd2');
  k.sedia = true;
  k.ringkas = 'Jepun menakluk Tanah Melayu dalam 55 hari. Misi pertama: Rejimen Askar Melayu mempertahankan Bukit Chandu di bawah Leftenan Adnan Saidi.';
  k.misi = [
    { id: 'bukit-chandu', tajuk: 'Pertahanan Bukit Chandu', tarikh: '14 Februari 1942', tempat: 'Pasir Panjang, Singapura',
      ringkas: 'Kompeni C, Rejimen Askar Melayu, mempertahankan Bukit Chandu di atas gudang bekalan Alexandra. Kenal pasti musuh yang menyamar, ambil mesingan Bren, bertahan ketika terusan minyak di bawah bukit terbakar, dan berjuang hingga peluru hampir habis.',
      nota: 'Leftenan Adnan Saidi ialah tokoh sebenar. Dialog dan sebahagian aksi direka untuk permainan. Bukit Chandu kini terletak di Singapura, tetapi rejimen ini milik Malaysia.' }
  ];

  S.misi['bukit-chandu'] = {
    pembukaan: [
      { tarikh: '8 Disember 1941', teks: 'Tentera ke-25 Jepun di bawah Leftenan Jeneral Tomoyuki Yamashita mendarat di Kota Bharu. Dalam 55 hari, mereka menguasai seluruh Semenanjung Tanah Melayu.' },
      { tarikh: 'Januari 1942', teks: 'Di Kampar, pertahanan di rabung batu kapur menahan kemaraan Jepun selama empat hari. Di Slim River, kereta kebal Jepun menyerang pada waktu malam dalam hujan lebat. Pada 31 Januari, tentera Bersekutu yang terakhir menyeberangi Tambak Johor ke Singapura.' },
      { tarikh: '13\u201314 Februari 1942', teks: 'Di Pasir Panjang, Kompeni C, Batalion Pertama Rejimen Askar Melayu, mempertahankan Bukit Chandu di atas gudang bekalan dan hospital Alexandra, di bawah pimpinan Leftenan Adnan Saidi.' },
      { tarikh: 'Nota', teks: 'Leftenan Adnan Saidi ialah tokoh sebenar. Dialog dan sebahagian aksi direka untuk permainan. Bukit Chandu kini di Singapura, tetapi rejimen ini milik Malaysia. Butiran kematian Leftenan Adnan berbeza antara sumber, dan permainan ini tidak memaparkannya.' },
      { tarikh: 'Anda ialah', teks: 'Seorang askar Kompeni C, Rejimen Askar Melayu, di Bukit Chandu.' }
    ],
    penutup: [
      { tarikh: '14 Februari 1942', teks: 'Kompeni C bertahan hingga peluru hampir habis. Bukit Chandu akhirnya jatuh. Rejimen Askar Melayu kehilangan 159 orang terkorban.' },
      { tarikh: 'Leftenan Adnan Saidi', teks: 'Leftenan Adnan cedera dan ditawan, kemudian dibunuh. Butiran kematian beliau berbeza antara sumber. Beliau diingati sebagai wira di Malaysia dan Singapura.' },
      { tarikh: 'Diingati', teks: 'Singapura menyerah kalah sehari kemudian, pada 15 Februari 1942. Hari ini, Bukit Chandu di Singapura menjadi tapak peringatan pertempuran ini.' }
    ],
    dedikasi: 'Didedikasikan kepada Leftenan Adnan Saidi dan anggota Rejimen Askar Melayu yang terkorban di Pasir Panjang dan Bukit Chandu pada Februari 1942.',
    labelTumpas: 'Askar Jepun ditumpaskan', labelMasa: 'Masa bertahan',
    fakta: [
      'Jepun menakluk Semenanjung dalam 55 hari, dari pendaratan di Kota Bharu pada 8 Disember 1941 hingga tentera Bersekutu yang terakhir menyeberangi Tambak Johor pada 31 Januari 1942.',
      'Di Bukit Chandu, Kompeni C terputus apabila terusan minyak di bawah bukit terbakar. Askar Jepun yang menyamar dengan seragam Tentera India dikenali kerana mereka berkawad dalam barisan empat, bukan tiga.',
      'Rejimen Askar Melayu kehilangan 159 orang terkorban. Leftenan Adnan Saidi cedera, ditawan dan dibunuh; butiran kematiannya berbeza antara sumber.'
    ]
  };

  const sumber = ['The Malayan Campaign, Singapore Infopedia (NLB)', 'Battle of Pasir Panjang, Wikipedia', 'Dokumen kajian "Malaysia\u2019s armed conflicts 1511\u20132013", bahagian 13'];
  [
    {
      id: 'serangan-jepun', tajuk: 'Pencerobohan Jepun ke atas Tanah Melayu', kategori: 'Peristiwa',
      teks: [
        'Tentera ke-25 Jepun menakluk seluruh Semenanjung Tanah Melayu dalam 55 hari, dari pendaratan di Kota Bharu pada 8 Disember 1941 hingga tentera Bersekutu yang terakhir menyeberangi Tambak Johor pada 31 Januari 1942. Borneo British jatuh pada 1 Februari.',
        'Jepun mahukan getah dan bijih timah Tanah Melayu, minyak Borneo dan pangkalan tentera laut di Singapura.'
      ],
      sumber
    },
    {
      id: 'kota-bharu', tajuk: 'Pendaratan di Kota Bharu', kategori: 'Peristiwa',
      teks: [
        'Pada 8 Disember 1941, tentera Jepun mendarat di pantai Kota Bharu, Kelantan, pada waktu malam, merentasi ombak dan kubu konkrit.',
        'Pendaratan ini bermula sedikit sebelum serangan ke atas Pearl Harbor. (Butiran masa ini ialah pengetahuan umum.)'
      ],
      sumber
    },
    {
      id: 'force-z', tajuk: 'Prince of Wales dan Repulse', kategori: 'Peristiwa',
      teks: [
        'Pada 10 Disember 1941, kira-kira 70 batu di timur Kuantan, 88 pesawat pengebom Jepun menenggelamkan kapal perang British Repulse dan Prince of Wales. Seramai 840 pelaut British terkorban.',
        'Bangkai kedua-dua kapal kini ialah kubur perang.'
      ],
      sumber: ['Sinking of Prince of Wales and Repulse, Wikipedia', 'Dokumen kajian, bahagian 13']
    },
    {
      id: 'kampar', tajuk: 'Pertempuran Kampar', kategori: 'Peristiwa',
      teks: [
        'Dari 30 Disember 1941 hingga 2 Januari 1942, Batalion British dan askar Gurkha mempertahankan rabung batu kapur di Kampar, Perak, selama empat hari. Inilah halangan serius pertama bagi kemaraan Jepun.',
        'Parit bertukar tangan beberapa kali. Pihak British berundur apabila pendaratan Jepun di Telok Anson mengancam belakang mereka.',
        'Jumlah korban dipertikaikan: kira-kira 150 orang Bersekutu terbunuh, manakala angka 500 orang Jepun datang daripada laporan akhbar.'
      ],
      sumber: ['Battle of Kampar, Wikipedia', 'Dokumen kajian, bahagian 13']
    },
    {
      id: 'slim-river', tajuk: 'Pertempuran Slim River', kategori: 'Peristiwa',
      teks: [
        'Pada 7 Januari 1942, sedikit sebelum jam 3.30 pagi, kira-kira 20 buah kereta kebal Jepun menyerang dalam hujan lebat, mara enam batu dan merampas jambatan.',
        'Askar Hyderabad dan Punjab memusnahkan beberapa kereta kebal dengan periuk api, raifel antikereta kebal dan bom petrol.'
      ],
      sumber: ['Battle of Slim River, Wikipedia', 'Dokumen kajian, bahagian 13']
    },
    {
      id: 'rejimen-askar-melayu', tajuk: 'Rejimen Askar Melayu', kategori: 'Kumpulan',
      teks: [
        'Rejimen Askar Melayu bermula sebagai Kompeni Percubaan Askar Melayu (Skuad Percubaan Pertama) pada 1933.',
        'Pada Februari 1942, Batalion Pertama Rejimen Askar Melayu bertempur di Pasir Panjang, Singapura. Hari ini, rejimen ini dikenali sebagai Rejimen Askar Melayu DiRaja (RAMD).'
      ],
      sumber: ['Bab Ketiga: Angkatan Tentera Malaysia', 'Bahagian istilah Melayu dalam dokumen kajian']
    },
    {
      id: 'adnan-saidi', tajuk: 'Leftenan Adnan Saidi', kategori: 'Tokoh',
      teks: [
        'Leftenan Adnan Saidi memimpin Kompeni C, Batalion Pertama Rejimen Askar Melayu, di Bukit Chandu pada 13 dan 14 Februari 1942.',
        'Beliau cedera, ditawan dan dibunuh. Butiran kematiannya berbeza antara sumber, dan permainan ini tidak memaparkannya.',
        'Dalam permainan ini, nama beliau ialah nama sebenar, tetapi dialognya direka.'
      ],
      sumber
    },
    {
      id: 'bukit-chandu', tajuk: 'Bukit Chandu', kategori: 'Tempat',
      teks: [
        'Bukit Chandu (Opium Hill) terletak di atas gudang bekalan Alexandra dan hospital di Pasir Panjang, Singapura.',
        'Hari ini, galeri Reflections at Bukit Chandu mengenang pertempuran di bukit ini. Bukit Chandu terletak di Singapura, tetapi rejimen yang mempertahankannya ialah milik Malaysia.'
      ],
      sumber
    },
    {
      id: 'penyamaran', tajuk: 'Barisan empat, bukan tiga', kategori: 'Peristiwa',
      teks: [
        'Askar Jepun cuba mendekati Bukit Chandu dengan menyamar memakai seragam Tentera India.',
        'Penyamaran itu dikesan kerana mereka berkawad dalam barisan empat, sedangkan askar British dan India berkawad dalam barisan tiga.'
      ],
      sumber
    },
    {
      id: 'terusan-minyak', tajuk: 'Terusan minyak terbakar', kategori: 'Peristiwa',
      teks: [
        'Kompeni C di Bukit Chandu terputus daripada pasukan lain apabila sebuah terusan berisi minyak di bawah bukit terbakar.',
        'Asap hitam dari tangki minyak yang terbakar menyelubungi Singapura pada hari-hari terakhir pertempuran.'
      ],
      sumber
    },
    {
      id: 'senjata-1942', tajuk: 'Senjata tahun 1942', kategori: 'Senjata',
      teks: [
        'Tentera Bersekutu menggunakan raifel Lee-Enfield No. 1 Mk III, mesingan ringan Bren, senapang Thompson dan raifel antikereta kebal Boys.',
        'Tentera Jepun menggunakan raifel Arisaka Jenis 38 dan 99, mesingan ringan Jenis 96 dan 99, mortar lutut Jenis 89 dan kereta kebal Chi-Ha.',
        'Senarai senjata ini ialah pengetahuan umum dan perlu disemak dengan koleksi muzium.'
      ],
      sumber
    },
    {
      id: 'tentera-jepun', tajuk: 'Tentera Jepun 1942', kategori: 'Kumpulan',
      teks: [
        'Askar Jepun memakai seragam khaki Jenis 98, topi besi Jenis 90 atau topi kain dengan pelindung leher, pembalut betis, dan jaring samaran berdaun.',
        'Nota permainan: musuh dalam permainan ini ialah tentera Jepun zaman perang sebagai pasukan tentera, bukan bangsa Jepun.'
      ],
      sumber
    }
  ].forEach(c => S.catatan.push(Object.assign({ kempen: 'pd2' }, c)));
})();
