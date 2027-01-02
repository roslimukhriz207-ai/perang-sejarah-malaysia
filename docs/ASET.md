# Aset grafik dan lesennya

Senarai ini merekod setiap fail grafik yang dimuat turun oleh pemain versi komputer, bersama sumber, pencipta dan lesennya. `ujian/aset.spec.js` gagal jika ada fail yang tidak disenaraikan di sini.

Muat turun asal dipin dalam `alat/model/sumber.json` (alamat dan SHA-256). `alat/model/ambil.py` memuat turunnya dan `alat/model/mampat.mjs` memampatkannya.

## Tekstur

| Fail | Kegunaan | Sumber | Pencipta | Lesen |
|---|---|---|---|---|
| `laterit-warna.ktx2` | Tanah halaman, warna | https://polyhaven.com/a/red_laterite_soil_stones | Amal Kumar | CC0 |
| `laterit-normal.ktx2` | Tanah halaman, bentuk permukaan | https://polyhaven.com/a/red_laterite_soil_stones | Amal Kumar | CC0 |
| `laterit-arm.ktx2` | Tanah halaman, bayang, kekasaran, logam | https://polyhaven.com/a/red_laterite_soil_stones | Amal Kumar | CC0 |
| `rumput-warna.ktx2` | Tanah berumput, warna | https://polyhaven.com/a/sparse_grass | Amal Kumar | CC0 |
| `rumput-normal.ktx2` | Tanah berumput, bentuk permukaan | https://polyhaven.com/a/sparse_grass | Amal Kumar | CC0 |
| `rumput-arm.ktx2` | Tanah berumput, bayang, kekasaran, logam | https://polyhaven.com/a/sparse_grass | Amal Kumar | CC0 |
| `daun-warna.ktx2` | Tanah berdaun di bawah pokok, warna | https://polyhaven.com/a/brown_mud_leaves_01 | Rob Tuytel | CC0 |
| `daun-normal.ktx2` | Tanah berdaun di bawah pokok, bentuk permukaan | https://polyhaven.com/a/brown_mud_leaves_01 | Rob Tuytel | CC0 |
| `daun-arm.ktx2` | Tanah berdaun di bawah pokok, bayang, kekasaran, logam | https://polyhaven.com/a/brown_mud_leaves_01 | Rob Tuytel | CC0 |

## Model

Seragam polis, but, songkok, tali pinggang, kantung dan lencana dibuat sendiri dalam `alat/model/konstabel.py`, dan semua animasi dalam `alat/model/gerak.py`. Tangan pemain dibentuk daripada badan yang sama dalam `alat/model/tangan.py`. Raifel dibuat sendiri dalam `alat/model/raifel.py`; bentuknya dibandingkan dengan gambar REL/16298 dan REL/04420 di Australian War Memorial, tetapi gambar itu tidak digunakan dalam permainan. Senapang Sten dan Bren dibuat sendiri dalam `alat/model/sten.py` dan `alat/model/bren.py` daripada ukuran yang diterbitkan; bentuknya dibandingkan dengan gambar REL/08300, REL/04834, REL/10167 dan REL/02493 di Australian War Memorial, yang juga tidak digunakan dalam permainan. Karung pasir dibuat sendiri dalam `alat/model/karung.py` dan rumpun rumput dalam `alat/model/rumput.py`. Balai polis dan huruf papan tandanya dibuat sendiri dalam `alat/model/balai.py` dengan alat dalam `alat/model/tukang.py`; rupanya mengikut penerangan dalam `docs/rujukan/bukit-kepong.md`, dan tiada gambar muzium digunakan.

Semua orang dalam misi ini dibuat dalam `alat/model/orang.py`: wajah dan bentuk badan dalam `resipi.py`, pakaian dalam `busana.py` dan `almari.py`, warna dalam `cat.py`. Corak batik, kain pelekat dan bunga pada gaun dilukis oleh skrip kita sendiri dan tidak disalin daripada mana-mana reka bentuk sebenar. Semua wajah ialah rekaan; tiada gambar orang sebenar digunakan, termasuk untuk mereka yang namanya disebut dalam permainan. Fail-fail ini tidak mengandungi permukaan atau gambar badan di bawah pakaian.

Orang, tangan dan senjata bagi lima kempen lain dibuat dengan skrip yang sama: wajah dalam `resipi_kempen.py`, pakaian dalam `almari_kempen.py`, senjata dalam `senapang.py`, `senjata_moden.py`, `senjata_lama.py` dan `senjata_perang.py`. Setiap pilihan pakaian dan senjata, sumbernya dan tahap kepastiannya ada dalam `docs/rujukan/lima-kempen.md`. Tiada lencana, pangkat, bendera atau tanda pembuat yang boleh dibaca. Lelaki Melaka dan Perak yang tidak berbaju mempunyai permukaan dada dan lengan sahaja; tiada permukaan badan di bawah kain.

| Fail | Kegunaan | Sumber | Pencipta | Lesen |
|---|---|---|---|---|
| `raifel-no4.glb` | Ira kayu raifel Lee-Enfield No. 4 | https://polyhaven.com/a/natural_walnut_veneer | Jenelle van Heerden | CC0 |
| `sten.glb` | Senapang Sten Mk II: bentuk dan tekstur | `alat/model/sten.py` | Projek ini | Karya asli projek ini, tiada bahan pihak lain |
| `bren.glb` | Ira kayu senapang Bren Mk I; bentuknya dibuat sendiri | https://polyhaven.com/a/natural_walnut_veneer | Jenelle van Heerden | CC0 |
| `tangan.glb` | Tangan dan lengan bawah pemain: bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `tangan.glb` | Kulit tangan | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `polis.glb` | Empat orang polis: bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `polis.glb` | Kulit, mata, kening, bulu mata dan rambut | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `polis.glb` | Tenunan baju, seluar dan pembalut kaki | https://polyhaven.com/a/denim_fabric_03 | colormass, Rico Cilliers | CC0 |
| `polis.glb` | Kulit but, tali pinggang dan kantung | https://polyhaven.com/a/brown_leather | Rob Tuytel | CC0 |
| `tambahan.glb` | Dua orang polis tambahan: bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `tambahan.glb` | Kulit, mata, kening, bulu mata dan rambut | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `tambahan.glb` | Tenunan baju dan seluar | https://polyhaven.com/a/denim_fabric_03 | colormass, Rico Cilliers | CC0 |
| `tambahan.glb` | Kulit but, tali pinggang dan tepi beret | https://polyhaven.com/a/brown_leather | Rob Tuytel | CC0 |
| `penyerang.glb` | Empat orang penyerang: bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `penyerang.glb` | Kulit, mata, kening, bulu mata dan rambut | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `penyerang.glb` | Tenunan baju, seluar, topi, beg dan tali dada | https://polyhaven.com/a/denim_fabric_03 | colormass, Rico Cilliers | CC0 |
| `wanita.glb` | Dua orang wanita: bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `wanita.glb` | Kulit, mata, kening, bulu mata dan rambut | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `wanita.glb` | Tenunan baju kurung, kebaya, sarung dan selendang | https://polyhaven.com/a/denim_fabric_03 | colormass, Rico Cilliers | CC0 |
| `budak_l.glb` | Budak lelaki: bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `budak_l.glb` | Kulit, mata, kening, bulu mata dan rambut | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `budak_l.glb` | Tenunan baju dan seluar pendek | https://polyhaven.com/a/denim_fabric_03 | colormass, Rico Cilliers | CC0 |
| `budak_p.glb` | Budak perempuan: bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `budak_p.glb` | Kulit, mata, kening, bulu mata dan rambut | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `budak_p.glb` | Tenunan gaun | https://polyhaven.com/a/denim_fabric_03 | colormass, Rico Cilliers | CC0 |
| `kampung.glb` | Dua orang kampung: bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `kampung.glb` | Kulit, mata, kening, bulu mata dan rambut | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `kampung.glb` | Tenunan baju Melayu, sarung dan seluar | https://polyhaven.com/a/denim_fabric_03 | colormass, Rico Cilliers | CC0 |
| `rejimen.glb` | Rejimen Melayu 1942: bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `rejimen.glb` | Kulit, mata, kening, bulu mata dan rambut | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `rejimen.glb` | Misai | https://static.makehumancommunity.org/assets/assetpacks/bodyparts05.html | RehmanPolanski | CC0 |
| `rejimen.glb` | Tenunan pakaian | https://polyhaven.com/a/denim_fabric_03 | colormass, Rico Cilliers | CC0 |
| `rejimen.glb` | Kulit but dan tali | https://polyhaven.com/a/brown_leather | Rob Tuytel | CC0 |
| `jepun.glb` | Askar Jepun 1942: bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `jepun.glb` | Kulit, mata, kening, bulu mata dan rambut | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `jepun.glb` | Tenunan pakaian | https://polyhaven.com/a/denim_fabric_03 | colormass, Rico Cilliers | CC0 |
| `jepun.glb` | Kulit but dan tali | https://polyhaven.com/a/brown_leather | Rob Tuytel | CC0 |
| `askar.glb` | Askar 1963: bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `askar.glb` | Kulit, mata, kening, bulu mata dan rambut | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `askar.glb` | Misai | https://static.makehumancommunity.org/assets/assetpacks/bodyparts05.html | RehmanPolanski | CC0 |
| `askar.glb` | Tenunan pakaian | https://polyhaven.com/a/denim_fabric_03 | colormass, Rico Cilliers | CC0 |
| `askar.glb` | Kulit but dan tali | https://polyhaven.com/a/brown_leather | Rob Tuytel | CC0 |
| `atm.glb` | Askar dan komando polis 2013: bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `atm.glb` | Kulit, mata, kening, bulu mata dan rambut | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `atm.glb` | Misai | https://static.makehumancommunity.org/assets/assetpacks/bodyparts05.html | RehmanPolanski | CC0 |
| `atm.glb` | Tenunan pakaian | https://polyhaven.com/a/denim_fabric_03 | colormass, Rico Cilliers | CC0 |
| `atm.glb` | Kulit but dan tali | https://polyhaven.com/a/brown_leather | Rob Tuytel | CC0 |
| `penceroboh.glb` | Penceroboh 1963 dan 2013, dan Pengawal Kampung: bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `penceroboh.glb` | Kulit, mata, kening, bulu mata dan rambut | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `penceroboh.glb` | Misai dan janggut | https://static.makehumancommunity.org/assets/assetpacks/bodyparts05.html | RehmanPolanski | CC0 |
| `penceroboh.glb` | Tenunan pakaian | https://polyhaven.com/a/denim_fabric_03 | colormass, Rico Cilliers | CC0 |
| `penceroboh.glb` | Kulit but dan tali | https://polyhaven.com/a/brown_leather | Rob Tuytel | CC0 |
| `pahlawan.glb` | Pahlawan Perak 1875 dan Melaka 1511: bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `pahlawan.glb` | Kulit, mata, kening, bulu mata dan rambut | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `pahlawan.glb` | Misai dan janggut | https://static.makehumancommunity.org/assets/assetpacks/bodyparts05.html | RehmanPolanski | CC0 |
| `pahlawan.glb` | Tenunan pakaian | https://polyhaven.com/a/denim_fabric_03 | colormass, Rico Cilliers | CC0 |
| `british.glb` | Askar British dan Sikh 1875: bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `british.glb` | Kulit, mata, kening, bulu mata dan rambut | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `british.glb` | Misai dan janggut | https://static.makehumancommunity.org/assets/assetpacks/bodyparts05.html | RehmanPolanski | CC0 |
| `british.glb` | Tenunan pakaian | https://polyhaven.com/a/denim_fabric_03 | colormass, Rico Cilliers | CC0 |
| `british.glb` | Kulit but dan tali | https://polyhaven.com/a/brown_leather | Rob Tuytel | CC0 |
| `portugis.glb` | Askar Portugis 1511: bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `portugis.glb` | Kulit, mata, kening, bulu mata dan rambut | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `portugis.glb` | Misai dan janggut | https://static.makehumancommunity.org/assets/assetpacks/bodyparts05.html | RehmanPolanski | CC0 |
| `portugis.glb` | Tenunan pakaian | https://polyhaven.com/a/denim_fabric_03 | colormass, Rico Cilliers | CC0 |
| `portugis.glb` | Kulit but dan tali | https://polyhaven.com/a/brown_leather | Rob Tuytel | CC0 |
| `tangan_rejimen.glb` | Tangan dan lengan bawah pemain (1942): bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `tangan_rejimen.glb` | Kulit tangan | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `tangan_askar.glb` | Tangan dan lengan bawah pemain (1963): bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `tangan_askar.glb` | Kulit tangan | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `tangan_askar.glb` | Tenunan lengan baju | https://polyhaven.com/a/denim_fabric_03 | colormass, Rico Cilliers | CC0 |
| `tangan_atm.glb` | Tangan dan lengan bawah pemain (2013): bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `tangan_atm.glb` | Kulit tangan | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `tangan_atm.glb` | Tenunan lengan baju | https://polyhaven.com/a/denim_fabric_03 | colormass, Rico Cilliers | CC0 |
| `tangan_lama.glb` | Tangan dan lengan bawah pemain (1511 dan 1875): bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `tangan_lama.glb` | Kulit tangan | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `smle.glb` | Ira kayu: Raifel Lee-Enfield No. 1 Mk III dengan bayonet; bentuknya dibuat sendiri dalam `alat/model/senjata_perang.py` | https://polyhaven.com/a/natural_walnut_veneer | Jenelle van Heerden | CC0 |
| `arisaka.glb` | Ira kayu: Raifel Jepun 1942 dengan bayonet; bentuknya dibuat sendiri dalam `alat/model/senjata_perang.py` | https://polyhaven.com/a/natural_walnut_veneer | Jenelle van Heerden | CC0 |
| `lewis.glb` | Ira kayu: Senapang Lewis; bentuknya dibuat sendiri dalam `alat/model/senjata_perang.py` | https://polyhaven.com/a/natural_walnut_veneer | Jenelle van Heerden | CC0 |
| `slr.glb` | Ira kayu: Raifel SLR; bentuknya dibuat sendiri dalam `alat/model/senjata_moden.py` | https://polyhaven.com/a/natural_walnut_veneer | Jenelle van Heerden | CC0 |
| `m4.glb` | Karabin M4: bentuk dan tekstur | `alat/model/senjata_moden.py` | Projek ini | Karya asli projek ini, tiada bahan pihak lain |
| `m16.glb` | Raifel M16: bentuk dan tekstur | `alat/model/senjata_moden.py` | Projek ini | Karya asli projek ini, tiada bahan pihak lain |
| `gpmg.glb` | Ira kayu: Mesingan GPMG; bentuknya dibuat sendiri dalam `alat/model/senjata_moden.py` | https://polyhaven.com/a/natural_walnut_veneer | Jenelle van Heerden | CC0 |
| `lantak.glb` | Ira kayu: Senapang lantak; bentuknya dibuat sendiri dalam `alat/model/senjata_lama.py` | https://polyhaven.com/a/natural_walnut_veneer | Jenelle van Heerden | CC0 |
| `snider.glb` | Ira kayu: Raifel pendek Snider; bentuknya dibuat sendiri dalam `alat/model/senjata_lama.py` | https://polyhaven.com/a/natural_walnut_veneer | Jenelle van Heerden | CC0 |
| `martini.glb` | Ira kayu: Raifel Martini-Henry; bentuknya dibuat sendiri dalam `alat/model/senjata_lama.py` | https://polyhaven.com/a/natural_walnut_veneer | Jenelle van Heerden | CC0 |
| `istinggar.glb` | Ira kayu: Senapang sumbu; bentuknya dibuat sendiri dalam `alat/model/senjata_lama.py` | https://polyhaven.com/a/natural_walnut_veneer | Jenelle van Heerden | CC0 |
| `meriam_tangan.glb` | Ira kayu: Meriam tangan; bentuknya dibuat sendiri dalam `alat/model/senjata_lama.py` | https://polyhaven.com/a/natural_walnut_veneer | Jenelle van Heerden | CC0 |
| `busur_silang.glb` | Ira kayu: Busur silang; bentuknya dibuat sendiri dalam `alat/model/senjata_lama.py` | https://polyhaven.com/a/natural_walnut_veneer | Jenelle van Heerden | CC0 |
| `tombak.glb` | Ira kayu: Tombak panjang Portugis; bentuknya dibuat sendiri dalam `alat/model/senjata_lama.py` | https://polyhaven.com/a/natural_walnut_veneer | Jenelle van Heerden | CC0 |
| `lembing.glb` | Ira kayu: Lembing; bentuknya dibuat sendiri dalam `alat/model/senjata_lama.py` | https://polyhaven.com/a/natural_walnut_veneer | Jenelle van Heerden | CC0 |
| `busur.glb` | Ira kayu: Busur dan anak panah; bentuknya dibuat sendiri dalam `alat/model/senjata_lama.py` | https://polyhaven.com/a/natural_walnut_veneer | Jenelle van Heerden | CC0 |
| `karung.glb` | Tenunan guni pada karung pasir | https://polyhaven.com/a/hessian_230 | colormass, Rico Cilliers | CC0 |
| `papan-warna.ktx2` | Papan bangunan, warna | https://polyhaven.com/a/weathered_plank_siding | Dimitrios Savva | CC0 |
| `papan-normal.ktx2` | Papan bangunan, bentuk permukaan | https://polyhaven.com/a/weathered_plank_siding | Dimitrios Savva | CC0 |
| `papan-arm.ktx2` | Papan bangunan, bayang, kekasaran, logam | https://polyhaven.com/a/weathered_plank_siding | Dimitrios Savva | CC0 |
| `zink-warna.ktx2` | Bumbung zink, warna | https://polyhaven.com/a/corrugated_iron_02 | Jenelle van Heerden, Sergej Majboroda | CC0 |
| `zink-normal.ktx2` | Bumbung zink, bentuk permukaan | https://polyhaven.com/a/corrugated_iron_02 | Jenelle van Heerden, Sergej Majboroda | CC0 |
| `zink-arm.ktx2` | Bumbung zink, bayang, kekasaran, logam | https://polyhaven.com/a/corrugated_iron_02 | Jenelle van Heerden, Sergej Majboroda | CC0 |
| `atap-warna.ktx2` | Bumbung atap daun, warna | https://polyhaven.com/a/thatch_roof_angled | Rob Tuytel, Dimitrios Savva | CC0 |
| `atap-normal.ktx2` | Bumbung atap daun, bentuk permukaan | https://polyhaven.com/a/thatch_roof_angled | Rob Tuytel, Dimitrios Savva | CC0 |
| `kulit-warna.ktx2` | Kulit kayu, warna | https://polyhaven.com/a/bark_brown_02 | Rob Tuytel | CC0 |
| `kulit-normal.ktx2` | Kulit kayu, bentuk permukaan | https://polyhaven.com/a/bark_brown_02 | Rob Tuytel | CC0 |
| `kulit_getah-warna.ktx2` | Kulit pokok getah dan pokok hutan, warna | https://polyhaven.com/a/bark_platanus | Dimitrios Savva | CC0 |
| `kulit_getah-normal.ktx2` | Kulit pokok getah dan pokok hutan, bentuk permukaan | https://polyhaven.com/a/bark_platanus | Dimitrios Savva | CC0 |
| `kulit_kelapa-warna.ktx2` | Batang kelapa, warna | https://polyhaven.com/a/palm_tree_bark | Dimitrios Savva, Rico Cilliers | CC0 |
| `kulit_kelapa-normal.ktx2` | Batang kelapa, bentuk permukaan | https://polyhaven.com/a/palm_tree_bark | Dimitrios Savva, Rico Cilliers | CC0 |
| `ranting-warna.ktx2` | Daun pada ranting getah, pokok hutan dan belukar, warna | https://polyhaven.com/a/island_tree_02 | Rob Tuytel, Rico Cilliers | CC0 |
| `ranting-warna.ktx2` | Pelepah paku pakis, warna | https://polyhaven.com/a/fern_02 | Rob Tuytel, Rico Cilliers | CC0 |
| `ranting-normal.ktx2` | Daun pada ranting getah, pokok hutan dan belukar, bentuk permukaan | https://polyhaven.com/a/island_tree_02 | Rob Tuytel, Rico Cilliers | CC0 |
| `ranting-normal.ktx2` | Pelepah paku pakis, bentuk permukaan | https://polyhaven.com/a/fern_02 | Rob Tuytel, Rico Cilliers | CC0 |
| `jauh-warna.ktx2` | Gambar pokok dari jauh, warna: daun | https://polyhaven.com/a/island_tree_02 | Rob Tuytel, Rico Cilliers | CC0 |
| `jauh-warna.ktx2` | Gambar pokok dari jauh, warna: paku pakis | https://polyhaven.com/a/fern_02 | Rob Tuytel, Rico Cilliers | CC0 |
| `jauh-warna.ktx2` | Gambar pokok dari jauh, warna: kulit pokok getah dan hutan | https://polyhaven.com/a/bark_platanus | Dimitrios Savva | CC0 |
| `jauh-warna.ktx2` | Gambar pokok dari jauh, warna: batang kelapa | https://polyhaven.com/a/palm_tree_bark | Dimitrios Savva, Rico Cilliers | CC0 |
| `jauh-warna.ktx2` | Gambar pokok dari jauh, warna: rumput | https://polyhaven.com/a/sparse_grass | Amal Kumar | CC0 |
| `jauh-normal.ktx2` | Gambar pokok dari jauh, arah permukaan: daun | https://polyhaven.com/a/island_tree_02 | Rob Tuytel, Rico Cilliers | CC0 |
| `jauh-normal.ktx2` | Gambar pokok dari jauh, arah permukaan: paku pakis | https://polyhaven.com/a/fern_02 | Rob Tuytel, Rico Cilliers | CC0 |
| `jauh-normal.ktx2` | Gambar pokok dari jauh, arah permukaan: kulit pokok getah dan hutan | https://polyhaven.com/a/bark_platanus | Dimitrios Savva | CC0 |
| `jauh-normal.ktx2` | Gambar pokok dari jauh, arah permukaan: batang kelapa | https://polyhaven.com/a/palm_tree_bark | Dimitrios Savva, Rico Cilliers | CC0 |
| `jauh-normal.ktx2` | Gambar pokok dari jauh, arah permukaan: rumput | https://polyhaven.com/a/sparse_grass | Amal Kumar | CC0 |
| `nyala.ktx2` | 64 bingkai nyala api | `alat/model/api.py` (simulasi gas panas kami sendiri) | Projek ini | Karya asli projek ini, tiada bahan pihak lain |
| `asap.ktx2` | 64 bingkai gumpalan asap | `alat/model/api.py` (simulasi gas panas kami sendiri) | Projek ini | Karya asli projek ini, tiada bahan pihak lain |
| `pokok.glb` | Bentuk pokok getah, pokok hutan, kelapa, paku pakis dan belukar | `alat/model/pokok.py` | Projek ini | Karya asli projek ini, tiada bahan pihak lain |
| `balai.glb` | Balai polis Bukit Kepong dan papan tandanya | Dibuat sendiri: `alat/model/balai.py` | Projek ini | CC0 |
| `berek.glb` | Berek keluarga polis | Dibuat sendiri: `alat/model/bangunan.py` | Projek ini | CC0 |
| `dapur.glb` | Dapur berek | Dibuat sendiri: `alat/model/bangunan.py` | Projek ini | CC0 |
| `pejabat.glb` | Pejabat ketua kampung | Dibuat sendiri: `alat/model/bangunan.py` | Projek ini | CC0 |
| `rumah.glb` | Rumah kampung | Dibuat sendiri: `alat/model/bangunan.py` | Projek ini | CC0 |
| `rumah_jauh.glb` | Rumah kampung yang jauh | Dibuat sendiri: `alat/model/bangunan.py` | Projek ini | CC0 |
| `jeti.glb` | Jeti kayu di Sungai Muar | Dibuat sendiri: `alat/model/sungai.py` | Projek ini | CC0 |
| `sampan.glb` | Sampan | Dibuat sendiri: `alat/model/sungai.py` | Projek ini | CC0 |
| `bot.glb` | Bot motor polis tanpa sebarang tanda | Dibuat sendiri: `alat/model/sungai.py` | Projek ini | CC0 |
| `balak.glb` | Timbunan balak | Dibuat sendiri: `alat/model/barang.py` | Projek ini | CC0 |
| `tong.glb` | Tong minyak | Dibuat sendiri: `alat/model/barang.py` | Projek ini | CC0 |
| `tunggul.glb` | Tunggul kayu | Dibuat sendiri: `alat/model/barang.py` | Projek ini | CC0 |
| `kereta.glb` | Kereta lembu | Dibuat sendiri: `alat/model/barang.py` | Projek ini | CC0 |
| `peti.glb` | Peti peluru | Dibuat sendiri: `alat/model/barang.py` | Projek ini | CC0 |
| `peti_sten.glb` | Peti senapang yang terbuka | Dibuat sendiri: `alat/model/barang.py` | Projek ini | CC0 |
| `tiang_pagar.glb` | Tiang pagar kawat berduri | Dibuat sendiri: `alat/model/barang.py` | Projek ini | CC0 |
| `tiang_lampu.glb` | Tiang lampu di sudut halaman | Dibuat sendiri: `alat/model/barang.py` | Projek ini | CC0 |
| `tiang_pelita.glb` | Tiang pelita di tangga balai | Dibuat sendiri: `alat/model/barang.py` | Projek ini | CC0 |
| `pelita.glb` | Pelita tangan di tangga balai | https://polyhaven.com/a/Lantern_01 | Rajil Jose Macatangay | CC0 |
| `rumput.glb` | Rumpun rumput; warna diambil daripada gambar tanah berumput | https://polyhaven.com/a/sparse_grass | Amal Kumar | CC0 |

## Kod pihak ketiga dalam permainan

| Fail | Kegunaan | Sumber | Pencipta | Lesen |
|---|---|---|---|---|
| `three` | Enjin 3D 0.188.0 | https://github.com/mrdoob/three.js | three.js authors | MIT |
| `n8ao` | Bayang sentuhan 2.1.2 | https://github.com/N8python/n8ao | N8python | CC0-1.0 |
| `postprocessing` | Diperlukan oleh n8ao 6.39.6 | https://github.com/pmndrs/postprocessing | Raoul van Rüschen | Zlib |
| `meshoptimizer` | Membuka model yang dimampatkan (melalui three.js) | https://github.com/zeux/meshoptimizer | Arseny Kapoulkine | MIT |
| `basis_transcoder.js` | Membuka tekstur yang dimampatkan (melalui three.js) | https://github.com/BinomialLLC/basis_universal | Binomial LLC | Apache-2.0 |
| `basis_transcoder.wasm` | Membuka tekstur yang dimampatkan (melalui three.js) | https://github.com/BinomialLLC/basis_universal | Binomial LLC | Apache-2.0 |

## Alat yang tidak diedarkan

Blender (`bpy`) dan MPFB2 (GPLv3) digunakan untuk membina model, dan KTX-Software (Apache-2.0) untuk memampatkan tekstur. Alat ini tidak dimuat turun oleh pemain. Data badan MakeHuman dan MPFB2 ialah CC0.
