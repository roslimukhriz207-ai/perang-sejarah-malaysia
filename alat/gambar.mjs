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

// x, z: tempat pemain; yaw, pitch: arah pandangan; masa: milisaat permainan sebelum gambar diambil.
// rakan: [nama, ke berapa, x, z] orang yang dilihat, dan tempat pemain berbanding orang itu. musuh: jarak enam penyerang di hadapan kubu, dalam meter.
const TIMUR_LAUT = { x: 8.4, z: -29.2, yaw: -0.9, pitch: -0.1 };
const GAMBAR = {
  'kubu-hadapan': { x: -1.4, z: -11.2, yaw: 3.45, pitch: -0.08, masa: 2500 },
  jamil: { rakan: ['Sarjan Jamil', 0, 0.9, 1.9], tanpaSenjata: true, masa: 2500 },
  konstabel: { rakan: ['Konstabel', 1, -1.5, 1.2], tanpaSenjata: true, masa: 2500 },
  yassin: { rakan: ['Koperal Mohd Yassin', 0, 1.2, 1.8], tanpaSenjata: true, masa: 2500 },
  'penyerang-15m': { musuh: 15, masa: 1500 },
  'penyerang-30m': { musuh: 30, masa: 1500 },
  jatuh: { musuh: 6, tumpas: 1300, tanpaSenjata: true, masa: 1000 },
  keluarga: { peringkat: 3, guna: [18.5, -21], ...TIMUR_LAUT, tanpaSenjata: true, masa: 2600 },
  bantuan: { peringkat: 5, x: 19, z: -35.4, yaw: -0.75, pitch: -0.1, tanpaSenjata: true, masa: 8200 },
  tanah: { x: 2.2, z: -6.2, yaw: 0.55, pitch: -0.42, tanpaSenjata: true, masa: 2500 },
  membidik: { x: 0, z: -8.6, yaw: Math.PI, pitch: -0.02, bidik: true, masa: 3000 },
  jelajah: { x: -1.4, z: -11.2, yaw: 3.45, pitch: -0.08, masa: 2500, mod: 'jelajah' }
};

async function ambil(pelayar, nama, asal, folder) {
  const v = GAMBAR[nama], halaman = await pelayar.newPage({ baseURL: 'http://uji.local', viewport: { width: 1920, height: 1080 } });
  const p = new Permainan(halaman);
  await p.buka({ akar: 'binaan/percubaan', kualiti: 'tinggi', laluan: asal ? '/?asal=1' : '/' });
  await p.mula('darurat', v.mod);
  if (v.peringkat) await p.kePeringkat(v.peringkat);
  if (v.guna) {
    await p.keadaan(([x, z]) => Object.assign(window.__uji.G().pemain, { x, z, kebal: 99 }), v.guna);
    await p.maju(600); await p.keadaan(() => { document.querySelector('#lapisCatatan.aktif button')?.click(); window.__maju(200); window.__uji.guna(); });
  }
  if (v.musuh) await p.keadaan(() => { // gelombang pertama, sehingga enam orang sudah muncul
    const G = window.__uji.G(); G.adaKedua = true; G.peringkat = 1; G.misi.peringkat[1].mula();
    for (let i = 0; i < 400 && G.musuh.length < 6; i++) { G.pemain.kebal = 9; document.querySelector('#lapisCatatan.aktif button')?.click(); window.__maju(100); }
    G.gelombang.dimunculkan = G.gelombang.jumlah;
  });
  const letak = () => p.keadaan((v) => {
    const G = window.__uji.G();
    if (v.rakan) {
      const [nama, ke, dx, dz] = v.rakan, k = G.rakan.filter((r) => r.nama === nama)[ke];
      if (nama === 'Konstabel') Object.assign(k, { x: 1.6, z: -9, y: 0 }); // dalam grafik asal dia berada di serambi
      v = { ...v, x: k.x + dx, z: k.z + dz, yaw: Math.atan2(dx, dz), pitch: -Math.atan2(0.65, Math.hypot(dx, dz)) };
    }
    if (v.musuh) {
      v = { ...v, x: 0, z: -8.6, yaw: Math.PI, pitch: v.tumpas ? -0.24 : -0.03 };
      G.musuh.slice(0, 6).forEach((m, i) => { if (m.keadaan !== 'mati') Object.assign(m, { x: (i - 2.5) * v.musuh * 0.16, z: -8.6 + v.musuh, keadaan: 'skrip', putar: Math.PI + (i % 3 - 1) * 0.3, laju: 0 }); });
    }
    Object.assign(G.pemain, { x: v.x, z: v.z, vx: 0, vz: 0, kebal: 9 });
    G.yaw = v.yaw; G.pitch = v.pitch; window.__uji.input.bidik = !!v.bidik;
    if (v.tanpaSenjata) G.sceneModel.visible = false;
  }, v);
  // permainan berhenti selagi kad catatan terbuka, jadi tutup dahulu kad yang terbuka di tempat itu
  const tutupKad = () => p.keadaan(() => { document.querySelector('#lapisCatatan.aktif button')?.click(); });
  await letak(); await p.maju(200); await tutupKad();
  for (let t = 0; t < v.masa; t += 500) { await p.maju(500); await tutupKad(); await letak(); }
  if (v.tumpas) { await p.keadaan(() => { const { G, bunuh } = window.__uji; G().musuh.slice(0, 6).forEach((m) => bunuh(m, true)); }); await p.maju(v.tumpas); await letak(); }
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
