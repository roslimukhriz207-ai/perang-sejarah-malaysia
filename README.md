# Perang Sejarah Malaysia

Permainan tembak orang pertama dalam Bahasa Melayu tentang konflik bersenjata dalam sejarah Malaysia, dari serangan Portugis ke atas Melaka (1511) hingga Op Daulat di Lahad Datu (2013). Setiap zaman ialah kempen tersendiri, dan pemain boleh memilih kempen mana yang mahu dimainkan dahulu.

*A first-person history game in Malay about Malaysia's armed conflicts, 1511 to 2013. Each era is its own campaign.*

## Main sekarang

- **Pelayar (telefon atau komputer):** buka <https://roslimukhriz207-ai.github.io/perang-sejarah-malaysia/>, atau buka `web/index.html`.
- **Android:** buka halaman [Releases](../../releases/latest) di telefon, tekan `PerangSejarahMalaysia.apk`, kemudian buka fail itu untuk pasang. Aplikasi kekal pada versi 1.0.15 sementara versi komputer menerima grafik baharu. APK baharu hanya dibina apabila aliran kerja `Build Android app` dijalankan sendiri di tab Actions.

## Kandungan versi ini

| Kempen | Zaman | Status |
|---|---|---|
| **Kejatuhan Melaka** | 1511 | **Misi 1: Pertahanan Jambatan Melaka** |
| **Perang Perak** | 1875–1876 | **Misi 1: Benteng Pasir Salak** |
| **Perang Dunia Kedua** | 1941–1945 | **Misi 1: Pertahanan Bukit Chandu** |
| **Darurat** | 1948–1960 | **Misi 1: Malam di Bukit Kepong** |
| **Konfrontasi** | 1963–1966 | **Misi 1: Malam Berapi Kalabakan** |
| **Op Daulat** | 2013 | **Misi 1: Fajar di Pesisir** |

**Malam di Bukit Kepong (23 Februari 1950)** mempunyai dua mod:

1. **Pertempuran:** pembukaan sinematik, enam peringkat (bangun dan ke kubu pasir, pertahanan dari ladang getah, serangan dari timur, balai terbakar dan keluarga diselamatkan, bertahan hingga subuh, bantuan tiba dengan sampan), kemudian penutup dan fakta sejarah.
2. **Jelajah Sejarah:** tanpa pertempuran, waktu petang sehari sebelumnya. Berjalan ke titik bercahaya untuk membaca 11 catatan sejarah.

**Pertahanan Jambatan Melaka (25 Julai 1511)**: enam peringkat (ke kubu kayu di pantai Upeh, tembak lela ke arah perahu Portugis, pertahankan pantai, pertahankan jambatan Sungai Melaka, serbuan gajah perang dan istana terbakar, Portugis berundur ke kapal), 13 catatan sejarah dan mod jelajah petang sebelum serangan. Senjata: istinggar (senapang sumbu) dan pemuras. Askar Portugis bersenjata arkebus dan tombak panjang; pahlawan Melaka, pemanah dan penembak Gujerat berjuang di sisi pemain.

**Benteng Pasir Salak (November 1875)**: enam peringkat di kubu Dato' Maharaja Lela (tembak lantaka ke arah perahu British di Sungai Perak, pertahankan benteng barat, ambil senapang Snider rampasan di bawah tembakan meriam dan roket, pertahankan benteng timur dari arah sawah, bertahan dalam hujan monsun hingga serangan pertama berundur), 11 catatan sejarah dan mod jelajah. Senjata: senapang lantak (batu api) dan Snider-Enfield. Pembunuhan Birch hanya diceritakan.

**Pertahanan Bukit Chandu (14 Februari 1942)**: enam peringkat bersama Kompeni C, Rejimen Askar Melayu di Pasir Panjang, Singapura (ke parit hadapan, kesan barisan askar musuh yang menyamar kerana berkawad barisan empat, serangan utama dari cerun selatan dengan mesingan Bren, terusan minyak terbakar dan tembakan mortar, pertahanan terakhir, penamat), 12 catatan sejarah dan mod jelajah. Leftenan Adnan Saidi dinamakan dengan nama sebenar; kematiannya tidak dimainkan. Senjata: raifel Lee-Enfield dan Bren.

**Malam Berapi Kalabakan (29 Disember 1963)**: enam peringkat di kem Batalion Ketiga Rejimen Askar Melayu di kawasan pembalakan Kalabakan, Sabah (giliran kawal di kubu utara, tembakan dari bukit dan padamkan pelita, bantu balai polis yang diserang, berek terbakar dan bom tangan, bertahan sehingga kereta perisai Rejimen Peninjau tiba, penamat), 12 catatan sejarah dan mod jelajah. Kapten Zainol Abidin Yaacob disebut dengan nama sebenar dalam naratif tetapi tidak dilakonkan. Musuh dipanggil penceroboh. Senjata: SLR L1A1 dan GPMG.

**Fajar di Pesisir (Mac 2013)**: senario rekaan yang diilhamkan oleh Op Daulat, enam peringkat (ikut kenderaan perisai di jalan ladang sawit selepas serangan udara, serang hendap di ladang, bersihkan kampung pesisir, halang bot yang mendarat di pantai, periksa rumah kampung, penamat), 10 catatan sejarah dan mod jelajah. Tiada orang sebenar dilakonkan; mereka yang gugur hanya disebut dalam nota peringatan. Musuh ialah kumpulan bersenjata yang menceroboh, bukan mana-mana bangsa. Senjata: M4 dan GPMG.

Senjata Bukit Kepong: raifel Lee-Enfield (bolt-action) dan senapang Sten. Kawalan sentuh untuk telefon (kayu bedik di kiri, sapu untuk melihat, butang TEMBAK, BIDIK, ISI, TUKAR, TUNDUK, GUNA) dan papan kekunci/tetikus untuk komputer.

## Nota reka bentuk

### Gaya visual
Rujukan kualiti: penembak tentera sinematik yang realistik (malam, api, kilat muncung, kabus sungai, hutan getah). Seni, watak, peta dan jenama dicipta khas di sini; tiada aset, nama atau reka letak yang disalin daripada mana-mana permainan sedia ada. Grafik dijana dengan kod (three.js) supaya permainan kecil dan boleh dimainkan di telefon tanpa internet. Pada komputer, misi Bukit Kepong juga memakai tekstur daripada Poly Haven dan bentuk badan daripada MakeHuman (CC0), disenaraikan dalam [docs/ASET.md](docs/ASET.md).

Grafik sinematik (tetapan kualiti Sederhana dan Tinggi): pencahayaan HDR dengan cahaya kembang (bloom), gred warna filem, vignet, bijian filem dan FXAA (fail tambahan rasmi three.js r128 dalam `web/js/tambahan/`, lesen MIT); tekstur PBR dengan peta normal yang dijana dengan kod (papan, zink, atap nipah, laterit, tanah, karung pasir, kulit kayu, kain, kayu senjata); pantulan persekitaran pada logam; daun dan rumput yang bergoyang ditiup angin; awan, cahaya bulan dan kabus rendah. Kualiti Rendah mematikan semua kesan ini supaya telefon lama masih lancar.

Model 3D dibina dengan kod: watak berbadan, bermuka dan berpakaian zaman 1950 (polis berseluar pendek khaki dan bersongkok, polis tambahan bertopi hutan, keluarga berbaju kurung, baju Melayu, kain pelekat dan selendang, pengganas berseragam hijau dengan beg galas), gaya berjalan dengan ayunan pinggul dan bahu, dan tangan yang benar-benar memegang senapang. Bangunan mempunyai tiang bulat di atas alas batu, rasuk, pintu, daun tingkap terbuka, jeriji kayu, pemeleh dan tebar layar, tangga kampung dan tempayan, manakala sampan mempunyai badan melengkung, papan duduk dan dayung. Kepingan statik digabungkan ikut bahan supaya laju di telefon.

### Cara bercerita dan mengajar sejarah
Cerita disampaikan melalui watak dalam peristiwa sebenar, dengan tarikh dan tempat yang benar:

- **Naratif pembukaan dan penutup** dengan tarikh sebenar, dan halaman *Apa yang berlaku sebenarnya* selepas setiap misi.
- **Catatan Sejarah** (ensiklopedia dalam permainan) dibuka apabila pemain mencapai peringkat tertentu atau mengutip dokumen (papan notis, surat khabar, risalah). Setiap catatan menyebut sumbernya, dan menyatakan apabila sumber Melayu dan Inggeris tidak sependapat.
- **Mod Jelajah Sejarah** untuk belajar tanpa pertempuran, sesuai untuk murid sekolah.
- Peraturan untuk kempen akan datang: setiap misi mesti ada sekurang-kurangnya lapan catatan sejarah, satu mod jelajah dan satu halaman fakta.

### Menghormati mereka yang terkorban
- Bukit Kepong melibatkan anggota polis dan keluarga sebenar yang terkorban, dan keluarga mereka masih hidup. Atas pilihan pembangun, anggota polis dinamakan dengan **nama sebenar** (contohnya Sarjan Jamil Mohd Shah dan Koperal Mohd Yassin Haji Abdul Wahab). Dialog dan sebahagian aksi direka, dan permainan menyatakannya. Watak pemain ialah seorang konstabel tanpa nama, supaya aksi rekaan tidak diletakkan pada orang sebenar. Isteri yang mengangkat senjata tidak dinamakan kerana sumber tidak menamakan mereka.
- **Senarai Kehormatan** (`kehormatan` dalam `web/js/sejarah.js`) menyenaraikan 14 anggota polis, 5 polis tambahan, ahli keluarga dan yang terselamat, dengan perbezaan ejaan antara sumber ditanda.
- Tiada darah atau kecederaan grafik. Musuh rebah dan hilang.
- Istilah: sumber Malaysia menyebut pejuang Parti Komunis Malaya sebagai *pengganas komunis*; permainan menggunakan istilah ini secara konsisten. Tiada kaum digambarkan sebagai musuh.
- Kekejaman sejarah (contohnya Batang Kali, Sandakan) hanya akan dipaparkan sebagai sejarah atau peringatan, tidak sebagai permainan.

### Kempen akan datang
- **Ketepatan senjata boleh lebih longgar** untuk zaman sebelum Tanah Melayu/Malaysia (1511–1928). Contohnya, **tentera Melaka juga menggunakan senjata api** (istinggar, lela dan rentaka) dalam kempen Melaka 1511, bukan hanya keris dan lembing.
- Senarai misi calon daripada dokumen kajian: Melaka 1511 (pendaratan malam dan jambatan sungai), Pasir Salak 1875, kubu Mat Salleh di Tambunan 1900, Pertempuran Pulau Pinang 1914, Kampar dan Slim River 1941–42, Kalabakan 1963, Plaman Mapu 1965, Mogadishu 1993, Lahad Datu 2013.
- Setiap kempen ditambah dengan dua fail: `web/js/misi/<id>.js` (peta, watak, peringkat, mendaftar `window.MISI[id]`) dan `web/js/sejarah/<kempen>.js` (naratif, fakta dan catatan sejarah, menetapkan `sedia: true` dan senarai misi kempen itu). Tambah juga misi itu ke senarai `MISI` dalam `ujian/bantu.js`.
- Untuk peristiwa yang berlaku selepas beberapa saat dalam misi, gunakan `A.tunda(saat, fn)`, bukan `setTimeout`, supaya peristiwa itu berhenti semasa jeda dan hilang apabila pemain keluar.

## Struktur kod

- `web/index.html`: menu, HUD, kawalan sentuh dan gaya.
- `web/js/sejarah.js`: kempen, naratif dan Catatan Sejarah (semua teks sejarah).
- `web/js/dunia.js`: pembina dunia (tekstur, bangunan, pokok, langit, sungai, watak).
- `web/js/permainan.js`: enjin permainan (input, senjata, musuh, rakan, HUD, gelung). Tiada kandungan misi di sini.
- `web/js/misi/`: satu fail bagi setiap misi (`bukit-kepong.js`, `melaka.js`, `perak.js`, `pd2.js`, `kalabakan.js`, `daulat.js`).
- `web/js/sejarah/`: teks sejarah kempen selain Darurat (`melaka.js`, `perak.js`, `pd2.js`, `konfrontasi.js`, `daulat.js`).
- `web/js/dunia-lama.js`: model zaman awal (kapal layar, gajah perang, masjid beratap tumpang, pagar kayu, jambatan, lela, gerai).
- `web/js/bunyi.js`: bunyi yang disintesis (tembakan, cengkerik, sungai, api, muzik).
- `web/js/menu.js`: aliran menu, naratif, simpanan kemajuan.
- `android/`: projek Capacitor untuk APK. `.github/workflows/`: terbitkan versi web ke GitHub Pages selepas semua ujian lulus, dan bina APK ke Releases apabila dijalankan sendiri.
- `percubaan/`: enjin 3D baharu dan grafik nyata untuk komputer. Ia memakai semula kod dalam `web/`. Lihat [Versi komputer](#versi-komputer).
- `ujian/`: ujian automatik. Bot memainkan setiap misi dalam kedua-dua mod, dan setiap pepijat yang dibaiki ada ujiannya.

## Versi komputer

Satu alamat, dua versi. Komputer mendapat enjin baharu, dengan misi *Malam di Bukit Kepong* dalam grafik nyata. Telefon, tablet dan komputer tanpa WebGL 2 mendapat permainan asal dalam `web/`, begitu juga aplikasi Android. Halaman utama memilihnya sebelum apa-apa kod permainan dimuat turun (`percubaan/js/pilih.js`). Jika enjin baharu gagal dimulakan, permainan asal dibuka. Pemain juga boleh memilih versi lama dalam skrin memuat, atau dengan `?enjin=lama` pada alamat.

Lima misi lain kelihatan sama pada kedua-dua enjin (`ujian/cahaya.spec.js`). Alamat percubaan yang lama, `/percubaan/`, membawa pemain ke halaman utama.

- `npm run bina` membina versi komputer ke `binaan/percubaan/` dan seluruh laman ke `binaan/laman/`. Kedua-duanya tidak disimpan dalam git.
- Semua orang dalam misi ini ialah model baharu: anggota polis, polis tambahan, penyerang, keluarga dan penduduk kampung. Siapa memakai apa disenaraikan dalam `percubaan/js/pelakon.js`, jadi pakaian, lencana dan senjata mudah ditukar jika sumber yang lebih baik ditemui. Wajah mereka rekaan. Nota **Apa yang direka** dalam permainan (`percubaan/js/nota.js`) menyenaraikan perkara yang direka dan yang belum disahkan.
- Kesemua 180 penyerang datang dalam sembilan kumpulan: 60 dari selatan, 50 dari timur, 70 di sekitar tebing sungai (dari timur dan barat), sama pada setiap tahap kesukaran (`SERANGAN` dalam `percubaan/js/misi/bukit-kepong.js`). Paling ramai 12 orang hidup pada satu masa. Hanya peluru pemain yang menumpaskan mereka; peluru anggota polis lain membuat mereka tunduk. Jika pemain tewas, misi bersambung dari kumpulan yang terakhir.
- Balai, berek dan bot polis terbakar menjelang subuh (`percubaan/js/api.js`), kemudian langit cerah dan kabus naik di sungai (`percubaan/js/sungai.js`, `percubaan/js/malam.js`). Tiada sesiapa ditunjukkan di dalam atau di tepi api.
- Tekan **F3** semasa bermain untuk melihat kelajuan. Baris kedua ialah purata 10 saat terakhir bermain, dan nilainya kekal semasa jeda. Panel itu juga mempunyai ujian kelajuan 60 saat. Ujian itu juga menyenaraikan setiap kali permainan tersekat. Keputusannya tidak dihantar ke mana-mana.
- **Ketajaman automatik** (`percubaan/js/tajam.js`): bilangan titik yang dilukis disesuaikan supaya permainan kekal lancar. Kualiti permulaan dipilih mengikut kad grafik (`percubaan/js/kad.js`), kecuali jika pemain sudah menyimpan pilihannya.
- Kemajuan pemain daripada permainan asal dan daripada salinan percubaan kekal (`percubaan/js/simpanan.js`). Permainan asal menyimpan kualiti *Tinggi* untuk semua komputer, yang terlalu berat bagi enjin baharu pada kebanyakan komputer riba, jadi kualiti diturunkan mengikut kad grafik.
- Tambah `?asal=1` pada alamat untuk melihat grafik asal dalam enjin yang sama. `node alat/gambar.mjs` mengambil gambar sebelum dan selepas ke `binaan/gambar/`; `node alat/gambar.mjs binaan/gambar jamil` mengambil satu adegan sahaja.
- Model dibina dengan skrip Blender dalam `alat/model/`, kemudian dimampatkan ke `percubaan/aset/` dengan `node alat/model/mampat.mjs <nama>`. Sumber, pencipta dan lesen setiap fail ada dalam [docs/ASET.md](docs/ASET.md). Rujukan sejarahnya ada dalam [docs/rujukan/bukit-kepong.md](docs/rujukan/bukit-kepong.md).

## Ujian

```
npm ci
npx playwright install chromium
npm test
```

## Sumber sejarah

Capture of Malacca (1511), Perak War, Battle of Pasir Panjang, Battle of Kampar, Battle of Slim River, Raid on Kalabakan, Indonesia–Malaysia confrontation dan 2013 Lahad Datu standoff (Wikipedia); Peristiwa Lahad Datu jadi iktibar (Sinar Harian); Pertempuran Kalabakan 1963 (Jurnal Sejarah, Universiti Malaya); Peristiwa Bukit Kepong (Sinar Harian); Bab Ketiga: Angkatan Tentera Malaysia; Bukit Kepong incident dan Malayan Emergency (Wikipedia); Malayan Emergency (National Army Museum); Royal Malaysian Police Museum (Wikipedia). Fakta diringkaskan daripada dokumen kajian "Malaysia's armed conflicts 1511–2013".

## Lesen pihak ketiga

three.js r128 (MIT), fon Big Shoulders Stencil dan Barlow (SIL Open Font License 1.1).
