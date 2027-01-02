// Membina permainan dengan enjin baharu (percubaan/) ke binaan/percubaan, yang dipakai oleh ujian.
// Dengan --laman: membina seluruh laman ke binaan/laman. Halaman utamanya memberi komputer enjin baharu dan telefon permainan asal (percubaan/js/pilih.js).
// Fail lain daripada web/ disalin tanpa perubahan, dan aplikasi Android terus memakai web/. npm run bina menjalankan kedua-duanya.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const LAMAN = process.argv.includes('--laman') && path.join(AKAR, 'binaan/laman');
const KELUAR = LAMAN ? path.join(LAMAN, 'percubaan') : path.join(AKAR, 'binaan/percubaan');
const dari = (...p) => path.join(AKAR, ...p);
const ke = (...p) => path.join(KELUAR, ...p);

const SKRIP = /<script src="(js\/[^"]+)"><\/script>\n?/g;
const asal = await readFile(dari('web/index.html'), 'utf8'), skripAsal = [...asal.matchAll(SKRIP)].map((m) => m[1]);
if (!skripAsal.length || asal.split('src="js/').length !== skripAsal.length + 1) throw new Error('bina.mjs: senarai <script> dalam index.html sudah berubah');
function halaman(skrip, kepala = '') {
  const html = asal.replace(SKRIP, '');
  for (const a of ['</head>', '</body>']) if (html.split(a).length !== 2) throw new Error('bina.mjs: jangka tepat satu ' + a);
  return html.replace('</head>', () => kepala + '</head>').replace('</body>', () => skrip + '\n</body>');
}
const halamanBaharu = () => halaman('<script src="permainan.js"></script>', '<link rel="stylesheet" href="css/percubaan.css">\n');
async function halamanUtama() {
  const pilih = (await readFile(dari('percubaan/js/pilih.js'), 'utf8')).split("SKRIP_ASAL = [], VERSI = ''");
  if (pilih.length !== 2) throw new Error('bina.mjs: pilih.js sudah berubah');
  const sidik = createHash('sha256');
  for (const f of ['permainan.js', 'css/percubaan.css']) sidik.update(await readFile(ke(f)));
  return halaman('<script>\n' + pilih.join('SKRIP_ASAL = ' + JSON.stringify(skripAsal) + ", VERSI = '?v=" + sidik.digest('hex').slice(0, 8) + "'") + '</script>');
}
// pautan percubaan yang pernah dikongsi
const PINDAH = `<!DOCTYPE html>
<html lang="ms">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<title>Perang Sejarah Malaysia</title>
<script>location.replace('../' + location.search);</script>
</head>
<body><p><a href="../">Permainan ini kini berada di halaman utama.</a></p></body>
</html>
`;

await rm(LAMAN || KELUAR, { recursive: true, force: true });
if (LAMAN) await cp(dari('web'), LAMAN, { recursive: true });
await mkdir(KELUAR, { recursive: true });
// Perkara dalam web/ yang berbeza pada enjin baharu. Fail asalnya tidak diubah.
const TUKAR = {
  'menu.js': [
    // kualiti permulaan mengikut kad grafik (percubaan/js/kad.js). Pilihan yang disimpan pemain tetap didahulukan.
    ["kualiti: sentuhan ? 'sederhana' : 'tinggi'", "kualiti: sentuhan ? 'sederhana' : window.Percubaan.kualitiPermulaan()"],
    // nota 'Apa yang direka' sentiasa terbuka, juga selepas kemajuan dipadam (percubaan/js/nota.js)
    ['suara: false }, baca());', 'suara: false }, baca()); window.Percubaan.sediaCatatan(data);'],
    ['data.catatan = []; data.selesai = [];', 'data.catatan = []; data.selesai = []; window.Percubaan.sediaCatatan(data);']
  ],
  // peluru rakan: misi yang mempunyai rakanMengenai() menentukan sendiri kesannya. Misi lain kekal seperti dahulu.
  'permainan.js': [
    ['{ sasaran.nyawa = 0; bunuhMusuh(sasaran, false); }', '{ if (G.misi.rakanMengenai) G.misi.rakanMengenai(sasaran); else { sasaran.nyawa = 0; bunuhMusuh(sasaran, false); } }'],
    // busur silang: bunyi panah, tanpa kilat dan asap
    ['    kilatMusuh(_v.x, _v.y, _v.z);\n    if (G.misi.asapNPC) for', '    if (!m.o.senyap) kilatMusuh(_v.x, _v.y, _v.z);\n    if (G.misi.asapNPC && !m.o.senyap) for'],
    ["panBunyi(m.x, m.z);\n    { const bm = G.misi.bunyiMusuh || ['raifel'];", "panBunyi(m.x, m.z);\n    { const bm = m.o.senyap ? ['panah'] : G.misi.bunyiMusuh || ['raifel'];"],
    ['if (Math.random() < 0.35) lukisTracer(', 'if (!m.o.senyap && Math.random() < 0.35) lukisTracer('],
    ['if (Math.random() < 0.25) lukisTracer(_v.x', 'if (!m.o.senyap && Math.random() < 0.25) lukisTracer(_v.x']
  ]
};
const tukar = {
  name: 'tukar',
  setup(b) {
    b.onLoad({ filter: /web[\\/]js[\\/](menu|permainan)\.js$/ }, async ({ path: fail }) => {
      let contents = await readFile(fail, 'utf8');
      const nama = path.basename(fail);
      for (const [a, b] of TUKAR[nama]) {
        const bahagian = contents.split(a);
        if (bahagian.length !== 2) throw new Error('bina.mjs: jangka tepat satu ' + a + ' dalam ' + nama);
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
  plugins: [tukar],
  bundle: true, minify: true, format: 'iife', target: 'es2020', legalComments: 'eof', logLevel: 'warning', logOverride: { 'large-output': 'silent' }
});
for (const f of ['css', 'aset']) if (existsSync(dari('percubaan', f))) await cp(dari('percubaan', f), ke(f), { recursive: true });
if (LAMAN) {
  await writeFile(path.join(LAMAN, 'index.html'), await halamanUtama());
  await writeFile(ke('index.html'), PINDAH);
} else {
  await writeFile(ke('index.html'), halamanBaharu());
  for (const f of ['fonts', 'icons', 'manifest.webmanifest']) await cp(dari('web', f), ke(f), { recursive: true });
}
await cp(basis, ke('basis'), { recursive: true });
console.log('Siap: ' + path.relative(AKAR, LAMAN || KELUAR));
