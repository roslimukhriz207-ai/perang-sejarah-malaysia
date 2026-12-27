// Kesan skrin untuk Bukit Kepong: bayang sentuhan (AO) di bawah kaki, karung dan dinding, kemudian kesan asal enjin.
import { Pass } from 'three/addons/postprocessing/Pass.js';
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
  const P = asal(renderer, scene, camera, sceneModel, kameraModel, kualiti);
  if (!P || !P.hdr) return P; // kad grafik lama tanpa sasaran HDR: kekalkan kesan asal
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

export const Pasca = { bina };
