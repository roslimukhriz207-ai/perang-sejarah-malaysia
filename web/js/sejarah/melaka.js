// Perang Sejarah Malaysia - kandungan sejarah kempen "Kejatuhan Melaka" (1511).
// Fakta diringkaskan daripada dokumen kajian "Malaysia's armed conflicts 1511-2013" (bahagian 1 dan 2,
// serta bahagian sumber dan istilah Melayu). Perkara yang dipertikaikan ditanda dengan jelas.
'use strict';

(function () {
  const S = window.SEJARAH;
  const k = S.kempen.find(x => x.id === 'melaka');
  k.sedia = true;
  k.ringkas = 'Armada Portugis menyerang Melaka. Pendaratan malam di pantai, pertempuran di jambatan sungai, gajah perang dan istinggar Melaka.';
  k.misi = [
    { id: 'melaka-1511', tajuk: 'Pertahanan Jambatan Melaka', tarikh: '25 Julai 1511', tempat: 'Kuala Sungai Melaka',
      ringkas: 'Dua pasukan Portugis mendarat dalam gelap di Upeh dan di Hilir. Pertahankan kubu kayu di pantai, tembak lela ke arah perahu yang datang, kemudian pertahankan jambatan Sungai Melaka hingga Portugis berundur ke kapal.',
      nota: 'Pembesar Melaka dalam misi ini disebut dengan gelaran sahaja. Watak, dialog dan sebahagian aksi direka untuk permainan. Senjata tidak semestinya tepat dengan zamannya.' }
  ];

  S.misi['melaka-1511'] = {
    pembukaan: [
      { tarikh: 'Melaka, awal abad ke-16', teks: 'Melaka ialah pelabuhan terbesar di Selat. Kapal dari Gujerat, China, Jawa dan Arab berlabuh di kuala sungainya. Dua bahagian kota, Upeh dan Hilir, disambungkan oleh sebuah jambatan kayu.' },
      { tarikh: 'Julai 1511', teks: 'Armada Portugis di bawah Afonso de Albuquerque tiba di Melaka. Portugal mahu menguasai perdagangan rempah yang melalui Selat Melaka.' },
      { tarikh: 'Dinihari, 25 Julai 1511', teks: 'Kira-kira jam 2 pagi, dua pasukan Portugis mendarat: satu di Upeh, di sebelah barat sungai, dan satu di Hilir, berhampiran istana dan masjid. Sasaran mereka ialah jambatan.' },
      { tarikh: 'Nota', teks: 'Pembesar disebut dengan gelaran sahaja kerana sumber berbeza tentang siapa yang memegangnya. Bilangan tentera kedua-dua pihak dipertikaikan. Dialog dan sebahagian aksi direka untuk permainan.' },
      { tarikh: 'Anda ialah', teks: 'Seorang penembak istinggar di kubu kayu di pantai Upeh, di bawah pimpinan seorang hulubalang Melaka.' }
    ],
    penutup: [
      { tarikh: '25 Julai 1511, petang', teks: 'Pasukan Portugis berundur ke kapal selepas membakar istana dan masjid. Serangan pertama mereka gagal menguasai jambatan.' },
      { tarikh: '8 Ogos 1511', teks: 'Portugis mendarat sekali lagi dan merampas jambatan. Masjid jatuh selepas pertempuran yang lama, diikuti lapan hari pertempuran di jalan-jalan kota.' },
      { tarikh: 'Ogos 1511', teks: 'Melaka jatuh. Sultan Mahmud Shah meninggalkan kota tetapi tidak menyerah. Pada 1523 baginda mengepung Melaka dengan kira-kira 80 buah kapal, dan waris baginda yang kemudian dikenali sebagai Kesultanan Johor terus menentang Portugis selama lebih satu abad.' }
    ],
    dedikasi: 'Untuk rakyat Melaka, para pahlawan dan semua yang mempertahankan kota pada tahun 1511.',
    labelTumpas: 'Tentera Portugis ditumpaskan', labelMasa: 'Masa bertahan',
    fakta: [
      'Portugal membawa 11 kapal besar (carrack), 3 karavel dan 2 galai dengan sehingga 400 meriam. Anggaran pasukan yang mendarat berbeza-beza, daripada kira-kira 700 orang Portugis dengan 300 askar Malabar hingga 1,500 orang Portugis dengan 800 askar bantuan; sumber Melayu menyebut sekurang-kurangnya 2,000 orang.',
      'Melaka mempunyai kira-kira 20 ekor gajah perang dan banyak senjata api, tetapi menurut sumber hanya sebahagian kecil digunakan dengan berkesan. Portugal kehilangan 28 orang terbunuh dan ramai yang cedera, sebahagiannya oleh panah beracun. Korban di pihak Melaka tidak direkodkan dengan tepat.',
      'Sumber tidak sependapat tentang tarikh kejatuhan Melaka: kebanyakan sumber menyebut 15 Ogos 1511 selepas pengepungan enam minggu, manakala sebuah makalah Universiti Malaya (2025) menyebut 24 Ogos selepas pengepungan sepuluh hari.'
    ]
  };

  const sumberUtama = 'Capture of Malacca (1511), Wikipedia';
  const kajian = 'Dokumen kajian "Malaysia\u2019s armed conflicts 1511\u20132013", bahagian 1';
  [
    {
      id: 'melaka-1511', tajuk: 'Penaklukan Portugis ke atas Melaka', kategori: 'Peristiwa',
      teks: [
        'Melaka jatuh ke tangan Portugal pada Ogos 1511 selepas pengepungan dan dua serangan ke atas jambatan sungai. Peristiwa ini menamatkan peranan Kesultanan Melaka sebagai penguasa perdagangan Selat dan memulakan 130 tahun pemerintahan Portugis.',
        'Serangan pertama pada 25 Julai gagal. Serangan kedua pada 8 Ogos merampas jambatan dan masjid, diikuti pertempuran di jalan-jalan kota.',
        'Selepas menawan Melaka, Portugis membina kubu A Famosa.'
      ],
      sumber: [sumberUtama, kajian]
    },
    {
      id: 'pelabuhan-melaka', tajuk: 'Pelabuhan Melaka', kategori: 'Tempat',
      teks: [
        'Melaka terletak di kuala sebuah sungai pasang surut. Sebuah jambatan kayu menyambungkan dua bahagian kota yang sibuk: Upeh di sebelah barat dan Hilir di sebelah timur.',
        'Rumah kayu beratap nipah berdiri di atas tiang. Istana raja terletak di atas bukit (Bukit Melaka, kemudian dikenali sebagai Bukit St. Paul), dan sebuah masjid batu berdiri berhampiran. Jong dan perahu berlabuh di kuala.',
        'Anggaran penduduk Melaka ketika itu berbeza-beza, antara 30,000 hingga 100,000 orang.'
      ],
      sumber: [sumberUtama, kajian]
    },
    {
      id: 'albuquerque', tajuk: 'Afonso de Albuquerque', kategori: 'Tokoh',
      teks: [
        'Afonso de Albuquerque memimpin armada Portugis ke Melaka pada 1511. Dom João de Lima mengetuai pasukan pendaratan kedua, dan António de Abreu memimpin sebuah jong bersenjata.',
        'Pada 1509, rombongan dagang Portugis di bawah Diogo Lopes de Sequeira diserang di Melaka dan sebahagian anak kapalnya ditahan. Albuquerque menggunakan peristiwa ini sebagai alasan untuk kembali dengan armada. (Butiran peristiwa 1509 ini ialah pengetahuan umum dan belum disemak dengan sumber khusus.)'
      ],
      sumber: [sumberUtama, kajian]
    },
    {
      id: 'jambatan-melaka', tajuk: 'Jambatan Sungai Melaka', kategori: 'Tempat',
      teks: [
        'Jambatan kayu di kuala sungai ialah kunci kota. Sesiapa yang menguasainya boleh memisahkan Upeh daripada Hilir.',
        'Pada 25 Julai 1511, kedua-dua pasukan Portugis bertemu di jambatan kira-kira tengah hari, kemudian berundur selepas membakar istana dan masjid.',
        'Pada 26 Julai, sebuah jong bersenjata ditarik ke arah jambatan tetapi tersadai di bawah tembakan; nakhodanya tertembak di muka. Jambatan akhirnya dirampas pada 8 Ogos.'
      ],
      sumber: [sumberUtama, kajian]
    },
    {
      id: 'istinggar-lela', tajuk: 'Senjata api Melaka: istinggar, lela dan rentaka', kategori: 'Senjata',
      teks: [
        'Melaka bukan hanya berperang dengan keris dan lembing. Kota ini mempunyai lela, rentaka dan lantaka (meriam kecil tembaga yang boleh dipusing), cetbang, dan banyak senapang dari Jawa.',
        'Istinggar ialah senapang sumbu (matchlock). Sumbu yang membara menyalakan ubat bedil di kuali, lalu peluru dilepaskan. Mengisinya semula mengambil masa.',
        'Sumber menyebut Melaka mempunyai 8,000 pucuk senjata api, tetapi kurang daripada 100 digunakan dengan berkesan. Selepas kota jatuh, Portugis merampas kira-kira 3,000 pucuk meriam tembaga dan besi.',
        'Nota permainan: senjata dalam misi ini tidak semestinya tepat dengan zamannya. Pemuras (senapang bermuncung kembang) dimasukkan untuk permainan.'
      ],
      sumber: [sumberUtama, kajian, 'Bahagian istilah Melayu dalam dokumen kajian (lela, rentaka, lantaka, istinggar: pengetahuan umum)']
    },
    {
      id: 'senjata-portugis', tajuk: 'Tentera dan senjata Portugis', kategori: 'Senjata',
      teks: [
        'Askar Portugis memakai topi besi (morion atau cabasset), perisai dada dan jaket berlapik. Golongan bangsawan (fidalgo) memakai baju besi penuh.',
        'Mereka bersenjatakan tombak panjang (pike), halberd, pedang, busur silang dan senapang sumbu (arkebus). Barisan tombak panjang inilah yang mematahkan serbuan gajah Melaka.',
        'Dalam hikayat Melayu, orang Portugis disebut Feringgi.'
      ],
      sumber: [sumberUtama, kajian]
    },
    {
      id: 'gajah-perang', tajuk: 'Serbuan gajah perang', kategori: 'Peristiwa',
      teks: [
        'Melaka mempunyai kira-kira 20 ekor gajah perang.',
        'Pada 25 Julai 1511, di sebelah Hilir, gajah Sultan menyerbu pasukan Portugis. Barisan tombak panjang Portugis mematahkan serbuan itu dan Sultan tercedera.',
        'Dalam permainan, gajah menyerbu dari arah istana dan berpatah balik, mengikut peristiwa sebenar.'
      ],
      sumber: [sumberUtama, kajian]
    },
    {
      id: 'sultan-mahmud', tajuk: 'Sultan Mahmud Shah dan pembesar Melaka', kategori: 'Tokoh',
      teks: [
        'Melaka dipertahankan oleh Sultan Mahmud Shah, putera baginda Alauddin, Bendahara, seorang Laksamana yang telah tua, dan menantu baginda, Raja Pahang.',
        'Selepas Melaka jatuh, Sultan Mahmud Shah tidak menyerah. Baginda mengepung Melaka pada 1523 dan terus menentang. Portugis memusnahkan Bintan sekitar 1526, dan baginda mangkat di Sumatera.',
        'Dalam permainan ini, pembesar disebut dengan gelaran sahaja.'
      ],
      sumber: [sumberUtama, 'Dokumen kajian, bahagian 1 dan 2']
    },
    {
      id: 'tentera-upahan', tajuk: 'Tentera upahan dan sekutu Melaka', kategori: 'Kumpulan',
      teks: [
        'Selain orang Melaka, tentera upahan dari Gujerat dan Turki serta askar Jawa turut berperang mempertahankan kota.',
        'Pemberi maklumat dari China menganggarkan kekuatan Melaka 20,000 orang. Albuquerque kemudian melaporkan kira-kira 4,000 orang yang siap berperang, anggaran yang lebih diterima oleh penulis moden.'
      ],
      sumber: [sumberUtama, kajian]
    },
    {
      id: 'kapal-portugis', tajuk: 'Armada Portugis', kategori: 'Teknologi',
      teks: [
        'Portugal membawa 11 buah carrack (kapal layar besar bertiang tiga), 3 karavel dan 2 galai, dengan sehingga 400 meriam.',
        'Carrack mempunyai istana tinggi di depan dan di belakang, meriam di sisi, dan layar segi empat. Meriam kecil juga dipasang pada jong yang dirampas.'
      ],
      sumber: [sumberUtama, kajian]
    },
    {
      id: 'tarikh-kejatuhan', tajuk: 'Bilakah Melaka jatuh?', kategori: 'Pertikaian',
      teks: [
        'Kebanyakan sumber menyebut Melaka jatuh pada 15 Ogos 1511 selepas pengepungan selama enam minggu.',
        'Sebuah makalah berbahasa Melayu dari Universiti Malaya (2025) menyebut 24 Ogos 1511 selepas pengepungan selama sepuluh hari.',
        'Bilangan tentera dan jumlah penduduk Melaka juga dipertikaikan. Permainan ini menyebut julat anggaran apabila sumber berbeza.'
      ],
      sumber: [kajian, 'Bahagian sumber Melayu dalam dokumen kajian']
    },
    {
      id: 'a-famosa', tajuk: 'A Famosa', kategori: 'Tempat',
      teks: [
        'Selepas menawan Melaka, Albuquerque membina kubu A Famosa menggunakan batu dari masjid dan makam. Menara utamanya setinggi lebih 18 meter.',
        'Pintu gerbang Porta de Santiago masih berdiri di Bandar Hilir, Melaka, hingga hari ini.'
      ],
      sumber: [sumberUtama, 'Dokumen kajian, bahagian arah seni']
    },
    {
      id: 'hang-tuah', tajuk: 'Hang Tuah: sejarah atau legenda?', kategori: 'Legenda',
      teks: [
        'Kisah Hang Tuah dan sahabat-sahabatnya datang daripada Hikayat Hang Tuah dan Sejarah Melayu, bukan daripada sejarah yang didokumenkan.',
        'Ahli sejarah masih berbincang tentang peranan generasi pahlawan ini. Permainan boleh menggunakan legenda, tetapi mesti menandakannya sebagai legenda.'
      ],
      sumber: [kajian]
    }
  ].forEach(c => S.catatan.push(Object.assign({ kempen: 'melaka' }, c)));
})();
