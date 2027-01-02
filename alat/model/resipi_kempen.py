"""Resipi orang dalam lima kempen lain. Semua wajah rekaan dan tidak meniru sesiapa, termasuk Leftenan Adnan dan Dato' Maharaja Lela.

Dimuatkan di hujung resipi.py. Kumpulan berkongsi badan di bawah leher seperti dalam misi Bukit Kepong.
Kunci tambahan: bulu (warna rambut dan kening), mata (gambar mata), jambang (misai dan janggut CC0; lihat orang.py).
"""
from resipi import CINA, MELAYU, SERAGAM, _makro, _wajah
import badan

JEPUN = dict(asian=0.97, caucasian=0.03, african=0.0)
EROPAH = dict(asian=0.02, caucasian=0.98, african=0.0)
IBERIA = dict(asian=0.02, caucasian=0.92, african=0.06)
INDIA = dict(asian=0.14, caucasian=0.60, african=0.26)
NUSANTARA = dict(asian=0.62, caucasian=0.12, african=0.26)
SABAH = dict(asian=0.82, caucasian=0.08, african=0.10)

MUDA, DEWASA = 'young_asian_male', 'middleage_asian_male'
PUTIH, PUTIH_TUA = 'young_caucasian_male', 'middleage_caucasian_male'
MISAI = lambda panjang=1.0: dict(misai=panjang)
JAMBANG = lambda panjang, misai=1.0, lebat=0.55: dict(misai=misai, janggut=panjang, lebat=lebat)


def _orang(makro, sasaran, bulu='hitam', mata=None, jambang=None, **lain):
    w = _wajah(makro, sasaran, **lain)
    w.update(bulu=bulu, mata=mata, jambang=jambang)
    return w


KUMPULAN = {
    # Rejimen Melayu, Bukit Chandu 1942. Wajah Leftenan Adnan rekaan: kami tidak meniru gambarnya.
    'rejimen': {
        'adnan': _orang(dict(SERAGAM, age=0.53, muscle=0.62, weight=0.42), {
            'head/head-oval': 0.74, 'head/head-rectangular': 0.34, 'cheek/{s}-cheek-bones-incr': 0.74, 'nose/nose-width2-incr': 0.47, 'eyes/{s}-eye-scale-incr': 0.47,
            'eyes/{s}-eye-trans-out': 0.20, 'chin/chin-prominent-incr': 0.34, 'mouth/mouth-scale-horiz-incr': 0.47, 'eyebrows/eyebrows-trans-down': 0.47,
            'head/head-scale-horiz-incr': 0.20, 'head/head-scale-vert-incr': 0.08, 'head/head-scale-depth-incr': 0.38, 'mouth/mouth-trans-down': 0.30,
            'nose/nose-scale-vert-incr': 0.45, 'chin/chin-width-incr': 0.49}, kening='eyebrow010', nada=(1.04, 1.03, 1.02), janggut=0.5, tebal=1.1),
        'rejimen_a': _orang(dict(SERAGAM, age=0.48, weight=0.40), {
            'head/head-triangular': 0.47, 'cheek/{s}-cheek-bones-incr': 0.42, 'nose/nose-flaring-incr': 0.58, 'nose/nose-scale-horiz-incr': 0.47, 'eyes/{s}-eye-epicanthus-in':
            0.37, 'eyes/{s}-eye-trans-out': 0.31, 'mouth/mouth-lowerlip-volume-incr': 0.47, 'ears/{s}-ear-wing-incr': 0.37, 'head/head-scale-horiz-incr': 0.49,
            'mouth/mouth-trans-up': 0.06, 'chin/chin-height-decr': 0.26, 'chin/chin-width-incr': 0.03},
            kening='eyebrow001', nada=(0.90, 0.88, 0.86), janggut=0.5),
        'rejimen_b': _orang(dict(SERAGAM, age=0.57, weight=0.50, muscle=0.66), {
            'head/head-square': 0.75, 'cheek/{s}-cheek-volume-incr': 0.27, 'nose/nose-volume-incr': 0.48, 'nose/nose-hump-incr': 0.32, 'eyes/{s}-eye-height2-decr': 0.48,
            'eyes/{s}-eye-trans-in': 0.21, 'chin/chin-cleft-incr': 0.27, 'eyebrows/eyebrows-angle-down': 0.32, 'head/head-scale-horiz-decr': 0.26, 'head/head-scale-vert-decr':
            0.37, 'head/head-scale-depth-decr': 0.03, 'mouth/mouth-trans-down': 0.24, 'chin/chin-width-incr': 0.59},
            kening='eyebrow012', kulit=DEWASA, nada=(0.93, 0.91, 0.90), tebal=1.15),
        'rejimen_c': _orang(dict(SERAGAM, age=0.50, weight=0.36), {
            'head/head-diamond': 0.62, 'cheek/{s}-cheek-volume-decr': 0.47, 'nose/nose-point-up': 0.16, 'eyes/{s}-eye-scale-incr': 0.47, 'eyes/{s}-eye-epicanthus-in': 0.26,
            'mouth/mouth-upperlip-volume-incr': 0.36, 'mouth/mouth-scale-horiz-decr': 0.21, 'chin/chin-triangle': 0.41, 'head/head-scale-horiz-decr': 0.24,
            'head/head-scale-vert-incr': 0.21, 'head/head-scale-depth-incr': 0.09, 'nose/nose-scale-vert-incr': 0.30},
            kening='eyebrow006', nada=(0.98, 0.97, 0.95), janggut=0.6),
        'rejimen_d': _orang(dict(SERAGAM, age=0.62, weight=0.40), {
            'head/head-rectangular': 0.71, 'cheek/{s}-cheek-bones-incr': 0.77, 'cheek/{s}-cheek-volume-decr': 0.42, 'nose/nose-width2-incr': 0.71, 'nose/nose-scale-depth-incr':
            0.24, 'eyes/{s}-eye-bag-incr': 0.53, 'eyes/{s}-eye-trans-out': 0.18, 'mouth/mouth-laugh-lines-in': 0.36, 'mouth/mouth-scale-horiz-incr': 0.36,
            'head/head-scale-horiz-incr': 0.06, 'head/head-scale-vert-decr': 0.16, 'head/head-scale-depth-decr': 0.07, 'mouth/mouth-trans-down': 0.27, 'chin/chin-height-incr':
            0.29, 'nose/nose-scale-vert-decr': 0.33},
            kening='eyebrow010', kulit=DEWASA, nada=(0.88, 0.86, 0.84), jambang=MISAI(0.45)),
    },
    # Tentera Jepun, 1942: wajah biasa, tanpa karikatur
    'jepun': {
        'jepun_a': _orang(_makro(0.48, JEPUN, otot=0.55, berat=0.42), {
            'head/head-oval': 0.78, 'cheek/{s}-cheek-bones-incr': 0.45, 'nose/nose-scale-horiz-decr': 0.26, 'eyes/{s}-eye-epicanthus-in': 0.45, 'eyes/{s}-eye-scale-incr': 0.19,
            'head/head-scale-horiz-incr': 0.31, 'head/head-scale-vert-decr': 0.24, 'head/head-scale-depth-decr': 0.06, 'nose/nose-scale-vert-decr': 0.07, 'chin/chin-width-decr':
            0.23},
            kening='eyebrow006', nada=(1.20, 1.26, 1.28), janggut=0.5),
        'jepun_b': _orang(_makro(0.56, JEPUN, otot=0.60, berat=0.46), {
            'head/head-square': 0.59, 'cheek/{s}-cheek-bones-incr': 0.59, 'nose/nose-width1-incr': 0.32, 'eyes/{s}-eye-height2-decr': 0.27, 'eyes/{s}-eye-bag-incr': 0.27,
            'head/head-scale-horiz-incr': 0.24, 'head/head-scale-vert-incr': 0.08, 'mouth/mouth-trans-down': 0.25, 'nose/nose-scale-vert-incr': 0.27, 'chin/chin-width-incr': 0.43}, kening='eyebrow012', kulit=DEWASA, nada=(1.10, 1.14, 1.14), tebal=1.1),
        'jepun_c': _orang(_makro(0.50, JEPUN, otot=0.52, berat=0.37), {
            'head/head-rectangular': 0.60, 'cheek/{s}-cheek-volume-decr': 0.49, 'nose/nose-hump-incr': 0.27, 'eyes/{s}-eye-trans-out': 0.22, 'mouth/mouth-scale-horiz-incr': 0.27,
            'head/head-scale-horiz-decr': 0.29, 'head/head-scale-vert-incr': 0.09, 'mouth/mouth-trans-up': 0.11, 'chin/chin-height-incr': 0.23, 'nose/nose-scale-vert-incr': 0.39}, rambut='short01', kening='eyebrow001', nada=(1.16, 1.20, 1.20), janggut=0.7),
        'jepun_d': _orang(_makro(0.60, JEPUN, otot=0.56, berat=0.44), {
            'head/head-round': 0.55, 'cheek/{s}-cheek-volume-incr': 0.20, 'nose/nose-scale-horiz-incr': 0.25, 'nose/nose-point-down': 0.10, 'eyes/{s}-eye-epicanthus-in': 0.50,
            'eyes/{s}-eye-trans-in': 0.10, 'mouth/mouth-laugh-lines-in': 0.25, 'mouth/mouth-lowerlip-volume-incr': 0.20, 'head/head-scale-horiz-decr': 0.19,
            'head/head-scale-vert-decr': 0.33, 'head/head-scale-depth-incr': 0.07, 'nose/nose-scale-vert-incr': 0.03}, kening='eyebrow010', kulit=DEWASA, nada=(1.14, 1.17, 1.16)),
    },
    # Batalion 3 Rejimen Askar Melayu Diraja, Kalabakan 1963
    'askar': {
        'askar_a': _orang(_makro(0.59, otot=0.64, berat=0.47), {
            'head/head-square': 0.52, 'head/head-oval': 0.29, 'cheek/{s}-cheek-bones-incr': 0.57, 'nose/nose-width2-incr': 0.52, 'nose/nose-hump-incr': 0.29,
            'eyes/{s}-eye-height2-decr': 0.40, 'eyes/{s}-eye-trans-in': 0.11, 'mouth/mouth-scale-horiz-incr': 0.52, 'chin/chin-prominent-incr': 0.34,
            'head/head-scale-horiz-incr': 0.18, 'head/head-scale-vert-incr': 0.05, 'head/head-scale-depth-incr': 0.18, 'chin/chin-height-incr': 0.04, 'chin/chin-width-incr': 0.42}, kening='eyebrow012', kulit=DEWASA, nada=(0.92, 0.90, 0.88), jambang=MISAI(0.45), tebal=1.1),
        'askar_b': _orang(_makro(0.48, otot=0.56, berat=0.41), {
            'head/head-round': 0.47, 'cheek/{s}-cheek-volume-incr': 0.26, 'nose/nose-flaring-incr': 0.47, 'eyes/{s}-eye-scale-incr': 0.47, 'eyes/{s}-eye-epicanthus-in': 0.31,
            'mouth/mouth-upperlip-volume-incr': 0.42, 'head/head-scale-horiz-decr': 0.28, 'head/head-scale-vert-incr': 0.11, 'head/head-scale-depth-decr': 0.04,
            'mouth/mouth-trans-down': 0.05, 'chin/chin-height-decr': 0.21, 'nose/nose-scale-vert-decr': 0.38}, kening='eyebrow006', nada=(1.00, 0.99, 0.97), janggut=0.4),
        'askar_c': _orang(_makro(0.53, otot=0.58, berat=0.37), {
            'head/head-rectangular': 0.61, 'cheek/{s}-cheek-bones-incr': 0.61, 'nose/nose-point-down': 0.10, 'eyes/{s}-eye-trans-out': 0.25, 'mouth/mouth-lowerlip-volume-incr':
            0.30, 'ears/{s}-ear-scale-incr': 0.30, 'head/head-scale-horiz-decr': 0.20, 'head/head-scale-vert-decr': 0.23, 'head/head-scale-depth-incr': 0.47,
            'mouth/mouth-trans-up': 0.19, 'chin/chin-height-incr': 0.16, 'nose/nose-scale-vert-incr': 0.45}, kening='eyebrow001', nada=(0.86, 0.84, 0.82)),
        'askar_d': _orang(_makro(0.51, otot=0.60, berat=0.45), {
            'head/head-diamond': 0.54, 'cheek/{s}-cheek-bones-incr': 0.75, 'nose/nose-width1-incr': 0.38, 'nose/nose-base-up': 0.27, 'eyes/{s}-eye-epicanthus-in': 0.48,
            'eyes/{s}-eye-scale-incr': 0.21, 'mouth/mouth-scale-horiz-decr': 0.16, 'head/head-scale-horiz-incr': 0.17, 'head/head-scale-vert-decr': 0.18,
            'head/head-scale-depth-decr': 0.38, 'mouth/mouth-trans-up': 0.21, 'nose/nose-scale-vert-decr': 0.05, 'chin/chin-width-incr': 0.16}, rambut='short01', kening='eyebrow010', nada=(0.95, 0.93, 0.91), janggut=0.7),
    },
    # Op Daulat 2013: senario rekaan; tiada orang sebenar digambarkan
    'atm': {
        'atm_a': _orang(_makro(0.58, otot=0.70, berat=0.47), {
            'head/head-square': 0.55, 'cheek/{s}-cheek-bones-incr': 0.50, 'nose/nose-width2-incr': 0.39, 'eyes/{s}-eye-bag-incr': 0.28, 'eyes/{s}-eye-trans-out': 0.11,
            'mouth/mouth-scale-horiz-incr': 0.39, 'chin/chin-bones-incr': 0.28, 'head/head-scale-vert-decr': 0.07, 'head/head-scale-depth-decr': 0.10,
            'nose/nose-scale-vert-incr': 0.24, 'chin/chin-width-incr': 0.51}, kening='eyebrow010', kulit=DEWASA, nada=(0.94, 0.92, 0.90), tebal=1.1),
        'atm_b': _orang(_makro(0.48, otot=0.64, berat=0.43), {
            'head/head-oval': 0.56, 'cheek/{s}-cheek-volume-incr': 0.15, 'nose/nose-flaring-incr': 0.41, 'eyes/{s}-eye-scale-incr': 0.41, 'eyes/{s}-eye-epicanthus-in': 0.36,
            'mouth/mouth-lowerlip-volume-incr': 0.36, 'head/head-scale-horiz-incr': 0.19, 'head/head-scale-vert-incr': 0.35, 'mouth/mouth-trans-down': 0.22,
            'chin/chin-height-decr': 0.07, 'nose/nose-scale-vert-decr': 0.21}, kening='eyebrow001', nada=(1.04, 1.03, 1.01), janggut=0.4),
        'atm_c': _orang(_makro(0.52, SABAH, otot=0.66, berat=0.44), {
            'head/head-round': 0.40, 'cheek/{s}-cheek-bones-incr': 0.61, 'nose/nose-scale-horiz-incr': 0.20, 'eyes/{s}-eye-epicanthus-in': 0.50, 'eyes/{s}-eye-trans-in': 0.10,
            'head/head-scale-horiz-incr': 0.59, 'mouth/mouth-trans-down': 0.15, 'chin/chin-width-incr': 0.25}, kening='eyebrow006', nada=(1.06, 1.06, 1.04), janggut=0.6),
        'atm_d': _orang(_makro(0.56, INDIA, otot=0.66, berat=0.42), {
            'head/head-rectangular': 0.50, 'cheek/{s}-cheek-volume-decr': 0.25, 'nose/nose-hump-incr': 0.25, 'eyes/{s}-eye-scale-incr': 0.20, 'mouth/mouth-scale-horiz-incr':
            0.20, 'chin/chin-prominent-incr': 0.20, 'head/head-scale-horiz-decr': 0.30, 'head/head-scale-depth-incr': 0.07, 'nose/nose-scale-vert-incr': 0.15}, kening='eyebrow012', kulit=DEWASA, nada=(0.74, 0.69, 0.66), jambang=MISAI(0.45)),
    },
    # penyerang Kalabakan dan penceroboh Op Daulat: pakaian biasa, wajah bercampur
    'penceroboh': {
        'penceroboh_a': _orang(_makro(0.52, NUSANTARA, otot=0.56, berat=0.41), {
            'head/head-oval': 0.54, 'cheek/{s}-cheek-bones-incr': 0.59, 'nose/nose-width2-incr': 0.48, 'eyes/{s}-eye-trans-out': 0.27, 'eyes/{s}-eye-scale-incr': 0.27,
            'mouth/mouth-lowerlip-volume-incr': 0.32, 'head/head-scale-horiz-incr': 0.14, 'head/head-scale-vert-incr': 0.07, 'head/head-scale-depth-incr': 0.07,
            'mouth/mouth-trans-up': 0.14, 'nose/nose-scale-vert-decr': 0.24, 'chin/chin-width-decr': 0.16}, kening='eyebrow012', nada=(0.90, 0.88, 0.86), janggut=0.8),
        'penceroboh_b': _orang(_makro(0.62, NUSANTARA, otot=0.54, berat=0.45), {
            'head/head-square': 0.45, 'cheek/{s}-cheek-volume-decr': 0.20, 'nose/nose-volume-incr': 0.40, 'eyes/{s}-eye-bag-incr': 0.50, 'eyes/{s}-eye-height2-decr': 0.25,
            'mouth/mouth-laugh-lines-in': 0.30, 'head/head-scale-vert-decr': 0.42, 'mouth/mouth-trans-down': 0.15, 'nose/nose-scale-vert-incr': 0.25, 'chin/chin-width-incr': 0.25}, kening='eyebrow010', kulit=DEWASA, nada=(0.84, 0.82, 0.80), jambang=MISAI(0.5)),
        'penceroboh_c': _orang(_makro(0.50, CINA, otot=0.55, berat=0.42), {
            'head/head-rectangular': 0.50, 'cheek/{s}-cheek-bones-incr': 0.39, 'nose/nose-scale-depth-decr': 0.17, 'eyes/{s}-eye-epicanthus-in': 0.45,
            'mouth/mouth-scale-horiz-incr': 0.22, 'ears/{s}-ear-wing-incr': 0.28, 'head/head-scale-vert-incr': 0.11, 'head/head-scale-depth-decr': 0.06, 'mouth/mouth-trans-down':
            0.11, 'chin/chin-height-incr': 0.49, 'nose/nose-scale-vert-incr': 0.31}, kening='eyebrow001', nada=(0.97, 0.96, 0.94), janggut=0.7),
        'penceroboh_d': _orang(_makro(0.56, SABAH, otot=0.58, berat=0.38), {
            'head/head-diamond': 0.56, 'cheek/{s}-cheek-volume-decr': 0.46, 'nose/nose-hump-incr': 0.36, 'nose/nose-scale-horiz-incr': 0.31, 'eyes/{s}-eye-trans-in': 0.15,
            'eyes/{s}-eye-epicanthus-in': 0.21, 'mouth/mouth-upperlip-volume-incr': 0.26, 'chin/chin-prominent-incr': 0.31, 'head/head-scale-horiz-decr': 0.42,
            'head/head-scale-vert-incr': 0.13}, rambut='short01', kening='eyebrow006', kulit=DEWASA, nada=(0.92, 0.90, 0.88)),
    },
    # orang Perak 1875 dan orang Melaka 1511. Wajah Dato' Maharaja Lela rekaan: tiada gambar yang sah untuk ditiru.
    'pahlawan': {
        'maharaja': _orang(_makro(0.68, otot=0.58, berat=0.50), {
            'head/head-oval': 0.45, 'head/head-rectangular': 0.25, 'cheek/{s}-cheek-bones-incr': 0.50, 'nose/nose-width2-incr': 0.35, 'nose/nose-hump-incr': 0.40,
            'eyes/{s}-eye-bag-incr': 0.45, 'eyes/{s}-eye-trans-out': 0.10, 'mouth/mouth-laugh-lines-in': 0.35, 'chin/chin-prominent-incr': 0.20, 'eyebrows/eyebrows-trans-down':
            0.25, 'head/head-scale-horiz-incr': 0.38, 'nose/nose-scale-vert-incr': 0.30, 'chin/chin-width-incr': 0.40},
            bulu='beruban', kening='eyebrow010', kulit=DEWASA, nada=(0.96, 0.94, 0.92), jambang=dict(misai=0.75), tebal=1.15),
        'pahlawan_a': _orang(_makro(0.49, otot=0.64, berat=0.42), {
            'head/head-square': 0.35, 'cheek/{s}-cheek-bones-incr': 0.55, 'nose/nose-flaring-incr': 0.40, 'nose/nose-scale-horiz-incr': 0.35, 'eyes/{s}-eye-scale-incr': 0.35,
            'eyes/{s}-eye-trans-out': 0.20, 'mouth/mouth-scale-horiz-incr': 0.35, 'mouth/mouth-lowerlip-volume-incr': 0.35, 'head/head-scale-horiz-decr': 0.60,
            'head/head-scale-depth-incr': 0.08, 'mouth/mouth-trans-down': 0.34, 'chin/chin-height-incr': 0.04, 'chin/chin-width-incr': 0.30}, kening='eyebrow012', nada=(0.82, 0.79, 0.77), janggut=0.6),
        'pahlawan_b': _orang(_makro(0.60, otot=0.60, berat=0.40), {
            'head/head-rectangular': 0.55, 'cheek/{s}-cheek-volume-decr': 0.45, 'nose/nose-hump-incr': 0.35, 'eyes/{s}-eye-bag-incr': 0.35, 'eyes/{s}-eye-trans-in': 0.10,
            'ears/{s}-ear-scale-incr': 0.35, 'head/head-scale-vert-incr': 0.11, 'mouth/mouth-trans-down': 0.23, 'chin/chin-height-incr': 0.20, 'nose/nose-scale-vert-incr': 0.40}, kening='eyebrow001', kulit=DEWASA, nada=(0.80, 0.77, 0.75), jambang=MISAI(0.60)),
        'pahlawan_c': _orang(_makro(0.46, otot=0.58, berat=0.43), {
            'head/head-round': 0.52, 'cheek/{s}-cheek-volume-incr': 0.16, 'nose/nose-point-up': 0.16, 'eyes/{s}-eye-epicanthus-in': 0.37, 'eyes/{s}-eye-scale-incr': 0.31,
            'mouth/mouth-upperlip-volume-incr': 0.37, 'head/head-scale-horiz-decr': 0.20, 'head/head-scale-vert-decr': 0.05, 'head/head-scale-depth-decr': 0.24,
            'mouth/mouth-trans-up': 0.16, 'chin/chin-height-decr': 0.29, 'nose/nose-scale-vert-decr': 0.40}, rambut='short01', kening='eyebrow006', nada=(0.90, 0.88, 0.86), janggut=0.3),
        'pahlawan_d': _orang(_makro(0.56, otot=0.66, berat=0.46), {
            'head/head-diamond': 0.46, 'cheek/{s}-cheek-bones-incr': 0.72, 'nose/nose-width2-incr': 0.51, 'eyes/{s}-eye-height2-decr': 0.36, 'eyes/{s}-eye-epicanthus-in': 0.20,
            'mouth/mouth-scale-horiz-incr': 0.26, 'chin/chin-bones-incr': 0.31, 'eyebrows/eyebrows-trans-down': 0.36, 'head/head-scale-horiz-incr': 0.18,
            'head/head-scale-vert-decr': 0.44, 'head/head-scale-depth-incr': 0.04}, kening='eyebrow010', kulit=DEWASA, nada=(0.76, 0.73, 0.71), tebal=1.15),
        'gujerat': _orang(_makro(0.66, INDIA, otot=0.52, berat=0.44), {
            'head/head-oval': 0.45, 'cheek/{s}-cheek-volume-decr': 0.25, 'nose/nose-hump-incr': 0.30, 'eyes/{s}-eye-bag-incr': 0.35, 'mouth/mouth-laugh-lines-in': 0.25,
            'nose/nose-scale-vert-incr': 0.20},
            bulu='beruban', kening='eyebrow012', kulit=DEWASA, nada=(0.78, 0.72, 0.68), jambang=JAMBANG(0.50, 0.85)),
    },
    # tentera British dan India British, Perak 1875
    'british': {
        'british_a': _orang(_makro(0.50, EROPAH, otot=0.58, berat=0.44, tinggi=0.45), {
            'head/head-oval': 0.41, 'cheek/{s}-cheek-bones-incr': 0.26, 'mouth/mouth-scale-horiz-incr': 0.15, 'head/head-scale-horiz-decr': 0.08, 'head/head-scale-vert-decr':
            0.03, 'head/head-scale-depth-incr': 0.50, 'nose/nose-scale-vert-incr': 0.09, 'chin/chin-width-incr': 0.21},
            bulu='perang', mata='blue_eye', kening='eyebrow006', kulit=PUTIH, nada=(1.85, 1.90, 2.00), janggut=0.4, tebal=0.85),
        'british_b': _orang(_makro(0.58, EROPAH, otot=0.60, berat=0.48, tinggi=0.45), {
            'head/head-square': 0.46, 'cheek/{s}-cheek-volume-incr': 0.10, 'nose/nose-hump-incr': 0.31, 'eyes/{s}-eye-bag-incr': 0.26, 'head/head-scale-horiz-incr': 0.19,
            'head/head-scale-vert-decr': 0.32, 'mouth/mouth-trans-up': 0.18, 'nose/nose-scale-vert-incr': 0.23, 'chin/chin-width-incr': 0.31},
            bulu='perang_tua', mata='brownlight_eye', kening='eyebrow010', kulit=PUTIH_TUA, nada=(1.72, 1.70, 1.74), jambang=MISAI(1.0)),
        'british_c': _orang(_makro(0.47, EROPAH, otot=0.55, berat=0.38, tinggi=0.45), {
            'head/head-rectangular': 0.49, 'nose/nose-point-up': 0.16, 'nose/nose-scale-horiz-decr': 0.16, 'eyes/{s}-eye-scale-incr': 0.16, 'ears/{s}-ear-wing-incr': 0.38,
            'head/head-scale-horiz-decr': 0.10, 'head/head-scale-depth-decr': 0.17, 'mouth/mouth-trans-up': 0.11, 'chin/chin-height-incr': 0.35, 'nose/nose-scale-vert-decr': 0.14},
            rambut='short01', bulu='merah', mata='grey_eye', kening='eyebrow001', kulit=PUTIH, nada=(1.95, 1.92, 2.00), janggut=0.3, tebal=0.8),
        'british_d': _orang(_makro(0.62, EROPAH, otot=0.57, berat=0.45, tinggi=0.45), {
            'head/head-diamond': 0.35, 'cheek/{s}-cheek-volume-decr': 0.30, 'nose/nose-volume-incr': 0.15, 'eyes/{s}-eye-bag-incr': 0.35, 'mouth/mouth-laugh-lines-in': 0.25,
            'chin/chin-prominent-incr': 0.15, 'head/head-scale-horiz-decr': 0.54, 'head/head-scale-vert-decr': 0.10, 'nose/nose-scale-vert-incr': 0.25},
            bulu='perang_tua', mata='blue_eye', kening='eyebrow012', kulit=PUTIH_TUA, nada=(1.64, 1.58, 1.58), jambang=JAMBANG(0.35, 1.0)),
        'sikh_a': _orang(_makro(0.55, INDIA, otot=0.62, berat=0.46, tinggi=0.45), {
            'head/head-rectangular': 0.35, 'nose/nose-hump-incr': 0.25, 'eyes/{s}-eye-scale-incr': 0.15, 'head/head-scale-horiz-decr': 0.38, 'head/head-scale-vert-incr': 0.29,
            'mouth/mouth-trans-down': 0.05, 'nose/nose-scale-vert-incr': 0.19, 'chin/chin-width-incr': 0.20},
            kening='eyebrow012', kulit=DEWASA, nada=(0.92, 0.86, 0.82), jambang=JAMBANG(0.62, 1.0, 0.65), tebal=1.1),
        'sikh_b': _orang(_makro(0.64, INDIA, otot=0.58, berat=0.44, tinggi=0.45), {
            'head/head-oval': 0.35, 'cheek/{s}-cheek-volume-decr': 0.20, 'nose/nose-volume-incr': 0.15, 'eyes/{s}-eye-bag-incr': 0.35, 'mouth/mouth-laugh-lines-in': 0.20,
            'head/head-scale-horiz-incr': 0.17, 'head/head-scale-vert-incr': 0.25},
            bulu='beruban', kening='eyebrow010', kulit=DEWASA, nada=(0.82, 0.76, 0.72), jambang=JAMBANG(0.72, 1.0, 0.65), tebal=1.1),
    },
    # Portugis di Melaka, 1511
    'portugis': {
        'portugis_a': _orang(_makro(0.58, IBERIA, otot=0.60, berat=0.45, tinggi=0.45), {
            'head/head-oval': 0.35, 'nose/nose-hump-incr': 0.35, 'eyes/{s}-eye-bag-incr': 0.25, 'head/head-scale-horiz-incr': 0.32, 'nose/nose-scale-vert-incr': 0.21,
            'chin/chin-width-incr': 0.15}, bulu='perang_tua', mata='brownlight_eye', kening='eyebrow012',
            kulit=PUTIH_TUA, nada=(1.42, 1.36, 1.34), jambang=JAMBANG(0.45, 1.0)),
        'portugis_b': _orang(_makro(0.50, IBERIA, otot=0.58, berat=0.41, tinggi=0.45), {
            'head/head-rectangular': 0.40, 'cheek/{s}-cheek-bones-incr': 0.20, 'nose/nose-point-down': 0.10, 'eyes/{s}-eye-scale-incr': 0.15, 'head/head-scale-vert-decr': 0.44,
            'mouth/mouth-trans-up': 0.07, 'chin/chin-height-incr': 0.09, 'nose/nose-scale-vert-incr': 0.22}, bulu='hitam',
            kening='eyebrow010', kulit=PUTIH, nada=(1.50, 1.45, 1.44), jambang=JAMBANG(0.25, 0.9, 0.50)),
        'portugis_c': _orang(_makro(0.64, IBERIA, otot=0.58, berat=0.49, tinggi=0.45), {
            'head/head-square': 0.40, 'cheek/{s}-cheek-volume-incr': 0.10, 'nose/nose-volume-incr': 0.20, 'eyes/{s}-eye-bag-incr': 0.40, 'mouth/mouth-laugh-lines-in': 0.30,
            'head/head-scale-horiz-decr': 0.32, 'head/head-scale-vert-decr': 0.08, 'head/head-scale-depth-incr': 0.05, 'mouth/mouth-trans-down': 0.17,
            'nose/nose-scale-vert-incr': 0.15}, bulu='beruban', mata='grey_eye',
            kening='eyebrow001', kulit=PUTIH_TUA, nada=(1.34, 1.26, 1.22), jambang=JAMBANG(0.60, 1.0, 0.60)),
        'portugis_d': _orang(_makro(0.47, IBERIA, otot=0.56, berat=0.42, tinggi=0.45), {
            'head/head-diamond': 0.30, 'nose/nose-hump-incr': 0.15, 'nose/nose-scale-horiz-incr': 0.10, 'eyes/{s}-eye-trans-out': 0.10, 'mouth/mouth-lowerlip-volume-incr': 0.15,
            'chin/chin-cleft-incr': 0.20, 'head/head-scale-horiz-incr': 0.04, 'head/head-scale-vert-incr': 0.25, 'head/head-scale-depth-decr': 0.14, 'mouth/mouth-trans-down':
            0.32, 'chin/chin-height-incr': 0.18, 'nose/nose-scale-vert-decr': 0.08}, bulu='perang', mata='brownlight_eye',
            kening='eyebrow006', kulit=PUTIH, nada=(1.58, 1.52, 1.52), jambang=MISAI(0.7), tebal=0.95),
    },
}

TUBUH = {
    'rejimen': dict(makro=SERAGAM, sasaran=badan.RESIPI['sasaran'], topi=True),      # badan konstabel, kerana pakaian seragamnya sudah siap
    'jepun': dict(makro=_makro(0.54, MELAYU, otot=0.58, berat=0.42), sasaran={}, topi=True),
    'askar': dict(makro=_makro(0.54, otot=0.60, berat=0.43), sasaran={}, topi=True),
    'atm': dict(makro=_makro(0.55, otot=0.68, berat=0.45), sasaran={}, topi=True),
    'penceroboh': dict(makro=_makro(0.55, otot=0.56, berat=0.41), sasaran={}, topi=True),
    'pahlawan': dict(makro=_makro(0.55, otot=0.64, berat=0.42), sasaran={}, topi=True),
    'british': dict(makro=_makro(0.55, dict(asian=0.25, caucasian=0.65, african=0.10), otot=0.60, berat=0.44), sasaran={}, topi=True),
    'portugis': dict(makro=_makro(0.55, dict(asian=0.25, caucasian=0.65, african=0.10), otot=0.60, berat=0.45), sasaran={}, topi=True),
}

# dada: lelaki dewasa Perak dan Melaka yang tidak berbaju mendapat bahagian `kulit_dada` yang berasingan
KULIT = {
    'rejimen': dict(lengan=0.72, kaki=(0.412, 0.536), leher=1.290),
    'jepun': dict(lengan=1.15, kaki=None, leher=1.290),
    'askar': dict(lengan=1.15, kaki=None, leher=1.290),
    'atm': dict(lengan=1.35, kaki=None, leher=1.290),
    'penceroboh': dict(lengan=1.15, kaki=None, leher=1.290),
    'pahlawan': dict(lengan=0.80, kaki=(0, 0.520), leher=1.290, dada=True),
    'british': dict(lengan=1.35, kaki=None, leher=1.290),
    'portugis': dict(lengan=1.35, kaki=None, leher=1.290),
}
