// Menyediakan semua grafik sebelum bingkai pertama dipaparkan. Pada komputer riba dengan grafik terbina, menyediakan
// satu shader semasa bermain boleh membuat permainan tersekat 100 hingga 300 ms.
// Seluruh adegan dilukis sekali, termasuk yang di belakang kamera, yang tersorok, versi jauh, dan semua orang yang belum
// muncul. Gambar itu tidak pernah dilihat: enjin melukis bingkai pertama yang sebenar di atasnya sebelum pelayar memaparkannya.
import { Pelakon } from './pelakon.js';

// lampu yang benar-benar menyala; bilangannya menentukan shader, jadi ia tidak boleh berubah
const nyala = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };

export function panaskan(G) {
  const D = window.Dunia, r = G.renderer, [jenis, gaya] = (G.misi.musuh || 'pengganas').split(':'), pulih = [];
  const belum = Pelakon.semua().filter((o) => !o.g.parent).map((o) => o.g);
  const tukar = (o, k, v) => { if (o[k] !== v) { pulih.push([o, k, o[k]]); o[k] = v; } };
  // misi lain masih memakai watak lama, jadi seorang contoh sudah cukup
  if (!G.jelajah && !Pelakon.semua().length) belum.push(D.binaOrang(jenis, { senjata: true, senjataJenis: gaya || G.misi.senjataNPC || 'moden', bayang: r.shadowMap.enabled }).g);
  if (belum.length) G.scene.add(...belum);
  try {
    for (const adegan of [G.scene, G.sceneModel]) {
      if (!adegan.visible) continue;
      const gelap = [];
      adegan.traverse((o) => { if (o.isLight && !nyala(o)) gelap.push(o); });
      adegan.traverse((o) => { tukar(o, 'visible', true); tukar(o, 'frustumCulled', false); });
      gelap.forEach((o) => tukar(o, 'visible', false));
    }
    if (G.pasca) G.pasca.comp.render();
    else { r.clear(); r.render(G.scene, G.camera); r.clearDepth(); r.render(G.sceneModel, G.kameraModel); }
  } finally {
    pulih.reverse().forEach(([o, k, v]) => { o[k] = v; });
    if (belum.length) G.scene.remove(...belum);
  }
}
