// Kesan skrin untuk Bukit Kepong: bayang sentuhan (AO) di bawah kaki, karung dan dinding, kemudian kesan asal enjin.
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { N8AOPass } from 'n8ao';

// N8AO melukis adegan sendiri. Permainan mematikan autoClear, jadi tanpa ini kabus bertimbun pada setiap bingkai.
class BayangSentuhan extends N8AOPass {
  render(renderer, tulis, baca) {
    const auto = renderer.autoClear;
    renderer.autoClear = true;
    try { super.render(renderer, tulis, baca); } finally { renderer.autoClear = auto; }
  }
}

// Senjata dilukis selepas bayang sentuhan, supaya tiada bayang palsu di sekelilingnya.
class LukisSenjata extends Pass {
  constructor(adegan, kamera) { super(); Object.assign(this, { adegan, kamera, needsSwap: false }); }
  render(renderer, tulis, baca) {
    if (!this.adegan.visible) return;
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setRenderTarget(baca);
    renderer.clearDepth();
    renderer.render(this.adegan, this.kamera);
    renderer.autoClear = auto;
  }
}

// Argumen dan nilai pulangan sama seperti Grafik.binaPasca. asal = fungsi enjin itu sendiri.
function bina(asal, renderer, scene, camera, sceneModel, kameraModel, kualiti) {
  // misi ini memakai cahaya kembang enjin baharu; misi lain memakai yang lama (KembangLama dalam enjin.js)
  const T = window.THREE, { UnrealBloomPass: kembangLama } = T;
  let P;
  T.UnrealBloomPass = UnrealBloomPass;
  try { P = asal(renderer, scene, camera, sceneModel, kameraModel, kualiti); } finally { T.UnrealBloomPass = kembangLama; }
  if (!P) return P;
  tajamkanTepi(P.gred);
  if (!P.hdr) return P; // kad grafik lama tanpa sasaran HDR: kekalkan kesan asal
  const w = window.innerWidth, h = window.innerHeight, nisbah = renderer.getPixelRatio(), ao = new BayangSentuhan(scene, camera, w * nisbah, h * nisbah);
  ao.autoDetectTransparency = false;
  Object.assign(ao.configuration, { gammaCorrection: false, transparencyAware: false, aoRadius: 1.2, intensity: 3, halfRes: kualiti === 'sederhana' });
  ao.setQualityMode(kualiti === 'sederhana' ? 'Performance' : 'Medium');
  P.comp.removePass(P.lukis);
  P.comp.insertPass(ao, 0);
  P.comp.insertPass(new LukisSenjata(sceneModel, kameraModel), 1);
  P.lukis = ao;
  P.saiz(w, h);
  return P;
}

// Enjin sentiasa memisahkan sedikit warna merah dan biru di tepi gambar (0.0006). Pada daun yang hanya beberapa piksel lebarnya, langit yang cerah
// lalu mewarnakan daun itu ungu dan mengaburkannya. Di sini pemisahan itu muncul apabila pemain cedera sahaja (diuji dalam pokok.spec.js).
const ABERASI = 'uAberasi * (1.0 + r2*6.0)';
function tajamkanTepi(gred) {
  const m = gred.material;
  m.fragmentShader = m.fragmentShader.replace(ABERASI, 'max(uAberasi - 0.0006, 0.0) * (1.0 + r2*6.0)');
  m.needsUpdate = true;
}

export const Pasca = { bina };
