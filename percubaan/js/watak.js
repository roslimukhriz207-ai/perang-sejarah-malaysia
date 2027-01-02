// Siapa memakai apa, dan senjata mana yang dipegang, dalam setiap misi. Hanya senarai: tiada kod enjin di sini.
// Sumbernya dalam docs/rujukan/lima-kempen.md dan docs/rujukan/bukit-kepong.md. Tukar di sini jika sumber yang lebih baik ditemui.
//
// rakan:   nama yang diberikan oleh misi -> orang, mengikut turutan mereka dibina
// jenis:   jenis watak tanpa nama -> orang (keluarga, penunggang gajah)
// musuh:   jenis watak -> { kumpulan, bilangan disediakan sebelum bermula, rupa(n) }. Dua jenis boleh berkongsi satu senarai.
// perahu:  orang yang duduk di dalam perahu, { bilangan perahu, rupa(perahu, tempat) }
// pemain:  { tangan, senjata: { nama dalam enjin: fail } }
// letak:   benda di dalam peta yang digantikan dengan senjata sebenar, { nama dalam G: fail }
// aset:    fail lain yang diperlukan oleh misi itu sahaja

const ke = (senarai, n) => senarai[n % senarai.length];

// ---------- Bukit Kepong 1950 ----------
const POLIS = ['songkok', 'lencana', 'baju', 'seluar', 'tali_pinggang', 'kantung_peluru', 'stoking', 'pembalut', 'but'];
const TAMBAHAN = ['beret', 'baju', 'seluar_panjang', 'tali_pinggang', 'but'];
const LARAS = ['baju', 'seluar', 'pembalut', 'kasut_kanvas'], KAMPUNG = ['baju_kampung', 'seluar_kampung', 'kasut_kanvas'];
const RAIFEL = 'raifel-no4';
const polis = (wajah, lebih) => ({ kumpulan: 'polis', wajah, pakaian: POLIS, senjata: RAIFEL, ...lebih });

// Wajah berselang Melayu dan Cina. Setiap penyerang ketiga berpakaian kampung, setiap yang ketiga membawa Sten dan seorang dalam lapan membawa Bren,
// tetapi kiraannya berasingan, jadi tiada wajah atau kaum yang terikat pada satu jenis pakaian, penutup kepala atau senjata.
const GILIR = 'acbd', RUPA = 16;
const BERBAJU_KAMPUNG = [2, 5, 8, 11, 14], TANPA_TOPI = [3, 10, 13], BERSTEN = [1, 4, 7, 11, 14], BERBREN = [6, 13];
const pengganas = {
  kumpulan: 'penyerang', bilangan: 24, senjata: [RAIFEL, 'sten', 'bren'], tepi: true, setara: (wajah) => /[cd]$/.test(wajah),
  rupa(n) {
    const i = n % RUPA;
    const pakaian = BERBAJU_KAMPUNG.includes(i) ? [...KAMPUNG, 'ikat_kepala'] : [...LARAS, ...(TANPA_TOPI.includes(i) ? [] : ['topi_bintang']), i % 8 < 4 ? 'tali_dada' : 'beg'];
    return { wajah: 'penyerang_' + GILIR[i % 4], pakaian, senjata: BERSTEN.includes(i) ? 'sten' : BERBREN.includes(i) ? 'bren' : RAIFEL };
  }
};

// ---------- Kalabakan 1963 ----------
const ASKAR = ['topi_rimba', 'baju', 'seluar', 'kelengkapan', 'but'];
const askar = (wajah, lebih) => ({ kumpulan: 'askar', wajah, pakaian: ASKAR, senjata: 'slr', ...lebih });
const BIASA = ['baju', 'seluar', 'kasut_kanvas'];
// Pakaian gelap biasa tanpa corak dan tanpa lencana. Wajah d ialah Pengawal Kampung dalam misi ini, jadi dia tidak muncul sebagai penyerang.
const penceroboh1963 = {
  kumpulan: 'penceroboh', bilangan: 24, senjata: [RAIFEL, 'sten', 'bren'],
  rupa(n) {
    const i = n % RUPA;
    return {
      wajah: 'penceroboh_' + ke('abc', i), senjata: [2, 7, 12].includes(i) ? 'sten' : i === 9 ? 'bren' : RAIFEL,
      pakaian: [...BIASA, ...ke([['topi_rimba'], ['ikat_kepala'], [], ['topi_rimba'], []], i), ...ke([['tali_dada'], ['beg'], [], ['tali_dada']], i)],
      warna: { baju: ke(['#4b5038', '#3f4540', '#54503f', '#3b4234', '#474a50', '#5a5748', '#40463a'], i), seluar: ke(['#3e3c33', '#454838', '#33363a'], i) }
    };
  }
};

// ---------- Bukit Chandu 1942 ----------
const REJIMEN = ['baju', 'seluar', 'tali_pinggang', 'kantung_peluru', 'stoking', 'pembalut', 'but'];
const rejimen = (wajah, topi, lebih) => ({ kumpulan: 'rejimen', wajah, pakaian: [topi, ...REJIMEN], senjata: 'smle', ...lebih });
const JEPUN = ['baju', 'seluar', 'pembalut', 'but', 'tali_pinggang', 'kantung_peluru'];
const jepun = {
  kumpulan: 'jepun', bilangan: 24, senjata: ['arisaka'],
  rupa: (n) => ({ wajah: 'jepun_' + ke(GILIR, n), senjata: 'arisaka', pakaian: ['topi_jaring', ...JEPUN], warna: { baju: ke(['#a4976b', '#9a8f68', '#aa9a6c'], n), seluar: ke(['#7b7048', '#736a47'], n) } })
};
// Mereka menyamar sebagai askar India: serban khaki dan pakaian khaki sahaja.
const jepunSamar = {
  kumpulan: 'jepun', bilangan: 22, senjata: ['arisaka'],
  rupa: (n) => ({ wajah: 'jepun_' + ke(GILIR, n), senjata: 'arisaka', pakaian: ['serban', ...JEPUN], warna: { baju: ke(['#a8956a', '#a08e66'], n), seluar: '#a08e66' } })
};

// ---------- Pasir Salak 1875 ----------
const PERAK = ['ikat_kepala', 'baju', 'seluar', 'samping', 'keris'], PERAK_DADA = ['ikat_kepala', 'seluar', 'samping', 'keris'];
const pahlawan = (wajah, senjata, pakaian = PERAK, lebih) => ({ kumpulan: 'pahlawan', wajah, pakaian, senjata, ...lebih });
const BRITISH = ['jaket', 'seluar', 'tali_pinggang', 'kantung_peluru', 'but'];
// Askar British dan beberapa orang Sikh bersama-sama. Kelasi hanya di dalam perahu.
const british = {
  kumpulan: 'british', bilangan: 24, senjata: ['martini'],
  rupa(n) {
    const sikh = n % 8 === 3 ? 'sikh_a' : n % 8 === 6 ? 'sikh_b' : null;
    return { wajah: sikh || 'british_' + ke(GILIR, n), senjata: 'martini', pakaian: [sikh ? 'serban' : 'topi_matahari', ...BRITISH] };
  }
};

// ---------- Op Daulat 2013 ----------
const ATM = ['topi_keluli', 'baju', 'seluar', 'ves', 'but'];
const atm = (wajah) => ({ kumpulan: 'atm', wajah, pakaian: ATM, senjata: 'm4' });
// Pakaian gelap dan hijau zaitun tanpa corak. Sesetengahnya menutup muka. Tiada bendera atau nama kumpulan.
const pencerobohSulu = {
  kumpulan: 'penceroboh', bilangan: 24, senjata: ['m16', 'slr'],
  rupa(n) {
    const i = n % RUPA;
    return {
      wajah: 'penceroboh_' + ke(GILIR, i), senjata: [3, 6, 10, 13].includes(i) ? 'slr' : 'm16',
      pakaian: [...BIASA, ...ke([['penutup_muka'], ['topi_rimba'], [], ['ikat_kepala'], ['topi_rimba']], i), ...ke([['tali_dada'], ['beg'], ['tali_dada']], i)],
      warna: { baju: ke(['#4d5238', '#35373a', '#56583f', '#3c3f33', '#4a463c'], i), seluar: ke(['#3a3b34', '#4a4c38', '#2f3134'], i) }
    };
  }
};

// ---------- Melaka 1511 ----------
const MELAKA = ['ikat_kepala', 'baju', 'seluar', 'samping', 'keris'], MELAKA_DADA = ['ikat_kepala', 'seluar', 'samping', 'keris'];
const PORTUGIS = ['jaket', 'seluar', 'stoking', 'but'], JAKET = ['#6d3a31', '#6b5a44', '#4b5668', '#74503a', '#5b3b36'];
const portugis = {
  kumpulan: 'portugis', bilangan: 24, senjata: ['istinggar', 'busur_silang'],
  rupa: (n) => ({
    wajah: 'portugis_' + ke(GILIR, n), senjata: n % 3 === 1 ? 'busur_silang' : 'istinggar',
    pakaian: [...PORTUGIS, 'tali_pedang', n % 5 === 2 ? 'topi_kain' : 'topi_besi', ...(n % 2 ? [] : ['baju_besi'])], warna: { jaket: ke(JAKET, n), seluar: ke(['#4c463b', '#5a4a3a', '#3f4450'], n) }
  })
};
const tombak = {
  kumpulan: 'portugis', bilangan: 16, senjata: ['tombak'],
  rupa: (n) => ({ wajah: 'portugis_' + ke('dbca', n), senjata: 'tombak', pakaian: [...PORTUGIS, 'tali_pedang', 'topi_besi', ...(n % 4 === 3 ? [] : ['baju_besi'])], warna: { jaket: ke(JAKET, n + 2), seluar: ke(['#3f4450', '#4c463b', '#5a4a3a'], n) } })
};

export const WATAK = {
  'bukit-kepong': {
    rakan: {
      'Sarjan Jamil': [polis('jamil', { pakaian: [...POLIS, 'pangkat_3'] })], 'Koperal Mohd Yassin': [polis('yassin', { pakaian: [...POLIS, 'pangkat_2'] })],
      Konstabel: [polis('konstabel_a'), polis('konstabel_b', { topi: false })], // dikejutkan oleh serangan, tidak sempat memakai songkok
      'Polis Tambahan': ['tambahan_a', 'tambahan_b'].map((wajah) => ({ kumpulan: 'tambahan', wajah, pakaian: TAMBAHAN, senjata: RAIFEL })),
      'Isteri anggota polis': [{ kumpulan: 'wanita', wajah: 'isteri', pakaian: ['kebaya', 'sarung_b'], warnaBaju: '#4a6f7c', senjata: RAIFEL }] // biru: kain berwarna krim kelihatan seperti kulit dalam cahaya api
    },
    jenis: {
      wanita: [{ kumpulan: 'wanita', wajah: 'ibu', pakaian: ['baju_kurung', 'sarung', 'selendang'], senjata: null }],
      budak: [{ kumpulan: 'budak_l', wajah: 'budak_l', pakaian: ['baju', 'seluar_pendek'], senjata: null }, { kumpulan: 'budak_p', wajah: 'budak_p', pakaian: ['gaun'], senjata: null }],
      kampung: [{ kumpulan: 'kampung', wajah: 'kampung_a', pakaian: ['songkok', 'baju_melayu', 'sarung'], senjata: null }, { kumpulan: 'kampung', wajah: 'kampung_b', pakaian: ['baju_melayu', 'seluar'], senjata: null }]
    },
    musuh: { pengganas },
    pemain: { tangan: 'tangan', senjata: { raifel: RAIFEL, sten: 'sten' } }
  },
  kalabakan: {
    rakan: {
      Sarjan: [askar('askar_a')], Askar: [askar('askar_b'), askar('askar_c', { senjata: 'bren' }), askar('askar_d')], Polis: [polis('konstabel_a')],
      'Pengawal Kampung': [{ kumpulan: 'penceroboh', wajah: 'penceroboh_d', pakaian: [...BIASA, 'lilit_lengan'], senjata: RAIFEL, warna: { baju: '#8d8a78', seluar: '#4d4a42' } }]
    },
    musuh: { penceroboh1963 },
    pemain: { tangan: 'tangan_askar', senjata: { slr: 'slr', bren: 'bren' } },
    letak: { brenModel: 'bren' }
  },
  'bukit-chandu': {
    rakan: {
      'Leftenan Adnan': [rejimen('adnan', 'topi_keluli')],
      'Askar Melayu': [rejimen('rejimen_a', 'topi_keluli'), rejimen('rejimen_b', 'topi_keluli', { senjata: 'lewis' }), rejimen('rejimen_c', 'songkok'), rejimen('rejimen_d', 'topi_keluli'), rejimen('rejimen_a', 'songkok')]
    },
    musuh: { jepunSamar, jepun },
    pemain: { tangan: 'tangan_rejimen', senjata: { raifel: 'smle', bren: 'bren' } },
    letak: { brenModel: 'bren' }
  },
  'pasir-salak': {
    rakan: {
      'Dato\u2019 Maharaja Lela': [pahlawan('maharaja', 'lantak', ['tengkolok', 'baju_besar', 'seluar', 'samping_besar', 'keris'])],
      'Pahlawan Perak': [pahlawan('pahlawan_a', 'lantak'), pahlawan('pahlawan_b', 'lembing', PERAK_DADA), pahlawan('pahlawan_c', 'lantak', PERAK, { warna: { baju: '#4a3a30' } }), pahlawan('pahlawan_d', 'lantak', PERAK_DADA),
        pahlawan('pahlawan_b', 'lantak', PERAK, { warna: { baju: '#3b4450' } }), pahlawan('pahlawan_a', 'lembing', PERAK_DADA)]
    },
    musuh: { british, british2: british },
    perahu: { bilangan: 3, orang: 4, rupa: (b, k) => ({ kumpulan: 'british', wajah: 'british_' + ke('bdca', b + k), pakaian: [k < 3 ? 'topi_jerami' : 'topi_matahari', 'jaket', 'seluar', 'but'], senjata: null, tetap: k < 3 ? 'duduk_dayung' : 'duduk_diam' }) },
    pemain: { tangan: 'tangan_lama', senjata: { senapang: 'lantak', snider: 'snider' } },
    letak: { sniderModel: 'snider' }
  },
  'fajar-pesisir': {
    rakan: {
      'Komander Platun': [atm('atm_a')], Askar: [atm('atm_b'), atm('atm_c')],
      'Komando Polis': [{ kumpulan: 'atm', wajah: 'atm_d', pakaian: ['topi_polis', 'baju_polis', 'seluar_polis', 'ves', 'tanda_polis', 'but'], senjata: 'm4' }]
    },
    musuh: { pencerobohSulu },
    pemain: { tangan: 'tangan_atm', senjata: { m4: 'm4', gpmg: 'gpmg' } }
  },
  'melaka-1511': {
    rakan: {
      Hulubalang: [pahlawan('pahlawan_c', 'lembing', ['tengkolok', 'baju', 'seluar', 'samping_besar', 'keris'], { warna: { baju: '#4c3029' } })],
      'Penembak istinggar': [pahlawan('pahlawan_a', 'istinggar', MELAKA), pahlawan('pahlawan_b', 'istinggar', MELAKA_DADA)],
      Pemanah: [pahlawan('pahlawan_d', 'busur', MELAKA_DADA), pahlawan('pahlawan_b', 'busur', MELAKA, { warna: { baju: '#3e4a3c' } })],
      'Penembak Gujerat': [pahlawan('gujerat', 'istinggar', ['serban', 'jubah', 'seluar', 'ikat_pinggang'])]
    },
    jenis: { melaka: ['pahlawan_d', 'pahlawan_a', 'pahlawan_b'].map((wajah) => pahlawan(wajah, null, MELAKA_DADA.slice(0, 3), { tetap: 'duduk_diam' })) }, // penunggang gajah
    musuh: { portugis, portugis2: portugis, 'portugis:tombak': tombak },
    perahu: { bilangan: 3, orang: 4, rupa: (b, k) => ({ kumpulan: 'portugis', wajah: 'portugis_' + ke('bdca', b + k), pakaian: [...PORTUGIS, k < 3 ? 'topi_kain' : 'topi_besi'], warna: { jaket: ke(JAKET, b * 2 + k) }, senjata: null, tetap: k < 3 ? 'duduk_dayung' : 'duduk_diam' }) },
    pemain: { tangan: 'tangan_lama', senjata: { istinggar: 'istinggar', pemuras: 'meriam_tangan' } },
    letak: { pemurasModel: 'meriam_tangan' }
  }
};

// Semua fail orang, senjata dan tangan bagi satu misi, tanpa ulangan.
export function failWatak(id) {
  const { rakan, jenis = {}, musuh, perahu, pemain, letak = {} } = WATAK[id], orang = [...Object.values(rakan), ...Object.values(jenis)].flat();
  const kru = perahu ? [perahu.rupa(0, 0).kumpulan] : [];
  return [...new Set([...orang.flatMap((o) => [o.kumpulan, o.senjata]), ...kru, ...Object.values(musuh).flatMap((m) => [m.kumpulan, ...m.senjata]), pemain.tangan, ...Object.values(pemain.senjata), ...Object.values(letak)].filter(Boolean))];
}
