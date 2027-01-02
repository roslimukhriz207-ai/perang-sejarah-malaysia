"""Resipi orang dalam misi Bukit Kepong; orang lima kempen lain ada dalam resipi_kempen.py. Semua wajah rekaan dan tidak meniru sesiapa.

Setiap kumpulan ialah satu fail model. Orang dalam kumpulan yang sama berkongsi badan di bawah leher, jadi pakaian mereka sama saiz.
Nilai umur MakeHuman: 0.1875 = 10 tahun, 0.5 = 25 tahun, 1.0 = 90 tahun.
"""
import badan

MELAYU = dict(asian=0.70, caucasian=0.13, african=0.17)
CINA = dict(asian=0.93, caucasian=0.07, african=0.0)


def _makro(umur, bangsa=MELAYU, jantina=1.0, otot=0.55, berat=0.45, tinggi=0.42, **lain):
    return dict(gender=jantina, age=umur, muscle=otot, weight=berat, height=tinggi, race=dict(bangsa), **lain)


def _wajah(makro, sasaran, rambut='short04', kening='eyebrow006', kulit='young_asian_male', nada=(1, 1, 1), janggut=1.0, tebal=1.0):
    """rambut: gaya dalam badan.RAMBUT. nada: pendaraban warna kulit (linear) berbanding konstabel yang sudah diluluskan. tebal: tebal kening."""
    return dict(makro=makro, sasaran=sasaran, rambut=rambut, kening=kening, kulit=kulit, nada=nada, janggut=janggut, tebal=tebal)


SERAGAM = badan.RESIPI['makro']

KUMPULAN = {
    'polis': {
        'konstabel_a': _wajah(SERAGAM, badan.RESIPI['sasaran']),
        # 28 tahun, rahang kukuh, muka agak empat segi
        'jamil': _wajah(dict(SERAGAM, age=0.52, muscle=0.70, weight=0.42), {
            'head/head-square': 0.60, 'head/head-scale-horiz-incr': 0.30, 'chin/chin-width-incr': 0.45, 'chin/chin-bones-incr': 0.30,
            'chin/chin-height-incr': 0.15, 'nose/nose-width2-incr': 0.60, 'nose/nose-hump-incr': 0.45, 'nose/nose-scale-vert-incr': 0.35,
            'cheek/{s}-cheek-bones-incr': 0.70, 'eyes/{s}-eye-height2-decr': 0.50, 'eyes/{s}-eye-trans-in': 0.25, 'mouth/mouth-scale-horiz-incr': 0.60,
            'mouth/mouth-trans-down': 0.30, 'eyebrows/eyebrows-trans-down': 0.60,
        }, kening='eyebrow001', nada=(0.97, 0.96, 0.95), tebal=1.15),
        # kira-kira 35 tahun, muka lebih panjang dan pipi cengkung
        'yassin': _wajah(dict(SERAGAM, age=0.60, muscle=0.58, weight=0.33), {
            'head/head-rectangular': 0.80, 'head/head-scale-vert-incr': 0.45, 'head/head-scale-horiz-decr': 0.30, 'cheek/{s}-cheek-volume-decr': 0.80,
            'nose/nose-scale-vert-incr': 0.60, 'nose/nose-point-down': 0.15, 'nose/nose-scale-depth-incr': 0.25, 'eyes/{s}-eye-bag-incr': 0.40,
            'eyes/{s}-eye-epicanthus-in': 0.30, 'eyes/{s}-eye-trans-in': 0.25, 'mouth/mouth-lowerlip-volume-decr': 0.40, 'mouth/mouth-laugh-lines-in': 0.25,
            'ears/{s}-ear-scale-incr': 0.40,
        }, kening='eyebrow010', kulit='middleage_asian_male', nada=(0.92, 0.90, 0.88)),
        # muda dan bermuka bulat
        'konstabel_b': _wajah(dict(SERAGAM, age=0.47, weight=0.56), {
            'head/head-round': 0.70, 'head/head-scale-horiz-incr': 0.25, 'head/head-scale-vert-decr': 0.15, 'cheek/{s}-cheek-volume-incr': 0.30,
            'nose/nose-scale-horiz-incr': 0.60, 'nose/nose-scale-vert-decr': 0.45, 'nose/nose-flaring-incr': 0.40, 'eyes/{s}-eye-scale-incr': 0.50,
            'eyes/{s}-eye-trans-out': 0.35, 'eyes/{s}-eye-epicanthus-in': 0.40, 'mouth/mouth-upperlip-volume-incr': 0.50, 'mouth/mouth-trans-up': 0.25,
            'chin/chin-height-decr': 0.40,
        }, kening='eyebrow012', nada=(1.06, 1.06, 1.06), janggut=0.5),
    },
    'tambahan': {
        'tambahan_a': _wajah(_makro(0.54, otot=0.55, berat=0.44), {
            'head/head-oval': 0.80, 'head/head-scale-horiz-decr': 0.30, 'nose/nose-width1-incr': 0.40, 'nose/nose-base-up': 0.40,
            'nose/nose-scale-vert-decr': 0.35, 'cheek/{s}-cheek-bones-incr': 0.70, 'eyes/{s}-eye-scale-incr': 0.40, 'eyes/{s}-eye-trans-out': 0.30,
            'eyes/{s}-eye-epicanthus-in': 0.30, 'chin/chin-triangle': 0.70, 'mouth/mouth-scale-horiz-incr': 0.40, 'mouth/mouth-trans-up': 0.25,
        }, kening='eyebrow001', nada=(0.90, 0.88, 0.86)),
        'tambahan_b': _wajah(_makro(0.63, otot=0.50, berat=0.56), {
            'head/head-square': 0.70, 'head/head-scale-horiz-incr': 0.35, 'head/head-fat-incr': 0.35, 'nose/nose-volume-incr': 0.60,
            'nose/nose-scale-horiz-incr': 0.50, 'nose/nose-scale-vert-incr': 0.30, 'eyes/{s}-eye-bag-incr': 0.60, 'eyes/{s}-eye-height2-decr': 0.40,
            'eyes/{s}-eye-trans-in': 0.20, 'mouth/mouth-laugh-lines-in': 0.30, 'mouth/mouth-trans-down': 0.35, 'neck/neck-double-incr': 0.30,
            'chin/chin-width-incr': 0.40,
        }, kening='eyebrow012', kulit='middleage_asian_male', nada=(0.95, 0.93, 0.92)),
    },
    # a dan b Melayu, c dan d Cina. Julat umur, tinggi, air muka dan cerah kulit sama bagi kedua-duanya.
    'penyerang': {
        'penyerang_a': _wajah(_makro(0.50, berat=0.40), {
            'head/head-oval': 0.80, 'head/head-scale-horiz-decr': 0.15, 'cheek/{s}-cheek-bones-incr': 0.60, 'nose/nose-width2-incr': 0.50,
            'nose/nose-point-up': 0.20, 'nose/nose-scale-vert-decr': 0.35, 'eyes/{s}-eye-scale-incr': 0.50, 'eyes/{s}-eye-trans-out': 0.30,
            'eyes/{s}-eye-epicanthus-in': 0.30, 'mouth/mouth-lowerlip-volume-incr': 0.50, 'mouth/mouth-trans-up': 0.25, 'chin/chin-width-decr': 0.40,
        }, kening='eyebrow012', nada=(0.93, 0.92, 0.91), janggut=0.7),
        'penyerang_b': _wajah(_makro(0.61, berat=0.36), {
            'head/head-rectangular': 0.80, 'head/head-scale-vert-incr': 0.35, 'cheek/{s}-cheek-volume-decr': 0.60, 'nose/nose-hump-incr': 0.50,
            'nose/nose-scale-vert-incr': 0.45, 'nose/nose-scale-horiz-incr': 0.40, 'eyes/{s}-eye-bag-incr': 0.40, 'eyes/{s}-eye-trans-in': 0.25,
            'chin/chin-prominent-incr': 0.50, 'mouth/mouth-scale-horiz-incr': 0.45, 'mouth/mouth-trans-down': 0.30, 'ears/{s}-ear-wing-incr': 0.40,
        }, rambut='short01', kening='eyebrow010', kulit='middleage_asian_male', nada=(0.95, 0.93, 0.91)),
        'penyerang_c': _wajah(_makro(0.49, CINA, berat=0.41), {
            'head/head-round': 0.60, 'head/head-scale-horiz-incr': 0.35, 'head/head-scale-vert-decr': 0.15, 'cheek/{s}-cheek-bones-incr': 0.60,
            'nose/nose-scale-depth-decr': 0.30, 'nose/nose-scale-horiz-decr': 0.30, 'eyes/{s}-eye-epicanthus-in': 0.60, 'eyes/{s}-eye-trans-out': 0.20,
            'mouth/mouth-upperlip-volume-incr': 0.30, 'mouth/mouth-scale-horiz-decr': 0.30, 'chin/chin-height-incr': 0.15,
        }, kening='eyebrow001', nada=(0.95, 0.94, 0.92), janggut=0.6),
        'penyerang_d': _wajah(_makro(0.62, CINA, berat=0.37), {
            'head/head-diamond': 0.80, 'head/head-scale-horiz-decr': 0.35, 'head/head-scale-vert-incr': 0.25, 'cheek/{s}-cheek-volume-decr': 0.60,
            'cheek/{s}-cheek-bones-incr': 0.40, 'nose/nose-scale-vert-incr': 0.50, 'nose/nose-width3-decr': 0.30, 'eyes/{s}-eye-epicanthus-in': 0.40,
            'eyes/{s}-eye-bag-incr': 0.40, 'mouth/mouth-lowerlip-volume-decr': 0.30, 'mouth/mouth-trans-down': 0.30, 'forehead/forehead-scale-vert-incr': 0.40,
        }, rambut='short04', kening='eyebrow006', kulit='middleage_asian_male', nada=(0.95, 0.93, 0.91)),
    },
    'wanita': {
        'isteri': _wajah(_makro(0.51, jantina=0.0, otot=0.45), {
            'head/head-oval': 0.80, 'head/head-scale-horiz-decr': 0.20, 'cheek/{s}-cheek-bones-incr': 0.60, 'nose/nose-width2-incr': 0.30,
            'nose/nose-scale-vert-incr': 0.20, 'eyes/{s}-eye-scale-incr': 0.40, 'eyes/{s}-eye-epicanthus-in': 0.30, 'mouth/mouth-lowerlip-volume-incr': 0.30,
            'mouth/mouth-trans-down': 0.20,
        }, rambut='sanggul', kening='eyebrow006', kulit='young_asian_female', janggut=0.0, tebal=0.70),
        'ibu': _wajah(_makro(0.57, jantina=0.0, otot=0.40, berat=0.52), {
            'head/head-round': 0.80, 'head/head-scale-horiz-incr': 0.25, 'head/head-scale-vert-decr': 0.25, 'cheek/{s}-cheek-volume-incr': 0.25,
            'nose/nose-scale-horiz-incr': 0.50, 'nose/nose-scale-vert-decr': 0.30, 'nose/nose-point-up': 0.15, 'eyes/{s}-eye-trans-out': 0.30,
            'eyes/{s}-eye-epicanthus-in': 0.45, 'chin/chin-height-decr': 0.40, 'mouth/mouth-laugh-lines-in': 0.20, 'mouth/mouth-trans-up': 0.20,
        }, rambut='sanggul', kening='eyebrow001', kulit='middleage_asian_female', nada=(0.93, 0.92, 0.90), janggut=0.0, tebal=0.70),
    },
    # kanak-kanak: kepala sahaja dibina di sini. Badan mereka tidak pernah dilukis atau dieksport tanpa pakaian.
    'budak_l': {'budak_l': _wajah(_makro(0.165, jantina=0.6, otot=0.5, berat=0.45, tinggi=0.5), {
        'eyes/{s}-eye-epicanthus-in': 0.44, 'cheek/{s}-cheek-bones-incr': 0.33}, rambut='short02', kening='eyebrow006', nada=(0.95, 0.94, 0.92), janggut=0.0, tebal=0.60)},
    'budak_p': {'budak_p': _wajah(_makro(0.11, jantina=0.4, otot=0.5, berat=0.48, tinggi=0.5), {
        'eyes/{s}-eye-epicanthus-in': 0.44}, rambut='ekor', kening='eyebrow006', kulit='young_asian_female', nada=(1.0, 1.0, 0.98), janggut=0.0, tebal=0.55)},
    'kampung': {
        'kampung_a': _wajah(_makro(0.66, otot=0.48, berat=0.40), {
            'head/head-rectangular': 0.70, 'head/head-scale-vert-incr': 0.30, 'head/head-scale-horiz-decr': 0.20, 'cheek/{s}-cheek-volume-decr': 0.70,
            'nose/nose-volume-incr': 0.50, 'nose/nose-width2-incr': 0.50, 'nose/nose-scale-vert-incr': 0.40, 'eyes/{s}-eye-bag-incr': 0.70,
            'eyes/{s}-eye-trans-in': 0.15, 'mouth/mouth-laugh-lines-in': 0.35, 'mouth/mouth-trans-down': 0.30, 'ears/{s}-ear-scale-incr': 0.60,
        }, kening='eyebrow012', kulit='middleage_asian_male', nada=(0.86, 0.84, 0.82)),
        'kampung_b': _wajah(_makro(0.50, otot=0.52, berat=0.46), {
            'head/head-oval': 0.60, 'head/head-scale-horiz-incr': 0.25, 'cheek/{s}-cheek-bones-incr': 0.70, 'nose/nose-flaring-incr': 0.50,
            'nose/nose-scale-vert-decr': 0.30, 'eyes/{s}-eye-scale-incr': 0.45, 'eyes/{s}-eye-epicanthus-in': 0.30, 'eyes/{s}-eye-trans-out': 0.25,
            'mouth/mouth-scale-horiz-incr': 0.50, 'mouth/mouth-trans-up': 0.20, 'chin/chin-width-incr': 0.45,
        }, kening='eyebrow010', nada=(0.92, 0.90, 0.88), janggut=0.6),
    },
}

# Badan yang dikongsi di bawah leher. Kepala bertopi mengikut bentuk tempurung badan ini supaya semua topi muat.
TUBUH = {
    'polis': dict(makro=SERAGAM, sasaran=badan.RESIPI['sasaran'], topi=True),
    'tambahan': dict(makro=_makro(0.57, berat=0.48), sasaran={}, topi=True),
    'penyerang': dict(makro=_makro(0.55, berat=0.40), sasaran={}, topi=True),
    'wanita': dict(makro=_makro(0.54, jantina=0.0, otot=0.45), sasaran={}, topi=False),
    'budak_l': dict(makro=KUMPULAN['budak_l']['budak_l']['makro'], sasaran={}, topi=False),
    'budak_p': dict(makro=KUMPULAN['budak_p']['budak_p']['makro'], sasaran={}, topi=False),
    'kampung': dict(makro=_makro(0.58, berat=0.43), sasaran={}, topi=True),
}

# Kulit yang kelihatan di bawah leher, diukur pada badan konstabel ('asas'). lengan: mula dari sini (0 bahu, 1 siku, 2 pergelangan).
# kaki: (bawah, atas) atau None. leher: bukaan kolar bermula di ketinggian ini. Kawasan lain dibuang sebelum disimpan.
KULIT = {
    'polis': dict(lengan=0.72, kaki=(0.412, 0.536), leher=1.290),
    'tambahan': dict(lengan=0.72, kaki=None, leher=1.290),
    'penyerang': dict(lengan=1.15, kaki=None, leher=1.290),
    'wanita': dict(lengan=1.62, kaki=(0, 0.170), leher=1.297),
    'budak_l': dict(lengan=0.60, kaki=(0, 0.480), leher=1.359),
    'budak_p': dict(lengan=0.55, kaki=(0, 0.375), leher=1.351),
    'kampung': dict(lengan=1.38, kaki=(0, 0.200), leher=1.290),
}

import resipi_kempen  # noqa: E402  (memakai fungsi di atas)

for _sini, _kempen in ((KUMPULAN, resipi_kempen.KUMPULAN), (TUBUH, resipi_kempen.TUBUH), (KULIT, resipi_kempen.KULIT)):
    _sini.update(_kempen)
