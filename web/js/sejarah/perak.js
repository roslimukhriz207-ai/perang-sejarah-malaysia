// Perang Sejarah Malaysia - kandungan sejarah kempen "Perang Perak" (1875-1876).
// Fakta diringkaskan daripada dokumen kajian "Malaysia's armed conflicts 1511-2013", bahagian 9.
'use strict';

(function () {
  const S = window.SEJARAH;
  const k = S.kempen.find(x => x.id === 'perak');
  k.sedia = true;
  k.ringkas = 'Selepas Residen British dibunuh di Pasir Salak, British menghantar tentera dari India dan Hong Kong. Pertahankan kubu Dato\u2019 Maharaja Lela.';
  k.misi = [
    { id: 'pasir-salak', tajuk: 'Benteng Pasir Salak', tarikh: 'November 1875', tempat: 'Pasir Salak, Sungai Perak',
      ringkas: 'Pasukan British datang dengan perahu di Sungai Perak dan merentas sawah. Pertahankan kubu tanah, pagar kayu dan parit beranjau Dato\u2019 Maharaja Lela, tembak lantaka ke arah perahu dan bertahan di bawah tembakan meriam hingga serangan pertama berundur.',
      nota: 'Dato\u2019 Maharaja Lela ialah tokoh sebenar. Dialog dan sebahagian aksi direka untuk permainan. Pembunuhan J. W. W. Birch hanya diceritakan, tidak dimainkan.' }
  ];

  S.misi['pasir-salak'] = {
    pembukaan: [
      { tarikh: 'Perak, 1874', teks: 'Melalui Perjanjian Pangkor, Perak menerima seorang Residen British. Nasihatnya mesti diikut kecuali dalam hal agama dan adat Melayu.' },
      { tarikh: '1875', teks: 'Residen pertama, J. W. W. Birch, mahu menguasai kutipan cukai dan melindungi hamba yang melarikan diri. Para pembesar Perak melihatnya sebagai merampas pendapatan dan maruah mereka.' },
      { tarikh: '2 November 1875', teks: 'Birch dibunuh di sebuah rumah mandi terapung di Sungai Perak, di Pasir Salak, ketika menampal pengisytiharan. Di Malaysia, peristiwa ini diingati sebagai penentangan terhadap campur tangan British.' },
      { tarikh: 'November 1875', teks: 'British menghantar kira-kira 1,200 askar dari India dan Hong Kong. Di Pasir Salak, Dato\u2019 Maharaja Lela membina kubu dengan benteng tanah, pagar kayu dan parit beranjau.' },
      { tarikh: 'Nota', teks: 'Dato\u2019 Maharaja Lela ialah tokoh sebenar. Dialog dan sebahagian aksi direka untuk permainan. Senjata tidak semestinya tepat dengan zamannya.' },
      { tarikh: 'Anda ialah', teks: 'Seorang pahlawan muda Pasir Salak yang mempertahankan kubu bersama Dato\u2019 Maharaja Lela.' }
    ],
    penutup: [
      { tarikh: 'November 1875', teks: 'Serangan pertama British ke atas kubu Pasir Salak berjaya dipatahkan. Serangan kedua kemudian menawan kubu itu, dan kubu dimusnahkan.' },
      { tarikh: '1876', teks: 'Perang berterusan di sepanjang Sungai Perak. Pada 4 Januari 1876, pasukan British diserang hendap di Kota Lama Kanan. Perang tamat pada pertengahan 1876 apabila para pembesar ditangkap.' },
      { tarikh: '1877', teks: 'Dato\u2019 Maharaja Lela dan dua orang pengikutnya dihukum gantung di Matang. Sultan Abdullah dan Ngah Ibrahim dibuang negeri ke Seychelles. Hari ini, Kompleks Sejarah Pasir Salak mempunyai replika kubu Dato\u2019 Maharaja Lela.' }
    ],
    dedikasi: 'Untuk Dato\u2019 Maharaja Lela, para pahlawan Perak dan penduduk Pasir Salak yang mempertahankan tanah air mereka.',
    labelTumpas: 'Askar British ditumpaskan', labelMasa: 'Masa bertahan',
    fakta: [
      'Pihak Perak mempunyai sekurang-kurangnya 1,506 pejuang di bawah Dato\u2019 Maharaja Lela, Sultan Abdullah, Ngah Ibrahim dan pembesar lain. British membawa kira-kira 1,205 orang: Rejimen ke-10 dan ke-80, askar Sikh, Royal Marines, Royal Artillery, polis Pulau Pinang dan pengakap Melayu, di bawah Brigadier H. J. Hawkins.',
      'Kubu Pasir Salak mempunyai benteng tanah dan parit beranjau. Pertahanannya bersenjatakan lantaka dan senapang. Serangan pertama ke atas kubu gagal, tetapi serangan kedua berjaya dan kubu dimusnahkan.',
      'Sebelum itu, pada 7 November 1875, satu pasukan British dipaksa berundur di Bandar Tua dan Kapten Innes terbunuh.'
    ]
  };

  const sumber = ['Perak War, Wikipedia', 'Dokumen kajian "Malaysia\u2019s armed conflicts 1511\u20132013", bahagian 9'];
  [
    {
      id: 'perang-perak', tajuk: 'Perang Perak 1875\u20131876', kategori: 'Peristiwa',
      teks: [
        'Para pembesar Perak membunuh Residen British pertama, J. W. W. Birch, di Pasir Salak pada November 1875. British membalas dengan kira-kira 1,200 askar dari India dan Hong Kong.',
        'Kubu Pasir Salak mematahkan serangan pertama sebelum jatuh. Perang tamat pada pertengahan 1876 apabila para pembesar ditangkap, dihukum gantung atau dibuang negeri.'
      ],
      sumber
    },
    {
      id: 'perjanjian-pangkor', tajuk: 'Perjanjian Pangkor 1874', kategori: 'Peristiwa',
      teks: [
        'Di bawah Perjanjian Pangkor 1874, Perak menerima seorang Residen British. Nasihat Residen mesti diikut dalam semua hal kecuali agama dan adat Melayu.',
        'Sistem Residen membuka jalan kepada campur tangan British di negeri-negeri Melayu.'
      ],
      sumber
    },
    {
      id: 'maharaja-lela', tajuk: 'Dato\u2019 Maharaja Lela', kategori: 'Tokoh',
      teks: [
        'Dato\u2019 Maharaja Lela (Lela Pandak Lam) ialah pembesar Pasir Salak. Beliau memimpin penentangan terhadap Residen British dan mempertahankan kubu Pasir Salak.',
        'Selepas perang, beliau dan dua orang pengikutnya dihukum gantung di Matang pada 1877. Beliau diingati di Malaysia sebagai pejuang menentang campur tangan British.',
        'Dalam permainan ini, nama beliau ialah nama sebenar, tetapi dialognya direka.'
      ],
      sumber
    },
    {
      id: 'birch', tajuk: 'J. W. W. Birch dan rumah mandi di Sungai Perak', kategori: 'Peristiwa',
      teks: [
        'Birch, Residen British pertama di Perak, mahu menguasai kutipan cukai dan melindungi hamba yang melarikan diri. Para pembesar melihatnya sebagai merampas pendapatan dan maruah mereka.',
        'Pada 2 November 1875, Birch dibunuh di sebuah rumah mandi terapung di Sungai Perak ketika menampal pengisytiharan. Di Malaysia, peristiwa ini diingati sebagai penentangan.',
        'Permainan ini menceritakan peristiwa ini tetapi tidak menjadikannya aksi yang dimainkan.'
      ],
      sumber
    },
    {
      id: 'kubu-pasir-salak', tajuk: 'Kubu Pasir Salak', kategori: 'Tempat',
      teks: [
        'Kubu Pasir Salak di tebing Sungai Perak mempunyai benteng tanah dan parit yang dipasang ranjau buluh runcing. Pertahanannya menggunakan lantaka dan senapang.',
        'Serangan pertama British gagal. Serangan kedua berjaya, dan kubu itu dimusnahkan.',
        'Hari ini, Kompleks Sejarah Pasir Salak mempunyai replika kubu Dato\u2019 Maharaja Lela.'
      ],
      sumber
    },
    {
      id: 'tentera-british-1875', tajuk: 'Pasukan British 1875', kategori: 'Kumpulan',
      teks: [
        'British menghantar kira-kira 1,205 orang: Rejimen ke-10 dan ke-80, askar Sikh, Royal Marines, Royal Artillery, polis Pulau Pinang dan pengakap Melayu. Mereka dipimpin oleh Brigadier H. J. Hawkins.',
        'Askar infantri British memakai pakaian tropika putih atau yang dicelup khaki, dengan topi putih (Foreign Service helmet). Askar Gurkha dan Sikh memakai serban atau topi.',
        'Nota permainan: musuh dalam permainan ini ditunjukkan sebagai askar berpakaian seragam British. Tiada kaum digambarkan sebagai musuh.'
      ],
      sumber
    },
    {
      id: 'senjata-1875', tajuk: 'Senjata Perang Perak', kategori: 'Senjata',
      teks: [
        'Pejuang Perak bersenjatakan lantaka, senapang, lembing, keris dan buluh runcing di dalam parit.',
        'Askar British menggunakan senapang Snider-Enfield yang diisi dari belakang, meriam gunung 7 paun dan roket. (Senarai senjata British ini ialah pengetahuan umum.)',
        'Nota permainan: senapang Snider dalam misi ini ialah senapang rampasan. Senjata tidak semestinya tepat dengan zamannya.'
      ],
      sumber
    },
    {
      id: 'bandar-tua', tajuk: 'Bandar Tua, 7 November 1875', kategori: 'Peristiwa',
      teks: [
        'Pada 7 November 1875, satu pasukan British yang mara di sepanjang Sungai Perak dipaksa berundur di Bandar Tua. Kapten Innes terbunuh dalam pertempuran itu.'
      ],
      sumber
    },
    {
      id: 'kota-lama-kanan', tajuk: 'Serang hendap Kota Lama Kanan', kategori: 'Peristiwa',
      teks: [
        'Pada 4 Januari 1876, pasukan British diserang hendap di tebing sungai di Kota Lama Kanan. Dokumen kajian menyebut Brigadier Hawkins terbunuh di sana.',
        'Pada Disember 1875, askar Gurkha menyerbu sebuah kubu di laluan hutan Bukit Putus ke Larut.'
      ],
      sumber
    },
    {
      id: 'tokoh-perak', tajuk: 'Sultan Abdullah, Ngah Ibrahim dan pembesar Perak', kategori: 'Tokoh',
      teks: [
        'Selain Dato\u2019 Maharaja Lela, penentangan melibatkan Sultan Abdullah dan Ngah Ibrahim. Sejarah Malaysia turut menyebut Dato\u2019 Sagor.',
        'Selepas perang, Sultan Abdullah dan Ngah Ibrahim dibuang negeri ke Seychelles.'
      ],
      sumber
    },
    {
      id: 'sungai-perak', tajuk: 'Sungai Perak', kategori: 'Tempat',
      teks: [
        'Sungai Perak yang lebar ialah jalan utama negeri itu. Kampung seperti Pasir Salak, Bandar Bahru, Sayong dan Kuala Kangsar terletak di tebingnya.',
        'Kubu dibina di tebing sungai, dikelilingi sawah padi dan dusun. Perahu ialah kenderaan utama, dan laluan hutan merentasi bukit menghubungkan lembah-lembah.'
      ],
      sumber
    }
  ].forEach(c => S.catatan.push(Object.assign({ kempen: 'perak' }, c)));
})();
