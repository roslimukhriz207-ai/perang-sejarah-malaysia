# Aset grafik dan lesennya

Senarai ini merekod setiap fail grafik yang dimuat turun oleh pemain salinan percubaan, bersama sumber, pencipta dan lesennya. `ujian/aset.spec.js` gagal jika ada fail yang tidak disenaraikan di sini.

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

Seragam, but, songkok, tali pinggang, kantung, lencana dan semua animasi dibuat sendiri dalam `alat/model/konstabel.py`. Tangan pemain dibentuk daripada badan yang sama dalam `alat/model/tangan.py`. Raifel dibuat sendiri dalam `alat/model/raifel.py`; bentuknya dibandingkan dengan gambar REL/16298 dan REL/04420 di Australian War Memorial, tetapi gambar itu tidak digunakan dalam permainan. Senapang Sten dan Bren dibuat sendiri dalam `alat/model/sten.py` dan `alat/model/bren.py` daripada ukuran yang diterbitkan; bentuknya dibandingkan dengan gambar REL/08300, REL/04834, REL/10167 dan REL/02493 di Australian War Memorial, yang juga tidak digunakan dalam permainan. Karung pasir dibuat sendiri dalam `alat/model/karung.py` dan rumpun rumput dalam `alat/model/rumput.py`. Wajah konstabel ialah rekaan dan tidak meniru sesiapa. Fail itu tidak mengandungi permukaan atau gambar badan di bawah pakaian.

Semua orang lain dalam misi ini dibuat dengan cara yang sama dalam `alat/model/orang.py`: wajah dan bentuk badan dalam `resipi.py`, pakaian dalam `busana.py` dan `almari.py`, warna dalam `cat.py`. Corak batik, kain pelekat dan bunga pada gaun dilukis oleh skrip kita sendiri dan tidak disalin daripada mana-mana reka bentuk sebenar. Enam belas wajah itu ialah rekaan; tiada gambar orang sebenar digunakan, termasuk untuk mereka yang namanya disebut dalam permainan. Fail-fail ini juga tidak mengandungi permukaan atau gambar badan di bawah pakaian.

| Fail | Kegunaan | Sumber | Pencipta | Lesen |
|---|---|---|---|---|
| `konstabel.glb` | Konstabel polis 1950: bentuk badan dan rangka | https://github.com/makehumancommunity/mpfb2 | MakeHuman Team | CC0 |
| `konstabel.glb` | Kulit, mata, kening, bulu mata dan rambut | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | Data Collection AB, Joel Palmius, Jonas Hauquier (MakeHuman Team) | CC0 |
| `konstabel.glb` | Tenunan baju, seluar dan pembalut kaki | https://polyhaven.com/a/denim_fabric_03 | colormass, Rico Cilliers | CC0 |
| `konstabel.glb` | Kulit but, tali pinggang dan kantung | https://polyhaven.com/a/brown_leather | Rob Tuytel | CC0 |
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
| `karung.glb` | Tenunan guni pada karung pasir | https://polyhaven.com/a/hessian_230 | colormass, Rico Cilliers | CC0 |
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
