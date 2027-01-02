// Fail grafik yang dimuat turun sebelum setiap misi bermula. Hanya senarai: ujian/aset.spec.js membacanya tanpa pelayar.
import { failWatak } from './watak.js';

// Bukit Kepong
export const PERLU = ['polis', 'tambahan', 'penyerang', 'wanita', 'budak_l', 'budak_p', 'kampung', 'raifel-no4', 'sten', 'bren', 'tangan', 'karung', 'rumput',
  'balai', 'berek', 'dapur', 'pejabat', 'rumah', 'rumah_jauh', 'jeti', 'sampan', 'bot', 'balak', 'tong', 'tunggul', 'kereta', 'peti', 'peti_sten', 'tiang_pagar', 'tiang_lampu', 'tiang_pelita', 'pelita',
  'nyala', 'asap', 'atap-warna', 'atap-normal', 'kulit-warna', 'kulit-normal', 'pokok', ...['ranting', 'jauh', 'kulit_getah', 'kulit_kelapa'].flatMap((n) => [n + '-warna', n + '-normal']), ...['laterit', 'rumput', 'daun', 'papan', 'zink'].flatMap((n) => [n + '-warna', n + '-normal', n + '-arm'])];
// kualiti rendah dilukis tanpa tekstur timbul pada tanah dan bangunan
const PENUH = ['laterit', 'rumput', 'daun', 'papan', 'zink', 'atap', 'kulit'].map((n) => n + '-normal');
const semua = (misi) => (misi === 'bukit-kepong' ? PERLU : failWatak(misi));
export const perluBagi = (misi, kualiti) => (kualiti === 'rendah' ? semua(misi).filter((n) => !PENUH.includes(n)) : semua(misi));
