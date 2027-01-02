// Susunan muat sahaja. Ikut susunan <script> dalam web/index.html.
import './enjin.js';
import './kad.js'; // sebelum menu.js
import '../../web/js/grafik.js';
import '../../web/js/sejarah.js';
import '../../web/js/bunyi.js';
import '../../web/js/suara.js';
import '../../web/js/dunia.js';
import '../../web/js/dunia-lama.js';
import '../../web/js/permainan.js';
import '../../web/js/sejarah/melaka.js';
import '../../web/js/sejarah/perak.js';
import '../../web/js/sejarah/pd2.js';
import '../../web/js/sejarah/konfrontasi.js';
import '../../web/js/sejarah/daulat.js';
import './nota.js'; // selepas semua fail sejarah, sebelum menu.js
import '../../web/js/misi/bukit-kepong.js';
import './misi/bukit-kepong.js'; // susun atur baharu; mengganti yang di atas kecuali dengan ?asal=1
import '../../web/js/misi/melaka.js';
import '../../web/js/misi/perak.js';
import '../../web/js/misi/pd2.js';
import '../../web/js/misi/kalabakan.js';
import '../../web/js/misi/daulat.js';
// salinan misi di atas dengan serangan berkumpulan; menggantikannya kecuali dengan ?asal=1
import './misi/melaka.js';
import './misi/perak.js';
import './misi/pd2.js';
import './misi/kalabakan.js';
import './misi/daulat.js';
import './sambung.js'; // selepas dunia.js dan permainan.js, sebelum menu.js
import './simpanan.js'; // selepas kad.js, sebelum menu.js
import '../../web/js/menu.js';

window.Percubaan.sedia = true; // semua fail di atas sudah dijalankan tanpa ralat (lihat pilih.js)
