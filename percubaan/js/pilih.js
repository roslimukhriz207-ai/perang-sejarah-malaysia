// Dimasukkan terus ke dalam halaman utama oleh alat/bina.mjs: komputer mendapat enjin baharu, telefon mendapat permainan asal.
// Ditulis dalam JavaScript lama, kerana telefon lama juga membaca bahagian ini.
(function () {
  // Kedua-duanya diisi oleh alat/bina.mjs. Versi berubah bersama fail, supaya pelayar tidak memakai fail lama yang disimpannya dengan halaman baharu.
  var SKRIP_ASAL = [], VERSI = '';
  var TANDA = 'perangSejarah.enjinLama';
  function muat(alamat, siap, gagal) {
    var s = document.createElement('script');
    s.src = alamat; s.async = false; s.onload = siap || null; s.onerror = gagal || null; // async = false: dijalankan mengikut susunan
    document.body.appendChild(s);
  }
  function asal() { for (var i = 0; i < SKRIP_ASAL.length; i++) muat(SKRIP_ASAL[i]); }
  // Peraturan yang sama seperti dalam web/js/menu.js: penunjuk utama kasar dan tiada tetikus. Telefon dengan pen mengaku mempunyai tetikus,
  // jadi nama sistemnya juga diperiksa.
  var telefon = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (window.matchMedia
    ? (window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches)
    : (('ontouchstart' in window) || navigator.maxTouchPoints > 0));
  // enjin baharu memerlukan WebGL 2 dan pelayar yang memahami JavaScript 2020
  function mampu() {
    try {
      var gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return false;
      var lepas = gl.getExtension('WEBGL_lose_context');
      if (lepas) lepas.loseContext();
      new Function('a', 'return a?.b ?? 0');
      return true;
    } catch (e) { return false; }
  }
  // Enjin baharu yang berhenti separuh jalan meninggalkan sisa, jadi halaman dimuat semula dengan permainan asal (bagi tab ini sahaja).
  function gagal() {
    try { sessionStorage.setItem(TANDA, '1'); } catch (e) { return asal(); }
    location.reload();
  }
  function pernahGagal() { try { return sessionStorage.getItem(TANDA) === '1'; } catch (e) { return false; } }
  if (telefon || pernahGagal() || !mampu()) return asal();
  var gaya = document.createElement('link');
  gaya.rel = 'stylesheet'; gaya.href = 'percubaan/css/percubaan.css' + VERSI;
  document.head.appendChild(gaya);
  muat('percubaan/permainan.js' + VERSI, function () { if (!window.Percubaan || !window.Percubaan.sedia) gagal(); }, gagal);
})();
