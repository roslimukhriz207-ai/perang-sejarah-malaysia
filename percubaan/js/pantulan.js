// Pantulan persekitaran untuk bahan baharu, supaya mengikut suasana permainan seperti bahan lama dalam dunia.js.
const D = window.Dunia, asal = D.setPersekitaran;
const bahan = new Set();
let peta = null, kuat = 0.35;

function pasang(m) {
  if (m.envMap !== peta) { m.envMap = peta; m.needsUpdate = true; }
  m.envMapIntensity = kuat;
}
D.setPersekitaran = (env, kekuatan) => {
  asal(env, kekuatan);
  if (env !== undefined) peta = env;
  kuat = kekuatan;
  bahan.forEach(pasang);
};

export const Pantulan = {
  tambah(m) { bahan.add(m); pasang(m); return m; },
  kosongkan() { bahan.clear(); peta = null; } // permainan baharu membina petanya sendiri
};
