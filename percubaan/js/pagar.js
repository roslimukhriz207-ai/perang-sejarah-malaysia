// Pagar kawat berduri di Bukit Kepong: tiang kayu setiap 2.5 m dan lima helai kawat, mengikut misi.susun.pagar.
// Pagar menahan pemain sahaja (lihat tahanPagar dalam misi); peluru dan penyerang melaluinya. Rupa kawat dan tiangnya ialah anggaran kami.
import * as THREE from 'three';
import { Pantulan } from './pantulan.js';
import { Tempat } from './tempat.js';

const D = window.Dunia, V = THREE.Vector3;
const JARAK_TIANG = 2.5, TINGGI = [0.25, 0.50, 0.75, 1.0, 1.25], KENDUR = 0.035, TEBAL = 0.0045, DURI = 0.017;
const uSkrin = { value: new THREE.Vector2(1, 1) };

// Setiap ruas kawat ialah segi empat yang sentiasa menghadap kamera. Ia tidak pernah lebih nipis daripada satu piksel;
// apabila kawat sebenar lebih nipis daripada itu, ia menjadi lut sinar, jadi pagar yang jauh tidak berkelip.
function bahanKawat() {
  const m = new THREE.MeshStandardMaterial({ color: 0x544d45, roughness: 0.7, metalness: 0, transparent: true, depthWrite: false });
  m.name = 'kawat';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSkrin = uSkrin;
    sh.vertexShader = 'attribute vec3 hala;\nattribute vec2 sisi;\nuniform vec2 uSkrin;\nvarying float vNipis;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(0.0, 0.8, 0.0) + normalize(cameraPosition - (modelMatrix * vec4(position, 1.0)).xyz));')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 arahK = projectionMatrix * modelViewMatrix * vec4(hala, 0.0);
        vec2 garisK = (arahK.xy * gl_Position.w - gl_Position.xy * arahK.w) * uSkrin;
        garisK = length(garisK) > 0.0 ? normalize(garisK) : vec2(1.0, 0.0);
        float pikselK = sisi.y * projectionMatrix[1][1] * uSkrin.y * 0.5 / max(gl_Position.w, 0.01), lukisK = max(pikselK, 1.0);
        vNipis = pikselK / lukisK;
        gl_Position.xy += vec2(-garisK.y, garisK.x) * sisi.x * lukisK / uSkrin * gl_Position.w;`);
    sh.fragmentShader = 'varying float vNipis;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vNipis;');
  };
  m.customProgramCacheKey = () => 'kawat';
  return Pantulan.tambah(D.tandaLinear(m));
}

class Kawat {
  constructor(R, jarakDuri) { this.R = R; this.jarakDuri = jarakDuri; this.titik = []; this.hala = []; this.sisi = []; this.segi = []; }
  ruas(a, b, tebal = TEBAL) {
    const n = this.titik.length / 3, h = [b.x - a.x, b.y - a.y, b.z - a.z];
    for (const p of [a, b]) for (const s of [-1, 1]) { this.titik.push(p.x, p.y, p.z); this.hala.push(...h); this.sisi.push(s, tebal); }
    this.segi.push(n, n + 3, n + 1, n, n + 2, n + 3); // sentiasa menghadap kamera, kerana lebarnya dikira pada skrin
  }
  // satu helai melalui semua titik, dengan duri pada jarak yang hampir sekata
  helai(titik) {
    let baki = this.R() * this.jarakDuri;
    const arah = new V(), a = new V(), b = new V(), sili = new V(), t = new V();
    for (let i = 1; i < titik.length; i++) {
      const p = titik[i - 1], q = titik[i], L = p.distanceTo(q);
      this.ruas(p, q);
      arah.subVectors(q, p).normalize();
      for (; baki < L; baki += this.jarakDuri * (0.85 + this.R() * 0.3)) {
        t.copy(p).addScaledVector(arah, baki);
        sili.set(this.R() - 0.5, this.R() - 0.5, this.R() - 0.5).cross(arah).normalize();
        for (let k = 0; k < 2; k++) {
          a.copy(t).addScaledVector(sili, DURI).addScaledVector(arah, 0.006); b.copy(t).addScaledVector(sili, -DURI).addScaledVector(arah, -0.006);
          this.ruas(a, b, TEBAL * 0.6);
          sili.applyAxisAngle(arah, 1.35);
        }
      }
      baki -= L;
    }
  }
  jala(bahan) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.titik, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(this.titik.length).fill(0.577), 3));
    g.setAttribute('hala', new THREE.Float32BufferAttribute(this.hala, 3)); g.setAttribute('sisi', new THREE.Float32BufferAttribute(this.sisi, 2)); g.setIndex(this.segi);
    return Object.assign(new THREE.Mesh(g, bahan), { name: 'kawat' });
  }
}

const tiang = (x, z, R) => new THREE.Matrix4().compose(new V(x, (R() - 0.5) * 0.06, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - 0.5) * 0.09, R() * 6.28, (R() - 0.5) * 0.09)), new V(1, 1, 1));
function sebaris([x0, z0, x1, z1]) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / JARAK_TIANG));
  return Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n]);
}
function regang(kawat, titik, R) {
  for (const h of TINGGI) {
    const garis = [], y = titik.map(() => h + (R() - 0.5) * 0.03);
    titik.forEach(([x, z], i) => {
      garis.push(new V(x, y[i], z));
      if (i + 1 < titik.length) for (const t of [0.25, 0.5, 0.75]) garis.push(new V(x + (titik[i + 1][0] - x) * t, y[i] + (y[i + 1] - y[i]) * t - KENDUR * 4 * t * (1 - t) * (0.5 + R()), z + (titik[i + 1][1] - z) * t));
    });
    kawat.helai(garis);
  }
}

// Bahagian barat yang dipotong: tiang tumbang dan kawat bergulung di atas tanah, di antara dua tiang yang masih berdiri.
function rebahkan(kawat, [x0, z0, , z1], R) {
  for (let s = 0; s < TINGGI.length; s++) for (const [mula, arah] of [[z0, 1], [z1, -1]]) {
    const panjang = 2.2 + R() * 2.0, garis = [], jejari = 0.10 + R() * 0.12, sisi = (R() - 0.5) * 1.5, tinggi = 0.12 + s * 0.11;
    for (let i = 0; i <= 34; i++) {
      const t = i / 34, gulung = Math.max(0, t - 0.45) / 0.55, a = gulung * (9 + s);
      garis.push(new V(x0 + sisi * t * t + Math.sin(a) * jejari * gulung * 1.4, Math.max(0.02, tinggi * (1 - t * 3) + 0.03 + jejari * gulung * (1 - Math.cos(a))), mula + arah * (panjang * Math.min(t, 0.45 + gulung * 0.3) + Math.cos(a) * jejari * gulung * 0.5)));
    }
    kawat.helai(garis);
  }
}

// Pulangkan { tiang, berdiri, rebah, helai }. berdiri dan rebah ialah bahagian yang dipotong oleh penyerang pada peringkat 4.
function bina(G, susun) {
  const R = D.rawakBenih(1950), bahan = bahanKawat(), jarakDuri = G.kualiti === 'rendah' ? 0.30 : 0.18;
  const induk = new THREE.Group(), berdiri = new THREE.Group(), rebah = new THREE.Group(), ada = new Map(), utama = new Kawat(R, jarakDuri);
  induk.name = 'pagar'; G.scene.add(induk); induk.add(berdiri, rebah);
  for (const g of susun.pagar) {
    const titik = sebaris(g);
    titik.forEach(([x, z]) => { const k = x.toFixed(1) + ',' + z.toFixed(1); if (!ada.has(k)) ada.set(k, tiang(x, z, R)); });
    regang(utama, titik, R);
  }
  induk.add(utama.jala(bahan));
  const [im] = Tempat.binaBaris('tiang_pagar', [...ada.values()], induk);
  for (const g of susun.pagarPutus) {
    const titik = sebaris(g), a = new Kawat(R, jarakDuri), b = new Kawat(R, jarakDuri), dalam = titik.slice(1, -1);
    regang(a, titik, R); berdiri.add(a.jala(bahan));
    Tempat.binaBaris('tiang_pagar', dalam.map(([x, z]) => tiang(x, z, R)), berdiri);
    rebahkan(b, g, R); rebah.add(b.jala(bahan));
    Tempat.binaBaris('tiang_pagar', dalam.map(([x, z]) => new THREE.Matrix4().compose(new V(x - 0.2 + R() * 0.4, 0.07, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (R() - 0.5) * 1.6, 1.50 + R() * 0.06)), new V(1, 1, 1))), rebah);
  }
  rebah.visible = false;
  return { tiang: im, berdiri, rebah, helai: TINGGI.length };
}

function kemaskini(G) {
  if (!G.pagar) return;
  G.renderer.getDrawingBufferSize(uSkrin.value);
  const putus = G.peringkat >= 4 && !G.jelajah;
  G.pagar.berdiri.visible = !putus; G.pagar.rebah.visible = putus;
}

export const Pagar = { bina, kemaskini };
window.Pagar = Pagar;
