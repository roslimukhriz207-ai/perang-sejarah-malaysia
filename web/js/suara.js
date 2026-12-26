// Perang Sejarah Malaysia - suara watak (NPC) menggunakan suara teks-ke-pertuturan peranti.
// Di pelayar: Web Speech API (speechSynthesis). Dalam aplikasi Android: pemalam Capacitor
// TextToSpeech (WebView Android tidak menyokong speechSynthesis). Utamakan Bahasa Melayu (ms),
// kemudian Bahasa Indonesia (id) jika tiada suara Melayu. Jika tiada kedua-duanya, watak tidak bersuara.
'use strict';

window.Suara = (function () {
  let hidup = true, kelantangan = 0.8, sedia = false, mod = null; // mod: 'web' | 'asli' | null
  let suaraLelaki = null, suaraWanita = null, suaraLain = null, bahasa = 'ms-MY';
  let label = 'Mencari suara...';
  const pendengar = [];

  // Watak: nada (pitch) dan laju (rate). Watak yang tidak tersenarai mendapat nada daripada nama.
  const WATAK = {
    'Isteri anggota polis': { wanita: true, nada: 1.1, laju: 1.05 },
    'Dato\u2019 Maharaja Lela': { nada: 0.78, laju: 0.92 },
    'Hulubalang': { nada: 0.82, laju: 0.98 },
    'Leftenan Adnan': { nada: 0.9, laju: 1.02 },
    'Sarjan Jamil': { nada: 0.86, laju: 1.05 },
    'Sarjan': { nada: 0.84, laju: 1.02 },
    'Komander Platun': { nada: 0.9, laju: 1.04 },
    'Koperal Mohd Yassin': { nada: 1.0, laju: 1.06 },
    'Penembak Gujerat': { nada: 0.95, laju: 0.96 },
    'Pahlawan Perak': { nada: 1.02, laju: 1.04 }
  };
  function cincang(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function profil(nama) {
    const p = WATAK[nama]; if (p) return p;
    const h = cincang(nama || 'x');
    return { nada: 0.85 + (h % 25) / 100, laju: 0.98 + (h % 9) / 100 };
  }

  // Bersihkan teks supaya disebut dengan baik.
  function bersih(t) {
    return String(t).replace(/3 RAMD/g, 'Batalion Ketiga Rejimen Askar Melayu').replace(/GPMG/g, 'G P M G')
      .replace(/\bQ \/ TUKAR\b/g, 'TUKAR').replace(/[\u2019']/g, '').trim();
  }

  // ---------- pelayar (Web Speech) ----------
  function pilihSuaraWeb() {
    const ss = window.speechSynthesis; if (!ss) return;
    const semua = ss.getVoices() || [];
    if (!semua.length) return;
    const ikut = (awalan) => semua.filter(v => (v.lang || '').toLowerCase().replace('_', '-').indexOf(awalan) === 0);
    let calon = ikut('ms'); bahasa = 'ms-MY';
    if (!calon.length) { calon = ikut('id'); bahasa = 'id-ID'; }
    if (!calon.length) { suaraLain = null; label = 'Tiada suara Bahasa Melayu pada peranti ini'; sedia = true; maklum(); return; }
    // utamakan suara "Natural"/"Online" (lebih semula jadi, contohnya di Microsoft Edge)
    const markah = (v) => (/natural|online|neural/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1);
    calon.sort((a, b) => markah(b) - markah(a));
    const wanitaRe = /yasmin|gadis|female|wanita|perempuan|damayanti|siti|aishah/i;
    const lelakiRe = /osman|\bmale|lelaki|ardi\b|putra|hafiz/i;
    suaraWanita = calon.find(v => wanitaRe.test(v.name)) || null;
    suaraLelaki = calon.find(v => !wanitaRe.test(v.name) && lelakiRe.test(v.name)) || calon.find(v => !wanitaRe.test(v.name)) || null;
    suaraLain = calon[0];
    const utama = suaraLelaki || suaraLain;
    label = 'Suara: ' + utama.name + (bahasa === 'id-ID' ? ' (Bahasa Indonesia)' : '');
    sedia = true; maklum();
  }
  function cakapWeb(nama, teks) {
    const ss = window.speechSynthesis; if (!ss || !suaraLain) return;
    const p = profil(nama);
    const u = new SpeechSynthesisUtterance(bersih(teks));
    const v = p.wanita ? (suaraWanita || suaraLain) : (suaraLelaki || suaraLain);
    u.voice = v; u.lang = v.lang || bahasa;
    // suara lelaki sebenar tidak perlu direndahkan banyak; suara wanita yang terpaksa digunakan untuk lelaki direndahkan
    const lelakiGunaWanita = !p.wanita && !suaraLelaki && suaraWanita === v;
    u.pitch = Math.max(0.1, Math.min(2, p.nada - (lelakiGunaWanita ? 0.25 : 0)));
    u.rate = p.laju; u.volume = kelantangan;
    ss.cancel(); // satu watak bercakap pada satu masa: baris baharu menggantikan yang lama
    ss.speak(u);
  }

  // ---------- aplikasi Android (Capacitor TextToSpeech) ----------
  let pemalamTTS = null;
  function pemalam() {
    const C = window.Capacitor;
    if (!C || !C.isNativePlatform || !C.isNativePlatform()) return null;
    if (!pemalamTTS) pemalamTTS = (C.Plugins && C.Plugins.TextToSpeech) || (C.registerPlugin ? C.registerPlugin('TextToSpeech') : null);
    return pemalamTTS;
  }
  async function sediakanAsli() {
    const tts = pemalam();
    try {
      let ok = false;
      try { ok = (await tts.isLanguageSupported({ lang: 'ms-MY' })).supported; } catch (e) { ok = false; }
      if (ok) bahasa = 'ms-MY';
      else {
        let okId = false;
        try { okId = (await tts.isLanguageSupported({ lang: 'id-ID' })).supported; } catch (e) { okId = false; }
        bahasa = okId ? 'id-ID' : null;
      }
      label = bahasa ? ('Suara telefon: ' + (bahasa === 'ms-MY' ? 'Bahasa Melayu' : 'Bahasa Indonesia')) : 'Tiada suara Bahasa Melayu pada telefon ini. Pasang suara Bahasa Melayu atau Indonesia dalam tetapan teks-ke-pertuturan telefon.';
    } catch (e) { bahasa = null; label = 'Suara telefon tidak tersedia'; }
    sedia = true; maklum();
  }
  function cakapAsli(nama, teks) {
    const tts = pemalam(); if (!tts || !bahasa) return;
    const p = profil(nama);
    try { tts.stop().catch(() => {}); } catch (e) {}
    try { tts.speak({ text: bersih(teks), lang: bahasa, rate: p.laju, pitch: p.nada, volume: kelantangan, category: 'ambient', queueStrategy: 0 }).catch(() => {}); } catch (e) {}
  }

  // ---------- umum ----------
  function maklum() { pendengar.forEach(f => { try { f(label); } catch (e) {} }); }
  function init() {
    if (mod) return;
    if (pemalam()) { mod = 'asli'; sediakanAsli(); return; }
    if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
      mod = 'web'; pilihSuaraWeb();
      try { window.speechSynthesis.addEventListener('voiceschanged', pilihSuaraWeb); } catch (e) { window.speechSynthesis.onvoiceschanged = pilihSuaraWeb; }
      setTimeout(() => { if (!sedia) { pilihSuaraWeb(); if (!sedia) { label = 'Tiada suara Bahasa Melayu pada peranti ini'; sedia = true; maklum(); } } }, 2500);
      return;
    }
    mod = 'tiada'; label = 'Pelayar ini tidak menyokong suara'; sedia = true; maklum();
  }
  function cakap(nama, teks) {
    if (!hidup || !nama || !teks || kelantangan <= 0) return; // arahan tanpa nama watak tidak disebut
    init();
    if (mod === 'web') cakapWeb(nama, teks);
    else if (mod === 'asli') cakapAsli(nama, teks);
  }
  function henti() {
    try { if (mod === 'web') window.speechSynthesis.cancel(); } catch (e) {}
    try { const tts = pemalam(); if (mod === 'asli' && tts) tts.stop().catch(() => {}); } catch (e) {}
  }
  function setHidup(v) { hidup = !!v; if (!hidup) henti(); }
  function setKelantangan(v) { kelantangan = Math.max(0, Math.min(1, Number(v) || 0)); }
  function dengar(f) { pendengar.push(f); f(label); }
  return { init, cakap, henti, setHidup, setKelantangan, dengar, get label() { return label; } };
})();
