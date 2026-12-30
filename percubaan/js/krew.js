// Dua pasukan Bren yang meniarap di bawah bahagian sungai balai (peta C). Mereka menembak semasa serangan tetapi tidak mengenai sesiapa,
// jadi misi dimainkan seperti dahulu. Apabila balai terbakar, mereka merangkak keluar dan menyertai kubu tepi sungai.
import * as THREE from 'three';
import { Orang } from './orang.js';

const RANGKAK = 1.15, LARI = 3.5, _v = new THREE.Vector3();
let G = null, api = null;

function semula(k) {
  Object.assign(k, { x: k.asal.x, z: k.asal.z, tahap: 'tiarap', laluan: [], putar: Math.PI, tunggu: k.asal.lambat, jeda: 1 + Math.random() * 2, baki: 0, tunduk: 1 });
  k.o.tetap = 'tiarap_bren'; k.o.berat = null;
  k.o.g.position.set(k.x, 0, k.z); k.o.g.rotation.y = k.putar;
  Orang.anim(k.o, 0, 0, 1, true);
}

function sedia(permainan, apiMisi, cipta) {
  G = permainan; api = apiMisi;
  G.krewBren = G.jelajah ? [] : G.misi.susun.krewBren.map((asal) => {
    const k = { asal, o: cipta(asal.wajah), tembakan: 0 };
    G.scene.add(k.o.g); semula(k);
    return k;
  });
}

function pusing(k, sudut, dt) {
  const beza = Math.atan2(Math.sin(sudut - k.putar), Math.cos(sudut - k.putar));
  k.putar += Math.sign(beza) * Math.min(Math.abs(beza), dt * (k.tahap === 'rangkak' ? 1.8 : 6));
}

// tembakan pendek tiga hingga lima butir
function tembak(k, dt, sasaran) {
  k.jeda -= dt;
  if (k.jeda > 0) return;
  if (k.baki <= 0) k.baki = 3 + Math.floor(Math.random() * 3);
  k.baki--; k.tembakan++;
  k.jeda = k.baki > 0 ? 0.12 : 1.8 + Math.random() * 2.8;
  k.o.hujung.getWorldPosition(_v);
  api.kilatMusuh(_v.x, _v.y, _v.z);
  const { x, y, z } = sasaran, b = api.panBunyi(k.x, k.z);
  if (k.baki % 2 === 0) api.lukisTracer(_v.x, _v.y, _v.z, x + (Math.random() - 0.5) * 6, y + Math.random() * 1.5, z + (Math.random() - 0.5) * 6);
  window.Bunyi.tembakan('raifel', b.jarak, b.pan);
}

function kemaskini(dt) {
  if (!G || !G.krewBren) return;
  const terbakar = G.peringkat >= 3, musuh = G.musuh.filter((m) => m.keadaan !== 'mati' && m.keadaan !== 'hilang' && m.keadaan !== 'undur');
  const serangan = !!G.gelombang && !G.gelombang.ditahan && musuh.length > 0;
  for (const k of G.krewBren) {
    let laju = 0;
    if (!terbakar && k.tahap !== 'tiarap') semula(k); // bermula semula dari peringkat yang lebih awal
    if (terbakar && k.tahap === 'tiarap' && (k.tunggu -= dt) <= 0) { k.tahap = 'rangkak'; k.laluan = k.asal.keluar.slice(); }
    if (k.laluan.length) {
      const t = k.laluan[0], dx = t.x - k.x, dz = t.z - k.z, d = Math.hypot(dx, dz), v = k.tahap === 'rangkak' ? RANGKAK : LARI;
      pusing(k, Math.atan2(dx, dz), dt);
      if (d < 0.15) { k.laluan.shift(); if (!k.laluan.length && k.tahap === 'rangkak') { k.tahap = 'lari'; k.laluan = k.asal.lari.slice(); } }
      else { const s = Math.min(d, v * dt); k.x += dx / d * s; k.z += dz / d * s; }
      if (k.tahap === 'lari' && k.laluan.length) laju = 0.9;
    } else if (k.tahap === 'lari') k.tahap = 'kubu';
    k.o.tetap = k.tahap === 'tiarap' ? 'tiarap_bren' : k.tahap === 'rangkak' ? 'rangkak_bren' : null;
    if (serangan && k.tahap === 'tiarap') tembak(k, dt, { x: k.x + k.asal.arah, y: 0.4, z: -76 }); // ke seberang sungai, melalui lubang di dinding papan
    else if (serangan && k.tahap === 'kubu') {
      const m = musuh.reduce((a, b) => (Math.hypot(b.x - k.x, b.z - k.z) < Math.hypot(a.x - k.x, a.z - k.z) ? b : a));
      pusing(k, Math.atan2(m.x - k.x, m.z - k.z), dt); tembak(k, dt, { x: m.x, y: 1.6, z: m.z });
    }
    k.o.g.position.set(k.x, 0, k.z); k.o.g.rotation.y = k.putar;
    Orang.anim(k.o, dt * (k.tahap === 'rangkak' ? 1.5 : 1), laju, laju ? 0 : 1, true);
  }
}
function tamat() { G = api = null; }

export const Krew = { sedia, kemaskini, tamat };
