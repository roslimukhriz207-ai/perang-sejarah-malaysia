// Mengenal kad grafik, supaya permainan bermula pada kualiti yang sesuai. Nama kad tidak dihantar ke mana-mana.
const BERASINGAN = /GeForce (RTX|GTX (9[5-8]|1[06])\d)|NVIDIA (Quadro )?(RTX|TITAN)|Radeon(\(TM\))? (RX|Pro W) ?\d{3,4}|Arc(\(TM\))? (Pro )?[AB]\d{2,3}/i;
const PERISIAN = /SwiftShader|llvmpipe|softpipe|Basic Render/i; // tiada kad grafik; pemproses yang melukis
const LAMA = /Intel.*\bU?HD Graphics|GMA/i;

export function namaKad(gl) {
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  return String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
}
export function kualitiBagi(nama) {
  if (BERASINGAN.test(nama)) return 'tinggi';
  return PERISIAN.test(nama) || LAMA.test(nama) ? 'rendah' : 'sederhana'; // grafik terbina dan kad yang tidak dikenali
}
// kad yang berkongsi ingatan dengan pemproses, jadi bilangan titik sangat menentukan kelajuannya
export const terbina = (nama) => !BERASINGAN.test(nama) && !PERISIAN.test(nama);

// Digunakan oleh menu.js jika pemain belum menyimpan pilihannya (lihat alat/bina.mjs).
function kualitiPermulaan() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' }); // kad yang sama seperti permainan
    if (!gl) return 'sederhana';
    const kualiti = kualitiBagi(namaKad(gl)), lepas = gl.getExtension('WEBGL_lose_context');
    if (lepas) lepas.loseContext();
    return kualiti;
  } catch (e) { return 'sederhana'; }
}
window.Percubaan = { kualitiBagi, kualitiPermulaan };
