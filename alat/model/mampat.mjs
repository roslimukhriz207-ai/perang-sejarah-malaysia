// Memampatkan model dan tekstur ke percubaan/aset/, kemudian menulis senarai.json.
// Jalankan selepas ambil.py: node alat/model/mampat.mjs [nama ...]   (tanpa nama = semua)
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const jalan = promisify(execFile);
const AKAR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SUMBER = path.join(AKAR, 'binaan/sumber');
const MODEL = path.join(AKAR, 'binaan/model');       // hasil skrip Blender, <nama>.glb
const KELUAR = path.join(AKAR, 'percubaan/aset');
const KTX = path.join(SUMBER, 'ktx/usr');
const env = { ...process.env, PATH: path.join(KTX, 'bin') + ':' + process.env.PATH, LD_LIBRARY_PATH: path.join(KTX, 'lib') };

// [fail Poly Haven, jenis, lebar]. ETC1S untuk warna, UASTC untuk normal dan arm (AO, kasar, logam).
const TEKSTUR = {
  'laterit-warna': ['red_laterite_soil_stones_diff', 'warna', 2048],
  'laterit-normal': ['red_laterite_soil_stones_nor_gl', 'normal', 1024],
  'laterit-arm': ['red_laterite_soil_stones_arm', 'data', 1024]
};

async function tekstur(nama) {
  const [sumber, jenis, lebar] = TEKSTUR[nama];
  const warna = jenis === 'warna';
  await jalan('ktx', ['create', '--format', warna ? 'R8G8B8_SRGB' : 'R8G8B8_UNORM', '--assign-tf', warna ? 'srgb' : 'linear',
    '--width', String(lebar), '--height', String(lebar), '--generate-mipmap',
    ...(warna ? ['--encode', 'basis-lz', '--clevel', '2', '--qlevel', '160'] : ['--encode', 'uastc', '--uastc-quality', '2', '--uastc-rdo', '--uastc-rdo-l', '1', '--zstd', '18']),
    ...(jenis === 'normal' ? ['--normalize'] : []),
    path.join(SUMBER, 'polyhaven', sumber + '.jpg'), path.join(KELUAR, nama + '.ktx2')], { env });
}

async function model(nama) {
  await jalan(path.join(AKAR, 'node_modules/.bin/gltf-transform'), ['optimize', path.join(MODEL, nama + '.glb'), path.join(KELUAR, nama + '.glb'),
    '--compress', 'meshopt', '--texture-compress', 'ktx2', '--texture-size', '2048',
    ...['flatten', 'join', 'instance', 'palette', 'simplify'].flatMap((x) => ['--' + x, 'false'])], { env });
}

await mkdir(KELUAR, { recursive: true });
const semuaModel = existsSync(MODEL) ? (await readdir(MODEL)).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4)) : [];
const pilih = process.argv.slice(2);
const kerja = [...Object.keys(TEKSTUR), ...semuaModel].filter((n) => !pilih.length || pilih.includes(n));
for (const n of pilih) if (!kerja.includes(n)) throw new Error('mampat.mjs: tidak dikenali: ' + n);
// ktx sendiri memakai semua teras, jadi dua kerja serentak sudah memadai
let i = 0;
await Promise.all(Array.from({ length: Math.min(2, os.cpus().length) }, async () => {
  while (i < kerja.length) { const n = kerja[i++]; await (TEKSTUR[n] ? tekstur(n) : model(n)); console.log('siap', n); }
}));

const senarai = {};
for (const fail of (await readdir(KELUAR)).sort()) {
  if (fail === 'senarai.json') continue;
  const isi = await readFile(path.join(KELUAR, fail)), jenis = path.extname(fail).slice(1);
  senarai[path.basename(fail, '.' + jenis)] = { fail, bait: isi.length, sha: createHash('sha256').update(isi).digest('hex'), jenis };
}
await writeFile(path.join(KELUAR, 'senarai.json'), JSON.stringify(senarai, null, 1) + '\n');
for (const a of Object.values(senarai)) console.log((a.bait / 1e6).toFixed(2) + ' MB', a.fail);
