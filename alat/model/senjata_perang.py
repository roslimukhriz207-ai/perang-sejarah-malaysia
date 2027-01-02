"""Senjata tahun 1942: Lee-Enfield No. 1 Mk III dengan bayonet pedang, raifel jenis Arisaka dengan bayonetnya, dan mesingan Lewis.

    python alat/model/senjata_perang.py smle [bentuk cat jauh]

Kerangka sama seperti raifel.py: asalan pada picu, muncung ke +Y dan atas ke +Z. Ukuran ialah spesifikasi yang diterbitkan:
No. 1 Mk III 1130 mm dengan bilah bayonet 430 mm, raifel Jenis 99 panjang 1270 mm dengan bilah 400 mm, Lewis 1280 mm.
Tiada tanda pembuat, nombor atau lambang; penutup ruang raifel Jepun polos.
"""
import sys

import bpy  # noqa: F401  (sebelum mathutils)
from mathutils import Vector as V

import jala
import raifel
import senapang as S
from raifel import condong, gelung, kotak, larik, licin, lof, prisma, sapu
from senapang import B0, BESI, KAYU, KELULI, LUBANG, badan_kayu, buntut, laras, lengkung, skru, titik

SMLE = 0.0285


def bilah(y0, panjang, tinggi, tebal, z, mata_bawah=True):
    """Bilah bayonet lurus dengan alur di kedua-dua sisi. Hujungnya runcing dari sisi mata."""
    o = []
    b = []
    for u, k in ((0.0, 1.0), (0.80, 0.94), (0.92, 0.66), (0.98, 0.30), (1.0, 0.04)):
        y, atas, bawah = y0 + panjang * u, z + tinggi / 2, z + tinggi / 2 - tinggi * k
        t = tebal / 2
        b.append([V((x, y, B0 + q)) for x, q in ((-t, atas), (-t, atas - (atas - bawah) * 0.35), (-t * 0.85, bawah + (atas - bawah) * 0.25), (0, bawah), (t * 0.85, bawah + (atas - bawah) * 0.25), (t, atas - (atas - bawah) * 0.35), (t, atas))])
    o.append(lof('bilah', b, KELULI))
    for s in (-1, 1):
        o.append(kotak('alur', sorted((s * (tebal / 2 - 0.0002), s * (tebal / 2 + 0.0003))), (y0 + 0.012, y0 + panjang * 0.72), (z - 0.0005, z + 0.0055), BESI, 0))
    return jala.gabung('bilah', o)


def bayonet_smle(a, kayu):
    z = -0.0440
    a(prisma('palang', [(0.7740, z - 0.0260), (0.7740, 0.0085), (0.7800, 0.0085), (0.7800, z - 0.0260)], -0.0065, 0.0065, KELULI, 0.0014))
    a(larik('gelang_bayonet', [(0.7735, 0.0), (0.7735, 0.0118), (0.7805, 0.0118), (0.7805, 0.0)], (0, 0, B0 - 0.0205), KELULI, n=20))
    for s in (-1, 1):
        kayu.append(prisma('hulu_bayonet', [(0.6720, z - 0.0125), (0.6720, z + 0.0115), (0.7735, z + 0.0125), (0.7735, z - 0.0130), (0.7200, z - 0.0095)], *sorted((s * 0.0028, s * 0.0098)), KAYU, 0.0030))
        for y in (0.6980, 0.7480):
            a(skru(y, z, s * 0.0100, 0.0042, KELULI))
    a(prisma('tulang', [(0.6720, z - 0.0125), (0.6720, z + 0.0125), (0.7740, z + 0.0125), (0.7740, z - 0.0125)], -0.0030, 0.0030, KELULI, 0))
    a(prisma('kepala', [(0.6460, z - 0.0190), (0.6460, z + 0.0130), (0.6740, z + 0.0125), (0.6740, z - 0.0125), (0.6600, z - 0.0200)], -0.0092, 0.0092, KELULI, 0.0030))
    a(bilah(0.7800, 0.4300, 0.0240, 0.0056, z))


def smle():
    kayu = []
    depan = [(-0.0140, 0.0205, -0.005, -0.0530), (0.000, 0.0211, -0.005, -0.0505), (0.035, 0.0214, -0.005, -0.0478), (0.124, 0.0214, -0.005, -0.0465), (0.133, 0.0213, 0.0022, -0.0458), (0.158, 0.0210, 0.0022, -0.0428),
             (0.190, 0.0206, 0.0022, -0.0392), (0.225, 0.0202, 0.0022, -0.0378), (0.300, 0.0197, 0.0022, -0.0364), (0.440, 0.0190, 0.0022, -0.0342), (0.560, 0.0184, 0.0022, -0.0322), (0.7020, 0.0178, 0.0022, -0.0300)]
    kayu.append(lof('hulu', [raifel.keratan(y, w, b - 0.0012, b, t, 5.0, 2.7) for y, w, b, t in depan], KAYU))
    # penutup laras: pendek di belakang pembidik, panjang di hadapannya
    for nama, c in (('tutup_belakang', [(0.1585, 0.0192, 0.0192), (0.1605, 0.0204, 0.0205), (0.1830, 0.0200, 0.0200), (0.1845, 0.0190, 0.0190)]),
                    ('tutup_depan', [(0.2980, 0.0184, 0.0180), (0.3000, 0.0195, 0.0194), (0.4400, 0.0189, 0.0184), (0.5600, 0.0183, 0.0176), (0.7020, 0.0177, 0.0168)])):
        kayu.append(lof(nama, [raifel.keratan(y, w, 0.0040, t, 0.0028, 2.25, 5.0) for y, w, t in c], KAYU))
    asal = raifel.kayu()                     # buntut sama seperti No. 4
    b = jala.baca(asal)
    import bmesh
    bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.y > -0.0230], context='VERTS')
    b.to_mesh(asal.data)
    b.free()
    asal.name = 'buntut'
    kayu.append(asal)
    o = []
    a = o.append
    a(laras('laras', [(0.128, 0.0150), (0.160, 0.0150), (0.170, 0.0110), (0.700, 0.0086), (0.7740, 0.0080), (0.7755, 0.0072), (0.7755, 0.0046)], BESI, 24, lubang=0.0043))
    raifel.badan_besi(a, pembidik=False)
    # tapak pembidik di atas laras, telinga pelindung, daun yang berengsel di hadapan dan takuk di hujung belakangnya
    a(lof('tapak_daun', [raifel.keratan(y, w, 0.004, t, -0.0020, 3.0, 4.0, 24) for y, w, t in ((0.1850, 0.0150, 0.0150), (0.1870, 0.0162, 0.0164), (0.2940, 0.0158, 0.0164), (0.2960, 0.0148, 0.0150))], BESI))
    for s in (-1, 1):
        a(prisma('pelindung', [(0.1900, 0.0120), (0.2300, 0.0120), (0.2270, 0.0240), (0.2180, 0.0295), (0.2020, 0.0295), (0.1920, 0.0240)], *sorted((s * 0.0128, s * 0.0152)), BESI, 0.0008))
    a(prisma('daun', [(0.2000, 0.0200), (0.2000, 0.0225), (0.2850, 0.0225), (0.2900, 0.0200), (0.2850, 0.0170), (0.2780, 0.0190)], -0.0072, 0.0072, BESI, 0.0006))
    a(prisma('gelongsor_daun', [(0.2080, 0.0170), (0.2080, 0.0240), (0.2200, 0.0240), (0.2200, 0.0170)], -0.0094, 0.0094, BESI, 0.0008))
    a(kotak('bawah_takuk', (-0.0082, 0.0082), (0.1960, 0.2010), (0.0190, SMLE - 0.0020), BESI, 0))
    for s in (-1, 1):
        a(prisma('takuk', [(0.1958, 0.0240), (0.2012, 0.0240), (0.2012, SMLE + 0.0008), (0.1958, SMLE + 0.0008)], *sorted((s * 0.0013, s * 0.0086)), BESI, 0.0003))
    # hidung besi yang rata dengan muncung: telinga pejera, tunggul bayonet dan palangnya
    a(badan_kayu('hidung', [(0.7000, 0.0172, 0.0, 0.0160, -0.0292), (0.7010, 0.0188, 0.0, 0.0178, -0.0312), (0.7420, 0.0186, 0.0, 0.0176, -0.0308), (0.7480, 0.0160, 0.0, 0.0150, -0.0290), (0.7690, 0.0150, 0.0, 0.0140, -0.0275), (0.7715, 0.0138, 0.0, 0.0126, -0.0262)], BESI, (2.6, 2.8), 30))
    a(laras('tunggul', [(0.7680, 0.0), (0.7680, 0.0070), (0.7810, 0.0070), (0.7825, 0.0058), (0.7825, 0.0)], KELULI, 16, z=-0.0205))
    a(kotak('palang_bayonet', (-0.0052, 0.0052), (0.6900, 0.7150), (-0.0400, -0.0290), BESI, 0.0016))
    for s in (-1, 1):
        a(prisma('telinga', [(0.7440, 0.0100), (0.7720, 0.0100), (0.7720, 0.0270), (0.7690, 0.0320), (0.7560, 0.0320), (0.7500, 0.0270)], *sorted((s * 0.0098, s * 0.0124)), BESI, 0.0007))
    a(prisma('blok_pejera', [(0.7560, 0.0080), (0.7700, 0.0080), (0.7690, 0.0160), (0.7570, 0.0160)], -0.0042, 0.0042, BESI, 0.0005))
    a(prisma('bilah_pejera', [(0.7590, 0.0150), (0.7670, 0.0150), (0.7660, SMLE), (0.7610, SMLE)], -0.0008, 0.0008, BESI, 0))
    k = 0.0017                               # gelang tengah dengan gelung tali
    a(lof('gelang_tengah', [raifel.keratan(y, w, 0.0022, t, b_, 2.3, 2.7, 30) for y, w, t, b_ in ((0.4300, 0.0191, 0.0186, -0.0345), (0.4306, 0.0191 + k, 0.0186 + k, -0.0345 - k), (0.4440, 0.0190 + k, 0.0185 + k, -0.0343 - k), (0.4446, 0.0190, 0.0185, -0.0343))], BESI))
    a(kotak('cuping', (-0.0052, 0.0052), (0.4320, 0.4420), (-0.0430, -0.0340), BESI, 0.0012))
    a(gelung('gelung_depan', 0.4370, -0.0390, 0.0165, 0.0161, condong_=0.004, dalam=0.0060))
    bayonet_smle(a, kayu)
    bolt = raifel.bolt()
    kelopak = raifel.kelopak()
    for x in (bolt, kelopak, picu_ := raifel.picu()):
        jala.tanda_panel(x, BESI)
    for x in o + kayu:                       # raifel.py memakai nombor bahan sendiri untuk loyang, web dan lubang
        p = x.data.attributes.get('panel')
        if p and x.name.startswith('plat_buntut'):
            jala.tanda_panel(x, S.LOYANG)
    return [jala.gabung('kayu', kayu), jala.gabung('besi', o), bolt, kelopak, picu_]


def rusuk_smle(p):
    import numpy as np
    y, z = p[..., 1], p[..., 2] - B0
    r = np.zeros(y.shape, np.float32)
    for k in (0.0540, 0.0910):
        r = np.maximum(r, np.clip(1.4 - np.abs(y - k) / 0.0026, 0, 1) * np.clip((z + 0.092 - np.clip((y - 0.053) * 0.47, 0, 1)) / 0.003, 0, 1))
    return r * (np.abs(p[..., 0]) > 0.0112)


# ---------- raifel Jepun ----------
def arisaka():
    kayu = [badan_kayu('hulu', [(-0.0200, 0.0190, -0.005, -0.0050, -0.0500), (0.0100, 0.0205, -0.005, -0.0045, -0.0480), (0.1200, 0.0210, -0.005, -0.0020, -0.0420), (0.1900, 0.0200, -0.002, 0.0, -0.0360), (0.4000, 0.0184, -0.002, 0.0, -0.0325), (0.7400, 0.0164, -0.002, 0.0, -0.0280), (0.7420, 0.0150, -0.002, -0.001, -0.0265)], eks=(4.0, 2.6), n=26),
            badan_kayu('tutup', [(0.1700, 0.0185, 0.000, 0.0170, -0.0010), (0.1720, 0.0196, 0.000, 0.0184, -0.0010), (0.4000, 0.0180, 0.000, 0.0164, -0.0010), (0.7380, 0.0160, 0.000, 0.0142, -0.0010)], eks=(2.3, 5.0), n=24),
            buntut('buntut', [((-0.0150, -0.0080), (-0.0100, -0.0510), 0.0188), ((-0.0450, -0.0150), (-0.0390, -0.0530), 0.0172), ((-0.0800, -0.0240), (-0.0720, -0.0600), 0.0166), ((-0.1150, -0.0310), (-0.1060, -0.0740), 0.0174), ((-0.1500, -0.0355), (-0.1420, -0.0900), 0.0188),
                              ((-0.2400, -0.0440), (-0.2320, -0.1220), 0.0208), ((-0.3420, -0.0530), (-0.3320, -0.1560), 0.0224)], runcing=0.26)]
    o = []
    a = o.append
    a(laras('laras', [(0.1250, 0.0), (0.1250, 0.0156), (0.1700, 0.0152), (0.1850, 0.0120), (0.5000, 0.0098), (0.8580, 0.0082), (0.8600, 0.0074), (0.8600, 0.0046)], BESI, 22, lubang=0.0044))
    a(badan_kayu('badan', [(-0.0450, 0.0130, 0.0, 0.0125, -0.0150), (-0.0430, 0.0150, 0.0, 0.0145, -0.0160), (0.0100, 0.0162, 0.0, 0.0155, -0.0160), (0.1480, 0.0168, 0.0, 0.0165, -0.0160), (0.1520, 0.0160, 0.0, 0.0155, -0.0160)], BESI, (2.2, 3), 24))
    a(kotak('lubang_buang', (0.0060, 0.0172), (0.0300, 0.0950), (0.0020, 0.0135), LUBANG, 0.0004))
    a(badan_kayu('penutup', [(-0.0400, 0.0168, 0.002, 0.0172, 0.0000), (-0.0390, 0.0176, 0.002, 0.0180, 0.0000), (0.0900, 0.0178, 0.002, 0.0182, 0.0000), (0.0910, 0.0170, 0.002, 0.0174, 0.0000)], BESI, (2.1, 6), 22))       # penutup gelongsor
    a(sapu('tangkai', licin([(0.0120, -0.0200, B0 + 0.0020), (0.0260, -0.0200, B0 - 0.0010), (0.0400, -0.0200, B0 - 0.0060), (0.0480, -0.0200, B0 - 0.0100)], 3), (0.0044, 0.0044), KELULI, (0, 1, 0), n=10))
    a(larik('tombol', [(-0.0110, 0.0), (-0.0100, 0.0052), (-0.0040, 0.0088), (0.0040, 0.0090), (0.0100, 0.0060), (0.0115, 0.0)], (0.0560, -0.0200, B0 - 0.0135), KELULI, (1, 0, -0.3), 16))
    a(laras('kunci', [(-0.0640, 0.0), (-0.0640, 0.0130), (-0.0600, 0.0145), (-0.0520, 0.0145), (-0.0480, 0.0120), (-0.0400, 0.0120)], BESI, 18))
    a(kotak('lantai', (-0.0140, 0.0140), (0.0200, 0.1180), (-0.0480, -0.0415), BESI, 0.0016))
    a(sapu('pengadang', titik(lengkung([(0.0360, -0.0450), (0.0340, -0.0620), (0.0250, -0.0780), (0.0060, -0.0840), (-0.0140, -0.0790), (-0.0240, -0.0640), (-0.0270, -0.0510)])), (0.0058, 0.0014), BESI, eks=3, n=8))
    a(raifel.plat_lubang('bidik', 0.1910, 0.1935, 0.0085, 0.0160, 0.0370, 0.0300, 0.0022, BESI, 16))
    a(kotak('tapak_bidik', (-0.0095, 0.0095), (0.1880, 0.2450), (0.0150, 0.0190), BESI, 0.0010))
    for y, w, t, b in ((0.4600, 0.0181, 0.0160, -0.0315), (0.7200, 0.0168, 0.0144, -0.0284)):
        a(badan_kayu('gelang', [(y, w - 0.0004, 0, t - 0.0004, b + 0.0004), (y + 0.0006, w + 0.0012, 0, t + 0.0012, b - 0.0012), (y + 0.0150, w + 0.0010, 0, t + 0.0010, b - 0.0010), (y + 0.0156, w - 0.0006, 0, t - 0.0006, b + 0.0006)], BESI, (2.3, 2.6), 26))
    a(badan_kayu('hidung', [(0.7360, 0.0158, 0, 0.0140, -0.0272), (0.7370, 0.0172, 0, 0.0152, -0.0288), (0.7560, 0.0168, 0, 0.0148, -0.0280), (0.7640, 0.0120, 0, 0.0110, -0.0240), (0.7650, 0.0105, 0, 0.0100, -0.0220)], BESI, (2.4, 2.6), 24))
    a(kotak('palang', (-0.0048, 0.0048), (0.7420, 0.7900), (-0.0330, -0.0240), BESI, 0.0014))
    a(prisma('bilah_pejera', [(0.8350, 0.0070), (0.8480, 0.0070), (0.8430, 0.0300), (0.8400, 0.0300)], -0.0010, 0.0010, BESI, 0))
    for s in (-1, 1):
        a(prisma('telinga', [(0.8330, 0.0060), (0.8500, 0.0060), (0.8480, 0.0320), (0.8350, 0.0320)], *sorted((s * 0.0062, s * 0.0084)), BESI, 0.0005))
    a(gelung('gelung_depan', 0.4680, -0.0340, 0.0150, 0.0170, 0.0017, 0.003, dalam=0.0060))
    a(buntut('plat_buntut', [((-0.3420, -0.0530), (-0.3320, -0.1560), 0.0224), ((-0.3425, -0.0522), (-0.3325, -0.1568), 0.0230), ((-0.3460, -0.0525), (-0.3360, -0.1568), 0.0230), ((-0.3475, -0.0545), (-0.3375, -0.1550), 0.0214)], BESI, 2.6, 0.26))
    # bayonet: gelang pada muncung, palang dengan cangkuk ke bawah, hulu kayu
    z = -0.0285
    a(prisma('palang_bayonet', [(0.8560, z - 0.0200), (0.8560, 0.0120), (0.8620, 0.0120), (0.8620, z - 0.0200)], -0.0058, 0.0058, BESI, 0.0012))
    a(sapu('cangkuk', titik([(0.8590, z - 0.0190), (0.8600, z - 0.0320), (0.8680, z - 0.0400), (0.8780, z - 0.0390)]), (0.0050, 0.0030), BESI, eks=3, n=8))
    for s in (-1, 1):
        kayu.append(prisma('hulu_bayonet', [(0.7700, z - 0.0110), (0.7700, z + 0.0110), (0.8560, z + 0.0110), (0.8560, z - 0.0110)], *sorted((s * 0.0026, s * 0.0092)), KAYU, 0.0028))
    a(prisma('kepala', [(0.7480, z - 0.0180), (0.7480, z + 0.0115), (0.7710, z + 0.0115), (0.7710, z - 0.0115), (0.7600, z - 0.0185)], -0.0086, 0.0086, BESI, 0.0026))
    a(bilah(0.8610, 0.4000, 0.0230, 0.0056, z))
    return [jala.gabung('kayu', kayu), jala.gabung('besi', o), raifel.picu()]


# ---------- Lewis ----------
def lewis():
    kayu = [buntut('buntut', [((-0.1100, 0.0020), (-0.1100, -0.0480), 0.0180), ((-0.1400, -0.0040), (-0.1340, -0.0560), 0.0176), ((-0.1800, -0.0110), (-0.1720, -0.0620), 0.0180), ((-0.2300, -0.0170), (-0.2200, -0.0850), 0.0196), ((-0.3000, -0.0240), (-0.2900, -0.1160), 0.0214), ((-0.3700, -0.0300), (-0.3600, -0.1420), 0.0226)], runcing=0.2),
            sapu('genggam', titik([(-0.0420, -0.0520), (-0.0470, -0.0680), (-0.0560, -0.0960), (-0.0640, -0.1240), (-0.0680, -0.1390)]), lambda u: (0.0150, 0.0235 - 0.0030 * u), KAYU, eks=2.7, n=16)]
    o = []
    a = o.append
    # sarung penyejuk yang besar, muncung yang lebih kecil
    a(laras('sarung', [(0.1900, 0.0), (0.1900, 0.0420), (0.1920, 0.0440), (0.6400, 0.0440), (0.6420, 0.0420), (0.6440, 0.0400), (0.7000, 0.0320), (0.7020, 0.0340), (0.8480, 0.0340), (0.8500, 0.0330), (0.8500, 0.0290)], BESI, 26, z=-0.0120, lubang=0.0285))
    a(laras('laras', [(0.8200, 0.0), (0.8200, 0.0100), (0.8800, 0.0100), (0.8810, 0.0090), (0.8810, 0.0050)], KELULI, 14, lubang=0.0046))
    for y in (0.2040, 0.4150, 0.6270):
        a(laras('gelang', [(y, 0.0440), (y + 0.0010, 0.0462), (y + 0.0130, 0.0462), (y + 0.0140, 0.0440)], BESI, 26, z=-0.0120))
    a(prisma('badan', [(-0.1120, -0.0480), (-0.1120, 0.0100), (-0.0900, 0.0190), (0.1900, 0.0190), (0.1900, -0.0500), (0.0300, -0.0520)], -0.0230, 0.0230, BESI, 0.0030))
    a(kotak('alas', (-0.0320, 0.0320), (0.0200, 0.1750), (0.0180, 0.0240), BESI, 0.0020))
    # piring peluru bulat yang rata, berusuk di tepi
    piring = [(0.0220, 0.0), (0.0220, 0.1050), (0.0250, 0.1110), (0.0520, 0.1120), (0.0570, 0.1080), (0.0600, 0.0950), (0.0620, 0.0400), (0.0680, 0.0380), (0.0690, 0.0300), (0.0690, 0.0)]
    a(larik('piring', piring, (0, 0.0950, B0), BESI, (0, 0, 1), 40))
    for i in range(24):
        from mathutils import Matrix
        b = kotak('rusuk', (-0.0016, 0.0016), (0.0600, 0.1060), (0.0585, 0.0612), BESI, 0)
        b.data.transform(Matrix.Translation((0, 0.0950, 0)) @ Matrix.Rotation(i * 6.28319 / 24, 4, 'Z'))
        a(b)
    a(sapu('pengadang', titik(lengkung([(0.0330, -0.0520), (0.0330, -0.0700), (0.0230, -0.0880), (0.0020, -0.0940), (-0.0180, -0.0880), (-0.0300, -0.0740), (-0.0340, -0.0600)])), (0.0060, 0.0015), BESI, eks=3, n=8))
    a(larik('kokang', [(0.0220, 0.0045), (0.0360, 0.0045), (0.0365, 0.0080), (0.0560, 0.0080), (0.0570, 0.0)], (0, 0.0100, B0 - 0.0100), KELULI, (1, 0, 0), 12))
    a(prisma('daun_bidik', [(-0.0800, 0.0180), (-0.0300, 0.0180), (-0.0300, 0.0230), (-0.0760, 0.0230), (-0.0760, 0.0780), (-0.0800, 0.0780)], -0.0100, 0.0100, BESI, 0.0008))
    a(prisma('pejera', [(0.7300, 0.0200), (0.7460, 0.0200), (0.7400, 0.0620), (0.7360, 0.0620)], -0.0016, 0.0016, BESI, 0))
    # silinder gas di bawah sarung, kaki penyangga terbuka
    for s in (-1, 1):
        p, q = V((s * 0.0250, 0.6600, B0 - 0.0450)), V((s * 0.1350, 0.7200, B0 - 0.3100))
        d = (q - p)
        a(larik('kaki', [(0, 0.0), (0, 0.0070), (d.length * 0.96, 0.0055), (d.length * 0.965, 0.0120), (d.length, 0.0090), (d.length, 0.0)], p, BESI, d.normalized(), 10))
    a(laras('gelang_kaki', [(0.6480, 0.0), (0.6480, 0.0460), (0.6700, 0.0460), (0.6700, 0.0)], BESI, 24, z=-0.0120))
    a(buntut('plat_buntut', [((-0.3700, -0.0300), (-0.3600, -0.1420), 0.0226), ((-0.3705, -0.0290), (-0.3605, -0.1430), 0.0232), ((-0.3750, -0.0295), (-0.3650, -0.1430), 0.0232), ((-0.3765, -0.0315), (-0.3665, -0.1410), 0.0214)], BESI, 2.6, 0.2))
    return [jala.gabung('kayu', kayu), jala.gabung('besi', o), raifel.picu()]


GENGGAM = {'genggam_kanan': (0, -0.066, B0 - 0.040)}
SENJATA = {
    'smle': dict(bina=smle, n=2048, asal=dict(raifel.ASAL), pegang=[(0.31, 0.08, 0.6), (-0.075, 0.045, 0.6)], segi={'kayu': 270, 'besi': 400, 'bolt': 60, 'kelopak': 20}, cat=dict(kayu='#4e2d1b', besi='#232527', rusuk=rusuk_smle),
                 kosong={'hujung': (0, 0.7760, B0), 'pejera': (0, 0.7635, B0 + SMLE), 'pembidik': (0, 0.1985, B0 + SMLE), 'genggam_kiri': (0, 0.330, B0 - 0.0350), **GENGGAM}),
    'arisaka': dict(bina=arisaka, pegang=[(0.33, 0.08, 0.6), (-0.07, 0.04, 0.6)], segi={'kayu': 280, 'besi': 470}, asal={'picu': (0, 0.002, B0 - 0.048)}, cat=dict(kayu='#6a4426', besi='#25272b'),
                    kosong={'hujung': (0, 0.8600, B0), 'genggam_kiri': (0, 0.330, B0 - 0.0335), **GENGGAM}),
    'lewis': dict(bina=lewis, segi={'kayu': 150, 'besi': 600}, asal={'picu': (0, 0.002, B0 - 0.050)}, kosong={'hujung': (0, 0.8810, B0), 'genggam_kiri': (0, 0.330, B0 - 0.0560), 'genggam_kanan': (0, -0.052, B0 - 0.090)}, cat=dict(kayu='#553521')),
}

if __name__ == '__main__':
    S.jalankan(SENJATA, sys.argv[1:])
