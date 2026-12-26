// Perang Sejarah Malaysia - grafik sinematik: pasca-pemprosesan (cahaya kembang, gred warna,
// vignet, bijian filem, aberasi kromatik, FXAA) dan peta persekitaran untuk pantulan logam.
'use strict';

window.Grafik = (function () {
  const T = THREE;

  // Laluan yang melukis babak utama, kemudian model senjata di atasnya, ke dalam sasaran HDR.
  // Laluan yang melukis babak utama, kemudian model senjata di atasnya, ke dalam sasaran HDR.
  // (dibina selepas EffectComposer dimuatkan, kerana THREE.Pass ialah kelas ES6)
  function binaLukisPass(scene, camera, sceneModel, kameraModel) {
    class LukisPass extends T.Pass {
      constructor() { super(); this.needsSwap = false; }
      render(renderer, writeBuffer, readBuffer) {
        const auto = renderer.autoClear; renderer.autoClear = false;
        renderer.setRenderTarget(this.renderToScreen ? null : readBuffer);
        renderer.setClearColor(0x000000, 1);
        renderer.clear();
        renderer.render(scene, camera);
        if (sceneModel && sceneModel.visible) { renderer.clearDepth(); renderer.render(sceneModel, kameraModel); }
        renderer.autoClear = auto;
      }
    }
    return new LukisPass();
  }

  // Gred warna sinematik: dedahan, ACES, gred bayang-sorot (teal/oren), ketepuan,
  // vignet, aberasi kromatik di tepi, bijian filem dan pengekodan sRGB.
  const GredShader = {
    uniforms: {
      tDiffuse: { value: null }, uDedahan: { value: 1.0 }, uMasa: { value: 0 }, uVignet: { value: 0.35 },
      uAberasi: { value: 0.0018 }, uBijian: { value: 0.045 }, uKetepuan: { value: 1.0 },
      uBayang: { value: new T.Vector3(0.92, 1.0, 1.08) }, uSorot: { value: new T.Vector3(1.06, 1.0, 0.92) },
      uCedera: { value: 0 }, uResolusi: { value: new T.Vector2(1, 1) }
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: [
      'uniform sampler2D tDiffuse; uniform float uDedahan; uniform float uMasa; uniform float uVignet; uniform float uAberasi;',
      'uniform float uBijian; uniform float uKetepuan; uniform vec3 uBayang; uniform vec3 uSorot; uniform float uCedera; uniform vec2 uResolusi;',
      'varying vec2 vUv;',
      'vec3 aces(vec3 x){ const float a=2.51; const float b=0.03; const float c=2.43; const float d=0.59; const float e=0.14; return clamp((x*(a*x+b))/(x*(c*x+d)+e),0.0,1.0); }',
      'float rawak(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }',
      'void main(){',
      '  vec2 d = vUv - 0.5; float r2 = dot(d,d);',
      '  vec2 off = d * uAberasi * (1.0 + r2*6.0);',
      '  vec3 c; c.r = texture2D(tDiffuse, vUv + off).r; c.g = texture2D(tDiffuse, vUv).g; c.b = texture2D(tDiffuse, vUv - off).b;',
      '  c *= uDedahan;',
      '  c = aces(c);',
      '  float l = dot(c, vec3(0.2126,0.7152,0.0722));',
      '  c *= mix(uBayang, uSorot, smoothstep(0.05, 0.6, l));',
      '  c = mix(vec3(l), c, uKetepuan);',
      '  c = mix(c, c*vec3(1.25,0.55,0.5), uCedera);',
      '  c *= 1.0 - uVignet * smoothstep(0.1, 0.62, r2*2.2);',
      '  c = pow(max(c, 0.0), vec3(1.0/2.2));',
      '  float n = rawak(vUv*uResolusi + fract(uMasa)*vec2(97.0,61.0)) - 0.5;',
      '  c += n * uBijian;',
      '  gl_FragColor = vec4(c, 1.0);',
      '}'
    ].join('\n')
  };

  function sokongHalfFloat(renderer) {
    const ext = renderer.extensions;
    if (renderer.capabilities.isWebGL2) return ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float');
    return ext.has('OES_texture_half_float') && ext.has('EXT_color_buffer_half_float');
  }

  function binaPasca(renderer, scene, camera, sceneModel, kameraModel, kualiti) {
    if (!T.EffectComposer || !T.UnrealBloomPass) return null;
    const paksa = !!window.__paksaHDR; // ujian sahaja: paksa laluan HDR pada pelayar tanpa half-float
    const hdr = paksa || sokongHalfFloat(renderer);
    const w = window.innerWidth, h = window.innerHeight, pr = renderer.getPixelRatio();
    const rt = new T.WebGLRenderTarget(w * pr, h * pr, {
      minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat,
      type: hdr ? (paksa ? T.FloatType : T.HalfFloatType) : T.UnsignedByteType, stencilBuffer: false
    });
    const comp = new T.EffectComposer(renderer, rt);
    const lukis = binaLukisPass(scene, camera, sceneModel, kameraModel);
    comp.addPass(lukis);
    const skalaBloom = kualiti === 'tinggi' ? 0.5 : 0.35;
    const bloom = new T.UnrealBloomPass(new T.Vector2(w * skalaBloom, h * skalaBloom), hdr ? 0.85 : 0.55, 0.55, hdr ? 0.9 : 0.7);
    comp.addPass(bloom);
    const gred = new T.ShaderPass(GredShader);
    comp.addPass(gred);
    let fxaa = null;
    if (T.FXAAShader) {
      fxaa = new T.ShaderPass(T.FXAAShader);
      comp.addPass(fxaa);
    }
    const P = { comp, bloom, gred, fxaa, hdr, lukis };
    P.saiz = function (w2, h2) {
      comp.setSize(w2, h2);
      const p = renderer.getPixelRatio();
      gred.uniforms.uResolusi.value.set(w2 * p, h2 * p);
      if (fxaa) fxaa.material.uniforms.resolution.value.set(1 / (w2 * p), 1 / (h2 * p));
    };
    P.saiz(w, h);
    return P;
  }

  // Peta persekitaran ringkas (langit + cahaya hangat) untuk pantulan pada logam dan kayu bersalut.
  // Dibina sebagai CubeTexture biasa daripada kanvas (LDR, sRGB). Sebelum ini PMREMGenerator digunakan,
  // tetapi keluarannya berformat RGBE dan pada sesetengah kad grafik PC ia dinyahkod menjadi nilai yang
  // sangat besar, lalu semua bahan PBR (tanah, rumah, pokok) menjadi putih terang.
  function binaPersekitaran() {
    const N = 64, muka = [];
    const arah = [
      (u, v) => [1, -v, -u], (u, v) => [-1, -v, u], (u, v) => [u, 1, v],
      (u, v) => [u, -1, -v], (u, v) => [u, -v, 1], (u, v) => [-u, -v, -1]
    ];
    const panasD = norm([0.3, 0.15, 0.9]), bulanD = norm([-0.4, 0.6, -0.7]);
    function norm(a) { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; }
    function campur(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    const keSRGB = (x) => { x = Math.min(1, Math.max(0, x)); return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055)); };
    for (let f = 0; f < 6; f++) {
      const c = document.createElement('canvas'); c.width = c.height = N;
      const g = c.getContext('2d'), img = g.createImageData(N, N), d = img.data;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const D = norm(arah[f]((x + 0.5) / N * 2 - 1, (y + 0.5) / N * 2 - 1));
        const yy = D[1];
        let col = yy > 0 ? campur([0.30, 0.26, 0.24], [0.10, 0.14, 0.24], Math.pow(yy, 0.6)) : campur([0.30, 0.26, 0.24], [0.04, 0.04, 0.03], Math.pow(-yy, 0.4));
        const panas = Math.pow(Math.max(D[0] * panasD[0] + D[1] * panasD[1] + D[2] * panasD[2], 0), 18);
        const bulan = Math.pow(Math.max(D[0] * bulanD[0] + D[1] * bulanD[1] + D[2] * bulanD[2], 0), 300);
        col = [col[0] + 2.2 * panas + 3 * bulan, col[1] + 1.1 * panas + 3 * bulan, col[2] + 0.4 * panas + 3 * bulan];
        const i = (y * N + x) * 4;
        d[i] = keSRGB(col[0]); d[i + 1] = keSRGB(col[1]); d[i + 2] = keSRGB(col[2]); d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0); muka.push(c);
    }
    const t = new T.CubeTexture(muka);
    t.encoding = T.sRGBEncoding; t.needsUpdate = true;
    return t;
  }

  return { binaPasca, binaPersekitaran, GredShader };
})();
