"""Membina model Bren Mk I. Asalan pada picu, muncung ke +Y dan atas ke +Z (menjadi -Z dan +Y dalam glTF).

    python alat/model/bren.py bentuk      jala, pecahan UV dan bayang sentuhan
    python alat/model/bren.py cat         tekstur, bahan dan nod kosong
    python alat/model/bren.py jauh        versi jauh, kemudian eksport binaan/model/bren.glb

Ukuran: panjang 1156 mm (spesifikasi yang diterbitkan). Bentuk sisi diukur daripada gambar REL/10167 dan REL/02493,
Australian War Memorial. Gambar itu hanya untuk perbandingan dan tidak digunakan dalam permainan.
Ciri Mk I: kelopak melengkung di atas, garis bidik di sebelah kiri kelopak, dram pembidik, pemegang kayu untuk membawa,
laras depan keluli tidak bercat, kaki penyangga. Tiada tanda pembuat.
"""
import math
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector as V

import jala
import raifel
import senapang as S
from raifel import condong, gelung, kotak, larik, licin, lof, prisma, sapu
from senapang import B0, BESI, KAYU, KELULI, LUBANG, titik

BAHAGIAN = ['kayu', 'besi', 'kelopak', 'picu', 'bipod']
SISI, BIDIK = -0.0280, 0.0450                # garis bidik: di kiri kelopak, dan di atas paksi laras
PAKSI_KAKI = (0, 0.4790, B0 - 0.0560)
ASAL = {'kelopak': (0, 0.066, B0 + 0.034), 'picu': (0, 0.002, B0 - 0.062), 'bipod': PAKSI_KAKI}
KOSONG = {'hujung': (0, 0.7620, B0), 'pejera': (SISI, 0.6400, B0 + BIDIK), 'pembidik': (SISI, -0.1355, B0 + BIDIK),
          'genggam_kanan': (0, -0.062, B0 - 0.095), 'genggam_kiri': (0, 0.300, B0 - 0.052)}


def lengkung(yz, n=4):
    return [(p.y, p.z) for p in licin([(0, y, z) for y, z in yz], n)]


def kayu():
    b = [((-0.1460, -0.0010), (-0.1460, -0.0520), 0.0160), ((-0.1800, -0.0020), (-0.1800, -0.0530), 0.0163), ((-0.2150, -0.0050), (-0.2100, -0.0570), 0.0168), ((-0.2400, -0.0045), (-0.2330, -0.0630), 0.0174),
         ((-0.2620, 0.0030), (-0.2580, -0.0725), 0.0184), ((-0.2820, 0.0085), (-0.2780, -0.0835), 0.0194), ((-0.3020, 0.0098), (-0.2980, -0.0930), 0.0200), ((-0.3220, 0.0045), (-0.3180, -0.1010), 0.0206), ((-0.3420, -0.0015), (-0.3360, -0.1090), 0.0210), ((-0.3690, -0.0035), (-0.3590, -0.1195), 0.0214)]
    buntut = lof('buntut', [condong(p, q, w, 2.7, 0.18, 24) for p, q, w in b], KAYU)
    # genggaman tangan kanan
    g = [(0, -0.0560, B0 - 0.0500), (0, -0.0590, B0 - 0.0700), (0, -0.0625, B0 - 0.0900), (0, -0.0645, B0 - 0.1200), (0, -0.0655, B0 - 0.1500), (0, -0.0655, B0 - 0.1575), (0, -0.0655, B0 - 0.1590)]
    lebar = [(0.0150, 0.0300), (0.0155, 0.0265), (0.0165, 0.0235), (0.0170, 0.0240), (0.0178, 0.0275), (0.0172, 0.0270), (0.0140, 0.0235)]
    genggam = sapu('genggam', g, lambda u: lebar[round(u * 6)], KAYU, eks=2.6, n=18)
    # pemegang untuk membawa, sedikit condong
    p, q = V((0.0040, 0.1860, B0 + 0.0800)), V((0.0040, 0.2760, B0 + 0.0635))
    n = (q - p).length
    pemegang = larik('pemegang', [(0, 0.0), (0, 0.0145), (0.004, 0.0162), (0.012, 0.0150), (0.030, 0.0160), (0.050, 0.0166), (0.070, 0.0152), (0.084, 0.0128), (n, 0.0136), (n, 0.0)], p, KAYU, q - p, 16)
    return jala.gabung('kayu', [buntut, genggam, pemegang])


def besi():
    o = []
    a = o.append
    # plat buntut dan jalur besi di sisi buntut
    a(lof('plat_buntut', [condong(p, q, w, 2.9, 0.16, 24) for p, q, w in (((-0.3680, -0.0020), (-0.3580, -0.1205), 0.0214), ((-0.3690, -0.0010), (-0.3590, -0.1215), 0.0224), ((-0.3860, -0.0030), (-0.3800, -0.1215), 0.0226), ((-0.3920, -0.0060), (-0.3860, -0.1190), 0.0216), ((-0.3940, -0.0110), (-0.3885, -0.1140), 0.0186))], BESI))
    for s in (-1, 1):
        a(kotak('jalur', sorted((s * 0.0140, s * 0.0186)), (-0.2520, -0.1400), (-0.0330, -0.0200), BESI, 0.0012))
        a(larik('skru', [(0.0170, 0.0050), (0.0202, 0.0050), (0.0208, 0.0042), (0.0208, 0.0)], (0, -0.3180, B0 - 0.0520), BESI, (s, 0, 0), 10))
    a(sapu('engsel', titik([(-0.3260, -0.0990), (-0.3020, -0.0900), (-0.2760, -0.0800)]), (0.0140, 0.0060), BESI, eks=3.0, n=10))
    # badan
    a(prisma('badan', [(-0.1440, -0.0520), (-0.1440, 0.0120), (-0.1400, 0.0150), (0.1700, 0.0150), (0.2030, 0.0040), (0.2030, -0.0540), (0.0350, -0.0550), (-0.1380, -0.0550)], -0.0186, 0.0186, BESI, 0.0020))
    a(prisma('ruang_kelopak', [(-0.0080, 0.0130), (-0.0080, 0.0280), (0.0080, 0.0350), (0.1500, 0.0350), (0.1600, 0.0290), (0.1600, 0.0130)], -0.0172, 0.0172, BESI, 0.0018))
    a(prisma('tutup', [(0.1550, 0.0130), (0.1550, 0.0320), (0.1700, 0.0330), (0.2400, 0.0200), (0.2400, 0.0130)], -0.0125, 0.0125, BESI, 0.0014))       # penutup gelongsor yang bergerigi
    for i in range(6):
        y = 0.1760 + i * 0.0100
        a(kotak('gerigi', (-0.0110, 0.0110), (y - 0.0018, y + 0.0018), (0.0290 - (y - 0.17) * 0.186, 0.0345 - (y - 0.17) * 0.186), BESI, 0))
    a(sapu('selak', titik([(0.0000, 0.0300), (-0.0020, 0.0440), (-0.0060, 0.0580)]), lambda u: (0.0070 - 0.0020 * u, 0.0026), BESI, eks=3.0, n=8))        # selak kelopak
    a(larik('pin_belakang', [(-0.0202, 0.0), (-0.0202, 0.0062), (0.0202, 0.0062), (0.0202, 0.0)], (0, -0.1330, B0 + 0.0020), BESI, (1, 0, 0), 10))
    # pemegang bolt di kanan, dilipat ke badan
    a(kotak('landasan', (0.0180, 0.0202), (-0.1050, 0.0520), (-0.0365, -0.0235), BESI, 0))
    a(larik('engkol', [(-0.1020, 0.0), (-0.1020, 0.0066), (-0.0990, 0.0078), (-0.0450, 0.0060), (-0.0420, 0.0086), (-0.0360, 0.0086), (-0.0340, 0.0050), (0.0480, 0.0040), (0.0490, 0.0)], (0.0250, 0, B0 - 0.0300), BESI, n=10))
    # tuil laras di kiri
    a(sapu('tuil', [(-0.0215, 0.1720, B0 - 0.0040), (-0.0225, 0.1720, B0 - 0.0400), (-0.0225, 0.1735, B0 - 0.0760), (-0.0235, 0.1760, B0 - 0.0840)], (0.0024, 0.0070), BESI, eks=3.4, n=10))
    a(larik('nat', [(0.2000, 0.0168), (0.2015, 0.0182), (0.2180, 0.0182), (0.2195, 0.0168)], (0, 0, B0), BESI, n=16))
    # laras bercat, kolar dan lengan pemegang
    a(larik('laras', [(0.1950, 0.0150), (0.2500, 0.0150), (0.2510, 0.0134), (0.3450, 0.0128), (0.4950, 0.0118)], (0, 0, B0), BESI, n=20))
    kolar = larik('kolar', [(0.2980, 0.0), (0.2980, 0.0150), (0.2992, 0.0162), (0.3408, 0.0162), (0.3420, 0.0150), (0.3420, 0.0)], (0, 0, B0), BESI, n=20)
    a(kolar)
    a(sapu('lengan', [(0, 0.3280, B0 + 0.0120), (0, 0.3230, B0 + 0.0300), (0.0010, 0.3130, B0 + 0.0440), (0.0030, 0.2990, B0 + 0.0560), (0.0040, 0.2840, B0 + 0.0630)], lambda u: (0.0052, 0.0110 - 0.0030 * u), BESI, eks=3.0, n=10))
    p, q = V((0.0040, 0.1860, B0 + 0.0800)), V((0.0040, 0.2760, B0 + 0.0635))
    d = (q - p).normalized()
    a(larik('cincin', [(-0.0010, 0.0), (-0.0010, 0.0140), (0.0010, 0.0150), (0.0070, 0.0168), (0.0095, 0.0160), (0.0095, 0.0)], q, BESI, d, 16))
    a(larik('hujung_pemegang', [(-0.0030, 0.0), (-0.0030, 0.0110), (0.0010, 0.0140)], p, BESI, d, 14))
    # silinder gas di bawah laras
    a(prisma('gelongsor', [(0.2000, -0.0540), (0.2000, -0.0200), (0.3180, -0.0200), (0.3240, -0.0240), (0.3240, -0.0540)], -0.0150, 0.0150, BESI, 0.0022))
    a(larik('silinder', [(0.3200, 0.0140), (0.4050, 0.0140), (0.4065, 0.0125), (0.4070, 0.0090), (0.4330, 0.0090), (0.4335, 0.0150), (0.4390, 0.0150), (0.4395, 0.0095), (0.4450, 0.0095)], (0, 0, B0 - 0.0360), BESI, n=16))
    for i in range(4):
        for s in (-1, 1):
            a(kotak('liang', sorted((s * 0.0105, s * 0.0138)), (0.3580 + i * 0.0090, 0.3625 + i * 0.0090), (-0.0370, -0.0290), LUBANG, 0))
    a(larik('pangkal_kaki', [(0.4400, 0.0), (0.4400, 0.0146), (0.4412, 0.0158), (0.4868, 0.0158), (0.4880, 0.0146), (0.4880, 0.0)], (0, 0, B0 - 0.0330), BESI, n=16))
    for y in (0.1650, 0.3620):          # gelang untuk tali
        a(prisma('cuping', [(y - 0.0110, -0.0530), (y + 0.0110, -0.0530), (y + 0.0050, -0.0640), (y - 0.0050, -0.0640)], -0.0035, 0.0035, BESI, 0))
        a(gelung('gelung', y, -0.0590, 0.0120, 0.0130, 0.0018, 0.002, dalam=0.0040))
    # laras depan yang tidak bercat: blok gas, laras, penyorok kilat berbentuk corong
    a(larik('gelang_gas', [(0.4900, 0.0), (0.4900, 0.0142), (0.4912, 0.0152), (0.5318, 0.0148), (0.5330, 0.0136), (0.5330, 0.0)], (0, 0, B0), KELULI, n=22))
    a(prisma('blok_gas', [(0.4915, -0.0080), (0.5290, -0.0080), (0.5290, -0.0340), (0.5200, -0.0460), (0.5020, -0.0460), (0.4915, -0.0380)], -0.0105, 0.0105, KELULI, 0.0020))
    a(larik('pengatur', [(-0.0150, 0.0), (-0.0150, 0.0070), (-0.0140, 0.0078), (0.0140, 0.0078), (0.0150, 0.0070), (0.0150, 0.0)], (0, 0.5080, B0 - 0.0330), KELULI, (1, 0, 0), 14))
    a(larik('corong', [(0.5300, 0.0112), (0.5700, 0.0104), (0.6900, 0.0104), (0.7000, 0.0112), (0.7400, 0.0146), (0.7605, 0.0156), (0.7620, 0.0150), (0.7620, 0.0116), (0.7400, 0.0074)], (0, 0, B0), KELULI, n=22))
    a(larik('lubang_laras', [(0.7401, 0.0), (0.7402, 0.0075)], (0, 0, B0), LUBANG, n=22))
    # pejera di kiri laras
    a(larik('tapak_pejera', [(0.6290, 0.0100), (0.6300, 0.0122), (0.6500, 0.0122), (0.6510, 0.0100)], (0, 0, B0), KELULI, n=20))
    a(sapu('tiang_pejera', [(-0.0040, 0.6400, B0 + 0.0090), (-0.0160, 0.6400, B0 + 0.0200), (-0.0255, 0.6400, B0 + 0.0290), (SISI, 0.6400, B0 + 0.0360)], (0.0085, 0.0034), KELULI, (0, 1, 0), 3.4, 10))
    a(prisma('bilah_pejera', [(0.6350, 0.0340), (0.6450, 0.0340), (0.6420, BIDIK), (0.6380, BIDIK)], SISI - 0.0010, SISI + 0.0010, KELULI, 0))
    for s in (-1, 1):
        a(prisma('telinga', [(0.6330, 0.0330), (0.6470, 0.0330), (0.6460, 0.0470), (0.6340, 0.0470)], *sorted((SISI + s * 0.0056, SISI + s * 0.0076)), KELULI, 0))
    # pembidik: dram di kiri badan, lengan ke belakang, plat berlubang
    a(larik('dram', [(-0.0180, 0.0085), (-0.0225, 0.0085), (-0.0230, 0.0170), (-0.0240, 0.0180), (-0.0325, 0.0180), (-0.0335, 0.0170), (-0.0338, 0.0080), (-0.0360, 0.0076), (-0.0360, 0.0)], (0, -0.0530, B0 - 0.0030), BESI, (1, 0, 0), 16))
    a(prisma('lengan_bidik', [(-0.1370, 0.0240), (-0.1370, 0.0300), (-0.0300, 0.0320), (-0.0220, 0.0290), (-0.0220, 0.0160), (-0.0660, 0.0140), (-0.0720, 0.0230)], SISI - 0.0045, SISI + 0.0045, BESI, 0.0010))
    a(kotak('tapak_bidik', (SISI, -0.0150), (-0.0400, -0.0240), (0.0100, 0.0280), BESI, 0))
    plat = raifel.plat_lubang('plat_bidik', -0.1370, -0.1340, 0.0068, 0.0260, 0.0520, BIDIK, 0.0022, BESI, 18)
    plat.data.transform(Matrix.Translation((SISI, 0, 0)))
    a(plat)
    # pengadang picu
    a(sapu('pengadang', titik(lengkung([(0.0290, -0.0530), (0.0280, -0.0700), (0.0190, -0.0880), (0.0040, -0.0950), (-0.0130, -0.0930), (-0.0270, -0.0850), (-0.0360, -0.0720)])), (0.0055, 0.0014), BESI, eks=3.4, n=8))
    a(kotak('bawah', (-0.0125, 0.0125), (-0.0860, 0.0350), (-0.0600, -0.0530), BESI, 0.0016))
    return jala.gabung('besi', o)


BELAKANG = [(0.0230, 0.0300), (0.0265, 0.0720), (0.0350, 0.1080), (0.0500, 0.1480), (0.0720, 0.1840), (0.1010, 0.2150), (0.1160, 0.2230)]
DEPAN = [(0.1120, 0.0300), (0.1150, 0.0700), (0.1250, 0.1000), (0.1430, 0.1290), (0.1690, 0.1560)]


def kelopak():
    b, d = lengkung(BELAKANG[:-1], 2), lengkung(DEPAN, 2)
    badan = prisma('badan', b + list(reversed(d)), -0.0134, 0.0134, BESI, 0.0018)
    # tapak kelopak di hujung atas, dan bibir di bawah
    p, q = V((0, *b[-1])), V((0, *d[-1]))
    n = (q - p).normalized()
    t = V((0, -n.z, n.y))
    sudut = [p - n * 0.0014 - t * 0.0010, q + n * 0.0014 - t * 0.0010, q + n * 0.0014 + t * 0.0036, p - n * 0.0014 + t * 0.0036]
    tapak = prisma('tapak', [(v.y, v.z) for v in sudut], -0.0146, 0.0146, BESI, 0.0008)
    return jala.gabung('kelopak', [badan, tapak])


def rusuk(pos):
    """Dua alur melengkung yang ditekan pada sisi kelopak, mengikut lengkungnya."""
    z = pos[..., 2] - B0
    zb, yb = np.array([z_ for _, z_ in BELAKANG[:-1]]), np.array([y_ for y_, _ in BELAKANG[:-1]])
    zd, yd = np.array([z_ for _, z_ in DEPAN]), np.array([y_ for y_, _ in DEPAN])
    k = (pos[..., 1] - np.interp(z, zb, yb)) / np.maximum(np.interp(z, zd, yd) - np.interp(z, zb, yb), 0.01)
    r = sum(np.clip(1.5 - np.abs(k - q) / 0.030, 0, 1) for q in (0.20, 0.72))
    return r * (np.abs(pos[..., 0]) > 0.0118) * (z > 0.045) * (z < 0.200)


def picu():
    return sapu('picu', titik(lengkung([(0.0060, -0.0560), (0.0030, -0.0650), (-0.0010, -0.0740), (-0.0005, -0.0820), (0.0040, -0.0890)])), lambda u: (0.0036 - 0.0006 * u, 0.0028 - 0.0012 * u), BESI, eks=2.8, n=10)


def bipod():
    """Kaki penyangga yang terbuka. Berputar pada PAKSI_KAKI apabila senapang dibawa."""
    y0, z0 = PAKSI_KAKI[1], PAKSI_KAKI[2] - B0
    o = [kotak('kuk', (-0.0150, 0.0150), (y0 - 0.0140, y0 + 0.0140), (z0 - 0.0200, z0 + 0.0140), BESI, 0.0030),
         larik('paksi', [(-0.0210, 0.0), (-0.0210, 0.0070), (0.0210, 0.0070), (0.0210, 0.0)], (0, y0, B0 + z0 - 0.0060), BESI, (1, 0, 0), 14)]
    for s in (-1, 1):
        a, b = V((s * 0.0160, y0, B0 + z0 - 0.0100)), V((s * 0.1180, y0 + 0.0180, B0 - 0.3020))
        d = (b - a).normalized()
        k = (b - a).length
        o.append(larik('kaki', [(0, 0.0), (0, 0.0100), (0.004, 0.0112), (0.030, 0.0112), (0.034, 0.0094), (k * 0.66, 0.0080), (k * 0.665, 0.0098), (k * 0.70, 0.0098), (k * 0.705, 0.0064), (k - 0.004, 0.0056), (k, 0.0)], a, BESI, d, 10))
        o.append(sapu('tapak', [b + V((0, y, z)) for y, z in ((-0.0290, 0.0060), (-0.0140, 0.0010), (0.0000, 0.0000), (0.0150, 0.0010))], lambda u: (0.0130 - 0.0050 * abs(u - 0.4), 0.0022), BESI, eks=2.6, n=10))
        o.append(larik('taji', [(0, 0.0040), (0.0100, 0.0008)], b, BESI, (0, 0, -1), 8))
    return jala.gabung('bipod', o)


def peringkat_bentuk():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S.peringkat_bentuk('bren', [kayu(), besi(), kelopak(), picu(), bipod()], {'bipod': 0.7})


def peringkat_cat():
    S.peringkat_cat('bren', BAHAGIAN, ASAL, KOSONG, 1024, [(0.30, 0.05, 0.5), (-0.06, 0.03, 0.6)], rusuk=rusuk, kayu='#4c2e1d')


def peringkat_jauh():
    S.peringkat_jauh('bren', BAHAGIAN, KOSONG, {'kayu': 120, 'besi': 420, 'kelopak': 50, 'bipod': 140})


if __name__ == '__main__':
    S.jalan(sys.argv[1:], {'bentuk': peringkat_bentuk, 'cat': peringkat_cat, 'jauh': peringkat_jauh})
