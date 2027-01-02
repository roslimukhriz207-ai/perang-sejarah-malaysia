"""Membina model Lee-Enfield No. 4 Mk I. Asalan pada picu, muncung ke +Y dan atas ke +Z (menjadi -Z dan +Y dalam glTF).

    python alat/model/raifel.py bentuk      jala, pecahan UV dan bayang sentuhan
    python alat/model/raifel.py cat         tekstur, bahan dan nod kosong
    python alat/model/raifel.py jauh        versi jauh, kemudian eksport binaan/model/raifel-no4.glb

Ukuran: panjang 1.128 m dan laras 640 mm (spesifikasi rasmi). Bentuk sisi diukur daripada gambar REL/16298 dan REL/04420,
Australian War Memorial. Gambar itu hanya untuk perbandingan dan tidak digunakan dalam permainan.
Ciri No. 4: muncung terdedah, sangkar pejera, pembidik lubang di belakang badan, dua gelang laras. Tiada tanda pembuat.
Raifel jenis lain ialah fail baharu yang memakai nama nod yang sama.
"""
import math
import sys

import bpy
import bmesh  # selepas bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.kdtree import KDTree
from scipy import ndimage
from scipy.spatial import cKDTree

import badan
import jala
import jauh
import tekstur as T

KERJA = badan.KERJA
B0 = 0.070                                  # tinggi paksi laras di atas picu
KAYU, BESI, LOYANG, WEB, LUBANG, KELOPAK = range(1, 7)
BAHAGIAN = ['kayu', 'besi', 'bolt', 'kelopak', 'picu', 'tali', 'pembidik_plat']
ASAL = {'bolt': (0, 0, B0), 'kelopak': (0, 0.078, B0 - 0.045), 'picu': (0, 0.002, B0 - 0.048)}     # titik putaran atau gelongsor
KOSONG = {'hujung': (0, 0.772, B0), 'pejera': (0, 0.718, B0 + 0.0245), 'pembidik': (0, -0.0104, B0 + 0.0245),
          'genggam_kanan': (0, -0.066, B0 - 0.040), 'genggam_kiri': (0, 0.330, B0 - 0.033)}
V = Vector


# ---------- bentuk asas ----------
def _gelang_uv(o, gelang, tutup, panel):
    """UV dalam meter untuk jala yang dibina daripada gelang bucu; sambungan UV di bucu 0."""
    uv = o.data.uv_layers.new(name='UVMap')
    n = len(gelang[0])
    lebar, jauh = [], [0.0]
    for g in gelang:
        a = [0.0]
        for i in range(n):
            a.append(a[-1] + (g[(i + 1) % n] - g[i]).length)
        lebar.append([x - a[-1] / 2 for x in a])
    pusat = [sum(g, V()) / n for g in gelang]
    for j in range(1, len(gelang)):
        beza = max((pusat[j] - pusat[j - 1]).length, max((gelang[j][i] - gelang[j - 1][i]).length for i in range(n)) * 0.999)
        jauh.append(jauh[-1] + beza)
    k = 0
    for j in range(len(gelang) - 1):
        for i in range(n):
            for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)):
                uv.data[k].uv = (lebar[b][a], jauh[b])
                k += 1
    if tutup:
        for g in (gelang[0], gelang[-1]):
            c = sum(g, V()) / n
            ex = (g[0] - c).normalized()
            nor = sum(((g[i] - c).cross(g[(i + 1) % n] - c) for i in range(n)), V()).normalized()
            ey = nor.cross(ex)
            for v in (g if g is gelang[-1] else reversed(g)):
                uv.data[k].uv = ((v - c).dot(ex), (v - c).dot(ey))
                k += 1
    jala.tanda_panel(o, panel)


def lof(nama, gelang, panel, tutup=True):
    """Kulit melalui beberapa gelang yang sama bilangan bucunya."""
    n, m = len(gelang[0]), len(gelang)
    muka = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m - 1) for i in range(n)]
    if tutup:
        muka += [tuple(reversed(range(n))), tuple(range((m - 1) * n, m * n))]
    o = jala.objek(nama, ([v for g in gelang for v in g], muka))
    _gelang_uv(o, gelang, tutup, panel)
    b = jala.baca(o)
    bmesh.ops.recalc_face_normals(b, faces=list(b.faces))
    b.to_mesh(o.data)
    b.free()
    return o


def keratan(y, w, belah, atas, bawah, n_atas=2.2, n_bawah=2.6, n=28):
    """Gelang keratan rentas pada y: separuh lebar w, garis belah, had atas dan bawah (semuanya dari paksi laras)."""
    g = []
    for i in range(n):
        a = -math.pi / 2 + 2 * math.pi * i / n
        c, s = math.cos(a), math.sin(a)
        e = 2 / (n_atas if s > 0 else n_bawah)
        x = w * math.copysign(abs(c) ** e, c)
        z = belah + ((atas - belah) if s > 0 else (belah - bawah)) * math.copysign(abs(s) ** e, s)
        g.append(V((x, y, z + B0)))
    return g


def condong(atas, bawah, w, eks=2.4, runcing=0.0, n=28):
    """Gelang condong antara titik atas (y, z) dan titik bawah (y, z), untuk buntut. runcing: bahagian atas lebih nipis."""
    p, q = V((0, atas[0], atas[1] + B0)), V((0, bawah[0], bawah[1] + B0))
    g = []
    for i in range(n):
        a = -math.pi / 2 + 2 * math.pi * i / n
        c, s = math.cos(a), math.sin(a)
        t = (1 + math.copysign(abs(s) ** (2 / eks), s)) / 2
        x = w * math.copysign(abs(c) ** (2 / eks), c) * (1 - runcing * max(t - 0.35, 0) / 0.65)
        g.append(q.lerp(p, t) + V((x, 0, 0)))
    return g


def licin(titik, n):
    """Lengkung Catmull-Rom melalui titik."""
    t = [V(x) for x in titik]
    t = [2 * t[0] - t[1]] + t + [2 * t[-1] - t[-2]]
    keluar = []
    for i in range(1, len(t) - 2):
        for k in range(n):
            u = k / n
            a, b, c, d = t[i - 1:i + 3]
            keluar.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return keluar + [t[-2]]


def sapu(nama, titik, saiz, panel, sisi=(1, 0, 0), eks=2.0, n=10):
    """Sapukan keratan (separuh lebar, separuh tebal) sepanjang laluan. saiz: satu pasangan, atau fungsi(0..1)."""
    titik = [V(t) for t in titik]
    f = saiz if callable(saiz) else (lambda u: saiz)
    gelang = []
    for i, p in enumerate(titik):
        t = (titik[min(i + 1, len(titik) - 1)] - titik[max(i - 1, 0)]).normalized()
        a = V(sisi)
        a = (a - t * a.dot(t)).normalized()
        b = t.cross(a)
        w, h = f(i / (len(titik) - 1))
        g = []
        for k in range(n):
            q = 2 * math.pi * (k + 0.5) / n
            c, s = math.cos(q), math.sin(q)
            g.append(p + a * w * math.copysign(abs(c) ** (2 / eks), c) + b * h * math.copysign(abs(s) ** (2 / eks), s))
        gelang.append(g)
    return lof(nama, gelang, panel)


def larik(nama, profil, pusat, panel, paksi=(0, 1, 0), n=20):
    """Bentuk putaran: profil = [(jarak sepanjang paksi, jejari)]. Jejari 0 ditutup dengan muka kecil."""
    d = V(paksi).normalized()
    a = d.orthogonal().normalized()
    b = d.cross(a)
    return lof(nama, [[V(pusat) + d * y + (a * math.cos(2 * math.pi * i / n) + b * math.sin(2 * math.pi * i / n)) * max(r, 1e-4) for i in range(n)] for y, r in profil], panel)


def _serong(b, lebar, tapis=lambda e: True):
    tepi = [e for e in b.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(35) and tapis(e)]
    if lebar and tepi:
        bmesh.ops.bevel(b, geom=tepi, offset=lebar, segments=2, profile=0.6, affect='EDGES', clamp_overlap=True)


def _petak_uv(o, panel):
    jala.uv_buka(o, lambda f: max(range(6), key=lambda i: f.normal[i % 3] * (1 if i < 3 else -1)))
    jala.tanda_panel(o, panel)
    return o


def prisma(nama, sisi, x0, x1, panel, serong=0.0008):
    """Bentuk sisi [(y, z dari paksi laras)] yang diberi ketebalan dari x0 ke x1, dengan tepi serong."""
    b = bmesh.new()
    kiri = [b.verts.new((x0, y, z + B0)) for y, z in sisi]
    kanan = [b.verts.new((x1, y, z + B0)) for y, z in sisi]
    b.faces.new(kiri)
    b.faces.new(list(reversed(kanan)))
    n = len(sisi)
    for i in range(n):
        b.faces.new((kiri[i], kanan[i], kanan[(i + 1) % n], kiri[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(b, faces=list(b.faces))
    _serong(b, serong)
    return _petak_uv(jala.objek(nama, b), panel)


def kotak(nama, x, y, z, panel, serong=0.0008):
    return prisma(nama, [(y[0], z[0]), (y[1], z[0]), (y[1], z[1]), (y[0], z[1])], x[0], x[1], panel, serong)


def plat_lubang(nama, y0, y1, w, bawah, atas, lubang, r, panel, n=32):
    """Plat pembidik dengan lubang tembus yang sebenar."""
    luar = []
    for i in range(n):
        a = 2 * math.pi * i / n
        c, s = math.cos(a), math.sin(a)
        had = [w / abs(c) if abs(c) > 1e-6 else 9, (atas - lubang) / s if s > 1e-6 else ((bawah - lubang) / s if s < -1e-6 else 9)]
        t = min(had)
        if s > 0.3:                      # sudut atas yang bulat
            t = min(t, w * 1.12)
        luar.append((c * t, lubang + s * t))
    dalam = [(math.cos(2 * math.pi * i / n) * r, lubang + math.sin(2 * math.pi * i / n) * r) for i in range(n)]
    b = bmesh.new()
    g = [[b.verts.new((x, y, z + B0)) for x, z in lingkar] for lingkar, y in ((luar, y0), (dalam, y0), (dalam, y1), (luar, y1))]
    for j in range(4):
        for i in range(n):
            b.faces.new((g[j][i], g[j][(i + 1) % n], g[(j + 1) % 4][(i + 1) % n], g[(j + 1) % 4][i]))
    bmesh.ops.recalc_face_normals(b, faces=list(b.faces))
    return _petak_uv(jala.objek(nama, b), panel)


# ---------- bahagian ----------
def kayu():
    depan = [(-0.0140, 0.0205, -0.005, -0.0530), (0.000, 0.0211, -0.005, -0.0505), (0.035, 0.0214, -0.005, -0.0478), (0.080, 0.0214, -0.005, -0.0468), (0.124, 0.0214, -0.005, -0.0465),
             (0.133, 0.0213, 0.0022, -0.0458), (0.158, 0.0210, 0.0022, -0.0428), (0.190, 0.0204, 0.0022, -0.0385), (0.225, 0.0199, 0.0022, -0.0364), (0.300, 0.0193, 0.0022, -0.0349),
             (0.440, 0.0185, 0.0022, -0.0327), (0.560, 0.0177, 0.0022, -0.0296), (0.660, 0.0170, 0.0022, -0.0268), (0.7050, 0.0166, 0.0022, -0.0256), (0.7070, 0.0152, 0.0010, -0.0240)]
    bawah = lof('hulu', [keratan(y, w, belah - 0.0012, belah, b, 5.0, 2.7) for y, w, belah, b in depan], KAYU)
    atas = [(0.1585, 0.0192, 0.0192), (0.1605, 0.0204, 0.0205), (0.225, 0.0197, 0.0196), (0.300, 0.0191, 0.0186), (0.440, 0.0183, 0.0173), (0.560, 0.0175, 0.0161), (0.660, 0.0168, 0.0150), (0.7050, 0.0163, 0.0146), (0.7070, 0.0150, 0.0132)]
    tutup = lof('tutup_laras', [keratan(y, w, 0.0040, t, 0.0028, 2.25, 5.0) for y, w, t in atas], KAYU)
    b = [((-0.027, -0.0095), (-0.024, -0.0525), 0.0160), ((-0.036, -0.0110), (-0.031, -0.0530), 0.0165), ((-0.044, -0.0140), (-0.037, -0.0535), 0.0170), ((-0.062, -0.0200), (-0.052, -0.0545), 0.0171), ((-0.088, -0.0272), (-0.078, -0.0615), 0.0172),
         ((-0.112, -0.0335), (-0.1030, -0.0735), 0.0176), ((-0.122, -0.0360), (-0.1115, -0.0810), 0.0180), ((-0.128, -0.0374), (-0.1155, -0.0905), 0.0182), ((-0.134, -0.0386), (-0.1215, -0.0960), 0.0184),
         ((-0.142, -0.0400), (-0.1330, -0.0985), 0.0188), ((-0.158, -0.0418), (-0.1540, -0.1035), 0.0192), ((-0.190, -0.0440), (-0.1900, -0.1165), 0.0199), ((-0.240, -0.0480), (-0.2360, -0.1345), 0.0209),
         ((-0.300, -0.0520), (-0.2900, -0.1540), 0.0218), ((-0.3525, -0.0555), (-0.3360, -0.1690), 0.0224)]
    buntut = lof('buntut', [condong(a, c, w, 2.3 + 0.5 * min(max((-a[0] - 0.10) / 0.15, 0), 1), 0.32 * min(max((-a[0] - 0.10) / 0.12, 0), 1)) for a, c, w in b], KAYU)
    return jala.gabung('kayu', [bawah, tutup, buntut])


def gelung(nama, y, z, w, tinggi, jejari=0.0016, condong_=0.0, dalam=None):
    """Gelung dawai untuk anduh: keluar dari cuping (separuh lebar dalam), turun, melintang di bawah, naik semula."""
    d = w if dalam is None else dalam
    t = [(-d, y, z + B0), (-w, y - condong_ * 0.6, z - tinggi * 0.7 + B0), (-w * 0.8, y - condong_, z - tinggi + B0), (w * 0.8, y - condong_, z - tinggi + B0), (w, y - condong_ * 0.6, z - tinggi * 0.7 + B0), (d, y, z + B0)]
    return sapu(nama, licin(t, 4), (jejari, jejari), BESI, (0, 1, 0), n=8)


def badan_besi(a, pembidik=True):
    """Badan, soket buntut, pengadang picu dan plat buntut. Raifel No. 1 memakai bentuk yang sama tanpa pembidik di belakangnya."""
    # badan: gelang ruang, dinding, jambatan klip, blok belakang
    a(lof('ruang', [keratan(y, w, 0, t, b, 2.7, 2.7, 32) for y, w, t, b in ((0.1260, 0.0170, 0.0165, -0.018), (0.1275, 0.0182, 0.0182, -0.019), (0.1530, 0.0182, 0.0190, -0.019), (0.1555, 0.0182, 0.0196, -0.019), (0.1580, 0.0182, 0.0196, -0.019), (0.1590, 0.0174, 0.0188, -0.018))], BESI))
    a(prisma('dinding_kiri', [(-0.017, -0.016), (0.129, -0.016), (0.129, 0.0148), (0.066, 0.0148), (0.061, 0.0125), (0.012, 0.0125), (0.008, 0.0135), (-0.017, 0.0135)], -0.0182, -0.0120, BESI))
    a(prisma('dinding_kanan', [(-0.017, -0.016), (0.129, -0.016), (0.129, 0.0098), (0.122, 0.0104), (0.064, 0.0104), (0.060, 0.0060), (0.038, 0.0050), (0.034, -0.0036), (0.004, -0.0036), (0.000, 0.0040), (-0.017, 0.0070)], 0.0120, 0.0182, BESI))
    for s in (-1, 1):
        a(prisma('tiang_jambatan', [(0.0375, -0.012), (0.0610, -0.012), (0.0610, 0.0135), (0.0592, 0.0205), (0.0570, 0.0232), (0.0375, 0.0232)], *sorted((s * 0.0086, s * 0.0188)), BESI, 0.0010))
    a(kotak('jambatan', (-0.0100, 0.0100), (0.0385, 0.0590), (0.0112, 0.0172), BESI, 0.0008))
    a(prisma('blok_belakang', [(-0.0170, -0.016), (0.0015, -0.016), (0.0015, 0.0105), (0.0000, 0.0128), (-0.0170, 0.0128)], -0.0176, 0.0176, BESI, 0.0012))
    if pembidik:
        for s in (-1, 1):       # telinga pembidik
            a(prisma('telinga_pembidik', [(-0.0165, 0.0110), (0.0065, 0.0110), (0.0065, 0.0165), (0.0040, 0.0215), (0.0005, 0.0225), (-0.0145, 0.0225), (-0.0165, 0.0205)], *sorted((s * 0.0098, s * 0.0140)), BESI, 0.0009))
        a(larik('paksi_pembidik', [(-0.0150, 0.0), (-0.0150, 0.0022), (0.0150, 0.0022), (0.0150, 0.0)], (0, -0.0085, B0 + 0.0172), BESI, (1, 0, 0), 12))
        a(kotak('pembidik_600', (-0.0068, 0.0068), (-0.0095, 0.0060), (0.0176, 0.0196), BESI, 0.0005))
    # soket buntut, kunci keselamatan
    a(lof('soket', [condong(p, q, w, 3.0, 0, 28) for p, q, w in (((-0.0330, 0.0070), (-0.0310, -0.0540), 0.0172), ((-0.0318, 0.0086), (-0.0295, -0.0560), 0.0186), ((-0.0175, 0.0092), (-0.0095, -0.0560), 0.0190), ((-0.0160, 0.0080), (-0.0080, -0.0545), 0.0178))], BESI))
    a(larik('kunci', [(-0.0182, 0.0090), (-0.0222, 0.0090), (-0.0230, 0.0080), (-0.0230, 0.0)], (0, -0.0190, B0 - 0.0090), BESI, (1, 0, 0), 18))
    a(sapu('tuil_kunci', [(-0.0222, -0.0190, B0 - 0.009), (-0.0226, -0.0110, B0 - 0.003), (-0.0232, -0.0030, B0 + 0.0015)], lambda u: (0.0014, 0.0046 - 0.0014 * u), BESI, (1, 0, 0), 3.0, 10))
    # pengadang picu dan plat lantai
    a(sapu('pengadang', licin([(0, y, z + B0) for y, z in ((0.0350, -0.0490), (0.0345, -0.0620), (0.0305, -0.0760), (0.0185, -0.0880), (0.0020, -0.0922), (-0.0140, -0.0885), (-0.0245, -0.0745), (-0.0275, -0.0610), (-0.0262, -0.0500))], 5), (0.0056, 0.0013), BESI, eks=3.4, n=12))
    a(kotak('lantai', (-0.0070, 0.0070), (-0.0270, 0.0370), (-0.0530, -0.0480), BESI, 0.0008))
    a(kotak('bingkai_kelopak', (-0.0142, 0.0142), (0.0340, 0.1240), (-0.0490, -0.0440), BESI, 0.0008))
    a(gelung('gelung_kelopak', 0.1320, -0.0450, 0.0042, 0.0085, 0.0010))
    a(larik('skru_utama', [(-0.0478, 0.0056), (-0.0466, 0.0056), (-0.0440, 0.0050)], (0, 0.1440, B0), BESI, (0, 0, 1), 14))
    for x, y, z in ((0.0205, 0.0120, -0.0175),):
        a(larik('skru_sisi', [(-0.0010, 0.0048), (0.0010, 0.0048), (0.0016, 0.0040), (0.0016, 0.0)], (x, y, z + B0), BESI, (1, 0, 0), 14))
    # plat buntut loyang dan gelung anduh belakang
    a(lof('plat_buntut', [condong(p, q, w, 2.8, 0.30, 28) for p, q, w in (((-0.3524, -0.0552), (-0.3359, -0.1693), 0.0224), ((-0.3530, -0.0549), (-0.3365, -0.1697), 0.0228), ((-0.3552, -0.0552), (-0.3387, -0.1694), 0.0228), ((-0.3560, -0.0565), (-0.3395, -0.1680), 0.0216))], LOYANG))
    a(prisma('tapak_gelung', [(-0.2760, -0.1475), (-0.2540, -0.1395), (-0.2550, -0.1440), (-0.2620, -0.1510), (-0.2700, -0.1530)], -0.0060, 0.0060, BESI, 0.0008))
    a(gelung('gelung_belakang', -0.2650, -0.1500, 0.0165, 0.0155, condong_=0.004, dalam=0.0050))


def besi():
    o = []
    a = o.append
    # laras: hanya bahagian yang kelihatan; muncung berongga
    a(larik('laras', [(0.128, 0.0150), (0.160, 0.0150), (0.170, 0.0110), (0.700, 0.0088), (0.7340, 0.0086), (0.7345, 0.0078), (0.7705, 0.0073), (0.7720, 0.0062), (0.7720, 0.0046)], (0, 0, B0), BESI, n=24))
    a(larik('lubang', [(0.752, 0.0042), (0.7721, 0.0046)], (0, 0, B0), LUBANG, n=24))
    for s in (-1, 1):       # penahan bayonet di sisi muncung
        a(kotak('penahan', sorted((s * 0.0070, s * 0.0098)), (0.7365, 0.7435), (-0.0035, 0.0035), BESI, 0.0006))
    # tapak pejera, sangkar dan bilahnya
    a(lof('tapak_pejera', [keratan(y, w, 0, t, b, 2.6, 2.8, 24) for y, w, t, b in ((0.7070, 0.0108, 0.0100, -0.0108), (0.7082, 0.0120, 0.0112, -0.0118), (0.7300, 0.0120, 0.0112, -0.0118), (0.7312, 0.0108, 0.0100, -0.0108))], BESI))
    telinga = [(0.7095, -0.0060), (0.7313, -0.0060), (0.7313, 0.0235), (0.7300, 0.0278), (0.7265, 0.0300), (0.7143, 0.0300), (0.7108, 0.0278), (0.7095, 0.0235)]
    for s in (-1, 1):
        a(prisma('telinga', telinga, *sorted((s * 0.0098, s * 0.0127)), BESI, 0.0007))
    a(larik('skru_pejera', [(0.0, 0.0040), (0.0012, 0.0040), (0.0017, 0.0034), (0.0017, 0.0)], (0.0126, 0.7205, B0 + 0.0215), BESI, (1, 0, 0), 14))
    a(prisma('blok_pejera', [(0.7105, 0.0090), (0.7265, 0.0090), (0.7250, 0.0142), (0.7120, 0.0142)], -0.0040, 0.0040, BESI, 0.0005))
    a(prisma('bilah_pejera', [(0.7142, 0.0130), (0.7218, 0.0130), (0.7212, 0.0245), (0.7168, 0.0245)], -0.00075, 0.00075, BESI, 0.0))
    # dua gelang laras
    for nama, y0, y1, w0, w1, t0, t1, b0, b1 in (('gelang_depan', 0.6665, 0.6955, 0.0169, 0.0166, 0.0150, 0.0147, -0.0267, -0.0258), ('gelang_tengah', 0.4310, 0.4450, 0.0186, 0.0185, 0.0175, 0.0173, -0.0330, -0.0326)):
        k = 0.0017
        a(lof(nama, [keratan(y, w + d, 0.0022, t + d, b - d, 2.3, 2.7, 32) for y, w, t, b, d in ((y0, w0, t0, b0, 0), (y0 + 0.0002, w0, t0, b0, k - 0.0006), (y0 + 0.0010, w0, t0, b0, k), (y1 - 0.0010, w1, t1, b1, k), (y1 - 0.0002, w1, t1, b1, k - 0.0006), (y1, w1, t1, b1, 0))], BESI))
        t = (y0 + y1) / 2
        a(kotak('cuping', (-0.0052, 0.0052), (t - 0.0050, t + 0.0050), (b0 - 0.0085, b0 + 0.0010), BESI, 0.0012))
        a(larik('skru_gelang', [(-0.0078, 0.0), (-0.0078, 0.0030), (-0.0072, 0.0036), (0.0072, 0.0036), (0.0078, 0.0030), (0.0078, 0.0)], (0, t, B0 + b0 - 0.0050), BESI, (1, 0, 0), 12))
    a(gelung('gelung_depan', 0.4380, -0.0376, 0.0165, 0.0161, condong_=0.004, dalam=0.0060))
    badan_besi(a)
    return jala.gabung('besi', o)


def bolt():
    o = [larik('batang', [(-0.0300, 0.0080), (-0.0292, 0.0092), (0.1180, 0.0092), (0.1190, 0.0100), (0.1310, 0.0100)], (0, 0, B0), BESI, n=22)]
    # penegang berusuk di hujung belakang
    rusuk = [(-0.0455, 0.0), (-0.0455, 0.0078), (-0.0446, 0.0092)]
    for i in range(6):
        y = -0.0436 + i * 0.0024
        rusuk += [(y, 0.0092), (y + 0.0006, 0.0084), (y + 0.0012, 0.0084), (y + 0.0018, 0.0092)]
    o.append(larik('penegang', rusuk + [(-0.0290, 0.0092), (-0.0285, 0.0070)], (0, 0, B0), BESI, n=22))
    o.append(kotak('pencangkuk', (0.0040, 0.0112), (0.0780, 0.1270), (0.0052, 0.0098), BESI, 0.0008))
    # tangkai melengkung ke bawah dan tombol bulat
    tombol = V((0.0410, -0.0265, B0 - 0.0335))
    arah = V((0.62, -0.30, -0.72)).normalized()
    o.append(sapu('tangkai', licin([(0.0040, -0.0165, B0 + 0.0005), (0.0135, -0.0170, B0 - 0.0015), (0.0235, -0.0185, B0 - 0.0095), (0.0310, -0.0215, B0 - 0.0195), tuple(tombol - arah * 0.0065)], 4), lambda u: (0.0072 - 0.0028 * u, 0.0062 - 0.0018 * u), BESI, (0, 1, 0), 2.3, 12))
    r = 0.0098
    o.append(larik('tombol', [(-r * math.cos(math.pi * i / 10), r * math.sin(math.pi * i / 10)) for i in range(11)], tombol, BESI, arah, 18))
    return jala.gabung('bolt', o)


def pembidik_plat():
    """Plat berlubang yang berdiri. Berasingan, supaya boleh dikaburkan apabila mata pemain sangat dekat."""
    return plat_lubang('pembidik_plat', -0.0115, -0.0093, 0.0078, 0.0135, 0.0338, 0.0245, 0.0026, BESI)


def kelopak():
    sisi = [(0.0350, -0.0400), (0.0350, -0.0875), (0.0362, -0.0915), (0.0400, -0.0932), (0.0530, -0.0932), (0.1205, -0.0615), (0.1222, -0.0585), (0.1222, -0.0400)]
    return prisma('kelopak', sisi, -0.0125, 0.0125, KELOPAK, 0.0016)


def picu():
    t = licin([(0, y, z + B0) for y, z in ((0.0045, -0.0480), (0.0010, -0.0560), (-0.0042, -0.0660), (-0.0052, -0.0750), (-0.0020, -0.0825), (0.0040, -0.0868))], 4)
    return sapu('picu', t, lambda u: (0.0036 - 0.0006 * u, 0.0026 - 0.0013 * u), BESI, eks=2.8, n=10)


def tali():
    """Anduh kain web 30 mm yang kendur sedikit, dengan hujung dilipat dan diketip loyang."""
    p, q = V((0, -0.2690, -0.1640 + B0)), V((0, 0.4340, -0.0530 + B0))
    lalu = lambda u, d=0.0: p.lerp(q, u) + V((0, 0, -0.030 * 4 * u * (1 - u) + d))
    o = [sapu('web', [lalu(i / 36) for i in range(37)], (0.0150, 0.0010), WEB, eks=5.0, n=12)]
    for a, b in ((0.0, 0.135), (0.865, 1.0)):
        o.append(sapu('lipat', [lalu(a + (b - a) * i / 8, -0.0030 - 0.0014 * math.sin(math.pi * i / 8)) for i in range(9)], (0.0149, 0.0010), WEB, eks=5.0, n=12))
        u = b - 0.012 if a == 0 else a + 0.012
        c, t = lalu(u, -0.0015), (lalu(u + 0.01) - lalu(u - 0.01)).normalized()
        o.append(sapu('ketip', [c - t * 0.0035, c - t * 0.0030, c + t * 0.0030, c + t * 0.0035], lambda v: ((0.0164, 0.0036) if 0.2 < v < 0.8 else (0.0158, 0.0030)), LOYANG, eks=5.0, n=12))
    for u, d in ((0.0, 1), (1.0, -1)):      # lipatan yang membalut gelung
        c = lalu(u, -0.0015)
        o.append(larik('balut', [(-0.0148, 0.0), (-0.0148, 0.0028), (0.0148, 0.0028), (0.0148, 0.0)], c, WEB, (1, 0, 0), 14))
    return jala.gabung('tali', o)


# ---------- peringkat ----------
def licin_objek(o):
    """Normal licin dengan tepi tajam dikekalkan, berwajaran luas supaya permukaan rata kelihatan rata."""
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
    m = o.modifiers.new('wajar', 'WEIGHTED_NORMAL')
    m.keep_sharp, m.weight = True, 80
    bpy.ops.object.modifier_apply(modifier=m.name)


def peringkat_bentuk():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    o = [kayu(), besi(), bolt(), kelopak(), picu(), tali(), pembidik_plat()]
    for x in o:
        if x.name != 'kayu':
            for p in [x.data.uv_layers.active]:
                p.name = 'UVMap'
        licin_objek(x)
    n = {x.name: sum(len(p.vertices) - 2 for p in x.data.polygons) for x in o}
    print('segi tiga', sum(n.values()), n)
    berat = {'tali': 0.6}
    skala = T.susun(o, lambda x, muka: berat.get(x.name, 1.0), 0.003)
    bpy.context.scene['skala'] = skala
    print('piksel setiap mm', round(skala * 2048 / 1000, 2))
    T.bakar('raifel-ao', o, 1024, 'AO', sampel=40)
    KERJA.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(KERJA / 'raifel-bentuk.blend'))


def titik_tepi(o, sudut=24, langkah=0.0008):
    """Titik di sepanjang tepi cembung yang tajam: di situlah cat dan kayu haus."""
    b = jala.baca(o)
    t = []
    for e in b.edges:
        if len(e.link_faces) == 2 and e.is_convex and e.calc_face_angle(0) > math.radians(sudut):
            p, q = e.verts[0].co, e.verts[1].co
            k = max(int((q - p).length / langkah), 1)
            t += [tuple(p.lerp(q, i / k)) for i in range(k + 1)]
    b.free()
    return np.array(t)


def lukis(o, skala, n=2048):
    p = T.lukis(o, n)
    nama = [x.name for x in o]
    ialah = lambda x: p['objek'] == nama.index(x)
    isi, pos, a, panel = p['isi'], p['kedudukan'], p['asal'], p['panel']
    satu = lambda x: x[..., None]
    b1, b2, b3 = T.bising(n, 0.05, 41)(pos), T.bising(n, 0.009, 42, 3)(pos), T.bising(n, 0.0022, 43, 2)(pos)
    ao = np.load(KERJA / 'raifel-ao.npy')
    ao2 = np.clip(ndimage.zoom(ao[..., 0], 2, order=1), 0, 1)
    d = np.full((n, n), 1.0, np.float32)
    for x in ('kayu', 'besi', 'bolt', 'kelopak', 'picu'):
        m = ialah(x)
        d[m] = cKDTree(titik_tepi(o[nama.index(x)], 40 if x == 'kayu' else 24)).query(pos[m], workers=-1)[0]
    mm = d * 1000
    warna, xy, kasar, logam = np.zeros((n, n, 3), np.float32), np.zeros((n, n, 2), np.float32), np.ones((n, n), np.float32), np.zeros((n, n), np.float32)

    def cat(m, w, r, met=0.0, h=None, kuat=0.6):
        warna[m] = np.broadcast_to(w, (n, n, 3))[m]
        kasar[m] = np.broadcast_to(r, (n, n))[m]
        logam[m] = np.broadcast_to(met, (n, n))[m]
        if h is not None:
            xy[m] = T.normal_drpd_tinggi(h * m, kuat)[m]
    # kayu walnut bersalut minyak: ira sepanjang raifel, gelap di tepi logam, cerah di tempat yang selalu dipegang
    m = panel == KAYU
    ira = T.ambil(T.baca_gambar(T.PH / 'natural_walnut_veneer_diff.jpg'), a[..., 1] / 0.62, a[..., 0] / 0.42, ulang=True) @ T.LUM
    ira = ira / float(ira[m].mean())
    besi_ = cKDTree(np.array([v.co for v in o[nama.index('besi')].data.vertices]))
    dekat = np.zeros((n, n), np.float32)
    dekat[m] = np.exp(-(besi_.query(pos[m], workers=-1)[0] / 0.010) ** 2)
    y, x, z = pos[..., 1], pos[..., 0], pos[..., 2] - B0
    pegang = np.exp(-((y - 0.31) / 0.10) ** 2) * (z < 0.002) + np.exp(-((y + 0.075) / 0.045) ** 2)
    liang = np.clip(T.bising(n, 0.0011, 44, 2)(pos * np.array([1, 0.08, 1])) - 0.55, 0, 1)          # liang halus memanjang
    lekuk = np.clip(T.bising(n, 0.014, 45, 2)(pos) - 1.0, 0, 1)                                        # lekuk akibat hentakan
    haus = np.exp(-(mm / 1.5) ** 2) * np.clip(0.6 + 0.4 * b2, 0, 1)
    alur = np.zeros((n, n), np.float32)                                                               # alur bidik di atas penutup laras belakang
    for k in (-0.0076, -0.0038, 0.0, 0.0038, 0.0076):
        alur = np.maximum(alur, np.exp(-((x - k) / 0.00062) ** 2))
    alur *= (z > 0.010) * np.clip((y - 0.172) / 0.006, 0, 1) * np.clip((0.352 - y) / 0.010, 0, 1)
    w = T.heks('#553521') * satu(0.22 + 0.78 * np.clip(ira, 0.35, 1.5) ** 1.25) * satu(1 + 0.18 * b1 + 0.08 * b2 + 0.04 * b3)
    w = w * (1 + satu(pegang) * np.array([0.16, 0.12, 0.08])) * (1 + satu(haus) * np.array([0.55, 0.50, 0.45]))
    w = w * (1 - satu(np.clip(0.55 * dekat * (0.8 + 0.3 * b2) + 0.35 * liang + 0.45 * alur + 0.15 * lekuk, 0, 0.85)))
    w = w * satu(0.45 + 0.55 * ao2)
    cat(m, w, np.clip(0.56 + 0.07 * b1 - 0.10 * pegang + 0.12 * liang + 0.10 * (1 - np.clip(ira, 0, 1)), 0.3, 0.9), 0, -1.6 * liang - 2.2 * lekuk - 4.0 * alur - 0.5 * (1 - np.clip(ira, 0.5, 1)) + 0.12 * b3, 0.45)
    # besi bercat gelap: tepi haus menampakkan keluli, kesan tangan, sedikit debu di celah
    m = (panel == BESI) | (panel == KELOPAK)
    haus = np.exp(-(mm / np.where(ialah('bolt'), 1.1, 0.6)) ** 2) * np.clip(0.22 + 0.75 * b2 + 0.45 * b1, 0, 1)
    calar = np.clip(T.bising(n, 0.0009, 46, 2)(pos * np.array([1, 0.06, 1])) - 1.15, 0, 1) * np.clip(0.4 + b1, 0, 1)
    licau = ialah('bolt') * np.clip(0.42 + 0.22 * b2, 0, 0.75) * (x < 0.012)                          # batang bolt terdedah dan licau
    tombol = ialah('bolt') * (x > 0.030) * np.clip(0.35 + 0.35 * b2, 0, 0.7)
    terang = np.clip(haus * 0.85 + calar * 0.5 + licau + tombol + ialah('picu') * 0.30, 0, 1)
    rusuk = np.zeros((n, n), np.float32)                                                               # rusuk tertekan pada sisi kelopak
    for k in (0.0540, 0.0910):
        rusuk = np.maximum(rusuk, np.clip(1.4 - np.abs(y - k) / 0.0026, 0, 1) * np.clip((z + 0.092 - np.clip((y - 0.053) * 0.47, 0, 1)) / 0.003, 0, 1))
    rusuk *= (panel == KELOPAK) * (np.abs(x) > 0.0112)
    debu = np.clip(1.15 - 1.4 * ao2 + 0.12 * b2, 0, 1) * 0.35
    w = T.heks('#232527') * satu(1 + 0.12 * b1 + 0.10 * b2) * satu(1 - terang) + T.heks('#7d7c78') * satu(terang * (1 + 0.10 * b3))
    w = w * (1 - satu(debu)) + T.heks('#5a4636') * satu(debu) * 0.6
    cat(m, w, np.clip(0.52 + 0.07 * b2 - 0.17 * terang + 0.25 * debu, 0.25, 0.95), np.clip(0.45 + 0.5 * terang - 0.4 * debu, 0, 1), 0.22 * b3 + 0.18 * b2 + 5.0 * rusuk - 0.8 * calar, 0.45)
    # loyang kusam
    m = panel == LOYANG
    w = T.heks('#6d5a34') * satu(1 + 0.12 * b1 + 0.10 * b2) * satu(0.55 + 0.45 * ao2)
    cat(m, w, np.clip(0.48 + 0.10 * b2, 0.3, 0.8), 0.8, 0.25 * b3 + 0.2 * b2, 0.4)
    # kain web: tenunan silang, tepi berjahit, sedikit kotor
    m = panel == WEB
    tenun = np.sin(a[..., 0] * 2 * math.pi / 0.0011) * np.sin(a[..., 1] * 2 * math.pi / 0.0015)
    jalur = 0.5 + 0.5 * np.sin(a[..., 0] * 2 * math.pi / 0.0033)
    w = T.heks('#8c8460') * satu(0.94 + 0.10 * tenun + 0.06 * jalur + 0.12 * b1 + 0.07 * b2) * satu(0.55 + 0.45 * ao2)
    cat(m, w, 0.95, 0, 0.55 * tenun + 0.35 * jalur + 0.3 * b3, 0.55)
    cat(panel == LUBANG, np.array([0.004] * 3), 1.0)
    T.siap('raifel', p, warna, xy, kasar, logam, np.clip(0.25 + 0.75 * ao, 0, 1), T.heks('#2a2420'))


def peringkat_cat():
    bpy.ops.wm.open_mainfile(filepath=str(KERJA / 'raifel-bentuk.blend'))
    o = [bpy.data.objects[n] for n in BAHAGIAN]
    lukis(o, bpy.context.scene['skala'])
    m = T.bahan('raifel', *[T.GAMBAR / f'raifel-{x}.png' for x in ('warna',)], orm=T.GAMBAR / 'raifel-orm.png', normal=T.GAMBAR / 'raifel-normal.png')
    m.use_backface_culling = True
    for x in o:
        x.data.materials.clear()
        x.data.materials.append(m)
        for u in [u.name for u in x.data.uv_layers if u.name != 'UVMap']:
            x.data.uv_layers.remove(x.data.uv_layers[u])
        for q in ('panel', 'putar'):
            if q in x.data.attributes:
                x.data.attributes.remove(x.data.attributes[q])
        if x.name in ASAL:
            x.data.transform(Matrix.Translation(-V(ASAL[x.name])))
            x.location = ASAL[x.name]
    for n, t in KOSONG.items():
        e = bpy.data.objects.new(n, None)
        e.location, e.empty_display_size = t, 0.01
        bpy.context.scene.collection.objects.link(e)
    bpy.ops.wm.save_as_mainfile(filepath=str(KERJA / 'raifel.blend'))


SEGI_JAUH = {'kayu': 270, 'besi': 300, 'bolt': 60, 'kelopak': 20, 'tali': 120}


def versi_jauh(nama, segi, had):
    """Satu jala kecil dengan warna bucu, tanpa gambar. Warna diambil daripada gambar versi dekat."""
    buat = []
    for n, k in segi.items():
        o = bpy.data.objects[n]
        _, a = jauh.gambar(o.data.materials[0])
        p, v, q = jauh.segi_tiga(o)
        pokok = KDTree(len(v))
        for i, c in enumerate(p[v].mean(1)):
            pokok.insert(c, i)
        pokok.balance()
        warna = jauh.contoh(a, q.mean(1))[:, :3]
        b = o.copy()
        b.data = o.data.copy()
        bpy.context.scene.collection.objects.link(b)
        b.modifiers.clear()
        m = b.modifiers.new('kurang', 'DECIMATE')
        m.ratio = k / len(v)
        bpy.context.view_layer.update()
        d = bpy.data.meshes.new_from_object(b.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        d.materials.clear()
        for u in list(d.uv_layers):
            d.uv_layers.remove(u)
        w = d.color_attributes.new('warna', 'FLOAT_COLOR', 'POINT')
        for i, x in enumerate(d.vertices):
            dekat = [warna[e] for _, e, _ in pokok.find_n(x.co, 6)]
            w.data[i].color = (*np.mean(dekat, 0), 1)
        d.transform(o.matrix_world)
        bpy.data.objects.remove(b)
        buat.append(d)
    b = bmesh.new()
    for x in buat:
        b.from_mesh(x)
    bmesh.ops.triangulate(b, faces=b.faces)
    if len(b.faces) > had:
        raise ValueError(f'{nama}: {len(b.faces)} segi tiga')
    d = bpy.data.meshes.new(nama)
    b.to_mesh(d)
    d.shade_smooth()
    d.set_sharp_from_angle(angle=math.radians(50))
    m = bpy.data.materials.new(nama)
    m.use_nodes = True
    N = m.node_tree.nodes
    c = N.new('ShaderNodeVertexColor')
    c.layer_name = 'warna'
    m.node_tree.links.new(c.outputs['Color'], N['Principled BSDF'].inputs['Base Color'])
    N['Principled BSDF'].inputs['Roughness'].default_value = 0.6
    d.materials.append(m)
    o = bpy.data.objects.new(nama, d)
    bpy.context.scene.collection.objects.link(o)
    return o


def peringkat_jauh():
    bpy.ops.wm.open_mainfile(filepath=str(KERJA / 'raifel.blend'))
    versi_jauh('raifel_jauh', SEGI_JAUH, 800)
    for x in bpy.data.objects:
        x.select_set(x.name in BAHAGIAN or x.name in KOSONG or x.name == 'raifel_jauh')
    bpy.ops.export_scene.gltf(filepath=str(KERJA.parent / 'raifel-no4.glb'), export_format='GLB', use_selection=True, export_animations=False, export_tangents=False)


PERINGKAT = {'bentuk': peringkat_bentuk, 'cat': peringkat_cat, 'jauh': peringkat_jauh}

if __name__ == '__main__':
    for nama in sys.argv[1:] or PERINGKAT:
        PERINGKAT[nama]()
        print('peringkat siap:', nama)
