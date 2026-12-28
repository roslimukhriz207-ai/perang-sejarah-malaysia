// Mengambil gambar perbandingan 1920 x 1080 (Tinggi): grafik asal (?asal=1) dan grafik nyata, dari tempat yang sama.
// Jalankan dengan: npm run bina && node alat/gambar.mjs [folder] [nama gambar...]
// Tanpa kad grafik setiap gambar mengambil masa kira-kira setengah minit.
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)('@playwright/test');
const { Permainan } = createRequire(import.meta.url)('../ujian/bantu.js');

// x, z: tempat pemain; yaw, pitch: arah pandangan; masa: milisaat permainan sebelum gambar diambil
const GAMBAR = {
  'kubu-hadapan': { x: -1.4, z: -11.2, yaw: 3.45, pitch: -0.08, masa: 2500 },
  konstabel: { x: 0, z: -8.3, pitch: -0.34, konstabel: true, tanpaSenjata: true, masa: 2500 },
  tanah: { x: 2.2, z: -6.2, yaw: 0.55, pitch: -0.42, tanpaSenjata: true, masa: 2500 },
  membidik: { x: 0, z: -8.6, yaw: Math.PI, pitch: -0.02, bidik: true, masa: 3000 },
  jelajah: { x: -1.4, z: -11.2, yaw: 3.45, pitch: -0.08, masa: 2500, mod: 'jelajah' }
};

async function ambil(pelayar, nama, asal, folder) {
  const v = GAMBAR[nama], halaman = await pelayar.newPage({ baseURL: 'http://uji.local', viewport: { width: 1920, height: 1080 } });
  const p = new Permainan(halaman);
  await p.buka({ akar: 'binaan/percubaan', kualiti: 'tinggi', laluan: asal ? '/?asal=1' : '/' });
  await p.mula('darurat', v.mod);
  const letak = () => p.keadaan((v) => {
    const G = window.__uji.G();
    if (v.konstabel) {
      // konstabel di kubu hadapan, dilihat pada jarak kira-kira 2 m; dalam grafik asal dia dipindahkan ke tempat yang sama
      const k = G.rakan.filter((r) => r.nama === 'Konstabel')[1];
      Object.assign(k, { x: 1.6, z: -9, y: 0 }); k.o.g.position.set(1.6, 0, -9);
      v = { ...v, yaw: Math.PI + Math.atan2(1.6 - v.x, -9 - v.z) };
    }
    Object.assign(G.pemain, { x: v.x, z: v.z, vx: 0, vz: 0, kebal: 9 });
    G.yaw = v.yaw; G.pitch = v.pitch; window.__uji.input.bidik = !!v.bidik;
    if (v.tanpaSenjata) G.sceneModel.visible = false;
  }, v);
  // permainan berhenti selagi kad catatan terbuka, jadi tutup dahulu kad yang terbuka di tempat itu
  const tutupKad = () => p.keadaan(() => { document.querySelector('#lapisCatatan.aktif button')?.click(); });
  await letak(); await p.maju(200); await tutupKad();
  await p.maju(v.masa); await tutupKad(); await letak();
  await p.keadaan(() => {
    for (const e of document.querySelectorAll('body *')) if (e.id !== 'kanvasPermainan' && !e.querySelector('#kanvasPermainan')) e.style.visibility = 'hidden';
    window.__uji.G().renderer.render = window.__lukisAsal; window.__maju(17);
    window.__uji.G().renderer.render = () => {};
  });
  const fail = path.join(folder, `${nama}-${asal ? 'sebelum' : 'selepas'}.png`);
  await halaman.screenshot({ path: fail, timeout: 120000 });
  if (p.ralat.length) throw new Error(nama + ': ' + p.ralat.join('\n'));
  await halaman.close();
  console.log(fail);
}

const [folder = path.join(AKAR, 'binaan/gambar'), ...pilihan] = process.argv.slice(2);
await mkdir(folder, { recursive: true });
const pelayar = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const nama of pilihan.length ? pilihan : Object.keys(GAMBAR)) for (const asal of [true, false]) await ambil(pelayar, nama, asal, folder);
await pelayar.close();
