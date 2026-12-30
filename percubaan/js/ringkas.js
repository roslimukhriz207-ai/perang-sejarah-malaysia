// Benda yang jauh dilukis dengan segi tiga yang lebih sedikit. mampat.mjs menyimpan senarai segi tiga ringkas yang memakai bucu yang sama
// (lari paling banyak 2 cm daripada bentuk asal), dan aset.js menyambungnya di belakang senarai penuh. Di sini setiap benda memilih satu daripada dua
// julat itu sejurus sebelum ia dilukis, jadi tiada jala, bahan atau panggilan lukisan tambahan. Bayang sentiasa memakai julat ringkas.
import * as THREE from 'three';

const HAD = 18, HAD_KARUNG = 14; // meter dari mata pemain ke benda itu
const TAN = Math.tan(72 / 2 * Math.PI / 180); // sudut pandang biasa; pemain yang membidik melihat lebih dekat
const mata = new THREE.Vector3(), m = new THREE.Matrix4(), p = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Quaternion();

// jarak dari mata ke permukaan benda, atau ke salinan yang paling dekat jika ada banyak
function pengukur(o) {
  const g = o.geometry;
  if (!o.isInstancedMesh) {
    g.computeBoundingBox(); o.updateWorldMatrix(true, false);
    const balik = o.matrixWorld.clone().invert();
    return () => g.boundingBox.distanceToPoint(p.copy(mata).applyMatrix4(balik));
  }
  g.computeBoundingSphere();
  const bola = [];
  for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); m.decompose(p, q, s); p.copy(g.boundingSphere.center).applyMatrix4(m); bola.push(p.x, p.y, p.z, g.boundingSphere.radius * s.x); }
  return () => { let d = Infinity; for (let i = 0; i < bola.length; i += 4) d = Math.min(d, Math.hypot(bola[i] - mata.x, bola[i + 1] - mata.y, bola[i + 2] - mata.z) - bola[i + 3]); return d; };
}

function pasang(scene) {
  scene.traverse((o) => {
    const j = o.isMesh && o.geometry.userData.julat;
    if (!j) return;
    const g = o.geometry, had = /^karung/.test(o.name) ? HAD_KARUNG : HAD, jarak = pengukur(o), penuh = () => g.setDrawRange(...j.penuh), ringkas = () => g.setDrawRange(...j.ringkas);
    o.onBeforeRender = (r, sc, kamera) => {
      mata.setFromMatrixPosition(kamera.matrixWorld);
      const zum = kamera.isPerspectiveCamera ? Math.tan(kamera.fov / 2 * Math.PI / 180) / TAN : 1;
      if (jarak() * zum > had) ringkas(); else penuh();
    };
    o.onAfterRender = penuh; // geometri dikongsi, dan ujian perlanggaran sinar memakai julat ini juga
    o.onBeforeShadow = ringkas; o.onAfterShadow = penuh;
  });
}

// Sambung senarai segi tiga jala ringkas di belakang senarai jala penuh. Kedua-duanya mesti memakai atribut yang sama.
function sambung(penuh, ringkas) {
  const a = penuh.geometry, b = ringkas.geometry;
  if (a.userData.julat || a.attributes.position !== b.attributes.position) return false;
  const i = a.index.array, k = b.index.array, semua = new (a.attributes.position.count > 65535 ? Uint32Array : Uint16Array)(i.length + k.length);
  semua.set(i); semua.set(k, i.length);
  a.setIndex(new THREE.BufferAttribute(semua, 1));
  a.userData.julat = { penuh: [0, i.length], ringkas: [i.length, k.length] };
  a.setDrawRange(0, i.length);
  return true;
}

export const Ringkas = { pasang, sambung };
