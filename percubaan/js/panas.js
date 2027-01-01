// Menyediakan semua grafik sebelum bingkai pertama dipaparkan. Pada komputer riba dengan grafik terbina, menyediakan
// satu shader semasa bermain boleh membuat permainan tersekat 100 hingga 300 ms.
// Seluruh adegan dilukis sekali, termasuk yang di belakang kamera, yang tersorok, versi jauh, dan semua orang yang belum
// muncul. Gambar itu tidak pernah dilihat: enjin melukis bingkai pertama yang sebenar di atasnya sebelum pelayar memaparkannya.
import * as THREE from 'three';
import { Pelakon } from './pelakon.js';

// three.js berkongsi satu bahan bayang bagi semua benda dan menukar sisi serta gambarnya bagi setiap benda. Shader yang disediakan
// lalu bergantung pada susunan lukisan, dan satu lagi boleh muncul semasa bermain, contohnya apabila seseorang mendekati pelita.
// Di sini setiap jenis benda mendapat bahan bayang sendiri yang tidak berubah, jadi melukis semuanya sekali sudah mencukupi.
const bahanBayang = new Map();
function bayangSendiri(o) {
  const b = o.isMesh ? [].concat(o.material) : [];
  if (!b.length || o.customDepthMaterial || b.some((m) => m.alphaTest > 0)) return; // benda berlubang sudah mendapat bahannya sendiri
  const jenis = [b.every((m) => m.side === THREE.DoubleSide && m.shadowSide === null), !!o.isSkinnedMesh, !!o.isInstancedMesh && (o.instanceColor ? 2 : 1), Object.keys(o.geometry.morphAttributes).length, b.some((m) => m.map)].join();
  if (!bahanBayang.has(jenis)) bahanBayang.set(jenis, [new THREE.MeshDepthMaterial(), new THREE.MeshDistanceMaterial()]);
  [o.customDepthMaterial, o.customDistanceMaterial] = bahanBayang.get(jenis);
}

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
      adegan.traverse((o) => { tukar(o, 'visible', true); tukar(o, 'frustumCulled', false); bayangSendiri(o); });
      gelap.forEach((o) => tukar(o, 'visible', false));
    }
    if (G.pasca) G.pasca.comp.render();
    else { r.clear(); r.render(G.scene, G.camera); r.clearDepth(); r.render(G.sceneModel, G.kameraModel); }
  } finally {
    pulih.reverse().forEach(([o, k, v]) => { o[k] = v; });
    if (belum.length) G.scene.remove(...belum);
  }
}
