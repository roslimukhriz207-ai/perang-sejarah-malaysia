"""Pakaian lapan kumpulan orang untuk lima kempen selain Bukit Kepong. Bentuk mengikut docs/rujukan/lima-kempen.md.

Tiada lencana, pangkat, bendera atau tanda pengeluar. Fungsi di sini didaftarkan dalam almari.KUMPULAN.
"""
import copy
import math

import bpy
import bmesh  # selepas bpy
import numpy as np
from mathutils import Vector, noise

import almari as A
import busana as S
import butiran as B
import jala
import pakaian
import tekstur

TAU = 2 * math.pi
BESI_CAT, JARING, DAUN, VES, JERAMI, BESI, KAYU, TEKS, PITA = range(24, 33)      # panel tambahan selepas busana.py
Z = Vector((0, 0, 1))


# ---------- topi ----------
def _panel(o, pilih, panel):
    b = jala.baca(o)
    lp = b.faces.layers.int['panel']
    for f in b.faces:
        if pilih(f.calc_center_median()):
            f[lp] = panel
    b.to_mesh(o.data)
    b.free()
    return o


def lega(T, tambah, turun, p=None, tinggi=1.0):
    """Topi yang longgar di keliling kepala (ada lapik di dalamnya) dan duduk lebih rendah di dahi. tinggi: skala kubah di atas 3 cm pertama."""
    q = copy.copy(T)
    q.ax, q.ay = T.ax + tambah, T.ay + tambah
    q.y0, q.y1 = T.y0 - tambah, T.y1 + tambah
    q.bawah_depan, q.bawah_belakang = T.bawah_depan - turun, T.bawah_belakang - turun
    return q if p is None else (q, [(r, h if h < 0.03 else 0.03 + (h - 0.03) * tinggi, *lain) for r, h, *lain in p])


def topi_piring(T):
    """Topi keluli berbentuk piring: kubah cetek dan tepi lebar yang rata."""
    p = [(0.99, 0.016, 0, 0), (1.02, 0.004, 0, 0), (1.26, -0.006, 0, 0), (1.52, -0.012, 0, 0), (1.535, -0.0105, 0, 0), (1.52, -0.0075, 0, 0), (1.30, 0.000, 0, 0), (1.18, 0.010, 0, 0), (1.13, 0.024, 0, 0), (1.10, 0.045, 0, 0), (1.04, 0.072, 0, 0), (0.92, 0.097, 0, 0), (0.70, 0.113, 0, 0), (0.40, 0.121, 0, 0), (0.002, 0.123, 0, 0)]
    T, p = lega(T, 0.019, 0.014, p, 0.80)
    return A.kaku(T.gelung('topi_keluli', p, 40, BESI_CAT))


def topi_jaring(T, daun=15):
    """Topi keluli berkubah bulat dengan tepi pendek, di bawah jaring penyamaran yang diselit daun kecil."""
    p = [(1.05, 0.004, 0, 0), (1.06, -0.016, 0, 0), (1.15, -0.027, 0, 0), (1.165, -0.026, 0, 0), (1.16, -0.022, 0, 0), (1.10, -0.006, 0, 0), (1.09, 0.012, 0, 0), (1.07, 0.040, 0, 0), (1.02, 0.068, 0, 0), (0.92, 0.092, 0, 0), (0.74, 0.108, 0, 0), (0.48, 0.118, 0, 0), (0.22, 0.122, 0, 0), (0.002, 0.123, 0, 0)]
    T, p = lega(T, 0.021, 0.014, p, 0.82)
    o = T.gelung('topi_jaring', p, 36, JARING)
    pokok, r, bah = jala.bvh(o), np.random.default_rng(9), [o]
    for i in range(daun):
        a, t = TAU * (i + r.uniform(-0.3, 0.3)) / daun, r.uniform(0.15, 1.15)
        d = Vector((math.sin(a) * math.cos(t), -math.cos(a) * math.cos(t), math.sin(t)))
        c, n, _, _ = pokok.ray_cast(Vector((0, T.cy, T.bawah(T.cy) + 0.01)), d)
        q = r.uniform(0, TAU)
        x = n.orthogonal().normalized()
        x = x * math.cos(q) + n.cross(x) * math.sin(q)
        y, pj, lb = n.cross(x), r.uniform(0.034, 0.052), r.uniform(0.008, 0.013)

        def helai(u, v, c=c, n=n, x=x, y=y, pj=pj, lb=lb):
            s = lb * math.sin(math.pi * min(0.04 + 0.96 * u, 0.98)) ** 0.8 * (2 * v - 1)
            return c + x * (pj * (u - 0.35)) + y * s + n * (0.0035 + 0.016 * u * u + 0.25 * abs(s))
        bah.append(jala.grid_objek('daun', helai, 5, 2, pj, lb * 2, panel=DAUN))
    return A.kaku(jala.gabung('topi_jaring', bah))


def topi_rimba(T, nama='topi_rimba', lebar=1.66):
    """Topi kain lembut dengan tepi keliling yang beralun."""
    p = [(0.970, 0.018, 0, 0), (0.992, 0.000, 0, 0), (1.25, -0.006, 0, 0), (lebar, -0.016, 0, 0), (lebar + 0.008, -0.0145, 0, 0), (lebar, -0.0125, 0, 0), (1.25, -0.002, 0, 0), (1.040, 0.004, 0, 0), (1.022, 0.010, 0, 0), (1.018, 0.030, 0, 0), (1.010, 0.033, 0, 0), (1.030, 0.055, 0, 0), (1.000, 0.078, 0, 0), (0.900, 0.090, 0, 0),
         (0.600, 0.095, 0, 0), (0.300, 0.096, 0, 0), (0.002, 0.096, 0, 0)]

    def alun(a, r, h):
        t = max(0, (r - 1.05) / 0.5)
        return 0, t * (0.008 * math.cos(a) - 0.010 * math.sin(a) ** 2 + 0.005 * math.sin(3 * a + 0.8))
    T = lega(T, 0.004, 0.008)
    return A.kaku(T.gelung(nama, p, 44, B.KAIN, kedut=0.006, tambah=alun))


def topi_moden(T, nama='topi_keluli'):
    """Topi keledar tentera moden yang bersarung kain: turun menutup telinga dan tengkuk."""
    p = [(1.10, 0.004, 0, 0), (1.12, -0.024, 0, 0), (1.185, -0.030, 0, 0), (1.200, -0.028, 0, 0), (1.205, -0.008, 0, 0), (1.195, 0.020, 0, 0), (1.16, 0.050, 0, 0), (1.07, 0.078, 0, 0), (0.90, 0.100, 0, 0), (0.62, 0.115, 0, 0), (0.30, 0.122, 0, 0), (0.002, 0.123, 0, 0)]

    def telinga(a, r, h):
        s = S.halus(abs(math.sin(a / 2)), math.sin(0.42), math.sin(0.80))
        b = max(0, min(1, (0.030 - h) / 0.05))
        return 0.02 * s * b, b * (0.022 * (1 - s) - 0.024 * s + 0.010 * max(0, -math.cos(a)))
    T, p = lega(T, 0.014, 0.010, p, 0.82)
    return A.kaku(T.gelung(nama, p, 44, VES, tambah=telinga))


def topi_matahari(T):
    """Topi matahari putih berbalut kain: kubah tinggi, tepi panjang di hadapan dan belakang, dengan lubang udara di puncak. Tanpa lencana."""
    p = [(1.03, 0.006, 0, 0), (1.04, -0.001, 0, 0), (1.25, -0.016, 0, 0), (1.44, -0.034, 0, 0), (1.452, -0.0325, 0, 0), (1.44, -0.030, 0, 0), (1.25, -0.011, 0, 0), (1.10, 0.004, 0, 0), (1.075, 0.010, 0, 0), (1.090, 0.014, 0, 0), (1.088, 0.026, 0, 0), (1.082, 0.040, 0, 0), (1.060, 0.044, 0, 0), (1.040, 0.068, 0, 0), (0.97, 0.096, 0, 0),
         (0.80, 0.120, 0, 0), (0.55, 0.136, 0, 0), (0.28, 0.143, 0, 0), (0.12, 0.144, 0, 0), (0.115, 0.153, 0, 0), (0.06, 0.158, 0, 0), (0.002, 0.158, 0, 0)]

    def tepi(a, r, h):
        t = max(0, (r - 1.10) / 0.34) if h < 0.005 else 0
        return t * 0.20 * math.cos(a) ** 2, -t * (0.012 * max(0, -math.cos(a)) - 0.006 * math.sin(a) ** 2)
    T, p = lega(T, 0.014, -0.002, p, 0.86)
    return A.kaku(T.gelung('topi_matahari', p, 44, B.KAIN, tambah=tepi))


def serban(T, nama='serban', tinggi=1.0, besar=1.0):
    """Serban yang dililit: lipatan condong yang bersilang di hadapan."""
    p = np.array([(0.985, 0.020), (1.00, 0.002), (1.10, -0.004), (1.22, 0.014), (1.29, 0.042), (1.27, 0.072), (1.18, 0.100), (1.00, 0.125), (0.76, 0.141), (0.50, 0.149), (0.27, 0.151), (0.002, 0.151)])
    t = np.linspace(0, len(p) - 1, 31)
    p = [(1 + (float(np.interp(x, range(len(p)), p[:, 0])) - 1) * besar if x > 1 and x < 6 else float(np.interp(x, range(len(p)), p[:, 0])), float(np.interp(x, range(len(p)), p[:, 1])) * tinggi, 0, 0) for x in t]

    def lilit(a, r, h):
        q = math.atan2(math.sin(a), math.cos(a))
        w = h / 0.0165 - 2.1 * (1 - math.cos(min(abs(q), 1.5))) * (1 if q > 0 else -1) + 0.35 * math.sin(3 * q)
        g = abs(math.sin(math.pi * w / 2)) ** 0.6 - 0.6
        kuat = S.halus(h, 0.002, 0.016) * S.halus(r, 0.12, 0.60)
        return 0.070 * g * kuat, 0.0025 * g * (1 - S.halus(r, 0.5, 1.0))
    return A.kaku(lega(T, 0.013, 0.043).gelung(nama, p, 48, B.KAIN, tambah=lilit, lv=0.36))


def topi_jerami(T):
    """Topi jerami kelasi: mahkota rendah yang rata, tepi lurus dan reben gelap tanpa tulisan."""
    p = [(0.985, 0.014, 0, 0), (1.00, 0.000, 0, 0), (1.46, 0.000, 0, 0), (1.468, 0.002, 0, 0), (1.46, 0.004, 0, 0), (1.045, 0.005, 0, 0), (1.040, 0.007, 0, 0), (1.038, 0.030, 0, 0), (1.026, 0.032, 0, 0), (1.020, 0.066, 0, 0), (1.000, 0.072, 0, 0), (0.60, 0.074, 0, 0), (0.002, 0.074, 0, 0)]
    T = lega(T, 0.005, 0.006)
    o = T.gelung('topi_jerami', p, 40, JERAMI)
    rz = lambda c: c.z - T.bawah(c.y)
    jarak = lambda c: math.hypot(c.x / T.ax, (c.y - T.cy) / T.ay)
    return A.kaku(_panel(o, lambda c: 0.006 < rz(c) < 0.031 and jarak(c) < 1.20, PITA))


def topi_besi(T):
    """Topi besi bulat yang polos, tepi pendek yang menurun. Tanpa jambul."""
    p = [(1.03, 0.008, 0, 0), (1.05, 0.000, 0, 0), (1.26, -0.012, 0, 0), (1.40, -0.019, 0, 0), (1.412, -0.017, 0, 0), (1.40, -0.0145, 0, 0), (1.25, -0.005, 0, 0), (1.12, 0.008, 0, 0), (1.085, 0.020, 0, 0), (1.07, 0.045, 0, 0), (1.01, 0.076, 0, 0), (0.86, 0.102, 0, 0), (0.60, 0.121, 0, 0), (0.30, 0.131, 0, 0), (0.002, 0.134, 0, 0)]
    T, p = lega(T, 0.014, 0.010, p, 0.96)
    return A.kaku(T.gelung('topi_besi', p, 40, BESI))


def topi_kain(T):
    """Topi kain leper yang lembut."""
    p = [(0.970, 0.018, 0, 0), (0.995, 0.000, 0, 0), (1.020, 0.002, 0, 0), (1.022, 0.016, 0, 0), (1.15, 0.018, 0.002, 0.02), (1.27, 0.028, 0.006, 0.04), (1.25, 0.044, 0.008, 0.05), (1.05, 0.058, 0.006, 0.05), (0.75, 0.065, 0.004, 0.04), (0.40, 0.068, 0.002, 0.02), (0.002, 0.068, 0, 0)]
    return A.kaku(T.gelung('topi_kain', p, 44, B.KAIN, kedut=0.020))


def tengkolok(T):
    """Kain kepala berlipat yang menutup seluruh kepala, dengan satu puncak lipatan di sebelah kiri hadapan."""
    p = np.array([(0.985, 0.020), (1.00, 0.001), (1.04, 0.000), (1.09, 0.016), (1.10, 0.034), (1.06, 0.050), (1.02, 0.066), (0.93, 0.082), (0.74, 0.092), (0.48, 0.097), (0.24, 0.098), (0.002, 0.098)])
    t = np.linspace(0, len(p) - 1, 25)
    p = [(float(np.interp(x, range(len(p)), p[:, 0])), float(np.interp(x, range(len(p)), p[:, 1])), 0, 0) for x in t]

    def lipat(a, r, h):
        q = math.atan2(math.sin(a), math.cos(a))
        kuat = S.halus(h, 0.002, 0.014) * S.halus(r, 0.3, 0.9)
        w = h / 0.019 + 0.9 * math.cos(q - 0.9)
        return 0.030 * (abs(math.sin(math.pi * w / 2)) ** 0.7 - 0.6) * kuat, 0
    o = T.gelung('tengkolok', p, 48, B.KAIN, tambah=lipat, lv=0.30)
    pokok = jala.bvh(o)
    bah = [o]
    for a0, lb, tg, condong in ((0.55, 0.42, 0.058, 0.10), (0.95, 0.38, 0.040, 0.05)):      # dua hujung kain yang berdiri
        def puncak(u, v, a0=a0, lb=lb, tg=tg, condong=condong):
            q, sisi = a0 + (u - 0.5) * 2 * lb, 1 if v <= 0.5 else -1
            t = v * 2 if v <= 0.5 else (1 - v) * 2
            c = T.titik(q, 1.065, 0)
            luar = Vector((math.sin(q), -math.cos(q), 0))
            h = tg * max(0, 1 - abs(2 * u - 1) ** 1.35) * t
            return c + Z * (0.036 + h) + luar * (0.002 + condong * h + sisi * 0.0012 + 0.004 * math.sin(9 * u) * t)
        bah.append(jala.grid_objek('puncak', puncak, 14, 8, 0.12, 0.10, panel=B.KAIN))
    return A.kaku(jala.gabung('tengkolok', bah))


def penutup_muka(o, wajah):
    """Kain yang menutup hidung, mulut dan leher. Dibentuk di luar semua muka dalam kumpulan."""
    pokok = [jala.bvh(o['kulit_' + n]) for n in wajah]
    cy, nu, nv = -0.002, 56, 15

    def atas(a):
        t = S.halus(abs(a), 0.45, 1.35)
        return 1.553 * (1 - t) + 1.535 * t - 0.040 * S.halus(abs(a), 1.7, 2.7) - 0.006 * math.exp(-((abs(a) - 0.45) / 0.25) ** 2)
    r = np.zeros((nu, nv + 1))
    for i in range(nu):
        a = TAU * i / nu
        a = a - TAU if a > math.pi else a
        d = Vector((math.sin(a), -math.cos(a), 0))
        for j in range(nv + 1):
            z = atas(a) + (1.385 - atas(a)) * j / nv
            for p in pokok:
                t, _, _, jauh = p.ray_cast(Vector((0, cy, z)) + d * 0.4, -d)
                if t is not None:
                    r[i, j] = max(r[i, j], 0.4 - jauh)
    for _ in range(2):      # kain menjambat celah di bawah hidung, mulut dan dagu
        r = np.maximum(r, 0.5 * (np.roll(r, 1, 0) + np.roll(r, -1, 0)))
    for i in range(nu):
        for j in range(1, nv + 1):
            r[i, j] = max(r[i, j], r[i, j - 1] - 0.0045)
    from scipy import ndimage
    r = np.maximum(r, ndimage.gaussian_filter(r, (1.0, 1.0), mode=('wrap', 'nearest')))

    def f(u, v):
        i, j = round(u * nu) % nu, round(v * (nv + 2)) - 1
        a = TAU * i / nu
        a = a - TAU if a > math.pi else a
        jj = min(max(j, 0), nv)
        z = atas(a) + (1.385 - atas(a)) * jj / nv
        lipat = 0.0035 * math.sin(5 * a + 9 * jj / nv) * S.halus(jj / nv, 0.25, 0.7)
        q = r[i, jj] + (0.0005 if j < 0 else 0.0050 + lipat) - (0.006 if j > nv else 0)
        return Vector((math.sin(a) * q, cy - math.cos(a) * q, z))
    x = jala.grid_objek('penutup_muka', f, nu, nv + 2, 0.55, 0.19, True, B.KAIN)
    w = []
    for v in x.data.vertices:
        t = S.halus(v.co.z, 1.395, 1.475)
        w.append({'head': t, 'neck_01': (1 - t) * 0.7, 'spine_03': (1 - t) * 0.3})
    jala.tetap_berat(x, w)
    return x


# ---------- baju ----------
def kemeja(o, seluar, lengan, segi=3400, nisbah=0.72, kembang=0.045, lenturan=2.2, tali_bahu=False):
    """Kemeja berlengan panjang dengan kolar, belah berbutang dan dua poket dada."""
    langgar, rangka = o['langgar'], o['rangka']
    pokok = jala.bvh(langgar)
    langgar.modifiers.clear()
    langgar.modifiers.new('rangka', 'ARMATURE').object = rangka
    tinggi, rendah = pakaian.baju(langgar, rangka, [langgar], pokok, kembang=kembang, lenturan=lenturan, lengan=lengan, segi=segi)
    langgar.modifiers.clear()
    bah = B.baju(rendah, tinggi, seluar, langgar, tali_bahu=tali_bahu, nisbah=nisbah)
    for x in bah:
        jala.hadap_luar(x, pokok)
    jala.pindah_berat(langgar, rendah, licin=10)
    for x in bah:
        jala.pindah_berat(rendah, x)
    return jala.gabung('baju', [rendah, *bah])


def kolar_tegak(L, tinggi=0.034, celah=0.006, panel=B.KOLAR):
    """Kolar tegak di keliling leher, terbuka sedikit di hadapan."""
    p = [(0.0045, -0.002), (0.0030, 0.003), (0.0026, 0.5), (0.0022, 0.97), (0.0008, 1.0), (-0.0010, 0.97), (-0.0012, 0.4), (-0.0010, -0.10)]

    def f(u, v):
        c, n, luar = L.titik(celah + (1 - 2 * celah) * u)
        d, h = p[round(v * (len(p) - 1))]
        keluar = Vector((c.x - L.tengah.x, c.y - L.tengah.y, 0)).normalized()
        h = h * tinggi * (1 - 0.22 * math.exp(-(min(u, 1 - u) / 0.03) ** 2)) if h not in (-0.002, 0.003) else h
        return c + Z * h + keluar * (d - 0.10 * max(h, 0))
    return jala.grid_objek('kolar', f, 56, len(p) - 1, L.panjang, tinggi * 2.1, panel=panel)


def jaket(nama, o, uk, z_bawah, lengan, leher, dalam=None, kolar=0.034, butang=7, **lain):
    """Jaket kain dengan kolar tegak dan sebaris butang di hadapan."""
    tinggi, rendah = S.baju(nama, o['langgar'], o['rangka'], uk, z_bawah, lengan, leher=leher, dalam=dalam, **lain)
    L = S.Gelung(rendah, uk)
    pokok = jala.bvh(rendah)
    zl = L.titik(0)[0].z
    bah = [kolar_tegak(L, kolar) if kolar else S.bis(L, 0.014, uk.k), S.belah(pokok, uk, z_bawah + 0.004, zl - 0.004, 0.030, nv=24)]
    semua = jala.bvh(rendah, bah[1])
    bawah = max(z_bawah + 0.05, 0.99)
    bah += [S.butang(semua, 0, zl - 0.020 - (zl - bawah - 0.02) * i / (butang - 1), 0.0062) for i in range(butang)]
    for x in bah[2:]:
        jala.tanda_panel(x, B.LOGAM)
    A.siapkan(nama, tinggi, rendah, uk, bah, lambda c: c.z < uk.leher.z - 0.17 * uk.k or abs(c.x) > uk.bahu.x * 1.1)
    return o[nama]


def salin(o, asal, nama):
    """Salinan satu pakaian (dan jala tingginya) supaya boleh dilukis dengan corak lain."""
    for t in ('', '_tinggi'):
        if asal + t in o:
            x = o[asal + t].copy()
            x.data = x.data.copy()
            bpy.context.scene.collection.objects.link(x)
            x.name = x.data.name = nama + t
    return o[nama]


# ---------- kelengkapan ----------
def pasang(o, nama, bahagian, licin=2, sumber=None):
    luar = jala.bvh(o['langgar'])
    for x in bahagian:
        jala.hadap_luar(x, luar)
    x = jala.gabung(nama, bahagian)
    jala.pindah_berat(sumber or o['langgar'], x, licin=licin)
    return x


def tali_kain(W, kepala=True, panel=S.TALI_KAIN):
    """Tali pinggang kain tenunan. kepala: dengan kepala logam polos."""
    t = B.tali_pinggang(W)
    for x in t[1:]:
        if not kepala:
            bpy.data.objects.remove(x)
    jala.tanda_panel(t[0], panel)
    if kepala:
        jala.tanda_panel(t[-1], panel)
    return t if kepala else t[:1]


def kantung_kain(W, sudut, saiz=(0.085, 0.118, 0.040), turun=0.040, panel=S.KANVAS, jauh=0.006):
    """Kantung kain dengan penutup, melekat pada tali pinggang."""
    kanan, luar = Vector((math.cos(sudut), math.sin(sudut), 0)), Vector((math.sin(sudut), -math.cos(sudut), 0))
    c = W.titik(sudut, jauh + saiz[2] / 2) - Z * turun
    return [A.kotak('kantung', c, kanan, Z, luar, saiz, 0.0075, panel, 2.2), A.kotak('penutup', c + Z * saiz[1] * 0.30 + luar * 0.002, kanan, Z, luar, (saiz[0] + 0.006, saiz[1] * 0.46, saiz[2] + 0.006), 0.0065, panel, 2.2),
            A.kotak('pengikat', c + luar * (saiz[2] / 2 + 0.003) - Z * saiz[1] * 0.02, kanan, Z, luar, (0.016, saiz[1] * 0.36, 0.0035), 0.001, S.TALI_KAIN, 0, 1)]


def tali_bahu(pokok, lebar=0.044, timbul=0.0050, silang=True, luar=0.098):
    """Dua tali dari hadapan tali pinggang, melalui bahu, ke belakang."""
    bah = []
    for s in (1, -1):
        akhir = [(0.050 * s, 0.13, 1.235), (-0.005 * s, 0.13, 1.135), (-0.062 * s, 0.12, 1.032)] if silang else [(0.082 * s, 0.13, 1.235), (0.076 * s, 0.13, 1.135), (0.070 * s, 0.12, 1.032)]
        laluan = [(0.082 * s, -0.13, 1.030), (0.086 * s, -0.14, 1.120), ((luar - 0.006) * s, -0.13, 1.230), (luar * s, -0.085, 1.330), (luar * s, -0.030, 1.385), (luar * s, 0.030, 1.392), ((luar - 0.006) * s, 0.085, 1.345), *akhir]
        bah.append(A.reben('tali_bahu', pokok, laluan, lebar, timbul=timbul + (0.0028 if s < 0 and silang else 0), nu=40)[0])
    return bah


def cangkang(nama, K, z0, sisi, depan, belakang, jarak, tebal, panel, nu=64, nv=14, sudut=(0.62, 1.10), tambah=lambda a, z: 0.0, lu=1.0):
    """Baju tanpa lengan yang kaku di keliling dada: tepi atasnya tinggi di hadapan dan belakang, rendah di bawah ketiak."""
    def atas(a):
        c = abs(math.atan2(math.sin(a), math.cos(a)))
        q, tuju = (c, depan) if c < math.pi / 2 else (math.pi - c, belakang)
        return tuju + (sisi - tuju) * S.halus(q, *sudut)

    def f(u, v):
        j, a = round(v * (nv + 2)), TAU * u
        t, d = (0, jarak - tebal) if j == 0 else (1, jarak - tebal) if j == nv + 2 else ((j - 1) / nv, jarak)
        z = z0 + (atas(a) - z0) * t
        return K.titik(a, z, d + (tambah(a, z) if 0 < j < nv + 2 else 0))
    return jala.grid_objek(nama, f, nu, nv + 2, lu, 0.38, True, panel), atas


def di_cangkang(K, a, z, jarak, saiz, panel, bulat=0.006, lengkung=2.0, condong=0.0):
    kanan, luar = Vector((math.cos(a), math.sin(a), 0)), Vector((math.sin(a), -math.cos(a), 0))
    atas = (Z + kanan * condong).normalized()
    return A.kotak('kotak', K.titik(a, z, jarak + saiz[2] / 2), atas.cross(luar) * -1 if False else kanan, atas, luar, saiz, bulat, panel, lengkung)


def papan(K, a, z, jarak, lebar, tinggi, panel, lu=0.22, lv=0.066):
    """Kepingan nipis yang mengikut lengkung badan. u meningkat dari kiri ke kanan orang yang memandang."""
    def f(u, v):
        tepi = u in (0, 1) or v in (0, 1)
        q = a + (u - 0.5) * lebar / (K(a, z) + jarak)
        return K.titik(q, z + (v - 0.5) * tinggi, jarak + (0 if tepi else 0.0022))
    return jala.grid_objek('papan', lambda u, v: f(0 if u < 0.05 else 1 if u > 0.95 else 0.02 + 0.96 * (u - 0.125) / 0.75, 0 if v < 0.1 else 1 if v > 0.9 else 0.06 + 0.88 * (v - 0.25) / 0.5), 8, 4, lu, lv, panel=panel)


def keris(K, a=0.42, z=1.055):
    """Keris dalam sarungnya, diselit di pinggang hadapan: batang sarung, sampir dan hulu yang melengkung. Kayu polos dengan satu cincin tembaga."""
    luar = Vector((math.sin(a), -math.cos(a), 0))
    kanan = Vector((math.cos(a), math.sin(a), 0))
    atas = (Z * 0.90 - kanan * 0.44).normalized()
    sisi = luar.cross(atas).normalized()
    p = K.titik(a, z, 0.030)
    bah = [A.kotak('batang', p - atas * 0.085, sisi, atas, luar, (0.030, 0.270, 0.015), 0.006, KAYU, 0, 2), A.kotak('sampir', p + atas * 0.062 + sisi * 0.010, sisi, atas, luar, (0.110, 0.030, 0.019), 0.008, KAYU, 0, 2)]
    for v in bah[1].data.vertices:      # sampir berbentuk perahu
        t = (v.co - p).dot(sisi)
        v.co += atas * 5.0 * t * t
    bah.append(A.kotak('cincin', p + atas * 0.084, sisi, atas, luar, (0.021, 0.008, 0.021), 0.003, B.LOGAM, 0, 1))

    def hulu(u, v):
        t = v
        r = 0.0095 + 0.0055 * math.sin(math.pi * min(t * 1.15, 1)) + 0.003 * t if t < 0.97 else 0.0005
        c = p + atas * (0.086 + 0.072 * t) + sisi * (0.030 * t * t) + luar * 0.004 * t
        return c + (sisi * math.cos(TAU * u) + luar * math.sin(TAU * u) * 0.8) * r
    bah.append(jala.grid_objek('hulu', hulu, 10, 8, 0.07, 0.08, True, KAYU))
    for x in bah:
        jala.hadap_luar(x, jala.bvh(x))
        jala.tetap_berat(x, [{'pelvis': 0.5, 'spine_01': 0.5}] * len(x.data.vertices))
    x = jala.gabung('keris', bah)
    return x


def bengkung(nama, K, z, lebar=0.056, jarak=0.014, dalam=0.026, condong=0.010):
    """Kain yang dipintal dan dililit di pinggang, menutup tepi atas samping."""
    def f(u, v):
        a, q = TAU * u, TAU * v
        pintal = 0.0016 * math.sin(5 * a + 3 * math.sin(q)) + 0.0008 * math.sin(9 * a - q * 2)
        d, h = math.cos(q), math.sin(q)
        return K.titik(a, z + condong * math.cos(a) + h * (lebar / 2 + pintal), jarak * 0.3 + (d * (dalam if d < 0 else jarak) + (pintal if d > 0 else 0)))
    return jala.grid_objek(nama, f, 56, 12, 0.95, lebar * 2.6, True, B.KAIN)


# ---------- Malaya 1942 ----------
def rejimen(o, uk, wajah):
    """Askar Melayu, Singapura 1942: kemeja dan seluar pendek khaki, tali pinggang dan kantung kain, stoking gelap, pembalut pendek, but hitam. Topi keluli atau songkok tanpa lencana."""
    T = A.polis(o, uk, wajah)
    for n in ('pangkat_3', 'pangkat_2', 'lencana', 'kantung_peluru'):
        bpy.data.objects.remove(o[n])
    b = jala.baca(o['tali_pinggang'])
    lp = b.faces.layers.int['panel']
    for f in b.faces:
        if f[lp] == B.KULIT_LEMBU:
            f[lp] = S.TALI_KAIN
    b.to_mesh(o['tali_pinggang'].data)
    b.free()
    W = B.Lilitan(o['seluar'], B.Z_PINGGANG)
    bah = []
    for a in (-0.98, -0.60, 0.60, 0.98):
        bah += kantung_kain(W, a, (0.062, 0.080, 0.030), 0.006)
    pasang(o, 'kantung_peluru', bah)
    topi_piring(T)
    return T


def jepun(o, uk, wajah):
    """Askar Jepun di Malaya, 1942: kemeja khaki muda, seluar lebih gelap di dalam pembalut kaki, but kulit, topi keluli berjaring. Serban khaki untuk barisan yang menyamar."""
    langgar = o['langgar']
    st, sr = S.seluar('seluar', langgar, uk, 0.335, [(0, 0.10), (0.45, 0.112), (0.62, 0.100), (0.75, 0.075), (1, 0.06)], segi=1200, kembang=0.02, lenturan=2.5, masuk=True, benih=15)
    jala.pindah_berat(langgar, st, licin=10)
    baju = kemeja(o, sr, uk.lengan(1.75), lenturan=2.6)
    luar = jala.bvh(langgar, sr)
    A.siapkan('seluar', st, sr, uk)
    lilit = [B.pembalut(luar, s, atas=0.392, bawah=0.100, langkah=0.032, tebal=(0.0046, 0.0052)) for s in (1, -1)]
    for x in lilit:
        tekstur.ringkas(x, 0.58)
    pasang(o, 'pembalut', lilit)
    pasang(o, 'but', [x for s in (1, -1) for x in B.but(langgar, s, 0.122, nisbah=0.30)])
    W = B.Lilitan(o['seluar'], B.Z_PINGGANG)
    pasang(o, 'tali_pinggang', B.tali_pinggang(W))
    pasang(o, 'kantung_peluru', B.kantung(W, 0.62) + B.kantung(W, -0.62) + B.kantung(W, math.pi))
    A.kemas_pinggang(baju, o['tali_pinggang'])
    T = A.Topi([o['kulit_' + n] for n in wajah])
    topi_jaring(T)
    serban(T, 'serban', 1.15, 0.90)
    return T


# ---------- Kalabakan 1963 ----------
def _seluar_but(o, uk, benih, jejari, but=0.235, hem=0.195):
    langgar = o['langgar']
    st, sr = S.seluar('seluar', langgar, uk, hem, jejari, segi=1700, kembang=0.02, lenturan=2.4, masuk=True, benih=benih)
    jala.pindah_berat(langgar, st, licin=10)
    pasang(o, 'but', [x for s in (1, -1) for x in B.but(langgar, s, but, nisbah=0.34)])
    return st, sr


def askar(o, uk, wajah):
    """Askar Melayu, Kalabakan 1963: hijau rimba, topi rimba lembut, tali kain hijau dan but gelap."""
    st, sr = _seluar_but(o, uk, 19, [(0, 0.10), (0.45, 0.112), (0.75, 0.100), (0.92, 0.088), (1, 0.06)])
    baju = kemeja(o, sr, uk.lengan(1.70))
    A.siapkan('seluar', st, sr, uk)
    W = B.Lilitan(o['seluar'], B.Z_PINGGANG)
    bah = tali_kain(W)
    for a in (-0.56, 0.56):
        bah += kantung_kain(W, a, (0.098, 0.150, 0.056), 0.050)
    for a in (2.25, -2.25):
        bah += kantung_kain(W, a, (0.105, 0.135, 0.070), 0.058)
    pinggang = jala.gabung('pinggang', bah)
    A.kemas_pinggang(baju, pinggang)
    pasang(o, 'kelengkapan', [pinggang] + tali_bahu(jala.bvh(baju)), sumber=baju)
    T = A.Topi([o['kulit_' + n] for n in wajah])
    topi_rimba(T)
    return T


# ---------- Lahad Datu 2013 ----------
def atm(o, uk, wajah):
    """Askar, 2013: pakaian belang harimau, topi bersarung corak sama, ves hijau polos, but gelap. Komando polis: hijau gelap polos dengan perkataan POLIS sahaja."""
    langgar = o['langgar']
    st, sr = _seluar_but(o, uk, 25, [(0, 0.10), (0.45, 0.114), (0.75, 0.104), (0.92, 0.092), (1, 0.06)])
    baju = kemeja(o, sr, uk.lengan(1.85))
    A.siapkan('seluar', st, sr, uk)
    W = B.Lilitan(o['seluar'], B.Z_PINGGANG)
    tali = jala.gabung('tali_pinggang', tali_kain(W))
    A.kemas_pinggang(baju, tali)
    K = S.Keratan([langgar], uk, 0.97, 1.38, uk.bahu.x * 1.02)
    d = 0.046
    ves, _ = cangkang('ves', K, 0.990, 1.185, 1.325, 1.345, d, 0.030, VES)
    bah = [tali, ves]
    for s in (1, -1):       # bahu ves yang tebal
        laluan = [(0.088 * s, -0.16, 1.300), (0.094 * s, -0.115, 1.345), (0.100 * s, -0.060, 1.392), (0.102 * s, 0.000, 1.408), (0.100 * s, 0.060, 1.385), (0.094 * s, 0.115, 1.320)]
        bah.append(A.reben('bahu', jala.bvh(baju), laluan, 0.070, timbul=0.014, tebal=0.008, nu=18, panel=VES)[0])
    for a in (-0.45, -0.15, 0.15, 0.45):       # kantung kelopak di hadapan
        bah += [di_cangkang(K, a, 1.065, d, (0.050, 0.120, 0.032), VES), di_cangkang(K, a, 1.112, d + 0.001, (0.053, 0.046, 0.036), VES)]
    for a, z, saiz in ((0.98, 1.060, (0.090, 0.125, 0.050)), (-0.98, 1.060, (0.090, 0.125, 0.050)), (0.36, 1.235, (0.056, 0.095, 0.034)), (math.pi - 0.30, 1.075, (0.120, 0.140, 0.055)), (math.pi + 0.34, 1.075, (0.100, 0.130, 0.050))):
        bah.append(di_cangkang(K, a, z, d, saiz, VES))
    for z in (1.020, 1.150):       # jalur tali pada ves
        bah.append(jala.grid_objek('jalur', lambda u, v, z=z: K.titik(TAU * u, z + (v - 0.5) * 0.024, d + (0.0005 if v in (0, 1) else 0.0024)), 48, 3, 1.0, 0.024, True, S.TALI_KAIN))
    pasang(o, 'ves', bah, licin=6)
    pasang(o, 'tanda_polis', [papan(K, math.pi, 1.255, d + 0.001, 0.200, 0.060, TEKS), papan(K, -0.40, 1.245, d + 0.001, 0.095, 0.030, TEKS)], licin=6)
    T = A.Topi([o['kulit_' + n] for n in wajah])
    topi_moden(T)
    for n in ('baju', 'seluar', 'topi_keluli'):
        salin(o, n, n.replace('topi_keluli', 'topi') + '_polis')
    return T


def penceroboh(o, uk, wajah):
    """Pakaian biasa yang gelap tanpa lencana: untuk penyerang 1963 dan penceroboh 2013. Warnanya ditukar dalam permainan."""
    langgar = o['langgar']
    _, sr = A.seluar_siap('seluar', langgar, uk, 0.088, [(0, 0.10), (0.45, 0.106), (0.75, 0.098), (1, 0.100)], segi=1700, lenturan=2.6, benih=33, kembang=0.010, hem=0.8)
    baju = kemeja(o, o['seluar'], uk.lengan(1.72), lenturan=1.9)
    W = B.Lilitan(o['seluar'], B.Z_PINGGANG)
    tali = jala.gabung('tali', tali_kain(W, False))
    jala.pindah_berat(langgar, tali, licin=2)
    A.kemas_pinggang(baju, tali)
    jala.gabung('seluar', [o['seluar'], tali])
    pasang(o, 'kasut_kanvas', [x for s in (1, -1) for x in B.but(langgar, s, 0.118, S.KANVAS, S.GETAH, 0.24, tumit=0)])
    A.tali_dada(baju)
    A.beg(baju)
    pokok = jala.bvh(baju)      # lilitan lengan kain putih yang polos, untuk Pengawal Kampung
    p, u = uk.lengan(0.52, 1)
    x = u.orthogonal().normalized()
    y = u.cross(x)
    keliling = [pokok.ray_cast(p + (x * math.cos(TAU * i / 24) + y * math.sin(TAU * i / 24)) * 0.14, -(x * math.cos(TAU * i / 24) + y * math.sin(TAU * i / 24)))[0] for i in range(24)]
    pasang(o, 'lilit_lengan', [A.reben('lilit', pokok, [k for k in keliling if k], 0.075, timbul=0.0045, tebal=0.0015, nu=28, tutup=True, panel=S.PANGKAT)[0]], sumber=baju)
    T = A.Topi([o['kulit_' + n] for n in wajah])
    topi_rimba(T, lebar=1.46)
    A.ikat_kepala(T, [o['rambut_' + n] for n in wajah])
    penutup_muka(o, wajah)
    return T


# ---------- Perak 1875 dan Melaka 1511 ----------
def pahlawan(o, uk, wajah):
    """Lelaki Perak dan Melaka: seluar paras lutut, kain samping di pinggang, baju pendek atau tidak berbaju, kain kepala berlipat, keris. Berkaki ayam."""
    langgar, rangka = o['langgar'], o['rangka']
    A.seluar_siap('seluar', langgar, uk, 0.415, [(0, 0.10), (0.30, 0.116), (0.55, 0.118), (1, 0.118)], segi=1400, lenturan=2.2, benih=51, kembang=0.010, hem=0.85)
    bawah = uk.pinggang - 0.055
    for nama, lengan, kolar, benih in (('baju', 0.96, False, 53), ('baju_besar', 1.66, True, 57)):
        if kolar:
            jaket(nama, o, uk, bawah, lengan, (1.17, 1.14, 2.0), kolar=0.030, butang=5, segi=2500, ruang=(0.011, 0.018), pinggang=0.8, rapat=True, lenturan=1.9, benih=benih)
        else:
            A.baju_melayu(nama, langgar, rangka, uk, bawah, lengan, benih, segi=2300, ruang=(0.011, 0.018), pinggang=0.8, rapat=True, lenturan=1.7)
    za, zb = uk.pinggang + 0.012, 0.625
    tinggi, rendah = S.sarung('samping', langgar, rangka, uk, za, zb, ruang=(0.008, 0.030), lelaki=True, benih=59, sudut=0.75, dalam=[o['baju'], o['baju_besar'], o['seluar']], berat=o['seluar'])
    S.buang_atas([o['seluar'], o['seluar_tinggi']], zb + 0.055)     # di bawah kain samping
    A.sarung_siap(tinggi, rendah, uk, zb)
    K = S.Keratan([o['samping']], uk, za - 0.06, za + 0.02, uk.bahu.x * 1.3)
    ikat = bengkung('ikat', K, za + 0.002)
    jala.pindah_berat(o['samping'], ikat, licin=4)
    jala.gabung('samping', [o['samping'], ikat])
    salin(o, 'samping', 'samping_besar')
    keris(K, z=za + 0.045)
    T = A.Topi([o['kulit_' + n] for n in wajah])
    A.ikat_kepala(T, [o['rambut_' + n] for n in wajah])
    tengkolok(T)
    return T


def pahlawan_gujerat(o, uk, wajah):
    """Penembak dari Gujarat: jubah kapas ringan paras betis dengan ikat pinggang, serban."""
    langgar, rangka = o['langgar'], o['rangka']
    k, z = uk.k, 0.245
    tinggi, rendah = S.baju('jubah', langgar, rangka, uk, z, 1.72, leher=(1.20, 1.20, 2.0), segi=2700, ruang=(0.011, 0.020), ruang_lengan=(0.012, 0.022), pinggang=0.65, kembang_bawah=0.14, kembang=0.04, lenturan=1.4, benih=61)
    L = S.Gelung(rendah, uk)
    pokok = jala.bvh(rendah)
    zl = L.titik(0)[0].z
    bah = [S.bis(L, 0.014, k), S.belah(pokok, uk, zl - 0.20, zl - 0.005, 0.022, nv=12)]
    semua = jala.bvh(rendah, *bah)
    bah += [S.butang(semua, 0, zl - 0.014 - 0.045 * i) for i in range(4)]
    A.siapkan('jubah', tinggi, rendah, uk, bah, lambda c: c.z < uk.leher.z - 0.17 * k or abs(c.x) > uk.bahu.x * 1.1)
    for x in S.lapik(rendah, uk, z + 0.030):
        jala.gabung('jubah', [o['jubah'], x])
    K = S.Keratan([o['jubah']], uk, 0.95, 1.10, uk.bahu.x * 1.05)
    ikat = bengkung('ikat_pinggang', K, uk.pinggang + 0.010, 0.085, 0.010, 0.012, 0.004)
    jala.pindah_berat(o['jubah'], ikat, licin=4)
    T = A.Topi([o['kulit_' + n] for n in wajah])
    serban(T, 'serban', 1.15, 1.0)
    return None


def british(o, uk, wajah):
    """Askar British dan Sikh di Perak, 1875: jaket muda berkolar tegak, seluar gelap, tali pinggang pucat, but hitam, topi matahari atau serban. Kelasi memakai warna putih dan topi jerami."""
    langgar = o['langgar']
    A.seluar_siap('seluar', langgar, uk, 0.082, [(0, 0.10), (0.45, 0.100), (0.75, 0.094), (1, 0.100)], segi=1700, kembang=0.006, lenturan=4, hem=0.9, benih=65)
    z = uk.pinggul.z - 0.035
    jaket('jaket', o, uk, z, 1.84, (1.15, 1.10, 2.0), dalam=o['seluar'], segi=2900, ruang=(0.011, 0.020), ruang_lengan=(0.011, 0.018), pinggang=0.75, rapat=True, lenturan=2.6, benih=67)
    S.buang_atas([o['seluar'], o['seluar_tinggi']], z + 0.09)
    W = B.Lilitan(o['jaket'], B.Z_PINGGANG)
    tali = tali_kain(W)
    jala.tanda_panel(tali[0], PITA)
    pasang(o, 'tali_pinggang', tali, sumber=o['jaket'])
    pasang(o, 'kantung_peluru', kantung_kain(W, 0.55, (0.098, 0.076, 0.044), 0.016, PITA) + kantung_kain(W, -0.55, (0.098, 0.076, 0.044), 0.016, PITA), sumber=o['jaket'])
    pasang(o, 'but', [x for s in (1, -1) for x in B.but(langgar, s, nisbah=0.34)])
    T = A.Topi([o['kulit_' + n] for n in wajah])
    topi_matahari(T)
    serban(T, 'serban', 1.20, 1.05)
    topi_jerami(T)
    return T


def pedang(o, W):
    """Pedang lurus dalam sarung kulit di pinggul kiri, pada tali pinggang kulit yang condong."""
    bah = B.tali_pinggang(W)
    a = 1.35
    p = W.titik(a, 0.030) - Z * 0.020
    luar = Vector((math.sin(a), -math.cos(a), 0))
    bawah = Vector((0.10, 0.42, -0.90)).normalized()
    sisi = bawah.cross(luar).normalized()
    luar = sisi.cross(bawah).normalized()
    bah += [A.kotak('sarung', p + bawah * 0.34, sisi, -bawah, luar, (0.036, 0.76, 0.014), 0.005, B.KULIT_LEMBU, 0, 1), A.kotak('hujung', p + bawah * 0.715, sisi, -bawah, luar, (0.030, 0.040, 0.016), 0.005, BESI, 0, 1),
            A.kotak('palang', p - bawah * 0.050, sisi, -bawah, luar, (0.185, 0.014, 0.014), 0.005, BESI, 0, 1), A.kotak('genggam', p - bawah * 0.105, sisi, -bawah, luar, (0.024, 0.100, 0.019), 0.007, B.KULIT_LEMBU, 0, 2),
            A.kotak('pomel', p - bawah * 0.168, sisi, -bawah, luar, (0.040, 0.034, 0.026), 0.010, BESI, 0, 2), A.kotak('gantung', p + bawah * 0.02 + luar * 0.004, sisi, -bawah, luar, (0.050, 0.090, 0.020), 0.006, B.KULIT_LEMBU, 0, 1)]
    return bah


def portugis(o, uk, wajah):
    """Askar Portugis, 1511: jaket kain berbutang, seluar penuh paras lutut, stoking, kasut kulit, topi besi bulat atau topi kain. Sebahagian memakai baju besi dada. Tiada salib atau bendera."""
    langgar = o['langgar']
    st, sr = S.seluar('seluar', langgar, uk, 0.455, [(0, 0.10), (0.25, 0.122), (0.42, 0.116), (0.52, 0.085), (1, 0.07)], segi=1600, kembang=0.025, lenturan=1.8, masuk=True, benih=71)
    jala.pindah_berat(langgar, st, licin=10)
    A.siapkan('seluar', st, sr, uk)
    z = 0.800
    jaket('jaket', o, uk, z, 1.80, (1.17, 1.13, 2.0), dalam=o['seluar'], kolar=0.026, butang=9, segi=2900, ruang=(0.012, 0.024), ruang_lengan=(0.014, 0.026), pinggang=0.8, kembang_bawah=0.16, lenturan=2.0, benih=73)
    S.buang_atas([o['seluar'], o['seluar_tinggi']], z + 0.09)
    pokok = jala.bvh(langgar)
    p = [(q, 0.0030) for q in np.linspace(0.500, 0.120, 16)] + [(0.095, 0.0024)]
    pasang(o, 'stoking', [B.selongsong('stoking', pokok, s, p, 20, B.RAJUT) for s in (1, -1)])
    pasang(o, 'but', [x for s in (1, -1) for x in B.but(langgar, s, 0.105, nisbah=0.34)])
    W = B.Lilitan(o['jaket'], B.Z_PINGGANG)
    bah = pedang(o, W)
    x = pasang(o, 'tali_pedang', bah, sumber=o['jaket'])
    pinggul = [v.index for v in x.data.vertices if (v.co - Vector((0, 0, v.co.z))).length > 0.10 and (v.co.z < B.Z_PINGGANG - 0.030 or v.co.z > B.Z_PINGGANG + 0.030)]
    for g in x.vertex_groups:
        g.remove(pinggul)
    (x.vertex_groups.get('pelvis') or x.vertex_groups.new(name='pelvis')).add(pinggul, 1.0, 'REPLACE')
    K = S.Keratan([o['jaket']], uk, 0.97, 1.38, uk.bahu.x * 1.02)
    d = 0.010
    rabung = lambda a, q: 0.013 * math.exp(-(math.atan2(math.sin(a), math.cos(a)) / 0.16) ** 2) * S.halus(1.33 - q, 0, 0.12) + 0.020 * S.halus(1.045 - q, 0, 0.035)
    besi, _ = cangkang('baju_besi', K, 1.000, 1.165, 1.318, 1.330, d, 0.006, BESI, nu=60, nv=13, tambah=rabung)
    bah = [besi]
    for s in (1, -1):
        laluan = [(0.086 * s, -0.15, 1.295), (0.092 * s, -0.110, 1.340), (0.098 * s, -0.055, 1.390), (0.100 * s, 0.000, 1.404), (0.098 * s, 0.060, 1.380), (0.090 * s, 0.115, 1.310)]
        bah.append(A.reben('bahu', jala.bvh(o['jaket']), laluan, 0.034, timbul=0.0095, tebal=0.0030, nu=18, panel=B.KULIT_LEMBU)[0])
        for q in (1.060, 1.120):
            bah.append(di_cangkang(K, s * math.pi / 2, q, d, (0.120, 0.022, 0.005), B.KULIT_LEMBU, 0.0015, 1.2))
    pasang(o, 'baju_besi', bah, licin=6, sumber=o['jaket'])
    T = A.Topi([o['kulit_' + n] for n in wajah])
    topi_besi(T)
    topi_kain(T)
    return T


KUMPULAN = {'rejimen': [rejimen], 'jepun': [jepun], 'askar': [askar], 'atm': [atm], 'penceroboh': [penceroboh], 'pahlawan': [pahlawan, pahlawan_gujerat], 'british': [british], 'portugis': [portugis]}
KERAS = ('topi_keluli', 'topi_jaring', 'topi_besi', 'topi_jerami', 'kelengkapan', 'ves', 'topi_polis', 'keris', 'tali_pedang', 'baju_besi')
