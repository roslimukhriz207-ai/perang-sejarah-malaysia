// Pembantu ujian: buka permainan, mulakan misi, dan kawal jam permainan.
'use strict';
const path = require('path');
const base = require('@playwright/test');

const AKAR = path.join(__dirname, '..');
const MISI = [
  { kempen: 'melaka', id: 'melaka-1511' },
  { kempen: 'perak', id: 'pasir-salak' },
  { kempen: 'pd2', id: 'bukit-chandu' },
  { kempen: 'darurat', id: 'bukit-kepong' },
  { kempen: 'konfrontasi', id: 'kalabakan' },
  { kempen: 'daulat', id: 'fajar-pesisir' }
];

// Jam palsu yang segerak: satu minit permainan boleh diuji dalam beberapa saat, dengan hasil yang sama setiap kali.
function pasangJamPalsu() {
  let kini = 0, id = 0;
  const pemasa = new Map();
  const tambah = (fn, ms, ulang) => { pemasa.set(++id, { fn, bila: kini + Math.max(1, ms || 0), ulang }); return id; };
  const buang = (i) => { pemasa.delete(i); };
  window.setTimeout = (fn, ms, ...a) => tambah(() => fn(...a), ms, 0);
  window.setInterval = (fn, ms, ...a) => tambah(() => fn(...a), ms, Math.max(1, ms || 0));
  window.requestAnimationFrame = (fn) => tambah(() => fn(kini), 1000 / 60, 0);
  window.clearTimeout = window.clearInterval = window.cancelAnimationFrame = buang;
  performance.now = () => kini;
  window.__maju = (ms) => {
    const hingga = kini + ms;
    for (;;) {
      let i = null, t = null;
      for (const [k, v] of pemasa) if (v.bila <= hingga && (!t || v.bila < t.bila)) { i = k; t = v; }
      if (!t) break;
      kini = t.bila;
      if (t.ulang) t.bila += t.ulang; else pemasa.delete(i);
      try { t.fn(); } catch (e) { console.error(e.stack); }
    }
    kini = hingga;
  };
}

// maju sedikit demi sedikit supaya pemerhati DOM sempat melihat setiap perubahan
async function majuBerperingkat(ms) {
  for (let baki = ms; baki > 0; baki -= 100) { window.__maju(Math.min(baki, 100)); await null; }
}

class Permainan {
  constructor(page) { this.page = page; this.ralat = []; this.jamPalsu = false; }

  // jamPalsu: jam pelayar (setTimeout, requestAnimationFrame) hanya bergerak apabila ujian memanggil maju()
  // akar: folder laman yang diuji ('web' = permainan asal, 'binaan/percubaan' = enjin baharu, 'binaan/laman' = laman penuh yang memilih antara keduanya);
  // laluan: alamat halaman; ganti: isi lain bagi fail tertentu (null = tidak dapat dimuat turun)
  async buka({ kualiti = 'rendah', jamPalsu = true, akar = 'web', laluan = '/', simpanan, ganti = {} } = {}) {
    const { page } = this;
    this.jamPalsu = jamPalsu; this.kualiti = simpanan === undefined ? kualiti : null;
    page.on('pageerror', (e) => this.ralat.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') this.ralat.push(m.text()); });
    await page.route('**/*', (route) => {
      const fail = decodeURIComponent(new URL(route.request().url()).pathname);
      if (fail in ganti) return ganti[fail] === null ? route.abort() : route.fulfill({ contentType: 'text/javascript', body: ganti[fail] });
      return route.fulfill({ path: path.join(AKAR, akar, fail.endsWith('/') ? fail + 'index.html' : fail) });
    });
    // Playwright menghantar undefined sebagai null, jadi ada tidaknya simpanan diberitahu secara berasingan
    await page.addInitScript(([k, sendiri, simpanan]) => {
      window.__UJI = true;
      if (sendiri) { // simpanan pemain sendiri (null: pemain baharu), ditulis sekali sahaja supaya ujian boleh memuat semula laman
        if (!sessionStorage.getItem('sudahMula')) { localStorage.clear(); if (simpanan) localStorage.setItem('perangSejarah.v1', JSON.stringify(simpanan)); }
        sessionStorage.setItem('sudahMula', '1');
        return;
      }
      // enjin: 2 = simpanan ini sudah dipakai oleh enjin baharu, jadi kualitinya digunakan seperti biasa (lihat percubaan/js/simpanan.js)
      localStorage.setItem('perangSejarah.v1', JSON.stringify({ enjin: 2, kualiti: k, catatan: [], selesai: [], suara: false }));
    }, [kualiti, simpanan !== undefined, simpanan]);
    if (jamPalsu) await page.addInitScript(pasangJamPalsu);
    await page.goto(laluan);
  }

  // klik terus pada elemen, tanpa menunggu animasi
  tekan(pemilih) { return this.page.evaluate((s) => document.querySelector(s).click(), pemilih); }
  maju(ms) { return this.jamPalsu ? this.page.evaluate(majuBerperingkat, ms) : this.page.waitForTimeout(ms); }

  async bukaMisi(kempen, mod = 'tempur') {
    await this.tekan('#btnKeKempen');
    await this.tekan(`.kadKempen[data-id="${kempen}"]`);
    await this.tekan(`#pilihMod [data-mod="${mod}"]`);
    await this.tekan('#btnMulaMisi');
  }
  // matikan lukisan 3D supaya ujian logik pantas
  hentiLukis() { return this.page.evaluate(() => { if (window.__uji && window.__uji.G()) { const r = window.__uji.G().renderer; window.__lukisAsal = r.render; r.render = () => {}; } }); }
  async mula(kempen, mod = 'tempur', { lukis = false } = {}) {
    await this.bukaMisi(kempen, mod);
    if (mod === 'tempur') await this.tekan('#naratifLangkau');
    await this.tungguMula();
    // ujian yang meminta satu kualiti tidak boleh berjalan senyap-senyap pada kualiti lain
    if (this.kualiti) base.expect(await this.keadaan(() => window.__uji.G().kualiti), 'kualiti yang diminta ujian').toBe(this.kualiti);
    if (!lukis) await this.hentiLukis();
  }
  // Enjin baharu memuatkan fail dahulu. Tunggu dari Node, kerana pemasa pelayar mungkin palsu.
  // Had ini hanya menangkap permainan yang tersekat. Empat permainan Tinggi serentak tanpa kad grafik mengambil kira-kira 60 saat untuk bermula.
  // Pada skrin tajam, satu permainan Tinggi mengambil kira-kira 2 minit di pelayan GitHub yang perlahan.
  tungguMula() {
    return base.expect.poll(() => this.page.evaluate(() => !!(window.__uji && window.__uji.G())), { timeout: 240000, message: 'permainan bermula' }).toBe(true);
  }
  kePeringkat(n) {
    return this.page.evaluate((i) => {
      const { API, G } = window.__uji;
      G().peringkat = i - 1; API.seterusnya();
    }, n);
  }
  // Bot: main sehingga misi tamat. Bot pergi ke setiap sasaran, menggunakan objek dan menumpaskan musuh.
  // matiSetiapPeringkat: pemain tewas sekali pada setiap peringkat, kemudian cuba semula.
  mainkan({ matiSetiapPeringkat = false } = {}) {
    return this.page.evaluate(async (mati) => {
      const { API, G, bunuh, guna } = window.__uji;
      const peringkat = []; let tewas = 0, matiPada = Infinity;
      for (let i = 0; i < 9000; i++) { // had 15 minit masa permainan
        const g = G();
        if (!g || g.tamat) return { tamat: true, peringkat, tewas, jumlahPeringkat: g ? g.misi.peringkat.length : 0 };
        if (g.kalah) { document.getElementById('btnKalahUlang').click(); tewas++; }
        const kad = document.querySelector('#lapisCatatan.aktif button'); if (kad) kad.click();
        if (peringkat[peringkat.length - 1] !== g.peringkat) { peringkat.push(g.peringkat); matiPada = mati ? g.masa + 1.5 : Infinity; }
        if (g.masa >= matiPada) { matiPada = Infinity; g.pemain.kebal = 0; API.cederakanPemain(1000); continue; }
        g.pemain.kebal = 9;
        const s = g.objektif.sasaran; if (s) { g.pemain.x = s.x; g.pemain.z = s.z; }
        if (g.zonAktif) guna(); else if (s) g.yaw += 0.6; // pandang sekeliling: sesetengah mesej muncul hanya apabila pemain memandang ke arahnya
        g.musuh.forEach((m) => { if (['mara', 'berlindung', 'serbu'].includes(m.keadaan) && Math.random() < 0.05) bunuh(m, true); });
        window.__maju(100);
        if (i % 50 === 0) await null;
      }
      return { tamat: false, peringkat, tewas, objektif: document.getElementById('objektifTeks').textContent };
    }, matiSetiapPeringkat);
  }
  keluar() { return this.tekan('#btnJedaKeluar'); }
  jeda() { return this.page.evaluate(() => window.__uji.G().cb.jeda()); }
  sambung() { return this.tekan('#btnSambung'); }
  keadaan(fn, arg) { return this.page.evaluate(fn, arg); }
  // tulisan penuh pada butang hidup/mati seperti yang dilihat pemain: keadaannya ditambah oleh CSS (::after)
  teksTogol(id) { return this.page.evaluate((i) => { const b = document.getElementById(i); return b.textContent + getComputedStyle(b, '::after').content.replace(/^"|"$/g, ''); }, id); }
  // purata warna [merah, hijau, biru] kanvas permainan, 0 hingga 255
  purataWarna() {
    return this.page.evaluate(() => new Promise((siap) => requestAnimationFrame(() => {
      const c = document.createElement('canvas'); c.width = 64; c.height = 36;
      const g = c.getContext('2d'); g.drawImage(document.getElementById('kanvasPermainan'), 0, 0, 64, 36);
      const d = g.getImageData(0, 0, 64, 36).data, t = [0, 0, 0];
      for (let i = 0; i < d.length; i++) if (i % 4 < 3) t[i % 4] += d[i] / (64 * 36);
      siap(t);
    })));
  }
  // Lukis tepat satu bingkai selepas hentiLukis(), kemudian ukur purata warnanya. Dengan jam palsu, hasilnya tidak bergantung pada kelajuan komputer.
  warnaSebingkai() {
    return this.page.evaluate(() => {
      const r = window.__uji.G().renderer, kosong = r.render, c = document.createElement('canvas'); c.width = 64; c.height = 36;
      r.render = window.__lukisAsal; window.__maju(17); r.render = kosong;
      const g = c.getContext('2d'); g.drawImage(document.getElementById('kanvasPermainan'), 0, 0, 64, 36);
      const d = g.getImageData(0, 0, 64, 36).data, t = [0, 0, 0];
      for (let i = 0; i < d.length; i++) if (i % 4 < 3) t[i % 4] += d[i] / (64 * 36);
      return t;
    });
  }
  apiMenyala() { return this.page.evaluate(() => window.__uji.G().api.filter((a) => a.v > 0).map((a) => a.id)); }
}

const test = base.test.extend({
  p: async ({ page }, guna) => {
    const p = new Permainan(page);
    await guna(p);
    base.expect(p.ralat, 'ralat dalam pelayar').toEqual([]);
  }
});

module.exports = { test, expect: base.expect, MISI, Permainan };
