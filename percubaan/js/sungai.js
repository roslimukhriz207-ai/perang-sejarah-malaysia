// Sungai Muar di belakang balai: permukaan air yang tenang, dan kabus nipis di atasnya menjelang subuh.
// Enjin masih menetapkan warna air, kabus dan kilauannya pada setiap bingkai; yang diganti di sini ialah cara air itu dilukis.
import * as THREE from 'three';
const D = window.Dunia;
const landai = (x, a, b) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

// Fajar di timur, dikongsi oleh langit dan pantulannya pada air. d: arah pandangan; uf, atas: warna ufuk dan puncak langit enjin.
const uFajar = { value: new THREE.Color(0, 0, 0) }, uTimur = { value: 0 };
const FAJAR = `
uniform vec3 uFajar; uniform float uTimur;
float timurF(vec3 d) { return clamp(dot(normalize(d.xz + vec2(1e-5)), vec2(0.96, 0.28)) * 0.5 + 0.5, 0.0, 1.0); } // pembundaran boleh menjadikannya negatif, dan pow() di bawah tidak tentu bagi nombor negatif
vec3 ufukF(vec3 uf, vec3 atas, float t) { return mix(uf, mix(atas * 1.15, uf, 0.30), uTimur * (1.0 - t * t)); }
vec3 cahayaF(float t, float y) { return uFajar * pow(t, 5.0) * exp(-max(y, 0.0) * 5.5) * smoothstep(-0.25, 0.0, y); }
`;

// Warna dalam ruang yang sama dengan langit enjin, yang dipangkatkan 2.2 pada akhir shader.
const airF = (jauh) => `
uniform float uMasa, uKilauX, uKetumpatan, uApi, uBot; uniform vec3 uWarna, uLangit, uKilau, uKabut, uAtas, uUfuk; uniform sampler2D uPeta; varying vec3 vP;
${FAJAR}
// cerun riak: alun panjang yang hampir rata, dan riak halus yang hilang pada jarak jauh supaya air tidak berkelip-kelip
vec2 riak(vec2 p, float t, float d) {
  vec2 g = vec2(0.31 * cos(p.x * 0.31 + t * 0.5), 0.0) * 0.06 + vec2(0.13, 0.57) * cos(p.y * 0.57 - t * 0.7 + p.x * 0.13) * 0.05;
  float halus = 1.0 / (1.0 + d * 0.06);
  g += (vec2(1.7, 0.4) * cos(p.x * 1.7 + p.y * 0.4 + t * 1.3) * 0.016 + vec2(0.3, 2.7) * cos(p.y * 2.7 - t * 1.0 + p.x * 0.3) * 0.014) * halus;
  float tiup = texture2D(uPeta, p * 0.012 + t * 0.0025).r; // tompok angin: sebahagian air licin, sebahagian beriak
  g += (vec2(4.1, -3.3) * cos(p.x * 4.1 - p.y * 3.3 + t * 2.2) + vec2(5.3, 4.7) * cos(p.x * 5.3 + p.y * 4.7 - t * 2.7)) * 0.010 * halus * halus * smoothstep(0.35, 0.75, tiup);
  return g;
}
void main() {
  float d = length(vP - cameraPosition);
  vec2 g = riak(vP.xz, uMasa, d); vec3 N = normalize(vec3(-g.x, 1.0, -g.y)), V = normalize(cameraPosition - vP), R = reflect(-V, N); R.y = abs(R.y);
  float fres = 0.03 + 0.97 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0), timur = timurF(R), kabut = 1.0 - exp(-uKetumpatan * uKetumpatan * d * d);
  vec3 langit = mix(ufukF(uUfuk, uAtas, timur), uAtas, smoothstep(0.0, 1.0, pow(clamp(R.y, 0.0, 1.0), 0.55))) + cahayaF(timur, R.y);
  // bayang pokok di tebing seberang pada permukaan air
  float jarak = (vP.z + ${(-jauh).toFixed(1)}) / max(-R.z, 0.02), atas = vP.y + R.y * jarak, xT = vP.x + R.x * jarak;
  float pucuk = 7.5 + 7.0 * texture2D(uPeta, vec2(xT * 0.011, 0.37)).r + 2.5 * texture2D(uPeta, vec2(xT * 0.06, 0.71)).r;
  float pokok = smoothstep(pucuk + 1.5, pucuk - 1.5, atas) * smoothstep(0.0, 0.06, -R.z);
  vec3 hutan = mix(vec3(0.16, 0.19, 0.15) * (0.25 + 0.75 * clamp(uLangit.g * 1.6, 0.0, 1.0)), uKabut, 1.0 - exp(-pow(uKetumpatan * (d + min(jarak, 120.0)), 2.0)));
  vec3 c = mix(uWarna, mix(langit, hutan, pokok * 0.88), fres * 0.92);
  // kilauan matahari atau bulan pecah menjadi percikan kecil oleh riak halus
  vec3 rN = reflect(-V, normalize(vec3(-g.x * 3.0, 1.0, -g.y * 3.0)));
  float percik = smoothstep(0.52, 0.80, texture2D(uPeta, vP.xz * 0.35 + vec2(uMasa * 0.05, -uMasa * 0.03)).r);
  c += uKilau * pow(max(dot(rN, normalize(vec3(uKilauX - vP.x, 120.0, -220.0 - vP.z))), 0.0), 90.0) * (0.06 + 0.9 * percik);
  c += vec3(1.0, 0.42, 0.12) * pow(max(dot(R, normalize(vec3(-vP.x, 6.0, -21.0 - vP.z))), 0.0), 40.0) * uApi * 1.6;
  // Bot yang terbakar di jeti. Sinar pantulan diikut hingga ke bot: berapa meter ia tersasar ke sisi, dan setinggi mana ia sampai.
  // Nyala yang sentiasa bergerak memecahkan pantulan itu menjadi jalur, dan riak menggoyangkannya lebih kuat daripada pantulan langit.
  vec2 keBot = vec2(-12.75, -41.0) - vP.xz, rB = normalize(rN.xz), nB = normalize(keBot); float jauhBot = length(keBot);
  float sisi = (rB.x * nB.y - rB.y * nB.x) * jauhBot, tinggi = vP.y + abs(rN.y) / max(length(rN.xz), 0.05) * jauhBot;
  float jalur = smoothstep(0.34, 0.66, texture2D(uPeta, vec2(sisi * 0.10 + uMasa * 0.03, tinggi * 0.03 - uMasa * 0.22)).r * 0.55 + texture2D(uPeta, vec2(sisi * 0.02, tinggi * 0.16 + uMasa * 0.10)).r * 0.50);
  float nyala = smoothstep(2.7, 0.5, abs(sisi)) * smoothstep(4.4, 0.8, tinggi) * step(0.0, dot(rB, nB));
  c += vec3(1.0, 0.38, 0.08) * uBot * (nyala * (0.06 + 0.94 * jalur) * (0.12 + 0.9 * fres) * 1.2 + 0.05 / (1.0 + jauhBot * jauhBot * 0.03));
  gl_FragColor = linearToOutputTexel(vec4(pow(max(mix(c, uKabut, kabut), 0.0), vec3(2.2)), 1.0));
}`;

function air(G, jauh) {
  const m = G.air.mat, L = G.langit.mat.uniforms;
  Object.assign(m.uniforms, { uFajar, uTimur, uAtas: L.uAtas, uUfuk: L.uUfuk, uPeta: { value: D.binaTekstur().kabut }, uBot: { value: 0 } });
  m.fragmentShader = airF(jauh); m.needsUpdate = true;
  // Sungai Muar membawa lumpur: warna enjin kebiruan, jadi biru dikurangkan
  const warna = m.uniforms.uWarna.value;
  warna.copy = function (c) { return THREE.Color.prototype.copy.call(this, c).multiply({ r: 1.30, g: 1.05, b: 0.72 }); };
  warna.copy(warna);
}

// ---------- kabus ----------
// Empat lapisan mendatar yang nipis di atas air, dalam satu panggilan lukisan. Semakin jauh dan semakin rata arah pandangan, semakin panjang laluannya melalui kabus,
// jadi kabus kelihatan nipis di tepi kaki dan tebal di tebing seberang, seperti kabus sebenar.
const LAPISAN = [-0.86, -0.56, -0.24, 0.12];
function kabus(scene, { dekat, jauh }) {
  const titik = [], lapis = [], segi = [];
  LAPISAN.forEach((y, i) => {
    for (const [x, z] of [[-150, jauh], [150, jauh], [-150, dekat - 0.6], [150, dekat - 0.6]]) { titik.push(x, y, z); lapis.push(i / (LAPISAN.length - 1)); }
    const k = i * 4; segi.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); // dari bawah ke atas, kerana mata sentiasa di atas kabus
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3)); g.setAttribute('lapis', new THREE.Float32BufferAttribute(lapis, 1)); g.setIndex(segi);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uPeta: { value: D.binaTekstur().kabut }, uMasa: { value: 0 }, uWarna: { value: new THREE.Color() }, uKuat: { value: 0 }, uKabut: { value: new THREE.Color() }, uTumpat: { value: 0 } },
    vertexShader: 'attribute float lapis; varying vec3 vP; varying float vLapis; void main() { vP = position; vLapis = lapis; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D uPeta; uniform float uMasa, uKuat, uTumpat; uniform vec3 uWarna, uKabut; varying vec3 vP; varying float vLapis;
      void main() {
        vec3 arah = vP - cameraPosition; float d = length(arah);
        vec2 p = vP.xz * vec2(0.6, 1.0); // gumpalan memanjang mengikut sungai
        float a = texture2D(uPeta, p * 0.016 + vec2(uMasa * 0.0030, uMasa * 0.0006) + vLapis * 0.31).r, b = texture2D(uPeta, p * 0.052 - vec2(uMasa * 0.0021, 0.0) + vLapis * 0.73).r;
        float gumpal = smoothstep(0.24 + 0.24 * vLapis, 0.66 + 0.16 * vLapis, a * 0.62 + b * 0.45);
        float tepi = smoothstep(0.0, 4.5, ${dekat.toFixed(1)} - 0.6 - vP.z + 2.0 * (a - 0.5)) * smoothstep(150.0, 110.0, abs(vP.x));
        float k = (1.0 - exp(-uKuat * (0.15 + 0.85 * gumpal) * d / max(-arah.y, 0.05))) * tepi * smoothstep(2.0, 9.0, d);
        gl_FragColor = vec4(mix(uWarna, uKabut, 1.0 - exp(-uTumpat * uTumpat * d * d)), k * 0.8);
        #include <colorspace_fragment>
      }`
  });
  const o = new THREE.Mesh(g, mat);
  o.name = 'kabus-sungai'; o.renderOrder = 2;
  scene.add(o);
  return { lapisan: [o], mat };
}

// Dipanggil semasa peta dibina; langit belum ada, jadi air dipasang kemudian.
function bina(G, sungai) { G.kabusSungai = kabus(G.scene, sungai); G.kabusSungai.jauh = sungai.jauh; }
function pasang(G) { air(G, G.kabusSungai.jauh); kemaskini(G); }

const ufuk = new THREE.Color();
function kemaskini(G) {
  const u = G.kabusSungai.mat.uniforms, bot = G.api[1];
  ufuk.copy(G.langit.mat.uniforms.uUfuk.value).convertSRGBToLinear();
  u.uMasa.value = G.masa; u.uKabut.value.copy(G.kabut.color); u.uTumpat.value = G.kabut.density;
  // hampir tidak kelihatan pada waktu malam, paling tebal sebelum matahari terbit
  u.uWarna.value.copy(G.kabut.color).lerp(ufuk, 0.3).multiplyScalar(1.35);
  u.uKuat.value = G.jelajah ? 0.004 : 0.003 + 0.022 * landai(G.subuh, 0.05, 0.5);
  G.air.mat.uniforms.uBot.value = bot ? bot.v * (0.85 + 0.15 * Math.sin(G.masa * 11) * Math.sin(G.masa * 4.3 + 1)) : 0;
}

export const Sungai = { bina, pasang, kemaskini, FAJAR, uFajar, uTimur };
