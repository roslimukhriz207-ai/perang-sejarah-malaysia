// Perang Sejarah Malaysia - bunyi (semua disintesis dengan Web Audio, tiada fail audio).
'use strict';

window.Bunyi = (function () {
  let ctx = null, master = null, sfx = null, amb = null, muzik = null;
  let noiseBuf = null, brownBuf = null;
  let ambNodes = null, muzikNodes = null, apiGain = null;
  let volume = 0.8;
  const ARAS_SUASANA = 0.5, ARAS_MUZIK = 0.35;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }
    master = ctx.createGain(); master.gain.value = volume; master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(master);
    sfx = ctx.createGain(); sfx.gain.value = 1; sfx.connect(comp);
    amb = ctx.createGain(); amb.gain.value = ARAS_SUASANA; amb.connect(comp);
    muzik = ctx.createGain(); muzik.gain.value = ARAS_MUZIK; muzik.connect(comp);
    // penimbal hingar
    const len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    brownBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const b = brownBuf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.5; }
    return true;
  }

  function setVolume(v) { volume = v; if (master) master.gain.value = v; }
  // jeda: senyapkan suasana dan muzik. Bunyi butang menu masih kedengaran.
  function jeda(ya) {
    if (!ctx) return;
    amb.gain.setTargetAtTime(ya ? 0 : ARAS_SUASANA, ctx.currentTime, 0.08);
    muzik.gain.setTargetAtTime(ya ? 0 : ARAS_MUZIK, ctx.currentTime, 0.08);
  }
  // tab atau aplikasi disembunyikan: hentikan semua bunyi
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });

  function noise(buf, dest, t, dur, filterType, freq, q, gainPeak, attack, decay, rate) {
    const src = ctx.createBufferSource();
    src.buffer = buf || noiseBuf;
    src.playbackRate.value = rate || 1;
    const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q || 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gainPeak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    src.connect(f); f.connect(g); g.connect(dest);
    src.start(t, Math.random() * 1.5); src.stop(t + attack + decay + 0.05);
    return f;
  }

  function panNode(pan) {
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(sfx); return p; }
    return sfx;
  }

  // profil bunyi tembakan: pembuka penapis, retak, dentuman, gema, frekuensi badan
  const PROFIL = {
    raifel: { buka: 2600, retak: 0.12, dentum: 0.55, gema: 1.4, f: 110, kuat: 1 },
    sten: { buka: 3400, retak: 0.07, dentum: 0.28, gema: 0.8, f: 150, kuat: 0.85 },
    istinggar: { buka: 1500, retak: 0.05, dentum: 0.9, gema: 1.9, f: 80, kuat: 1.15 },
    meriam: { buka: 700, retak: 0.04, dentum: 1.6, gema: 3.0, f: 45, kuat: 1.6 },
    mesingan: { buka: 2900, retak: 0.09, dentum: 0.4, gema: 1.1, f: 120, kuat: 0.95 },
    moden: { buka: 3800, retak: 0.1, dentum: 0.35, gema: 1.2, f: 140, kuat: 0.9 }
  };
  // jenis: kunci PROFIL atau 'panah' ; jarak dalam meter ; pan -1..1
  function tembakan(jenis, jarak, pan) {
    if (!ctx) return;
    const t = ctx.currentTime + 0.001 + (jarak || 0) / 1200;
    const jauh = Math.min(1, (jarak || 0) / 90);
    const out = panNode(pan || 0);
    if (jenis === 'panah') { // anak panah: desir pendek
      noise(noiseBuf, out, t, 0, 'bandpass', 2400, 2, 0.35 * (1 - jauh * 0.8), 0.005, 0.12);
      noise(brownBuf, out, t, 0, 'lowpass', 300, 1, 0.3 * (1 - jauh * 0.8), 0.002, 0.08);
      return;
    }
    const P = PROFIL[jenis] || PROFIL.raifel;
    const kuat = (1 - jauh * 0.8) * P.kuat;
    // retak (crack)
    noise(noiseBuf, out, t, 0, 'highpass', 1200 - jauh * 900, 0.6, 0.9 * kuat * (1 - jauh * 0.6), 0.002, P.retak);
    // dentuman (boom)
    noise(brownBuf, out, t, 0, 'lowpass', P.buka * (1 - jauh * 0.75), 0.8, 1.4 * kuat, 0.003, P.dentum);
    // gema
    noise(brownBuf, out, t + 0.06 + jauh * 0.1, 0, 'lowpass', 500, 0.5, 0.35 * kuat + 0.08, 0.05, P.gema, 0.7);
    // tubuh bunyi rendah
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(P.f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(25, P.f * 0.36), t + 0.18 + P.dentum * 0.2);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.7 * kuat, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22 + P.dentum * 0.3);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3 + P.dentum * 0.3);
  }

  function klik(jenis) {
    if (!ctx) return;
    const t = ctx.currentTime;
    if (jenis === 'bolt') {
      noise(noiseBuf, sfx, t, 0, 'bandpass', 2400, 3, 0.35, 0.002, 0.05);
      noise(noiseBuf, sfx, t + 0.16, 0, 'bandpass', 1700, 3, 0.4, 0.002, 0.06);
      noise(noiseBuf, sfx, t + 0.34, 0, 'bandpass', 2800, 4, 0.3, 0.002, 0.04);
    } else if (jenis === 'isi') {
      noise(noiseBuf, sfx, t, 0, 'bandpass', 1500, 2, 0.3, 0.003, 0.08);
      noise(noiseBuf, sfx, t + 0.5, 0, 'bandpass', 2200, 3, 0.35, 0.002, 0.05);
      noise(noiseBuf, sfx, t + 0.9, 0, 'bandpass', 1300, 2, 0.4, 0.003, 0.07);
    } else if (jenis === 'kosong') {
      noise(noiseBuf, sfx, t, 0, 'bandpass', 3200, 5, 0.25, 0.001, 0.03);
    } else if (jenis === 'kena') { // penanda kena
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 1800;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      o.connect(g); g.connect(sfx); o.start(t); o.stop(t + 0.07);
    } else if (jenis === 'catatan') { // catatan sejarah dibuka
      [660, 880, 990].forEach((f, i) => {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
        const g = ctx.createGain(); const s = t + i * 0.09;
        g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.12, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.5);
        o.connect(g); g.connect(sfx); o.start(s); o.stop(s + 0.55);
      });
    } else if (jenis === 'sumbu') { // ubat bedil di kuali menyala
      noise(noiseBuf, sfx, t, 0, 'bandpass', 3200, 1.2, 0.35, 0.004, 0.12);
    } else if (jenis === 'ui') {
      noise(noiseBuf, sfx, t, 0, 'bandpass', 900, 2, 0.15, 0.002, 0.05);
    }
  }

  // peluru lalu dekat / kena di sekeliling pemain
  function desing(pan) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const out = panNode(pan || 0);
    const f = noise(noiseBuf, out, t, 0, 'bandpass', 3000, 6, 0.25, 0.005, 0.12);
    f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(1400, t + 0.12);
  }
  function hentaman(pan) { // peluru kena kayu/tanah berdekatan
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(noiseBuf, panNode(pan || 0), t, 0, 'bandpass', 900 + Math.random() * 600, 1.5, 0.35, 0.002, 0.09);
  }
  function sakit() {
    if (!ctx) return;
    const t = ctx.currentTime;
    noise(brownBuf, sfx, t, 0, 'lowpass', 300, 0.7, 1.0, 0.004, 0.35);
  }

  // suasana malam: cengkerik, katak, sungai, api
  // opsyen: { sungai, cengkerik, ombak } (lalai: sungai & cengkerik)
  function mulaSuasana(opsyen) {
    if (!ctx || ambNodes) return;
    jeda(false);
    opsyen = opsyen || { sungai: true, cengkerik: true };
    ambNodes = [];
    if (opsyen.sungai) {
      const sungai = ctx.createBufferSource(); sungai.buffer = brownBuf; sungai.loop = true;
      const sf = ctx.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 700;
      const sg = ctx.createGain(); sg.gain.value = 0.18;
      sungai.connect(sf); sf.connect(sg); sg.connect(amb); sungai.start();
      ambNodes.push(sungai);
    }
    if (opsyen.ombak) { // ombak pantai: hingar yang naik turun perlahan
      const om = ctx.createBufferSource(); om.buffer = brownBuf; om.loop = true;
      const of = ctx.createBiquadFilter(); of.type = 'lowpass'; of.frequency.value = 900;
      const og = ctx.createGain(); og.gain.value = 0.14;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11; const lg = ctx.createGain(); lg.gain.value = 0.12;
      lfo.connect(lg); lg.connect(og.gain); om.connect(of); of.connect(og); og.connect(amb); om.start(); lfo.start();
      ambNodes.push(om, lfo);
    }
    // cengkerik: pengayun tinggi dimodulasi
    for (let i = 0; i < (opsyen.cengkerik ? 3 : 0); i++) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 4200 + i * 380;
      const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 14 + i * 3.3;
      const lg = ctx.createGain(); lg.gain.value = 0.012;
      const g = ctx.createGain(); g.gain.value = 0.012;
      const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.35 + i * 0.17;
      const lg2 = ctx.createGain(); lg2.gain.value = 0.01;
      lfo.connect(lg); lg.connect(g.gain); lfo2.connect(lg2); lg2.connect(g.gain);
      o.connect(g); g.connect(amb); o.start(); lfo.start(); lfo2.start();
      ambNodes.push(o, lfo, lfo2);
    }
    // api (bunyi meletup kecil) - dikawal dengan setApi()
    const api = ctx.createBufferSource(); api.buffer = noiseBuf; api.loop = true;
    const af = ctx.createBiquadFilter(); af.type = 'bandpass'; af.frequency.value = 1800; af.Q.value = 0.6;
    apiGain = ctx.createGain(); apiGain.gain.value = 0;
    const deru = ctx.createBufferSource(); deru.buffer = brownBuf; deru.loop = true;
    const dg = ctx.createGain(); dg.gain.value = 0.9; deru.connect(dg); dg.connect(apiGain);
    api.connect(af); af.connect(apiGain); apiGain.connect(amb); api.start(); deru.start();
    ambNodes.push(api, deru);
  }
  function setApi(v) { if (apiGain) apiGain.gain.setTargetAtTime(v * 0.25, ctx.currentTime, 0.5); }
  let hujanGain = null, hujanLepas = -1;
  function setHujan(v) {
    if (!ctx || !ambNodes) return;
    if (!hujanGain) {
      const h = ctx.createBufferSource(); h.buffer = noiseBuf; h.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.35;
      hujanGain = ctx.createGain(); hujanGain.gain.value = 0;
      h.connect(f); f.connect(hujanGain); hujanGain.connect(amb); h.start(); ambNodes.push(h);
    }
    if (Math.abs(v - hujanLepas) < 0.02) return; hujanLepas = v;
    hujanGain.gain.setTargetAtTime(v * 0.22, ctx.currentTime, 0.8);
  }
  function henti() {
    if (ambNodes) { ambNodes.forEach(n => { try { n.stop(); } catch (e) {} }); ambNodes = null; apiGain = null; hujanGain = null; hujanLepas = -1; }
    hentiMuzik();
  }

  // muzik latar yang muram (pad + melodi ringkas skala pelog-ish)
  function mulaMuzik(mood) {
    if (!ctx) return;
    hentiMuzik();
    jeda(false);
    muzikNodes = [];
    const t = ctx.currentTime;
    const tegang = mood === 'tegang' || mood === 'gendang';
    const akar = tegang ? 55 : 65.4;
    const notaPad = tegang ? [1, 1.189, 1.498] : [1, 1.2, 1.5, 1.782];
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = tegang ? 600 : 900;
    const pg = ctx.createGain(); pg.gain.setValueAtTime(0.0001, t); pg.gain.exponentialRampToValueAtTime(0.25, t + 3);
    lp.connect(pg); pg.connect(muzik);
    notaPad.forEach((r, i) => {
      [0, 4].forEach(det => {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = akar * r * 2; o.detune.value = det + i * 2;
        const g = ctx.createGain(); g.gain.value = 0.06; o.connect(g); g.connect(lp); o.start(t); muzikNodes.push(o);
      });
    });
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08; const lg = ctx.createGain(); lg.gain.value = 250;
    lfo.connect(lg); lg.connect(lp.frequency); lfo.start(t); muzikNodes.push(lfo);
    if (!tegang) {
      // melodi seruling perlahan
      const skala = [0, 2, 3, 7, 8, 12, 14, 15];
      let s = t + 2;
      for (let i = 0; i < 24; i++) {
        const n = skala[(i * 5 + (i % 3) * 2) % skala.length];
        const f = akar * 4 * Math.pow(2, n / 12);
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
        const vib = ctx.createOscillator(); vib.frequency.value = 5; const vg = ctx.createGain(); vg.gain.value = 3;
        vib.connect(vg); vg.connect(o.frequency);
        const g = ctx.createGain(); const dur = 1.6 + (i % 2) * 0.8;
        g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.06, s + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
        o.connect(g); g.connect(muzik); o.start(s); vib.start(s); o.stop(s + dur + 0.1); vib.stop(s + dur + 0.1);
        muzikNodes.push(o, vib);
        s += dur * 0.9;
      }
    } else if (mood === 'gendang') {
      // gendang dan gong: rentak perang istana
      for (let i = 0; i < 96; i++) {
        const s = t + 1 + i * 0.55, kuat = i % 4 === 0 ? 0.38 : (i % 2 ? 0.12 : 0.2);
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(i % 4 === 2 ? 180 : 95, s); o.frequency.exponentialRampToValueAtTime(48, s + 0.25);
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(kuat, s + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.3);
        o.connect(g); g.connect(muzik); o.start(s); o.stop(s + 0.32); muzikNodes.push(o);
        if (i % 16 === 0) { // gong
          [1, 2.76, 5.4].forEach((r, k) => {
            const go = ctx.createOscillator(); go.type = 'sine'; go.frequency.value = 82 * r;
            const gg = ctx.createGain(); gg.gain.setValueAtTime(0.0001, s); gg.gain.exponentialRampToValueAtTime(0.16 / (k + 1), s + 0.02); gg.gain.exponentialRampToValueAtTime(0.0001, s + 4.5);
            go.connect(gg); gg.connect(muzik); go.start(s); go.stop(s + 4.6); muzikNodes.push(go);
          });
        }
      }
    } else {
      // dram perlahan
      for (let i = 0; i < 64; i++) {
        const s = t + 1 + i * 1.1;
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(70, s); o.frequency.exponentialRampToValueAtTime(35, s + 0.4);
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(i % 4 === 0 ? 0.35 : 0.15, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.5);
        o.connect(g); g.connect(muzik); o.start(s); o.stop(s + 0.55); muzikNodes.push(o);
      }
    }
    muzikNodes.gain = pg;
  }
  function hentiMuzik() {
    if (!muzikNodes) return;
    const nodes = muzikNodes; muzikNodes = null;
    try { nodes.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.6); } catch (e) {}
    setTimeout(() => nodes.forEach(n => { try { n.stop(); } catch (e) {} }), 2500);
  }

  return { init, setVolume, jeda, tembakan, klik, desing, hentaman, sakit, mulaSuasana, setApi, setHujan, henti, mulaMuzik, hentiMuzik };
})();
