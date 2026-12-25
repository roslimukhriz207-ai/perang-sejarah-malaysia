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
    const hdr = sokongHalfFloat(renderer);
    const w = window.innerWidth, h = window.innerHeight, pr = renderer.getPixelRatio();
    const rt = new T.WebGLRenderTarget(w * pr, h * pr, {
      minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat,
      type: hdr ? T.HalfFloatType : T.UnsignedByteType, stencilBuffer: false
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

  // Peta persekitaran ringkas (langit malam + cahaya hangat) untuk pantulan pada logam dan kayu bersalut.
  function binaPersekitaran(renderer) {
    if (!T.PMREMGenerator) return null;
    const s = new T.Scene();
    const geo = new T.SphereGeometry(10, 32, 16);
    const mat = new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vD; void main(){ float y = vD.y; vec3 atas = vec3(0.10,0.14,0.24); vec3 ufuk = vec3(0.30,0.26,0.24); vec3 bawah = vec3(0.04,0.04,0.03); vec3 c = y>0.0 ? mix(ufuk, atas, pow(y,0.6)) : mix(ufuk, bawah, pow(-y,0.4)); float panas = pow(max(dot(vD, normalize(vec3(0.3,0.15,0.9))),0.0), 18.0); c += vec3(2.2,1.1,0.4)*panas; float bulan = pow(max(dot(vD, normalize(vec3(-0.4,0.6,-0.7))),0.0), 300.0); c += vec3(3.0)*bulan; gl_FragColor = vec4(c,1.0); }'
    });
    s.add(new T.Mesh(geo, mat));
    const pm = new T.PMREMGenerator(renderer);
    const rt = pm.fromScene(s, 0.02);
    pm.dispose(); geo.dispose(); mat.dispose();
    return rt.texture;
  }

  return { binaPasca, binaPersekitaran, GredShader };
})();
