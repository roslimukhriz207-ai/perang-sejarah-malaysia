// Perang Sejarah Malaysia - menu, naratif, catatan sejarah dan aliran permainan.
'use strict';
{
  const S = window.SEJARAH, P = window.Permainan, B = window.Bunyi;
  const $ = (id) => document.getElementById(id);
  // telefon/tablet = penunjuk utama kasar dan tiada tetikus. Komputer riba berskrin sentuh dikira komputer.
  const sentuhan = window.matchMedia
    ? (window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches)
    : (('ontouchstart' in window) || navigator.maxTouchPoints > 0);
  document.body.classList.toggle('komputer', !sentuhan);

  // ---------- simpanan (localStorage boleh tiada) ----------
  const KUNCI = 'perangSejarah.v1';
  function baca() { try { return JSON.parse(localStorage.getItem(KUNCI)) || {}; } catch (e) { return {}; } }
  function simpan() { try { localStorage.setItem(KUNCI, JSON.stringify(data)); } catch (e) {} }
  const data = Object.assign({ catatan: [], selesai: [], kualiti: sentuhan ? 'sederhana' : 'tinggi', kepekaan: 1, kelantangan: 0.8, terbalikY: false, suara: false }, baca());
  // Suara mesin pelayar kedengaran seperti robot membaca skrip, jadi ia dimatikan, juga bagi pemain yang simpanannya masih hidup.
  // suaraMati: sudah dimatikan sekali; selepas itu pilihan pemain dalam Tetapan dihormati.
  if (!data.suaraMati) Object.assign(data, { suara: false, suaraMati: true });

  // ---------- bijian filem ----------
  {
    const c = document.createElement('canvas'); c.width = c.height = 160;
    const g = c.getContext('2d'); const img = g.createImageData(160, 160);
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0);
    $('bijian').style.backgroundImage = 'url(' + c.toDataURL() + ')';
  }
  function setKualitiBadan() { document.body.classList.toggle('rendah', data.kualiti === 'rendah'); }
  setKualitiBadan();

  // ---------- navigasi skrin ----------
  let skrinSemasa = 'skrinUtama';
  function ke(id) {
    document.querySelectorAll('.skrin').forEach(s => s.classList.toggle('aktif', s.id === id));
    skrinSemasa = id;
    if (id === 'skrinCatatan') lukisCatatan();
    if (id === 'skrinKempen') setTimeout(() => { const s = document.querySelector('.kadKempen.sedia'); if (s) s.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }); }, 30);
  }
  document.querySelectorAll('[data-ke]').forEach(b => b.addEventListener('click', () => { B.init(); B.klik('ui'); ke(b.dataset.ke); }));
  $('btnKeKempen').addEventListener('click', () => { B.init(); B.klik('ui'); ke('skrinKempen'); });
  $('btnKeCatatan').addEventListener('click', () => { B.init(); B.klik('ui'); kembaliDariCatatan = 'skrinUtama'; ke('skrinCatatan'); });
  $('btnKeTetapan').addEventListener('click', () => { B.init(); B.klik('ui'); ke('skrinTetapan'); });
  $('btnKeTentang').addEventListener('click', () => { B.init(); B.klik('ui'); ke('skrinTentang'); });

  // ---------- seni kad kempen (SVG asli) ----------
  function seniKempen(id) {
    const langit = {
      melaka: ['#2b1a10', '#c47a3a'], perak: ['#1e2a1c', '#7c8a5a'], pd2: ['#1b1e1c', '#6a6e66'],
      darurat: ['#05080f', '#3a2014'], konfrontasi: ['#08130f', '#2f5d50'], daulat: ['#0f1a22', '#5d7a8a']
    }[id] || ['#111', '#333'];
    const latar = '<defs><linearGradient id="l' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + langit[0] + '"/><stop offset="1" stop-color="' + langit[1] + '"/></linearGradient></defs><rect width="300" height="150" fill="url(#l' + id + ')"/>';
    const bentuk = {
      melaka: '<circle cx="230" cy="50" r="22" fill="#ffd58a" opacity=".8"/><path d="M0 120 L300 120 L300 150 L0 150Z" fill="#1d1410"/><path d="M40 118 q50 -8 100 0 l-12 10 h-76z" fill="#140d08"/><rect x="88" y="62" width="4" height="56" fill="#140d08"/><path d="M92 64 q30 20 0 46z" fill="#e8dcc0" opacity=".75"/><path d="M180 120 l10 -30 l30 0 l10 30z" fill="#140d08"/><rect x="200" y="70" width="12" height="22" fill="#140d08"/>',
      perak: '<path d="M0 110 Q75 90 150 108 T300 104 L300 150 L0 150Z" fill="#162013"/><g fill="#0e150c"><rect x="80" y="70" width="70" height="40"/><path d="M76 70 l39 -22 l39 22z"/><rect x="60" y="60" width="6" height="50"/><rect x="164" y="60" width="6" height="50"/></g><path d="M0 128 L300 128 L300 150 L0 150Z" fill="#2a3a3a" opacity=".6"/>',
      pd2: '<g fill="#101310"><rect x="20" y="90" width="6" height="40"/><rect x="60" y="85" width="6" height="45"/><rect x="100" y="92" width="6" height="38"/></g><path d="M150 118 h90 l10 -14 h-30 v-10 h-40 v10 h-30z" fill="#0d100d"/><rect x="200" y="100" width="70" height="3" fill="#0d100d"/><path d="M0 128 L300 128 L300 150 L0 150Z" fill="#0c0e0c"/>',
      darurat: '<circle cx="240" cy="40" r="14" fill="#eef2ff" opacity=".9"/><circle cx="120" cy="110" r="70" fill="#e2622b" opacity=".35"/><g fill="#080a08"><rect x="70" y="82" width="100" height="6"/><rect x="74" y="88" width="4" height="24"/><rect x="160" y="88" width="4" height="24"/><rect x="74" y="56" width="92" height="28"/><path d="M66 58 l54 -22 l54 22z"/></g><g fill="#ffb867"><rect x="86" y="64" width="10" height="9"/><rect x="108" y="64" width="10" height="9"/><rect x="130" y="64" width="10" height="9"/></g><path d="M0 118 L300 118 L300 150 L0 150Z" fill="#06080a"/><rect x="80" y="124" width="80" height="2" fill="#ff9a4a" opacity=".6"/>',
      konfrontasi: '<path d="M0 100 Q60 60 120 96 Q180 50 240 92 Q270 76 300 90 L300 150 L0 150Z" fill="#0b1a14"/><g fill="#06100b"><path d="M120 96 l40 -26 l40 26z"/><rect x="134" y="96" width="52" height="16"/></g><g stroke="#e8dcc0" stroke-width="1" opacity=".4"><path d="M100 120 h120"/></g>',
      daulat: '<g fill="#0b1418"><path d="M30 120 q10 -40 2 -60 M30 70 q-20 -10 -30 0 M30 70 q20 -14 34 -4 M30 70 q-10 -20 -24 -22 M30 70 q14 -22 30 -18"/></g><g stroke="#0b1418" stroke-width="3" fill="none"><path d="M60 120 q6 -30 0 -50"/><path d="M60 72 q-18 -8 -28 2 M60 72 q18 -12 32 -2 M60 72 q-6 -18 -20 -20 M60 72 q12 -18 28 -14"/></g><g fill="#0b1418"><rect x="160" y="96" width="90" height="22"/><path d="M156 96 l49 -18 l49 18z"/><rect x="170" y="118" width="3" height="20"/><rect x="240" y="118" width="3" height="20"/></g><path d="M0 130 L300 130 L300 150 L0 150Z" fill="#132228"/>'
    }[id] || '';
    return '<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + latar + bentuk + '</svg>';
  }

  function lukisKempen() {
    const el = $('garisMasa');
    el.innerHTML = S.kempen.map(k => {
      const selesai = k.sedia && k.misi && k.misi.every(m => data.selesai.includes(m.id));
      const lencana = k.sedia ? (selesai ? 'Selesai · main semula' : 'Boleh dimainkan') : 'Akan datang';
      return '<button class="kadKempen' + (k.sedia ? ' sedia' : '') + '" data-id="' + k.id + '"' + (k.sedia ? '' : ' aria-disabled="true"') + '>' +
        '<div class="seni">' + seniKempen(k.id) + '<div class="zaman">' + k.zaman + '</div></div>' +
        '<div class="teks"><span class="lencana">' + lencana + '</span><h3>' + k.tajuk + '</h3><p>' + k.ringkas + '</p></div></button>';
    }).join('');
    el.querySelectorAll('.kadKempen').forEach(b => b.addEventListener('click', () => {
      B.klik('ui');
      const k = S.kempen.find(x => x.id === b.dataset.id);
      if (!k.sedia) { notisMenu(k.tajuk + ' akan datang dalam kemas kini seterusnya.'); return; }
      bukaMisi(k);
    }));
  }
  function notisMenu(teks) {
    let n = document.getElementById('notisMenu');
    if (!n) { n = document.createElement('div'); n.id = 'notisMenu'; n.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:50;background:rgba(14,20,16,.95);border:1px solid var(--garis);padding:10px 16px;border-radius:3px;max-width:86vw;text-align:center'; document.body.appendChild(n); }
    n.textContent = teks; n.style.display = 'block'; clearTimeout(n._t); n._t = setTimeout(() => n.style.display = 'none', 2600);
  }
  $('garisKiri').addEventListener('click', () => $('garisMasa').scrollBy({ left: -320, behavior: 'smooth' }));
  $('garisKanan').addEventListener('click', () => $('garisMasa').scrollBy({ left: 320, behavior: 'smooth' }));
  document.addEventListener('keydown', (e) => {
    if (skrinSemasa !== 'skrinKempen') return;
    if (e.key === 'ArrowLeft') $('garisMasa').scrollBy({ left: -320, behavior: 'smooth' });
    if (e.key === 'ArrowRight') $('garisMasa').scrollBy({ left: 320, behavior: 'smooth' });
  });

  // ---------- misi ----------
  let pilihan = { mod: 'tempur', kesukaran: 'biasa', misi: 'bukit-kepong', kempen: 'darurat' };
  // seni latar misi: poster utama untuk Bukit Kepong, seni kempen untuk yang lain
  function seniLatar() {
    return pilihan.misi === 'bukit-kepong' ? document.getElementById('poster').outerHTML.replace('id="poster"', '') : seniKempen(pilihan.kempen);
  }
  function pilihMisi(k, m) {
    pilihan.misi = m.id; pilihan.kempen = k.id;
    $('misiTajuk').textContent = m.tajuk;
    $('misiMeta').textContent = m.tarikh + ' · ' + m.tempat;
    $('misiRingkas').textContent = m.ringkas || '';
    $('misiNota').textContent = m.nota || '';
    $('barisKehormatan').hidden = !(S.misi[m.id] && S.misi[m.id].kehormatan);
    $('seniMisi').innerHTML = seniLatar();
    $('senaraiMisi').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.misi === m.id));
  }
  function bukaMisi(k) {
    $('misiKempen').textContent = k.tajuk + ' ' + k.zaman;
    const sm = $('senaraiMisi');
    sm.hidden = k.misi.length < 2;
    sm.innerHTML = k.misi.map((m, i) => '<button class="cip" data-misi="' + m.id + '" aria-pressed="' + (i === 0) + '">' + (i + 1) + '. ' + m.tajuk + '</button>').join('');
    sm.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { B.klik('ui'); pilihMisi(k, k.misi.find(m => m.id === b.dataset.misi)); }));
    pilihMisi(k, k.misi[0]);
    ke('skrinMisi');
  }
  $('pilihMod').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; B.klik('ui');
    pilihan.mod = b.dataset.mod;
    $('pilihMod').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('pilihanSukar').style.display = pilihan.mod === 'jelajah' ? 'none' : '';
  });
  $('pilihSukar').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; B.klik('ui');
    pilihan.kesukaran = b.dataset.sukar;
    $('pilihSukar').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
  });
  $('btnMulaMisi').addEventListener('click', () => {
    B.init(); B.klik('ui');
    cubaSkrinPenuh();
    if (pilihan.mod === 'jelajah') mulaPermainan();
    else naratif(S.misi[pilihan.misi].pembukaan, mulaPermainan, 'muram');
  });

  function cubaSkrinPenuh() {
    if (!sentuhan) return;
    try {
      const d = document.documentElement;
      const p = d.requestFullscreen ? d.requestFullscreen() : (d.webkitRequestFullscreen ? d.webkitRequestFullscreen() : null);
      if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {});
    } catch (e) {}
  }

  // ---------- naratif sinematik ----------
  let naratifSelepas = null, naratifHal = [], naratifI = 0, naratifMasa = null;
  function naratif(hal, selepas, muzik) {
    naratifHal = hal; naratifI = -1; naratifSelepas = selepas;
    $('naratifLatar').innerHTML = seniLatar();
    document.body.classList.add('naratif');
    ke('skrinNaratif');
    if (muzik) B.mulaMuzik(muzik);
    halSeterusnya();
  }
  function halSeterusnya() {
    clearTimeout(naratifMasa);
    naratifI++;
    const el = $('halNaratif');
    if (naratifI >= naratifHal.length) { tamatNaratif(); return; }
    el.classList.remove('nampak');
    naratifMasa = setTimeout(() => {
      const h = naratifHal[naratifI];
      el.querySelector('.tarikh').textContent = h.tarikh;
      el.querySelector('.teks').textContent = h.teks;
      el.classList.add('nampak');
      naratifMasa = setTimeout(halSeterusnya, Math.max(5200, h.teks.length * 70));
    }, naratifI === 0 ? 300 : 700);
  }
  function tamatNaratif() {
    clearTimeout(naratifMasa);
    document.body.classList.remove('naratif');
    const f = naratifSelepas; naratifSelepas = null;
    if (f) f();
  }
  $('skrinNaratif').addEventListener('click', (e) => { if (e.target.id === 'naratifLangkau') return; halSeterusnya(); });
  $('naratifLangkau').addEventListener('click', () => { B.klik('ui'); tamatNaratif(); });

  // ---------- permainan ----------
  function mulaPermainan() {
    B.hentiMuzik();
    document.querySelectorAll('.skrin').forEach(s => s.classList.remove('aktif'));
    document.body.classList.add('bermain');
    document.body.classList.toggle('jelajah', pilihan.mod === 'jelajah');
    $('notis').innerHTML = '';
    B.setVolume(data.kelantangan);
    if (window.Suara) { window.Suara.init(); window.Suara.setKelantangan(data.kelantangan); window.Suara.setHidup(data.suara); }
    const ok = P.mula({ misi: pilihan.misi, mod: pilihan.mod, kesukaran: pilihan.kesukaran, kualiti: data.kualiti, kepekaan: data.kepekaan, terbalikY: data.terbalikY, sentuhan }, {
      jeda: () => bukaJeda(),
      kalah: () => { document.querySelectorAll('.lapisan').forEach(l => l.classList.remove('aktif')); $('lapisKalah').classList.add('aktif'); try { document.exitPointerLock(); } catch (e) {} },
      tamat: (stat) => tamatMisi(stat),
      bukaCatatan: (id) => bukaCatatan(id, true),
      bacaCatatan: (id, tutup) => tunjukKertas(id, tutup),
      getar: (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} },
      ralat: (msg) => { keluarKeMenu(); notisMenu(msg); }
    });
    if (ok && !sentuhan) {
      $('klikMula').hidden = false; P.kunciTetikus();
      const pk = $('panduanKekunci'); pk.classList.add('nampak');
      clearTimeout(pk._t); pk._t = setTimeout(() => pk.classList.remove('nampak'), 15000);
    }
  }
  function bukaJeda() {
    if (!P.aktif()) return;
    P.jeda(true);
    lukisTetapan();
    $('lapisJeda').classList.add('aktif');
  }
  function sambung() {
    $('lapisJeda').classList.remove('aktif');
    P.jeda(false); P.kunciTetikus();
  }
  $('btnSambung').addEventListener('click', sambung);
  $('btnJedaCatatan').addEventListener('click', () => { kembaliDariCatatan = 'jeda'; $('lapisJeda').classList.remove('aktif'); document.body.classList.remove('bermain'); ke('skrinCatatan'); });
  $('btnJedaUlang').addEventListener('click', () => { $('lapisJeda').classList.remove('aktif'); P.jeda(false); P.ulang(); P.kunciTetikus(); });
  $('btnJedaKeluar').addEventListener('click', keluarKeMenu);
  $('btnKalahUlang').addEventListener('click', () => { $('lapisKalah').classList.remove('aktif'); P.ulang(); P.kunciTetikus(); });
  $('btnKalahKeluar').addEventListener('click', keluarKeMenu);
  function keluarKeMenu() {
    document.querySelectorAll('.lapisan').forEach(l => l.classList.remove('aktif'));
    P.henti(); document.body.classList.remove('bermain');
    ke('skrinUtama');
  }

  // ---------- senarai kehormatan ----------
  function lukisKehormatan(el) {
    const K = S.kehormatan;
    const esc = (t) => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const anggota = (l) => l.map(([pangkat, no, nama, nota]) => '<li><b>' + esc(nama) + '</b><span>' + esc(pangkat) + ' ' + esc(no) + '</span>' + (nota ? '<i>' + esc(nota) + '</i>' : '') + '</li>').join('');
    const lain = (l) => l.map(([nama, nota]) => '<li><b>' + esc(nama) + '</b>' + (nota ? '<span>' + esc(nota) + '</span>' : '') + '</li>').join('');
    el.innerHTML = '<div class="kehormatan">' +
      '<p class="pembuka">Mereka yang terkorban mempertahankan Balai Polis Bukit Kepong, 23 Februari 1950.</p>' +
      '<section><h3>Anggota polis</h3><ol>' + anggota(K.polis) + '</ol></section>' +
      '<section><h3>Polis Tambahan</h3><ol>' + anggota(K.tambahan) + '</ol></section>' +
      '<section><h3>Ahli keluarga dan orang awam</h3><ol>' + lain(K.keluarga) + '</ol></section>' +
      '<section><h3>Yang terselamat</h3><ol>' + lain(K.terselamat) + '</ol></section>' +
      '<p class="notaSumber">' + esc(K.nota) + '</p></div>';
  }
  $('btnKeKehormatan').addEventListener('click', () => { B.klik('ui'); lukisKehormatan($('senaraiKehormatan')); ke('skrinKehormatan'); });

  // ---------- tamat misi ----------
  function tamatMisi(stat) {
    const jelajah = pilihan.mod === 'jelajah';
    const M = S.misi[pilihan.misi];
    if (!jelajah && !data.selesai.includes(pilihan.misi)) { data.selesai.push(pilihan.misi); simpan(); lukisKempen(); }
    setTimeout(() => {
      P.henti(); document.body.classList.remove('bermain');
      const tunjuk = () => {
        const m = Math.floor(stat.masa / 60), s = Math.round(stat.masa % 60);
        $('tamatTajuk').textContent = jelajah ? 'Jelajah selesai' : 'Misi selesai';
        $('tamatStat').innerHTML = (jelajah ? [
          [m + ':' + String(s).padStart(2, '0'), 'Masa menjelajah'],
          [stat.catatan + '', 'Catatan sejarah dibaca']
        ] : [
          [m + ':' + String(s).padStart(2, '0'), M.labelMasa || 'Masa bertahan'],
          [stat.tumpas + '', M.labelTumpas || 'Musuh ditumpaskan'],
          [stat.ketepatan + '%', 'Ketepatan tembakan'],
          [stat.catatan + '', 'Catatan sejarah dibuka']
        ]).map(([b, t]) => '<div><b>' + b + '</b><span>' + t + '</span></div>').join('');
        const fk = $('tamatFakta'); fk.innerHTML = '<h3>Apa yang berlaku sebenarnya</h3>';
        M.fakta.forEach(t => { const p = document.createElement('p'); p.textContent = t; fk.appendChild(p); });
        $('tamatDedikasi').textContent = M.dedikasi || '';
        $('tamatDedikasi').hidden = !M.dedikasi;
        if (M.kehormatan) lukisKehormatan($('tamatKehormatan')); else $('tamatKehormatan').innerHTML = '';
        ke('skrinTamat');
        B.mulaMuzik('muram');
      };
      if (jelajah) tunjuk(); else naratif(M.penutup, tunjuk, 'muram');
    }, jelajah ? 300 : 1500);
  }
  $('btnTamatCatatan').addEventListener('click', () => { B.klik('ui'); kembaliDariCatatan = 'skrinTamat'; ke('skrinCatatan'); });
  $('btnTamatUlang').addEventListener('click', () => { B.klik('ui'); B.hentiMuzik(); ke('skrinMisi'); });
  $('btnTamatMenu').addEventListener('click', () => { B.klik('ui'); B.hentiMuzik(); ke('skrinUtama'); });

  // ---------- catatan sejarah ----------
  let kembaliDariCatatan = 'skrinUtama';
  function bukaCatatan(id, notis) {
    const c = S.catatan.find(x => x.id === id); if (!c) return;
    const baru = !data.catatan.includes(id);
    if (baru) { data.catatan.push(id); simpan(); }
    if (notis && baru) {
      B.klik('catatan');
      const n = document.createElement('div'); n.className = 'notis';
      const sm = document.createElement('small'); sm.textContent = 'CATATAN SEJARAH BAHARU';
      n.appendChild(sm); n.appendChild(document.createTextNode(c.tajuk));
      $('notis').appendChild(n); setTimeout(() => n.remove(), 5200);
    }
  }
  function lukisCatatan() {
    const jumlah = S.catatan.length, dibuka = S.catatan.filter(c => data.catatan.includes(c.id)).length;
    $('catatanKiraan').textContent = dibuka + '/' + jumlah + ' dibuka';
    $('catatanBar').style.width = (dibuka / jumlah * 100) + '%';
    $('senaraiCatatan').innerHTML = S.kempen.filter(k => S.catatan.some(c => c.kempen === k.id)).map(k => '<h3 class="kumpulanCatatan">' + k.tajuk + ' <small>' + k.zaman + '</small></h3>' + S.catatan.filter(c => c.kempen === k.id).map(c => {
      const ada = data.catatan.includes(c.id);
      return '<button class="itemCatatan' + (ada ? '' : ' terkunci') + '" data-id="' + c.id + '"><small>' + c.kategori + '</small><b>' + (ada ? c.tajuk : 'Belum dibuka') + '</b><span style="font-size:14px;color:var(--kertas2)">' + (ada ? 'Ketik untuk membaca' : 'Mainkan misi atau mod jelajah untuk membuka catatan ini') + '</span></button>';
    }).join('')).join('');
    $('senaraiCatatan').querySelectorAll('.itemCatatan').forEach(b => b.addEventListener('click', () => {
      if (!data.catatan.includes(b.dataset.id)) return;
      B.klik('ui'); tunjukKertas(b.dataset.id);
    }));
  }
  $('catatanBalik').addEventListener('click', () => {
    B.klik('ui');
    if (kembaliDariCatatan === 'jeda' && P.aktif()) {
      document.querySelectorAll('.skrin').forEach(s => s.classList.remove('aktif'));
      document.body.classList.add('bermain'); $('lapisJeda').classList.add('aktif');
    } else ke(kembaliDariCatatan === 'jeda' ? 'skrinUtama' : kembaliDariCatatan);
  });
  function tunjukKertas(id, tutup) {
    const c = S.catatan.find(x => x.id === id); if (!c) return;
    const k = $('kertasCatatan');
    k.innerHTML = '';
    const tambah = (tag, teks, kelas) => { const e = document.createElement(tag); e.textContent = teks; if (kelas) e.className = kelas; k.appendChild(e); return e; };
    tambah('small', 'CATATAN SEJARAH · ' + c.kategori.toUpperCase());
    tambah('h3', c.tajuk);
    c.teks.forEach(p => tambah('p', p));
    tambah('div', 'Sumber: ' + c.sumber.join('; '), 'sumber');
    const b = tambah('button', tutup ? 'Teruskan menjelajah' : 'Tutup', 'btn');
    b.addEventListener('click', () => {
      B.klik('ui'); $('lapisCatatan').classList.remove('aktif');
      if (tutup) { tutup(); P.kunciTetikus(); }
    });
    $('lapisCatatan').classList.add('aktif');
    if (tutup) B.klik('catatan');
    setTimeout(() => b.focus(), 50);
  }

  // ---------- tetapan ----------
  function lukisTetapan() {
    $('pilihKualiti').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === data.kualiti));
    ['', 'J'].forEach(sfx => {
      $('kepekaan' + sfx).value = data.kepekaan; $('kepekaanNilai' + sfx).textContent = Number(data.kepekaan).toFixed(1);
      $('kelantangan' + sfx).value = data.kelantangan; $('bunyiNilai' + sfx).textContent = Math.round(data.kelantangan * 100);
      $('terbalikY' + sfx).setAttribute('aria-pressed', !!data.terbalikY);
      $('suaraWatak' + sfx).setAttribute('aria-pressed', !!data.suara);
      $('suaraWatak' + sfx).textContent = (sfx ? 'Suara watak: ' : '') + (data.suara ? 'Hidup' : 'Mati');
    });
    const penuh = !!(document.fullscreenElement || document.webkitFullscreenElement);
    document.querySelectorAll('.btnSkrinPenuh').forEach(b => b.textContent = penuh ? 'Keluar skrin penuh' : 'Skrin penuh');
  }
  function togolSkrinPenuh() {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); }
      else { const d = document.documentElement; const p = (d.requestFullscreen || d.webkitRequestFullscreen).call(d); if (p && p.catch) p.catch(() => notisMenu('Pelayar ini tidak membenarkan skrin penuh di sini. Cuba tekan F11.')); }
    } catch (e) { notisMenu('Pelayar ini tidak membenarkan skrin penuh di sini. Cuba tekan F11.'); }
  }
  document.addEventListener('fullscreenchange', lukisTetapan);
  document.querySelectorAll('.btnSkrinPenuh').forEach(b => b.addEventListener('click', () => { B.klik('ui'); togolSkrinPenuh(); }));
  ['', 'J'].forEach(sfx => {
    $('kepekaan' + sfx).addEventListener('input', (e) => { data.kepekaan = Number(e.target.value); simpan(); P.setTetapan({ kepekaan: data.kepekaan }); lukisTetapan(); });
    $('kelantangan' + sfx).addEventListener('input', (e) => { data.kelantangan = Number(e.target.value); B.init(); B.setVolume(data.kelantangan); if (window.Suara) window.Suara.setKelantangan(data.kelantangan); simpan(); lukisTetapan(); });
    $('kelantangan' + sfx).addEventListener('change', () => B.klik('ui')); // contoh bunyi, kerana suasana senyap semasa jeda
    $('suaraWatak' + sfx).addEventListener('click', () => { data.suara = !data.suara; simpan(); if (window.Suara) { window.Suara.init(); window.Suara.setHidup(data.suara); if (data.suara) window.Suara.cakap('Pencerita', 'Suara watak dihidupkan.'); } lukisTetapan(); B.klik('ui'); });
    $('terbalikY' + sfx).addEventListener('click', () => { data.terbalikY = !data.terbalikY; simpan(); P.setTetapan({ terbalikY: data.terbalikY }); lukisTetapan(); B.klik('ui'); });
  });
  if (window.Suara) { window.Suara.init(); window.Suara.dengar(l => document.querySelectorAll('.labelSuara').forEach(e => e.textContent = l)); }
  $('pilihKualiti').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; data.kualiti = b.dataset.k; simpan(); setKualitiBadan(); lukisTetapan(); B.klik('ui'); });
  $('btnPadamKemajuan').addEventListener('click', () => {
    const b = $('btnPadamKemajuan');
    if (!b.dataset.sah) { b.dataset.sah = '1'; b.textContent = 'Tekan sekali lagi untuk sahkan'; setTimeout(() => { b.dataset.sah = ''; b.textContent = 'Padam kemajuan dan catatan'; }, 3000); return; }
    data.catatan = []; data.selesai = []; simpan(); b.dataset.sah = ''; b.textContent = 'Kemajuan dipadam'; lukisKempen();
  });

  // butang kembali Android (Capacitor)
  try {
    const App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (App) App.addListener('backButton', () => {
      if ($('lapisCatatan').classList.contains('aktif')) { $('lapisCatatan').querySelector('button').click(); return; }
      if (P.aktif()) { if (P.sedangJeda()) sambung(); else P.mintaJeda(); return; }
      if (skrinSemasa === 'skrinUtama') { App.exitApp(); return; }
      const balik = document.querySelector('#' + skrinSemasa + ' .balik'); if (balik) balik.click(); else ke('skrinUtama');
    });
  } catch (e) {}

  lukisKempen(); lukisTetapan();
}
