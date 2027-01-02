// Dimasukkan terus ke dalam halaman utama oleh alat/bina.mjs: komputer mendapat enjin baharu, telefon mendapat permainan asal.
// Ditulis dalam JavaScript lama, kerana telefon lama juga membaca bahagian ini.
(function () {
  // Kedua-duanya diisi oleh alat/bina.mjs. Versi berubah bersama fail, supaya pelayar tidak memakai fail lama yang disimpannya dengan halaman baharu.
  var SKRIP_ASAL = [], VERSI = '';
  function muat(alamat, siap, gagal) {
    var s = document.createElement('script');
    s.src = alamat; s.async = false; s.onload = siap || null; s.onerror = gagal || null; // async = false: dijalankan mengikut susunan
    document.body.appendChild(s);
  }
  function asal() { for (var i = 0; i < SKRIP_ASAL.length; i++) muat(SKRIP_ASAL[i]); }
  // Peraturan yang sama seperti dalam web/js/menu.js (penunjuk utama kasar dan tiada tetikus), dan nama sistem: dengan pen atau pad sentuh, telefon dan
  // tablet mengaku mempunyai tetikus. iPad menyebut dirinya 'Macintosh', dan tablet Android yang besar menyebut dirinya 'Linux'.
  var nama = navigator.userAgent, sentuh = navigator.maxTouchPoints > 0;
  var kasar = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : ('ontouchstart' in window) || sentuh;
  var tetikus = !!window.matchMedia && window.matchMedia('(any-pointer: fine)').matches;
  var telefon = /Android|iPhone|iPad|iPod/i.test(nama) || (/Macintosh/.test(nama) && sentuh) || (kasar && !(tetikus && /Windows|CrOS/.test(nama)));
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
  // ?enjin=lama: dipilih oleh pemain dalam skrin memuat (pemuat.js), atau selepas enjin baharu berhenti separuh jalan. Enjin yang berhenti separuh jalan
  // meninggalkan sisa, jadi permainan asal dibuka pada halaman yang bersih.
  function separuhJalan() { location.replace('?enjin=lama'); }
  if (telefon || /[?&]enjin=lama(&|$)/.test(location.search) || !mampu()) return asal();
  var gaya = document.createElement('link');
  gaya.rel = 'stylesheet'; gaya.href = 'percubaan/css/percubaan.css' + VERSI;
  document.head.appendChild(gaya);
  // gagal dimuat turun: belum ada apa-apa yang dijalankan, jadi permainan asal boleh terus dimuatkan. Lawatan seterusnya mencuba enjin baharu semula.
  muat('percubaan/permainan.js' + VERSI, function () { if (!window.Percubaan || !window.Percubaan.sedia) separuhJalan(); }, asal);
})();
