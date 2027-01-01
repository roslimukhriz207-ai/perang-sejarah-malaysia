// Membina salinan percubaan ke binaan/percubaan. Jalankan dengan: npm run bina
// Dengan --laman: membina seluruh laman ke binaan/laman, iaitu web/ tanpa perubahan di atas dan percubaan di dalam percubaan/.
import { build } from 'esbuild';
import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const LAMAN = process.argv.includes('--laman') && path.join(AKAR, 'binaan/laman');
const KELUAR = LAMAN ? path.join(LAMAN, 'percubaan') : path.join(AKAR, 'binaan/percubaan');
const dari = (...p) => path.join(AKAR, ...p);
const ke = (...p) => path.join(KELUAR, ...p);

async function halaman() {
  let html = await readFile(dari('web/index.html'), 'utf8');
  html = html.replace(/<script src="js\/[^"]+"><\/script>\n?/g, '');
  if (html.includes('src="js/')) throw new Error('bina.mjs: masih ada <script src="js/..."> dalam index.html');
  const ganti = (a, b) => { if (html.split(a).length !== 2) throw new Error('bina.mjs: jangka tepat satu ' + a); html = html.replace(a, b); };
  ganti('</title>', ' (percubaan)</title>\n<meta name="robots" content="noindex">');
  ganti('</head>', '<link rel="stylesheet" href="css/percubaan.css">\n</head>');
  ganti('</body>', '<script src="permainan.js"></script>\n</body>');
  return html;
}

await rm(LAMAN || KELUAR, { recursive: true, force: true });
if (LAMAN) await cp(dari('web'), LAMAN, { recursive: true });
await mkdir(KELUAR, { recursive: true });
// Empat perkara dalam menu.js berbeza dalam percubaan. Fail asalnya tidak diubah.
const TUKAR_MENU = [
  // percubaan berada pada laman yang sama dengan permainan sekarang, jadi kemajuan pemain disimpan di bawah nama lain
  ["'perangSejarah.v1'", "'perangSejarah.percubaan.v1'"],
  // kualiti permulaan mengikut kad grafik (percubaan/js/kad.js). Pilihan yang disimpan pemain tetap didahulukan.
  ["kualiti: sentuhan ? 'sederhana' : 'tinggi'", "kualiti: sentuhan ? 'sederhana' : window.Percubaan.kualitiPermulaan()"],
  // Suara mesin pelayar kedengaran seperti robot membaca skrip, jadi ia dimatikan, juga bagi pemain yang simpanannya masih hidup. suaraMati: sudah dimatikan
  // sekali; selepas itu pilihan pemain dalam Tetapan dihormati. Nota 'Apa yang direka' pula sentiasa terbuka, juga selepas kemajuan dipadam (percubaan/js/nota.js).
  ['suara: true }, baca());', 'suara: false }, baca()); if (!data.suaraMati) Object.assign(data, { suara: false, suaraMati: true }); window.Percubaan.sediaCatatan(data);'],
  ['data.catatan = []; data.selesai = [];', 'data.catatan = []; data.selesai = []; window.Percubaan.sediaCatatan(data);']
];
const tukarMenu = {
  name: 'tukar-menu',
  setup(b) {
    b.onLoad({ filter: /web[\\/]js[\\/]menu\.js$/ }, async ({ path: fail }) => {
      let contents = await readFile(fail, 'utf8');
      for (const [a, b] of TUKAR_MENU) {
        const bahagian = contents.split(a);
        if (bahagian.length !== 2) throw new Error('bina.mjs: jangka tepat satu ' + a + ' dalam menu.js');
        contents = bahagian.join(b);
      }
      return { contents, loader: 'js' };
    });
  }
};
const basis = dari('node_modules/three/examples/jsm/libs/basis');
const saizBasis = {};
for (const f of ['basis_transcoder.js', 'basis_transcoder.wasm']) saizBasis[f] = (await stat(path.join(basis, f))).size;

await build({
  entryPoints: [dari('percubaan/js/masuk.js')], outfile: ke('permainan.js'),
  // KTX2Loader memerlukan alamat; laluan sebenar ditetapkan dalam aset.js
  define: { 'import.meta.url': 'document.baseURI', SAIZ_BASIS: JSON.stringify(saizBasis) },
  plugins: [tukarMenu],
  bundle: true, minify: true, format: 'iife', target: 'es2020', legalComments: 'eof', logLevel: 'warning', logOverride: { 'large-output': 'silent' }
});
await writeFile(ke('index.html'), await halaman());
for (const f of ['fonts', 'icons', 'manifest.webmanifest']) await cp(dari('web', f), ke(f), { recursive: true });
for (const f of ['css', 'aset']) if (existsSync(dari('percubaan', f))) await cp(dari('percubaan', f), ke(f), { recursive: true });
await cp(basis, ke('basis'), { recursive: true });
console.log('Siap: ' + path.relative(AKAR, LAMAN || KELUAR));
